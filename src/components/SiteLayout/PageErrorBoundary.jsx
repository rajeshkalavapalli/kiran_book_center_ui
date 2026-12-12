import { Component } from "react";
import { Box, Button, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";

// Catches an error inside one page so the header, menus and footer keep working and the customer can carry on.
// Without it, one broken page leaves the whole site blank until it is reloaded.
// Moving to another page (a new resetKey) clears the error. The bag and wishlist are never touched.
export default class PageErrorBoundary extends Component {
    constructor(props) {
        super(props);
        this.state = { error: null };
    }

    static getDerivedStateFromError(error) {
        return { error };
    }

    componentDidCatch(error, info) {
        console.error("Page error:", error, info?.componentStack);
    }

    componentDidUpdate(prev) {
        if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null });
    }

    render() {
        if (!this.state.error) return this.props.children;
        return (
            <Box sx={{ maxWidth: 560, mx: "auto", my: { xs: 6, md: 10 }, px: 2.5, textAlign: "center" }}>
                <Typography variant="h2" component="h1">Sorry, this page didn&rsquo;t load properly.</Typography>
                <Typography sx={(t) => ({ color: t.brand.color.inkMuted, mt: 1.5 })}>
                    Your bag and account are safe. Try loading the page again, or carry on shopping.
                </Typography>
                <Box sx={{ display: "flex", gap: 1.5, justifyContent: "center", mt: 3, flexWrap: "wrap" }}>
                    <Button variant="contained" onClick={() => window.location.reload()}>Try again</Button>
                    <Button variant="outlined" component={RouterLink} to="/">Go to the home page</Button>
                </Box>
            </Box>
        );
    }
}
