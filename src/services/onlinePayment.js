// Online payment through Razorpay. Calls the customer API: POST /payments/razorpay/start, /verify and /check.
// The amount and "is it paid?" always come from the API; this file only opens Razorpay's own payment window.
import { post } from "../configurations/api-config";

const SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";
let loading = null;

const loadRazorpay = () => {
    if (window.Razorpay) return Promise.resolve();
    loading ||= new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = SCRIPT;
        script.onload = resolve;
        script.onerror = () => {
            loading = null;
            script.remove();
            reject(new Error("The payment window couldn't open. Check your internet connection and try again."));
        };
        document.body.appendChild(script);
    });
    return loading;
};

const isPaid = (no) => post("/payments/razorpay/check", { no }).then((r) => r.paid);

/**
 * Takes the payment for an order (KBC-...) or an accepted quote (REQ-...).
 * Resolves true only when the API has confirmed the money with Razorpay, false when the customer closed the window without paying.
 */
export const payOnline = async (no, { color } = {}) => {
    const start = await post("/payments/razorpay/start", { no });
    if (start.paid) return true;
    await loadRazorpay();
    return new Promise((resolve, reject) => {
        const { Razorpay } = window;
        new Razorpay({
            key: start.keyId,
            order_id: start.orderId,
            amount: start.amount,
            currency: start.currency,
            name: start.name,
            description: start.description,
            prefill: start.prefill,
            theme: { color },
            handler: (r) =>
                post("/payments/razorpay/verify", { orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature })
                    .then((v) => v.paid || isPaid(no))
                    .then(resolve)
                    .catch(reject),
            // Closed: they may still have paid in their UPI app, so ask before saying "not paid".
            modal: { ondismiss: () => isPaid(no).then(resolve).catch(() => resolve(false)) },
        }).open();
    });
};
