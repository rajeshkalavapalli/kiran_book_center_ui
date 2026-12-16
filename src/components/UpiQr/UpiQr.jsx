import { Box, Typography } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { QRCodeSVG } from "qrcode.react";

import { upiPayLink } from "../../configurations/upi";
import { rupees } from "../../configurations/format";

// A UPI QR code for one payment, made in the browser from the UPI ID in admin Settings. Scanning it fills in the
// shop, the amount and the order or request number. Shows nothing until the shop has a real UPI ID.
export default function UpiQr({ amount, note, size = 184 }) {
    const { brand } = useTheme();
    const link = upiPayLink({ amount, note });
    if (!link) return null;
    return (
        <Box sx={{ width: size + 26, maxWidth: "100%", mx: "auto", textAlign: "center" }}>
            {/* Always dark on white with a clear edge, so every phone can read it. */}
            <Box sx={{ p: 1.5, bgcolor: "#FFFFFF", border: `1px solid ${brand.color.lineStrong}`, borderRadius: `${brand.radius.md}px`, lineHeight: 0 }}>
                <QRCodeSVG value={link} size={size} level="M" marginSize={2} bgColor="#FFFFFF" fgColor="#000000" title={`UPI QR code to pay ${rupees(amount)} for ${note}`} style={{ width: "100%", height: "auto" }} />
            </Box>
            <Typography sx={{ fontSize: 13, fontWeight: 700, mt: 1 }}>Scan to pay {rupees(amount)}</Typography>
            <Typography sx={{ fontSize: 12, color: brand.color.inkMuted }}>GPay, PhonePe, Paytm or any UPI app</Typography>
        </Box>
    );
}
