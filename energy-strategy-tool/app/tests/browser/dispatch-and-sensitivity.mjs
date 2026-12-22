// Browser checks B22 to B27: the Dispatch and Sensitivity tabs, the results views on a phone, the skip links.
// Run by tests/browser-tests.mjs, in order; the shared helpers are in harness.mjs.

import {
  check, ok, AXE, openPage, selectView, pageWidths, active, runAxe, axeLine, serious, verifyNeedsReviewContrast,
  reviewLine, openDispatch, runTornado, openAllDetails, chartReadout,
} from './harness.mjs';

// ---------------------------------------------------------------------------
// Port slice (2026-10-18): Dispatch and Sensitivity tabs (phone width, keyboard readouts, axe light and dark), the
// five-tab bar (sideways scroll, ARIA keyboard pattern, skip links), the hosted page in a host-like document, the
// loading message without scripts and the startup-error display.
// ---------------------------------------------------------------------------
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
