import { Box } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";

// "Free shipping" or "Delivery charged", as the owner set it on the product. Shows nothing when it isn't known yet.
export default function DeliveryTag({ free, sx }) {
    const { brand } = useTheme();
    if (free == null) return null;
    return (
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.6, fontSize: 12, fontWeight: 700, color: free ? brand.color.success : brand.color.amberDark, ...sx }}>
            <LocalShippingOutlinedIcon sx={{ fontSize: 15 }} /> {free ? "Free shipping" : "Delivery charged"}
        </Box>
    );
}
