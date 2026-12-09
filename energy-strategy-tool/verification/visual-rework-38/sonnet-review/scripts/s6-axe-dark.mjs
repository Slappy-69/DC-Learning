// Review script s6: axe (WCAG 2.x A/AA) on the Dispatch tab and with the option detail panel open, in light and dark; counts "incomplete" colour-contrast items; screenshots in dark.
import { launch, openPage, axeSrc } from './common.mjs';
import { writeFileSync } from 'node:fs';
const browser = await launch(); const out = [];
for (const scheme of ['light', 'dark']) {
  const { ctx, page } = await openPage(browser, { width: 1440, height: 900, colorScheme: scheme });
  const run = async (label) => {
    await page.addScriptTag({ path: axeSrc });
    const r = await page.evaluate(async () => { const x = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } }); return { v: x.violations.map((v) => `${v.impact} ${v.id} x${v.nodes.length} ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`), inc: x.incomplete.map((v) => `${v.id} x${v.nodes.length}`) }; });
    out.push(`${scheme} ${label}: violations ${JSON.stringify(r.v)}; incomplete ${JSON.stringify(r.inc)}`);
  };
  await page.locator('.top5').scrollIntoViewIfNeeded();
  await page.screenshot({ path: `../shots/s6-cards-${scheme}.png` });
  await page.locator('.top5-card .row-btn').first().click();
  await page.locator('.od-panel').waitFor();
  await page.screenshot({ path: `../shots/s6-detail-${scheme}.png` });
  await run('detail panel open');
  await page.keyboard.press('Escape');
  await page.getByRole('tab', { name: 'Dispatch', exact: true }).click();
  await page.waitForSelector('#dispatch-timeline');
  await page.locator('.ph-head').scrollIntoViewIfNeeded();
  await page.locator('#dispatch-timeline').screenshot({ path: `../shots/s6-phasing-${scheme}.png` });
  await page.locator('#dispatch-chart').screenshot({ path: `../shots/s6-hourly-${scheme}.png` });
  await run('Dispatch tab');
  await ctx.close();
}
await browser.close();
writeFileSync('../logs/s6-axe-dark.txt', out.join('\n')); console.log(out.join('\n'));
