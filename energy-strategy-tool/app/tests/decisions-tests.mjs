// 254 to 262. Work package 51: the owner's answers of 2026-12-28 and 2026-12-29 (OPEN-QUESTIONS 409 to 420). Every test
// switches the realism rebuild on in its own inputs.

import assert from 'node:assert/strict';
import { normalizeInputs, applyEquipment, deliveryExtraM, lateLineOf, flexGridOf, ppaYearsPrice, TECH } from '../src/engine/defaults.js';
import { runModel } from '../src/engine/run.js';
import { evaluateOption } from '../src/engine/option.js';
import { buildContext, ctxFor, gridFullMonth, transformerMonth } from '../src/engine/context.js';
import { dispatchConfig, dispatchYear } from '../src/engine/dispatch.js';
import { getProfiles } from '../src/engine/profiles.js';
import { applyRealPrices, realPricesOf } from '../src/engine/realprices.js';
import { axisMetrics, latePast, lateRuleOf, scoreOptions } from '../src/engine/scoring.js';
import { nuclearBar, IE_POLICY } from '../src/engine/countryrules.js';
import { t1real } from './package50-b-tests.mjs';

const ranked = (r) => r.options.slice().sort((a, b) => a.rank - b.rank);
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e * Math.max(1, Math.abs(b));

export async function decisionsTests(test, { START }) {
  const noGrid = (i) => { i.grid.nowMW = 0; i.grid.fullDate = '2033-01'; };
  let late = null;
  const getLate = () => (late || (late = runModel(t1real(START, noGrid))));

  await test('254. Owner, 2026-12-28: delivery in strict proportion to the size of the order: the class time stands for 100 MW, never less than 12 months; standby sets keep the steady pace unless ticked; the reference and the minimum are inputs', () => {
    const I = normalizeInputs(t1real(START)); applyEquipment(I);
    assert.equal(I.settings.deliveryRule, 'proportional');
    const months = (inputs, id, mw) => TECH[id].p.procM + deliveryExtraM(inputs, id, mw / TECH[id].p.unitMW);
    const P = TECH.gasRecipHs.p.procM;
    for (const mw of [150, 300, 600, 900]) assert.equal(months(I, 'gasRecipHs', mw), Math.ceil((P * mw) / 100 - 1e-9), `${mw} MW`);
    assert.equal(months(I, 'gasRecipHs', 300), 3 * P);
    assert.equal(months(I, 'gasRecipHs', 3), 12, 'the minimum');
    const at = (s) => ({ ...I, settings: { ...I.settings, ...s } });
    assert.equal(months(at({ deliveryRefMW: 300 }), 'gasRecipHs', 300), P);
    assert.equal(months(at({ deliveryMinM: 3 }), 'gasRecipHs', 3), 3);
    const S = TECH.backupHvo.p, n = 300 / S.unitMW;
    assert.equal(deliveryExtraM(I, 'backupHvo', n), Math.ceil((n - S.stdUnits) / S.unitsPerMonth - 1e-9), 'standby: steady pace');
    assert.equal(S.procM + deliveryExtraM(at({ deliveryStandby: 'proportional' }), 'backupHvo', n), 3 * S.procM);
    assert.equal(deliveryExtraM(at({ realism: false }), 'gasRecipHs', 300), 0);
    return `100, 300 and 800 MW of high-speed engines: ${[99, 300, 801].map((x) => months(I, 'gasRecipHs', x)).join(', ')} months`;
  });

  await test('255. Owner, 2026-12-28: past the latest acceptable start, or the tenant\'s date, each month counts for more; no rank group and no jump; the building counts by its share of the IT', () => {
    const r = getLate(), I = r.inputs;
    assert.equal(lateLineOf(I), I.requirements.lateAllowanceM);
    const first = I.load.phases.map((p) => p.date).sort()[0], [y, m] = first.split('-').map(Number);
    const plus = (k) => { const t = y * 12 + m - 1 + k; return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`; };
    assert.equal(lateLineOf({ ...I, requirements: { ...I.requirements, tenantDate: plus(7) } }), 7);
    assert.equal(lateLineOf({ ...I, requirements: { ...I.requirements, tenantDate: plus(-3) } }), 0);
    // One month more of one building moves the measure by its share of the IT, twice over past the line.
    const o = (d) => ({ sizing: { energise: { late: [0, d], it: [50, 50], plannedIT: 100 } } }), rule = { line: 24, weight: 1 };
    assert.equal(latePast(o(24), rule), 0);
    for (let d = 24; d < 60; d++) assert.ok(near(latePast(o(d + 1), rule) - latePast(o(d), rule), 0.5));
    assert.equal(latePast(o(40), { line: 24, weight: 0 }), 0);
    // In a run: the group never reads the date, and the measure is the delay plus the part past the line.
    const beyond = r.options.filter((x) => !x.rankKeys.onTime);
    assert.ok(beyond.length > 0, 'no option past the line');
    for (const x of r.options) assert.ok(near(x.metrics.ttp, x.ttp.metric + latePast(x, lateRuleOf(I))));
    const tight = runModel(t1real(START, (i) => { noGrid(i); i.requirements.tenantDate = first; }));
    assert.ok(tight.options.every((x) => x.metrics.ttp >= x.ttp.metric - 1e-12));
    const mixed = ranked(r).some((x, k, a) => k > 0 && a[k - 1].groupRank === x.groupRank && !a[k - 1].rankKeys.onTime && x.rankKeys.onTime);
    assert.ok(mixed, 'an option past the line can rank above one inside it');
    assert.ok(beyond.every((x) => x.flags.some((f) => f.id === 'late-start' && f.severity === 'major' && /count for more/.test(f.message))));
    return `${beyond.length} of ${r.options.length} options past the line`;
  });

  await test('256. Owner, 2026-12-28 (known issue 102): plant bought only to bridge is unlikely above a size; plant that stays and runs is not affected', () => {
    const r = runModel(t1real(START, (i) => { noGrid(i); i.requirements.ownedBridgeUnlikelyMW = 60; }));
    let over = 0, kept = 0;
    for (const o of r.options) {
      const b = o.sizing.bridge, has = o.deliv.unlikely.some((u) => u.id === 'bridge-size');
      if (has) { over++; assert.ok(b.mw > 60 && !TECH[b.tech].rental && (o.v.C3 === 'remove' || o.v.C3 === 'backup')); assert.equal(o.deliv.tier, 'C'); }
      else if (b && b.mw > 60 && o.v.C3 === 'split') kept++;
    }
    assert.ok(over > 0);
    assert.ok(!getLate().options.some((o) => o.deliv.unlikely.some((u) => u.id === 'bridge-size')), 'none at 600 MW on a campus of 100 MW');
    return `${over} options over 60 MW; ${kept} that keep their plant are not touched`;
  });

  await test('257. Owner, 2026-12-28: high-voltage transformers set the first month of a larger grid connection and of large owned plant, unless ordered or taken as available at once', () => {
    const early = (mod) => normalizeInputs(t1real(START, (i) => { i.grid.nowMW = 0; i.grid.steps = []; i.grid.fullMW = 200; i.grid.fullDate = '2028-01'; if (mod) mod(i); }));
    const a = early(), m0 = gridFullMonth(early((i) => { i.requirements.transformersOrdered = true; }));
    assert.ok(m0 < 30); assert.equal(gridFullMonth(a), 30);
    const c = buildContext(a);
    assert.equal(c.fullGridM, 30); assert.equal(c.gridCap[29], 0); assert.equal(c.gridCap[30], 200);
    assert.equal(transformerMonth(early((i) => { i.settings.instantEquipment = ['transformers']; })), 0);
    assert.equal(gridFullMonth(early((i) => { i.requirements.transformerLeadM = 40; })), 40);
    assert.equal(gridFullMonth(early((i) => { i.grid.fullMW = 15; })), m0, 'a medium-voltage connection needs none');
    assert.equal(gridFullMonth(early((i) => { i.grid.fullDate = '2032-01'; })), gridFullMonth(early((i) => { i.grid.fullDate = '2032-01'; i.requirements.transformersOrdered = true; })), 'a later grid date is not moved');
    const r = runModel(t1real(START, (i) => { noGrid(i); i.settings.instantEquipment = ['engines']; i.requirements.transformerPlantMW = 40; i.requirements.transformerLeadM = 45; i.choices.C2 = { state: 'open', values: ['gasRecipHs', 'rented'] }; }));
    const own = r.options.filter((o) => o.sizing.bridge && o.sizing.bridge.tech === 'gasRecipHs' && o.sizing.bridge.mw >= 40), hired = r.options.filter((o) => o.sizing.bridge && o.sizing.bridge.tech === 'rented');
    assert.ok(own.length && own.every((o) => o.sizing.bridge.availMonth >= 45)); assert.ok(hired.length && hired.some((o) => o.sizing.bridge.availMonth < 45), 'hired sets bring their own');
  });

  await test('258. Owner, 2026-12-28: a flexible grid connection: earlier, cut to its firm part in the set hours until the firm date; the standby sets carry the rest and every hour is served; not offered unless ticked', () => {
    const inp = (on) => t1real(START, (i) => { i.grid.nowMW = 10; i.grid.steps = []; i.grid.fullDate = '2033-01'; i.grid.flexInclude = on; i.grid.flexHours = 60;
      for (const [k, values] of [['C2', ['rented', 'gasRecipHs']], ['C4', ['none']], ['C10', ['none']], ['C11', ['none']], ['C12', ['none']], ['C5', ['hvo', 'retained']]]) i.choices[k] = { state: 'open', values }; }, 2000);
    assert.equal(flexGridOf(normalizeInputs(inp(false))), null);
    assert.ok(!runModel(inp(false)).options.some((o) => o.v.C21 === 'flex'));
    const r = runModel(inp(true)), fx = r.options.filter((o) => o.v.C21 === 'flex');
    assert.ok(fx.length > 0);
    for (const o of fx) { assert.ok(['hvo', 'diesel', 'gas'].includes(o.v.C5) && o.v.C1 !== 'islanded'); assert.ok(o.deliv.conditions.some((c) => c.id === 'flex-grid')); assert.match(o.name, /flexible grid connection/); }
    const v = fx.find((o) => o.v.C1 === 'wait' && o.v.C4 === 'none' && o.v.C12 === 'none').v;
    const ctx = buildContext(normalizeInputs(inp(true))), e = evaluateOption(ctx, v), c = ctxFor(ctx, v, e.sz), f = c.flexGrid;
    assert.ok(e.adequacy.adequate, JSON.stringify(e.adequacy.reasons)); assert.ok(f.month < f.endMonth && f.firmMW === 10 && f.hours === 60);
    // Hour by hour in a year that lies inside the flexible period.
    const cfg = dispatchConfig(ctx, v, e.sz), y = Math.floor(f.endMonth / 12) - 1, d = dispatchYear(ctx, cfg, y, null, true), p = d.hourly || d.rec;
    assert.ok(y * 12 >= f.month, 'a full flexible year');
    let cut = 0, run = 0;
    for (let h = 0; h < 8760; h++) { if (p.cap[h] === 10) cut++; else assert.equal(p.cap[h], f.fullMW); const x = p.firm[h]; if (x > 1e-9) { run++; assert.equal(p.cap[h], 10, 'the sets run in a cut only'); } assert.ok(p.unmet[h] < 1e-9 && p.grid[h] <= p.cap[h] + 1e-9); }
    assert.equal(cut, 60); assert.ok(run > 0 && run <= 60);
    const same = r.options.find((o) => o.v.C21 !== 'flex' && JSON.stringify({ ...o.v, C21: 0 }) === JSON.stringify({ ...v, C21: 0 }));
    assert.ok(e.sz.energise.avgLate <= same.sizing.energise.avgLate, 'never later than the firm connection');
    return `${fx.length} options; connected from month ${f.month}, firm from ${f.endMonth}; ${cut} hours cut, the sets run ${run}; average delay ${same.sizing.energise.avgLate.toFixed(1)} → ${e.sz.energise.avgLate.toFixed(1)} months`;
  });

  await test('259. Owner, 2026-12-28: real day-ahead prices are optional and off by default; on, the year keeps the real average, the real price curve and the real pattern by month and hour', () => {
    const off = buildContext(normalizeInputs(t1real(START))), on = buildContext(normalizeInputs(t1real(START, (i) => { i.grid.realPrices = true; })));
    assert.ok(!off.prof.realPrices && on.prof.realPrices);
    const out = [];
    for (const c of ['ES', 'PT', 'FR', 'DE', 'GB', 'NL']) {
      const g = realPricesOf(c), p = getProfiles(c, 20261015), r = applyRealPrices(p, c), P = Array.from(r.price), avg = P.reduce((a, x) => a + x, 0) / 8760;
      assert.ok(Math.abs(avg - g.years[g.full].avg) < 0.1, `${c}: ${avg}`);
      const sorted = P.slice().sort((a, b) => b - a);
      for (const k of [5, 25, 50, 75, 95]) assert.ok(Math.abs(sorted[Math.round((k / 100) * 8759)] - g.duration[k]) < 1, `${c}: ${k} % of the hours`);
      assert.equal(r.solar, p.solar); assert.equal(r.wind, p.wind);
      const noon = P.filter((_, h) => h % 24 === 13 && h > 3624 && h < 5832), eve = P.filter((_, h) => h % 24 === 20 && h > 3624 && h < 5832), mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
      assert.ok(mean(noon) < mean(eve), `${c}: summer midday below the evening`);
      out.push(`${c} ${avg.toFixed(1)}`);
    }
    return out.join(', ');
  });

  await test('260. Owner, 2026-12-28 (known issue 100): with no price entered, the farm\'s market value is brought to the years of the published PPA price before the higher of the two is used', () => {
    const r = runModel(t1real(START, (i) => { i.project.country = 'DE'; i.utilities.ppaInclude = true; i.utilities.ppaType = 'solar'; }));
    const yp = ppaYearsPrice('DE');
    if (!yp) return 'not tested: the earlier prices are in use';
    const s = r.options.map((o) => o.eco.ppaHedge && o.eco.ppaHedge.strike).find(Boolean);
    assert.ok(s && near(s.marketValue, s.marketNow * (yp.value / r.ctx.prof.stats.priceMean))); assert.ok(near(s.value, Math.max(s.sourceValue, s.marketValue)));
    return `${s.marketNow.toFixed(1)} → ${s.marketValue.toFixed(1)}, published ${s.sourceValue}`;
  });

  await test('261. Owner, 2026-12-28: in Ireland firm plant is sized so that its de-rated capacity covers the import, so some options pass the rule and rank above those that do not', () => {
    const r = runModel(t1real(START, (i) => { i.project.country = 'IE'; i.project.lat = 53.3; i.project.lon = -6.4; }));
    const leu = (o) => o.flags.find((f) => f.id === 'ireland-leu'), pass = r.options.filter((o) => leu(o) && leu(o).pass);
    assert.ok(pass.length > 0 && pass.length < r.options.length);
    for (const o of r.options) assert.equal(o.deliv.unlikely.some((u) => u.id === 'ie-cru'), !!(leu(o) && leu(o).pass === false));
    const gate = ranked(r).filter((o) => o.deliversAll && !o.deliv.unlikely.some((u) => u.id !== 'ie-cru'));
    const lastPass = Math.max(...gate.filter((o) => leu(o).pass).map((o) => o.rank)), firstFail = Math.min(...gate.filter((o) => !leu(o).pass).map((o) => o.rank));
    assert.ok(lastPass < firstFail, `${lastPass} and ${firstFail}`);
    assert.ok(IE_POLICY.thresholdMVA === 10);
    return `${pass.length} of ${r.options.length} options pass`;
  });

  await test('262. The bar on new reactors in Switzerland and Austria rests on the text of the law (OPEN-QUESTIONS 399)', () => {
    for (const [c, re] of [['CH', /12a/], ['AT', /149\/1999/]]) { const b = nuclearBar(c); assert.match(b.source, re); assert.match(b.url, /^https:/); assert.notEqual(b.label, 'judgement'); }
  });
}
