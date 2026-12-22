// Browser checks B56 to B63: the sizing search, the site picture, the site in 3D, the pages before any run.
// Run by tests/browser-tests.mjs, in order; the shared helpers are in harness.mjs.

import { pathToFileURL } from 'node:url';
import {
  FILE, check, ok, browser, watchErrors, openPage, showPage, selectView, siteTab, openSite, openDetails, runAxe, serious,
  waitRunAfter,
} from './harness.mjs';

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
      await page.locator('.site-views button[data-view="onsite"]').click();
      await page.waitForSelector('#bd-site-plan');
      const fit = (await page.locator('#bd-onsite-fit').innerText()).replace(/\s+/g, ' ');
      ok(/fits inside the site's buildable area/.test(fit), `fit: ${fit}`);
      ok(/substation sits nearest the grid POC, about [\d,]+ m from it/.test(await page.locator('.bd-onsite').innerText()), 'no substation distance');
      const labels = (await page.locator('#bd-site-plan .sp-label').allTextContents()).map((t) => t.trim());
      for (let i = 1; i <= 10; i++) ok(labels.includes(`B${i}`), `no B${i} on the plan: ${labels.join(',')}`);
      ok(labels.includes('Sub'), 'no substation label');
      // The leader's supporting infrastructure, laid out by the run (OPEN-QUESTIONS 350): its plant round the campus.
      ok(await page.locator('.bd-onsite').getAttribute('data-from-run') === 'yes', 'the leader\'s plant was not laid out by the run');
      const plantLine = (await page.locator('#bd-onsite-plant').innerText()).replace(/\s+/g, ' ');
      ok(/^✓ The leader's supporting infrastructure: \d+ compounds round the campus, all on the site/.test(plantLine) && labels.includes('Grid substation') && labels.includes('Engines'), `plant: ${plantLine}; labels ${labels.join(',')}`);
      ok(await page.locator('#bd-onsite-plant-t tbody tr').count() >= 5 && await page.locator('#onsite-option').inputValue() === await page.locator('#onsite-option option').first().getAttribute('value'), 'no plant table, or the list does not start on the leader');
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
      // Work package 45: the site area is on the Site tab of the inputs; the plan stays on Results, Site plan.
      await showPage(page, 'site');
      const area = page.locator('#ip-site').getByRole('spinbutton', { name: /^Site area/ }).first();
      await area.fill('60');
      await area.press('Enter');
      await showPage(page, 'results');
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
    ok(await page.locator('.site-stale').count() === 1, 'the results should be out of date after the boundary changed');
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
      await page.waitForSelector('#site3d canvas', { timeout: 30000 });
      // The leader's site came with the run (OPEN-QUESTIONS 350).
      ok(await page.locator('.s3-panel').getAttribute('data-from-run') === 'yes', 'the leader\'s 3D site was not laid out by the run');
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
      await page.locator('#site3d-engines').selectOption('yards'); await page.waitForFunction(() => !/units beside th/.test(document.querySelector('#s3-table').innerText), null, { timeout: 30000 });
      await page.locator('#site3d-engines').selectOption('halls'); await page.waitForFunction(() => /413 units beside th/.test(document.querySelector('#s3-table').innerText), null, { timeout: 30000 });
      const t0 = await page.locator('#s3-table').innerText();
      const other = await page.locator('#site3d-option option').evaluateAll((os) => (os.find((o) => /battery|turbine|Fuel cell/i.test(o.textContent)) || os[Math.min(os.length - 1, 40)]).value);
      await page.locator('#site3d-option').selectOption(other);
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

// The Site tab before a run (owner, 2026-12-19; OPEN-QUESTIONS 355).
await check("B60. Before any run the ribbon Site page holds the site plan, the 3D site, the buildings and the building designer, with no option picker and no duplicated ids, and opening them starts no run; after \"Run simulation\" the Site page points to Results, Site plan", async () => {
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(60000);
  const errors = watchErrors(page);
  try {
    await page.goto(pathToFileURL(FILE).href, { waitUntil: "load" });
    await page.waitForSelector("#no-run-yet", { state: "attached" });
    await showPage(page, "site");
    await page.waitForSelector("#site-plan", { state: "attached" });
    ok(/No option to show yet/.test(await page.locator(".site").innerText()), "no note that the plant layout appears after the run");
    ok((await page.locator("#site3d-option, #onsite-option").count()) === 0, "run-only parts are shown with no run");
    const dup = () => page.evaluate(() => { const c = {}; document.querySelectorAll("[id]").forEach((e) => { c[e.id] = (c[e.id] || 0) + 1; }); return Object.keys(c).filter((k) => c[k] > 1); });
    for (const v of ["site3d", "onsite", "building", "schedule", "plant", "compare"]) {
      await page.locator(`.site-views button[data-view="${v}"]`).click();
      await page.waitForTimeout(400);
      const d = await dup();
      ok(!d.length, `duplicated ids on ${v}: ${d.join(", ")}`);
    }
    await page.locator(".site-views button[data-view=\"onsite\"]").click();
    ok(await page.locator("#bd-onsite-noplant").isVisible(), "buildings on the site: no note about the missing plant");
    ok((await page.locator("#no-run-yet").count()) === 1, "looking at the Site page started a run");
    ok(errors.length === 0, errors.join(" | "));
    await page.locator("#run-now").click();
    await page.waitForFunction(() => { const t = (document.querySelector(".status") || {}).textContent || ""; return /Last run/.test(t) && !/Screening options/.test(t); }, null, { timeout: 420000, polling: 250 });
    await showPage(page, "site");
    ok((await page.locator("#site-plan").count()) === 0, "the site plan is still on the Site page after the run");
    await page.getByRole("button", { name: "Open the site plan" }).click();
    await page.waitForSelector(".site-views");
    await page.locator('.site-views button[data-view="site3d"]').click(); // the view chosen before the run is kept
    await page.waitForSelector(".site-details");
    await openDetails(page);
    await page.waitForSelector("#site-plan", { state: "visible" });
    ok((await siteTab(page).getAttribute("aria-selected")) === "true", "the button did not open Results, Site plan");
    ok(errors.length === 0, errors.join(" | "));
  } finally { await ctx.close(); }
  return "six views before the run; the Site page points to Results after it";
});

// "Run with the IT load that fits" (owner, 2026-12-21; OPEN-QUESTIONS 356). A 450 m square at the launch study pin holds
// its ten buildings only at a smaller size.
await check("B61. With an outline too small for the typed load, the Site page says what fits before any run; ticked, the run uses the smaller load and the results say so; the typed load is unchanged; unticking makes the results out of date", async () => {
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(120000);
  const errors = watchErrors(page);
  let said = "";
  try {
    await page.goto(pathToFileURL(FILE).href, { waitUntil: "load" });
    await page.waitForSelector("#no-run-yet", { state: "attached" });
    await showPage(page, "site");
    await page.waitForSelector("#site-plan", { state: "attached" });
    ok((await page.locator("#fit-load").count()) === 0, "the tick box is shown with no outline");
    const pin = await page.evaluate(() => { const v = (re) => { const l = [...document.querySelectorAll("label")].find((x) => re.test(x.textContent)); const i = l && (l.control || document.getElementById(l.htmlFor)); return i ? Number(i.value) : null; }; return [v(/latitude/i), v(/longitude/i)]; });
    ok(Number.isFinite(pin[0]) && pin[0] !== null, "no pin latitude found on the page");
    const d = 450 / 111320, e = 450 / (111320 * Math.cos(pin[0] * Math.PI / 180));
    const corners = [[pin[0], pin[1]], [pin[0], pin[1] + e], [pin[0] + d, pin[1] + e], [pin[0] + d, pin[1]]].map((q) => q.map((x) => x.toFixed(6)).join(", ")).join("\n");
    await page.evaluate(() => document.querySelectorAll(".site details").forEach((x) => { x.open = true; }));
    const button = page.getByRole("button", { name: "Use these corners as the boundary" });
    await button.locator("xpath=ancestor::div[.//textarea][1]").locator("textarea").fill(corners);
    await button.click();
    await page.waitForFunction(() => /This outline holds/.test((document.getElementById("fit-load-note") || {}).textContent || ""), null, { timeout: 120000, polling: 250 });
    said = (await page.locator("#fit-load-note").innerText()).replace(/\s+/g, " ");
    ok(!(await page.locator("#fit-load").isChecked()), "the tick box starts ticked");
    await page.locator("#fit-load").check();
    await page.locator("#run-now").click();
    const ran = () => page.waitForFunction(() => { const t = (document.querySelector(".status") || {}).textContent || ""; return /Last run/.test(t) && !/Screening options/.test(t); }, null, { timeout: 420000, polling: 250 });
    await ran();
    ok(await page.locator("#fitted-note").isVisible(), "the results do not say the load was fitted");
    ok((await page.locator("#stale-note").count()) === 0, "the fitted run is shown as out of date");
    await showPage(page, "load");
    ok(/1250|1,250/.test(await page.locator("#ip-load").innerText() + (await page.locator("#ip-load input").evaluateAll((a) => a.map((x) => x.value).join(" ")))), "the typed load changed");
    await showPage(page, "results");
    await page.locator("#tab-site").click();
    await page.locator("#fit-load").uncheck();
    await page.waitForSelector("#stale-note");
    ok(errors.length === 0, errors.join(" | "));
  } finally { await ctx.close(); }
  return said.slice(0, 140);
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

await check("B62. The Load page draws the load by month and over one year before any run, each with a table, with no horizontal scroll at 375 px", async () => {
  for (const width of [1400, 375]) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    try {
      await page.goto(pathToFileURL(FILE).href, { waitUntil: "load" });
      await showPage(page, "load");
      await page.waitForSelector("#load-ramp-chart");
      ok((await page.locator("#load-ramp-chart path").count()) === 2 && (await page.locator("#load-year-chart path").count()) === 2, "a graph has no lines");
      await page.locator(".load-charts summary").last().click();
      ok((await page.locator(".load-charts details[open] tbody tr").count()) === 12, "the year table has not twelve months");
      const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
      ok(sw <= cw, `horizontal scroll ${sw}/${cw}`);
      ok(errors.length === 0, errors.join(" | "));
    } finally { await ctx.close(); }
  }
});
