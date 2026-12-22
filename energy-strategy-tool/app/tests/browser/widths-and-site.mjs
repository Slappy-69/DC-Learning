// Browser checks B33 and B11 to B21: the dark theme, tablet and phone widths, and the Site tab.
// Run by tests/browser-tests.mjs, in order; the shared helpers are in harness.mjs.

import { writeFileSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  check, ok, AXE, openPage, selectView, siteTab, openSite, openDetails, openAllSiteDetails, runNow, waitSiteRerun,
  pageWidths, reveal, active, runAxe, axeLine, serious, verifyNeedsReviewContrast, reviewLine, report,
} from './harness.mjs';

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
  await page.locator('#tab-options').focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.waitForSelector('.site-views');
  await openDetails(page);
  ok((await active(page)).id === 'tab-site', 'ArrowRight × 3 from Options (Trade-offs, Compare, Site) did not focus the Site tab');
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
  await openAllSiteDetails(page);
  const out = [];
  out.push(await runAxe(page, `Site tab, leader (${colorScheme})`));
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

await check('B20. Site tab at 1400, 1000 and 375 px: no horizontal page scroll with the option selector listing every screened option (the best 2,000 when more were screened, work package 23); the closed selector shows its full name as the title', async () => {
  const { ctx, page, errors } = await openPage({ width: 1400, height: 900, siteBeta: true });
  await openSite(page);
  const screened = Number(((await page.locator('.run-facts').textContent()).match(/([\d,]+) screened/) || [])[1].replace(/,/g, ''));
  const out = [];
  let first = null;
  for (const w of [1400, 1000, 375]) {
    await page.setViewportSize({ width: w, height: w < 768 ? 812 : 900 });
    await page.waitForTimeout(400);
    const r = await page.evaluate(() => {
      const s = document.querySelector('#site3d-option'); const b = s.getBoundingClientRect();
      return { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, left: Math.round(b.left), right: Math.round(b.right), n: s.options.length, title: s.title, text: s.options[s.selectedIndex].textContent.replace(/\s+/g, ' ').trim(), longest: Math.max(...[...s.options].map((o) => o.textContent.length)) };
    });
    ok(r.sw <= r.cw, `${w} px: scrollWidth ${r.sw} > clientWidth ${r.cw}`);
    ok(r.right <= r.cw, `${w} px: the selector ends at ${r.right} px`);
    ok(r.n === Math.min(screened, 2000), `${w} px: the selector lists ${r.n} options, ${screened} screened`);
    ok(r.title.replace(/\s+/g, ' ').trim() === r.text, `${w} px: title "${r.title}" ≠ selected "${r.text}"`);
    if (!first) first = r;
    out.push(`${w} px: ${r.sw}/${r.cw}, selector ${r.left}–${r.right} px`);
  }
  await ctx.close();
  ok(errors.length === 0, errors.join(' | '));
  return `scrollWidth/clientWidth ${out.join('; ')}; ${first.n} options listed of ${screened.toLocaleString('en-GB')} screened, longest label ${first.longest} characters; the title holds the full selected name.`;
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
