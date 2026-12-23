// The Site page's own plan (owner, 2026-12-22, by voice: "I want the site tab to run independent from the rest of the
// simulation. So the user goes, designs a site with the number of buildings, and then we press run site plan ... And then it
// will flag whether everything fits or doesn't fit, whether the user wants to run with a full IT load or just a load that
// fits"; OPEN-QUESTIONS 365).
//
//  - The design is the page's own (inputs.siteDesign.plan): the buildings, the MW of IT in each, the grid connection, the
//    power plant and the batteries. What is not entered follows the study's inputs. No simulation input changes with it.
//  - "Run site plan" makes the plan (worker.js, useSitePlan.js): the campus on the site, the verdict, and, when it does not
//    all fit, the loads that do.
//  - The simulation gets a load only when the engineer presses one of the load buttons (studyWithLoad).
// Space planning only: nothing here is read by a run. Pure: no page.

import { TECH, normalizeInputs, buildSiteModel } from '../../engine/index.js';
import { phasingMode, MAX_BUILDINGS } from '../../engine/defaults.js';
import { voltageBand } from '../../engine/sizing.js';
import { designerModel, siteDesignOf } from './designerModel.js';
import { fitsAll, optionFor } from './siteScene.js';
import { sceneOf } from './leaderSite.js';

export const PLAN_PLANTS = Object.freeze([['none', 'None: grid only'], ['gasRecipHs', 'Gas engines, high-speed'], ['gasRecip', 'Gas engines, medium-speed'], ['gasTurbine', 'Gas turbines'], ['gasTurbineCc', 'Gas turbines, combined cycle'], ['fuelCell', 'Fuel cells']]);
export const PLAN_LIMITS = Object.freeze({ buildings: [1, MAX_BUILDINGS], mwEach: [1, 400], gridMW: [0, 5000], plantMW: [0, 5000], batteryMWh: [0, 20000], areaHa: [0.1, 5000] });
const SPARE_PER = 10; // one spare unit for each ten needed: the tool's own rule for standby sets, used here for the plant (judgement)
const num = (v) => (v === '' || v == null || !Number.isFinite(Number(v)) ? null : Number(v));
const within = (v, [lo, hi]) => Math.min(hi, Math.max(lo, v));

// The design as it stands: what the engineer entered, and the study's own figure for the rest. given: the entered keys.
export function planSpecOf(inputs) {
  const p = (inputs && inputs.siteDesign && inputs.siteDesign.plan) || {}, n = normalizeInputs(inputs);
  const phases = ((n.load && n.load.phases) || []).filter((q) => Number(q.itMW) > 0), it = phases.reduce((s, q) => s + Number(q.itMW), 0);
  const study = { buildings: Math.max(1, phases.length), mwEach: phases.length ? Math.round((it / phases.length) * 100) / 100 : 25, gridMW: Number(n.grid && n.grid.fullMW) || 0 };
  const pick = (k, d) => { const v = num(p[k]); return v == null ? d : within(v, PLAN_LIMITS[k]); };
  const spec = {
    buildings: Math.round(pick('buildings', study.buildings)), mwEach: pick('mwEach', study.mwEach), gridMW: pick('gridMW', study.gridMW),
    plant: PLAN_PLANTS.some(([k]) => k === p.plant) ? p.plant : 'gasRecipHs', plantMW: pick('plantMW', null), batteryMWh: pick('batteryMWh', 0),
    // The peak load of a MW of IT: the study's entered maximum PUE and any load outside it, as every simulation uses
    // (study finding B-13: the building design's own 1.5 was used, whatever was entered).
    peakFactor: Math.round(((Number(n.load && n.load.pueMax) || 1.5) + (Number(n.load && n.load.ancillaryFrac) || 0)) * 1000) / 1000,
    engines: p.engines === 'yards' ? 'yards' : 'halls', layout: p.layout === 'campus' ? 'campus' : 'each',
  };
  return { ...spec, itMW: spec.buildings * spec.mwEach, study: { ...study, itMW: it }, given: Object.keys(PLAN_LIMITS).filter((k) => num(p[k]) != null) };
}

const addMonths = (date, m) => { const [y, mo, d] = String(date).split('-').map(Number), k = y * 12 + (mo - 1) + m; return [String(Math.floor(k / 12)).padStart(4, '0'), String((k % 12) + 1).padStart(2, '0'), ...(d ? [String(d).padStart(2, '0')] : [])].join('-'); };
const monthsBetween = (a, b) => { const [y0, m0] = String(a).split('-').map(Number), [y1, m1] = String(b).split('-').map(Number); return (y1 - y0) * 12 + (m1 - m0); };

// The study's phases for another number of buildings: the first ones kept with their dates; more follow at the last step.
function phasesFor(phases, count, mwEach) {
  const list = (phases || []).filter((p) => Number(p.itMW) > 0), out = [];
  const last = list[list.length - 1] || {}, before = list[list.length - 2];
  const step = last.date && before && before.date ? Math.max(1, monthsBetween(before.date, last.date)) : 6; // 6 months: a judgement, with one phase or none
  for (let i = 0; i < count; i++) {
    const p = list[i] || { ...last, ...(last.date ? { date: addMonths(last.date, step * (i - list.length + 1)) } : {}) };
    const { name, ...rest } = p;
    out.push({ ...(list[i] && name != null ? { name } : {}), ...rest, itMW: mwEach });
  }
  return out;
}
// The study's inputs with another load: used for the drawing, and for the simulation when the engineer asks for it.
export function studyWithLoad(inputs, count, mwEach) {
  const n = normalizeInputs(inputs), same = (n.load.phases || []).filter((p) => Number(p.itMW) > 0);
  if (same.length === count && same.every((p) => Math.abs(Number(p.itMW) - mwEach) < 1e-6)) return inputs;
  const itMW = Math.round(count * mwEach * 1000) / 1000;
  // Automatic phasing (the Load page's number of buildings) or the table edited by hand, whichever the study uses.
  if (phasingMode(inputs.load) === 'auto') return { ...inputs, load: { ...inputs.load, itMW, buildings: count } };
  return { ...inputs, load: { ...inputs.load, itMW, phases: phasesFor(n.load.phases, count, mwEach) } };
}
export function planInputs(inputs, spec = planSpecOf(inputs), mwEach = spec.mwEach) {
  const out = studyWithLoad(inputs, spec.buildings, mwEach);
  return { ...out, grid: { ...out.grid, fullMW: spec.gridMW } };
}

// The on-site plant, MW: as entered, or what the grid connection does not carry at the study's peak load.
export function plantNeedMW(spec) {
  if (spec.plant === 'none') return 0;
  return spec.plantMW != null ? spec.plantMW : Math.max(0, spec.itMW * spec.peakFactor - spec.gridMW);
}
// The power plant of the design, in the shape the drawing reads an option in. own: it is not an option of a run.
function ownOption(spec, model, nInputs) {
  const n = spec.buildings, sets = model.block.generators.sets, needMW = plantNeedMW(spec), t = needMW > 0 ? TECH[spec.plant] : null;
  const dates = ((nInputs.load && nInputs.load.phases) || []).map((p) => p.date), starts = Array.from({ length: n }, (_, i) => (dates[0] && dates[i] ? Math.max(0, monthsBetween(dates[0], dates[i])) : 0));
  let prime = null;
  if (t) {
    const unitMW = t.p.unitMW, need = Math.ceil(needMW / unitMW - 1e-9), units = spec.plantMW != null ? need : need + Math.ceil(need / SPARE_PER), steps = [];
    for (let i = 0, had = 0; i < n; i++) { const upTo = Math.round((units * (i + 1)) / n), k = upTo - had; had = upTo; if (k <= 0) continue; const s = steps.find((q) => q.month === starts[i]); if (s) s.units += k; else steps.push({ month: starts[i], units: k }); }
    prime = { role: 'prime', tech: spec.plant, unitMW, units, mw: units * unitMW, needMW, availMonth: starts[0], steps };
  }
  return {
    id: 'site-plan', own: true, name: t ? `${t.name}, ${Math.round(prime.mw).toLocaleString('en-GB')} MW` : 'Grid only', siteFit: null, v: { C1: 'none', C17: model.P.subType, C4: spec.plant },
    sizing: {
      grid: { band: voltageBand(null, spec.gridMW), fullMW: spec.gridMW }, prime, bridge: null, storage: { mwh: spec.batteryMWh },
      backup: { tech: 'backupHvo', units: sets * n, unitMW: model.P.genMWe, mw: sets * n * model.P.genMWe, unitsByPhase: Array.from({ length: n }, () => sets), fuelM3: 0, autonomyH: model.P.autonomy, bessMWh: 0, availMonth: starts[0] },
      energise: { starts, planned: starts },
    },
  };
}

// Everything a plan is made from, as one string: a plan on screen is out of date when this has changed.
export function planKeyOf(inputs, optionId = null) {
  const { fitLoad, fitted, ...site } = (inputs && inputs.site) || {}; void fitLoad; void fitted;
  const { study, given, ...spec } = planSpecOf(inputs); void study; void given;
  const P = inputs.project || {}, phases = (planInputs(inputs).load.phases || []).map((p) => p.date || null);
  return JSON.stringify([site, siteDesignOf(inputs), spec, phases, P.lat, P.lon, optionId]);
}

// A run's option for another IT load; its standby sets are then shared evenly between the buildings.
function scaled(option, k) {
  if (Math.abs(k - 1) < 1e-9) return option;
  const o = optionFor(option, k, 1), b = o.sizing.backup;
  if (!b) return o;
  const { unitsByPhase, ...backup } = b; void unitsByPhase;
  return { ...o, sizing: { ...o.sizing, energise: option.sizing.energise, backup } };
}

const lean = (inputs) => { const { siteImage, ...rest } = inputs; void siteImage; return rest; };
// The scene without the drawing functions of its compounds, so a worker can hand it over.
const plain = (c) => { if (!c.shape) return c; const { draw, ...shape } = c.shape; void draw; return { ...c, shape }; };
const handOver = (s) => (s && s.ok ? { ...s, compounds: s.compounds.map(plain), ...(s.limit ? { limit: { ...s.limit } } : {}) } : s);

// Makes the plan. option: an option of the last run whose power plant to draw (its run's IT load in optionIT), or null for
// the design's own. onStep(text): what it is doing. Returns { key, inputs, spec, option, model figures, scene, verdict }.
export function makeSitePlan(inputs0, { option = null, optionIT = null, optionId = null, onStep = () => {}, onScene = () => {} } = {}) {
  const inputs = lean(inputs0), key = planKeyOf(inputs, optionId), spec = planSpecOf(inputs), n = normalizeInputs(planInputs(inputs, spec)), site = buildSiteModel(n), design = siteDesignOf(inputs);
  const areaHa = site.areas && site.areas.grossM2 > 0 ? site.areas.grossM2 / 1e4 : null, model = designerModel(n, design, areaHa);
  const head = { key, inputs, optionId, spec, areaHa, siteName: site.boundary && site.boundary.fromArea ? 'area' : 'outline' };
  if (!model.ok) return { ...head, ok: false, errors: model.errors };
  if (!areaHa) return { ...head, ok: false, errors: { site: 'The site has no area. Enter an area, or draw an outline.' } };
  // The plant for a load: the design's own is worked out again; a run's option is scaled with the IT load.
  const plantFor = (sp, m, nn) => (option ? scaled(option, sp.itMW / (optionIT || spec.itMW)) : ownOption(sp, m, nn));
  onStep('Placing the buildings, the plant, the roads and the ponds');
  const mine = plantFor(spec, model, n), scene = sceneOf({ site, model, option: mine, nInputs: n, engines: spec.engines, layout: spec.layout });
  if (!scene.ok) return { ...head, ok: false, errors: { site: 'The site has no room to draw.' } };
  const L = scene.limit || null, off = [...new Set(scene.compounds.filter((c) => c.off).map((c) => c.title))];
  const fits = spec.layout === 'each' ? !!(L && L.complete) : !!(scene.fits && !off.length && scene.pondsDone);
  const out = { ...head, ok: true, model: { mwEach: model.campus.mwEach, facFactor: model.P.facFactor, needHa: model.needHa }, option: mine, scene: handOver(scene), fits, checks: checksOf(spec, scene, model, areaHa, fits), loads: { full: { count: spec.buildings, mwEach: spec.mwEach, mw: spec.itMW } }, pending: !fits };
  if (fits) return out;
  onScene(out);
  // Fewer buildings of the size designed: what the plan shows on the site.
  if (L && L.buildings > 0) out.loads.fewer = { count: L.buildings, mwEach: spec.mwEach, mw: L.buildings * spec.mwEach };
  // The same number of buildings, each smaller (the owner's choice of 2026-12-21, OPEN-QUESTIONS 356), now with the plant.
  onStep('Working out the IT load that fits');
  const all = (mwEach) => {
    const sp = { ...spec, mwEach, itMW: mwEach * spec.buildings }, nn = normalizeInputs(planInputs(inputs, spec, mwEach)), m = designerModel(nn, design, areaHa);
    // A plant size the engineer entered is for the full load, so it goes down with the load.
    if (sp.plantMW != null) sp.plantMW *= mwEach / spec.mwEach;
    sp.batteryMWh *= mwEach / spec.mwEach;
    return m.ok && fitsAll({ site, model: m, option: plantFor(sp, m, nn), nInputs: nn, engines: spec.engines, layout: spec.layout });
  };
  const each = largestThatFits(spec.mwEach, all);
  if (each > 0) out.loads.smaller = { count: spec.buildings, mwEach: each, mw: each * spec.buildings };
  return { ...out, pending: false };
}

const STEP_MW = 0.5;
// The largest size, to 0.5 MW, below the one designed at which everything fits; 0 when none does.
function largestThatFits(mwEach, ok) {
  let lo = Math.round(PLAN_LIMITS.mwEach[0] / STEP_MW), hi = Math.ceil(mwEach / STEP_MW - 1e-9);
  if (lo >= hi || !ok(lo * STEP_MW)) return 0;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (ok(mid * STEP_MW)) lo = mid; else hi = mid; }
  return lo * STEP_MW;
}

const f0 = (x) => Math.round(x).toLocaleString('en-GB'), f1 = (x) => x.toLocaleString('en-GB', { maximumFractionDigits: 1 });
// What the verdict lists: each kind of thing the site must hold, and whether it does. Flags, never limits.
function checksOf(spec, scene, model, areaHa, fits) {
  const L = scene.limit || null, on = L ? L.buildings : scene.fits ? spec.buildings : null, short = L && L.buildings > 0 && L.buildings < L.wanted ? ` for ${L.buildings === 1 ? 'that building' : `those ${L.buildings}`}` : '';
  const off = scene.compounds.filter((c) => c.off), rows = [];
  rows.push({ key: 'buildings', ok: L ? L.complete : !!scene.fits, text: L ? `${on} of ${L.wanted} buildings on the site with all they need` : scene.fits ? `All ${spec.buildings} buildings inside the fence, on the site` : 'The fenced campus reaches outside the land that can be built on' });
  const ran = !L || L.buildings > 0;
  if (scene.compounds.length) rows.push({ key: 'plant', ok: ran && !off.length, text: !ran ? 'No room for the power plant with even one building' : off.length ? `No room for ${[...new Set(off.map((c) => c.title.toLowerCase()))].join(', ')}` : `Power plant and grid substation all on the site${short}` });
  rows.push({ key: 'ponds', ok: !!scene.pondsDone && ran, text: `Drainage ponds: ${f1(scene.pondM2 / 1e4)} ha of the ${f1(scene.pondWantM2 / 1e4)} ha needed${short}` });
  if (!fits) rows.push({ key: 'land', ok: model.needHa <= areaHa, text: `Land: the buildings and their share of the campus need about ${f0(model.needHa)} ha before the power plant; the site has ${f0(areaHa)} ha` });
  return rows;
}
