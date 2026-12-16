import { useEffect, useState } from "react";
import { Box, Button, IconButton, Skeleton, Typography } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import CheckCircleOutlineRoundedIcon from "@mui/icons-material/CheckCircleOutlineRounded";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import { Navigate, Link as RouterLink, useParams } from "react-router-dom";

import CheckoutSteps from "./CheckoutSteps";
import { Shell } from "../../components/Common/Common";
import { FormError } from "../../components/Forms/Forms";
import BookCover from "../../components/BookCover/BookCover";
import { useAuth } from "../../context/AuthContext";
import { useAccountRefresh } from "../../context/AccountActivityContext";
import { getOrder } from "../../services/orders";
import { settings } from "../../services/shopData";
import { rupees } from "../../configurations/format";
import { awaitingPayment, deliveryEstimate, paymentSent } from "../../configurations/shopRules";

// What the page says, by how the order is paid and received.
const wording = (order) => {
    const pickup = order.FulfilmentType === "PICKUP";
    const next = pickup ? "We'll get them ready and message you on WhatsApp when they're waiting at the counter." : "We'll pack them and share the tracking number when they ship.";
    if (paymentSent(order)) return { badge: "Order placed", note: "Your items are reserved. We're checking your payment and will start packing once it's confirmed.", total: "Total" };
    if (order.PaymentStatus === "PAID") return { badge: "Order placed and paid", note: `Your items are reserved. ${next}`, total: "Total paid" };
    return { badge: "Order placed", note: `Your items are reserved. ${next}`, total: pickup ? "To pay at the shop" : "To pay on delivery" };
};

function OrderNumber({ no }) {
    const { brand } = useTheme();
    const [copied, setCopied] = useState(false);
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(no);
            setCopied(true);
            setTimeout(() => setCopied(false), 1600);
        } catch {
            // clipboard blocked: the number is still on screen
        }
    };
    return (
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
            <Typography sx={{ fontFamily: brand.font.mono, fontSize: 19, color: brand.color.white }}>{no}</Typography>
            <IconButton size="small" onClick={copy} aria-label={copied ? "Copied" : "Copy order number"} sx={{ color: brand.color.onDark }}>
                {copied ? <CheckRoundedIcon sx={{ fontSize: 17 }} /> : <ContentCopyRoundedIcon sx={{ fontSize: 16 }} />}
            </IconButton>
        </Box>
    );
}

// The order confirmation: the last step, after payment. An unpaid online or UPI order goes to its payment page.
export default function OrderPlaced() {
    const { brand } = useTheme();
    const { orderNo } = useParams();
    const { customer } = useAuth();
    const [order, setOrder] = useState(undefined);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!customer) return undefined;
        let live = true;
        getOrder(customer.CustomerId, orderNo)
            .then((o) => live && setOrder(o))
            .catch((e) => live && (setOrder(null), setError(e.message)));
        return () => {
            live = false;
        };
    }, [customer, orderNo]);
    useAccountRefresh(() => getOrder(customer.CustomerId, orderNo).then(setOrder).catch(() => null)); // live: the shop confirming the payment

    if (order === undefined) return <Shell sx={{ py: 6 }}><Skeleton variant="rounded" height={420} /></Shell>;
    if (!order) return <Shell sx={{ py: 6 }}><FormError message={error} /></Shell>;
    if (order.Status === "CANCELLED") return <Navigate to={`/account/orders/${order.OrderNo}`} replace />;
    if (awaitingPayment(order) && !paymentSent(order)) return <Navigate to={`/pay/${order.OrderNo}`} replace />;

    const c = brand.color;
    const pickup = order.FulfilmentType === "PICKUP";
    const text = wording(order);
    const estimate = deliveryEstimate(order);
    const label = { fontSize: 13, color: c.inkMuted };

    return (
        <Shell sx={{ pt: { xs: 3, md: 5 } }}>
            <Box sx={{ maxWidth: 820, mx: "auto", display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 2.5 }}>
                <CheckoutSteps at={2} pay={order.PaymentMethod !== "COD"} />

                <Box sx={{ bgcolor: c.card, border: `1px solid ${c.line}`, borderRadius: `${brand.radius.lg}px`, boxShadow: brand.shadow.lift, overflow: "hidden" }}>
                    <Box sx={{ bgcolor: c.accentDark, color: c.white, px: { xs: 3, sm: 5 }, py: { xs: 3.5, sm: 5 } }}>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1, color: c.onDark, fontWeight: 700, fontSize: 14 }}>
                            <CheckCircleOutlineRoundedIcon sx={{ fontSize: 21 }} /> {text.badge}
                        </Box>
                        <Typography variant="h1" sx={{ color: c.white, mt: 1.75, fontWeight: 500 }}>Thank you, {customer.Name.split(" ")[0]}.</Typography>
                        <Typography sx={{ color: c.accentMist, mt: 1.75, maxWidth: 500, fontSize: 15.5, lineHeight: 1.65 }}>{text.note}</Typography>
                        <Box sx={{ display: "flex", flexWrap: "wrap", columnGap: { xs: 4, sm: 7 }, rowGap: 2.5, mt: 3.5 }}>
                            {estimate && (
                                <Box>
                                    <Typography sx={{ fontSize: 13, color: c.accentMist }}>Estimated delivery</Typography>
                                    <Typography sx={{ fontFamily: brand.font.display, fontSize: 24, lineHeight: 1.25, color: c.onDark }}>{estimate}</Typography>
                                </Box>
                            )}
                            <Box>
                                <Typography sx={{ fontSize: 13, color: c.accentMist }}>Order number</Typography>
                                <OrderNumber no={order.OrderNo} />
                            </Box>
                            <Box>
                                <Typography sx={{ fontSize: 13, color: c.accentMist }}>{text.total}</Typography>
                                <Typography sx={{ fontSize: 19, fontWeight: 700, color: c.white }}>{rupees(order.GrandTotal)}</Typography>
                            </Box>
                        </Box>
                    </Box>

                    <Box sx={{ px: { xs: 3, sm: 5 }, py: { xs: 3, sm: 3.5 }, display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "minmax(0, 1.25fr) minmax(0, 1fr)" }, gap: { xs: 3, sm: 5 } }}>
                        <Box>
                            <Typography sx={{ ...label, mb: 1.5 }}>You ordered</Typography>
                            <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 1.75 }}>
                                {order.Items.map((it) => (
                                    <Box component="li" key={it.ProductId} sx={{ display: "grid", gridTemplateColumns: "48px minmax(0, 1fr)", gap: 1.75, alignItems: "center" }}>
                                        <BookCover product={it} mini />
                                        <Box>
                                            <Typography sx={{ fontWeight: 700, fontSize: 14.5, lineHeight: 1.4 }}>{it.Title}</Typography>
                                            <Typography sx={label}>Qty {it.Qty}</Typography>
                                        </Box>
                                    </Box>
                                ))}
                            </Box>
                        </Box>
                        <Box>
                            <Typography sx={{ ...label, mb: 1 }}>{pickup ? "Collect from" : "Delivering to"}</Typography>
                            <Typography sx={{ fontWeight: 700, fontSize: 14.5 }}>{pickup ? settings["shop.name"] : order.ShipName}</Typography>
                            <Typography sx={{ fontSize: 14, color: c.inkSoft, overflowWrap: "anywhere", mt: 0.25 }}>
                                {(pickup ? [settings["shop.addressLine1"], settings["shop.addressLine2"], settings["shop.city"]] : [order.ShipLine1, order.ShipLine2, order.ShipLandmark, order.ShipCity, `${order.ShipState} ${order.ShipPincode}`]).filter(Boolean).join(", ")}
                            </Typography>
                            <Typography sx={{ fontSize: 14, color: c.inkSoft, mt: 0.25 }}>{pickup ? settings["shop.hours"] : `+91 ${order.ShipMobile}`}</Typography>
                        </Box>
                    </Box>

                    <Box sx={{ px: { xs: 3, sm: 5 }, py: 2.5, borderTop: `1px solid ${c.line}`, display: "flex", gap: 1.5, alignItems: "center", flexWrap: "wrap" }}>
                        <Button component={RouterLink} to={`/account/orders/${order.OrderNo}`} variant="contained" size="large" sx={{ flex: { xs: "1 1 100%", sm: "none" } }}>Track order</Button>
                        <Button component={RouterLink} to="/shop" variant="outlined" size="large" sx={{ flex: { xs: "1 1 100%", sm: "none" } }}>Keep shopping</Button>
                    </Box>
                </Box>
            </Box>
        </Shell>
    );
}
