import CurrencyRupeeRoundedIcon from "@mui/icons-material/CurrencyRupeeRounded";
import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import ManageSearchRoundedIcon from "@mui/icons-material/ManageSearchRounded";
import RequestQuoteOutlinedIcon from "@mui/icons-material/RequestQuoteOutlined";
import SendOutlinedIcon from "@mui/icons-material/SendOutlined";
import ShoppingBagOutlinedIcon from "@mui/icons-material/ShoppingBagOutlined";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";

import ProgressPanel from "../ProgressPanel/ProgressPanel";
import { rupees } from "../../configurations/format";
import { REQUEST_STATUS_LABEL, REQUEST_STEPS, formatDate } from "../../configurations/shopRules";

const ICON = {
    SUBMITTED: SendOutlinedIcon,
    UNDER_REVIEW: ManageSearchRoundedIcon,
    QUOTED: RequestQuoteOutlinedIcon,
    PAID: CurrencyRupeeRoundedIcon,
    DISPATCHED: LocalShippingOutlinedIcon,
    DELIVERED: HomeOutlinedIcon,
    READY_FOR_PICKUP: StorefrontOutlinedIcon,
    PICKED_UP: ShoppingBagOutlinedIcon,
};

// Where the request is, in a sentence, and what happens next.
const story = (req, expired) => {
    const pickup = req.FulfilmentType === "PICKUP";
    if (req.Status === "QUOTED") {
        if (req.PayClaimedOn) return ["We're checking your payment.", "The shop confirms it, then gets your books ready."];
        if (req.AcceptedOn) return ["Quote accepted.", req.PayMethod === "SHOP" ? "Pay at the shop counter when you collect." : "Your books are arranged once the payment is done."];
        if (expired) return ["This quote has expired.", "Ask the shop for a fresh one."];
        return ["Your quote is ready.", `Valid until ${formatDate(req.QuoteValidUntil)}. Accept it to choose how to pay.`];
    }
    return {
        SUBMITTED: ["We have your request.", "The shop will check the books and prices, then send you a quote."],
        UNDER_REVIEW: ["We're checking your books.", "Your quote comes next, with the price of each title."],
        PAID: ["Payment received.", pickup ? "We're getting your books ready to collect." : "We're getting your books ready to send."],
        DISPATCHED: ["It's on the way.", "Your parcel is with the courier."],
        DELIVERED: ["Delivered.", "Thank you for shopping with us."],
        READY_FOR_PICKUP: ["Ready for you to collect.", "It's waiting at the shop counter. Bring your request number."],
        PICKED_UP: ["Collected.", "Thank you for shopping with us."],
        REJECTED: ["We can't supply this one.", req.RejectReason || ""],
        CANCELLED: ["This request was cancelled.", ""],
    }[req.Status] || [REQUEST_STATUS_LABEL[req.Status], ""];
};

// The request's status panel: where it is, the quote total, the courier details, and the steps in one line.
// `children`: the accept / no thanks buttons while a quote waits for an answer.
export default function RequestProgress({ req, expired, children }) {
    const ended = ["CANCELLED", "REJECTED"].includes(req.Status);
    const [headline, next] = story(req, expired);
    return (
        <ProgressPanel
            steps={REQUEST_STEPS[req.FulfilmentType]}
            labels={REQUEST_STATUS_LABEL}
            icons={ICON}
            status={req.Status}
            history={req.History}
            ended={ended}
            headline={headline}
            next={next}
            aside={req.QuoteTotal != null && !ended ? ["Quote total", rupees(req.QuoteTotal)] : null}
            courier={req}
        >
            {children}
        </ProgressPanel>
    );
}
