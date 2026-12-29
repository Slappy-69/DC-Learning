// Browser checks B28 to B30 and B41 to B45: the hosted page, start-up errors, the Site tab shown or hidden, uploaded
// weather, nearby gas plants, the realism rebuild and the detailed map.
// Run by tests/browser-tests.mjs, in order; the shared helpers are in harness.mjs.

import { existsSync, writeFileSync, unlinkSync, readFileSync as readFileBytes } from 'node:fs';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { fakeEpw } from '../weather-tests.mjs';
import {
  ROOT, FILE, check, ok, AXE, browser, watchErrors, runEnded, startRunIfIdle, openPage, showPage, selectView, runNow,
  reveal, runAxe, axeLine, serious, pinLat, setPin,
} from './harness.mjs';

const HOSTED_FILE = join(ROOT, 'dist', 'energy-tool-hosted.html');
await check('B28. Hosted page (dist/energy-tool-hosted.html) inside a host-like document: no document wrapper of its own, loads, runs and shows results with no console errors; the run log is copied (or shown selected for copying), never downloaded', async () => {
  ok(existsSync(HOSTED_FILE), 'dist/energy-tool-hosted.html missing: run npm run build');
  const content = readFileBytes(HOSTED_FILE, 'utf8');
  ok(!/<!doctype|<html[\s>]|<head[\s>]|<body[\s>]/i.test(content.replace(/<script>[\s\S]*?<\/script>/g, '')), 'hosted page carries document tags');
  // The host adds the document: a doctype, head with charset and viewport, and a body holding the page content.
  const hostFile = join(tmpdir(), `host-${process.pid}.html`);
  writeFileSync(hostFile, `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body>${content}</body></html>`);
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  try { await ctx.grantPermissions(['clipboard-read', 'clipboard-write']); } catch { /* not grantable here: the fallback path is checked instead */ }
  const page = await ctx.newPage();
  const errors = watchErrors(page);
  const downloads = [];
  page.on('download', (d) => downloads.push(d.suggestedFilename()));
  const requests = [];
  page.on('request', (r) => requests.push(r.url()));
  try {
    await page.goto(pathToFileURL(hostFile).href, { waitUntil: 'load' });
    await startRunIfIdle(page);
    await runEnded(page, 180000);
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
  const html = readFileBytes(FILE, 'utf8');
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
  const errors = watchErrors(page), requests = [], downloads = [];
  page.on('request', (r) => requests.push(r.url()));
  page.on('download', (d) => downloads.push(d.suggestedFilename()));
  const ran = () => runEnded(page);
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
      ok(/Plan check/.test(pc) && /No contract date is entered \(Requirements\), so 24 months marks very late/.test(pc), `plan check: ${pc.slice(0, 160)}`);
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
        if (await c.locator('.tc-kind').count()) { kinds++; const kt = await c.locator('.tc-kind').innerText(); // Work package 50, decision 5: one card is always the cheapest workable strategy, with its own label.
          ok(/Step down|Stands on its own|Cheapest workable strategy/.test(kt), `card ${k + 1}: kind "${kt}"`); if (/Step down/.test(kt)) steps++; }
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
