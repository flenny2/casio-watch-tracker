/* ─────────────────────────────────────────────
   BACKUP / RESTORE — pure logic, no React, no DOM.
   ---------------------------------------------
   Why this file exists at all: the collection state lives ONLY in
   localStorage, so clearing site data, switching browsers, or a new machine
   loses it. Commit 0217c1d hand-copied Dylan's state to disk as a one-time
   rescue and said plainly: "export button is the durable fix." This is that fix.

   Kept separate from casio-watch-tracker.jsx on purpose — restoring a backup
   is the one operation in this app that can DESTROY data, so its rules belong
   somewhere `node --test` can reach without a browser or a build step.
   ───────────────────────────────────────────── */

/** Stamped into every export so a future format change can be detected. */
export const BACKUP_FORMAT = "casio-watch-tracker/backup/v1";

/** The five persisted slices, with the type each one must be. */
const SLICES = {
  statusMap: "object",
  editedWatches: "object",
  customWatches: "array",
  deletedIds: "array",
  purchases: "array",
};

const isPlainObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const matchesType = (v, type) => (type === "array" ? Array.isArray(v) : isPlainObject(v));

/** Empty state — every slice present, so a restore never leaves a hole. */
export function emptyState() {
  return { statusMap: {}, editedWatches: {}, customWatches: [], deletedIds: [], purchases: [] };
}

/** Wrap the live state in the on-disk envelope. */
export function buildBackup(state, exportedAt = new Date().toISOString()) {
  return { format: BACKUP_FORMAT, exportedAt, state: { ...emptyState(), ...state } };
}

/** `casio-collection-2026-07-27.json` — dated so successive backups don't collide. */
export function backupFilename(exportedAt = new Date().toISOString()) {
  return `casio-collection-${exportedAt.slice(0, 10)}.json`;
}

/**
 * Parse a backup file's text.
 *
 * Returns `{ state }` on success or `{ error }` with a plain-language reason —
 * it never throws and never returns a half-filled state. A partial restore
 * would silently drop whichever slices the file didn't carry, which on a
 * localStorage-only app means permanent data loss.
 *
 * Accepts two shapes:
 *   1. the wrapped envelope this app writes, and
 *   2. a BARE state object — which is what the existing on-disk rescue file
 *      `collection-export-2026-07-07.json` is. Dylan's one real backup predates
 *      this feature and must still restore.
 */
export function parseBackup(text) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { error: "That file isn't valid JSON — is it really a backup file?" };
  }
  if (!isPlainObject(parsed)) return { error: "That file doesn't look like a backup." };

  // Envelope if it declares a format or carries a nested `state`; bare otherwise.
  const looksWrapped = typeof parsed.format === "string" || isPlainObject(parsed.state);
  if (looksWrapped && typeof parsed.format === "string" && parsed.format !== BACKUP_FORMAT) {
    return { error: `That backup is in an unknown format (${parsed.format}).` };
  }
  const raw = looksWrapped ? parsed.state : parsed;
  if (!isPlainObject(raw)) return { error: "That backup file has no collection data in it." };

  // At least one slice must be present AND correctly typed, otherwise this is
  // some other JSON file that happens to be an object.
  const present = Object.keys(SLICES).filter((k) => raw[k] !== undefined);
  if (present.length === 0) return { error: "That file has none of this app's collection data in it." };

  for (const key of present) {
    if (!matchesType(raw[key], SLICES[key])) {
      return { error: `That backup is damaged — "${key}" is the wrong shape.` };
    }
  }

  // Missing slices fall back to empty rather than to the CURRENT state: a
  // restore should reproduce the file, not blend it with what's already there.
  const state = emptyState();
  for (const key of present) state[key] = raw[key];
  return { state, exportedAt: looksWrapped ? parsed.exportedAt : undefined };
}

/**
 * Counts for the confirm dialog. Restoring replaces everything, so the user is
 * shown what they have versus what the file holds before they commit.
 */
export function summarize(state = {}) {
  const statusMap = isPlainObject(state.statusMap) ? state.statusMap : {};
  return {
    owned: Object.values(statusMap).filter((s) => s === "own").length,
    marked: Object.keys(statusMap).length,
    custom: Array.isArray(state.customWatches) ? state.customWatches.length : 0,
    journal: Array.isArray(state.purchases) ? state.purchases.length : 0,
  };
}

/** One line of plain English for the confirm dialog. */
export function describe(state) {
  const s = summarize(state);
  return `${s.marked} watches marked (${s.owned} owned), ${s.custom} added by hand, ${s.journal} journal entries`;
}
