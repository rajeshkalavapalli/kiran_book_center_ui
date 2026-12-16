import { Box } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";

// Where the customer is while ordering: Checkout → Payment → Confirmation. at = current step (0, 1, 2).
// pay = false for cash orders, which have no payment step.
export default function CheckoutSteps({ at, pay = true, sx }) {
    const { brand } = useTheme();
    const steps = [["Checkout", 0], pay && ["Payment", 1], ["Confirmation", 2]].filter(Boolean);
    return (
        <Box component="ol" aria-label="Order steps" sx={{ listStyle: "none", m: 0, p: 0, display: "flex", alignItems: "center", gap: { xs: 0.75, sm: 1.25 }, ...sx }}>
            {steps.map(([label, step], i) => {
                const on = step === at;
                const done = step < at || (on && at === 2);
                return (
                    <Box component="li" key={label} aria-current={on ? "step" : undefined} sx={{ display: "flex", alignItems: "center", gap: { xs: 0.75, sm: 1.25 } }}>
                        {i > 0 && <Box aria-hidden sx={{ width: { xs: 12, sm: 36 }, height: 1.5, bgcolor: brand.color.lineStrong }} />}
                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, fontSize: 13, fontWeight: 700, color: on || done ? brand.color.ink : brand.color.inkMuted }}>
                            <Box aria-hidden sx={{ width: 22, height: 22, borderRadius: "50%", display: "grid", placeItems: "center", fontSize: 11.5, bgcolor: done ? brand.color.ink : on ? brand.color.accent : brand.color.surface, color: on || done ? brand.color.white : brand.color.inkMuted }}>
                                {done ? <CheckRoundedIcon sx={{ fontSize: 14 }} /> : i + 1}
                            </Box>
                            {label}
                        </Box>
                    </Box>
                );
            })}
        </Box>
    );
}
