// Work package 50, builder B: the ranking, the money and the prices (owner, 2026-12-23; decisions 1 to 12 of the technical
// director). The suite pins the engine before the realism rebuild (tests/test-env.mjs), so every test here switches the
// rebuild on in its own inputs.

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { referenceT1, normalizeInputs, getRegistry, TECH, orderSize } from '../src/engine/defaults.js';
import { runModel } from '../src/engine/run.js';
import { evaluateOption } from '../src/engine/option.js';
import { buildContext } from '../src/engine/context.js';
import { scoreOptions, scoreLikeRun, applyView, campusOptions, deliveryOf, groupRank, DEFAULT_VIEW } from '../src/engine/scoring.js';
import { topCards, cardOptions, cheapestWorkable, strategyKey, bridgeRoute, steadyHoursOf, CHEAPEST_LABEL } from '../src/engine/cards.js';
import { defaultView, partialTickLabel } from '../src/engine/view.js';
import { plainSummary, weightChanges } from '../src/engine/summary.js';
import { lightOption, sameRankRules } from '../src/engine/detail.js';
import { objectiveOf } from '../src/engine/search.js';
import { breakevens } from '../src/engine/breakeven.js';
import { tornado } from '../src/engine/sensitivity.js';
import { monteCarlo } from '../src/engine/montecarlo.js';
import { HOOKS } from '../src/engine/run.js';
import { ppaInForce } from '../src/engine/dispatch.js';
import { generateOptions } from '../src/engine/generator.js';
import { gasPathFactor, carbonPathFactor } from '../src/engine/countryrules.js';

const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
const ranked = (r) => r.options.slice().sort((a, b) => a.rank - b.rank);
const en = (o) => o.sizing.energise;

// T1 with the rebuild on. `mod` edits the raw inputs.
export function t1real(START, mod = null, cap = 300) {
  const i = referenceT1({ analysisStart: START });
  i.settings.realism = true;
  i.settings.generationCap = cap;
  for (const k of ['C3', 'C4', 'C5']) delete i.choices[k];
  if (mod) mod(i);
  return i;
}
// The site on which the grid alone cannot power every building: a full connection for three of T1's four buildings, and a
// site too small for the plant that would power the fourth (so the options that power it all are tier C).
const shortGrid = (i) => { i.grid.fullMW = 105; i.site.areaHa = 9; };
// The order before work package 50 (OPEN-QUESTIONS 251): adequate, likely, resilient, IT powered, on time, then the score.
function orderBefore(options) {
  const g = (k) => (k.adequate ? 4e9 : 0) + (k.likely ? 2e9 : 0) + (k.resilient ? 1e9 : 0) + Math.round(k.poweredIT * 100) * 10 + (k.onTime ? 1 : 0);
  return options.slice().sort((a, b) => g(b.rankKeys) - g(a.rankKeys) || b.orderScore - a.orderScore);
}

export async function package50bTests(test, { START }) {
  let short = null;
  const getShort = () => (short || (short = runModel(t1real(START, shortGrid))));
  let plain = null;
  const getPlain = () => (plain || (plain = runModel(t1real(START))));

  await test('50b.1. Work package 50 (owner, 2026-12-23): every option that powers the whole campus ranks above every option that does not; on a site where the grid cannot power every building the leader was a partly powered option before', () => {
    const r = getShort(), list = ranked(r);
    const partial = list.filter((o) => !o.deliversAll), full = list.filter((o) => o.deliversAll);
    assert.ok(partial.length > 5 && full.length > 5, `${partial.length} partial, ${full.length} full`);
    for (const o of list) assert.equal(o.deliversAll, o.adequacy.adequate !== false && en(o).powered === en(o).buildings);
    const before = orderBefore(list);
    assert.equal(before[0].deliversAll, false, 'before: a partly powered option led');
    assert.equal(list[0].deliversAll, true);
    assert.ok(Math.min(...partial.map((o) => o.rank)) > Math.max(...full.filter((o) => o.rankKeys.adequate).map((o) => o.rank)), 'the last full option ranks above the first partial one');
    const was = before[0];
    assert.match(was.rankNote, /^powers \d of 4 planned buildings \(\d+ of 100 MW of IT\)$/);
    // The leader is unlikely to be built, so the summary says so and names the best option that can be.
    assert.equal(list[0].deliv.tier, 'C');
    const s = plainSummary(r).parts[0].text;
    const best = partial.find((o) => o.rankKeys.adequate && o.rankKeys.likely && o.rankKeys.resilient);
    assert.ok(s.includes(`The best option that can be built powers part of the campus: #${best.rank}, `), s);
    // An option that leaves a building without power never marks a full one as dominated.
    const by = new Map(list.map((o) => [o.id, o]));
    for (const o of full) if (o.dominatedBy) assert.ok(by.get(o.dominatedBy).deliversAll);
    return `before: #1 ${was.name} (${en(was).powered} of 4 buildings); now it is #${was.rank}, below all ${full.length} options that power the campus; #1 ${list[0].name} (tier ${list[0].deliv.tier}); the summary names #${best.rank} as the best that can be built`;
  });

  await test('50b.2. Work package 50: the tick box "Also show options that do not power the whole campus": off by default, a view setting; off, the options are left out of the list, the trade-off chart and the cards, and their number is given; pinned and hand-made ones stay; when no option powers it all every one is shown with one sentence', () => {
    const r = getShort();
    const n = r.options.filter((o) => !o.deliversAll).length;
    assert.equal(DEFAULT_VIEW.showPartial, false); assert.equal(defaultView().showPartial, false);
    const order = r.options.map((o) => `${o.id}:${o.rank}:${o.score}`).join();
    const off = applyView(r.options, { mergeSame: false }), on = applyView(r.options, { showPartial: true, mergeSame: false });
    assert.ok(off.list.every((o) => o.deliversAll)); assert.equal(off.list.length, r.options.length - n);
    assert.deepEqual(off.partial, { count: n, hidden: n, noneFull: false, text: null });
    assert.equal(on.list.length, r.options.length); assert.deepEqual([on.partial.count, on.partial.hidden], [n, 0]);
    assert.deepEqual([r.scoring.delivery.partial, r.scoring.delivery.full], [n, r.options.length - n]);
    assert.equal(partialTickLabel(n), `Also show options that do not power the whole campus (${n})`);
    assert.ok(HOOKS.paretoView(r, null).points.every((p) => r.options.find((o) => o.id === p.id).deliversAll));
    assert.equal(HOOKS.paretoView(r, null, { ...defaultView(), showPartial: true }).points.some((p) => !r.options.find((o) => o.id === p.id).deliversAll), true);
    assert.ok(cardOptions(r.options, 5).every((c) => c.o.deliversAll));
    const p = r.options.find((o) => !o.deliversAll);
    p.pinned = true;
    assert.ok(applyView(r.options, {}).list.includes(p)); assert.equal(applyView(r.options, {}).partial.hidden, n - 1);
    p.pinned = false;
    assert.equal(r.options.map((o) => `${o.id}:${o.rank}:${o.score}`).join(), order, 'no score or rank changes');
    // No option powers it all.
    const none = r.options.filter((o) => !o.deliversAll);
    assert.equal(campusOptions(none, false), none);
    const v = applyView(none, { mergeSame: false });
    assert.equal(v.list.length, none.length); assert.equal(v.partial.noneFull, true); assert.match(v.partial.text, /^No option powers the whole campus, so every option is shown/);
    assert.ok(cardOptions(none, 5).length > 0);
    assert.equal(deliveryOf([]).noneFull, false);
    return `${n} of ${r.options.length} options behind the tick box`;
  });

  await test('50b.3. Work package 50, decision 3 (finding A-03): one absurd option no longer sets what a euro or a gram is worth: the cost scale ends at 1.5 times the best cost of the leading group and the carbon scale at 500 g/kWh; past the end an option scores 0 and still ranks by how far past it is', () => {
    const r = getPlain(), g = r.scoring.ranges, lead = ranked(r).filter((o) => o.groupRank === ranked(r)[0].groupRank);
    const best = Math.min(...lead.map((o) => o.metrics.cost));
    assert.ok(near(g.cost.lo, best) && near(g.cost.hi, 1.5 * best) && g.carbon.lo === 0 && g.carbon.hi === 500);
    // Add an option that costs ten times the best to the leading group: no other score moves.
    const copy = r.options.map((o) => ({ ...o }));
    const bad = { ...copy.find((o) => o.id === lead[lead.length - 1].id), id: 'ZZ' };
    bad.eco = { ...bad.eco, lcoe: 10 * best };
    const worse = { ...bad, id: 'ZY', eco: { ...bad.eco, lcoe: 20 * best } };
    scoreOptions([...copy, bad, worse], normalizeInputs(r.inputs));
    for (const o of copy) assert.ok(near(o.score, r.options.find((x) => x.id === o.id).score));
    assert.equal(bad.axisScores.cost, 0); assert.equal(worse.axisScores.cost, 0); assert.ok(near(bad.score, worse.score));
    assert.ok(bad.rank < worse.rank && bad.rank > Math.max(...copy.filter((o) => o.groupRank === bad.groupRank).map((o) => o.rank)));
    for (const k of ['scoring.costTop', 'scoring.carbonTop']) { const x = getRegistry()[k]; assert.equal(x.basis, 'judgement'); assert.ok(x.note.length > 40); }
    // The weight changes the summary names are exact on the ranking's own order.
    let n = 0;
    for (const c of weightChanges(r).slice(0, 4)) {
      const w = r.scoring.weights, rest = 1 - w[c.axis], t = c.toPct / 100;
      const nw = Object.fromEntries(Object.keys(w).map((k) => [k, k === c.axis ? t : (w[k] / rest) * (1 - t)]));
      const o2 = r.options.map((o) => ({ ...o }));
      scoreOptions(o2, { ...normalizeInputs(r.inputs), weights: nw });
      assert.equal(o2.find((o) => o.rank === 1).id, c.newLeader.id, `${c.axis} to ${c.toPct} %`); n++;
    }
    return `cost ${g.cost.lo.toFixed(1)} to ${g.cost.hi.toFixed(1)} €/MWh, carbon 0 to 500 g/kWh; an option at ten times the best cost moves no other score; ${n} weight changes exact`;
  });

  await test('50b.4. Work package 50, decision 4: the value of delay: always given as the weights imply it; entered, the delay becomes money on the cost axis, its weight is shared between the other three, and the LCOE shown does not change; the value the weights imply gives back the order of the weights', () => {
    const r = getPlain();
    const d = r.scoring.impliedDelay, w = r.scoring.weights, g = r.scoring.ranges, L = ranked(r)[0];
    assert.equal(r.scoring.delay, null);
    assert.ok(near(d.perMWhPerMonth, (w.ttp / g.ttp.hi) / (w.cost / (g.cost.hi - g.cost.lo))), 'one month of average delay in €/MWh at the scales and weights');
    assert.ok(d.perMWMonth > 0 && r.scoring.impliedCarbon.perTonne > 0);
    const at = (V) => { const o = r.options.map((x) => ({ ...x })), i = normalizeInputs(r.inputs); i.requirements.delayValuePerMWMonth = V; return { o, s: scoreOptions(o, i), i }; };
    const e = at(d.perMWMonth);
    // Changed after the independent review (R-06): the weight of the delay is shared between the other three in proportion;
    // when all of it went to cost, typing in the implied value changed the leader in Spain and Germany at 300 MW.
    assert.ok(near(e.s.weights.cost, w.cost / (1 - w.ttp)) && near(e.s.weights.carbon, w.carbon / (1 - w.ttp)) && e.s.weights.ttp === 0);
    for (const x of e.o) {
      const y = r.options.find((q) => q.id === x.id);
      assert.equal(x.eco.lcoe, y.eco.lcoe); assert.equal(x.metrics.costPlain, y.metrics.cost);
      const add = x.metrics.cost - x.metrics.costPlain;
      assert.ok(add >= 0 && (y.ttp.metric === 0) === (add === 0));
      // On the leader's own energy the entered value is exactly the value the weights imply.
      if (x.id === L.id) assert.ok(near(add, d.perMWhPerMonth * y.ttp.metric, 1e-9), `${add} against ${d.perMWhPerMonth * y.ttp.metric}`);
    }
    // By hand: value × months × planned IT, discounted once at the plan's average start, over the discounted energy.
    const p = en(L), mean = p.planned.reduce((a, m, k) => a + m * p.it[k], 0) / p.plannedIT;
    const hand = (d.perMWMonth * L.ttp.metric * p.plannedIT * Math.pow(1 + r.inputs.economics.wacc, -mean / 12)) / L.eco.pvEnergy;
    const x = e.o.find((q) => q.id === L.id);
    assert.ok(near(x.metrics.cost - x.metrics.costPlain, hand));
    // Worth nothing: the cheapest option of the leading group with the same carbon and buildability weight leads on cost; a
    // very high value: no option of the group is later than the leader.
    const hi = at(5e6), top = hi.o.find((q) => q.rank === 1), grp = hi.o.filter((q) => q.groupRank === top.groupRank);
    assert.ok(grp.every((q) => q.ttp.metric >= top.ttp.metric - 1e-9), 'at a very high value the earliest option leads');
    const zero = at(0);
    assert.ok(zero.s.delay && zero.o.every((q) => q.metrics.cost === q.metrics.costPlain), 'a value of 0 is an entered value: delay is worth nothing');
    assert.equal(sameRankRules(r.inputs, e.i), false); assert.equal(sameRankRules(e.i, e.i), true);
    assert.match(plainSummary({ ...r, options: e.o, scoring: e.s, inputs: e.i }).text, /cost with the value of delay|A month of delay|LCOE/);
    return `the weights value a month of average delay at €${d.perMWhPerMonth.toFixed(2)}/MWh, €${Math.round(d.perMWMonth).toLocaleString('en-GB')} per MW of IT and month, and a tonne at €${r.scoring.impliedCarbon.perTonne.toFixed(0)}`;
  });

  await test('50b.5. Work package 50, decision 5: the cards: one is always the cheapest workable strategy, with its label; firm plant that runs no hour in the steady year is no strategy of its own; the way the gap is bridged is part of the strategy; options with the same figures take one row', () => {
    const r = getPlain();
    const { cards } = topCards(r.options, 5);
    const ch = cards.filter((c) => c.cheapest);
    assert.equal(ch.length, 1); assert.equal(ch[0].label, CHEAPEST_LABEL);
    const work = r.options.filter((o) => o.deliversAll && o.deliv.tier !== 'C' && o.resilience.status !== 'Does not meet');
    const min = Math.min(...work.map((o) => o.eco.lcoe));
    assert.ok(near(cheapestWorkable(r.options).eco.lcoe, min));
    assert.ok(ch[0].o.eco.lcoe <= min * 1.01 + 1e-9, `card ${ch[0].o.eco.lcoe}, cheapest ${min}`);
    const keys = cards.filter((c) => !c.cheapest).map((c) => c.strategy);
    assert.equal(new Set(keys).size, keys.length);
    // Unused firm plant: the key is that of the option without it.
    const idle = r.options.filter((o) => o.sizing.prime && o.steadyHours === 0);
    for (const o of idle) assert.match(strategyKey(o), /^(grid|islanded)\|none\|/);
    for (const o of r.options) assert.equal(o.steadyHours, steadyHoursOf(o.sizing, o.dispatch));
    const o = { v: { C1: 'bridge', C2: 'rented', C3: 'remove', C4: 'none', C21: 'none' }, sizing: { bridge: { units: 4 } }, deliv: { buildability: true } };
    assert.equal(bridgeRoute(o), 'hired');
    assert.equal(bridgeRoute({ ...o, v: { ...o.v, C2: 'gasRecipHs' } }), 'own');
    assert.equal(bridgeRoute({ ...o, v: { ...o.v, C1: 'wait' } }), 'waits');
    assert.equal(bridgeRoute({ ...o, sizing: { ...o.sizing, bridgeDropped: true } }), 'waits');
    assert.notEqual(strategyKey(o), strategyKey({ ...o, v: { ...o.v, C2: 'gasRecipHs' } }));
    // The key and the hours stay on a light record, which has no dispatch years.
    const l = lightOption(r.options[0]);
    assert.equal(strategyKey(l), strategyKey(r.options[0])); assert.equal(l.steadyHours, r.options[0].steadyHours);
    // Same figures, one row.
    const v = applyView(r.options, { showPartial: true }), copies = r.options.filter((q) => q.sameAs);
    assert.ok(copies.length > 0); assert.equal(v.mergedSame, copies.length); assert.ok(v.list.every((q) => !q.sameAs));
    for (const q of copies) { const f = r.options.find((y) => y.id === q.sameAs); assert.ok(f.rank < q.rank && near(f.eco.lcoe, q.eco.lcoe)); }
    // A filter that keeps only the copy still shows it.
    const c0 = copies.find((q) => q.name !== r.options.find((y) => y.id === q.sameAs).name);
    if (c0) assert.ok(applyView(r.options, { search: c0.name, showPartial: true }).list.length > 0);
    return `cards: ${cards.map((c) => `#${c.o.rank} (${bridgeRoute(c.o)}${c.cheapest ? ', cheapest' : ''})`).join(', ')}; ${copies.length} copies folded; ${idle.length} options with firm plant that never runs`;
  });

  await test('50b.6. Work package 50: the ranking, the sizing search, the breakevens, the tornado and the Monte Carlo score an option alike: the same measures, scales, weights and rank group, with and without a value of delay', () => {
    for (const V of [null, 150000]) {
      const r = runModel(t1real(START, (i) => { i.requirements.delayValuePerMWMonth = V; }, 60));
      const inputs = normalizeInputs(r.inputs), ctx = buildContext(inputs), list = ranked(r);
      for (const o of [list[0], list[7], list[list.length - 1]]) {
        const kept = scoreLikeRun(o, r.scoring, inputs), again = scoreLikeRun(evaluateOption(ctx, o.v, { skipLayout: true }), r.scoring, inputs);
        for (const x of [kept, again]) {
          assert.ok(near(x.score, o.score) && near(x.line, o.orderScore) && x.group === o.groupRank, `#${o.rank}: ${x.score} ${o.score}, ${x.line} ${o.orderScore}, ${x.group} ${o.groupRank}`);
          assert.ok(near(x.metrics.cost, o.metrics.cost));
        }
        const s = objectiveOf(o, { scoring: r.scoring, inputs });
        assert.ok(near(s.s, o.orderScore) && s.g === o.groupRank && s.g === groupRank(o, inputs));
      }
      const t = tornado(r, list[3].id, { drivers: [] });
      assert.ok(near(t.base.score, list[3].score), `tornado ${t.base.score} against ${list[3].score}`);
      if (V !== null) {
        const mc = monteCarlo(r, { samples: 4, nOptions: 3 });
        assert.equal(mc.rows.length, 3);
        const be = breakevens(r);
        assert.ok(near(be.baseLines[list[0].id], list[0].orderScore));
        for (const c of be.competitors) assert.ok(be.rows[0].cells.find((x) => x.competitorId === c.id).baseLeaderAhead, 'today the leader is ahead of every competitor');
      }
    }
    return 'three options re-run and re-scored: the run\'s own score, order score and group, with the weights and with €150,000 per MW and month';
  });

  const ledgerOK = (o) => {
    const E = o.eco, L = E.ledger;
    // One ledger: the cost, its two halves, the energy and every new figure come from the same rows.
    assert.ok(near(E.npvCost, L.reduce((a, y) => a + y.pvCapex + y.pvOpex, 0)) && near(E.lcoe * E.pvEnergy, E.npvCost));
    const opex = (y) => y.fom + y.vom + y.fuel + y.grid + y.gridFixed + y.contract + y.ppa + y.ppaLoss + y.carbon + y.rental + y.testRun + y.flex - y.revenue;
    for (const y of L) assert.ok(near(y.opex, opex(y)), `year ${y.year}: the columns add up to the opex`);
  };
  const pv = (o, wacc, k) => o.eco.ledger.reduce((a, y) => a + y[k] / Math.pow(1 + wacc, y.year + 1), 0);

  await test('50b.7. Work package 50, decision 6: a loss on PPA energy that is not delivered counts in the ledger, the LCOE and the rank; a gain does not; both LCOE figures are kept; the contract starts with the grid and is scaled to what the connection can carry', () => {
    const r = getPlain(), w = r.inputs.economics.wacc;
    let n = 0;
    for (const o of r.options) {
      ledgerOK(o);
      const h = o.eco.ppaHedge;
      if (!h) { assert.equal(o.eco.lcoe, o.eco.lcoeExPpaLoss); assert.equal(o.eco.ppaLossPV, 0); continue; }
      n++;
      const loss = h.byYear.map((x) => Math.max(0, -x));
      o.eco.ledger.slice(0, loss.length).forEach((y, k) => assert.ok(near(y.ppaLoss, loss[k]), "each year's loss, never its gain"));
      assert.ok(near(o.eco.ppaLossPV, pv(o, w, 'ppaLoss')) && near(h.lossCountedPV, o.eco.ppaLossPV));
      assert.ok(near(o.eco.lcoe - o.eco.lcoeExPpaLoss, o.eco.ppaLossPV / o.eco.pvEnergy, 1e-7));
      assert.ok(near(o.metrics.cost, o.eco.lcoe), 'the rank reads the figure with the loss');
      for (const y of o.dispatch.years) assert.ok(near(y.ppaDeliveredMWh + y.ppaUndeliveredMWh, y.ppaContractMWh, 1e-6), 'delivered + not delivered = contracted');
    }
    // No grid for four years: no contract before it, all of it after.
    const rl = runModel(t1real(START, (i) => { i.grid.nowMW = 0; i.grid.fullDate = '2031-01'; }, 60)), o = rl.options.find((x) => x.v.C13 !== 'none' && x.v.C1 === 'bridge' && x.dispatch.years.length > 5);
    const ys = o.dispatch.years;
    for (let y = 0; y < 4; y++) assert.equal(ys[y].ppaContractMWh, 0, `year ${y}: no connection, no contract`);
    const last = ys[ys.length - 1];
    assert.ok(near(last.ppaContractMWh, o.sizing.ppa.coverage * last.grossDemandMWh, 0.02), 'the whole contract once the grid carries the load');
    // By hand: half the load can be carried, half the contract is in force.
    const f = ppaInForce(new Float64Array(8760).fill(10), new Float64Array(24).fill(5), Infinity, 0);
    assert.ok(f.every((x) => near(x, 0.5)));
    const p = o.flags.filter((x) => /^ppa-(import|above)/.test(x.id)).map((x) => x.message).join(' ');
    assert.ok((p.match(/loss of/g) || []).length <= 1, 'the loss is given once (finding B-17)');
    return `${n} options with a PPA; no contract in the four years before the grid`;
  });

  await test('50b.8. Work package 50, decision 7: hired sets come in step with the buildings: never fewer than the design load needs, never more than the fleet; the rent follows; the hire bill is given as paid and as a present value', () => {
    const r = runModel(t1real(START, (i) => { i.grid.nowMW = 0; i.grid.fullDate = '2033-01'; }, 300)), w = r.inputs.economics.wacc;
    let n = 0, text = '';
    for (const o of r.options) {
      ledgerOK(o);
      assert.ok(near(o.eco.hireTotal, o.eco.ledger.reduce((a, y) => a + y.rental, 0)) && near(o.eco.hirePV, pv(o, w, 'rental')));
      const b = o.sizing.bridge;
      if (!b || !b.hireSteps) continue;
      n++;
      assert.equal(b.hireSteps.reduce((a, x) => a + x.units, 0), b.units);
      const at = (m) => b.hireSteps.reduce((a, x) => a + (x.month <= m ? x.units : 0), 0) * b.unitMW;
      let mwm = 0;
      for (let m = b.availMonth; m < o.sizing.T; m++) { assert.ok(at(m) + 1e-6 >= o.sizing.designByMonth[m] - o.sizing.grid.byMonth[m], `${o.id} month ${m}: ${at(m)} MW hired`); mwm += at(m); }
      const rate = 1000 * TECH[b.tech].p.rentalPerKWMonth, rent = mwm * rate, all = (o.sizing.T - b.availMonth) * b.mw * rate;
      assert.ok(near(o.eco.hireTotal, rent), 'the bill by hand'); assert.ok(rent < all);
      if (!text) text = `${b.hireSteps.map((x) => `${x.units} in month ${x.month}`).join(', ')}: €${(rent / 1e6).toFixed(1)} m against €${(all / 1e6).toFixed(1)} m for the whole fleet from the first building`;
    }
    assert.ok(n > 0, 'options with hired plant in steps');
    return `${n} options; ${text}`;
  });

  await test("50b.9. Work package 50, decisions 8 and 9: the grid charge is the sum of its parts, with one definition in the five study countries and a plain sentence where system services are not shown apart; the PPA price goes by country and type, an entered price wins, and a blank one is never below what the farm would earn at the tool's prices; every figure has its source", () => {
    const url = (f) => new URL(`../src/engine/${f}`, import.meta.url).href;
    const code = `const d = await import('${url('defaults.js')}'); const c = await import('${url('context.js')}'); const D = await import('${url('dispatch.js')}');
      const out = {}; for (const [cc, lat, lon] of [['PT', 38, -8.8], ['ES', 41.8, -0.8], ['FR', 48.6, 2.8], ['DE', 52.6, 13], ['GB', 53.6, -0.4], ['AT', 48.2, 16.4]]) for (const red of [false, true]) {
        const i = d.buildDefaultInputs({ analysisStart: '2027-01' }); i.project.lat = lat; i.project.lon = lon; i.project.country = cc; i.grid.dcReducedRate = red; const x = c.buildContext(d.normalizeInputs(i));
        out[cc + (red ? '-reduced' : '')] = { ...x.gridCharge, adder: x.priceAdder, ppa: d.ppaStrike(x.inputs, cc, 'solar'), ppa247: d.ppaStrike(x.inputs, cc, 'cfe247'), market: D.ppaMarketValue(x, 'solar') }; }
      const e = d.buildDefaultInputs({}); e.utilities.ppaPrice = 31; out.entered = d.ppaStrike(e, 'ES', 'solar');
      const p = d.buildDefaultInputs({ analysisStart: '2027-01' }); p.project.country = 'PT'; p.grid.perMWInclude = true; const px = c.buildContext(d.normalizeInputs(p)); out.perMW = { ...px.gridCharge, adder: px.priceAdder };
      const n = d.buildDefaultInputs({}); n.grid.priceAdder = 9; out.own = c.buildContext(d.normalizeInputs(n)).gridCharge; console.log(JSON.stringify(out));`;
    const out = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', code], { env: { ...process.env, ESTOOL_LEGACY_PRICES: '0', ESTOOL_LEGACY_ADDERS: '0', ESTOOL_LEGACY_ENGINE: '0' } }).toString());
    for (const cc of ['PT', 'ES', 'FR', 'DE', 'GB', 'FR-reduced', 'GB-reduced', 'perMW']) {
      const g = out[cc];
      assert.ok(g.separated && g.parts.length === 3 && near(g.total, g.adder));
      assert.ok(Math.abs(g.parts.reduce((a, p) => a + p.value, 0) - g.adder) < 0.11, `${cc}: parts ${g.parts.map((p) => p.value)} against ${g.adder}`);
      for (const p of g.parts) assert.ok(p.source && p.year && p.accessed && p.how && (p.url || p.source === 'judgement'), `${cc} ${p.id}: source record`);
    }
    assert.equal(out.AT.separated, false); assert.match(out.AT.text, /System services are not shown apart/);
    assert.equal(out.own.total, 9); assert.match(out.own.text, /Entered as one figure/);
    assert.deepEqual([out.ES.ppa.value, out.ES.ppa.basis, out.AT.ppa.basis, out.ES.ppa247.basis], [37, 'country', 'europe', 'europe']);
    assert.deepEqual([out.entered.value, out.entered.basis], [31, 'entered']);
    assert.ok(out.ES.market > out.ES.ppa.value, "the tool's own prices pay a Spanish solar farm more than the market study");
    // In a run: a blank price is raised to the market value, an entered one is used as it is.
    const h = getPlain().options.find((o) => o.eco.ppaHedge).eco.ppaHedge;
    assert.ok(near(h.strike.value, Math.max(h.strike.sourceValue, h.strike.marketValue)) && near(h.price, h.strike.value + 5));
    const e = runModel(t1real(START, (i) => { i.utilities.ppaPrice = 31; }, 30)).options.find((o) => o.eco.ppaHedge);
    assert.ok(near(e.eco.ppaHedge.price, 36)); assert.ok(e.flags.some((f) => f.id === 'ppa-price' && /\(entered\)/.test(f.message)));
    return ['PT', 'ES', 'FR', 'DE', 'GB'].map((c) => `${c} ${out[c].parts.map((p) => p.value).join(' + ')}`).join('; ');
  });

  await test('50b.10. Work package 50, decisions 10 to 12 and finding A-18: the power price link is off by default and changes nothing, and on it moves the grid energy by hand; a larger order costs less and takes longer, with no jump; the substation is paid for as the grid arrives; standby sets ordered at risk are ready sooner, with a flag', () => {
    const one = (mod) => {
      const i = normalizeInputs(t1real(START, mod, 60)), ctx = buildContext(i);
      const g = generateOptions({ ...i, settings: { ...i.settings, screenAllBelow: 1e7, sampleAboveCap: false, generationCap: 1e7 } }).options.find((x) => x.v.C1 === 'wait' && x.v.C4 === 'none' && x.v.C13 === 'none' && x.v.C5 === 'hvo');
      return { ctx, e: evaluateOption(ctx, g.v, { skipLayout: true }) };
    };
    const a = one(null), on = one((i) => { i.economics.powerPriceLink = true; i.economics.powerPriceLinkShare = 0.5; });
    assert.equal(a.ctx.powerLink, null);
    const ds = a.e.disp.years, E = a.ctx.inputs.economics;
    a.e.eco.ledger.slice(0, E.periodYears).forEach((y, k) => {
      const d = ds[Math.min(k, ds.length - 1)], cal = a.ctx.baseYear + k;
      const gas = Number.isFinite(E.gasEscalation) ? Math.pow(1 + E.gasEscalation, k) : gasPathFactor(cal), co2 = Number.isFinite(E.carbonEscalation) ? Math.pow(1 + E.carbonEscalation, k) : carbonPathFactor(cal, a.ctx.carbonPrice);
      const delta = (0.5 * (a.ctx.gasCommodity * gas - 42.9 + a.ctx.carbonPrice * (co2 - 1) * 0.202)) / 0.5;
      assert.ok(near(on.e.eco.ledger[k].grid, y.grid + d.gridMWh * delta, 1e-9), `year ${k}`);
    });
    const I = a.ctx.inputs;
    assert.deepEqual([50, 100, 300, 5000].map((mw) => orderSize(I, mw)), [{ price: 1, months: 0 }, { price: 1, months: 0 }, { price: 0.97, months: 2 }, { price: 0.94, months: 4 }]);
    assert.ok(near(orderSize(I, 200).price, 0.985) && orderSize(I, 200).months === 1);
    for (let mw = 1; mw < 1000; mw++) { const x = orderSize(I, mw).price - orderSize(I, mw + 1).price; assert.ok(x >= -1e-12 && x < 0.001); }
    assert.deepEqual(orderSize({ ...I, settings: { ...I.settings, realism: false } }, 300), { price: 1, months: 0 });
    const b = a.e.sz.backup, gen = a.e.eco.capexLines.filter((l) => /HVO/.test(l.item)).reduce((s, l) => s + l.amount, 0);
    assert.ok(near(gen, b.mw * 1000 * TECH[b.tech].p.capexPerKW * orderSize(I, b.mw).price, 1e-9), `${gen}`);
    // The substation: T1 has 20 MW now and 120 MW from month 30.
    const sub = a.e.eco.capexLines.filter((l) => /^Substation/.test(l.item)), tot = sub.reduce((s, l) => s + l.amount, 0);
    assert.deepEqual(sub.map((l) => l.year), [0, 2]); assert.ok(near(sub[0].amount / tot, 20 / 120));
    // Ordered at risk.
    const risk = one((i) => { i.requirements.standbyOrderAtRisk = true; });
    assert.equal(a.e.sz.standbyReadyM - risk.e.sz.standbyReadyM, Math.min(I.requirements.permitAllowanceM, TECH[b.tech].p.procM));
    assert.ok(risk.e.flags.some((f) => f.id === 'standby-at-risk') && !a.e.flags.some((f) => f.id === 'standby-at-risk'));
    assert.ok(risk.e.sz.energise.late[0] <= a.e.sz.energise.late[0]);
    // Studies saved before these inputs still open.
    const old = t1real(START);
    for (const [s, k] of [['economics', 'powerPriceLink'], ['economics', 'orderSizes'], ['utilities', 'ppaPrice'], ['requirements', 'standbyOrderAtRisk'], ['requirements', 'delayValuePerMWMonth']]) delete old[s][k];
    const N = normalizeInputs(old);
    assert.deepEqual([N.economics.powerPriceLink, N.economics.orderSizes.length, N.utilities.ppaPrice, N.requirements.standbyOrderAtRisk, N.requirements.delayValuePerMWMonth], [false, 3, null, false, null]);
    return `standby sets ready in month ${risk.e.sz.standbyReadyM} at risk against ${a.e.sz.standbyReadyM}; substation ${sub.map((l) => `€${(l.amount / 1e6).toFixed(1)} m in year ${l.year}`).join(', ')}`;
  });
}
