// Shop rules shared by checkout, orders and requests. Values mirror the database CHECK lists.
export const INDIAN_STATES = [
    "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh",
    "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir",
    "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya",
    "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
    "Uttar Pradesh", "Uttarakhand", "West Bengal",
];

export const isMobile = (v) => /^[6-9]\d{9}$/.test(String(v || "").trim());
export const isPincode = (v) => /^[1-9]\d{5}$/.test(String(v || "").trim());
export const isEmail = (v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v).trim());
export const isGstin = (v) => !v || /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(String(v).trim().toUpperCase());

// The UTR the customer types after paying: a UPI payment shows a 12-digit number; a bank transfer (NEFT, IMPS, RTGS)
// shows 12 to 22 letters and numbers. The API checks the same rule.
export const cleanUtr = (v, upi = true) => (upi ? String(v).replace(/\D/g, "").slice(0, 12) : String(v).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 22));
export const utrReady = (v, upi = true) => (upi ? /^\d{12}$/ : /^[A-Z0-9]{12,22}$/).test(String(v || ""));
export const utrHint = (v, upi = true) =>
    upi
        ? `The 12-digit number in your UPI app (Transaction details → UPI ref / UTR). ${v.length ? `${v.length} of 12 digits.` : ""}`.trim()
        : `The reference (UTR) in your bank app, 12 to 22 letters and numbers. ${v.length ? `${v.length} typed.` : ""}`.trim();

export const PAYMENT_LABEL = { COD: "Cash on delivery", UPI_LATER: "UPI", RAZORPAY: "Online payment" };
// An order the customer still has to pay for before we pack it (online, or to the shop's UPI ID).
// "Sent" = they paid to the UPI ID and said so, and the shop is checking. Online payments are confirmed by themselves.
export const awaitingPayment = (o) => ["RAZORPAY", "UPI_LATER"].includes(o.PaymentMethod) && o.PaymentStatus === "PENDING" && o.Status !== "CANCELLED";
export const paymentSent = (o) => o.PaymentMethod === "UPI_LATER" && awaitingPayment(o) && Boolean(o.PaymentSentOn);
export const PAYMENT_STATUS_LABEL = { PENDING: "Payment pending", PAID: "Paid", REFUNDED: "Refunded" };

// Order steps the customer sees, per fulfilment type.
export const ORDER_STEPS = {
    DELIVERY: ["PLACED", "CONFIRMED", "PACKED", "SHIPPED", "DELIVERED"],
    PICKUP: ["PLACED", "CONFIRMED", "READY_FOR_PICKUP", "PICKED_UP"],
};
export const ORDER_STATUS_LABEL = {
    PLACED: "Order placed",
    CONFIRMED: "Confirmed",
    PACKED: "Packed",
    SHIPPED: "Shipped",
    DELIVERED: "Delivered",
    READY_FOR_PICKUP: "Ready for pickup",
    PICKED_UP: "Collected from the shop",
    CANCELLED: "Cancelled",
};
// The customer may cancel until the parcel is packed / ready.
export const CUSTOMER_CAN_CANCEL = ["PLACED", "CONFIRMED"];

export const REQUEST_STEPS = {
    DELIVERY: ["SUBMITTED", "UNDER_REVIEW", "QUOTED", "PAID", "DISPATCHED", "DELIVERED"],
    PICKUP: ["SUBMITTED", "UNDER_REVIEW", "QUOTED", "PAID", "READY_FOR_PICKUP", "PICKED_UP"],
};
export const REQUEST_STATUS_LABEL = {
    SUBMITTED: "Submitted",
    UNDER_REVIEW: "Under review",
    QUOTED: "Quote ready",
    PAID: "Paid",
    DISPATCHED: "Dispatched",
    DELIVERED: "Delivered",
    READY_FOR_PICKUP: "Ready for pickup",
    PICKED_UP: "Collected from the shop",
    REJECTED: "Not available",
    CANCELLED: "Cancelled",
};
export const REQUEST_CAN_CANCEL = ["SUBMITTED", "UNDER_REVIEW", "QUOTED"];

// Status chip tone.
export const toneOf = (status) =>
    ({
        PLACED: "info", SUBMITTED: "info", UNDER_REVIEW: "info", CONFIRMED: "info",
        QUOTED: "action", PACKED: "progress", SHIPPED: "progress", DISPATCHED: "progress", READY_FOR_PICKUP: "action", PAID: "progress",
        DELIVERED: "done", PICKED_UP: "done",
        CANCELLED: "muted", REJECTED: "muted",
    })[status] || "info";

export const formatDate = (iso, withTime = false) =>
    iso
        ? new Date(iso).toLocaleString("en-IN", withTime ? { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" } : { day: "numeric", month: "short", year: "numeric" })
        : "";

// "17 to 20 Dec": the order day plus the usual days of its delivery zone (admin → Settings → Delivery charges, e.g. "4-7").
// An estimate only, so empty for pickup, unpaid, cancelled and delivered orders, and when the zone has no days filled in.
export const deliveryEstimate = (o) => {
    const days = (String(o.EtaDays || "").match(/\d+/g) || []).map(Number);
    if (!days.length || o.FulfilmentType !== "DELIVERY" || awaitingPayment(o) || ["CANCELLED", "DELIVERED"].includes(o.Status)) return "";
    const day = (n) => {
        const d = new Date(o.PlacedOn);
        d.setDate(d.getDate() + n);
        return d;
    };
    const short = (d) => d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
    const from = day(days[0]);
    const to = day(days[days.length - 1]);
    if (short(from) === short(to)) return short(to);
    return `${from.getMonth() === to.getMonth() ? from.getDate() : short(from)} to ${short(to)}`;
};
