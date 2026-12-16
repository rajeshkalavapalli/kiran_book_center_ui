import { useEffect, useState } from "react";
import { Box, Button, Link, Skeleton, Typography } from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import AttachFileRoundedIcon from "@mui/icons-material/AttachFileRounded";
import { Link as RouterLink, useParams } from "react-router-dom";

import RequestProgress from "../../components/RequestProgress/RequestProgress";
import { StatusStamp } from "../../components/Status/Status";
import { FormError, Panel } from "../../components/Forms/Forms";
import { useAuth } from "../../context/AuthContext";
import { useAccountRefresh } from "../../context/AccountActivityContext";
import { acceptQuote, cancelRequest, choosePayMethod, getRequest, listRequests, markPaymentSent } from "../../services/requests";
import { payOnline } from "../../services/onlinePayment";
import QuotePayment from "./QuotePayment";
import { rupees } from "../../configurations/format";
import { REQUEST_CAN_CANCEL, REQUEST_STATUS_LABEL, formatDate } from "../../configurations/shopRules";

export function RequestsList() {
    const { brand } = useTheme();
    const { customer } = useAuth();
    const [requests, setRequests] = useState(null);

    useEffect(() => {
        let live = true;
        listRequests(customer.CustomerId).then((r) => live && setRequests(r));
        return () => {
            live = false;
        };
    }, [customer.CustomerId]);
    useAccountRefresh(() => listRequests(customer.CustomerId).then(setRequests).catch(() => null)); // live: quotes, payments, dispatch

    return (
        <Box sx={{ display: "grid", gap: 2 }}>
            <Box sx={{ display: "flex", gap: 1.25, flexWrap: "wrap" }}>
                <Button component={RouterLink} to="/request" variant="contained" color="secondary">Request a book</Button>
                <Button component={RouterLink} to="/school-orders" variant="outlined" sx={{ bgcolor: brand.color.card }}>School / college enquiry</Button>
            </Box>
            {!requests ? (
                <Skeleton variant="rounded" height={180} />
            ) : !requests.length ? (
                <Panel>
                    <Typography sx={{ color: brand.color.inkMuted, textAlign: "center", py: 3 }}>You haven't sent any requests yet.</Typography>
                </Panel>
            ) : (
                <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 1.5 }}>
                    {requests.map((r) => (
                        <Box component="li" key={r.RequestNo}>
                            <Box
                                component={RouterLink}
                                to={`/account/requests/${r.RequestNo}`}
                                sx={{
                                    display: "grid",
                                    gridTemplateColumns: "1fr auto auto",
                                    alignItems: "center",
                                    gap: 2,
                                    p: { xs: 2, sm: 2.25 },
                                    bgcolor: brand.color.card,
                                    border: `1px solid ${r.Status === "QUOTED" ? brand.color.amber : brand.color.line}`,
                                    borderRadius: `${brand.radius.md}px`,
                                    textDecoration: "none",
                                    color: brand.color.ink,
                                    "&:hover": { borderColor: brand.color.ink },
                                }}
                            >
                                <Box sx={{ minWidth: 0 }}>
                                    <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, flexWrap: "wrap" }}>
                                        <Typography sx={{ fontFamily: brand.font.mono, fontSize: 13.5 }}>{r.RequestNo}</Typography>
                                        <StatusStamp status={r.Status} label={REQUEST_STATUS_LABEL[r.Status]} />
                                    </Box>
                                    <Typography sx={{ fontWeight: 600, mt: 0.5, fontSize: 14.5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                        {r.RequestType === "BULK" ? `${r.InstitutionName} · ${r.ItemCount} ${r.ItemCount === 1 ? "title" : "titles"}` : r.FirstTitle || "Book list (attached)"}
                                    </Typography>
                                    <Typography variant="body2" sx={{ color: brand.color.inkMuted }}>{r.RequestType === "BULK" ? "Bulk enquiry" : "Book request"} · {formatDate(r.CreatedOn)}</Typography>
                                </Box>
                                <Box sx={{ textAlign: "right" }}>
                                    <Typography sx={{ fontWeight: 700 }}>{r.QuoteTotal != null ? rupees(r.QuoteTotal) : ""}</Typography>
                                    {r.PaymentStatus === "PAID" ? (
                                        <Typography sx={{ fontSize: 12, fontWeight: 600, color: brand.color.success }}>Paid</Typography>
                                    ) : r.Status === "QUOTED" && r.AcceptedOn ? (
                                        <Typography sx={{ fontSize: 12, fontWeight: 600, color: brand.color.amber }}>{r.PayClaimedOn ? "Payment sent" : r.PayMethod === "SHOP" ? "Pay at the shop" : r.PayMethod ? "Waiting for payment" : "Choose how to pay"}</Typography>
                                    ) : null}
                                </Box>
                                <ChevronRightRoundedIcon sx={{ color: brand.color.inkFaint }} />
                            </Box>
                        </Box>
                    ))}
                </Box>
            )}
        </Box>
    );
}

export function RequestDetail() {
    const { brand } = useTheme();
    const { requestNo } = useParams();
    const { customer } = useAuth();
    const [req, setReq] = useState(undefined);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        let live = true;
        getRequest(customer.CustomerId, requestNo)
            .then((r) => live && setReq(r))
            .catch((e) => live && (setReq(null), setError(e.message)));
        return () => {
            live = false;
        };
    }, [customer.CustomerId, requestNo]);
    // Live: a new or revised quote, a confirmed payment, dispatch... What the customer is typing (e.g. the UTR) stays.
    useAccountRefresh(() => getRequest(customer.CustomerId, requestNo).then(setReq).catch(() => null));

    if (req === undefined) return <Skeleton variant="rounded" height={320} />;
    if (!req) return <FormError message={error} />;

    const act = async (fn) => {
        setBusy(true);
        setError("");
        try {
            setReq(await fn(customer.CustomerId, req.RequestNo));
        } catch (e) {
            setError(e.message);
        } finally {
            setBusy(false);
        }
    };

    const c = brand.color;
    const waiting = req.Status === "QUOTED" && !req.AcceptedOn; // a quote the customer has not answered yet
    const quoted = req.QuoteTotal != null;
    const discounted = quoted && req.Items.some((i) => i.DiscountPercent > 0);
    const expired = req.QuoteValidUntil && req.QuoteValidUntil < new Date().toISOString().slice(0, 10);
    const th = { textAlign: "left", fontSize: 11.5, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: brand.color.inkMuted, py: 1, px: 1, borderBottom: `1px solid ${brand.color.lineStrong}` };
    const wide = { xs: "none", sm: "table-cell" }; // on a phone the MRP and discount sit under the title instead
    const td = { py: 1.25, px: 1, borderBottom: `1px solid ${brand.color.steelMist}`, fontSize: 14, verticalAlign: "top" };

    return (
        <Box sx={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 2.5 }}>
            <Box>
                <Link component={RouterLink} to="/account/requests" sx={{ fontSize: 13 }}>← All requests</Link>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mt: 0.75, flexWrap: "wrap" }}>
                    <Typography variant="h3" component="h2" sx={{ fontFamily: brand.font.mono, fontWeight: 500, fontSize: 22 }}>{req.RequestNo}</Typography>
                    <StatusStamp status={req.Status} label={REQUEST_STATUS_LABEL[req.Status]} />
                </Box>
                <Typography variant="body2" sx={{ color: brand.color.inkMuted, mt: 0.5 }}>
                    {req.RequestType === "BULK" ? `Bulk enquiry for ${req.InstitutionName}` : "Book request"} · sent {formatDate(req.CreatedOn, true)}
                </Typography>
            </Box>
            <FormError message={error} />

            {req.Status === "QUOTED" && req.AcceptedOn && req.PaymentStatus !== "PAID" && (
                <QuotePayment
                    req={req}
                    busy={busy}
                    onChoose={(method) => act((c, no) => choosePayMethod(no, method))}
                    onOnline={() =>
                        act(async (c, no) => {
                            if (!(await payOnline(no, { color: brand.color.accent }))) throw new Error("Payment not completed. You can try again.");
                            return getRequest(c, no);
                        })
                    }
                    onSent={(reference) => act((c, no) => markPaymentSent(no, reference))}
                />
            )}

            <RequestProgress req={req} expired={expired}>
                {waiting && (
                    <Box sx={{ display: "flex", gap: 1.25, flexWrap: "wrap" }}>
                        <Button variant="contained" size="large" disabled={busy || expired} onClick={() => act(acceptQuote)} sx={{ bgcolor: c.onDark, color: c.accentDark, "&:hover": { bgcolor: c.white }, "&.Mui-disabled": { bgcolor: alpha(c.accentMist, 0.25), color: c.accentMist } }}>Accept quote</Button>
                        <Button variant="outlined" size="large" disabled={busy} onClick={() => act(cancelRequest)} sx={{ bgcolor: "transparent", color: c.white, borderColor: alpha(c.accentMist, 0.5), "&:hover": { borderColor: c.white, bgcolor: alpha(c.white, 0.08) } }}>No thanks</Button>
                    </Box>
                )}
            </RequestProgress>

            <Panel title={quoted ? "Quote" : "What you asked for"}>
                <Box sx={{ overflowX: "auto" }}>
                    <Box component="table" sx={{ width: "100%", borderCollapse: "collapse", minWidth: discounted ? 0 : 420 }}>
                        <thead>
                            <tr>
                                <Box component="th" sx={th}>Title</Box>
                                <Box component="th" sx={{ ...th, textAlign: "right" }}>Qty</Box>
                                {discounted && <Box component="th" sx={{ ...th, display: wide, textAlign: "right" }}>MRP</Box>}
                                {discounted && <Box component="th" sx={{ ...th, display: wide, textAlign: "right" }}>Discount</Box>}
                                {quoted && <Box component="th" sx={{ ...th, textAlign: "right" }}>Price</Box>}
                                {quoted && <Box component="th" sx={{ ...th, textAlign: "right" }}>Amount</Box>}
                            </tr>
                        </thead>
                        <tbody>
                            {req.Items.map((it) => (
                                <tr key={it.LineNumber}>
                                    <Box component="td" sx={td}>
                                        <Box sx={{ fontWeight: 600 }}>{it.Title}</Box>
                                        <Box sx={{ fontSize: 12.5, color: brand.color.inkMuted }}>{[it.Author, it.Publisher, it.ClassLevel].filter(Boolean).join(" · ")}</Box>
                                        {it.DiscountPercent > 0 && (
                                            <Box sx={{ display: { xs: "block", sm: "none" }, fontSize: 12.5 }}>
                                                <Box component="span" sx={{ color: brand.color.inkMuted }}>MRP {rupees(it.Mrp)}</Box> <Box component="span" sx={{ color: brand.color.success, fontWeight: 700 }}>{Number(it.DiscountPercent)}% off</Box>
                                            </Box>
                                        )}
                                        {it.IsAvailable === false && <Box sx={{ fontSize: 12.5, color: brand.color.danger, fontWeight: 600 }}>Not available</Box>}
                                    </Box>
                                    <Box component="td" sx={{ ...td, textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{it.Qty}</Box>
                                    {discounted && <Box component="td" sx={{ ...td, display: wide, whiteSpace: "nowrap", textAlign: "right" }}>{it.Mrp != null ? rupees(it.Mrp) : "–"}</Box>}
                                    {discounted && <Box component="td" sx={{ ...td, display: wide, whiteSpace: "nowrap", textAlign: "right", color: brand.color.success, fontWeight: 700 }}>{it.DiscountPercent > 0 ? `${Number(it.DiscountPercent)}% off` : "–"}</Box>}
                                    {quoted && <Box component="td" sx={{ ...td, textAlign: "right" }}>{it.QuotedUnitPrice != null ? rupees(it.QuotedUnitPrice) : "–"}</Box>}
                                    {quoted && <Box component="td" sx={{ ...td, textAlign: "right", fontWeight: 600 }}>{it.QuotedUnitPrice != null && it.IsAvailable !== false ? rupees(it.QuotedUnitPrice * it.Qty) : "–"}</Box>}
                                </tr>
                            ))}
                        </tbody>
                    </Box>
                </Box>
                {quoted && (
                    <Box sx={{ mt: 1.5, ml: "auto", maxWidth: 280, fontSize: 14 }}>
                        <Box sx={{ display: "flex", justifyContent: "space-between", py: 0.5 }}><span>{req.QuotePricesExclGst ? "Items (before GST)" : "Items"}</span><span>{rupees(req.QuoteItemsTotal)}</span></Box>
                        {req.QuotePricesExclGst && <Box sx={{ display: "flex", justifyContent: "space-between", py: 0.5 }}><span>GST</span><span>{rupees(req.QuoteGstTotal || 0)}</span></Box>}
                        <Box sx={{ display: "flex", justifyContent: "space-between", py: 0.5 }}><span>Delivery</span><span>{req.QuoteShipping ? rupees(req.QuoteShipping) : "Free"}</span></Box>
                        <Box sx={{ display: "flex", justifyContent: "space-between", py: 0.75, mt: 0.5, borderTop: `1px solid ${brand.color.line}`, fontWeight: 700, fontSize: 16 }}><span>Total (incl. GST)</span><span>{rupees(req.QuoteTotal)}</span></Box>
                    </Box>
                )}
                {req.QuoteNote && <Typography variant="body2" sx={{ mt: 2, p: 1.5, bgcolor: brand.color.surface, borderRadius: `${brand.radius.sm}px` }}><strong>From the shop:</strong> {req.QuoteNote}</Typography>}
                {req.Note && <Typography variant="body2" sx={{ mt: 1.5, color: brand.color.inkMuted }}><strong>Your note:</strong> {req.Note}</Typography>}
                {req.Attachments?.length > 0 && (
                    <Box sx={{ mt: 1.5, display: "flex", gap: 1, flexWrap: "wrap" }}>
                        {req.Attachments.map((a) => (
                            <Box key={a.FileName} sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, px: 1, py: 0.4, border: `1px solid ${brand.color.line}`, borderRadius: `${brand.radius.xs}px`, fontSize: 12.5 }}>
                                <AttachFileRoundedIcon sx={{ fontSize: 15 }} /> {a.FileName}
                            </Box>
                        ))}
                    </Box>
                )}
            </Panel>

            {REQUEST_CAN_CANCEL.includes(req.Status) && req.Status !== "QUOTED" && (
                <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap", fontSize: 14, color: c.inkMuted }}>
                    Changed your mind?
                    <Button size="small" disabled={busy} onClick={() => act(cancelRequest)} sx={{ color: c.danger, px: 1 }}>Cancel this request</Button>
                </Box>
            )}
        </Box>
    );
}
