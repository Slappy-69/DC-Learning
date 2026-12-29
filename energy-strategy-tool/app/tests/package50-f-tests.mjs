// 240 to 249. Work package 50, second phase (2026-12-23): what was finished after the three branches were joined: the hire
// held at its limit as a route of its own, the name of an option whose bridge is not bought, the length of every hire, the
// parts of the grid charge on the Grid page and in the PDF, the PPA price's floor in words, and the hire limits in one group.

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { referenceT1, normalizeInputs, COUNTRIES, getRegistry, ppaStrike } from '../src/engine/defaults.js';
import { runModel, toTransferable, ENGINE_VERSION } from '../src/engine/run.js';
import { gridChargeOf, buildContext } from '../src/engine/context.js';
import { supplyStages, supplyStory } from '../src/components/supplyStages.js';
import { bridgeRoute, strategyKey, routeText, cardOptions, topCards, cheapestWorkable, CHEAPEST_LABEL } from '../src/engine/cards.js';
import { hireOf } from '../src/engine/optionfacts.js';
import { applyView, effectiveWeights } from '../src/engine/scoring.js';
import { paretoView } from '../src/engine/pareto.js';
import { weightsInUse } from '../src/components/weightsInUse.js';
import { inspectOption } from '../src/engine/inspect.js';
import { HELP_TEXT } from '../src/data/help-text.js';
import { buildReport } from '../src/report/report.js';
import { rankingRuleText } from '../src/report/facts.js';
import { pdfPageTexts } from '../src/report/pdf.js';
import { getViewBundle } from './view-bundle.mjs';

const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
const plain = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ');

// The suite pins the earlier prices and charges, so the checks of today's figures run in a child process with the app's own
// defaults: node tests/package50-f-tests.mjs --app <test>.
const inApp = (id) => {
  const env = { ...process.env };
  for (const k of Object.keys(env)) if (k.startsWith('ESTOOL_') || k === 'NODE_ONLY') delete env[k];
  return execFileSync(process.execPath, ['--max-old-space-size=2000', fileURLToPath(import.meta.url), '--app', id], { env, maxBuffer: 1 << 26 }).toString().trim();
};
const T1_START = '2027-01';
const t1 = (mod = null, cap = 150) => {
  const i = referenceT1({ analysisStart: T1_START });
  i.settings.realism = true; i.settings.generationCap = cap;
  for (const k of ['C2', 'C3', 'C4', 'C5']) delete i.choices[k];
  if (mod) mod(i);
  return i;
};
const APP = {};

export async function package50fTests(test) {
  // T1 with a grid that carries it in 2033 only, and a hire limit it goes over: every way to bridge is there.
  let bridged = null;
  const run = () => (bridged ||= runModel(t1((i) => {
    i.grid.fullMW = 200; i.grid.nowMW = 5; i.grid.fullDate = '2033-01'; i.utilities.gasDateMonths = 0; i.requirements.rentalUnlikelyMW = 80; i.requirements.rentalConditionMW = 40;
    i.choices.C2 = { state: 'open', values: ['rented', 'rentedCap', 'stagedHs', 'gasRecipHs', 'gasTurbine', 'fuelCell'] };
    i.choices.C4 = { state: 'open', values: ['none'] }; i.choices.C12 = { state: 'open', values: ['none'] };
  }, 400)));

  await test('240. Work package 50 (technical director, 2026-12-23): a hire held at its limit until the grid arrives is a strategy of its own, not "waits for the grid": it has its own route, its own row among the strategies and can hold a card beside the plain grid', () => {
    const r = run(), cap = r.options.filter((o) => o.v.C2 === 'rentedCap' && o.sizing.hire && o.sizing.hire.capped);
    assert.ok(cap.length, 'the case has a hire held at its limit');
    const grid = r.options.find((o) => o.v.C1 === 'wait');
    for (const o of cap) { assert.equal(bridgeRoute(o), 'hiredCap'); assert.match(routeText(o), /hire limit/); assert.notEqual(strategyKey(o), strategyKey(grid)); }
    assert.equal(bridgeRoute({ ...cap[0], sizing: { ...cap[0].sizing, hire: { ...cap[0].sizing.hire, capped: false } } }), 'hired', 'a hire below its limit is an ordinary hire');
    const staged = r.options.find((o) => o.v.C2 === 'stagedHs' && o.sizing.hire && o.sizing.bridge.units > 0);
    assert.equal(bridgeRoute(staged), 'staged');
    // The pair that was folded together: the hire up to the limit and the plain grid alone take two cards.
    const pair = r.options.filter((o) => o === grid || cap.includes(o));
    const keys = cardOptions(pair, 5).map((c) => c.strategy);
    assert.ok(keys.includes(strategyKey(grid)) && keys.includes(strategyKey(cap[0])), keys.join(' / '));
    assert.equal(ENGINE_VERSION, '0.6.1');
    return `${cap[0].name}: ${bridgeRoute(cap[0])}, against ${grid.name}: ${bridgeRoute(grid)}`;
  });

  await test('241. Work package 50 (technical director, 2026-12-23): an option whose bridging plant is not bought has the name of the option it is, the plain grid; the reason is a flag, on its row and in its detail, and its copies share one row', async () => {
    // T1 with the grid complete after 18 months: engines ordered on day one are ready later.
    const r = runModel(t1((i) => { i.grid.fullMW = 200; i.grid.nowMW = 5; i.grid.fullDate = '2028-07'; i.choices.C4 = { state: 'open', values: ['none'] }; }));
    const late = r.options.filter((o) => o.sizing.bridgeDropped && !(o.sizing.bridge && o.sizing.bridge.units > 0));
    assert.ok(late.length, 'the case has a bridge that comes too late');
    for (const o of r.options) assert.ok(!/ready after the grid|bridge not needed|no bridge needed/.test(o.name), o.name);
    for (const o of late) {
      assert.match(o.name, /^Grid · /);
      const f = o.flags.filter((x) => x.id === 'bridge-not-bought');
      assert.ok(f.length === 1 && f[0].severity === 'info', o.id);
      if (o.sizing.bridgeDropped.reason === 'late') assert.match(f[0].message, /not (be ready )?before the grid's full connection in \d{4}-\d{2} \(month \d+\)/);
      const plainGrid = r.options.find((p) => p.sameAs === null && p.id === (o.sameAs || o.id));
      assert.ok(plainGrid, 'its first option');
    }
    for (const o of r.options) assert.equal(o.flags.some((x) => x.id === 'bridge-not-bought'), !!o.sizing.bridgeDropped, o.name);
    const rows = applyView(r.options, {}).list;
    assert.ok(!rows.some((o) => o.sameAs && rows.some((p) => p.id === o.sameAs)), 'a copy has a row beside its original');
    const B = await getViewBundle();
    const html = B.renderRankedList({ ...r, options: r.options.filter((o) => late.includes(o)) });
    assert.match(plain(html), /bridge too late, not bought|no bridge needed/);
    assert.match(plain(B.renderOptionDetail(late[0])), /No bridge is bought/);
    return `${late.length} options; "${late[0].flags.find((x) => x.id === 'bridge-not-bought').message}"`;
  });

  await test('242. Work package 50: the hire bill always comes with its length: a staged hire and a hire held at its limit run from the first delivery until the last set is paid off', () => {
    const r = run(); let n = 0;
    for (const o of r.options) {
      const h = o.sizing.hire; if (!h) continue;
      const f = hireOf(o); n++;
      assert.equal(f.months, h.payTo - h.availMonth, o.name);
      const paid = o.eco.ledger.filter((y) => y.rental > 0).length;
      assert.ok(f.months > (paid - 2) * 12 && f.months <= paid * 12, `${o.name}: ${f.months} months over ${paid} years of rent`);
    }
    assert.ok(n > 3);
    return `${n} options with a staged or capped hire`;
  });

  await test('243. Work package 50, decision 8: the Grid page and the PDF show the charge on a MWh from the grid in its parts, with the figures the run used; an entered charge says it is one figure', () => inApp('243'));

  await test('244. Work package 50: the PPA price box shows the country\'s own figure in grey and says that a blank price is never below what the farm would earn; the limits of a hire and of plant bought to bridge stand in one folded group, and the two resale figures on the Economics page; the Dispatch view says a loss on PPA energy counts; the PDF gives the ranking rule as it is', () => inApp('244'));

  await test('245. Work package 50, review R-04: the "cheapest workable strategy" also starts every building within the latest acceptable start; when no workable option does, the cheapest of the rest has the card and its label says how late it is', () => {
    const r = runModel(t1((i) => { i.grid.fullMW = 200; i.grid.nowMW = 5; i.grid.fullDate = '2033-01'; i.utilities.gasDateMonths = 0; i.requirements.lateAllowanceM = 24; i.choices.C4 = { state: 'open', values: ['none'] }; }));
    const cost = (o) => o.metrics.costPlain, work = r.options.filter((o) => o.deliversAll && o.rankKeys.likely && o.rankKeys.resilient && !o.sameAs);
    const inTime = work.filter((o) => o.sizing.energise.maxLate <= 24), ch = cheapestWorkable(r.options);
    assert.ok(inTime.length && inTime.length < work.length, 'the case has both kinds');
    assert.ok(near(cost(ch), Math.min(...inTime.map(cost)))); assert.ok(Math.min(...work.map(cost)) < cost(ch), 'a cheaper one is late');
    assert.equal(topCards(r.options, 5).cards.find((c) => c.cheapest).label, CHEAPEST_LABEL);
    const late = r.options.map((o) => ({ ...o, rankKeys: { ...o.rankKeys, onTime: false } })), c2 = topCards(late, 5).cards.find((c) => c.cheapest);
    assert.ok(near(cost(cheapestWorkable(late)), Math.min(...work.map(cost))));
    assert.equal(c2.label, `${CHEAPEST_LABEL}, but up to ${c2.o.sizing.energise.maxLate} months late`);
    return `${ch.eco.lcoe.toFixed(1)} EUR/MWh in time (${ch.sizing.energise.maxLate} months late at most); the cheapest of all is ${c2.o.sizing.energise.maxLate} months late`;
  });

  await test('246. Work package 50, review R-05: no card goes to an option whose cost is past the end of the cost scale (1.5 times the best of the leading group); there are fewer cards instead, and the leader always has one', () => {
    const r = run(), dear = (o) => o.rawScores.cost < 0;
    const cards = cardOptions(r.options, 5);
    assert.ok(cards.every((c) => !dear(c.o) || c.fallback || c.o.rank === 1));
    // The leader's strategy, the cheapest one, and every other strategy made too dear: two cards.
    const a = cards[0], b = cards.find((c) => c.cheapest && c.strategy !== a.strategy) || cards[1];
    const x = r.options.map((o) => (strategyKey(o) === a.strategy || strategyKey(o) === b.strategy ? o : { ...o, rawScores: { ...o.rawScores, cost: -1 } }));
    const got = cardOptions(x, 5);
    assert.deepEqual([...new Set(got.map((c) => c.strategy))].sort(), [a.strategy, b.strategy].sort());
    const all = r.options.map((o) => ({ ...o, rawScores: { ...o.rawScores, cost: -1 } }));
    assert.equal(cardOptions(all, 5)[0].o.rank, 1, 'the leader keeps its card');
    return `${cards.length} cards in the case, ${got.length} when only two strategies are within the scale`;
  });

  await test('249. Work package 50: when the leader could be built, no card goes to an option that is unlikely to be built (tier C); when the leader is tier C itself, tier C options keep their cards', () => {
    const r = run(), cards = cardOptions(r.options, 5);
    assert.ok(r.options.some((o) => !o.rankKeys.likely), 'the case has tier C options');
    assert.ok(r.options.find((o) => o.rank === 1).rankKeys.likely && cards.every((c) => c.o.rankKeys.likely));
    // Every strategy but the leader's made tier C: the leader's strategy alone has cards.
    const lead = cards[0].strategy, x = r.options.map((o) => (strategyKey(o) === lead ? o : { ...o, rankKeys: { ...o.rankKeys, likely: false } }));
    assert.deepEqual([...new Set(cardOptions(x, 5).map((c) => c.strategy))], [lead]);
    const c = r.options.map((o) => ({ ...o, rankKeys: { ...o.rankKeys, likely: false } }));
    assert.ok(new Set(cardOptions(c, 5).map((q) => q.strategy)).size > 1);
    return `${cards.length} cards, none tier C`;
  });

  await test('250. Owner, 2026-12-24 ("the best options are essentially the same"): a top-up, a top-up bought early and a full-size plant of one machine are one strategy with one card; the card dates the firm plant from when it is in place, not from later wind', () => {
    const r = runModel(t1((i) => {
      i.grid.fullMW = 70; i.grid.nowMW = 20; i.grid.fullDate = '2029-06'; i.utilities.gasDateMonths = 0;
      i.choices.C1 = { state: 'open', values: ['wait', 'bridge'] }; i.choices.C2 = { state: 'open', values: ['fuelCell'] }; i.choices.C3 = { state: 'open', values: ['split', 'remove'] };
      i.choices.C4 = { state: 'open', values: ['none', 'fuelCell', 'gasTurbine'] }; i.choices.C11 = { state: 'open', values: ['fit'] }; i.site.areaHa = 80;
    }, 600));
    const fc = r.options.filter((o) => o.sizing.prime && o.sizing.prime.tech === 'fuelCell' && o.sizing.prime.mw > 0 && o.v.C1 === 'wait' && o.steadyHours > 0);
    assert.ok(new Set(fc.map((o) => o.v.C4s)).size > 1, 'top-up and full size are both in the run');
    assert.equal(new Set(fc.map((o) => strategyKey(o))).size, 1);
    const cards = cardOptions(r.options, 5).filter((c) => !c.cheapest);
    const plain = cards.filter((c) => /^grid\|fuelCell\|/.test(c.strategy)).map((c) => c.strategy);
    assert.equal(new Set(plain).size, plain.length, plain.join(' / '));
    // The date on the card.
    let dated = 0;
    for (const o of fc) {
      const st = supplyStages(o, r), last = st[st.length - 1], k = st.findIndex((x) => x.supply.some((i) => i.key === 'prime'));
      if (!(k > 0 && k < st.length - 1)) continue;
      const mw = (x) => Math.round((x.supply.find((i) => i.key === 'grid') || {}).mw || 0);
      const at = st.slice(k).find((x) => mw(x) === mw(last)); // both the plant and the last step of the grid are there
      const said = /From month (\d+): [^.]*fuel cells/.exec(supplyStory(o, r, (a, m) => `month ${m}`, r.inputs.project.analysisStart).replace(/^From month \d+: [^F]*\. /, ''));
      assert.ok(said, supplyStory(o, r, (a, m) => `month ${m}`, r.inputs.project.analysisStart));
      assert.equal(+said[1], at.from, o.name);
      if (at.from < last.from) dated++;
    }
    assert.ok(dated > 0, 'no option whose last stage starts after its firm plant');
    return `${fc.length} options of the grid with fuel cells, one strategy; ${dated} with a supply that arrives after the firm plant`;
  });

  await test('247. Work package 50: with a value of delay entered, the Requirements page and its picture show the weights the score uses: the delay weight shared between the other three in proportion', async () => {
    const r = runModel(t1((i) => { i.requirements.delayValuePerMWMonth = 100000; }, 40)), w = weightsInUse(r.inputs);
    for (const k of ['cost', 'carbon', 'ttp', 'deliverability']) assert.ok(near(w[k], r.scoring.weights[k]), `${k}: ${w[k]} on the page, ${r.scoring.weights[k]} in the score`);
    assert.deepEqual(weightsInUse(t1()), effectiveWeights(t1().weights).w);
    const t = plain((await getViewBundle()).renderInputs(r.inputs, 'requirements'));
    for (const x of ['47 %', '33 %', '20 %']) assert.ok(t.includes(x), `${x} is not on the page`);
    assert.ok(!/Cost 60 %/.test(t));
    return ['cost', 'carbon', 'deliverability'].map((k) => `${k} ${(100 * w[k]).toFixed(1)} %`).join(', ');
  });

  await test('248. Work package 50 (browser fault, check B48): a full row of an option that does not fit the site and has no shortfall figure still draws; the trade-off frontier is drawn through options on the chart only', async () => {
    const r = runModel(t1((i) => { i.grid.fullMW = 60; i.utilities.gasAvailable = 'No'; })), B = await getViewBundle();
    const o = { ...r.options[0], siteFit: { status: 'Does not fit', landTakeHa: 3, landTakeM2: 30000 } };
    assert.match(plain(B.renderRankedList({ ...r, options: [o, ...r.options.slice(1)] }, true, 'full')), /Does not fit/);
    const m = paretoView(r, null), shown = new Set(m.points.map((p) => p.id));
    assert.ok(r.options.some((q) => q.deliversAll === false) && r.options.some((q) => q.deliversAll), 'the case has both kinds');
    assert.ok(m.frontier.length && m.frontier.every((id) => r.options.find((q) => q.id === id).deliversAll || !shown.size));
    return `${m.frontier.length} options on the frontier, all of them on the chart's side of the tick box`;
  });
}

APP['243'] = async () => {
  const B = await getViewBundle(), out = [];
  for (const c of ['PT', 'ES', 'FR', 'DE', 'GB', 'NL']) {
    const i = normalizeInputs(t1((x) => { x.project.country = c; }));
    const g = gridChargeOf(i, c).gridCharge, ctx = buildContext(i);
    assert.deepEqual(g, ctx.gridCharge); assert.ok(near(g.total, ctx.priceAdder));
    const t = plain(B.renderInputs(i, 'grid')), at = t.slice(t.indexOf('Charge on each MWh from the grid in'));
    if (c === 'NL') { assert.ok(!g.separated && /Charge on each MWh from the grid: €\d+\.\d\. System services are not shown apart/.test(t)); continue; }
    assert.ok(Math.abs(g.parts.reduce((a, p) => a + p.value, 0) - g.total) < 0.051, `${c}: the parts do not add up: ${g.parts.map((p) => p.value)} against ${g.total}`);
    for (const p of g.parts) assert.ok(at.includes(`${p.label} ${p.value.toFixed(1)}`), `${c}: ${p.label} on the page`);
    assert.ok(at.includes(`Total ${g.total.toFixed(1)}`)); out.push(`${c} ${g.parts.map((p) => p.value.toFixed(1)).join(' + ')}`);
  }
  // The part of the charge per MW is taken out of the page's figures as it is out of the run's; an entered charge.
  const mw = normalizeInputs(t1((x) => { x.project.country = 'DE'; x.grid.perMWInclude = true; })), full = normalizeInputs(t1((x) => { x.project.country = 'DE'; }));
  assert.ok(gridChargeOf(mw, 'DE').gridCharge.total < gridChargeOf(full, 'DE').gridCharge.total);
  assert.match(plain(B.renderInputs(normalizeInputs(t1((x) => { x.grid.priceAdder = 40; })), 'grid')), /from the grid: €40\.0\. Entered as one figure/);
  // The PDF, from the run as the worker hands it over.
  const r = runModel(t1((x) => { x.project.country = 'DE'; }, 40)), pdf = pdfPageTexts(buildReport(toTransferable(r), { created: new Date('2026-12-23T12:00:00Z') }).bytes).join(' ').replace(/\s+/g, ' ');
  assert.match(pdf, /Grid charge\s+\S+ ?50(\.0)?\/MWh: network \S+ ?14(\.0)?\/MWh, levies and taxes \S+ ?36(\.0)?\/MWh and system services \S+ ?0/);
  return out.join('; ');
};

APP['244'] = async () => {
  const B = await getViewBundle();
  const i = normalizeInputs(t1((x) => { x.project.country = 'DE'; x.utilities.ppaInclude = true; x.utilities.ppaType = 'hybrid'; }));
  const html = B.renderInputs(i, 'grid'), s = ppaStrike(i, 'DE', 'hybrid');
  assert.ok(s.basis === 'country' && html.includes(`placeholder="${s.value.toFixed(1)} (${COUNTRIES.DE.name})"`), 'the grey figure');
  assert.ok(B.renderInputs(normalizeInputs({ ...i, project: { ...i.project, country: 'NO' } }), 'grid').includes('(European index)'), 'a country with no figure');
  assert.match(HELP_TEXT['utilities.ppaPrice'].join(' '), /never less than the same farm would earn/);
  const req = B.renderInputs(i, 'requirements'), a = req.indexOf('id="hire-limits"'), group = req.slice(a, req.indexOf('</details>', a));
  assert.ok(a > 0 && !/<details[^>]*id="hire-limits"[^>]* open/.test(req), 'one group, folded');
  for (const k of ['rentalConditionMW', 'rentalUnlikelyMW', 'rentalExtraMonths', 'rentalConditionM', 'rentalUnlikelyM', 'rentalAbsurdM', 'unitCountCondition', 'unitCountUnlikely', 'ownedShortUseM', 'ownedBridgeUnlikelyMW']) assert.ok(getRegistry()[`requirements.${k}`] && HELP_TEXT[`requirements.${k}`], k);
  assert.equal((group.match(/<input /g) || []).length, 10);
  assert.match(plain(group), /a condition above 100 MW or 24 months; unlikely above 300 MW or 120 months/);
  const eco = plain(B.renderInputs(i, 'economics'));
  assert.ok(eco.includes('Resale: share of the price that can be sold on') && eco.includes('Resale: price a buyer pays') && HELP_TEXT['economics.resaleShare'] && HELP_TEXT['economics.salvageFraction']);
  const r = runModel(t1((x) => { x.utilities.ppaInclude = true; x.utilities.ppaType = 'hybrid'; x.utilities.ppaCoverage = 100; x.grid.fullMW = 60; }, 60));
  const o = r.options.find((x) => x.eco.ppaHedge && x.eco.ppaHedge.lossCounted > 0);
  const d = plain(B.renderDispatch(r, o, inspectOption(r.inputs, o.v)));
  assert.match(d, /selling it on loses .* and that loss counts in the LCOE, the NPV and the score/); assert.ok(!/not counted\) :|hedge, not counted/.test(d));
  assert.match(rankingRuleText(r), /serving every hour above not; powering every planned building above not; likely to be built/);
  return `Germany, hybrid: ${s.value.toFixed(1)} EUR/MWh in grey`;
};

if (process.argv[2] === '--app') { console.log(await APP[process.argv[3]]()); process.exit(0); }
