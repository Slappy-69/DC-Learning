// Review script s7 (Node): the cards' "supply in the last month" (components/optionParts.js fullBuildSupply, view code that
// re-applies the engine's supply rules) against the engine's own timeline for EVERY T1 option (o.ttp.supplyByMonth, last month).
// B47 checks this only for the leader. Firm items are those marked firm; solar/wind are not firm.
import { referenceT1, runModel } from '/home/claude/review-wt/energy-strategy-tool/app/src/engine/index.js';
import { fullBuildSupply, sumMW } from '/home/claude/review-wt/energy-strategy-tool/app/src/components/optionParts.js';
const run = runModel(referenceT1({ analysisStart: '2027-03' }), { source: 'review' });
const n = run.ctx.nMonthsTimeline; let bad = 0, takeover = 0, checked = 0; const ex = [];
for (const o of run.options) {
  const f = fullBuildSupply(o, run); if (!f || !o.ttp || !o.ttp.supplyByMonth) continue;
  const firm = f.supply.filter((x) => x.firm).reduce((a, x) => a + x.mw, 0);
  const eng = o.ttp.supplyByMonth[n - 1];
  const tk = /taken over/.test(o.name);
  if (tk) takeover++;
  checked++;
  if (Math.abs(firm - eng) > 1e-6) { bad++; if (ex.length < 8) ex.push(`#${o.rank} ${tk ? '[takeover] ' : ''}card firm ${firm.toFixed(2)} MW vs timeline ${eng.toFixed(2)} MW: ${o.name.slice(0, 80)}`); }
}
console.log(`T1: ${run.options.length} options, ${checked} compared, last timeline month ${n - 1}; takeover options ${takeover}; MISMATCHES ${bad}`);
console.log(ex.join('\n'));
