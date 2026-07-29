#!/usr/bin/env node
/**
 * qa-restore-drive.mjs — end-to-end proof that backup/restore actually rescues
 * a wiped browser.
 *
 * `node --test` covers the parsing rules, but the rules are not the promise.
 * The promise is "if you clear your browser, this file gets your collection
 * back", and that spans a real download, a real file picker, and a real
 * confirm dialog. So this drives the built app in headless Chrome and does the
 * whole loop: seed → back up → WIPE → restore → assert the state returned.
 * (headless-qa rule 6: a storage assert only counts where storage really runs.)
 *
 * Zero dependencies: node:http serves `dist/`, and the CDP client is node's
 * global WebSocket.
 *
 * Never touches a real browser profile — Chrome runs against a throwaway
 * user-data-dir in the system temp directory, and lane-scoped ports keep it
 * away from other sessions' browsers (headless-qa rules 4, 5, 10).
 *
 * Usage:  ./tools/validate   (build first)  &&  node tools/qa-restore-drive.mjs
 */

import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, mkdtemp, readdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(REPO, 'dist');
const HTTP_PORT = Number(process.env.QA_HTTP_PORT ?? 8050);
const CDP_PORT = Number(process.env.QA_CDP_PORT ?? 9250);
const ORIGIN = `http://127.0.0.1:${HTTP_PORT}`;
const STORAGE_KEY = 'casio-watch-tracker/v1';

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** The state we will lose and expect back, exactly. */
const SEED = {
  statusMap: { f91w: 'own', aq230: 'own', duro: 'next', a158: 'want' },
  editedWatches: {},
  customWatches: [{ id: 'qa-custom', model: 'QA Test Watch', nickname: 'drive', series: 'Custom', price: 42, collection: 'icons', tags: [], colorway: '', colors: ['#111', '#222', '#333'], why: 'seeded by the drive', specs: '', status: 'want', img: '' }],
  deletedIds: [],
  purchases: [{ model: 'F-91W', date: '2026-05-01', store: 'QA', price: 15, reason: 'seeded' }],
};

function serve() {
  const server = createServer(async (req, res) => {
    const rel = decodeURIComponent(new URL(req.url, ORIGIN).pathname);
    const file = path.join(DIST, rel === '/' ? 'index.html' : rel);
    if (!file.startsWith(DIST)) { res.writeHead(403).end(); return; }
    try {
      // Read BEFORE writing the header: a missing file must still be able to
      // become a 404, and headers can only be sent once.
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': MIME[path.extname(file)] ?? 'application/octet-stream' });
      res.end(body);
    } catch { res.writeHead(404).end('not found'); }
  });
  return new Promise((resolve) => server.listen(HTTP_PORT, '127.0.0.1', () => resolve(server)));
}

class Cdp {
  constructor(ws) {
    this.ws = ws; this.id = 0; this.pending = new Map(); this.handlers = new Map();
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.method) { this.handlers.get(msg.method)?.(msg.params); return; }
      const slot = this.pending.get(msg.id);
      if (!slot) return;
      this.pending.delete(msg.id);
      msg.error ? slot.reject(new Error(JSON.stringify(msg.error))) : slot.resolve(msg.result);
    });
  }
  on(method, fn) { this.handlers.set(method, fn); }
  send(method, params = {}) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
  }
  /** CDP's Runtime.evaluate — not JavaScript's eval(). Every expression below
      is a literal in this file; nothing external is ever evaluated. */
  async eval(expression) {
    const { result, exceptionDetails } = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? 'evaluate failed');
    return result.value;
  }
}

async function waitFor(cdp, expr, what, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await cdp.eval(`(async () => !!(${expr}))()`)) return;
    await sleep(100);
  }
  throw new Error(`timed out waiting for ${what}`);
}

async function connect() {
  for (let i = 0; i < 120; i++) {
    try {
      const targets = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`)).json();
      const page = targets.find((t) => t.type === 'page');
      if (page?.webSocketDebuggerUrl) {
        const ws = new WebSocket(page.webSocketDebuggerUrl);
        await new Promise((res, rej) => { ws.addEventListener('open', res, { once: true }); ws.addEventListener('error', rej, { once: true }); });
        return new Cdp(ws);
      }
    } catch { /* not up yet */ }
    await sleep(100);
  }
  throw new Error('could not attach to Chrome');
}

/** Read the "Own" counter off the page — the number Dylan would actually look at. */
const OWN_COUNT = `(() => {
  const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.trim().toLowerCase().endsWith('own'));
  return btn ? Number(btn.querySelector('span')?.textContent) : null;
})()`;

const step = (n, msg) => console.log(`  ${n}. ${msg}`);

/** One picture of the new backup bar, for the proposal Dylan reviews on a phone. */
async function shootFooter(cdp) {
  // Scroll the footer into the real viewport and clip to it in page
  // coordinates. Deliberately NOT growing the viewport: this catalog loads its
  // photos from remote URLs, and a tall relayout kicks off dozens of image
  // requests that never finish offline — which hangs the capture.
  const clip = await cdp.eval(`(() => {
    const el = document.querySelector('footer');
    el.scrollIntoView({ block: 'center' });
    const r = el.getBoundingClientRect();
    return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height, scale: 1 };
  })()`);
  await sleep(300);
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', clip });
  const out = path.join(REPO, 'docs/overnight/shots');
  await mkdir(out, { recursive: true });
  await writeFile(path.join(out, 'tail-4-backup-bar.png'), Buffer.from(data, 'base64'));
  console.log(`     shot docs/overnight/shots/tail-4-backup-bar.png  ${Math.round(clip.width)}x${Math.round(clip.height)}`);
}

/**
 * Refuse to run if something already answers on our debug port.
 *
 * This is headless-qa rule 10, and it bit during this very driver's
 * development: a hung run left Chrome holding 9250, the next run attached to
 * that stale browser instead of a fresh one, and it reported PASS in 0.9
 * seconds — far too fast to have booted anything. A driver that quietly adopts
 * whatever browser is on the port cannot be trusted to have tested anything.
 */
async function assertPortFree() {
  try {
    const res = await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`, { signal: AbortSignal.timeout(1500) });
    if (res.ok) {
      throw new Error(
        `something is already listening on debug port ${CDP_PORT}. Refusing to attach to a ` +
        `browser this run did not start. Close it (pkill -f remote-debugging-port=${CDP_PORT}) ` +
        `or set QA_CDP_PORT to a free port.`
      );
    }
  } catch (err) {
    if (err.message.includes('already listening')) throw err; // ours, re-raise
    // Anything else (connection refused, timeout) means the port is free.
  }
}

async function main() {
  await assertPortFree();
  const server = await serve();
  const profile = await mkdtemp(path.join(tmpdir(), 'casio-qa-'));
  const downloads = await mkdtemp(path.join(tmpdir(), 'casio-dl-'));
  const chrome = spawn('google-chrome', [
    '--headless=new', `--remote-debugging-port=${CDP_PORT}`, `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--hide-scrollbars',
    '--window-size=1280,900', 'about:blank',
  ], { stdio: 'ignore' });

  let cdp, failed = false;
  try {
    cdp = await connect();
    await cdp.send('Page.enable');
    // confirm() blocks the page until something answers it.
    cdp.on('Page.javascriptDialogOpening', ({ type }) => {
      cdp.send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {});
      console.log(`     (accepted a ${type} dialog)`);
    });
    await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: downloads });

    await cdp.send('Page.navigate', { url: `${ORIGIN}/index.html` });
    await waitFor(cdp, `location.href.startsWith(${JSON.stringify(ORIGIN)})`, 'our own page'); // rule 10
    await waitFor(cdp, 'document.querySelectorAll(".card").length > 0', 'the catalog to render');
    step(1, 'app booted');

    await cdp.eval(`(() => { localStorage.setItem(${JSON.stringify(STORAGE_KEY)}, ${JSON.stringify(JSON.stringify(SEED))}); return 1; })()`);
    await cdp.send('Page.reload');
    await waitFor(cdp, 'document.querySelectorAll(".card").length > 0', 'reload after seeding');
    const seededOwn = await cdp.eval(OWN_COUNT);
    if (seededOwn !== 2) throw new Error(`seed did not take: Own counter reads ${seededOwn}, expected 2`);
    step(2, `seeded — the page shows Own = ${seededOwn}`);

    await shootFooter(cdp);

    await cdp.eval(`[...document.querySelectorAll('button')].find((b) => b.textContent.includes('Back up to a file')).click()`);
    let file = null;
    for (let i = 0; i < 60 && !file; i++) {
      const names = (await readdir(downloads)).filter((n) => n.endsWith('.json'));
      if (names.length) file = path.join(downloads, names[0]); else await sleep(100);
    }
    if (!file) throw new Error('the backup file never downloaded');
    step(3, `backed up to ${path.basename(file)}`);

    // The whole point: pretend the browser was cleared.
    await cdp.eval(`(() => { localStorage.clear(); return 1; })()`);
    await cdp.send('Page.reload');
    await waitFor(cdp, 'document.querySelectorAll(".card").length > 0', 'reload after wipe');
    const wipedOwn = await cdp.eval(OWN_COUNT);
    if (wipedOwn !== 0) throw new Error(`wipe did not take: Own counter reads ${wipedOwn}, expected 0`);
    step(4, `browser wiped — the page shows Own = ${wipedOwn}`);

    const { root } = await cdp.send('DOM.getDocument');
    const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: 'footer input[type="file"]' });
    if (!nodeId) throw new Error('no restore file input found in the footer');
    await cdp.send('DOM.setFileInputFiles', { nodeId, files: [file] });
    await waitFor(cdp, `(${OWN_COUNT}) === 2`, 'the restore to repopulate the page');
    step(5, 'restored from the file');

    const after = await cdp.eval(`JSON.parse(localStorage.getItem(${JSON.stringify(STORAGE_KEY)}))`);
    const same = JSON.stringify(after) === JSON.stringify(SEED);
    if (!same) throw new Error(`restored state does not match the seed:\n  got:  ${JSON.stringify(after)}\n  want: ${JSON.stringify(SEED)}`);
    const restoredOwn = await cdp.eval(OWN_COUNT);
    const customVisible = await cdp.eval(`document.body.innerText.toLowerCase().includes('qa test watch')`);
    if (!customVisible) throw new Error('the hand-added watch did not come back into the catalog');
    step(6, `verified — stored state byte-identical, Own = ${restoredOwn}, hand-added watch is back`);

    console.log('\nRESTORE DRIVE PASS');
  } catch (err) {
    failed = true;
    console.error(`\nRESTORE DRIVE FAIL — ${err.message}`);
  } finally {
    cdp?.ws.close();
    chrome.kill('SIGKILL'); // SIGTERM can leave Chrome holding the debug port
    server.close();
  }
  // Explicit exit: killing Chrome leaves a child handle that can keep node's
  // event loop alive well past the last assertion, and a QA driver that hangs
  // after printing PASS is indistinguishable from one that hung during a check.
  process.exit(failed ? 1 : 0);
}

main().catch((err) => { console.error(`\nRESTORE DRIVE FAIL — ${err.message}`); process.exit(1); });
