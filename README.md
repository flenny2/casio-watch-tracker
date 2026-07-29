# Casio Watch Tracker — Personal Field Guide

## What This Is
A personal web app for browsing and tracking Casio watches. NOT a store, NOT a portfolio tracker. It's a **discovery tool** — "what watch should I get next or ask for as a gift?" — plus a purchase journal for logging when you buy one.

## Current State
A working Vite + React app. The UI lives in one component file (`src/casio-watch-tracker.jsx`), mounted by `src/main.jsx`. Run it with `npm run dev`; build with `npm run build`.

### What's Built
- **Explore tab**: Curated catalog of ~17 classic Casios with descriptions explaining why each is worth owning
- **Per-watch status**: Mark any watch as Want / Up Next / Own / Gift Idea (with counters)
- **Filter tabs**: Icons / Value / G-Shock / Style / Special
- **Price sorting**: Default, Low→High, High→Low
- **Click-to-detail modal**: Full specs, description, colorway, tags, status controls
- **Purchase Journal tab**: Collapsible form to log acquisitions (model, date, where, price, reason). Entries display as a timeline.
- **Special tab**: For watches that caught your eye but don't fit other categories
- **Catalog editing**: Add, edit, and delete watches from within the app (built-in deletes are soft — restore by clearing site data)
- **Persistence**: Status overrides, catalog edits, custom watches, deletions, and journal entries all saved to `localStorage` (key `casio-watch-tracker/v1`), so state survives a reload

### Specific Watches Added
- **LF-20W-8A** (Twin Graph) — marked as "Up Next", in Style collection
- **MTP-B145DC-3AV** (Green Retro) — in Special collection

## Design Decisions Made

### Style Direction
We went through several iterations:
1. ~~Data dashboard with charts/ROI~~ → Too portfolio-tracker-y
2. ~~Editorial magazine lookbook~~ → Good but images didn't load
3. ~~Green terminal / CRT / LCD display~~ → Cool concept but **hurt readability**
4. **Current: Clean warm dark theme** → Readable, functional, still has character

### Current Design System
- **Fonts**: Instrument Serif (headlines), Nunito Sans (body), IBM Plex Mono (model numbers/specs)
- **Colors**: Dark bg (#121214), warm amber accent (#d4a03c), soft white text
- **Cards**: Dark (#1a1a1e), rounded corners (10px), subtle borders
- **Status colors**: Want=amber, Up Next=blue, Own=green, Gift Idea=pink

### Key Design Principles
- **Images first** — watch photos are the main visual, not schematics or data
- **Model numbers lead** — like Casio's own site, model number is primary ID
- **Readable over stylish** — we tried terminal aesthetic and it looked cool but was hard to use
- **Not a store** — no "Buy Now" buttons, no cart, no ads. Personal reference tool.
- **Plain language** — descriptions say why you'd want each watch in casual terms

### Image Situation
- External URLs (Unsplash) don't load in Claude's artifact viewer
- Current code uses `<img>` tags with a graceful fallback: if image fails, shows color swatches + model number on a gradient
- Each watch has a `colors` array (3 hex values: case, dial, accent) used for fallbacks
- Running as a real Vite app, external image URLs load fine; the swatch fallback still covers broken links. Could host images locally or use Casio's CDN for reliability.

## Data Model
```js
{
  id: "f91w",                    // unique key
  model: "F-91W-1",             // Casio model number
  nickname: "The Original",      // casual name
  series: "Vintage",            // product line
  price: 15,                    // USD retail
  collection: "icons",          // filter group: icons|value|gshock|style|special
  tags: ["digital", "everyday"],
  colorway: "Black resin, grey-green LCD",  // human-readable
  colors: ["#1a1a1a", "#2d3a2e", "#4a4a4a"], // [case, dial, accent]
  why: "Description of why it's worth owning...",
  specs: "Resin · 33.2mm · 21g · WR30 · LED",
  status: "want",               // want|next|own|gift
  img: "https://...",           // product image URL
}
```

## Tech Stack
- **Vite + React 18** — `npm run dev` / `npm run build`
- **Single component file** — the whole UI is in `src/casio-watch-tracker.jsx`
- **No external UI library** — all custom components
- **Fonts from Google Fonts** via CSS import
- **No backend** — `localStorage` is the only persistence (no server, no database)

## What's Next (TODO)
- [ ] Get real product images working reliably (host locally or find a reliable CDN)
- [x] ~~Mobile responsive polish~~ **Done 2026-07-27 — and most of it turned out to be already
      fine.** Measured at 390px and 360px before changing anything: no horizontal overflow, cards
      collapse to one column correctly, and both modals scroll properly (`maxHeight: 92vh;
      overflow: auto`). The one real finding was **tap targets**: chips and small buttons were
      38px, status buttons 37px, modal close 36px — all under the 44px Apple and Google publish
      as the minimum. Now 44px on screens ≤700px only, so desktop density is byte-for-byte
      unchanged. Re-measured after: 0 undersized targets on phone, still 17 on desktop (intended).
- [ ] Search functionality across the catalog — *deferred on purpose: the catalog is 18 watches,
      and there are already collection chips, status filters, and sort. Revisit if the catalog
      grows past ~40, where scrolling stops being faster than typing.*
- [ ] Maybe: import watch data from a JSON file *(note: restoring a backup already imports custom
      watches — this item is now specifically about importing a **catalog** from elsewhere)*
- [x] ~~Maybe: export/backup the collection state to a file (localStorage is the only copy today)~~
      **Done 2026-07-27** — "Back up to a file" / "Restore from a file" in the footer. Rules live in
      `src/backup.js` with tests in `test/backup.test.js`; `tools/qa-restore-drive.mjs` proves the
      whole wipe-and-recover loop in a real browser. localStorage is still the live copy — the file
      is the insurance against clearing it.
