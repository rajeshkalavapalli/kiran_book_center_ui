import { createContext, useContext, useEffect, useRef, useState } from "react";

import { get } from "../configurations/api-config";
import { useAuth } from "./AuthContext";

// Live updates of the signed-in customer's own orders and requests, without a page reload.
// Every 30 seconds (and as soon as the customer comes back to the tab) it asks the API "anything new on my
// orders or requests?" (GET /account/activity). The answer is a small stamp that changes whenever the shop
// quotes, confirms a payment, ships, marks ready... Screens using useAccountRefresh() then reload their data quietly.
// Only while signed in and the tab is visible. A failed check is retried at the next one.
const CHECK_EVERY_MS = 30000;
const RECHECK_ON_RETURN_AFTER_MS = 5000;

const AccountActivityContext = createContext("");

export function AccountActivityProvider({ children }) {
    const { customer } = useAuth();
    const signedIn = Boolean(customer?.CustomerId);
    const [stamp, setStamp] = useState("");
    const lastCheckAt = useRef(0);

    useEffect(() => {
        setStamp("");
        if (!signedIn) return undefined;
        let alive = true;
        let checking = false; // one check at a time, per mount (React may mount twice in development)
        const check = async () => {
            if (checking) return;
            checking = true;
            lastCheckAt.current = Date.now();
            try {
                const a = await get("/account/activity");
                if (alive && a?.stamp) setStamp(a.stamp);
            } catch {
                // Not reachable for a moment, or the session ended (the sign-in check handles that): try again later.
            } finally {
                checking = false;
            }
        };
        check();
        const timer = setInterval(() => {
            if (document.visibilityState === "visible") check();
        }, CHECK_EVERY_MS);
        const onReturn = () => {
            if (document.visibilityState === "visible" && Date.now() - lastCheckAt.current > RECHECK_ON_RETURN_AFTER_MS) check();
        };
        document.addEventListener("visibilitychange", onReturn);
        window.addEventListener("focus", onReturn);
        return () => {
            alive = false;
            clearInterval(timer);
            document.removeEventListener("visibilitychange", onReturn);
            window.removeEventListener("focus", onReturn);
        };
    }, [signedIn]);

    return <AccountActivityContext.Provider value={stamp}>{children}</AccountActivityContext.Provider>;
}

// Runs onChange (e.g. reload this page's orders or requests) when the shop changes one of them after the page opened.
export function useAccountRefresh(onChange) {
    const stamp = useContext(AccountActivityContext);
    const seen = useRef(stamp);
    const callback = useRef(onChange);
    callback.current = onChange;

    useEffect(() => {
        if (stamp === seen.current) return;
        const firstAnswer = !seen.current;
        seen.current = stamp;
        if (!firstAnswer && stamp) callback.current();
    }, [stamp]);
}
