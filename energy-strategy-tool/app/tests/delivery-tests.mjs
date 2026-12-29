// 251 to 253. Owner, 2026-12-28: "make delivery times directly proportional to the number of equipment" (OPEN-QUESTIONS 410)
// and "add under settings an immediate availability of equipment" (411).

import assert from 'node:assert/strict';
import { referenceT1, normalizeInputs, TECH, DELIVERY_PACE, INSTANT_KINDS, EQUIPMENT_BASE, deliveryExtraM, orderSize, instantText, applyEquipment, getRegistry } from '../src/engine/defaults.js';
import { runModel, toTransferable } from '../src/engine/run.js';
import { buildReport } from '../src/report/report.js';
import { pdfPageTexts } from '../src/report/pdf.js';
import { getViewBundle } from './view-bundle.mjs';

const ALL = INSTANT_KINDS.map((x) => x[0]);
// T1 with 300 MW of IT in three buildings, realism on, and the choices a test asks for.
const study = (choices, mod = null, cap = 200) => {
  const i = referenceT1({ analysisStart: '2027-01' });
  i.settings.realism = true; i.settings.deliveryRule = 'queue'; i.settings.generationCap = cap; i.site.areaHa = 80;
  i.load.itMW = 300; i.load.phases = [['2027-02', 100], ['2027-03', 100], ['2027-04', 100]].map(([date, itMW]) => ({ date, itMW }));
  i.grid.nowMW = 0; i.grid.fullMW = 450; i.grid.fullDate = '2034-01'; i.utilities.gasDateMonths = 0;
  for (const k of ['C2', 'C3', 'C4', 'C5']) delete i.choices[k];
  for (const [k, values] of Object.entries(choices)) i.choices[k] = { state: 'open', values };
  if (mod) mod(i);
  return i;
};
const total = (steps) => steps.reduce((a, s) => a + s.units, 0);

export async function deliveryTests(test) {
  await test('251. The steady-pace delivery rule (settings.deliveryRule = queue): the first units in the class time, then each further unit the same time, with no upper limit; each building waits for its own units, standby sets included', () => {
    const I = normalizeInputs(study({}));
    applyEquipment(I);
    // The rule, for every class: nothing up to the first units, then the same time for each unit after them.
    for (const [id, [first, pace]] of Object.entries(DELIVERY_PACE)) {
      assert.equal(deliveryExtraM(I, id, first), 0);
      for (const k of [1, 2, 5, 40]) assert.equal(deliveryExtraM(I, id, first + k * pace), k, `${id}, ${k} months of further units`);
      for (const f of ['stdUnits', 'unitsPerMonth']) assert.equal(getRegistry()[`tech.${id}.${f}`].basis, 'judgement');
    }
    // Fuel cells: 6 months for each 100 MW.
    const mw = (x) => TECH.fuelCell.p.procM + deliveryExtraM(I, 'fuelCell', Math.ceil(x / EQUIPMENT_BASE.fuelCell.unitMW));
    if (EQUIPMENT_BASE.fuelCell.unitMW === 0.325) assert.deepEqual([100, 200, 300].map(mw), [6, 12 + 1, 18 + 1]);
    assert.equal(deliveryExtraM({ ...I, settings: { ...I.settings, realism: false } }, 'fuelCell', 1e5), 0);

    // Bridging engines: they arrive building by building, and never more than has been delivered counts as supply.
    const eng = { gasRecip: { stdUnits: 10, unitsPerMonth: 4 } };
    const r = runModel(study({ C1: ['bridge'], C2: ['gasRecip'], C3: ['remove'], C4: ['none'], C5: ['hvo'] }, (i) => { i.equipment = eng; }));
    const o = r.options.find((x) => x.sizing.bridge && x.sizing.bridge.arrive);
    assert.ok(o, 'a bridge that arrives over some months');
    assert.equal(o.sizing.bridge.tech, 'gasRecip');
    const b = o.sizing.bridge, e = o.sizing.energise;
    assert.equal(total(b.arrive), b.units);
    assert.equal(b.arrive[0].month, b.availMonth);
    const lastM = b.arrive[b.arrive.length - 1].month;
    assert.equal(lastM - (b.availMonth - b.orderM), Math.ceil((b.units - 10) / 4), 'the last unit');
    for (const s of b.arrive) assert.ok(o.sizing.firmByMonth[s.month - 1] < o.sizing.firmByMonth[s.month] - 1e-6, `more supply in month ${s.month}`);
    assert.ok(e.starts[0] < e.starts[e.starts.length - 1] && e.starts[e.starts.length - 1] <= o.sizing.T, `buildings start one by one: ${e.starts}`);
    // Every engine is paid for once.
    const paid = o.eco.capexLines.filter((l) => /\(bridging\)/.test(l.item) && l.amount > 0).reduce((a, l) => a + l.amount, 0);
    const price = b.mw * 1000 * TECH.gasRecip.p.capexPerKW * orderSize(r.inputs, b.mw).price;
    assert.ok(Math.abs(paid - price) < 1e-6 * price, `${paid} against ${price}: ${o.eco.capexLines.map((l) => l.item).join(' / ')}`);

    // Firm plant of the same machine as the bridge is one order: it comes later than either alone would.
    const both = runModel(study({ C1: ['bridge'], C2: ['gasRecip'], C3: ['remove'], C4: ['gasRecip'], C5: ['hvo'] }, (i) => { i.equipment = eng; }));
    const p = both.options.find((x) => x.sizing.prime && x.sizing.bridge && x.sizing.bridge.units > 0 && x.sizing.prime.sizing !== 'shortfall');
    assert.ok(p, 'both together');
    assert.ok(p.sizing.prime.orderScale > 1 && total(p.sizing.prime.steps || [{ units: p.sizing.prime.units }]) === p.sizing.prime.units);

    // Standby sets: building k waits for the sets of buildings 1 to k.
    const sb = runModel(study({ C1: ['wait'], C4: ['none'], C5: ['hvo'] }, (i) => { i.requirements.transformersOrdered = true; i.grid.fullDate = '2027-02'; i.equipment = { backupHvo: { stdUnits: 10, unitsPerMonth: 10 } }; }));
    const s = sb.options.find((x) => x.sizing.standbyByBuilding);
    assert.ok(s, 'standby sets by building');
    const by = s.sizing.standbyByBuilding;
    assert.ok(by[0] < by[1] && by[1] < by[2], `${by}`);
    assert.deepEqual(s.sizing.energise.starts, by);
    return `bridge of ${b.units} units in months ${b.arrive.map((x) => x.month).join(', ')}; buildings start in ${e.starts.join(', ')}; standby in ${by.join(', ')}`;
  });

  await test('252. Owner, 2026-12-28: "Equipment available at once" takes out the delivery time of the kinds ticked, whatever the size of the order; building and consents stay; the options, the PDF and the next run say so', () => {
    const ch = { C1: ['bridge'], C2: ['gasRecipHs', 'fuelCell', 'gasTurbine'], C3: ['remove'], C4: ['none'], C5: ['hvo'] };
    const run = (kinds) => runModel(study(ch, (i) => { i.settings.instantEquipment = kinds; i.techs = { ...(i.techs || {}), fuelCells: true }; }));
    const base = run([]), all = run(ALL), one = run(['fuelCells', 'nonsense']);
    const first = (r, tech) => r.options.find((o) => o.sizing.bridge && o.sizing.bridge.tech === tech && o.sizing.bridge.units > 0);
    for (const id of ['gasRecipHs', 'fuelCell', 'gasTurbine']) {
      const a = first(all, id), n = first(base, id), k = first(one, id);
      assert.ok(a, id);
      const B = a.sizing.bridge;
      assert.equal(B.availMonth, B.permitM + EQUIPMENT_BASE[id].buildM, `${id}: consents and building only`);
      assert.equal(B.orderM, 0); assert.ok(!B.arrive);
      if (n) assert.ok(n.sizing.bridge.availMonth >= B.availMonth + EQUIPMENT_BASE[id].procM);
      if (k && n && id !== 'fuelCell') assert.equal(k.sizing.bridge.availMonth, n.sizing.bridge.availMonth, 'a kind not ticked keeps its delivery');
      assert.ok(a.flags.some((f) => f.id === 'equipment-instant' && f.severity === 'info') && !(n && n.flags.some((f) => f.id === 'equipment-instant')));
    }
    assert.deepEqual(one.inputs.settings.instantEquipment, ['fuelCells'], 'an unknown kind is dropped');
    // An engineer's own delivery time gives way to the tick, and comes back without it.
    const own = study(ch, (i) => { i.equipment = { gasRecipHs: { procM: 50 } }; i.settings.instantEquipment = ['engines']; });
    applyEquipment(normalizeInputs(own)); assert.equal(TECH.gasRecipHs.p.procM, 0);
    own.settings.instantEquipment = []; applyEquipment(normalizeInputs(own)); assert.equal(TECH.gasRecipHs.p.procM, 50);
    applyEquipment(normalizeInputs(study({}))); assert.equal(TECH.gasRecipHs.p.procM, EQUIPMENT_BASE.gasRecipHs.procM);
    // Words.
    assert.equal(instantText(base.inputs), '');
    assert.match(instantText(all.inputs), /takes all equipment as available at once/);
    assert.match(instantText(one.inputs), /takes fuel cells as available at once/);
    const text = (r) => pdfPageTexts(buildReport(toTransferable(r), { created: new Date('2026-12-28T12:00:00Z') }).bytes).join(' ').replace(/\s+/g, ' ');
    assert.match(text(all), /What-if run\./); assert.ok(!/What-if run\./.test(text(base)));
    return `engines ready in month ${first(all, 'gasRecipHs').sizing.bridge.availMonth}, leader ${base.options.find((o) => o.rank === 1).name} → ${all.options.find((o) => o.rank === 1).name}`;
  });

  await test('253. The Settings window has a tick for all equipment and one for each kind; the order-size rows hold a price only; studies saved before open', async () => {
    const B = await getViewBundle();
    const html = B.renderInstant(normalizeInputs(study({}, (i) => { i.settings.instantEquipment = ['engines']; })));
    for (const [id, name] of INSTANT_KINDS) assert.ok(html.includes(`id="gs-instant-${id}"`) && html.includes(name), name);
    const box = (id) => (html.match(new RegExp(`<input[^>]*id="gs-instant-${id}"[^>]*>`)) || [''])[0];
    assert.ok(/checked/.test(box('engines')) && !/checked/.test(box('turbines')) && !/checked/.test(box('all')));
    assert.match(B.renderInstant(normalizeInputs(study({}, (i) => { i.settings.instantEquipment = ALL; }))).match(/<input[^>]*id="gs-instant-all"[^>]*>/)[0], /checked/);
    const old = study({}); delete old.settings.instantEquipment; old.economics.orderSizes = [[100, 1, 0], [300, 0.9, 5]];
    const N = normalizeInputs(old);
    assert.deepEqual(N.economics.orderSizes, [[100, 1], [300, 0.9]]); assert.deepEqual(N.settings.instantEquipment, []);
    return `${INSTANT_KINDS.length} kinds`;
  });
}
