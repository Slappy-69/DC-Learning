// Work package 45 (owner, 2026-12-15): the look of the app. Tests 130 to 139 are this package's (121 to 125 are held by
// other work). The tabs along the top and the calm results are checked in the browser (browser-tests.mjs);
// here: the automatic phasing from the number of buildings (item 5), the supply stages behind the supply diagram and the
// words of the top three (items 2 and 3), and the help text behind each "?" (item 4).

import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { referenceT1, launchStudy, buildDefaultInputs, normalizeInputs, hashInputs, phasingMode, autoPhases, MAX_BUILDINGS, getRegistry } from '../src/engine/index.js';
import { addMonths } from '../src/engine/dates.js';
import { runModel } from '../src/engine/run.js';
import { supplyStages, stageCaption, supplyStory } from '../src/components/supplyStages.js';
import { supplyAt, fullBuildSupply } from '../src/components/optionParts.js';
import { rankWhy, topThree } from '../src/components/rankWhy.js';
import { HELP_TEXT } from '../src/data/help-text.js';
import { helpFor } from '../src/engine/help.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monthName = (start, m) => { const [y, mo] = String(start).split('-').map(Number); const t = y * 12 + (mo - 1) + Math.round(m); return `${MONTHS[((t % 12) + 12) % 12]} ${Math.floor(t / 12)}`; };

export async function lookTests(test, ctxRuns) {
  const START = ctxRuns.START;

  await test('130. Work package 45, item 5: the number of buildings sets the phasing (one phase per building, the IT load shared equally, the first at its date and each next one the gap later) unless the table is edited by hand; the launch study gives the same ten phases and the same input hash as its table did; a study saved with a table keeps it; blank = the single phase at the grid date, flagged as before', () => {
    // The launch study: ten buildings, the first 18 months after the start, then every six months, as its table was.
    const L = launchStudy({ analysisStart: START });
    assert.equal(phasingMode(L.load), 'auto');
    const n = normalizeInputs(L);
    const table = Array.from({ length: 10 }, (_, i) => ({ itMW: 125, date: addMonths(START, 18 + 6 * i) }));
    assert.deepEqual(n.load.phases, table, 'the ten phases');
    const old = JSON.parse(JSON.stringify(L));
    for (const k of ['buildings', 'firstBuildingDate', 'buildingGapMonths', 'phasesByHand']) delete old.load[k];
    old.load.phases = table;
    assert.equal(phasingMode(old.load), 'hand', 'a study saved with a table keeps it');
    assert.equal(hashInputs(normalizeInputs(old)), hashInputs(n), 'the same input hash as the table');
    for (const k of ['buildings', 'firstBuildingDate', 'buildingGapMonths', 'phasesByHand']) assert.ok(!(k in n.load), `${k} is left out of the normalised copy`);
    // 1,500 MW in seven buildings.
    const s = buildDefaultInputs({ analysisStart: START });
    s.load.itMW = 1500; s.load.buildings = 7; s.load.firstBuildingDate = addMonths(START, 24); s.load.buildingGapMonths = 9;
    const p7 = normalizeInputs(s).load.phases;
    assert.equal(p7.length, 7);
    assert.ok(p7.every((p) => Math.abs(p.itMW - 1500 / 7) < 1e-9), 'equal shares');
    assert.deepEqual(p7.map((p) => p.date), Array.from({ length: 7 }, (_, i) => addMonths(START, 24 + 9 * i)), 'first date and gap');
    // Blank first date = the grid full-connection date.
    s.load.firstBuildingDate = null;
    assert.equal(normalizeInputs(s).load.phases[0].date, normalizeInputs(s).grid.fullDate);
    // Ticked by hand: the table is used, whatever the number of buildings; cleared: back to automatic, the table kept.
    s.load.phases = [{ itMW: 1000, date: addMonths(START, 30) }, { itMW: 500, date: addMonths(START, 40) }];
    s.load.phasesByHand = true;
    assert.deepEqual(normalizeInputs(s).load.phases, s.load.phases, 'by hand');
    s.load.phasesByHand = false;
    assert.equal(normalizeInputs(s).load.phases.length, 7, 'automatic again, the table kept in the inputs');
    assert.equal(s.load.phases.length, 2);
    // Ticked with no table falls back to automatic; the count is held to 1..MAX_BUILDINGS.
    const t = buildDefaultInputs({ analysisStart: START });
    t.load.itMW = 100; t.load.phasesByHand = true;
    assert.equal(normalizeInputs(t).load.phases.length, 1);
    t.load.phasesByHand = null; t.load.buildings = 999;
    assert.equal(normalizeInputs(t).load.phases.length, MAX_BUILDINGS);
    t.load.buildings = 0;
    assert.equal(normalizeInputs(t).load.phases.length, 1);
    // Blank: the single phase at the grid full-connection date, flagged "assumed" with the same words as before.
    const d = buildDefaultInputs({ analysisStart: START });
    const nd = normalizeInputs(d);
    assert.deepEqual(nd.load.phases, [{ itMW: nd.load.itMW, date: nd.grid.fullDate }]);
    assert.match(nd.assumedInputs['load.phases'], /^one phase, [\d.]+ MW at the grid full-connection date \d{4}-\d{2}$/);
    d.load.buildings = 3;
    assert.ok(!normalizeInputs(d).assumedInputs['load.phases'], 'a number of buildings entered is not assumed');
    // A blank IT load with automatic phasing is estimated from the site (a table kept for later is not read).
    const e = buildDefaultInputs({ analysisStart: START });
    e.load.phases = [{ itMW: 7, date: addMonths(START, 20) }]; e.load.phasesByHand = false; e.load.buildings = 2;
    const ne = normalizeInputs(e);
    assert.match(ne.assumedInputs['load.itMW'], /estimated from the site area/);
    assert.equal(ne.load.phases.length, 2);
    // T1 keeps its table (by hand).
    assert.equal(phasingMode(referenceT1().load), 'hand');
    // The four new inputs carry default records.
    for (const k of ['load.buildings', 'load.firstBuildingDate', 'load.buildingGapMonths', 'load.phasesByHand']) assert.ok(getRegistry()[k], k);
    assert.equal(autoPhases({ itMW: 90, buildings: 3, buildingGapMonths: 12 }, { fullDate: '2030-01' }).map((p) => p.date).join(' '), '2030-01 2031-01 2032-01');
    return `launch study: 10 × 125 MW from ${table[0].date} every 6 months, same hash; 1,500 MW in 7 buildings = ${(1500 / 7).toFixed(1)} MW each; up to ${MAX_BUILDINGS} buildings`;
  });

  // One T1 run with the realism rules on (as the app), screened small, read by tests 131 and 132.
  const t1 = referenceT1({ analysisStart: START });
  t1.settings.realism = true; t1.settings.screenAllBelow = 0; t1.settings.generationCap = 300; t1.settings.searchCount = 0;
  const run = runModel(t1);
  if (!run.inputs) run.inputs = run.ctx.inputs;

  await test('131. Work package 45, items 2 and 3: the supply diagram\'s stages start at first power and run to the end of the timeline without a gap; each stage holds the supply of its last month as the cards count it; the last stage is the cards\' supply at the end of the timeline; a stage starts only where the set of supplies changes; bridging plant appears while it bridges and not after; every stage has a caption; the top three are three different strategies in rank order with a plain line of what each is', () => {
    const n = run.ctx.nMonthsTimeline;
    let options = 0, stagesSeen = 0, bridged = 0;
    for (const o of run.options.slice(0, 120)) {
      const st = supplyStages(o, run);
      if (!st.length) continue;
      options++;
      stagesSeen += st.length;
      const fp = o.ttp && Number.isFinite(o.ttp.firstPowerM) ? o.ttp.firstPowerM : null;
      if (fp != null) assert.equal(st[0].from, Math.min(fp, n - 1), `${o.id}: starts at first power`);
      assert.equal(st[st.length - 1].to, n - 1, `${o.id}: runs to the end`);
      for (let k = 1; k < st.length; k++) assert.equal(st[k].from, st[k - 1].to + 1, `${o.id}: no gap between stages`);
      for (const s of st) {
        const x = supplyAt(o, run, s.to);
        const firmKeys = x.supply.map((i) => i.key).filter((k) => k !== 'solar' && k !== 'wind').sort();
        const shown = s.supply.map((i) => i.key).filter((k) => !['solar', 'wind', 'battery'].includes(k)).sort();
        assert.deepEqual(shown, firmKeys, `${o.id}: stage ${s.i + 1} firm supply`);
        assert.ok(stageCaption(st, s.i).length > 5, 'a caption');
      }
      const last = fullBuildSupply(o, run);
      assert.deepEqual(st[st.length - 1].supply.map((i) => i.key).filter((k) => k !== 'battery').sort(), last.supply.map((i) => i.key).sort(), `${o.id}: last stage = the cards' supply`);
      for (let k = 1; k < st.length; k++) {
        const sig = (s) => [...s.supply.map((i) => (i.key === 'grid' ? `grid:${Math.round(i.mw)}` : i.key)), ...s.standby.map((i) => `sb:${i.key}`)].sort().join('|');
        assert.notEqual(sig(st[k]), sig(st[k - 1]), `${o.id}: a stage starts where the supplies change`);
      }
      const b = o.sizing.bridge;
      if (o.v.C1 === 'bridge' && b && b.mw > 0 && !['prime', 'split', 'backup', 'gridServices'].includes(o.v.C3) && st.some((s) => s.supply.some((i) => i.key === 'bridge'))) {
        bridged++;
        assert.ok(!st[st.length - 1].supply.some((i) => i.key === 'bridge'), `${o.id}: the bridge is gone at the end`);
      }
      assert.match(supplyStory(o, run, monthName, START), /^From [A-Z][a-z]{2} \d{4}: /);
    }
    assert.ok(options > 50, 'options with a supply');
    // A bridge for certain: the launch study (grid 100 MW now, 750 MW at month 36, buildings from month 18), where rented
    // generation bridges until the full connection and is then removed. It supplies in a stage before the full
    // connection and is gone (returned) after it.
    const b1 = launchStudy({ analysisStart: START });
    b1.settings.realism = true; b1.settings.screenAllBelow = 0; b1.settings.generationCap = 400; b1.settings.searchCount = 0;
    // Work package 50 (2026-12-23): a hired fleet of several hundred MW now takes longer to deliver, and in this study it
    // would come after the grid. This test is about the drawing, so the longer delivery is left out of its inputs.
    b1.requirements.rentalExtraMonths = 0;
    const rb = runModel(b1);
    if (!rb.inputs) rb.inputs = rb.ctx.inputs;
    const ob = rb.options.find((o) => o.v.C2 === 'rented' && o.v.C3 === 'remove' && supplyStages(o, rb).some((s) => s.supply.some((i) => i.key === 'bridge')));
    assert.ok(ob, 'a launch-study option with rented bridging plant that supplies');
    const sb = supplyStages(ob, rb);
    const k = sb.findIndex((s, i) => i > 0 && !s.supply.some((x) => x.key === 'bridge') && sb[i - 1].supply.some((x) => x.key === 'bridge'));
    assert.ok(k > 0, 'a stage where the bridge goes');
    assert.match(stageCaption(sb, k), /rented gas generation is returned/i, stageCaption(sb, k));
    assert.ok(sb[k].supply.find((i) => i.key === 'grid').mw > sb[k - 1].supply.find((i) => i.key === 'grid').mw - 1e-9, 'the grid at least as large once the bridge goes');
    bridged++;
    const top = topThree(run);
    assert.equal(top.length, 3);
    assert.equal(new Set(top.map((c) => c.strategy)).size, 3, 'three strategies');
    const lead = top.filter((c) => !c.step);
    for (let k = 1; k < lead.length; k++) assert.ok(lead[k].o.rank > lead[k - 1].o.rank, 'rank order');
    assert.equal(top[0].o.rank, 1, 'the leader first');
    return `${options} options, ${stagesSeen} stages (${(stagesSeen / options).toFixed(1)} each), ${bridged} with a bridge gone by the end; top three #${top.map((c) => c.o.rank).join(', #')}`;
  });

  await test('132. Work package 45, items 2 and 4: each top card says why it ranks where it does, against the next card for the first and against the first for the others, naming the axis that weighs most in the difference; every input with a "?" has its own text, what it is and how the calculation uses it, with no decision history (dates, OPEN-QUESTIONS, who agreed what)', () => {
    const top = topThree(run);
    const why = top.map((c, i) => rankWhy(c.o, i, top, run));
    assert.match(why[0], /^Ranks #1, with the highest score, [\d.]+ out of 100 under your weights/);
    for (let i = 1; i < why.length; i++) {
      if (top[i].o.rankNote) assert.match(why[i], /below the leading options, because it /);
      else assert.match(why[i], new RegExp(`^Ranks #${top[i].o.rank}(:|,)`));
    }
    const W = { cost: 'cost', carbon: 'carbon', ttp: 'delay against the plan', deliverability: 'buildability' };
    const w = run.scoring ? run.scoring.weights : null;
    if (w && !top[1].o.rankNote) {
      const a = top[0].o, b = top[1].o;
      const k = Object.keys(W).map((x) => [x, w[x] * (a.axisScores[x] - b.axisScores[x])]).sort((p, q) => q[1] - p[1])[0];
      if (k[1] > 0.05) assert.ok(why[1].includes(`mostly on ${W[k[0]]}`), `${why[1]} names ${W[k[0]]}`);
    }
    // The "?" text: every input path on the input pages has its own words.
    const dir = new URL('../src/components/', import.meta.url);
    const files = [...readdirSync(dir).filter((f) => f.endsWith('.jsx')).map((f) => new URL(f, dir)), ...readdirSync(new URL('site/', dir)).filter((f) => f.endsWith('.jsx')).map((f) => new URL(`site/${f}`, dir))];
    const paths = new Set();
    for (const f of files) for (const m of readFileSync(f, 'utf8').matchAll(/path="([^"]+)"/g)) paths.add(m[1]);
    const missing = [...paths].filter((p) => !HELP_TEXT[p]);
    assert.deepEqual(missing, [], 'inputs with no help text');
    const history = Object.entries(HELP_TEXT).filter(([, [a, b]]) => /OPEN-QUESTIONS|work package|walkthrough|\b20\d\d-\d\d\b|owner,? 20\d\d|agreed/i.test(`${a} ${b}`));
    assert.deepEqual(history.map(([k]) => k), [], 'help text with decision history');
    for (const p of paths) {
      const h = helpFor(p);
      assert.ok(h && h.what && h.how, `${p}: what and how`);
      assert.ok(!/OPEN-QUESTIONS|walkthrough/i.test(`${h.what} ${h.how} ${h.dflt}`), `${p}: no history in the panel`);
    }
    return `${paths.size} inputs with a "?", each with its own text; the top three say: ${why.map((x) => `"${x.slice(0, 70)}…"`).join(' / ')}`;
  });
}
