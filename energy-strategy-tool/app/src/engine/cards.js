// Results cards (BRIEF §12, work package 6; OPEN-QUESTIONS 24, 2026-10-23) and identical-result marks
// (KNOWN-ISSUES item 5). Pure: no UI.
//
// Top five: five distinct strategies, the best-ranked option of each (a strategy = grid strategy C1, bridging plant
// C2, firm generation C4 and backup C5), in rank order, so the cards follow the ranking (adequate options first).
// Pros and cons are judged against every option in the run, and the card says so. An option whose figures are the
// same as a better-ranked option's is marked "same results as #k" and never takes a card.
import { perMWh, money } from '../format.js';
import { realismOn } from './defaults.js';
import { campusOptions } from './delivery.js';

const STRATEGY_KEYS = ['C1', 'C2', 'C4', 'C5'];
// Realism rebuild (2026-11-11, OPEN-QUESTIONS 251): a strategy is the campus's permanent supply: islanded or on the grid,
// the machines that stay (firm plant, and bridging plant that keeps running after the grid arrives), and a grid
// connection taken over. The size of that plant and when it is bought, the standby fuel, solar, batteries and PPAs are
// variants of one strategy: the card shows the best-ranked one. Before, the key held the bridging plant, so five cards could show one permanent supply five times.
// Work package 50 (decision 5): firm plant that runs no hour in the steady year is no strategy of its own (four of five
// cards were the leader with engines that never ran), and how the gap is bridged is part of the strategy, by its kind:
// hired (all of the gap, or up to the hire limit), the campus's own plant, staged (hired first, then its own), a battery, or waiting for the grid (bridgeRoute).
function plantIdOf(x, sz) { const m = /^x[lbwc]:(.+)$/.exec(String(x)); const id = m ? m[1] : x === 'existing' ? 'manual' : null; return id ? `plant:${id === 'manual' && sz.plantTwin ? sz.plantTwin : id}` : x; }
// Hours the firm plant runs in the steady year (the last dispatched one); null when not known. The run puts the figure on
// each option (o.steadyHours), because a light record has no dispatch years (detail.js).
export function steadyHoursOf(sizing, dispatch) {
  const p = sizing && sizing.prime, ys = dispatch && dispatch.years;
  if (!p || !(p.mw > 0) || !ys || !ys.length) return null;
  return (ys[ys.length - 1].plants || []).filter((q) => q.tech === p.tech && q.role === 'prime').reduce((a, q) => Math.max(a, q.mwh > 0 ? q.hours || 0 : 0), 0);
}
// The firm plant ran before the steady year and not in it: it only filled the time before the grid.
export function firmOnlyEarly(sizing, dispatch) {
  const p = sizing && sizing.prime, ys = dispatch && dispatch.years;
  return !!(p && ys && ys.length && steadyHoursOf(sizing, dispatch) === 0 && ys.some((y) => (y.plants || []).some((q) => q.tech === p.tech && q.role === 'prime' && q.mwh > 0)));
}
const firmHours = (o) => (o.steadyHours !== undefined ? o.steadyHours : steadyHoursOf(o.sizing, o.dispatch));
// How the time before the grid is bridged, by kind: 'hired', 'hiredCap', 'own', 'staged', 'battery', a nearby plant, or 'waits'.
export function bridgeRoute(o) {
  const v = o.v, sz = o.sizing || {}, br = sz.bridge;
  if (v.C1 === 'islanded') return '-';
  // Hired sets with no engines after them ("Rented gas sets up to the hire limit"): the hire is sizing.hire and there is no
  // bridging plant of the campus's own. Held at the limit it is a route of its own: later buildings wait for the grid.
  if (v.C1 === 'bridge' && sz.hire && !(br && br.units > 0)) return sz.hire.capped ? 'hiredCap' : 'hired';
  // Firm plant that runs only until the grid arrives is a bridge by another name.
  const early = o.firmEarly !== undefined ? o.firmEarly : firmOnlyEarly(sz, o.dispatch);
  if (early && !(v.C1 === 'bridge' && br && br.units > 0 && !sz.bridgeDropped && !sz.bridgeNoDuty)) { const f = plantIdOf(v.C4, sz); return f === v.C4 ? 'own' : f; }
  if (v.C1 !== 'bridge' || sz.bridgeDropped || sz.bridgeNoDuty) return 'waits';
  if (v.C2 === 'bessSolar') return 'battery';
  if (!br || !(br.units > 0)) return 'waits';
  if (sz.staged || br.staged || /^staged/i.test(String(v.C2))) return 'staged';
  if (/^rented/.test(String(v.C2))) return 'hired';
  const id = plantIdOf(v.C2, sz);
  return id === v.C2 ? 'own' : id;
}
export const ROUTE_TEXT = { hired: 'hired plant until the grid arrives', hiredCap: 'hired plant up to the hire limit until the grid arrives', own: 'its own plant until the grid arrives', staged: 'hired plant first, then its own', battery: 'a battery until the grid arrives', waits: 'waits for the grid', '-': 'no grid' };
export const routeText = (o) => ROUTE_TEXT[bridgeRoute(o)] || 'a nearby plant until the grid arrives';
export function supplyKey(o) {
  const v = o.v, sz = o.sizing || {};
  // What is sized, not what was chosen: bridging plant with nothing to bridge is not kept, and a top-up with no
  // shortfall to cover is not a firm plant.
  const bridged = sz.bridge && sz.bridge.units > 0;
  const kept = v.C1 === 'islanded' ? v.C2 : v.C1 === 'bridge' && bridged && (v.C3 === 'prime' || (v.C3 === 'split' && sz.bridge.primeMW > 0)) ? v.C2 : '-';
  const firm = v.C4 !== 'none' && (!o.sizing || (sz.prime && sz.prime.mw > 0)) && !(firmHours(o) === 0) ? v.C4 : 'none';
  // A nearby plant is one strategy whether it is leased, bought or contracted: the plant, not the deal.
  // A plant entered by hand that is also in the bundled list counts as that plant (sizing.plantTwin).
  const plantId = (x) => plantIdOf(x, sz);
  // A connection taken over is one strategy whether it replaces part of the new connection or adds to it.
  const take = v.C21 && v.C21 !== 'n/a' && v.C21 !== 'none' ? `take:${String(v.C21).replace(/^t[ak]:/, '')}` : '-';
  // The machines that stay, whatever their job or size: a top-up, a top-up bought early and a full-size plant of the same
  // machine are variants of one strategy (owner, 2026-12-24: "the best options are essentially the same"; three cards of
  // three were the grid with fuel cells).
  const plant = [...new Set([plantId(firm), plantId(kept)])].filter((x) => x && x !== 'none' && x !== '-').sort().join('+') || 'none';
  return [v.C1 === 'islanded' ? 'islanded' : 'grid', plant, take].join('|');
}
// Does the option need someone else's plant or grid connection (a finding of the buildability tests)?
const OTHERS = new Set(['third-party', 'takeover-import']);
export const dependsOnOthers = (o) => !!(o.deliv && [...(o.deliv.conditions || []), ...(o.deliv.unlikely || [])].some((c) => OTHERS.has(c.id)));
export const strategyKey = (o) => o.strategyKey || (o.deliv && o.deliv.buildability ? `${supplyKey(o)}|${bridgeRoute(o)}` : STRATEGY_KEYS.map((k) => o.v[k]).join('|'));

// What tells strategies apart, put on the option itself when its record is made (work package 50): the steady-year hours
// of its firm plant, which a light record cannot give, and its strategy key. Realism runs only.
export function strategyOf(inputs, o) {
  if (!realismOn(inputs)) return {};
  const steadyHours = steadyHoursOf(o.sizing, o.dispatch), firmEarly = firmOnlyEarly(o.sizing, o.dispatch);
  return { steadyHours, firmEarly, strategyKey: strategyKey({ v: o.v, sizing: o.sizing, deliv: o.deliv, steadyHours, firmEarly }) };
}

const near = (a, b) => (a === b) || (Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b)));
const FIGS = [(o) => o.eco.lcoe, (o) => o.eco.npvCost, (o) => o.eco.capex, (o) => o.carbon.locationG, (o) => o.carbon.marketG, (o) => o.carbon.cfePct, (o) => o.ttp.metric, (o) => o.deliv.score, (o) => o.unmet.mwh];
export function sameFigures(a, b) {
  return FIGS.every((f) => near(f(a), f(b))) && a.resilience.status === b.resilience.status && !!(a.adequacy && a.adequacy.adequate) === !!(b.adequacy && b.adequacy.adequate);
}

// Map id → the better-ranked option with the same figures (KNOWN-ISSUES item 5). O(n log n) on a rounded key.
// The key is kept per option result (its eco object, shared by the copies the app makes on each re-score), so a weight
// change does not rebuild 17,344 keys when every combination is screened (work package 23).
const KEY_CACHE = new WeakMap();
const figKey = (o) => FIGS.map((f) => { const x = f(o); return Number.isFinite(x) ? x.toPrecision(10) : String(x); }).join('|') + `|${o.resilience.status}|${o.adequacy ? o.adequacy.adequate : ''}`;
// The result is kept per options array: the Options tab, the cards and the screens' run share one array after a
// re-score (work package 23), so the 17,344 options are ordered once, not three times.
// The ranks are checked, so an array re-scored in place is ordered again.
const SAME_CACHE = new WeakMap();
const rankPrint = (options) => { let h = options.length; for (const o of options) h = (Math.imul(h, 31) + o.rank) | 0; return h; };
// The options in rank order, kept per array in the same way (read-only: callers copy before changing it).
const ORDER_CACHE = new WeakMap();
export function byRank(options) {
  const print = rankPrint(options);
  const hit = ORDER_CACHE.get(options);
  if (hit && hit.print === print) return hit.list;
  const list = [...options].sort((a, b) => a.rank - b.rank);
  ORDER_CACHE.set(options, { print, list });
  return list;
}
export function identicalResults(options) {
  const print = rankPrint(options);
  const hit = SAME_CACHE.get(options);
  if (hit && hit.print === print) return hit.out;
  const out = identicalResultsOf(options);
  SAME_CACHE.set(options, { print, out });
  return out;
}
function identicalResultsOf(options) {
  const ranked = byRank(options);
  const key = (o) => {
    if (!o.eco || typeof o.eco !== 'object') return figKey(o);
    let k = KEY_CACHE.get(o.eco);
    if (k === undefined) { k = figKey(o); KEY_CACHE.set(o.eco, k); }
    return k;
  };
  const first = new Map();
  const out = new Map();
  for (const o of ranked) {
    const k = key(o);
    const f = first.get(k);
    if (f && sameFigures(f, o)) out.set(o.id, f);
    else if (!f) first.set(k, o);
  }
  return out;
}

// Metrics judged for pros and cons (lower is better unless stated).
export const CARD_METRICS = [
  { id: 'lcoe', label: 'LCOE', get: (o) => o.eco.lcoe, fmt: (x) => perMWh(x, 3) },
  { id: 'capex', label: 'capex', get: (o) => o.eco.capex, fmt: (x) => money(x, 3) },
  { id: 'carbon', label: 'carbon (location-based)', get: (o) => o.carbon.locationG, fmt: (x) => `${Math.round(x).toLocaleString('en-GB')} g/kWh` },
  { id: 'cfe', label: 'hourly carbon-free energy', higher: true, get: (o) => o.carbon.cfePct, fmt: (x) => `${(x * 100).toFixed(0)} %` },
  { id: 'ttp', label: 'time-to-power', get: (o) => o.ttp.metric, fmt: (x) => `${Number(x.toPrecision(3))} months late` },
  { id: 'deliverability', label: 'deliverability', higher: true, get: (o) => o.deliv.score, fmt: (x) => `${Math.round(x)} points` },
];

// Share of the run that is as good as x or better (ties included).
function asGoodShare(sorted, x, higher) {
  let lo = 0, hi = sorted.length;
  if (!higher) { while (lo < hi) { const mid = (lo + hi) >> 1; if (sorted[mid] <= x + 1e-12) lo = mid + 1; else hi = mid; } return lo / sorted.length; }
  while (lo < hi) { const mid = (lo + hi) >> 1; if (sorted[mid] < x - 1e-12) lo = mid + 1; else hi = mid; }
  return (sorted.length - lo) / sorted.length;
}

// Share of the run that is strictly better than x on a metric (0 = best in the run).
function betterShare(sorted, x, higher) {
  // sorted ascending; count strictly better values
  let lo = 0, hi = sorted.length;
  if (!higher) { while (lo < hi) { const mid = (lo + hi) >> 1; if (sorted[mid] < x) lo = mid + 1; else hi = mid; } return lo / sorted.length; }
  while (lo < hi) { const mid = (lo + hi) >> 1; if (sorted[mid] <= x) lo = mid + 1; else hi = mid; }
  return (sorted.length - lo) / sorted.length;
}

// Pros: metrics where the option is in the best 10 % of the run; cons: in the worst half. Up to three each, the
// strongest first. Comparison set: every option in the run.
export const PRO_SHARE = 0.10, CON_SHARE = 0.50;
export function prosCons(o, options, sortedCache = new Map()) {
  const pros = [], cons = [];
  for (const m of CARD_METRICS) {
    let s = sortedCache.get(m.id);
    if (!s) { s = options.map(m.get).filter(Number.isFinite).sort((a, b) => a - b); sortedCache.set(m.id, s); }
    const x = m.get(o);
    if (!Number.isFinite(x) || !s.length) continue;
    const share = betterShare(s, x, m.higher);
    const pct = Math.round(share * 100);
    // A pro must set the option apart: the share as good or better (ties included) is within the best 10 %. Without
    // this, a value most options share (for example no delay at all) was a pro for every one of them.
    // Realism rebuild: the third and fourth axes have their new names, and the delay is an average over the planned IT
    // (a card also shows the months of its latest building, which is a different number).
    const R = !!(o.deliv && o.deliv.buildability);
    const label = R && m.id === 'ttp' ? 'delay against the plan' : R && m.id === 'deliverability' ? 'buildability' : m.label;
    const val = R && m.id === 'ttp' ? `${Number(x.toPrecision(3))} months on average over the planned IT` : m.fmt(x);
    const cap = label[0].toUpperCase() + label.slice(1);
    if (share <= PRO_SHARE && asGoodShare(s, x, m.higher) <= PRO_SHARE) pros.push({ id: m.id, share, text: share === 0 ? `${R && m.id === 'ttp' ? 'Least' : 'Best'} ${label} in the run (${val})` : `${cap} in the best ${Math.max(1, pct)} % (${val})` });
    // Rounded down and capped at 99 %, so the worst option never reads "worse than 100 %" (Haiku check H3, L1).
    else if (share >= CON_SHARE) cons.push({ id: m.id, share, text: `${cap} worse than ${Math.min(99, Math.floor(share * 100))} % of the run (${val})` });
  }
  pros.sort((a, b) => a.share - b.share);
  cons.sort((a, b) => b.share - a.share);
  return { pros: pros.slice(0, 3), cons: cons.slice(0, 3) };
}

// The IT the grid alone powers (known issue 53): the IT of the options with no firm supply of their own, or null when
// the run has none (then the step-down test on it is not made).
export function gridAloneITOf(options, itOf) {
  let best = null;
  for (const o of options) {
    const v = o.v || {}, sz = o.sizing || {};
    if (v.C1 !== 'wait' || (sz.prime && sz.prime.mw > 0) || (sz.bridge && sz.bridge.units > 0)) continue;
    if (v.C21 && v.C21 !== 'none' && v.C21 !== 'n/a') continue;
    if (sz.shortfallBess && sz.shortfallBess.mw > 0 && sz.shortfallBess.rechargeOK) continue;
    const it = itOf(o);
    if (it != null && (best == null || it > best)) best = it;
  }
  return best;
}

// The cheapest workable strategy (work package 50, decision 5): the option with the lowest cost that serves every hour,
// powers the whole campus, is likely to be built and meets the resilience requirement, whatever its rank. By the cost the
// run ranks on, without the value of delay. Null when no option is workable. It must also start every building within the
// tenant's long-stop, or within 24 months without one (review R-04: in DE 300 MW it came 60 months late); only when none does, the cheapest of the rest
// is taken, and its label says how late it is.
const inTime = (o) => o.rankKeys.onTime && o.rankKeys.soon !== false;
export function cheapestWorkable(options) {
  let best = null;
  const cost = (o) => (o.metrics ? o.metrics.costPlain ?? o.metrics.cost : Infinity);
  const workable = (o) => { const k = o.rankKeys; return !!k && o.deliversAll !== false && k.likely && k.resilient && !o.sameAs && Number.isFinite(cost(o)); };
  const anyOnTime = options.some((o) => workable(o) && inTime(o));
  for (const o of options) {
    if (!workable(o) || (anyOnTime && !inTime(o))) continue;
    if (!best || cost(o) < cost(best) - 1e-9 || (Math.abs(cost(o) - cost(best)) <= 1e-9 && o.rank < best.rank)) best = o;
  }
  return best;
}
export const CHEAPEST_LABEL = 'Cheapest workable strategy';
const cheapestLabel = (o) => {
  const late = o.rankKeys && !inTime(o) && o.sizing && o.sizing.energise ? o.sizing.energise.maxLate : 0;
  return late > 0 ? `${CHEAPEST_LABEL}, but up to ${late} months late` : CHEAPEST_LABEL;
};
// Past the end of the cost scale (1.5 times the best cost of the leading group, scoring.js): no such option takes a card
// (review R-05: in ES 300 MW two cards went to islanded plant at 1.9 times the leader's cost). Fewer cards are better.
const pastCostScale = (o) => !!(o.rawScores && o.rawScores.cost < 0);
// A card's option counts as the cheapest one when it costs no more than this share above it (the same strategy with a small
// difference, such as pooled standby); otherwise the cheapest option gets a card of its own.
const CHEAPEST_SAME = 0.01;

// The options the top-five cards show: five (n) distinct strategies in rank order, skipping identical results, and always
// one for the cheapest workable strategy. Options that do not power the whole campus are left out unless showPartial is
// set (the tick box, work package 50) or no option powers it all.
export function cardOptions(options, n = 5, { showPartial = false } = {}) {
  const same = identicalResults(options);
  const seen = new Set();
  const out = [];
  // Realism rebuild (OPEN-QUESTIONS 251): the cards as a ladder. Options that power more IT rank first, so five cards
  // of the leading strategies could hide a sound strategy that powers one building fewer. The first cards are the
  // leading strategies; the last cards (up to two, with the tick box on) are the best-ranked option of each lower level of
  // IT, so the price of the last buildings can be read off the cards.
  const pool = campusOptions(options, showPartial);
  const ranked = pool === options ? byRank(options) : byRank(options).filter((o) => o.deliversAll !== false || o.pinned || o.custom);
  const itOf = (o) => (o.sizing && o.sizing.energise ? Math.round(o.sizing.energise.poweredIT * 100) / 100 : null);
  if (ranked.length && ranked[0].deliv && ranked[0].deliv.buildability && itOf(ranked[0]) != null) {
    const topIT = itOf(ranked[0]);
    // Nor to one that is unlikely to be built (tier C) when the leader could be built (PT 800 MW: the fourth card went to a
    // hire above 300 MW at rank 1,059).
    const weak = (o) => pastCostScale(o) || (!!ranked[0].rankKeys && ranked[0].rankKeys.likely && !!o.rankKeys && !o.rankKeys.likely);
    const steps = stepDowns(ranked, same, itOf, topIT).filter((o) => !weak(o));
    const nSteps = Math.min(2, steps.length);
    for (const o of ranked) {
      if (out.length >= n - nSteps) break;
      if (same.has(o.id) || itOf(o) !== topIT || (out.length && weak(o))) continue;
      const k = strategyKey(o);
      if (seen.has(k)) continue;
      seen.add(k);
      out.push({ o, strategy: k });
    }
    // The cheapest workable strategy always has a card: the one that shows it already, or the last leading place.
    const ch = cheapestWorkable(ranked);
    if (ch) {
      const costOf = (o) => (o.metrics.costPlain ?? o.metrics.cost);
      const on = out.find((x) => x.o === ch) || out.find((x) => x.strategy === strategyKey(ch) && costOf(x.o) - costOf(ch) <= CHEAPEST_SAME * Math.abs(costOf(ch)));
      if (on) on.cheapest = true;
      else {
        if (out.length > 1 && out.length >= n - nSteps) out.pop();
        out.push({ o: ch, strategy: strategyKey(ch), cheapest: true });
        seen.add(strategyKey(ch));
      }
    }
    // The fallback card: when every leading card needs someone else's plant or grid connection, the best-ranked
    // buildable option that needs neither takes the last leading place, so the cards show what stands if the deal
    // does not happen.
    if (out.length && out.every((x) => dependsOnOthers(x.o))) {
      const stands = (o) => !same.has(o.id) && !dependsOnOthers(o) && o.rankKeys && o.rankKeys.adequate && o.rankKeys.likely && o.rankKeys.resilient && itOf(o) > 0;
      // Within the cost scale when there is one; what stands on its own is shown even when it is dear.
      const fb = ranked.find((o) => stands(o) && !pastCostScale(o)) || ranked.find(stands);
      if (fb) {
        const at = steps.indexOf(fb);
        if (!(at >= 0 && at < nSteps)) { // otherwise it is already a step-down card, marked below
          // The last leading place that is not the cheapest's.
          if (out.length > 1 && out.length >= n - nSteps) { const last = out.length - 1; out.splice(out[last].cheapest && last > 1 ? last - 1 : last, 1); }
          out.push({ o: fb, strategy: strategyKey(fb), fallback: true, stepIT: itOf(fb), topIT });
          seen.add(strategyKey(fb));
        }
      }
    }
    for (const o of steps.slice(0, n - out.length)) out.push({ o, strategy: strategyKey(o), step: true, stepIT: itOf(o), topIT, fallback: !dependsOnOthers(o) && out.every((x) => dependsOnOthers(x.o)) });
    // Fewer leading strategies than cards: further options in rank order fill the rest.
    if (out.length < n) for (const o of ranked) {
      if (out.length >= n) break;
      if (same.has(o.id) || out.some((x) => x.o === o) || weak(o)) continue;
      const k = `${strategyKey(o)}|${itOf(o)}`;
      if (seen.has(k) || seen.has(strategyKey(o))) continue;
      seen.add(k);
      out.push({ o, strategy: strategyKey(o) });
    }
    return out;
  }
  for (const o of byRank(options)) {
    if (same.has(o.id)) continue;
    const k = strategyKey(o);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push({ o, strategy: k });
    if (out.length >= n) break;
  }
  return out;
}

// The best-ranked buildable option of each lower level of IT, best level first, when it is cheaper than every level above.
function stepDowns(ranked, same, itOf, topIT) {
  // Known issue 53 (OPEN-QUESTIONS 288 (a), 2026-12-09): a step down needs its plant to power more IT than the grid
  // alone. The grid alone powers what an option with no firm supply of its own powers: one that waits for the grid
  // with no firm plant, no connection taken over and no battery counted as firm (all such options power the same IT).
  const gridAloneIT = gridAloneITOf(ranked, itOf);
  const steps = [];
  const seenIT = new Set([topIT]);
  for (const o of ranked) {
    const it = itOf(o);
    if (it == null || it >= topIT || it <= 0 || seenIT.has(it) || same.has(o.id)) continue;
    // Only a step a developer could build: adequate, tier A or B, resilience met.
    if (!(o.rankKeys && o.rankKeys.adequate && o.rankKeys.likely && o.rankKeys.resilient)) continue;
    seenIT.add(it);
    if (gridAloneIT != null && it <= gridAloneIT + 1e-9) continue; // its plant powers no building the grid alone does not
    steps.push(o);
  }
  // A step down is worth a card only when it is cheaper than every step above it (less IT at a higher cost is
  // no one's choice), with and without the residual credit at the end of the evaluation period (known issue 53:
  // the credit for a long-lived plant's unused life can make a dearer plant look cheaper).
  steps.sort((a, b) => itOf(b) - itOf(a));
  const costOf = (o) => (o.metrics ? o.metrics.cost : Infinity);
  const costNoRes = (o) => (o.metrics ? o.metrics.costNoResidual ?? o.metrics.cost : Infinity);
  let floor = costOf(ranked[0]), floorNoRes = costNoRes(ranked[0]);
  for (let i = 0; i < steps.length;) {
    const c = costOf(steps[i]), c0 = costNoRes(steps[i]);
    if (c < floor && c0 < floorNoRes) { floor = c; floorNoRes = c0; i++; } else steps.splice(i, 1);
  }
  return steps;
}

// The top-five cards. `sortedCache`: the run's figures sorted for the pros and cons; they do not change with the weights, so the app keeps
// one per run (work package 23: six sorts of 17,344 figures on every weight change otherwise).
export function topCards(options, n = 5, sortedCache = new Map(), { showPartial = false } = {}) {
  const out = cardOptions(options, n, { showPartial }).map(({ o, strategy, step = false, fallback = false, cheapest = false, stepIT = null, topIT = null }) => ({ o, strategy, step, fallback, cheapest, label: cheapest ? cheapestLabel(o) : null, route: o.deliv && o.deliv.buildability ? routeText(o) : null, stepIT, topIT, ...prosCons(o, options, sortedCache), majorFlags: o.flags.filter((f) => f.severity === 'major') }));
  return { cards: out, comparison: `against the ${options.length.toLocaleString('en-GB')} options in this run`, identical: identicalResults(options) };
}

// Live description of a weight change (BRIEF §11; walkthrough 2026-10-21).
const AX = [['cost', 'Cost'], ['carbon', 'Carbon'], ['ttp', 'Time-to-power'], ['deliverability', 'Deliverability']];
export function describeWeightChange(prevW, newW, prevLeader, newLeader, options) {
  const pct = (w, k) => Math.round(w[k] * 100);
  const changed = AX.filter(([k]) => pct(prevW, k) !== pct(newW, k)).map(([k, l]) => `${l} ${pct(prevW, k)} → ${pct(newW, k)} %`);
  if (!changed.length) return null;
  let effect;
  if (!prevLeader || !newLeader) effect = '';
  else if (prevLeader.id === newLeader.id) effect = ` The leader is unchanged: #1 ${newLeader.name} (score ${newLeader.score.toFixed(1)}).`;
  else {
    const prevNow = options.find((o) => o.id === prevLeader.id);
    effect = ` New leader: ${newLeader.name} (score ${newLeader.score.toFixed(1)}); the previous leader, ${prevLeader.name}, is now #${prevNow ? prevNow.rank : '?'}.`;
  }
  return `Weights changed: ${changed.join(', ')}.${effect}`;
}
