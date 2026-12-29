// Browser checks B56 to B65: the sizing search, the site picture, the site in 3D, the pages before any run, past grid
// prices, street packs and the pictures on the input pages.
// Run by tests/browser-tests.mjs, in order; the shared helpers are in harness.mjs.

import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import {
  ROOT, FILE, AXE, check, ok, browser, openPage, STEADY, showPage, selectView, openSite, openDetails, runPlan, runAxe, serious,
  waitRunAfter, pinLat,
} from './harness.mjs';

await check('B56. Sizing search (work package 44, OPEN-QUESTIONS 2 and 304): T1 runs with the search by default; the options table tags a size the search found "sized by search", with what changed on hover, and its detail says what the search did and that the menu stays as the cross-check; the run notes say what the search did; the run settings show "How options are sized" on the search and the count limit 2,000 ("a setting to be tuned"); "Menu sizes only" and a run give the menu alone, with no tag and a note that the search is off; axe light and dark', async () => {
  const out = [];
  for (const colorScheme of ['light', 'dark']) {
    const { ctx, page, errors } = await openPage({ width: 1440, height: 900, colorScheme, change: STEADY });
    try {
      await selectView(page, 'options');
      const row = page.locator('table.rank-table tbody tr[data-row-id]', { has: page.locator('.rl-tag-search') }).first();
      await row.waitFor({ timeout: 30000 });
      const title = await row.locator('.rl-tag-search').getAttribute('title');
      // The first size on the page found by the search can be of any kind the search moves (search.js WHAT): a battery until
      // work package 50, the PPA's share of the load since the losses of a PPA count in the cost (decision 6).
      const what = (/^Sized by the search: (battery|PPA coverage|solar \(share of what the menu fits\)|wind \(share of the turbines that fit\)) \S.* → \S/.exec(title || '') || [])[1];
      ok(what, `tag title: ${title}`);
      await row.locator('.row-btn').scrollIntoViewIfNeeded();
      await row.locator('.row-btn').click();
      await page.waitForSelector('.od-panel section.detail h3');
      const para = (await page.locator('.od-panel .od-search').innerText()).replace(/\s+/g, ' ');
      ok(/^Sized by the search\. It started from the menu.s best size of this technology mix \(now #\d+/.test(para) && para.toLowerCase().includes(`changed: ${what.toLowerCase()}`) && /cross-check/.test(para), `detail: ${para.slice(0, 220)}`);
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
      await runPlan(page); // its power plant is drawn round the campus
      await page.locator('.site-views button[data-view="onsite"]').click();
      await page.waitForSelector('#bd-site-plan');
      const fit = (await page.locator('#bd-onsite-fit').innerText()).replace(/\s+/g, ' ');
      ok(/fits inside the site's buildable area/.test(fit), `fit: ${fit}`);
      ok(/substation sits nearest the grid POC, about [\d,]+ m from it/.test(await page.locator('.bd-onsite').innerText()), 'no substation distance');
      const labels = (await page.locator('#bd-site-plan .sp-label').allTextContents()).map((t) => t.trim());
      for (let i = 1; i <= 10; i++) ok(labels.includes(`B${i}`), `no B${i} on the plan: ${labels.join(',')}`);
      ok(labels.includes('Sub'), 'no substation label');
      // The site plan's power plant round the campus (OPEN-QUESTIONS 350 and 365).
      const plantLine = (await page.locator('#bd-onsite-plant').innerText()).replace(/\s+/g, ' ');
      ok(/^✓ Power plant: \d+ compounds round the campus, all on the site/.test(plantLine) && labels.includes('Grid substation') && labels.includes('Engines'), `plant: ${plantLine}; labels ${labels.join(',')}`);
      ok(await page.locator('#bd-onsite-plant-t tbody tr').count() >= 5, 'no plant table');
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
      const area = page.locator('#ip-site').getByRole('spinbutton', { name: /^Site area/ }).first();
      await area.fill('60');
      await area.press('Enter');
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
    ok(await page.locator('#stale-note').count() === 1, 'the results should be out of date after the boundary changed');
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
      await runPlan(page);
      await page.waitForSelector('#site3d canvas', { timeout: 30000 });
      ok(await page.locator('#site-verdict').getAttribute('data-fits') === 'yes', 'the opening study does not fit');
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
      await page.locator('.spl-more').evaluate((d) => { d.open = true; }); await page.locator('#site3d-engines').selectOption('yards'); ok(/Out of date/.test(await page.locator('#site-plan-status').innerText()), 'a changed design is not said to be out of date'); await runPlan(page); await page.waitForFunction(() => !/units beside th/.test(document.querySelector('#s3-table').innerText), null, { timeout: 30000 });
      await page.locator('#site3d-engines').selectOption('halls'); await runPlan(page); await page.waitForFunction(() => /413 units beside th/.test(document.querySelector('#s3-table').innerText), null, { timeout: 30000 });
      const t0 = await page.locator('#s3-table').innerText();
      const other = await page.locator('#spl-plant optgroup option').evaluateAll((os) => (os.find((o) => /battery|turbine|Fuel cell/i.test(o.textContent)) || os[Math.min(os.length - 1, 40)]).value);
      await page.locator('#spl-plant').selectOption(other); await runPlan(page);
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

// The Site page on its own (owner, 2026-12-22; OPEN-QUESTIONS 365).
const freshPage = async () => {
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } }), page = await ctx.newPage(), errors = [];
  page.setDefaultTimeout(120000);
  page.on("console", (m) => { if (m.type() === "error") errors.push(`console: ${m.text()}`); });
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  await page.goto(pathToFileURL(FILE).href, { waitUntil: "load" });
  await page.waitForSelector("#no-run-yet", { state: "attached" });
  await showPage(page, "site");
  await page.waitForSelector("#run-site-plan");
  return { ctx, page, errors };
};
await check("B60. The Site page needs no simulation: \"Run site plan\" draws the campus in 3D and says everything fits, starts no simulation and is there after a look at another page; the six views have no duplicated ids; a changed design makes the plan out of date and closes its load buttons", async () => {
  const { ctx, page, errors } = await freshPage();
  let ms = "";
  try {
    ok((await page.locator("#site-verdict").count()) === 0 && (await page.locator("#site3d").count()) === 0, "a plan is shown before one was run");
    ok((await page.locator("#spl-plant optgroup").count()) === 0, "options are listed with no simulation");
    await runPlan(page);
    ms = await page.locator(".spl").getAttribute("data-ms");
    ok(await page.locator("#site-verdict").getAttribute("data-fits") === "yes" && /Everything fits/.test(await page.locator(".sv-title").innerText()), "the opening study is not said to fit");
    await page.waitForSelector("#site3d canvas");
    ok((await page.locator("#run-full").count()) === 1 && (await page.locator("#run-smaller, #run-fewer").count()) === 0, "a smaller load is offered when everything fits");
    ok((await page.locator("#no-run-yet").count()) === 1, "the site plan started a simulation");
    await showPage(page, "load"); await showPage(page, "site");
    ok((await page.locator("#site-verdict").count()) === 1, "the plan is lost after a look at another page");
    const dup = () => page.evaluate(() => { const c = {}; document.querySelectorAll("[id]").forEach((e) => { c[e.id] = (c[e.id] || 0) + 1; }); return Object.keys(c).filter((k) => c[k] > 1); });
    for (const v of ["onsite", "building", "schedule", "plant", "compare", "site3d"]) {
      await page.locator(`.site-views button[data-view="${v}"]`).click();
      await page.waitForTimeout(400);
      const d = await dup();
      ok(!d.length, `duplicated ids on ${v}: ${d.join(", ")}`);
    }
    await page.locator("#spl-mweach").fill("100"); await page.locator("#spl-mweach").press("Enter");
    ok(/Out of date/.test(await page.locator("#site-plan-status").innerText()) && await page.locator("#run-full").isDisabled(), "an old plan can still be run");
    ok(errors.length === 0, errors.join(" | "));
  } finally { await ctx.close(); }
  return `plan made in ${ms} ms, no simulation started`;
});

await check("B61. Fourteen buildings do not fit: the page says so and offers the full load, the load that fits and fewer buildings; the load that fits becomes the study's load and starts the simulation; the design and its plan stay as they were; an option of the results can lend its plant", async () => {
  const { ctx, page, errors } = await freshPage();
  let said = "";
  try {
    await page.locator("#spl-buildings").fill("14"); await page.locator("#spl-buildings").press("Enter");
    await runPlan(page);
    ok(await page.locator("#site-verdict").getAttribute("data-fits") === "no" && /It does not all fit/.test(await page.locator(".sv-title").innerText()), "fourteen buildings are said to fit");
    const btn = (id) => page.locator(id).innerText();
    ok(/1,750 MW/.test(await btn("#run-full")), await btn("#run-full"));
    said = `${await btn("#run-smaller")}; ${await btn("#run-fewer")}`.replace(/\s+/g, " ");
    const mw = Number(/([\d,.]+) MW/.exec(await btn("#run-smaller"))[1].replace(/,/g, ""));
    ok(mw > 0 && mw < 1750, said);
    await page.locator("#run-smaller").click();
    await page.waitForFunction(() => { const t = (document.querySelector(".status") || {}).textContent || ""; return /Last run/.test(t) && !/Screening options/.test(t); }, null, { timeout: 420000, polling: 250 });
    ok((await page.locator("#stale-note").count()) === 0, "the results are out of date after the run");
    ok(await page.locator("#rib-results").getAttribute("aria-selected") === "true", "the results are not shown");
    await showPage(page, "load");
    const vals = await page.locator("#ip-load input").evaluateAll((a) => a.map((x) => x.value));
    ok(vals.some((v) => Number(v) === mw) && vals.includes("14"), `the Load page does not hold ${mw} MW and 14 buildings: ${vals.slice(0, 6).join(", ")}`);
    await showPage(page, "site");
    ok(await page.locator("#spl-buildings").inputValue() === "14" && await page.locator("#spl-mweach").inputValue() === "125" && /Up to date/.test(await page.locator("#site-plan-status").innerText()), "the design changed with the load");
    const opt = await page.locator("#spl-plant optgroup option").first().getAttribute("value");
    await page.locator("#spl-plant").selectOption(opt);
    await runPlan(page);
    ok(/The option/.test(await page.locator("#s3-table thead").innerText()), "the option's plant is not drawn");
    ok((await page.locator("#stale-note").count()) === 0, "the site plan made the results out of date");
    ok(errors.length === 0, errors.join(" | "));
  } finally { await ctx.close(); }
  return said;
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

await check("B62. The Load page draws the load by month beside the first inputs and a day at full build (IT load, facility demand, PUE, temperature) before any run, each with a table, with no horizontal scroll at 375 px", async () => {
  for (const width of [1400, 375]) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    try {
      await page.goto(pathToFileURL(FILE).href, { waitUntil: "load" });
      await showPage(page, "load");
      await page.waitForSelector("#load-ramp-chart");
      ok((await page.locator("#load-ramp-chart path").count()) === 2, "the ramp graph has no lines");
      for (const id of ["day-it", "day-demand", "day-pue", "day-temp"]) ok((await page.locator(`#${id} svg path`).count()) >= 2, `${id} has no lines`);
      await page.locator("#day-it summary").click();
      ok((await page.locator("#day-it details[open] tbody tr").count()) === 24, "the day table has not 24 hours");
      ok((await page.getByText("Demand flexibility", { exact: false }).locator("visible=true").count()) === 0, "demand flexibility shows while it is off");
      const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
      ok(sw <= cw, `horizontal scroll ${sw}/${cw}`);
      ok(errors.length === 0, errors.join(" | "));
    } finally { await ctx.close(); }
  }
});

await check("B63. The Grid page shows real past prices for the site's country, says the simulation does not use them, has no serious or critical axe violation and no horizontal scroll at 375 px", async () => {
  for (const width of [1400, 375]) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    try {
      await page.goto(pathToFileURL(FILE).href, { waitUntil: "load" });
      await showPage(page, "grid");
      await page.waitForSelector("#grid-prices");
      ok(/does not use these prices/.test(await page.locator("#grid-prices").innerText()), "no note that the run does not use them");
      for (const id of ["gp-months", "gp-day", "gp-duration"]) ok((await page.locator(`#${id} svg path`).count()) >= 1, `${id} has no line`);
      ok((await page.locator("#gp-heat tbody tr").count()) === 12 && (await page.locator("#gp-rank li.on").count()) === 1, "heat map or ranking");
      const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
      ok(sw <= cw, `horizontal scroll ${sw}/${cw}`);
      if (AXE && width > 400) {
        const r = await runAxe(page, "Grid page");
        const bad = serious(r).map((v) => `${v.impact} ${v.id} ×${v.nodes} (${v.target}) ${v.msg}`);
        ok(bad.length === 0, bad.join(" | "));
      }
      ok(errors.length === 0, errors.join(" | "));
    } finally { await ctx.close(); }
  }
});

// Street packs and the pictures on the input pages (owner, 2026-12-22; OPEN-QUESTIONS 372 and 373). Neither needs a run.
const quietPage = async (width, height = 900) => {
  const ctx = await browser.newContext({ viewport: { width, height } }), page = await ctx.newPage(), errors = [], outside = [];
  page.setDefaultTimeout(30000);
  page.on("console", (m) => { if (m.type() === "error") errors.push(`console: ${m.text()}`); });
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("request", (r) => { if (!/^(file|data|blob):/.test(r.url())) outside.push(r.url()); });
  await page.goto(pathToFileURL(FILE).href, { waitUntil: "load" });
  await page.waitForSelector("#map-picker");
  const wide = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const axeClean = async (label) => { if (!AXE) return; const bad = serious(await runAxe(page, label)).map((v) => `${label}: ${v.impact} ${v.id} ×${v.nodes} (${v.target}) ${v.msg}`); ok(bad.length === 0, bad.join(" | ")); };
  return { ctx, page, errors, outside, wide, axeClean };
};
await check("B64. Street packs: the map has no streets until a pack is opened from the computer; a wrong file is refused in plain words; the pack's streets, buildings and names are drawn with one OpenStreetMap credit; a click places the pin to about a metre, the map zooms in to single buildings, streets switch off and on, and the pack closes; no network request at any time; axe and 375 px", async () => {
  const PACK = join(ROOT, "tests", "fixtures", "pego-streets.pmtiles"), out = [];
  for (const width of [1400, 375]) {
    const { ctx, page, errors, outside, wide, axeClean } = await quietPage(width);
    try {
      const map = page.locator("#map-picker"), streets = page.locator("#street-map"), said = () => page.locator(".map-packs").innerText();
      ok((await streets.count()) === 0 && (await page.locator(".map-credit").count()) === 0 && (await page.locator("#streets-toggle").count()) === 0, "streets before a pack was opened");
      await page.locator("#street-pack-file").setInputFiles({ name: "holiday.pmtiles", mimeType: "application/octet-stream", buffer: Buffer.from("not a map ".repeat(3000)) });
      await page.waitForFunction(() => /is not a street pack/.test(document.querySelector(".map-packs").innerText));
      ok((await streets.count()) === 0, "a wrong file switched the streets on");
      await page.locator("#street-pack-file").setInputFiles(PACK);
      await page.waitForFunction(() => { const c = document.querySelector("#street-map"); return c && Number(c.dataset.squares) > 0; });
      ok(/site is outside this street pack \(Pego test area, Portugal\)/.test(await said()) && /map data of 2026-12-22, 0\.3 MB/.test(await said()), await said());
      ok((await page.locator(".map-credit").innerText()) === "© OpenStreetMap contributors", "the credit line");
      ok((await page.locator("#streets-toggle").getAttribute("aria-pressed")) === "true", "the Streets button is not pressed");
      // The picture itself: many shades, not one flat colour.
      const shades = await streets.evaluate((c) => { const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data, s = new Set(); for (let i = 0; i < d.length; i += 28) s.add((d[i] >> 3) * 1024 + (d[i + 1] >> 3) * 32 + (d[i + 2] >> 3)); return s.size; });
      ok(shades > 20 && Number(await streets.getAttribute("data-shapes")) > 50, `${shades} shades, ${await streets.getAttribute("data-shapes")} shapes`);
      await map.scrollIntoViewIfNeeded();
      const b = await map.boundingBox();
      await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
      await page.waitForFunction(() => /Pin 39\.46\d+° N, 8\.11\d+° W: Portugal/.test(document.querySelector(".map-where").innerText));
      await page.getByRole("button", { name: "Zoom to the site" }).click();
      for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Zoom in" }).click();
      await page.waitForFunction(() => /^(10|20|50) m$/.test(document.querySelector(".map-scale").innerText.trim()));
      await page.waitForFunction(() => Number(document.querySelector("#street-map").dataset.squares) > 0);
      // Close in, the pin stays where it was put, in the middle of the map.
      const pin = await page.locator("#map-picker .map-pin").boundingBox(), m2 = await map.boundingBox();
      ok(Math.abs(pin.x + pin.width / 2 - m2.x - m2.width / 2) < 3 && Math.abs(pin.y + pin.height / 2 - m2.y - m2.height / 2) < 3, "the pin is off the middle close in");
      const lat0 = await pinLat(page); await map.focus(); await page.keyboard.press("ArrowUp");
      const moved = (await pinLat(page)) - lat0; ok(moved > 0 && moved < 0.0003, `the arrow key moved the pin ${moved} degrees`);
      ok((await wide()) <= 0, `${await wide()} px too wide at ${width} px`);
      await axeClean(`Map with streets, ${width} px`);
      await page.locator("#streets-toggle").click();
      ok((await streets.count()) === 0 && (await page.locator(".map-credit").count()) === 0 && (await page.locator("#map-picker .map-land").count()) > 0, "the bundled map did not come back");
      await page.locator("#streets-toggle").click(); await page.waitForFunction(() => Number((document.querySelector("#street-map") || { dataset: {} }).dataset.squares) > 0);
      await page.getByRole("button", { name: /^Close the street pack/ }).click();
      ok((await streets.count()) === 0 && (await page.locator("#streets-toggle").count()) === 0, "the pack did not close");
      ok(!outside.length, `network: ${outside.join(" ")}`); ok(!errors.length, errors.join(" | "));
      out.push(`${width} px: ${shades} shades`);
    } finally { await ctx.close(); }
  }
  return out.join("; ");
});
await check("B65. The pictures at the top of the input pages follow the inputs: the share of power that reaches the IT, the gas supply, the backup spares, the technologies and the run's steps; the first page's steps open their pages; the pictures can be hidden and stay hidden; no run starts; axe on every input page, and no horizontal scroll at 375 px", async () => {
  const PAGES9 = ["project", "site", "load", "grid", "economics", "requirements", "choices", "equipment", "run"];
  const { ctx, page, errors, outside, wide, axeClean } = await quietPage(1400);
  try {
    const head = (id) => page.locator(`#ip-${id} .pg-head`).innerText();
    const set = async (id, name, v) => { const f = page.locator(`#ip-${id}`).getByRole("spinbutton", { name }).first(); await f.fill(String(v)); await f.press("Enter"); };
    ok(/1,250 MW of IT in the United Kingdom/.test(await head("project")) && (await page.locator(".hw li").count()) === 5, await head("project"));
    await page.locator(".hw-step", { hasText: "2. Load" }).click();
    ok((await page.locator("#rib-load").getAttribute("aria-selected")) === "true", "the Load step did not open the Load page");
    ok(/^77 % of the power/.test(await head("load")), await head("load"));
    await set("load", /^Annual PUE/, 1.25);
    await page.waitForFunction(() => /^80 % of the power/.test(document.querySelector("#ip-load .pg-head").innerText));
    ok(/80 % reaches the IT in 10 buildings/.test(await page.locator("#guide-load").getAttribute("aria-label")), "the drawing did not follow the PUE");
    await showPage(page, "grid");
    ok(/750 MW of the 1,875 MW needed/.test(await head("grid")) && /Largest gap 1,125 MW/.test(await page.locator("#guide-gap").getAttribute("aria-label")), await page.locator("#guide-gap").getAttribute("aria-label"));
    ok((await page.locator('[data-supply="gas"]').getAttribute("data-on")) === "yes", "gas is not shown as available");
    await page.locator("#ip-grid").getByLabel(/^Gas available(?! from)/).first().selectOption("No");
    ok((await page.locator('[data-supply="gas"]').getAttribute("data-on")) === "no" && /Not available/.test(await page.locator('[data-supply="gas"]').innerText()), "gas is still shown as available");
    await showPage(page, "economics"); ok(/20 years/.test(await head("economics")) && /€0\.26/.test(await page.locator("#guide-discount").getAttribute("aria-label")), "the worth of €1 in year 20");
    await showPage(page, "requirements");
    ok((await page.locator("#guide-outage .un-s").count()) === 1, "N+1 does not show one spare");
    await page.locator("#ip-requirements").getByLabel(/^Backup topology/).first().selectOption("2N");
    ok((await page.locator("#guide-outage .un-s").count()) === 10 && /2N/.test(await page.locator("#guide-outage").innerText()), "2N does not show a full double");
    await showPage(page, "choices");
    ok(/^10 of 18/.test(await head("choices")), await head("choices"));
    await page.locator("#tech-ticks").getByLabel("Solar", { exact: true }).check();
    ok(/^11 of 18/.test(await head("choices")) && (await page.locator("#tech-ticks .tick.on").count()) === 11, "ticking solar did not change the picture");
    await showPage(page, "equipment"); ok((await page.locator("#guide-lead li").count()) === 15, "fifteen lead times");
    await showPage(page, "run"); ok((await page.locator("#guide-funnel li").count()) === 4, "the run's steps");
    for (const id of PAGES9) { await showPage(page, id); await axeClean(`${id} page`); }
    await showPage(page, "run"); await page.locator("#ip-run .pg-hide").click();
    await showPage(page, "load"); ok((await page.locator("#guide-load").count()) === 0 && (await head("load")).length > 10, "the picture came back on another page");
    await page.locator("#ip-load .pg-hide").click(); ok((await page.locator("#guide-load").count()) === 1, "the picture did not come back");
    ok((await page.locator("#no-run-yet").count()) === 1, "a run started");
    await page.setViewportSize({ width: 375, height: 800 });
    for (const id of PAGES9) { await showPage(page, id); await page.waitForTimeout(150); ok((await wide()) <= 0, `${id}: ${await wide()} px too wide at 375 px`); }
    ok(!outside.length, `network: ${outside.join(" ")}`); ok(!errors.length, errors.join(" | "));
  } finally { await ctx.close(); }
});
