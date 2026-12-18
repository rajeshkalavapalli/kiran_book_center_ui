import { useEffect, useState } from "react";
import { Box, Button, Link, Skeleton, TextField, Typography } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import QrCode2RoundedIcon from "@mui/icons-material/QrCode2Rounded";
import { Navigate, Link as RouterLink, useNavigate, useParams, useSearchParams } from "react-router-dom";

import OnlinePayment from "./OnlinePayment";
import CheckoutSteps from "./CheckoutSteps";
import { Shell } from "../../components/Common/Common";
import { FormError, Panel, PaymentDetails } from "../../components/Forms/Forms";
import { useAuth } from "../../context/AuthContext";
import { useAccountRefresh } from "../../context/AccountActivityContext";
import { getOrder, sendOrderPayment } from "../../services/orders";
import { settings } from "../../services/shopData";
import { upiPayLink } from "../../configurations/upi";
import { rupees } from "../../configurations/format";
import { awaitingPayment, cleanUtr, paymentSent, utrHint, utrReady } from "../../configurations/shopRules";

// The payment page, between checkout and the confirmation page. Online orders use Razorpay (OnlinePayment.jsx).
// Orders paid to the shop's UPI ID: scan → pay → "I've paid" → confirmation.
// Moves on by itself when the shop records the payment first. ?again=1 reopens it after "I've paid" (the payment failed).
export default function OrderPayment() {
    const { brand } = useTheme();
    const { orderNo } = useParams();
    const [params] = useSearchParams();
    const navigate = useNavigate();
    const { customer } = useAuth();
    const [order, setOrder] = useState(undefined);
    const [reference, setReference] = useState("");
    const [error, setError] = useState("");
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
    useAccountRefresh(() => getOrder(customer.CustomerId, orderNo).then(setOrder).catch(() => null));

    if (order === undefined) return <Shell sx={{ py: 6 }}><Skeleton variant="rounded" height={420} /></Shell>;
    if (!order) return <Shell sx={{ py: 6 }}><FormError message={error} /></Shell>;
    if (order.Status === "CANCELLED") return <Navigate to={`/account/orders/${order.OrderNo}`} replace />;
    if (!awaitingPayment(order) || (paymentSent(order) && !params.get("again"))) return <Navigate to={`/order-placed/${order.OrderNo}`} replace />;

    const online = order.PaymentMethod === "RAZORPAY";
    const amount = rupees(order.GrandTotal);
    const upiLink = upiPayLink({ amount: order.GrandTotal, note: order.OrderNo });

    const sent = async () => {
        setBusy(true);
        setError("");
        try {
            await sendOrderPayment(order.OrderNo, reference);
            navigate(`/order-placed/${order.OrderNo}`, { replace: true });
        } catch (e) {
            setError(e.message);
            setBusy(false);
        }
    };

    return (
        <Shell sx={{ pt: { xs: 3, md: 5 } }}>
            <Box sx={{ maxWidth: 760, mx: "auto", display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 2.5 }}>
                <CheckoutSteps at={1} />
                <Box>
                    <Typography variant="h2" component="h1">Pay {amount}</Typography>
                    <Typography sx={{ color: brand.color.inkSoft, mt: 0.75 }}>
                        Order <Box component="span" sx={{ fontFamily: brand.font.mono }}>{order.OrderNo}</Box> is saved. {online ? "It is confirmed as soon as your payment goes through." : "Pay now so we can start packing."}
                    </Typography>
                </Box>

                {online ? <OnlinePayment order={order} /> : <Panel title="Payment details">
                    <PaymentDetails amount={amount} total={order.GrandTotal} reference={order.OrderNo} />
                    {!upiLink && (
                        <Typography variant="body2" sx={{ color: brand.color.inkSoft, mt: 2 }}>
                            UPI isn&rsquo;t available right now. Please call or WhatsApp the shop on {settings["shop.phone2"] || settings["shop.phone"]} to pay for this order.
                        </Typography>
                    )}
                    {upiLink && (
                        <Button component="a" href={upiLink} variant="outlined" fullWidth startIcon={<QrCode2RoundedIcon />} sx={{ mt: 2.5, display: { xs: "inline-flex", md: "none" } }}>
                            Open a UPI app
                        </Button>
                    )}
                    <Box sx={{ mt: 3, pt: 2.5, borderTop: `1px solid ${brand.color.line}` }}>
                        <TextField
                            label="UPI reference (UTR)"
                            required
                            value={reference}
                            onChange={(e) => setReference(cleanUtr(e.target.value))}
                            helperText={utrHint(reference)}
                            slotProps={{ htmlInput: { inputMode: "numeric", autoComplete: "off" } }}
                            fullWidth
                        />
                        <FormError message={error} />
                        <Button variant="contained" size="large" fullWidth disabled={busy || !utrReady(reference)} onClick={sent} sx={{ mt: 2 }}>
                            {busy ? "Saving…" : `I've paid ${amount}`}
                        </Button>
                        <Typography variant="body2" sx={{ color: brand.color.inkMuted, mt: 1.5, textAlign: "center" }}>
                            Tap this only after the money has gone. Not ready? <Link component={RouterLink} to={`/account/orders/${order.OrderNo}`}>Pay later from My orders</Link>
                        </Typography>
                    </Box>
                </Panel>}
            </Box>
        </Shell>
    );
}
