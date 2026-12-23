// 94 onwards (numbers 88 to 93 are taken by the building-block tests of feature/site-building-calc). Visual rework,
// work package 40, from the Sonnet review of 2026-12-09 (finding N-8): the cards' "supply in the last month of the
// timeline" is re-derived in view code (components/optionParts.js, fullBuildSupply), so it is checked against the
// engine's own timeline (o.ttp.supplyByMonth) for every option of T1, T3 and an Eemshaven run with existing plant
// offered for takeover. The suite pins the engine before the realism rebuild (tests/test-env.mjs), so the runs here
// switch it on, as the app does.

import assert from 'node:assert/strict';
import { referenceT1 } from '../src/engine/defaults.js';
import { runModel } from '../src/engine/run.js';
import { fullBuildSupply } from '../src/components/optionParts.js';
import { eemSmall } from './plants-tests.mjs';
import { buildReport } from '../src/report/report.js';
import { inspectOption } from '../src/engine/inspect.js';
import { tightestMonth } from '../src/components/phasing.js';
import { addMonths } from '../src/engine/dates.js';
import { pdfPageTexts } from '../src/report/pdf.js';

function realism(i, cap) { i.settings.realism = true; if (cap) i.settings.generationCap = cap; return i; }

export async function visualReworkTests(test, ctxRuns) {
  const START = ctxRuns.START;
  await test('94. Visual rework, package 40 (Sonnet review N-8): every card\'s firm supply in the last month of the timeline equals the engine\'s timeline, for every option of T1, of T3 and of an Eemshaven run with plant offered for takeover', async () => {
    const t3 = referenceT1({ analysisStart: START });
    t3.grid.fullMW = 80; // a binding grid, as T3
    const cases = [['T1', runModel(realism(referenceT1({ analysisStart: START })))], ['T3-like (80 MW grid)', runModel(realism(t3, 1000))], ['Eemshaven, existing plant', runModel(realism(eemSmall({ cap: 600 })))]];
    const out = [];
    for (const [name, run] of cases) {
      const n = run.ctx.nMonthsTimeline;
      let checked = 0, takeover = 0;
      const bad = [];
      for (const o of run.options) {
        if (o.light) continue;
        const f = fullBuildSupply(o, run);
        if (!f || !o.ttp || !o.ttp.supplyByMonth) continue;
        const firm = f.supply.filter((x) => x.firm).reduce((a, x) => a + x.mw, 0);
        const eng = o.ttp.supplyByMonth[n - 1];
        checked++;
        if (/taken over/.test(o.name)) takeover++;
        if (Math.abs(firm - eng) > 1e-6) bad.push(`#${o.rank} ${o.name.slice(0, 70)}: card ${firm.toFixed(2)} MW, timeline ${eng.toFixed(2)} MW`);
      }
      assert.ok(checked > 0, `${name}: no option compared`);
      assert.equal(bad.length, 0, `${name}: ${bad.length} mismatches, e.g. ${bad.slice(0, 3).join('; ')}`);
      out.push(`${name}: ${checked} options, ${takeover} with a connection taken over, 0 mismatches`);
    }
    assert.ok(/[1-9]\d* with a connection taken over/.test(out[2]), `the Eemshaven run has no takeover option: ${out[2]}`);
    return out.join('; ');
  });

  await test('95. Visual rework, package 40 (item 12): the PDF report uses the screens\' technology colours (grid blue, PPA green, gas orange; the old grey-blue grid and pale-green PPA gone), draws the status marks as shapes with the word kept (a tick stroked in the status green; no control character in the text), and has the leader\'s phasing figure with the tightest month the Dispatch tab\'s rule gives', async () => {
    // Since work package 50 a PPA loss counts and a blank price is no lower than the market pays, so no PPA leads T1; a cheap
    // quote is entered here so that the leader's figures hold one.
    const inp95 = realism(referenceT1({ analysisStart: START }), 400); inp95.utilities.ppaPrice = 25;
    const run = runModel(inp95);
    const rep = buildReport(run, { created: new Date('2026-12-09T12:00:00Z') });
    const raw = Buffer.from(rep.bytes).toString('latin1');
    const has = (c) => raw.includes(`${c} rg`);
    assert.ok(has('0.17 0.47 0.84'), 'no grid blue fill');
    assert.ok(has('0 0.51 0'), 'no PPA green fill');
    assert.ok(has('0.92 0.41 0.2'), 'no gas orange fill');
    assert.ok(!has('0.4 0.45 0.55'), 'the old grey-blue grid fill is still used');
    assert.ok(!has('0.36 0.62 0.42'), 'the old pale-green PPA fill is still used');
    const texts = pdfPageTexts(rep.bytes).join('\n');
    assert.ok(!/\u0001/.test(texts), 'a mark prefix reached the text');
    assert.ok(/The leading option month by month\./.test(texts) && /The leader's firm supply against the design load, month by month/.test(texts), 'no phasing figure');
    assert.ok(/Tightest month|Largest gap/.test(texts), 'the phasing figure has no tightest month');
    // Haiku check H5: the marks are drawn (a tick is a stroked path in the "ok" green: "0.12 0.42 0.23 RG"), and the
    // figure's tightest month is the one the Dispatch tab's rule gives for the leader's timeline.
    assert.ok(raw.includes('0.12 0.42 0.23 RG'), 'no tick drawn in the status green');
    const lead = run.options.slice().sort((a, b) => a.rank - b.rank)[0];
    const t = tightestMonth(inspectOption(run.inputs, lead.v).timeline);
    const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const ym = addMonths(run.inputs.project.analysisStart, t.m).split('-').map(Number);
    const want = `${t.spare >= 0 ? 'Tightest month' : 'Largest gap'}: ${MON[ym[1] - 1]} ${ym[0]}`;
    assert.ok(texts.includes(want), `the figure does not call out "${want}"`);
    const fig = (texts.match(/Figure (\d+)\. The leader's firm supply/) || [])[1];
    return `${rep.pages || '?'} pages; grid blue, PPA green and gas orange fills present, the old grid and PPA fills gone; marks drawn, no control character in the text; the phasing figure is figure ${fig}, calling out "${want}".`;
  });
}
