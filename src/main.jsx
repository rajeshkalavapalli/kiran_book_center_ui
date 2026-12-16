import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";

import "./index.css";
import App from "./App.jsx";
import theme from "./Theme/Theme.js";
import { ShopProvider } from "./context/ShopContext.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import { ContentVersionProvider } from "./context/ContentVersionContext.jsx";
import { AccountActivityProvider } from "./context/AccountActivityContext.jsx";
import { loadShopData } from "./services/shopData";
import ShopUnavailable from "./components/Common/ShopUnavailable.jsx";

const root = createRoot(document.getElementById("root"));

const renderShop = () =>
    root.render(
        <StrictMode>
            <ThemeProvider theme={theme}>
                <CssBaseline />
                <AuthProvider>
                    <ShopProvider>
                        <ContentVersionProvider>
                            <AccountActivityProvider>
                                <App />
                            </AccountActivityProvider>
                        </ContentVersionProvider>
                    </ShopProvider>
                </AuthProvider>
            </ThemeProvider>
        </StrictMode>
    );

const renderUnavailable = (waking) =>
    root.render(
        <ThemeProvider theme={theme}>
            <CssBaseline />
            <ShopUnavailable waking={waking} onRetry={start} />
        </ThemeProvider>
    );

// Shop details, categories and filters come from the customer API before the first page is shown.
// The server may need a little time to wake up (first visit after a quiet spell), so it is asked again for
// about a minute, with a calm "opening" screen, before the "short break" page is shown.
const WAIT_MS = 75000;
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function start() {
    const started = Date.now();
    const calm = setTimeout(() => renderUnavailable(true), 1200); // only shown if it takes a while
    for (let attempt = 1; ; attempt += 1) {
        try {
            await loadShopData();
            clearTimeout(calm);
            renderShop();
            return;
        } catch {
            if (Date.now() - started > WAIT_MS) break;
            await pause(Math.min(2000 * attempt, 8000));
        }
    }
    clearTimeout(calm);
    renderUnavailable(false);
}

start();
