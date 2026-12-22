// One site scene with its roads and landscape, and a plant on the "Buildings on the site" plan. The Site page makes them
// when "Run site plan" is pressed (sitePlan.js, OPEN-QUESTIONS 365). Until 2026-12-22 every simulation laid out its leader
// here (OPEN-QUESTIONS 350); it no longer does. Space planning only. Pure: no page.

import { siteScene, campusForSite, releaseCampuses } from './siteScene.js';
import { onRunRelease } from '../../runCaches.js';
import { connectRoads } from './roadNet.js';
import { landscape } from './siteLandscape.js';

onRunRelease('site campuses', releaseCampuses); // known issue 78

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
  const tag = option && !option.own ? `#${option.rank}` : 'the site plan';
  // The generator yards: the option's standby sets, in the building design's yards.
  if (standby && model) {
    pl.pieces.forEach((p, k) => {
      if (p.kind !== 'yard') return;
      const n = standby.setsAt(p.building - 1), two = pl.pieces.filter((q) => q.kind === 'yard' && q.building === p.building).length > 1;
      ground[k] = { ...ground[k], name: n > 0 ? `${p.name}: ${two ? 'part of ' : ''}this building's ${n} standby sets of ${standby.unitMW.toLocaleString('en-GB', { maximumFractionDigits: 1 })} MW (${standby.name}, ${tag})` : `${p.name} (the building design's land; ${tag} has no standby sets here)` };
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
      ground.push({ name, label: i === 0 && !c.sharesWith ? c.short || '' : '', source, type: 'plant', areaM2: w * h, heightM: c.shape && c.shape.heightM != null ? c.shape.heightM : null, stackM: null, clearanceM: 0 });
      plant.push({ key: c.key, title: c.title, source, off: !!c.off, areaM2: w * h, from: c.from ?? null, to: c.to ?? null });
      if (c.off) extraXY.push(...[[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]].map((q) => site.toXYfromUV(q)));
    });
  }
  const ring = (r) => [[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]].map((q) => site.toXYfromUV(q));
  const ponds = (scene.ponds || []).map((r, i) => ({ key: `pond${i}`, className: 'sp-pond', rings: [ring({ x0: r.x0 + 6, y0: r.y0 + 6, x1: r.x1 - 6, y1: r.y1 - 6 })], title: 'Drainage pond' }));
  // The plan has no month slider: the 3D view's word for rented plant on later land is said for the plan.
  const notes = scene.notes.map((q) => (/month slider/.test(q.text) ? { ...q, text: q.text.replace(/ Move the month slider to see it\./, ' On this plan it is drawn over that yard; "Site" shows it month by month.') } : q));
  return {
    ...pl, res: { ...pl.res, layout: { ...pl.res.layout, placed }, bs: { ...pl.res.bs, ground } },
    roadShapes: [...ponds, ...pl.roadShapes], plant, plantOff: plant.filter((q) => q.off).length, extraXY,
    scene: { ...scene, notes },
  };
}
