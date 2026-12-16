import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Box, Button, Link, Typography } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import { Link as RouterLink, useLocation, useNavigate } from "react-router-dom";

import { Panel } from "../../components/Forms/Forms";
import { payOnline } from "../../services/onlinePayment";
import { rupees } from "../../configurations/format";
import { formatDate } from "../../configurations/shopRules";

// The payment page of an order paid online. Coming from checkout, Razorpay's window opens by itself.
// Only a payment the API has confirmed leads to the confirmation page.
export default function OnlinePayment({ order }) {
    const { brand } = useTheme();
    const navigate = useNavigate();
    const { state } = useLocation();
    const openNow = useRef(Boolean(state?.openPayment));
    const [busy, setBusy] = useState(false);
    const [notPaid, setNotPaid] = useState("");
    const no = order.OrderNo;
    const accent = brand.color.accent;

    const pay = useCallback(async () => {
        setBusy(true);
        setNotPaid("");
        try {
            if (await payOnline(no, { color: accent })) {
                navigate(`/order-placed/${no}`, { replace: true });
                return;
            }
            setNotPaid("Payment not completed, so your order isn't confirmed yet. You can try again.");
        } catch (e) {
            setNotPaid(e.message);
        }
        setBusy(false);
    }, [accent, navigate, no]);

    useEffect(() => {
        if (!openNow.current) return undefined;
        const timer = setTimeout(() => {
            openNow.current = false;
            navigate(".", { replace: true, state: null }); // a reload doesn't open it again
            pay();
        }, 0);
        return () => clearTimeout(timer);
    }, [navigate, pay]);

    return (
        <Panel title="Pay online">
            {notPaid && <Alert severity="warning" sx={{ mb: 2 }}>{notPaid}</Alert>}
            <Typography sx={{ color: brand.color.inkSoft }}>UPI (GPay, PhonePe, Paytm), debit and credit cards, or net banking.</Typography>
            <Button variant="contained" size="large" fullWidth disabled={busy} onClick={pay} sx={{ mt: 2.5 }}>
                {busy ? "Waiting for your payment…" : `${notPaid ? "Try again: pay" : "Pay"} ${rupees(order.GrandTotal)}`}
            </Button>
            <Box sx={{ display: "flex", gap: 1, mt: 2, fontSize: 13, color: brand.color.inkMuted, lineHeight: 1.5 }}>
                <LockOutlinedIcon sx={{ fontSize: 17, mt: 0.1, flex: "none" }} />
                <span>Paid securely through Razorpay. We never see your card or bank details.</span>
            </Box>
            {order.PayBefore && (
                <Typography variant="body2" sx={{ color: brand.color.inkMuted, mt: 1.5 }}>
                    We hold your items until {formatDate(order.PayBefore, true)}. After that the order is cancelled. <Link component={RouterLink} to={`/account/orders/${no}`}>View order</Link>
                </Typography>
            )}
        </Panel>
    );
}
