// Detail kept for the best options only (work package 23; owner 2026-11-06, "Keep detail for the top 2,000",
// OPEN-QUESTIONS 154). With every combination screened (T1: 17,344 options) the app held about 1 GB and a re-run crashed
// the page. So after a run the best DETAIL_KEEP options keep their full detail and the rest become light records: every
// figure the ranking, the views, the filters and the cards read is kept (scores, metrics, flags, statuses, the sizes of
// the plant), and the bulky parts are dropped (the hour-by-hour dispatch years, the yearly cash-flow ledger, the sizing
// sentences, the carbon trajectory, the site-fit detail). A weight change still ranks every option exactly. A light
// option that is opened, compared, shown on the Dispatch tab or put in the PDF is rebuilt with the run's own
// per-option chain (option.js), so its figures equal the run's (test 55). Pure: no browser APIs.

import { buildContext } from './context.js';
import { normalizeInputs, PRESETS, realismOn } from './defaults.js';
import { scoreOptions, delayValueOf, lateRuleOf } from './scoring.js';
import { evaluateOption } from './option.js';
import { optionName } from './generator.js';
import { slimOption, toTransferable } from './run.js';
import { hashInputs } from './runlog.js';
import { cardOptions, byRank } from './cards.js';

export const DETAIL_KEEP = 2000;

// The light record of a (slim or full) option.
export function lightOption(o) {
  if (!o || o.light) return o;
  const { sentences, firmByMonth, designByMonth, plants, ...sz } = o.sizing || {};
  const { ledger, capexLines, reconciliation, ppaHedge, ...eco } = o.eco || {};
  const { trajectory, ...carb } = o.carbon || {};
  const sf = o.siteFit;
  return {
    ...o,
    light: true,
    sizing: { ...sz, sentences: [] },
    eco: { ...eco, ledger: [], capexLines: [] },
    // Flags without their wording: the filters, counts and assumed-default notes read the id, severity, category and
    // path; the wording comes back when the option is rebuilt (the app rebuilds the options it shows).
    flags: (o.flags || []).map((f) => ({ id: f.id, severity: f.severity, category: f.category, message: '', assumed: f.assumed, path: f.path, siteFit: f.siteFit, permitting: f.permitting })),
    carbon: { ...carb, trajectory: [] },
    dispatch: { nExplicit: o.dispatch ? o.dispatch.nExplicit : 0, years: [] },
    siteFit: sf && typeof sf === 'object' ? { status: sf.status, skipped: sf.skipped, offsiteHa: sf.offsiteHa, landTakeM2: sf.landTakeM2, landTakeHa: sf.landTakeHa } : sf,
    layoutKey: undefined,
    dispatchKey: undefined,
  };
}

// A worker's part of a pooled run with every option as a light record (its layout key kept for the merge's count of
// distinct layouts). The main thread merges and ranks the parts, then asks each worker for the full detail of its
// options among the best DETAIL_KEEP (`detailPart`). So the page never holds every option in full, and the worker never
// copies every option for the transfer: with T1 screened in full on one worker, the copy and the transfer of
// 17,344 full options crashed the page.
export function lightPart(run) {
  return toTransferable(run, (o) => ({ ...lightOption(slimOption(o)), layoutKey: o.layoutKey }));
}
// After a pooled run with light parts is merged: each light option's worker (`parts` in worker order).
export function partOwners(parts) {
  const owner = new Map();
  parts.forEach((p, k) => { for (const o of p.options) if (o.light) owner.set(o.id, k); });
  return owner;
}
// Once the run is ranked (and verified): which options to ask each of `n` workers for in full: light ones among the
// best `keep`, and pinned or custom ones.
// also: a set of further options to ask for (presetIdSteps).
export function detailAsks(run, owner, n, keep = DETAIL_KEEP, also = null) {
  const asks = Array.from({ length: n }, () => []);
  for (const o of run.options) if (o.light && owner.has(o.id) && (o.rank <= keep || o.pinned || o.custom || (also && also.has(o.id)))) asks[owner.get(o.id)].push(o.id);
  return asks;
}
// Puts a worker's detail records into the merged run (in place), keeping this run's scoring and rank.
const SCORED = ['metrics', 'axisScores', 'score', 'orderScore', 'rank', 'dominatedBy', 'rankKeys', 'groupRank', 'rankNote', 'rawScores', 'deliversAll', 'sameAs'];
export function applyDetail(run, details) {
  if (!details || !details.length) return 0;
  const byIdx = new Map(run.options.map((o, k) => [o.id, k]));
  let n = 0;
  for (const d of details) {
    const at = byIdx.get(d.id);
    if (at === undefined) continue;
    const cur = run.options[at];
    if (!cur.light) continue; // already in full (for example verified with the full year on this thread)
    const scored = {};
    for (const f of SCORED) if (f in cur) scored[f] = cur[f];
    run.options[at] = { ...d, ...scored };
    n++;
  }
  return n;
}

// A scored run made ready for the page with light records below `keep` (the main-thread run), without first copying
// every option in full.
export function lightTransferable(run, keep = DETAIL_KEEP, also = null) {
  const many = run.options.length > keep;
  return lightenRun(toTransferable(run, (o) => (many && o.rank > keep && !o.pinned && !o.custom && !(also && also.has(o.id)) ? lightOption(slimOption(o)) : slimOption(o))), keep, also);
}
// The full (slim) records of the options `ids` from a worker's run.
export function detailPart(run, ids) {
  const want = new Set(ids);
  return run.options.filter((o) => want.has(o.id)).map(slimOption);
}

// After a run is scored: options ranked below `keep` become light (none when the run holds no more than `keep`).
// Changes run.options in place and returns the run.
export function lightenRun(run, keep = DETAIL_KEEP, also = null) {
  if (!run || !Array.isArray(run.options) || (run.options.length <= keep && !run.options.some((o) => o.light))) return run;
  let n = 0;
  // Identical flags (the same data flag, the same assumed default, the same permit threshold…) are shared between light
  // records, so thousands of options do not each hold their own copy. Flags are read, never changed.
  const shared = new Map();
  const share = (f) => { const k = JSON.stringify(f); let x = shared.get(k); if (!x) { x = f; shared.set(k, x); } return x; };
  run.options = run.options.map((o) => {
    if (o.light) { o.flags = (o.flags || []).map(share); return o; } // light from a worker: its flags shared too
    if (o.pinned || o.custom || !(o.rank > keep) || (also && also.has(o.id))) return o;
    n++;
    const l = lightOption(o);
    l.flags = (l.flags || []).map(share);
    return l;
  });
  run.detail = { keep, light: run.options.filter((o) => o.light).length, lightenedNow: n };
  return run;
}

// The context used to rebuild options, kept for the last run (building it takes about a second).
const CACHE = { key: null, ctx: null };
function contextFor(run) {
  const I = normalizeInputs(run.inputs);
  const key = run.inputHash || hashInputs(I);
  if (CACHE.key !== key) { CACHE.ctx = buildContext(I); CACHE.key = key; }
  return CACHE.ctx;
}

// Rebuilt detail is kept for the last few hundred options, so a weight change that brings the same options back into
// view does not re-run them.
const REBUILT = new Map();
const REBUILT_MAX = 400;
function detailOf(run, o) {
  const key = `${run.inputHash || ''}|${o.id}`;
  let d = REBUILT.get(key);
  if (!d) {
    const e = evaluateOption(contextFor(run), o.v);
    const s = slimOption({ sizing: e.sz, dispatch: e.disp, ttp: e.ttp, eco: e.eco });
    d = {
      name: optionName(o.v, e.sz), sizing: s.sizing, dispatch: s.dispatch, ttp: s.ttp, eco: s.eco, carbon: e.carb, resilience: e.res,
      flags: e.flags, deliv: e.deliv, unmet: e.unmet, adequacy: e.adequacy, siteFit: e.siteFit,
    };
    REBUILT.set(key, d);
    if (REBUILT.size > REBUILT_MAX) REBUILT.delete(REBUILT.keys().next().value);
  }
  return d;
}

// The full option for a light one: the run's per-option chain on its choice vector, with the run's scoring kept.
export function rebuildOption(run, o) {
  if (!o || !o.light) return o;
  const { light, ...rest } = o;
  return { ...rest, ...detailOf(run, o), layoutKey: undefined, dispatchKey: undefined };
}

// Lets go of the last run's context and its rebuilt options (known issue 78; Sonnet review N-2, 2026-12-18): called
// when a new run starts, so the page does not keep the old run's data while the new one is built. Returns how many
// entries were let go.
export function releaseDetailCache() {
  const n = REBUILT.size + (CACHE.ctx ? 1 : 0);
  REBUILT.clear();
  CACHE.key = null; CACHE.ctx = null;
  return n;
}
export const detailCacheSize = () => REBUILT.size + (CACHE.ctx ? 1 : 0);

// Rebuilds the light options among `ids` in place (run.options is replaced by a new array); returns how many.
export function ensureDetail(run, ids) {
  if (!run || !Array.isArray(run.options)) return 0;
  const want = new Set((ids || []).filter((x) => x != null));
  if (!want.size || !run.options.some((o) => o.light && want.has(o.id))) return 0;
  let n = 0;
  run.options = run.options.map((o) => {
    if (!o.light || !want.has(o.id)) return o;
    n++;
    return rebuildOption(run, o);
  });
  return n;
}

// The options whose detail the screens and the PDF read: the top `topN` by rank, the best option of each of the first
// ten strategies (cards and section 3 of the report), the best option that waits for the grid, and any extra ids.
export function detailIds(run, { topN = 50, extra = [] } = {}) {
  if (!run || !run.options) return [];
  const ranked = byRank(run.options);
  const ids = new Set(ranked.slice(0, topN).map((o) => o.id));
  const seen = new Set();
  for (const o of ranked) {
    const k = ['C1', 'C2', 'C4', 'C5'].map((c) => o.v[c]).join('|');
    if (seen.has(k)) continue;
    seen.add(k); ids.add(o.id);
    if (seen.size >= 10) break;
  }
  const w = ranked.find((o) => o.v.C1 === 'wait');
  if (w) ids.add(w.id);
  for (const x of extra) if (x != null) ids.add(x);
  return [...ids];
}

// Every option the results screens read in full, for the ranking the run has now.
function shownIds(run, extra = []) {
  const want = new Set(detailIds(run, { topN: 50, extra }));
  // The cards with and without the options that do not power the whole campus: the tick box is a view setting, so both
  // sets are read without a run (work package 50).
  for (const showPartial of [false, true]) for (const c of cardOptions(run.options, 10, { showPartial })) want.add(c.o.id);
  return want;
}
// The rank keys and measures of a run's options hold for `inputs` too: a re-score then needs new scores only.
export function sameRankRules(a, b) {
  const late = (x) => { const r = lateRuleOf(x); return `${r.line}|${r.weight}|${(x.requirements || {}).lateAllowanceM}`; };
  return a.settings.costMetric === b.settings.costMetric && a.settings.carbonMetric === b.settings.carbonMetric && late(a) === late(b) && delayValueOf(a) === delayValueOf(b) && realismOn(a) === realismOn(b);
}
// The options the screens will read in full under each weight preset, and with all the weight on one axis (known issue 81,
// 2026-12-22). The run asks its workers for them before it ends; otherwise the first press of "Lowest cost" rebuilt some
// fifty of them on the page's own thread and held it for about three seconds. Yields after each ranking.
export function* presetIdSteps(run, inputs) {
  const I = normalizeInputs(inputs), out = new Set(), axes = ['cost', 'carbon', 'ttp', 'deliverability'];
  for (const weights of [...Object.values(PRESETS), ...axes.map((k) => Object.fromEntries(axes.map((x) => [x, x === k ? 100 : 0])))]) {
    if (axes.every((k) => weights[k] === I.weights[k])) continue;
    const options = run.options.map((o) => ({ ...o }));
    scoreOptions(options, { ...I, weights }, { keepDominance: true, keepRanks: true });
    for (const id of shownIds({ options })) out.add(id);
    yield out.size;
  }
  return out;
}

// The run the screens show: when options they read in full are light (the top 50, the strategy cards, the options on
// the Dispatch, Site, Sensitivity and Compare tabs: `extra`), a copy of the run with those rebuilt; otherwise the same run.
// `base`: the unscored run the app re-scores on each weight change (the run it was copied from, same order); the
// rebuilt options are put back there too, so the next re-score starts from them and returns the same run here.
export function withDetail(run, extra = [], base = null) {
  if (!run || !Array.isArray(run.options) || !run.options.some((o) => o.light)) return run;
  const want = shownIds(run, extra);
  if (!run.options.some((o) => o.light && want.has(o.id))) return run;
  const r = { ...run };
  ensureDetail(r, [...want]);
  if (base && Array.isArray(base.options) && base.options.length === run.options.length) {
    base.options.forEach((o, k) => { if (o.light && want.has(o.id) && run.options[k].id === o.id) base.options[k] = rebuildOption(base, o); });
  }
  return r;
}

// The options a "choose an option" list offers (Dispatch, Site and Sensitivity tabs): all of them up to DETAIL_KEEP;
// above that the best DETAIL_KEEP and the one shown, not tens of thousands. `ranked` is sorted by rank.
export function listedOptions(ranked, shown = null) {
  if (ranked.length <= DETAIL_KEEP) return ranked;
  const top = ranked.slice(0, DETAIL_KEEP);
  return shown && !top.includes(shown) ? [...top, shown] : top;
}
