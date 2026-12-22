// The whole site in three dimensions (owner, 2026-12-15: "build a 3d model of our site default"; draft work package 46:
// "I don't just want blobs together", "It needs to look like something that actually would get built").
//
// What it draws, and where each figure comes from:
//  - The buildings, their yards, roads, parking, fence and campus substations: the building design (designerModel.js),
//    placed where "Buildings on the site" places them (campusOnSite.js).
//  - The power plant: the option shown (its sizing record): how many units, how big, which months.
//  - How each kind of plant is arranged (pitch, aisles, bunds, stacks): real planning drawings, measured or read for
//    docs/research/site-layout-plant-2026-12-follow-up.md (every value with its page and link in ...-measured.csv).
//    ARRANGEMENTS (sceneData.js) lists each one with its drawing.
// Space planning only (OPEN-QUESTIONS 296): nothing here feeds the run, the site fit, the ground-solar land, a cost, a
// score, a rank or the PDF. What finds no room is drawn beside the site and named, never hidden (flag, never enforce).
//
// Pure functions: no page, no three.js. Everything is in the site's layout frame (u, v in metres, z up).
//
// This file decides what stands where and draws the whole site. Its parts: sceneBuilding.js (one building), scenePlant.js
// (each kind of plant), sceneCompounds.js (what an option needs on the ground), sceneRoom.js (finding room for it),
// sceneReport.js (what to say about the drawing), sceneData.js (sources, layers, colours) and sceneKit.js (the pen).

import { TECH } from '../../engine/defaults.js';
import { computeCampus } from '../../engine/building.js';
import { placeCampusOnSite, placeEachOnSite, plannedOnSite, buildableM2 } from './campusOnSite.js';
import { drawBuilding, setPositions } from './sceneBuilding.js';
import { optionCompounds } from './sceneCompounds.js';
import { f0, f1, Pen, placedFrame, plural, shifted } from './sceneKit.js';
import { ENGINE, evenly, RENTED, STRIP_M, substation } from './scenePlant.js';
import { sceneNotes, sceneRows, sceneViews } from './sceneReport.js';
import { MARGIN, PERIM_M, roomFinder } from './sceneRoom.js';
import { hullOf, inRing, rectOf } from './siteGeometry.js';
import { drawPond } from './siteLandscape.js';

// The parts of this file that others read by its name.
export { ARRANGEMENTS, CAR_MAT, LAYERS_3D, MAT } from './sceneData.js';
export { roofGrid, setPositions } from './sceneBuilding.js';
export { engineYard, tankFarm } from './scenePlant.js';
export { optionCompounds };

const centreOf = (r) => [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2];
// The first access point in the site frame, or null.
const accessOf = (site) => (site.points.access && site.points.access[0] ? site.toUV(site.points.access[0].xy) : null);

// ---- Engines beside the halls they serve (owner, 2026-12-15; OPEN-QUESTIONS 324) --------------------------------------

// Which engine stands at which building: shared evenly between the buildings, each group opposite a hall. Month by month
// the engines go first to the buildings that started last, so a building and its engines come together where they can.
// Rented engines that leave before the first of them arrives stand on the same strips, at the buildings already running.
// Returns null (no such engines), { why } (they do not fit opposite the halls) or the plan for each building.
function enginesByHall(all, model, starts, setsOf) {
  const own = all.filter((c) => c.shape.arr === 'engineYard'), rent = all.filter((c) => c.shape.arr === 'rentedYard');
  if (!own.length) return null;
  const P = model.P, b = model.block, g = b.generators, n = model.campus.buildings, every = Array.from({ length: n }, (_, i) => i);
  const per = b.halls.perRow, hall = (b.building.lengthM - b.building.supportStripM) / per;
  const sides = g.twoYards || b.halls.across === 2 ? [1, -1] : [1], bays = per * sides.length;
  const most = (u) => Math.floor((hall - 1.5 + u.pitch - u.W) / u.pitch); // the units that fit opposite one hall
  const on = (i, m) => !starts || starts[i] == null || starts[i] <= m, started = (i) => (starts && starts[i] != null ? starts[i] : 0);
  const units = (cs) => cs.reduce((s, c) => s + c.units, 0);
  // Which compound each building's units come from, quota[i] of them at building i.
  const fill = (cs, quota) => {
    const out = quota.map(() => []);
    for (const c of [...cs].sort((x, y) => x.from - y.from)) {
      let left = c.units;
      for (const i of quota.map((_, k) => k).sort((x, y) => on(y, c.from) - on(x, c.from)
        || (on(x, c.from) ? started(y) - started(x) : started(x) - started(y)) || x - y)) {
        const k = Math.min(left, quota[i] - out[i].length);
        for (let j = 0; j < k; j++) out[i].push(c);
        left -= k;
      }
    }
    return out;
  };
  const share = evenly(units(own), n);
  if (Math.ceil(Math.max(...share) / bays) > most(ENGINE)) return { why: `${f0(Math.max(...share))} engines at each building are more than fit opposite its halls` };
  const by = fill(own, share), first = own.reduce((m, c) => Math.min(m, c.from), Infinity);
  let hired = null;
  if (rent.length && rent.every((c) => c.to != null && c.to <= first)) {
    const from = rent.reduce((m, c) => Math.min(m, c.from), Infinity), running = every.filter((i) => on(i, from));
    const at = running.length ? running : every, q = evenly(units(rent), at.length);
    if (Math.ceil(Math.max(...q) / bays) <= most(RENTED)) hired = fill(rent, every.map((i) => (at.includes(i) ? q[at.indexOf(i)] : 0)));
  }
  // The strip starts outside the yard as drawn: deeper than the design's when the option has more sets.
  const rows = Math.max(0, ...every.map((i) => setPositions(setsOf(i), b, P).reduce((m, q) => Math.max(m, q.row + 1), 0)));
  const yard = (side) => {
    const y = side > 0 ? g.north : g.south;
    return y.sets ? Math.max(y.depthM, rows * P.yardD) : 0;
  };
  return { sides, yardM: { 1: yard(1), '-1': yard(-1) }, own: by, rented: hired, moved: new Set([...own, ...(hired ? rent : [])]) };
}

// The same for an option, with its own months and standby sets.
function hallPlan(all, model, option) {
  const sz = (option && option.sizing) || null;
  return enginesByHall(all, model, sz && sz.energise && sz.energise.starts ? sz.energise.starts : null, setsAt(model, sz));
}

// The same campus with each block wider by its engine strips: every arrangement of the buildings that the buildable area
// could hold, the one needing the least land first.
function stripBlock(model, plan) {
  const b = model.block, B = b.block, { north, south } = b.generators;
  const add = (side) => (plan.sides.includes(side) ? STRIP_M : 0) + plan.yardM[side] - (side > 0 ? north : south).depthM;
  const n = add(1), s = add(-1), widthM = B.widthM + n + s;
  return {
    ...b,
    block: {
      ...B, widthM, areaM2: B.lengthM * widthM, cornersM2: B.cornersM2 + B.lengthM * (n + s),
      extent: { ...B.extent, y0: B.extent.y0 - s, y1: B.extent.y1 + n },
    },
  };
}
// Each building placed on its own (OPEN-QUESTIONS 325): only the wider block matters, not the campus arrangement.
function stripModel(model, plan) {
  const block = stripBlock(model, plan);
  return { ...model, block, campus: computeCampus(model.P, block, model.campus.buildings) };
}
function withStrips(model, plan, site) {
  const block = stripBlock(model, plan);
  const g = site.grid;
  let i0 = g.nx, i1 = -1, j0 = g.ny, j1 = -1;
  for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) if (g.env[i + j * g.nx]) {
    i0 = Math.min(i0, i);
    i1 = Math.max(i1, i);
    j0 = Math.min(j0, j);
    j1 = Math.max(j1, j);
  }
  const U = (i1 - i0 + 1) * g.cell, V = (j1 - j0 + 1) * g.cell, out = [], count = model.campus.buildings;
  for (let columns = 1; columns <= count; columns++) for (const side of ['east', 'north']) {
    const campus = computeCampus(model.P, block, count, { columns, side }), L = campus.fenceLengthM, H = campus.fenceWidthM;
    if ((L <= U && H <= V) || (H <= U && L <= V)) out.push({ ...model, block, campus });
  }
  return out.sort((x, y) => x.campus.score - y.campus.score);
}

// ---- The whole scene ---------------------------------------------------------------------------------------------------

// site: buildSiteModel(inputs); model: designerModel(...); option: one option of the run, or null; nInputs: normalised.
// engines: 'halls' (gas engines in containers stand beside the halls they serve when the site takes it) or 'yards'.
// layout: 'campus' (the building design's campus, placed whole) or 'each' (each building placed on its own, OPEN-QUESTIONS 325).
// beyond (each building on its own): buildings of the study left out of this campus, drawn beside the site.
export function siteScene({ site, model, option = null, nInputs, engines = 'halls', layout = 'campus', beyond = 0 }) {
  if (layout === 'each') return drawSite({ ...eachOn({ site, model, option, nInputs, engines }), layout, beyond });
  if (engines !== 'halls') return drawSite({ site, model, option, nInputs, plan: null, layout, beyond });
  const plan = hallPlan(optionCompounds(option, nInputs), model, option);
  if (!plan) return drawSite({ site, model, option, nInputs, plan: null, layout, beyond });
  if (plan.why) return drawSite({ site, model, option, nInputs, plan: null, why: plan.why, layout, beyond });
  const off = (q) => q.compounds.filter((k) => k.off).length;
  // The first arrangement of the buildings that leaves room for everything else; at most four are drawn.
  let best = null, tries = 0;
  for (const wide of withStrips(model, plan, site)) {
    const where = placeCampusOnSite(site, wide, { corner: true }); if (!where || !where.fits) continue;
    const c = drawSite({ site, model: wide, option, nInputs, plan }); if (!off(c)) return c;
    if (!best || off(c) < off(best)) best = c;
    if (++tries >= 4) break;
  }
  // Otherwise the yards, unless they leave more without room.
  const y = drawSite({
    site, model, option, nInputs, plan: null,
    why: best
      ? 'beside the halls they would leave no room on the site for the rest of the plant'
      : 'the site has no room for the wider plots',
  });
  return best && (!y.enclosed || off(best) < off(y)) ? best : y;
}

// Each building on its own: where everything goes, worked out before anything is drawn. A planned campus first (parallel
// rows on an avenue, campusOnSite.js), when one holds every building with all the plant and the ponds; then the plots
// packed the same way round; then packed any way round, so that a site never holds fewer than it did. The engines beside
// the halls are tried before the yards. quick: any complete arrangement will do (campusForSite counting buildings).
// Returns what drawSite draws, with complete (OPEN-QUESTIONS 326).
const TRIES = 56, TRIES_FEWER = 24; // planned arrangements checked for the study's buildings, and for fewer: a fixed bound on the work, not a clock
const ENOUGH = 9, PATIENCE = 8; // complete arrangements compared before the best is drawn; tries after the best so far
function eachOn({ site, model, option, nInputs, engines = 'halls', quick = false, tries: most = TRIES }) {
  const all = optionCompounds(option, nInputs), plan = engines === 'halls' ? hallPlan(all, model, option) : null;
  const none = (args, pl) => ({ ...args, pl, at: { none: [] }, complete: false });
  // One way of placing the engines (by: beside the halls, or null: in yards). The plant is worked out once and copied for
  // each arrangement tried.
  const wayOf = (m, by) => {
    const args = { site, model: m, option, nInputs, plan: by };
    const tryOne = (pl) => {
      if (!pl) return null;
      if (quick && !pl.fits) return none(args, pl);
      const at = whereAll({ ...args, pl, each: true, quick, all: all.map((c) => ({ ...c })) });
      return { ...args, pl, at, complete: pl.fits && !at.none.length && at.pondsDone };
    };
    // The open land it needs at least: every compound with its road, and the ponds.
    const needM2 = all.filter((c) => !(by && by.moved.has(c)) && c.to == null).reduce(
      (t, c) => t + (c.shape.w + 2 * MARGIN) * (c.shape.h + 2 * MARGIN), 0
    ) + (m.P.suds / 100) * m.campus.siteM2 - POND_SLACK_M2;
    const e = m.block.block.extent, land = m.campus.buildings * (e.x1 - e.x0) * (e.y1 - e.y0) + m.campus.substation.ha * 1e4 + needM2;
    return { args, tryOne, needM2, m, enough: land <= buildableM2(site) };
  };
  if (quick) { // the arrangements most likely to be complete come first; the first that is will do
    const ways = [...(plan && !plan.why ? [wayOf(stripModel(model, plan), plan)] : []), wayOf(model, null)].filter((w) => w.enough);
    for (const w of ways) {
      const c = w.tryOne(placeEachOnSite(site, w.m, { starts: [0, 1] }));
      if (c && c.complete) return c;
    }
    for (const w of ways) for (const pl of plannedOnSite(site, w.m, { needM2: w.needM2, quick, most: 6 })) {
      const c = w.tryOne(pl);
      if (c.complete) return c;
    }
    // The packing from every starting point, as the site was counted before there was a plan: never fewer than that.
    for (const w of ways) {
      const c = w.tryOne(placeEachOnSite(site, w.m));
      if (c && c.complete) return c;
    }
    return none({ site, model, option, nInputs, plan: null }, null);
  }
  const best = (m, by) => {
    const { tryOne, needM2, enough } = wayOf(m, by);
    let tries = 0, pick = null, whole = 0, since = 0; // whole: complete arrangements so far; since: tries after the best of them
    if (enough) for (const pl of plannedOnSite(site, m, { needM2, most: 48 })) {
      if (pick && pl.plan.setBackM < pick.pl.plan.setBackM) break; // one with a wide green front has been found
      if (pick && pick.bad <= pl.plan.tidy) continue; // no plant could make it the better one
      if ((pick && ++since > PATIENCE) || ++tries > most) break;
      const c = tryOne(pl);
      if (!c.complete) continue;
      whole++;
      // The tidiest arrangement, with the grid substation near the grid connection and little land taken by odd corners.
      c.bad = pl.plan.bad + 0.06 * c.at.gridM;
      if (!pick || c.bad < pick.bad) { pick = c; since = 0; }
      if (whole >= ENOUGH) break;
    }
    if (pick) return pick;
    const mixed = tryOne(placeEachOnSite(site, m));
    if (mixed && !mixed.complete) return mixed;
    for (const turns of [[0], [1]]) {
      const c = tryOne(placeEachOnSite(site, m, { turns }));
      if (c && c.complete && (!pick || c.pl.spreadM2 < pick.pl.spreadM2)) pick = c;
    }
    return pick || mixed;
  };
  if (!plan || plan.why) return { ...best(model, null), why: plan ? plan.why : null };
  const c = best(stripModel(model, plan), plan); // the engines beside the halls
  if (c && c.complete) return c;
  const y = best(model, null); // the engines in yards
  if (!c || !y) return y || c || { site, model, option, nInputs, plan: null, pl: null, complete: false };
  const off = (q) => q.at.none.length;
  if (c.pl.fits && !off(c)) return y.complete ? { ...y, why: 'beside the halls they would leave no room on the site for the drainage ponds' } : c;
  if (c.pl.placed > y.pl.placed || (c.pl.placed === y.pl.placed && off(c) < off(y))) return c;
  return {
    ...y,
    why: c.pl.fits
      ? 'beside the halls they would leave no room on the site for the rest of the plant'
      : 'with the wider plots not every building finds room on the site',
  };
}

// ---- The most IT a site holds with everything it needs to run --------------------------------------------------------
// The smallest drainage pond drawn is 60 × 40 m: the ponds are complete when they come within one of the land wanted.
const POND_SLACK_M2 = 60 * 40;
// The owner, 2026-12-16: "The final suggested campus for the specific shape area should have all the required
// infrastructure to operate"; "A clear MW IT limit should be returned" (OPEN-QUESTIONS 326). Claude's readings:
//  - Complete means every building on the site with its own plot (standby yard, road, parking, engine strips), the campus
//    substation, every compound of the plant (grid substation, gas reception, engines, fuel store, batteries, rented
//    plant), and the drainage ponds the building design holds land for (the owner, 2026-12-16: "Yes", OPEN-QUESTIONS 327;
//    to within the smallest pond, 60 × 40 m) on the site. Trees are drawn on what is left.
//  - The study's buildings are tried first; then fewer, each the same size, until the campus is complete. When the
//    study's all fit, more are tried (up to twice as many) to find the site's own limit; only the study's are drawn.
//    The limit is the most buildings that are complete, times their IT.
//  - With fewer buildings the option's plant is scaled to them (judgement; the run is not repeated): the engines, the
//    rented plant and the batteries in proportion, the standby sets of the buildings kept, with their fuel. The grid
//    substation stays at the study's grid connection.
//  - The study's other buildings are drawn beside the site, on red ground, and flagged (flag, never enforce).
// Returns the scene of the suggested campus with limit: { buildings (drawn), most (the site's limit), atLeast (the limit is
// at least that: the search stopped at twice the study), mwEach, mwIT (the limit in MW of IT), wanted, wantedMW, complete, option }.

// The same building design with N buildings, and the option's plant scaled from `want` buildings to N of them.
function campusOf(model, N) {
  if (N === model.campus.buildings) return model;
  const P = { ...model.P, campusMW: N * model.campus.mwEach };
  return {
    ...model, P, campus: computeCampus(P, model.block, N),
    main: { ...model.main, campusMW: P.campusMW, buildings: (model.main.buildings || []).slice(0, N) },
  };
}
export function optionFor(option, N, want) {
  if (!option || !option.sizing || N === want) return option;
  const z = option.sizing, k = N / want, r = (x) => Math.round((x || 0) * k);
  const steps = (list, total) => {
    const out = list.map((q) => ({ ...q, units: Math.round(q.units * k) }));
    let d = total - out.reduce((a, q) => a + q.units, 0);
    for (let i = out.length - 1; d !== 0 && i >= 0; i--) {
      const t = Math.max(-out[i].units, d);
      out[i].units += t;
      d -= t;
    }
    return out.filter((q) => q.units > 0);
  };
  const bk = z.backup, byPhase = bk && bk.unitsByPhase && bk.unitsByPhase.length === want ? bk.unitsByPhase.slice(0, N) : null;
  const sets = bk ? (byPhase ? byPhase.reduce((a, b) => a + b, 0) : r(bk.units)) : 0;
  // Each part that the option has; the others keep their empty value.
  const sizing = { ...z }, { energise, prime, bridge, storage } = z;
  if (energise) {
    sizing.energise = { ...energise };
    for (const list of ['starts', 'planned']) if (energise[list]) sizing.energise[list] = energise[list].slice(0, N);
  }
  if (bk) {
    sizing.backup = {
      ...bk, units: sets, ...(byPhase ? { unitsByPhase: byPhase } : {}),
      fuelM3: bk.units > 0 ? (bk.fuelM3 || 0) * (sets / bk.units) : (bk.fuelM3 || 0) * k, bessMWh: (bk.bessMWh || 0) * k,
    };
  }
  if (prime) sizing.prime = { ...prime, units: r(prime.units), ...(prime.steps ? { steps: steps(prime.steps, r(prime.units)) } : {}) };
  if (bridge) sizing.bridge = { ...bridge, units: bridge.units > 0 ? Math.max(1, r(bridge.units)) : 0 };
  if (storage) sizing.storage = { ...storage, mwh: (storage.mwh || 0) * k };
  return { ...option, scaledTo: N, sizing };
}
// The last few campuses are kept, so that going back to an option or a setting needs no new search. The key holds all the
// campus is made from: the site, the building design, the campus and its phases, the option and the grid connection.
const MADE = [];
export const releaseCampuses = () => {
  const n = MADE.length;
  MADE.length = 0;
  return n;
};
export function campusForSite(q) {
  const { site, model, option = null, nInputs, engines = 'halls' } = q, m = model.main || {};
  const key = JSON.stringify([site.key, model.P, model.type, model.campus, m.campusMW, m.buildings, nInputs.grid, engines, option && [option.id, option.v]]);
  const had = MADE.findIndex((x) => x.key === key && x.sizing === (option && option.sizing));
  const it = had >= 0
    ? MADE.splice(had, 1)[0]
    : { key, sizing: option && option.sizing, scene: searchCampus({ site, model, option, nInputs, engines }) };
  MADE.unshift(it);
  MADE.length = Math.min(MADE.length, 3);
  return it.scene;
}
function searchCampus({ site, model, option, nInputs, engines }) {
  const want = model.campus.buildings, mwEach = model.campus.mwEach;
  // Where everything goes for N buildings; only the campus that is kept is drawn.
  const at = (N, quick = false) => eachOn({
    site, model: campusOf(model, N), option: optionFor(option, N, want), nInputs, engines, quick, tries: N === want ? TRIES : TRIES_FEWER,
  });
  let N = want, c = at(N), last = c, shown = want; // shown: the buildings on the campus that is drawn
  if (!c.complete) { // what the quick count says fits is always drawn as fitting
    const q = at(N, true);
    if (q.complete) c = q;
  }
  if (!c.complete) {
    const top = Math.min(want - 1, c.pl ? c.pl.placed : 0);
    let t = null;
    c = null;
    // The quick count first, from the most down; then the full search once for one more than that, and else for that number.
    for (N = top; N >= 1; N--) {
      t = at(N, true);
      if (t.complete) break;
    }
    for (const M of [N + 1, N]) {
      if (M < 1 || M > top) continue;
      const u = at(M);
      last = u;
      shown = M;
      if (u.complete || M === N) {
        c = u.complete ? u : { ...t, why: t.plan ? null : u.why || null };
        N = M;
        break;
      }
    }
    if (!c) { N = 0; c = last; }
  }
  const scene = drawSite({ ...c, layout: 'each', beyond: want - shown });
  // The site's own limit, when the study's buildings all fit: more of the same buildings, the plant scaled to them.
  let most = N, atLeast = false;
  if (N === want && at(2 * want, true).complete) {
    most = 2 * want;
    atLeast = true;
  } else if (N === want) {
    for (let M = want + 1; M < 2 * want && at(M, true).complete; M++) most = M;
  }
  const limit = {
    buildings: N, most, atLeast, wanted: want, mwEach, mwIT: most * mwEach, wantedMW: want * mwEach, complete: N === want,
    option: N > 0 ? optionFor(option, N, want) : option,
  };
  return { ...scene, limit, notes: [limitNote(limit), ...scene.notes] };
}

// What the picture says first: how many of the buildings the site holds with everything they need.
function limitNote({ buildings: N, most, atLeast, wanted, mwIT, wantedMW }) {
  const needs = 'with all the infrastructure they need on it (plant and drainage ponds)', asked = `${f0(wantedMW)} MW designed`;
  if (N === wanted) {
    const more = most > wanted
      ? `It would hold ${atLeast ? 'at least ' : ''}${most} such buildings, ${f0(mwIT)} MW of IT, with the plant scaled to them. That is land only.`
      : `It would not hold one more: ${f0(mwIT)} MW of IT is its limit.`;
    return { level: 'note', text: `This site holds all ${wanted} buildings ${needs}. ${more}` };
  }
  if (N === 0) return { level: 'flag', text: `This site holds no building of this size with all the infrastructure it needs on it: 0 MW of IT, of the ${asked}.` };
  const others = wanted - N === 1 ? 'The other building is' : `The other ${wanted - N} buildings are`;
  return {
    level: 'flag',
    text: `This site holds ${N} of the ${wanted} buildings ${needs}: ${f0(mwIT)} MW of IT, of the ${asked}. ${others} drawn beside the site, on red ground. The plant shown is scaled to ${plural(N, 'building')}.`,
  };
}

// Whether every building of the design fits with all its plant and ponds: the quick count, nothing drawn.
export function fitsAll({ site, model, option = null, nInputs, engines = 'halls', layout = 'each' }) {
  if (layout === 'each') return !!eachOn({ site, model, option, nInputs, engines, quick: true }).complete;
  const c = siteScene({ site, model, option, nInputs, engines, layout });
  return !!(c.ok && c.fits && c.pondsDone && !c.compounds.some((q) => q.off));
}

// The option's standby sets, as the plans draw them (OPEN-QUESTIONS 350): how many at each building, their size and kind;
// null with no option.
export function standbyOf(model, option) {
  const sz = option && option.sizing;
  if (!sz) return null;
  const bk = sz.backup;
  return { setsAt: setsAt(model, sz), unitMW: setMWof({ sz, model }), name: bk && bk.tech && TECH[bk.tech] ? TECH[bk.tech].name : 'standby sets' };
}

// How many standby sets stand at each building: the option's, or the building design's own with no option.
function setsAt(model, sz) {
  const n = model.campus.buildings, bk = sz && sz.backup;
  if (!bk) return () => model.block.generators.sets;
  if (bk.unitsByPhase && bk.unitsByPhase.length === n) return (i) => bk.unitsByPhase[i];
  if (!bk.tech) return () => 0;
  const shares = evenly(bk.units, n);
  return (i) => shares[i];
}

// The land the buildings and the campus substation take: their plots, or the fenced campus. gapL1: the metres along and
// across between two rectangles.
function groundOf(site, pl, each) {
  const gapL1 = (r, f) => Math.max(f.x0 - r.x1, 0, r.x0 - f.x1) + Math.max(f.y0 - r.y1, 0, r.y0 - f.y1);
  if (!each) return { plots: null, inSite: null, fenceUV: rectOf(pl.toUV([0, 0]), pl.toUV([pl.frame.lengthM, pl.frame.widthM])), gapL1 };
  const plots = pl.buildings.filter((b) => b.placed).map((b) => b.plot), inSite = [...plots, ...(pl.substationPlaced ? [pl.substation] : [])];
  // With nothing on the site, the whole of it.
  const fenceUV = hullOf(inSite.length ? inSite : site.boundary.uv.map(([x, y]) => ({ x0: x, y0: y, x1: x, y1: y })));
  return { plots, inSite, fenceUV, gapL1 };
}

// Where the power plant and the drainage ponds go, for one arrangement of the buildings. Nothing is drawn.
function whereAll({ site, model, option, nInputs, plan, pl, each, quick = false, all = optionCompounds(option, nInputs) }) {
  const { inSite, fenceUV, gapL1 } = groundOf(site, pl, each), P = model.P, acc = accessOf(site), poc = site.toUV(site.points.poc.xy);
  const gasAt = site.points.gasMain ? site.toUV(site.points.gasMain.xy || site.points.gasMain) : null, tidy = each && pl.plan ? pl.plan : null;
  // The power plant, on the land the campus leaves.
  const bUV = (each ? pl.buildings : pl.pieces.filter((p) => p.kind === 'building')).map((b) => ({ ...b.uv, building: b.building }));
  const spine = tidy ? tidy.laneM : 10; // half of an 8 m road where the lanes are planned, as round each compound
  const grow = (r) => ({ x0: r.x0 - spine, y0: r.y0 - spine, x1: r.x1 + spine, y1: r.y1 + spine });
  const room = roomFinder(site, each ? [...inSite.map(grow), ...(tidy ? tidy.keep : [])] : [grow(fenceUV)], bUV);
  // What needs a yard: all but the engines beside the halls.
  const list = plan ? all.filter((c) => !(c.shape.arr === 'engineYard' || (plan.rented && c.shape.arr === 'rentedYard'))) : all, placed = [], none = [];
  const l1 = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
  const toCampus = each ? (r) => (inSite.length ? Math.min(...inSite.map((f) => gapL1(r, f))) : 0) : (r) => gapL1(r, fenceUV);
  const spot = (key) => { const c = placed.find((p) => p.key === key); return c ? centreOf(c.rect) : null; };
  // Yards of one kind all face the same way: both ways are tried, and the one that keeps them closest is used.
  const facing = new Map();
  for (const c of list) {
    const { w, h } = c.shape;
    let hit = null;
    if (c.to != null) { // temporary plant: first the land of a yard that comes after it has gone
      const later = placed.filter((p) => p.from != null && p.from >= c.to && !p.shared).sort((a, b) => b.from - a.from);
      for (const p of later) {
        const W = p.rect.x1 - p.rect.x0, H = p.rect.y1 - p.rect.y0;
        const turn = w <= W && h <= H ? 0 : h <= W && w <= H ? 1 : null;
        if (turn != null) {
          const ww = turn ? h : w, hh = turn ? w : h;
          hit = { r: { x0: p.rect.x0, y0: p.rect.y0, x1: p.rect.x0 + ww, y1: p.rect.y0 + hh }, turn, out: null };
          p.shared = true;
          c.sharesWith = p;
          break;
        }
      }
    }
    if (!hit) {
      const ref = c.anchor === 'poc'
        ? poc
        : c.anchor === 'gas'
        ? gasAt || spot('gridSub') || poc
        : c.anchor === 'plant' || c.anchor === 'substation'
        ? spot(c.gas ? 'gas' : 'gridSub') || spot('gridSub') || poc
        : acc || poc;
      const score = c.anchor !== 'campus' ? { ref, k: 1 } : tidy ? { ref: spot('gridSub') || poc, k: 1 } : { ref, k: 0.2, extra: toCampus };
      const same = list.filter((x) => x.key === c.key && x.to == null), opt = { clear: c.clearBuildingM || 0 };
      if (same.length > 2 && !facing.has(c.key)) {
        // the first way keeps them closer
        const keep = room.save(), tries = [];
        for (const turn of [0, 1]) {
          let far = 0, n2 = 0;
          for (const x of same) {
            if (tries.length && tries[0].n2 === same.length && far >= tries[0].far) break;
            const t = room.find(x.shape.w, x.shape.h, score, { ...opt, turns: [turn], step: tidy ? 2 : 1 });
            if (!t) break;
            far = Math.max(far, l1(centreOf(t.r), ref));
            n2++;
          }
          room.load(keep);
          tries.push({ turn, far, n2 });
        }
        tries.sort((a, b) => b.n2 - a.n2 || a.far - b.far);
        facing.set(c.key, tries[0].turn);
      }
      hit = (facing.has(c.key) && room.find(w, h, score, { ...opt, turns: [facing.get(c.key)] })) || room.find(w, h, score, opt);
    }
    if (hit) {
      c.rect = hit.r;
      c.turn = hit.turn;
      c.outer = hit.out;
      placed.push(c);
    } else {
      none.push(c);
      if (tidy) return { none, pondsDone: false }; // a planned campus is only used whole
    }
  }
  // Drainage ponds on what is left, up to the land the building design holds for drainage.
  // A planned campus: first with PERIM_M more between the ponds and the edge, for the perimeter road and the trees; if that
  // leaves too little, anywhere.
  const pondWant = (P.suds / 100) * model.campus.siteM2, ref = spot('gridSub') || poc;
  let pondRects = [], pondM2 = 0;
  const enough = pondWant - POND_SLACK_M2;
  if (tidy && room.open() < enough) return { none, pondsDone: false }; // not enough land left for them
  for (const back of tidy && !quick ? [PERIM_M, 0] : [0]) {
    const keep = back ? room.save() : null;
    if (back) room.inset(back);
    pondRects = [];
    pondM2 = 0;
    for (const [w, h] of [[300, 120], [220, 100], [220, 70], [140, 70], [90, 50], [60, 40]]) for (let k = 0; k < 12 && pondM2 + w * h <= pondWant * 1.05; k++) {
      const at = { ref, k: -0.4 }, hit = (tidy && room.find(w, h, at, { hug: 120, step: 2 })) || room.find(w, h, at, { hug: 120 });
      if (!hit) break;
      pondM2 += w * h;
      pondRects.push(hit.r);
    }
    if (back) {
      room.load(keep);
      if (pondM2 >= enough) {
        pondRects.forEach((r) => room.block({ x0: r.x0 - MARGIN, y0: r.y0 - MARGIN, x1: r.x1 + MARGIN, y1: r.y1 + MARGIN }));
        break;
      }
    }
  }
  const gs = spot('gridSub');
  // Each building on its own: the ponds count as required (OPEN-QUESTIONS 327), to within the smallest pond drawn.
  return {
    bUV, all, list, placed, none, pondRects, pondM2, pondWant, pondsDone: pondM2 >= enough,
    gridM: gs ? Math.hypot(gs[0] - poc[0], gs[1] - poc[1]) : 0, // from the grid connection to the grid substation
  };
}

// Draws one arrangement. pl: where the buildings stand (campusOnSite.js); at: where the plant and the ponds go (whereAll);
// each is worked out here when it is not given. s holds what the parts below share. The parts and the things keep the
// order they are drawn in.
function drawSite({ site, model, option, nInputs, plan, why = null, layout = 'campus', beyond = 0, pl = null, at: where = null }) {
  const each = layout === 'each'; // each building placed on its own (OPEN-QUESTIONS 325)
  if (!pl) pl = each ? null : placeCampusOnSite(site, model, { corner: !!plan });
  if (!pl) return { ok: false };
  if (!where) where = whereAll({ site, model, option, nInputs, plan, pl, each });
  const sz = (option && option.sizing) || null, boundary = site.boundary.uv, campus = each ? null : pl.frame;
  const s = {
    pen: new Pen(), site, model, option, nInputs, plan, why, each, pl, where, sz, boundary, campus,
    ...groundOf(site, pl, each), // plots, fenceUV, gapL1
    frame: each ? { pt: (q) => q, swap: false } : { pt: pl.toUV, swap: pl.turned }, // the campus's own frame
    starts: sz && sz.energise && sz.energise.starts ? sz.energise.starts : null, // the month each building starts
    tidy: each && pl.plan ? pl.plan : null, // a planned campus
    sub: each ? pl.substation : campus.pieces.find((p) => p.kind === 'substation').rect,
    access: accessOf(site), poc: site.toUV(site.points.poc.xy),
    // What is drawn beside the site.
    outside: each ? [...pl.buildings.filter((b) => !b.placed).map((b) => b.plot), ...(pl.substationPlaced ? [] : [pl.substation])] : [],
    // Counted by drawBuildings: the engines beside the halls, the standby sets, the buildings with too many of them, and
    // those with no room for the sprinkler tanks.
    beside: [], setsDrawn: 0, setsWant: 0, over: 0, noTanks: 0,
  };
  const { pen, starts, outside, beside, tidy } = s, { bUV, all, placed, none, pondRects, pondM2, pondWant, pondsDone } = where;

  if (each) drawPlotsAndFence(s); else drawFencedCampus(s);
  const buildings = drawBuildings(s), extra = each && beyond > 0 ? drawLeftOut(s, beyond) : [];
  drawCampusSubstations(s);
  if (tidy) drawPlannedEntrance(s); else if (s.access) drawWayIn(s);
  const xs = boundary.map((q) => q[0]), ys = boundary.map((q) => q[1]);
  const ext = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  setBeside(none, ext, outside);
  drawCompounds(s);
  if (!each) drawFenceRoads(s);
  pondRects.forEach((r, i) => {
    const w = r.x1 - r.x0, h = r.y1 - r.y0;
    const item = pen.thing({ name: `Drainage pond ${i + 1}`, kind: 'land', lines: [`About ${f0(w)} × ${f0(h)} m`] });
    pen.with({ layer: 'land', item }, () => drawPond(pen, centreOf(r), w, h));
  });
  // Trees, reeds, fences, road markings and the gatehouse: siteLandscape.js, after the roads are joined.
  labelGridConnection(s);

  const rows = sceneRows(s), notes = sceneNotes(s);
  const months = [...new Set([...(starts || []), ...all.flatMap((c) => [c.from, c.to])].filter((m) => m != null && Number.isFinite(m)))].sort((a, b) => a - b);
  const away = [...none.map((c) => c.rect), ...outside];
  const views = sceneViews(s, away.length ? hullOf([ext, ...away]) : ext, buildings.find((q) => q.placed) || buildings[0]);
  return {
    ok: true, layout: each ? 'each' : 'campus', placedBuildings: each ? pl.placed : model.campus.buildings,
    substationOnSite: each ? pl.substationPlaced : true, outside, campusSub: each ? s.sub : null,
    plots: each
      ? pl.buildings.map((b, i) => ({ building: b.building, rect: b.plot, placed: b.placed, from: starts ? starts[i] ?? null : null }))
      : null,
    beyond: extra, enclosed: pl.fits,
    plant: all.filter((c) => c.key === 'prime' || c.key === 'bridge').map(({ from, to, mw }) => ({ from, to, mw })),
    enginesBeside: !!beside.length, enginesChoice: all.some((c) => c.shape.arr === 'engineYard'),
    parts: pen.parts, items: pen.items, labels: pen.labels,
    compounds: [
      ...[...placed, ...none].map(({ shape, sharesWith, ...c }) => ({ ...c, w: shape.w, h: shape.h, arr: shape.arr, shares: !!sharesWith })),
      ...beside.map((c) => ({ ...c, group: c.key, kind: 'plant', beside: c.building, w: STRIP_M, h: model.block.building.lengthM, shares: false })),
    ],
    notes, rows, months, views,
    boundary, extent: ext, fence: s.fenceUV, buildings: bUV, frameAngle: site.frameAngle || 0, fits: pl.fits && !none.length,
    optionId: option ? option.id : null, pondM2, pondWantM2: pondWant, pondsDone, ponds: pondRects,
    // For the roads (roadNet.js) and the landscape: the avenue's middle line, the entrance and the way in, all in (u, v).
    plan: !each ? null : tidy || {
      kind: pl.buildings.every((b) => !b.placed || b.turned === pl.buildings[0].turned) ? 'parallel' : 'packed',
      avenue: null, avenues: [], width: 8, entrance: s.access, inward: null, streets: null,
    },
  };
}

// Each plot's ground (red when it finds no room on the site), and a fence along the site boundary.
function drawPlotsAndFence({ pen, model, pl, boundary }) {
  const ex = model.block.block.extent;
  pl.buildings.forEach((b) => pen.with({ fr: b.frame, layer: 'roads' }, () => pen.flat(ex.x0, ex.x1, ex.y0, ex.y1, b.placed ? 'campus' : 'flag', 0.06)));
  pen.with({ layer: 'roads' }, () => {
    boundary.forEach((a, i) => {
      const b = boundary[(i + 1) % boundary.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L <= 1) return;
      // A gate 14 m wide where the avenue of a planned campus comes in.
      const g = pl.plan ? pl.plan.entrance : null, ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L,
        t = g ? (g[0] - a[0]) * ux + (g[1] - a[1]) * uy : -1,
        gate = g && t > 7 && t < L - 7 && Math.abs((g[0] - a[0]) * uy - (g[1] - a[1]) * ux) < 2;
      for (const [s0, s1] of gate ? [[0, t - 7], [t + 7, L]] : [[0, L]]) {
        pen.add('box', 'mesh', a[0] + (ux * (s0 + s1)) / 2, a[1] + (uy * (s0 + s1)) / 2, 0, s1 - s0, 0.12, 2.4, Math.atan2(uy, ux));
      }
    });
  });
}

// The fenced campus: ground, fence, loop road.
function drawFencedCampus({ pen, frame, campus: { lengthM, widthM, roadOuter, roadInner } }) {
  pen.with({ fr: frame, layer: 'roads' }, () => {
    pen.flat(0, lengthM, 0, widthM, 'campus', 0.06);
    pen.fence(0.3, lengthM - 0.3, 0.3, widthM - 0.3, 3);
    pen.ring(roadOuter, roadInner);
  });
}

// The size of one standby set: the option's, or the building design's own.
const setMWof = ({ sz, model }) => (sz && sz.backup && sz.backup.unitMW ? sz.backup.unitMW : model.P.genMWe);

// The buildings, with what stands on their plots. Returns each one's number and frame.
function drawBuildings(s) {
  const { pen, model, pl, each, campus, frame, starts, plan, beside } = s, setsOf = setsAt(model, s.sz);
  const list = each
    ? pl.buildings.map((b) => ({ no: b.building, fr: b.frame, placed: b.placed }))
    : campus.pieces.filter((p) => p.kind === 'building').map((p) => ({ no: p.building, fr: shifted(frame, ...centreOf(p.rect)), placed: true }));
  list.forEach((q, i) => {
    pen.with({ fr: q.fr }, () => {
      const sets = setsOf(i), r = drawBuilding(pen, q.no, model, sets, setMWof(s), { from: starts ? starts[i] ?? null : null }, plan);
      for (const e of r.engines) beside.push({ ...e, building: q.no });
      s.setsDrawn += r.setsDrawn;
      s.setsWant += sets;
      if (r.over) s.over++;
      if (!r.tanks) s.noTanks++;
    });
  });
  return list;
}

// The study's buildings left out of this campus (campusForSite): beside the site, east of it, on red ground, without plant.
function drawLeftOut(s, count) {
  const { pen, model, boundary, outside } = s, ex = model.block.block.extent, left = [];
  const east = Math.max(...boundary.map((q) => q[0]), ...outside.map((r) => r.x1)) + 60, south = Math.min(...boundary.map((q) => q[1]));
  for (let k = 0; k < count; k++) {
    const u = east - ex.x0, v = south + k * (ex.y1 - ex.y0 + model.campus.gapM) - ex.y0, no = model.campus.buildings + k + 1;
    const fr = { swap: false, pt: ([a, b]) => [u + a, v + b] };
    pen.with({ fr, layer: 'roads' }, () => pen.flat(ex.x0, ex.x1, ex.y0, ex.y1, 'flag', 0.06));
    pen.with({ fr }, () => drawBuilding(pen, no, model, 0, setMWof(s), { from: null }, null));
    pen.with({ fr, layer: 'labels' }, () => pen.label(`Building ${no}: no room`, 0, 0, 30, 'flag'));
    const rect = { x0: u + ex.x0, y0: v + ex.y0, x1: u + ex.x1, y1: v + ex.y1 };
    left.push({ building: no, rect });
    outside.push(rect);
  }
  return left;
}

// The campus substations, in the strip the building design gives them (or, each building on its own, in a compound nearest
// the grid connection).
function drawCampusSubstations({ pen, model, sub, frame }) {
  const P = model.P, own = model.campus.substation, count = own.stations || 1, sw = sub.x1 - sub.x0, sh = sub.y1 - sub.y0, along = sw >= sh;
  const long = (along ? sw : sh) / count, deep = along ? sh : sw, gis = P.subType !== 'AIS', transformers = /3 to 4/.test(own.text) ? 4 : 2;
  for (let i = 0; i < count; i++) {
    const shape = substation(long - 4, deep - 2, { gis, transformers, ehv: String(P.subKV) === '400' });
    const fr = along
      ? shifted(frame, sub.x0 + i * long + 2, sub.y0 + 1)
      : { swap: !frame.swap, pt: ([x, y]) => frame.pt([sub.x0 + 1 + y, sub.y0 + i * long + 2 + (long - 4 - x)]) };
    const item = pen.thing({
      name: `Campus substation ${i + 1} of ${count}`, kind: 'grid', from: null,
      lines: [
        `${f0(model.campus.importMVA / count)} MVA, ${transformers} transformers, ${gis ? 'indoor (GIS)' : 'open-air (AIS)'}`,
        'From the building design',
      ],
      arr: shape.arr,
    });
    pen.with({ fr, layer: 'grid', item }, () => {
      shape.draw(pen);
      if (i === Math.floor(count / 2)) {
        pen.label(count > 1 ? `${count} campus substations` : 'Campus substation', (long - 4) / 2, deep / 2, 24, 'grid');
      }
    });
  }
}

// A gatehouse with its middle at (x, y).
function gatehouse(pen, x, y) {
  pen.box(x - 3, x + 3, y - 2, y + 2, 0, 3.4, 'glass');
  pen.box(x - 3.4, x + 3.4, y - 2.4, y + 2.4, 3.4, 3.8, 'clad');
}

// The entrance of a planned campus: the way in is one of its streets (roadNet.js); here only the gatehouse beside it, 52 m
// in, and before it a lay-by 40 × 4 m where lorries wait off the public road (judgement).
function drawPlannedEntrance({ pen, site, pl, plots, where, tidy, boundary, sub, poc }) {
  const [ex, ey] = tidy.entrance, [ix, iy] = tidy.inward;
  const at = (d, o) => [ex + ix * d - iy * o, ey + iy * d + ix * o]; // d metres in from the entrance, o to the side
  // The lay-by goes on whichever side of the road is clear of plots, plant, ponds and hard exclusions; on neither, there is none.
  const taken = [...plots, ...(pl.substationPlaced ? [sub] : []), ...where.placed.map((c) => c.rect), ...where.pondRects];
  const noGo = (site.exclusions || []).filter((x) => x.hard).map((x) => x.uv);
  const clear = (side) => {
    const q = rectOf(at(5, side * 5), at(45, side * 9));
    if (taken.some((t) => t.x0 < q.x1 && q.x0 < t.x1 && t.y0 < q.y1 && q.y0 < t.y1)) return false;
    for (let d = 5; d <= 45; d += 2) for (const o of [5, 7, 9]) {
      const [x, y] = at(d, side * o);
      if (!inRing(boundary, x, y) || noGo.some((g) => inRing(g, x, y))) return false;
    }
    return true;
  };
  const side = [1, -1].find(clear);
  const item = pen.thing({
    name: 'Site entrance', kind: 'roads',
    lines: [side
      ? 'Gatehouse, a lay-by for waiting lorries and the main avenue'
      : 'The main avenue; no clear ground for a lorry lay-by'],
  });
  pen.with({ layer: 'roads', item }, () => {
    if (side) pen.add('box', 'asphalt', ...at(25, 7 * side), 0.05, ix ? 40 : 4, ix ? 4 : 40, 0.1);
    gatehouse(pen, ...at(52, 9.5));
    if (Math.hypot(ex - poc[0], ey - poc[1]) > 60) pen.label('Entrance', ex, ey, 9, 'point');
  });
}

// The way in where there is no plan: from the access point straight to the campus fence (each building on its own: to the
// nearest plot), with a gatehouse.
function drawWayIn({ pen, each, plots, fenceUV, gapL1, access: [ax, ay], poc }) {
  const here = { x0: ax, x1: ax, y0: ay, y1: ay };
  const to = each && plots.length ? plots.reduce((m, r) => (gapL1(here, r) < gapL1(here, m) ? r : m)) : fenceUV;
  const q = [Math.min(to.x1 - 20, Math.max(to.x0 + 20, ax)), Math.min(to.y1 - 8, Math.max(to.y0 + 8, ay))];
  const dx = q[0] - ax, dy = q[1] - ay, L = Math.hypot(dx, dy), ux = dx / (L || 1), uy = dy / (L || 1);
  const item = pen.thing({ name: 'Site entrance', kind: 'roads', lines: ['Gatehouse and the road to the campus loop road'] });
  pen.with({ layer: 'roads', item }, () => {
    pen.add('box', 'asphalt', (ax + q[0]) / 2, (ay + q[1]) / 2, 0.06, L + 4, 8, 0.1, Math.atan2(dy, dx));
    gatehouse(pen, ax + ux * 6 - uy * 8, ay + uy * 6 + ux * 8);
    if (Math.hypot(ax - poc[0], ay - poc[1]) > 60) pen.label('Entrance', ax, ay, 9, 'point');
  });
}

// Sets the compounds with no room in columns beside the site; they are flagged.
function setBeside(none, ext, outside) {
  let u = Math.max(ext.x1, ...outside.map((r) => r.x1)) + 40, v = ext.y0, columnW = 0;
  for (const c of none) {
    const { w, h } = c.shape;
    if (v + h > ext.y1 && v > ext.y0) { u += columnW + 14; v = ext.y0; columnW = 0; }
    c.rect = { x0: u, y0: v, x1: u + w, y1: v + h };
    c.turn = 0;
    c.off = true;
    v += h + 14;
    columnW = Math.max(columnW, w);
  }
}

// The compounds, where whereAll found room for them and, for the rest, beside the site: each with the road round it.
function drawCompounds({ pen, where: { placed, none } }) {
  const groups = new Map();
  for (const c of [...placed, ...none]) {
    const g = groups.get(c.group) || [];
    g.push(c);
    groups.set(c.group, g);
  }
  for (const g of groups.values()) g.forEach((c, i) => {
    const { w, h } = c.shape, name = `${c.title}${g.length > 1 ? `, yard ${i + 1} of ${g.length}` : ''}`;
    const lines = [
      ...(c.lines || [`${plural(c.units, 'unit')} of ${f1(c.unitMW)} MW: ${f0(c.mw)} MW`]),
      `Compound ${f0(c.rect.x1 - c.rect.x0)} × ${f0(c.rect.y1 - c.rect.y0)} m`,
    ];
    if (c.from != null) lines.push(`Month ${c.from}${c.to != null ? ` to month ${c.to}, then removed` : ' onwards'}`);
    if (c.sharesWith) lines.push(`On land an engine yard takes in month ${c.sharesWith.from}`);
    if (c.off) lines.push('No room on the site: drawn beside it');
    const item = pen.thing({ name, kind: c.kind, from: c.from, to: c.to, lines, arr: c.shape.arr, off: !!c.off });
    const fr = placedFrame(c.rect, c.turn, w);
    if (!c.sharesWith) pen.with({ fr, layer: 'roads' }, () => {
      pen.ring({ x0: -MARGIN, x1: w + MARGIN, y0: -MARGIN, y1: h + MARGIN }, { x0: 0, x1: w, y0: 0, y1: h }, c.off ? 'flag' : 'asphalt', 0.1);
    });
    pen.with({ fr, layer: c.layer, item, from: c.from, to: c.to }, () => {
      c.shape.draw(pen);
      // Up to four yards of a kind carry a label each; more share one, on the middle yard.
      if (g.length <= 4 || i === Math.floor((g.length - 1) / 2)) {
        const text = g.length > 4 ? `${f0(g.reduce((t, x) => t + (x.units || 0), 0))} ${c.short.toLowerCase()}` : c.short;
        pen.label(text, w / 2, h / 2, Math.max(16, c.shape.topM + 8), c.off ? 'flag' : 'plant');
      }
    });
    // Before it is built, the land is a bare plot (a temporary yard may stand on it).
    if (c.from != null && !c.sharesWith) pen.with({ fr, layer: c.layer, to: c.from }, () => pen.flat(0, w, 0, h, 'pad', 0.11));
  });
}

// A road along the campus fence on each side that has plant beside it.
function drawFenceRoads({ pen, site: { grid: g }, fenceUV: F, where: { placed } }) {
  const some = (test) => placed.some((c) => test(c.rect));
  const onSite = (r) => {
    for (let v = r.y0 + 1; v < r.y1; v += g.cell) for (let u = r.x0 + 1; u < r.x1; u += g.cell) {
      const i = Math.floor((u - g.u0) / g.cell), j = Math.floor((v - g.v0) / g.cell);
      if (i < 0 || j < 0 || i >= g.nx || j >= g.ny || !g.env[i + j * g.nx]) return false;
    }
    return true;
  };
  const north = some((r) => r.y0 >= F.y1), top = F.y1 + (north ? 9 : 0);
  pen.with({ layer: 'roads' }, () => {
    for (const [wanted, r] of [
      [some((q) => q.x0 >= F.x1), { x0: F.x1 + 1, x1: F.x1 + 9, y0: F.y0, y1: top }],
      [some((q) => q.x1 <= F.x0), { x0: F.x0 - 9, x1: F.x0 - 1, y0: F.y0, y1: top }],
      [north, { x0: F.x0, x1: F.x1, y0: F.y1 + 1, y1: F.y1 + 9 }],
      [some((q) => q.y1 <= F.y0), { x0: F.x0, x1: F.x1, y0: F.y0 - 9, y1: F.y0 - 1 }],
    ]) {
      if (wanted && onSite(r)) pen.flat(r.x0, r.x1, r.y0, r.y1, 'asphalt', 0.12);
    }
  });
}

// The grid connection's label, which also names the entrance when the two are within 60 m.
function labelGridConnection({ pen, site, tidy, access, poc }) {
  const door = tidy ? tidy.entrance : access, together = access && Math.hypot(door[0] - poc[0], door[1] - poc[1]) <= 60;
  const text = `${together ? 'Entrance and grid connection' : 'Grid connection'}${site.points.poc.isDefault ? ' (default place)' : ''}`;
  pen.with({ layer: 'grid' }, () => pen.label(text, poc[0], poc[1], 16, 'point'));
}
