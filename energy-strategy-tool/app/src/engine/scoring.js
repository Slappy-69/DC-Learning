// Scoring and ranking (BRIEF §5.7, §11) and dominance marking (§7.2 step 6).
//
// Scoring scope: every screened option (dominated, flagged, custom, pinned). View filters,
// "Hide dominated options" and brushing are applied AFTER scoring in applyView() and never
// change any score or rank.

import { realismOn, registryValue } from './defaults.js';
import { identicalResults } from './cards.js';
import { deliveryOf, campusOptions } from './delivery.js';
export { deliveryOf, campusOptions } from './delivery.js';

export function effectiveWeights(raw) {
  const keys = ['cost', 'carbon', 'ttp', 'deliverability'];
  const sum = keys.reduce((s, k) => s + Math.max(0, Number(raw[k]) || 0), 0);
  const equal = sum <= 0;
  const w = {};
  for (const k of keys) w[k] = equal ? 0.25 : Math.max(0, Number(raw[k]) || 0) / sum;
  return { w, equal };
}

// The value of delay (work package 50, decision 4): the euros one option's delay is worth, in today's money. `delay` is
// { value: € per MW of IT per month, wacc }; the delay is the run's own measure (months late, averaged over the planned
// IT), so the MW-months are that measure × the planned IT. One discount factor for the whole run, at the plan's average
// start, so the money stays in proportion to the delay.
export function delayDiscount(en, wacc) {
  if (!en || !(en.plannedIT > 0)) return 1;
  let m = 0;
  en.planned.forEach((x, k) => { m += x * en.it[k]; });
  return Math.pow(1 + (Number(wacc) || 0), -(m / en.plannedIT) / 12);
}
export function delayMoney(o, delay) {
  const sz = o.sizing || o.sz || null, en = sz && sz.energise;
  if (!delay || !(delay.value > 0) || !en || !o.ttp || !Number.isFinite(o.ttp.metric)) return 0;
  return delay.value * o.ttp.metric * en.plannedIT * delayDiscount(en, delay.wacc);
}

// Axis metrics, lower is better except deliverability (higher is better). `delay`: the value of delay, when the engineer
// entered one (run.scoring.delay); its money is added to the cost that is scored, never to the LCOE or NPV shown.
//   cost       the cost that is scored
//   costPlain  the same without the value of delay
// eco.pvResidualUnscored: the part of the end-of-period credit that is left out of the score (nuclear plant).
export function axisMetrics(o, settings, delay = null) {
  const npv = settings.costMetric === 'npv';
  const carbon = settings.carbonMetric === 'market' ? o.carbon.marketG : settings.carbonMetric === 'cfe' ? 1 - o.carbon.cfePct : o.carbon.locationG;
  // The same cost measure without the end-of-period residual credit (known issue 53, OPEN-QUESTIONS 288): read by the
  // step-down cards only; it is not an axis and changes no score (non-finite only when the cost is).
  const pvRes = o.eco.pvResidual || 0, pvE = o.eco.pvEnergy ?? (o.eco.reconciliation ? o.eco.reconciliation.pvEnergy : 0);
  const costNoResidual = npv ? o.eco.npvCost + pvRes : pvE > 0 && Number.isFinite(o.eco.lcoe) ? (o.eco.npvCost + pvRes) / pvE : o.eco.lcoe;
  const per = (eur) => (eur === 0 ? 0 : npv ? eur : pvE > 0 ? eur / pvE : 0);
  const costPlain = (npv ? o.eco.npvCost : o.eco.lcoe) + per(o.eco.pvResidualUnscored || 0);
  return { cost: costPlain + per(delayMoney(o, delay)), carbon, ttp: o.ttp.metric, deliverability: o.deliv.score, costNoResidual, costPlain };
}

const LOWER_BETTER = { cost: true, carbon: true, ttp: true, deliverability: false };
export const SCORE_KEYS = Object.keys(LOWER_BETTER); // axis order of the weighted sum

// Axis score 0–100 of one metric against an axis range (best = 100, worst = 0, linear; §11). Non-finite metric → 0;
// a range of zero width → 100. Used by scoreOptions and by the tornado (sensitivity.js), which scores one re-run
// option against the base run's ranges with the same arithmetic.
export function axisScore(key, x, lo, hi) {
  if (!Number.isFinite(x)) return 0;
  if (hi - lo < 1e-12) return 100;
  return LOWER_BETTER[key] ? (100 * (hi - x)) / (hi - lo) : (100 * (x - lo)) / (hi - lo);
}

// The weighted score on given scales without holding each axis at 0 to 100: two options that both lie past the end of a
// scale still compare by how far apart they are. The ranking's own order (work package 50), and the one every module that
// rebuilds the order uses.
export function lineScore(metrics, ranges, weights) {
  return SCORE_KEYS.reduce((a, k) => a + weights[k] * (ranges[k] ? axisScore(k, metrics[k], ranges[k].lo, ranges[k].hi) : 0), 0);
}
// One option (or a re-run one, option.js evaluateOption) measured and scored as the run `scoring` belongs to scores it:
// its measures, each axis held at 0 to 100, the score shown, the score that orders (line) and its rank group. The one
// place the breakevens, the tornado, the Monte Carlo and the sizing search take these from, so they cannot drift apart.
export function scoreLikeRun(o, scoring, inputs) {
  const e = { eco: o.eco, carbon: o.carbon || o.carb, ttp: o.ttp, deliv: o.deliv, sizing: o.sizing || o.sz };
  const metrics = axisMetrics(e, inputs.settings, scoring.delay || null);
  const axes = {};
  let score = 0;
  for (const k of SCORE_KEYS) {
    const r = scoring.ranges[k];
    axes[k] = r ? Math.max(0, Math.min(100, axisScore(k, metrics[k], r.lo, r.hi))) : 0;
    score += scoring.weights[k] * axes[k];
  }
  return { metrics, axes, score, line: lineScore(metrics, scoring.ranges, scoring.weights), group: groupRank(o, inputs) };
}

// The fixed scales of the realism ranking (work package 50, decision 3; before, cost and carbon ran to the worst option of
// the leading group, so one absurd option could halve what a euro was worth).
//   cost: from the best cost of the leading group (100) to 1.5 times it (0);
//   carbon: from 0 (100) to a fixed top (0), 500 g/kWh; the carbon-free share from all to none;
//   delay: from none (100) to an average of 24 months (0), scoring.delayTop; buildability: its own 0 to 100.
function fixedRanges(range, scaleSet, inputs) {
  let best = Infinity, plain = Infinity; // plain: without the value of delay, which must not stretch the scale
  for (const o of scaleSet) if (Number.isFinite(o.metrics.cost)) {
    if (o.metrics.cost < best) best = o.metrics.cost;
    const x = o.metrics.costPlain ?? o.metrics.cost; if (x < plain) plain = x;
  }
  const f = Number(registryValue('scoring.costTop'));
  if (Number.isFinite(best)) range.cost = { lo: best, hi: best + (f - 1) * (plain > 0 ? plain : Math.max(1, Math.abs(plain))), fixed: true };
  range.carbon = { lo: 0, hi: inputs.settings.carbonMetric === 'cfe' ? 1 : Number(registryValue('scoring.carbonTop')), fixed: true };
  // No delay = 100 and an average delay of scoring.delayTop = 0 (min to max over a narrow spread made
  // three months on one building of nine worth as much as €28/MWh at Pego); the buildability score is used as it is.
  range.ttp = { lo: 0, hi: Number(registryValue('scoring.delayTop')), fixed: true };
  range.deliverability = { lo: 0, hi: 100, fixed: true };
}

// The tenant's long-stop (OPEN-QUESTIONS 412): months after a building's planned date; Infinity when no date is entered, so
// that no option is ranked below another for its dates alone.
export function longStopOf(inputs) {
  const x = inputs && inputs.requirements ? inputs.requirements.lateAllowanceM : null;
  return x === null || x === undefined || x === '' || !(Number(x) >= 0) ? Infinity : Number(x);
}
// Where a late building turns from amber to red: the long-stop, or without one the end of the delay scale.
export function lateLineOf(inputs) { const s = longStopOf(inputs); return Number.isFinite(s) ? s : Number(registryValue('scoring.delayTop')); }
export const lateLineWords = (inputs) => (Number.isFinite(longStopOf(inputs)) ? "past the tenant's long-stop" : `more than ${lateLineOf(inputs)} months`);

// What a month of delay is worth, € per MW of IT (null = the weights set it): the engineer's own figure, else the one that
// goes with the customer (OPEN-QUESTIONS 412). from: 'own', 'ai' or 'landlord'.
export function delayValueFrom(inputs) {
  const q = (inputs && inputs.requirements) || {}, x = q.delayValuePerMWMonth;
  if (!(x === null || x === undefined || x === '' || !(Number(x) >= 0))) return { value: Number(x), from: 'own' };
  if (q.customer === 'ai') return { value: Number(registryValue('scoring.delayValueAI')), from: 'ai' };
  if (q.customer === 'landlord' && Number(q.rentPerKWMonth) >= 0) return { value: Number(q.rentPerKWMonth) * 1000 * (1 + Math.max(0, Number(q.lateRentCredit) || 0)), from: 'landlord' };
  return null;
}
export const delayValueOf = (inputs) => { const d = delayValueFrom(inputs); return d ? d.value : null; };
// The same in words, for the results and the PDF; '' when the weights set it.
export function delayText(inputs) {
  const d = realismOn(inputs) ? delayValueFrom(inputs) : null;
  if (!d) return '';
  const why = d.from === 'ai' ? 'an AI operator; one United States study, which its authors call tentative'
    : d.from === 'landlord' ? 'a landlord; the rent not earned' + (Number(inputs.requirements.lateRentCredit) > 0 ? ' and the free rent owed' : '') : 'your own figure';
  return `Each month of delay counts as €${Math.round(d.value).toLocaleString('en-GB')} per MW of IT in the cost that is ranked (${why}). The cost per MWh shown does not include it.`;
}
// The value of delay the weights imply: what one month of average delay costs in score, turned into money at the cost
// axis's own rate. perMWhPerMonth: € per MWh of LCOE for one month of average delay; perMWMonth: € per MW of IT and
// month, in the money of the input (worked out on the leader's energy). impliedCarbon: € per tonne, the same way.
function impliedRates(w, range, leader, inputs) {
  const none = { impliedDelay: null, impliedCarbon: null };
  if (!leader || !range.cost || !(range.cost.hi > range.cost.lo) || !(w.cost > 0)) return none;
  const npv = inputs.settings.costMetric === 'npv';
  const pvE = leader.eco.pvEnergy ?? (leader.eco.reconciliation ? leader.eco.reconciliation.pvEnergy : 0);
  if (!(pvE > 0)) return none;
  const costPerPoint = (range.cost.hi - range.cost.lo) / w.cost; // € per MWh (or € of NPV) for the whole weighted scale
  const perMWh = (x) => (npv ? x / pvE : x);
  const en = leader.sizing && leader.sizing.energise;
  const out = { ...none };
  if (range.ttp.hi > 0 && en && en.plannedIT > 0) {
    const perMonth = perMWh((w.ttp / range.ttp.hi) * costPerPoint);
    out.impliedDelay = { perMWhPerMonth: perMonth, perMWMonth: (perMonth * pvE) / (en.plannedIT * delayDiscount(en, inputs.economics && inputs.economics.wacc)) };
  }
  if (range.carbon.hi > 0 && inputs.settings.carbonMetric !== 'cfe') out.impliedCarbon = { perTonne: perMWh((w.carbon / range.carbon.hi) * costPerPoint) * 1000 };
  return out;
}

// opts.keepDominance: the options already carry dominatedBy for the same cost and carbon measures (a re-score after a
// weight change, work package 23): dominance does not depend on the weights, and with every combination screened it is
// the slowest step (an all-pairs check over 17,344 options on T1).
// opts.keepRanks: the options also carry their measures, rank keys, groups and notes for the same settings (another weight
// change of the same run, known issue 81): none of them depends on the weights, so only the scores and the order are new.
export function scoreOptions(options, inputs, opts = {}) {
  const { w: w0, equal } = effectiveWeights(inputs.weights);
  const keys = SCORE_KEYS;
  // Realism rebuild (OPEN-QUESTIONS 251): the rank keys of every option, and the axis scales taken over the options
  // that can lead (the best group), so that an option that could never lead no longer stretches a scale.
  const R = realismOn(inputs) && options.some((o) => o.deliv && o.deliv.buildability);
  // An entered value of delay turns the delay into money on the cost axis.
  const value = R ? delayValueOf(inputs) : null;
  const delay = value === null ? null : { value, wacc: inputs.economics ? inputs.economics.wacc : 0 };
  // Its weight is shared between the other three in proportion, so what a euro is worth against a gram of carbon or a point
  // of buildability does not change: typing in the value the weights imply gives the order they gave (review of work package
  // 50, R-06; before, all of it went to cost).
  const rest = 1 - w0.ttp;
  const w = delay && rest > 1e-9 ? { cost: w0.cost / rest, carbon: w0.carbon / rest, ttp: 0, deliverability: w0.deliverability / rest } : delay ? { cost: 1, carbon: 0, ttp: 0, deliverability: 0 } : w0;
  const kept = !!opts.keepRanks && options.every((o) => o.metrics && o.rankKeys && Number.isFinite(o.groupRank) && o.rankNote !== undefined);
  if (!kept) for (const o of options) o.metrics = axisMetrics(o, inputs.settings, delay);
  let scaleSet = options;
  if (R) {
    let best = -Infinity;
    for (const o of options) {
      if (!kept) { o.rankKeys = rankKeys(o, inputs); o.groupRank = groupValue(o.rankKeys); o.deliversAll = o.rankKeys.adequate && o.rankKeys.fullCampus; }
      if (o.groupRank > best) best = o.groupRank;
    }
    scaleSet = options.filter((o) => o.groupRank === best);
    if (!kept) for (const o of options) o.rankNote = o.groupRank === best ? null : rankNote(o.rankKeys, scaleSet[0].rankKeys, inputs);
  }
  const range = {};
  for (const k of keys) {
    let lo = Infinity, hi = -Infinity;
    for (const o of scaleSet) {
      const x = o.metrics[k];
      if (!Number.isFinite(x)) continue;
      if (x < lo) lo = x;
      if (x > hi) hi = x;
    }
    range[k] = { lo, hi };
  }
  if (R) fixedRanges(range, scaleSet, inputs);
  for (const o of options) {
    o.axisScores = {};
    if (R) o.rawScores = {};
    let ws = 0, wr = 0;
    for (const k of keys) {
      const { lo, hi } = range[k];
      // Past the end of a scale an option is shown at 0 or 100; the order uses the score before it is held there, so a
      // cost of three times the best still counts for more than one of 1.5 times it.
      const raw = axisScore(k, o.metrics[k], lo, hi);
      const s = R ? Math.max(0, Math.min(100, raw)) : raw;
      o.axisScores[k] = s;
      if (R) o.rawScores[k] = raw;
      ws += w[k] * s; wr += w[k] * raw;
    }
    o.score = ws;
    if (R) o.orderScore = wr;
  }
  if (!opts.keepDominance) markDominance(options);
  if (!R) { rankOptions(options, inputs.settings.rankCompliantFirst); return { weights: w, equalWeightsUsed: equal, ranges: range, scope: options.length }; }
  rankRealism(options);
  // Options with the same figures as a better-ranked one (they take one row in the list).
  const same = identicalResults(options);
  for (const o of options) o.sameAs = same.has(o.id) ? same.get(o.id).id : null;
  const leader = options.reduce((a, b) => (a.rank < b.rank ? a : b));
  noteJustLate(options, leader, inputs);
  return {
    weights: w, enteredWeights: w0, equalWeightsUsed: equal, ranges: range, scope: options.length, realism: true, scaleScope: scaleSet.length,
    delay, ...impliedRates(w0, range, leader, inputs), delivery: deliveryOf(options),
  };
}

// The tenant's long-stop is a contract date, so it is a line. But when an option that scores better than the
// leader ranks below it only because a building starts up to JUST_LATE months past that line, the leader says so (second
// review of work package 50, S-02: one month moved the leader's cost by 13 % and nothing named the option it displaced).
const JUST_LATE = 3;
function noteJustLate(options, leader, inputs) {
  for (const o of options) {
    const near = o.deliv && o.deliv.nearLimits;
    if (near && near.some((x) => x.id === 'late-other')) o.deliv.nearLimits = near.filter((x) => x.id !== 'late-other');
  }
  const allow = longStopOf(inputs), k = leader.rankKeys;
  if (!k || !k.onTime || !(allow > 0) || !Number.isFinite(allow) || !leader.deliv) return;
  let best = null;
  for (const o of options) {
    if (o.groupRank !== leader.groupRank - 1 || o.rankKeys.onTime || !(o.orderScore > leader.orderScore)) continue;
    if (o.sizing.energise.maxLate > allow + JUST_LATE) continue;
    if (!best || o.rank < best.rank) best = o;
  }
  if (!best) return;
  const late = best.sizing.energise.maxLate, past = late - allow;
  leader.deliv.nearLimits = [...(leader.deliv.nearLimits || []), {
    id: 'late-other', value: late, limit: allow, unit: 'months', above: true, option: best.id,
    text: `#${best.rank} (${best.name}) scores better, but its latest building starts ${late} months late, ${past} month${past === 1 ? '' : 's'} past the tenant's long-stop of ${allow} months, so it ranks below every option that starts in time`,
  }];
}

// ---------------------------------------------------------------------------
// Realism rebuild (2026-11-11, OPEN-QUESTIONS 251): what is ranked first.
//   1. Power adequacy (owner, 2026-10-22): an option that serves every hour ranks above one that does not.
//   2. The whole campus (owner, 2026-12-23): an option that powers every planned building ranks above one that does not.
//   3. Buildability: tier A and B rank above tier C ("unlikely to be built as it stands").
//   4. Resilience (owner, 2026-11-08, row 244): "Does not meet" ranks below the others.
//   5. IT delivered: more powered IT first (the tool's main question is the strategy that maximises the IT load).
//   6. The tenant's long-stop, when one is entered (owner, 2026-11-11 and 2026-12-29): every building within it first.
//   7. The weighted score (before it is held at the ends of its scales).
// Scores never change with the keys. Nothing is hidden: an option that ranks below says why (o.rankNote).
// ---------------------------------------------------------------------------
export function rankKeys(o, inputs) {
  const sz = o.sizing || o.sz || null;
  const en = sz && sz.energise ? sz.energise : null;
  const res = o.resilience || o.res || null;
  const allow = longStopOf(inputs);
  return {
    adequate: !(o.adequacy && o.adequacy.adequate === false),
    fullCampus: !en || en.powered === en.buildings,
    likely: !(o.deliv && o.deliv.tier === 'C'),
    resilient: !(res && res.status === 'Does not meet'),
    poweredIT: en ? en.poweredIT : sz ? sz.itMW : 0,
    onTime: !en || en.maxLate <= allow,
    soon: !en || en.maxLate <= lateLineOf(inputs), // not a key: the cheapest-strategy card asks for it (cards.js)
    ...(en ? { powered: en.powered, buildings: en.buildings, plannedIT: en.plannedIT } : {}), // for the words below; not keys
  };
}
// One number per group, higher is better (the keys in order).
function groupValue(k) {
  return (k.adequate ? 8e9 : 0) + (k.fullCampus ? 4e9 : 0) + (k.likely ? 2e9 : 0) + (k.resilient ? 1e9 : 0) + Math.min(9.9e7, Math.round(k.poweredIT * 100)) * 10 + (k.onTime ? 1 : 0);
}
// The group of an option or of a re-run option (option.js evaluateOption), for the modules that rebuild the order
// (breakeven, Monte Carlo, summary). Before the rebuild: compliance, when "rank requirement-compliant options first" is on.
export function groupRank(o, inputs) {
  if (realismOn(inputs) && o.deliv && o.deliv.buildability) return groupValue(rankKeys(o, inputs));
  const res = o.resilience || o.res || null;
  return inputs.settings && inputs.settings.rankCompliantFirst ? (res && res.status === 'Does not meet' ? 0 : 1) : 0;
}
function rankNote(k, best, inputs) {
  const allow = longStopOf(inputs);
  if (k.adequate !== best.adequate) return 'does not serve its load in every hour';
  if (k.fullCampus !== best.fullCampus) return `powers ${k.powered} of ${k.buildings} planned buildings (${Math.round(k.poweredIT)} of ${Math.round(k.plannedIT)} MW of IT)`;
  if (k.likely !== best.likely) return 'unlikely to be built as it stands';
  if (k.resilient !== best.resilient) return 'does not meet the resilience requirement';
  if (Math.abs(k.poweredIT - best.poweredIT) > 1e-6) return `powers ${Math.round(k.poweredIT)} MW of IT; the leading options power ${Math.round(best.poweredIT)} MW`;
  if (k.onTime !== best.onTime) return `starts a building more than ${allow} months after its planned date, past the tenant's long-stop`;
  return null;
}
function rankRealism(options) {
  // Equal scores: the option that names no plant it does not buy comes first (a bridge that is not bought gives the
  // figures of the same option without one), then the option code.
  const plain = (o) => (o.sizing && o.sizing.bridgeDropped ? 1 : 0);
  const sorted = options.slice().sort((a, b) => (b.groupRank - a.groupRank) || (b.orderScore - a.orderScore) || (plain(a) - plain(b)) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  sorted.forEach((o, i) => { o.rank = i + 1; });
}

function statusRank(o) {
  const r = o.resilience.status === 'Meets' ? 2 : o.resilience.status === 'Meets with flags' ? 1 : 0;
  return r;
}
// Power adequacy (OPEN-QUESTIONS 38): 1 = serves every hour, 0 = not. Options without an adequacy record (custom
// rows built outside the run) count as adequate, so nothing is demoted for a missing field.
const adequacyRank = (o) => (o.adequacy && o.adequacy.adequate === false ? 0 : 1);
export const isAdequate = (o) => adequacyRank(o) === 1;
// Pareto-dominated on (cost, carbon, ttp, deliverability) AND no better resilience status (§7.2 step 6):
// j dominates i only if j's resilience status is at least as good, and j is at least as adequate (an option
// that does not serve every hour never dominates one that does; OPEN-QUESTIONS 38). Dominance is a mark, not a score: it never
// changes a score or rank. Site fit is no longer part of it: the Site tab is a Beta feature kept out of the main
// flow and the ranking (walkthrough, 2026-10-21; BRIEF §2 principle 3, §11, AC 27), so no main-flow result may
// depend on it (interpretation recorded in BUILD-NOTES, "Slice: Site tab as Beta").
function markDominance(options) {
  const n = options.length;
  const m = options.map((o) => [o.metrics.costPlain ?? o.metrics.cost, o.metrics.carbon, o.metrics.ttp, -o.metrics.deliverability]);
  const sr = options.map(statusRank);
  const ar = options.map((o) => adequacyRank(o) + (o.deliversAll === true ? 1 : 0)); // nor does one that leaves a building without power
  const eps = 1e-9;
  for (let i = 0; i < n; i++) {
    options[i].dominatedBy = null;
    const a = m[i];
    const si = sr[i];
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const b = m[j];
      if (sr[j] < si || ar[j] < ar[i]) continue;
      let allLE = true, anyLT = false;
      for (let k = 0; k < 4; k++) {
        // Tolerance on a finite scale: with an infinite metric (LCOE with no delivered energy) the
        // old form gave Infinity − Infinity = NaN, so a finite (better) value never counted as better.
        const tol = eps * Math.max(1, Number.isFinite(a[k]) ? Math.abs(a[k]) : 0);
        if (b[k] > a[k] + tol) { allLE = false; break; }
        if (b[k] < a[k] - tol) anyLT = true;
      }
      if (allLE && anyLT) { options[i].dominatedBy = options[j].id; break; }
    }
  }
}

// "Rank requirement-compliant options first" (§11, off by default): an option is compliant unless its resilience
// status is "Does not meet". Site fit no longer counts (walkthrough, 2026-10-21: with the Site tab as Beta,
// "compliant" means the resilience status only; BRIEF §11, AC 27).
export function isRequirementCompliant(o) {
  return !(o.resilience && o.resilience.status === 'Does not meet');
}

// Ranking: power adequacy first, always (owner's decision of 2026-10-22, OPEN-QUESTIONS 38; an exception to
// principle 5): every option that serves its load in every hour ranks above every option that does not. Within each
// group, "Rank requirement-compliant options first" (if on) and then the weighted score. Scores never change.
function rankOptions(options, compliantFirst) {
  const sorted = options.slice().sort((a, b) => {
    const aa = adequacyRank(a), ab = adequacyRank(b);
    if (aa !== ab) return ab - aa;
    if (compliantFirst) {
      const ca = isRequirementCompliant(a) ? 0 : 1;
      const cb = isRequirementCompliant(b) ? 0 : 1;
      if (ca !== cb) return ca - cb;
    }
    return b.score - a.score || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  });
  sorted.forEach((o, i) => { o.rank = i + 1; });
}

// ---------------------------------------------------------------------------
// View layer (§11 user view filters, §7.2 step 6 "Hide dominated options").
// Pure: returns the visible list; never mutates score or rank.
// ---------------------------------------------------------------------------
export const DEFAULT_VIEW = Object.freeze({
  resilience: [], // statuses to show; empty = all
  siteFit: [], // site-fit statuses to show; empty = all (§11)
  flagIds: [], // show only options carrying any of these flag ids; empty = all
  hideFlagIds: [], // hide options carrying any of these
  capexCeiling: null,
  landTakeCeilingHa: null, // show only options with on-site land take at or below this (ha); null = no filter (§11)
  dominated: 'all', // 'all' | 'only' | 'non'
  hideDominated: false,
  archetypesOnly: false,
  showPartial: false, // also show the options that do not power the whole campus (work package 50; realism runs only)
  mergeSame: true, // options with the same figures take one row, the best-ranked one (o.sameAs; realism runs only)
  search: '',
  sortKey: 'rank',
  sortDir: 1,
});

export function applyView(options, view) {
  const v = { ...DEFAULT_VIEW, ...view };
  const chips = [];
  const delivery = deliveryOf(options);
  let list = campusOptions(options, v.showPartial);
  const hiddenPartial = options.length - list.length;
  if (v.resilience.length) { list = list.filter((o) => v.resilience.includes(o.resilience.status)); chips.push(`Resilience: ${v.resilience.join(', ')}`); }
  // Options the run did not lay out (a large campus, work package 13) cannot be judged by site fit or land take: they stay
  // visible, and the chip says how many (Haiku check H4, M-1).
  const notLaid = (o) => !!(o.siteFit && o.siteFit.skipped);
  const nNotLaid = (l) => l.filter(notLaid).length;
  if (v.siteFit.length) { list = list.filter((o) => notLaid(o) || (o.siteFit && v.siteFit.includes(o.siteFit.status))); const k = nNotLaid(list); chips.push(`Site fit: ${v.siteFit.join(', ')}${k ? ` (${k} not laid out, kept)` : ''}`); }
  if (v.flagIds.length) { list = list.filter((o) => o.flags.some((f) => v.flagIds.includes(f.id))); chips.push(`Has flag: ${v.flagIds.join(', ')}`); }
  if (v.hideFlagIds.length) { list = list.filter((o) => !o.flags.some((f) => v.hideFlagIds.includes(f.id))); chips.push(`Without flag: ${v.hideFlagIds.join(', ')}`); }
  if (v.capexCeiling != null) { list = list.filter((o) => o.eco.capex <= v.capexCeiling); chips.push(`Capex ≤ ${v.capexCeiling}`); }
  if (v.landTakeCeilingHa != null) { list = list.filter((o) => notLaid(o) || (o.siteFit && o.siteFit.landTakeHa <= v.landTakeCeilingHa + 1e-9)); const k = nNotLaid(list); chips.push(`Land take ≤ ${v.landTakeCeilingHa} ha${k ? ` (${k} not laid out, kept)` : ''}`); }
  if (v.dominated === 'only') { list = list.filter((o) => o.dominatedBy); chips.push('Dominated only'); }
  if (v.dominated === 'non') { list = list.filter((o) => !o.dominatedBy); chips.push('Non-dominated only'); }
  if (v.archetypesOnly) { list = list.filter((o) => o.archetype); chips.push('Archetypes only'); }
  if (v.search) { const s = v.search.toLowerCase(); list = list.filter((o) => o.name.toLowerCase().includes(s)); chips.push(`Name contains "${v.search}"`); }
  let hiddenDominated = 0;
  if (v.hideDominated) {
    const before = list.length;
    list = list.filter((o) => !o.dominatedBy || o.custom || o.pinned);
    hiddenDominated = before - list.length;
  }
  // After the filters, so that a filter which keeps only the copy still shows it.
  let mergedSame = 0;
  if (v.mergeSame) {
    const first = new Map();
    for (const o of list) { const k = o.sameAs || o.id, f = first.get(k); if (!f || o.rank < f.rank) first.set(k, o); }
    if (first.size < list.length) { const before = list.length; list = list.filter((o) => first.get(o.sameAs || o.id) === o || o.pinned || o.custom); mergedSame = before - list.length; }
  }
  const key = v.sortKey;
  const get = SORTERS[key] || SORTERS.rank;
  list = list.slice().sort((a, b) => {
    const x = get(a), y = get(b);
    if (x < y) return -1 * v.sortDir;
    if (x > y) return 1 * v.sortDir;
    return a.rank - b.rank;
  });
  // partial: the options that do not power the whole campus: how many there are (always shown beside the tick box), how many
  // this view leaves out, and the sentence for a run in which no option powers it all.
  return { list, chips, hiddenDominated, mergedSame, partial: { count: delivery.partial, hidden: hiddenPartial, noneFull: delivery.noneFull, text: delivery.text } };
}

const SORTERS = {
  rank: (o) => o.rank,
  score: (o) => -o.score,
  lcoe: (o) => o.eco.lcoe,
  capex: (o) => o.eco.capex,
  npv: (o) => o.eco.npvCost,
  carbon: (o) => o.metrics.carbon,
  cfe: (o) => -o.carbon.cfePct,
  ttp: (o) => o.ttp.metric,
  deliverability: (o) => -o.deliv.score,
  unmet: (o) => o.unmet.mwh,
  landTake: (o) => (o.siteFit && !o.siteFit.skipped ? o.siteFit.landTakeM2 : Infinity),
  siteFit: (o) => (o.siteFit && !o.siteFit.skipped ? ['Fits', 'Fits with flags', 'Does not fit'].indexOf(o.siteFit.status) : 3),
  flags: (o) => o.flags.filter((f) => !f.assumed).length, // assumed-default flags are listed apart (work package 2)
  name: (o) => o.name,
};
