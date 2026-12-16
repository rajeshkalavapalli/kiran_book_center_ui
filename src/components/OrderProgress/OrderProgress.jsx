import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import ShoppingBagOutlinedIcon from "@mui/icons-material/ShoppingBagOutlined";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";

import ProgressPanel from "../ProgressPanel/ProgressPanel";
import { ORDER_STATUS_LABEL, ORDER_STEPS, awaitingPayment, deliveryEstimate, formatDate, paymentSent } from "../../configurations/shopRules";

const ICON = {
    PLACED: ReceiptLongOutlinedIcon,
    CONFIRMED: CheckRoundedIcon,
    PACKED: Inventory2OutlinedIcon,
    SHIPPED: LocalShippingOutlinedIcon,
    DELIVERED: HomeOutlinedIcon,
    READY_FOR_PICKUP: StorefrontOutlinedIcon,
    PICKED_UP: ShoppingBagOutlinedIcon,
};

// Where the order is, in a sentence, and what happens next.
const story = (order) => {
    const { Status: status, PaymentStatus: payment } = order;
    if (status === "CANCELLED") {
        const refund = payment === "REFUNDED" ? "Your money has been refunded." : payment === "PAID" ? "The shop will refund your payment." : "";
        return ["This order was cancelled.", [order.CancelReason, refund].filter(Boolean).join(" · ")];
    }
    if (paymentSent(order)) return ["We're checking your payment.", "Your items are reserved. We start packing once it's confirmed."];
    if (awaitingPayment(order)) return ["Waiting for your payment.", "Your items are reserved until you pay."];
    return {
        PLACED: ["We have your order.", "The shop will confirm it shortly."],
        CONFIRMED: ["Your order is confirmed.", "We're getting your items ready."],
        PACKED: ["Packed and ready to go.", "Next, we hand it to the courier and share the tracking number."],
        SHIPPED: ["It's on the way.", "Your parcel is with the courier."],
        DELIVERED: ["Delivered.", "Thank you for shopping with us."],
        READY_FOR_PICKUP: ["Ready for you to collect.", "It's waiting at the shop counter. Bring your order number."],
        PICKED_UP: ["Collected.", "Thank you for shopping with us."],
    }[status] || [ORDER_STATUS_LABEL[status], ""];
};

// What the shop wrote for the customer with the current step (the courier details have their own place).
const shopNote = (order) => {
    if (["PLACED", "CANCELLED"].includes(order.Status)) return "";
    const note = order.History.findLast((h) => h.Status === order.Status)?.Note || "";
    const courier = [order.CourierName, order.TrackingNo].filter(Boolean).join(" · ");
    return order.Status === "SHIPPED" && note.startsWith(courier) ? note.slice(courier.length).replace(/^ · /, "") : note;
};

// The order's status panel: where it is, when it arrives, the courier details, and the steps in one line.
export default function OrderProgress({ order }) {
    const [headline, next] = story(order);
    const estimate = deliveryEstimate(order);
    const arrivedOn = order.Status === "DELIVERED" && order.History.find((h) => h.Status === "DELIVERED")?.ChangedOn;
    return (
        <ProgressPanel
            steps={ORDER_STEPS[order.FulfilmentType]}
            labels={ORDER_STATUS_LABEL}
            icons={ICON}
            status={order.Status}
            history={order.History}
            ended={order.Status === "CANCELLED"}
            headline={headline}
            next={next}
            note={shopNote(order)}
            aside={arrivedOn ? ["Arrived on", formatDate(arrivedOn)] : estimate ? ["Estimated delivery", estimate] : null}
            courier={order}
        />
    );
}
