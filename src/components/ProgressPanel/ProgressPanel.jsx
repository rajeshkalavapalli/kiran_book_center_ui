import { Box, Link, Typography } from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import OpenInNewRoundedIcon from "@mui/icons-material/OpenInNewRounded";

// The maroon status panel of an order or a request: a headline, one fact on the right (e.g. the estimated delivery),
// the courier details once shipped, and the steps in one line with the time each was reached.
//   steps / labels / icons   the fixed steps, and the words and icon of each status
//   ended                    true when it was cancelled or refused: the line stops there
//   aside                    ["Estimated delivery", "14-16 Dec"] or nothing
//   children                 buttons, when the customer has something to decide
export default function ProgressPanel({ steps, labels, icons, status, history, ended = false, headline, next, note, aside, courier, children }) {
    const { brand } = useTheme();
    const c = brand.color;
    const reachedAt = {};
    history.forEach((h) => {
        reachedAt[h.Status] ??= h.ChangedOn;
    });
    const at = ended ? Math.max(...steps.map((s, i) => (reachedAt[s] ? i : -1))) : steps.indexOf(status);
    const shown = ended ? [...steps.slice(0, at + 1), status] : steps;
    const last = shown.length - 1;
    const twoRows = shown.length > 5; // too many to read side by side on a phone, so three in a row there
    const soft = c.accentMist;
    const quiet = alpha(c.accentMist, 0.4);

    return (
        <Box sx={{ bgcolor: c.accentDark, color: c.white, borderRadius: `${brand.radius.lg}px`, p: { xs: 2.5, sm: 4 }, boxShadow: brand.shadow.lift }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 3, flexWrap: "wrap", px: { xs: 0.5, sm: 0 } }}>
                <Box sx={{ maxWidth: 480 }}>
                    <Typography variant="h1" component="h2" sx={{ color: c.white, fontWeight: 500, fontSize: "clamp(1.8rem, 3.6vw, 2.6rem)" }}>{headline}</Typography>
                    {next && <Typography sx={{ color: soft, mt: 1.25, lineHeight: 1.6 }}>{next}</Typography>}
                    {note && <Typography sx={{ mt: 1, fontSize: 14.5, overflowWrap: "anywhere" }}>From the shop: {note}</Typography>}
                </Box>
                {aside && (
                    <Box>
                        <Typography sx={{ fontSize: 13, color: soft }}>{aside[0]}</Typography>
                        <Typography sx={{ fontFamily: brand.font.display, fontSize: 26, lineHeight: 1.3, color: c.onDark }}>{aside[1]}</Typography>
                    </Box>
                )}
            </Box>

            {children && <Box sx={{ mt: 3 }}>{children}</Box>}

            {courier?.TrackingNo && (
                <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: 3, rowGap: 1, mt: 3, px: 2, py: 1.5, border: `1px solid ${quiet}`, borderRadius: `${brand.radius.sm}px`, fontSize: 14 }}>
                    <Box sx={{ fontWeight: 700 }}>{courier.CourierName}</Box>
                    <Box sx={{ color: soft, overflowWrap: "anywhere" }}>Tracking no. <Box component="span" sx={{ color: c.white, fontWeight: 600 }}>{courier.TrackingNo}</Box></Box>
                    {courier.TrackingUrl && (
                        <Link href={courier.TrackingUrl} target="_blank" rel="noopener noreferrer" sx={{ color: c.onDark, display: "inline-flex", alignItems: "center", gap: 0.5, ml: { sm: "auto" } }}>
                            Track with the courier <OpenInNewRoundedIcon sx={{ fontSize: 16 }} />
                        </Link>
                    )}
                </Box>
            )}

            <Box component="ol" aria-label="Progress" sx={{ listStyle: "none", m: 0, mt: { xs: 3.5, sm: 4.5 }, p: 0, display: "grid", rowGap: 3, gridTemplateColumns: { xs: `repeat(${twoRows ? 3 : shown.length}, minmax(0, 1fr))`, sm: `repeat(${shown.length}, minmax(0, 1fr))` }, maxWidth: ended ? shown.length * 170 : "none" }}>
                {shown.map((step, i) => {
                    const stop = ended && i === last;
                    const done = !stop && i <= at;
                    const current = ended ? stop : i === at;
                    const Icon = stop ? CloseRoundedIcon : icons[step] || CheckRoundedIcon;
                    return (
                        <Box component="li" key={step} aria-current={current ? "step" : undefined} sx={{ position: "relative", textAlign: "center", px: 0.25 }}>
                            {i < last && <Box aria-hidden sx={{ display: { xs: twoRows && i % 3 === 2 ? "none" : "block", sm: "block" }, position: "absolute", top: { xs: 18, sm: 23 }, left: "50%", width: "100%", borderTop: i < at ? `2px solid ${c.onDark}` : `2px dotted ${quiet}` }} />}
                            <Box
                                aria-hidden
                                sx={{
                                    position: "relative",
                                    zIndex: 1,
                                    width: { xs: 38, sm: 48 },
                                    height: { xs: 38, sm: 48 },
                                    mx: "auto",
                                    borderRadius: "50%",
                                    display: "grid",
                                    placeItems: "center",
                                    bgcolor: stop ? c.white : done ? c.onDark : c.accentDark,
                                    color: stop || done ? c.accentDark : soft,
                                    border: `1.5px solid ${stop ? c.white : done ? c.onDark : quiet}`,
                                    boxShadow: current ? `0 0 0 6px ${c.accent}` : "none",
                                }}
                            >
                                <Icon sx={{ fontSize: { xs: 19, sm: 23 } }} />
                            </Box>
                            <Typography sx={{ mt: 1.5, fontSize: { xs: twoRows ? 12.5 : 11.5, sm: 14 }, lineHeight: 1.3, fontWeight: current ? 700 : 600, color: done || stop ? c.white : soft }}>{labels[step]}</Typography>
                            {(done || stop) && reachedAt[step] && (
                                <Typography sx={{ mt: 0.4, fontSize: { xs: 11, sm: 12.5 }, lineHeight: 1.35, color: soft }}>
                                    {new Date(reachedAt[step]).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                                </Typography>
                            )}
                        </Box>
                    );
                })}
            </Box>
        </Box>
    );
}
