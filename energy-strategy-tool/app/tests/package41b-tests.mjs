// 103. Work package 41 part 2 (2026-12-09): known issues 49, 50, 52 and 53, with the decisions of OPEN-QUESTIONS 285 (c),
// 286 (a), 287 (c) and 288 (a), each accepted by the owner on 2026-12-09 as Claude's recommendation. Called from
// correctness-tests.mjs, whose realism run it shares (the suite pins the engine before the realism rebuild otherwise).

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildContext } from '../src/engine/context.js';
import { referenceT1, normalizeInputs } from '../src/engine/defaults.js';
import { cardOptions, gridAloneITOf } from '../src/engine/cards.js';
import { axisMetrics } from '../src/engine/scoring.js';
import { buildReport, programmeLate, bridgeClaim, gapSeries } from '../src/report/report.js';
import { pdfPageTexts, toWinAnsi } from '../src/report/pdf.js';
import { priceBias } from '../src/engine/pricebias.js';
import { recommendations } from '../src/engine/recommend.js';

const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const flat = (t) => String(t).replace(/\s+/g, ' ');

export async function package41bTests(test, getRun, ctxRuns) {
  await test('103. Work package 41 part 2 (known issues 49, 50, 52, 53; OPEN-QUESTIONS 285 to 288, decided 2026-12-09): the supply ready for the full design load and the last building at full load are two months, and "on the programme" counts every building; a bridge with no bridging duty is named a top-up bought early and the PDF claims no bridging for it; gas plant dispatched at the base year\'s prices carries a note on its hours and carbon; a step-down card is cheaper with and without the residual credit and powers more IT than the grid alone', async () => {
    const r = getRun();
    const I = normalizeInputs(r.inputs);
    const rm = I.load.rampMonths;
    const out = [];

    // ---- 49 (OPEN-QUESTIONS 285 (c)): two months.
    let nBuilt = 0, nNot = 0;
    for (const o of r.options) {
      const en = o.sizing.energise, T = o.ttp;
      assert.ok(en, `${o.id}: realism options carry building dates`);
      if (en.powered === en.buildings) { assert.equal(T.lastFullM, en.starts[en.buildings - 1] + rm, `${o.id}: last building at full load`); nBuilt++; }
      else { assert.equal(T.lastFullM, null, `${o.id}: with a building not built there is no such month`); nNot++; }
    }
    // Before the rebuild (the suite's own run): the later of the supply month and the last phase's ramp.
    const leg = ctxRuns.runT1;
    const legRamp = normalizeInputs(leg.inputs).load.rampMonths;
    for (const o of leg.options.slice(0, 300)) {
      const T = o.ttp;
      assert.equal(T.lastFullM, T.fullLoadM == null ? null : Math.max(T.fullLoadM, leg.ctx.lastPhaseM + legRamp), `${o.id}: last full, before the rebuild`);
    }
    out.push(`last building at full load: ${nBuilt} options with every building, ${nNot} with a building not built`);
    const L = r.options.find((o) => o.rank === 1);
    const rep = buildReport(r, { created: new Date('2026-12-09T12:00:00Z') });
    const pages = pdfPageTexts(rep.bytes);
    const p0 = flat(pages[0]);
    const pl = programmeLate(L);
    assert.equal(pl.late, L.sizing.energise.maxLate, 'the months late are the most delayed building\'s');
    assert.ok(p0.includes('its supply is ready for the full design load'), 'the supply month named in the answer');
    assert.ok(!/reaches full load in \w+ \d{4}, on the programme/.test(p0) && !p0.includes('late at full load'), 'the old wording');
    if (pl.notBuilt === 0) {
      assert.ok(p0.includes('its last building reaches full load in'), 'the last building\'s month named');
      assert.ok(pl.late > 0 ? p0.includes(`the most delayed building starts ${pl.late} month`) : p0.includes('every building starts on its planned date'), 'on the programme from every building');
      assert.ok(p0.includes(pl.late > 0 ? 'late for the most delayed building against the programme' : 'late for the most delayed building'), 'the tile');
    } else assert.ok(p0.includes('buildings not built'), 'the tile says buildings are not built');
    out.push(`PDF: leader ${pl.notBuilt ? `${pl.notBuilt} buildings not built` : `${pl.late} months late at the most delayed building`}`);
    for (const [f, re] of [['components/RankedList.jsx', /First power → last building at full load/], ['components/OptionDetail.jsx', /Supply ready for the full design load[\s\S]*Last building at full load/], ['components/CompareView.jsx', /Supply ready for the full design load/], ['components/TopFive.jsx', /last building at full load/], ['components/Verdict.jsx', /last building at full load/], ['components/UncertaintyPanel.jsx', /Last building at full load P10 – P90/], ['components/DispatchView.jsx', /Supply ready for the full design load[\s\S]*Last building at full load/]]) assert.match(src(f), re, f);

    // ---- 50 (OPEN-QUESTIONS 286 (a)): a bridge with no bridging duty.
    const gs = gapSeries(r);
    const nd = r.options.filter((o) => o.sizing.bridgeNoDuty);
    const checkNoDuty = (o) => {
      const s = o.sizing;
      assert.equal(o.v.C1, 'bridge');
      assert.ok(!s.bridgeDropped && s.bridge.units > 0 && s.bridge.units === s.bridgeNoDuty.units, `${o.id}: kept as sized`);
      assert.ok(['late', 'noGap'].includes(s.bridgeNoDuty.why), `${o.id}: why`);
      assert.match(o.name, o.v.C3 === 'split' ? /^Grid \+ .+ top-up bought early( · |$)/ : /^Grid \+ .+ (as backup \(no gap to bridge\)|bought early)( · |$)/);
      assert.ok(!/ bridge → /.test(o.name), `${o.id}: still named a bridge`);
      const c = bridgeClaim(o, gs);
      assert.ok(c && !c.bridges && c.noDuty && c.why === s.bridgeNoDuty.why, `${o.id}: claimed as bridging`);
    };
    nd.forEach(checkNoDuty);
    // Every bridging option of the run either bridges (a gap left on its own dates, named a bridge and claimed), is
    // dropped, or has no bridging duty.
    let nReal = 0;
    for (const o of r.options.filter((x) => x.v.C1 === 'bridge' && x.v.C2 !== 'bessSolar' && x.sizing.bridge && x.sizing.bridge.units > 0)) {
      const s = o.sizing;
      if (s.bridgeDropped || s.bridgeNoDuty) continue;
      assert.ok(s.bridge.shortfallMW > 0, `${o.id}: bridging units with no gap to bridge and no name for it`);
      assert.match(o.name, / bridge → /);
      assert.ok(bridgeClaim(o, gs).bridges, `${o.id}: a real bridge not claimed`);
      nReal++;
    }
    const cl = bridgeClaim(L, gs);
    if (cl && !cl.bridges) {
      assert.ok(!p0.includes('which the leader bridges') && p0.includes('bridges none of it'), 'the answer claims bridging');
    }
    // A case with no gap left on the option's own dates (KI 50 as found: T1's leader, its buildings later than planned):
    // gas engines bridging and kept as the campus backup (C5 = retained). The buildings wait for their standby plant,
    // which is the engines, and on their dates the grid carries the load until it is fully connected.
    {
      const x = normalizeInputs(r.inputs);
      const c = buildContext(x);
      const { generateOptions, optionName } = await import('../src/engine/generator.js');
      const { evaluateOption } = await import('../src/engine/option.js');
      const gen = generateOptions({ ...x, settings: { ...x.settings, screenAllBelow: 1e7, sampleAboveCap: false, generationCap: 1e7 } });
      let hit = null;
      for (const g of gen.options.filter((y) => y.v.C1 === 'bridge' && y.v.C2 === 'gasRecip' && y.v.C5 === 'retained').slice(0, 40)) {
        const e = evaluateOption(c, g.v, { skipLayout: true });
        if (e.sz.bridgeNoDuty) { hit = e; break; }
      }
      assert.ok(hit, 'a bridge with no gap left on its own dates');
      const s = hit.sz;
      assert.ok(s.bridgeNoDuty.why === 'noGap' && s.energise.maxLate > 0 && s.bridge.units > 0 && !(s.bridge.shortfallMW > 0) && !s.bridgeDropped, 'the case');
      assert.ok(s.sentences.some((t) => /so it bridges nothing/.test(t) && /in effect a backup plant/.test(t)), 'the sizing sentence');
      assert.match(optionName(hit.v, s), /^Grid \+ .+ as backup \(no gap to bridge\)/, 'the name');
      out.push(`direct case: ${s.bridgeNoDuty.units} units kept as backup, no gap on dates up to ${s.energise.maxLate} months late`);
    }
    if (L.sizing.bridgeNoDuty) {
      const it = recommendations(r).items.find((x) => x.id === 'bridge');
      assert.ok(it && /, not as bridging plant\./.test(it.text), 'the recommendation');
    }
    out.push(`${nd.length} options with no bridging duty, named for what they are (${[...new Set(nd.map((o) => o.sizing.bridgeNoDuty.why))].join(', ') || 'none'}), ${nReal} real bridges; the leader ${L.sizing.bridgeNoDuty ? 'has no bridging duty' : cl ? (cl.bridges ? 'bridges' : 'bridges none of the gap') : 'has no bridging plant'}`);

    // ---- 52 (OPEN-QUESTIONS 287 (c)): dispatched at the base year's prices.
    const base = referenceT1({ analysisStart: ctxRuns.START });
    const ctxOf = (e) => buildContext(normalizeInputs({ ...base, economics: { ...base.economics, ...e } }), { site: { noSiteModel: true } });
    assert.equal(priceBias(ctxOf({ gasEscalation: 0, carbonEscalation: 0, elecEscalation: 0 }), 'gasRecip'), null, 'flat prices: no note');
    assert.equal(priceBias(ctxOf({ gasEscalation: 0, carbonEscalation: 0.05, elecEscalation: 0 }), 'gasRecip').dir, 'upper', 'rising carbon price: hours an upper estimate');
    assert.equal(priceBias(ctxOf({ gasEscalation: 0, carbonEscalation: 0, elecEscalation: 0.05 }), 'gasRecip').dir, 'lower', 'rising grid price: hours a lower estimate');
    assert.equal(priceBias(ctxOf({}), 'dieselPrime'), null, 'not gas');
    let nFlag = 0;
    const dirs = new Set();
    for (const o of r.options) {
      for (const f of o.flags.filter((x) => x.id === 'dispatch-base-prices')) {
        assert.ok(f.severity === 'info' && f.category === 'Model' && !f.permitting, 'a note, changing no score');
        assert.match(f.message, /dispatched at the base year's gas and carbon prices in every year/);
        dirs.add(f.dir); nFlag++;
      }
      const runsGas = o.dispatch.years.some((y) => y.plants.some((q) => q.mwh > 0 && ['gasRecip', 'gasRecipHs', 'gasTurbine', 'gasTurbineCc', 'chp'].includes(q.tech) && ['bridge', 'bridgeKept', 'prime'].includes(q.role)));
      if (runsGas) assert.ok(o.flags.some((x) => x.id === 'dispatch-base-prices'), `${o.id}: gas plant runs and carries no note`);
      const perm = [...(o.deliv.conditions || []), ...(o.deliv.unlikely || [])].find((c) => c.id === 'permit-running' && /gas|Gas/.test(c.text));
      if (perm && o.flags.some((x) => x.id === 'dispatch-base-prices' && x.dir === 'upper')) assert.match(perm.text, /h a year here \(an upper estimate: dispatched at the base year's gas and carbon prices\)/);
    }
    assert.ok(nFlag > 0 && dirs.has('upper'), `T1's rising carbon path makes gas plant hours upper estimates (${[...dirs].join(', ')})`);
    if (L.flags.some((x) => x.id === 'dispatch-base-prices')) assert.ok(flat(pages.join(' ')).includes("Its gas plant is dispatched at the base year's gas and carbon prices in every year"), 'the PDF carbon paragraph');
    out.push(`${nFlag} gas plant notes (${[...dirs].join(', ')})`);

    // ---- 53 (OPEN-QUESTIONS 288 (a)): the step-down card.
    // The ledger's residual credit: in the cost and LCOE, and taken out for the step test.
    const N = I.economics.periodYears;
    let nRes = 0;
    for (const o of r.options) {
      const e = o.eco;
      if (!e.ledger || e.ledger.length <= N) continue;
      const credit = -e.ledger[N].residual * Math.pow(1 + I.economics.wacc, -N);
      assert.ok(e.pvResidual >= 0 && e.pvResidual <= credit + 1e-6 * Math.max(1, credit), `${o.id}: residual credit ${e.pvResidual} against ${credit}`);
      const m = axisMetrics(o, I.settings);
      assert.ok(Math.abs(m.costNoResidual - (e.npvCost + e.pvResidual) / e.reconciliation.pvEnergy) <= 1e-9 * Math.abs(m.costNoResidual), `${o.id}: LCOE without the credit`);
      assert.equal(m.cost, o.metrics.cost, 'the cost axis is unchanged');
      if (e.pvResidual > 0) nRes++;
    }
    // Synthetic ladder: the SMR step is cheaper only with its residual credit; the grid-only step powers no more than the
    // grid alone; the fuel cell step passes both tests.
    const mk = (id, rank, it, cost, noRes, v, sz = {}) => ({
      id, rank, name: id, v: { C1: 'wait', C2: 'n/a', C3: 'n/a', C4: 'none', C4s: 'n/a', C5: 'diesel', C21: 'none', ...v },
      sizing: { energise: { poweredIT: it }, ...sz }, metrics: { cost, costNoResidual: noRes },
      rankKeys: { adequate: true, likely: true, resilient: true }, deliv: { buildability: true, score: 50 + rank, conditions: [], unlikely: [] },
      eco: { lcoe: cost, npvCost: cost * 1e6, capex: rank * 1e6 }, carbon: { locationG: 100 + rank, marketG: 100 + rank, cfePct: 0.1 }, ttp: { metric: rank }, unmet: { mwh: 0 },
      resilience: { status: 'Meets' }, adequacy: { adequate: true }, flags: [],
    });
    const lad = [
      mk('L', 1, 100, 200, 205, { C4: 'gasRecip', C4s: 'shortfall' }, { prime: { tech: 'gasRecip', mw: 30 } }),
      mk('SMR', 2, 75, 190, 215, { C4: 'smr', C4s: 'average' }, { prime: { tech: 'smr', mw: 300 } }),
      mk('FC', 3, 62.5, 185, 195, { C4: 'fuelCell', C4s: 'shortfall' }, { prime: { tech: 'fuelCell', mw: 20 } }),
      mk('G', 4, 50, 180, 180, {}),
    ];
    assert.equal(gridAloneITOf(lad, (o) => o.sizing.energise.poweredIT), 50, 'the grid alone powers what the grid-only option powers');
    assert.deepEqual(cardOptions(lad, 5).filter((c) => c.step).map((c) => c.o.id), ['FC'], 'step-down cards');
    // The run's own cards follow both tests.
    const itOf = (o) => Math.round(o.sizing.energise.poweredIT * 100) / 100;
    const ga = gridAloneITOf(r.options, itOf);
    const rc = cardOptions(r.options, 5);
    let floor = L.metrics.cost, floor0 = L.metrics.costNoResidual;
    for (const c of rc.filter((x) => x.step)) {
      if (ga != null) assert.ok(itOf(c.o) > ga, `step #${c.o.rank}: no more IT than the grid alone`);
      assert.ok(c.o.metrics.cost < floor && c.o.metrics.costNoResidual < floor0, `step #${c.o.rank}: not cheaper both ways`);
      floor = c.o.metrics.cost; floor0 = c.o.metrics.costNoResidual;
    }
    assert.match(src('components/TopFive.jsx'), /both with and without the credit for unused plant life at the end of the evaluation period, and only when its plant powers more IT than the grid alone/);
    out.push(`${nRes} options with a residual credit; grid alone ${ga == null ? 'not in the run' : `${ga} MW IT`}; ${rc.filter((x) => x.step).length} step-down cards on the run`);
    return out.join('; ') + '.';
  });
}
