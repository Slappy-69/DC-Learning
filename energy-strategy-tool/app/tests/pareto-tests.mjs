// Pareto trade-off view, tests 8a to 8h (HOOKS.paretoView, src/engine/pareto.js). Called from tests/run-tests.mjs, which
// lists what each test checks.

import assert from 'node:assert/strict';
import {
  referenceT1, runModel, normalizeInputs, applyView, DEFAULT_VIEW, getRegistry, effectiveWeights, HOOKS,
  paretoFrontier, weightedPick, paretoTableRows, PRESETS, highestWeightedScore, defaultView, activeFilterChips,
  activeFilterCount, paretoTtpClasses, defaultParetoAxes, tablePageSize, buildDefaultInputs, isRequirementCompliant,
} from '../src/engine/index.js';
import { scoreOptions, isAdequate } from '../src/engine/scoring.js';
import { readFileSync } from 'node:fs';
import { getViewBundle } from './view-bundle.mjs';

export async function paretoTests(test, { runT1, runT3, runFail, runT1Ms, START }) {
  // ---------------------------------------------------------------------------
  // 8. Pareto trade-off view
  // ---------------------------------------------------------------------------
  // Shallow copy of a run's options, as the UI does before re-scoring (App.jsx), so the original run
  // keeps its scores. Heavy results (dispatch, sizing, economics, carbon) are shared by reference.
  function rescoreCopy(run, weights) {
    const options = run.options.map((o) => ({ ...o }));
    const inputs = { ...run.inputs, weights: { ...weights } };
    const scoring = scoreOptions(options, inputs);
    return { ...run, inputs, options, scoring };
  }
  // Minimal synthetic option with the fields scoring and the Pareto view read.
  function synth(id, lcoe, carbon, ttp, deliv, res = 'Meets', capex = 1e8) {
    return {
      id, name: `Option ${id}`, archetype: null, custom: false, pinned: false, flags: [],
      eco: { lcoe, npvCost: lcoe * 1e7, capex }, carbon: { locationG: carbon, marketG: carbon, cfePct: 0.5 },
      ttp: { metric: ttp }, deliv: { score: deliv }, resilience: { status: res },
    };
  }

  await test('8a. Pareto set (non-dominated on the two plotted axes) is correct on a hand-checked example', () => {
    assert.equal(typeof HOOKS.paretoView, 'function', 'HOOKS.paretoView is not implemented');
    // Hand check (both axes lower is better):
    //  A (1,5)  frontier: lowest x
    //  B (2,3)  frontier: beats A on y
    //  E (2,3)  frontier: exact tie with B (ties do not dominate)
    //  C (3,4)  dominated by B (2 ≤ 3, 3 < 4)
    //  D (4,1)  frontier: lowest y
    //  F (5,5)  dominated by A, B, C, D, E
    //  G (1,6)  dominated by A (same x, higher y)
    //  H (NaN,1) not plottable, ignored
    const pts = [['A', 1, 5], ['B', 2, 3], ['C', 3, 4], ['D', 4, 1], ['E', 2, 3], ['F', 5, 5], ['G', 1, 6], ['H', NaN, 1]].map(([id, x, y]) => ({ id, x, y }));
    const f = paretoFrontier(pts);
    assert.deepEqual(f, ['A', 'B', 'E', 'D']);
    // Brute force agrees on 200 random point sets (seeded LCG, ties included by rounding).
    let seed = 12345; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    let checked = 0;
    for (let t = 0; t < 200; t++) {
      const P = Array.from({ length: 2 + Math.floor(rnd() * 40) }, (_, i) => ({ id: `p${String(i).padStart(2, '0')}`, x: Math.round(rnd() * 10), y: Math.round(rnd() * 10) }));
      const brute = P.filter((p) => !P.some((q) => q !== p && q.x <= p.x && q.y <= p.y && (q.x < p.x || q.y < p.y))).map((p) => p.id).sort();
      assert.deepEqual(paretoFrontier(P).slice().sort(), brute, `random set ${t}`);
      checked += P.length;
    }
    // Same check through the engine: a small screened set scored by scoreOptions, read by HOOKS.paretoView.
    const opts = [synth('o1', 100, 400, 20, 80), synth('o2', 120, 200, 20, 80), synth('o3', 130, 300, 20, 80), synth('o4', 200, 50, 20, 80), synth('o5', 210, 60, 20, 80)];
    const run = { options: opts, inputs: { weights: { cost: 35, carbon: 25, ttp: 25, deliverability: 15 }, settings: { costMetric: 'lcoe', carbonMetric: 'location', rankCompliantFirst: false } } };
    scoreOptions(run.options, run.inputs);
    const model = HOOKS.paretoView(run, { x: 'lcoe', y: 'location' });
    // o3 (130, 300) is beaten by o2 (120, 200); o5 (210, 60) by o4 (200, 50).
    assert.deepEqual(model.frontier, ['o1', 'o2', 'o4']);
    assert.deepEqual(model.points.filter((p) => p.onFrontier).map((p) => p.id).sort(), ['o1', 'o2', 'o4']);
    // With equal ttp and deliverability, the engine's 4-axis dominance mark must agree here.
    assert.deepEqual(opts.filter((o) => o.dominatedBy).map((o) => o.id).sort(), ['o3', 'o5']);
    // On T1: every frontier option is not beaten on both axes by any screened option.
    const mT1 = HOOKS.paretoView(runT1, { x: 'lcoe', y: 'location' });
    const xy = runT1.options.map((o) => ({ id: o.id, x: o.eco.lcoe, y: o.carbon.locationG }));
    const bruteT1 = xy.filter((p) => !xy.some((q) => q !== p && q.x <= p.x && q.y <= p.y && (q.x < p.x || q.y < p.y))).map((p) => p.id).sort();
    assert.deepEqual(mT1.frontier.slice().sort(), bruteT1);
    // Any two axes (§12.2), including a higher-is-better axis: time-to-power (lower) against deliverability (higher).
    const mTD = HOOKS.paretoView(runT1, { x: 'ttp', y: 'deliverability' });
    const td = runT1.options.map((o) => ({ id: o.id, x: o.ttp.metric, y: o.deliv.score }));
    const bruteTD = td.filter((p) => !td.some((q) => q !== p && q.x <= p.x && q.y >= p.y && (q.x < p.x || q.y > p.y))).map((p) => p.id).sort();
    assert.deepEqual(mTD.frontier.slice().sort(), bruteTD, 'frontier with a higher-is-better axis');
    assert.equal(mTD.yAxis.better, 'higher');
    return `hand example frontier A, B, E, D (C, F, G dominated; H not plottable); 200 random sets (${checked} points, with ties) match brute force; engine set frontier o1, o2, o4 with o3, o5 marked dominated; T1 LCOE vs location carbon: ${mT1.frontier.length} of ${runT1.options.length} on the frontier, equal to brute force; T1 time-to-power vs deliverability (higher is better): ${mTD.frontier.length} on the frontier, equal to brute force.`;
  });

  await test('8b. Weighted pick is the highest weighted score and moves with the weights, with no dispatch re-run', () => {
    const dispatchRunsBefore = runT1.timing.dispatchRuns;
    const presets = Object.entries(PRESETS);
    const picks = [];
    const t0p = performance.now();
    for (const [name, wts] of presets) {
      const r = rescoreCopy(runT1, wts);
      const model = HOOKS.paretoView(r, { x: 'lcoe', y: 'location' });
      // Independent check: weighted score recomputed by hand from the axis scores and effective weights.
      const { w } = effectiveWeights(wts);
      // Power adequacy first (OPEN-QUESTIONS 38): the pick is the highest weighted score among the options that serve
      // every hour; the highest score overall is marked separately when it is not adequate.
      let best = null, bestS = -Infinity, top = null, topS = -Infinity;
      for (const o of r.options) {
        const s = w.cost * o.axisScores.cost + w.carbon * o.axisScores.carbon + w.ttp * o.axisScores.ttp + w.deliverability * o.axisScores.deliverability;
        assert.ok(Math.abs(s - o.score) < 1e-9, 'weighted score mismatch');
        if (s > topS + 1e-12 || (Math.abs(s - topS) <= 1e-12 && o.id < top.id)) { topS = s; top = o; }
        if (!isAdequate(o)) continue;
        if (s > bestS + 1e-12 || (Math.abs(s - bestS) <= 1e-12 && o.id < best.id)) { bestS = s; best = o; }
      }
      assert.equal(model.pickId, best.id, `${name}: pick is not the highest weighted score among adequate options`);
      assert.equal(weightedPick(r.options).id, best.id);
      const rank1 = r.options.find((o) => o.rank === 1);
      assert.equal(model.pickId, rank1.id, `${name}: pick is not the rank-1 leader`);
      assert.equal(highestWeightedScore(r.options).id, top.id, `${name}: highest weighted score`);
      if (top.id === best.id) assert.equal(model.topScoreId, null, `${name}: a separate highest-score mark with compliant-first off`);
      else { assert.equal(model.topScoreId, top.id); assert.equal(model.topScoreReason, 'adequacy', `${name}: top scorer not adequate`); }
      assert.equal(model.points.filter((p) => p.isPick).length, 1, 'exactly one highlighted point');
      // Dispatch untouched: the same result objects, shared by reference.
      for (let i = 0; i < r.options.length; i++) {
        assert.equal(r.options[i].dispatch, runT1.options[i].dispatch);
        assert.equal(r.options[i].eco, runT1.options[i].eco);
      }
      picks.push([name, best.id, best.name, best.score]);
    }
    const ms = performance.now() - t0p;
    assert.equal(runT1.timing.dispatchRuns, dispatchRunsBefore, 'dispatch counter changed');
    const distinct = new Set(picks.map((p) => p[1]));
    assert.ok(distinct.size >= 2, 'the pick did not change across the weight presets');
    // Until 2026-10-22 this also required Balanced and Lowest cost to differ. With the UK ETS price approved on
    // 2026-10-22 (work package 0, batch 1) the T1 Balanced leader is also the Lowest cost and Lowest carbon pick, so a
    // fixed pair is a property of the data, not a requirement. The requirement (the pick moves with the weights) is
    // the distinct-picks check above.
    // Each preset (re-score + Pareto view on 2,000 options) is far below one 8760-h dispatch run (T1 took seconds).
    assert.ok(ms / presets.length < 1000, `re-score + view took ${(ms / presets.length).toFixed(0)} ms per preset`);
    return `${presets.length} weight presets, ${distinct.size} distinct picks: ${picks.map((p) => `${p[0]} → ${p[1]} (${p[3].toFixed(1)})`).join('; ')}. Pick = hand-computed argmax = rank 1 every time; dispatch/economics objects identical by reference; dispatch counter ${dispatchRunsBefore} before and after; ${(ms / presets.length).toFixed(0)} ms per preset for re-score + view (T1 full run ${(runT1Ms / 1000).toFixed(1)} s).`;
  });

  await test('8c. Dominance marking does not remove any option from the Pareto view, the list or the ranking', () => {
    const out = [];
    for (const [label, run] of [['T1', runT1], ['T3', runT3], ['T1 + C5 None', runFail]]) {
      const n = run.options.length;
      const dom = run.options.filter((o) => o.dominatedBy);
      assert.ok(dom.length > 0, `${label}: no dominated options to test with`);
      const reg = getRegistry();
      assert.equal(reg['settings.hideDominated'].value, false);
      assert.equal(DEFAULT_VIEW.hideDominated, false, 'default view must not hide dominated options');
      const model = HOOKS.paretoView(run, null); // default view, default axes
      assert.equal(model.points.length, n, `${label}: Pareto view drops options`);
      assert.equal(model.hiddenDominated, 0);
      const ids = new Set(model.points.map((p) => p.id));
      for (const o of dom) assert.ok(ids.has(o.id), `${label}: dominated ${o.id} missing from the Pareto view`);
      assert.equal(model.points.filter((p) => p.dominatedBy).length, dom.length, 'dominated marks not carried to the points');
      // Ranking: every option, dominated or not, has a unique rank 1..n.
      const ranks = run.options.map((o) => o.rank).sort((a, b) => a - b);
      assert.deepEqual(ranks, Array.from({ length: n }, (_, i) => i + 1));
      // The ranked list (applyView default) still lists every option.
      assert.equal(applyView(run.options, DEFAULT_VIEW).list.length, n);
      // Switching "Hide dominated options" on changes only what is shown, never a score or rank.
      const before = run.options.map((o) => [o.id, o.score, o.rank]);
      const hid = HOOKS.paretoView(run, null, { ...DEFAULT_VIEW, hideDominated: true });
      assert.equal(hid.points.length + hid.hiddenDominated, n);
      assert.equal(hid.pickId, model.pickId, 'pick changed when hiding dominated options');
      assert.deepEqual(hid.frontier, model.frontier, 'frontier changed when hiding dominated options');
      assert.deepEqual(run.options.map((o) => [o.id, o.score, o.rank]), before);
      out.push(`${label}: ${n}/${n} in the view (${dom.length} dominated, best dominated rank ${Math.min(...dom.map((o) => o.rank))}); hide on → ${hid.points.length} shown + ${hid.hiddenDominated} hidden, scores, ranks, pick and frontier unchanged`);
    }
    return out.join('; ') + '.';
  });

  // getViewBundle (the real view components bundled once with esbuild for static rendering): tests/view-bundle.mjs.
  // Set a registry record for the duration of fn, then restore it.
  async function withRecord(registry, path, value, fn) {
    const r = registry[path];
    assert.ok(r, `no record ${path}`);
    const old = r.value;
    r.value = value;
    try { return await fn(); } finally { r.value = old; }
  }
  const statusRank = (o) => (o.resilience.status === 'Meets' ? 2 : o.resilience.status === 'Meets with flags' ? 1 : 0);

  await test('8d. Every point in the Pareto chart has a matching row in the table alternative (rendered)', async () => {
    const B = await getViewBundle();
    const summary = [];
    const cases = [
      ['T1 default', runT1, null, DEFAULT_VIEW, 900],
      ['T1 NPV vs market, hide dominated', runT1, { x: 'npv', y: 'market' }, { ...DEFAULT_VIEW, hideDominated: true }, 900],
      ['T3 1−CFE, phone width', runT3, { x: 'lcoe', y: 'cfe' }, DEFAULT_VIEW, 360],
      ['T1 + C5 None', runFail, null, DEFAULT_VIEW, 360],
      ['T1 time-to-power vs deliverability', runT1, { x: 'ttp', y: 'deliverability' }, DEFAULT_VIEW, 900],
    ];
    for (const [label, run, axes, view, width] of cases) {
      const model = HOOKS.paretoView(run, axes, view);
      const chart = B.renderChart(model, width);
      const table = B.renderTable(model);
      const chartIds = [...chart.matchAll(/<path[^>]*data-id="([^"]+)"/g)].map((m) => m[1]);
      const rowIds = [...table.matchAll(/<tr[^>]*data-id="([^"]+)"/g)].map((m) => m[1]);
      assert.equal(chartIds.length, model.plottedCount, `${label}: chart point count`);
      assert.equal(new Set(chartIds).size, chartIds.length, `${label}: duplicate chart points`);
      const rowSet = new Set(rowIds);
      const missing = chartIds.filter((id) => !rowSet.has(id));
      assert.deepEqual(missing, [], `${label}: chart points without a table row`);
      assert.equal(rowIds.length, model.points.length, `${label}: table rows ≠ points in the view`);
      // Same values: each model row matches its point.
      const rows = paretoTableRows(model);
      for (let i = 0; i < rows.length; i++) {
        const pnt = model.points[i];
        assert.equal(rows[i].id, pnt.id); assert.equal(rows[i].x, pnt.x); assert.equal(rows[i].y, pnt.y); assert.equal(rows[i].score, pnt.score);
      }
      // The weighted pick is marked in both: drawn when it is plotted and shown, a table row when shown.
      assert.equal(/Weighted pick #/.test(chart), model.pickVisible, `${label}: pick label`);
      assert.equal((table.match(/class="row-pick/g) || []).length, model.pickShown ? 1 : 0, `${label}: pick row`);
      summary.push(`${label}: ${chartIds.length} points / ${rowIds.length} rows, ${missing.length} missing`);
    }
    return summary.join('; ') + '.';
  });

  await test('8e. Dominance is marked when the dominated option has an infinite cost (LCOE with no delivered energy)', () => {
    // Regression for scoring.js markDominance: the tolerance used max(1, |a|) of the dominated option's value,
    // so with a = Infinity the "strictly better" test became b < Infinity − Infinity = NaN (always false).
    const W = { cost: 35, carbon: 25, ttp: 25, deliverability: 15 };
    const S = { costMetric: 'lcoe', carbonMetric: 'location', rankCompliantFirst: false };
    const cases = [
      ['infinite cost, equal elsewhere', [synth('a', Infinity, 100, 20, 80), synth('b', 5, 100, 20, 80)], { a: 'b', b: null }],
      ['the same in mirror order', [synth('a', 5, 100, 20, 80), synth('b', Infinity, 100, 20, 80)], { a: null, b: 'a' }],
      ['both infinite: a tie, no dominance', [synth('a', Infinity, 100, 20, 80), synth('b', Infinity, 100, 20, 80)], { a: null, b: null }],
      ['an infinite cost never dominates', [synth('a', 5, 100, 20, 80), synth('b', Infinity, 90, 20, 80)], { a: null, b: null }],
      ['finite cost with a worse status does not dominate', [synth('a', Infinity, 100, 20, 80, 'Meets'), synth('b', 5, 100, 20, 80, 'Meets with flags')], { a: null, b: null }],
      ['finite near-tie inside the tolerance does not dominate', [synth('a', 100, 100, 20, 80), synth('b', 100 - 1e-8, 100, 20, 80)], { a: null, b: null }],
    ];
    for (const [label, opts, exp] of cases) {
      scoreOptions(opts, { weights: W, settings: S });
      const got = Object.fromEntries(opts.map((o) => [o.id, o.dominatedBy]));
      assert.deepEqual(got, exp, label);
    }
    // Through the view: hollow (dominated), listed as not plotted on an LCOE axis, hidden by "Hide dominated options".
    const run = { options: [synth('a', Infinity, 100, 20, 80), synth('b', 5, 100, 20, 80), synth('c', 7, 90, 20, 80)], inputs: { weights: W, settings: S } };
    scoreOptions(run.options, run.inputs);
    const m = HOOKS.paretoView(run, { x: 'lcoe', y: 'location' });
    const pa = m.points.find((p) => p.id === 'a');
    assert.equal(pa.dominatedBy, 'b'); assert.equal(pa.plotted, false); assert.deepEqual(m.notPlotted, ['a']);
    assert.ok(!HOOKS.paretoView(run, { x: 'lcoe', y: 'location' }, { ...defaultView(), hideDominated: true }).points.some((p) => p.id === 'a'));
    // T3: every infinite-cost option that a finite-cost option with no worse status matches or beats on carbon,
    // time-to-power and deliverability (exactly) is marked dominated.
    const inf = runT3.options.filter((o) => !Number.isFinite(o.metrics.cost));
    let mustBeDominated = 0;
    for (const o of inf) {
      const beaten = runT3.options.some((q) => q !== o && Number.isFinite(q.metrics.cost) && statusRank(q) >= statusRank(o)
        && q.metrics.carbon <= o.metrics.carbon && q.metrics.ttp <= o.metrics.ttp && q.metrics.deliverability >= o.metrics.deliverability);
      if (beaten) { mustBeDominated++; assert.ok(o.dominatedBy, `T3 ${o.id} (infinite LCOE) is beaten but not marked dominated`); }
    }
    return `${cases.length} hand-checked cases as expected (infinite cost dominated by an equal-elsewhere finite cost, both orders; infinite ties and infinite dominators not marked); view: hollow, not plotted, hidden by "Hide dominated options"; T3: ${inf.length} options with infinite LCOE, ${mustBeDominated} of them beaten exactly by a finite-cost option (each marked dominated), ${inf.filter((o) => o.dominatedBy).length} dominated in total.`;
  });

  await test('8f. Every registered view setting and run setting is the value the code uses', async () => {
    const reg = getRegistry();
    const B = await getViewBundle();
    const breg = B.getRegistry();
    const out = [];
    // (a) Run settings: the engine reads inputs.settings, whose defaults must be the registry values.
    const inputs = buildDefaultInputs({ analysisStart: START });
    const settingRecs = Object.keys(reg).filter((k) => k.startsWith('settings.'));
    for (const k of settingRecs) assert.deepEqual(inputs.settings[k.slice('settings.'.length)], reg[k].value, `${k}: input default differs from the registry value`);
    for (const k of Object.keys(inputs.settings)) assert.ok(reg[`settings.${k}`], `settings.${k} has no §18 record`);
    out.push(`${settingRecs.length} settings.* records = input defaults`);
    // (b) settings.hideDominated drives the initial view (App state, "Clear all filters", paretoView's default).
    assert.equal(reg['settings.hideDominated'].value, false, '"Hide dominated options" must default to off');
    assert.equal(defaultView().hideDominated, reg['settings.hideDominated'].value);
    assert.equal(DEFAULT_VIEW.hideDominated, reg['settings.hideDominated'].value, 'scoring.js DEFAULT_VIEW.hideDominated differs from the settings.hideDominated record');
    await withRecord(reg, 'settings.hideDominated', true, () => {
      assert.equal(defaultView().hideDominated, true);
      const m = HOOKS.paretoView(runT1, null); // default view argument
      assert.ok(m.hiddenDominated > 0 && m.points.length + m.hiddenDominated === runT1.options.length, 'paretoView default view does not follow settings.hideDominated');
    });
    assert.equal(HOOKS.paretoView(runT1, null).hiddenDominated, 0);
    out.push('hideDominated: record → defaultView() → paretoView default');
    // (c) view.pareto.ttpClasses: number of time-to-power colour classes.
    assert.equal(paretoTtpClasses(), reg['view.pareto.ttpClasses'].value);
    const m5 = HOOKS.paretoView(runT1, null);
    assert.equal(m5.ttpScale.maxClasses, reg['view.pareto.ttpClasses'].value);
    assert.ok(m5.ttpScale.classes <= m5.ttpScale.maxClasses);
    await withRecord(reg, 'view.pareto.ttpClasses', 2, () => {
      const m2 = HOOKS.paretoView(runT1, null);
      assert.equal(m2.ttpScale.maxClasses, 2);
      assert.ok(new Set(m2.points.map((q) => q.ttpClass)).size <= 2, 'more than 2 colour classes with ttpClasses = 2');
    });
    await withRecord(reg, 'view.pareto.ttpClasses', 9, () => assert.throws(() => HOOKS.paretoView(runT1, null), /ttpClasses/));
    out.push(`ttpClasses ${m5.ttpScale.maxClasses} (T1 uses ${m5.ttpScale.classes} after merging tied edges; 2 → ≤ 2)`);
    // (d) view.pareto.canvasAbove: Canvas strictly above the threshold, SVG at or below it (rendered, no forceSvg).
    const mT1 = HOOKS.paretoView(runT1, null);
    const n = mT1.plottedCount;
    const canvasCount = (html) => (html.match(/<canvas[^>]*class="pc-canvas"/g) || []).length;
    const pathCount = (html) => (html.match(/<path[^>]*data-id=/g) || []).length;
    const def = B.renderChart(mT1, 900, false);
    assert.equal(canvasCount(def), n > breg['view.pareto.canvasAbove'].value ? 1 : 0);
    assert.ok(def.includes(`more than ${breg['view.pareto.canvasAbove'].value} points`), 'Canvas note does not show the registered threshold');
    await withRecord(breg, 'view.pareto.canvasAbove', n, () => { const h = B.renderChart(mT1, 900, false); assert.equal(canvasCount(h), 0); assert.equal(pathCount(h), n); });
    await withRecord(breg, 'view.pareto.canvasAbove', n - 1, () => { const h = B.renderChart(mT1, 900, false); assert.equal(canvasCount(h), 1); assert.equal(pathCount(h), 0); });
    out.push(`canvasAbove ${breg['view.pareto.canvasAbove'].value}: T1 ${n} points on Canvas; threshold ${n} → SVG, ${n - 1} → Canvas`);
    // (e) view.pareto.display and (f) view.table.pageSize: the Trade-offs tab's first display and rows per page.
    const isChart = (h) => /role="application"/.test(h);
    const isTable = (h) => /class="rank-table pareto-table"/.test(h);
    const v0 = B.renderView(runT1, defaultView());
    assert.equal(breg['view.pareto.display'].value, 'chart');
    assert.ok(isChart(v0) && !isTable(v0), 'Trade-offs does not open on the chart');
    await withRecord(breg, 'view.pareto.display', 'table', async () => {
      const v = B.renderView(runT1, defaultView());
      assert.ok(isTable(v) && !isChart(v), 'view.pareto.display = table did not open the table');
      const rows = (v.match(/<tr[^>]*data-id=/g) || []).length;
      assert.equal(rows, breg['view.table.pageSize'].value, 'rows per page differ from view.table.pageSize');
      await withRecord(breg, 'view.table.pageSize', 7, () => {
        const v7 = B.renderView(runT1, defaultView());
        assert.equal((v7.match(/<tr[^>]*data-id=/g) || []).length, 7);
        assert.ok(v7.includes(`Page <!-- -->1<!-- --> of <!-- -->${Math.ceil(runT1.options.length / 7)}`) || v7.includes(`Page 1 of ${Math.ceil(runT1.options.length / 7)}`), 'pager does not follow view.table.pageSize');
      });
    });
    assert.equal(tablePageSize(), reg['view.table.pageSize'].value);
    out.push(`display "chart" (record "table" → table first); pageSize ${reg['view.table.pageSize'].value} rows (record 7 → 7 rows)`);
    // (g) view.pareto.xAxis / yAxis: "follow-scoring" follows the scoring metrics; an axis id fixes the axis.
    assert.deepEqual(defaultParetoAxes({ costMetric: 'npv', carbonMetric: 'market' }), { x: 'market', y: 'npv' }); // carbon across, cost up (work package 6)
    assert.deepEqual(HOOKS.paretoView(runT1, null).axes, defaultParetoAxes(runT1.inputs.settings));
    await withRecord(reg, 'view.pareto.xAxis', 'ttp', () => assert.equal(defaultParetoAxes({ costMetric: 'lcoe' }).x, 'ttp'));
    await withRecord(reg, 'view.pareto.yAxis', 'deliverability', () => assert.equal(HOOKS.paretoView(runT1, null).axes.y, 'deliverability'));
    await withRecord(reg, 'view.pareto.xAxis', 'nonsense', () => assert.throws(() => defaultParetoAxes({}), /xAxis/));
    out.push('axes follow-scoring (record "ttp" → x = time-to-power)');
    // (h2) view.siteTabBeta: the Site tab (Beta) switch, off by default; App.jsx starts from the record (the switch's
    // behaviour is checked in test 15 and browser check B30).
    assert.equal(reg['view.siteTabBeta'].value, true, 'the Site tab must be on by default (out of Beta)');
    assert.match(readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8'), /useState\(\(\) => viewSetting\('siteTabBeta'\) === true\)/, 'App.jsx does not start the Site tab switch from view.siteTabBeta');
    out.push('siteTabBeta on by default (App starts from the record)');
    // (i) Coverage: every registered view setting has a check above.
    // (h3) view.pareto.encoding (work package 7): resilience by default; ParetoView.jsx starts its select from the record.
    assert.equal(reg['view.pareto.encoding'].value, 'resilience');
    assert.match(readFileSync(new URL('../src/components/ParetoView.jsx', import.meta.url), 'utf8'), /useState\(\(\) => viewSetting\('pareto\.encoding'\)/, 'ParetoView.jsx does not start the encoding select from view.pareto.encoding');
    out.push('pareto encoding "resilience" (ParetoView starts from the record)');
    // (h4) view.showPartial (work package 50): the options that do not power the whole campus are left out until ticked
    // (tests/package50-b-tests.mjs checks the list, the chart and the cards).
    assert.equal(reg['view.showPartial'].value, false); assert.equal(DEFAULT_VIEW.showPartial, false);
    await withRecord(reg, 'view.showPartial', true, () => assert.equal(defaultView().showPartial, true));
    const probed = ['view.pareto.canvasAbove', 'view.pareto.display', 'view.pareto.encoding', 'view.pareto.ttpClasses', 'view.pareto.xAxis', 'view.pareto.yAxis', 'view.showPartial', 'view.siteTabBeta', 'view.table.pageSize'];
    assert.deepEqual(Object.keys(reg).filter((k) => k.startsWith('view.')).sort(), probed, 'a registered view setting has no usage check in test 8f');
    assert.deepEqual(Object.keys(breg).filter((k) => k.startsWith('view.')).sort(), probed);
    return out.join('; ') + '.';
  });

  await test('8g. AC5: the highlighted pick is the weighted leader (rank 1, the header leader) with "Rank requirement-compliant options first" on or off', async () => {
    const B = await getViewBundle();
    const W = { cost: 35, carbon: 25, ttp: 25, deliverability: 15 };
    // x is best on every axis but does not meet the resilience requirement.
    const mk = (cf) => {
      const run = { options: [synth('x', 50, 50, 12, 90, 'Does not meet'), synth('y', 60, 60, 18, 80, 'Meets'), synth('z', 70, 55, 20, 70, 'Meets with flags')], inputs: { weights: W, settings: { costMetric: 'lcoe', carbonMetric: 'location', rankCompliantFirst: cf } } };
      scoreOptions(run.options, run.inputs);
      return run;
    };
    for (const cf of [false, true]) {
      const run = mk(cf);
      const m = HOOKS.paretoView(run, { x: 'lcoe', y: 'location' });
      const rank1 = run.options.find((o) => o.rank === 1);
      assert.equal(m.pickId, rank1.id); assert.equal(weightedPick(run.options).id, rank1.id); assert.equal(m.leaderId, m.pickId);
      assert.equal(m.points.filter((q) => q.isPick).length, 1, 'exactly one highlighted pick');
      assert.equal(highestWeightedScore(run.options).id, 'x');
      if (!cf) {
        assert.equal(m.pickId, 'x'); assert.equal(m.topScoreId, null); assert.equal(m.points.filter((q) => q.isTopScore).length, 0);
      } else {
        assert.equal(m.pickId, 'y', 'with compliant-first on, the pick must be rank 1');
        assert.equal(m.topScoreId, 'x'); assert.equal(m.topScoreReason, 'compliant-first');
        assert.deepEqual(m.points.filter((q) => q.isTopScore).map((q) => q.id), ['x']);
        const chart = B.renderChart(m, 900);
        assert.match(chart, /Weighted pick #1/); assert.match(chart, new RegExp(`Highest score #${m.topScoreRank}`));
        const table = B.renderTable(m);
        assert.equal((table.match(/class="row-pick/g) || []).length, 1); assert.equal((table.match(/badge-top/g) || []).length, 1);
        const html = B.renderView(run, defaultView());
        assert.match(html, /is on and its resilience status is/, 'pick line does not say why the highest score is not the pick');
      }
    }
    // Site fit is not a requirement check any more (walkthrough, 2026-10-21; BRIEF §11, AC 27): with the Site tab as
    // Beta, "compliant" means the resilience status only. An option that does not fit keeps its place with the
    // toggle on or off, and no score changes. (Before 2026-10-22 this checked the opposite, review D9.)
    const mkSite = (cf) => {
      const opts = [synth('x', 50, 50, 12, 90, 'Meets'), synth('y', 60, 60, 18, 80, 'Meets'), synth('z', 70, 55, 20, 70, 'Meets with flags')];
      opts[0].siteFit = { status: 'Does not fit' }; opts[1].siteFit = { status: 'Fits' }; opts[2].siteFit = { status: 'Fits with flags' };
      const run = { options: opts, inputs: { weights: W, settings: { costMetric: 'lcoe', carbonMetric: 'location', rankCompliantFirst: cf } } };
      scoreOptions(run.options, run.inputs);
      return run;
    };
    for (const cf of [false, true]) {
      const run = mkSite(cf);
      const m = HOOKS.paretoView(run, { x: 'lcoe', y: 'location' });
      const scores = Object.fromEntries(run.options.map((o) => [o.id, o.score]));
      assert.deepEqual(scores, Object.fromEntries(mk(cf).options.map((o) => [o.id, o.score])), 'site fit changed a score');
      assert.equal(m.pickId, 'x', `compliant-first ${cf ? 'on' : 'off'}: an option that does not fit must not be demoted`);
      assert.equal(run.options.find((o) => o.id === 'x').rank, 1);
      assert.equal(m.topScoreId, null);
      assert.ok(!('topScoreSiteFit' in m) || m.topScoreSiteFit == null);
    }
    // Real data: the test-3 sample (36 options) and a smaller C5 = None sample (other open choices locked to their
    // first value), every weight preset, toggle off and on.
    const small = (() => {
      const inp = referenceT1({ analysisStart: START });
      const nrm = normalizeInputs(inp);
      for (const [id, st] of Object.entries(nrm.choices)) if (id !== 'C5' && st.state === 'open') inp.choices[id] = { state: 'locked', values: [st.values[0]] };
      inp.choices.C5 = { state: 'open', values: [...new Set([...nrm.choices.C5.values, 'none'])] };
      inp.settings.sampleAboveCap = false;
      return runModel(inp);
    })();
    let divergent = 0, combos = 0;
    const divergentCases = [];
    for (const [sampleLabel, sample] of [['T1 + C5 None (test 3)', runFail], [`C5 None, ${small.options.length} options`, small]]) {
      for (const [presetName, wts] of Object.entries(PRESETS)) {
        for (const cf of [false, true]) {
          const options = sample.options.map((o) => ({ ...o }));
          const inputs = { ...sample.inputs, weights: { ...wts }, settings: { ...sample.inputs.settings, rankCompliantFirst: cf } };
          scoreOptions(options, inputs);
          const r = { ...sample, inputs, options };
          const m = HOOKS.paretoView(r, null);
          const rank1 = options.find((o) => o.rank === 1);
          assert.equal(m.pickId, rank1.id); assert.equal(weightedPick(options).id, rank1.id);
          assert.equal(m.points.filter((q) => q.isPick).length, 1);
          const top = highestWeightedScore(options);
          if (top.id !== rank1.id) {
            divergent++;
            divergentCases.push(`${sampleLabel}, ${presetName}: top scorer rank ${top.rank} (${top.resilience.status}${top.siteFit ? `, ${top.siteFit.status}` : ''})`);
            // Review D9: compliant means resilience not "Does not meet" and site fit not "Does not fit".
            // Power adequacy first (OPEN-QUESTIONS 38), then compliant-first when on.
            assert.ok(!isAdequate(top) || (cf && !isRequirementCompliant(top)), 'top scorer differs from rank 1 for no ranking reason');
            assert.equal(m.topScoreId, top.id); assert.equal(m.topScoreReason, !isAdequate(top) ? 'adequacy' : 'compliant-first');
            assert.deepEqual(m.points.filter((q) => q.isTopScore).map((q) => q.id), [top.id]);
          } else assert.equal(m.topScoreId, null);
          combos++;
        }
      }
    }
    assert.ok(divergent >= 1, 'no real-data case where the highest weighted score is not rank 1');
    // The header leader and the live announcement in App.jsx come from the same function.
    const appSrc = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
    assert.match(appSrc, /weightedPick\(run\.options\)/, 'App.jsx header leader is not derived from weightedPick()');
    // A pick that is not drawn says why: hidden by "Hide dominated options" (zero-weight tie), by other filters, or not plottable.
    const tie = { options: [synth('a', 50, 100, 20, 80), synth('b', 40, 100, 20, 80)], inputs: { weights: { cost: 0, carbon: 1, ttp: 0, deliverability: 0 }, settings: { costMetric: 'lcoe', carbonMetric: 'location', rankCompliantFirst: false } } };
    scoreOptions(tie.options, tie.inputs);
    assert.equal(tie.options[0].dominatedBy, 'b');
    const mt = HOOKS.paretoView(tie, { x: 'lcoe', y: 'location' }, { ...defaultView(), hideDominated: true });
    assert.equal(mt.pickId, 'a'); assert.equal(mt.pickShown, false); assert.equal(mt.pickHiddenBy, 'hide-dominated'); assert.equal(mt.pickDominatedBy.id, 'b');
    assert.match(B.renderView(tie, { ...defaultView(), hideDominated: true }), /Hide dominated options&quot; hides it|Hide dominated options" hides it/);
    assert.equal(HOOKS.paretoView(tie, { x: 'lcoe', y: 'location' }, { ...defaultView(), search: 'Option b' }).pickHiddenBy, 'filters');
    const np = { options: [synth('a', Infinity, 10, 20, 80), synth('b', 40, 50, 20, 80)], inputs: { weights: { cost: 0, carbon: 1, ttp: 0, deliverability: 0 }, settings: { costMetric: 'lcoe', carbonMetric: 'location', rankCompliantFirst: false } } };
    scoreOptions(np.options, np.inputs);
    const mn = HOOKS.paretoView(np, { x: 'lcoe', y: 'location' });
    assert.equal(mn.pickId, 'a'); assert.equal(mn.pickShown, true); assert.equal(mn.pickPlotted, false); assert.equal(mn.pickVisible, false);
    assert.equal(/Weighted pick #/.test(B.renderChart(mn, 900)), false);
    assert.match(B.renderView(np, defaultView()), /Not drawn: it has no finite value on an axis/);
    return `synthetic: toggle off → pick = rank 1 = top scorer, no second mark; toggle on → pick = rank 1 (Meets), top scorer (Does not meet, rank ${mk(true).options.find((o) => o.id === 'x').rank}) marked separately with the reason in the pick line; site fit: toggle on → a "Does not fit" top scorer that meets resilience ranks after the fitting options (rank 3), scores unchanged, reason names the site-fit status; real samples: ${combos} sample × preset × toggle combinations, pick = rank 1 in all, ${divergent} with a separate highest-score mark (${divergentCases.join('; ')}; toggle on in each); App.jsx leader = weightedPick(); undrawn pick explained (hide-dominated tie, filters, not plottable).`;
  });

  await test('8h. Every active view filter is a removable chip, and the header filter count matches applyView()', async () => {
    const views = [
      { ...DEFAULT_VIEW, resilience: ['Meets'] },
      { ...DEFAULT_VIEW, resilience: ['Meets', 'Does not meet'] },
      { ...DEFAULT_VIEW, flagIds: ['permit-ied'] },
      { ...DEFAULT_VIEW, hideFlagIds: ['grid-binding', 'tech-nascent'] },
      { ...DEFAULT_VIEW, capexCeiling: 100e6 },
      { ...DEFAULT_VIEW, dominated: 'non' },
      { ...DEFAULT_VIEW, dominated: 'only', hideDominated: true },
      { ...DEFAULT_VIEW, archetypesOnly: true, search: 'PPA' },
      { ...DEFAULT_VIEW, resilience: ['Meets with flags'], flagIds: ['grid-binding'], hideFlagIds: ['permit-ied'], capexCeiling: 2e8, dominated: 'non', archetypesOnly: true, search: 'Grid' },
      { ...DEFAULT_VIEW, siteFit: ['Fits'] },
      { ...DEFAULT_VIEW, siteFit: ['Fits', 'Fits with flags'], landTakeCeilingHa: 9 },
      { ...DEFAULT_VIEW, landTakeCeilingHa: 5.5, flagIds: ['site-does-not-fit'] },
      { ...DEFAULT_VIEW, siteFit: ['Does not fit'], resilience: ['Meets'], hideFlagIds: ['site-relaxed'], landTakeCeilingHa: 12 },
    ];
    let chipsChecked = 0;
    for (const v of views) {
      const chips = activeFilterChips(v);
      assert.equal(activeFilterCount(v), applyView(runT1.options, v).chips.length, `filter count ≠ applyView chips for ${JSON.stringify(v)}`);
      for (const c of chips) {
        const left = activeFilterChips(c.remove(v)).map((x) => x.id);
        assert.deepEqual(left, chips.filter((x) => x.id !== c.id).map((x) => x.id), `removing "${c.label}" removed something else`);
        chipsChecked++;
      }
      let w = v;
      for (let cs = activeFilterChips(w); cs.length; cs = activeFilterChips(w)) w = cs[0].remove(w);
      assert.equal(applyView(runT1.options, { ...w, hideDominated: false }).list.length, runT1.options.length, 'removing every chip did not restore every option');
    }
    assert.ok(activeFilterChips({ ...DEFAULT_VIEW, capexCeiling: 100e6 })[0].label.includes('€100 m'));
    assert.deepEqual(activeFilterChips({ ...DEFAULT_VIEW, siteFit: ['Fits', 'Does not fit'], landTakeCeilingHa: 7.25 }).map((c) => c.label), ['Site fit: Fits', 'Site fit: Does not fit', 'Land take ≤ 7.25 ha']);
    assert.equal(activeFilterCount({ ...DEFAULT_VIEW, siteFit: ['Fits', 'Does not fit'], landTakeCeilingHa: 7.25 }), 2, 'site-fit statuses count as one filter kind');
    const B = await getViewBundle();
    const html = B.renderView(runT1, { ...defaultView(), resilience: ['Meets'], hideFlagIds: ['grid-binding', 'permit-ied'], capexCeiling: 100e6 });
    assert.equal((html.match(/aria-label="Remove filter: /g) || []).length, 4, 'one remove button per chip on the Trade-offs tab');
    const html2 = B.renderView(runT1, { ...defaultView(), siteFit: ['Fits', 'Fits with flags'], landTakeCeilingHa: 9 });
    assert.equal((html2.match(/aria-label="Remove filter: (Site fit|Land take)/g) || []).length, 3, 'site-fit and land-take chips on the Trade-offs tab');
    return `${views.length} view states (incl. site fit and land-take ceiling), ${chipsChecked} chips each removed alone (only that filter goes); filter count = applyView chips in every state; removing every chip restores all ${runT1.options.length} options; Trade-offs renders one remove button per chip (site-fit and land-take chips included).`;
  });
}
