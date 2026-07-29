CLOSED 2026-07-29 (TL-3, TL-4, TL-5) — TL-3 ruled A, TL-4/5 KEEP by the blanket (rule 13).

# TAIL lane — proposals (TL-n), continued in casio-watch-tracker-claude

One continuous TL series across four repos, in order: wildfire-hardening-packet →
business-ideas-research → **casio-watch-tracker-claude** → front-end-design-claude. Every WHAT
line names its repo. Charter: `meta-fable-supervisor/reports/lane-kickoffs-jul27.md` §TAIL.

**TL-1 and TL-2 live in the previous repo** —
`wildfire-hardening-packet/docs/overnight/proposals/tail.md` on the same branch name. They are
still awaiting a verdict; nothing here depends on them.

Branch `auto/lane-tail-jul27` in each repo. **Never pushed, in any of the four.**

**Triage board (phone-readable, private, one URL for the whole lane):**
<https://claude.ai/code/artifact/32459936-606e-492f-b915-ec0e79e1d964>

KEEP / DISCARD is Dylan's column — left blank on purpose.

---

## TL-3 — business-ideas: I did NOT build the thing the charter told me to, and here is why

**WHAT** — No code. The lane's charter says the next job is business-ideas' *"free paper-track
build"*. I went to do it and found the repo has already decided, in writing, not to build it —
so I stopped and am asking you instead of routing around it.

**WHY this is a question and not a decision I made** — Three separate things in that repo point
the same way:

1. **The paper-track already exists.** It is `prediction-markets/paper-ledger.md`: the workflow,
   the metric definitions, the scorecard, worked examples. It was delivered Jul-21 and deepened
   Jul-22. I checked its arithmetic by hand — all of it is correct.
2. **The ledger's own last section refuses the software version.** It is headed *"Graduation path
   (not built — your call, later)"* and says the tool is deliberately not built now because it is
   speculative before the idea proves out, it needs a live price feed, and it is *"machinery
   you'd run — which means widening this repo's permission profile and you approving the setup."*
3. **The repo is set up to make it impossible anyway.** Its README says *"research documents only,
   nothing is built here"*, and its permission settings allow no way to run code at all.

Building it would have meant overruling a written decision, adding a live price feed, and
widening that repo's permissions — three things that are yours, not a lane's.

**One more thing you should know, because it argues against the build:** that same research
concluded, after reading the underlying papers in full, that the edge it was hunting mostly
disappears once you account for tying up capital. The repo describes its own finding as *"a
reason not to fund it."* Building a scoring tool for a ledger with zero real positions in it
would be work that looks like progress.

**ASK — pick one, and it takes one line:**
- **(a) Agree it is done.** The markdown ledger *is* the paper track. The lane moves on. *(This
  is what I'd recommend.)*
- **(b) Build the offline calculator only** — no price feed, no accounts, no network: you type
  the marks in as you already would, and it computes P&L, Brier, market Brier, and the gap
  between them. That version needs no new permissions and no real-money surface. Say the word
  and it's a cycle.
- **(c) Something else you had in mind** by "paper-track build" that I've read wrong.

**WHERE** — Nothing committed in that repo, and its STATE ownership row was deliberately **not**
claimed, because a lane that does no work should not hold a repo.

**RISK** — I may be reading the charter's phrase too narrowly. If "the free paper-track build"
meant option (b) all along, I've cost you one round-trip. I judged that cheaper than building
machinery you'd then have to review and possibly unpick.

**KEEP / DISCARD:** *(this one is an ASK — answer (a), (b) or (c))* → **RULED: A — the markdown ledger IS the paper track** (Dylan 2026-07-29, his words: «A. Agree markdown ledger is the paper track»; matches the lane's recommendation). Nothing gets built — no scoring tool, no live feed, no permission widening in business-ideas-research. Stamped 2026-07-29 by the review run per rule 13.

**RECEIPTS:** no commits, no branch, no ownership claim in `business-ideas-research` · SB-553
parked docs untouched · nothing fetched, nothing pushed

---

## TL-4 — casio: your watch collection can now survive a cleared browser

**WHAT** — Two buttons at the bottom of the watch tracker: **Back up to a file** and **Restore
from a file**. Backing up downloads a small dated file with everything you've marked, added, or
logged. Restoring reads one back.

**WHY** — Right now that data lives in one place: your browser's local storage. Clearing your
browser, a "reset" on the phone, or moving to a new laptop loses it with no way back. This
isn't hypothetical — back in July a session found this and hand-copied your state into a file in
the repo as an emergency rescue, and the commit message for it said: *"export button is the
durable fix."* This is that fix, and it was the last open item on the repo's own to-do list.

**PICTURE** — `docs/overnight/shots/tail-4-backup-bar.png` (the new footer).

**WHERE** — `c69a954` in `casio-watch-tracker-claude`, branch `auto/lane-tail-jul27`. New
`src/backup.js` (the rules) and `test/backup.test.js` (the tests), a footer in
`src/casio-watch-tracker.jsx`, `tools/qa-restore-drive.mjs` (the end-to-end check), plus
`tools/validate`, `CLAUDE.md`, `README.md`.

**Three decisions inside it worth a sentence each:**
- **Restoring replaces everything, it doesn't merge.** Before it does, it shows you both sides —
  what's in the browser now versus what's in the file — and waits for you to confirm. Merging
  two versions of your collection would leave you unable to get back to either one.
- **A wrong file changes nothing.** Pick the wrong JSON and it tells you why and stops, rather
  than wiping your collection with an empty one.
- **Your existing rescue file still works.** `collection-export-2026-07-07.json` from July
  predates this feature, and a test restores that exact file, so it can't quietly stop working.

**This repo had no tests at all before.** It has 10 now, and `tools/validate` runs them before
the build. One of them reads the app's own save code and fails if someone later adds a new kind
of saved data without teaching the backup about it — that's the failure that would otherwise
silently produce incomplete backups.

**RISK** — Restore is the one button here that can destroy data, which is exactly why it asks
first and why most of the work went into refusing bad input. I proved the whole loop for real in
a headless browser — seed, back up, wipe local storage, restore, then check the recovered data
is byte-identical — but I have not clicked it by hand in your Chrome, and the file picker and
download behave slightly differently on a phone. Try it once on the desktop before you rely on
it. Also honest: the buttons sit in a new footer, which is a (small) visual change to an app
whose look you already liked.

**KEEP / DISCARD:**
 → **KEEP** — Dylan 2026-07-29, «keep everything as boarded» (his keyboard in the review-run terminal; banked `7fab63f`). Stamped by the review run per rule 13.
**RECEIPTS:** `./tools/validate` 10 tests + build PASS vs baseline build-only PASS ·
`tools/qa-restore-drive.mjs` PASS (wipe-and-recover verified byte-identical) · no new
dependencies · branch-only, never pushed

---

## TL-5 — casio: the buttons are thumb-sized on a phone now, and the app asks Google for fonts once instead of twice

**WHAT** — On a phone, the filter chips, the small buttons and the little ✕ that closes a watch
are now big enough to hit with a thumb. On a desktop nothing changed at all — same size, same
spacing, same everything. Separately, the app was downloading the same fonts file twice on every
load; now it does it once.

**WHY** — "Mobile responsive polish" was on the repo's to-do list with no detail, so rather than
guess at it I measured the app at real phone sizes first. **Most of it was already fine**, and I
want that on the record instead of quietly "fixed":

- nothing spills off the side of the screen at 390px or 360px;
- the watch cards drop to a single column properly;
- both pop-up panels scroll — including the add-watch form, which is taller than a phone screen.
  I checked that one specifically because a pop-up that traps its own Save button off-screen is
  the classic version of this bug. It isn't happening.

What *was* real: the tap targets. Measured at 390px, the chips and small buttons were 38 pixels
tall, the status buttons 37, and the close ✕ was 36×36 — all under the 44 pixels that both Apple
and Google publish as the minimum comfortable size for a finger. Nothing was broken; it was just
fiddly, on the one device this app actually gets used on.

**PICTURE** — `docs/overnight/shots/tail-5-tap-targets.png` (phone width, before and after).

**WHERE** — `4e260de`, one file: `src/casio-watch-tracker.jsx` (a `@media (max-width: 700px)`
block, three close buttons given class names so that block can reach them, and one deleted
duplicate font import), plus the `README.md` to-do list.

**Measured after, not assumed:** 0 undersized targets on the phone main screen (was 10) and 0 in
the watch pop-up (was 17). At 1280px the count is still 17 — that is the desktop being
deliberately left alone, not a miss.

**Also deferred on the record, rather than silently:** catalog search, the other open to-do item.
There are 18 watches and the app already has collection chips, status filters and sort — a search
box at that size is a feature for its own sake. The README now says so, and says what would
change the answer (a catalog past ~40).

**RISK** — The chips are 6 pixels taller on a phone, so the top of the screen is slightly more
crowded; the picture shows exactly how much. If you dislike it, discarding this is one file. The
44px figure is a published guideline, not a measurement of *your* thumb — if it feels bulky, the
number is easy to dial back. And a small honesty note: I verified all of this in a headless
browser at phone dimensions, not on your actual phone, so text rendering may differ slightly.

**KEEP / DISCARD:**
 → **KEEP** — Dylan 2026-07-29, «keep everything as boarded» (his keyboard in the review-run terminal; banked `7fab63f`). Stamped by the review run per rule 13.
**RECEIPTS:** `./tools/validate` 10 tests + build PASS vs baseline 10 + PASS · phone targets
10→0 and 17→0, desktop unchanged at 17 (measured both) · no new dependencies · branch-only,
never pushed

---

## Cycle log

- CYCLE 1 — wildfire restyle-to-vibe (the chartered `TODOS.md` item) — SHIPPED `4fe450d`, with
  the screenshot driver split out as separately keepable `1e4e702`. Filed as TL-1 / TL-2 in
  `wildfire-hardening-packet`. Baseline there: `./tools/validate` 22 ✓, still 22 ✓.
- CYCLE 2 — moved the lane on. business-ideas assessed and **passed through without a claim**
  (TL-3, an ASK). casio claimed; built backup/restore, the repo's own last TODO item — SHIPPED
  `c69a954`, filed as TL-4. Baseline here: `tools/validate` PASS (build only, no tests existed);
  now PASS with 10 tests + build.
- CYCLE 3 — casio phone pass (the README's "mobile responsive polish", measured first) — SHIPPED
  `4e260de`, filed as TL-5. Catalog search assessed and **deferred with its condition written
  down** rather than built: 18 watches, and the filters already cover it.
- **Next up if nothing changes:** `front-end-design-claude`, last in the tail order. Its corpus
  validator is green at 538 entries and it has no TODO file, so rule 12 binds hard there — the
  likely honest outcome is a proposal saying the lane is dry, not invented work.
- **Gotcha for the `headless-qa` skill, noted here rather than edited in** (a lane may only edit
  meta's Ownership table outside its own repo): growing the viewport with
  `Emulation.setDeviceMetricsOverride` to capture a tall page **hangs the screenshot** on a page
  whose images come from remote URLs — the relayout starts requests that never finish offline.
  Scroll and clip in page coordinates instead. Second one: kill headless Chrome with `SIGKILL`,
  since a `SIGTERM`'d instance can keep holding the debug port and the next run will silently
  attach to it.
