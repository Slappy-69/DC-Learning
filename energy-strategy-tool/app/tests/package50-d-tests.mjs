// Work package 50, fixes after the independent review of 2026-12-23 (verification/campus-studies-50/REVIEW.md, R-01 to R-09
// and finding A-09). Every test switches the realism rebuild on in its own inputs.

import assert from 'node:assert/strict';
import { runModel } from '../src/engine/run.js';
import { getRegistry } from '../src/engine/defaults.js';
import { rampPoints, nearLimits } from '../src/engine/buildability.js';
import { supplySources } from '../src/engine/supplyloss.js';
import { GRID_CHARGE_PARTS } from '../src/engine/gridcharges-data.js';
import { t1real } from './package50-b-tests.mjs';

const ranked = (r) => r.options.slice().sort((a, b) => a.rank - b.rank);
const P = { conditionPenalty: 6, unlikelyPenalty: 30 };

export async function package50dTests(test, { START }) {
  let base = null;
  const getBase = () => (base || (base = runModel(t1real(START))));
  // The same campus with no grid before 2033, so that it buys or hires plant for the first buildings and then lets it go.
  const noGrid = (i) => { i.grid.nowMW = 0; i.grid.fullDate = '2033-01'; };
  let late = null;
  const getLate = () => (late || (late = runModel(t1real(START, noGrid))));

  await test('50d.1. Review R-02: points for a short use of bought plant and for many units rise in a straight line, with no jump and no fall past the end', () => {
    assert.equal(rampPoints(60, 60, 300, P), 6);
    assert.equal(rampPoints(180, 60, 300, P), 18);
    assert.equal(rampPoints(300, 60, 300, P), 30);
    assert.equal(rampPoints(900, 60, 300, P), 30);
    for (let n = 60; n < 320; n++) assert.ok(rampPoints(n + 1, 60, 300, P) - rampPoints(n, 60, 300, P) < 0.11, `a jump at ${n} units`);
    const sold = getLate().options.filter((o) => o.v.C1 === 'bridge' && o.v.C3 === 'remove' && o.deliv.conditions.some((c) => c.id === 'resale'));
    assert.ok(sold.length > 0, 'no option sells its bridging plant');
    for (const o of sold) {
      const months = o.sizing.T - o.sizing.bridge.availMonth, c = o.deliv.conditions.find((x) => x.id === 'resale');
      assert.ok(c.points <= 30 + 1e-9);
      if (months < 36) assert.match(c.text, /less than 36 months/);
    }
  });

  await test('50d.2. Review R-03: only the machine is sold when the grid arrives: 60 % of the installed price, no contingency, no NOx clean-up; a lower share never makes a sold plant cheaper', () => {
    const r = getRegistry()['economics.resaleShare'];
    assert.equal(r.value, 0.6);
    assert.equal(r.basis, 'judgement');
    const full = runModel(t1real(START, (i) => { noGrid(i); i.economics.resaleShare = 1; }));
    const by = new Map(full.options.map((o) => [o.id, o]));
    let n = 0;
    for (const o of getLate().options) {
      const f = by.get(o.id);
      if (!f || o.v.C1 !== 'bridge' || o.v.C3 !== 'remove' || !o.sizing.bridge || !(o.sizing.bridge.units > 0) || !o.deliv.conditions.some((c) => c.id === 'resale')) continue;
      n++;
      assert.ok(o.eco.lcoe > f.eco.lcoe, `${o.name}: ${o.eco.lcoe} against ${f.eco.lcoe}`);
    }
    assert.ok(n > 0, 'no option sells its bridging plant');
  });

  await test('50d.3. Review R-06: typing in the value of delay that the weights imply keeps the leader and the scale of the cost', () => {
    const a = getBase(), v = a.scoring.impliedDelay.perMWMonth;
    assert.ok(v > 0);
    const b = runModel(t1real(START, (i) => { i.requirements.delayValuePerMWMonth = v; }));
    assert.equal(ranked(b)[0].name, ranked(a)[0].name);
    const wa = a.scoring.weights, wb = b.scoring.weights;
    assert.equal(wb.ttp, 0);
    assert.ok(Math.abs(wb.cost / wb.carbon - wa.cost / wa.carbon) < 1e-9 && Math.abs(wb.cost / wb.deliverability - wa.cost / wa.deliverability) < 1e-9, 'the other three keep their proportions');
    assert.ok(Math.abs(wb.cost + wb.carbon + wb.deliverability - 1) < 1e-9);
    const width = (r) => r.scoring.ranges.cost.hi - r.scoring.ranges.cost.lo;
    assert.ok(Math.abs(width(a) - width(b)) < 1e-6 * width(a), 'the delay money must not stretch the scale');
  });

  await test('50d.4. Review R-01: the latest acceptable start is named when an option is within three months of it', () => {
    const ctx = { inputs: { requirements: { lateAllowanceM: 24, eiaMWth: 300, dcoMWe: 50, rentalConditionMW: 100, rentalUnlikelyMW: 300, rentalConditionM: 24, rentalAbsurdM: 120, unitCountCondition: 60 } }, country: 'DE' };
    const at = (maxLate) => nearLimits(ctx, { energise: { maxLate } }).filter((x) => x.id === 'late-start');
    assert.equal(at(24).length, 1); assert.match(at(24)[0].text, /exactly at/);
    assert.equal(at(25)[0].above, true);
    assert.equal(at(12).length, 0); assert.equal(at(0).length, 0);
  });

  await test('50d.5. Review R-09: the campus battery, cycled every day, is not counted as cover when a supply fails', () => {
    const r = getBase(), o = r.options.find((x) => x.sizing.storage && x.sizing.storage.mw > 0);
    assert.ok(o, 'no option with a battery');
    assert.ok(!supplySources(r.ctx, o.v, o.sizing).sources.some((s) => s.name === 'the battery'));
  });

  await test('50d.6. Finding A-09: the points for a bridge count by the share of the campus that would start before the grid; conditions on the whole campus count in full', () => {
    const r = runModel(t1real(START, (i) => { i.grid.nowMW = 0; i.grid.fullDate = '2030-01'; })); let seen = 0;
    for (const o of r.options) {
      if (o.v.C1 !== 'bridge' || o.v.C3 !== 'remove' || o.sizing.prime) continue;
      const e = o.sizing.energise, share = e.planned.reduce((a, m, k) => a + (m < o.sizing.T ? e.it[k] : 0), 0) / e.plannedIT;
      for (const c of o.deliv.conditions) if (['eia', 'permit-running', 'dco', 'gas-supply'].includes(c.id) && share < 1) { seen++; assert.ok(Math.abs(c.points - 6 * share) < 1e-9, `${c.id}: ${c.points}, share ${share}`); }
    }
    assert.ok(seen > 0, 'no bridge condition was scaled');
    return `${seen} conditions scaled`;
  });

  await test('50d.7. Review R-08: the system services of Spain and Portugal are both the average of 2025', () => {
    assert.equal(GRID_CHARGE_PARTS.ES.services.year, '2025');
    assert.equal(GRID_CHARGE_PARTS.PT.services.year, '2025');
    assert.equal(GRID_CHARGE_PARTS.ES.services.value, 15.8);
  });
}
