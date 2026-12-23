// Scoring and ranking (BRIEF §5.7, §11) and dominance marking (§7.2 step 6).
//
// Scoring scope: every screened option (dominated, flagged, custom, pinned). View filters,
// "Hide dominated options" and brushing are applied AFTER scoring in applyView() and never
// change any score or rank.

import { realismOn } from './defaults.js';

export function effectiveWeights(raw) {
  const keys = ['cost', 'carbon', 'ttp', 'deliverability'];
  const sum = keys.reduce((s, k) => s + Math.max(0, Number(raw[k]) || 0), 0);
  const equal = sum <= 0;
  const w = {};
  for (const k of keys) w[k] = equal ? 0.25 : Math.max(0, Number(raw[k]) || 0) / sum;
  return { w, equal };
}

// Axis metrics, lower is better except deliverability (higher is better).
export function axisMetrics(o, settings) {
  // Nuclear plant's value left at the end of the period is not scored (work package 50, decision 14); the LCOE and NPV
  // shown keep it.
  const unscored = o.eco.pvResidualUnscored || 0;
  const cost = settings.costMetric === 'npv' ? o.eco.npvCost + unscored : unscored > 0 && o.eco.pvEnergy > 0 ? o.eco.lcoe + unscored / o.eco.pvEnergy : o.eco.lcoe;
  const carbon = settings.carbonMetric === 'market' ? o.carbon.marketG : settings.carbonMetric === 'cfe' ? 1 - o.carbon.cfePct : o.carbon.locationG;
  // The same cost measure without the end-of-period residual credit (known issue 53, OPEN-QUESTIONS 288): read by the
  // step-down cards only; it is not an axis and changes no score (non-finite only when the cost is).
  const pvRes = o.eco.pvResidual || 0, pvE = o.eco.pvEnergy ?? (o.eco.reconciliation ? o.eco.reconciliation.pvEnergy : 0);
  const costNoResidual = settings.costMetric === 'npv' ? o.eco.npvCost + pvRes : pvE > 0 && Number.isFinite(o.eco.lcoe) ? (o.eco.npvCost + pvRes) / pvE : o.eco.lcoe;
  return { cost, carbon, ttp: o.ttp.metric, deliverability: o.deliv.score, costNoResidual };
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

// opts.keepDominance: the options already carry dominatedBy for the same cost and carbon measures (a re-score after a
// weight change, work package 23): dominance does not depend on the weights, and with every combination screened it is
// the slowest step (an all-pairs check over 17,344 options on T1).
// opts.keepRanks: the options also carry their measures, rank keys, groups and notes for the same settings (another weight
// change of the same run, known issue 81): none of them depends on the weights, so only the scores and the order are new.
export function scoreOptions(options, inputs, opts = {}) {
  const { w, equal } = effectiveWeights(inputs.weights);
  const keys = SCORE_KEYS;
  const kept = !!opts.keepRanks && options.every((o) => o.metrics && o.rankKeys && Number.isFinite(o.groupRank) && o.rankNote !== undefined);
  if (!kept) for (const o of options) o.metrics = axisMetrics(o, inputs.settings);
  // Realism rebuild (OPEN-QUESTIONS 251): the rank keys of every option, and the axis scales taken over the options
  // that can lead (the best group), so that an option that could never lead no longer stretches a scale.
  const R = realismOn(inputs) && options.some((o) => o.deliv && o.deliv.buildability);
  let scaleSet = options;
  if (R) {
    let best = -Infinity;
    for (const o of options) { if (!kept) { o.rankKeys = rankKeys(o, inputs); o.groupRank = groupValue(o.rankKeys); } if (o.groupRank > best) best = o.groupRank; }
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
  if (R) {
    // The delay and buildability axes are scored on fixed scales, not on the spread of the run (min to max over a
    // narrow spread made three months on one building of nine worth as much as €28/MWh at Pego): no delay = 100 and an
    // average delay equal to the latest acceptable start = 0; the buildability score is used as it is.
    range.ttp = { lo: 0, hi: Math.max(0, (inputs.requirements && inputs.requirements.lateAllowanceM) ?? 24), fixed: true };
    range.deliverability = { lo: 0, hi: 100, fixed: true };
  }
  for (const o of options) {
    o.axisScores = {};
    let ws = 0, wr = 0;
    for (const k of keys) {
      const { lo, hi } = range[k];
      // Outside the leading group's scale an option is shown at the ends (0 or 100); the order inside the groups below
      // the leading one uses the score before it is held there, so the cheapest of them still comes first.
      const raw = axisScore(k, o.metrics[k], lo, hi);
      const s = R ? Math.max(0, Math.min(100, raw)) : raw;
      o.axisScores[k] = s;
      ws += w[k] * s; wr += w[k] * raw;
    }
    o.score = ws;
    if (R) o.orderScore = wr;
  }
  if (!opts.keepDominance) markDominance(options);
  if (R) rankRealism(options); else rankOptions(options, inputs.settings.rankCompliantFirst);
  return { weights: w, equalWeightsUsed: equal, ranges: range, scope: options.length, ...(R ? { realism: true, scaleScope: scaleSet.length } : {}) };
}

// ---------------------------------------------------------------------------
// Realism rebuild (2026-11-11, OPEN-QUESTIONS 251): what is ranked first.
//   1. Power adequacy (owner, 2026-10-22): an option that serves every hour ranks above one that does not.
//   2. Buildability: tier A and B rank above tier C ("unlikely to be built as it stands").
//   3. Resilience (owner, 2026-11-08, row 244): "Does not meet" ranks below the others.
//   4. IT delivered: more powered IT first (the tool's main question is the strategy that maximises the IT load).
//   5. The latest acceptable start (owner, 2026-11-11): every building within the allowance first.
//   6. The weighted score.
// Scores never change with the keys. Nothing is hidden: an option that ranks below says why (o.rankNote).
// ---------------------------------------------------------------------------
export function rankKeys(o, inputs) {
  const sz = o.sizing || o.sz || null;
  const en = sz && sz.energise ? sz.energise : null;
  const res = o.resilience || o.res || null;
  const allow = (inputs.requirements && inputs.requirements.lateAllowanceM) ?? 24;
  return {
    adequate: !(o.adequacy && o.adequacy.adequate === false),
    likely: !(o.deliv && o.deliv.tier === 'C'),
    resilient: !(res && res.status === 'Does not meet'),
    poweredIT: en ? en.poweredIT : sz ? sz.itMW : 0,
    onTime: !en || en.maxLate <= allow,
  };
}
// One number per group, higher is better (the keys in order).
function groupValue(k) {
  return (k.adequate ? 4e9 : 0) + (k.likely ? 2e9 : 0) + (k.resilient ? 1e9 : 0) + Math.min(9.9e7, Math.round(k.poweredIT * 100)) * 10 + (k.onTime ? 1 : 0);
}
// The group of an option or of a re-run option (option.js evaluateOption), for the modules that rebuild the order
// (breakeven, Monte Carlo, summary). Before the rebuild: compliance, when "rank requirement-compliant options first" is on.
export function groupRank(o, inputs) {
  if (realismOn(inputs) && o.deliv && o.deliv.buildability) return groupValue(rankKeys(o, inputs));
  const res = o.resilience || o.res || null;
  return inputs.settings && inputs.settings.rankCompliantFirst ? (res && res.status === 'Does not meet' ? 0 : 1) : 0;
}
function rankNote(k, best, inputs) {
  const allow = (inputs.requirements && inputs.requirements.lateAllowanceM) ?? 24;
  if (k.adequate !== best.adequate) return 'does not serve its load in every hour';
  if (k.likely !== best.likely) return 'unlikely to be built as it stands';
  if (k.resilient !== best.resilient) return 'does not meet the resilience requirement';
  if (Math.abs(k.poweredIT - best.poweredIT) > 1e-6) return `powers ${Math.round(k.poweredIT)} MW of IT; the leading options power ${Math.round(best.poweredIT)} MW`;
  if (k.onTime !== best.onTime) return `starts a building more than ${allow} months after its planned date`;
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
  const m = options.map((o) => [o.metrics.cost, o.metrics.carbon, o.metrics.ttp, -o.metrics.deliverability]);
  const sr = options.map(statusRank);
  const ar = options.map(adequacyRank);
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
  search: '',
  sortKey: 'rank',
  sortDir: 1,
});

export function applyView(options, view) {
  const v = { ...DEFAULT_VIEW, ...view };
  const chips = [];
  let list = options;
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
  const key = v.sortKey;
  const get = SORTERS[key] || SORTERS.rank;
  list = list.slice().sort((a, b) => {
    const x = get(a), y = get(b);
    if (x < y) return -1 * v.sortDir;
    if (x > y) return 1 * v.sortDir;
    return a.rank - b.rank;
  });
  return { list, chips, hiddenDominated };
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
