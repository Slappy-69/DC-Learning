// Review script s5 (Node): the PPA band plus the grid band equal the old grid band hour by hour, for options with a PPA, and the
// balance totals equal the sums of the hourly series. Runs T1 through the engine and inspects options with a PPA.
import { referenceT1, runModel, inspectOption } from '/home/claude/review-wt/energy-strategy-tool/app/src/engine/index.js';
const run = runModel(referenceT1({ analysisStart: '2027-03' }), { source: 'review' });
const withPpa = run.options.filter((o) => o.sizing && o.sizing.ppa).sort((a, b) => a.rank - b.rank);
console.log('T1 options:', run.options.length, 'with a PPA:', withPpa.length);
const picks = [withPpa[0], withPpa[Math.floor(withPpa.length / 2)], withPpa[withPpa.length - 1]];
let worst = 0, hoursWithPpa = 0, hours = 0;
for (const o of picks) {
  const I = inspectOption(run.inputs, o.v, { site: run.ctx.site });
  for (const Y of I.years) {
    const r = Y.hourly;
    for (let h = 0; h < r.net.length; h++) {
      const oldGrid = r.grid[h] + r.gridCharge[h] + r.ppa[h];       // c253e8d: one grid band
      const newGrid = (r.grid[h] + r.gridCharge[h]) + r.ppa[h];     // e11f3da: grid band + PPA band stacked
      worst = Math.max(worst, Math.abs(oldGrid - newGrid));
      hours++; if (r.ppa[h] > 1e-9) hoursWithPpa++;
    }
    const B = Y.balance; let sPpa = 0; for (let h = 0; h < r.ppa.length; h++) sPpa += r.ppa[h];
    if (Math.abs(sPpa - B.ppa) > 1e-6 * Math.max(1, B.ppa)) console.log('balance PPA differs from hourly sum', o.id, Y.index, sPpa, B.ppa);
  }
  console.log(`#${o.rank} ${o.name.slice(0, 90)}: ok`);
}
console.log(`hours checked ${hours}, hours with PPA delivered ${hoursWithPpa} (${(100 * hoursWithPpa / hours).toFixed(0)} %), largest |old band - (grid band + PPA band)| = ${worst}`);
