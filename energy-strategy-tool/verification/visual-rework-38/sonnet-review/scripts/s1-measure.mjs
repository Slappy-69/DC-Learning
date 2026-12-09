// Review script s1: first screen, cards, options table and Compact/Full at 1440 x 900 (light), network requests, hover text on marks.
import { launch, openPage } from './common.mjs';
import { writeFileSync } from 'node:fs';
const out = {};
const browser = await launch();
const { ctx, page, requests, errors } = await openPage(browser, { width: 1440, height: 900 });
const box = (q) => page.evaluate((q) => { const el = document.querySelector(q); if (!el) return null; const r = el.getBoundingClientRect(); return { top: Math.round(r.top + scrollY), bottom: Math.round(r.bottom + scrollY), left: Math.round(r.left), right: Math.round(r.right), h: Math.round(r.height), w: Math.round(r.width) }; }, q);
out.firstScreen = { verdict: await box('.verdict'), map: await box('.map-card'), tabs: await box('.tabs'), header: await box('header'), runDetails: await box('details.run-details') };
out.runDetailsText = await page.locator('details.run-details > summary').innerText();
out.stripGone = await page.evaluate(() => !document.querySelector('.header-strip'));
await page.screenshot({ path: '../shots/s1-first-screen-1440.png' });
// cards
out.cards = await page.$$eval('.top5-card', (cs) => cs.map((c) => { const r = c.getBoundingClientRect(); return { h: Math.round(r.height), w: Math.round(r.width), top: Math.round(r.top + scrollY), left: Math.round(r.left) }; }));
await page.locator('.top5').scrollIntoViewIfNeeded();
await page.locator('.top5').screenshot({ path: '../shots/s1-cards.png' });
// options table, compact
const tbl = async () => page.evaluate(() => {
  const t = document.querySelector('.rl table'); const wrap = t.parentElement;
  const rows = [...t.querySelectorAll('tbody tr[data-row-id]')];
  const r = t.getBoundingClientRect();
  const first12 = rows.slice(0, 12); const last = first12[first12.length - 1].getBoundingClientRect(); const f = first12[0].getBoundingClientRect();
  return { tableW: Math.round(r.width), wrapClientW: wrap.clientWidth, wrapScrollW: wrap.scrollWidth, docScrollW: document.documentElement.scrollWidth, nRows: rows.length, first12H: Math.round(last.bottom - f.top), ids: rows.map((x) => x.dataset.rowId), rowH: rows.slice(0, 12).map((x) => Math.round(x.getBoundingClientRect().height)), wrapClass: wrap.className };
});
out.compact = await tbl();
await page.locator('.rl').scrollIntoViewIfNeeded();
await page.locator('.rl').screenshot({ path: '../shots/s1-options-compact.png' });
// every mark has hover text
out.marksNoTitle = await page.$$eval('.rl-mk', (ms) => ms.filter((m) => !m.getAttribute('title')).length);
out.marksTotal = await page.$$eval('.rl-mk', (ms) => ms.length);
out.markClasses = await page.$$eval('.rl-mk', (ms) => { const c = {}; for (const m of ms) { const k = [...m.classList].join(' ') + ' | ' + (m.querySelector('.mk') ? 'mark' : 'no-mark'); c[k] = (c[k] || 0) + 1; } return c; });
out.compactHeaders = await page.$$eval('.rl thead th', (ths) => ths.map((t) => t.textContent.trim()));
out.toolRow = await page.$$eval('.rl-tools > *', (els) => els.map((e) => (e.className || e.tagName) + ': ' + e.textContent.trim().slice(0, 60)));
out.pageFactSentence = await page.evaluate(() => { const el = document.querySelector('.rl-facts, .rl-said, .rl-page-facts'); return el ? el.textContent.trim().slice(0, 400) : null; });
// Full
await page.getByRole('button', { name: 'Full', exact: true }).click();
out.full = await tbl();
out.fullHeaders = await page.$$eval('.rl thead th', (ths) => ths.map((t) => t.textContent.trim()));
await page.getByRole('button', { name: 'Compact', exact: true }).click();
out.idsEqual = JSON.stringify(out.compact.ids) === JSON.stringify(out.full.ids);
// Compare how 50 rows/page: first page ids
out.network = { total: requests.length, nonLocal: requests.filter((u) => !/^(file|data|blob|about):/.test(u)) };
out.errors = errors;
await ctx.close(); await browser.close();
writeFileSync('../logs/s1-measure.json', JSON.stringify(out, null, 1));
console.log(JSON.stringify({ ...out, compact: { ...out.compact, ids: out.compact.ids.length }, full: { ...out.full, ids: out.full.ids.length } }, null, 1));
