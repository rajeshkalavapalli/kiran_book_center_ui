import { useState } from "react";
import { Box, Button, IconButton, Link, TextField, Typography } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import CreditCardRoundedIcon from "@mui/icons-material/CreditCardRounded";
import QrCode2RoundedIcon from "@mui/icons-material/QrCode2Rounded";
import AccountBalanceOutlinedIcon from "@mui/icons-material/AccountBalanceOutlined";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import HourglassTopRoundedIcon from "@mui/icons-material/HourglassTopRounded";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";

import UpiQr from "../../components/UpiQr/UpiQr";
import { settings } from "../../services/shopData";
import { upiPayLink } from "../../configurations/upi";
import { rupees } from "../../configurations/format";
import { cleanUtr, formatDate, utrHint, utrReady } from "../../configurations/shopRules";

// Paying for an accepted quote: choose how → pay → tell the shop → the shop confirms.
// The options come from the API (req.PayOptions): ONLINE (Razorpay, confirmed by itself) when it is switched on, UPI and bank only when the shop has filled in those details
// in admin Settings, "Pay at the shop" only for pickup. The payment details themselves come from the shop's settings.

const OPTIONS = {
    ONLINE: { icon: CreditCardRoundedIcon, title: "Pay online", tag: "Fastest", body: "UPI (GPay, PhonePe, Paytm), cards or net banking. Confirmed at once." },
    UPI: { icon: QrCode2RoundedIcon, title: "UPI", body: "GPay, PhonePe, Paytm or any UPI app. Scan the QR code; the amount is filled in." },
    BANK: { icon: AccountBalanceOutlinedIcon, title: "Bank transfer", body: "NEFT, IMPS or RTGS to the shop's account. Good for school and college payments." },
    SHOP: { icon: StorefrontOutlinedIcon, title: "Pay at the shop", body: "Cash or UPI at the counter when you collect your books." },
};
const STEPS = ["Accept quote", "Choose payment", "Pay", "Shop confirms"];

function Steps({ at }) {
    const { brand } = useTheme();
    return (
        <Box component="ol" sx={{ listStyle: "none", m: 0, p: 0, display: "flex", alignItems: "center", flexWrap: "wrap", gap: 1, mb: 2.25 }}>
            {STEPS.map((label, i) => {
                const done = i < at;
                const on = i === at;
                return (
                    <Box component="li" key={label} sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                        {i > 0 && <Box sx={{ width: { xs: 10, sm: 22 }, height: 1.5, bgcolor: brand.color.lineStrong }} />}
                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, fontSize: 12.5, fontWeight: 700, color: done || on ? brand.color.ink : brand.color.inkMuted }}>
                            <Box sx={{ width: 22, height: 22, borderRadius: "50%", display: "grid", placeItems: "center", fontSize: 11.5, bgcolor: on ? brand.color.accent : done ? brand.color.ink : brand.color.surface, color: on || done ? brand.color.white : brand.color.inkMuted }}>
                                {done ? <CheckRoundedIcon sx={{ fontSize: 14 }} /> : i + 1}
                            </Box>
                            <Box component="span" sx={{ display: { xs: on ? "inline" : "none", sm: "inline" } }}>{label}</Box>
                        </Box>
                    </Box>
                );
            })}
        </Box>
    );
}

// One "label · value [copy]" row of the payment details.
function DetailRow({ label, value, mono, copy, big }) {
    const { brand } = useTheme();
    const [copied, setCopied] = useState(false);
    const doCopy = async () => {
        try {
            await navigator.clipboard.writeText(String(value));
            setCopied(true);
            setTimeout(() => setCopied(false), 1600);
        } catch {
            // clipboard blocked: the value is still on screen to copy by hand
        }
    };
    return (
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2, py: 1.1, borderBottom: `1px dashed ${brand.color.line}` }}>
            <Typography sx={{ fontSize: 13.5, color: brand.color.inkMuted }}>{label}</Typography>
            <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, minWidth: 0 }}>
                <Box component="span" sx={{ fontFamily: big ? brand.font.display : mono ? brand.font.mono : brand.font.body, fontSize: big ? 26 : mono ? 13.5 : 14, fontWeight: big ? 600 : 500, wordBreak: "break-all", textAlign: "right" }}>{value}</Box>
                {copy && (
                    <IconButton size="small" onClick={doCopy} aria-label={`Copy ${label}`}>
                        {copied ? <CheckRoundedIcon sx={{ fontSize: 16, color: brand.color.success }} /> : <ContentCopyRoundedIcon sx={{ fontSize: 15 }} />}
                    </IconButton>
                )}
            </Box>
        </Box>
    );
}

export default function QuotePayment({ req, busy, onChoose, onOnline, onSent }) {
    const { brand } = useTheme();
    const [changing, setChanging] = useState(false);
    const [picked, setPicked] = useState(req.PayMethod || req.PayOptions?.[0] || "");
    const [reference, setReference] = useState("");

    const options = req.PayOptions || [];
    const amount = rupees(req.QuoteTotal);
    const view = !req.PayMethod || changing ? "choose" : req.PayMethod === "SHOP" ? "shop" : req.PayClaimedOn ? "sent" : "pay";
    const step = view === "choose" ? 1 : view === "pay" ? 2 : 3;
    const lines = (req.Items || []).filter((i) => i.QuotedUnitPrice != null && i.IsAvailable !== false);
    const books = lines.reduce((n, i) => n + i.Qty, 0);
    const shopPhone = settings["shop.phone2"] || settings["shop.phone"];

    const choose = async () => {
        if (picked === "ONLINE") {
            await onOnline();
            return;
        }
        await onChoose(picked);
        setChanging(false);
    };
    const change = () => {
        setPicked(req.PayMethod || options[0] || "");
        setChanging(true);
    };
    const changeLink = options.length > 1 || req.PayClaimedOn ? (
        <Link component="button" type="button" onClick={change} sx={{ fontSize: 13, fontWeight: 700 }}>Change payment method</Link>
    ) : null;

    const card = { bgcolor: brand.color.card, border: `1px solid ${brand.color.line}`, borderRadius: `${brand.radius.md}px` };

    let main;
    if (!options.length) {
        main = (
            <>
                <Typography variant="h3" component="h3" sx={{ fontSize: 22 }}>The shop will share payment details</Typography>
                <Typography sx={{ color: brand.color.inkMuted, mt: 0.75 }}>
                    Online payment details aren&rsquo;t set up yet. {shopPhone ? `Please call or WhatsApp ${shopPhone} to pay for ${req.RequestNo}.` : "The shop will contact you to take the payment."}
                </Typography>
            </>
        );
    } else if (view === "choose") {
        main = (
            <>
                <Typography variant="h3" component="h3" sx={{ fontSize: 24 }}>How would you like to pay?</Typography>
                <Typography sx={{ color: brand.color.inkMuted, mt: 0.5 }}>Pick one. You can change it until the shop confirms your payment.</Typography>
                <Box role="radiogroup" aria-label="Payment method" sx={{ display: "grid", gap: 1.25, mt: 2.25 }}>
                    {options.map((key) => {
                        const o = OPTIONS[key];
                        const on = picked === key;
                        const Icon = o.icon;
                        return (
                            <Box
                                key={key}
                                role="radio"
                                aria-checked={on}
                                tabIndex={0}
                                onClick={() => setPicked(key)}
                                onKeyDown={(e) => (e.key === " " || e.key === "Enter") && (e.preventDefault(), setPicked(key))}
                                sx={{
                                    display: "grid",
                                    gridTemplateColumns: "44px 1fr auto",
                                    gap: 1.75,
                                    alignItems: "center",
                                    p: 1.75,
                                    cursor: "pointer",
                                    borderRadius: `${brand.radius.md}px`,
                                    border: on ? `1.5px solid ${brand.color.accent}` : `1px solid ${brand.color.lineStrong}`,
                                    bgcolor: on ? brand.color.accentMist : brand.color.card,
                                    transition: `border-color ${brand.motion.fast}, background-color ${brand.motion.fast}`,
                                    "&:hover": { borderColor: brand.color.accent },
                                    "&:focus-visible": { outline: `2px solid ${brand.color.accent}`, outlineOffset: 2 },
                                }}
                            >
                                <Box sx={{ width: 44, height: 44, borderRadius: "12px", display: "grid", placeItems: "center", bgcolor: on ? brand.color.accent : brand.color.surface, color: on ? brand.color.white : brand.color.accent }}>
                                    <Icon sx={{ fontSize: 22 }} />
                                </Box>
                                <Box sx={{ minWidth: 0 }}>
                                    <Typography sx={{ fontWeight: 700, fontSize: 15 }}>
                                        {key === "UPI" && options.includes("ONLINE") ? "Pay to the shop's UPI ID" : o.title}
                                        {o.tag && <Box component="span" sx={{ ml: 1, px: 1, py: 0.2, borderRadius: 999, fontSize: 11, fontWeight: 800, color: brand.color.success, bgcolor: brand.color.successMist, verticalAlign: 2 }}>{o.tag}</Box>}
                                    </Typography>
                                    <Typography sx={{ fontSize: 12.5, color: brand.color.inkMuted, mt: 0.25 }}>{o.body}</Typography>
                                </Box>
                                <Box sx={{ width: 20, height: 20, borderRadius: "50%", border: on ? `6px solid ${brand.color.accent}` : `2px solid ${brand.color.lineStrong}`, bgcolor: brand.color.card }} />
                            </Box>
                        );
                    })}
                </Box>
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2, flexWrap: "wrap", mt: 2.5, pt: 2, borderTop: `1px solid ${brand.color.line}` }}>
                    <Typography sx={{ color: brand.color.inkMuted }}>
                        Amount to pay <Box component="strong" sx={{ color: brand.color.ink, fontSize: 16 }}>{amount}</Box>
                    </Typography>
                    <Box sx={{ display: "flex", gap: 1 }}>
                        {changing && <Button variant="outlined" disabled={busy} onClick={() => setChanging(false)}>Back</Button>}
                        <Button variant="contained" disabled={busy || !picked} onClick={choose}>{busy && picked === "ONLINE" ? "Waiting for your payment…" : picked === "SHOP" ? "Confirm" : "Continue to pay"}</Button>
                    </Box>
                </Box>
            </>
        );
    } else if (view === "pay") {
        const upi = req.PayMethod === "UPI";
        const upiLink = upi ? upiPayLink({ amount: req.QuoteTotal, note: req.RequestNo }) : "";
        main = (
            <>
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 1, flexWrap: "wrap" }}>
                    <Typography variant="h3" component="h3" sx={{ fontSize: 24 }}>Pay {amount} by {upi ? "UPI" : "bank transfer"}</Typography>
                    {changeLink}
                </Box>
                <Box sx={{ mt: 2, display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: upiLink ? "210px minmax(0, 1fr)" : "minmax(0, 1fr)" }, gap: { xs: 2, sm: 3 }, alignItems: "center" }}>
                    {upiLink && <UpiQr amount={req.QuoteTotal} note={req.RequestNo} />}
                    <Box sx={{ minWidth: 0 }}>
                        <DetailRow label="Amount" value={amount} big />
                        {upi ? (
                            <>
                                <DetailRow label="UPI ID" value={settings["payment.upiId"]} mono copy />
                                {settings["payment.upiName"] && <DetailRow label="Pay to" value={settings["payment.upiName"]} />}
                            </>
                        ) : (
                            <>
                                <DetailRow label="Bank" value={settings["payment.bankName"]} />
                                <DetailRow label="Account name" value={settings["payment.bankHolder"]} />
                                <DetailRow label="Account number" value={settings["payment.bankAccount"]} mono copy />
                                <DetailRow label="IFSC" value={settings["payment.bankIfsc"]} mono copy />
                            </>
                        )}
                        <DetailRow label="Add this in the payment note" value={req.RequestNo} mono copy />
    </Box>
                </Box>
                {upiLink && (
                    <Button component="a" href={upiLink} variant="outlined" startIcon={<QrCode2RoundedIcon />} sx={{ mt: 2, display: { xs: "inline-flex", md: "none" } }}>
                        Open a UPI app
                    </Button>
                )}
                <TextField
                    label={upi ? "UPI reference (UTR)" : "Bank reference (UTR)"}
                    required
                    value={reference}
                    onChange={(e) => setReference(cleanUtr(e.target.value, upi))}
                    helperText={utrHint(reference, upi)}
                    slotProps={{ htmlInput: { inputMode: upi ? "numeric" : "text", autoComplete: "off" } }}
                    fullWidth
                    sx={{ mt: 2.5 }}
                />
                <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", mt: 2 }}>
                    <Button variant="contained" size="large" disabled={busy || !utrReady(reference, upi)} onClick={() => onSent(reference)}>I&rsquo;ve paid {amount}</Button>
                </Box>
                <Typography variant="body2" sx={{ color: brand.color.inkMuted, mt: 1.5 }}>
                    Paying later is fine: this page keeps the details. Tap &ldquo;I&rsquo;ve paid&rdquo; once the money has gone.
                </Typography>
            </>
        );
    } else if (view === "sent") {
        main = (
            <>
                <Box sx={{ display: "flex", gap: 2, alignItems: "flex-start", p: 2.25, borderRadius: `${brand.radius.md}px`, bgcolor: brand.color.amberMist, border: `1px solid ${brand.color.amber}` }}>
                    <Box sx={{ width: 40, height: 40, flex: "none", borderRadius: "50%", display: "grid", placeItems: "center", bgcolor: brand.color.card, color: brand.color.amber }}>
                        <HourglassTopRoundedIcon />
                    </Box>
                    <Box>
                        <Typography variant="h4" component="h3">Payment sent · waiting for the shop to confirm</Typography>
                        <Typography sx={{ color: brand.color.inkSoft, mt: 0.5, fontSize: 14 }}>
                            You told the shop on {formatDate(req.PayClaimedOn, true)} that you paid {amount} by {req.PayMethod === "UPI" ? "UPI" : "bank transfer"}
                            {req.PayClaimRef ? <> (ref <Box component="span" sx={{ fontFamily: brand.font.mono }}>{req.PayClaimRef}</Box>)</> : null}. The shop checks its account and confirms. You don&rsquo;t need to call.
                        </Typography>
                    </Box>
                </Box>
                <Box sx={{ mt: 1.5 }}>{changeLink && <Typography variant="body2" sx={{ color: brand.color.inkMuted }}>Paid a different way? {changeLink}</Typography>}</Box>
            </>
        );
    } else {
        main = (
            <>
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 1, flexWrap: "wrap" }}>
                    <Typography variant="h3" component="h3" sx={{ fontSize: 24 }}>Pay {amount} at the shop</Typography>
                    {changeLink}
                </Box>
                <Typography sx={{ color: brand.color.inkSoft, mt: 1 }}>
                    Pay by cash or UPI at the counter when you collect. Mention <Box component="strong" sx={{ fontFamily: brand.font.mono, fontWeight: 600 }}>{req.RequestNo}</Box>. The shop marks your books ready once the payment is taken.
                </Typography>
                {settings["shop.addressLine1"] && (
                    <Typography variant="body2" sx={{ color: brand.color.inkMuted, mt: 1.5 }}>
                        {[settings["shop.addressLine1"], settings["shop.addressLine2"], settings["shop.city"]].filter(Boolean).join(", ")}
                        {settings["shop.hours"] ? ` · ${settings["shop.hours"]}` : ""}
                    </Typography>
                )}
            </>
        );
    }

    return (
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 1.5fr) minmax(0, 1fr)" }, gap: 2.5, alignItems: "start" }}>
            <Box sx={{ ...card, p: { xs: 2.25, sm: 3 } }}>
                <Steps at={step} />
                {main}
            </Box>
            <Box sx={{ ...card, p: { xs: 2.25, sm: 2.75 } }}>
                <Typography variant="h5" component="h3" sx={{ mb: 1 }}>Your quote</Typography>
                <Box sx={{ display: "flex", justifyContent: "space-between", py: 0.75, color: brand.color.inkSoft, fontSize: 14 }}>
                    <span>{lines.length} {lines.length === 1 ? "title" : "titles"} · {books} {books === 1 ? "book" : "books"}</span>
                    <span>{rupees(req.QuoteItemsTotal)}</span>
                </Box>
                {req.QuotePricesExclGst && (
                    <Box sx={{ display: "flex", justifyContent: "space-between", py: 0.75, color: brand.color.inkSoft, fontSize: 14 }}>
                        <span>GST</span>
                        <span>{rupees(req.QuoteGstTotal || 0)}</span>
                    </Box>
                )}
                <Box sx={{ display: "flex", justifyContent: "space-between", py: 0.75, color: brand.color.inkSoft, fontSize: 14 }}>
                    <span>{req.FulfilmentType === "PICKUP" ? "Pickup at the shop" : "Delivery"}</span>
                    <span>{req.QuoteShipping ? rupees(req.QuoteShipping) : "Free"}</span>
                </Box>
                <Box sx={{ display: "flex", justifyContent: "space-between", pt: 1.25, mt: 0.75, borderTop: `1.5px solid ${brand.color.ink}`, fontWeight: 800, fontSize: 17 }}>
                    <span>{req.QuotePricesExclGst ? "Total" : "Total (incl. GST)"}</span>
                    <span>{amount}</span>
                </Box>
                <Box sx={{ display: "flex", gap: 1, mt: 2, p: 1.5, borderRadius: `${brand.radius.sm}px`, bgcolor: brand.color.surface, fontSize: 12.5, color: brand.color.inkSoft, lineHeight: 1.5 }}>
                    <LockOutlinedIcon sx={{ fontSize: 16, mt: 0.2, flex: "none" }} />
                    <span>Pay only to the {settings["shop.name"] || "shop"} details shown here. The shop confirms every payment and issues your GST invoice as soon as it does.</span>
                </Box>
            </Box>
        </Box>
    );
}
