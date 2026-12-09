// Review script s3: "Late" amber inside the window and red beyond it, on every screen, by changing the latest acceptable start.
// T1's leader starts building 1 nine months late. At 24 months (the default) it is inside the window; at 6 months it is beyond it.
import { launch, openPage, waitRun } from './common.mjs';
import { writeFileSync } from 'node:fs';
const browser = await launch();
const { ctx, page } = await openPage(browser, { width: 1440, height: 900 });
const out = {};
const snapshot = async (label) => {
  const s = {};
  s.cardBadges = await page.$$eval('.top5-card .late-block .badge-late', (bs) => bs.map((b) => ({ t: b.textContent.trim().slice(0, 70), beyond: b.classList.contains('badge-late-beyond') })));
  s.verdictChips = await page.$$eval('.verdict .vd-chips .badge', (bs) => bs.filter((b) => /Late|On plan/.test(b.textContent)).map((b) => ({ t: b.textContent.trim(), cls: [...b.classList].join(' ') })));
  s.rowMarks = await page.$$eval('.rl tbody tr[data-row-id] .rl-mk', (ms) => { const c = {}; for (const m of ms) { const t = m.textContent.replace(/\s+/g, ' ').trim(); if (/mo|✕|▲/.test(t) && !/^[✓i]/.test(t)) { const k = [...m.classList].filter((x) => x.startsWith('rl-mk-')).join('') + ' ' + t.slice(0, 20); c[k] = (c[k] || 0) + 1; } } return c; });
  s.pageSentence = await page.$$eval('.rl-allrows', (e) => e.map((x) => x.textContent.replace(/\s+/g, ' ').trim().slice(0, 160)));
  s.planCheckBadges = await page.$$eval('.plan-check .badge', (bs) => bs.map((b) => [...b.classList].filter((c) => c.startsWith('badge-')).join(' ') + ': ' + b.textContent.trim().slice(0, 20)));
  out[label] = s;
};
await snapshot('allowance24');
// change the allowance
await page.locator('#inputs-panel').getByLabel(/Latest acceptable start/).first().scrollIntoViewIfNeeded().catch(() => {});
const f = page.getByLabel(/Latest acceptable start/).first();
await f.fill('6'); await f.press('Enter'); await f.blur();
await page.waitForFunction(() => /Screening options|Running/.test(document.querySelector('.status').textContent), null, { timeout: 15000 }).catch(() => {});
await waitRun(page);
await snapshot('allowance6');
// Dispatch tab (phasing) for the leader
await page.getByRole('tab', { name: 'Dispatch', exact: true }).click();
await page.waitForSelector('#dispatch-timeline');
out.phasing6 = {
  statusBadge: await page.$$eval('.ph-status .badge', (bs) => bs.map((b) => [...b.classList].join(' ') + ': ' + b.textContent.trim().slice(0, 80))),
  arrows: await page.$$eval('#dispatch-timeline .ph-late, #dispatch-timeline .ph-late-bad', (e) => e.map((x) => x.getAttribute('class'))),
  key: await page.$$eval('.ph-key li', (e) => e.map((x) => x.textContent.trim()).filter((t) => /late/.test(t))),
};
await page.locator('#dispatch-timeline').screenshot({ path: '../shots/s3-phasing-allowance6.png' });
// back to 24
await page.getByRole('tab', { name: 'Options', exact: true }).click();
const g = page.getByLabel(/Latest acceptable start/).first(); await g.fill('24'); await g.press('Enter'); await g.blur();
await page.waitForFunction(() => /Screening options|Running/.test(document.querySelector('.status').textContent), null, { timeout: 15000 }).catch(() => {});
await waitRun(page);
await page.getByRole('tab', { name: 'Dispatch', exact: true }).click();
await page.waitForSelector('#dispatch-timeline');
out.phasing24 = {
  statusBadge: await page.$$eval('.ph-status .badge', (bs) => bs.map((b) => [...b.classList].join(' ') + ': ' + b.textContent.trim().slice(0, 80))),
  arrows: await page.$$eval('#dispatch-timeline .ph-late, #dispatch-timeline .ph-late-bad', (e) => e.map((x) => x.getAttribute('class'))),
};
await page.locator('#dispatch-timeline').screenshot({ path: '../shots/s3-phasing-allowance24.png' });
await ctx.close(); await browser.close();
writeFileSync('../logs/s3-late-colours.json', JSON.stringify(out, null, 1));
console.log(JSON.stringify(out, null, 1));
