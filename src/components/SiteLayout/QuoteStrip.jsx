import { useEffect, useState } from "react";
import { Box, Button, IconButton, Typography } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import RequestQuoteOutlinedIcon from "@mui/icons-material/RequestQuoteOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import { Link as RouterLink, useLocation } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import { useAccountRefresh } from "../../context/AccountActivityContext";
import { listRequests } from "../../services/requests";
import { rupees } from "../../configurations/format";
import { Shell } from "../Common/Common";

// Slim strip under the header for a signed-in customer whose quote needs them:
//   a quote is ready to accept, or an accepted quote is waiting for their payment.
// Checked again on every page change and whenever the shop changes one of the customer's requests (live check). Hidden on the requests pages themselves.
// Once the customer opens a request (or closes the strip with ×) that quote is not shown again on this device,
// unless the shop sends a revised quote with a different total.
const SEEN = "kbcQuotesSeen";
const seenKey = (r) => `${r.RequestNo}:${r.QuoteTotal}`;
const readSeen = () => {
    try {
        const list = JSON.parse(localStorage.getItem(SEEN) || "[]");
        return Array.isArray(list) ? list : [];
    } catch {
        return [];
    }
};
const saveSeen = (keys) => localStorage.setItem(SEEN, JSON.stringify(keys.slice(-50)));
const todayInIndia = () => new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10);

export default function QuoteStrip() {
    const { brand } = useTheme();
    const { customer } = useAuth();
    const { pathname } = useLocation();
    const [requests, setRequests] = useState([]);
    const [seen, setSeen] = useState(readSeen);
    const [refreshKey, setRefreshKey] = useState(0);
    useAccountRefresh(() => setRefreshKey((n) => n + 1)); // a quote sent while the customer is on any page shows up here

    useEffect(() => {
        if (!customer) {
            setRequests([]);
            return undefined;
        }
        let live = true;
        listRequests()
            .then((rows) => live && setRequests(Array.isArray(rows) ? rows : []))
            .catch(() => null); // the strip is a hint; a failed check just shows nothing
        return () => {
            live = false;
        };
    }, [customer, pathname, refreshKey]);

    // Opening a request page counts as having seen its quote.
    const openedNo = (pathname.match(/^\/account\/requests\/([^/]+)/) || [])[1];
    useEffect(() => {
        if (!openedNo) return;
        const r = requests.find((x) => x.RequestNo === decodeURIComponent(openedNo).toUpperCase());
        if (!r || r.QuoteTotal == null || seen.includes(seenKey(r))) return;
        const next = [...seen, seenKey(r)];
        saveSeen(next);
        setSeen(next);
    }, [openedNo, requests, seen]);

    const today = todayInIndia();
    const ready = requests.filter((r) => r.Status === "QUOTED" && !r.AcceptedOn && r.QuoteTotal != null && !(r.QuoteValidUntil && String(r.QuoteValidUntil).slice(0, 10) < today));
    const toPay = requests.filter((r) => r.Status === "QUOTED" && r.AcceptedOn && r.PaymentStatus !== "PAID" && !r.PayClaimedOn && r.PayMethod !== "SHOP");
    const unseen = (rows) => rows.filter((r) => !seen.includes(seenKey(r)));
    const readyNew = unseen(ready);
    const list = readyNew.length ? readyNew : unseen(toPay);

    if (!customer || !list.length || pathname.startsWith("/account/requests")) return null;

    const one = list.length === 1 ? list[0] : null;
    const text = readyNew.length
        ? one
            ? <>Your quote for <Box component="strong" sx={{ fontFamily: brand.font.mono, fontWeight: 600 }}>{one.RequestNo}</Box> is ready · {rupees(one.QuoteTotal)}</>
            : `${list.length} quotes are ready for you`
        : one
          ? <>Quote <Box component="strong" sx={{ fontFamily: brand.font.mono, fontWeight: 600 }}>{one.RequestNo}</Box> is waiting for your payment · {rupees(one.QuoteTotal)}</>
          : `${list.length} accepted quotes are waiting for your payment`;
    const to = one ? `/account/requests/${one.RequestNo}` : "/account/requests";
    const dismiss = () => {
        const next = [...seen, ...list.map(seenKey)];
        saveSeen(next);
        setSeen(next);
    };

    return (
        <Box role="status" sx={{ bgcolor: brand.color.amberMist, borderBottom: `1px solid ${brand.color.amber}` }}>
            <Shell sx={{ py: 0.9, display: "flex", alignItems: "center", gap: 1.5 }}>
                <RequestQuoteOutlinedIcon sx={{ color: brand.color.amber, fontSize: 20, flex: "none" }} />
                <Typography sx={{ fontSize: 14, color: brand.color.ink, flex: 1, minWidth: 0 }}>{text}</Typography>
                <Button component={RouterLink} to={to} size="small" variant="contained" startIcon={<VisibilityOutlinedIcon />} sx={{ minHeight: 32, flex: "none" }}>
                    View
                </Button>
                <IconButton size="small" onClick={dismiss} aria-label="Hide this message" sx={{ flex: "none" }}>
                    <CloseRoundedIcon sx={{ fontSize: 18 }} />
                </IconButton>
            </Shell>
        </Box>
    );
}
