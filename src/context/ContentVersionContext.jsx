import { createContext, useContext, useEffect, useRef, useState } from "react";

import { get } from "../configurations/api-config";
import { loadShopData } from "../services/shopData";

// Keeps open pages up to date with the owner's changes in the admin, without a page reload.
// Every 30 seconds (and as soon as the customer comes back to the tab) it asks the API for the
// content versions { catalogue, home, settings }. When a number has gone up:
//   - shop details, categories and filters are reloaded (settings or catalogue changed),
//   - pages that use useContentRefresh() reload their own data quietly.
// Hidden tabs don't check. Checkout never reloads, and the bag is never touched.
const CHECK_EVERY_MS = 30000;
const RECHECK_ON_RETURN_AFTER_MS = 5000;

const ContentVersionContext = createContext(null);

export function ContentVersionProvider({ children }) {
    const [versions, setVersions] = useState(null);
    const last = useRef(null);
    const checking = useRef(false);
    const lastCheckAt = useRef(0);

    useEffect(() => {
        let alive = true;

        const check = async () => {
            if (checking.current) return;
            checking.current = true;
            lastCheckAt.current = Date.now();
            try {
                const next = await get("/content-version");
                if (!alive || !next || typeof next !== "object") return;
                const prev = last.current;
                last.current = next;
                if (!prev) {
                    setVersions(next); // first answer: just remember it
                    return;
                }
                const changed = Object.keys(next).filter((area) => next[area] !== prev[area]);
                if (!changed.length) return;
                if (changed.includes("settings") || changed.includes("catalogue")) await loadShopData().catch(() => null);
                if (alive) setVersions(next);
            } catch {
                // Server not reachable for a moment: try again at the next check.
            } finally {
                checking.current = false;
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
    }, []);

    return <ContentVersionContext.Provider value={versions}>{children}</ContentVersionContext.Provider>;
}

// The current versions ({ catalogue, home, settings } or null). Using it also re-renders the component
// when the owner changes something, so parts that read shop details or categories show the new values.
export const useContentVersions = () => useContext(ContentVersionContext);

// Runs onChange (e.g. reload this page's data) when one of the given areas changes after the page opened.
export function useContentRefresh(areas, onChange) {
    const versions = useContentVersions();
    const key = versions ? areas.map((a) => versions[a] ?? "").join("|") : "";
    const seen = useRef(key);
    const callback = useRef(onChange);
    callback.current = onChange;

    useEffect(() => {
        if (key === seen.current) return;
        const firstAnswer = !seen.current; // the first check only tells us where we are: nothing to reload
        seen.current = key;
        if (!firstAnswer) callback.current();
    }, [key]);
}
