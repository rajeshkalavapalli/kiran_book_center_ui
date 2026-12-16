import { useEffect, useState } from "react";
import { Box, Button, Skeleton, Typography } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import PrintOutlinedIcon from "@mui/icons-material/PrintOutlined";
import { Link as RouterLink, useParams } from "react-router-dom";

import { FormError } from "../../components/Forms/Forms";
import { useAuth } from "../../context/AuthContext";
import { getOrder, getOrderInvoice } from "../../services/orders";
import { settings } from "../../services/shopData";
import { rupees } from "../../configurations/format";
import { PAYMENT_LABEL, PAYMENT_STATUS_LABEL, formatDate } from "../../configurations/shopRules";

const joined = (...parts) => parts.filter(Boolean).join(", ");

// One sheet from either source. Once the shop has issued the GST invoice (when the order ships or is handed over)
// the sheet is that tax invoice, exactly as issued; before that it is a receipt made from the order.
const sheetOf = (order, invoice, customer) => {
    const payment = order.PaidOnlineNote || `${PAYMENT_LABEL[order.PaymentMethod]}${order.PaymentStatus === "PENDING" ? " · payment pending" : ` · ${PAYMENT_STATUS_LABEL[order.PaymentStatus].toLowerCase()}`}`;
    if (invoice)
        return {
            title: "Tax invoice",
            number: invoice.InvoiceNo,
            date: invoice.IssuedOn,
            seller: { name: invoice.SellerName, address: invoice.SellerAddress, gstin: invoice.SellerGstin },
            buyer: { name: invoice.BuyerName, address: invoice.BuyerAddress, mobile: invoice.BuyerMobile, gstin: invoice.BuyerGstin },
            supply: invoice.PlaceOfSupply,
            lines: invoice.Lines.map((l) => ({ key: l.LineNumber, title: l.Description, note: [l.HsnCode && `HSN ${l.HsnCode}`, `GST ${l.GstPercent}%`, `taxable ${rupees(l.TaxableValue)}`].filter(Boolean).join(" · "), qty: l.Qty, price: l.UnitPrice, amount: l.LineTotal })),
            totals: [["Taxable value", invoice.TaxableTotal], ...(invoice.IsInterState ? [["IGST", invoice.IgstTotal]] : [["CGST", invoice.CgstTotal], ["SGST", invoice.SgstTotal]]), ["Delivery", invoice.ShippingCharge]],
            total: invoice.GrandTotal,
            payment,
        };
    return {
        title: order.Status !== "CANCELLED" && order.PaymentStatus === "PAID" ? "Receipt" : "Order summary",
        seller: { name: settings["shop.name"], address: joined(settings["shop.addressLine1"], settings["shop.addressLine2"], `${settings["shop.city"] || ""} ${settings["shop.pincode"] || ""}`.trim()) },
        buyer: { name: order.ShipName || customer.Name, address: joined(order.ShipLine1, order.ShipLine2, order.ShipCity, order.ShipState && `${order.ShipState} ${order.ShipPincode}`), mobile: order.ShipMobile || customer.Mobile },
        lines: order.Items.map((i) => ({ key: i.ProductId, title: i.Title, qty: i.Qty, price: i.UnitPrice, amount: i.LineTotal ?? i.UnitPrice * i.Qty })),
        totals: [["Items", order.Subtotal], ["Delivery", order.ShippingCharge]],
        total: order.GrandTotal,
        payment: order.Status === "CANCELLED" ? "Order cancelled" : payment,
    };
};

// The receipt of one order, opened from My orders. Its own page without the site's header, so it prints cleanly.
export default function Receipt() {
    const { brand } = useTheme();
    const c = brand.color;
    const { orderNo } = useParams();
    const { customer } = useAuth();
    const [data, setData] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        let live = true;
        getOrder(customer.CustomerId, orderNo)
            .then(async (order) => ({ order, invoice: order.Invoice ? await getOrderInvoice(orderNo) : null }))
            .then((d) => live && setData(d))
            .catch((e) => live && setError(e.message));
        return () => {
            live = false;
        };
    }, [customer.CustomerId, orderNo]);

    const s = data && sheetOf(data.order, data.invoice, customer);
    // The browser offers the page title as the PDF's file name.
    useEffect(() => {
        if (!s) return undefined;
        const before = document.title;
        document.title = `${s.title} ${orderNo}`;
        return () => {
            document.title = before;
        };
    }, [s, orderNo]);

    const label = { fontSize: 12.5, color: c.inkMuted };
    const th = { py: 1, fontSize: 12.5, fontWeight: 600, color: c.inkMuted, textAlign: "right", borderBottom: `1px solid ${c.lineStrong}` };
    const td = { py: 1.5, fontSize: 14, textAlign: "right", verticalAlign: "top", borderBottom: `1px solid ${c.line}`, whiteSpace: "nowrap" };
    const row = { display: "flex", justifyContent: "space-between", gap: 2, py: 0.5, fontSize: 14 };

    return (
        <Box component="main" sx={{ minHeight: "100vh", bgcolor: c.surface, px: { xs: 1.5, sm: 3 }, py: { xs: 2, sm: 4 }, "@media print": { bgcolor: c.white, p: 0, minHeight: 0 } }}>
            <Box sx={{ maxWidth: 760, mx: "auto" }}>
                <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1, mb: 2, "@media print": { display: "none" } }}>
                    <Button component={RouterLink} to={`/account/orders/${orderNo}`} startIcon={<ArrowBackRoundedIcon />}>Order details</Button>
                    <Button variant="contained" startIcon={<PrintOutlinedIcon />} disabled={!s} onClick={() => window.print()}>Print or save PDF</Button>
                </Box>
                <FormError message={error} />
                {!s && !error && <Skeleton variant="rounded" height={520} />}
                {s && (
                    <Box sx={{ bgcolor: c.white, p: { xs: 2.5, sm: 5 }, border: `1px solid ${c.line}`, borderRadius: `${brand.radius.sm}px`, "@media print": { border: 0, p: 0 } }}>
                        <Box sx={{ display: "flex", justifyContent: "space-between", gap: 3, flexWrap: "wrap", pb: 3, borderBottom: `2px solid ${c.ink}` }}>
                            <Box sx={{ maxWidth: 340 }}>
                                <Typography sx={{ fontFamily: brand.font.display, fontWeight: 600, fontSize: 23 }}>{s.seller.name}</Typography>
                                <Typography sx={{ fontSize: 13, color: c.inkSoft, mt: 0.5 }}>{s.seller.address}</Typography>
                                {s.seller.gstin && <Typography sx={{ fontSize: 13, color: c.inkSoft }}>GSTIN {s.seller.gstin}</Typography>}
                            </Box>
                            <Box sx={{ textAlign: { sm: "right" } }}>
                                <Typography variant="h3" component="h1">{s.title}</Typography>
                                {s.number && <Typography sx={{ fontSize: 13.5, mt: 0.5 }}>No. {s.number}</Typography>}
                                {s.date && <Typography sx={{ fontSize: 13.5 }}>Issued {formatDate(s.date)}</Typography>}
                            </Box>
                        </Box>

                        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "minmax(0, 1.4fr) minmax(0, 1fr)" }, gap: 3, py: 3, "@media print": { gridTemplateColumns: "1.4fr 1fr" } }}>
                            <Box>
                                <Typography sx={label}>Billed to</Typography>
                                <Typography sx={{ fontWeight: 700, mt: 0.25 }}>{s.buyer.name}</Typography>
                                {s.buyer.address && <Typography sx={{ fontSize: 13.5, color: c.inkSoft }}>{s.buyer.address}</Typography>}
                                {s.buyer.mobile && <Typography sx={{ fontSize: 13.5, color: c.inkSoft }}>+91 {s.buyer.mobile}</Typography>}
                                {s.buyer.gstin && <Typography sx={{ fontSize: 13.5, color: c.inkSoft }}>GSTIN {s.buyer.gstin}</Typography>}
                            </Box>
                            <Box>
                                <Typography sx={label}>Order</Typography>
                                <Typography sx={{ fontWeight: 700, mt: 0.25 }}>{data.order.OrderNo}</Typography>
                                <Typography sx={{ fontSize: 13.5, color: c.inkSoft }}>Placed {formatDate(data.order.PlacedOn)}</Typography>
                                <Typography sx={{ fontSize: 13.5, color: c.inkSoft }}>{s.payment}</Typography>
                                {s.supply && <Typography sx={{ fontSize: 13.5, color: c.inkSoft }}>Place of supply: {s.supply}</Typography>}
                            </Box>
                        </Box>

                        <Box component="table" sx={{ width: "100%", borderCollapse: "collapse" }}>
                            <thead>
                                <tr>
                                    <Box component="th" sx={{ ...th, textAlign: "left" }}>Item</Box>
                                    <Box component="th" sx={{ ...th, pl: 1.5 }}>Qty</Box>
                                    <Box component="th" sx={{ ...th, pl: 1.5 }}>Price</Box>
                                    <Box component="th" sx={{ ...th, pl: 1.5 }}>Amount</Box>
                                </tr>
                            </thead>
                            <tbody>
                                {s.lines.map((l) => (
                                    <tr key={l.key}>
                                        <Box component="td" sx={{ ...td, textAlign: "left", whiteSpace: "normal" }}>
                                            <Box sx={{ fontWeight: 600 }}>{l.title}</Box>
                                            {l.note && <Box sx={label}>{l.note}</Box>}
                                        </Box>
                                        <Box component="td" sx={{ ...td, pl: 1.5 }}>{l.qty}</Box>
                                        <Box component="td" sx={{ ...td, pl: 1.5 }}>{rupees(l.price)}</Box>
                                        <Box component="td" sx={{ ...td, pl: 1.5, fontWeight: 600 }}>{rupees(l.amount)}</Box>
                                    </tr>
                                ))}
                            </tbody>
                        </Box>

                        <Box sx={{ ml: "auto", mt: 2, width: "100%", maxWidth: 300 }}>
                            {s.totals.map(([name, value]) => <Box key={name} sx={row}><Box component="span" sx={{ color: c.inkMuted }}>{name}</Box><span>{name === "Delivery" && !value ? "Free" : rupees(value)}</span></Box>)}
                            <Box sx={{ ...row, mt: 1, pt: 1.5, borderTop: `2px solid ${c.ink}`, fontWeight: 700, fontSize: 18 }}><span>Total</span><span>{rupees(s.total)}</span></Box>
                        </Box>
                        <Typography sx={{ ...label, mt: 4 }}>
                            This is a system-generated {s.title.toLowerCase()}. No signature is needed.
                        </Typography>
                    </Box>
                )}
            </Box>
        </Box>
    );
}
