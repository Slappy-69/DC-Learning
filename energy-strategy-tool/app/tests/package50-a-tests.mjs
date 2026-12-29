// Work package 50, part A (2026-12-23): options, pass tests and plant, from the campus studies of 2026-12-22
// (decisions 13 to 23 of the work package). The suite pins the engine before the realism rebuild, so every test here
// switches the rebuild on in its own inputs, or runs the app's own defaults in a child process.
// On its own: node tests/package50-a-tests.mjs
import './test-env.mjs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { referenceT1, normalizeInputs, buildDefaultInputs, TECH, NOX, getRegistry, liquidFuelUse } from '../src/engine/defaults.js';
import { supplyByMonth, hireMWAt } from '../src/engine/supply.js';
import { noxLimit, noxCleanUp } from '../src/engine/equipment.js';
import { hirePoints, nearLimits } from '../src/engine/buildability.js';
import { hireExtraMonths } from '../src/engine/programme.js';
import { addMonths } from '../src/engine/dates.js';
import { buildContext, ctxFor } from '../src/engine/context.js';
import { runModel } from '../src/engine/run.js';
import { evaluateOption } from '../src/engine/option.js';
import { supplyLoss, lossMonths } from '../src/engine/supplyloss.js';
import { generateOptions, countCombinations, openArchetypes, ARCHETYPES } from '../src/engine/generator.js';

const START = '2027-01';
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
const on = (mod = null) => { const i = referenceT1({ analysisStart: START }); i.settings.realism = true; i.settings.generationCap = 300; for (const k of ['C3', 'C4', 'C5']) delete i.choices[k]; if (mod) mod(i); return i; };
const everyOption = (i) => { const n = normalizeInputs(i); return generateOptions({ ...n, settings: { ...n.settings, screenAllBelow: 1e7, sampleAboveCap: false, generationCap: 1e7 } }); };
// Code run with the app's own defaults (none of the suite's switches), its JSON output returned.
function inApp(code) {
  const env = { ...process.env };
  for (const k of Object.keys(env)) if (k.startsWith('ESTOOL_')) delete env[k];
  const url = (f) => new URL(`../src/engine/${f}`, import.meta.url).href;
  const head = `const D = await import('${url('defaults.js')}'), R = await import('${url('run.js')}'), G = await import('${url('generator.js')}'), X = await import('${url('dates.js')}'); const START = '${START}';\n`;
  return JSON.parse(execFileSync(process.execPath, ['--max-old-space-size=2000', '--input-type=module', '-e', head + code], { env, maxBuffer: 1 << 26 }).toString());
}

export async function package50ATests(test) {
  await test('A1. Decision 13: a built-in option is generated only when every technology it uses is ticked; the list says what was left out and why; with the rebuild off all of them stay', () => {
    const tick = (i, x) => { i.techs = { grid: true, gensets: true, gasEngines: true, battery: true, chp: true, solar: false, wind: false, fuelCells: false, hydrogen: false, smr: false, ...x }; for (const k of Object.keys(i.choices)) delete i.choices[k]; };
    const a = normalizeInputs(on((i) => { tick(i, {}); i.utilities.ppaInclude = false; }));
    const g = generateOptions(a);
    const left = g.summary.archetypesLeftOut.map((x) => x.id);
    assert.deepEqual(left, ['A2', 'A3', 'A6', 'A7', 'A8', 'A9', 'A10a', 'A10b']);
    assert.ok(!g.options.some((o) => ['smr', 'hydrogen', 'fuelCell'].includes(o.v.C4) || o.v.C10 !== 'none' || o.v.C13 !== 'none'), 'nothing unticked is generated');
    assert.ok(/Small nuclear/.test(g.summary.archetypesLeftOut.find((x) => x.id === 'A10a').reason));
    assert.ok(g.summary.valuesNotGenerated.some((x) => x.id === 'archetypes' && x.noInclude && x.omitted.length === 8));
    // Ticked, it is there; opened by hand in Choices, it is there too.
    const b = generateOptions(normalizeInputs(on((i) => tick(i, { smr: true }))));
    assert.ok(b.options.some((o) => o.archetype === 'A10a'));
    const c = normalizeInputs(on((i) => { tick(i, {}); i.choices.C4 = { state: 'open', values: ['none', 'smr'] }; }));
    assert.ok(openArchetypes(c).open.some((x) => x.id === 'A10a'));
    // The projected count is the count generated.
    assert.equal(countCombinations(a).total, g.summary.totalCombinations);
    const off = normalizeInputs(on((i) => { tick(i, {}); i.settings.realism = false; }));
    assert.equal(openArchetypes(off).open.length, ARCHETYPES.length);
    return `left out: ${left.join(', ')}`;
  });

  await test('A2. Decision 15: a grid that is not known is the campus\'s own peak demand (IT x maximum PUE plus other load), so blank inputs never buy plant for a shortfall that two defaults made; a saved study with the old 1.4 follows; an entered ratio is kept', () => {
    const blank = (mod) => normalizeInputs((() => { const i = buildDefaultInputs({ analysisStart: START }); i.settings.realism = true; i.load.itMW = 300; if (mod) mod(i); return i; })());
    assert.equal(blank().grid.fullMW, 450);
    assert.match(blank().assumedInputs['grid.fullMW'], /peak demand.*maximum PUE 1\.5 = 450 MW/);
    assert.equal(blank((i) => { i.load.pueMax = 1.35; }).grid.fullMW, 405);
    assert.equal(blank((i) => { i.load.pueMax = 1.333; i.load.ancillaryFrac = 0.02; }).grid.fullMW, 405.9);
    assert.equal(blank((i) => { i.grid.unknownFullPerITMW = 1.4; }).grid.fullMW, 450, 'the old default is not an entered value');
    assert.equal(blank((i) => { i.grid.unknownFullPerITMW = 1.2; }).grid.fullMW, 360);
    assert.equal(blank((i) => { i.grid.fullMW = 200; }).grid.fullMW, 200);
    assert.equal(blank((i) => { i.settings.realism = false; }).grid.fullMW, 420, 'rebuild off: as before');
    // The app's own run on blank inputs: the leader has no running plant and nothing to top up.
    const x = inApp(`const i = D.buildDefaultInputs({ analysisStart: START }); i.project.lat = 48.58; i.project.lon = 2.78; i.project.country = 'FR'; i.site.areaHa = 20; i.load.itMW = 100; i.settings.generationCap = 200; i.settings.screenAllBelow = 0; i.settings.searchCount = 0;
      const r = R.runModel(i); const L = r.options.find((o) => o.rank === 1);
      console.log(JSON.stringify({ reg: D.registryValue('grid.unknownFullPerITMW'), full: r.inputs.grid.fullMW, name: L.name, prime: !!L.sizing.prime, bridge: !!L.sizing.bridge }));`);
    assert.deepEqual([x.reg, x.full, x.prime, x.bridge], [null, 150, false, false], JSON.stringify(x));
    assert.ok(getRegistry()['grid.unknownFullPerITMW'].note.startsWith('Judgement'));
    return `100 MW with blank inputs in France: grid ${x.full} MW, leader "${x.name}"`;
  });

  await test('A3. Decision 20: with gas not available no option buys or hires gas plant (rule R5), and the list of values not generated says so; an existing plant near the site keeps its own supply', () => {
    const isGas = (t) => t && TECH[t] && TECH[t].fuel === 'gas' && !TECH[t].offsite;
    const i = on((x) => { x.utilities.gasAvailable = 'No'; });
    const g = everyOption(i);
    assert.ok(g.options.length > 5);
    for (const o of g.options) for (const id of ['C2', 'C4']) assert.ok(!isGas(o.v[id]), `${o.key}: ${id} ${o.v[id]}`);
    assert.ok(g.summary.removedByRule.R5 > 0);
    const listed = g.summary.valuesNotGenerated.filter((x) => /-gas$/.test(x.id));
    assert.ok(listed.length >= 2 && listed.every((x) => x.omitted.every((o) => /gas is not available/.test(o.reason))));
    assert.ok(g.summary.archetypesLeftOut.some((x) => x.id === 'A5' && /gas is not available/.test(x.reason)));
    for (const w of ['Yes', 'Unknown']) assert.equal(everyOption(on((x) => { x.utilities.gasAvailable = w; })).summary.removedByRule.R5, 0, w);
    const old = everyOption(on((x) => { x.utilities.gasAvailable = 'No'; x.settings.realism = false; }));
    assert.equal(old.summary.removedByRule.R5, 0);
    return `T1 without gas: ${g.summary.removedByRule.R5.toLocaleString('en-GB')} combinations removed, ${g.options.length.toLocaleString('en-GB')} left`;
  });

  await test('A4. Decision 13: a new reactor is unlikely where the law bars it (Germany, Ireland, Switzerland, Austria), with the source, and a licence condition elsewhere; it carries a flag either way', () => {
    const at = (lat, lon, country) => {
      const i = on((x) => { x.project.lat = lat; x.project.lon = lon; x.project.country = country; x.techs = { smr: true }; x.choices.C1 = { state: 'locked', values: ['wait'] }; x.choices.C4 = { state: 'locked', values: ['smr'] }; x.choices.C5 = { state: 'locked', values: ['hvo'] }; x.choices.C12 = { state: 'locked', values: ['none'] }; x.choices.C10 = { state: 'locked', values: ['none'] }; x.choices.C13 = { state: 'locked', values: ['none'] }; x.settings.generationCap = 20; });
      const r = runModel(i); const o = r.options.find((y) => y.v.C4 === 'smr'); assert.ok(o); return o;
    };
    const de = at(52.56, 12.95, 'DE'), fr = at(48.58, 2.78, 'FR');
    assert.equal(de.deliv.tier, 'C');
    const u = de.deliv.unlikely.find((x) => x.id === 'nuclear-barred');
    assert.ok(u && /section 7\(1\)/.test(u.text) && /gesetze-im-internet/.test(u.source));
    assert.equal(de.flags.find((f) => f.id === 'nuclear-licence').severity, 'major');
    assert.equal(fr.deliv.tier, 'B');
    assert.ok(fr.deliv.conditions.some((x) => x.id === 'nuclear-licence') && fr.flags.find((f) => f.id === 'nuclear-licence').severity === 'minor');
    // Decision 14: its value left at the end of the period is in the LCOE shown and not in the cost that is scored.
    const e = fr.eco, L = e.lcoe;
    assert.ok(e.pvResidualUnscored > 0 && e.pvResidualUnscored <= e.pvResidual * (1 + 1e-9));
    assert.ok(near(fr.metrics.cost, L + e.pvResidualUnscored / e.reconciliation.pvEnergy) && fr.metrics.cost > L * 1.05, `${fr.metrics.cost} against ${L}`);
    // Straight line: 60-year plant bought in year y keeps (60 - years used) / 60 of its price, contingency included.
    const line = e.capexLines.find((c) => /reactor/i.test(c.item)), E = fr.eco.ledger.length - 1;
    const left = line.amount * 1.1 * (1 - (E - line.year) / TECH.smr.p.life);
    assert.ok(near(e.pvResidualUnscored, left * Math.pow(1.07, -E), 1e-6), `${e.pvResidualUnscored} against ${left * Math.pow(1.07, -E)}`);
    return `France: LCOE €${L.toFixed(1)}/MWh shown, €${fr.metrics.cost.toFixed(1)}/MWh scored; Germany: tier ${de.deliv.tier}`;
  });

  await test('A5. Decision 16, the rule on its own: losing any one supply in any month from the first building must leave the critical load covered by plant that does not depend on it', () => {
    // Germany, 800 MW: no grid before month 84, 1,080 MW of engines from month 48, buildings from month 48.
    const N = 120, ones = (f) => Array.from({ length: N }, (_, m) => f(m));
    const critical = ones((m) => (m < 48 ? 0 : 1080)), grid = { name: 'grid', needs: 'grid', mw: ones((m) => (m < 84 ? 0 : 1080)) };
    const engines = { name: 'engines', needs: 'gas', mw: ones((m) => (m < 48 ? 0 : 1080)) };
    const hvo = { name: 'HVO sets', needs: null, mw: 1080 };
    const a = supplyLoss({ critical, sources: [grid, engines] });
    const gas = a.losses.find((x) => x.supply === 'gas');
    assert.ok(!a.ok && !gas.ok && gas.shortMW === 1080 && gas.months === 36 && gas.periods[0].from === 48 && gas.periods[0].to === 83, JSON.stringify(gas));
    assert.equal(lossMonths(gas, N), 'months 48 to 83 (36 months)');
    assert.ok(a.losses.find((x) => x.supply === 'grid').ok, 'after the grid arrives the engines cover its loss');
    // The same with full HVO standby.
    assert.ok(supplyLoss({ critical, sources: [grid, engines, hvo] }).ok);
    // The grid and gas standby, looked at only once the grid is there.
    const later = ones((m) => (m < 84 ? 0 : 1080));
    assert.ok(supplyLoss({ critical: later, sources: [grid, engines] }).ok);
    // An islanded gas campus without liquid fuel: every month.
    const isl = supplyLoss({ critical, sources: [engines] });
    assert.ok(!isl.ok && isl.losses[0].months === N - 48 && /^every month from month 48$/.test(lossMonths(isl.losses[0], N)));
    assert.ok(supplyLoss({ critical, sources: [engines, hvo] }).ok);
    // The grid alone fails; a leased neighbour supplies but does not cover; no load, no test; a small gap is found.
    assert.ok(!supplyLoss({ critical: later, sources: [grid] }).ok);
    assert.ok(!supplyLoss({ critical: later, sources: [grid, { name: 'leased', needs: 'gas', covers: false, mw: 2000 }] }).losses.find((x) => x.supply === 'grid').ok);
    assert.deepEqual(supplyLoss({ critical: ones(() => 0), sources: [grid, engines] }), { ok: true, losses: [] });
    const thin = supplyLoss({ critical: later, sources: [grid, { ...engines, mw: ones((m) => (m === 100 ? 1000 : 1080)) }] }).losses.find((x) => x.supply === 'grid');
    assert.ok(thin.shortMW === 80 && thin.month === 100 && thin.months === 1);
    // Liquid fuel that covers half: the other half is named.
    assert.equal(supplyLoss({ critical, sources: [grid, engines, { ...hvo, mw: 540 }] }).losses.find((x) => x.supply === 'gas').shortMW, 540);
    return 'engines only before the grid: 1,080 of 1,080 MW lost for 36 months; with full HVO standby: passes';
  });

  await test('A6. Decision 16 in the run: gas engines that are both supply and standby before the grid do not meet; the same engines with full HVO standby meet; an islanded gas campus meets only with liquid fuel; no backed load, no test; rebuild off, no test', () => {
    const r = runModel(on((i) => { i.settings.generationCap = 700; i.settings.siteLayoutWorkLimit = 1; i.project.lat = 52.56; i.project.lon = 12.95; i.project.country = 'DE'; i.grid.nowMW = 0; i.grid.fullMW = 150; i.grid.fullDate = addMonths(START, 84); }));
    const gasTech = (t) => TECH[t].fuel === 'gas';
    let kept = 0, full = 0, isl = 0, islOk = 0;
    for (const o of r.options) {
      const res = o.resilience, by = res.bySupply;
      const liquid = (t) => ['diesel', 'hvo'].includes(TECH[t].fuel);
      assert.ok(by && (by.losses.length || (o.v.C1 === 'islanded' && liquid(o.sizing.bridge.tech))), `${o.id}: the test ran`);
      assert.equal(by.ok, !res.items.some((x) => /^Loss of/.test(x.item) && !x.ok));
      if (!by.ok) { assert.equal(res.status, 'Does not meet'); assert.ok(res.flags.some((f) => f.id === 'res-supply' && f.severity === 'major' && /MW/.test(f.message) && /month/.test(f.message)), `${o.id}: the words`); }
      const br = o.sizing.bridge, gas = by.losses.find((x) => x.supply === 'gas');
      if (o.v.C1 === 'islanded' && br && gasTech(br.tech) && o.v.C5 === 'retained') { isl++; assert.ok(!gas.ok, `${o.id} ${o.name}`); }
      if (o.v.C1 === 'islanded' && br && gasTech(br.tech) && o.v.C5 === 'hvo') { islOk++; assert.ok(gas.ok, `${o.id} ${o.name}`); }
      if (o.v.C1 === 'bridge' && br && br.units && !o.sizing.bridgeDropped && !o.sizing.bridgeNoDuty && gasTech(br.tech) && br.shortfallMW > 0) {
        if (o.v.C5 === 'retained') { kept++; assert.ok(!gas.ok && gas.periods[0].from < o.sizing.T, `${o.id} ${o.name}: gas is the supply and the standby before month ${o.sizing.T}`); }
        if (o.v.C5 === 'hvo' && o.v.C3 === 'remove') { full++; assert.ok(by.ok, `${o.id} ${o.name}: ${JSON.stringify(by)}`); }
      }
      // The grid with the option's own gas plant kept as standby, after the grid: losing the grid is covered.
      const g = by.losses.find((x) => x.supply === 'grid');
      if (o.v.C5 === 'retained' && o.v.C1 === 'bridge' && br && br.units && g) assert.ok(g.ok, `${o.id} ${o.name}: ${JSON.stringify(g)}`);
    }
    assert.ok(kept > 0 && full > 0 && isl > 0 && islOk > 0, `${kept}/${full}/${isl}/${islOk}`);
    const o = r.options.find((x) => x.v.C5 === 'hvo');
    const none = JSON.parse(JSON.stringify(r.inputs)); none.requirements.backedPct = 0;
    assert.ok(!evaluateOption(buildContext(none), o.v).res.bySupply, 'no backed load: no test');
    const off = JSON.parse(JSON.stringify(r.inputs)); off.settings.realism = false;
    assert.ok(!evaluateOption(buildContext(off), o.v).res.bySupply, 'rebuild off: no test');
    return `${kept} options with gas as supply and only standby before the grid fail, ${full} with full HVO standby pass; islanded gas: ${isl} without liquid fuel fail, ${islOk} with it pass`;
  });

  // T1's load in Germany with no grid until `month`, for the hire tests.
  const de = (month, mod) => on((i) => { i.project.lat = 52.56; i.project.lon = 12.95; i.project.country = 'DE'; i.grid.nowMW = 0; i.grid.fullMW = 150; i.grid.fullDate = addMonths(START, month); if (mod) mod(i); });
  const hired = (i) => everyOption(i).options.find((o) => o.v.C1 === 'bridge' && o.v.C2 === 'rented' && o.v.C3 === 'remove' && o.v.C4 === 'none' && o.v.C5 === 'hvo' && o.v.C5a === 'perBuilding' && o.v.C10 === 'none' && o.v.C12 === 'none' && o.v.C13 === 'none').v;

  await test('A7. Decision 18: the points lost for a long hire rise from 0 at 24 months in a straight line, with no jump at 60 months, and the length alone gives tier C only past 120 months; decision 17: a fleet above 100 MW is a condition, above 300 MW unlikely, and a larger fleet takes longer to deliver', () => {
    const req = normalizeInputs(on()).requirements;
    assert.deepEqual([req.rentalConditionMW, req.rentalUnlikelyMW, req.rentalExtraMonths, req.rentalAbsurdM], [100, 300, 2, 120]);
    assert.deepEqual([0, 24, 42, 60, 96].map((m) => hirePoints(m, req, 30)), [0, 0, 15, 30, 60]);
    for (let m = 1; m < 200; m++) { const d = hirePoints(m, req, 30) - hirePoints(m - 1, req, 30); assert.ok(d >= 0 && d < 0.84, `month ${m}: a step of ${d}`); }
    assert.deepEqual([50, 100, 101, 150, 200, 405].map((mw) => hireExtraMonths(req, 'rented', mw)), [0, 0, 1, 1, 2, 7]);
    assert.equal(hireExtraMonths(req, 'gasRecip', 405), 0, 'bought plant is not hired');
    // The same option with the grid a month later either side of the old line: its tier stays and its points move by less than one.
    const at = (month, mod) => { const i = de(month, mod); return evaluateOption(buildContext(i), hired(i)); };
    const len = (e) => e.sz.T - e.sz.bridge.availMonth;
    const pts = (e) => e.deliv.conditions.concat(e.deliv.unlikely).find((x) => x.id === 'rental-long').points;
    const base = at(80), k = 60 - len(base);
    const a = at(80 + k), b = at(81 + k);
    assert.deepEqual([len(a), len(b)], [60, 61]);
    assert.ok(a.deliv.tier === 'B' && b.deliv.tier === 'B', `${a.deliv.tier} ${b.deliv.tier}`);
    assert.ok(near(pts(a), 30) && pts(b) - pts(a) < 0.84 && pts(b) > pts(a));
    const c = at(80 + k + 62);
    assert.ok(len(c) > 120 && c.deliv.tier === 'C' && /nobody would sign/.test(c.deliv.unlikely.find((x) => x.id === 'rental-long').text));
    // The fleet: T1 needs about 150 MW. Condition above the first line, unlikely above the second, later the larger it is.
    const mw = a.sz.bridge.mw, small = at(80 + k, (i) => { i.requirements.rentalConditionMW = Math.ceil(mw); }), big = at(80 + k, (i) => { i.requirements.rentalUnlikelyMW = Math.floor(mw) - 1; });
    assert.ok(mw > 100 && a.deliv.conditions.some((x) => x.id === 'rental-size') && !small.deliv.conditions.some((x) => x.id === 'rental-size'));
    assert.ok(big.deliv.tier === 'C' && big.deliv.unlikely.some((x) => x.id === 'rental-size'));
    assert.ok((a.sz.bridge.hireExtraM || 0) === Math.ceil(((mw - 100) / 100) * 2 - 1e-9) && !small.sz.bridge.hireExtraM);
    assert.ok((a.sz.bridge.earliestMonth ?? a.sz.bridge.availMonth) - (small.sz.bridge.earliestMonth ?? small.sz.bridge.availMonth) >= 0);
    return `hire of ${mw} MW for 60 and 61 months: tier B both, ${pts(a).toFixed(1)} and ${pts(b).toFixed(1)} points; ${len(c)} months: tier C`;
  });

  await test('A8. Decision 19: an option within 10 % of a line that decides its programme or its tier says so, on either side, with the value, the line and what changes', () => {
    const i = normalizeInputs(on());
    const ctx = (country) => ({ inputs: i, country });
    const ids = (sz, x, country = 'DE') => nearLimits(ctx(country), sz, x).map((n) => n.id);
    const heat = nearLimits(ctx('DE'), { consentFacts: { runningMWth: 293, generatingMWe: 129 } }, { units: 43 });
    assert.equal(heat.length, 1);
    assert.deepEqual([heat[0].id, heat[0].value, heat[0].limit, heat[0].unit, heat[0].above], ['eia-heat', 293, 300, 'MW of heat', false]);
    assert.match(heat[0].text, /293 MW of heat, close to the line of 300.*12 months more/);
    assert.deepEqual(ids({ consentFacts: { runningMWth: 306 } }, {}), ['eia-heat']);
    assert.deepEqual(ids({ consentFacts: { runningMWth: 340 } }, {}), []);
    assert.deepEqual(ids({ consentFacts: { generatingMWe: 48 } }, {}), [], 'the consent order is England only');
    assert.deepEqual(ids({ consentFacts: { generatingMWe: 48 } }, {}, 'GB'), ['dco-mw']);
    assert.deepEqual(ids({ consentFacts: {}, bridge: { tech: 'rented', units: 190, mw: 285 } }, { hireMonths: 23 }), ['hire-mw', 'hire-months-condition']);
    assert.deepEqual(ids({ consentFacts: {}, bridge: { tech: 'rented', units: 65, mw: 97.5 } }, { hireMonths: 110 }), ['hire-mw-condition', 'hire-months']);
    assert.deepEqual(ids({ consentFacts: {} }, { units: 63 }), ['unit-count']);
    // In a run it is on the option's buildability record, and it changes no points and no tier.
    const e = evaluateOption(buildContext(de(80)), hired(de(80)));
    assert.ok(Array.isArray(e.deliv.nearLimits) && !e.deliv.items.some((x) => /close to the line/.test(x.item)));
    return `for example: "${heat[0].text}"`;
  });

  await test('A9. Decision 22: the standby fuel store follows from the efficiency of the sets and the energy in a litre of their fuel, so a 48-hour store lasts 48 hours; a better set needs less; the tonnes use each fuel\'s own density; with the rebuild off the earlier figures stay', () => {
    const LHV = { hvo: 34, diesel: 36 };
    const i = normalizeInputs(on());
    const g = everyOption(i), ctx = buildContext(i), out = [];
    for (const c5 of ['hvo', 'diesel']) {
      const src = g.options.find((o) => o.v.C5 === 'hvo' && o.v.C1 === 'wait' && o.v.C5a === 'perBuilding');
      const e = evaluateOption(ctx, { ...src.v, C5: c5 }), b = e.sz.backup, t = TECH[b.tech];
      const hours = (b.fuelM3 * 1000 * LHV[c5] * t.p.eff) / 3.6 / (b.genCriticalMW * 1000);
      assert.ok(near(hours, 48, 1e-9), `${c5}: ${hours} h`);
      out.push(`${c5} ${b.liquid.lPerKWh.toFixed(3)} L/kWh`);
      assert.ok(e.sz.sentences.some((s) => /Fuel storage: .*efficiency/.test(s)));
    }
    assert.ok(near(liquidFuelUse(i, 'backupHvo').lPerKWh, 3.6 / (TECH.backupHvo.p.eff * 34)));
    assert.equal(liquidFuelUse(i, 'gasRecip'), null);
    const off = { settings: { realism: false } };
    assert.deepEqual(liquidFuelUse(off, 'backupHvo'), { lPerKWh: 0.26, tPerM3: 0.84 });
    for (const p of ['fuel.liquid.hvo.mjPerL', 'fuel.liquid.diesel.mjPerL']) { const r = getRegistry()[p]; assert.ok(r.url && r.accessed && r.label !== 'indicative — unverified'); }
    return `48 h exactly: ${out.join(', ')} (was 0.26 for both)`;
  });

  await test('A10. Decision 21: the NOx limit goes by the size of one engine (below 15 MW of heat it is not part of a large plant) and by the German rule in Germany; where the maker\'s low-NOx setting meets the limit nothing is costed, and where it does not the clean-up is in the ledger, once, only for plant that runs', () => {
    assert.deepEqual([noxLimit('gasEngine', 293).limit, noxLimit('gasEngine', 20).limit], [75, 95], 'by the sum alone, as before');
    assert.equal(noxLimit('gasEngine', 293, { country: 'DE', unitMWth: 6.8 }).limit, 37);
    assert.equal(noxLimit('gasEngine', 293, { country: 'FR', unitMWth: 6.8 }).limit, 95, 'a 3 MW engine is not part of a large combustion plant');
    assert.equal(noxLimit('gasEngine', 293, { country: 'FR', unitMWth: 22 }).limit, 75);
    assert.equal(noxLimit('turbine', 200, { country: 'FR', unitMWth: 92 }).limit, NOX.turbineLcp);
    assert.equal(noxLimit('liquidEngine', 200, { country: 'DE', unitMWth: 7 }).limit, NOX.liquidEngine);
    // One option in two countries: bought engines that run as the bridge.
    const pick = (i, c2, c5 = 'hvo') => everyOption(i).options.find((o) => o.v.C1 === 'bridge' && o.v.C2 === c2 && o.v.C3 === 'remove' && o.v.C4 === 'none' && o.v.C5 === c5 && o.v.C5a === 'perBuilding' && o.v.C10 === 'none' && o.v.C12 === 'none' && o.v.C13 === 'none').v;
    const german = de(80), g = buildContext(german);
    const e = evaluateOption(g, pick(german, 'gasRecip'));
    const line = e.eco.capexLines.filter((x) => /NOx clean-up/.test(x.item));
    assert.ok(line.length === 1 && near(line[0].amount, e.sz.bridge.mw * 1000 * 60), JSON.stringify(line));
    const f = e.flags.find((x) => x.id === 'nox-scr');
    assert.ok(f && /cost is in the figures/.test(f.message) && !/not in the figures/.test(f.message));
    // The ledger's variable cost: the engines' own, and 1.5 EUR/MWh of urea and catalyst.
    const mwh = e.disp.years.reduce((a, y) => a + y.plants.filter((q) => q.tech === 'gasRecip').reduce((b, q) => b + q.mwh, 0), 0);
    const vom = e.eco.ledger.slice(0, e.disp.years.length).reduce((a, y) => a + y.vom, 0);
    assert.ok(near(vom, mwh * (TECH.gasRecip.p.vomPerMWh + NOX.scrPerMWh), 1e-6), `${vom} against ${mwh * (TECH.gasRecip.p.vomPerMWh + NOX.scrPerMWh)}`);
    // Hired sets: by the MWh, no price to buy.
    const h = evaluateOption(g, pick(german, 'rented')), n = noxCleanUp(ctxFor(g, h.v, h.sz), h.v, h.sz, h.disp);
    assert.ok(n.length === 1 && n[0].hired && n[0].capex === 0 && n[0].perMWh === NOX.scrHiredPerMWh && !h.eco.capexLines.some((x) => /NOx/.test(x.item)));
    // France: the low-NOx setting of a small engine meets 95 mg, so nothing is costed and the flag says why.
    const french = de(80, (i) => { i.project.lat = 48.58; i.project.lon = 2.78; i.project.country = 'FR'; });
    const k = evaluateOption(buildContext(french), pick(french, 'rented'));
    assert.ok(k.flags.some((x) => x.id === 'nox-tune') && !k.flags.some((x) => x.id === 'nox-scr'));
    // Grid only: no running plant, no clean-up. Rebuild off: a flag only, as before.
    const w = everyOption(german).options.find((o) => o.v.C1 === 'wait' && o.v.C4 === 'none').v;
    const wx = evaluateOption(g, w); assert.equal(noxCleanUp(ctxFor(g, w, wx.sz), w, wx.sz, wx.disp).length, 0);
    const off = de(80, (i) => { i.settings.realism = false; });
    const o = evaluateOption(buildContext(off), e.v);
    assert.ok(!o.eco.capexLines.some((x) => /NOx/.test(x.item)) && o.flags.some((x) => x.id === 'nox-scr' && /its cost is not in the figures/.test(x.message)));
    return `Germany, ${e.sz.bridge.mw} MW of engines: €${(line[0].amount / 1e6).toFixed(1)} m and €1.5/MWh; France, hired 2 MW sets: low-NOx setting, nothing costed`;
  });

  await test('A11. Decision 23 (known issue 43): a staged bridge hires first, up to the hire limit, until the campus\'s own engines are ready; every hour is served and balances, the hire is paid set by set for the months on site, a building the hire cannot carry waits for the engines, and losing gas is covered by the standby sets', () => {
    const start = (mod) => de(84, (i) => { i.settings.deliveryRule = 'queue'; i.choices.C2 = { state: 'open', values: ['gasRecip', 'rented', 'stagedMs'] }; if (mod) mod(i); });
    const pick = (i, c2) => everyOption(i).options.find((o) => o.v.C1 === 'bridge' && o.v.C2 === c2 && o.v.C3 === 'remove' && o.v.C4 === 'none' && o.v.C5 === 'hvo' && o.v.C5a === 'perBuilding' && o.v.C10 === 'none' && o.v.C12 === 'none' && o.v.C13 === 'none').v;
    // The engines' 9 + 12 months are the suite's earlier figures; a year more of delivery leaves a gap to hire for.
    const slow = (i) => { i.equipment = { ...(i.equipment || {}), gasRecip: { ...((i.equipment || {}).gasRecip || {}), procM: 30 } }; };
    const run = (c2, mod) => { const i = start((x) => { slow(x); if (mod) mod(x); }); const c = buildContext(i); const v = pick(normalizeInputs(i), c2); const e = evaluateOption(c, v); return { e, c: ctxFor(c, v, e.sz), v }; };
    const { e, c, v } = run('stagedMs'), own = run('gasRecip').e, hireOnly = run('rented').e;
    const h = e.sz.hire, br = e.sz.bridge;
    assert.ok(h && h.tech === 'rented' && br.tech === 'gasRecip', JSON.stringify(h));
    // Since 2026-12-28 the hire stays until the last engine of the order is there (OPEN-QUESTIONS 410).
    const lastEngine = br.arrive ? br.arrive[br.arrive.length - 1].month : br.availMonth;
    assert.ok(h.endMonth === Math.max(Math.min(e.sz.T, lastEngine), br.availMonth, br.fuelMonth) && h.endMonth < e.sz.T && h.availMonth < h.endMonth);
    assert.ok(h.mw <= 300 && h.nUnits === Math.floor((h.units * 10) / 11 + 1e-9));
    // Power: the supply, spare hired sets left out, covers the design load in every month; every hour is served.
    const s = supplyByMonth(c, v, e.sz);
    for (let m = 0; m < c.nMonthsTimeline; m++) assert.ok(s[m] + 1e-6 >= e.sz.designByMonth[m], `month ${m}: ${s[m]} for ${e.sz.designByMonth[m]}`);
    assert.ok(e.adequacy.adequate && e.unmet.mwh === 0 && Math.max(...e.disp.years.map((y) => y.maxBalanceError)) < 1e-6);
    // Energy: the hired sets run only before the engines are ready, the engines only after.
    e.disp.years.forEach((y, k) => { for (const q of y.plants) if (q.mwh > 0) { if (q.tech === 'rented') assert.ok(k * 12 < h.endMonth, `rented in year ${k}`); if (q.tech === 'gasRecip') assert.ok((k + 1) * 12 > h.endMonth, `engines in year ${k}`); } });
    // The ledger: the rent by hand, in the one ledger the LCOE and the NPV come from.
    let rent = 0;
    for (let m = h.availMonth; m < h.payTo; m++) { let u = 0; for (const x of h.steps) if (x.month <= m) u = x.units; rent += u * h.unitMW * 1000 * TECH.rented.p.rentalPerKWMonth; }
    const L = e.eco.ledger;
    assert.ok(rent > 0 && near(L.reduce((a, y) => a + y.rental, 0), rent), 'rent');
    assert.ok(near(e.eco.lcoe * e.eco.reconciliation.pvEnergy, e.eco.npvCost));
    assert.ok(e.eco.capexLines.some((x) => /medium-speed.*bridging/.test(x.item)) && !e.eco.capexLines.some((x) => /Rented/.test(x.item)));
    // It starts as early as the hire, costs less in rent than hire alone, and keeps the gas supply covered.
    assert.ok(e.sz.energise.starts[0] <= own.sz.energise.starts[0] && e.ttp.avgLate <= own.ttp.avgLate, `${e.sz.energise.starts} against ${own.sz.energise.starts}`);
    assert.ok(rent < hireOnly.eco.ledger.reduce((a, y) => a + y.rental, 0));
    assert.ok(e.res.status === 'Meets' && e.res.bySupply.ok, JSON.stringify(e.res.items));
    assert.ok(e.deliv.conditions.every((x) => x.id !== 'rental-size') === (h.mw <= 100));
    // The hire limit: a smaller limit leaves a later building waiting for the engines, never without power.
    const small = run('stagedMs', (i) => { i.requirements.rentalUnlikelyMW = 80; });
    const sh = small.e.sz.hire;
    assert.ok(sh.mw <= 80 && small.e.adequacy.adequate && small.e.ttp.avgLate > e.ttp.avgLate && small.e.deliv.tier === 'B', `${sh.mw} MW, ${small.e.sz.energise.starts}`);
    const s2 = supplyByMonth(small.c, small.v, small.e.sz);
    for (let m = 0; m < small.c.nMonthsTimeline; m++) assert.ok(s2[m] + 1e-6 >= small.e.sz.designByMonth[m]);
    assert.equal(hireMWAt(sh, sh.endMonth), 0);
    // The hire alone, held at its limit until the grid (no engines after it): offered only where the campus could need more
    // than the limit, never above it, and the later buildings wait for the grid.
    const lim = (i) => { i.requirements.rentalUnlikelyMW = 80; i.choices.C2 = { state: 'open', values: ['rented', 'rentedCap'] }; };
    const cap = run('rentedCap', lim), ch = cap.e.sz.hire;
    assert.ok(ch && ch.capped && ch.mw <= 80 && !cap.e.sz.bridge && ch.endMonth === cap.e.sz.T, JSON.stringify(ch));
    assert.ok(cap.e.adequacy.adequate && cap.e.unmet.mwh === 0 && cap.e.res.status === 'Meets' && cap.e.deliv.tier === 'B');
    assert.ok(cap.e.sz.energise.starts[0] < 84 && cap.e.sz.energise.starts[3] === 84, `${cap.e.sz.energise.starts}`);
    assert.ok(cap.e.deliv.conditions.some((x) => x.id === 'gas-supply' || x.id === 'permit-running') && cap.e.deliv.conditions.some((x) => x.id === 'rental-long'));
    assert.ok(cap.e.flags.some((x) => /^nox-/.test(x.id)), 'its NOx is looked at');
    assert.equal(everyOption(start((i) => { i.choices.C2 = { state: 'open', values: ['rented', 'rentedCap'] }; })).options.filter((o) => o.v.C2 === 'rentedCap').length, 0, 'T1 never needs 300 MW');
    // Generation: only as a bridge with standby of its own, and only with both technologies ticked.
    const g = everyOption(start());
    assert.ok(g.options.filter((o) => o.v.C2 === 'stagedMs').every((o) => o.v.C1 === 'bridge' && o.v.C5 !== 'retained'));
    const t = normalizeInputs(on((i) => { i.techs = { rented: false, gasEngines: true }; delete i.choices.C2; }));
    assert.ok(!t.choices.C2.values.includes('stagedMs'));
    return `hired ${h.units} × ${h.unitMW} MW from month ${h.availMonth} to ${h.endMonth}, then ${br.units} × ${br.unitMW} MW of engines; buildings start ${e.sz.energise.starts.join(', ')} (engines alone ${own.sz.energise.starts.join(', ')}); LCOE €${e.eco.lcoe.toFixed(1)} (engines alone ${own.eco.lcoe.toFixed(1)}, hire alone ${hireOnly.eco.lcoe.toFixed(1)}); held at 80 MW: ${small.e.sz.energise.starts.join(', ')}; hire alone held at 80 MW: ${cap.e.sz.energise.starts.join(', ')}`;
  });
}

// Run on its own.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let bad = 0;
  const only = process.argv[2] ? new RegExp(process.argv[2]) : null;
  await package50ATests(async (name, fn) => {
    if (only && !only.test(name)) return;
    try { const info = await fn(); console.log(`PASS  ${name}${info ? `\n      ${info}` : ''}`); } catch (e) { bad++; console.log(`FAIL  ${name}\n      ${e.stack}`); }
  });
  process.exit(bad ? 1 : 0);
}
