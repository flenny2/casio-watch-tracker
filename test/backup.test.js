/**
 * Tests for the backup/restore rules. Runs on `node --test` — no framework, no
 * dependency, no browser.
 *
 * These exist because restore is the only operation in this app that can
 * destroy Dylan's collection: localStorage is the sole copy. Each test below
 * pins a rule that, if it broke, would lose data silently rather than loudly.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

import {
  BACKUP_FORMAT, buildBackup, parseBackup, emptyState, summarize, describe, backupFilename,
} from "../src/backup.js";

const REPO = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

const sample = {
  statusMap: { f91w: "own", aq230: "own", duro: "want" },
  editedWatches: { f91w: { id: "f91w", model: "F-91W-1", nickname: "mine" } },
  customWatches: [{ id: "custom1", model: "Homemade", price: 20 }],
  deletedIds: ["a158"],
  purchases: [{ model: "F-91W", date: "2026-05-01", store: "Amazon", price: 15 }],
};

test("a backup round-trips byte-for-byte through JSON", () => {
  const text = JSON.stringify(buildBackup(sample));
  const { state, error } = parseBackup(text);
  assert.equal(error, undefined);
  assert.deepEqual(state, sample);
});

test("the envelope carries the format stamp and the export date", () => {
  const b = buildBackup(sample, "2026-07-27T04:00:00.000Z");
  assert.equal(b.format, BACKUP_FORMAT);
  assert.equal(b.exportedAt, "2026-07-27T04:00:00.000Z");
  assert.equal(backupFilename("2026-07-27T04:00:00.000Z"), "casio-collection-2026-07-27.json");
});

test("a BARE state object restores — the real on-disk rescue file predates the envelope", () => {
  // Not a synthetic fixture: this is the actual file commit 0217c1d put in the
  // repo when localStorage was the only copy. If this test breaks, Dylan's one
  // genuine backup has stopped being restorable.
  const text = readFileSync(path.join(REPO, "collection-export-2026-07-07.json"), "utf8");
  const { state, error } = parseBackup(text);
  assert.equal(error, undefined);
  assert.equal(state.statusMap.aq230, "own");
  assert.equal(state.statusMap.f91w, "own");
});

test("a backup missing some slices fills them EMPTY, never partially", () => {
  // The danger this pins: if a missing slice fell through to the live state,
  // a restore would blend two datasets and the user could never get back to
  // either one.
  const { state } = parseBackup(JSON.stringify({ statusMap: { f91w: "own" } }));
  assert.deepEqual(state, { ...emptyState(), statusMap: { f91w: "own" } });
});

test("junk is refused with a reason, not accepted as empty", () => {
  for (const bad of ["", "not json", "[1,2,3]", "null", "42", '"a string"']) {
    const { state, error } = parseBackup(bad);
    assert.equal(state, undefined, `should have refused: ${bad}`);
    assert.match(error, /\S/);
  }
});

test("an unrelated JSON object is refused rather than wiping everything", () => {
  const { state, error } = parseBackup(JSON.stringify({ hello: "world", nested: { a: 1 } }));
  assert.equal(state, undefined);
  assert.match(error, /none of this app's collection data/);
});

test("a wrong-shaped slice is refused rather than restored", () => {
  const { state, error } = parseBackup(JSON.stringify({ statusMap: { f91w: "own" }, purchases: "oops" }));
  assert.equal(state, undefined);
  assert.match(error, /purchases/);
});

test("a future format version is refused by name", () => {
  const { state, error } = parseBackup(JSON.stringify({ format: "casio-watch-tracker/backup/v99", state: sample }));
  assert.equal(state, undefined);
  assert.match(error, /v99/);
});

test("the summary counts what the confirm dialog claims it counts", () => {
  const s = summarize(sample);
  assert.deepEqual(s, { owned: 2, marked: 3, custom: 1, journal: 1 });
  assert.equal(describe(sample), "3 watches marked (2 owned), 1 added by hand, 1 journal entries");
  // A brand-new user must not crash the dialog.
  assert.deepEqual(summarize(emptyState()), { owned: 0, marked: 0, custom: 0, journal: 0 });
  assert.deepEqual(summarize(undefined), { owned: 0, marked: 0, custom: 0, journal: 0 });
});

test("the five persisted slices match what the app actually saves", () => {
  // Guard against drift: if a sixth slice is added to the app's saveState call
  // and not to backup.js, backups would silently stop carrying it. This reads
  // the app source rather than trusting a copy of the list.
  const src = readFileSync(path.join(REPO, "src/casio-watch-tracker.jsx"), "utf8");
  const saved = src.match(/saveState\(\{([^}]*)\}\)/);
  assert.ok(saved, "could not find the saveState call in the app");
  const slices = saved[1].split(",").map((s) => s.trim()).filter(Boolean);
  assert.deepEqual(slices.sort(), Object.keys(emptyState()).sort());
});
