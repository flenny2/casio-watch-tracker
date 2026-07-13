# CLAUDE.md
> what: Personal Casio watch tracker — discovery ("what next?") + purchase journal. Not a store, not a portfolio tracker.
> stack: Vite + React 18, one JSX file (`src/casio-watch-tracker.jsx`). `npm run dev` / `npm run build`.
> rules: Readability over style. Not a store (no buy/cart). Images first, swatch fallback. Plain language.
> entry: read `src/casio-watch-tracker.jsx` first; full context/design history in `README.md`.
> validate: `tools/validate` (runs `npx vite build`; no test suite yet).
> updated: 2026-07-13
> note: unmerged branch `auto/61-casio-readme-refresh` (Jul-8) holds pending README work — don't duplicate/merge it here.

## Project Overview
Personal Casio watch tracker app. Discovery-focused ("what should I get next?") with a purchase journal. NOT a store or financial tracker.

## Key Files
- `src/casio-watch-tracker.jsx` — The entire app in one React file. Start here.
- `src/main.jsx` — Vite entry point, mounts `<App />`.
- `README.md` — Full project context, design history, data model, and TODO list.
- `tools/validate` — Uniform validation shim (workspace convention): `npx vite build` then prints `VALIDATE PASS`. Uses `npx` not `npm run` so agent sessions with `npm` denied can still run it.
- `collection-export-2026-07-07.json` — One-time on-disk backup of localStorage collection state (aq230 + f91w marked owned). The in-app export button is the durable fix; this file is a snapshot.

## Design Constraints
- **Readability over style.** We tried a green terminal/CRT aesthetic — it looked cool but was too hard to read. Current direction: clean warm dark theme, big text, real images.
- **Not a store.** No buy buttons, no cart. This is a personal reference tool.
- **Images matter most.** Watch photos are the primary visual. When images can't load, fall back to color swatches from each watch's `colors` array. Local images live in `public/watches/` (currently empty except `.gitkeep`; catalog uses remote img URLs).
- **Plain language.** Descriptions explain why each watch is worth owning in casual terms, not marketing copy.

## Current Tech
- Vite + React 18 (scaffolded 2026-04-18). `npm run dev` / `npm run build`.
- App lives in one JSX file: `src/casio-watch-tracker.jsx`.
- Fonts: Instrument Serif, Nunito Sans, IBM Plex Mono
- Accent color: #d4a03c (warm amber)
- No test suite. Validation = the app still builds (`tools/validate`).

## Data Model & Persistence
Each watch has: id, model, nickname, series, price, collection (icons|value|gshock|style|special), tags, colorway, colors (3 hex), why, specs, status (want|next|own|gift), img URL.

Persisted to `localStorage` under key `casio-watch-tracker/v1` as five slices:
- `statusMap` — per-watch status overrides (id → status)
- `editedWatches` — edits to built-in watches (id → full watch object)
- `customWatches` — user-added watches (array)
- `deletedIds` — soft-deleted built-in watch ids (restore by clearing site data)
- `purchases` — purchase journal entries

The rendered catalog is derived in this order (see the `useMemo` around line 710): drop `deletedIds` → apply `editedWatches` overrides → append `customWatches` → overlay `statusMap`. Order matters; keep it if you touch that pipeline.

## Status System
- **Want** (amber) — interested, on the radar
- **Up Next** (blue) — actively planning to buy or ask for
- **Own** (green) — already have it
- **Gift Idea** (pink) — want someone to gift it

## Collections/Filters
- Icons — legendary must-knows (F-91W, A158, A168, Calculator)
- Value — best bang for buck (Casio Royale, Duro, MRW-200H, W-800H)
- G-Shock — tough watches (Square, CasiOak, Solar variants)
- Style — dressier picks (Slim, Blacked Out, Ana-Digi, Twin Graph)
- Special — catches the eye, doesn't fit elsewhere (MTP-B145DC-3AV)

## User Preferences
- Beginner coder, learning by building
- Prefers concise, direct communication
- Wants clean, well-structured code with brief comments
- Walk through approach first for big changes, just do it for small ones
- Based in Southern California
