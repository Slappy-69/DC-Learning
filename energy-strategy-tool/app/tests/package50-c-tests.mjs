// 220 to 239. Work package 50, builder C (2026-12-23): the words, the PDF and the screens put right after the campus studies
// (findings A-xx and B-xx of 2026-12-22). Presentation only, except where a text of the engine is named.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { referenceT1 } from '../src/engine/defaults.js';
import { runModel } from '../src/engine/run.js';
import { recommendations, bridgeDates } from '../src/engine/recommend.js';
import { nearestFlips } from '../src/engine/breakeven.js';
import { plantLeftOut } from '../src/engine/plants.js';
import { buildReport, screenedText } from '../src/report/report.js';
import { waitReference, refName } from '../src/report/facts.js';
import { flagHeadline } from '../src/report/plain.js';
import { pdfPageTexts, toWinAnsi } from '../src/report/pdf.js';
import { planSpecOf, planKeyOf, plantNeedMW } from '../src/components/site/sitePlan.js';
import { getViewBundle } from './view-bundle.mjs';

const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const created = new Date('2026-12-23T12:00:00Z');
const pdfText = (run, view = {}) => pdfPageTexts(buildReport(run, { created, ...view }).bytes).join(' ').replace(/\s+/g, ' ');

// T1 with the realism rebuild on, a small sample, and what a test changes.
function t1(START, mod = null, cap = 120) {
  const i = referenceT1({ analysisStart: START });
  i.settings.realism = true;
  i.settings.generationCap = cap;
  for (const k of ['C3', 'C4', 'C5']) delete i.choices[k];
  if (mod) mod(i);
  return i;
}

export async function package50cTests(test, ctxRuns) {
  const START = ctxRuns.START;
  const cache = new Map();
  const get = (name, mod) => { if (!cache.has(name)) cache.set(name, runModel(t1(START, mod))); return cache.get(name); };
  const ai = () => get('ai', (i) => { i.load.shape = 'aiTraining'; i.load.workload = 'aiTraining'; });

  await test('220. Work package 50, C (finding B-10): the PDF compares the leader with an option that really waits for the grid: no plant of its own supplies the campus before the full connection; an option with no bridging plant whose own firm plant starts buildings earlier is not called one that waits', () => {
    const r = get('ample', (i) => { i.grid.fullMW = 200; }); // a grid that carries the campus once it is complete
    const ranked = r.options.slice().sort((a, b) => a.rank - b.rank);
    const ref = waitReference(r, ranked), full = r.shortfall.fullGridMonth;
    const early = (o) => !!(o.sizing.prime && o.sizing.prime.mw > 0 && o.sizing.prime.availMonth < full);
    assert.ok(ref && ref.waits && ref.o.v.C1 === 'wait' && !early(ref.o), 'the reference has plant of its own before the grid');
    // The old rule took the first option with C1 = wait. An option whose engines run before the grid does not wait.
    const fake = { ...ref.o, id: 'fake', rank: 0, sizing: { ...ref.o.sizing, prime: { role: 'prime', tech: 'gasRecipHs', mw: 60, units: 20, unitMW: 3, availMonth: full - 12, fuelMonth: 0 } } };
    assert.equal(waitReference(r, [fake, ...ranked]).o.id, ref.o.id, 'an option that does not wait was taken');
    const only = waitReference({ ...r, options: [fake] }, [fake]);
    assert.ok(!only.waits && refName(only) === 'the best option with no bridging plant', 'with none that waits, the words say so');
    const all = pdfText(r);
    if (ref.o !== ranked[0]) assert.ok(all.includes(toWinAnsi(`the best option that waits for the grid (#${ref.o.rank}:`)), 'the reference named on page 1');
    assert.ok(!all.includes('which waits for the grid) has'), 'the old words');
    return `reference #${ref.o.rank} (${ref.o.name}); full grid in month ${full}`;
  });

  await test('221. Work package 50, C (findings B-11, A-16): the run note, the assumed-default flag and the PDF give the average IT utilisation the load shape uses (90 % for AI training), not the 80 % of the flat and daily shapes', () => {
    const r = ai(), L = r.options.find((o) => o.rank === 1);
    const y = L.dispatch.years[L.dispatch.years.length - 1];
    const note = r.runFlags.find((f) => f.id === 'load-util').message;
    assert.match(note, /energy: 90 % of installed IT on average \(AI training load shape\)/);
    const ids = L.flags.filter((f) => f.assumed && /tilisation/.test(f.message)).map((f) => f.path);
    assert.deepEqual(ids, ['load.aiTrainUtil'], `assumed: ${ids.join(', ')}`);
    assert.match(L.flags.find((f) => f.path === 'load.aiTrainUtil').message, /0\.9/);
    assert.ok(pdfText(r).includes('AI training shape, 90 % average utilisation'), 'PDF');
    const d = get('daily'), nd = d.runFlags.find((f) => f.id === 'load-util').message;
    assert.match(nd, /energy: 80 % .*daily fluctuation/);
    assert.deepEqual(d.options.find((o) => o.rank === 1).flags.filter((f) => f.assumed && /tilisation/.test(f.message)).map((f) => f.path), ['load.utilisation']);
    assert.ok(y.demandMWh > 0);
    return `"${note}"`;
  });

  await test('222. Work package 50, C (finding B-14): PDF sentences agree: the bridge recommendation uses the option\'s own dates, each consent its own months, the screened count adds up, a two-plant flag reads as a sentence, and COMAH is named in Great Britain only', () => {
    const r = ai(), rec = recommendations(r), L = r.options.find((o) => o.rank === 1);
    const out = [];
    const bd = bridgeDates(L), b = rec.items.find((x) => x.id === 'bridge');
    if (bd && b && /Secure the bridging plant/.test(b.text)) {
      assert.ok(b.text.includes(`for ${bd.until - bd.from} months until the grid`), b.text);
      out.push(`bridge ${bd.until - bd.from} months from month ${bd.from}`);
    }
    const p = rec.items.find((x) => x.id === 'permits');
    if (p) assert.ok(!/The tool allows \d+ months? for a significant permit/.test(p.text), p.text);
    // The count.
    const g = { totalCombinations: 1112 }, O = (n) => ({ length: n });
    assert.equal(screenedText({ options: O(1658), generation: g, search: { added: 546 } }), 'It screened 1,658 strategies: all 1,112 possible combinations of the technology choices, and 546 further sizes found by the sizing search;');
    assert.equal(screenedText({ options: O(400), generation: { totalCombinations: 17344 } }), 'It screened 400 strategies: 400 of the 17,344 possible combinations of the technology choices;');
    assert.ok(!/\d of [\d,]+ possible strategies/.test(pdfText(r)));
    // The two-plant flag.
    const f = { id: 'permit-mcp', message: 'Individual combustion units of 3.9 MWth (Rented temporary generation (gas)), 6.6 MWth (HVO standby gensets) are within 1–50 MWth (medium combustion plant rules). Screening flag.' };
    assert.equal(flagHeadline(f, START), 'Medium combustion plant rules apply to the rented temporary generation (gas) (3.9 MWth per unit) and the HVO standby gensets (6.6 MWth per unit)');
    const one = { id: 'permit-mcp', message: 'Individual combustion units of 6.6 MWth (HVO standby gensets) are within 1–50 MWth (medium combustion plant rules).' };
    assert.equal(flagHeadline(one, START), 'Medium combustion plant rules apply to the HVO standby gensets (6.6 MWth per unit)');
    // COMAH.
    const sev = { id: 'permit-seveso-fuel', severity: 'minor', category: 'Permitting', message: 'Hazardous substance storage above threshold: 4,246 t diesel/HVO ≥ 2,500 t.' };
    const at = (c) => { const o = { ...L, flags: [...L.flags.filter((x) => x.id !== sev.id), sev] }; return recommendations({ ...r, meta: { ...r.meta, country: c }, country: c, options: [o] }).items.find((x) => x.id === 'fuel').text; };
    assert.ok(/\(COMAH\)/.test(at('GB')) && !/COMAH/.test(at('DE')) && /\(Seveso\)/.test(at('DE')));
    assert.ok(!/COMAH/.test(flagHeadline(sev, START)));
    return out.concat('count, two-plant flag and COMAH checked').join('; ');
  });

  await test('223. Work package 50, C (findings B-17, B-18, B-21, A-19): the PPA settlement is given once; a plant nobody ticked is "not ticked"; an unknown workload word gives a run note; the gas price flag names the outlook its figures come from', () => {
    const r = ai();
    const both = r.options.find((o) => o.flags.some((f) => f.id === 'ppa-import-limited') && o.flags.some((f) => f.id === 'ppa-above-load'));
    let said = 'no option with both PPA flags in this sample';
    if (both) {
      const t = both.flags.filter((f) => f.id.startsWith('ppa-')).map((f) => f.message).join(' ');
      const m = t.match(/a net (?:cost|income) of €/g) || [];
      assert.equal(m.length, 1, `the settlement is given ${m.length} times`);
      said = 'settlement given once';
    }
    const ev = src('engine/evaluate.js');
    assert.ok(ev.includes('Its settlement is part of the one total given') || !/ppa-above-load[\s\S]{0,900}\$\{hedgeTxt\}`/.test(ev));
    assert.equal(plantLeftOut({ id: 'x' }, { plants: { ticked: [] } }), 'not ticked, so not in the analysis');
    assert.equal(plantLeftOut({ id: 'x' }, { plants: { edits: { x: { include: false } } } }), 'left out by the engineer');
    const w = r.runFlags.find((f) => f.id === 'load-workload-unknown');
    assert.ok(w && w.severity === 'minor' && /"aiTraining" is not known/.test(w.message));
    assert.ok(!get('daily').runFlags.some((f) => f.id === 'load-workload-unknown'));
    // The suite runs with the earlier prices, whose path is the April outlook; the current path is the October one.
    const cr = src('engine/countryrules.js');
    assert.match(cr, /GAS_PATH_SOURCE = LEGACY_PRICES \? 'World Bank outlook April 2026, then TYNDP 2026' : 'World Bank outlook October 2026, then TYNDP 2026'/);
    assert.ok(!/World Bank outlook April 2026/.test(ev), 'the outlook written into the flag');
    return said;
  });

  await test('224. Work package 50, C (finding B-19): a breakeven that comes with any change from today says so, never "× 1", and names a grid connection with no margin as the cause', async () => {
    const row = { id: 'pue', label: 'PUE (overhead above 1)', low: 0.8, high: 1.2, base: 1, cells: [{ competitorId: 'c', flips: { down: null, up: { from: 1, to: 1.006, at: 1.003, atOnce: true, text: "any rise from today's × 1", leaderAheadBefore: true } } }] };
    const be = { rows: [row], competitors: [{ id: 'c', rank: 16 }], gridNoMargin: true };
    assert.equal(nearestFlips(be, 1)[0].text, '#16 would lead if PUE rose at all (the grid connection equals the design load, with no margin)');
    assert.equal(nearestFlips({ ...be, gridNoMargin: false }, 1)[0].text, '#16 would lead if PUE rose at all');
    const s = src('engine/breakeven.js');
    assert.match(s, /const atOnce = !whole && a === b0;/);
  });

  await test('225. Work package 50, C (finding B-21): the first run does not say "Leader unchanged"; Run details closes after a run and its line says how many notes to check; a campus not laid out option by option does not read "0 fit"', async () => {
    const B = await getViewBundle();
    const r = ai();
    const app = src('App.jsx');
    assert.match(app, /!prev \? `Options ready\. Leader:/);
    assert.ok(!/newNotes/.test(app));
    const none = { ...r, options: r.options.map((o) => ({ ...o, siteFit: { status: 'Not laid out', skipped: true } })) };
    const html = B.renderSummary(none, true);
    assert.ok(/not checked option by option/.test(html) && !/<strong>0<\/strong> fit/.test(html));
  });

  await test('226. Work package 50, C (finding B-13): the Site page sizes its own plant from the maximum PUE entered, not 1.5; after a simulation it says plainly that the plant is not the leader\'s, with one press to use the leader\'s; an owned bridging plant is not called rented', async () => {
    const i = t1(START); i.load.itMW = 300; i.load.phases = null; i.load.pueMax = 1.35; i.load.ancillaryFrac = 0; i.grid.fullMW = 300;
    const spec = planSpecOf(i);
    assert.equal(spec.peakFactor, 1.35);
    assert.ok(Math.abs(plantNeedMW({ ...spec, itMW: 300, gridMW: 300 }) - 105) < 1e-9, 'IT 300 MW x 1.35 less 300 MW of grid is 105 MW');
    assert.notEqual(planKeyOf(i), planKeyOf({ ...i, load: { ...i.load, pueMax: 1.4 } }), 'another PUE does not put the plan out of date');
    const B = await getViewBundle(), r = ai(), L = r.options.find((o) => o.rank === 1);
    const own = B.renderSite(r, r.inputs), picked = B.renderSite(r, r.inputs, L.id), none = B.renderSite(null, r.inputs);
    assert.ok(/This is the design’s own plant, not the leader’s\./.test(own) && /id="spl-use-leader"/.test(own));
    assert.ok(new RegExp(`This is the plant of #1 of the last simulation`).test(picked) && !/spl-use-leader/.test(picked));
    assert.ok(!/spl-whose/.test(none), 'said with no simulation');
    assert.match(src('components/site/SitePlanPanel.jsx'), /'bridging plant, owned'/);
    return `peak factor ${spec.peakFactor}; own plant 105 MW, not 150 MW`;
  });
}
