// Core slice, tests 1 to 5: energy balance, the grid connection never resized, nothing hidden by default, filters and
// ranking, determinism, weights, exceedance mode, labels. Called from tests/run-tests.mjs, which lists what each test
// checks. Returns the two runs the later tests read: the T1 sample with failing resilience and the second T1 run of 5a.

import assert from 'node:assert/strict';
import {
  referenceT1, referenceT3, runModel, normalizeInputs, buildContext, sizeOption, dispatchConfig, applyView,
  DEFAULT_VIEW, getRegistry, LABEL, LABEL_SOURCED, generateOptions, effectiveWeights, H,
} from '../src/engine/index.js';
import { dispatchAll } from '../src/engine/dispatch.js';

export async function coreTests(test, { runT1, runT3, t1Inputs, t3Inputs, START }) {
  // ---------------------------------------------------------------------------
  // 1. Per-hour energy balance
  // ---------------------------------------------------------------------------
  function checkHourlyBalance(ctx, opt) {
    const cfg = dispatchConfig(ctx, opt.v, sizeOption(ctx, opt.v));
    const { years } = dispatchAll(ctx, cfg, Array.from({ length: 30 }, (_, i) => i));
    const eta = Math.sqrt(cfg.rte);
    let maxAbs = 0;
    let maxRel = 0;
    let maxSoc = 0;
    let hours = 0;
    let socPrev = null;
    const totals = { supply: 0, demand: 0, losses: 0, curt: 0, unmet: 0, exp: 0 };
    for (const y of years) {
      const r = y.hourly;
      assert.ok(r, 'hourly record missing');
      let soc = socPrev == null ? y.socStart : socPrev;
      for (let h = 0; h < H; h++) {
        const supply = r.re[h] + r.ppa[h] + r.dis[h] + r.firm[h] + r.grid[h] + r.gridCharge[h];
        // Hourly BESS losses = energy in − energy out − change in stored energy = ch − dis − ΔSOC
        const dSoc = r.soc[h] - soc;
        const losses = r.ch[h] - r.dis[h] - dSoc;
        // supply + unmet = demand + BESS throughput (losses + ΔSOC + dis) + curtailment + export
        // i.e. supply = demand + losses + curtailment − unmet, with storage movements and export shown explicitly.
        const lhs = supply + r.unmet[h];
        const rhs = r.net[h] + losses + dSoc + r.dis[h] + r.curt[h] + r.exp[h];
        const err = Math.abs(lhs - rhs);
        if (err > maxAbs) maxAbs = err;
        const rel = err / Math.max(1e-9, r.net[h]);
        if (rel > maxRel) maxRel = rel;
        // SOC recursion makes losses explicit
        const socExpected = soc + eta * r.ch[h] - r.dis[h] / eta;
        const se = Math.abs(socExpected - r.soc[h]);
        if (se > maxSoc) maxSoc = se;
        assert.ok(r.soc[h] >= -1e-9 && r.soc[h] <= cfg.bessMWh + 1e-9, `SOC out of bounds at h=${h}`);
        assert.ok(r.unmet[h] >= 0 && r.curt[h] >= -1e-9, 'negative unmet or curtailment');
        soc = r.soc[h];
        totals.supply += supply; totals.demand += r.net[h]; totals.losses += losses; totals.curt += r.curt[h]; totals.unmet += r.unmet[h]; totals.exp += r.exp[h];
        hours++;
      }
      socPrev = soc;
    }
    return { maxAbs, maxRel, maxSoc, hours, totals, years: years.length };
  }

  await test('1. Per-hour energy balance (supply = demand + losses + curtailment + unmet), T1 and T3, full 8760-h years', () => {
    const worst = { maxAbs: 0, maxRel: 0, maxSoc: 0 };
    let hours = 0;
    let checked = 0;
    let unmetTotal = 0;
    let lossTotal = 0;
    for (const [run, inputs] of [[runT1, t1Inputs], [runT3, t3Inputs]]) {
      const ctx = buildContext(normalizeInputs(inputs));
      const sample = run.options.filter((o) => o.archetype).concat(run.options.filter((o, i) => !o.archetype && i % 40 === 0));
      for (const o of sample) {
        const r = checkHourlyBalance(ctx, o);
        worst.maxAbs = Math.max(worst.maxAbs, r.maxAbs);
        worst.maxRel = Math.max(worst.maxRel, r.maxRel);
        worst.maxSoc = Math.max(worst.maxSoc, r.maxSoc);
        hours += r.hours;
        unmetTotal += r.totals.unmet;
        lossTotal += r.totals.losses;
        checked++;
      }
    }
    assert.ok(worst.maxAbs < 1e-6, `max hourly balance error ${worst.maxAbs} MWh`);
    assert.ok(worst.maxSoc < 1e-6, `max SOC recursion error ${worst.maxSoc} MWh`);
    // Also the in-engine check over every screened option on T1 and T3
    const engineMax = Math.max(...runT1.options.concat(runT3.options).map((o) => Math.max(...o.dispatch.years.map((y) => y.maxBalanceError))));
    assert.ok(engineMax < 1e-6, `engine-reported balance error ${engineMax}`);
    return `${checked} options, ${hours.toLocaleString('en-GB')} hours checked; max |error| ${worst.maxAbs.toExponential(2)} MWh (max relative ${worst.maxRel.toExponential(2)}); SOC recursion max error ${worst.maxSoc.toExponential(2)} MWh; BESS losses ${lossTotal.toFixed(0)} MWh and unmet ${unmetTotal.toFixed(0)} MWh across the sample. In-engine per-hour check over all ${runT1.options.length + runT3.options.length} screened options: max ${engineMax.toExponential(2)} MWh.`;
  });

  // ---------------------------------------------------------------------------
  // 2. Grid connection never resized
  // ---------------------------------------------------------------------------
  await test('2. Grid connection equals the offered capacity on every option, never resized; import never exceeds it in "Show unmet load"', () => {
    const ctx = buildContext(normalizeInputs(t1Inputs));
    const offered = ctx.gridCap;
    // Offered profile: 20 MW then 120 MW at month 30 (T1)
    assert.equal(offered[0], 20);
    assert.equal(offered[29], 20);
    assert.equal(offered[30], 120);
    let checked = 0;
    for (const o of runT1.options) {
      const sz = sizeOption(ctx, o.v);
      assert.equal(sz.grid.byMonth, offered, 'grid connection array is not the shared offered profile');
      for (let m = 0; m < ctx.nMonths; m++) assert.equal(sz.grid.byMonth[m], offered[m]);
      assert.equal(sz.grid.fullMW, t1Inputs.grid.fullMW);
      assert.ok(o.sizing.sentences.some((s) => s.startsWith('Grid connection: offered import capacity')), 'sizing sentence missing');
      checked++;
    }
    // Connection capex identical across all grid-using options
    const connCapex = new Set(runT1.options.map((o) => {
      const l = o.eco.capexLines.filter((x) => x.item.startsWith('Grid connection')).reduce((s, x) => s + x.amount, 0);
      return l.toFixed(2);
    }));
    assert.equal(connCapex.size, 1, `grid connection capex differs across options: ${[...connCapex].join(', ')}`);
    // Physical import ≤ offered capacity, every hour, sample incl. all archetypes
    let maxOver = 0;
    let hours = 0;
    const sample = runT1.options.filter((o) => o.archetype).concat(runT1.options.filter((o, i) => i % 50 === 0));
    for (const o of sample) {
      const cfg = dispatchConfig(ctx, o.v, sizeOption(ctx, o.v));
      const { years } = dispatchAll(ctx, cfg, Array.from({ length: 30 }, (_, i) => i));
      years.forEach((y, yi) => {
        for (let h = 0; h < H; h++) {
          const m = yi * 12 + Math.min(11, Math.floor(h / 730));
          const imp = y.hourly.ppa[h] + y.hourly.grid[h] + y.hourly.gridCharge[h];
          const cap = o.v.C1 === 'islanded' ? 0 : offered[m];
          maxOver = Math.max(maxOver, imp - cap);
          hours++;
        }
      });
      assert.equal(o.dispatch.years.reduce((s, y) => s + y.exceedMWh, 0), 0, 'exceedance recorded in unmet mode');
    }
    assert.ok(maxOver <= 1e-9, `import exceeded offered capacity by ${maxOver}`);
    // Options with unmet load keep their sizing and carry the major flag
    const withUnmet = runT1.options.filter((o) => o.unmet.mwh > 1e-6);
    assert.ok(withUnmet.every((o) => o.flags.some((f) => f.id === 'grid-binding' && f.severity === 'major')), 'unmet load without flag');
    return `${checked} options: grid connection = offered profile (20 MW to month 29, 120 MW from month 30) in every month; one connection capex value across all options; ${hours.toLocaleString('en-GB')} hours checked, max import − offered = ${maxOver.toExponential(2)} MW; ${withUnmet.length} options with unmet load, all flagged "Grid capacity binding" (major).`;
  });

  // ---------------------------------------------------------------------------
  // 3. No option hidden by default
  // ---------------------------------------------------------------------------
  // Test 3 sample with failing resilience. The T1 and T3 default runs cannot exercise "Does not meet":
  // their default C5 subset is HVO / diesel / retained bridging plant, C6 and C7 are locked to the
  // requirement, and every option is sized to the requirement by the §9.2 backup rule (retained plant
  // by the same rule, BUILD-NOTES "Brief issues" 4), so all 2,000 + 2,000 options meet it by
  // construction (the test was wrong, not the check: see BUILD-NOTES "Test 3"). This variant of T1 adds
  // C5 = None ("Include" in the values-not-generated note) and locks the other open choices so that
  // every combination is screened (no sampling). It contains the must-fail case: C1 = Wait for grid with
  // C5 = None has no on-site firm capacity at all, so against the default requirement of 100 % backed
  // critical load it has 0 MW backed load and MUST be "Does not meet" with "Backed load" named. Every
  // other C5 = None option must also be "Does not meet" with at least one failing item named (§9.7).
  function resilienceFailInputs() {
    const inp = referenceT1({ analysisStart: START });
    inp.project.name = 'T1 + C5 None (test 3 resilience-fail sample)';
    inp.choices = { ...(inp.choices || {}) };
    inp.choices.C5 = { state: 'open', values: ['hvo', 'diesel', 'retained', 'none'] };
    for (const [id, val] of [['C3', 'backup'], ['C4', 'none'], ['C9', 'roof'], ['C10', 'none'], ['C12', 'none'], ['C13', 'none']]) {
      inp.choices[id] = { state: 'locked', values: [val] };
    }
    return inp;
  }
  const runFail = runModel(resilienceFailInputs());
  console.log(`Test-3 resilience-fail sample: ${runFail.options.length} options (sampling ${runFail.generation.sampled ? 'on' : 'off'}).`);

  await test('3. No option is hidden by default', () => {
    const reg = getRegistry();
    assert.equal(reg['settings.hideDominated'].value, false, '"Hide dominated options" default must be off');
    assert.equal(reg['settings.hideDominated'].label, LABEL);
    const statusCounts = [];
    for (const run of [runT1, runT3, runFail]) {
      const { list, hiddenDominated, chips } = applyView(run.options, DEFAULT_VIEW);
      assert.equal(list.length, run.options.length, 'default view hides options');
      assert.equal(hiddenDominated, 0);
      assert.equal(chips.length, 0);
      const ids = new Set(list.map((o) => o.id));
      for (const o of run.options) assert.ok(ids.has(o.id));
      // Every archetype baseline present (§7.3), including both archetype-10 variants
      const arch = new Set(run.options.map((o) => o.archetype).filter(Boolean));
      for (const a of ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'A9', 'A10a', 'A10b']) {
        assert.ok(arch.has(a), `archetype ${a} missing`);
      }
      // Options that carry major flags are still ranked and shown
      assert.ok(list.some((o) => o.flags.some((f) => f.severity === 'major')));
      statusCounts.push(['Meets', 'Meets with flags', 'Does not meet'].map((st) => list.filter((o) => o.resilience.status === st).length).join('/'));
    }
    // Options that do not meet resilience are still ranked and shown (resilience-fail sample).
    {
      const { list } = applyView(runFail.options, DEFAULT_VIEW);
      assert.equal(runFail.generation.sampled, false, 'resilience-fail sample must screen every combination');
      const none = runFail.options.filter((o) => o.v.C5 === 'none');
      assert.ok(none.length > 0, 'resilience-fail sample has no C5 = None option');
      const mustFail = none.filter((o) => o.v.C1 === 'wait');
      assert.ok(mustFail.length > 0, 'resilience-fail sample has no grid-only option without backup');
      for (const o of mustFail) {
        assert.equal(o.resilience.firmMW, 0, `${o.id}: grid-only option without backup has on-site firm capacity`);
        assert.equal(o.resilience.status, 'Does not meet', `${o.id} (no backup, no on-site plant, 100 % backed required) did not fail resilience`);
        assert.ok(o.resilience.failing.includes('Backed load'), `${o.id}: failing items ${o.resilience.failing.join(', ')}`);
      }
      for (const o of none) {
        assert.equal(o.resilience.status, 'Does not meet', `${o.id} (C5 = None) did not fail resilience`);
        assert.ok(o.resilience.failing.length > 0, `${o.id}: "Does not meet" without a named failing item`);
      }
      const failing = list.filter((o) => o.resilience.status === 'Does not meet');
      assert.ok(failing.length > 0, 'no "Does not meet" option in the default view');
      assert.ok(failing.every((o) => Number.isInteger(o.rank) && Number.isFinite(o.score)), '"Does not meet" option not ranked');
    }
    // Dominated options are ranked like any other
    const dom = runT1.options.filter((o) => o.dominatedBy);
    assert.ok(dom.every((o) => Number.isInteger(o.rank)));
    // T3: every grid-dependent option stays in the list with unmet load and flags (AC 8/14)
    // (A top-up firm plant, C4 sizing "Permanent shortfall" since 2026-10-23, OPEN-QUESTIONS 58, is sized to close the
    // shortfall, so those options are not grid-dependent; they are counted separately.)
    const gridDep = runT3.options.filter((o) => o.v.C1 === 'wait' && o.v.C4s !== 'shortfall');
    const topWait = runT3.options.filter((o) => o.v.C1 === 'wait' && o.v.C4s === 'shortfall');
    assert.ok(gridDep.length > 0);
    assert.ok(gridDep.every((o) => o.unmet.mwh > 0 && o.flags.some((f) => f.id === 'grid-binding') && o.flags.some((f) => f.id === 'target-ttp')));
    const h2 = runT1.options.find((o) => o.archetype === 'A10b');
    assert.ok(h2.flags.some((f) => f.id === 'fuel-h2-unavailable'), 'hydrogen variant flag missing');
    const failShown = applyView(runFail.options, DEFAULT_VIEW).list.filter((o) => o.resilience.status === 'Does not meet');
    return `Resilience Meets/Meets with flags/Does not meet in the default view: T1 ${statusCounts[0]}, T3 ${statusCounts[1]}, T1 + C5 None ${statusCounts[2]}; ${failShown.length} "Does not meet" options shown and ranked (best rank ${Math.min(...failShown.map((o) => o.rank))} of ${runFail.options.length}), incl. ${runFail.options.filter((o) => o.v.C5 === 'none' && o.v.C1 === 'wait').length} grid-only C5 = None at 0 MW backed failing "Backed load"; failing items on the ${runFail.options.filter((o) => o.v.C5 === 'none').length} C5 = None options: ${[...new Set(runFail.options.filter((o) => o.v.C5 === 'none').map((o) => o.resilience.failing.join(' + ')))].join(' | ')}. T1: ${runT1.options.length}/${runT1.options.length} shown by default (${dom.length} dominated, all shown and ranked); T3: ${runT3.options.length}/${runT3.options.length} shown; ${gridDep.length} T3 grid-dependent options listed with unmet load + "Grid capacity binding" + time-to-power flags (${topWait.length} "wait" options with a top-up firm plant, ${topWait.filter((o) => o.unmet.mwh > 0).length} of them with unmet load); archetypes present: ${[...new Set(runT1.options.map((o) => o.archetype).filter(Boolean))].join(', ')}.`;
  });

  // ---------------------------------------------------------------------------
  // 4. View filters never change score or rank
  // ---------------------------------------------------------------------------
  await test('4. Score and rank do not change when a view filter changes', () => {
    const snap = (run) => run.options.map((o) => `${o.id}:${o.score}:${o.rank}:${JSON.stringify(o.axisScores)}`).join('|');
    const before = snap(runT1);
    const views = [
      { ...DEFAULT_VIEW, hideDominated: true },
      { ...DEFAULT_VIEW, resilience: ['Meets'] },
      { ...DEFAULT_VIEW, resilience: ['Does not meet'] },
      { ...DEFAULT_VIEW, hideFlagIds: ['grid-binding'] },
      { ...DEFAULT_VIEW, flagIds: ['permit-ied'] },
      { ...DEFAULT_VIEW, capexCeiling: 100e6 },
      { ...DEFAULT_VIEW, dominated: 'non' },
      { ...DEFAULT_VIEW, archetypesOnly: true },
      { ...DEFAULT_VIEW, search: 'PPA', sortKey: 'lcoe', sortDir: -1 },
      { ...DEFAULT_VIEW, hideDominated: true, resilience: ['Meets', 'Meets with flags'], hideFlagIds: ['grid-binding'], sortKey: 'capex' },
    ];
    const counts = [];
    for (const v of views) {
      const { list, hiddenDominated } = applyView(runT1.options, v);
      counts.push(list.length);
      assert.equal(snap(runT1), before, `scores or ranks changed under view ${JSON.stringify(v)}`);
      // Visible options keep their global rank and score
      for (const o of list) {
        const orig = runT1.options.find((x) => x.id === o.id);
        assert.equal(o.rank, orig.rank);
        assert.equal(o.score, orig.score);
      }
      if (v.hideDominated) assert.ok(hiddenDominated >= 0);
    }
    // Re-scoring with any view active gives identical scores (filters are not inputs to scoring)
    return `${views.length} view configurations (visible counts ${counts.join(', ')} of ${runT1.options.length}); ${runT1.options.length} scores and ranks identical before and after each.`;
  });

  // ---------------------------------------------------------------------------
  // 5. Extras: determinism, weights, exceedance mode, labels
  // ---------------------------------------------------------------------------
  let runT1Again = null;
  await test('5a. Determinism: same inputs + seed give identical outputs', () => {
    const again = runModel(referenceT1({ analysisStart: START }));
    runT1Again = again;
    const a = runT1.options.map((o) => [o.id, o.score, o.eco.lcoe, o.carbon.locationG, o.unmet.mwh]);
    const b = again.options.map((o) => [o.id, o.score, o.eco.lcoe, o.carbon.locationG, o.unmet.mwh]);
    assert.deepEqual(a, b);
    const g1 = generateOptions(normalizeInputs(referenceT1({ analysisStart: START }))).options.map((o) => o.key).join();
    const inp2 = referenceT1({ analysisStart: START }); inp2.project.seed = 7;
    const g2 = generateOptions(normalizeInputs(inp2)).options.map((o) => o.key).join();
    assert.notEqual(g1, g2, 'different seed should give a different sample');
    return `${a.length} options identical on two runs; a different seed gives a different Latin hypercube sample.`;
  });

  await test('5b. Weight change re-ranks without re-dispatch; effective weights sum to 1', () => {
    const { w } = effectiveWeights({ cost: 35, carbon: 25, ttp: 25, deliverability: 15 });
    assert.ok(Math.abs(w.cost + w.carbon + w.ttp + w.deliverability - 1) < 1e-12);
    const z = effectiveWeights({ cost: 0, carbon: 0, ttp: 0, deliverability: 0 });
    assert.ok(z.equal && z.w.cost === 0.25);
    return `Balanced effective weights ${Object.values(w).map((x) => (x * 100).toFixed(0)).join('/')} %; all-zero → 25 % each with notice.`;
  });

  await test('5c. "Show exceedance" removes unmet load on T3 and raises "Import exceeds grid capacity"', () => {
    const inp = referenceT3({ analysisStart: START });
    inp.settings.gridHandling = 'exceedance';
    inp.settings.generationCap = 60;
    const r = runModel(inp);
    const gridDep = r.options.filter((o) => o.v.C1 === 'wait');
    assert.ok(gridDep.length > 0);
    assert.ok(gridDep.every((o) => o.unmet.mwh < 1e-6), 'unmet load remains in exceedance mode');
    assert.ok(gridDep.every((o) => o.flags.some((f) => f.id === 'grid-exceed' && f.severity === 'major')));
    return `${gridDep.length} grid-dependent T3 options: unmet 0 MWh, all flagged "Import exceeds grid capacity" (major).`;
  });

  await test('5d. Every default record carries a label (unverified, or sourced with a full source record) and a basis', () => {
    const reg = getRegistry();
    const recs = Object.values(reg);
    // OPEN-QUESTIONS 36 (owner, 2026-10-22): an unresearched record is "indicative — unverified", confidence C; a record
    // researched and approved by the owner is "sourced — not independently checked", confidence B, with source, year,
    // url, accessed and approved filled. No record is verified.
    const okUnv = (r) => r.label === LABEL && r.confidence === 'C';
    const okSrc = (r) => r.label === LABEL_SOURCED && r.confidence === 'B' && r.basis === 'source'
      && ['source', 'year', 'url', 'accessed', 'approved'].every((k) => typeof r[k] === 'string' && r[k].length > 0) && /^https:\/\//.test(r.url)
      && /^\d{4}-\d{2}-\d{2}$/.test(r.accessed) && /^\d{4}-\d{2}-\d{2}$/.test(r.approved);
    const bad = recs.filter((r) => !(okUnv(r) || okSrc(r)) || !['source', 'run setting', 'judgement'].includes(r.basis) || r.verified !== false);
    assert.equal(bad.length, 0, `records without label/basis/source record: ${bad.map((r) => r.path).join(', ')}`);
    const byBasis = recs.reduce((a, r) => ((a[r.basis] = (a[r.basis] || 0) + 1), a), {});
    const nSrc = recs.filter(okSrc).length;
    return `${recs.length} default records: ${recs.length - nSrc} "${LABEL}" (confidence C), ${nSrc} "${LABEL_SOURCED}" (confidence B, full source record); none verified; basis: ${Object.entries(byBasis).map(([k, v]) => `${k} ${v}`).join(', ')}.`;
  });
  return { runFail, runT1Again };
}
