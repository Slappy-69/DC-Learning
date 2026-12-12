// T1 through both methods on the same inputs (the app's defaults): the menu alone and the sizing search at 2,000.
// Writes the JSON that make-report.mjs turns into COMPARISON-T1.md (verification/sizing-search-44/).
// Usage, from energy-strategy-tool/: node verification/sizing-search-44/scripts/compare-t1.mjs "$PWD/app" verification/sizing-search-44/compare-t1.json
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const app = process.argv[2];
const mod = (p) => pathToFileURL(resolve(app, p)).href;
const out = process.argv[3];
delete process.env.ESTOOL_LEGACY_SIZING;
const { referenceT1 } = await import(mod('src/engine/defaults.js'));
const { runModel, ENGINE_VERSION } = await import(mod('src/engine/run.js'));
const { bessOf } = await import(mod('src/engine/sizeparts.js'));
const go = (method) => { const I = referenceT1(); I.settings.sizingMethod = method; I.settings.searchCount = 2000; const t0 = Date.now(); const r = runModel(I); return { r, s: (Date.now() - t0) / 1000, inputs: I }; };
const A = go('menu'), B = go('search');
const ranked = (r) => r.options.slice().sort((a, b) => a.rank - b.rank);
const RA = ranked(A.r), RB = ranked(B.r);
const byIdA = new Map(A.r.options.map((o) => [o.id, o]));
const byIdB = new Map(B.r.options.map((o) => [o.id, o]));
const row = (o) => ({ rank: o.rank, id: o.id, name: o.name, score: +o.score.toFixed(2), lcoe: +o.eco.lcoe.toFixed(2), capexM: +(o.eco.capex / 1e6).toFixed(1), carbon: +o.carbon.locationG.toFixed(1), group: o.groupRank, search: o.search ? { fromId: o.search.fromId, fromRankMenu: byIdA.get(o.search.fromId) ? byIdA.get(o.search.fromId).rank : null, fromRankNow: byIdB.get(o.search.fromId) ? byIdB.get(o.search.fromId).rank : null, place: o.search.place, tried: o.search.tried, changes: o.search.changes } : null });
const found = RB.filter((o) => o.search);
// Menu options: rank moves between the runs, and their figures.
let moved = 0, maxDown = 0, up = 0, figDiff = 0;
for (const o of A.r.options) {
  const q = byIdB.get(o.id);
  if (q.rank !== o.rank) moved++;
  if (q.rank < o.rank) up++;
  maxDown = Math.max(maxDown, q.rank - o.rank);
  if (Math.abs(q.eco.lcoe - o.eco.lcoe) > 1e-9 || Math.abs(q.eco.npvCost - o.eco.npvCost) > 1e-6 || Math.abs(q.carbon.locationG - o.carbon.locationG) > 1e-9 || q.ttp.metric !== o.ttp.metric || q.deliv.score !== o.deliv.score || q.flags.length !== o.flags.length) figDiff++;
}
// Each menu option's rank move equals the number of found options ranked above it (nothing else moves it).
let explained = 0;
const foundRanks = found.map((o) => o.rank).sort((a, b) => a - b);
for (const o of A.r.options) {
  const q = byIdB.get(o.id);
  const above = foundRanks.filter((r) => r < q.rank).length;
  if (q.rank - o.rank === above) explained++;
}
// What changed, by kind and direction.
const kinds = {}, dirs = { batterySmaller: 0, batteryLarger: 0, batteryAt1h5: 0, solarSmaller: 0, solarLarger: 0, ppaLower: 0, ppaHigher: 0, wind: 0 };
for (const o of found) {
  for (const c of o.search.changes) kinds[c.what] = (kinds[c.what] || 0) + 1;
  const from = byIdA.get(o.search.fromId);
  const b0 = from.sizing.bess || {}, b1 = o.sizing.bess || {};
  if (bessOf(o.v.C12) && bessOf(from.v.C12)) {
    if ((b1.mwh || 0) < (b0.mwh || 0) - 1e-9) dirs.batterySmaller++; else if ((b1.mwh || 0) > (b0.mwh || 0) + 1e-9) dirs.batteryLarger++;
    if (o.v.C12 === '1h5') dirs.batteryAt1h5++;
  }
  if ((o.sizing.solarMWp || 0) < (from.sizing.solarMWp || 0) - 1e-9) dirs.solarSmaller++; else if ((o.sizing.solarMWp || 0) > (from.sizing.solarMWp || 0) + 1e-9) dirs.solarLarger++;
  if (Number(o.v.C14) < Number(from.v.C14)) dirs.ppaLower++; else if (Number(o.v.C14) > Number(from.v.C14)) dirs.ppaHigher++;
  if ((o.sizing.windTurbines || 0) !== (from.sizing.windTurbines || 0)) dirs.wind++;
}
// Places above the menu option each started from, both ranks in the search run.
const gains = found.map((o) => byIdB.get(o.search.fromId).rank - o.rank).sort((a, b) => a - b);
// Options found with the same figures as another option (two routes to one plant).
const sig = (o) => `${o.eco.lcoe.toFixed(6)}|${o.carbon.locationG.toFixed(6)}|${o.ttp.metric}|${o.deliv.score}`;
const bySig = new Map();
for (const o of B.r.options) { const k = sig(o); bySig.set(k, (bySig.get(k) || 0) + 1); }
const foundSameFigures = found.filter((o) => bySig.get(sig(o)) > 1).length;
const menuSigs = new Map();
for (const o of A.r.options) { const k = sig(o); menuSigs.set(k, (menuSigs.get(k) || 0) + 1); }
const foundSameAsMenu = found.filter((o) => menuSigs.has(sig(o))).length;
const menuSameFigures = A.r.options.filter((o) => menuSigs.get(sig(o)) > 1).length;
const idsA20 = new Set(RA.slice(0, 20).map((o) => o.id));
const res = {
  engine: ENGINE_VERSION, date: new Date().toISOString(),
  menu: { options: A.r.options.length, s: A.s, leader: row(RA[0]) },
  search: { options: B.r.options.length, s: B.s, summary: { ...B.r.search, perMixResults: undefined }, leader: row(RB[0]), cacheEnd: B.r.log.filter((e) => e.stage === 'sizing-search' && e.event === 'end').map((e) => e.detail)[0] },
  topA: RA.slice(0, 20).map(row), topB: RB.slice(0, 20).map(row),
  top20Kept: RB.slice(0, 20).filter((o) => idsA20.has(o.id)).length, foundTop20: RB.slice(0, 20).filter((o) => o.search).length,
  found: found.map(row), kinds, dirs, gainMax: gains[gains.length - 1], gainMin: gains[0], gainMedian: gains[Math.floor(gains.length / 2)],
  menuMoved: moved, menuUp: up, menuMaxDown: maxDown, menuFigureDiffs: figDiff, menuMovesExplained: explained, foundSameFigures, foundSameAsMenu, menuSameFigures,
  mixesWithFound: new Set(found.map((o) => o.search.fromId)).size,
  ranges: { menu: A.r.scoring.ranges, search: B.r.scoring.ranges },
  flag: B.r.runFlags.find((f) => f.id === 'gen-search').message,
  // The search stage's own time, from the run log (the runs share one process, so the second run reuses caches of the first).
  searchStageS: (() => { const ev = B.r.log.filter((e) => e.stage === 'sizing-search'); const a = ev.find((e) => e.event === 'start'), b = ev.find((e) => e.event === 'end'); return a && b ? (b.t_ms - a.t_ms) / 1000 : null; })(),
  firstMixes: B.r.search.perMixResults.slice(0, 10).map((r) => ({ startId: r.startId, startRank: byIdA.get(r.startId).rank, startName: byIdA.get(r.startId).name, evals: r.evals, tried: r.tried, bestIsStart: r.best[0] === r.startId, found: found.filter((o) => o.search.fromId === r.startId).length })),
};
writeFileSync(out, JSON.stringify(res, null, 1));
console.log(`menu ${res.menu.options} in ${A.s} s; search ${res.search.options} in ${B.s} s; found ${found.length}; moves explained ${explained}/${A.r.options.length}; figure diffs ${figDiff}`);
