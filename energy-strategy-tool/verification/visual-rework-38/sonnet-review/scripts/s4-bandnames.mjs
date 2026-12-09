// Review script s4: Dispatch tab for several options (found by searching names): are the band names in the right margin clipped,
// does the PPA band exist, and what does the legend / table say. Also screenshots the hourly chart and the phasing chart.
import { launch, openPage } from './common.mjs';
import { writeFileSync } from 'node:fs';
const browser = await launch();
const { ctx, page } = await openPage(browser, { width: 1440, height: 900 });
const out = [];
for (const q of ['PPA', 'Fuel cell', 'Rented', 'SMR', 'Gas turbine', 'Hydrogen']) {
  await page.getByRole('tab', { name: 'Options', exact: true }).click();
  const s = page.getByPlaceholder('Search names');
  await s.fill(q);
  await page.waitForTimeout(400);
  const n = await page.locator('.rl tbody tr[data-row-id] .row-btn').count();
  if (!n) { out.push({ q, found: 0 }); continue; }
  await page.locator('.rl tbody tr[data-row-id] .row-btn').first().click();
  await page.locator('.od-panel').waitFor();
  const name = await page.locator('.od-panel h3').innerText();
  await page.locator('.od-panel').getByRole('button', { name: /^Dispatch/ }).click();
  await page.waitForSelector('#dispatch-chart');
  await page.locator('#dispatch-chart').scrollIntoViewIfNeeded();
  const m = await page.evaluate(() => {
    const wrap = document.querySelector('#dispatch-chart'); const svg = wrap.querySelector('svg'); const sr = svg.getBoundingClientRect();
    const labels = [...svg.querySelectorAll('.sc-endlabel')].map((g) => { const t = g.querySelector('text'); const r = t.getBoundingClientRect(); return { band: g.dataset.band, text: t.textContent, right: Math.round(r.right - sr.left), svgW: Math.round(sr.width), clipped: r.right > sr.right + 0.5 }; });
    const bands = [...svg.querySelectorAll('path[data-band], g[data-band]')].map((x) => x.dataset.band);
    return { labels, svgW: Math.round(sr.width), mixKey: [...document.querySelectorAll('.dv-mix-key li')].map((l) => l.textContent.trim()) };
  });
  await page.locator('#dispatch-chart').screenshot({ path: `../shots/s4-hourly-${q.replace(/\W/g, '')}.png` });
  out.push({ q, name: name.slice(0, 120), ...m });
  await page.getByRole('tab', { name: 'Options', exact: true }).click();
  await s.fill('');
}
await ctx.close(); await browser.close();
writeFileSync('../logs/s4-bandnames.json', JSON.stringify(out, null, 1));
console.log(JSON.stringify(out.map((o) => ({ q: o.q, name: o.name, clipped: (o.labels || []).filter((l) => l.clipped).map((l) => `${l.text} (right ${l.right} of ${l.svgW})`), labels: (o.labels || []).map((l) => l.text) })), null, 1));
