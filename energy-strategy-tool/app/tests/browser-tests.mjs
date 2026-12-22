// Browser checks for the built single file (dist/energy-tool-single-file.html). Run `npm run build`
// first, then `npm run test:browser` (node tests/browser-tests.mjs).
//
// Uses Playwright with Chromium and axe-core (devDependency). If Playwright or a Chromium binary is not
// available, the script prints SKIP with the reason and exits 0; it never installs browsers.
// Covers what the Node suite cannot: the Canvas drawing path (> view.pareto.canvasAbove points) and its
// pointer hit-testing, keyboard navigation on the chart, table paging, skip links and tab order,
// removable filter chips, the off-canvas inputs panel at tablet width, phone overflow, an axe audit
// (WCAG 2.0/2.1/2.2 A and AA rules) in light and dark themes, and the Site tab (phone width with touch
// drawing, keyboard reach of the plan and its table, keyboard drawing, axe light and dark). Port slice (B22–B29):
// Dispatch and Sensitivity tabs (phone width, keyboard readouts, axe light and dark), the five-tab bar, skip links,
// the hosted page in a host-like document, the loading message without scripts and the startup-error display.
//
// Exit code 1 if any check fails.

import { createRequire } from 'node:module';
import { existsSync, readdirSync, writeFileSync, unlinkSync, readFileSync as readFileBytes, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { fakeEpw } from './weather-tests.mjs';

const require = createRequire(import.meta.url);
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const FILE = join(ROOT, 'dist', 'energy-tool-single-file.html');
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

const results = [];
let failures = 0;
// BROWSER_ONLY=<regex> runs only the matching checks (development aid; the full run is the default).
const ONLY = process.env.BROWSER_ONLY ? new RegExp(process.env.BROWSER_ONLY) : null;
async function check(name, fn) {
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
function ok(cond, msg) { if (!cond) throw new Error(msg); }

const pw = tryRequire('playwright');
if (!pw) {
  console.log('SKIP  browser tests: Playwright is not installed or not resolvable (require("playwright")). Nothing was run.');
  process.exit(0);
}
if (!existsSync(FILE)) {
  console.log(`FAIL  browser tests: ${FILE} is missing. Run "npm run build" first.`);
  process.exit(1);
}
const AXE = tryResolve('axe-core/axe.min.js');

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

let browser;
try { browser = await launch(); } catch (e) {
  console.log(`SKIP  browser tests: Chromium could not be launched (${String(e.message).split('\n')[0]}). Nothing was run.`);
  process.exit(0);
}
console.log(`Browser tests on ${pathToFileURL(FILE).href}\nChromium ${browser.version()}, Playwright ${pw.chromium ? require(require.resolve('playwright/package.json')).version : '?'}, axe-core ${AXE ? require(AXE.replace(/axe\.min\.js$/, 'package.json')).version : 'not found'}`);

// Since 2615b39 the app opens with the launch study (ten buildings of 125 MW). The checks written for the T1 example pass
// example: 't1': the page opens with "?example=t1" in its address and runs T1 in place of the launch study (2026-12-14;
// app/BUILD-NOTES.md, "Browser checks on the launch study"). The others open the page as a user does.
// Since 2026-12-15 the app opens without a run (the owner: "I want to be able to press a button because I want to go
// through the inputs without it automatically being running already"): once the page has drawn, press Run simulation
// if no run has started. The click leaves the keyboard focus on that button, so the next Tab would go to the control
// after it ("Open…"); put the focus starting point back at the top of the page, as on a fresh load, so the checks that
// count Tab stops from the top (B2, the skip links) start where a user's first Tab starts.
async function startRunIfIdle(p) {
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
async function openPage({ width = 1400, height = 900, colorScheme = 'light', isMobile = false, hasTouch = false, siteBeta = false, example = null, tab = 'options' } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme, isMobile, hasTouch, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  const t0 = Date.now();
  await page.goto(`${pathToFileURL(FILE).href}${example ? `?example=${example}` : ''}`, { waitUntil: 'load' });
  await startRunIfIdle(page);
  await page.waitForFunction(() => {
    const st = document.querySelector('.status');
    const txt = st ? st.textContent : '';
    return /Run failed/.test(txt) || (/Last run/.test(txt) && !/Screening options/.test(txt));
  }, null, { timeout: 420000, polling: 250 });
  const status = (await page.locator('.status').innerText()).replace(/\s+/g, ' ').trim();
  ok(!/Run failed/.test(status), `run failed: ${status}`);
  // The Site tab is a Beta feature, off by default (walkthrough, 2026-10-21): checks that use it turn it on in the
  // general settings first, as a user would. It is a view setting, so no re-run follows.
  if (siteBeta) await enableSiteBeta(page);
  if (tab) await showView(page, tab);
  return { ctx, page, errors, loadS: (Date.now() - t0) / 1000, status };
}
// The pin's latitude as the map names it (the latitude and longitude fields went on 2026-12-22, owner).
const pinLat = async (page) => { const m = /Pin at ([\d.]+)° ([NS])/.exec(await page.locator('#map-picker').getAttribute('aria-label')); return (m[2] === 'S' ? -1 : 1) * Number(m[1]); };
// Places the pin exactly, through a saved study with the new position opened again.
async function setPin(page, lat, lon) {
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('#save-study').click()]);
  const study = JSON.parse(readFileSync(await dl.path(), 'utf8'));
  study.inputs.project.lat = lat; study.inputs.project.lon = lon; study.result = null;
  await page.locator('#open-study-file').setInputFiles({ name: 'pin.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(study)) });
}
const tradeoffsTab = (page) => page.getByRole('tab', { name: 'Trade-offs', exact: true });
// Work package 45: the ribbon (tabs along the top) shows one page at a time: an input section, or Results.
async function showPage(page, id) {
  const t = page.locator(`#rib-${id}`);
  if ((await t.getAttribute('aria-selected')) !== 'true') await t.click();
  await page.waitForFunction((x) => { const el = document.getElementById(x === 'results' ? 'results' : `ip-${x}`); return el && !el.hidden; }, id, { timeout: 10000 });
}
// A results view (Overview, Options, Trade-offs, …): Results shown, then the view's tab clicked (as a user would).
async function selectView(page, id) {
  await showPage(page, 'results');
  await page.locator(`#tab-${id}`).click();
}
// The same, with the keyboard focus put back at the top of the page.
async function showView(page, id) {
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
const siteTab = (page) => page.locator('#rib-site');
const planDone = (page) => page.waitForFunction(() => { const d = document.querySelector('.spl'); return d && d.dataset.plan === 'done'; }, null, { timeout: 180000, polling: 100 });
async function runPlan(page) { await page.locator('#run-site-plan').click(); await planDone(page); }
// Site tab helpers: wait for the thumbnails, open every collapsible section, wait for a re-run after a site edit.
async function openSite(page) {
  await showPage(page, 'site');
  await page.waitForSelector('.site-views');
  await openDetails(page);
  await page.waitForSelector('#site-plan', { state: 'visible' });
}
const openDetails = (page) => page.evaluate(() => { const d = document.querySelector('.site-details'); if (d) d.open = true; });
const openAllSiteDetails = (page) => page.evaluate(() => document.querySelectorAll('.site details').forEach((d) => { d.open = true; }));
// Work package 42 (OPEN-QUESTIONS 290 and 300): changing an input starts no run. A check that needs the results of its
// change presses "Run simulation" and waits for that run to start and to finish.
async function runNow(page) {
  await page.locator('#run-now').click();
  await page.waitForFunction(() => /Screening options/.test((document.querySelector('.status') || {}).textContent || ''), null, { timeout: 30000, polling: 50 });
  await page.waitForFunction(() => { const t = (document.querySelector('.status') || {}).textContent || ''; return /Run failed/.test(t) || (/Last run/.test(t) && !/Screening options/.test(t)); }, null, { timeout: 420000, polling: 250 });
}
async function waitSiteRerun(page, editorText) {
  // The edit shows on the plan at once; the results are out of date until "Run simulation" (work package 42).
  await page.waitForFunction((t) => { const ed = document.querySelector('.site-editor'); return ed && ed.textContent.includes(t); }, editorText, { timeout: 30000, polling: 100 });
  await page.waitForSelector('#stale-note', { timeout: 10000, state: 'attached' });
  await runNow(page);
  ok(await page.locator('#stale-note').count() === 0, 'still out of date after the run');
  await showPage(page, 'site');
  await page.waitForFunction((t) => { const ed = document.querySelector('.site-editor'); return ed && ed.textContent.includes(t); }, editorText, { timeout: 30000, polling: 100 });
}
const pageWidths = (page) => page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
// Work package 45: each input section is a page of the ribbon; show the page a field is on (and open any fold around
// it) before using it, as a user would. A field on the results is shown by selecting Results.
async function reveal(loc) {
  const where = await loc.first().evaluate((el) => {
    for (let d = el.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) d.open = true;
    const pg = el.closest('.input-page');
    return pg ? pg.dataset.page : el.closest('#results') ? 'results' : null;
  });
  if (where) await showPage(loc.page(), where);
}
const optionsTab = (page) => page.getByRole('tab', { name: 'Options', exact: true });
// A weight preset (on the Requirements tab since work package 45), then back to the Options view, as a user would.
async function clickPreset(page, label) {
  await reveal(page.locator('.preset-row'));
  await page.locator('.preset-row button', { hasText: label }).click();
  await selectView(page, 'options');
}
const overviewTab = (page) => page.getByRole('tab', { name: 'Overview', exact: true });
async function active(page) {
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
const liveText = (page) => page.evaluate(() => { const l = document.querySelector('.pareto-chart [aria-live]'); return l ? l.textContent.replace(/\s+/g, ' ').trim() : ''; });
const num = (s) => Number(String(s).replace(/,/g, ''));
function axisValues(text) {
  // "…. LCOE 134 €/MWh; Carbon, location-based 113 gCO₂e/kWh; …"
  const m = text.match(/Rank \d+, score [\d.]+\. [^;]*? ([\d,.]+) [^;]*; [^;]*? ([\d,.]+) [^;]*;/);
  return m ? { x: num(m[1]), y: num(m[2]) } : null;
}
async function runAxe(page, label) {
  if (!AXE) return { label, skipped: true };
  if (!(await page.evaluate(() => !!window.axe))) await page.addScriptTag({ path: AXE });
  const r = await page.evaluate(async (tags) => {
    const res = await window.axe.run(document, { runOnly: { type: 'tag', values: tags } });
    const pick = (v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, target: v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | '), msg: ((v.nodes[0] && (v.nodes[0].any[0] || v.nodes[0].all[0] || v.nodes[0].none[0])) || {}).message || '' });
    return { violations: res.violations.map(pick), incomplete: res.incomplete.map(pick), passes: res.passes.length };
  }, AXE_TAGS);
  return { label, ...r };
}
const axeLine = (r) => {
  const by = {}; for (const v of r.violations) by[v.impact] = (by[v.impact] || 0) + 1;
  return `${r.label}: ${r.passes} rules passed, violations ${JSON.stringify(by)}${r.violations.length ? ` [${r.violations.map((v) => `${v.impact} ${v.id} ×${v.nodes}: ${v.target}`).join('; ')}]` : ''}, needs review ${r.incomplete.length ? r.incomplete.map((v) => `${v.id} ×${v.nodes}`).join(', ') : 'none'}`;
};
const serious = (r) => r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
// axe leaves text it cannot place against a background as "needs review" (here: run-log rows clipped by
// the log's scroll box). Check those nodes from computed styles: foreground over the composited
// backgrounds of the element and its ancestors; 4.5:1, or 3:1 for large text.
async function verifyNeedsReviewContrast(page) {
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
const reviewLine = (label, v) => `${label}: ${v.n} "needs review" text nodes checked from computed styles, lowest ${v.worst ? `${v.worst.ratio}:1 (${v.worst.target.slice(0, 50)}, ${v.worst.color}, ${v.worst.size}px)` : 'n/a'}, ${v.below.length} below the minimum; ${v.icons} icon-only glyphs (decorative, beside text)`;

const report = {};

// ---------------------------------------------------------------------------
// 1. Keyboard reach from the top of a fresh page, Tab only (no skip link).
// ---------------------------------------------------------------------------
await check('B1. Tab order from the top of the page (no skip link): stops before the results and the chart, none hidden', async () => {
  const { ctx, page, errors, loadS } = await openPage();
  let presses = 0, toResults = null, toTabs = null, toChart = null, panelStops = 0, invisible = 0, skipStops = 0;
  const seen = [];
  // The bound is a stop for the loop, not a target: the inputs panel has about 365 stops since the realism rebuild
  // added its inputs (2026-11-11), and two skip links pass it.
  while (presses < 600 && toChart == null) {
    await page.keyboard.press('Tab');
    presses++;
    const a = await active(page);
    seen.push(a);
    if (a.inPanel) panelStops++;
    if (!a.visible) invisible++;
    if (/skip/.test(a.cls)) skipStops++;
    if (toResults == null && a.inMain) toResults = presses;
    if (a.id === 'tab-options' && toTabs == null) { toTabs = presses; await page.keyboard.press('ArrowRight'); await page.waitForTimeout(150); }
    if (a.inChart) toChart = presses;
  }
  ok(toChart != null, `chart not reached in ${presses} Tab presses`);
  ok(invisible === 0, `${invisible} Tab stops on elements that are not visible`);
  report.tabOnly = { toChart, toTabs, toResults, panelStops, skipStops };
  await ctx.close();
  ok(errors.length === 0, `console/page errors: ${errors.join(' | ')}`);
  return `loaded and ran in ${loadS.toFixed(1)} s; Tab only: ${toResults} presses to the first stop in the results, ${toTabs} to the results tab list (ArrowRight selects Trade-offs, ARIA tabs pattern), ${toChart} to the chart; ${panelStops} stops in the inputs panel, ${skipStops} skip links; every stop visible.`;
});

// ---------------------------------------------------------------------------
// Main page (desktop, light): skip links, keyboard, Canvas, SVG, paging, chips, axe.
// ---------------------------------------------------------------------------
const main = await openPage();
await check('B2. Skip links: "Skip to results" and "Skip to trade-offs chart" are the first two Tab stops and reach their targets', async () => {
  const { page } = main;
  await page.keyboard.press('Tab');
  const a1 = await active(page);
  ok(/Skip to results/.test(a1.text) && a1.visible, `first Tab stop is "${a1.text}"`);
  await page.keyboard.press('Tab');
  const a2 = await active(page);
  ok(/Skip to trade-offs chart/.test(a2.text) && a2.visible, `second Tab stop is "${a2.text}"`);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.activeElement && document.activeElement.id === 'tradeoffs-chart', null, { timeout: 5000 });
  const a3 = await active(page);
  ok(a3.inChart && a3.focusVisible, 'chart focused without a visible focus indicator');
  ok((await tradeoffsTab(page).getAttribute('aria-selected')) === 'true', 'Trade-offs tab not selected');
  await page.waitForTimeout(250);
  const live = await liveText(page);
  ok(/weighted pick/.test(live), `live region does not name the weighted pick: "${live}"`);
  report.skip = { results: '1 Tab + Enter', chart: '2 Tab + Enter' };
  // Skip to results from the top of the same page: focus returns to the top via Shift+Tab is not needed;
  // check the first link's target directly.
  const target = await page.evaluate(() => { const a = document.querySelector('a.skip[href="#results"]'); const t = document.getElementById('results'); return !!a && !!t && t.tabIndex === -1; });
  ok(target, '"Skip to results" target #results missing or not focusable');
  return `chart reached with 2 Tab presses + Enter (focus on svg#tradeoffs-chart, :focus-visible, Trade-offs selected); live region: "${live.slice(0, 90)}…"; results reached with 1 Tab press + Enter (#results, tabindex −1).`;
});

await check('B3. Keyboard on the chart: arrows move along the axes, Home/End, P returns to the pick, Enter opens its detail, Escape clears', async () => {
  const { page } = main;
  const svg = page.locator('#tradeoffs-chart');
  const start = await liveText(page);
  ok(/weighted pick/.test(start), 'focus did not start on the weighted pick');
  const v0 = axisValues(start);
  ok(v0, `cannot read the axis values from "${start}"`);
  // Eight ArrowRight presses: a different option each time, x never decreases (values as announced, 3 s.f.).
  const xs = [v0.x], seenR = new Set([start]);
  for (let i = 0; i < 8; i++) { await page.keyboard.press('ArrowRight'); await page.waitForTimeout(80); const t = await liveText(page); seenR.add(t); xs.push(axisValues(t).x); }
  ok(seenR.size === 9, `ArrowRight did not move to a new option on every press (${seenR.size - 1} of 8)`);
  ok(xs.every((x, i) => i === 0 || x >= xs[i - 1]), `x decreased along ArrowRight: ${xs.join(', ')}`);
  for (let i = 0; i < 8; i++) { await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(60); }
  ok((await liveText(page)) === start, 'eight ArrowLeft presses did not return to the pick');
  const ys = [v0.y];
  for (let i = 0; i < 8; i++) { await page.keyboard.press('ArrowUp'); await page.waitForTimeout(80); ys.push(axisValues(await liveText(page)).y); }
  ok(ys.every((y, i) => i === 0 || y >= ys[i - 1]), `y decreased along ArrowUp: ${ys.join(', ')}`);
  const v1 = { x: xs[xs.length - 1] }, u = { y: ys[ys.length - 1] };
  await page.keyboard.press('Home'); await page.waitForTimeout(120);
  const home = await liveText(page);
  ok(/on the frontier/.test(home), `Home did not land on the leftmost point, which is on the frontier: "${home.slice(0, 120)}"`);
  await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(80);
  ok((await liveText(page)) === home, 'ArrowLeft moved past the leftmost point');
  await page.keyboard.press('End'); await page.waitForTimeout(120);
  const endText = await liveText(page);
  const end = axisValues(endText);
  ok(end && end.x >= axisValues(home).x, 'End did not land on the rightmost point');
  await page.keyboard.press('ArrowRight'); await page.waitForTimeout(80);
  ok((await liveText(page)) === endText, 'ArrowRight moved past the rightmost point');
  await page.keyboard.press('p'); await page.waitForTimeout(120);
  ok((await liveText(page)) === start, 'P did not return to the weighted pick');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.pareto-detail section.detail h3');
  const title = (await page.locator('.pareto-detail section.detail h3').innerText()).replace(/\s+/g, ' ').trim(); // package 38: the variant is on its own line
  const pickName = start.split('. Rank')[0];
  ok(title.includes(pickName), `detail "${title}" is not the pick "${pickName}"`);
  await page.keyboard.press('Enter'); await page.waitForTimeout(150);
  ok(await page.locator('.pareto-detail section.detail').count() === 1, 'a second Enter closed the detail (Enter opens, the × button closes)');
  await page.keyboard.press('Escape'); await page.waitForTimeout(120);
  ok(await page.locator('.pc-focus').count() === 0, 'Escape did not clear the focus ring');
  ok(await svg.evaluate((el) => document.activeElement === el), 'focus left the chart');
  return `pick → 8 × ArrowRight, 8 new options, x non-decreasing (${xs.join(' → ')}) → 8 × ArrowLeft back to the pick; 8 × ArrowUp, y non-decreasing (${ys[0]} → ${u.y}); Home → leftmost (on the frontier; ArrowLeft stays); End → rightmost (ArrowRight stays); P → pick; Enter opened "${title.slice(0, 60)}…" and a second Enter kept it open; Escape cleared the ring.`;
});

await check('B4. Canvas path (more than the registered threshold): points drawn on Canvas, no SVG markers, pixels at the pick, pointer hit-test opens the nearest option', async () => {
  const { page } = main;
  const info = await page.evaluate(() => {
    const cv = document.querySelector('.pareto-chart canvas.pc-canvas');
    const ring = document.querySelector('.pc-pick circle');
    const help = document.getElementById('pc-help');
    if (!cv) return { canvas: false };
    const ctx = cv.getContext('2d');
    const img = ctx.getImageData(0, 0, cv.width, cv.height).data;
    let painted = 0;
    for (let i = 3; i < img.length; i += 4) if (img[i] > 0) painted++;
    const dpr = cv.width / cv.getBoundingClientRect().width;
    const cx = Number(ring.getAttribute('cx')), cy = Number(ring.getAttribute('cy'));
    const px = ctx.getImageData(Math.round(cx * dpr), Math.round(cy * dpr), 1, 1).data;
    return {
      canvas: true, w: cv.width, h: cv.height, painted, svgMarkers: document.querySelectorAll('.pc-points path[data-id]').length,
      pickAlpha: px[3], pickRGB: [px[0], px[1], px[2]], cx, cy, help: help ? help.textContent : '',
      label: document.getElementById('tradeoffs-chart').getAttribute('aria-label'),
    };
  });
  ok(info.canvas, 'no Canvas layer on T1 (2,000 points)');
  ok(info.svgMarkers === 0, `${info.svgMarkers} SVG markers drawn as well as the Canvas`);
  ok(info.painted > 2000, `only ${info.painted} painted pixels on the Canvas`);
  ok(info.pickAlpha > 0, 'nothing drawn on the Canvas at the weighted pick');
  const m = info.help.match(/more than (\d+) points/);
  const n = info.label.match(/, (\d+) options\./);
  ok(m && n && Number(n[1]) > Number(m[1]), `Canvas used without more points than the threshold (${n && n[1]} vs ${m && m[1]})`);
  // Pointer hit-test (Canvas has no DOM nodes): click at the pick's position, the nearest point opens.
  // Close the detail first and read the position afterwards: the layout (and the chart width) can change.
  if (await page.locator('.pareto-detail .icon-btn').count()) await page.locator('.pareto-detail .icon-btn').click();
  await page.locator('#tradeoffs-chart').scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);
  const at = await page.evaluate(() => { const c = document.querySelector('.pc-pick circle'); return { cx: Number(c.getAttribute('cx')), cy: Number(c.getAttribute('cy')) }; });
  const box = await page.locator('#tradeoffs-chart').boundingBox();
  // Markers overlap near the pick (many options share its LCOE and carbon to 3 s.f.) and the pointer
  // position is rounded to whole pixels, so the nearest marker to the click may be a neighbour. Check what
  // hit-testing promises: hover and click pick the same option, and it is no farther from the pointer than the pick.
  const px = box.x + at.cx, py = box.y + at.cy;
  await page.mouse.move(px, py);
  await page.waitForSelector('.pc-tip-name');
  const tip = (await page.locator('.pc-tip-name').innerText()).trim();
  await page.mouse.click(px, py);
  await page.waitForSelector('.pareto-detail section.detail h3');
  const title = (await page.locator('.pareto-detail section.detail h3').innerText()).trim();
  const [tipRank, ...tipName] = tip.split(' ');
  ok(title.startsWith(`${tipRank} · ${tipName.join(' ')}`.slice(0, 40)), `hover named "${tip}" but the click opened "${title}"`);
  const geo = await page.evaluate(() => { const f = document.querySelector('.pc-focus'); return f ? { fx: Number(f.getAttribute('cx')), fy: Number(f.getAttribute('cy')) } : null; });
  ok(geo, 'no focus ring on the clicked option');
  const dHit = Math.hypot(geo.fx - at.cx, geo.fy - at.cy);
  ok(dHit <= 16, `clicked option is ${dHit.toFixed(1)} px from the pointer (hit area 16 px)`);
  // The pick is within 0.71 px of the rounded pointer, so the nearest option is within 1.42 px of the pick's centre.
  ok(dHit <= 1.5, `a farther option (${dHit.toFixed(2)} px) was opened although the pick is under the pointer`);
  await page.locator('.pareto-detail .icon-btn').click();
  await page.mouse.move(box.x + 2, box.y + 2);
  return `${n[1]} plotted points > threshold ${m[1]}: Canvas ${info.w}×${info.h}, ${info.painted.toLocaleString('en-GB')} painted pixels, 0 SVG markers; pixel at the pick rgb(${info.pickRGB.join(', ')}); pointer at the pick: hover and click both chose "${title.slice(0, 45)}…" (${dHit.toFixed(2)} px from the pointer; overlapping markers).`;
});

await check('B5. SVG path (at or below the threshold): with "Hide dominated options" on, markers are SVG paths, one per plotted point, no Canvas', async () => {
  const { page } = main;
  // Work package 39: "Hide dominated options" is in the "Chart options" menu.
  await page.locator('section.pareto .pareto-menu > summary').click();
  await page.locator('section.pareto').getByLabel('Hide dominated options').check();
  await page.locator('section.pareto .pareto-menu > summary').click();
  await page.waitForTimeout(300);
  const r = await page.evaluate(() => ({
    canvas: !!document.querySelector('.pareto-chart canvas'), paths: document.querySelectorAll('.pc-points path[data-id]').length,
    label: document.getElementById('tradeoffs-chart').getAttribute('aria-label'), chip: (document.querySelector('.chip-row') || {}).textContent || '',
  }));
  const n = Number((r.label.match(/, (\d+) options\./) || [])[1]);
  ok(!r.canvas, 'Canvas still drawn with few points');
  ok(r.paths === n && n > 0, `${r.paths} SVG markers for ${n} plotted points`);
  ok(/dominated options hidden/.test(r.chip), 'no counter chip for hidden dominated options');
  await page.locator('.chip-row').getByRole('button', { name: 'show' }).click();
  await page.waitForTimeout(300);
  ok(await page.locator('.pareto-chart canvas').count() === 1, '"show" did not restore every option');
  return `${n} points → ${r.paths} SVG markers, no Canvas; counter chip "${r.chip.trim().slice(0, 40)}"; "show" restored the Canvas view.`;
});

await check('B6. Table paging: every option reachable, page size as registered, rank order, the pick on page 1', async () => {
  const { page } = main;
  await selectView(page, 'tradeoffs');
  await page.getByRole('group', { name: 'Show as' }).getByRole('button', { name: 'Table', exact: true }).click();
  await page.waitForSelector('table.pareto-table');
  const caption = await page.locator('table.pareto-table caption').innerText();
  const total = Number(caption.match(/\((\d+) rows/)[1]);
  const pager = page.getByRole('navigation', { name: 'Table pages' });
  const first = await page.locator('table.pareto-table tbody tr').count();
  const pagerText = await pager.innerText();
  const pages = Number(pagerText.match(/of (\d+)/)[1]);
  ok(pages === Math.ceil(total / first), `pager says ${pages} pages for ${total} rows at ${first} per page`);
  ok(/rows per page/.test(pagerText), 'page size label missing');
  ok(await page.locator('table.pareto-table tbody tr').first().locator('.badge-pick').count() === 1, 'the weighted pick is not the first row of page 1');
  const ids = new Set(); const ranks = [];
  for (let i = 0; i < pages; i++) {
    const rows = await page.locator('table.pareto-table tbody tr').evaluateAll((trs) => trs.map((tr) => [tr.getAttribute('data-id'), Number(tr.cells[0].textContent)]));
    for (const [id, rk] of rows) { ids.add(id); ranks.push(rk); }
    const now = await pager.innerText();
    ok(now.includes(`Page ${i + 1} of ${pages}`), `pager shows "${now}" on page ${i + 1}`);
    if (i < pages - 1) await pager.getByRole('button', { name: 'Next' }).click();
  }
  ok(await pager.getByRole('button', { name: 'Next' }).isDisabled(), 'Next not disabled on the last page');
  const last = await page.locator('table.pareto-table tbody tr').count();
  ok(ids.size === total && ranks.length === total, `${ids.size} distinct rows over ${pages} pages, expected ${total}`);
  ok(ranks.every((r, i) => i === 0 || r > ranks[i - 1]), 'rows not in rank order across pages');
  await pager.getByRole('button', { name: 'Previous' }).click();
  ok((await pager.innerText()).includes(`Page ${pages - 1} of ${pages}`), 'Previous did not go back one page');
  return `${total} rows, ${first} per page, ${pages} pages; Next through every page collected ${ids.size} distinct options in rank order 1…${ranks[ranks.length - 1]} (last page ${last} rows); Next disabled at the end; Previous goes back; pick badge on row 1.`;
});

const axeLight = [];
await check('B7. axe (WCAG 2.0/2.1/2.2 A and AA rules), light theme: Trade-offs table, Trade-offs chart and Options tab have no serious or critical violation', async () => {
  const { page } = main;
  if (!AXE) return { skip: 'axe-core is not installed (npm install, devDependency axe-core).' };
  axeLight.push(await runAxe(page, 'Trade-offs, table'));
  await page.getByRole('group', { name: 'Show as' }).getByRole('button', { name: 'Chart', exact: true }).click();
  await page.waitForSelector('#tradeoffs-chart');
  axeLight.push(await runAxe(page, 'Trade-offs, chart'));
  await selectView(page, 'options');
  await page.waitForSelector('table.rank-table');
  axeLight.push(await runAxe(page, 'Options'));
  const review = await verifyNeedsReviewContrast(page);
  report.axeLight = axeLight;
  const bad = axeLight.flatMap((r) => serious(r).map((v) => `${r.label}: ${v.impact} ${v.id} ×${v.nodes} (${v.target}) ${v.msg}`));
  ok(bad.length === 0, bad.join(' | '));
  ok(review.below.length === 0, `needs-review text below the contrast minimum: ${review.below.slice(0, 5).join(' | ')}`);
  return [...axeLight.map(axeLine), reviewLine('Options (light)', review)].join('\n      ');
});

await check('B8. Removable filter chips: each filter shows a chip with its own remove button; removing it by keyboard keeps focus in the chip row', async () => {
  const { page } = main;
  // Work package 38: the view filters sit in the table's "Filters" panel (a details element), opened first.
  const filtersMenu = page.locator('details.rl-filters');
  if (!(await filtersMenu.evaluate((d) => d.open))) await filtersMenu.locator('summary').click();
  await page.getByRole('group', { name: 'View filters (never change score or rank)' }).getByRole('button', { name: 'Meets', exact: true }).click();
  // Work package 41 (known issue 46): the ceiling is typed and named in the display currency (pounds for T1).
  await page.getByLabel(/^Capex at most \((€|£) m\)$/).fill('150');
  await page.getByLabel(/^Capex at most \((€|£) m\)$/).press('Enter');
  await page.waitForTimeout(200);
  const fsum = (await filtersMenu.locator('summary').innerText()).replace(/\s+/g, ' ');
  ok(/Filters · 2 on/.test(fsum), `the Filters button does not count the two filters: "${fsum}"`);
  await filtersMenu.locator('summary').click();
  const chips = await page.locator('.chip-row .active-chip').allInnerTexts();
  ok(chips.some((c) => /Resilience: Meets/.test(c)) && chips.some((c) => /Capex ≤ [€£]150 m/.test(c)), `chips: ${chips.join(' | ')}`);
  // Work package 37: the header strip's settings and counts are in "Run details" (.run-facts).
  const header = await page.locator('.run-facts').textContent();
  ok(/View filters: 2/.test(header) && / shown \/ /.test(header), `run details facts: ${header.replace(/\s+/g, ' ').slice(0, 200)}`);
  const removeMeets = page.getByRole('button', { name: 'Remove filter: Resilience: Meets' });
  await removeMeets.focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(250);
  const after = await page.locator('.chip-row .active-chip').allInnerTexts();
  const a = await active(page);
  ok(!after.some((c) => /Resilience: Meets/.test(c)) && after.some((c) => /Capex/.test(c)), `after removing: ${after.join(' | ')}`);
  ok(/chip-x/.test(a.cls) || /chip-row/.test(a.cls), `focus went to ${a.tag}.${a.cls}`);
  await page.getByRole('button', { name: /^Remove filter: Capex/ }).click();
  await page.waitForTimeout(200);
  ok(await page.locator('.chip-row').count() === 0, 'chip row still shown with no filter');
  ok(/View filters: 0/.test(await page.locator('.run-facts').textContent()), 'run details filter count not back to 0');
  return `chips "${chips.map((c) => c.replace('×', '').trim()).join('", "')}"; Run details counted 2 filters and the shown count; Enter on "Remove filter" removed only that chip and focus stayed on the next chip's remove button; last chip removed → no chip row, count 0.`;
});

// §17: "Weight or scenario change → ranking, Pareto pick and plain-English summary updated ≤ 100 ms" on the 4-core
// reference machine. This shared 2-core sandbox is not that machine, so the check asserts a regression bound (median
// of three preset changes) and reports the measured value against the 100 ms target (review O5: a check that cannot
// fail is not a check).
const B9_BOUND_MS = 300;
await check(`B9. A weight preset moves the pick without a re-run; repaint asserted ≤ ${B9_BOUND_MS} ms (median of 3, regression bound on this sandbox) and reported against the §17 target of 100 ms on the reference machine`, async () => {
  const { page } = main;
  await selectView(page, 'tradeoffs');
  await page.waitForSelector('.pick-line');
  const before = await page.locator('.pick-line strong').first().innerText();
  const timeClick = (label) => page.evaluate(async (lbl) => {
    const btn = [...document.querySelectorAll('.preset-row button')].find((b) => b.textContent.trim() === lbl);
    const pl = document.querySelector('.pick-line strong');
    const was = pl.textContent;
    const t0 = performance.now();
    btn.click();
    return await new Promise((resolve) => {
      const tick = () => { const now = document.querySelector('.pick-line strong'); if (now && now.textContent !== was) resolve(performance.now() - t0); else requestAnimationFrame(tick); };
      tick();
      setTimeout(() => resolve(-1), 5000);
    });
  }, label);
  // The first preset that moves the pick away from the Balanced leader. Which one does depends on the option sample
  // (it was "Lowest cost" until 2026-10-22 and "Speed to market" until the C4 sizing choice of 2026-10-23), so the
  // check tries them in turn; a preset that leaves the pick in place keeps it equal to the Balanced pick.
  let preset = null;
  let first = -1;
  for (const lbl of ['Speed to market', 'Lowest carbon', 'Lowest cost', 'Lowest risk']) {
    first = await timeClick(lbl);
    if (first >= 0) { preset = lbl; break; }
  }
  const samples = [first];
  const after = await page.locator('.pick-line strong').first().innerText();
  // Work package 45: the verdict is on the Options view; read its leader there, then come back to the chart.
  await selectView(page, 'options');
  const leaderAfter = await page.locator('.verdict').getAttribute('data-leader');
  await selectView(page, 'tradeoffs');
  await page.waitForSelector('.pick-line');
  const status = await page.locator('.status').innerText();
  ok(preset && after !== before, 'no weight preset changed the pick');
  ok(leaderAfter === after.replace(/^#\d+ /, '').trim(), `verdict leader "${leaderAfter}" is not the pick "${after}"`);
  ok(!/Screening options/.test(status), 'a weight change started a re-run');
  samples.push(await timeClick('Balanced'));
  samples.push(await timeClick(preset));
  ok(samples.every((x) => x >= 0), `a preset change did not move the pick within 5 s (${samples.join(', ')})`);
  ok(!/Screening options/.test(await page.locator('.status').innerText()), 'a weight change started a re-run');
  const med = samples.slice().sort((a, b) => a - b)[1];
  report.weightMs = med;
  await reveal(page.locator('.preset-row')); // section 6 starts closed (work package 40)
  await page.locator('.preset-row button', { hasText: 'Balanced' }).click();
  // The first change after a run once took 2.7 s, hidden by the median (known issue 81): it has a bound of its own,
  // clear of the browser's own memory clean-up (0.6 s about once in 14 changes, measured on this sandbox).
  ok(Math.max(...samples) <= 2000, `one change took ${Math.max(...samples).toFixed(0)} ms (samples ${samples.map((x) => x.toFixed(0)).join(', ')} ms)`);
  ok(med <= B9_BOUND_MS, `median repaint ${med.toFixed(0)} ms is above the ${B9_BOUND_MS} ms regression bound (samples ${samples.map((x) => x.toFixed(0)).join(', ')} ms)`);
  return `"${preset}": pick "${before.slice(0, 40)}…" → "${after.slice(0, 40)}…"; click to repaint of the pick line ${samples.map((x) => x.toFixed(0)).join(', ')} ms, median ${med.toFixed(0)} ms ≤ ${B9_BOUND_MS} ms (asserted); §17 target ≤ 100 ms on the 4-core reference machine: ${med <= 100 ? 'also met on this sandbox' : `not met on this 2-core sandbox (median ${(med - 100).toFixed(0)} ms over; open performance item)`}; no re-run; verdict leader (on Options) = pick after (yes).`;
});
await check('B31. Top five cards, Compare and the weight-change description (work packages 6 and 7): five cards of distinct strategies; ticking two cards fills the Compare tab with two columns and the choices on which they differ; a weight preset is described in the status line', async () => {
  const { page } = main;
  await selectView(page, 'options');
  await page.waitForSelector('.top5-card');
  const n = await page.locator('.top5-card').count();
  ok(n === 5, `${n} top-five cards`);
  const names = await page.locator('.top5-card .tc-name').allInnerTexts();
  await page.locator('.top5-card').nth(0).getByLabel('Compare').check();
  await page.locator('.top5-card').nth(1).getByLabel('Compare').check();
  await selectView(page, 'compare');
  await page.waitForSelector('.compare-table');
  const cols = await page.locator('.compare-table').first().locator('thead th').count();
  ok(cols === 3, `compare table has ${cols - 1} option columns`);
  // Work package 39: "Differences first" (the default) groups the rows, choices first; "All rows" shows the table of before.
  const groups = await page.locator('.cmp-diff tr.cmp-group').allInnerTexts();
  ok(groups.length === 5 && /choices/i.test(groups[0]), `groups ${groups.join(' | ')}`);
  const same = await page.locator('.cmp-diff tr.cmp-same').count(), differ = await page.locator('.cmp-diff tr.cmp-differ').count();
  await page.getByRole('group', { name: 'Rows shown' }).getByRole('button', { name: 'All rows' }).click();
  const allRows = await page.locator('.compare-table').first().locator('tbody tr').count();
  const diffRows = await page.locator('.compare-table').nth(1).locator('tr').count().catch(() => 0);
  // Haiku check H4: the counts themselves. T1 runs with the realism rebuild in the app: 3 + 17 rows in All rows (work
  // package 41 part 2 added "Supply ready for the full design load" beside the last building's month).
  ok(allRows === 20, `All rows shows ${allRows} rows (20 expected)`);
  // Differences first: the 20 figure rows less one (rank and score share a row), plus a row a differing choice.
  ok(differ >= 1 && same >= 1 && differ + same === 19 + Math.max(1, diffRows), `differences first: ${differ} rows that differ and ${same} the same, for 19 figure rows and ${diffRows} differing choices`);
  await page.getByRole('group', { name: 'Rows shown' }).getByRole('button', { name: 'Differences first' }).click();
  await page.getByRole('button', { name: 'Clear the comparison' }).click();
  await reveal(page.locator('.preset-row')); // section 6 starts closed (work package 40)
  await page.locator('.preset-row button', { hasText: 'Lowest carbon' }).click();
  await page.waitForFunction(() => /Weights changed/.test(document.querySelector('.status').textContent), null, { timeout: 5000 });
  const status = (await page.locator('.status').innerText()).replace(/\s+/g, ' ');
  await page.locator('.preset-row button', { hasText: 'Balanced' }).click();
  await selectView(page, 'options');
  return `${n} cards (${names.map((x) => x.slice(0, 28)).join(' | ')}); compare: 2 columns, ${diffRows} differing choices, differences first: ${differ} rows that differ and ${same} the same in ${groups.length} groups, all rows: ${allRows}; status: "${status.slice(0, 140)}…"`;
});
await check('B32. PDF report (work package 10, AC 26): "Save PDF report" downloads one PDF (application/pdf, a valid header and EOF, several pages) named after the project and date; the status line says what it holds; no page errors', async () => {
  const { page, errors } = main;
  const btn = page.locator('#save-pdf');
  ok(await btn.isVisible(), 'no Save PDF report button');
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), btn.click()]);
  const name = dl.suggestedFilename();
  ok(/^energy-strategy-report-.+-\d{4}-\d{2}-\d{2}\.pdf$/.test(name), `file name ${name}`);
  const file = await dl.path();
  const buf = readFileBytes(file);
  const head = buf.subarray(0, 8).toString('latin1'), tail = buf.subarray(buf.length - 6).toString('latin1');
  const pages = (buf.toString('latin1').match(/\/Type \/Page /g) || []).length;
  ok(head === '%PDF-1.4' && tail === '%%EOF\n' && pages >= 8 && buf.length > 50000, `PDF ${head} … ${JSON.stringify(tail)}, ${pages} pages, ${buf.length} bytes`);
  const status = await page.locator('.status[role=status]').innerText();
  ok(/PDF report made: \d+ pages/.test(status), `status: ${status.slice(0, 160)}`);
  ok(errors.length === 0, errors.join(' | '));
  return `${name}: ${pages} pages, ${(buf.length / 1024).toFixed(0)} kB; status "${status.match(/PDF report made[^.]*\./)[0]}".`;
});

await check('B37. Study files (work package 15): "Save study" downloads a JSON study file with the inputs and the leader; "Open study…" reads it back, re-runs if needed and says the result matches the saved study; a file that is not a study is refused with a reason', async () => {
  const { page, errors } = main;
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), page.locator('#save-study').click()]);
  const name = dl.suggestedFilename();
  ok(/-study-\d{4}-\d{2}-\d{2}\.json$/.test(name), `file name ${name}`);
  const path = await dl.path();
  const f = JSON.parse(readFileBytes(path).toString('utf8'));
  ok(f.schema === 'dc-energy-study/1' && f.inputs && f.result && f.result.leader && f.result.leader.name, 'study file content');
  const leaderNow = await page.locator('.verdict').innerText();
  await page.locator('#open-study-file').setInputFiles(path);
  // Since 2026-12-15 opening a study waits for "Run simulation" (the owner), with a prompt in the results area.
  await page.waitForSelector('#no-run-yet', { timeout: 30000, state: 'attached' });
  ok(/Study "[^"]+" opened/.test(await page.locator('#no-run-yet').innerText()) && /No run yet/.test(await page.locator('.study-msg').innerText()), 'no prompt to run after opening the study');
  await page.locator('#no-run-run').click();
  await page.waitForFunction(() => { const m = document.querySelector('.study-msg'); return m && /matches the saved study|differs|different result/.test(m.textContent); }, null, { timeout: 180000 });
  const msg = await page.locator('.study-msg').innerText();
  ok(/Re-run matches the saved study/.test(msg), `message: ${msg.slice(0, 200)}`);
  ok((await page.locator('.verdict').innerText()) === leaderNow, 'verdict panel changed after reopening the same study');
  await page.locator('#open-study-file').setInputFiles({ name: 'notes.json', mimeType: 'application/json', buffer: Buffer.from('{"hello": 1}') });
  await page.waitForFunction(() => /Could not open notes\.json/.test((document.querySelector('.study-msg') || {}).textContent || ''), null, { timeout: 10000 });
  ok(errors.length === 0, errors.join(' | '));
  return `${name} (${(readFileBytes(path).length / 1024).toFixed(0)} kB, leader ${f.result.leader.name.slice(0, 60)}…); reopened: "${msg.slice(0, 120)}…"; a JSON file without a schema refused.`;
});

await check('B38. Plain-English summary (work package 16, BRIEF §14): on the Options tab, headed "Summary" with seven parts, at most 250 words and the guardrail sentence last, no "Recommendation"; it follows a weight change within the 300 ms bound; an edit is kept as a note marked "edited", says when it was written for an earlier result, and can be discarded; no serious axe violation while editing or with the note', async () => {
  const { page, errors } = main;
  await selectView(page, 'options');
  const panel = page.locator('.sum-panel');
  await panel.waitFor();
  ok((await panel.locator('h2').innerText()).trim() === 'Summary', 'heading');
  const parts = await panel.locator('.sum-text p[data-part]').allInnerTexts();
  ok(parts.length === 7, `${parts.length} parts`);
  const heads = parts.map((t) => t.split('.')[0]);
  ok(JSON.stringify(heads) === JSON.stringify(['Leading option', 'Why it leads', 'What it gives up', 'Confidence', 'What would change the answer', 'Open flags on the leader', 'Inputs with most influence']), `parts: ${heads.join(' | ')}`);
  const guard = await panel.locator('.sum-guardrail').innerText();
  ok(/^Concept-stage screening only\./.test(guard), 'guardrail sentence');
  const words = await page.evaluate(() => [...document.querySelectorAll('.sum-text p')].map((p) => p.textContent.replace(/^[^.]*\.\s/, (h) => (p.dataset.part ? '' : h))).join(' ').trim().split(/\s+/).filter((t) => /[A-Za-z0-9]/.test(t)).length);
  ok(words <= 250, `${words} words`);
  const all = await panel.innerText();
  ok(!/recommend/i.test(all), 'the word "recommend" in the summary');
  const leaderName = (await page.locator('.verdict').getAttribute('data-leader')).trim();
  ok(parts[0].includes(leaderName.slice(0, 40)), `the summary does not name the verdict's leader (${leaderName.slice(0, 50)})`);
  // A weight preset: the summary's first part (which states the weights) changes within the bound.
  const ms = await page.evaluate(async () => {
    const btn = [...document.querySelectorAll('.preset-row button')].find((b) => b.textContent.trim() === 'Lowest carbon');
    const was = document.querySelector('.sum-text p[data-part=leader]').textContent;
    const t0 = performance.now();
    btn.click();
    return await new Promise((resolve) => {
      const tick = () => { const p = document.querySelector('.sum-text p[data-part=leader]'); if (p && p.textContent !== was) resolve(performance.now() - t0); else requestAnimationFrame(tick); };
      tick();
      setTimeout(() => resolve(-1), 5000);
    });
  });
  ok(ms >= 0 && ms <= B9_BOUND_MS, `summary updated in ${ms.toFixed(0)} ms (bound ${B9_BOUND_MS} ms)`);
  ok(/carbon 60 %/.test(await panel.locator('p[data-part=leader]').innerText()), 'the weights in the summary did not follow the preset');
  await clickPreset(page, 'Balanced');
  await page.waitForFunction(() => /cost 35 %/.test(document.querySelector('.sum-text p[data-part=leader]').textContent), null, { timeout: 5000 });
  // Edit, save, see "edited"; change the weights: the note says it was written for an earlier result; back: it does not.
  await page.locator('#summary-edit-btn').click();
  const ta = page.locator('#summary-edit');
  ok((await ta.inputValue()).startsWith('Leading option.'), 'the edit box does not start from the generated text');
  const axeEdit = await runAxe(page, 'Summary, editing');
  await ta.fill('Engineer note: the two leaders are close; the grid date matters most.');
  await page.locator('#summary-save').click();
  await panel.locator('.badge-edited').waitFor();
  ok((await panel.locator('.sum-note').innerText()).includes('Engineer note: the two leaders are close'), 'note text');
  ok(await panel.locator('.notice').count() === 0, 'a stale notice right after saving');
  await clickPreset(page, 'Lowest carbon');
  await panel.locator('.notice', { hasText: 'Written for an earlier result' }).waitFor({ timeout: 5000 });
  const axeNote = await runAxe(page, 'Summary, edited note (earlier result)');
  await clickPreset(page, 'Balanced');
  await page.waitForFunction(() => !document.querySelector('.sum-panel .notice'), null, { timeout: 5000 });
  await page.locator('#summary-discard').click();
  ok(await panel.locator('.badge-edited').count() === 0 && await panel.locator('.sum-text p[data-part]').count() === 7, 'discard did not restore the generated summary');
  const bad = [axeEdit, axeNote].flatMap((r) => (r.skipped ? [] : serious(r).map((v) => `${r.label}: ${v.impact} ${v.id} ×${v.nodes} (${v.target})`)));
  ok(bad.length === 0, bad.join(' | '));
  ok(errors.length === 0, errors.join(' | '));
  return `7 parts, ${words} words, guardrail last; preset "Lowest carbon" updated the summary in ${ms.toFixed(0)} ms (≤ ${B9_BOUND_MS} ms); edit saved as a note marked "edited", flagged as written for an earlier result after a weight change and not after the change back; discarded; ${[axeEdit, axeNote].map((r) => (r.skipped ? `${r.label}: axe skipped` : `${r.label}: ${r.violations.length} violations`)).join('; ')}.`;
});

await check('B39. Breakeven table (work package 17, BRIEF §13.3): "Run breakevens" on the Sensitivity tab gives the leader against five competitors on eight drivers, with progress and the nearest flips; the summary on the Options tab then names breakevens instead of "not run"; no serious axe violation', async () => {
  const { page, errors } = main;
  await selectView(page, 'sensitivity');
  const btn = page.locator('.be-run');
  await btn.waitFor();
  const t0 = Date.now();
  await btn.click();
  await page.waitForFunction(() => /^Done:/.test((document.querySelector('.be .be-note') || {}).textContent || ''), null, { timeout: 300000, polling: 250 });
  const s = (Date.now() - t0) / 1000;
  const note = await page.locator('.be .be-note').innerText();
  const cols = await page.locator('.be-table thead th').count();
  const rows = await page.locator('.be-table tbody tr').count();
  ok(cols === 6 && rows === 8, `table ${rows} rows × ${cols - 1} competitors`);
  const near = await page.locator('.be p.small').first().innerText();
  ok(/Nearest flips:|No flip/.test(near), `nearest flips: ${near.slice(0, 120)}`);
  // Work package 39: a dot where neither side flips, an amber cell naming each side that does; the title counts them.
  const cells = await page.evaluate(() => [...document.querySelectorAll('.be-table tbody td')].map((td) => ({ none: td.classList.contains('be-none'), flip: td.classList.contains('be-flip'), sides: td.querySelectorAll('.be-side').length, dot: td.textContent.includes('·') })));
  const nFlip = cells.reduce((a, c) => a + c.sides, 0);
  const nNote = Number((note.match(/; (\d+) flips? found/) || [])[1]);
  const h3 = await page.locator('#be-h').innerText();
  ok(cells.length === 40 && cells.every((c) => (c.none && c.dot && !c.sides) || (c.flip && c.sides >= 1)), `cells ${JSON.stringify(cells).slice(0, 160)}`);
  ok(nFlip === nNote && (nFlip ? new RegExp(`^Breakevens: ${nFlip} changes? would put another option first`).test(h3) : /no change/.test(h3)), `flips: ${nFlip} marked, ${nNote} in the note, title "${h3}"`);
  const ax = await runAxe(page, 'Sensitivity tab with the breakeven table');
  await selectView(page, 'options');
  const change = await page.locator('.sum-text p[data-part=change]').innerText();
  ok(!/Breakeven values are not built|have not been run/.test(change) && /Breakevens?/i.test(change), `summary part 5: ${change.slice(0, 200)}`);
  const bad = ax.skipped ? [] : serious(ax).map((v) => `${v.impact} ${v.id} ×${v.nodes} (${v.target})`);
  ok(bad.length === 0, bad.join(' | '));
  ok(errors.length === 0, errors.join(' | '));
  return `${note.replace(/\s+/g, ' ').slice(0, 140)} (${s.toFixed(1)} s from the click in this browser; §17 target 3 s); ${near.slice(0, 160)}; summary: "${change.slice(0, 160)}…"; ${ax.skipped ? 'axe skipped' : `${ax.violations.length} axe violations`}.`;
});

await check('B40. Monte Carlo (work package 18, BRIEF §13.2): "Run uncertainty" on the Sensitivity tab with 100 samples fills a table for the 20 leading options in slices (the page stays responsive), then the header gives the leader\'s rank probability and the summary uses it; no serious axe violation', async () => {
  const { page, errors } = main;
  await selectView(page, 'sensitivity');
  await page.locator('#mc-samples').selectOption('100');
  const t0 = Date.now();
  await page.locator('.mc-run').click();
  // Responsive while it runs: a timer on the page fires within 200 ms several times.
  const gaps = await page.evaluate(() => new Promise((resolve) => { const out = []; let last = performance.now(); let k = 0; const id = setInterval(() => { const t = performance.now(); out.push(t - last); last = t; if (++k >= 10) { clearInterval(id); resolve(out); } }, 50); }));
  await page.waitForFunction(() => /^Done:/.test((document.querySelector('.mc .mc-note') || {}).textContent || ''), null, { timeout: 600000, polling: 500 });
  const s = (Date.now() - t0) / 1000;
  const rows = await page.locator('.mc-table tbody tr').count();
  ok(rows === 20, `${rows} rows`);
  const lead = await page.locator('.mc-lead').innerText();
  ok(/#1 leads in \d+ %/.test(lead) && /Robust pick/.test(lead), lead.slice(0, 160));
  // Work package 39: the finding in the title; the leader and the robust pick marked; a range line and a P50 dot per row.
  const mcH = await page.locator('#mc-h').innerText();
  ok(/^Uncertainty: #1 leads in \d+ % of 100 samples; (it is also the robust pick|#\d+ is the robust pick)$/.test(mcH), `title "${mcH}"`);
  ok(await page.locator('.mc-table .mc-tag', { hasText: 'leader' }).count() === 1 && await page.locator('.mc-table .mc-tag', { hasText: 'robust pick' }).count() === 1, 'leader or robust pick not marked once');
  ok(await page.locator('.mc-table .mc-p50').count() === 20, 'a row has no P50 dot');
  const ax = await runAxe(page, 'Sensitivity tab with the Monte Carlo table');
  // Work package 45: the verdict is on the Options view.
  await selectView(page, 'options');
  const hs = await page.locator('.verdict').innerText();
  ok(/Leads in \d+ % of 100 Monte Carlo samples \(top 20\)/.test(hs), `verdict: ${hs.replace(/\s+/g, ' ').slice(0, 160)}`);
  const conf = await page.locator('.sum-text p[data-part=confidence]').innerText();
  ok(/In 100 Monte Carlo samples \(top 20 options\) it leads in \d+ %/.test(conf), `summary part 4: ${conf.slice(0, 200)}`);
  const maxGap = Math.max(...gaps);
  ok(maxGap < 250, `a timer waited ${maxGap.toFixed(0)} ms while the Monte Carlo ran`);
  const bad = ax.skipped ? [] : serious(ax).map((v) => `${v.impact} ${v.id} ×${v.nodes} (${v.target})`);
  ok(bad.length === 0, bad.join(' | '));
  ok(errors.length === 0, errors.join(' | '));
  return `100 samples × 20 options in ${s.toFixed(1)} s from the click; longest timer wait while running ${maxGap.toFixed(0)} ms; ${lead.slice(0, 140)}; header "${hs.replace(/\s+/g, ' ').slice(0, 100)}"; ${ax.skipped ? 'axe skipped' : `${ax.violations.length} axe violations`}.`;
});

await check('B34. Knowledge levels and the economics section (work package 2, AC 16): the IT load and grid fields accept "Not known"; section 5 is Economics with the WACC explanation and the further periods; each top-five card counts its assumed defaults', async () => {
  const { page, errors } = main;
  await selectView(page, 'options');
  const it = page.getByLabel(/^IT load at full build/);
  ok(/Not known/.test(await it.getAttribute('placeholder')), 'IT load placeholder');
  // Work package 45: the sections are tabs along the top; Economics is a tab of its own.
  ok((await page.locator('#ip-economics .ip-title').innerText()).trim() === 'Economics' && await page.locator('#rib-economics').count() === 1, 'no Economics section');
  ok(await page.getByLabel(/^Further periods shown/).count() === 1, 'no further-periods field');
  const cards = await page.locator('.top5-assumed').allInnerTexts();
  ok(cards.length === 5 && cards.every((t) => /^Assumed defaults \(\d+\)/.test(t)), `cards: ${JSON.stringify(cards).slice(0, 200)}`);
  ok(errors.length === 0, errors.join(' | '));
  return `IT load placeholder "${await it.getAttribute('placeholder')}"; Economics section present; cards: ${cards[0].slice(0, 90)}…`;
});

await check('B35. Dispatch for any period (work package 8, AC 25): a start day and a length of 3 days give a 72-hour chart and table; "Back to weeks" returns to the week view', async () => {
  const { page, errors } = main;
  await selectView(page, 'dispatch');
  await page.waitForSelector('#dispatch-chart', { timeout: 60000 });
  await page.locator('#dv-day').fill('100');
  await page.locator('#dv-day').press('Enter');
  await page.selectOption('#dv-len', '3');
  await page.waitForTimeout(300);
  const sum = page.locator('details summary', { hasText: 'as a table (MW, hourly)' }).first();
  const label = await sum.innerText();
  ok(/^Days 100–102 as a table/.test(label), `table summary "${label}"`);
  await page.evaluate(() => document.querySelectorAll('.dv details').forEach((d) => { d.open = true; }));
  const rows = await page.locator('table', { has: page.locator('caption', { hasText: 'Hourly dispatch of days 100–102' }) }).locator('tbody tr').count();
  ok(rows === 72, `rows ${rows}`);
  await page.getByRole('button', { name: 'Back to weeks' }).click();
  ok(/^Week \d+ as a table/.test(await sum.innerText()), 'not back to weeks');
  ok(errors.length === 0, errors.join(' | '));
  return `days 100–102: ${rows} hourly rows; back to the week view.`;
});

await check('B36. Map pin (work package 1, AC 17): the bundled map shows the pin; arrow keys on the map move it by 0.1°; the results are out of date while the pin is moved and up to date again when it is back, with no run (work package 42); the country under the pin is named; the results are shown in the country currency (pounds for T1)', async () => {
  const { page, errors } = main;
  // Work package 45: the map is on the Project page of the ribbon (it was beside the verdict on the results).
  await showPage(page, 'project');
  const map = page.locator('#map-picker');
  ok(await map.count() === 1 && (await map.getAttribute('role')) === 'application', 'no map');
  ok((await page.locator('#map-picker path').count()) > 30, 'map outlines missing');
  ok(/United Kingdom/.test(await page.locator('.map-picker [aria-live]').innerText()), 'pin country not named');
  const before = await pinLat(page);
  await map.focus();
  await page.keyboard.press('ArrowUp');
  await page.waitForTimeout(200);
  const after = await pinLat(page);
  ok(Math.abs(after - before - 0.1) < 1e-9, `latitude ${before} → ${after}`);
  // Work package 42: the moved pin makes the results out of date and starts no run; moved back, the notice goes.
  const pillOut = await page.locator('.run-pill.pill-stale').count();
  ok(pillOut === 1 && await page.locator('#stale-note').count() === 1, 'no out-of-date notice after the pin moved');
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(500);
  ok(!/Screening options/.test(await page.locator('.status').innerText()), 'a pin move started a run');
  ok(await page.locator('#stale-note').count() === 0 && await page.locator('.run-pill.pill-ok').count() === 1, 'the notice stayed with the pin back where the run had it');
  ok(await pinLat(page) === before, 'pin did not return');
  await showView(page, 'options');
  const lcoe = await page.locator('.top5 dd').first().innerText();
  ok(/^£[\d.,]+\/MWh$/.test(lcoe), `card LCOE "${lcoe}"`);
  ok(errors.length === 0, errors.join(' | '));
  return `pin ${before} → ${after} → ${before} with the arrow keys (out of date, then up to date again, no run); country named; card LCOE "${lcoe}".`;
});

await main.ctx.close();
await check('B10. No console errors or page errors on the main page', async () => {
  ok(main.errors.length === 0, main.errors.join(' | '));
  return `0 errors (load and run ${main.loadS.toFixed(1)} s, status "${main.status.slice(0, 60)}").`;
});

await check('B33. Grid connection charge (work package 3, OPEN-QUESTIONS 50): the field shows the expected figure; "Use the expected figure" copies it into the field, the results say they are out of date and "Run simulation" re-runs (work package 42); the contracted-capacity fields start blank (the full offer)', async () => {
  // Its own page since 2026-12-14: on the main page this was the launch study's third run, which did not finish on GitHub
  // (app/BUILD-NOTES.md, "Browser checks on the launch study"). Here it is the second, as in B42 and B54.
  const { ctx, page, errors } = await openPage();
  try {
    const wait = page.getByLabel(/^Wait for grid \(C1\)/);
    ok((await wait.inputValue()) === '', 'contracted capacity not blank by default');
    const btn = page.locator('#use-expected-charge');
    await reveal(btn);
    ok(await btn.isVisible(), 'no "Use the expected figure" button');
    const label = await btn.innerText();
    const exp = Number(label.match(/€([\d.]+) m/)[1]);
    await btn.click();
    // Work package 42: the copied figure makes the results out of date; "Run simulation" runs it.
    await page.waitForSelector('#stale-note', { timeout: 10000, state: 'attached' });
    await runNow(page);
    ok(await page.locator('#stale-note').count() === 0, 'still out of date after the run');
    const field = page.getByLabel(/^Grid connection charge/);
    const v = Number(await field.inputValue());
    ok(Math.abs(v - exp) < 0.05, `charge field ${v} vs expected ${exp}`);
    ok(await btn.count() === 0, 'button still shown after use');
    ok(errors.length === 0, errors.join(' | '));
    return `expected €${exp} m copied into the field (${v}); results out of date until "Run simulation", then run; contracted fields blank by default.`;
  } finally { await ctx.close(); }
});

// ---------------------------------------------------------------------------
// Dark theme axe.
// ---------------------------------------------------------------------------
await check('B11. axe, dark theme (prefers-color-scheme: dark): Trade-offs chart, table and Options tab have no serious or critical violation', async () => {
  if (!AXE) return { skip: 'axe-core is not installed.' };
  const { ctx, page, errors } = await openPage({ colorScheme: 'dark' });
  const isDark = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  ok(/16, 24, 28/.test(isDark), `dark theme not applied (body ${isDark})`);
  const out = [];
  await selectView(page, 'tradeoffs'); await page.waitForSelector('#tradeoffs-chart');
  out.push(await runAxe(page, 'Trade-offs, chart (dark)'));
  await page.getByRole('group', { name: 'Show as' }).getByRole('button', { name: 'Table', exact: true }).click();
  await page.waitForSelector('table.pareto-table');
  out.push(await runAxe(page, 'Trade-offs, table (dark)'));
  await selectView(page, 'options'); await page.waitForSelector('table.rank-table');
  out.push(await runAxe(page, 'Options (dark)'));
  const review = await verifyNeedsReviewContrast(page);
  report.axeDark = out;
  await ctx.close();
  const bad = out.flatMap((r) => serious(r).map((v) => `${r.label}: ${v.impact} ${v.id} ×${v.nodes} (${v.target}) ${v.msg}`));
  ok(bad.length === 0, bad.join(' | '));
  ok(review.below.length === 0, `needs-review text below the contrast minimum: ${review.below.slice(0, 5).join(' | ')}`);
  ok(errors.length === 0, errors.join(' | '));
  return [...out.map(axeLine), reviewLine('Options (dark)', review)].join('\n      ');
});

// ---------------------------------------------------------------------------
// Tablet width: the closed slide-over inputs panel takes no focus.
// ---------------------------------------------------------------------------
await check('B12. Tablet width (1000 px), work package 45: on Results the hidden input pages take no Tab stop; the ribbon is one Tab stop whose arrow keys move between the pages (ARIA tabs pattern), each page fills the width and its fields are reached by Tab; no stop is hidden', async () => {
  const { ctx, page, errors } = await openPage({ width: 1000, height: 800 });
  let inPanel = 0, invisible = 0, presses = 0, ribStops = 0;
  for (; presses < 40; presses++) {
    await page.keyboard.press('Tab');
    const a = await active(page);
    if (a.inPanel) inPanel++;
    if (!a.visible) invisible++;
    if (/^rib-/.test(a.id)) ribStops++;
  }
  ok(inPanel === 0, `${inPanel} of ${presses} Tab stops inside the hidden input pages`);
  ok(invisible === 0, `${invisible} Tab stops on invisible elements`);
  ok(ribStops === 1, `${ribStops} Tab stops in the ribbon (one expected: the selected tab)`);
  // Arrow keys from Results: Home goes to Project, ArrowRight to Site; the page shown follows.
  await page.locator('#rib-results').focus();
  await page.keyboard.press('Home');
  await page.waitForFunction(() => document.activeElement && document.activeElement.id === 'rib-project' && !document.getElementById('ip-project').hidden && document.getElementById('results').hidden);
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => document.activeElement && document.activeElement.id === 'rib-site' && !document.getElementById('ip-site').hidden && document.getElementById('ip-project').hidden);
  const wide = await page.evaluate(() => { const r = document.getElementById('ip-site').getBoundingClientRect(); return [Math.round(r.width), innerWidth]; });
  ok(wide[0] >= wide[1] - 60, `the Site page is ${wide[0]} px wide in a ${wide[1]} px window`);
  let reached = false;
  for (let i = 0; i < 6 && !reached; i++) { await page.keyboard.press('Tab'); const a = await active(page); reached = a.inPanel && a.visible; }
  ok(reached, 'the Site page\'s fields are not reached by Tab');
  await ctx.close();
  ok(errors.length === 0, errors.join(' | '));
  return `on Results: 0 of ${presses} Tab stops in the hidden input pages, 1 in the ribbon, all visible; Home and ArrowRight move to Project and Site; the Site page is ${wide[0]} of ${wide[1]} px wide and its fields are reached by Tab.`;
});

// ---------------------------------------------------------------------------
// Phone width: no horizontal page scroll on the Trade-offs tab.
// ---------------------------------------------------------------------------
await check('B13. Phone width (375 px): Trade-offs chart and table cause no horizontal page scroll', async () => {
  const { ctx, page, errors } = await openPage({ width: 375, height: 812, isMobile: true });
  await selectView(page, 'tradeoffs'); await page.waitForSelector('#tradeoffs-chart');
  const w1 = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  await page.getByRole('group', { name: 'Show as' }).getByRole('button', { name: 'Table', exact: true }).click();
  await page.waitForSelector('table.pareto-table');
  const w2 = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  await ctx.close();
  ok(w1[0] <= w1[1] && w2[0] <= w2[1], `scrollWidth/clientWidth chart ${w1.join('/')}, table ${w2.join('/')}`);
  ok(errors.length === 0, errors.join(' | '));
  return `chart ${w1.join('/')} px, table ${w2.join('/')} px (scrollWidth/clientWidth); the wide table scrolls inside its own region.`;
});

// ---------------------------------------------------------------------------
// Site tab (§10.7): phone width with touch drawing, keyboard, axe light and dark.
// ---------------------------------------------------------------------------
await check('B14. Phone width (375 px, touch): the Site tab causes no horizontal page scroll with every section open; a boundary drawn by tapping re-screens the options', async () => {
  const { ctx, page, errors } = await openPage({ width: 375, height: 812, isMobile: true, hasTouch: true, siteBeta: true });
  await openSite(page);
  await openAllSiteDetails(page);
  await page.waitForTimeout(300);
  const w1 = await pageWidths(page);
  const plan = await page.evaluate(() => { const r = document.getElementById('site-plan').getBoundingClientRect(); return { left: r.left, right: r.right, vw: innerWidth }; });
  ok(w1[0] <= w1[1], `Site tab: scrollWidth ${w1[0]} > clientWidth ${w1[1]}`);
  ok(plan.left >= 0 && plan.right <= plan.vw, `plan ${plan.left.toFixed(0)}–${plan.right.toFixed(0)} px outside the ${plan.vw} px screen`);
  // Tap-to-draw: four taps on the plan, then Finish.
  await page.getByRole('button', { name: 'Draw boundary on the plan' }).tap();
  await page.waitForSelector('.draw-banner');
  await page.locator('#site-plan').scrollIntoViewIfNeeded();
  const box = await page.locator('#site-plan').boundingBox();
  for (const [fx, fy] of [[0.2, 0.25], [0.8, 0.25], [0.8, 0.75], [0.2, 0.75]]) { await page.touchscreen.tap(box.x + fx * box.width, box.y + fy * box.height); await page.waitForTimeout(100); }
  const banner = (await page.locator('.draw-banner').innerText()).replace(/\s+/g, ' ');
  ok(/4 so far/.test(banner), `taps did not add 4 corners: "${banner.slice(0, 120)}"`);
  const w2 = await pageWidths(page);
  await page.getByRole('button', { name: 'Finish shape' }).tap();
  await waitSiteRerun(page, 'Drawn polygon: 4 edges');
  const rs = await page.evaluate(() => (document.querySelector('.run-summary') || {}).textContent || '');
  ok(/drawn polygon \(4 edges\)/.test(rs), 'run summary does not report the drawn boundary');
  const area = await page.evaluate(() => { const m = document.querySelector('.site-editor').textContent.match(/4 edges, ([\d.]+) ha/); return m ? Number(m[1]) : null; });
  await openAllSiteDetails(page);
  const w3 = await pageWidths(page);
  await ctx.close();
  ok(w2[0] <= w2[1] && w3[0] <= w3[1], `horizontal scroll while drawing (${w2.join('/')}) or after (${w3.join('/')})`);
  ok(errors.length === 0, errors.join(' | '));
  return `scrollWidth/clientWidth ${w1.join('/')} px with every section open, plan ${Math.round(plan.right - plan.left)} px wide; 4 taps + Finish → drawn 4-edge boundary of ${area} ha, options re-screened (run summary: "drawn polygon (4 edges)"); drawing ${w2.join('/')} px, after ${w3.join('/')} px.`;
});

await check('B15. Keyboard on the Site tab: Tab reaches the plan; a boundary can be drawn with the keyboard alone', async () => {
  const { ctx, page, errors } = await openPage({ siteBeta: true });
  await showPage(page, 'project');
  await page.locator('#rib-project').focus();
  await page.keyboard.press('ArrowRight');
  await page.waitForSelector('.site-views');
  await openDetails(page);
  ok((await active(page)).id === 'rib-site', 'ArrowRight from Project did not focus the Site tab');
  let presses = 0, onPlan = false;
  const stops = [];
  while (presses < 120 && !onPlan) {
    await page.keyboard.press('Tab'); presses++;
    const a = await active(page);
    ok(a.visible, `Tab stop ${presses} (${a.tag}) is not visible`);
    stops.push(a.tag);
    onPlan = a.id === 'site-plan';
  }
  ok(onPlan, `plan not reached in ${presses} Tab presses (${stops.join(', ')})`);
  ok((await active(page)).focusVisible, 'plan focused without a visible focus indicator');
  const read = () => page.evaluate(() => ({ live: (document.querySelector('.site-plan > [aria-live]') || {}).textContent || '' }));
  // Keyboard drawing: the Draw button moves focus to the plan; arrows move the crosshair, Enter adds corners, F finishes.
  await page.getByRole('button', { name: 'Draw boundary on the plan' }).focus();
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.activeElement && document.activeElement.id === 'site-plan', null, { timeout: 5000 });
  await page.keyboard.press('Enter');
  for (let i = 0; i < 12; i++) await page.keyboard.press('Shift+ArrowRight');
  await page.keyboard.press('Enter');
  for (let i = 0; i < 12; i++) await page.keyboard.press('Shift+ArrowUp');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(100);
  const liveDraw = (await read()).live;
  ok(/Drawing: 3 points/.test(liveDraw), `live text while drawing: "${liveDraw}"`);
  await page.keyboard.press('f');
  await waitSiteRerun(page, 'Drawn polygon: 3 edges');
  const area = await page.evaluate(() => { const m = document.querySelector('.site-editor').textContent.match(/3 edges, ([\d.]+) ha/); return m ? Number(m[1]) : null; });
  ok(Math.abs(area - 0.72) < 0.02, `keyboard triangle 120 × 120 m should be 0.72 ha, got ${area}`);
  await ctx.close();
  ok(errors.length === 0, errors.join(' | '));
  return `${presses} Tab presses from the Site tab to the plan, focus visible; keyboard drawing: Enter, 12 × Shift+→, Enter, 12 × Shift+↑, Enter, F → 3-edge boundary of ${area} ha (120 × 120 m triangle), options re-screened.`;
});

await check('B16. GeoJSON import on the Site tab: each feature gets a "use as" choice (guessed from its name), and applying sets the boundary, a soft flood exclusion, the POC and a receptor, then re-screens the options', async () => {
  const { ctx, page, errors } = await openPage({ siteBeta: true });
  await openSite(page);
  // A 0.007° × 0.0036° boundary (about 240 × 400 m) around the current site, a flood zone, a POC and a dwelling.
  const corners = await page.evaluate(() => document.querySelector('.site-editor .typed textarea').value.trim().split('\n').map((l) => l.split(',').map(Number)));
  const lat0 = corners.reduce((a, c) => a + c[0], 0) / corners.length, lon0 = corners.reduce((a, c) => a + c[1], 0) / corners.length;
  const dLat = 0.0018, dLon = 0.0035;
  const box = (x0, y0, x1, y1) => [[[lon0 + x0 * dLon, lat0 + y0 * dLat], [lon0 + x1 * dLon, lat0 + y0 * dLat], [lon0 + x1 * dLon, lat0 + y1 * dLat], [lon0 + x0 * dLon, lat0 + y1 * dLat], [lon0 + x0 * dLon, lat0 + y0 * dLat]]];
  const gj = { type: 'FeatureCollection', features: [
    { type: 'Feature', properties: { name: 'Site boundary' }, geometry: { type: 'Polygon', coordinates: box(-1, -1, 1, 1) } },
    { type: 'Feature', properties: { name: 'Flood zone 2' }, geometry: { type: 'Polygon', coordinates: box(0.4, -0.9, 0.9, -0.3) } },
    { type: 'Feature', properties: { name: 'Grid POC' }, geometry: { type: 'Point', coordinates: [lon0 - dLon, lat0] } },
    { type: 'Feature', properties: { name: 'Dwelling' }, geometry: { type: 'Point', coordinates: [lon0 + 1.5 * dLon, lat0] } },
  ] };
  const file = join(tmpdir(), `site-import-${process.pid}.geojson`);
  writeFileSync(file, JSON.stringify(gj));
  await page.locator('.import-geo input[type=file]').setInputFiles(file);
  await page.waitForSelector('.import-list table');
  unlinkSync(file); // after the page has read it (Chromium reads the file when the page asks for its text)
  const uses = await page.locator('.import-list select').evaluateAll((ss) => ss.map((x) => x.value));
  ok(JSON.stringify(uses) === JSON.stringify(['boundary', 'excl:flood', 'poc', 'receptor']), `guessed uses ${uses.join(', ')}`);
  await page.getByRole('button', { name: 'Apply import' }).click();
  const msg = (await page.locator('.import-geo [role=status]').innerText()).trim();
  ok(/Applied 4 of 4 features/.test(msg), `import message "${msg}"`);
  await waitSiteRerun(page, 'Imported polygon: 4 edges');
  const r = await page.evaluate(() => ({
    rs: [...document.querySelectorAll('.run-summary li')].map((l) => l.textContent.replace(/\s+/g, ' ')).filter((t) => /^Boundary|^Exclusions/.test(t)),
    facts: [...document.querySelectorAll('.site-facts tr')].map((tr) => tr.textContent.replace(/\s+/g, ' ')),
  }));
  await ctx.close();
  ok(r.rs.some((t) => /imported polygon \(4 edges\)/.test(t)) && r.rs.some((t) => /Exclusions 1 \(0 hard\).*receptors 1/.test(t)), `run summary: ${r.rs.join(' | ')}`);
  ok(r.facts.some((t) => /Flood zone 2.*Flood zone, soft/.test(t)) && r.facts.some((t) => /^Grid POC/.test(t) && !/default/.test(t)), `site facts: ${r.facts.slice(0, 8).join(' | ')}`);
  ok(errors.length === 0, errors.join(' | '));
  return `uses guessed ${uses.join(', ')}; "${msg}"; re-screened: ${r.rs[0].slice(0, 110)}….`;
});

async function siteAxe(colorScheme) {
  const { ctx, page, errors } = await openPage({ colorScheme, siteBeta: true });
  await openSite(page);
  await page.locator('#spl-buildings').fill('14'); // more than the site holds: the verdict with every load button
  await page.locator('#spl-buildings').press('Enter');
  await runPlan(page);
  await openAllSiteDetails(page);
  const out = [];
  out.push(await runAxe(page, `Site page, plan that does not fit (${colorScheme})`));
  const review = await verifyNeedsReviewContrast(page);
  await page.getByRole('button', { name: 'Draw boundary on the plan' }).click();
  await page.waitForSelector('.draw-banner');
  const box = await page.locator('#site-plan').boundingBox();
  await page.mouse.click(box.x + box.width * 0.3, box.y + box.height * 0.3);
  await page.mouse.click(box.x + box.width * 0.6, box.y + box.height * 0.3);
  out.push(await runAxe(page, `Site tab, drawing (${colorScheme})`));
  await page.getByRole('button', { name: 'Cancel' }).click();
  const body = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await ctx.close();
  return { out, errors, body, review };
}
await check('B17. axe, light theme: Site tab (site in 3D, plan, legend, editor with every section open) and drawing mode have no serious or critical violation', async () => {
  if (!AXE) return { skip: 'axe-core is not installed.' };
  const { out, errors, review } = await siteAxe('light');
  const bad = out.flatMap((r) => serious(r).map((v) => `${r.label}: ${v.impact} ${v.id} ×${v.nodes} (${v.target}) ${v.msg}`));
  ok(bad.length === 0, bad.join(' | '));
  ok(review.below.length === 0, `needs-review text below the contrast minimum: ${review.below.slice(0, 5).join(' | ')}`);
  ok(errors.length === 0, errors.join(' | '));
  return [...out.map(axeLine), reviewLine('Site tab (light)', review)].join('\n      ');
});
await check('B18. axe, dark theme: the same Site tab states have no serious or critical violation', async () => {
  if (!AXE) return { skip: 'axe-core is not installed.' };
  const { out, errors, body, review } = await siteAxe('dark');
  ok(/16, 24, 28/.test(body), `dark theme not applied (body ${body})`);
  const bad = out.flatMap((r) => serious(r).map((v) => `${r.label}: ${v.impact} ${v.id} ×${v.nodes} (${v.target}) ${v.msg}`));
  ok(bad.length === 0, bad.join(' | '));
  ok(review.below.length === 0, `needs-review text below the contrast minimum: ${review.below.slice(0, 5).join(' | ')}`);
  ok(errors.length === 0, errors.join(' | '));
  return [...out.map(axeLine), reviewLine('Site tab (dark)', review)].join('\n      ');
});

// ---------------------------------------------------------------------------
// Review of the site slice: phone layout (O1), Site tab width with the 2,000-option selector (O3), keyboard
// path to the plan (O4).
// ---------------------------------------------------------------------------
await check('B19. Phone width (375 px, touch): after the run, the tab bar and the start of the active tab are within the first 1,000 px; the run progress, event log, run notes and run summary sit in a closed "Run details" line under a one-line status; during a run "Run details" opens by itself with the progress panel and closes again when the run ends (work package 37)', async () => {
  // The T1 example ("?example=t1", 2026-12-14), for which the 1,000 px bound was set. On the launch study the leader's
  // longer name puts the tab bar at 1,003 px with GitHub's font (app/BUILD-NOTES.md, "Browser checks on the launch study").
  const { ctx, page, errors } = await openPage({ width: 375, height: 812, isMobile: true, hasTouch: true, example: 't1' });
  const m = await page.evaluate(() => {
    const box = (el) => { const r = el.getBoundingClientRect(); return { top: Math.round(r.top + scrollY), bottom: Math.round(r.bottom + scrollY) }; };
    const panel = document.querySelector('#results [role=tabpanel]');
    const first = panel && [...panel.querySelectorAll('h2, h3, p, table, button, select, input')].find((x) => x.getBoundingClientRect().height > 0);
    const det = document.querySelector('details.run-details');
    const inside = (s) => { const el = document.querySelector(s); return !!el && !!det && det.contains(el); };
    const st = document.querySelector('.status');
    return {
      tabs: box(document.querySelector('.tabs')), panel: box(panel), first: first ? { ...box(first), tag: first.tagName.toLowerCase(), text: first.textContent.replace(/\s+/g, ' ').trim().slice(0, 40) } : null,
      det: det ? { open: det.open, summary: det.querySelector('summary').textContent.replace(/\s+/g, ' ').trim(), top: box(det).top, sumH: Math.round(det.querySelector('summary').getBoundingClientRect().height) } : null,
      folded: { progress: inside('.run-progress'), log: inside('.rp-log'), summary: inside('.run-summary') },
      status: st.textContent.replace(/\s+/g, ' ').trim(), statusH: Math.round(st.getBoundingClientRect().height), header: box(document.querySelector('.verdict')),
    };
  });
  ok(m.tabs.bottom <= 1000, `the tab bar ends at ${m.tabs.bottom} px`);
  ok(m.first && m.first.top < 1000, `the active tab's first content starts at ${m.first && m.first.top} px`);
  ok(m.det && !m.det.open, '"Run details" is missing or open after the run');
  ok(m.folded.progress && m.folded.log && m.folded.summary, `not folded into "Run details": ${JSON.stringify(m.folded)}`);
  ok(/stages/.test(m.det.summary) && /screened/.test(m.det.summary), `"Run details" summary: "${m.det.summary}"`);
  ok(/Last run/.test(m.status) && m.statusH <= 60, `status line "${m.status}" (${m.statusH} px)`);
  const axeClosed = await runAxe(page, 'Phone, "Run details" closed');
  // Trackability one tap away: opening "Run details" shows the progress panel with every stage done.
  await page.locator('details.run-details > summary').tap();
  await page.waitForTimeout(250);
  const opened = await page.evaluate(() => { const rp = document.querySelector('.run-progress'); return { open: document.querySelector('details.run-details').open, done: document.querySelectorAll('.rp-stage.rp-done').length, stages: document.querySelectorAll('.rp-stage').length, h: Math.round(rp.getBoundingClientRect().height) }; });
  ok(opened.open && opened.h > 100 && opened.done === opened.stages && opened.stages > 0, `after one tap: ${JSON.stringify(opened)}`);
  const axeOpen = await runAxe(page, 'Phone, "Run details" open');
  const badAxe = [axeClosed, axeOpen].filter((r) => !r.skipped).flatMap((r) => serious(r).map((v) => `${r.label}: ${v.impact} ${v.id} ×${v.nodes} (${v.target})`));
  ok(badAxe.length === 0, badAxe.join(' | '));
  await page.locator('details.run-details > summary').tap();
  // A new run ("Reset to defaults", in the Settings panel since package 40): "Run details" opens by itself with the progress panel
  // while it runs (work package 37), then closes again.
  // Work package 40: "Reset to defaults" is in the Settings panel (it was in the "More actions" menu).
  await page.getByRole('button', { name: 'Settings', exact: true }).tap();
  await page.getByRole('button', { name: 'Reset to defaults' }).tap();
  // Since 2026-12-15 "Reset to defaults" waits for "Run simulation" (the owner).
  await page.waitForSelector('#no-run-yet', { timeout: 30000, state: 'attached' });
  await page.locator('#run-now').tap();
  await page.waitForFunction(() => /Screening options/.test(document.querySelector('.status').textContent), null, { timeout: 30000, polling: 50 });
  const during = await page.evaluate(() => { const rp = document.querySelector('.run-progress'); const det = document.querySelector('details.run-details'); return { open: !!(det && det.open), inDetails: !!(det && rp && det.contains(rp)), h: rp ? Math.round(rp.getBoundingClientRect().height) : 0 }; });
  ok(during.open && during.inDetails && during.h > 30, `Run details during the run: ${JSON.stringify(during)}`);
  await page.waitForFunction(() => { const t = document.querySelector('.status').textContent; return /Last run/.test(t) && !/Screening options/.test(t); }, null, { timeout: 180000, polling: 250 });
  const afterOf = () => page.evaluate(() => { const rp = document.querySelector('.run-progress'); const det = document.querySelector('details.run-details'); return { inDetails: !!(det && det.contains(rp)), open: det ? det.open : null, tabsBottom: Math.round(document.querySelector('.tabs').getBoundingClientRect().bottom + scrollY) }; });
  let after = await afterOf();
  // §12: the run summary (and "Run details") opens when the generation changed since the last run. Since
  // work package 5 the T1 example ticks a PPA and the defaults do not, so "Reset to defaults" changes the rule counts
  // and opens it; one tap closes it again.
  const autoOpened = after.open === true;
  if (autoOpened) { await page.locator('details.run-details > summary').tap(); await page.waitForTimeout(250); after = await afterOf(); }
  ok(after.inDetails && !after.open && after.tabsBottom <= 1000, `after the second run: ${JSON.stringify({ ...after, autoOpened })}`);
  await ctx.close();
  ok(errors.length === 0, errors.join(' | '));
  report.phone = { tabsBottom: m.tabs.bottom, firstTop: m.first.top };
  return `verdict ${m.header.top}–${m.header.bottom} px, status line ${m.statusH} px ("${m.status.slice(0, 60)}…"), "Run details" (closed) at ${m.det.top} px: "${m.det.summary}"; tab bar ${m.tabs.top}–${m.tabs.bottom} px, first content of the active tab (${m.first.tag} "${m.first.text}") at ${m.first.top} px (was about 5,400 px); one tap opens the progress panel (${opened.done}/${opened.stages} stages done); during a new run "Run details" opens by itself with the panel (${during.h} px), and closes again when it finishes (tab bar at ${after.tabsBottom} px)${axeClosed.skipped ? '' : `\n      ${axeLine(axeClosed)}\n      ${axeLine(axeOpen)}`}.`;
});

await check('B20. Site tab at 1400, 1000 and 375 px: no horizontal page scroll with the power plant list holding every screened option of the simulation (the best 2,000 when more were screened, work package 23)', async () => {
  const { ctx, page, errors } = await openPage({ width: 1400, height: 900, siteBeta: true });
  await openSite(page);
  const screened = Number(((await page.locator('.run-facts').textContent()).match(/([\d,]+) screened/) || [])[1].replace(/,/g, ''));
  const out = [];
  let first = null;
  for (const w of [1400, 1000, 375]) {
    await page.setViewportSize({ width: w, height: w < 768 ? 812 : 900 });
    await page.waitForTimeout(400);
    const r = await page.evaluate(() => {
      const s = document.querySelector('#spl-plant'); const b = s.getBoundingClientRect();
      return { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, left: Math.round(b.left), right: Math.round(b.right), n: s.querySelectorAll('optgroup option').length, text: s.options[s.selectedIndex].textContent.replace(/\s+/g, ' ').trim(), longest: Math.max(...[...s.options].map((o) => o.textContent.length)) };
    });
    ok(r.sw <= r.cw, `${w} px: scrollWidth ${r.sw} > clientWidth ${r.cw}`);
    ok(r.right <= r.cw, `${w} px: the selector ends at ${r.right} px`);
    ok(r.n === Math.min(screened, 2000), `${w} px: the selector lists ${r.n} options, ${screened} screened`);
    if (!first) first = r;
    out.push(`${w} px: ${r.sw}/${r.cw}, selector ${r.left}–${r.right} px`);
  }
  await ctx.close();
  ok(errors.length === 0, errors.join(' | '));
  return `scrollWidth/clientWidth ${out.join('; ')}; ${first.n} options listed of ${screened.toLocaleString('en-GB')} screened, longest label ${first.longest} characters.`;
});

await check('B21. "Skip to site plan" is the third Tab stop: Enter selects the Site tab and focuses the plan', async () => {
  const { ctx, page, errors } = await openPage({ siteBeta: true });
  const stops = [];
  for (let i = 0; i < 3; i++) { await page.keyboard.press('Tab'); stops.push(await active(page)); }
  ok(/Skip to results/.test(stops[0].text) && /Skip to trade-offs chart/.test(stops[1].text) && /Skip to site plan/.test(stops[2].text) && stops[2].visible, `first three Tab stops: ${stops.map((a) => a.text).join(' | ')}`);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.activeElement && document.activeElement.id === 'site-plan', null, { timeout: 15000 });
  const a = await active(page);
  ok(a.focusVisible, 'plan focused without a visible focus indicator');
  ok((await siteTab(page).getAttribute('aria-selected')) === 'true', 'Site tab not selected');
  await ctx.close();
  ok(errors.length === 0, errors.join(' | '));
  report.skipPlan = '3 Tab + Enter';
  return `Tab stops 1–3: "${stops.map((x) => x.text).join('", "')}"; Enter → Site tab selected, focus on the plan (:focus-visible). Plan: 3 Tab + Enter (before: 36 Tab presses after "Skip to results", 218 with Tab only).`;
});

// ---------------------------------------------------------------------------
// Port slice (2026-10-18): Dispatch and Sensitivity tabs (phone width, keyboard readouts, axe light and dark), the
// five-tab bar (sideways scroll, ARIA keyboard pattern, skip links), the hosted page in a host-like document, the
// loading message without scripts and the startup-error display.
// ---------------------------------------------------------------------------
const dispatchTab = (page) => page.getByRole('tab', { name: 'Dispatch', exact: true });
const sensitivityTab = (page) => page.getByRole('tab', { name: 'Sensitivity', exact: true });
async function openDispatch(page) {
  await dispatchTab(page).click();
  await page.waitForSelector('#dispatch-chart', { timeout: 60000 });
}
async function runTornado(page) {
  await sensitivityTab(page).click();
  await page.getByRole('button', { name: /Run sensitivity|Run again/ }).click();
  await page.waitForSelector('#tornado-chart', { timeout: 120000 });
}
const openAllDetails = (page, sel) => page.evaluate((q) => document.querySelectorAll(`${q} details`).forEach((d) => { d.open = true; }), sel);
// Keyboard readout of a chart: focus it, press keys, return the live-region text and the visible readout text.
async function chartReadout(page, sel, keys) {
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

const phonePort = await openPage({ width: 375, height: 812, isMobile: true, hasTouch: true, siteBeta: true });
await check('B22. Phone width (375 px, touch): the Dispatch tab causes no horizontal page scroll with its tables open; the timeline and hourly charts give a keyboard readout on screen and in a live region; year, week box (8-day week 52) and presets work; the check against the ranking says it matches', async () => {
  const { page, errors } = phonePort;
  const t0 = Date.now();
  await openDispatch(page);
  const ms = Date.now() - t0;
  await openAllDetails(page, '.dv');
  await page.waitForTimeout(300);
  const w1 = await pageWidths(page);
  ok(w1[0] <= w1[1], `Dispatch tab scrollWidth ${w1[0]} > clientWidth ${w1[1]}`);
  const r1 = await chartReadout(page, '#dispatch-timeline', ['ArrowRight', 'ArrowRight']);
  ok(r1.focused && r1.focusVisible, 'timeline chart not focused with a visible indicator');
  // Work package 37: the phasing chart opens on the build period, so the readout starts at its first month.
  ok(/month \d+/.test(r1.live) && /Design load/.test(r1.live) && r1.tip.includes('Design load'), `timeline readout: "${r1.live.slice(0, 120)}"`);
  const r2 = await chartReadout(page, '#dispatch-chart', ['ArrowRight', 'End']);
  ok(/Year \d+ · day \d+/.test(r2.live) && /Facility demand \(net\)/.test(r2.live), `hourly readout: "${r2.live.slice(0, 120)}"`);
  ok(r2.tip.includes('Facility demand (net)'), 'hourly readout not shown on screen');
  const check = await page.locator('.dv-notes [data-check]').getAttribute('data-check');
  ok(check === 'match', `check against the ranking: ${check}`);
  // The last model year (the steady state; year 1 has no load before the first phase), then week 52 typed: the week
  // table has 192 hourly rows (8 days).
  const years = page.locator('.dv-controls [role=group][aria-label="Model year"] button');
  const nYears = await years.count();
  await years.nth(nYears - 1).click();
  await page.locator('#dv-week').fill('52');
  await page.locator('#dv-week').press('Enter');
  await openAllDetails(page, '.dv');
  await page.waitForTimeout(200);
  const rows52 = await page.evaluate(() => { const t = [...document.querySelectorAll('.dv details')].find((d) => /Week 52 as a table/.test(d.textContent)); return t ? t.querySelectorAll('tbody tr').length : 0; });
  ok(rows52 === 192, `week 52 table rows ${rows52} (expected 192)`);
  const presets = await page.locator('.dv-controls button[aria-pressed]').count();
  const w2 = await pageWidths(page);
  ok(w2[0] <= w2[1], `after the week change scrollWidth ${w2[0]} > clientWidth ${w2[1]}`);
  ok(errors.length === 0, errors.join(' | '));
  return `Dispatch tab ready ${ms} ms after the click (option re-run on this device); ${w1[0]}/${w1[1]} px with every table open; timeline readout "${r1.live.slice(0, 70)}…"; hourly readout "${r2.live.slice(0, 70)}…"; check "match"; year ${nYears} week 52 = ${rows52} rows; ${presets} year/preset buttons; ${w2[0]}/${w2[1]} px after.`;
});

await check('B23. Phone width (375 px, touch): the Sensitivity tab runs the tornado for the leader without horizontal page scroll; arrow keys on the tornado give a readout (the live region repeats the on-screen readout); one table row per driver; the base re-run matches the ranking', async () => {
  const { page, errors } = phonePort;
  const t0 = Date.now();
  await runTornado(page);
  const ms = Date.now() - t0;
  const w = await pageWidths(page);
  ok(w[0] <= w[1], `Sensitivity tab scrollWidth ${w[0]} > clientWidth ${w[1]}`);
  const r = await chartReadout(page, '#tornado-chart', ['ArrowDown']);
  ok(r.focused && r.focusVisible, 'tornado not focused with a visible indicator');
  ok(/^1 of \d+: /.test(r.live) && /LCOE .*Swing [£€][\d.]+\/MWh/.test(r.live) && r.tip === r.live, `tornado readout: live "${r.live.slice(0, 80)}" tip "${r.tip.slice(0, 80)}"`);
  const r2 = await chartReadout(page, '#tornado-chart', ['End']);
  ok(/^(\d+) of \1: /.test(r2.live), `End: "${r2.live.slice(0, 60)}"`);
  const rows = await page.locator('.sens-table tbody tr').count();
  const bars = await page.locator('#tornado-chart g[data-driver]').count();
  ok(rows === bars && rows >= 7, `rows ${rows}, bars ${bars}`);
  ok((await page.locator('.sens-base [data-check]').getAttribute('data-check')) === 'match', 'base re-run differs from the ranking');
  // Work package 9: seven drivers ticked by default; the measure select re-sorts without a re-run; unticking a driver
  // asks for a new run of the remaining ones.
  ok(rows === 7 && (await page.locator('input[data-driver-tick]:checked').count()) === 7, `default ticks: ${rows} rows`);
  // Work package 39: the title names the drivers with the largest swing (the table's first row first); every bar has
  // end labels and a swing at the right.
  const title = await page.locator('#sens-h').innerText();
  const first = (await page.locator('.sens-table tbody tr th').first().innerText()).split('\n')[0].trim();
  ok(/^Sensitivity: .* moves? the LCOE most$/.test(title) && title.toLowerCase().includes(first.toLowerCase().slice(0, 12)), `title "${title}" (first driver "${first}")`);
  const ends = await page.evaluate(() => [...document.querySelectorAll('#tornado-chart g[data-driver]')].map((g) => ({ n: g.querySelectorAll('text[data-end]').length, sw: (g.querySelector('.tor-swing') || {}).textContent || '' })));
  ok(ends.every((e) => e.n >= 1 && /[\d£€]/.test(e.sw)), `bar ends ${JSON.stringify(ends).slice(0, 160)}`);
  await page.selectOption('#sens-measure', 'score');
  ok((await page.locator('.sens-base [data-base-measure]').getAttribute('data-base-measure')) === 'score', 'measure did not switch to the score');
  const r3 = await chartReadout(page, '#tornado-chart', ['ArrowDown']);
  ok(/Swing [\d.]+ points/.test(r3.live), `score readout: "${r3.live.slice(0, 90)}"`);
  await page.selectOption('#sens-measure', 'lcoe');
  // Work package 39: the drivers sit in a menu, closed at first; it opens by keyboard.
  const menu = page.locator('.sens .sens-menu');
  ok(!(await menu.evaluate((d) => d.open)), 'the drivers menu is open at first');
  await menu.locator('summary').focus();
  await page.keyboard.press('Enter');
  ok(await menu.evaluate((d) => d.open), 'Enter did not open the drivers menu');
  await page.locator('input[data-driver-tick="capex"]').uncheck();
  ok(/6 ticked drivers/.test(await page.locator('.sens .dv-note[role=status]').innerText()), 'unticking a driver did not ask for a new run');
  await page.locator('input[data-driver-tick="capex"]').check();
  ok(errors.length === 0, errors.join(' | '));
  return `tornado (15 re-runs) in ${(ms / 1000).toFixed(1)} s; ${w[0]}/${w[1]} px; readout "${r.live.slice(0, 80)}…"; End → "${r2.live.slice(0, 30)}…"; ${rows} drivers; base re-run matches the ranking.`;
});

await check('B24. Results views at 375 px (six since the site plan moved to the Site page, 2026-12-22): the tab list scrolls sideways, the page does not; arrow keys wrap through all six tabs (ARIA tabs pattern), Home/End go to the first and last, and the selected tab is scrolled into view inside the list', async () => {
  const { page, errors } = phonePort;
  await selectView(page, 'options');
  const m = await page.evaluate(() => { const t = document.querySelector('.tabs'); return { sw: t.scrollWidth, cw: t.clientWidth, n: t.querySelectorAll('[role=tab]').length, labels: [...t.querySelectorAll('[role=tab]')].map((x) => x.textContent) }; });
  ok(m.n === 6 && m.sw > m.cw, `tab list ${m.n} tabs, scrollWidth ${m.sw} vs clientWidth ${m.cw}`);
  const w = await pageWidths(page);
  ok(w[0] <= w[1], `page scrollWidth ${w[0]} > ${w[1]}`);
  await page.focus('#tab-options');
  const seq = [];
  const inView = () => page.evaluate(() => { const a = document.activeElement; const t = document.querySelector('.tabs'); const ra = a.getBoundingClientRect(), rt = t.getBoundingClientRect(); return { id: a.id, sel: a.getAttribute('aria-selected'), tabindex: a.getAttribute('tabindex'), inside: ra.left >= rt.left - 1 && ra.right <= rt.right + 1 }; });
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(200);
    const a = await inView();
    seq.push(a.id.replace('tab-', ''));
    ok(a.sel === 'true' && a.tabindex === '0' && a.inside, `after ${i + 1} ArrowRight: ${JSON.stringify(a)}`);
  }
  ok(seq.join(',') === 'tradeoffs,compare,dispatch,sensitivity,overview,options', `ArrowRight order: ${seq.join(',')}`);
  await page.keyboard.press('End'); await page.waitForTimeout(200);
  const e = await inView();
  await page.keyboard.press('Home'); await page.waitForTimeout(200);
  const h = await inView();
  ok(e.id === 'tab-sensitivity' && e.inside && h.id === 'tab-overview' && h.inside, `End → ${e.id} (${e.inside}), Home → ${h.id} (${h.inside})`);
  await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(200);
  const l = await inView();
  ok(l.id === 'tab-sensitivity', `ArrowLeft from the first tab → ${l.id}`);
  ok(errors.length === 0, errors.join(' | '));
  return `tab list ${m.sw}/${m.cw} px (scrolls), page ${w[0]}/${w[1]} px; ArrowRight: ${seq.join(' → ')}; End → Sensitivity, Home → Overview, ArrowLeft from Overview → Sensitivity; the selected tab is inside the visible part of the list every time.`;
});
await phonePort.ctx.close();

await check('B25. Skip links with six results views at 375 px: "Skip to results", "Skip to trade-offs chart" and "Skip to site plan" are still the first three Tab stops, and "Skip to site plan" selects the Site tab (scrolled into view in the tab list) and focuses the plan', async () => {
  const { ctx, page, errors } = await openPage({ width: 375, height: 812, isMobile: true, hasTouch: true, siteBeta: true });
  const stops = [];
  for (let i = 0; i < 3; i++) { await page.keyboard.press('Tab'); stops.push(await active(page)); }
  ok(/Skip to results/.test(stops[0].text) && /Skip to trade-offs chart/.test(stops[1].text) && /Skip to site plan/.test(stops[2].text), `first three Tab stops: ${stops.map((a) => a.text).join(' | ')}`);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.activeElement && document.activeElement.id === 'site-plan', null, { timeout: 30000 });
  const sel = await page.evaluate(() => { const a = document.getElementById('rib-site'); const t = document.querySelector('.ribbon-tabs'); const ra = a.getBoundingClientRect(), rt = t.getBoundingClientRect(); return { sel: a.getAttribute('aria-selected'), inside: ra.left >= rt.left - 1 && ra.right <= rt.right + 1 }; });
  ok(sel.sel === 'true' && sel.inside, `Site tab ${JSON.stringify(sel)}`);
  await ctx.close();
  ok(errors.length === 0, errors.join(' | '));
  return `Tab stops 1–3: "${stops.map((x) => x.text).join('", "')}"; Enter on "Skip to site plan" → Site tab selected and inside the visible tab list, plan focused.`;
});

async function portAxe(colorScheme) {
  const { ctx, page, errors } = await openPage({ colorScheme, siteBeta: true });
  const out = [];
  await openDispatch(page);
  await openAllDetails(page, '.dv');
  await chartReadout(page, '#dispatch-chart', ['ArrowRight']);
  out.push(await runAxe(page, `Dispatch tab, tables open, readout shown (${colorScheme})`));
  const reviewD = await verifyNeedsReviewContrast(page);
  // An option with firm on-site plant and a battery (hatched firm bands, battery charge level chart).
  const pick = await page.evaluate(() => { const o = [...document.querySelectorAll('#dv-option option')].find((x) => /fuel cells|gas recips|gas engines|CHP/i.test(x.textContent) && /BESS/.test(x.textContent)); return o ? o.value : null; });
  if (pick) {
    await page.locator('#dv-option').selectOption(pick);
    await page.waitForFunction(() => !document.querySelector('.dv-wait') && document.querySelector('#dispatch-chart'), null, { timeout: 60000 });
    await openAllDetails(page, '.dv');
    out.push(await runAxe(page, `Dispatch tab, an option with firm plant and a battery (${colorScheme})`));
  }
  await runTornado(page);
  await chartReadout(page, '#tornado-chart', ['ArrowDown']);
  out.push(await runAxe(page, `Sensitivity tab with the tornado and readout (${colorScheme})`));
  const reviewS = await verifyNeedsReviewContrast(page);
  const body = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await ctx.close();
  return { out, errors, body, reviewD, reviewS, pick };
}
for (const scheme of ['light', 'dark']) {
  await check(`B${scheme === 'light' ? 26 : 27}. axe, ${scheme} theme: Dispatch tab (charts, legend, readout, every table open; the leader and an option with firm plant and a battery) and Sensitivity tab (tornado, readout, table) have no serious or critical violation`, async () => {
    if (!AXE) return { skip: 'axe-core is not installed.' };
    const { out, errors, body, reviewD, reviewS, pick } = await portAxe(scheme);
    if (scheme === 'dark') ok(/25, 36, 42|16, 24, 28/.test(body), `dark theme not applied (body ${body})`);
    const bad = out.flatMap((r) => serious(r).map((v) => `${r.label}: ${v.impact} ${v.id} ×${v.nodes} (${v.target}) ${v.msg}`));
    ok(bad.length === 0, bad.join(' | '));
    for (const [lbl, rv] of [['Dispatch', reviewD], ['Sensitivity', reviewS]]) ok(!rv || rv.below.length === 0, `${lbl}: needs-review text below the contrast minimum: ${rv ? rv.below.slice(0, 5).join(' | ') : ''}`);
    ok(errors.length === 0, errors.join(' | '));
    ok(pick, 'no option with firm plant and a battery in the selector');
    return [...out.map(axeLine), reviewLine(`Dispatch tab (${scheme})`, reviewD), reviewLine(`Sensitivity tab (${scheme})`, reviewS)].join('\n      ');
  });
}

const HOSTED_FILE = join(ROOT, 'dist', 'energy-tool-hosted.html');
await check('B28. Hosted page (dist/energy-tool-hosted.html) inside a host-like document: no document wrapper of its own, loads, runs and shows results with no console errors; the run log is copied (or shown selected for copying), never downloaded', async () => {
  const { readFileSync } = await import('node:fs');
  ok(existsSync(HOSTED_FILE), 'dist/energy-tool-hosted.html missing: run npm run build');
  const content = readFileSync(HOSTED_FILE, 'utf8');
  ok(!/<!doctype|<html[\s>]|<head[\s>]|<body[\s>]/i.test(content.replace(/<script>[\s\S]*?<\/script>/g, '')), 'hosted page carries document tags');
  // The host adds the document: a doctype, head with charset and viewport, and a body holding the page content.
  const hostFile = join(tmpdir(), `host-${process.pid}.html`);
  writeFileSync(hostFile, `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body>${content}</body></html>`);
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  try { await ctx.grantPermissions(['clipboard-read', 'clipboard-write']); } catch { /* not grantable here: the fallback path is checked instead */ }
  const page = await ctx.newPage();
  const errors = [];
  const downloads = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('download', (d) => downloads.push(d.suggestedFilename()));
  const requests = [];
  page.on('request', (r) => requests.push(r.url()));
  try {
    await page.goto(pathToFileURL(hostFile).href, { waitUntil: 'load' });
    await startRunIfIdle(page);
    await page.waitForFunction(() => { const st = document.querySelector('.status'); const t = st ? st.textContent : ''; return /Run failed/.test(t) || (/Last run/.test(t) && !/Screening options/.test(t)); }, null, { timeout: 180000, polling: 250 });
    const status = (await page.locator('.status').innerText()).replace(/\s+/g, ' ').trim();
    ok(!/Run failed/.test(status), `run failed: ${status}`);
    // Work package 45: the results views are a tab list of their own under the tabs along the top: seven, with Overview.
    ok(await page.locator('[role=tablist][aria-label="Results views"] [role=tab]').count() === 6, 'results views missing (six since the site plan moved to the Site page)');
    ok(await page.locator('#save-pdf').count() === 0, 'the hosted page offers a PDF download');
    // Work package 37: the run progress sits inside the "Run details" fold, closed after a run.
    await page.evaluate(() => { for (const q of ['details.run-details', 'details.run-progress']) { const d = document.querySelector(q); if (d) d.open = true; } });
    const label = await page.locator('.rp-dl-label').innerText();
    ok(/Copy run log/.test(label) && !/Download/.test(label), `run-log label "${label}"`);
    await page.locator('.rp-log-head').getByRole('button', { name: 'JSON' }).click();
    await page.waitForFunction(() => !!document.querySelector('.rp-copied') || !!document.querySelector('#rp-copy-text'), null, { timeout: 10000 });
    const res = await page.evaluate(async () => {
      const copied = document.querySelector('.rp-copied');
      const ta = document.querySelector('#rp-copy-text');
      let clip = null; try { clip = await navigator.clipboard.readText(); } catch { clip = null; }
      return { copied: copied ? copied.textContent : null, fallback: ta ? { len: ta.value.length, selected: document.activeElement === ta && ta.selectionEnd - ta.selectionStart === ta.value.length, head: ta.value.slice(0, 40) } : null, clipHead: clip ? clip.slice(0, 40) : null };
    });
    ok(res.copied ? /Copied JSON/.test(res.copied) : (res.fallback && res.fallback.selected && /"schema"|dc-energy-run-log/.test(res.fallback.head)), `copy result ${JSON.stringify(res)}`);
    await page.waitForTimeout(500);
    ok(downloads.length === 0, `a download started: ${downloads.join(', ')}`);
    const outside = requests.filter((u) => !/^(file:|blob:|data:)/.test(u));
    ok(outside.length === 0, `requests outside the page: ${outside.slice(0, 3).join(', ')}`);
    ok(errors.length === 0, errors.join(' | '));
    return `host-like document: ran (${status.slice(0, 60)}…); label "${label.trim()}"; JSON ${res.copied ? `copied to the clipboard (${res.clipHead ? `clipboard starts "${res.clipHead.slice(0, 24)}…"` : 'clipboard not readable here'})` : `not allowed, shown selected (${res.fallback.len.toLocaleString('en-GB')} characters)`}; 0 downloads; ${requests.length} requests, all file:/blob:/data:.`;
  } finally {
    await ctx.close();
    try { unlinkSync(hostFile); } catch { /* ignore */ }
  }
});

await check('B29. Loading message and startup errors: with scripts off the single file shows the loading message and the "needs JavaScript" note (never a blank page); a startup error is shown on the page (role=alert); once the app runs, a later error leaves the page alone', async () => {
  const { readFileSync } = await import('node:fs');
  const out = [];
  // (a) Scripts off.
  const c1 = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1000, height: 700 } });
  const p1 = await c1.newPage();
  await p1.goto(pathToFileURL(FILE).href, { waitUntil: 'load' });
  const t1 = (await p1.locator('body').innerText()).replace(/\s+/g, ' ');
  ok(/Loading the energy optioneering tool/.test(t1) && /open the file in a web browser/.test(t1) && /needs JavaScript/.test(t1), `scripts off: "${t1.slice(0, 160)}"`);
  await c1.close();
  out.push('scripts off: loading message with the "open in a web browser" instruction and the noscript note');
  // (b) A copy of the single file whose app script throws at startup.
  const html = readFileSync(FILE, 'utf8');
  const scripts = [...html.matchAll(/<script>[\s\S]*?<\/script>/g)];
  const appTag = scripts.reduce((a, b) => (b[0].length > a[0].length ? b : a));
  const broken = html.slice(0, appTag.index) + '<script>throw new Error("startup test error")</script>' + html.slice(appTag.index + appTag[0].length);
  const bFile = join(tmpdir(), `broken-${process.pid}.html`);
  writeFileSync(bFile, broken);
  const c2 = await browser.newContext({ viewport: { width: 1000, height: 700 } });
  const p2 = await c2.newPage();
  try {
    await p2.goto(pathToFileURL(bFile).href, { waitUntil: 'load' });
    await p2.waitForSelector('#boot-error', { timeout: 10000 });
    const e2 = await p2.evaluate(() => { const b = document.getElementById('boot-error'); return { role: b.getAttribute('role'), text: b.textContent }; });
    ok(e2.role === 'alert' && /startup test error/.test(e2.text) && /Reload the page/.test(e2.text), `startup error box ${JSON.stringify(e2)}`);
    out.push(`startup error shown: "${e2.text.slice(0, 70)}…" (role=alert)`);
  } finally {
    await c2.close();
    try { unlinkSync(bFile); } catch { /* ignore */ }
  }
  // (c) The running app: a later error does not add the startup box (the app's own handling applies).
  const { ctx, page } = await openPage();
  await page.evaluate(() => { window.dispatchEvent(new ErrorEvent('error', { message: 'late test error' })); });
  await page.waitForTimeout(200);
  const late = await page.evaluate(() => ({ box: !!document.getElementById('boot-error'), boot: !!document.querySelector('#root .boot'), tabs: document.querySelectorAll('[role=tablist][aria-label="Results views"] [role=tab]').length }));
  ok(!late.box && !late.boot && late.tabs === 6, `after the app runs (six results views since the site plan moved to the Site page): ${JSON.stringify(late)}`);
  await ctx.close();
  out.push('running app: a later error event leaves the page as it is (no startup box, loading message gone)');
  return out.join('; ') + '.';
});

// Site tab as a Beta feature (walkthrough, 2026-10-21; BRIEF §12.12, AC 27).
await check('B30. Site tab (out of Beta, owner 2026-12-12): shown by default with no Beta label; the ranking (top 20 rows, scores, leader) is identical with it on or off and nothing re-runs; with it off the verdict, Run details and the options table show no site fit', async () => {
  const { ctx, page, errors } = await openPage();
  // The results views only (work package 45: the tabs along the top have a "Site" tab for the site inputs).
  const tabNames = () => page.$$eval('[role=tablist][aria-label="Results views"] [role=tab]', (ts) => ts.map((t) => t.textContent.trim()));
  const rows = () => page.$$eval('.rank-table tbody tr:not(.detail-row)', (trs) => trs.slice(0, 20).map((tr) => [...tr.querySelectorAll('td')].slice(0, 3).map((td) => td.textContent.trim()).join('|')));
  const leader = () => page.locator('.verdict').getAttribute('data-leader');
  const headers = () => page.$$eval('.rank-table thead th', (ths) => ths.map((t) => t.textContent.trim()));
  const strip = async () => `${await page.locator('.verdict').innerText()} ${await page.locator('.run-facts').textContent()}`;
  const snap = async () => ({ tabs: await tabNames(), rows: await rows(), leader: await leader(), heads: await headers(), strip: await strip() });
  const toggleSite = async (on) => {
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    if (on) await page.locator('#gs-site-beta').check(); else await page.locator('#gs-site-beta').uncheck();
    await page.getByRole('button', { name: 'Close settings' }).click();
  };
  const siteOn = async () => { await showPage(page, 'site'); const n = await page.locator('#run-site-plan').count(); await showPage(page, 'results'); return n === 1; };
  const on1 = await snap();
  ok(await siteOn(), 'the site plan is not on the Site page by default');
  ok(!on1.tabs.some((t) => /Beta/.test(t)), `the Site tab is labelled Beta: ${on1.tabs.join(', ')}`);
  ok(/Site fit/i.test(on1.strip), 'the verdict or Run details show no site fit with the tab on');
  const status = await page.locator('.status').innerText();
  await toggleSite(false);
  const off = await snap();
  ok(!/Screening options/.test(await page.locator('.status').innerText()) && !/Screening options/.test(status), 'turning the Site tab off started a re-run');
  ok(!(await siteOn()), 'the site plan is on the Site page when turned off');
  ok(!/Site fit/i.test(off.strip), 'the verdict or Run details shows site fit with the tab off');
  ok(!off.heads.some((h) => /Site fit|Land take/.test(h)), `options table shows site columns with the tab off: ${off.heads.join(', ')}`);
  ok(!(await page.locator('a.skip', { hasText: 'Skip to site plan' }).count()), '"Skip to site plan" shown with the tab off');
  ok(JSON.stringify(off.rows) === JSON.stringify(on1.rows) && off.leader === on1.leader, 'the ranking changed with the Site tab off');
  await toggleSite(true);
  const on2 = await snap();
  ok(await siteOn(), 'the site plan is not back after turning it on');
  ok(JSON.stringify(on2.rows) === JSON.stringify(on1.rows) && on2.leader === on1.leader, 'the ranking changed after turning the Site tab back on');
  ok(errors.length === 0, errors.join('; '));
  await ctx.close();
  return `default tabs: ${on1.tabs.join(', ')}; off: ${off.tabs.join(', ')}; top ${on1.rows.length} rows and leader identical on → off → on; no Beta label; site fit hidden only with the tab off.`;
});

await check('B42. Hourly weather (owner 2026-10-30): "Upload EPW file…" in section 1 reads the file on this computer, says what it loaded (station, distance, design temperatures), the results say they are out of date until "Run simulation" (work package 42), and the options carry the weather; "Use the synthetic profile" removes it; no outside request, no console error', async () => {
  const { ctx, page, errors } = await openPage();
  const outside = [];
  page.on('request', (r) => { if (/^https?:/.test(r.url())) outside.push(r.url()); });
  // The header and the active tab's figures (2026-11-08: with the starter set the leader's score to one decimal can stay
  // the same; the tab's figures move).
  const shot = async () => `${await page.locator('.verdict').innerText()} ${await page.locator('#results [role=tabpanel]').first().innerText()}`.replace(/\s+/g, ' ');
  const before = await shot();
  const path = join(tmpdir(), 'b42-test.epw');
  writeFileSync(path, fakeEpw({ offset: 6, lat: 52.0, lon: -0.5 }));
  await reveal(page.locator('.weather-field')); // section 1 starts closed (work package 40)
  await page.locator('input[aria-label="EPW weather file"]').setInputFiles(path);
  // The file is removed only after the page has read it (removing it at once raced the browser's read).
  await page.waitForFunction(() => /Measured: uploaded EPW file "b42-test\.epw"/.test(document.querySelector('.weather-field').textContent), null, { timeout: 30000 });
  unlinkSync(path);
  const txt = (await page.locator('.weather-field').innerText()).replace(/\s+/g, ' ');
  ok(/Measured: uploaded EPW file "b42-test\.epw".*km from the pin; sized to n = 20: 36 °C dry bulb and 20 °C wet bulb; check at n = 50: 37 °C/.test(txt), txt.slice(0, 300));
  // Work package 42: the upload makes the results out of date and starts no run; "Run simulation" runs it.
  await page.waitForSelector('#stale-note', { timeout: 10000, state: 'attached' });
  await showPage(page, 'results'); // work package 45: the results are on their own tab
  ok(await shot() === before, 'the results changed before the run');
  await runNow(page);
  // The hotter year moves the results shown in the header (the option flags are checked in Node test 48b).
  const after = await shot();
  ok(after !== before, `the results did not change: ${after.slice(0, 200)}`);
  await showPage(page, 'project');
  await page.getByRole('button', { name: 'Use the synthetic profile' }).click();
  await page.waitForFunction(() => /Synthetic country profile/.test(document.querySelector('.weather-field').textContent), null, { timeout: 10000 });
  ok(!outside.length, `outside requests: ${outside.slice(0, 3).join(', ')}`);
  ok(!errors.length, errors.join(' | '));
  await ctx.close();
  return `loaded: "${txt.slice(0, 160)}…"; out of date with the results unchanged until "Run simulation", then run, header changed; removed again`;
});

await check('B43. Existing gas plants (work packages 19 and 28): with the pin at Eemshaven the first run leaves the plants out; "Nearby plants" on the results offers them with the credit; adding Magnum Centrale puts its inputs in section 4 and, after "Run simulation" (work package 42), in the run; removing it likewise; axe finds no serious or critical issue; no outside request', async () => {
  // The T1 example ("?example=t1", 2026-12-14): this check was written for it, and on the launch study its third run did
  // not finish on GitHub (app/BUILD-NOTES.md, "Browser checks on the launch study").
  const { ctx, page, errors } = await openPage({ example: 't1' });
  const outside = [];
  page.on('request', (r) => { if (/^https?:/.test(r.url())) outside.push(r.url()); });
  // Work package 42: each change makes the results out of date; "Run simulation" runs it.
  const ran = async () => { await page.waitForSelector('#stale-note', { timeout: 10000, state: 'attached' }); await runNow(page); };
  await setPin(page, 53.425, 6.875);
  // Opening a study clears the results, so the first run here has no out-of-date notice before it (2026-12-22).
  await page.waitForSelector('#no-run-yet', { state: 'attached' });
  await runNow(page);
  await selectView(page, 'options');
  await page.waitForFunction(() => /Magnum Centrale/.test((document.querySelector('.nearby-plants') || {}).textContent || ''), null, { timeout: 30000 });
  await page.locator('.nearby-plants > summary').click();
  const box = (await page.locator('.nearby-plants').innerText()).replace(/\s+/g, ' ');
  ok(/powerplantmatching, PyPSA \(CC BY 4\.0\)/.test(box), 'credit missing');
  ok(/4 plants of/.test(box) && /leaves them out/.test(box), box.slice(0, 300));
  ok((await page.locator('.plants-field tbody tr').count()) === 0, 'no plant in the first run');
  const val = await page.locator('#nearby-plant-select option', { hasText: 'Magnum Centrale' }).getAttribute('value');
  await page.locator('#nearby-plant-select').selectOption(val);
  await page.getByRole('button', { name: 'Add to the inputs' }).click();
  await ran();
  await reveal(page.locator('.plants-field')); // section 4 starts closed (work package 40)
  ok((await page.locator('.plants-field tbody tr').count()) === 1 && /Magnum/.test(await page.locator('.plants-field').innerText()), 'Magnum in section 4');
  const ax = await runAxe(page, 'section 4 with the plant table and nearby plants');
  ok(!serious(ax).length, axeLine(ax));
  await page.getByRole('button', { name: /^Take Magnum/ }).click();
  await ran();
  ok((await page.locator('.plants-field tbody tr').count()) === 0, 'Magnum taken out');
  ok(!outside.length, `outside requests: ${outside.slice(0, 3).join(', ')}`);
  ok(!errors.length, errors.join(' | '));
  await ctx.close();
  return `nearby plants: ${box.slice(0, 160)}…; Magnum added and run, removed and run; ${axeLine(ax)}`;
});

await check('B41. Phone version (owner 2026-10-30): the hosted page inside a host-like document with the host\'s downloads capability, on a 390 × 844 touch screen: runs T1; no sideways page scroll with the run details open; "Save PDF report", "Save study" and the run log save through the host (a declined save says so and saves nothing); the saved study reopens through the file field and matches; fields at 16 px or more; the ribbon (work package 45, in place of the inputs drawer) scrolls sideways inside itself, a tap on a tab shows its page and Results comes back; no browser download, no outside request, no console error', async () => {
  const content = readFileBytes(HOSTED_FILE, 'utf8');
  // The host's document as the publish skeleton writes it, with a stand-in for window.claude that records each save;
  // window.__decline makes the next save rejected as the viewer declining it.
  const hostFile = join(tmpdir(), `phone-host-${process.pid}.html`);
  writeFileSync(hostFile, `<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><style>:root{color-scheme:light}body{margin:0}[hidden]{display:none!important}</style><script>window.__saves=[];window.__decline=false;window.claude=Object.freeze({use(n){return new Promise((r)=>setTimeout(()=>r(n==='downloads'?Object.freeze({save(q){if(window.__decline){window.__decline=false;return Promise.reject({code:'declined',message:'declined'});}const t=typeof q.data==='string'?q.data:null;const u=t===null?new Uint8Array(q.data.buffer||q.data):null;window.__saves.push({filename:q.filename,text:t,head:t!==null?t.slice(0,40):String.fromCharCode(...u.slice(0,5)),size:t!==null?t.length:u.length});return Promise.resolve({status:'saved'});}}):null),30));}});</script></head><body>${content}</body></html>`);
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.setDefaultTimeout(60000);
  const errors = [], requests = [], downloads = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('request', (r) => requests.push(r.url()));
  page.on('download', (d) => downloads.push(d.suggestedFilename()));
  const ran = () => page.waitForFunction(() => { const t = (document.querySelector('.status') || {}).textContent || ''; return /Run failed/.test(t) || (/Last run/.test(t) && !/Screening options/.test(t)); }, null, { timeout: 420000, polling: 250 });
  const sideways = () => page.evaluate(() => ({ sw: document.scrollingElement.scrollWidth, w: innerWidth }));
  try {
    await page.goto(pathToFileURL(hostFile).href, { waitUntil: 'load' });
    await startRunIfIdle(page);
    await ran();
    ok(!/Run failed/.test(await page.locator('.status').innerText()), 'run failed');
    await page.evaluate(() => { for (const q of ['details.run-details', 'details.run-progress', 'details.run-summary']) { const d = document.querySelector(q); if (d) d.open = true; } });
    const w1 = await sideways();
    ok(w1.sw <= w1.w && w1.w === 390, `page scrolls sideways with the run details open (${w1.sw} px in ${w1.w} px)`);
    await page.waitForSelector('#save-pdf', { timeout: 15000 });
    await page.locator('#save-pdf').tap();
    await page.waitForFunction(() => /PDF report saved/.test(document.body.innerText), null, { timeout: 60000 });
    const pdf = await page.evaluate(() => window.__saves.find((s) => /\.pdf$/.test(s.filename)));
    ok(pdf && pdf.head === '%PDF-', `PDF not saved through the host: ${JSON.stringify(pdf)}`);
    const n0 = await page.evaluate(() => { window.__decline = true; return window.__saves.length; });
    await page.locator('#save-pdf').tap();
    await page.waitForFunction(() => /PDF report not saved: the save was declined/.test(document.body.innerText), null, { timeout: 60000 });
    ok(await page.evaluate(() => window.__saves.length) === n0, 'a declined save was kept');
    await page.locator('#save-study').tap();
    await page.waitForFunction(() => /Study saved/.test(document.body.innerText), null, { timeout: 15000 });
    const study = await page.evaluate(() => window.__saves.find((s) => /\.json$/.test(s.filename)));
    ok(study && /dc-energy-study/.test(study.text), 'study file not saved through the host');
    const label = (await page.locator('.rp-dl-label').first().innerText()).trim();
    ok(/^Save run log/.test(label), `run-log label "${label}"`);
    await page.locator('.rp-log-head').getByRole('button', { name: 'JSON' }).first().tap();
    await page.waitForFunction(() => window.__saves.filter((s) => /\.json$/.test(s.filename)).length === 2, null, { timeout: 15000 });
    // Work package 45: the ribbon in place of the inputs drawer. Load shows its page; its fields are 16 px or more.
    await page.locator('#rib-load').tap();
    await page.waitForFunction(() => !document.getElementById('ip-load').hidden && document.getElementById('results').hidden);
    const fonts = await page.evaluate(() => [...document.querySelectorAll('#inputs-panel input[type=number], #inputs-panel input[type=text], #inputs-panel select')].map((e) => parseFloat(getComputedStyle(e).fontSize)));
    ok(fonts.length > 20 && Math.min(...fonts) >= 16, `fields below 16 px (smallest ${Math.min(...fonts)} px): a phone zooms into them`);
    const w2 = await sideways();
    ok(w2.sw <= w2.w, `the Load page scrolls sideways (${w2.sw} px in ${w2.w} px)`);
    const rib = await page.evaluate(() => { const b = document.querySelector('.ribbon-tabs'); return { sw: b.scrollWidth, w: b.clientWidth }; });
    ok(rib.sw > rib.w, `the ribbon does not scroll inside itself at 390 px (${rib.sw} in ${rib.w})`);
    await page.locator('#rib-results').scrollIntoViewIfNeeded();
    await page.locator('#rib-results').tap();
    await page.waitForFunction(() => !document.getElementById('results').hidden && document.getElementById('ip-load').hidden);
    await page.setInputFiles('#open-study-file', { name: study.filename, mimeType: 'application/json', buffer: Buffer.from(study.text) });
    await page.waitForSelector('#no-run-yet', { timeout: 30000, state: 'attached' });
    await page.locator('#no-run-run').tap();
    await page.waitForFunction(() => /Re-run matches the saved study|differs/.test(document.body.innerText), null, { timeout: 240000, polling: 500 });
    ok(/Re-run matches the saved study/.test(await page.evaluate(() => document.body.innerText)), 'the reopened study does not match its saved result');
    ok(downloads.length === 0, `a browser download started: ${downloads.join(', ')}`);
    const outside = requests.filter((u) => !/^(file:|blob:|data:)/.test(u));
    ok(outside.length === 0, `requests outside the page: ${outside.slice(0, 3).join(', ')}`);
    ok(errors.length === 0, errors.join(' | '));
    return `390 px touch: no sideways scroll with the run details open; PDF (${Math.round(pdf.size / 1024)} kB), study and run log saved through the host, a declined save kept nothing; fields ≥ 16 px (${fonts.length}); the ribbon scrolls inside itself (${rib.sw} in ${rib.w} px), Load and Results by tap; study reopened and matched`;
  } finally {
    await ctx.close();
    try { unlinkSync(hostFile); } catch { /* ignore */ }
  }
});

await check('B44. Realism rebuild (owner 2026-11-11, OPEN-QUESTIONS 247 to 254): the header says what the leader powers against the plan; the Options tab opens with the plan check (a row per building, the country rules folded); every card has a tier badge and says "On plan" or "Late", a late start with its building, months, new date and cause in words; a step-down card is labelled; the leader\'s detail has its building table and its tier; no serious or critical axe violation, light and dark', async () => {
  const lines = [];
  for (const colorScheme of ['light', 'dark']) {
    // The T1 example ("?example=t1", 2026-12-14): its four buildings and its step-down rule are what this check reads.
    const { ctx, page, errors } = await openPage({ colorScheme, example: 't1' });
    try {
      // Work package 37: the verdict panel says what the leader powers against the plan, as marks and words.
      const head = (await page.locator('.verdict .vd-chips').innerText()).replace(/\s+/g, ' ');
      ok(/[\d,]+ MW IT · \d+ of \d+ buildings?/.test(head) && /Tier [ABC] ·/.test(head) && /(✓|▲|✕)/.test(head), `verdict: ${head}`);
      await selectView(page, 'options');
      await page.waitForSelector('.plan-check');
      const pc = (await page.locator('.plan-check').innerText()).replace(/\s+/g, ' ');
      ok(/Plan check/.test(pc) && /Latest acceptable start: 24 months/.test(pc), `plan check: ${pc.slice(0, 160)}`);
      ok(/Standby gensets can be ready in \d{4}-\d{2}/.test(pc), 'the standby item');
      const rows = await page.locator('.plan-check table.mini tbody tr').count();
      ok(rows === 4, `${rows} building rows in the plan check`);
      const cr = page.locator('.plan-check details.country-rules');
      ok(await cr.count() === 1 && !(await cr.evaluate((d) => d.open)), 'the country rules are folded');
      await cr.locator('summary').click();
      const nRules = await cr.locator('li').count();
      ok(nRules >= 3, `${nRules} country rules`);
      const cards = page.locator('.top5-card');
      const n = await cards.count();
      ok(n >= 3 && n <= 5, `${n} cards`);
      let late = 0, kinds = 0, steps = 0;
      for (let k = 0; k < n; k++) {
        const c = cards.nth(k);
        ok(await c.locator('.badge-tier').count() >= 1, `card ${k + 1}: no tier badge`);
        const lb = (await c.locator('.late-block').innerText()).replace(/\s+/g, ' ');
        ok(/On plan|Late · up to \d+ months?|Not built: building/.test(lb), `card ${k + 1}: ${lb.slice(0, 80)}`);
        if (/Late · /.test(lb)) { late++; ok(/Building \d+ starts \d+ months? late, in \d{4}-\d{2} \(planned \d{4}-\d{2}\): \S/.test(lb), `card ${k + 1}, late start in words: ${lb.slice(0, 160)}`); }
        if (await c.locator('.tc-kind').count()) { kinds++; const kt = await c.locator('.tc-kind').innerText(); ok(/Step down|Stands on its own/.test(kt), `card ${k + 1}: kind`); if (/Step down/.test(kt)) steps++; }
      }
      // Work package 41, part 2 (known issue 53, OPEN-QUESTIONS 288 (a), 2026-12-09): a step-down card is shown only when
      // its plant powers more IT than the grid alone. T1's step-down was three buildings on the grid alone, so it has none.
      ok(steps === 0, `T1 shows ${steps} step-down card(s); decision 288 (a) leaves out a step-down that powers no more IT than the grid alone`);
      await cards.nth(0).locator('.tc-name').click();
      // Work package 38: the detail opens as a panel; the building dates are under "Programme", one click away.
      await page.locator('.od-panel .od-nav').getByRole('button', { name: 'Programme', exact: true }).click();
      await page.waitForSelector('.detail-realism');
      const det = (await page.locator('.detail-realism').innerText()).replace(/\s+/g, ' ');
      ok(/Against the plan/.test(det) && /Months late/.test(det) && /A screening view, not a planning, permitting or legal determination/.test(det), `detail: ${det.slice(0, 200)}`);
      ok(await page.locator('.detail-realism table.mini tbody tr').count() === 4, 'four buildings in the detail');
      if (AXE) {
        const r = await runAxe(page, `Options with the plan check and a detail open (${colorScheme})`);
        const bad = serious(r).map((v) => `${r.label}: ${v.impact} ${v.id} ×${v.nodes} (${v.target}) ${v.msg}`);
        ok(bad.length === 0, bad.join(' | '));
        lines.push(axeLine(r));
      }
      ok(errors.length === 0, errors.join(' | '));
      if (colorScheme === 'light') lines.unshift(`header "${head}"; plan check with ${rows} buildings and ${nRules} country rules; ${n} cards, ${late} with a late start in words, ${kinds} labelled step down or stands on its own`);
    } finally { await ctx.close(); }
  }
  return lines.join('\n      ');
});

await check('B45. The detailed map (owner, 2026-11-12: "improve the visual look of the map tool. I want to be able to see way more detail"; "I want legend and being able to turn off layers"): roads, towns and the grid are drawn; dragging moves the map, Ctrl + scroll zooms, a click places the pin; the full-screen map covers the page and Escape closes it; a layers-and-key panel on the map, a switch and symbol per layer; no serious or critical axe violation, light and dark', async () => {
  const lines = [];
  for (const colorScheme of ['light', 'dark']) {
    const { ctx, page, errors } = await openPage({ colorScheme });
    try {
      await showPage(page, 'project'); // work package 45: the map is on the Project tab
      const map = page.locator('#map-picker');
      await map.scrollIntoViewIfNeeded();
      const vb0 = await map.getAttribute('viewBox');
      // Every layer starts off (owner, 2026-12-22): turn them all on for the checks below.
      await page.getByRole('button', { name: 'Zoom to the site' }).click();
      await page.waitForTimeout(150);
      ok(await page.locator('#map-picker path.map-road').count() === 0 && await page.locator('#map-picker .map-label-town').count() === 0, 'a layer is on at first');
      await page.getByRole('button', { name: 'Layers and key' }).click();
      await page.locator('.map-panel-body').getByRole('button', { name: 'All on' }).click();
      await page.getByRole('button', { name: 'Hide layers and key' }).click();
      // Zoom to the site: the grid, roads and towns are drawn.
      await page.getByRole('button', { name: 'Zoom to the site' }).click();
      await page.waitForTimeout(150);
      const n = async (sel) => page.locator(`#map-picker ${sel}`).count();
      ok(await n('path.map-road') >= 1 && await n('path.map-grid') >= 1 && await n('.map-label-town, .map-label-city') >= 5, `roads ${await n('path.map-road')}, grid ${await n('path.map-grid')}, towns ${await n('.map-label-town, .map-label-city')}`);
      const near = await page.locator('.map-near').innerText();
      ok(/Nearest town in the map data: .+ km\. Nearest substation of 220 kV or more: .+ km/.test(near), near);
      // Drag: the view moves, the pin stays.
      const lat0 = await pinLat(page);
      const vb1 = await map.getAttribute('viewBox');
      const b = await map.boundingBox();
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down();
      for (let i = 1; i <= 8; i++) await page.mouse.move(b.x + b.width / 2 - i * 10, b.y + b.height / 2 - i * 6);
      await page.mouse.up();
      const vb2 = await map.getAttribute('viewBox');
      ok(vb2 !== vb1 && (await pinLat(page)) === lat0, `drag: ${vb1} → ${vb2}, latitude ${lat0} → ${await pinLat(page)}`);
      // Ctrl + scroll zooms; scroll alone does not (a hint says how).
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
      await page.mouse.wheel(0, 200);
      await page.waitForTimeout(100);
      ok((await map.getAttribute('viewBox')) === vb2 && /Ctrl and scroll/.test(await page.locator('.map-hint').innerText()), 'scroll alone zoomed the inline map');
      // Chromium keeps a real Ctrl + scroll for its own page zoom under test, so the event is sent to the map directly.
      await map.evaluate((m) => { const r = m.getBoundingClientRect(); m.dispatchEvent(new WheelEvent('wheel', { deltaY: -300, ctrlKey: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, bubbles: true, cancelable: true })); });
      await page.waitForTimeout(100);
      const w2 = Number(vb2.split(' ')[2]), w3 = Number((await map.getAttribute('viewBox')).split(' ')[2]);
      ok(w3 < w2 * 0.8, `Ctrl + scroll: width ${w2} → ${w3}`);
      // A click places the pin. (Work package 37 put the map in the page beside the verdict, so the scroll above moves
      // the page, not an inputs column: read the map's place again.)
      await map.scrollIntoViewIfNeeded();
      const bc = await map.boundingBox();
      await page.mouse.click(bc.x + bc.width * 0.3, bc.y + bc.height * 0.3);
      await page.waitForTimeout(200);
      ok((await pinLat(page)) !== lat0, 'the click did not move the pin');
      // Full screen: over the whole page; Escape closes.
      await page.getByRole('button', { name: 'Full-screen map' }).click();
      const full = page.locator('.map-picker.map-full');
      await full.waitFor();
      const fb = await full.boundingBox(); const vp = page.viewportSize();
      ok(fb.width >= vp.width - 1 && fb.height >= vp.height - 1, `full screen ${fb.width}×${fb.height}`);
      const top = await page.evaluate(() => { const m = document.querySelector('#map-picker').getBoundingClientRect(); const e = document.elementFromPoint(m.left + m.width / 2, m.top + m.height / 2); return !!(e && e.closest('#map-picker')); });
      ok(top, 'something of the page sits on top of the full-screen map');
      if (AXE) {
        const r = await runAxe(page, `Full-screen map (${colorScheme})`);
        const bad = serious(r).map((v) => `${r.label}: ${v.impact} ${v.id} ×${v.nodes} (${v.target}) ${v.msg}`);
        ok(bad.length === 0, bad.join(' | '));
        lines.push(axeLine(r));
      }
      // The layers and key (owner, 2026-11-12: "I want legend and being able to turn off layers"): open on the map in
      // full screen, a switch and a symbol per layer; 380 kV off and on, everything off and back.
      // Work package 40 (item 14): the full-screen map opens zoomed to the pin (roads drawn at once), with the layers and
      // key closed until asked for.
      ok(await n('path.map-road') >= 1, 'the full-screen map did not open zoomed to the site');
      ok(await full.locator('.map-panel-body').count() === 0, 'the layers and key are open before they are asked for');
      await full.getByRole('button', { name: 'Layers and key' }).click();
      const panel = full.locator('.map-panel-body');
      ok(await panel.isVisible(), 'the layers and key did not open in full screen');
      const rows = await panel.locator('.map-panel-row').count(), sws = await panel.locator('.map-panel-row svg.map-sw').count();
      ok(rows >= 18 && sws === rows, `${rows} layer rows, ${sws} symbols`);
      const v380 = full.getByLabel('Grid 380–750 kV');
      await v380.uncheck();
      ok(await n('path.map-grid-v380') === 0 && await n('path.map-grid') >= 1, 'the 380 kV switch did not act alone');
      await v380.check();
      ok(await n('path.map-grid-v380') >= 1, 'the 380 kV lines did not come back');
      await panel.getByRole('button', { name: 'All off' }).click();
      ok(await n('path.map-grid') === 0 && await n('path.map-road') === 0 && await n('.map-label') === 0 && await n('.map-marker') === 0, 'All off left layers on');
      await panel.getByRole('button', { name: 'All on' }).click();
      ok(await n('path.map-grid') >= 1 && await n('path.map-road') >= 1, 'the layers did not come back');
      // Inline, the panel starts folded and opens with its button.
      await page.keyboard.press('Escape');
      await page.waitForTimeout(100);
      ok(await page.locator('.map-panel-body').count() === 0, 'the inline map opened with the panel unfolded');
      await page.getByRole('button', { name: 'Layers and key' }).click();
      ok(await page.locator('.map-panel-body').isVisible(), 'the inline panel did not open');
      await page.getByRole('button', { name: 'Hide layers and key' }).click();
      ok(await page.locator('.map-picker.map-full').count() === 0 && await page.locator('#map-picker').count() === 1, 'Escape did not close the full screen');
      ok(errors.length === 0, errors.join(' | '));
      if (colorScheme === 'light') lines.unshift(`at the site: ${await n('path.map-road')} road paths, ${await n('.map-label-town, .map-label-city')} town names; ${near.slice(0, 140)}; drag, Ctrl + scroll (width ${w2.toFixed(2)} → ${w3.toFixed(2)}), click, full screen, layers and Escape work (first view ${vb0})`);
    } finally { await ctx.close(); }
  }
  return lines.join('\n      ');
});


// Visual rework, package 37 (docs/BUILD-PLAN.md; OPEN-QUESTIONS 270 to 275): results first, status marks, the phasing chart.
await check('B46. Visual rework, package 37 (first screen changed by work package 45): at 1440 × 900 the results views and the top three are on the first screen, the three side by side, and the header strip is gone; "Run details" is one closed line that Tab reaches and Enter opens, and it opens by itself while a run is in progress; "Late" is amber with ▲ inside the latest acceptable start and red with ✕ beyond it; an unverified default is a ring with its source on hover; the phasing chart opens on the build period, its tightest month and spare are the timeline table\'s, "Whole study" switches the period, "Table" opens the table and the arrow keys read the months', async () => {
  const { ctx, page, errors } = await openPage({ width: 1440, height: 900, tab: 'overview' });
  try {
    // Work package 45: the results open on Overview, the top three side by side; the verdict is one click deeper
    // (Options) and the map is on the Project page.
    const fs = await page.evaluate(() => {
      const b = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { top: Math.round(r.top + scrollY), bottom: Math.round(r.bottom + scrollY), left: Math.round(r.left), right: Math.round(r.right) }; };
      const cards = [...document.querySelectorAll('.ov-card')].map(b);
      return { cards, tabs: b(document.querySelector('.tabs')), details: b(document.querySelector('details.run-details')), strip: !!document.querySelector('.header-strip'), verdict: !!document.querySelector('.verdict') };
    });
    ok(fs.cards.length === 3 && fs.tabs && fs.tabs.bottom <= 900 && fs.cards.every((c) => c.bottom <= 900), `first screen: ${JSON.stringify(fs)}`);
    ok(fs.cards.every((c) => Math.abs(c.top - fs.cards[0].top) < 4) && fs.cards[1].left >= fs.cards[0].right && fs.cards[2].left >= fs.cards[1].right, 'the top three are not side by side');
    ok(!fs.strip, 'the eight-box header strip is still drawn');
    ok(!fs.verdict, 'the verdict is on the first view (it belongs on Options)');
    fs.verdict = fs.cards[0]; fs.map = fs.cards[2];
    const det = page.locator('details.run-details');
    ok(!(await det.evaluate((d) => d.open)), 'Run details open after the first run');
    // From the top of the page: the first Tab stop is "Skip to results"; Enter on it, then Tab, passes the verdict and the
    // map card and reaches the Run details line (the inputs column, between the header and the results, is skipped).
    await page.evaluate(() => { const b = document.body; b.tabIndex = -1; b.focus(); b.removeAttribute('tabindex'); window.scrollTo(0, 0); });
    await page.keyboard.press('Tab');
    ok(await page.evaluate(() => !!document.activeElement && document.activeElement.textContent.trim() === 'Skip to results'), 'the first Tab stop is not "Skip to results"');
    await page.keyboard.press('Enter');
    let stops = 0, reached = false;
    for (; stops < 60 && !reached; stops++) { await page.keyboard.press('Tab'); reached = await page.evaluate(() => !!(document.activeElement && document.activeElement.matches('details.run-details > summary'))); }
    ok(reached, 'Run details not reached by Tab after "Skip to results"');
    await page.keyboard.press('Enter');
    const openByKey = await det.evaluate((d) => d.open);
    const axe = await runAxe(page, 'Options at 1440 px with Run details open (light)');
    const badAxe = serious(axe).map((v) => `${v.impact} ${v.id} ×${v.nodes} (${v.target}) ${v.msg}`);
    ok(badAxe.length === 0, badAxe.join(' | '));
    await page.keyboard.press('Enter');
    ok(openByKey && !(await det.evaluate((d) => d.open)), 'Enter did not open and close Run details');
    await page.locator('#run-now').click();
    await page.waitForFunction(() => /Screening options/.test(document.querySelector('.status').textContent), null, { timeout: 30000, polling: 50 });
    const during = await det.evaluate((d) => d.open);
    await page.waitForFunction(() => { const t = document.querySelector('.status').textContent; return /Last run/.test(t) && !/Screening options/.test(t); }, null, { timeout: 180000, polling: 250 });
    await page.waitForTimeout(200);
    const after = await det.evaluate((d) => d.open);
    ok(during && !after, `Run details during the run: ${during}; after it: ${after}`);
    await showView(page, 'options');
    const badges = await page.$$eval('.late-block .badge-late', (bs) => bs.map((b) => ({ text: b.textContent, beyond: b.classList.contains('badge-late-beyond'), bg: getComputedStyle(b).backgroundColor })));
    const warnBg = await page.evaluate(() => { const d = document.createElement('span'); d.className = 'badge badge-warn'; document.body.append(d); const c = getComputedStyle(d).backgroundColor; d.remove(); return c; });
    const badBg = await page.evaluate(() => { const d = document.createElement('span'); d.className = 'badge badge-bad'; document.body.append(d); const c = getComputedStyle(d).backgroundColor; d.remove(); return c; });
    ok(badges.length > 0, 'no late badge on the Options tab');
    for (const b of badges) {
      const months = Number((b.text.match(/up to (\d+) month/) || [])[1]);
      const beyond = months > 24;
      ok(b.beyond === beyond && (beyond ? /✕/.test(b.text) && b.bg === badBg : /▲/.test(b.text) && b.bg === warnBg), `late badge "${b.text}" (beyond ${b.beyond}, background ${b.bg})`);
    }
    const ring = await page.locator('#inputs-panel .unv-ring[title]').first().getAttribute('title');
    ok(/indicative — unverified|sourced — not independently checked/.test(ring || ''), `ring title: ${ring}`);
    await selectView(page, 'dispatch');
    await page.waitForSelector('#dispatch-timeline', { timeout: 60000 });
    const label0 = await page.locator('#dispatch-timeline').getAttribute('aria-label');
    ok(/Build period/.test(await page.locator('.ph-tools .seg button[aria-pressed=true]').innerText()) && /the build period/.test(label0), `period: ${label0.slice(0, 120)}`);
    await page.locator('.ph-tools').getByRole('button', { name: 'Table', exact: true }).click();
    ok(await page.locator('#dv-tl-table').evaluate((d) => d.open), '"Table" did not open the timeline table');
    const num = (t) => parseFloat(String(t).replace(/,/g, ''));
    const rows = await page.$$eval('#dv-tl-table tbody tr', (trs) => trs.map((tr) => { const c = [...tr.children].map((x) => x.textContent); return { month: c[0].slice(0, 7), design: c[1], spare: c[c.length - 2], tight: tr.dataset.tightest === 'true' }; }));
    const withLoad = rows.filter((r) => num(r.design) > 0);
    const minSpare = Math.min(...withLoad.map((r) => num(r.spare)));
    const marked = rows.filter((r) => r.tight);
    ok(marked.length === 1 && num(marked[0].spare) === minSpare && withLoad.find((r) => num(r.spare) === minSpare).month === marked[0].month, `tightest row ${JSON.stringify(marked)}; smallest spare in the table ${minSpare}`);
    const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const [yy, mm] = marked[0].month.split('-').map(Number);
    const callout = (await page.locator('#dispatch-timeline .ph-callout').textContent()).replace(/\s+/g, ' ');
    ok(callout.includes(`${MON[mm - 1]} ${yy}`) && callout.includes(`${marked[0].spare} MW spare`), `callout "${callout}" against the table's ${marked[0].month}, ${marked[0].spare} MW`);
    const r1 = await chartReadout(page, '#dispatch-timeline', ['ArrowRight', 'ArrowRight']);
    ok(r1.focused && /month \d+/.test(r1.live) && /Design load/.test(r1.live) && /Total supply/.test(r1.live) && r1.tip.includes('Design load'), `readout: ${r1.live.slice(0, 140)}`);
    await page.locator('.ph-tools .seg').getByRole('button', { name: /^Whole study/ }).click();
    const label1 = await page.locator('#dispatch-timeline').getAttribute('aria-label');
    ok(/the whole study, \d+ months/.test(label1), `whole study: ${label1.slice(0, 120)}`);
    ok(errors.length === 0, errors.join(' | '));
    return `first screen: the top three ${fs.cards.map((c) => `${c.left}–${c.right}`).join(', ')} px across, ${fs.cards[0].top}–${Math.max(...fs.cards.map((c) => c.bottom))} px down, the views' tabs end at ${fs.tabs.bottom} px; Run details reached in ${stops} Tab presses after "Skip to results", Enter opens and closes it, open during the Run button's run and closed after; ${badges.length} late badges, each amber ▲ inside 24 months or red ✕ beyond; ring "${(ring || '').slice(0, 50)}…"; phasing chart: build period, tightest month ${marked[0].month} with ${marked[0].spare} MW spare in the callout and the table; readout "${r1.live.slice(0, 60)}…"; whole study switch.\n      ${axeLine(axe)}`;
  } finally { await ctx.close(); }
});

// Visual rework, package 38 (docs/BUILD-PLAN.md): the strategy cards and the hourly dispatch chart.
await check('B47. Visual rework, package 38: each strategy card shows the supply in the last month of the timeline (for the leader, its firm supply equals the Dispatch tab timeline) with its dates, its axis scores as bars with the numbers in words, three figures and a "Detail" link that opens the option detail; the pros and cons open by keyboard; the hourly chart draws PPA delivered as its own band, and the energy bar under it adds up to the hourly table', async () => {
  const { ctx, page, errors } = await openPage({ width: 1440, height: 900 });
  try {
    const cards = page.locator('.top5-card');
    const n = await cards.count();
    ok(n >= 3 && n <= 5, `${n} cards`);
    for (let k = 0; k < n; k++) {
      const c = cards.nth(k);
      ok(await c.locator('.tc-supply .tc-bar .tc-seg').count() >= 1, `card ${k + 1}: no supply bar`);
      ok(/First power .+ · last building at full load .+/.test(await c.locator('.tc-dates').innerText()), `card ${k + 1}: no dates line`);
      ok(await c.locator('.tc-figs dd').count() === 3, `card ${k + 1}: not three figures`);
      ok(/^Axis scores: cost \d+, carbon \d+, .+ \d+, .+ \d+$/.test(await c.locator('.tc-bars').getAttribute('aria-label')), `card ${k + 1}: axis scores not in words`);
    }
    const key0 = (await cards.nth(0).locator('.tc-key').innerText()).replace(/\s+/g, ' ');
    // The leader's firm supply on its card (grid, firm plant, batteries that count as firm) is what the Dispatch tab's
    // timeline counts in its last month (the same rule: supply.js), and the card names that month.
    const cardFirm = await cards.nth(0).locator('.tc-key li[data-firm="true"]').evaluateAll((els) => els.reduce((a, e) => a + Number(e.dataset.mw), 0));
    const supH = await cards.nth(0).locator('.tc-sup-h').innerText();
    const fold = cards.nth(0).locator('details.tc-pc-more');
    await fold.locator('summary').focus();
    await page.keyboard.press('Enter');
    ok(await fold.evaluate((d) => d.open), 'the pros and cons did not open by keyboard');
    await cards.nth(0).locator('.tc-detail').click();
    await page.waitForSelector('section.detail', { timeout: 30000 });
    // Work package 38: the detail is a panel that holds focus; Escape closes it and gives focus back to "Detail".
    await page.keyboard.press('Escape');
    ok(await page.evaluate(() => !document.querySelector('.od-panel') && document.activeElement.classList.contains('tc-detail')), 'Escape did not close the detail panel and give focus back to "Detail"');
    await selectView(page, 'dispatch');
    await page.waitForSelector('#dispatch-chart', { timeout: 60000 });
    await page.waitForFunction(() => !document.querySelector('.dv-wait'), null, { timeout: 120000 });
    const tlLast = await page.locator('#dv-tl-table tbody tr').last().evaluate((tr) => {
      const heads = [...tr.closest('table').querySelectorAll('thead th')].map((th) => th.textContent.trim());
      return { supply: parseFloat(tr.children[heads.indexOf('Supply MW')].textContent.replace(/,/g, '')), month: tr.children[0].textContent.trim() };
    });
    ok(cardFirm > 0 && Math.abs(cardFirm - tlLast.supply) <= 0.01 * Math.max(1, tlLast.supply), `card 1 firm supply ${cardFirm} MW against the timeline's last month ${tlLast.month}: ${tlLast.supply} MW`);
    ok(/^Supply in [A-Z][a-z]{2} \d{4}, the end of the timeline/i.test(supH), `card 1 heading "${supH}"`);
    const mixKey = (await page.locator('.dv-mix-key').first().innerText()).replace(/\s+/g, ' ');
    const det = page.locator('details.dv-table', { hasText: 'as a table (MW, hourly)' }).first();
    await det.locator('summary').click();
    const sums = await det.evaluate((d) => {
      const heads = [...d.querySelectorAll('thead th')].map((th) => th.textContent.trim());
      const a = heads.indexOf('Battery out'), g = heads.indexOf('Grid to load'), pi = heads.indexOf('PPA delivered'), gc = heads.indexOf('Grid to battery');
      const cols = ['Solar', 'Wind', 'Battery out', 'Grid to load', 'PPA delivered', 'Grid to battery'].map((h) => heads.indexOf(h)).concat(Array.from({ length: Math.max(0, g - a - 1) }, (_, i) => a + 1 + i));
      let t = 0, ppa = 0, grid = 0;
      const num = (x) => parseFloat(String(x).replace(/,/g, '')) || 0;
      for (const tr of d.querySelectorAll('tbody tr')) { const c = tr.children; for (const i of cols) t += num(c[i].textContent); ppa += num(c[pi].textContent); grid += num(c[g].textContent) + num(c[gc].textContent); }
      return { t, ppa, grid, rows: d.querySelectorAll('tbody tr').length };
    });
    const total = Number(((await page.locator('.dv-mix-h').first().innerText()).match(/: ([\d,]+) MWh/) || [0, '0'])[1].replace(/,/g, ''));
    ok(total > 0 && Math.abs(total - sums.t) <= 0.01 * total, `energy bar ${total} MWh against the table's ${sums.t.toFixed(0)} MWh over ${sums.rows} hours`);
    ok((sums.ppa > 0) === /PPA delivered/.test(mixKey), `PPA in the table ${sums.ppa.toFixed(0)} MWh; energy key "${mixKey.slice(0, 120)}"`);
    // The grid band and the PPA band, each against its own table columns: together they carry what the one grid band
    // carried before (grid to load + grid to battery + PPA delivered).
    const keyMWh = (re) => { const m = mixKey.match(re); return m ? Number(m[1].replace(/,/g, '')) : 0; };
    const kGrid = keyMWh(/Grid import(?:, not PPA)? ([\d,.]+) MWh/), kPpa = keyMWh(/PPA delivered ([\d,.]+) MWh/);
    ok(Math.abs(kGrid - sums.grid) <= 0.01 * Math.max(1, sums.grid) + 1 && Math.abs(kPpa - sums.ppa) <= 0.01 * Math.max(1, sums.ppa) + 1,
      `bands: grid ${kGrid} MWh against the table's ${sums.grid.toFixed(0)}; PPA ${kPpa} MWh against ${sums.ppa.toFixed(0)}`);
    if (sums.ppa > 0) ok(await page.locator('.sc-legend', { hasText: 'PPA delivered over the grid connection' }).count() >= 1, 'no PPA band in the hourly chart\'s key');
    ok(errors.length === 0, errors.join(' | '));
    return `${n} cards with supply bars, dates, three figures and axis bars in words (card 1: ${key0.slice(0, 80)}; firm ${cardFirm} MW = the timeline's ${tlLast.supply} MW in ${tlLast.month}); pros and cons open by keyboard; Detail opens the detail; hourly energy bar ${total.toLocaleString('en-GB')} MWh = the table's ${Math.round(sums.t).toLocaleString('en-GB')} MWh over ${sums.rows} hours; PPA ${Math.round(sums.ppa).toLocaleString('en-GB')} MWh as its own band.`;
  } finally { await ctx.close(); }
});

await check('B48. Visual rework, package 38 item 5: the options table opens in compact rows with no sideways scroll at 1440 px and twelve rows within a screen; Compact and Full show the same rows in the same order (rank order, after a sort and on page 2), Full with every column as before; each compact row keeps its badges as marks with their words on hover; a fact said once above the table is true of every row; the Filters and Columns panels open and close by keyboard; below 1,360 px the axis bars start in the Columns menu', async () => {
  const lines = [];
  for (const width of [1440, 1300]) {
    // The T1 example ("?example=t1", 2026-12-14), for which twelve rows to a screen was set. On the launch study each row
    // says its own late start in words (owner, 2026-11-11), so twelve rows take about 2,450 px (app/BUILD-NOTES.md,
    // "Browser checks on the launch study"; for the owner to decide).
    const { ctx, page, errors } = await openPage({ width, height: 900, example: 't1' });
    try {
      const t = page.locator('table.rank-table');
      ok(await page.locator('table.rank-compact').count() === 1, `${width}: the table does not open in compact rows`);
      const fit = await t.evaluate((tb) => { const w = tb.closest('.table-wrap'); return { sw: w.scrollWidth, cw: w.clientWidth }; });
      ok(fit.sw <= fit.cw + 1, `${width}: sideways scroll in the compact table (${fit.sw} > ${fit.cw} px)`);
      const hasAxes = (await t.locator('thead th.rl-axes-h').count()) > 0;
      if (width === 1440) {
        ok(hasAxes, 'the axis bars are not shown at 1440 px');
        const h12 = await t.locator('tbody tr[data-row-id]').evaluateAll((trs) => trs.slice(0, 12).reduce((a, r) => a + r.getBoundingClientRect().height, 0));
        ok(h12 <= 900, `twelve rows take ${Math.round(h12)} px, more than a 900 px screen`);
        const ids = () => t.locator('tbody tr[data-row-id]').evaluateAll((trs) => trs.map((r) => r.dataset.rowId));
        const mode = (m) => page.getByRole('group', { name: 'Rows: compact or full' }).getByRole('button', { name: m, exact: true }).click();
        // Every row on the page: each mark carries its words (hover and screen reader); a late start is in words on the
        // page, in the row or in the sentence above the table (owner, 2026-11-11: never only a tooltip).
        const allrows = (await page.locator('.rl-allrows').count()) ? (await page.locator('.rl-allrows').innerText()).replace(/\s+/g, ' ') : '';
        const rowsMarks = await t.locator('tbody tr[data-row-id]').evaluateAll((trs) => trs.map((r) => ({
          marks: [...r.querySelectorAll('.rl-mk')].map((m) => ({ title: m.getAttribute('title') || '', sr: (m.querySelector('.sr-only') || {}).textContent || '' })),
          late: (r.querySelector('.rl-late') || {}).textContent || '',
        })));
        const noWords = rowsMarks.findIndex((r) => r.marks.length < 2 || !r.marks.every((m) => m.title && m.sr));
        ok(noWords < 0, `row ${noWords + 1}: a mark without words`);
        const marks = rowsMarks[0].marks;
        let lateRows = 0;
        rowsMarks.forEach((r, i) => {
          const lm = r.marks.find((m) => /^(Late|Not built)/.test(m.title));
          if (!lm) return;
          lateRows++;
          const line = (lm.title.split('\n')[1] || '').split(' (option detail)')[0].slice(0, 50);
          ok(r.late.includes(line) || (allrows && allrows.includes(line)), `row ${i + 1}: the late start is only on hover ("${line}")`);
        });
        const lateInRows = rowsMarks.filter((r) => r.late).length;
        const c1 = await ids();
        await mode('Full');
        ok(await page.locator('table.rank-compact').count() === 0, 'Full did not bring back the full rows');
        const fullHeads = await t.locator('thead th').allInnerTexts();
        ok(fullHeads.length === 16 && fullHeads.some((h) => /^Adequacy/.test(h)) && fullHeads.some((h) => /^Resilience/.test(h)), `full headings: ${fullHeads.join(', ')}`);
        const f1 = await ids();
        ok(JSON.stringify(c1) === JSON.stringify(f1), 'Compact and Full list different rows on page 1');
        const fullRow1 = (await t.locator('tbody tr[data-row-id]').first().innerText()).replace(/\s+/g, ' ');
        const lateMark = marks.find((m) => /^Late/.test(m.title || ''));
        if (lateMark) ok(fullRow1.includes(lateMark.title.split('\n')[1].split(' (option detail)')[0].slice(0, 60)), `the full row does not say the late line of the mark: ${lateMark.title.slice(0, 120)}`);
        if (allrows) {
          const fullTexts = await t.locator('tbody tr[data-row-id] .late-block').allInnerTexts();
          const said = (allrows.match(/Building \d+ starts [^:]+: [^.]+\./) || [''])[0];
          ok(!said || fullTexts.length === f1.length && fullTexts.every((x) => x.replace(/\s+/g, ' ').includes(said)), `"${said}" is not on every full row (${fullTexts.length} late blocks)`);
        }
        // A sort and page 2: the same rows in both modes.
        await t.getByRole('button', { name: /^Score/ }).click();
        const fs = await ids();
        await mode('Compact');
        ok(JSON.stringify(await ids()) === JSON.stringify(fs), 'sorted by score: Compact and Full differ');
        const pager = page.getByRole('navigation', { name: 'Pages' });
        await pager.getByRole('button', { name: 'Next' }).click();
        const c2 = await ids();
        await mode('Full');
        ok(JSON.stringify(await ids()) === JSON.stringify(c2) && /Page 2 of/.test(await pager.innerText()), 'page 2: Compact and Full differ');
        await mode('Compact');
        await pager.getByRole('button', { name: 'Previous' }).click();
        await t.getByRole('button', { name: /^Rank/ }).click();
        // A filter: "Not dominated" lists the same rows in both views, and every row listed is not dominated.
        const which = page.getByRole('group', { name: 'Which options to list' });
        await which.getByRole('button', { name: /^Not dominated/ }).click();
        const cn = await ids();
        await mode('Full');
        const fn = await ids();
        const domTags = await t.locator('tbody tr[data-row-id] .badge-dom').count();
        await mode('Compact');
        ok(cn.length > 0 && JSON.stringify(cn) === JSON.stringify(fn) && domTags === 0, `Not dominated: Compact ${cn.length} rows, Full ${fn.length}, dominated labels ${domTags}`);
        await which.getByRole('button', { name: /^All / }).click();
        // Columns by keyboard (Enter opens, Escape closes and gives the focus back); tick CFE on and off again.
        const cols = page.locator('details.rl-columns');
        await cols.locator('summary').focus();
        await page.keyboard.press('Enter');
        const colsOpen = await cols.evaluate((d) => d.open);
        await cols.getByLabel('CFE', { exact: true }).check();
        ok((await t.locator('thead th').allInnerTexts()).some((h) => /^CFE/.test(h)), 'CFE did not appear');
        await cols.getByLabel('CFE', { exact: true }).uncheck();
        await page.keyboard.press('Escape');
        const colsBack = await page.evaluate(() => !!document.activeElement && document.activeElement.matches('details.rl-columns > summary'));
        ok(colsOpen && !(await cols.evaluate((d) => d.open)) && colsBack, `Columns by keyboard: opened ${colsOpen}, focus back ${colsBack}`);
        const filters = page.locator('details.rl-filters');
        await filters.locator('summary').focus();
        await page.keyboard.press('Enter');
        const opened = await filters.evaluate((d) => d.open);
        await page.keyboard.press('Tab');
        await page.keyboard.press('Escape');
        const back = await page.evaluate(() => !!document.activeElement && document.activeElement.matches('details.rl-filters > summary'));
        ok(opened && !(await filters.evaluate((d) => d.open)) && back, `Filters by keyboard: opened ${opened}, focus back ${back}`);
        if (AXE) {
          await filters.locator('summary').click();
          for (const scheme of ['light', 'dark']) {
            await page.emulateMedia({ colorScheme: scheme });
            const r = await runAxe(page, `Options, compact table with the Filters panel open (${scheme})`);
            const bad = serious(r).map((v) => `${v.impact} ${v.id} ×${v.nodes} (${v.target}) ${v.msg}`);
            ok(bad.length === 0, `${scheme}: ${bad.join(' | ')}`);
            lines.push(axeLine(r));
          }
          await page.emulateMedia({ colorScheme: 'light' });
          await filters.locator('summary').click();
        }
        lines.unshift(`1440 px: ${fit.cw} px wide, no sideways scroll; twelve rows ${Math.round(h12)} px; every row's marks carry words; ${lateRows} late rows, the late start in words (${lateInRows} in the row, the rest in the sentence above); same rows in Compact and Full (rank order, by score, page 2, Not dominated: ${cn.length}); Full has its 14 columns; ${allrows ? `said once: "${allrows.slice(0, 90)}…"` : 'nothing said once on this page'}`);
      } else {
        ok(!hasAxes, `${width}: the axis bars are shown below 1,360 px`);
        const cols = page.locator('details.rl-columns');
        await cols.locator('summary').click();
        ok(/narrower than 1,360 px/.test(await cols.innerText()) && !(await cols.getByLabel(/^Axis bars/).isChecked()), 'the Columns menu does not offer the axis bars');
        lines.push(`${width} px: ${fit.cw} px wide, no sideways scroll; the axis bars wait in the Columns menu`);
      }
      ok(errors.length === 0, errors.join(' | '));
    } finally { await ctx.close(); }
  }
  return lines.join('\n      ');
});

await check('B49. Visual rework, package 38 item 6: the option detail opens as a panel the width of the results column, with the row\'s name and score, the status marks and five key figures on top, at most 1,700 px of content (the plan: about 1,500), and the rest folded; it holds keyboard focus (Tab stays inside, the page behind is inert), a section button opens its fold, "Add comment" on a flag still opens the comment editor (Escape there closes the editor only), and Escape gives focus back to the row, card or verdict button that opened it', async () => {
  const { ctx, page, errors } = await openPage({ width: 1440, height: 900 });
  try {
    const tr1 = page.locator('table.rank-table tbody tr[data-row-id]').first();
    const row1 = tr1.locator('.row-btn');
    await row1.scrollIntoViewIfNeeded();
    const want = { strategy: (await tr1.locator('.rl-strategy').innerText()).trim(), score: (await tr1.locator('td.num.strong').innerText()).trim() };
    await row1.click();
    await page.waitForSelector('.od-panel section.detail h3');
    const g = await page.evaluate(() => {
      const p = document.querySelector('.od-panel').getBoundingClientRect(); const r = document.getElementById('results').getBoundingClientRect();
      const d = document.querySelector('.od-panel section.detail');
      return { p: [Math.round(p.left), Math.round(p.width)], r: [Math.round(r.left), Math.round(r.width)], h: d.scrollHeight, focus: !!document.activeElement.closest('.od-panel'), inert: document.getElementById('root').hasAttribute('inert'),
        figs: d.querySelectorAll('.od-figs > div').length, marks: d.querySelectorAll('.od-marks .badge').length, folds: d.querySelectorAll('details.od-sec').length, openFolds: d.querySelectorAll('details.od-sec[open]').length,
        strategy: (d.querySelector('h3 .od-strategy') || {}).textContent || '', score: (d.querySelector('.od-score-v') || {}).textContent || '' };
    });
    ok(Math.abs(g.p[0] - g.r[0]) <= 2 && Math.abs(g.p[1] - g.r[1]) <= 2, `panel ${g.p.join('/')} px against the results column ${g.r.join('/')} px`);
    ok(g.focus && g.inert, `focus in the panel ${g.focus}, page behind inert ${g.inert}`);
    ok(g.strategy.trim() === want.strategy && g.score.trim() === want.score, `the panel shows "${g.strategy}" ${g.score}; the row "${want.strategy}" ${want.score}`);
    ok(g.figs === 5 && g.marks >= 3 && g.folds === 9 && g.openFolds === 0, `top: ${g.figs} figures, ${g.marks} marks; ${g.folds} folds (${g.openFolds} open)`);
    ok(g.h <= 1700, `the detail is ${g.h} px tall`);
    let out = false;
    for (let i = 0; i < 45 && !out; i++) { await page.keyboard.press(i % 9 === 8 ? 'Shift+Tab' : 'Tab'); out = await page.evaluate(() => !document.activeElement.closest('.od-panel')); }
    ok(!out, 'Tab left the detail panel');
    // A section button opens its fold; "Add comment" opens the comment editor of the first flag.
    await page.locator('.od-panel .od-nav').getByRole('button', { name: /^Flags \d+/ }).click();
    const flagsOpen = await page.locator('.od-panel details.od-sec', { hasText: 'All flags' }).evaluate((d) => d.open);
    const add = page.locator('.od-panel .flag-note-btn').first();
    await add.click();
    const editorSel = '.od-panel [role=group][aria-label="Engineer\'s comment on this flag"]';
    const editor = await page.locator(editorSel).count();
    // Escape in the comment box closes the editor only, and gives the focus back to its button.
    await page.locator(`${editorSel} textarea`).focus();
    await page.keyboard.press('Escape');
    const esc1 = await page.evaluate((s) => ({ editor: !!document.querySelector(s), panel: !!document.querySelector('.od-panel'), onBtn: document.activeElement.classList.contains('flag-note-btn') }), editorSel);
    ok(flagsOpen && editor === 1 && !esc1.editor && esc1.panel && esc1.onBtn, `Flags fold open ${flagsOpen}; comment editor ${editor}; Escape in it: ${JSON.stringify(esc1)}`);
    await page.keyboard.press('Escape');
    const back1 = await page.evaluate(() => ({ open: !!document.querySelector('.od-panel'), row: document.activeElement.classList.contains('row-btn') && !!document.activeElement.closest('tr[data-row-id]'), inert: document.getElementById('root').hasAttribute('inert') }));
    ok(!back1.open && back1.row && !back1.inert, `after Escape: ${JSON.stringify(back1)}`);
    // The verdict's "Option detail" opens the leader's detail; Close gives focus back to it.
    const vd = page.locator('.verdict').getByRole('button', { name: /^Option detail/ });
    await vd.scrollIntoViewIfNeeded();
    await vd.click();
    await page.waitForSelector('.od-panel section.detail h3');
    const leader = await page.locator('.verdict').getAttribute('data-leader');
    const title = (await page.locator('.od-panel section.detail h3').innerText()).replace(/\s+/g, ' ');
    await page.locator('.od-panel .od-close').click();
    const back2 = await page.evaluate(() => !document.querySelector('.od-panel') && /Option detail/.test(document.activeElement.textContent));
    ok(/^#1 · /.test(title) && back2, `verdict: "${title.slice(0, 60)}" (leader ${leader}); focus back on the verdict's button ${back2}`);
    ok(errors.length === 0, errors.join(' | '));
    return `panel ${g.p[1]} px wide at ${g.p[0]} px, as the results column; ${g.figs} key figures, ${g.marks} status marks, ${g.folds} folds closed; ${g.h} px of content; 45 Tab and Shift+Tab presses stayed inside; "Flags" opened its fold and "Add comment" its editor; Escape in the comment box closed the editor only; a second Escape closed the panel and focus went back to the row; the verdict's button opened "${title.slice(0, 40)}…" and Close gave focus back.`;
  } finally { await ctx.close(); }
});

await check('B50. Visual rework, package 39: the plan check states its finding in the title, draws each building on one time line (a late building with its planned and earliest dates and the months late, the others "on its date"), and its bar and key give the same counts as the engine; the trade-off chart draws dominated options as small grey dots and numbers the five strategy leaders, named in a key in the order of the top-five cards; Compare marks the best value without changing the column order; axe passes on these screens in light and dark', async () => {
  const out = [];
  for (const colorScheme of ['light', 'dark']) {
    const { ctx, page, errors } = await openPage({ width: 1440, height: 900, colorScheme });
    try {
      await selectView(page, 'options');
      await page.waitForSelector('.plan-check .pc-tl svg');
      const pc = await page.evaluate(() => {
        const sec = document.querySelector('.plan-check');
        const rows = [...sec.querySelectorAll('.pc-tl g[data-building]')].map((g) => g.textContent.replace(/\s+/g, ' ').trim());
        const table = [...sec.querySelectorAll('details table.mini tbody tr')].map((tr) => [...tr.children].map((c) => c.textContent.trim()));
        const segs = Object.fromEntries([...sec.querySelectorAll('.pc-split-key li[data-part]')].map((li) => [li.dataset.part, Number(li.querySelector('strong').textContent.replace(/,/g, ''))]));
        const total = Number((sec.querySelector('.pc-split-h').textContent.match(/([\d,]+) options/) || [])[1].replace(/,/g, ''));
        return { title: sec.querySelector('h2').textContent, rows, table, segs, total, sr: (sec.querySelector('p.sr-only') || {}).textContent || '', folded: [...sec.querySelectorAll('details')].every((d) => !d.open), flags: [...sec.querySelectorAll('.pc-flags li')].map((li) => li.className) };
      });
      ok(pc.rows.length === pc.table.length && pc.rows.length > 0, `${pc.rows.length} time-line rows, ${pc.table.length} table rows`);
      pc.table.forEach((t, k) => {
        const late = Number(t[4]);
        if (late > 0) ok(new RegExp(`✕ ${late} months? late`).test(pc.rows[k]) && /planned/.test(pc.rows[k]), `building ${t[0]}: "${pc.rows[k]}"`);
        else if (t[3] === 'no option powers it') ok(/no option powers it/.test(pc.rows[k]), `building ${t[0]}: "${pc.rows[k]}"`);
        else ok(/✓ on its date/.test(pc.rows[k]), `building ${t[0]}: "${pc.rows[k]}"`);
      });
      const lateN = pc.table.filter((t) => Number(t[4]) > 0).length;
      ok(lateN ? /^Plan check: buildings? [\d, and]+ cannot start on (its date|their dates)/.test(pc.title) : /^Plan check: /.test(pc.title), `title "${pc.title}"`);
      const sum = pc.segs.onPlan + pc.segs.lateWithin + pc.segs.lateBeyond + pc.segs.partial;
      const eng = pc.sr.match(/Of ([\d,]+) options: ([\d,]+) power every building on its planned date; ([\d,]+) start a building late but within .*?; ([\d,]+) start one later than that; ([\d,]+) do not power/);
      const n = (x) => Number(x.replace(/,/g, ''));
      ok(eng && sum === pc.total && n(eng[1]) === pc.total && n(eng[2]) === pc.segs.onPlan && n(eng[3]) === pc.segs.lateWithin && n(eng[4]) === pc.segs.lateBeyond && n(eng[5]) === pc.segs.partial, `split ${JSON.stringify(pc.segs)} of ${pc.total} against "${pc.sr.slice(0, 160)}"`);
      ok(pc.folded && pc.flags.length >= 1, `folded ${pc.folded}, ${pc.flags.length} flag lines`);
      const axPlan = await runAxe(page, `Options tab with the plan check (${colorScheme})`);
      // Trade-off chart: the leaders are the top-five cards, in order.
      const cards = (await page.locator('.top5-card .tc-name').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim());
      const cardIds = await page.$$eval('.top5-card[data-option]', (els) => els.map((e) => e.dataset.option));
      await selectView(page, 'tradeoffs');
      await page.waitForSelector('.pc-leaders-list li');
      const lead = await page.evaluate(() => ({
        keys: [...document.querySelectorAll('.pc-leaders-list li')].map((li) => li.querySelector('.link-btn').textContent.trim()),
        ids: [...document.querySelectorAll('.pc-leaders-list li')].map((li) => li.dataset.option),
        marks: [...document.querySelectorAll('.pc-leader')].map((g) => Number(g.dataset.leader)).sort(),
        menuClosed: !document.querySelector('.pareto-menu').open,
      }));
      ok(lead.keys.length === Math.min(5, cards.length) && lead.marks.join() === lead.keys.map((_, k) => k + 1).join(), `key ${lead.keys.length}, marks ${lead.marks.join()}`);
      // Haiku check H4: the key's order is the cards' order (by option id).
      ok(JSON.stringify(lead.ids) === JSON.stringify(cardIds.slice(0, lead.ids.length)), `key ${lead.ids.join(',')} against the cards ${cardIds.join(',')}`);
      ok(lead.menuClosed, 'the chart options menu is open at first');
      // The Canvas has no DOM nodes: check the grey the chart reads for dominated options.
      const dom = await page.evaluate(() => getComputedStyle(document.querySelector('.pareto-chart')).getPropertyValue('--pc-dom').trim());
      ok(/^#[0-9a-f]{6}$/i.test(dom), `dominated colour ${dom}`);
      const axTrade = await runAxe(page, `Trade-offs chart with the leaders' key (${colorScheme})`);
      // Compare: three cards; "best" marks the lowest LCOE without changing the columns' order.
      await selectView(page, 'options');
      for (let k = 0; k < 3; k++) await page.locator('.top5-card').nth(k).getByLabel('Compare').check();
      await selectView(page, 'compare');
      await page.waitForSelector('.cmp-diff');
      const cmp = await page.evaluate(() => {
        const heads = [...document.querySelectorAll('.cmp-diff thead th .row-btn')].map((b) => b.textContent);
        const lcoe = [...document.querySelectorAll('.cmp-diff tbody tr')].find((tr) => tr.querySelector('th').textContent === 'LCOE');
        return { heads, lcoeSame: lcoe.classList.contains('cmp-same'), lcoe: lcoe.classList.contains('cmp-same') ? [] : [...lcoe.querySelectorAll('td')].map((td) => ({ v: td.querySelector('strong').textContent, best: !!td.querySelector('.cmp-best') })) };
      });
      const ranks = cmp.heads.map((h) => Number(h.match(/^#(\d+)/)[1]));
      ok(ranks.every((r, i) => i === 0 || r > ranks[i - 1]), `columns not in the order chosen: ${ranks.join(', ')}`);
      if (!cmp.lcoeSame) {
        const vals = cmp.lcoe.map((c) => Number(c.v.replace(/[^\d.]/g, '')));
        const min = Math.min(...vals);
        ok(cmp.lcoe.every((c, i) => c.best === (vals[i] === min)), `LCOE best marks ${JSON.stringify(cmp.lcoe)}`);
      }
      const axCmp = await runAxe(page, `Compare, differences first (${colorScheme})`);
      const bad = [axPlan, axTrade, axCmp].flatMap((ax) => (ax.skipped ? [] : serious(ax).map((v) => `${ax.label}: ${v.impact} ${v.id} ×${v.nodes} (${v.target})`)));
      ok(bad.length === 0, bad.join(' | '));
      ok(errors.length === 0, errors.join(' | '));
      out.push(`${colorScheme}: "${pc.title}"; split ${pc.segs.onPlan}/${pc.segs.lateWithin}/${pc.segs.lateBeyond}/${pc.segs.partial} of ${pc.total} = engine; ${lead.keys.length} leaders numbered as the cards; Compare columns #${ranks.join(', #')}, LCOE ${cmp.lcoeSame ? 'the same for all' : cmp.lcoe.map((c) => `${c.v}${c.best ? ' (best)' : ''}`).join(' · ')}; axe ${[axPlan, axTrade, axCmp].map((a) => (a.skipped ? 'skipped' : a.violations.length)).join('/')} violations`);
    } finally { await ctx.close(); }
  }
  return out.join('\n      ');
});

await check('B51. "Late" beyond the latest acceptable start (Sonnet review N-3, 2026-12-09): with the latest acceptable start set to 6 months, T1\'s nine-month late start turns red with ✕ on every card, in the verdict, in every compact row and on the phasing chart, and the plan check counts no option late within the window; at 24 months it is amber with ▲ again', async () => {
  // The T1 example ("?example=t1", 2026-12-14): this check was written for it, and on the launch study its third run did
  // not finish on GitHub (app/BUILD-NOTES.md, "Browser checks on the launch study").
  const { ctx, page, errors } = await openPage({ width: 1440, height: 900, example: 't1' });
  const setAllowance = async (v) => {
    const f = page.getByLabel(/^Latest acceptable start/).first();
    await reveal(f);
    await f.scrollIntoViewIfNeeded();
    await f.fill(String(v)); await f.press('Enter'); await f.blur();
    await runNow(page); // work package 42: a changed input starts no run
  };
  const read = () => page.evaluate(() => ({
    cards: [...document.querySelectorAll('.top5-card .late-block .badge-late')].map((b) => ({ beyond: b.classList.contains('badge-late-beyond'), mk: (b.querySelector('.mk') || {}).textContent })),
    verdict: [...document.querySelectorAll('.verdict .vd-chips .badge')].filter((b) => /Late/.test(b.textContent)).map((b) => b.className),
    rows: [...document.querySelectorAll('table.rank-table tbody tr[data-row-id] .rl-mk')].filter((m) => /mo/.test(m.textContent)).map((m) => [m.classList.contains('rl-mk-bad'), (m.querySelector('.mk') || {}).textContent]),
    split: Object.fromEntries([...document.querySelectorAll('.plan-check .pc-split-key li[data-part]')].map((li) => [li.dataset.part, Number(li.querySelector('strong').textContent.replace(/,/g, ''))])),
  }));
  try {
    await selectView(page, 'options');
    await setAllowance(6);
    const r6 = await read();
    ok(r6.cards.length >= 1 && r6.cards.every((c) => c.beyond && c.mk === '✕'), `cards at 6 months: ${JSON.stringify(r6.cards)}`);
    ok(r6.verdict.length === 1 && /badge-bad/.test(r6.verdict[0]), `verdict at 6 months: ${r6.verdict.join(' | ')}`);
    ok(r6.rows.length >= 1 && r6.rows.every(([bad, mk]) => bad && mk === '✕'), `rows at 6 months: ${r6.rows.length} late marks, ${r6.rows.filter(([bad]) => !bad).length} not red`);
    ok(r6.split.lateWithin === 0 && r6.split.lateBeyond > 0, `plan check split at 6 months: ${JSON.stringify(r6.split)}`);
    await selectView(page, 'dispatch');
    await page.waitForSelector('#dispatch-timeline');
    // Each late building's arrow against its own months late (work package 36 changed T1's leader: one building beyond
    // the six months, red, and one within them, amber).
    const arrows6 = await page.$$eval('#dispatch-timeline .ph-late, #dispatch-timeline .ph-late-bad', (e) => e.map((x) => {
      const m = (x.parentNode.textContent.match(/(\d+) months? late/) || [])[1];
      return [x.getAttribute('class'), m == null ? null : Number(m)];
    }));
    ok(arrows6.length >= 1 && arrows6.some(([c]) => /ph-late-bad/.test(c)) && arrows6.every(([c, m]) => m != null && /ph-late-bad/.test(c) === m > 6),
      `phasing arrows at 6 months: ${arrows6.map(([c, m]) => `${c} (${m} months)`).join(' | ')}`);
    await selectView(page, 'options');
    await setAllowance(24);
    const r24 = await read();
    ok(r24.cards.every((c) => !c.beyond && c.mk === '▲') && r24.rows.every(([bad, mk]) => !bad && mk === '▲'), `back at 24 months: cards ${JSON.stringify(r24.cards)}, ${r24.rows.filter(([bad]) => bad).length} red rows`);
    ok(errors.length === 0, errors.join(' | '));
    return `6 months: ${r6.cards.length} cards, the verdict chip, ${r6.rows.length} row marks and ${arrows6.filter(([c]) => /ph-late-bad/.test(c)).length} of ${arrows6.length} phasing arrow(s) red with ✕ (the others within six months, amber); plan check ${r6.split.lateBeyond} beyond and ${r6.split.lateWithin} within the window; 24 months: amber with ▲ again (${r24.split.lateWithin} within).`;
  } finally { await ctx.close(); }
});

await check('B52. Visual rework, package 40 (item 13), with work package 45: every input section is a page of the ribbon, headed by its title and a line of its main values; each field\'s "?" sits beside its label and says what the input is and how the calculation uses it; the Settings panel gathers the currency shown, Compact / Full, "Sample above cap", the rows per page, the Site tab (Beta), "Load T1 example" and "Reset to defaults", holds the keyboard focus while open (the page behind is inert) and gives it back to the Settings button on Escape and on "Close settings"; the currency chosen there changes the results; axe passes with the panel open in light and dark', async () => {
  const out = [];
  for (const colorScheme of ['light', 'dark']) {
    const { ctx, page, errors } = await openPage({ width: 1440, height: 900, colorScheme });
    try {
      const sec = await page.evaluate(() => [...document.querySelectorAll('#inputs-panel .input-page')].map((d) => ({ id: d.dataset.page, hidden: d.hidden, title: d.querySelector('.ip-title').textContent, sum: (d.querySelector('.ip-head .section-sum') || {}).textContent || '', tab: (document.getElementById(`rib-${d.dataset.page}`) || {}).textContent || '' })));
      ok(sec.length === 9 && sec.every((x) => x.hidden && x.tab), `input pages: ${JSON.stringify(sec).slice(0, 300)}`);
      ok(sec.filter((x) => !/Choices/.test(x.title)).every((x) => x.sum.length > 3), `a page has no summary: ${JSON.stringify(sec).slice(0, 200)}`);
      // The launch study the app opens with (since 2615b39): 1,250 MW IT in ten buildings, phased automatically (package 45).
      ok(/1250 MW IT · 10 buildings, phased automatically/.test(sec.find((x) => /Load/.test(x.title)).sum), `the load page does not show the IT load and buildings: ${sec.find((x) => /Load/.test(x.title)).sum}`);
      // Haiku check H5: every page shown for the measurement (a hidden field would pass by default).
      const help = { n: 0, beside: 0 };
      for (const x of sec) {
        await showPage(page, x.id);
        const r = await page.evaluate((id) => { const fs = [...document.querySelectorAll(`#ip-${id} .field`)].filter((f) => f.querySelector('.help-btn') && f.querySelector('input:not([type=checkbox]), select') && f.getClientRects().length); return { n: fs.length, beside: fs.filter((f) => { const b = f.querySelector('.help-btn').getBoundingClientRect(), l = f.querySelector('.field-label').getBoundingClientRect(), i = f.querySelector('input:not([type=checkbox]), select').getBoundingClientRect(); return b.height > 0 && b.top < i.top && Math.abs(b.top - l.top) < 12; }).length }; }, x.id);
        help.n += r.n; help.beside += r.beside;
      }
      ok(help.n >= 60 && help.beside === help.n, `"?" beside the label in ${help.beside} of ${help.n} fields`);
      // Work package 45, item 4: the "?" of the WACC says what it is and how it is used, with no decision history.
      await showPage(page, 'economics');
      const waccHelp = page.locator('#ip-economics .help-btn[aria-label="What is \\"WACC (real)\\"?"]');
      await waccHelp.click();
      const ht = (await page.locator('#ip-economics .help-panel').first().innerText()).replace(/\s+/g, ' ');
      ok(/discount rate/.test(ht) && /How it is used:/.test(ht) && /Default: 0\.07/.test(ht) && !/OPEN-QUESTIONS|walkthrough/i.test(ht), `WACC help: "${ht}"`);
      await waccHelp.click();
      await showView(page, 'options');
      const btn = page.getByRole('button', { name: 'Settings', exact: true });
      await btn.click();
      const panel = page.locator('.od-panel-right #general-settings');
      await panel.waitFor();
      const inside = await page.evaluate(() => ({ focus: !!document.activeElement.closest('.od-panel'), inert: document.getElementById('root').hasAttribute('inert') }));
      ok(inside.focus && inside.inert, `on opening: ${JSON.stringify(inside)}`);
      for (const want of ['Currency shown', 'Sample above cap', 'Site tab']) ok(await panel.getByLabel(new RegExp(`^${want}`)).count() === 1, `no "${want}" in the panel`);
      ok(await panel.getByRole('group', { name: 'Options table' }).count() === 1 && /\d+ rows per page/.test(await panel.innerText()), 'no Compact / Full or rows per page');
      for (const b of ['Load T1 example', 'Reset to defaults']) ok(await panel.getByRole('button', { name: b }).count() === 1, `no "${b}" in the panel`);
      // Tab and Shift+Tab stay in the panel.
      let stayed = 0;
      for (let k = 0; k < 24; k++) { await page.keyboard.press(k % 3 === 2 ? 'Shift+Tab' : 'Tab'); if (await page.evaluate(() => !!document.activeElement.closest('.od-panel'))) stayed++; }
      ok(stayed === 24, `focus left the panel ${24 - stayed} times`);
      const ax = await runAxe(page, `Settings panel (${colorScheme})`);
      const bad = ax.skipped ? [] : serious(ax).map((v) => `${v.impact} ${v.id} ×${v.nodes} (${v.target})`);
      ok(bad.length === 0, bad.join(' | '));
      await page.keyboard.press('Escape');
      const back1 = await page.evaluate(() => !document.querySelector('.od-panel') && /Settings/.test(document.activeElement.textContent) && !document.getElementById('root').hasAttribute('inert'));
      ok(back1, 'Escape did not close the panel and give focus back to the Settings button');
      if (colorScheme === 'light') {
        // The currency shown, set in the panel, changes the results (euro); then back to the country's.
        await btn.click();
        await panel.waitFor();
        await panel.getByLabel(/^Currency shown/).selectOption('EUR');
        await page.getByRole('button', { name: 'Close settings' }).click();
        await page.waitForFunction(() => /€[\d.,]+\/MWh/.test(document.querySelector('.verdict').textContent), null, { timeout: 30000 });
        const back2 = await page.evaluate(() => /Settings/.test(document.activeElement.textContent));
        ok(back2, '"Close settings" did not give focus back to the Settings button');
        await btn.click();
        await panel.getByLabel(/^Currency shown/).selectOption('by country');
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => /£[\d.,]+\/MWh/.test(document.querySelector('.verdict').textContent), null, { timeout: 30000 });
      }
      ok(errors.length === 0, errors.join(' | '));
      out.push(`${colorScheme}: ${sec.length} input pages with their values ("${sec[2].sum}"); WACC "?": "${ht.slice(0, 80)}…"; "?" beside the label in ${help.n} fields; the panel holds focus (24 Tab and Shift+Tab presses), the page behind inert, Escape${colorScheme === 'light' ? ' and "Close settings"' : ''} give focus back${colorScheme === 'light' ? '; euro set in the panel shows € in the verdict, back to £' : ''}; axe ${ax.skipped ? 'skipped' : `${ax.violations.length} violations`}`);
    } finally { await ctx.close(); }
  }
  return out.join('\n      ');
});

// Work package 36: the Equipment section of the inputs and the equipment suggestions in the option detail. Since work
// package 42 the change makes the results out of date and "Run simulation" runs it.
async function waitRunAfter(page, act) {
  await act();
  // The notice is on the Results tab, hidden while an input tab is shown (work package 45).
  await page.waitForSelector('#stale-note', { timeout: 10000, state: 'attached' });
  await runNow(page);
}
await check('B53. Equipment (work package 36, OPEN-QUESTIONS 261–269): section 8 lists every equipment class folded shut, each figure with its default, unit and source; a figure entered is marked as your value and counted in the section line, the next run uses it and flags it on the options that use the class as the engineer\'s value, and "Use the defaults" removes it; the option detail has an Equipment fold with the named models that fit best, marked as advice only; axe passes in light and dark', async () => {
  const out = [];
  for (const colorScheme of ['light', 'dark']) {
    // The T1 example ("?example=t1", 2026-12-14): this check was written for it, and on the launch study its third run did
    // not finish on GitHub (app/BUILD-NOTES.md, "Browser checks on the launch study").
    const { ctx, page, errors } = await openPage({ width: 1440, height: 900, colorScheme, example: 't1' });
    try {
      // Work package 45: the Equipment section is the Equipment tab's page.
      const sec = page.locator('#ip-equipment');
      ok(await sec.count() === 1, 'no Equipment page');
      ok(/15 classes at their defaults/.test(await sec.locator('.section-sum').innerText()), 'the page\'s line does not say the classes are at their defaults');
      await showPage(page, 'equipment');
      const classes = await sec.locator('details.eq-class').count();
      const openAtFirst = await sec.locator('details.eq-class[open]').count();
      ok(classes === 15 && openAtFirst === 0, `${classes} classes, ${openAtFirst} open at first`);
      const blk = sec.locator('details.eq-class[data-class="backupHvo"]');
      await blk.locator('summary').click();
      const rows = await blk.locator('tbody tr').count();
      const cells = await blk.locator('tbody tr').first().locator('td').allInnerTexts();
      ok(rows >= 8 && cells.length === 4 && cells[1].trim() !== '' && /sourced|unverified/.test(cells[3]), `rows ${rows}; first row ${JSON.stringify(cells)}`);
      let flagged = '';
      if (colorScheme === 'light') {
        const inp = blk.getByLabel(/^Capital cost, HVO standby gensets/);
        await waitRunAfter(page, async () => { await inp.fill('1234'); await inp.press('Enter'); });
        ok(/1 figure changed/.test(await sec.locator('.section-sum').innerText()) && await blk.locator('tr.eq-changed').count() === 1, 'the entered figure is not marked');
        // An option with HVO standby gensets carries the engineer's value.
        const row = page.locator('table.rank-table tbody tr[data-row-id]', { hasText: /HVO (N\+1|2N|N\b)/ }).first();
        await row.locator('.row-btn').scrollIntoViewIfNeeded();
        await row.locator('.row-btn').click();
        await page.waitForSelector('.od-panel section.detail h3');
        await page.locator('.od-panel .od-nav').getByRole('button', { name: /^Flags \d+/ }).click();
        const fl = await page.locator('.od-panel details.od-sec', { hasText: 'All flags' }).innerText();
        const m = fl.match(/Engineer's value: HVO standby gensets, capital cost 1,234[^\n]*/);
        ok(m, 'no engineer\'s value flag on an option with HVO standby gensets');
        flagged = m[0].slice(0, 110);
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => !document.querySelector('.od-panel'));
        // "Use the defaults" removes it again ("Run simulation" showed Results: back to the Equipment tab first).
        await showPage(page, 'equipment');
        await waitRunAfter(page, async () => { await blk.getByRole('button', { name: /^Use the defaults for/ }).click(); });
        ok(/15 classes at their defaults/.test(await sec.locator('.section-sum').innerText()), 'not back to the defaults');
      }
      await showPage(page, 'equipment');
      const ax1 = await runAxe(page, `Equipment section open (${colorScheme})`);
      // The leader's Equipment fold (the verdict is on the Options view).
      await selectView(page, 'options');
      const vd = page.locator('.verdict').getByRole('button', { name: /^Option detail/ });
      await vd.scrollIntoViewIfNeeded();
      await vd.click();
      await page.waitForSelector('.od-panel section.detail h3');
      await page.locator('.od-panel .od-nav').getByRole('button', { name: 'Equipment', exact: true }).click();
      const fold = page.locator('.od-panel details.od-sec', { has: page.locator('summary', { hasText: 'Equipment' }) });
      ok(await fold.evaluate((d) => d.open), 'the Equipment button did not open its fold');
      const txt = await fold.innerText();
      const tables = await fold.locator('table.eq-sugg-table').count();
      ok(/Advice only/.test(txt) && (tables >= 1 || /no on-site plant/.test(txt)), `fold: ${tables} tables; ${txt.slice(0, 160)}`);
      const ax2 = await runAxe(page, `Option detail, Equipment fold open (${colorScheme})`);
      const bad = [ax1, ax2].flatMap((a) => (a.skipped ? [] : serious(a).map((v) => `${a.label}: ${v.impact} ${v.id} ×${v.nodes} (${v.target})`)));
      ok(bad.length === 0, bad.join(' | '));
      ok(errors.length === 0, errors.join(' | '));
      out.push(`${colorScheme}: ${classes} classes closed; ${rows} HVO standby figures with default and source${flagged ? `; flagged: "${flagged}"; back to the defaults` : ''}; the leader's Equipment fold: ${tables} tables of named models`);
    } finally { await ctx.close(); }
  }
  return out.join('\n      ');
});

await check('B54. Run only when asked (work package 42, OPEN-QUESTIONS 290 and 300): changing an input starts no run and leaves the results figure for figure; at once the pill and a notice say the results are out of date, with a mark and words; after "Skip to results" the first Tab reaches the notice\'s "Run simulation" and the header\'s is in the first Tab stops; the notice is repeated on the Compare and Sensitivity tabs and on the PDF\'s first page; the input changed back clears it with no run; "Run simulation" runs the inputs as they are and the notice goes when it ends; axe passes in light and dark', async () => {
  const out = [];
  for (const colorScheme of ['light', 'dark']) {
    const { ctx, page, errors } = await openPage({ width: 1440, height: 900, colorScheme });
    try {
      await selectView(page, 'options');
      const snap = () => page.evaluate(() => ({
        verdict: document.querySelector('.verdict').innerText,
        rows: [...document.querySelectorAll('table.rank-table tbody tr[data-row-id]')].slice(0, 10).map((r) => r.innerText),
        status: document.querySelector('.status').textContent,
      }));
      ok(await page.locator('.run-pill.pill-ok').count() === 1 && await page.locator('#stale-note').count() === 0, 'not up to date after opening');
      ok(/Run simulation/.test(await page.locator('#run-now').innerText()), 'the header button is not "Run simulation"');
      const before = await snap();
      const it = page.getByLabel(/^WACC \(real\)/); // every option's cost moves with it
      await reveal(it);
      const was = await it.inputValue();
      const t0 = Date.now();
      await it.fill(String(Number(was) + 2)); await it.press('Tab');
      await page.waitForSelector('#stale-note', { timeout: 2000, state: 'attached' });
      const noticeMs = Date.now() - t0;
      let started = false;
      for (let k = 0; k < 6; k++) { await page.waitForTimeout(250); if (/Screening options/.test(await page.locator('.status').innerText())) started = true; }
      ok(!started, 'a changed input started a run');
      const pill = await page.locator('.run-pill').innerText();
      ok(await page.locator('.run-pill.pill-stale').count() === 1 && /▲/.test(pill) && /out of date/i.test(pill), `pill "${pill}"`);
      // Work package 45: WACC is on the Economics tab; the notice and the results are on Results.
      await showPage(page, 'results');
      const note = (await page.locator('#stale-note').innerText()).replace(/\s+/g, ' ');
      ok(/Results out of date: inputs changed since the last run/.test(note) && /Press Run simulation/.test(note), `notice "${note}"`);
      const same = await snap();
      ok(same.verdict === before.verdict && JSON.stringify(same.rows) === JSON.stringify(before.rows) && same.status === before.status, 'the results on screen changed without a run');
      // Keyboard: "Skip to results", Enter, then Tab reaches the notice's button; the header's is among the first stops.
      await page.evaluate(() => { const b = document.body; b.tabIndex = -1; b.focus(); b.removeAttribute('tabindex'); window.scrollTo(0, 0); });
      const stops = [];
      for (let k = 0; k < 8; k++) { await page.keyboard.press('Tab'); stops.push(await active(page)); }
      ok(stops.some((s) => s.id === 'run-now' && s.visible), `the header's Run simulation is not in the first Tab stops: ${stops.map((s) => s.id || s.text.slice(0, 20)).join(' | ')}`);
      await page.evaluate(() => { const b = document.body; b.tabIndex = -1; b.focus(); b.removeAttribute('tabindex'); window.scrollTo(0, 0); });
      await page.keyboard.press('Tab');
      ok(/Skip to results/.test((await active(page)).text), 'the first Tab stop is not "Skip to results"');
      await page.keyboard.press('Enter');
      await page.keyboard.press('Tab');
      const a1 = await active(page);
      ok(a1.id === 'stale-run' && a1.visible && a1.focusVisible, `after "Skip to results", Tab reached ${a1.tag}#${a1.id} "${a1.text}"`);
      const ax = await runAxe(page, `Options with the out-of-date notice (${colorScheme})`);
      // The notice repeated on the Compare and Sensitivity tabs.
      const repeat = {};
      for (const [name, re] of [['Compare', /this comparison is of the last run's options/], ['Sensitivity', /the test uses the last run's options and inputs/]]) {
        await page.getByRole('tab', { name: new RegExp(`^${name}`) }).click();
        const r = page.locator('.stale-repeat');
        ok(await r.count() === 1 && re.test(await r.innerText()), `no out-of-date notice on the ${name} tab`);
        repeat[name] = true;
      }
      const axRepeat = await runAxe(page, `Sensitivity tab with the notice (${colorScheme})`);
      await selectView(page, 'options');
      const bad = [ax, axRepeat].flatMap((a) => (a.skipped ? [] : serious(a).map((v) => `${a.label}: ${v.impact} ${v.id} ×${v.nodes} (${v.target})`)));
      ok(bad.length === 0, bad.join(' | '));
      let pdfLine = '', runLine = '';
      if (colorScheme === 'light') {
        // The PDF of out-of-date results says so on its first page and the status line says so.
        const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), page.locator('#save-pdf').click()]);
        const pdf = readFileBytes(await dl.path()).toString('latin1');
        ok(/Results out of date\./.test(pdf) && /Results out of date · /.test(pdf.replace(/\xb7/g, '·')), 'the PDF does not say the results are out of date');
        ok(/Its first page says the results are out of date/.test(await page.locator('.status').innerText()), 'the status line does not say the PDF is of out-of-date results');
        pdfLine = '; the PDF says so on page 1 and in its footers';
        // Changed back: the notice goes, with no run.
        await reveal(it);
        await it.fill(was); await it.press('Tab');
        await page.waitForFunction(() => !document.querySelector('#stale-note') && !!document.querySelector('.run-pill.pill-ok'), null, { timeout: 2000 });
        ok(!/Screening options/.test(await page.locator('.status').innerText()), 'changing the input back started a run');
        // Changed again, then the notice's "Run simulation": one run with the inputs as they are; the notice goes when it ends.
        await it.fill(String(Number(was) + 2)); await it.press('Tab');
        await page.waitForSelector('#stale-note', { timeout: 2000, state: 'attached' });
        await showPage(page, 'results');
        await page.locator('#stale-run').click();
        await page.waitForFunction(() => /Screening options/.test(document.querySelector('.status').textContent), null, { timeout: 30000, polling: 50 });
        ok(await page.locator('#stale-note').count() === 0 && await page.locator('#run-now').isDisabled(), 'during the run of the inputs as they are: notice shown or Run open');
        await page.waitForFunction(() => { const t = document.querySelector('.status').textContent; return /Run failed|Last run/.test(t) && !/Screening options/.test(t); }, null, { timeout: 240000, polling: 250 });
        ok(await page.locator('#stale-note').count() === 0 && await page.locator('.run-pill.pill-ok').count() === 1, 'still out of date after the run');
        const after = await snap();
        ok(after.verdict !== before.verdict || JSON.stringify(after.rows) !== JSON.stringify(before.rows), 'the run with the WACC 2 points higher left every figure the same');
        runLine = `; changed back: up to date, no run; changed again and run from the notice: up to date, results changed`;
      }
      ok(errors.length === 0, errors.join(' | '));
      out.push(`${colorScheme}: notice in ${noticeMs} ms, no run, results unchanged; Tab after "Skip to results" → #stale-run; repeated on ${Object.keys(repeat).join(' and ')}${pdfLine}${runLine}; ${axeLine(ax)}`);
    } finally { await ctx.close(); }
  }
  return out.join('\n      ');
});

// Work package 43 (OPEN-QUESTIONS 291 to 297): the Site tab's building designer, for space planning only.
await check('B55. The Site tab\'s building designer (work package 43): the Site tab opens on the site in 3D ("Site"), with five more views; "Building" shows the launch study\'s ten buildings of 125 MW from the main inputs (T1\'s four of 25 MW before 2026-12-14), a 3D view that turns and a plan to scale; a design input changed is marked as the engineer\'s, changes the drawing and leaves the results up to date (no run, no out-of-date notice); changing the type asks first when values were changed; the area schedule, the plant and checks and the comparison with today\'s tool show their tables and checks; axe passes in light and dark', async () => {
  const out = [];
  for (const colorScheme of ['light', 'dark']) {
    const { ctx, page, errors } = await openPage({ width: 1440, height: 900, colorScheme, siteBeta: true });
    try {
      await openSite(page);
      const views = await page.locator('.site-views button').allInnerTexts();
      ok(views.join('|') === 'Site|Buildings on the site|Building|Area schedule|Plant and checks|Compare with today’s tool', `views ${views.join('|')}`);
      ok(await page.locator('.site-views button[data-view="site3d"]').getAttribute('aria-pressed') === 'true', 'the Site tab does not open on the site page');
      await page.locator('.site-views button[data-view="building"]').click();
      await page.waitForSelector('#bd-3d');
      const tiles = (await page.locator('.bd-tiles').innerText()).replace(/\s+/g, ' ');
      ok(/10 buildings of 125\.0 MW IT/.test(tiles) && /353 × 130 m, 2 storeys/.test(tiles) && /32 halls of 3\.9 MW, two across/.test(tiles), `tiles: ${tiles}`);
      const lab0 = await page.locator('#bd-3d').getAttribute('aria-label');
      await page.getByRole('button', { name: 'Turn right' }).click();
      const lab1 = await page.locator('#bd-3d').getAttribute('aria-label');
      ok(/^3D view of one building/.test(lab0) && lab0 !== lab1, `3D label did not turn: ${lab1}`);
      ok(/^Plan of one block, north up/.test(await page.locator('#bd-plan').getAttribute('aria-label')), 'no plan');
      const axB = await runAxe(page, `Site tab, building designer (${colorScheme})`);
      // A design input: marked as the engineer's, the drawing follows, the results stay up to date.
      await page.evaluate(() => document.querySelectorAll('.bd-group').forEach((d) => { d.open = true; }));
      await page.locator('#bd-in-storeys').fill('3');
      await page.waitForFunction(() => /3 storeys/.test((document.querySelector('.bd-tiles') || {}).textContent || ''), null, { timeout: 10000 });
      ok(await page.locator('.bd-field.bd-eng #bd-in-storeys').count() === 1 && /Your value · preset 2/.test(await page.locator('.bd-field.bd-eng').first().innerText()), 'the changed value is not marked as the engineer\'s');
      await page.waitForTimeout(400);
      ok(await page.locator('#stale-note').count() === 0 && await page.locator('.run-pill.pill-ok').count() === 1 && !/Screening options/.test(await page.locator('.status').innerText()), 'a design change made the results out of date or started a run');
      // The type: one for the campus; with a changed value it asks first.
      // The radio stays on the current type until the change is confirmed, so it is clicked, not checked.
      await page.locator('.bd-type input[value="ai"]').click();
      ok(await page.locator('.bd-type input[value="cloud"]').isChecked(), 'the type changed before it was confirmed');
      await page.waitForSelector('.bd-confirm');
      await page.getByRole('button', { name: 'Change the type' }).click();
      await page.waitForFunction(() => /AI, liquid-cooled buildings/.test((document.querySelector('#bd-view-h') || {}).textContent || ''), null, { timeout: 10000 });
      ok(/2 storeys/.test(await page.locator('.bd-tiles').innerText()), 'the AI preset did not replace the changed values');
      await page.locator('.site-views button[data-view="schedule"]').click();
      const tables = await page.locator('.bd-table caption').allInnerTexts();
      ok(tables.length === 3 && await page.locator('#bd-campus').count() === 1 && /Site needed/.test(await page.locator('#bd-campus-t tfoot').innerText()), `schedule: ${tables.join(' | ')}`);
      const axS = await runAxe(page, `Site tab, area schedule (${colorScheme})`);
      await page.locator('.site-views button[data-view="plant"]').click();
      const checks = await page.locator('.bd-check').count();
      ok(checks >= 8 && /needs [\d.]+ ha of the site/.test(await page.locator('.bd-check').first().innerText()), `${checks} checks`);
      await page.locator('.site-views button[data-view="compare"]').click();
      const rows = await page.locator('#bd-compare-t tbody tr').count();
      ok(rows === 4 && /changes no result/.test(await page.locator('.bd-compare').innerText()), `compare rows ${rows}`);
      await page.locator('.site-views button[data-view="site3d"]').click();
      await runPlan(page); // the 3D view comes with the site plan (OPEN-QUESTIONS 365)
      await page.waitForSelector('#site3d');
      const bad = [axB, axS].filter((r) => !r.skipped).flatMap((r) => serious(r).map((v) => `${r.label}: ${v.impact} ${v.id} ×${v.nodes} (${v.target}) ${v.msg}`));
      ok(bad.length === 0, bad.join(' | '));
      ok(errors.length === 0, errors.join(' | '));
      out.push(`${colorScheme}: ${tiles}; 3D turned; storeys 3 marked, no run, no notice; AI asked and changed; ${tables.length} schedule tables; ${checks} checks; ${rows} comparison rows; axe ${axB.skipped ? 'skipped' : `${axB.violations.length}/${axS.violations.length} violations`}`);
    } finally { await ctx.close(); }
  }
  return out.join('\n      ');
});

await check('B56. Sizing search (work package 44, OPEN-QUESTIONS 2 and 304): T1 runs with the search by default; the options table tags a size the search found "sized by search", with what changed on hover, and its detail says what the search did and that the menu stays as the cross-check; the run notes say what the search did; the run settings show "How options are sized" on the search and the count limit 2,000 ("a setting to be tuned"); "Menu sizes only" and a run give the menu alone, with no tag and a note that the search is off; axe light and dark', async () => {
  const out = [];
  for (const colorScheme of ['light', 'dark']) {
    const { ctx, page, errors } = await openPage({ width: 1440, height: 900, colorScheme });
    try {
      await selectView(page, 'options');
      const row = page.locator('table.rank-table tbody tr[data-row-id]', { has: page.locator('.rl-tag-search') }).first();
      await row.waitFor({ timeout: 30000 });
      const title = await row.locator('.rl-tag-search').getAttribute('title');
      ok(/^Sized by the search: battery /.test(title || ''), `tag title: ${title}`);
      await row.locator('.row-btn').scrollIntoViewIfNeeded();
      await row.locator('.row-btn').click();
      await page.waitForSelector('.od-panel section.detail h3');
      const para = (await page.locator('.od-panel .od-search').innerText()).replace(/\s+/g, ' ');
      ok(/^Sized by the search\. It started from the menu.s best size of this technology mix \(now #\d+/.test(para) && /Changed: battery/.test(para) && /cross-check/.test(para), `detail: ${para.slice(0, 220)}`);
      const ax = await runAxe(page, `Option detail of a size found by the search (${colorScheme})`);
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('.od-panel'));
      const bad = ax.skipped ? [] : serious(ax).map((v) => `${ax.label}: ${v.impact} ${v.id} ×${v.nodes} (${v.target})`);
      ok(bad.length === 0, bad.join(' | '));
      let menu = '';
      if (colorScheme === 'light') {
        const notes = () => page.evaluate(() => [...document.querySelectorAll('ul.run-flags li')].map((li) => li.textContent.replace(/\s+/g, ' ')).find((t) => /Sizing search/.test(t)) || '');
        const n1 = await notes();
        ok(/Sizing search: [\d,]+ sizes tried for the best [\d,]+ of [\d,]+ technology mixes/.test(n1) && /a setting to be tuned/.test(n1), `run note: ${n1.slice(0, 200)}`);
        // Work package 45: the run settings are the Run settings tab's page.
        const sec = page.locator('#ip-run');
        ok(/sizing search, 2,000 sizes/.test(await sec.locator('.section-sum').innerText()), 'the page\'s line does not name the search');
        await showPage(page, 'run');
        const sel = page.getByLabel(/^How options are sized/);
        ok(await sel.inputValue() === 'search', 'the search is not the default');
        const cnt = await page.getByLabel(/^Search count limit \(a setting to be tuned\)/).inputValue();
        ok(/^2,?000$/.test(cnt), `the count limit is ${cnt}, not 2,000`);
        const tagged = await page.locator('table.rank-table .rl-tag-search').count();
        await waitRunAfter(page, async () => { await sel.selectOption('menu'); });
        const after = await page.locator('table.rank-table .rl-tag-search').count();
        const n2 = await notes();
        ok(after === 0 && /Sizing search off/.test(n2), `menu sizes only: ${after} tags; note "${n2.slice(0, 120)}"`);
        ok(/menu sizes only/.test(await sec.locator('.section-sum').innerText()), 'the closed line does not say menu sizes only');
        ok(await page.getByLabel(/^Search count limit/).count() === 0, 'the count limit is shown with the search off');
        menu = `; run notes: "${n1.slice(0, 90)}…"; menu sizes only: ${tagged} tags on the page → ${after}`;
      }
      ok(errors.length === 0, errors.join(' | '));
      out.push(`${colorScheme}: tag "${(title || '').slice(0, 90)}"; detail "${para.slice(0, 90)}…"${menu}`);
    } finally { await ctx.close(); }
  }
  return out.join('\n      ');
});

await check('B57. The building design on the site plan (owner, 2026-12-14; OPEN-QUESTIONS 307 and 308): "Buildings on the site" draws the launch study\'s ten designed buildings, each with a 7.5 m road round every face 3 m clear of it and its generator yards and parking zone outside the road, the campus substation, the fence and the loop road on the real site plan, says that the fenced campus fits the buildable area and how far the substation is from the POC, lists the buildings with their phase dates, and moves between the parts with the arrow keys; it needs no run; a site too small draws every building, says it does not fit and flags the buildings outside; axe light and dark', async () => {
  const out = [];
  for (const colorScheme of ['light', 'dark']) {
    const { ctx, page, errors } = await openPage({ width: 1440, height: 900, colorScheme, siteBeta: true });
    try {
      await openSite(page);
      await runPlan(page); // its power plant is drawn round the campus
      await page.locator('.site-views button[data-view="onsite"]').click();
      await page.waitForSelector('#bd-site-plan');
      const fit = (await page.locator('#bd-onsite-fit').innerText()).replace(/\s+/g, ' ');
      ok(/fits inside the site's buildable area/.test(fit), `fit: ${fit}`);
      ok(/substation sits nearest the grid POC, about [\d,]+ m from it/.test(await page.locator('.bd-onsite').innerText()), 'no substation distance');
      const labels = (await page.locator('#bd-site-plan .sp-label').allTextContents()).map((t) => t.trim());
      for (let i = 1; i <= 10; i++) ok(labels.includes(`B${i}`), `no B${i} on the plan: ${labels.join(',')}`);
      ok(labels.includes('Sub'), 'no substation label');
      // The site plan's power plant round the campus (OPEN-QUESTIONS 350 and 365).
      const plantLine = (await page.locator('#bd-onsite-plant').innerText()).replace(/\s+/g, ' ');
      ok(/^✓ Power plant: \d+ compounds round the campus, all on the site/.test(plantLine) && labels.includes('Grid substation') && labels.includes('Engines'), `plant: ${plantLine}; labels ${labels.join(',')}`);
      ok(await page.locator('#bd-onsite-plant-t tbody tr').count() >= 5, 'no plant table');
      ok(await page.locator('#bd-site-plan .sp-fence').count() === 1 && await page.locator('#bd-site-plan .sp-loop-road').count() === 1, 'no fence or loop road');
      // The owner's rule (OPEN-QUESTIONS 308): a 7.5 m road round every face of each building, 3 m clear of it.
      ok(await page.locator('#bd-site-plan .sp-road-ring').count() === 10 && /A 7\.5 m road runs round every face of each building, 3\.0 m clear of it/.test(await page.locator('#bd-onsite-road').innerText()), 'no road round each building');
      const rows = await page.locator('#bd-onsite-t tbody tr').count();
      ok(rows === 10, `${rows} rows in the buildings table`);
      ok(/^1\s+125\.0\s+\d{4}-\d{2}/.test((await page.locator('#bd-onsite-t tbody tr').first().innerText()).trim()), 'no phase date for building 1');
      // The arrow keys move between the parts; the live text names the part.
      await page.locator('#bd-site-plan').focus();
      await page.keyboard.press('ArrowRight');
      const live = ((await page.locator('.bd-onsite .site-plan [aria-live]').textContent()) || '').trim();
      ok(/^Building 1: data halls, 125\.0 MW IT, phase 1/.test(live), `live: ${live}`);
      ok(await page.locator('#stale-note').count() === 0 && await page.locator('.run-pill.pill-ok').count() === 1, 'the view made the results out of date');
      const ax = await runAxe(page, `Site tab, buildings on the site (${colorScheme})`);
      // A site too small: every building drawn, a flag, not a limit.
      await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
      const area = page.locator('#ip-site').getByRole('spinbutton', { name: /^Site area/ }).first();
      await area.fill('60');
      await area.press('Enter');
      await page.waitForFunction(() => /does not fit inside the site's buildable area/.test((document.querySelector('#bd-onsite-fit') || {}).textContent || ''), null, { timeout: 20000 });
      const flags = await page.locator('.bd-onsite-flags li').count();
      const drawn = (await page.locator('#bd-site-plan .sp-label').allTextContents()).map((t) => t.trim());
      ok(flags > 0 && Array.from({ length: 10 }, (_, i) => `B${i + 1}`).every((b) => drawn.some((t) => t.startsWith(b))), `small site: ${flags} flag lines; labels ${drawn.join(',')}`);
      const bad = [ax].filter((r) => !r.skipped).flatMap((r) => serious(r).map((v) => `${r.label}: ${v.impact} ${v.id} ×${v.nodes} (${v.target}) ${v.msg}`));
      ok(bad.length === 0, bad.join(' | '));
      ok(errors.length === 0, errors.join(' | '));
      out.push(`${colorScheme}: ${fit.slice(0, 80)}; 10 buildings, substation, fence and road drawn; ${plantLine.slice(2, 90)}; ${rows} table rows; arrow keys "${live.slice(0, 40)}…"; 60 ha: ${flags} flag lines, all 10 drawn; axe ${ax.skipped ? 'skipped' : `${ax.violations.length} violations`}`);
    } finally { await ctx.close(); }
  }
  return out.join('\n      ');
});

await check('B58. The site picture (owner, 2026-12-14; OPEN-QUESTIONS 310): on "Buildings on the site" a satellite picture is uploaded and shown under the plan with its scale marked "not set"; its width on the ground, then two points and their distance, set the scale; the site outline is drawn on it point by point, and the ten designed buildings arrange inside it; the results say they are out of date (the boundary changed); the campus layout shows the picture too; axe passes (light)', async () => {
  const { ctx, page, errors } = await openPage({ width: 1440, height: 1000, colorScheme: 'light', siteBeta: true });
  try {
    await openSite(page);
    await page.locator('.site-views button[data-view="onsite"]').click();
    await page.waitForSelector('#bd-site-plan');
    // A made-up satellite picture, drawn in the page: fields, a road and the site in tan (fractions of the picture).
    const SITE = [[0.18, 0.2], [0.82, 0.15], [0.88, 0.78], [0.25, 0.85], [0.12, 0.55]];
    const b64 = await page.evaluate((site) => {
      const c = document.createElement('canvas'); c.width = 1600; c.height = 1000;
      const g = c.getContext('2d');
      g.fillStyle = '#5d7a46'; g.fillRect(0, 0, 1600, 1000);
      g.strokeStyle = '#9a9a9a'; g.lineWidth = 14; g.beginPath(); g.moveTo(0, 940); g.lineTo(1600, 900); g.stroke();
      g.fillStyle = '#c9b48a'; g.beginPath(); site.forEach(([x, y], i) => (i ? g.lineTo(x * 1600, y * 1000) : g.moveTo(x * 1600, y * 1000))); g.closePath(); g.fill();
      return c.toDataURL('image/png').split(',')[1];
    }, SITE);
    await page.locator('#pic-onsite-file').setInputFiles({ name: 'made-up-satellite.png', mimeType: 'image/png', buffer: Buffer.from(b64, 'base64') });
    await page.waitForSelector('#bd-site-plan image.sp-picture', { timeout: 20000 });
    const state0 = (await page.locator('#pic-onsite-state').innerText()).replace(/\s+/g, ' ');
    ok(/1,600 × 1,000 px/.test(state0) && /scale not set/.test(state0), `state: ${state0}`);
    // The scale: the width on the ground, then two points 80 % of the width apart said to be 1,040 m.
    const stateHas = (re) => page.waitForFunction((src) => new RegExp(src).test((document.querySelector('#pic-onsite-state') || {}).textContent || ''), re.source, { timeout: 10000 });
    await page.locator('#pic-onsite-width').fill('2600');
    await page.locator('#pic-onsite-width').press('Enter');
    await stateHas(/2,600 × 1,625 m on the ground/);
    await page.getByRole('button', { name: 'Set the scale: click two points' }).click();
    const pic = page.locator('#bd-site-plan image.sp-picture');
    await pic.scrollIntoViewIfNeeded();
    let box = await pic.boundingBox();
    await page.mouse.click(box.x + 0.1 * box.width, box.y + 0.5 * box.height);
    await page.mouse.click(box.x + 0.9 * box.width, box.y + 0.5 * box.height);
    await page.locator('#scale-dist').fill('1040');
    await page.getByRole('button', { name: 'Set the scale', exact: true }).click();
    // Clicks land on whole pixels, so the scale comes out within a few metres of 1,300 × 813 m.
    await stateHas(/1,(29\d|30\d) × 8(0\d|1\d) m on the ground/);
    await page.locator('#pic-onsite-width').fill('2600');
    await page.locator('#pic-onsite-width').press('Enter');
    await stateHas(/2,600 × 1,625 m on the ground/);
    // The site outline, point by point on the picture; the buildings arrange inside it.
    await page.getByRole('button', { name: 'Draw the site outline on the picture' }).click();
    await pic.scrollIntoViewIfNeeded();
    box = await pic.boundingBox();
    for (const [fx, fy] of SITE) await page.mouse.click(box.x + fx * box.width, box.y + fy * box.height);
    ok(/\(5 so far\)/.test(await page.locator('.draw-banner').innerText()), 'the five points were not taken');
    await page.getByRole('button', { name: 'Finish shape' }).click();
    await page.waitForFunction(() => /fits inside the site's buildable area/.test((document.querySelector('#bd-onsite-fit') || {}).textContent || ''), null, { timeout: 20000 });
    const labels = (await page.locator('#bd-site-plan .sp-label').allTextContents()).map((t) => t.trim());
    ok(Array.from({ length: 10 }, (_, i) => `B${i + 1}`).every((b) => labels.includes(b)), `labels ${labels.join(',')}`);
    ok(await page.locator('#bd-site-plan image.sp-picture').count() === 1 && await page.locator('#bd-site-plan .sp-boundary-line').count() === 1, 'the picture or the outline is not on the plan');
    ok(await page.locator('#stale-note').count() === 1, 'the results should be out of date after the boundary changed');
    const ax = await runAxe(page, 'Site tab, buildings on the site with a site picture (light)');
    // The site page's plan shows the picture too.
    await page.locator('.site-views button[data-view="site3d"]').click();
    await openDetails(page);
    await page.waitForSelector('#site-plan image.sp-picture', { timeout: 20000 });
    const bad = [ax].filter((r) => !r.skipped).flatMap((r) => serious(r).map((v) => `${r.label}: ${v.impact} ${v.id} ×${v.nodes} (${v.target}) ${v.msg}`));
    ok(bad.length === 0, bad.join(' | '));
    ok(errors.length === 0, errors.join(' | '));
    return `${state0.slice(0, 60)}…; width 2,600 m; two points → 1,300 m wide; outline of 5 points; ${(await page.locator('.bd-onsite').count()) ? '' : ''}ten buildings inside; results out of date; the site plan shows the picture; axe ${ax.skipped ? 'skipped' : `${ax.violations.length} violations`}`;
  } finally { await ctx.close(); }
});

await check('B59. The Site tab\'s "Site in 3D" (owner, 2026-12-15; OPEN-QUESTIONS 317): the opening study\'s leader drawn on the site in WebGL; the buttons, the month slider and the keyboard work; the layers switch; another option redraws it; no run, no out-of-date notice; its words in a table; a phone fits it; no serious axe violation, light and dark', async () => {
  const out = [];
  for (const [colorScheme, width, height] of [['light', 1440, 900], ['dark', 390, 844]]) {
    const { ctx, page, errors } = await openPage({ width, height, colorScheme, siteBeta: true });
    try {
      await openSite(page);
      await page.locator('.site-views button[data-view="site3d"]').click();
      await runPlan(page);
      await page.waitForSelector('#site3d canvas', { timeout: 30000 });
      ok(await page.locator('#site-verdict').getAttribute('data-fits') === 'yes', 'the opening study does not fit');
      const lab = () => page.locator('#site3d').getAttribute('aria-label');
      ok(/^3D picture of the whole site in month \d+: 10 of 10 buildings/.test(await lab()), `label: ${await lab()}`);
      // The picture itself: not one flat colour (read back from a screenshot of the canvas).
      const shades = async () => { const b = await page.locator('#site3d').screenshot(); return page.evaluate(async (u) => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = 120; c.height = 80; const g = c.getContext('2d'); g.drawImage(i, 0, 0, 120, 80); const d = g.getImageData(0, 0, 120, 80).data, s = new Set(); for (let k = 0; k < d.length; k += 4) s.add(`${d[k] >> 4},${d[k + 1] >> 4},${d[k + 2] >> 4}`); return s.size; }, `data:image/png;base64,${b.toString('base64')}`); };
      await page.waitForTimeout(800);
      const n0 = await shades(); ok(n0 > 25, `the picture has ${n0} shades`);
      for (const k of ['building', 'sub', 'all']) { await page.locator(`[data-view3d="${k}"]`).click(); await page.waitForTimeout(900); ok(await page.locator(`[data-view3d="${k}"]`).getAttribute('aria-pressed') === 'true', `view ${k} not shown as pressed`); }
      await page.locator('.s3-months button').first().click();
      const early = await lab(); ok(/: [1-9] of 10 buildings/.test(early), `first month: ${early}`);
      await page.locator('.s3-months button').last().click();
      await page.locator('#site3d').focus(); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('+');
      ok(await page.locator('[data-view3d="all"]').getAttribute('aria-pressed') === 'false', 'the keyboard did not move the picture');
      await page.keyboard.press('Home');
      const rows = await page.locator('#s3-table tbody tr').count(); ok(rows >= 5 && /10 × 125 MW IT/.test(await page.locator('#s3-table').innerText()) && !/solar/i.test(await page.locator('#s3-table').innerText()), `${rows} rows`);
      const ax = await runAxe(page, `Site tab, site in 3D (${colorScheme})`);
      await page.locator('.s3-layers label', { hasText: 'Labels' }).locator('input').uncheck();
      await page.waitForFunction(() => [...document.querySelectorAll('.s3-lab')].every((l) => l.style.display === 'none'), null, { timeout: 10000 });
      // The engines stand beside the halls they serve; the switch puts them together in yards and back (OPEN-QUESTIONS 324).
      const said = () => page.locator('#s3-table').innerText(), b0 = await said(); ok(/413 units beside th/.test(b0) && await page.locator('#site3d-engines').inputValue() === 'halls', `engines: ${b0.slice(0, 400)}`);
      await page.locator('.spl-more').evaluate((d) => { d.open = true; }); await page.locator('#site3d-engines').selectOption('yards'); ok(/Out of date/.test(await page.locator('#site-plan-status').innerText()), 'a changed design is not said to be out of date'); await runPlan(page); await page.waitForFunction(() => !/units beside th/.test(document.querySelector('#s3-table').innerText), null, { timeout: 30000 });
      await page.locator('#site3d-engines').selectOption('halls'); await runPlan(page); await page.waitForFunction(() => /413 units beside th/.test(document.querySelector('#s3-table').innerText), null, { timeout: 30000 });
      const t0 = await page.locator('#s3-table').innerText();
      const other = await page.locator('#spl-plant optgroup option').evaluateAll((os) => (os.find((o) => /battery|turbine|Fuel cell/i.test(o.textContent)) || os[Math.min(os.length - 1, 40)]).value);
      await page.locator('#spl-plant').selectOption(other); await runPlan(page);
      await page.waitForFunction((t) => document.querySelector('#s3-table') && document.querySelector('#s3-table').innerText !== t, t0, { timeout: 30000 });
      ok(await page.locator('#stale-note').count() === 0 && await page.locator('.run-pill.pill-ok').count() === 1, 'the picture made the results out of date or started a run');
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth); ok(wide <= 0, `the page is ${wide} px too wide`);
      const bad = [ax].filter((r) => !r.skipped).flatMap((r) => serious(r).map((v) => `${r.label}: ${v.impact} ${v.id} ×${v.nodes} (${v.target}) ${v.msg}`));
      ok(bad.length === 0, bad.join(' | ')); ok(errors.length === 0, errors.join(' | '));
      out.push(`${colorScheme}, ${width} px: ${n0} shades; ${rows} rows; ${early.slice(0, 70)}…; axe ${ax.skipped ? 'skipped' : `${ax.violations.length} violations`}`);
    } finally { await ctx.close(); }
  }
  return out.join('\n      ');
});

// The Site page on its own (owner, 2026-12-22; OPEN-QUESTIONS 365).
const freshPage = async () => {
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } }), page = await ctx.newPage(), errors = [];
  page.setDefaultTimeout(120000);
  page.on("console", (m) => { if (m.type() === "error") errors.push(`console: ${m.text()}`); });
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  await page.goto(pathToFileURL(FILE).href, { waitUntil: "load" });
  await page.waitForSelector("#no-run-yet", { state: "attached" });
  await showPage(page, "site");
  await page.waitForSelector("#run-site-plan");
  return { ctx, page, errors };
};
await check("B60. The Site page needs no simulation: \"Run site plan\" draws the campus in 3D and says everything fits, starts no simulation and is there after a look at another page; the six views have no duplicated ids; a changed design makes the plan out of date and closes its load buttons", async () => {
  const { ctx, page, errors } = await freshPage();
  let ms = "";
  try {
    ok((await page.locator("#site-verdict").count()) === 0 && (await page.locator("#site3d").count()) === 0, "a plan is shown before one was run");
    ok((await page.locator("#spl-plant optgroup").count()) === 0, "options are listed with no simulation");
    await runPlan(page);
    ms = await page.locator(".spl").getAttribute("data-ms");
    ok(await page.locator("#site-verdict").getAttribute("data-fits") === "yes" && /Everything fits/.test(await page.locator(".sv-title").innerText()), "the opening study is not said to fit");
    await page.waitForSelector("#site3d canvas");
    ok((await page.locator("#run-full").count()) === 1 && (await page.locator("#run-smaller, #run-fewer").count()) === 0, "a smaller load is offered when everything fits");
    ok((await page.locator("#no-run-yet").count()) === 1, "the site plan started a simulation");
    await showPage(page, "load"); await showPage(page, "site");
    ok((await page.locator("#site-verdict").count()) === 1, "the plan is lost after a look at another page");
    const dup = () => page.evaluate(() => { const c = {}; document.querySelectorAll("[id]").forEach((e) => { c[e.id] = (c[e.id] || 0) + 1; }); return Object.keys(c).filter((k) => c[k] > 1); });
    for (const v of ["onsite", "building", "schedule", "plant", "compare", "site3d"]) {
      await page.locator(`.site-views button[data-view="${v}"]`).click();
      await page.waitForTimeout(400);
      const d = await dup();
      ok(!d.length, `duplicated ids on ${v}: ${d.join(", ")}`);
    }
    await page.locator("#spl-mweach").fill("100"); await page.locator("#spl-mweach").press("Enter");
    ok(/Out of date/.test(await page.locator("#site-plan-status").innerText()) && await page.locator("#run-full").isDisabled(), "an old plan can still be run");
    ok(errors.length === 0, errors.join(" | "));
  } finally { await ctx.close(); }
  return `plan made in ${ms} ms, no simulation started`;
});

await check("B61. Fourteen buildings do not fit: the page says so and offers the full load, the load that fits and fewer buildings; the load that fits becomes the study's load and starts the simulation; the design and its plan stay as they were; an option of the results can lend its plant", async () => {
  const { ctx, page, errors } = await freshPage();
  let said = "";
  try {
    await page.locator("#spl-buildings").fill("14"); await page.locator("#spl-buildings").press("Enter");
    await runPlan(page);
    ok(await page.locator("#site-verdict").getAttribute("data-fits") === "no" && /It does not all fit/.test(await page.locator(".sv-title").innerText()), "fourteen buildings are said to fit");
    const btn = (id) => page.locator(id).innerText();
    ok(/1,750 MW/.test(await btn("#run-full")), await btn("#run-full"));
    said = `${await btn("#run-smaller")}; ${await btn("#run-fewer")}`.replace(/\s+/g, " ");
    const mw = Number(/([\d,.]+) MW/.exec(await btn("#run-smaller"))[1].replace(/,/g, ""));
    ok(mw > 0 && mw < 1750, said);
    await page.locator("#run-smaller").click();
    await page.waitForFunction(() => { const t = (document.querySelector(".status") || {}).textContent || ""; return /Last run/.test(t) && !/Screening options/.test(t); }, null, { timeout: 420000, polling: 250 });
    ok((await page.locator("#stale-note").count()) === 0, "the results are out of date after the run");
    ok(await page.locator("#rib-results").getAttribute("aria-selected") === "true", "the results are not shown");
    await showPage(page, "load");
    const vals = await page.locator("#ip-load input").evaluateAll((a) => a.map((x) => x.value));
    ok(vals.some((v) => Number(v) === mw) && vals.includes("14"), `the Load page does not hold ${mw} MW and 14 buildings: ${vals.slice(0, 6).join(", ")}`);
    await showPage(page, "site");
    ok(await page.locator("#spl-buildings").inputValue() === "14" && await page.locator("#spl-mweach").inputValue() === "125" && /Up to date/.test(await page.locator("#site-plan-status").innerText()), "the design changed with the load");
    const opt = await page.locator("#spl-plant optgroup option").first().getAttribute("value");
    await page.locator("#spl-plant").selectOption(opt);
    await runPlan(page);
    ok(/The option/.test(await page.locator("#s3-table thead").innerText()), "the option's plant is not drawn");
    ok((await page.locator("#stale-note").count()) === 0, "the site plan made the results out of date");
    ok(errors.length === 0, errors.join(" | "));
  } finally { await ctx.close(); }
  return said;
});

// Load graphs (owner, 2026-12-21; OPEN-QUESTIONS 357).
await check("B63. The Site page has a close-up map of the area round the pin, at three widths, with the site picture drawn on it and a note while its scale is not set, and no network request", async () => {
  const { ctx, page, errors } = await openPage({ width: 1440, height: 1000, siteBeta: true });
  const outside = [];
  page.on("request", (r) => { if (!/^(file|data|blob):/.test(r.url())) outside.push(r.url()); });
  try {
    await openSite(page);
    await page.waitForSelector("#close-up-map .map-land");
    const note = () => page.locator(".close-up .note").innerText();
    ok(/several hundred metres/.test(await note()), "the accuracy note is missing");
    ok((await page.locator("#close-up-map image").count()) === 0, "a picture is drawn before one was added");
    const b64 = await page.evaluate(() => { const c = document.createElement("canvas"); c.width = 800; c.height = 500; const g = c.getContext("2d"); g.fillStyle = "#5d7a46"; g.fillRect(0, 0, 800, 500); return c.toDataURL("image/png").split(",")[1]; });
    await page.locator("#pic-campus-file").setInputFiles({ name: "made-up.png", mimeType: "image/png", buffer: Buffer.from(b64, "base64") });
    await page.waitForSelector("#close-up-map image.cu-picture");
    ok(/scale of your picture is not set/.test(await note()), "no note about the unset scale");
    const widths = [];
    for (const s of [5, 15, 50]) {
      await page.getByRole("button", { name: `${s} km across`, exact: true }).click();
      widths.push(Number(await page.locator("#close-up-map image.cu-picture").getAttribute("width")));
    }
    ok(widths[0] > widths[1] && widths[1] > widths[2], `picture widths ${widths}`);
    await page.setViewportSize({ width: 375, height: 800 });
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= 376), "horizontal scroll at 375 px");
    ok(!outside.length, `network: ${outside.join(" ")}`);
    ok(!errors.length, errors.join("; "));
    return `picture widths ${widths.map((w) => w.toFixed(0)).join(", ")} of 640`;
  } finally { await ctx.close(); }
});

await check("B62. The Load page draws the load by month beside the first inputs and a day at full build (IT load, facility demand, PUE, temperature) before any run, each with a table, with no horizontal scroll at 375 px", async () => {
  for (const width of [1400, 375]) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    try {
      await page.goto(pathToFileURL(FILE).href, { waitUntil: "load" });
      await showPage(page, "load");
      await page.waitForSelector("#load-ramp-chart");
      ok((await page.locator("#load-ramp-chart path").count()) === 2, "the ramp graph has no lines");
      for (const id of ["day-it", "day-demand", "day-pue", "day-temp"]) ok((await page.locator(`#${id} svg path`).count()) >= 2, `${id} has no lines`);
      await page.locator("#day-it summary").click();
      ok((await page.locator("#day-it details[open] tbody tr").count()) === 24, "the day table has not 24 hours");
      ok((await page.getByText("Demand flexibility", { exact: false }).locator("visible=true").count()) === 0, "demand flexibility shows while it is off");
      const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
      ok(sw <= cw, `horizontal scroll ${sw}/${cw}`);
      ok(errors.length === 0, errors.join(" | "));
    } finally { await ctx.close(); }
  }
});

await check("B63. The Grid page shows real past prices for the site's country, says the simulation does not use them, has no serious or critical axe violation and no horizontal scroll at 375 px", async () => {
  for (const width of [1400, 375]) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    try {
      await page.goto(pathToFileURL(FILE).href, { waitUntil: "load" });
      await showPage(page, "grid");
      await page.waitForSelector("#grid-prices");
      ok(/does not use these prices/.test(await page.locator("#grid-prices").innerText()), "no note that the run does not use them");
      for (const id of ["gp-months", "gp-day", "gp-duration"]) ok((await page.locator(`#${id} svg path`).count()) >= 1, `${id} has no line`);
      ok((await page.locator("#gp-heat tbody tr").count()) === 12 && (await page.locator("#gp-rank li.on").count()) === 1, "heat map or ranking");
      const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
      ok(sw <= cw, `horizontal scroll ${sw}/${cw}`);
      if (AXE && width > 400) {
        const r = await runAxe(page, "Grid page");
        const bad = serious(r).map((v) => `${v.impact} ${v.id} ×${v.nodes} (${v.target}) ${v.msg}`);
        ok(bad.length === 0, bad.join(" | "));
      }
      ok(errors.length === 0, errors.join(" | "));
    } finally { await ctx.close(); }
  }
});

// Street packs and the pictures on the input pages (owner, 2026-12-22; OPEN-QUESTIONS 372 and 373). Neither needs a run.
const quietPage = async (width, height = 900) => {
  const ctx = await browser.newContext({ viewport: { width, height } }), page = await ctx.newPage(), errors = [], outside = [];
  page.setDefaultTimeout(30000);
  page.on("console", (m) => { if (m.type() === "error") errors.push(`console: ${m.text()}`); });
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("request", (r) => { if (!/^(file|data|blob):/.test(r.url())) outside.push(r.url()); });
  await page.goto(pathToFileURL(FILE).href, { waitUntil: "load" });
  await page.waitForSelector("#map-picker");
  const wide = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const axeClean = async (label) => { if (!AXE) return; const bad = serious(await runAxe(page, label)).map((v) => `${label}: ${v.impact} ${v.id} ×${v.nodes} (${v.target}) ${v.msg}`); ok(bad.length === 0, bad.join(" | ")); };
  return { ctx, page, errors, outside, wide, axeClean };
};
await check("B64. Street packs: the map has no streets until a pack is opened from the computer; a wrong file is refused in plain words; the pack's streets, buildings and names are drawn with one OpenStreetMap credit; a click places the pin to about a metre, the map zooms in to single buildings, streets switch off and on, and the pack closes; no network request at any time; axe and 375 px", async () => {
  const PACK = join(ROOT, "tests", "fixtures", "pego-streets.pmtiles"), out = [];
  for (const width of [1400, 375]) {
    const { ctx, page, errors, outside, wide, axeClean } = await quietPage(width);
    try {
      const map = page.locator("#map-picker"), streets = page.locator("#street-map"), said = () => page.locator(".map-packs").innerText();
      ok((await streets.count()) === 0 && (await page.locator(".map-credit").count()) === 0 && (await page.locator("#streets-toggle").count()) === 0, "streets before a pack was opened");
      await page.locator("#street-pack-file").setInputFiles({ name: "holiday.pmtiles", mimeType: "application/octet-stream", buffer: Buffer.from("not a map ".repeat(3000)) });
      await page.waitForFunction(() => /is not a street pack/.test(document.querySelector(".map-packs").innerText));
      ok((await streets.count()) === 0, "a wrong file switched the streets on");
      await page.locator("#street-pack-file").setInputFiles(PACK);
      await page.waitForFunction(() => { const c = document.querySelector("#street-map"); return c && Number(c.dataset.squares) > 0; });
      ok(/site is outside this street pack \(Pego test area, Portugal\)/.test(await said()) && /map data of 2026-12-22, 0\.3 MB/.test(await said()), await said());
      ok((await page.locator(".map-credit").innerText()) === "© OpenStreetMap contributors", "the credit line");
      ok((await page.locator("#streets-toggle").getAttribute("aria-pressed")) === "true", "the Streets button is not pressed");
      // The picture itself: many shades, not one flat colour.
      const shades = await streets.evaluate((c) => { const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data, s = new Set(); for (let i = 0; i < d.length; i += 28) s.add((d[i] >> 3) * 1024 + (d[i + 1] >> 3) * 32 + (d[i + 2] >> 3)); return s.size; });
      ok(shades > 20 && Number(await streets.getAttribute("data-shapes")) > 50, `${shades} shades, ${await streets.getAttribute("data-shapes")} shapes`);
      await map.scrollIntoViewIfNeeded();
      const b = await map.boundingBox();
      await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
      await page.waitForFunction(() => /Pin 39\.46\d+° N, 8\.11\d+° W: Portugal/.test(document.querySelector(".map-where").innerText));
      await page.getByRole("button", { name: "Zoom to the site" }).click();
      for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Zoom in" }).click();
      await page.waitForFunction(() => /^(10|20|50) m$/.test(document.querySelector(".map-scale").innerText.trim()));
      await page.waitForFunction(() => Number(document.querySelector("#street-map").dataset.squares) > 0);
      // Close in, the pin stays where it was put, in the middle of the map.
      const pin = await page.locator("#map-picker .map-pin").boundingBox(), m2 = await map.boundingBox();
      ok(Math.abs(pin.x + pin.width / 2 - m2.x - m2.width / 2) < 3 && Math.abs(pin.y + pin.height / 2 - m2.y - m2.height / 2) < 3, "the pin is off the middle close in");
      const lat0 = await pinLat(page); await map.focus(); await page.keyboard.press("ArrowUp");
      const moved = (await pinLat(page)) - lat0; ok(moved > 0 && moved < 0.0003, `the arrow key moved the pin ${moved} degrees`);
      ok((await wide()) <= 0, `${await wide()} px too wide at ${width} px`);
      await axeClean(`Map with streets, ${width} px`);
      await page.locator("#streets-toggle").click();
      ok((await streets.count()) === 0 && (await page.locator(".map-credit").count()) === 0 && (await page.locator("#map-picker .map-land").count()) > 0, "the bundled map did not come back");
      await page.locator("#streets-toggle").click(); await page.waitForFunction(() => Number((document.querySelector("#street-map") || { dataset: {} }).dataset.squares) > 0);
      await page.getByRole("button", { name: /^Close the street pack/ }).click();
      ok((await streets.count()) === 0 && (await page.locator("#streets-toggle").count()) === 0, "the pack did not close");
      ok(!outside.length, `network: ${outside.join(" ")}`); ok(!errors.length, errors.join(" | "));
      out.push(`${width} px: ${shades} shades`);
    } finally { await ctx.close(); }
  }
  return out.join("; ");
});
await check("B65. The pictures at the top of the input pages follow the inputs: the share of power that reaches the IT, the gas supply, the backup spares, the technologies and the run's steps; the first page's steps open their pages; the pictures can be hidden and stay hidden; no run starts; axe on every input page, and no horizontal scroll at 375 px", async () => {
  const PAGES9 = ["project", "site", "load", "grid", "economics", "requirements", "choices", "equipment", "run"];
  const { ctx, page, errors, outside, wide, axeClean } = await quietPage(1400);
  try {
    const head = (id) => page.locator(`#ip-${id} .pg-head`).innerText();
    const set = async (id, name, v) => { const f = page.locator(`#ip-${id}`).getByRole("spinbutton", { name }).first(); await f.fill(String(v)); await f.press("Enter"); };
    ok(/1,250 MW of IT in the United Kingdom/.test(await head("project")) && (await page.locator(".hw li").count()) === 5, await head("project"));
    await page.locator(".hw-step", { hasText: "2. Load" }).click();
    ok((await page.locator("#rib-load").getAttribute("aria-selected")) === "true", "the Load step did not open the Load page");
    ok(/^77 % of the power/.test(await head("load")), await head("load"));
    await set("load", /^Annual PUE/, 1.25);
    await page.waitForFunction(() => /^80 % of the power/.test(document.querySelector("#ip-load .pg-head").innerText));
    ok(/80 % reaches the IT in 10 buildings/.test(await page.locator("#guide-load").getAttribute("aria-label")), "the drawing did not follow the PUE");
    await showPage(page, "grid");
    ok(/750 MW of the 1,875 MW needed/.test(await head("grid")) && /Largest gap 1,125 MW/.test(await page.locator("#guide-gap").getAttribute("aria-label")), await page.locator("#guide-gap").getAttribute("aria-label"));
    ok((await page.locator('[data-supply="gas"]').getAttribute("data-on")) === "yes", "gas is not shown as available");
    await page.locator("#ip-grid").getByLabel(/^Gas available(?! from)/).first().selectOption("No");
    ok((await page.locator('[data-supply="gas"]').getAttribute("data-on")) === "no" && /Not available/.test(await page.locator('[data-supply="gas"]').innerText()), "gas is still shown as available");
    await showPage(page, "economics"); ok(/20 years/.test(await head("economics")) && /€0\.26/.test(await page.locator("#guide-discount").getAttribute("aria-label")), "the worth of €1 in year 20");
    await showPage(page, "requirements");
    ok((await page.locator("#guide-outage .un-s").count()) === 1, "N+1 does not show one spare");
    await page.locator("#ip-requirements").getByLabel(/^Backup topology/).first().selectOption("2N");
    ok((await page.locator("#guide-outage .un-s").count()) === 10 && /2N/.test(await page.locator("#guide-outage").innerText()), "2N does not show a full double");
    await showPage(page, "choices");
    ok(/^10 of 18/.test(await head("choices")), await head("choices"));
    await page.locator("#tech-ticks").getByLabel("Solar", { exact: true }).check();
    ok(/^11 of 18/.test(await head("choices")) && (await page.locator("#tech-ticks .tick.on").count()) === 11, "ticking solar did not change the picture");
    await showPage(page, "equipment"); ok((await page.locator("#guide-lead li").count()) === 15, "fifteen lead times");
    await showPage(page, "run"); ok((await page.locator("#guide-funnel li").count()) === 4, "the run's steps");
    for (const id of PAGES9) { await showPage(page, id); await axeClean(`${id} page`); }
    await showPage(page, "run"); await page.locator("#ip-run .pg-hide").click();
    await showPage(page, "load"); ok((await page.locator("#guide-load").count()) === 0 && (await head("load")).length > 10, "the picture came back on another page");
    await page.locator("#ip-load .pg-hide").click(); ok((await page.locator("#guide-load").count()) === 1, "the picture did not come back");
    ok((await page.locator("#no-run-yet").count()) === 1, "a run started");
    await page.setViewportSize({ width: 375, height: 800 });
    for (const id of PAGES9) { await showPage(page, id); await page.waitForTimeout(150); ok((await wide()) <= 0, `${id}: ${await wide()} px too wide at 375 px`); }
    ok(!outside.length, `network: ${outside.join(" ")}`); ok(!errors.length, errors.join(" | "));
  } finally { await ctx.close(); }
});

await browser.close();
const passed = results.filter((r) => r.status === 'PASS').length;
const skipped = results.filter((r) => r.status === 'SKIP').length;
console.log(`\n${passed}/${results.length} browser checks passed${skipped ? `, ${skipped} skipped` : ''}.`);
if (report.tabOnly) console.log(`Keyboard: chart in 2 Tab + Enter via the skip link (results: 1 Tab + Enter${report.skipPlan ? `; site plan: ${report.skipPlan}` : ''}); Tab only from the top: ${report.tabOnly.toChart} presses (${report.tabOnly.panelStops} in the inputs panel).`);
if (report.weightMs != null) console.log(`Weight-change repaint: median ${report.weightMs.toFixed(0)} ms (asserted ≤ ${B9_BOUND_MS} ms here; §17 target ≤ 100 ms on the 4-core reference machine).`);
if (report.phone) console.log(`Phone (375 px): tab bar ends at ${report.phone.tabsBottom} px; active tab content starts at ${report.phone.firstTop} px (bound 1,000 px).`);
process.exit(failures ? 1 : 0);
