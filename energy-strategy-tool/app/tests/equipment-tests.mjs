// 96 onwards. Work package 36: equipment classes, the engineer's equipment figures, the "needs SCR" and step-load flags
// and the equipment catalogue (owner 2026-11-13, OPEN-QUESTIONS 261–269; Claude's readings, OPEN-QUESTIONS 299).
// Numbers 88 to 93 are taken by the building-block tests of feature/site-building-calc, 94 and 95 by the visual rework.
// The suite pins the equipment figures from before package 36 (tests/test-env.mjs, ESTOOL_LEGACY_EQUIPMENT); the new
// classes exist in both modes, and test 96 checks the app's own defaults in a child process.

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { referenceT1, TECH, EQUIPMENT_BASE, EQUIPMENT_CLASSES, NEW_TICKS_36, NOX, choiceLabel, buildDefaultInputs, normalizeInputs } from '../src/engine/defaults.js';
import { buildContext } from '../src/engine/context.js';
import { generateOptions } from '../src/engine/generator.js';
import { evaluateOption } from '../src/engine/option.js';
import { runModel } from '../src/engine/run.js';
import { equipmentFlags, equipmentSuggestions, noxLimit, exemptHoursOf } from '../src/engine/equipment.js';
import { MODELS, RENTAL } from '../src/data/equipment-catalogue.js';
import { studyFile, readStudyFile } from '../src/engine/study.js';
import { hashInputs } from '../src/engine/runlog.js';
import { buildReport } from '../src/report/report.js';
import { pdfPageTexts } from '../src/report/pdf.js';

const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));

// T1 with the realism rebuild on (the app's engine) and its default lists for C3 to C5.
function t1(START, mod = null, cap = 400) {
  const i = referenceT1({ analysisStart: START });
  i.settings.realism = true;
  i.settings.generationCap = cap;
  for (const k of ['C3', 'C4', 'C5']) delete i.choices[k];
  if (mod) mod(i);
  return i;
}
const all = (i) => generateOptions({ ...i, settings: { ...i.settings, screenAllBelow: 1e7, sampleAboveCap: false, generationCap: 1e7 } });
const find = (gen, f, what) => { const g = gen.options.find((x) => f(x.v)); assert.ok(g, `an option of the kind the test needs is generated: ${what}`); return g.v; };
const plain = (x) => x.C12 === 'none' && x.C13 === 'none' && (x.C21 === undefined || x.C21 === 'none');
const ids = (e) => e.flags.map((f) => f.id);
const mkFlag = (id, severity, category, message, extra = {}) => ({ id, severity, category, message, ...extra });

export async function equipmentTests(test, ctxRuns) {
  const START = ctxRuns.START;

  await test('96. Equipment classes (OPEN-QUESTIONS 263, 266, 268): outside the test suite the app uses the classes and figures of the research of November 2026: high-speed gas engines and rented HVO join the bridging and firm choices, combined-cycle turbines only when ticked; medium-speed engines 12 MW units and 36 months, aeroderivative turbines 18 months, fuel cells 6 + 3 months and 210 m²/MW (OPEN-QUESTIONS 318), hire €42/kW-month, each sourced with a link; and a T1 run uses the new classes, every option balanced', () => {
    const env = { ...process.env }; delete env.ESTOOL_LEGACY_ENGINE; delete env.ESTOOL_LEGACY_ADDERS; delete env.ESTOOL_LEGACY_EQUIPMENT; env.ESTOOL_SCREEN_ALL_BELOW = '0';
    const durl = new URL('../src/engine/defaults.js', import.meta.url).href, rurl = new URL('../src/engine/run.js', import.meta.url).href, gurl = new URL('../src/engine/generator.js', import.meta.url).href;
    const code = `import { referenceT1, normalizeInputs, buildDefaultInputs, TECH, getRegistry, LABEL_SOURCED } from '${durl}'; import { runModel } from '${rurl}'; import { countCombinations } from '${gurl}';
      const d = buildDefaultInputs(); const reg = getRegistry();
      const i = referenceT1({ analysisStart: '${START}' }); i.settings.generationCap = 150;
      const n = normalizeInputs(i);
      const iCc = referenceT1({ analysisStart: '${START}' }); iCc.techs = { ...iCc.techs, gasTurbinesCc: true };
      const nCc = normalizeInputs(iCc);
      const paths = ['tech.gasRecip.unitMW', 'tech.gasRecip.procM', 'tech.gasRecipHs.unitMW', 'tech.gasTurbine.procM', 'tech.gasTurbineCc.procM', 'tech.fuelCell.procM', 'tech.fuelCell.m2PerMW', 'tech.rented.rentalPerKWMonth', 'tech.rentedHvo.unitMW', 'tech.bess.capexPerKW', 'tech.backupHvo.capexPerKW'];
      const r = runModel(i);
      let bal = 0; const techs = new Set();
      for (const o of r.options) { for (const y of o.dispatch.years) bal = Math.max(bal, y.maxBalanceError); for (const p of [o.sizing.bridge, o.sizing.prime]) if (p && p.units > 0) techs.add(p.tech); }
      console.log(JSON.stringify({ ticks: d.techs, c2: n.choices.C2.values, c4: n.choices.C4.values, c4cc: nCc.choices.C4.values, equipment: d.equipment,
        fig: [TECH.gasRecip.p.unitMW, TECH.gasRecip.p.procM, TECH.gasRecip.p.eff, TECH.gasRecipHs.p.unitMW, TECH.gasTurbine.p.procM, TECH.gasTurbineCc.p.unitMW, TECH.fuelCell.p.procM, TECH.fuelCell.p.buildM, TECH.fuelCell.p.m2PerMW, TECH.rented.p.rentalPerKWMonth, TECH.rentedHvo.p.unitMW, TECH.bess.p.capexPerKW],
        sourced: paths.map((p) => reg[p] && reg[p].label === LABEL_SOURCED && /^https:/.test(reg[p].url || '')), noxBasis: reg['tech.gasRecip.noxMg'] && reg['tech.gasRecip.noxMg'].basis,
        combos: countCombinations(n).total, options: r.options.length, bal, techs: [...techs].sort(), names: r.options.filter((o) => /High-speed|Rented HVO/.test(o.name)).length }));`;
    const x = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', code], { env, maxBuffer: 1 << 26 }).toString());
    assert.equal(x.ticks.gasEnginesHs, true); assert.equal(x.ticks.rentedHvo, true); assert.equal(x.ticks.gasTurbinesCc, false);
    assert.ok(x.c2.includes('gasRecipHs') && x.c2.includes('rentedHvo') && x.c2.includes('gasRecip') && x.c2.includes('rented'), `C2: ${x.c2}`);
    assert.ok(x.c4.includes('gasRecipHs') && !x.c4.includes('gasTurbineCc'), `C4: ${x.c4}`);
    assert.ok(x.c4cc.includes('gasTurbineCc'), `C4 with combined cycle ticked: ${x.c4cc}`);
    assert.deepEqual(x.equipment, {});
    assert.deepEqual(x.fig, [12, 36, 0.48, 3, 18, 150, 6, 3, 210, 42, 1, 465]);
    assert.ok(x.sourced.every(Boolean), `sourced records: ${x.sourced}`);
    assert.equal(x.noxBasis, 'judgement');
    assert.ok(x.bal < 1e-6, `balance ${x.bal}`);
    assert.ok(x.techs.some((t) => t === 'gasRecipHs' || t === 'rentedHvo'), `the run uses no new class: ${x.techs}`);
    return `defaults: high-speed engines and rented HVO ticked, combined cycle not; C2 ${x.c2.length} values, C4 ${x.c4.length} (${x.c4cc.length} with combined cycle ticked); figures ${x.fig.join(', ')}; T1 ${x.combos.toLocaleString('en-GB')} valid combinations; a run of ${x.options} options uses ${x.techs.join(', ')} (${x.names} named with a new class), balanced to ${x.bal.toExponential(1)} MW`;
  });

  await test('97. Equipment classes (OPEN-QUESTIONS 263): a study saved before package 36 opens with the new classes unticked and a notice, its classes keep their ids under the new names; a study saved now keeps the engineer\'s equipment figures, which enter the input hash', () => {
    const i = buildDefaultInputs({ analysisStart: START });
    const f = studyFile(i);
    // An app study of package 33 to 35: technology ticks without the three new ones, no equipment figures.
    const old = JSON.parse(JSON.stringify(f));
    delete old.inputs.equipment;
    old.inputs.techs = { grid: true, gensets: true, gasEngines: true, solar: true, battery: true, gasTurbines: true, dieselPrime: true, rented: true, chp: true, wind: false, fuelCells: false, hydrogen: false, smr: false, heatReuse: false, flexibility: false };
    const r = readStudyFile(JSON.stringify(old));
    assert.ok(r.ok, r.error);
    for (const k of NEW_TICKS_36) assert.equal(r.inputs.techs[k], false, `${k} unticked`);
    assert.ok(!r.added.some((p) => /^techs\.|^equipment$/.test(p)), `listed as today's defaults: ${r.added}`);
    const w = r.warnings.find((x) => /Saved before the equipment classes/.test(x));
    assert.ok(w && /start unticked/.test(w) && /medium-speed/.test(w), r.warnings.join(' | '));
    const n = normalizeInputs(r.inputs);
    assert.ok(!n.choices.C2.values.includes('gasRecipHs') && !n.choices.C2.values.includes('rentedHvo'), `C2 of the old study: ${n.choices.C2.values}`);
    assert.equal(choiceLabel('C2', 'gasRecip'), 'Medium-speed gas engines');
    assert.equal(choiceLabel('C2', 'gasTurbine'), 'Aeroderivative gas turbines');
    assert.equal(choiceLabel('C2', 'rented'), 'Rented gas generation');
    // A study saved now: no notice, the figures kept.
    const i2 = buildDefaultInputs({ analysisStart: START });
    i2.equipment = { gasRecip: { capexPerKW: 1200, procM: 30 }, bess: { capexPerKWh: 150 } };
    const r2 = readStudyFile(JSON.stringify(studyFile(i2)));
    assert.ok(r2.ok && !r2.warnings.some((x) => /equipment classes/.test(x)), r2.warnings.join(' | '));
    assert.deepEqual(r2.inputs.equipment, i2.equipment);
    assert.notEqual(hashInputs(normalizeInputs(i2)), hashInputs(normalizeInputs(buildDefaultInputs({ analysisStart: START }))), 'an equipment figure changes the input hash');
    return `old study: ${NEW_TICKS_36.join(', ')} unticked, notice given, C2 ${n.choices.C2.values.length} values as saved; new study: ${Object.keys(r2.inputs.equipment).length} classes of figures kept; hash changes`;
  });

  await test('98. The engineer\'s equipment figures (OPEN-QUESTIONS 267): an edited figure reaches the ledger of every option that uses the class and is flagged there as the engineer\'s value, not on options without the class; the next run without the edit is back on the default (nothing carries over)', () => {
    const i = t1(START);
    const gen = all(i);
    const vG = find(gen, (x) => plain(x) && x.C1 === 'wait' && x.C4 === 'gasRecip' && x.C4s === 'average', 'grid + medium-speed gas engines at baseload');
    const vN = find(gen, (x) => plain(x) && x.C1 === 'wait' && x.C4 === 'none', 'grid alone');
    const ev = (inp, v) => evaluateOption(buildContext(inp), v, { skipLayout: true });
    const capexOf = (e, re) => e.eco.capexLines.filter((c) => re.test(c.item)).reduce((a, c) => a + c.amount, 0);
    const re = new RegExp(`^${TECH.gasRecip.name.replace(/[()]/g, '\\$&')} \\(prime\\)`);
    const base = ev(i, vG);
    const c0 = capexOf(base, re);
    assert.ok(c0 > 0, 'the option buys gas engines');
    const def = EQUIPMENT_BASE.gasRecip.capexPerKW;
    const iE = t1(START, (x) => { x.equipment = { gasRecip: { capexPerKW: def * 1.5 } }; });
    const ed = ev(iE, vG);
    assert.ok(near(capexOf(ed, re), 1.5 * c0, 1e-9), `capex ${capexOf(ed, re)} against ${1.5 * c0}`);
    assert.ok(ed.eco.lcoe > base.eco.lcoe, 'a dearer engine raises the LCOE');
    assert.equal(ed.sz.prime.mw, base.sz.prime.mw, 'a cost figure does not resize');
    const fl = ed.flags.find((f) => f.id === 'equipment-edit');
    assert.ok(fl && fl.entered === true && fl.path === 'equipment.gasRecip.capexPerKW' && fl.severity === 'info' && !fl.permitting, JSON.stringify(fl));
    assert.ok(/Engineer's value/.test(fl.message) && new RegExp(`default ${def.toLocaleString('en-GB')}`).test(fl.message), fl.message);
    assert.ok(!ids(base).includes('equipment-edit'), 'no engineer\'s value without an edit');
    const grid = ev(iE, vN);
    assert.ok(!ids(grid).includes('equipment-edit'), 'an option without gas engines carries no flag for them');
    // The next run without the edit is back on the default.
    const again = ev(i, vG);
    assert.equal(again.eco.lcoe, base.eco.lcoe);
    assert.equal(TECH.gasRecip.p.capexPerKW, def);
    // A figure equal to the default is no edit; an unknown figure or class is ignored.
    const same = ev(t1(START, (x) => { x.equipment = { gasRecip: { capexPerKW: def, madeUp: 3 }, notAClass: { eff: 1 } }; }), vG);
    assert.ok(!ids(same).includes('equipment-edit') && same.eco.lcoe === base.eco.lcoe);
    // Lead time: a longer procurement moves the plant later.
    const late = ev(t1(START, (x) => { x.settings.deliveryRule = 'queue'; x.equipment = { gasRecip: { procM: EQUIPMENT_BASE.gasRecip.procM + 24 } }; }), vG);
    assert.ok(late.sz.prime.availMonth >= base.sz.prime.availMonth + 24 || late.sz.prime.availMonth > base.sz.prime.availMonth, `available month ${base.sz.prime.availMonth} → ${late.sz.prime.availMonth}`);
    return `capex of the engines ${Math.round(c0 / 1e6)} → ${Math.round(capexOf(ed, re) / 1e6)} M; LCOE ${base.eco.lcoe.toFixed(2)} → ${ed.eco.lcoe.toFixed(2)}; flagged on the engine option, not on grid alone; back to ${again.eco.lcoe.toFixed(2)} without the edit; procurement +24 months moves the plant from month ${base.sz.prime.availMonth} to ${late.sz.prime.availMonth}`;
  });

  await test('99. Flags of package 36 (OPEN-QUESTIONS 264, 265, 268): "needs SCR" above the exempt hours (500, Germany 300) where the class NOx exceeds the limit for its size; step loads need a battery of 30 % of plant MW; fuel cells untested in Europe; none counts as a permitting flag; the NOx clean-up is costed with the rebuild on (work package 50), the others change no figure', () => {
    // Unit cases on a hand-made plant.
    const ctxOf = (country) => ({ country, inputs: {} });
    const disp = (tech, role, hours) => ({ years: [{ plants: [{ tech, role, hours }] }] });
    const prime = (tech, mw) => ({ prime: { tech, mw, units: 3, nUnits: 2, unitMW: mw / 2 }, bridge: null, backup: {}, storage: { mw: 0 } });
    const fl = (country, sz, d) => equipmentFlags(ctxOf(country), { C2: 'gasRecip' }, sz, d, mkFlag).map((f) => f.id);
    assert.equal(exemptHoursOf('FR'), 500); assert.equal(exemptHoursOf('DE'), 300);
    assert.ok(!fl('FR', prime('gasRecip', 20), disp('gasRecip', 'prime', 400)).includes('nox-scr'), '400 h in France: exempt');
    assert.ok(fl('DE', prime('gasRecip', 20), disp('gasRecip', 'prime', 400)).includes('nox-scr'), '400 h in Germany: above 300 h');
    assert.ok(fl('FR', prime('gasRecip', 20), disp('gasRecip', 'prime', 600)).includes('nox-scr'), '600 h: above 500 h');
    // Turbines: 31 mg meets the 50 mg MCPD limit below 50 MWth, misses the 30 mg BAT top above.
    assert.equal(noxLimit('turbine', 40).limit, 50); assert.equal(noxLimit('turbine', 60).limit, 30);
    assert.equal(noxLimit('gasEngine', 40).limit, 95); assert.equal(noxLimit('gasEngine', 60).limit, 75); assert.equal(noxLimit('liquidEngine', 10).limit, 190);
    const tSmall = 15 * TECH.gasTurbine.p.eff, tLarge = 30 * TECH.gasTurbine.p.eff; // 15 and 30 MWth plant
    assert.ok(!fl('FR', prime('gasTurbine', tSmall), disp('gasTurbine', 'prime', 8000)).includes('nox-scr'), 'small turbine meets 50 mg');
    assert.ok(fl('FR', prime('gasTurbine', 2 * tLarge), disp('gasTurbine', 'prime', 8000)).includes('nox-scr'), 'turbine plant above 50 MWth misses 30 mg');
    // Step loads: below 30 % of plant MW flagged, at 30 % not.
    const st = (bess) => ({ ...prime('gasRecip', 20), storage: { mw: bess } });
    assert.ok(fl('FR', st(5.9), disp('gasRecip', 'prime', 100)).includes('step-load'));
    assert.ok(!fl('FR', st(6), disp('gasRecip', 'prime', 100)).includes('step-load'));
    assert.ok(!fl('FR', { ...prime('smr', 20), storage: { mw: 0 } }, disp('smr', 'prime', 8000)).includes('step-load'), 'not for plant that is not an engine, turbine or fuel cell');
    // Fuel cells.
    const fc = fl('FR', prime('fuelCell', 20), disp('fuelCell', 'prime', 8000));
    assert.ok(fc.includes('fuelcell-europe') && fc.includes('step-load') && !fc.includes('nox-scr'), fc.join(', '));
    // On a T1 option: an engine plant at baseload carries "needs SCR" and the step-load flag; a NOx figure below the limit
    // removes the SCR flag. Since work package 50 (2026-12-23) the clean-up is costed with the rebuild on, so the cleaner
    // engine also saves its cost, and nothing else changes.
    const i = t1(START);
    const gen = all(i);
    const vG = find(gen, (x) => plain(x) && x.C1 === 'wait' && x.C4 === 'gasRecip' && x.C4s === 'average', 'grid + medium-speed gas engines at baseload');
    const e = evaluateOption(buildContext(i), vG, { skipLayout: true });
    const scr = e.flags.find((f) => f.id === 'nox-scr');
    assert.ok(scr && /Needs NOx clean-up \(SCR\)/.test(scr.message) && scr.category === 'Permitting' && !scr.permitting, scr && scr.message);
    assert.ok(ids(e).includes('step-load'));
    const e2 = evaluateOption(buildContext(t1(START, (x) => { x.equipment = { gasRecip: { noxMg: 40 } }; })), vG, { skipLayout: true });
    assert.ok(!ids(e2).includes('nox-scr'), 'a cleaner engine needs no SCR');
    const scrLine = e.eco.capexLines.filter((x) => /NOx clean-up/.test(x.item)).reduce((a, x) => a + x.amount, 0);
    assert.ok(e2.eco.lcoe < e.eco.lcoe && scrLine > 0 && Math.abs(e.eco.capexExContingency - e2.eco.capexExContingency - scrLine) < 1, 'the clean-up is the only difference in capex');
    assert.equal(e2.deliv.score, e.deliv.score); assert.equal(e2.sz.prime.mw, e.sz.prime.mw);
    assert.ok(e.flags.filter((f) => ['nox-scr', 'step-load', 'fuelcell-europe', 'equipment-edit'].includes(f.id)).every((f) => !f.permitting));
    return `SCR: France exempt at 400 h, Germany not; turbines 31 mg against 50 / 30; step load at 29.5 % flagged, at 30 % not; T1 engine option: "${scr.message.slice(0, 90)}…"; with 40 mg no SCR flag, LCOE ${e2.eco.lcoe.toFixed(2)} against ${e.eco.lcoe.toFixed(2)} with the clean-up, the same buildability ${e.deliv.score}`;
  });

  await test('100. Equipment suggestions (OPEN-QUESTIONS 262, 269): models without 50 Hz, standby sets that cannot start in 10 s or take the load in one step, and running plant on a standby rating are ruled out; the rest ranked on the fewest spare MW, efficiency for plant that runs most of the year, start time and NOx; rental providers in the country first; no figure of the option changes', () => {
    const i = t1(START);
    const gen = all(i);
    const ctx = buildContext(i);
    const vG = find(gen, (x) => plain(x) && x.C1 === 'wait' && x.C4 === 'gasRecip' && x.C4s === 'average', 'grid + medium-speed gas engines at baseload');
    const vR = find(gen, (x) => x.C1 === 'bridge' && x.C2 === 'rented' && x.C3 === 'remove', 'grid + rented gas bridge');
    const vD = find(gen, (x) => x.C1 === 'bridge' && x.C2 === 'dieselPrime', 'grid + HVO-diesel prime bridge');
    const opt = (v) => { const e = evaluateOption(ctx, v, { skipLayout: true }); return { v: e.v, sizing: e.sz, dispatch: e.disp, eco: e.eco, flags: e.flags }; };
    const oG = opt(vG);
    const before = JSON.stringify({ s: oG.sizing, l: oG.eco.lcoe, f: oG.flags });
    const sg = equipmentSuggestions(oG, 'NL', i);
    assert.equal(JSON.stringify({ s: oG.sizing, l: oG.eco.lcoe, f: oG.flags }), before, 'the suggestions change no figure of the option');
    const pr = sg.plants.find((p) => p.role === 'prime');
    assert.ok(pr && pr.tech === 'gasRecip' && pr.picks.length === 3, JSON.stringify(sg.plants.map((p) => p.role)));
    assert.ok(pr.picks.every((c, k) => k === 0 || pr.picks[k - 1].points <= c.points), 'ranked by points');
    assert.ok(pr.picks.every((c) => c.installedMW >= pr.needMW - 1e-9), 'each pick covers the need');
    assert.ok(pr.hours > 4380 && /efficient/.test(pr.picks[0].why), 'plant that runs most of the year is ranked on efficiency too');
    // The best pick has the fewest points: spare share, less twice the efficiency points above the worst.
    const cands = MODELS.filter((m) => m.cls === 'gasRecip' && m.hz50 !== false);
    assert.equal(pr.picks.length, Math.min(3, MODELS.filter((m) => m.cls === 'gasRecip').length - pr.ruledOut.length), 'the three best of the models not ruled out');
    assert.ok(pr.ruledOut.every((x) => x.why), 'each model ruled out has its reason');
    assert.ok(cands.length >= pr.picks.length);
    // Standby gensets: only sets that start in 10 s and take the load in one step.
    const sb = sg.plants.find((p) => p.role === 'standby');
    assert.ok(sb && sb.picks.length, 'standby suggestions');
    for (const c of sb.picks) assert.ok((c.model.startS == null || c.model.startS <= 10) && c.model.oneStep !== false && c.model.hz50 !== false, c.model.id);
    // HVO-diesel prime bridging: standby-rated sets are ruled out.
    // (a hand-made bridging plant: T1's grid often leaves nothing to bridge)
    void vD;
    const oD = { sizing: { bridge: { tech: 'dieselPrime', mw: 22.5, units: 9, nUnits: 8, unitMW: 2.5, shortfallMW: 0 }, prime: null, backup: {}, storage: { mw: 0 } }, dispatch: { years: [{ plants: [{ tech: 'dieselPrime', role: 'bridge', hours: 3000 }] }] } };
    const sD = equipmentSuggestions(oD, 'NL', i).plants.find((p) => p.role === 'bridging');
    assert.ok(sD, 'bridging suggestions');
    for (const id of ['ds4000', 'kd4000', 'baudouin20m61']) {
      const ro = sD.ruledOut.find((x) => x.model.id === id);
      assert.ok(ro && /standby rating only/.test(ro.why), `${id}: ${ro && ro.why}`);
    }
    // No 50 Hz rating: ruled out wherever it appears.
    for (const m of MODELS.filter((x) => x.hz50 === false)) {
      const p = { tech: m.cls === 'standby' ? 'backupHvo' : m.cls, mw: 100, units: 10, nUnits: 9, unitMW: 10, shortfallMW: 0 };
      if (!TECH[p.tech]) continue;
      const fake = { sizing: { prime: m.cls === 'standby' ? null : p, bridge: null, backup: m.cls === 'standby' ? { ...p, tech: 'backupHvo' } : {}, storage: { mw: 0 } }, dispatch: { years: [] } };
      const s = equipmentSuggestions(fake, 'FR');
      const all2 = s.plants.flatMap((q) => q.ruledOut);
      assert.ok(all2.some((x) => x.model.id === m.id && /no 50 Hz rating/.test(x.why)), `${m.id} not ruled out for 50 Hz`);
    }
    // Rental providers: in the country first, units for the need with one spare.
    void vR;
    const oR = { sizing: { bridge: { tech: 'rented', mw: 30, units: 21, nUnits: 20, unitMW: 1.5, shortfallMW: 0 }, prime: null, backup: {}, storage: { mw: 0 } }, dispatch: { years: [{ plants: [{ tech: 'rented', role: 'bridge', hours: 4000 }] }] } };
    const rs = equipmentSuggestions(oR, 'NL', i).rental;
    assert.ok(rs && rs.picks.length === 3 && rs.fuel === 'gas', JSON.stringify(rs && rs.picks.map((x) => x.provider.id)));
    assert.ok(rs.picks[0].inCountry, 'a provider listed in the Netherlands first');
    for (const x of rs.picks) if (x.unitMW) assert.equal(x.units, Math.ceil(rs.needMW / x.unitMW - 1e-9) + 1);
    const pl = equipmentSuggestions(oR, 'PL', i).rental;
    assert.ok(pl.picks.every((x, k) => k === 0 || pl.picks[k - 1].points <= x.points));
    void cands; void RENTAL;
    return `engines for ${pr.needMW.toFixed(1)} MW at ${Math.round(pr.hours)} h a year: ${pr.picks.map((c) => `${c.model.maker} ${c.model.model} ${c.units} units`).join('; ')}; standby: ${sb.picks.map((c) => c.model.id).join(', ')}; diesel bridging rules out ${sD.ruledOut.length} sets; rental in the Netherlands: ${rs.picks.map((x) => x.provider.id).join(', ')}`;
  });

  await test('101. Equipment in the screens\' sources and the report (OPEN-QUESTIONS 261, 267): every class has an editable figure set with a registry record each; the PDF report has the leader\'s equipment section, marked as advice only', () => {
    let figs = 0;
    for (const id of EQUIPMENT_CLASSES) {
      assert.ok(TECH[id], id);
      for (const x of Object.values(EQUIPMENT_BASE[id])) {
        if (typeof x !== 'number') continue;
        figs++;
      }
    }
    assert.ok(figs > 100, `${figs} figures`);
    assert.ok(Object.isFrozen(EQUIPMENT_BASE.gasRecip), 'the defaults cannot be changed by a run');
    assert.ok(NOX.exemptHours === 500 && NOX.gasEngineMcp === 95);
    const run = runModel(t1(START, null, 150));
    const rep = buildReport(run, { created: new Date('2026-12-09T12:00:00Z') });
    const texts = pdfPageTexts(rep.bytes).join('\n');
    const lead = run.options.slice().sort((a, b) => a.rank - b.rank)[0];
    const sg = equipmentSuggestions(lead, run.country, run.inputs);
    if (sg.plants.length || sg.rental) {
      assert.ok(/The leader's equipment: the named models that fit best/.test(texts), 'no equipment section');
      assert.ok(/Advice only/.test(texts));
    }
    return `${figs} figures in ${EQUIPMENT_CLASSES.length} classes; the report ${sg.plants.length || sg.rental ? 'has' : 'has no plant for'} the leader's equipment section (${sg.plants.map((p) => p.role).join(', ')}${sg.rental ? ', rental' : ''})`;
  });
}
