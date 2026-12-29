// The 15 engineer's cases of the campus studies of 22 December 2026 (five countries, 100, 300 and 800 MW of IT), so that a
// change to the engine can be compared case by case. Usage, from app/:
//   node ../verification/decisions-2026-12-28/cases.mjs <out.json> [src dir] [json of extra inputs, path: value] [case …]
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const [outFile, src = 'src', extra = '{}', ...only] = process.argv.slice(2);
const E = await import(pathToFileURL(path.resolve(src, 'engine/index.js')).href);
const START = '2027-03';
//           place, pin, month of the full grid, yearly PUE
const C = { PT: ['Sines', 37.96, -8.80, 48, 1.22], ES: ['Aragon', 41.77, -0.83, 48, 1.22], FR: ['Fouju', 48.58, 2.78, 36, 1.2], GB: ['Elsham', 53.61, -0.43, 72, 1.2], DE: ['Wustermark', 52.56, 12.95, 84, 1.2] };
//           buildings, MW each, site ha, grid now
const S = { 100: [2, 50, 20, 20], 300: [3, 100, 50, 30], 800: [8, 100, 130, 0] };
const put = (o, p, v) => { const k = p.split('.'); let x = o; while (k.length > 1) { const a = k.shift(); x = x[a] = x[a] && typeof x[a] === 'object' ? x[a] : {}; } x[k[0]] = v; };
export function inputsOf(c, mw, more = {}) {
  const [, lat, lon, gm, pue] = C[c], [nb, bmw, ha, now] = S[mw];
  const i = E.buildDefaultInputs({ analysisStart: START });
  const set = {
    'project.analysisStart': START, 'project.name': `${c} ${mw}`, 'project.country': c, 'project.lat': lat, 'project.lon': lon, 'site.areaHa': ha, 'load.itMW': mw,
    'load.phases': Array.from({ length: nb }, (_, k) => ({ date: E.addMonths(START, 24 + 6 * k), itMW: bmw })),
    'load.shape': 'aiTraining', 'load.workload': 'ai-training', 'load.pueAnnual': pue, 'load.pueMax': 1.35, 'load.densityKWm2': 3,
    'grid.fullMW': 1.35 * mw, 'grid.nowMW': now, 'grid.fullDate': E.addMonths(START, gm), 'utilities.gasAvailable': 'Yes', 'utilities.gasDateMonths': 24, 'utilities.ppaInclude': true,
    'settings.siteLayoutWorkLimit': 1, ...more,
  };
  for (const [p, v] of Object.entries(set)) put(i, p, v);
  return i;
}
const out = {};
for (const c of Object.keys(C)) for (const mw of [100, 300, 800]) {
  const id = `${c}${mw}`;
  if (only.length && !only.includes(id)) continue;
  const t = Date.now();
  try {
    const run = E.runModel(inputsOf(c, mw, JSON.parse(extra)));
    const r = run.options.slice().sort((a, b) => a.rank - b.rank);
    out[id] = r.slice(0, 5).map((o) => ({ name: o.name, lcoe: o.eco.lcoe, capex: o.eco.capex / 1e6, g: o.carbon.locationG, avg: o.ttp.avgLate, max: o.ttp.maxLate, tier: o.deliv.tier, score: o.score, powered: o.ttp.powered, of: o.ttp.buildings, starts: o.sizing.energise.starts }));
    const L = out[id][0];
    console.log(id, `${((Date.now() - t) / 1000).toFixed(0)}s`, L.lcoe.toFixed(1), `late ${L.avg.toFixed(1)}/${L.max}`, `${L.powered} of ${L.of}`, `tier ${L.tier}`, `${L.g.toFixed(0)} g`, `${L.capex.toFixed(0)} m`, L.name, JSON.stringify(L.starts));
  } catch (e) { out[id] = { error: String(e.stack) }; console.log(id, 'ERROR', e.stack.split('\n').slice(0, 3).join(' ')); }
}
fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
