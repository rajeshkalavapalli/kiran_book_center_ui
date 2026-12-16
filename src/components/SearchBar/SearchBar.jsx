import { useEffect, useId, useRef, useState } from "react";
import { Box, Button, InputBase, Typography } from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import { useNavigate, useSearchParams } from "react-router-dom";

import BookCover from "../BookCover/BookCover";
import { getSuggestions } from "../../services/catalogue";
import { rupees } from "../../configurations/format";

const WAIT_MS = 160; // pause in typing before asking for matches

// The typed letters in bold where a word starts with them.
function Highlight({ text, typed }) {
    const lower = text.toLowerCase();
    const t = typed.toLowerCase();
    const at = lower.startsWith(t) ? 0 : lower.indexOf(` ${t}`) >= 0 ? lower.indexOf(` ${t}`) + 1 : lower.indexOf(t);
    if (at < 0) return text;
    return (
        <>
            {text.slice(0, at)}
            <Box component="strong" sx={{ fontWeight: 800, color: "primary.main" }}>{text.slice(at, at + t.length)}</Box>
            {text.slice(at + t.length)}
        </>
    );
}

// The shop's search bar. Matching products appear under it from the first letter; Enter or Search opens the full results.
// `large` is the one in the home page banner.
export default function SearchBar({ large = false, placeholder = "Search books, authors, class or ISBN", label = "Search the shop", sx }) {
    const { brand } = useTheme();
    const c = brand.color;
    const navigate = useNavigate();
    const listId = useId();
    const boxRef = useRef(null);
    const [params] = useSearchParams();
    const inUrl = params.get("q") || "";
    const [q, setQ] = useState(inUrl);
    const [found, setFound] = useState({ typed: "", items: [] });
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(-1); // row picked with the arrow keys

    useEffect(() => {
        setQ(inUrl);
        setOpen(false);
    }, [inUrl]);

    const typed = q.trim();
    useEffect(() => {
        if (!open || !typed) return undefined;
        const ask = new AbortController();
        const timer = setTimeout(() => {
            getSuggestions(typed, ask.signal)
                .then((items) => {
                    if (ask.signal.aborted) return;
                    setFound({ typed, items });
                    setActive(-1);
                })
                .catch(() => null); // no list this time; the Search button still works
        }, WAIT_MS);
        return () => {
            clearTimeout(timer);
            ask.abort();
        };
    }, [typed, open]);

    const { items } = found;
    const showing = open && Boolean(typed) && Boolean(found.typed);
    const goTo = (path) => {
        setOpen(false);
        setActive(-1);
        navigate(path);
    };
    const searchAll = () => goTo(typed ? `/shop?q=${encodeURIComponent(typed)}` : "/shop");
    const openProduct = (p) => {
        setQ("");
        goTo(`/book/${p.Slug}`);
    };

    const onKeyDown = (e) => {
        if (e.key === "Escape") setOpen(false);
        if (!showing || !items.length || !["ArrowDown", "ArrowUp"].includes(e.key)) return;
        e.preventDefault();
        const step = e.key === "ArrowDown" ? 1 : -1;
        setActive((i) => (i + step >= items.length ? -1 : i + step < -1 ? items.length - 1 : i + step));
    };

    return (
        <Box ref={boxRef} onBlur={(e) => !boxRef.current?.contains(e.relatedTarget) && setOpen(false)} sx={{ position: "relative", width: "100%", ...sx }}>
            <Box
                component="form"
                role="search"
                onSubmit={(e) => {
                    e.preventDefault();
                    if (showing && items[active]) openProduct(items[active]);
                    else searchAll();
                }}
                sx={{
                    display: "flex",
                    alignItems: "center",
                    transition: `border-color ${brand.motion.fast}, background-color ${brand.motion.fast}, box-shadow ${brand.motion.fast}`,
                    ...(large
                        ? { gap: 1, p: 0.75, pl: 2, bgcolor: c.white, border: `1px solid ${c.line}`, borderRadius: `${brand.radius.md}px`, boxShadow: brand.shadow.card, "&:focus-within": { borderColor: c.accent, boxShadow: `0 0 0 4px ${alpha(c.accent, 0.12)}, ${brand.shadow.card}` } }
                        : { height: 48, pl: 1.75, pr: 0.5, bgcolor: c.surface, border: "1.5px solid transparent", borderRadius: `${brand.radius.sm}px`, "&:focus-within": { borderColor: c.accent, bgcolor: c.white } }),
                }}
            >
                <SearchRoundedIcon sx={{ color: large ? c.inkFaint : c.inkMuted, mr: large ? 0 : 1.25 }} />
                <InputBase
                    value={q}
                    onChange={(e) => {
                        setQ(e.target.value);
                        setOpen(true);
                        if (!e.target.value.trim()) setFound({ typed: "", items: [] });
                    }}
                    onFocus={() => typed && typed !== inUrl && setOpen(true)}
                    onKeyDown={onKeyDown}
                    placeholder={placeholder}
                    inputProps={{
                        "aria-label": label,
                        role: "combobox",
                        "aria-autocomplete": "list",
                        "aria-expanded": showing,
                        "aria-controls": listId,
                        "aria-activedescendant": showing && active >= 0 ? `${listId}-${active}` : undefined,
                        autoComplete: "off",
                        maxLength: 100,
                    }}
                    sx={{ flex: 1, fontSize: large ? 15.5 : 14.5, fontWeight: large ? 400 : 500 }}
                />
                <Button type="submit" variant="contained" sx={large ? { minHeight: 44, px: { xs: 2, sm: 3 } } : { minHeight: 38, px: 2.25, borderRadius: `${brand.radius.xs + 2}px` }}>
                    Search
                </Button>
            </Box>

            {showing && (
                <Box
                    onMouseDown={(e) => e.preventDefault()} // keeps the cursor in the search bar
                    sx={{ position: "absolute", zIndex: 30, top: "calc(100% + 8px)", left: 0, right: 0, maxHeight: "min(70vh, 560px)", overflowY: "auto", bgcolor: c.card, border: `1px solid ${c.line}`, borderRadius: `${brand.radius.md}px`, boxShadow: brand.shadow.lift }}
                >
                    <Box component="ul" role="listbox" id={listId} aria-label="Matching products" sx={{ listStyle: "none", m: 0, p: items.length ? 0.75 : 0 }}>
                        {items.map((p, i) => (
                            <Box
                                component="li"
                                role="option"
                                key={p.ProductId}
                                id={`${listId}-${i}`}
                                aria-selected={i === active}
                                onClick={() => openProduct(p)}
                                onMouseEnter={() => setActive(i)}
                                sx={{ display: "grid", gridTemplateColumns: "38px minmax(0, 1fr) auto", gap: 1.75, alignItems: "center", px: 1.25, py: 1, borderRadius: `${brand.radius.sm}px`, cursor: "pointer", bgcolor: i === active ? c.surface : "transparent" }}
                            >
                                <BookCover product={p} mini />
                                <Box>
                                    <Typography sx={{ fontSize: 14.5, fontWeight: 600, lineHeight: 1.35, color: c.ink }}><Highlight text={p.Title} typed={found.typed} /></Typography>
                                    <Typography noWrap sx={{ fontSize: 12.5, color: c.inkMuted }}>{[p.Author, p.Publisher, p.Edition, p.ClassLevel].filter(Boolean).join(" · ")}</Typography>
                                </Box>
                                <Box sx={{ textAlign: "right" }}>
                                    <Typography sx={{ fontSize: 14.5, fontWeight: 700 }}>{rupees(p.SellingPrice)}</Typography>
                                    {p.StockQty <= 0 && <Typography sx={{ fontSize: 11.5, color: c.inkMuted }}>Out of stock</Typography>}
                                </Box>
                            </Box>
                        ))}
                    </Box>
                    {!items.length && (
                        <Box sx={{ px: 2.25, pt: 2, pb: 1.5 }}>
                            <Typography sx={{ fontSize: 14.5, fontWeight: 700 }}>No match for “{found.typed}”</Typography>
                            <Typography sx={{ fontSize: 13, color: c.inkMuted }}>Check the spelling, or ask us to get the book for you.</Typography>
                        </Box>
                    )}
                    <Button fullWidth onClick={() => (items.length ? searchAll() : goTo("/request"))} endIcon={<ArrowForwardRoundedIcon />} sx={{ justifyContent: "space-between", px: 2.25, py: 1.25, borderRadius: 0, borderTop: `1px solid ${c.line}`, fontSize: 13.5 }}>
                        {items.length ? `See all results for “${typed}”` : "Request a book"}
                    </Button>
                </Box>
            )}
        </Box>
    );
}
