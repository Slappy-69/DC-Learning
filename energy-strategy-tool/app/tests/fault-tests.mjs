// 150. The faults an Opus review of 2026-12-08 found in the new screens; its fixes were never committed (brought over 2026-12-21).
// Presentation only: the engine's figures are read, never changed.

import assert from 'node:assert/strict';
import { referenceT1 } from '../src/engine/defaults.js';
import { runModel } from '../src/engine/run.js';
import { inspectOption } from '../src/engine/index.js';
import { fullBuildSupply, steadyMix } from '../src/components/optionParts.js';
import { getViewBundle } from './view-bundle.mjs';

// The rendered markup as text: tags dropped, entities read, spaces collapsed.
const text = (html) => String(html).replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const BAD = /Infinity|NaN|undefined/;

function t1(START) {
  const i = referenceT1({ analysisStart: START });
  i.settings.generationCap = 60;
  return i;
}

export async function faultTests(test, ctxRuns) {
  const START = ctxRuns.START;

  await test('150. Faults found by the review of 2026-12-08 and put right on 2026-12-21: a plant whose fuel never arrives is named "does not run", never dated "Infinity", on the cards and in the option detail; the detail\'s steady-year mix adds up to the year\'s net demand for every option, with the battery\'s discharge and a nearby plant\'s energy; the energy balance says "in = out" only when it holds and names the nearby plant\'s energy left out of the hourly record (known issue 80)', async () => {
    const B = await getViewBundle();
    const out = [];

    // 1. Hydrogen (archetype A10b, always generated) with hydrogen supply "No", the default: no fuel, no date.
    const r = runModel(t1(START));
    const h = r.options.find((o) => o.sizing.prime && o.sizing.prime.tech === 'hydrogen');
    assert.ok(h && h.sizing.prime.fuelMonth === Infinity, 'A10b: a hydrogen plant with no hydrogen supply');
    const it = fullBuildSupply(h, r).later.find((x) => x.key === 'prime');
    assert.ok(it && it.noFuel && it.month == null && it.fuel === 'hydrogen', `the hydrogen plant's entry ${JSON.stringify(it)}`);
    const det = text(B.renderOptionDetail(h));
    const words = (det.match(/Hydrogen plant [\d,.]+ MW, no hydrogen supply at these inputs: does not run/) || [])[0];
    assert.ok(words, 'the detail says the hydrogen plant does not run');
    assert.ok(!BAD.test(det), `the detail of ${h.id} shows ${(det.match(BAD) || [])[0]}`);
    out.push(`${h.id}: "${words}"`);
    // Gas availability "No": the gas plant of every option is named "does not run"; nothing on the cards or in a detail
    // shows "Infinity", "NaN" or "undefined".
    const ig = t1(START); ig.utilities.gasAvailable = 'No';
    const rg = runModel(ig);
    const cards = text(B.renderTopFive(rg));
    assert.ok(!BAD.test(cards), `the cards show ${(cards.match(BAD) || [])[0]}`);
    const noGas = rg.options.filter((o) => fullBuildSupply(o, rg).later.some((x) => x.noFuel && x.fuel === 'gas'));
    assert.ok(noGas.length > 0, 'options with gas plant and no gas');
    for (const o of noGas.slice(0, 20)) {
      const d = text(B.renderOptionDetail(o));
      assert.match(d, /no gas supply at these inputs: does not run/, `${o.id}: the words`);
      assert.ok(!BAD.test(d), `${o.id}: the detail shows ${(d.match(BAD) || [])[0]}`);
    }
    out.push(`gas "No": ${noGas.length} options name a gas plant that does not run; cards clean`);

    // 3. The steady-year mix adds up to the year's net demand, every option of T1 and of a run with a nearby plant.
    const rn = (() => {
      const i = t1(START);
      i.plants.renewables = [{ id: 'w1', name: 'Test wind farm', type: 'wind', typeLabel: 'Wind onshore', mw: 50, km: 5 }];
      i.plants.renewEdits = { w1: { contractPrice: 60, leasePerMWMonth: 4000, surplusShareBuy: 100 } };
      return runModel(i);
    })();
    let worst = 0, nBess = 0;
    for (const run of [r, rn]) {
      for (const o of run.options) {
        const m = steadyMix(o);
        const y = o.dispatch.years[o.dispatch.years.length - 1];
        const d = Math.abs(m.total - y.netDemandMWh) / Math.max(1, y.netDemandMWh);
        if (d > worst) worst = d;
        assert.ok(m.parts.every((x) => x.mwh >= 0), `${o.id}: a negative part`);
        if (y.bessDischargeMWh > 1) { nBess++; assert.ok(Math.abs(m.parts.find((x) => x.key === 'bess').mwh - y.bessDischargeMWh) < 1e-9, `${o.id}: battery discharge`); }
        if (y.gridChargeMWh > 1) assert.ok(Math.abs(m.parts.find((x) => x.key === 'grid').mwh - (y.gridMWh - y.gridChargeMWh)) < 1e-6, `${o.id}: grid to the load`);
      }
    }
    assert.ok(worst < 1e-9, `the mix differs from the net demand by ${worst.toExponential(2)} of it`);
    assert.ok(nBess > 0, 'options with a battery');
    const k = rn.options.find((o) => o.v.C23 === 'rc:w1');
    const ky = k.dispatch.years[k.dispatch.years.length - 1];
    assert.ok(ky.nrUsedMWh > 1 && Math.abs(steadyMix(k).parts.find((x) => x.key === 'nr').mwh - ky.nrUsedMWh) < 1e-9, 'the nearby plant in the mix');
    const kd = text(B.renderOptionDetail(k));
    const mixLine = (kd.match(/Where a steady year’s [\d,.]+ GWh of facility demand \(net\) comes from.*?Plant in the last month/) || [''])[0];
    assert.match(mixLine, /Nearby plant Test wind farm [\d,.]+ GWh/, 'the nearby plant named in the detail');
    out.push(`mix = net demand within ${worst.toExponential(1)} on ${(r.options.length + rn.options.length).toLocaleString('en-GB')} options (${nBess} with battery discharge); the nearby plant in the mix`);

    // 4. "in = out" only when it holds. The T1 leader balances; a nearby plant's energy is taken off the load but left out
    // of the hourly record (known issue 80, open), so its balance says by how much in and out differ, and why.
    const lead = r.options.find((o) => o.rank === 1);
    const IL = inspectOption(r.inputs, lead.v, { site: r.ctx.site });
    const hl = text(B.renderDispatch(r, lead, IL, IL.years.length - 1));
    assert.match(hl, /comes from and where it goes: in = out ✓ Balances/, 'the T1 leader balances');
    const IK = inspectOption(rn.inputs, k.v, { site: rn.ctx.site });
    const yk = IK.years.length - 1;
    const bal = IK.years[yk].balance, eng = IK.years[yk].engine;
    const hk = text(B.renderDispatch(rn, k, IK, yk));
    if (Math.abs(bal.residual) <= 1e-6 * Math.max(1, bal.in)) {
      assert.match(hk, /in = out ✓ Balances/, 'balances once known issue 80 is fixed');
      out.push('the nearby plant option balances (known issue 80 fixed)');
    } else {
      assert.ok(Math.abs(bal.residual + eng.nrUsedMWh) <= 1e-3 * eng.nrUsedMWh, `the gap ${bal.residual} is the nearby plant's ${eng.nrUsedMWh} MWh`);
      assert.ok(!/in = out/.test(hk), '"in = out" not written');
      assert.match(hk, /in and out differ by [\d,]+ MWh ✕ Does not balance/);
      assert.match(hk, /The nearby plant's [\d,]+ MWh used this year is not in the hourly record.*known issue 80/);
      out.push(`nearby plant option: in − out = ${Math.round(bal.residual).toLocaleString('en-GB')} MWh = − its ${Math.round(eng.nrUsedMWh).toLocaleString('en-GB')} MWh; the heading says so (known issue 80)`);
    }
    return out.join('; ');
  });
}
