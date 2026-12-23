// The sizing search (work package 44; owner's option B, OPEN-QUESTIONS 2; decisions A to E of 2026-12-08; Claude's
// readings, OPEN-QUESTIONS 304).
//
// The run screens the menu as before and ranks it. Then the search takes the best technology mixes of the menu, in rank
// order. A mix is a menu option with its sizes left open: the battery's power and hours (C12), the PPA coverage (C14) and
// the shares of the solar and the turbines the menu would fit (SZ, sizeparts.js). Every other choice stays as the menu
// option has it, so the search uses only the technologies the engineer ticked (decision B). For each mix it runs a compass
// search on a fixed grid of sizes (SEARCH_DEFAULTS in defaults.js), starting from the menu's best size of that mix: try
// one step up and down on each size, move to the best size if it is better, halve the steps when none is, stop when the
// steps are one grid step and nothing is better, or when the mix has used its share of the count limit (decision C: a
// count limit, so the same inputs always give the same answer). Each size tried goes through the run's own per-option
// chain (option.js), so its figures come from the same sizing rules, dispatch and yearly ledger as every menu option.
//
// "Better" is the run's own order (decision A): the rank group first (adequacy, buildability, resilience, IT powered,
// on time), then the weighted score, measured on the scales of the menu's ranking so that two sizes of one mix compare as
// the ranked list would compare them. The best few sizes of each mix (decision D; the menu's own sizes count among them
// when they are as good) join the list as options; every menu option stays, unchanged, as the cross-check (decision E),
// and "Menu sizes only" (settings.sizingMethod) gives the menu alone. The whole list is then scored again, so the ranking,
// the trade-off view and every card read the searched options like any other. Nothing is hidden or resized: a size with
// a flag is tried and kept like any other (brief §2, principle 5). Pure: no UI, no browser APIs.

import { registryValue, choiceLabel, realismOn } from './defaults.js';
import { choiceKey, optionName, NA, canonical } from './generator.js';
import { evaluateOption } from './option.js';
import { effectiveWeights, scoreLikeRun, scoreOptions } from './scoring.js';
import { strategyOf } from './cards.js';
import { hashString } from './prng.js';
import { dispatchKey } from './dispatch.js';
import { blockSetKey } from './blocks.js';
import { bessOf, sharesOf, sharesString } from './sizeparts.js';
import { STAGE } from './runlog.js';

export const SEARCH_SETTING_LABEL = 'a setting to be tuned';
// The site fit of a size tried without a layout (the site-fit penalty off: site fit cannot change the ranking).
export const SEARCH_NOT_LAID_OUT = 'Not laid out in the run: sized by the search, and site fit does not change the ranking while the site-fit penalty is off. The Site page can draw the option’s plant.';

export function searchCount(inputs) {
  const n = Number(inputs && inputs.settings ? inputs.settings.searchCount : NaN);
  return Number.isFinite(n) ? Math.max(0, Math.round(n)) : 2000;
}
export function searchOn(inputs) {
  return !!(inputs && inputs.settings && inputs.settings.sizingMethod === 'search') && searchCount(inputs) > 0;
}

const steps = () => ({
  bess: registryValue('search.bessPctStep'), hours: registryValue('search.bessHoursMax'), ppa: registryValue('search.ppaPctStep'),
  share: registryValue('search.shareStep'), perMix: registryValue('search.perMix'), best: registryValue('search.bestPerMix'),
});

// The mix of an option: its choices with the sizes left open.
export function mixKeyOf(v) {
  const m = { ...v };
  if (bessOf(v.C12)) m.C12 = 'sized';
  if (v.C13 && v.C13 !== 'none' && v.C13 !== NA) m.C14 = 'sized';
  delete m.SZ;
  return choiceKey(m);
}

// The sizes the search may change for a mix, each a grid from lo to hi in steps.
function dimsOf(v, inputs) {
  const S = steps();
  const d = [];
  if (v.C10 === 'roof' || (v.C10 === 'roofGround' && inputs.site && inputs.site.pvGroundHa > 0)) d.push({ id: 'pv', lo: S.share, hi: 100, step: S.share });
  if (v.C11 === 'fit' || v.C11 === 'offsite') d.push({ id: 'wt', lo: S.share, hi: 100, step: S.share });
  if (bessOf(v.C12)) { d.push({ id: 'bp', lo: S.bess, hi: 100, step: S.bess }); d.push({ id: 'bh', lo: 1, hi: Math.max(1, Math.min(9, Math.round(S.hours))), step: 1 }); }
  if (v.C13 && v.C13 !== 'none' && v.C13 !== NA) d.push({ id: 'ppa', lo: S.ppa, hi: 100, step: S.ppa });
  return d;
}
const levels = (d) => Math.floor((d.hi - d.lo) / d.step + 1e-9) + 1;
const valueAt = (d, i) => Math.min(d.hi, d.lo + i * d.step);
const indexOf = (d, x) => Math.max(0, Math.min(levels(d) - 1, Math.round((x - d.lo) / d.step)));

function readDim(v, id) {
  const b = bessOf(v.C12), sh = sharesOf(v);
  switch (id) {
    case 'bp': return b ? b.pct : 0;
    case 'bh': return b ? b.h : 0;
    case 'ppa': return Number(v.C14) || 0;
    case 'pv': return sh.pv;
    case 'wt': return sh.wt;
    default: return 0;
  }
}
function pointOf(v, dims) { return dims.map((d) => indexOf(d, readDim(v, d.id))); }

// The choice vector of a grid point: the mix's choices with the sizes of the point.
function applyPoint(base, dims, x) {
  const v = { ...base };
  let b = bessOf(base.C12);
  const sh = sharesOf(base);
  dims.forEach((d, k) => {
    const val = valueAt(d, x[k]);
    if (d.id === 'bp') b = { ...b, pct: val };
    else if (d.id === 'bh') b = { ...b, h: val };
    else if (d.id === 'ppa') v.C14 = String(val);
    else if (d.id === 'pv') sh.pv = val;
    else if (d.id === 'wt') sh.wt = val;
  });
  if (b) v.C12 = `${b.h}h${b.pct}`;
  const s = sharesString(sh);
  if (s) v.SZ = s; else delete v.SZ;
  return v;
}

// The order the ranked list uses (scoring.js): the rank group, then the weighted score on the menu ranking's scales.
export function objectiveOf(o, ref) {
  const r = scoreLikeRun(o, ref.scoring, ref.inputs);
  return { g: r.group, s: r.line };
}
const better = (a, b) => (a.g !== b.g ? a.g > b.g : a.s > b.s + 1e-9);
const order = (a, b) => (a.obj.g !== b.obj.g ? b.obj.g - a.obj.g : Math.abs(a.obj.s - b.obj.s) > 1e-9 ? b.obj.s - a.obj.s : a.key < b.key ? -1 : a.key > b.key ? 1 : 0);

// The plan: which mixes, from which menu size, with what share of the count limit. From the ranked menu (full or light
// records: only the choices, the rank and the figures the ranking reads are used).
function searchPlan(options, scoring, inputs) {
  const S = steps();
  const N = searchCount(inputs);
  const ref = { scoring, inputs };
  const ranked = options.slice().sort((a, b) => a.rank - b.rank);
  const mixes = new Map();
  const orderOfMixes = [];
  for (const o of ranked) {
    const k = mixKeyOf(o.v);
    let m = mixes.get(k);
    if (!m) { m = { key: k, start: o, members: [] }; mixes.set(k, m); orderOfMixes.push(m); }
    m.members.push(o);
  }
  const searchable = [];
  for (const m of orderOfMixes) { const dims = dimsOf(m.start.v, inputs); if (dims.length) searchable.push({ ...m, dims }); }
  // Every mix with a size to search, best first: the stage searches them in this order, each with at most perMix sizes,
  // until the count limit is used (searchStage).
  const R = realismOn(inputs), menuKeys = new Set(mixes.keys());
  const jobs = searchable.map((m) => {
    const base = m.start.v;
    // Work package 50: the sizes whose smallest step means "none is better", when the menu holds the same mix without that
    // battery or that PPA (searchJobSteps).
    const floors = !R ? [] : m.dims.map((d, k) => ({ d, k })).filter(({ d }) => (d.id === 'bp' && menuKeys.has(mixKeyOf(canonical({ ...base, C12: 'none' })))) || (d.id === 'ppa' && menuKeys.has(mixKeyOf(canonical({ ...base, C13: 'none' }))))).map(({ k }) => k);
    const known = [];
    for (const o of m.members) {
      const x = pointOf(o.v, m.dims);
      // A menu size counts as tried only where the grid holds it exactly (an entered coverage off the 5 % grid does not).
      if (choiceKey(applyPoint(base, m.dims, x)) === o.key) known.push({ x, id: o.id, key: o.key, obj: objectiveOf(o, ref) });
    }
    return { mix: m.key, mixShort: `M${(hashString(m.key) >>> 0).toString(36).toUpperCase()}`, base, floors, dims: m.dims, start: pointOf(base, m.dims), startId: m.start.id, startRank: m.start.rank, startName: m.start.name, startObj: objectiveOf(m.start, ref), known };
  });
  return { jobs, ref, countLimit: N, perMix: Math.max(1, Math.round(S.perMix)), best: Math.max(1, Math.round(S.best)), mixes: orderOfMixes.length, mixesSearchable: searchable.length };
}

// One option record, as the run builds it (run.js stage 12).
export function recordOf(v, e, modelLabel, inputs = null) {
  const key = choiceKey(v);
  return {
    id: `O${(hashString(key) >>> 0).toString(36).toUpperCase()}`, key, v, archetype: null, archetypeName: null, custom: false, pinned: false,
    name: optionName(v, e.sz), sizing: e.sz, dispatchKey: dispatchKey(e.cfg), dispatch: e.disp, ttp: e.ttp, eco: e.eco, carbon: e.carb, resilience: e.res, flags: e.flags, deliv: e.deliv, unmet: e.unmet, adequacy: e.adequacy,
    siteFit: e.siteFit, layoutKey: e.bs ? blockSetKey(e.bs) : null,
    model: modelLabel, ...(inputs ? strategyOf(inputs, { v, sizing: e.sz, dispatch: e.disp, deliv: e.deliv }) : {}),
  };
}

// The sizes of an option in words (the option detail's "Sizing search" section).
function sizeWords(o) {
  const v = o.v, sz = o.sizing || {};
  const out = {};
  const b = bessOf(v.C12);
  if (b) out.battery = `${b.h} h at ${b.pct} %${sz.bess && sz.bess.mw > 0 ? ` (${Math.round(sz.bess.mw * 10) / 10} MW, ${Math.round(sz.bess.mwh * 10) / 10} MWh)` : ''}`;
  if (v.C13 && v.C13 !== 'none' && v.C13 !== NA) out.ppa = `${choiceLabel('C13', v.C13)}, ${Number(v.C14)} %`;
  const sh = sharesOf(v);
  if (v.C10 === 'roof' || v.C10 === 'roofGround') out.solar = `${sh.pv} %${sz.solarMWp > 0 ? ` (${Math.round(sz.solarMWp * 10) / 10} MWp)` : ''}`;
  if (v.C11 === 'fit' || v.C11 === 'offsite') out.wind = `${sh.wt} %${sz.windTurbines > 0 ? ` (${sz.windTurbines} turbine${sz.windTurbines === 1 ? '' : 's'})` : ''}`;
  return out;
}
const WHAT = { battery: 'Battery', ppa: 'PPA coverage', solar: 'Solar (share of what the menu fits)', wind: 'Wind (share of the turbines that fit)' };

// One mix's compass search. evalAt(x) evaluates a grid point and returns { rec, obj }. Yields after each size tried.
function* compass(job, ref, cap, evalAt) {
  const seen = new Map();
  for (const k of job.known) seen.set(k.x.join(','), { x: k.x, obj: k.obj, id: k.id, key: k.key, rec: null });
  let evals = 0;
  const at = function* (x) {
    const pk = x.join(',');
    let c = seen.get(pk);
    if (!c) {
      const rec = evalAt(x);
      c = { x, obj: objectiveOf(rec, ref), id: rec.id, key: rec.key, rec };
      seen.set(pk, c);
      evals++;
      yield;
    }
    return c;
  };
  let x = job.start.slice();
  let best = yield* at(x);
  let st = job.dims.map((d) => Math.max(1, Math.floor((levels(d) - 1) / 4)));
  for (;;) {
    let move = null;
    for (let k = 0; k < job.dims.length; k++) {
      for (const dir of [1, -1]) {
        const y = x.slice();
        y[k] = Math.max(0, Math.min(levels(job.dims[k]) - 1, y[k] + dir * st[k]));
        if (y[k] === x[k]) continue;
        if (!seen.has(y.join(',')) && evals >= cap) continue;
        const c = yield* at(y);
        if (better(c.obj, (move || best).obj)) move = c;
      }
    }
    if (move) { x = move.x; best = move; continue; }
    if (st.every((s) => s === 1) || evals >= cap) break;
    st = st.map((s) => Math.max(1, Math.floor(s / 2)));
  }
  return { seen, evals };
}

// Runs one job (one mix): returns the new options among the mix's best few, marked with what the search did.
function* searchJobSteps(ctx, plan, job, cap, { dispCache = null, skipLayout = false, rep = null, modelLabel = null } = {}) {
  const evalAt = (x) => {
    const v = applyPoint(job.base, job.dims, x);
    const e = evaluateOption(ctx, v, { rep, skipLayout, dispCache });
    if (e.siteFit && e.siteFit.skipped) e.siteFit = { ...e.siteFit, reasons: [SEARCH_NOT_LAID_OUT] };
    return recordOf(v, e, modelLabel, plan.ref.inputs);
  };
  const { seen, evals } = yield* compass(job, plan.ref, cap, evalAt);
  const all = [...seen.values()].sort(order);
  const top = all.slice(0, plan.best);
  // Claude's reading of decision D (OPEN-QUESTIONS 304): a size joins the list only when it ranks above the menu's best
  // size of its mix; where the menu's size is the best, the mix adds nothing and the list stays as the menu has it.
  const menuBest = job.known.reduce((b, k) => (!b || better(k.obj, b) ? k.obj : b), job.startObj);
  const found = [];
  // Work package 50 (finding A-14): when the best battery or PPA of a mix is the smallest one tried, the search says the mix
  // is better without it, and the menu already holds that option. Listing "1 h at 5 %" and "PPA 5 %" filled the first ranks
  // with copies of the leader.
  const atFloor = !!(all.length && job.floors.some((k) => all[0].x[k] === 0));
  if (!atFloor) top.forEach((c, i) => {
    if (!c.rec || !better(c.obj, menuBest)) return; // a menu size (already in the list), or no better than the menu's
    c.rec.search = { mix: job.mixShort, place: i + 1, of: top.length, tried: seen.size, evals, fromId: job.startId, fromRank: job.startRank, fromName: job.startName, sizes: sizeWords(c.rec) };
    found.push(c.rec);
  });
  return { mix: job.mix, mixShort: job.mixShort, startId: job.startId, evals, tried: seen.size, best: top.map((c) => c.id), atFloor, found };
}

// Puts the found options in the list (in the order of the plan) and says what the search did.
function applySearch(options, plan, results, inputs) {
  const have = new Set(options.map((o) => o.id));
  const added = [];
  for (const r of results) for (const o of r.found) if (!have.has(o.id)) { have.add(o.id); options.push(o); added.push(o); }
  // What each found size changed against the menu size it started from, in words.
  const byId = new Map(options.map((o) => [o.id, o]));
  for (const o of added) {
    const from = byId.get(o.search.fromId);
    const a = from ? sizeWords(from) : {};
    o.search.changes = Object.keys(o.search.sizes).filter((k) => a[k] !== o.search.sizes[k]).map((k) => ({ what: WHAT[k] || k, from: a[k] || '—', to: o.search.sizes[k] }));
  }
  const evaluations = results.reduce((s, r) => s + r.evals, 0);
  const w = inputs && inputs.weights ? { ...inputs.weights } : null;
  return {
    added,
    summary: {
      method: 'search', countLimit: plan.countLimit, perMix: plan.perMix, bestPerMix: plan.best, mixes: plan.mixes,
      mixesSearchable: plan.mixesSearchable, mixesSearched: results.length, evaluations, added: added.length, atFloor: results.filter((r) => r.atFloor).length, weights: w,
      perMixResults: results.map((r) => ({ mix: r.mixShort, startId: r.startId, evals: r.evals, tried: r.tried, best: r.best })),
    },
  };
}

// The run flag (info): what the search did, and the cross-check.
export function searchRunFlagText(s) {
  if (!s || s.method !== 'search') return 'Sizing search off: menu sizes only (run setting "How options are sized"). The search tries other sizes of the plant each of the best technology mixes sizes freely.';
  const n = (x) => Number(x).toLocaleString('en-GB');
  const w = s.weights ? effectiveWeights(s.weights).w : null;
  const under = w ? ` Sizes found under the run's weights (cost ${Math.round(w.cost * 100)}, carbon ${Math.round(w.carbon * 100)}, time-to-power ${Math.round(w.ttp * 100)}, buildability ${Math.round(w.deliverability * 100)} %): a weight changed after the run ranks every option again without searching again; run again to search under the new weights.` : '';
  return `Sizing search: ${n(s.evaluations)} sizes tried for the best ${n(s.mixesSearched)} of ${n(s.mixesSearchable)} technology mixes with sizes to search (count limit ${n(s.countLimit)}, ${SEARCH_SETTING_LABEL}; up to ${n(s.perMix)} sizes a mix); ${n(s.added)} option${s.added === 1 ? '' : 's'} added: for each mix, up to ${s.bestPerMix} sizes that rank above the menu's best size of that mix.${s.atFloor ? ` For ${n(s.atFloor)} mix${s.atFloor === 1 ? '' : 'es'} the smallest battery or PPA was the best, so the option without it stands and nothing was added.` : ''} The menu's options stay in the list as the cross-check; "Menu sizes only" (run setting "How options are sized") gives the menu alone.${under}`;
}

// The stage, for the one-thread run (run.js), the pool's merge (run.js mergeRuns) and the app's main-thread phase after
// a pooled run (useCompute.js). Scores the list again when the search adds options; returns the new scoring.
// layoutFound: the sizes tried were not laid out (skipLayout) but the engineer asked for every option of the run to be
// laid out ("Site layout in the run": every option), so the options the search adds are laid out at the end.
export function* searchStage({ log, ctx, inputs, options, scoring, skipLayout = false, layoutFound = false, rep = null, modelLabel = null }) {
  if (!scoring || !searchOn(inputs)) {
    log.start(STAGE.search, 0, { method: 'menu' });
    log.end(STAGE.search, 0, 0, { method: 'menu', countLimit: searchCount(inputs) });
    return { scoring, summary: { method: 'menu', countLimit: searchCount(inputs) }, added: [] };
  }
  const plan = searchPlan(options, scoring, inputs);
  log.start(STAGE.search, plan.countLimit, { method: 'search', countLimit: plan.countLimit, perMix: plan.perMix, mixes: plan.mixes, mixesSearchable: plan.mixesSearchable });
  const dispCache = new Map();
  const results = [];
  let evals = 0;
  // The mixes in rank order, each with at most perMix sizes, until the count limit is used.
  for (let j = 0; j < plan.jobs.length && evals < plan.countLimit; j++) {
    const r = yield* searchJobSteps(ctx, plan, plan.jobs[j], Math.min(plan.perMix, plan.countLimit - evals), { dispCache, skipLayout, rep, modelLabel });
    results.push(r);
    evals += r.evals;
    log.progress(STAGE.search, evals, plan.countLimit, { step: 'search-mix', mix: r.mixShort, mixes: results.length, evals: r.evals, found: r.found.length });
  }
  const applied = applySearch(options, plan, results, inputs);
  if (skipLayout && layoutFound) {
    for (const o of applied.added) {
      const e = evaluateOption(ctx, o.v, { rep, dispCache });
      Object.assign(o, { siteFit: e.siteFit, flags: e.flags, deliv: e.deliv, layoutKey: e.bs ? blockSetKey(e.bs) : null });
      yield;
    }
  }
  const sc = applied.added.length ? scoreOptions(options, inputs) : scoring;
  const leader = options.length ? options.reduce((a, b) => (a.rank < b.rank ? a : b)) : null;
  log.end(STAGE.search, evals, plan.countLimit, {
    method: 'search', countLimit: plan.countLimit, mixesSearched: results.length, evaluations: evals, added: applied.added.length,
    cacheHits: evals - dispCache.size, cacheMisses: dispCache.size, leader: leader ? leader.id : null, leaderScore: leader ? Number(leader.score.toFixed(3)) : null,
  });
  return { scoring: sc, summary: applied.summary, added: applied.added };
}
