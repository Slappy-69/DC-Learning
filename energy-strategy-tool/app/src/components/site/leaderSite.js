// The leader's site, made at the end of every run (owner, 2026-12-19, 14:05 local: "Make the site tab support
// infrastructure adapt to what the best option rank is and automatically create it during the run"; OPEN-QUESTIONS 350).
//
// After the ranking, the run lays out its leader (the option ranked first) once, and keeps it with the run:
//  - the run's own layout of the leader ("Campus layout"), when the run itself skipped it (a large campus, work package 13);
//  - the leader's supporting infrastructure on the site in 3D ("Site in 3D": each building on its own, the engines beside
//    the halls they serve, the view's first settings);
//  - the leader's supporting infrastructure round the designed campus placed as one block ("Buildings on the site").
// The Site tab then opens on them at once. Another option, picked on the Site tab, is laid out when it is picked, as before.
//
// Space planning only (OPEN-QUESTIONS 296): this runs after the ranking and feeds nothing back. No score, rank, cost, PDF
// figure, site fit of the run or ground-solar land reads it. What finds no room is drawn beside the site and flagged; the
// leader's plant is never resized (flag, never enforce).
//
// Kept on the run object (run.siteLeader), so it goes when the run goes: no cache of its own. Pure: no page.

import { normalizeInputs, buildSiteModel, layoutForOption } from '../../engine/index.js';
import { rebuildOption } from '../../engine/detail.js';
import { designerModel, siteDesignOf } from './designerModel.js';
import { siteScene, campusForSite, releaseCampuses } from './siteScene.js';
import { onRunRelease } from '../../runCaches.js';
import { connectRoads } from './roadNet.js';
import { landscape } from './siteLandscape.js';

onRunRelease('site campuses', releaseCampuses); // known issue 78

// The leader: the option ranked first by the run, as the results show it.
export function leaderOf(run) {
  if (!run || !Array.isArray(run.options) || !run.options.length) return null;
  return run.options.reduce((a, b) => (b.rank < a.rank ? b : a));
}

// What a scene is made from, as one string: the site, the campus of the main inputs (its phases and the site's area), the
// building design, the option and its site fit, and the view's switches. Two scenes with the same key are the same.
export function sceneKey({ site, nInputs, design, optionId, fitStatus = '', engines, layout }) {
  const phases = ((nInputs && nInputs.load && nInputs.load.phases) || []).map((p) => [Number(p.itMW) || 0, p.date || null]);
  const areaHa = site && site.areas && site.areas.grossM2 > 0 ? site.areas.grossM2 / 1e4 : Number(nInputs && nInputs.site && nInputs.site.areaHa) || 0;
  return JSON.stringify([site ? site.key : '', phases, Math.round(areaHa * 1e4), design || null, optionId || null, fitStatus || '', engines, layout]);
}

// The two views that draw the leader's plant, with the settings they open with.
export const LEADER_VIEWS = Object.freeze([
  { view: 'site3d', engines: 'halls', layout: 'each' },
  { view: 'onsite', engines: 'yards', layout: 'campus' },
]);

// One scene, as the Site tab draws it: "each" is the suggested campus with its MW IT limit (campusForSite).
export function sceneOf({ site, model, option, nInputs, engines, layout }) {
  const scene = layout === 'each' ? campusForSite({ site, model, option, nInputs, engines }) : siteScene({ site, model, option, nInputs, engines, layout });
  return withRoads(scene, site);
}
// The scene's roads joined up to the entrance (roadNet.js), then its landscape (siteLandscape.js).
export function withRoads(scene, site) {
  const acc = site.points.access && site.points.access[0];
  const ring = site.boundary.uv, door = acc ? site.toUV(acc.xy) : null, noGo = (site.exclusions || []).filter((x) => x.hard).map((x) => x.uv);
  return landscape(connectRoads(scene, ring, door, noGo), ring, door, noGo);
}

// The scene the run made, if it is the one asked for; otherwise null (the view makes its own).
export function madeScene(run, key) {
  const s = run && run.siteLeader;
  return s && s.scenes && Object.prototype.hasOwnProperty.call(s.scenes, key) ? s.scenes[key] : null;
}

// The run's own layout of the leader, if the run made it for this site; otherwise null.
export function madeLayout(run, site, option) {
  const s = run && run.siteLeader;
  return s && s.layout && option && s.optionId === option.id && site && s.siteKey === site.key ? s.layout : null;
}

// Lays out the leader of a finished, ranked run. rawInputs: the inputs the run was asked for (they hold the building
// design, which the run's own inputs leave out). Returns { optionId, siteKey, layout, scenes, ms } or null with no
// options; a building design that needs a correction gives no scenes (the views say what to correct).
export function makeLeaderSite(run, rawInputs, { now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) } = {}) {
  const t0 = now();
  const lead = leaderOf(run);
  if (!lead) return null;
  const option0 = lead.light ? rebuildOption(run, lead) : lead;
  const nIn = normalizeInputs(run.inputs || rawInputs);
  const site = buildSiteModel(nIn);
  // The run's own layout, as the "Campus layout" view would make it on opening (the run skipped it for a large campus).
  const layout = option0.siteFit && option0.siteFit.skipped ? layoutForOption(site, nIn, option0) : null;
  const fit = layout ? layout.siteFit : option0.siteFit;
  const option = fit && option0.siteFit !== fit ? { ...option0, siteFit: fit } : option0;
  const design = siteDesignOf(rawInputs || {});
  const areaHa = site.areas && site.areas.grossM2 > 0 ? site.areas.grossM2 / 1e4 : null;
  const model = designerModel(nIn, design, areaHa);
  const scenes = {};
  const times = {};
  if (model.ok && site.areas && site.areas.grossM2 > 0) {
    for (const v of LEADER_VIEWS) {
      const t = now();
      const key = sceneKey({ site, nInputs: nIn, design, optionId: lead.id, fitStatus: fit ? fit.status : '', engines: v.engines, layout: v.layout });
      scenes[key] = sceneOf({ site, model, option, nInputs: nIn, engines: v.engines, layout: v.layout });
      times[v.view] = Math.round(now() - t);
    }
  }
  return { optionId: lead.id, rank: lead.rank, siteKey: site.key, layout, scenes, times, ms: Math.round(now() - t0) };
}

// ---- The option's plant on the "Buildings on the site" plan (OPEN-QUESTIONS 350) ---------------------------------------
// pl: placeCampusOnSite(site, model); scene: the option's scene with the campus as one block and the engines in yards (it
// places the campus the same way, so the plant stands on the land the fenced campus leaves). Adds each compound of the
// option (grid substation, gas reception, engines, turbines or fuel cells, batteries, fuel store, rented plant) to the
// plan's blocks, flagged when it finds no room on the site (drawn beside it); names each generator yard with the option's
// standby sets; gives the drainage ponds as shapes under the blocks. Returns a new placement; pl is not changed.
const SOURCE_OF = { gridSub: 'grid', gas: 'gas', bess: 'bess', fuel: 'fuel' };
export function plantOnPlan(pl, scene, site, { model = null, option = null, standby = null } = {}) {
  if (!pl || !scene || !scene.ok) return pl;
  const placed = pl.res.layout.placed.slice(), ground = pl.res.bs.ground.slice(), plant = [], extraXY = [];
  const tag = option ? `#${option.rank}` : 'the option';
  // The generator yards: the option's standby sets, in the building design's yards.
  if (standby && model) {
    pl.pieces.forEach((p, k) => {
      if (p.kind !== 'yard') return;
      const n = standby.setsAt(p.building - 1), two = pl.pieces.filter((q) => q.kind === 'yard' && q.building === p.building).length > 1;
      ground[k] = {
        ...ground[k],
        name: n > 0
          ? `${p.name}: ${two ? 'part of ' : ''}this building's ${n} standby sets of ${standby.unitMW.toLocaleString('en-GB', { maximumFractionDigits: 1 })} MW (${standby.name}, ${tag})`
          : `${p.name} (the building design's land; ${tag} has no standby sets here)`,
      };
    });
  }
  const groups = new Map();
  for (const c of scene.compounds) { const g = groups.get(c.group) || []; g.push(c); groups.set(c.group, g); }
  for (const [, g] of groups) {
    g.forEach((c, i) => {
      const r = c.rect, w = r.x1 - r.x0, h = r.y1 - r.y0;
      const source = SOURCE_OF[c.key] || (c.tech === 'fuelCell' ? 'fuelCell' : c.gas ? 'gas' : 'diesel');
      const when = [c.from != null && Number.isFinite(c.from) ? `from month ${c.from}` : null, c.to != null && Number.isFinite(c.to) ? `until month ${c.to}` : null].filter(Boolean).join(', ');
      const what = (c.lines && c.lines[0]) || (c.units ? `${c.units} units of ${(c.unitMW || 0).toLocaleString('en-GB', { maximumFractionDigits: 2 })} MW` : '');
      const name = `${c.title}${g.length > 1 ? `, ${i + 1} of ${g.length}` : ''}${what ? `: ${what}` : ''}${when ? `, ${when}` : ''}${c.sharesWith ? '; on land a later yard takes' : ''} (${tag})${c.off ? '. No room on the site: drawn beside it' : ''}`;
      placed.push({ index: ground.length, x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, broken: c.off ? [{ rule: 'no room on the site: drawn beside it' }] : [] });
      // One label for each kind of plant (the first yard), none on rented plant standing on a later yard's land.
      ground.push({
        name, label: i === 0 && !c.sharesWith ? c.short || '' : '', source, type: 'plant', areaM2: w * h,
        heightM: c.shape && c.shape.heightM != null ? c.shape.heightM : null, stackM: null, clearanceM: 0,
      });
      plant.push({ key: c.key, title: c.title, source, off: !!c.off, areaM2: w * h, from: c.from ?? null, to: c.to ?? null });
      if (c.off) extraXY.push(...[[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]].map((q) => site.toXYfromUV(q)));
    });
  }
  const ring = (r) => [[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]].map((q) => site.toXYfromUV(q));
  const ponds = (scene.ponds || []).map((r, i) => ({ key: `pond${i}`, className: 'sp-pond', rings: [ring({ x0: r.x0 + 6, y0: r.y0 + 6, x1: r.x1 - 6, y1: r.y1 - 6 })], title: 'Drainage pond' }));
  // The plan has no month slider: the 3D view's word for rented plant on later land is said for the plan.
  const notes = scene.notes.map((q) => (/month slider/.test(q.text)
    ? {
      ...q,
      text: q.text.replace(
        / Move the month slider to see it\./, ' On this plan it is drawn over that yard; "Site in 3D" shows it month by month.'
      ),
    }
    : q));
  return {
    ...pl, res: { ...pl.res, layout: { ...pl.res.layout, placed }, bs: { ...pl.res.bs, ground } },
    roadShapes: [...ponds, ...pl.roadShapes], plant, plantOff: plant.filter((q) => q.off).length, extraXY,
    scene: { ...scene, notes },
  };
}
