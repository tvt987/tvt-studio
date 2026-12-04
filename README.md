# TVT Studio v15.0 — Commercial Full-Stack Storefront & Custom IT Engineering

> **Live Deployment**: [https://tvt987.github.io/tvt-studio/](https://tvt987.github.io/tvt-studio/)
> **Principal Architect**: Truong Van Tinh (`tinhkun102@gmail.com` · Zalo/Hotline `0931 467 024`)

## Overview

TVT Studio v15.0 is a 60 FPS butter-smooth, aggressively code-split, dual-theme (Obsidian Dark + Warm Paper Light) commercial marketplace and custom IT engineering storefront showcasing:

- **60 Full-Stack Production Systems** (`35` `.NET 10` + `25` `Python FastAPI` · `54` Three.js 3D + `6` GPU/GLSL · `49` standalone GitHub repos + `11` Hyperion Enterprise Monorepo systems · `60/60` OpenAPI `3.1.0` & Docker Compose Valid · `100%` v3.0–v7.0) spanning Waves 1–8.
- **60 FPS Butter-Smooth Catalog & Accessibility** — `content-visibility: auto` + `contain-intrinsic-size` on all 60 System cards & 30 Pro Tools cards, `loading="lazy"` + `decoding="async"` on all previews (`fetchPriority="high"` on LCP hero), `overscroll-behavior: contain`, GPU-composited `cubic-bezier(0.22, 1, 0.36, 1)` hover/filter transitions, full `@media (prefers-reduced-motion: reduce)` support, and `0` emojis / `0` dingbats.
- **Instant `Ctrl+K / Cmd+K` Quick Launcher (60+30 Engines)** — Unified bilingual EN/VI + Vietnamese diacritic-insensitive live search across all 60 Systems & 30 Free Pro Tools, with ArrowUp/ArrowDown + Enter launch, `Esc` dismiss, `?` shortcut cheat-sheet, and `L` instant EN/VI toggle.
- **Architectural Tech-Stack Filter Bar** — Instant 1-click CTO stack filtering (`All Stacks (60)` · `.NET 10 Backend (35)` · `Python FastAPI (25)` · `Three.js 3D PBR (54)` · `AI / RAG / MCP (7)`) smoothly composed with category tabs, budget toggle, live search, and sorting.
- **Agency-vs-TVT Studio ROI & Time-to-Market Comparator** — Dynamic cost & delivery-speed comparison inside the lazy-loaded `ProductDetailModal` quantifying exact VND/USD cash saved (`~4.5x–6.5x` traditional 3-person agency vs TVT Studio turnkey) and days-to-market saved across both `Standard Deploy` and `Full Source +30%` licenses.
- **30 Free Local-First Pro Tools (`tvt-tools` v5.0)** — `16` Engineering + `14` Business 100% client-side utilities (`320` Vitest tests) with direct `#/<slug>` hash deep-links.
- **Interactive Custom IT Scope & Price Configurator** across 3 transparent tiers with 7 modular add-ons, real-time `VNĐ / USD` calculation, `30% / 40% / 30%` milestone schedule, and 1-click Technical Proposal `.md` export.
- **Real-Time Hybrid Checkout & Admin CMS** — Idempotent voucher engine (`TVTLAUNCH15`, `AGENCY10`, `VIP500K`), MBBank VietQR ↔ SePay ↔ Supabase Realtime auto-verification, IndexedDB Order Tracker, Client Source Recovery Vault, and Owner Admin CMS (`Ctrl+Shift+A`).

## Verification & Local Development

```bash
npm install
npm test        # 75/75 Vitest unit tests passing across 10 suites
npm run dev     # Vite dev server on :4321
npm run build   # Strict TypeScript + code-split Vite production build (<80 kB entry JS)
```
