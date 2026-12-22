// 55. Work package 23, second part (owner 2026-11-06: "Keep detail for the top 2,000"; OPEN-QUESTIONS 154): with every
// combination screened, only the best options keep their full detail; the rest are light records that rank exactly
// like the full ones and are rebuilt, figure for figure, when opened, compared or put in the PDF.

import assert from 'node:assert/strict';
import { presetIdSteps, sameRankRules, lightenRun, lightOption, rebuildOption, ensureDetail, detailIds, withDetail, listedOptions, DETAIL_KEEP } from '../src/engine/detail.js';
import { slimOption } from '../src/engine/run.js';
import { scoreOptions } from '../src/engine/scoring.js';
import { normalizeInputs, PRESETS } from '../src/engine/defaults.js';
import { buildReport } from '../src/report/report.js';
import { identicalResults, byRank } from '../src/engine/cards.js';

const slimRun = (run) => ({ ...run, ctx: undefined, options: run.options.map(slimOption) });

export async function detailTests(test, ctxRuns) {
  await test('55. Work package 23: light records below the best options (memory), exact re-ranking on light records, rebuilt options equal the run\'s, and the same PDF from a lightened run', () => {
    const out = [];
    assert.equal(DETAIL_KEEP, 2000);
    const base = slimRun(ctxRuns.runT1);
    const keep = 100;
    const lr = lightenRun({ ...base, options: base.options.slice() }, keep);
    const nLight = lr.options.filter((o) => o.light).length;
    assert.equal(nLight, base.options.filter((o) => o.rank > keep).length);
    const size = (os) => os.reduce((a, o) => a + JSON.stringify(o).length, 0);
    const lightOnes = lr.options.filter((o) => o.light), fullOnes = base.options.filter((o) => o.rank > keep);
    const ratio = size(lightOnes) / size(fullOnes);
    assert.ok(ratio < 0.5, `light records are ${(ratio * 100).toFixed(0)} % of the full ones`);
    out.push(`${nLight} of ${base.options.length} options light at keep ${keep}: ${(ratio * 100).toFixed(0)} % of the full size`);

    // Light flags keep what the filters, counts and default notes read; the wording comes back on a rebuild.
    const f0 = base.options.find((o) => o.id === lightOnes[0].id);
    assert.deepEqual(lightOnes[0].flags.map((f) => [f.id, f.severity, f.category, f.assumed, f.path]), f0.flags.map((f) => [f.id, f.severity, f.category, f.assumed, f.path]));
    assert.ok(lightOnes[0].flags.every((f) => f.message === ''));

    // The same ranking from light records, for other weights too.
    const I = normalizeInputs(base.inputs);
    for (const w of [I.weights, { cost: 0.1, carbon: 0.6, ttp: 0.2, deliverability: 0.1 }]) {
      const a = base.options.map((o) => ({ ...o })), b = lr.options.map((o) => ({ ...o }));
      scoreOptions(a, { ...I, weights: w }); scoreOptions(b, { ...I, weights: w });
      const ra = new Map(a.map((o) => [o.id, o.rank])), rb = new Map(b.map((o) => [o.id, o.rank]));
      assert.ok([...ra].every(([id, r]) => rb.get(id) === r), 'a different order from the light records');
      assert.ok(a.every((o, k) => Math.abs(o.score - b[k].score) < 1e-12 && o.dominatedBy === b[k].dominatedBy));
    }

    // Rebuilt options equal the run's, figure for figure.
    const byId = new Map(base.options.map((o) => [o.id, o]));
    const sample = lightOnes.filter((_, k) => k % 120 === 0).slice(0, 16);
    for (const o of sample) {
      const r = rebuildOption(lr, o), f = byId.get(o.id);
      assert.ok(!r.light && r.rank === o.rank && r.score === o.score);
      for (const k of ['name', 'eco', 'dispatch', 'flags', 'ttp', 'carbon', 'resilience', 'deliv', 'unmet', 'adequacy']) assert.deepEqual(r[k], f[k], `#${o.rank} ${k}`);
      const { sentences: s1, ...z1 } = r.sizing, { sentences: s2, ...z2 } = f.sizing;
      assert.deepEqual(z1, z2, `#${o.rank} sizing`); assert.deepEqual(s1, s2);
    }
    out.push(`${sample.length} light options rebuilt equal to the run's (ledger, dispatch years, flags, sizing)`);
    // A rebuilt option is kept: the second rebuild reuses it; the light record is not changed.
    const r1 = rebuildOption(lr, sample[0]), r2 = rebuildOption(lr, sample[0]);
    assert.ok(r1.eco === r2.eco && sample[0].light && sample[0].eco.ledger.length === 0);

    // The screens' run: the same run when nothing it reads is light; otherwise a copy with those rebuilt.
    assert.equal(withDetail(base, [lightOnes[9].id]), base);
    const wd = withDetail(lr, [lightOnes[9].id]);
    assert.ok(wd !== lr && lr.options.find((o) => o.id === lightOnes[9].id).light, 'the run itself changed');
    const shown = detailIds(wd, { topN: 50, extra: [lightOnes[9].id] });
    assert.ok(shown.every((id) => !wd.options.find((o) => o.id === id).light), 'an option the screens read is still light');
    assert.deepEqual(wd.options.find((o) => o.id === lightOnes[9].id).eco, byId.get(lightOnes[9].id).eco);
    assert.equal(withDetail(wd, [lightOnes[9].id]), wd, 'nothing left to rebuild');
    // With the unscored run as `base` (as the app does), the rebuilt options are put back there: the next re-score
    // starts from them and nothing is rebuilt again.
    const b2 = lightenRun({ ...base, options: base.options.slice() }, keep);
    const copyOf = (x) => ({ ...x, options: x.options.map((o) => ({ ...o })) });
    const w1 = withDetail(copyOf(b2), [lightOnes[11].id], b2);
    assert.ok(!w1.options.find((o) => o.id === lightOnes[11].id).light && !b2.options.find((o) => o.id === lightOnes[11].id).light, 'not put back');
    const c2 = copyOf(b2);
    assert.equal(withDetail(c2, [lightOnes[11].id], b2), c2, 'rebuilt again after being put back');
    // The kept order and identical results follow a re-score in place.
    const arr = base.options.map((o) => ({ ...o }));
    const s1 = identicalResults(arr);
    scoreOptions(arr, { ...I, weights: { cost: 0.05, carbon: 0.05, ttp: 0.05, deliverability: 0.85 } });
    const s2 = identicalResults(arr), s3 = identicalResults(arr.slice());
    assert.ok(identicalResults(arr) === s2 && byRank(arr)[0].rank === 1 && byRank(arr).every((o, k) => o.rank === k + 1));
    assert.deepEqual([...s2].map(([id, o]) => [id, o.id]), [...s3].map(([id, o]) => [id, o.id]));
    assert.ok(s1 instanceof Map);
    // The option lists: every option up to DETAIL_KEEP; above it the best DETAIL_KEEP and the one shown.
    const many = Array.from({ length: DETAIL_KEEP + 500 }, (_, k) => ({ id: k, rank: k + 1 }));
    assert.equal(listedOptions(many.slice(0, 10)).length, 10);
    assert.equal(listedOptions(many).length, DETAIL_KEEP);
    const l2 = listedOptions(many, many[DETAIL_KEEP + 7]);
    assert.ok(l2.length === DETAIL_KEEP + 1 && l2[DETAIL_KEEP] === many[DETAIL_KEEP + 7]);
    assert.equal(listedOptions(many, many[3]).length, DETAIL_KEEP);

    // ensureDetail and detailIds; the PDF from a lightened run equals the PDF from the full one.
    const created = new Date('2026-11-06T12:00:00Z');
    const want = detailIds(lr, { topN: 20, extra: [lightOnes[5].id] });
    assert.ok(want.includes(lightOnes[5].id) && want.length >= 20);
    const lr2 = lightenRun({ ...base, options: base.options.slice() }, 3);
    const p1 = buildReport({ ...base, options: base.options.slice() }, { created, compareIds: [lightOnes[7].id] });
    const p2 = buildReport(lr2, { created, compareIds: [lightOnes[7].id] });
    assert.deepEqual(p2.bytes, p1.bytes, 'the PDF from a lightened run differs');
    assert.equal(lr2.options.filter((o) => o.light).length, base.options.length - 3, 'the report changed the run it was given');
    out.push(`the PDF from a run with ${lr2.options.filter((o) => o.light).length} light options is byte for byte the same (${p1.pages} pages)`);
    assert.equal(lightOption(lightOnes[0]), lightOnes[0]);
    return out.join('; ') + '.';
  });

  // Known issue 81 (2026-12-22): the first "Lowest cost" rebuilt some fifty options on the page's own thread.
  await test('162. A weight preset needs no rebuilt option after a run (known issue 81), and a re-score that keeps the rank keys gives exactly the figures of a full one', () => {
    const base = slimRun(ctxRuns.runT1), I = normalizeInputs(base.inputs), keep = 60;
    const steps = presetIdSteps(base, base.inputs); let s = steps.next(), n = 0;
    while (!s.done) { n++; s = steps.next(); }
    const also = s.value, lr = lightenRun({ ...base, options: base.options.slice() }, keep, also), plain = lightenRun({ ...base, options: base.options.slice() }, keep);
    assert.ok(n >= Object.keys(PRESETS).length && also.size > keep);
    let before = 0;
    for (const [name, weights] of Object.entries(PRESETS)) {
      const scored = (run, opts) => { const r = { ...run, options: run.options.map((o) => ({ ...o })) }; scoreOptions(r.options, { ...I, weights }, opts); return r; };
      const quick = scored(lr, { keepDominance: true, keepRanks: true }), full = scored(lr, {});
      for (const k of ['rank', 'score', 'orderScore', 'groupRank', 'rankNote', 'rankKeys', 'metrics', 'axisScores', 'dominatedBy']) assert.deepEqual(quick.options.map((o) => o[k]), full.options.map((o) => o[k]), `${name}: ${k}`);
      assert.ok(withDetail(quick) === quick, `${name} rebuilds options`);
      const was = scored(plain, {});
      if (withDetail(was) !== was) before++;
    }
    assert.ok(before > 0);
    const late = { ...I, requirements: { ...I.requirements, lateAllowanceM: 3 } };
    assert.ok(sameRankRules(I, { ...I, weights: PRESETS['Lowest cost'] }) && !sameRankRules(I, late));
    return `${also.size} options kept in full for ${n} rankings, besides the best ${keep}; no preset rebuilds one.`;
  });
}
