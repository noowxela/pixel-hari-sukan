#!/usr/bin/env node
/**
 * verify-pixel-hari-sukan helper. Run from the repo root:
 *   node .cursor/skills/verify-pixel-hari-sukan/scripts/verify.mjs launch
 *   node .cursor/skills/verify-pixel-hari-sukan/scripts/verify.mjs doctor
 *   node .cursor/skills/verify-pixel-hari-sukan/scripts/verify.mjs drive <hub|badminton|menu|rules|games>
 *   node .cursor/skills/verify-pixel-hari-sukan/scripts/verify.mjs cleanup
 *
 * Env: VERIFY_PORT (default 4370), VERIFY_EVIDENCE (default /tmp/verify-pixel-hari-sukan-evidence),
 *      PLAYWRIGHT (path to playwright index.mjs).
 * State: /tmp/verify-pixel-hari-sukan-run/{run.json,server.log}
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SKILL_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = path.resolve(SKILL_DIR, '../../..');
const STATE_DIR = '/tmp/verify-pixel-hari-sukan-run';
const STATE_FILE = path.join(STATE_DIR, 'run.json');
const LOG_FILE = path.join(STATE_DIR, 'server.log');
const EVIDENCE = process.env.VERIFY_EVIDENCE || '/tmp/verify-pixel-hari-sukan-evidence';
const PORT = Number(process.env.VERIFY_PORT || 4370);
const BASE = `http://127.0.0.1:${PORT}`;
const GAMES = [
  ['bola-keranjang', 'Bola Keranjang'],
  ['badminton', 'Badminton'],
  ['bola-sepak', 'Bola Sepak'],
  ['lari-100m', 'Lari 100m'],
  ['lontar-peluru', 'Lontar Peluru'],
];

const readState = () => (fs.existsSync(STATE_FILE) ? JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')) : null);
function alive(pid) { try { process.kill(pid, 0); return true; } catch { return false; } }
function portOpen(port) {
  return new Promise((resolve) => {
    const s = net.connect({ host: '127.0.0.1', port }, () => { s.end(); resolve(true); });
    s.on('error', () => resolve(false));
  });
}
async function status(url) { try { return (await fetch(url)).status; } catch { return 0; } }

async function launch() {
  const st = readState();
  if (st && alive(st.pid)) throw new Error(`verification server already running (pid ${st.pid}); run cleanup first`);
  if (await portOpen(PORT)) throw new Error(`port ${PORT} is taken by a process this run did not start; set VERIFY_PORT`);
  fs.mkdirSync(STATE_DIR, { recursive: true });
  const log = fs.openSync(LOG_FILE, 'a');
  const child = spawn('node', ['serve.mjs'], { cwd: ROOT, detached: true, stdio: ['ignore', log, log], env: { ...process.env, PORT: String(PORT) } });
  child.unref();
  fs.closeSync(log);
  fs.writeFileSync(STATE_FILE, JSON.stringify({ pid: child.pid, port: PORT, startedAt: new Date().toISOString() }, null, 2));
  const t0 = Date.now();
  while (Date.now() - t0 < 15000) {
    if ((await status(`${BASE}/`)) === 200) { console.log(JSON.stringify({ ok: true, url: `${BASE}/`, pid: child.pid, port: PORT })); return; }
    await new Promise((r) => setTimeout(r, 200));
  }
  try { process.kill(-child.pid, 'SIGTERM'); } catch {}
  throw new Error(`serve.mjs did not answer on ${BASE}/; see ${LOG_FILE}`);
}

async function doctor() {
  const st = readState();
  const problems = [];
  if (!st) problems.push('no run.json: this verification run did not launch a server');
  else {
    if (!alive(st.pid)) problems.push(`pid ${st.pid} is not running`);
    if (st.port !== PORT) problems.push(`state port ${st.port} != VERIFY_PORT ${PORT}`);
  }
  for (const p of ['/', ...GAMES.map(([id]) => `/${id}/index.html`), '/engine.js', '/shell.js']) {
    const code = await status(BASE + p);
    if (code !== 200) problems.push(`GET ${p} -> ${code}`);
  }
  console.log(JSON.stringify({ ok: problems.length === 0, url: `${BASE}/`, pid: st?.pid ?? null, problems }, null, 2));
  if (problems.length) process.exit(1);
}

async function loadChromium() {
  const req = createRequire(path.join(ROOT, 'package.json'));
  for (const t of [process.env.PLAYWRIGHT, 'playwright', 'playwright-core'].filter(Boolean)) {
    try {
      const m = t.startsWith('/') ? await import(pathToFileURL(t).href) : await import(pathToFileURL(req.resolve(t)).href);
      const c = m.chromium || m.default?.chromium;
      if (c) return c;
    } catch {}
  }
  throw new Error('Playwright not found. Set PLAYWRIGHT=/abs/path/to/playwright/index.mjs');
}

async function openBrowser() {
  const st = readState();
  if (!st || !alive(st.pid)) throw new Error('doctor would fail: run launch first');
  const chromium = await loadChromium();
  let browser;
  try { browser = await chromium.launch({ channel: 'chrome', headless: true }); }
  catch { browser = await chromium.launch({ headless: true }); }
  const page = await browser.newPage({ viewport: { width: 1000, height: 800 } });
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 200)));
  return { browser, page, errors };
}

async function proof(name, page, region, extra = {}) {
  const dir = path.join(EVIDENCE, name);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'aria.txt'), await region.ariaSnapshot());
  await page.screenshot({ path: path.join(dir, 'page.png') });
  fs.writeFileSync(path.join(dir, 'meta.json'), JSON.stringify({ feature: name, url: page.url(), at: new Date().toISOString(), ...extra }, null, 2));
  console.log(JSON.stringify({ ok: true, feature: name, url: page.url(), evidence: dir }));
}
const assert = (c, m) => { if (!c) throw new Error(`assertion failed: ${m}`); };
const scoreText = async (page) => (await page.locator('body').innerText()).split('\n')[0];

async function drive(feature) {
  const { browser, page, errors } = await openBrowser();
  try {
    if (feature === 'hub') {
      await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
      await page.getByRole('heading', { level: 1, name: 'Pixel sports in a Malaysian park' }).waitFor();
      const cards = await page.locator('.card a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
      assert(cards.length === 5, `hub should list 5 games, got ${cards.length}`);
      const broken = await page.locator('.card img').evaluateAll((imgs) => imgs.filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.getAttribute('src')));
      assert(broken.length === 0, `broken card stills: ${broken}`);
      await page.getByRole('link', { name: /^Badminton:/ }).click();
      await page.waitForURL(/badminton\/index\.html/);
      await page.locator('canvas#c').waitFor();
      await proof('hub', page, page.locator('body'), { action: 'opened hub (5 cards, stills loaded), clicked the Badminton card', cards, pageErrors: errors });
      return;
    }
    if (feature === 'badminton') {
      await page.goto(`${BASE}/badminton/index.html`, { waitUntil: 'networkidle' });
      await page.locator('canvas#c').waitFor();
      await page.waitForTimeout(800);
      const before = await scoreText(page);
      const shotBefore = path.join(EVIDENCE, 'badminton');
      fs.mkdirSync(shotBefore, { recursive: true });
      await page.screenshot({ path: path.join(shotBefore, 'before.png') });
      await page.locator('canvas#c').focus();
      for (let i = 0; i < 8; i++) { await page.keyboard.press('Space'); await page.waitForTimeout(650); }
      const after = await scoreText(page);
      const statusLine = await page.locator('[role=status]').innerText().catch(() => '');
      assert(before !== after || statusLine, 'game state text did not change after taps');
      await proof('badminton', page, page.locator('body'), { action: 'focused the canvas and pressed Space 8 times', before, after, status: statusLine, pageErrors: errors });
      return;
    }
    if (feature === 'menu') {
      await page.goto(`${BASE}/lari-100m/index.html`, { waitUntil: 'networkidle' });
      const toggle = page.locator('#menu-btn');
      await toggle.click();
      assert((await toggle.getAttribute('aria-expanded')) === 'true', 'menu did not open');
      const items = await page.locator('#list a').allInnerTexts();
      await proof('menu-open', page, page.getByRole('navigation', { name: 'Games' }), { action: 'opened the game menu on Lari 100m', items });
      await page.keyboard.press('Escape');
      assert((await toggle.getAttribute('aria-expanded')) === 'false', 'Escape did not close the menu');
      await toggle.click();
      await page.locator('#list').getByRole('link', { name: 'All games' }).click();
      await page.waitForURL((u) => /^\/(index\.html)?$/.test(new URL(u).pathname));
      await proof('menu', page, page.locator('main'), { action: 'Escape closed the menu; reopened and clicked All games -> hub', items, pageErrors: errors });
      return;
    }
    if (feature === 'rules') {
      await page.goto(`${BASE}/bola-sepak/index.html`, { waitUntil: 'networkidle' });
      await page.getByRole('button', { name: 'Rules' }).click();
      const dlg = page.locator('dialog#rules');
      await dlg.waitFor({ state: 'visible' });
      const title = await dlg.locator('#rules-title').innerText();
      const steps = await dlg.locator('li').count();
      assert(title === 'Bola Sepak' && steps > 0, `rules dialog title ${title}, steps ${steps}`);
      await proof('rules-open', page, dlg, { action: 'opened Rules on Bola Sepak', title, steps });
      await dlg.getByRole('button', { name: 'Close' }).click();
      await page.waitForTimeout(300);
      assert(!(await dlg.isVisible()), 'Close did not close the rules dialog');
      const sound = page.getByRole('button', { name: /^sound/ });
      const s0 = await sound.innerText();
      await sound.click();
      const s1 = await sound.innerText();
      assert(s0 !== s1, `sound toggle did not change (${s0})`);
      await proof('rules', page, page.locator('body'), { action: `closed Rules with Close; toggled sound (${s0} -> ${s1})`, pageErrors: errors });
      return;
    }
    if (feature === 'games') {
      const results = [];
      for (const [id, title] of GAMES) {
        await page.goto(`${BASE}/${id}/index.html`, { waitUntil: 'networkidle' });
        await page.locator('canvas#c').waitFor();
        await page.waitForTimeout(700);
        const label = await page.locator('canvas#c').getAttribute('aria-label');
        const menu = await page.locator('#menu-btn').innerText();
        const painted = await page.locator('canvas#c').evaluate((c) => {
          const ctx = c.getContext('2d');
          if (!ctx) return -1;
          const d = ctx.getImageData(0, 0, c.width, c.height).data;
          const seen = new Set();
          for (let i = 0; i < d.length; i += 16) seen.add(`${d[i]},${d[i + 1]},${d[i + 2]},${d[i + 3]}`);
          return seen.size;
        });
        results.push({ id, title, canvasLabel: label, menuButton: menu, distinctColours: painted });
        assert(painted !== 1, `${id} canvas looks blank`);
        fs.mkdirSync(path.join(EVIDENCE, 'games'), { recursive: true });
        await page.screenshot({ path: path.join(EVIDENCE, 'games', `${id}.png`) });
      }
      await proof('games', page, page.locator('body'), { action: 'opened each of the 5 games and checked the canvas is drawn', results, pageErrors: errors });
      return;
    }
    throw new Error(`unknown feature ${feature}; use hub | badminton | menu | rules | games`);
  } finally {
    await browser.close();
  }
}

async function cleanup() {
  const st = readState();
  if (st && alive(st.pid)) {
    try { process.kill(-st.pid, 'SIGTERM'); } catch { try { process.kill(st.pid, 'SIGTERM'); } catch {} }
    await new Promise((r) => setTimeout(r, 600));
  }
  fs.rmSync(STATE_DIR, { recursive: true, force: true });
  console.log(JSON.stringify({ ok: true, evidenceKept: fs.existsSync(EVIDENCE) ? fs.readdirSync(EVIDENCE) : [], evidence: EVIDENCE }));
}

const [cmd, arg] = process.argv.slice(2);
try {
  if (cmd === 'launch') await launch();
  else if (cmd === 'doctor') await doctor();
  else if (cmd === 'drive') await drive(arg);
  else if (cmd === 'cleanup') await cleanup();
  else { console.error('usage: verify.mjs launch | doctor | drive <feature> | cleanup'); process.exit(2); }
} catch (e) { console.error(JSON.stringify({ ok: false, error: e.message })); process.exit(1); }
