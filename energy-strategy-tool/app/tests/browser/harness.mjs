// Shared set-up of the browser checks (tests/browser-tests.mjs): finds Playwright and Chromium (or prints SKIP and ends),
// runs one check at a time and prints its result, opens the built page and drives it as a user would.

import { createRequire } from 'node:module';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
export const ROOT = fileURLToPath(new URL('../..', import.meta.url));
export const FILE = join(ROOT, 'dist', 'energy-tool-single-file.html');
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'];

function tryRequire(name) {
  try { return require(require.resolve(name)); } catch { /* fall through */ }
  for (const base of [ROOT, process.cwd(), '/home/claude']) {
    try { return require(require.resolve(name, { paths: [base] })); } catch { /* next */ }
  }
  return null;
}
function tryResolve(name) {
  try { return require.resolve(name); } catch { return null; }
}

export const results = [];
export let failures = 0;
// BROWSER_ONLY=<regex> runs only the matching checks (development aid; the full run is the default).
const ONLY = process.env.BROWSER_ONLY ? new RegExp(process.env.BROWSER_ONLY) : null;
export async function check(name, fn) {
  if (ONLY && !ONLY.test(name)) return;
  const t0 = Date.now();
  try {
    const info = await fn();
    if (info && info.skip) { results.push({ name, status: 'SKIP' }); console.log(`SKIP  ${name}\n      ${info.skip}`); return; }
    results.push({ name, status: 'PASS' });
    console.log(`PASS  ${name}  (${((Date.now() - t0) / 1000).toFixed(1)} s)${info ? `\n      ${info}` : ''}`);
  } catch (e) {
    failures++;
    results.push({ name, status: 'FAIL' });
    console.log(`FAIL  ${name}\n      ${e && e.stack ? e.stack.split('\n').slice(0, 4).join('\n      ') : e}`);
  }
}
export function ok(cond, msg) { if (!cond) throw new Error(msg); }

const pw = tryRequire('playwright');
if (!pw) {
  console.log('SKIP  browser tests: Playwright is not installed or not resolvable (require("playwright")). Nothing was run.');
  process.exit(0);
}
if (!existsSync(FILE)) {
  console.log(`FAIL  browser tests: ${FILE} is missing. Run "npm run build" first.`);
  process.exit(1);
}
export const AXE = tryResolve('axe-core/axe.min.js');

async function launch() {
  const opts = { headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] };
  try { return await pw.chromium.launch(opts); } catch (e1) {
    const roots = [process.env.PLAYWRIGHT_BROWSERS_PATH, '/opt/pw-browsers'].filter(Boolean);
    for (const r of roots) {
      if (!existsSync(r)) continue;
      for (const d of readdirSync(r).filter((x) => /^chromium-\d+$/.test(x)).sort().reverse()) {
        const exe = join(r, d, 'chrome-linux', 'chrome');
        if (existsSync(exe)) { try { return await pw.chromium.launch({ ...opts, executablePath: exe }); } catch { /* next */ } }
      }
    }
    throw e1;
  }
}

export let browser;
try { browser = await launch(); } catch (e) {
  console.log(`SKIP  browser tests: Chromium could not be launched (${String(e.message).split('\n')[0]}). Nothing was run.`);
  process.exit(0);
}
console.log(`Browser tests on ${pathToFileURL(FILE).href}\nChromium ${browser.version()}, Playwright ${pw.chromium ? require(require.resolve('playwright/package.json')).version : '?'}, axe-core ${AXE ? require(AXE.replace(/axe\.min\.js$/, 'package.json')).version : 'not found'}`);

// The console errors and page errors of a page, as a list that grows while the page is used.
export function watchErrors(page) {
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  return errors;
}
// Waits until the run has finished or failed.
export const runEnded = (page, timeout = 420000) => page.waitForFunction(() => {
  const t = (document.querySelector('.status') || {}).textContent || '';
  return /Run failed/.test(t) || (/Last run/.test(t) && !/Screening options/.test(t));
}, null, { timeout, polling: 250 });

// Since 2615b39 the app opens with the launch study (ten buildings of 125 MW). The checks written for the T1 example pass
// example: 't1': the page opens with "?example=t1" in its address and runs T1 in place of the launch study (2026-12-14;
// app/BUILD-NOTES.md, "Browser checks on the launch study"). The others open the page as a user does.
// Since 2026-12-15 the app opens without a run (the owner: "I want to be able to press a button because I want to go
// through the inputs without it automatically being running already"): once the page has drawn, press Run simulation
// if no run has started. The click leaves the keyboard focus on that button, so the next Tab would go to the control
// after it ("Open…"); put the focus starting point back at the top of the page, as on a fresh load, so the checks that
// count Tab stops from the top (B2, the skip links) start where a user's first Tab starts.
export async function startRunIfIdle(p) {
  // Work package 45: the app opens on the Project tab, so the Results page (and "#no-run-yet" in it) is in the page but
  // hidden until Results is selected: wait for it to be there, not to be visible.
  await p.waitForSelector('#no-run-yet, .run-pill.pill-run, .run-pill.pill-ok, .run-pill.pill-bad, .run-pill.pill-stale', { timeout: 120000, state: 'attached' });
  if (await p.locator('#no-run-yet').count()) {
    await p.locator('#run-now').click();
    await p.evaluate(() => { const b = document.body; b.tabIndex = -1; b.focus(); b.removeAttribute('tabindex'); window.scrollTo(0, 0); });
  }
}
// Work package 45 (2026-12-16): the results open on Overview (the top three). The checks written before it read the
// Options view, so the page opens there unless a check asks for another view (tab: 'overview', or null to leave it).
export async function openPage({ width = 1400, height = 900, colorScheme = 'light', isMobile = false, hasTouch = false, siteBeta = false, example = null, tab = 'options', change = null } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme, isMobile, hasTouch, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.setDefaultTimeout(60000);
  const errors = watchErrors(page);
  const t0 = Date.now();
  await page.goto(`${pathToFileURL(FILE).href}${example ? `?example=${example}` : ''}`, { waitUntil: 'load' });
  if (change) await openChanged(page, change);
  await startRunIfIdle(page);
  await runEnded(page);
  const status = (await page.locator('.status').innerText()).replace(/\s+/g, ' ').trim();
  ok(!/Run failed/.test(status), `run failed: ${status}`);
  // The Site tab is a Beta feature, off by default (walkthrough, 2026-10-21): checks that use it turn it on in the
  // general settings first, as a user would. It is a view setting, so no re-run follows.
  if (siteBeta) await enableSiteBeta(page);
  if (tab) await showView(page, tab);
  return { ctx, page, errors, loadS: (Date.now() - t0) / 1000, status };
}
// The pin's latitude as the map names it (the latitude and longitude fields went on 2026-12-22, owner).
export const pinLat = async (page) => { const m = /Pin at ([\d.]+)° ([NS])/.exec(await page.locator('#map-picker').getAttribute('aria-label')); return (m[2] === 'S' ? -1 : 1) * Number(m[1]); };
// Changes the inputs through a saved study opened again.
async function openChanged(page, change) {
  await page.waitForSelector('#save-study');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('#save-study').click()]);
  const study = JSON.parse(readFileSync(await dl.path(), 'utf8'));
  change(study.inputs); study.result = null;
  await page.locator('#open-study-file').setInputFiles({ name: 'changed.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(study)) });
  await page.waitForFunction(() => /Opened "/.test(document.body.textContent), null, { timeout: 30000 });
  await page.waitForSelector('#no-run-yet', { state: 'attached' });
}
// Places the pin exactly.
export const setPin = (page, lat, lon) => openChanged(page, (i) => { i.project.lat = lat; i.project.lon = lon; });
// The launch study with orders at a steady pace (OPEN-QUESTIONS 410) and a PPA at €85 per MWh. In strict proportion (412)
// no option powers all ten of its buildings, and with the country's own PPA price the best PPA covers the whole load, so
// the tick box, the presets and the sizing search have nothing to show.
export const STEADY = (i) => { i.settings.deliveryRule = 'queue'; i.utilities.ppaPrice = 85; };
export const tradeoffsTab = (page) => page.getByRole('tab', { name: 'Trade-offs', exact: true });
// Work package 45: the ribbon (tabs along the top) shows one page at a time: an input section, or Results.
export async function showPage(page, id) {
  const t = page.locator(`#rib-${id}`);
  if ((await t.getAttribute('aria-selected')) !== 'true') await t.click();
  await page.waitForFunction((x) => { const el = document.getElementById(x === 'results' ? 'results' : `ip-${x}`); return el && !el.hidden; }, id, { timeout: 10000 });
}
// A results view (Overview, Options, Trade-offs, …): Results shown, then the view's tab clicked (as a user would).
export async function selectView(page, id) {
  await showPage(page, 'results');
  await page.locator(`#tab-${id}`).click();
}
// The same, with the keyboard focus put back at the top of the page.
export async function showView(page, id) {
  await showPage(page, 'results');
  const t = page.locator(`#tab-${id}`);
  if (await t.count() && (await t.getAttribute('aria-selected')) !== 'true') await t.click();
  await page.evaluate(() => { const b = document.body; b.tabIndex = -1; b.focus(); b.removeAttribute('tabindex'); window.scrollTo(0, 0); });
}
async function enableSiteBeta(page) {
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.locator('#gs-site-beta').check();
  await page.getByRole('button', { name: 'Close settings' }).click();
  await page.waitForSelector('a.skip[href="#site-plan"]', { state: 'attached' });
  // Put the sequential focus starting point back at the top of the page, as on a fresh load.
  await page.evaluate(() => { const b = document.body; b.tabIndex = -1; b.focus(); b.removeAttribute('tabindex'); window.scrollTo(0, 0); });
}
// The Site page: designed, run and read on the ribbon's "Site" tab, before or after a simulation (OPEN-QUESTIONS 365).
export const siteTab = (page) => page.locator('#rib-site');
const planDone = (page) => page.waitForFunction(() => { const d = document.querySelector('.spl'); return d && d.dataset.plan === 'done'; }, null, { timeout: 180000, polling: 100 });
export async function runPlan(page) { await page.locator('#run-site-plan').click(); await planDone(page); }
// Site tab helpers: wait for the thumbnails, open every collapsible section, wait for a re-run after a site edit.
export async function openSite(page) {
  await showPage(page, 'site');
  await page.waitForSelector('.site-views');
  await openDetails(page);
  await page.waitForSelector('#site-plan', { state: 'visible' });
}
export const openDetails = (page) => page.evaluate(() => { const d = document.querySelector('.site-details'); if (d) d.open = true; });
export const openAllSiteDetails = (page) => page.evaluate(() => document.querySelectorAll('.site details').forEach((d) => { d.open = true; }));
// Work package 42 (OPEN-QUESTIONS 290 and 300): changing an input starts no run. A check that needs the results of its
// change presses "Run simulation" and waits for that run to start and to finish.
export async function runNow(page) {
  await page.locator('#run-now').click();
  await page.waitForFunction(() => /Screening options/.test((document.querySelector('.status') || {}).textContent || ''), null, { timeout: 30000, polling: 50 });
  await runEnded(page);
}
export async function waitSiteRerun(page, editorText) {
  // The edit shows on the plan at once; the results are out of date until "Run simulation" (work package 42).
  await page.waitForFunction((t) => { const ed = document.querySelector('.site-editor'); return ed && ed.textContent.includes(t); }, editorText, { timeout: 30000, polling: 100 });
  await page.waitForSelector('#stale-note', { timeout: 10000, state: 'attached' });
  await runNow(page);
  ok(await page.locator('#stale-note').count() === 0, 'still out of date after the run');
  await showPage(page, 'site');
  await page.waitForFunction((t) => { const ed = document.querySelector('.site-editor'); return ed && ed.textContent.includes(t); }, editorText, { timeout: 30000, polling: 100 });
}
export const pageWidths = (page) => page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
// Work package 45: each input section is a page of the ribbon; show the page a field is on (and open any fold around
// it) before using it, as a user would. A field on the results is shown by selecting Results.
export async function reveal(loc) {
  const where = await loc.first().evaluate((el) => {
    for (let d = el.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) d.open = true;
    const pg = el.closest('.input-page');
    return pg ? pg.dataset.page : el.closest('#results') ? 'results' : null;
  });
  if (where) await showPage(loc.page(), where);
}
// A weight preset (on the Requirements tab since work package 45), then back to the Options view, as a user would.
export async function clickPreset(page, label) {
  await reveal(page.locator('.preset-row'));
  await page.locator('.preset-row button', { hasText: label }).click();
  await selectView(page, 'options');
}
export async function active(page) {
  return page.evaluate(() => {
    const el = document.activeElement;
    if (!el || el === document.body) return { tag: 'body', id: '', text: '', inPanel: false, inMain: false, inChart: false, visible: false, focusVisible: false };
    const r = el.getBoundingClientRect();
    let fv = false; try { fv = el.matches(':focus-visible'); } catch { fv = false; }
    const cs = getComputedStyle(el);
    return {
      tag: el.tagName.toLowerCase(), id: el.id || '', cls: el.getAttribute('class') || '', role: el.getAttribute('role') || '',
      text: (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60),
      inPanel: !!el.closest('#inputs-panel'), inMain: !!el.closest('#results'), inChart: el.id === 'tradeoffs-chart',
      visible: r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && cs.visibility !== 'hidden',
      focusVisible: fv,
    };
  });
}
export const liveText = (page) => page.evaluate(() => { const l = document.querySelector('.pareto-chart [aria-live]'); return l ? l.textContent.replace(/\s+/g, ' ').trim() : ''; });
const num = (s) => Number(String(s).replace(/,/g, ''));
export function axisValues(text) {
  // "…. LCOE 134 €/MWh; Carbon, location-based 113 gCO₂e/kWh; …"
  const m = text.match(/Rank \d+, score [\d.]+\. [^;]*? ([\d,.]+) [^;]*; [^;]*? ([\d,.]+) [^;]*;/);
  return m ? { x: num(m[1]), y: num(m[2]) } : null;
}
export async function runAxe(page, label) {
  if (!AXE) return { label, skipped: true };
  if (!(await page.evaluate(() => !!window.axe))) await page.addScriptTag({ path: AXE });
  const r = await page.evaluate(async (tags) => {
    const res = await window.axe.run(document, { runOnly: { type: 'tag', values: tags } });
    const pick = (v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, target: v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | '), msg: ((v.nodes[0] && (v.nodes[0].any[0] || v.nodes[0].all[0] || v.nodes[0].none[0])) || {}).message || '' });
    return { violations: res.violations.map(pick), incomplete: res.incomplete.map(pick), passes: res.passes.length };
  }, AXE_TAGS);
  return { label, ...r };
}
export const axeLine = (r) => {
  const by = {}; for (const v of r.violations) by[v.impact] = (by[v.impact] || 0) + 1;
  return `${r.label}: ${r.passes} rules passed, violations ${JSON.stringify(by)}${r.violations.length ? ` [${r.violations.map((v) => `${v.impact} ${v.id} ×${v.nodes}: ${v.target}`).join('; ')}]` : ''}, needs review ${r.incomplete.length ? r.incomplete.map((v) => `${v.id} ×${v.nodes}`).join(', ') : 'none'}`;
};
export const serious = (r) => r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
// axe leaves text it cannot place against a background as "needs review" (here: run-log rows clipped by
// the log's scroll box). Check those nodes from computed styles: foreground over the composited
// backgrounds of the element and its ancestors; 4.5:1, or 3:1 for large text.
export async function verifyNeedsReviewContrast(page) {
  if (!AXE) return null;
  if (!(await page.evaluate(() => !!window.axe))) await page.addScriptTag({ path: AXE });
  return page.evaluate(async () => {
    const res = await window.axe.run(document, { runOnly: { type: 'rule', values: ['color-contrast'] } });
    const inc = res.incomplete.find((v) => v.id === 'color-contrast');
    const parse = (c) => { const m = String(c).match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(',').map((x) => Number(x.trim())); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
    const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
    const lum = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
    const over = (top, bot) => ({ r: top.r * top.a + bot.r * (1 - top.a), g: top.g * top.a + bot.g * (1 - top.a), b: top.b * top.a + bot.b * (1 - top.a), a: 1 });
    const bgOf = (el) => {
      const layers = [];
      for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c.a > 0) { layers.push(c); if (c.a >= 1) break; } }
      let bg = { r: 255, g: 255, b: 255, a: 1 };
      for (let i = layers.length - 1; i >= 0; i--) bg = over(layers[i], bg);
      return bg;
    };
    let n = 0, icons = 0, worst = null; const below = [];
    for (const node of inc ? inc.nodes : []) {
      const msg = ((node.any[0] || {}).message) || '';
      if (/non-text characters/.test(msg)) { icons++; continue; }
      const el = document.querySelector(node.target[0]);
      if (!el) continue;
      const cs = getComputedStyle(el);
      const bg = bgOf(el);
      const fg = over(parse(cs.color), bg);
      const [hi, lo] = [lum(fg), lum(bg)].sort((a, b) => b - a);
      const ratio = (hi + 0.05) / (lo + 0.05);
      const size = parseFloat(cs.fontSize), bold = Number(cs.fontWeight) >= 700;
      const min = size >= 24 || (bold && size >= 18.66) ? 3 : 4.5;
      n++;
      if (!worst || ratio < worst.ratio) worst = { ratio: Math.round(ratio * 100) / 100, target: node.target.join(' '), color: cs.color, size };
      if (ratio < min) below.push(`${node.target.join(' ')} ${ratio.toFixed(2)}:1`);
    }
    return { n, icons, worst, below };
  });
}
export const reviewLine = (label, v) => `${label}: ${v.n} "needs review" text nodes checked from computed styles, lowest ${v.worst ? `${v.worst.ratio}:1 (${v.worst.target.slice(0, 50)}, ${v.worst.color}, ${v.worst.size}px)` : 'n/a'}, ${v.below.length} below the minimum; ${v.icons} icon-only glyphs (decorative, beside text)`;

export const report = {};

// The Dispatch and Sensitivity tabs.
const dispatchTab = (page) => page.getByRole('tab', { name: 'Dispatch', exact: true });
const sensitivityTab = (page) => page.getByRole('tab', { name: 'Sensitivity', exact: true });
export async function openDispatch(page) {
  await dispatchTab(page).click();
  await page.waitForSelector('#dispatch-chart', { timeout: 60000 });
}
export async function runTornado(page) {
  await sensitivityTab(page).click();
  await page.getByRole('button', { name: /Run sensitivity|Run again/ }).click();
  await page.waitForSelector('#tornado-chart', { timeout: 120000 });
}
export const openAllDetails = (page, sel) => page.evaluate((q) => document.querySelectorAll(`${q} details`).forEach((d) => { d.open = true; }), sel);
// Keyboard readout of a chart: focus it, press keys, return the live-region text and the visible readout text.
export async function chartReadout(page, sel, keys) {
  await page.focus(sel);
  for (const k of keys) await page.keyboard.press(k);
  await page.waitForTimeout(150);
  return page.evaluate((q) => {
    const el = document.querySelector(q);
    const live = el.querySelector('[aria-live]');
    const tip = el.querySelector('.sc-tip, .tor-tip');
    let fv = false; try { fv = el.matches(':focus-visible'); } catch { fv = false; }
    return { live: live ? live.textContent.replace(/\s+/g, ' ').trim() : '', tip: tip ? tip.textContent.replace(/\s+/g, ' ').trim() : '', focused: document.activeElement === el, focusVisible: fv };
  }, sel);
}
// Makes a change (act), waits for the out-of-date notice, then runs (work package 42).
export async function waitRunAfter(page, act) {
  await act();
  // The notice is on the Results tab, hidden while an input tab is shown (work package 45).
  await page.waitForSelector('#stale-note', { timeout: 10000, state: 'attached' });
  await runNow(page);
}
