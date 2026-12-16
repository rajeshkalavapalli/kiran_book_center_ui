import { Box } from "@mui/material";
import { useTheme } from "@mui/material/styles";

import { toneOf } from "../../configurations/shopRules";

// Status pill: soft tint, coloured dot, plain words.
export function StatusStamp({ status, label }) {
    const { brand } = useTheme();
    const c = brand.color;
    const tone = {
        info: ["#1D4ED8", "#EEF3FF"],
        action: [c.amberDark, c.amberMist],
        progress: [c.steelDark, c.steelMist],
        done: [c.accentDark, c.accentMist],
        muted: [c.inkMuted, c.surface],
    }[toneOf(status)];
    return (
        <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 0.75, px: 1.1, height: 24, borderRadius: `${brand.radius.pill}px`, color: tone[0], bgcolor: tone[1], fontSize: 12, fontWeight: 700, whiteSpace: "nowrap" }}>
            <Box component="span" sx={{ width: 6, height: 6, borderRadius: "50%", bgcolor: tone[0] }} />
            {label}
        </Box>
    );
}
