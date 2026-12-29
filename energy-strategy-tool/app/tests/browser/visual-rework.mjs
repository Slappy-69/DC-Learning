// Browser checks B46 to B55: the visual rework, equipment, runs only when asked, the building designer.
// Run by tests/browser-tests.mjs, in order; the shared helpers are in harness.mjs.

import { readFileSync as readFileBytes } from 'node:fs';
import {
  check, ok, AXE, openPage, STEADY, showPage, selectView, showView, openSite, runPlan, runNow, reveal, active, runAxe, axeLine,
  serious, chartReadout, waitRunAfter,
} from './harness.mjs';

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
      // Work package 50 (decisions 6 and 7, owner's go-ahead of 2026-12-23): three figures always (LCOE, capex, carbon); the
      // hire bill stands after the capex when the option hires plant, and a second LCOE when its PPA loses money.
      const figs = (await c.locator('.tc-figs dt').allTextContents()).map((t) => t.trim());
      const vals = (await c.locator('.tc-figs dd').allTextContents()).map((t) => t.trim());
      ok(/^LCOE\|(LCOE without the PPA loss\|)?Capex\|(Hire of plant(, \d+ months)?\|)?Carbon$/.test(figs.join('|')), `card ${k + 1}: its figures are ${figs.join(' | ')}`);
      ok(vals.length === figs.length && vals.every((t) => /\d/.test(t)), `card ${k + 1}: a figure without a number: ${vals.join(' | ')}`);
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

await check('B70. Work package 50 (owner, 2026-12-23): the tick box "Also show options that do not power the whole campus (N)" is off when the results open and always shows its number; off, the options table and the trade-off chart leave those options out; ticked by keyboard, they come in below every option that powers the campus, on all views at once, with no new run; and the table still draws in full rows with "Not dominated" on', async () => {
  const { ctx, page, errors } = await openPage({ width: 1440, height: 900, change: STEADY }); // the launch study at the steady pace: some options power every building, some do not
  const num = (t) => Number(String(t).replace(/[^\d]/g, ''));
  const box = () => page.locator('.campus-tick input').first();
  const total = async () => num(await page.getByRole('group', { name: 'Which options to list' }).getByRole('button', { name: /^All / }).innerText());
  const chart = async () => { await selectView(page, 'tradeoffs'); await page.waitForSelector('#tradeoffs-chart'); return num(/([\d,]+) of [\d,]+|([\d,]+) options/.exec((await page.locator('section.pareto').innerText()).replace(/\s+/g, ' '))?.[0].split(' ')[0] || 0); };
  try {
    ok(!(await box().isChecked()), 'the box is ticked when the results open');
    const N = num(/\(([\d,]+)\)$/.exec((await page.locator('.campus-tick label').first().innerText()).trim())[1]);
    ok(N > 0, 'the case has no option that leaves a building without power');
    const off = await total(), ranks = () => page.locator('table.rank-table tbody tr[data-row-id]').evaluateAll((trs) => trs.map((r) => [Number(r.children[0].textContent), /of \d+ buildings|Not built/.test(r.textContent)]));
    const run0 = await page.locator('.run-pill').first().innerText();
    await selectView(page, 'overview');
    ok(!(await box().isChecked()), 'ticked on the Overview');
    await box().focus(); await page.keyboard.press('Space');
    ok(await box().isChecked(), 'the space bar did not tick the box');
    await selectView(page, 'options');
    ok(await box().isChecked(), 'the box is not shared between the views');
    const on = await total();
    ok(on === off + N, `${off} options without the box, ${on} with it, but it says ${N}`);
    // The last page: the options it brought in, ranked below all the others.
    const pager = page.getByRole('navigation', { name: 'Pages' });
    const last = () => page.evaluate(() => { const b = [...document.querySelectorAll('nav[aria-label="Pages"] button')].find((x) => x.textContent.trim() === 'Next'); return !b || b.disabled; });
    for (let k = 0; k < 200 && !(await last()); k++) await pager.getByRole('button', { name: 'Next' }).click();
    const end = await ranks();
    ok(end.length && end.every(([r, part]) => part && r > off), `the last page: ${JSON.stringify(end.slice(0, 3))}, ${off} options power the campus`);
    ok((await page.locator('.run-pill').first().innerText()) === run0, 'the box started a run');
    const c1 = await chart();
    await box().click();
    const c0 = await chart();
    ok(!(await box().isChecked()) && (c1 === 0 || c0 < c1), `the chart: ${c1} points with the box, ${c0} without`);
    await selectView(page, 'options');
    ok(await total() === off, 'the table did not go back');
    await page.getByRole('group', { name: 'Which options to list' }).getByRole('button', { name: /^Not dominated/ }).click();
    await page.getByRole('group', { name: 'Rows: compact or full' }).getByRole('button', { name: 'Full', exact: true }).click();
    ok(await page.locator('table.rank-table tbody tr[data-row-id]').count() > 0, 'no full rows with "Not dominated" on');
    ok(errors.length === 0, errors.join(' | '));
    return `${off.toLocaleString('en-GB')} options power the campus, ${N} do not; with the box ${on.toLocaleString('en-GB')}, the last page ranks #${end[0][0]} to #${end[end.length - 1][0]}; chart ${c0} → ${c1}`;
  } finally { await ctx.close(); }
});
