// Results cards (BRIEF §12, work package 6; OPEN-QUESTIONS 24, 2026-10-23) and identical-result marks
// (KNOWN-ISSUES item 5). Pure: no UI.
//
// Top five: five distinct strategies, the best-ranked option of each (a strategy = grid strategy C1, bridging plant
// C2, firm generation C4 and backup C5), in rank order, so the cards follow the ranking (adequate options first).
// Pros and cons are judged against every option in the run, and the card says so. An option whose figures are the
// same as a better-ranked option's is marked "same results as #k" and never takes a card.
import { perMWh, money } from '../format.js';

export const STRATEGY_KEYS = ['C1', 'C2', 'C4', 'C5'];
// Realism rebuild (2026-11-11, OPEN-QUESTIONS 251): a strategy is the campus's permanent supply: islanded or on the grid,
// the firm plant and how it is sized, the bridging plant that keeps running after the grid arrives, and a grid
// connection taken over. How the first buildings are bridged, the standby fuel, solar, batteries and PPAs are variants
// of one strategy: the card shows the best-ranked one. Before, the key held the bridging plant, so five cards could
// show one permanent supply five times.
export function supplyKey(o) {
  const v = o.v, sz = o.sizing || {};
  // What is sized, not what was chosen: bridging plant with nothing to bridge is not kept, and a top-up with no
  // shortfall to cover is not a firm plant.
  const bridged = sz.bridge && sz.bridge.units > 0;
  const kept = v.C1 === 'islanded' ? v.C2 : v.C1 === 'bridge' && bridged && (v.C3 === 'prime' || (v.C3 === 'split' && sz.bridge.primeMW > 0)) ? v.C2 : '-';
  const firm = v.C4 !== 'none' && (!o.sizing || (sz.prime && sz.prime.mw > 0)) ? v.C4 : 'none';
  // A nearby plant is one strategy whether it is leased, bought or contracted: the plant, not the deal.
  // A plant entered by hand that is also in the bundled list counts as that plant (sizing.plantTwin).
  const plantId = (x) => { const m = /^x[lbwc]:(.+)$/.exec(String(x)); const id = m ? m[1] : x === 'existing' ? 'manual' : null; return id ? `plant:${id === 'manual' && sz.plantTwin ? sz.plantTwin : id}` : x; };
  // A connection taken over is one strategy whether it replaces part of the new connection or adds to it.
  const take = v.C21 && v.C21 !== 'n/a' && v.C21 !== 'none' ? `take:${String(v.C21).replace(/^t[ak]:/, '')}` : '-';
  return [v.C1 === 'islanded' ? 'islanded' : 'grid', plantId(firm), firm === 'none' ? '-' : v.C4s, plantId(kept), take].join('|');
}
// Does the option need someone else's plant or grid connection (a finding of the buildability tests)?
const OTHERS = new Set(['third-party', 'takeover-import']);
export const dependsOnOthers = (o) => !!(o.deliv && [...(o.deliv.conditions || []), ...(o.deliv.unlikely || [])].some((c) => OTHERS.has(c.id)));
export const strategyKey = (o) => (o.deliv && o.deliv.buildability ? supplyKey(o) : STRATEGY_KEYS.map((k) => o.v[k]).join('|'));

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

// The options the top-five cards show: five (n) distinct strategies in rank order, skipping identical results.
export function cardOptions(options, n = 5) {
  const same = identicalResults(options);
  const seen = new Set();
  const out = [];
  // Realism rebuild (OPEN-QUESTIONS 251): the cards as a ladder. Options that power more IT rank first, so five cards
  // of the leading strategies could hide a sound strategy that powers one building fewer. The first cards are the
  // leading strategies; the last cards (up to two) are the best-ranked option of each lower level of IT, so the price
  // of the last buildings can be read off the cards.
  const ranked = byRank(options);
  const itOf = (o) => (o.sizing && o.sizing.energise ? Math.round(o.sizing.energise.poweredIT * 100) / 100 : null);
  if (ranked.length && ranked[0].deliv && ranked[0].deliv.buildability && itOf(ranked[0]) != null) {
    const topIT = itOf(ranked[0]);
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
    const nSteps = Math.min(2, steps.length);
    for (const o of ranked) {
      if (out.length >= n - nSteps) break;
      if (same.has(o.id) || itOf(o) !== topIT) continue;
      const k = strategyKey(o);
      if (seen.has(k)) continue;
      seen.add(k);
      out.push({ o, strategy: k });
    }
    // The fallback card: when every leading card needs someone else's plant or grid connection, the best-ranked
    // buildable option that needs neither takes the last leading place, so the cards show what stands if the deal
    // does not happen.
    if (out.length && out.every((x) => dependsOnOthers(x.o))) {
      const fb = ranked.find((o) => !same.has(o.id) && !dependsOnOthers(o) && o.rankKeys && o.rankKeys.adequate && o.rankKeys.likely && o.rankKeys.resilient && itOf(o) > 0);
      if (fb) {
        const at = steps.indexOf(fb);
        if (!(at >= 0 && at < nSteps)) { // otherwise it is already a step-down card, marked below
          if (out.length > 1 && out.length >= n - nSteps) out.pop();
          out.push({ o: fb, strategy: strategyKey(fb), fallback: true, stepIT: itOf(fb), topIT });
          seen.add(strategyKey(fb));
        }
      }
    }
    for (const o of steps.slice(0, n - out.length)) out.push({ o, strategy: strategyKey(o), step: true, stepIT: itOf(o), topIT, fallback: !dependsOnOthers(o) && out.every((x) => dependsOnOthers(x.o)) });
    // Fewer leading strategies than cards: further options in rank order fill the rest.
    if (out.length < n) for (const o of ranked) {
      if (out.length >= n) break;
      if (same.has(o.id) || out.some((x) => x.o === o)) continue;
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

// The top-five cards. `sortedCache`: the run's figures sorted for the pros and cons; they do not change with the weights, so the app keeps
// one per run (work package 23: six sorts of 17,344 figures on every weight change otherwise).
export function topCards(options, n = 5, sortedCache = new Map()) {
  const out = cardOptions(options, n).map(({ o, strategy, step = false, fallback = false, stepIT = null, topIT = null }) => ({ o, strategy, step, fallback, stepIT, topIT, ...prosCons(o, options, sortedCache), majorFlags: o.flags.filter((f) => f.severity === 'major') }));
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
