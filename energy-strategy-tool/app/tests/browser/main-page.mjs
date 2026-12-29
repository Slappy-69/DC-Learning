// Browser checks B1 to B10, B31, B32 and B34 to B40: the desktop page in the light theme (keyboard, chart, table, chips,
// top five, report, study files, summary, breakevens, Monte Carlo, dispatch periods, map pin).
// Run by tests/browser-tests.mjs, in order; the shared helpers are in harness.mjs.

import { readFileSync as readFileBytes } from 'node:fs';
import {
  check, ok, AXE, openPage, STEADY, tradeoffsTab, showPage, selectView, showView, reveal, clickPreset, active, liveText, pinLat,
  axisValues, runAxe, axeLine, serious, verifyNeedsReviewContrast, reviewLine, report,
} from './harness.mjs';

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
  const u = { y: ys[ys.length - 1] };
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
export const B9_BOUND_MS = 300;
await check(`B9. A weight preset moves the pick without a re-run; repaint asserted ≤ ${B9_BOUND_MS} ms (median of 3, regression bound on this sandbox) and reported against the §17 target of 100 ms on the reference machine`, async () => {
  const { ctx, page } = await openPage({ change: STEADY });
  try {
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
  } finally { await ctx.close(); }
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
