// "Run with the IT load that fits" (owner, 2026-12-21; OPEN-QUESTIONS 356). When the tick box is on and the site has an
// outline, the run is given the largest load at which every building of the study still fits: the same number of
// buildings, each smaller. "Fits" is the Site tab's own test before a run (siteScene.js): every building, the campus
// substation and the drainage ponds on the buildable area. The power plant is not in the test: there is no option
// until the run. The typed load is never changed: the run gets a copy, which also records what was typed.
import { normalizeInputs, siteKey } from '../../engine/index.js';
import { designerModel, siteDesignOf } from './designerModel.js';
import { siteScene } from './siteScene.js';
import { placeEachOnSite } from './campusOnSite.js';

const STEP_MW = 0.5; // the fitted building size is found to 0.5 MW
const MIN_MW = 1; // the building design's smallest building

const complete = (c, n) => c.ok && c.placedBuildings === n && c.substationOnSite && !c.compounds.some((q) => q.off) && c.pondsDone;

// site: the site model of the typed inputs. Returns null when there is nothing to test.
export function fitForSite(inputs, site) {
  if (!inputs || !inputs.site || !inputs.site.boundary) return null;
  const n0 = normalizeInputs(inputs), design = siteDesignOf(inputs);
  const areaHa = site.areas && site.areas.grossM2 > 0 ? site.areas.grossM2 / 1e4 : null;
  const phases = (n0.load.phases || []).filter((p) => Number(p.itMW) > 0);
  const count = phases.length, typedMW = phases.reduce((s, p) => s + Number(p.itMW), 0);
  if (!count || !(typedMW > 0)) return null;
  const key = `${siteKey(n0)}|${JSON.stringify(design)}|${phases.map((p) => Number(p.itMW)).join(",")}`;
  if (cache.has(key)) return cache.get(key);
  const out = search(site, n0, design, areaHa, phases, typedMW);
  cache.set(key, out);
  while (cache.size > 8) cache.delete(cache.keys().next().value);
  return out;
}

const cache = new Map();

function search(site, n0, design, areaHa, phases, typedMW) {
  const count = phases.length, typedEach = typedMW / count, g = site.grid;
  let cells = 0;
  for (let q = 0; q < g.env.length; q++) if (g.env[q]) cells += 1;
  const buildableM2 = cells * g.cell * g.cell;
  const at = (mwEach) => {
    const k = mwEach / typedEach;
    const n = { ...n0, load: { ...n0.load, itMW: typedMW * k, phases: phases.map((p) => ({ ...p, itMW: Number(p.itMW) * k })) } };
    return { n, model: designerModel(n, design, areaHa) };
  };
  // The quick test: the plots are smaller in total than the buildable area, and each finds its own place.
  const places = (mwEach) => {
    const { model } = at(mwEach);
    if (!model.ok) return false;
    const ex = model.block.block.extent;
    if (count * (ex.x1 - ex.x0) * (ex.y1 - ex.y0) > buildableM2) return false;
    const p = placeEachOnSite(site, model);
    return !!p && p.placed === count && p.substationPlaced;
  };
  // The full test, as the Site tab draws it (the drainage ponds too).
  const holds = (mwEach) => {
    if (!places(mwEach)) return false;
    const { n, model } = at(mwEach);
    return complete(siteScene({ site, model, option: null, nInputs: n, engines: "halls", layout: "each" }), count);
  };
  const out = { count, typedMW, typedEach };
  if (holds(typedEach)) return { ...out, fits: true, mwEach: typedEach, fittedMW: typedMW };
  const none = { ...out, fits: false, mwEach: 0, fittedMW: 0 };
  const first = Math.round(MIN_MW / STEP_MW);
  let lo = first, hi = Math.ceil(typedEach / STEP_MW);
  if (first >= hi || !places(first * STEP_MW)) return none;
  // Bisection on the quick test (lo passes, hi does not), then down until the full test passes too.
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (places(mid * STEP_MW)) lo = mid; else hi = mid; }
  while (lo >= first && !holds(lo * STEP_MW)) lo -= Math.max(1, Math.round(lo * 0.04));
  if (lo < first) return none;
  const mwEach = lo * STEP_MW;
  return { ...out, fits: false, mwEach, fittedMW: mwEach * count };
}

// The inputs a run is given. Unchanged unless the tick box is on, the outline exists and a smaller load fits.
export function withFittedLoad(inputs, fit) {
  if (!inputs.site || inputs.site.fitLoad !== true || !fit || fit.fits || !(fit.fittedMW > 0)) return inputs;
  const k = fit.fittedMW / fit.typedMW, L = inputs.load || {};
  const load = { ...L, itMW: fit.fittedMW };
  if (Array.isArray(L.phases)) load.phases = L.phases.map((p) => ({ ...p, itMW: (Number(p.itMW) || 0) * k }));
  const fitted = { typedMW: fit.typedMW, fittedMW: fit.fittedMW, count: fit.count, mwEach: fit.mwEach };
  return { ...inputs, load, site: { ...inputs.site, fitted } };
}
