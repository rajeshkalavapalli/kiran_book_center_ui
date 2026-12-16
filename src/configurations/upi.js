import { settings } from "../services/shopData";

// The shop's UPI ID from admin Settings, or "" until the owner has saved a real one
// (the first install has "[PLACEHOLDER] ...", which must never reach a customer).
export const shopUpiId = () => {
    const id = String(settings["payment.upiId"] || "").trim();
    return /^[\w.-]{2,}@[a-zA-Z][\w]*$/.test(id) ? id : "";
};

// The standard UPI payment link (NPCI format). As a QR code or a button it opens any UPI app with the
// shop, the exact amount and the order or request number filled in. The @ stays as it is: some apps don't decode it.
export const upiPayLink = ({ amount, note }) => {
    const id = shopUpiId();
    if (!id || !(Number(amount) > 0)) return "";
    const name = settings["payment.upiName"] || settings["shop.name"] || "";
    return `upi://pay?pa=${id}&pn=${encodeURIComponent(name)}&am=${Number(amount).toFixed(2)}&cu=INR&tn=${encodeURIComponent(note || "")}`;
};
