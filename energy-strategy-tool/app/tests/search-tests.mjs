// 112 to 115. The sizing search (work package 44; owner's option B, OPEN-QUESTIONS 2; decisions A to E of 2026-12-08;
// Claude's readings, OPEN-QUESTIONS 304). The suite runs the menu alone (tests/test-env.mjs sets ESTOOL_LEGACY_SIZING),
// so these tests set the method on their inputs. The search run uses a count limit of 150 to keep the suite short; the
// T1 comparison at the first value of 2,000 is in verification/sizing-search-44/.

import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { runModel, mergeRuns, startPooledRun, toTransferable, searchMergedSteps, appendLogEvents } from '../src/engine/run.js';
import { validateRunLog, STAGES } from '../src/engine/runlog.js';
import { evaluateOption } from '../src/engine/option.js';
import { buildContext } from '../src/engine/context.js';
import { referenceT1, normalizeInputs, choiceLabel, getRegistry, TECH } from '../src/engine/defaults.js';
import { sizeOption } from '../src/engine/sizing.js';
import { choiceKey, canonical, optionName } from '../src/engine/generator.js';
import { effectiveWeights } from '../src/engine/scoring.js';
import { bessOf, sharesOf, sharesString } from '../src/engine/sizeparts.js';
import { mixKeyOf, objectiveOf, searchStage, SEARCH_SETTING_LABEL, SEARCH_NOT_LAID_OUT } from '../src/engine/search.js';
import { computeKeyOf } from '../src/runState.js';

const COUNT = 150;
const snap = (r) => r.options.slice().sort((a, b) => a.rank - b.rank).map((o) => `${o.id}:${o.score.toFixed(9)}:${o.rank}`).join('|');
const same = (a, b, what) => assert.ok(a === b || (Number.isFinite(a) && Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a))), `${what}: ${a} against ${b}`);

export async function searchTests(test, { runT1, START }) {
  const inputs = () => { const I = referenceT1({ analysisStart: START }); I.settings.sizingMethod = 'search'; I.settings.searchCount = COUNT; return I; };
  const sized = runT1.options.find((x) => x.v.C10 === 'roof' && bessOf(x.v.C12) && x.v.C13 !== 'none');

  await test('112. Sizing search: the sizes travel in the choice vector (a battery size and a PPA coverage off the menu in C12 and C14, the solar and wind shares in SZ); menu options keep their keys, ids and names; the sizing reads every size; the mix key leaves the sizes out', () => {
    assert.ok(sized, 'T1 has an option with roof solar, a battery of fixed size and a PPA');
    assert.deepEqual(bessOf('3h35'), { h: 3, pct: 35 });
    for (const x of ['none', 'shortfall', 'trigger', 'n/a', '2h0', '2h101']) assert.equal(bessOf(x), null, x);
    assert.deepEqual(sharesOf({ SZ: 'pv=60,wt=50' }), { pv: 60, wt: 50 });
    assert.deepEqual(sharesOf({}), { pv: 100, wt: 100 });
    assert.equal(sharesString({ pv: 100, wt: 100 }), '');
    assert.equal(sharesString({ pv: 60, wt: 100 }), 'pv=60');
    assert.equal(choiceLabel('C12', '3h35'), '3 h at 35 %');
    assert.equal(choiceLabel('C12', '2h25'), '2 h at 25 %');
    assert.equal(choiceLabel('C14', '65'), '65 %');
    assert.equal(choiceKey(sized.v), sized.key);
    assert.ok(runT1.options.every((o) => !o.key.includes('SZ=') && !o.v.SZ), 'no menu option carries SZ');
    const v2 = { ...sized.v, SZ: 'pv=50' };
    assert.equal(choiceKey(v2), `${sized.key}|SZ=pv=50`);
    assert.equal(canonical(v2).SZ, 'pv=50');
    const s0 = sizeOption(runT1.ctx, sized.v);
    const s1 = sizeOption(runT1.ctx, { ...sized.v, C12: '3h35', C14: '65', SZ: 'pv=50' });
    same(s1.bess.mw, 0.35 * s1.designMW, 'battery power 35 % of the design facility load');
    same(s1.bess.mwh, 3 * s1.bess.mw, 'battery energy 3 h');
    same(s1.ppa.coverage, 0.65, 'PPA coverage');
    assert.ok(s0.solarRoofMWp > 0);
    same(s1.solarRoofMWp, s0.solarRoofMWp / 2, 'roof solar at 50 %');
    assert.ok(s1.sentences.some((t) => /Solar size found by the sizing search: 50 %/.test(t)));
    assert.match(optionName({ ...sized.v, C12: '3h35' }, s1), /BESS 3 h at 35 %/);
    assert.match(optionName(sized.v, s0), /BESS \d h(?! at)/, 'menu names unchanged');
    assert.equal(mixKeyOf(sized.v), mixKeyOf({ ...sized.v, C12: '3h35', C14: '65', SZ: 'pv=50' }));
    assert.notEqual(mixKeyOf(sized.v), mixKeyOf({ ...sized.v, C12: 'none' }), 'no battery is another mix');
    // Wind: the share of the turbines that fit (off-site land, so the small T1 site does not matter).
    const I = referenceT1({ analysisStart: START }); I.site.offsiteLandHa = 4 * TECH.wind.p.haPerTurbine + 1;
    const ctxW = buildContext(normalizeInputs(I));
    const vw = { ...sized.v, C11: 'offsite' };
    const w0 = sizeOption(ctxW, vw), w1 = sizeOption(ctxW, { ...vw, SZ: 'wt=50' });
    assert.ok(w0.windTurbines >= 2, `${w0.windTurbines} turbines fit`);
    assert.equal(w1.windTurbines, Math.max(1, Math.round(w0.windTurbines / 2)));
    return `battery 3h35 → ${s1.bess.mw.toFixed(1)} MW / ${s1.bess.mwh.toFixed(1)} MWh; roof solar ${s0.solarRoofMWp.toFixed(2)} → ${s1.solarRoofMWp.toFixed(2)} MWp; wind ${w0.windTurbines} → ${w1.windTurbines} turbines`;
  });

  let rs = null;
  await test(`113. Sizing search on T1 (count limit ${COUNT}): the menu is kept whole and unchanged (the cross-check); each size found ranks above the menu's best size of its mix on the menu ranking's own scales, sits on the search grid and re-evaluates to the same figures (the same chain and ledger); the count limit holds; the run flag, the summary and the log say what it did; the menu-only run says the search is off`, () => {
    const t0 = performance.now();
    rs = runModel(inputs());
    const ms = performance.now() - t0;
    const S = rs.search;
    assert.equal(S.method, 'search');
    assert.ok(S.evaluations > 0 && S.evaluations <= COUNT, `${S.evaluations} sizes tried`);
    assert.equal(S.evaluations, S.perMixResults.reduce((a, r) => a + r.evals, 0));
    assert.ok(S.mixesSearched >= 1);
    const found = rs.options.filter((o) => o.search);
    assert.equal(found.length, S.added);
    assert.equal(rs.options.length, runT1.options.length + found.length);
    // The menu, whole and unchanged.
    const byId = new Map(rs.options.map((o) => [o.id, o]));
    for (const o of runT1.options) {
      const q = byId.get(o.id);
      assert.ok(q, `menu option ${o.id} kept`);
      assert.ok(!q.search);
      same(q.eco.lcoe, o.eco.lcoe, `${o.id} LCOE`); same(q.eco.npvCost, o.eco.npvCost, `${o.id} NPV`);
      same(q.carbon.locationG, o.carbon.locationG, `${o.id} carbon`); same(q.ttp.metric, o.ttp.metric, `${o.id} time to power`);
      same(q.deliv.score, o.deliv.score, `${o.id} deliverability`);
      assert.equal(q.resilience.status, o.resilience.status); assert.equal(q.flags.length, o.flags.length, `${o.id} flags`);
    }
    // Each size found: better than its mix's best menu size on the menu's scales, on the grid, from its start's mix.
    const I = rs.inputs;
    const ref = { w: effectiveWeights(I.weights).w, ranges: runT1.scoring.ranges, settings: { costMetric: I.settings.costMetric, carbonMetric: I.settings.carbonMetric }, inputs: I };
    const menuById = new Map(runT1.options.map((o) => [o.id, o]));
    for (const o of found) {
      const from = menuById.get(o.search.fromId);
      assert.ok(from, `${o.id}: started from a menu option`);
      assert.equal(mixKeyOf(o.v), mixKeyOf(from.v), `${o.id}: same technology mix as its start`);
      const a = objectiveOf(o, ref), b = objectiveOf(from, ref);
      assert.ok(a.g > b.g || (a.g === b.g && a.s > b.s), `${o.id}: ranks above its start on the menu's scales (${a.g}/${a.s} against ${b.g}/${b.s})`);
      const bt = bessOf(o.v.C12);
      if (bt) assert.ok(bt.pct % 5 === 0 && bt.pct >= 5 && bt.pct <= 100 && bt.h >= 1 && bt.h <= 8, `${o.id}: battery ${o.v.C12}`);
      if (o.v.C13 !== 'none' && o.v.C13 !== 'n/a') assert.ok(Number(o.v.C14) % 5 === 0 && Number(o.v.C14) >= 5 && Number(o.v.C14) <= 100, `${o.id}: PPA ${o.v.C14}`);
      const sh = sharesOf(o.v);
      assert.ok(sh.pv % 10 === 0 && sh.wt % 10 === 0, `${o.id}: shares ${o.v.SZ}`);
      assert.equal(o.key, choiceKey(o.v)); assert.ok(o.search.place >= 1 && o.search.place <= rs.search.bestPerMix);
      assert.ok(Array.isArray(o.search.changes) && o.search.changes.length >= 1, `${o.id}: says what changed`);
      // Tried without a layout (the site-fit penalty is off): the site fit says so (the Site tab lays it out when shown).
      assert.ok(o.siteFit && o.siteFit.skipped && o.siteFit.reasons[0] === SEARCH_NOT_LAID_OUT, `${o.id}: not laid out, and says why`);
    }
    for (const o of found.slice(0, 3)) {
      const e = evaluateOption(rs.ctx, o.v, { skipLayout: true });
      same(e.eco.lcoe, o.eco.lcoe, `${o.id} LCOE re-evaluated`); same(e.eco.npvCost, o.eco.npvCost, `${o.id} NPV re-evaluated`);
      same(e.carb.locationG, o.carbon.locationG, `${o.id} carbon re-evaluated`); same(e.ttp.metric, o.ttp.metric, `${o.id} time to power re-evaluated`);
    }
    const flag = rs.runFlags.find((f) => f.id === 'gen-search');
    assert.ok(flag && flag.message.includes(SEARCH_SETTING_LABEL) && /cross-check/.test(flag.message), 'run flag');
    assert.match(flag.message, /under the run's weights \(cost 35, carbon 25, time-to-power 25, buildability 15 %\)/, 'the run flag names the weights the sizes were found under');
    const v = validateRunLog(rs.log);
    assert.ok(v.ok, v.problems.join('; '));
    assert.equal(STAGES[STAGES.length - 1].id, 'sizing-search');
    const end = rs.log.filter((e) => e.stage === 'sizing-search' && e.event === 'end')[0];
    assert.equal(end.detail.evaluations, S.evaluations); assert.equal(end.detail.added, S.added);
    // The menu-only run (the suite's T1) says the search is off, and logs the stage at once.
    assert.equal(runT1.search.method, 'menu');
    assert.ok(runT1.options.every((o) => !o.search));
    assert.match(runT1.runFlags.find((f) => f.id === 'gen-search').message, /Sizing search off/);
    assert.ok(runT1.log.some((e) => e.stage === 'sizing-search' && e.event === 'end' && e.detail.method === 'menu'));
    const best = found.length ? found.reduce((m, o) => (o.rank < m.rank ? o : m)) : null;
    return `${S.evaluations} sizes tried for ${S.mixesSearched} mixes (of ${S.mixesSearchable}); ${S.added} options added${best ? `, the best at #${best.rank} (${best.search.changes.map((c) => `${c.what.toLowerCase()} ${c.from} → ${c.to}`).join('; ')})` : ''}; run ${(ms / 1000).toFixed(1)} s`;
  });

  await test('114. Sizing search in the worker pool: the merge searches the same sizes and gives the same list, scores and ranks as the one-thread run; so does the app’s path (the merge without the search, then the search in time slices and its events added to the merged log); both logs are complete and in order', () => {
    assert.ok(rs, 'test 113 ran');
    const I = inputs();
    const parts = [0, 1].map((k) => toTransferable(runModel(I, { sliceIndex: k, sliceCount: 2, skipScore: true, source: `worker ${k}` })));
    const parts2 = structuredClone(parts);
    const coord = startPooledRun(I, {});
    const merged = mergeRuns(parts, I, { log: coord.log });
    assert.equal(snap(merged), snap(rs), 'pool merge = one-thread run');
    assert.ok(validateRunLog(merged.log).ok, validateRunLog(merged.log).problems.join('; '));
    assert.equal(merged.search.added, rs.search.added);
    assert.ok(merged.runFlags.some((f) => f.id === 'gen-search'));
    const coord2 = startPooledRun(I, {});
    const run2 = mergeRuns(parts2, I, { log: coord2.log, search: false });
    assert.ok(!run2.options.some((o) => o.search), 'no search in the merge itself');
    const before = coord2.log.events.length;
    const it = searchMergedSteps(run2, I, coord2.log);
    let r = it.next(), slices = 0;
    while (!r.done) { r = it.next(); slices++; }
    run2.log = appendLogEvents(run2.log, coord2.log.events.slice(before));
    assert.equal(snap(run2), snap(rs), 'app path = one-thread run');
    const v = validateRunLog(run2.log);
    assert.ok(v.ok, v.problems.join('; '));
    return `${merged.options.length} options in both; the app's path yielded ${slices} times`;
  });

  await test('115. Sizing search settings and screens: "How options are sized" (search by default outside the suite, menu as the cross-check) and the count limit (2,000, a judgement labelled "a setting to be tuned"); older studies get both; a change asks for a new run; the grid steps are judgement records; the ranked list tags a searched size, the option detail says what the search did, the PDF names the method and marks the searched sizes; with "Site layout in the run" set to every option, the sizes added are laid out', () => {
    const reg = getRegistry();
    assert.equal(reg['settings.searchCount'].value, 2000);
    assert.equal(reg['settings.searchCount'].basis, 'judgement');
    assert.match(reg['settings.searchCount'].note, /A setting to be tuned/);
    for (const p of ['search.bessPctStep', 'search.bessHoursMax', 'search.ppaPctStep', 'search.shareStep', 'search.perMix', 'search.bestPerMix']) assert.equal(reg[p] && reg[p].basis, 'judgement', p);
    const old = referenceT1({ analysisStart: START }); delete old.settings.sizingMethod; delete old.settings.searchCount;
    const n = normalizeInputs(old);
    assert.equal(n.settings.sizingMethod, 'menu', 'the suite runs the menu alone');
    assert.equal(n.settings.searchCount, 2000);
    const big = referenceT1({ analysisStart: START }); big.settings.searchCount = 99999;
    assert.equal(normalizeInputs(big).settings.searchCount, 20000);
    const a = referenceT1({ analysisStart: START }), b = referenceT1({ analysisStart: START }); b.settings.sizingMethod = 'search';
    assert.notEqual(computeKeyOf(a), computeKeyOf(b), 'changing the method asks for a new run');
    // Outside the suite (no switch): the search is the default.
    const env = { ...process.env }; delete env.ESTOOL_LEGACY_SIZING;
    const durl = new URL('../src/engine/defaults.js', import.meta.url).href;
    const out = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', `import { registryValue, normalizeInputs, buildDefaultInputs } from '${durl}'; const n = normalizeInputs(buildDefaultInputs()); console.log(JSON.stringify({ reg: registryValue('settings.sizingMethod'), m: n.settings.sizingMethod, c: n.settings.searchCount }));`], { env }).toString());
    assert.deepEqual(out, { reg: 'search', m: 'search', c: 2000 });
    const src = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
    const panel = src('../src/components/InputsPanel.jsx');
    assert.ok(panel.includes('label="How options are sized"') && panel.includes('Search count limit (a setting to be tuned)') && panel.includes("['menu', 'Menu sizes only (the cross-check)']"));
    assert.ok(src('../src/components/RankedList.jsx').includes('sized by search'));
    assert.ok(src('../src/components/OptionDetail.jsx').includes('Sized by the search.'));
    assert.ok(src('../src/report/appendices.js').includes('options sized by the sizing search') && src('../src/report/appendices.js').includes("o.search ? ' (sized by the search)' : ''"));
    // "Site layout in the run" set to every option: the sizes are tried without a layout, and the options added are laid out.
    assert.ok(rs, 'test 113 ran');
    const bestFound = rs.options.filter((o) => o.search).sort((p, q) => p.rank - q.rank)[0];
    const few = structuredClone(runT1.options.filter((o) => mixKeyOf(o.v) === mixKeyOf(bestFound.v)));
    const I2 = normalizeInputs({ ...inputs(), settings: { ...inputs().settings, searchCount: 40, siteLayoutScope: 'all' } });
    const quiet = { start() {}, progress() {}, end() {} };
    // The mix of test 113's best size alone, on the scales of the menu's whole ranking (as in the run), so the search finds the same sizes.
    const it = searchStage({ log: quiet, ctx: runT1.ctx, inputs: I2, options: few, scoring: runT1.scoring, skipLayout: true, layoutFound: true });
    let r = it.next(); while (!r.done) r = it.next();
    assert.ok(r.value.added.length >= 1, 'the search adds a size');
    for (const o of r.value.added) assert.ok(o.siteFit && !o.siteFit.skipped && ['Fits', 'Fits with flags', 'Does not fit'].includes(o.siteFit.status), `${o.id} laid out: ${o.siteFit && o.siteFit.status}`);
    const dist = new URL('../dist/energy-tool-single-file.html', import.meta.url);
    if (existsSync(dist)) assert.ok(readFileSync(dist, 'utf8').includes('How options are sized'), 'the built single file has the setting');
    return `settings, records and screens present; with every option laid out, ${r.value.added.length} added sizes laid out (${r.value.added.map((o) => o.siteFit.status).join(', ')})`;
  });
}
