// 254 to 256. Owner, 2026-12-29 (OPEN-QUESTIONS 412): the value of a month of delay by type of customer, and the tenant's
// contract date in place of the fixed 24-month line.

import assert from 'node:assert/strict';
import { referenceT1, normalizeInputs, getRegistry } from '../src/engine/defaults.js';
import { runModel, toTransferable } from '../src/engine/run.js';
import { scoreOptions, delayValueOf, delayValueFrom, delayText, longStopOf, lateLineOf, lateLineWords } from '../src/engine/scoring.js';
import { sameRankRules } from '../src/engine/detail.js';
import { planCheck } from '../src/engine/plancheck.js';
import { computeKeyOf } from '../src/runState.js';
import { buildReport } from '../src/report/report.js';
import { pdfPageTexts } from '../src/report/pdf.js';
import { getViewBundle } from './view-bundle.mjs';

// T1 with little grid until 2033, so that the options differ in how late they are.
const study = (q = {}) => {
  const i = referenceT1({ analysisStart: '2027-01' });
  i.settings.realism = true; i.settings.generationCap = 300;
  i.grid.fullMW = 200; i.grid.nowMW = 5; i.grid.fullDate = '2033-01'; i.utilities.gasDateMonths = 0;
  Object.assign(i.requirements, q);
  return i;
};
let base = null;
const run = () => (base ||= runModel(study()));
const scored = (q) => {
  const r = run(), i = normalizeInputs({ ...r.inputs, requirements: { ...r.inputs.requirements, ...q } });
  const o = r.options.map((x) => ({ ...x, deliv: { ...x.deliv } }));
  return { o, i, s: scoreOptions(o, i), L: o.find((x) => x.rank === 1) };
};
const plain = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ');

export async function customerTests(test) {
  await test('254. Owner, 2026-12-29: the customer sets what a month of delay is worth: an AI operator the figure of the study, a landlord the rent lost, a typed figure before both; not known, the weights decide; it only re-scores', () => {
    const v = (q) => delayValueOf(normalizeInputs(study(q)));
    assert.equal(v({}), null);
    assert.equal(v({ customer: 'ai' }), 450000);
    assert.equal(v({ customer: 'landlord' }), 130000);
    assert.equal(v({ customer: 'landlord', rentPerKWMonth: 100, lateRentCredit: 1 }), 200000);
    assert.equal(v({ customer: 'ai', delayValuePerMWMonth: 0 }), 0, 'a typed 0 is a figure');
    assert.equal(delayValueFrom(normalizeInputs(study({ customer: 'landlord', delayValuePerMWMonth: 70000 }))).from, 'own');
    for (const p of ['requirements.customer', 'requirements.rentPerKWMonth', 'requirements.lateRentCredit', 'scoring.delayValueAI', 'scoring.delayTop']) assert.equal(getRegistry()[p].basis, 'judgement', p);
    // The same score as the same figure typed in, and no run needed.
    const a = scored({ customer: 'ai' }), b = scored({ delayValuePerMWMonth: 450000 });
    assert.deepEqual(a.o.map((x) => [x.id, x.rank, x.score]), b.o.map((x) => [x.id, x.rank, x.score]));
    assert.equal(a.s.weights.ttp, 0);
    const k = computeKeyOf(study());
    for (const q of [{ customer: 'ai' }, { rentPerKWMonth: 99 }, { lateRentCredit: 2 }]) assert.equal(computeKeyOf(study(q)), k);
    assert.equal(sameRankRules(study(), study({ customer: 'ai' })), false);
    // A dearer month never makes the leader later.
    const lead = [0, 130000, 450000, 2000000].map((x) => scored({ delayValuePerMWMonth: x }).L.ttp.metric);
    for (let j = 1; j < lead.length; j++) assert.ok(lead[j] <= lead[j - 1] + 1e-9, `${lead}`);
    // The cost shown stays as it is.
    for (const x of a.o) assert.equal(x.eco.lcoe, run().options.find((y) => y.id === x.id).eco.lcoe);
    return `average delay of the leader at €0, 130,000, 450,000 and 2,000,000: ${lead.map((x) => x.toFixed(1)).join(', ')} months`;
  });

  await test('255. Owner, 2026-12-29: no fixed 24-month line: without a contract date no option ranks below another for its dates alone, and the points fall steadily; with one, every option past it ranks below those within it, and says why; the scale of a month does not move with the date', () => {
    const free = scored({}), late = (x) => x.sizing.energise.maxLate;
    assert.equal(longStopOf(free.i), Infinity); assert.equal(lateLineOf(free.i), 24);
    assert.ok(free.o.some((x) => late(x) > 24) && free.o.some((x) => late(x) <= 24), 'the case has both kinds');
    assert.ok(free.o.every((x) => x.rankKeys.onTime && !/after its planned date/.test(x.rankNote || '')));
    // Steady: a month costs the same on either side of 24.
    const pts = free.o.map((x) => [x.ttp.metric, x.rawScores.ttp]);
    for (const [m, p] of pts) assert.ok(Math.abs(p - (100 - (100 * m) / 24)) < 1e-6, `${m} months: ${p}`);
    const dates = [...new Set(free.o.map(late))].sort((a, b) => a - b), stop = dates[Math.floor(dates.length / 2)];
    const held = scored({ lateAllowanceM: stop });
    assert.equal(held.s.ranges.ttp.hi, 24);
    const same = (x) => { const k = x.rankKeys; return [k.adequate, k.fullCampus, k.likely, k.resilient, Math.round(k.poweredIT * 100)].join(); };
    const by = held.o.slice().sort((a, b) => a.rank - b.rank);
    let n = 0;
    for (const g of new Set(by.map(same))) {
      const seq = by.filter((x) => same(x) === g).map((x) => late(x) <= stop);
      assert.ok(!seq.some((ok, j) => ok && j > 0 && !seq[j - 1]), 'an option past the date ranks above one within it');
      n += seq.filter((ok) => !ok).length;
    }
    assert.ok(n > 0);
    assert.ok(held.o.some((x) => /past the tenant's long-stop/.test(x.rankNote || '')));
    assert.match(lateLineWords(held.i), /long-stop/); assert.match(lateLineWords(free.i), /more than 24 months/);
    // A study saved before the change: 24 was the default and goes; another figure was typed and stays.
    const old = (m) => { const i = study({ lateAllowanceM: m }); delete i.requirements.customer; return normalizeInputs(i).requirements.lateAllowanceM; };
    assert.deepEqual([old(24), old(12), normalizeInputs(study({ lateAllowanceM: 24 })).requirements.lateAllowanceM], [null, 12, 24]);
    // A date that nothing meets is said out loud.
    const said = (m) => planCheck(run().options, normalizeInputs(study({ lateAllowanceM: m }))).items.find((x) => x.id === 'long-stop');
    const whole = run().options.filter((x) => x.sizing.energise.powered === x.sizing.energise.buildings).map(late), min = Math.min(...whole);
    assert.ok(min > 0 && !said(min) && !said(null));
    assert.match(said(min - 1).text, new RegExp(`No option starts every building within the tenant's long-stop.*${min} month`));
    return `${n} options past a long-stop of ${stop} months; the earliest option is ${min} months late`;
  });

  await test('256. The Requirements page asks who the campus is for, shows the rent for a landlord only and the long-stop as dates; the results and the PDF say what a month of delay counts as', async () => {
    const B = await getViewBundle(), page = (q) => plain(B.renderInputs(normalizeInputs(study(q)), 'requirements'));
    const none = page({}), ll = page({ customer: 'landlord', lateAllowanceM: 6 });
    assert.match(none, /Who the campus is for/); assert.match(none, /Tenant's long-stop/);
    assert.ok(!/Rent, without the power/.test(none) && !/Latest start: building 1/.test(none));
    assert.match(ll, /Rent, without the power/); assert.match(ll, /Latest start: building 1 \d{4}-\d{2}/);
    assert.match(page({ customer: 'ai' }), /€450,000 per MW of IT/);
    assert.equal(delayText(normalizeInputs(study())), '');
    const text = (q) => pdfPageTexts(buildReport(toTransferable(runModel({ ...study(q), settings: { ...study().settings, generationCap: 40 } })), { created: new Date('2026-12-29T12:00:00Z') }).bytes).join(' ').replace(/\s+/g, ' ');
    assert.match(text({ customer: 'ai' }), /Each month of delay counts as .{1,3}450,000 per MW of IT/);
    assert.ok(!/Each month of delay counts/.test(text({})));
    return 'three pages, two reports';
  });
}
