import { useEffect, useState } from "react";
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Link, Skeleton, TextField, Typography } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import { Link as RouterLink, useParams } from "react-router-dom";

import BookCover from "../../components/BookCover/BookCover";
import { NetBadge } from "../../components/PriceTag/PriceTag";
import { StatusStamp } from "../../components/Status/Status";
import OrderProgress from "../../components/OrderProgress/OrderProgress";
import { FormError, Panel } from "../../components/Forms/Forms";
import { useAuth } from "../../context/AuthContext";
import { useAccountRefresh } from "../../context/AccountActivityContext";
import { cancelOrder, getOrder, listOrders } from "../../services/orders";
import { rupees } from "../../configurations/format";
import { CUSTOMER_CAN_CANCEL, ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL, REQUEST_STATUS_LABEL, awaitingPayment, formatDate, paymentSent } from "../../configurations/shopRules";

// How a paid quote was paid (the shop records it), for the My orders list.
const PAID_VIA = { UPI: "UPI", BANK: "Bank transfer", CASH: "Cash", COD: "Cash", RAZORPAY: "Online" };

export function OrdersList() {
    const { brand } = useTheme();
    const { customer } = useAuth();
    const [orders, setOrders] = useState(null);

    useEffect(() => {
        let live = true;
        listOrders(customer.CustomerId).then((o) => live && setOrders(o));
        return () => {
            live = false;
        };
    }, [customer.CustomerId]);
    useAccountRefresh(() => listOrders(customer.CustomerId).then(setOrders).catch(() => null)); // live: shop updates and newly paid quotes

    if (!orders) return <Skeleton variant="rounded" height={220} />;

    if (!orders.length) {
        return (
            <Panel>
                <Box sx={{ textAlign: "center", py: 5 }}>
                    <Typography variant="h3">No orders yet.</Typography>
                    <Typography sx={{ color: brand.color.inkMuted, mt: 1 }}>When you order, you'll be able to follow every step here.</Typography>
                    <Button component={RouterLink} to="/shop" variant="contained" sx={{ mt: 3 }}>Browse the shop</Button>
                </Box>
            </Panel>
        );
    }

    return (
        <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 1.5 }}>
            {orders.map((o) => {
                const quote = o.Kind === "REQUEST";
                return (
                <Box component="li" key={o.OrderNo} sx={{ bgcolor: brand.color.card, border: `1px solid ${brand.color.line}`, borderRadius: `${brand.radius.md}px`, overflow: "hidden", transition: `border-color ${brand.motion.fast}`, "&:hover": { borderColor: brand.color.ink } }}>
                    <Box
                        component={RouterLink}
                        to={quote ? `/account/requests/${o.OrderNo}` : `/account/orders/${o.OrderNo}`}
                        sx={{
                            display: "grid",
                            gridTemplateColumns: { xs: "1fr auto", sm: "auto 1fr auto auto" },
                            alignItems: "center",
                            gap: { xs: 1.5, sm: 2.5 },
                            p: { xs: 2, sm: 2.25 },
                            textDecoration: "none",
                            color: brand.color.ink,
                        }}
                    >
                        <Box sx={{ display: { xs: "none", sm: "flex" }, ml: 0.5, minWidth: 40 }}>
                            {(o.Items || []).slice(0, 3).map((it, i) => (
                                <Box key={it.ProductId} sx={{ width: 40, ml: i ? -1.5 : 0, }}>
                                    <BookCover product={it} mini />
                                </Box>
                            ))}
                        </Box>
                        <Box sx={{ minWidth: 0 }}>
                            <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, flexWrap: "wrap" }}>
                                <Typography sx={{ fontFamily: brand.font.mono, fontSize: 13.5 }}>{o.OrderNo}</Typography>
                                {quote && <Box component="span" sx={{ px: 1, py: 0.2, borderRadius: 999, fontSize: 11, fontWeight: 800, letterSpacing: "0.03em", color: brand.color.amberDark, bgcolor: brand.color.amberMist }}>FROM YOUR QUOTE</Box>}
                                <StatusStamp status={o.Status} label={(quote ? REQUEST_STATUS_LABEL : ORDER_STATUS_LABEL)[o.Status]} />
                            </Box>
                            <Typography variant="body2" sx={{ color: brand.color.inkMuted, mt: 0.5 }}>
                                {quote && `${o.RequestType === "BULK" && o.InstitutionName ? o.InstitutionName : o.FirstTitle || "Book request"} · `}
                                {formatDate(o.PlacedOn)} · {o.ItemCount ?? 0} {quote ? (o.ItemCount === 1 ? "book" : "books") : o.ItemCount === 1 ? "item" : "items"} · {o.FulfilmentType === "PICKUP" ? "Pickup" : "Delivery"}
                            </Typography>
                        </Box>
                        <Box sx={{ textAlign: "right", gridColumn: { xs: "1", sm: "auto" } }}>
                            <Typography sx={{ fontWeight: 700 }}>{rupees(o.GrandTotal)}</Typography>
                            <Typography sx={{ fontSize: 12, color: o.PaymentStatus === "PAID" ? brand.color.success : brand.color.warn, fontWeight: 600 }}>{PAYMENT_STATUS_LABEL[o.PaymentStatus]}{quote && o.PaidVia && PAID_VIA[o.PaidVia] ? ` · ${PAID_VIA[o.PaidVia]}` : ""}</Typography>
                        </Box>
                        <ChevronRightRoundedIcon sx={{ color: brand.color.inkFaint, gridRow: { xs: "1 / span 2", sm: "auto" }, gridColumn: { xs: 2, sm: "auto" } }} />
                    </Box>
                    {!quote && (
                        <Box sx={{ display: "flex", gap: 3, px: { xs: 2, sm: 2.25 }, py: 1.25, borderTop: `1px solid ${brand.color.line}`, fontSize: 13.5 }}>
                            <Link component={RouterLink} to={`/account/orders/${o.OrderNo}`} aria-label={`Track order ${o.OrderNo}`}>Track order</Link>
                            <Link component={RouterLink} to={`/account/orders/${o.OrderNo}/receipt`} aria-label={`Receipt for ${o.OrderNo}`}>Receipt</Link>
                        </Box>
                    )}
                </Box>
                );
            })}
        </Box>
    );
}

// What was ordered, across the full width, with the totals at the end.
function OrderItems({ order }) {
    const { brand } = useTheme();
    const c = brand.color;
    const saved = order.MrpTotal - order.Subtotal;
    const pad = { px: { xs: 2.25, sm: 3.5 } };
    const row = { display: "flex", justifyContent: "space-between", gap: 2, py: 0.5, fontSize: 14.5 };
    const totalLabel = order.PaymentStatus === "PAID" ? "Total paid" : order.PaymentStatus === "REFUNDED" || order.Status === "CANCELLED" ? "Order total" : "Total to pay";
    return (
        <Box component="section" aria-labelledby="order-items" sx={{ bgcolor: c.card, border: `1px solid ${c.line}`, borderRadius: `${brand.radius.lg}px` }}>
            <Box sx={{ ...pad, pt: 3 }}>
                <Typography id="order-items" variant="h3" component="h3">In this order</Typography>
                <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, mt: 1 }}>
                    {order.Items.map((it, i) => {
                        const link = it.Slug ? { component: RouterLink, to: `/book/${it.Slug}` } : {};
                        return (
                            <Box component="li" key={it.ProductId} sx={{ display: "grid", gridTemplateColumns: { xs: "58px minmax(0, 1fr) auto", sm: "72px minmax(0, 1fr) auto" }, gap: { xs: 1.75, sm: 2.5 }, alignItems: "center", py: 2.25, borderTop: i ? `1px solid ${c.line}` : 0 }}>
                                <Box {...link}><BookCover product={it} mini /></Box>
                                <Box>
                                    <Typography {...link} sx={{ fontWeight: 700, fontSize: { xs: 15, sm: 16 }, lineHeight: 1.4, color: c.ink, textDecoration: "none" }}>{it.Title}</Typography>
                                    {it.Author && <Typography sx={{ fontSize: 13.5, color: c.inkMuted }}>{it.Author}</Typography>}
                                    <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, fontSize: 13.5, color: c.inkMuted, mt: 0.25 }}>
                                        {it.Qty} × {rupees(it.UnitPrice)} {it.PricingMode === "NET" && <NetBadge />}
                                    </Box>
                                </Box>
                                <Typography sx={{ fontWeight: 700, fontSize: 16 }}>{rupees(it.UnitPrice * it.Qty)}</Typography>
                            </Box>
                        );
                    })}
                </Box>
            </Box>
            <Box sx={{ ...pad, py: 2.75, borderTop: `1px solid ${c.line}`, display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 2.5, flexWrap: "wrap" }}>
                <Box sx={{ color: c.success, fontWeight: 700, fontSize: 14.5 }}>{saved > 0 && `You saved ${rupees(saved)} on this order`}</Box>
                <Box sx={{ width: { xs: "100%", sm: 300 } }}>
                    <Box sx={{ ...row, color: c.inkMuted }}><span>Items</span><span>{rupees(order.Subtotal)}</span></Box>
                    <Box sx={{ ...row, color: c.inkMuted }}><span>{order.FulfilmentType === "PICKUP" ? "Pickup from the shop" : "Delivery"}</span><span>{order.ShippingCharge ? rupees(order.ShippingCharge) : "Free"}</span></Box>
                    <Box sx={{ ...row, pt: 1.25, alignItems: "baseline", fontWeight: 700, fontSize: 16 }}><span>{totalLabel}</span><Box component="span" sx={{ fontSize: 21 }}>{rupees(order.GrandTotal)}</Box></Box>
                </Box>
            </Box>
        </Box>
    );
}

export function OrderDetail() {
    const { brand } = useTheme();
    const { orderNo } = useParams();
    const { customer } = useAuth();
    const [order, setOrder] = useState(undefined);
    const [error, setError] = useState("");
    const [cancelOpen, setCancelOpen] = useState(false);
    const [reason, setReason] = useState("");
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        let live = true;
        getOrder(customer.CustomerId, orderNo)
            .then((o) => live && setOrder(o))
            .catch((e) => live && (setOrder(null), setError(e.message)));
        return () => {
            live = false;
        };
    }, [customer.CustomerId, orderNo]);
    useAccountRefresh(() => getOrder(customer.CustomerId, orderNo).then(setOrder).catch(() => null)); // live: confirmed, packed, shipped...

    if (order === undefined) return <Skeleton variant="rounded" height={320} />;
    if (!order) return <FormError message={error} />;

    const doCancel = async () => {
        setBusy(true);
        try {
            setOrder(await cancelOrder(customer.CustomerId, order.OrderNo, reason));
            setCancelOpen(false);
        } catch (e) {
            setError(e.message);
            setCancelOpen(false);
        } finally {
            setBusy(false);
        }
    };

    return (
        <Box sx={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 2.5 }}>
            <Box sx={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", columnGap: 3, rowGap: 0.5, flexWrap: "wrap", fontSize: 14 }}>
                <Link component={RouterLink} to="/account">← All orders</Link>
                <Box sx={{ color: brand.color.inkMuted }}><Box component="span" sx={{ color: brand.color.ink, fontWeight: 700 }}>{order.OrderNo}</Box>, placed {formatDate(order.PlacedOn)}</Box>
            </Box>
            <FormError message={error} />

            {awaitingPayment(order) && (
                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2, flexWrap: "wrap", p: 2.25, borderRadius: `${brand.radius.md}px`, bgcolor: brand.color.amberMist, border: `1px solid ${brand.color.amber}` }}>
                    <Box sx={{ flex: "1 1 260px", minWidth: 0 }}>
                        <Typography variant="h5" component="h3">{paymentSent(order) ? "The shop is checking your payment" : `${rupees(order.GrandTotal)} to pay`}</Typography>
                        <Typography variant="body2" sx={{ color: brand.color.inkSoft, mt: 0.25 }}>
                            {paymentSent(order)
                                ? `You told us on ${formatDate(order.PaymentSentOn, true)} that you paid${order.PaymentSentRef ? ` (ref ${order.PaymentSentRef})` : ""}. This page updates once it's confirmed.`
                                : order.PayBefore
                                  ? `Not confirmed yet. Pay before ${formatDate(order.PayBefore, true)} or the order is cancelled.`
                                  : "We start packing once your payment reaches us."}
                        </Typography>
                    </Box>
                    <Button component={RouterLink} to={`/pay/${order.OrderNo}${paymentSent(order) ? "?again=1" : ""}`} variant={paymentSent(order) ? "text" : "contained"}>{paymentSent(order) ? "Payment didn't go through?" : "Pay now"}</Button>
                </Box>
            )}

            <OrderProgress order={order} />
            <OrderItems order={order} />

            {CUSTOMER_CAN_CANCEL.includes(order.Status) && (
                <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap", fontSize: 14, color: brand.color.inkMuted }}>
                    Changed your mind?
                    <Button size="small" onClick={() => setCancelOpen(true)} sx={{ color: brand.color.danger, px: 1 }}>Cancel order</Button>
                </Box>
            )}

            <Dialog open={cancelOpen} onClose={() => !busy && setCancelOpen(false)} maxWidth="xs" fullWidth>
                <DialogTitle sx={{ fontFamily: brand.font.display }}>Cancel {order.OrderNo}?</DialogTitle>
                <DialogContent>
                    <Typography variant="body2" sx={{ color: brand.color.inkSoft, mb: 2 }}>
                        The items go back on the shelf. If you've already paid, the shop will refund you.
                    </Typography>
                    <TextField fullWidth size="small" label="Reason (optional)" value={reason} onChange={(e) => setReason(e.target.value)} />
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2 }}>
                    <Button onClick={() => setCancelOpen(false)} disabled={busy}>Keep order</Button>
                    <Button variant="contained" onClick={doCancel} disabled={busy}>Yes, cancel</Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}
