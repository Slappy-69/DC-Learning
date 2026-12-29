// Plain-English summary (BRIEF §14; work package 16; OPEN-QUESTIONS 12, answered 2026-10-24 with Claude's
// recommendation, accepted in advance by the owner: templates, deterministic, offline, editable as a user note).
//
// Written from fixed templates and the run's own numbers: no language model and no network, so the Windows program
// (packaging check D12) and the hosted page give the same words for the same run. It describes the result under the
// engineer's own weights and settings; it never advises. The label is "Summary", never "Recommendation", and the
// leading option is "the option that leads under the current weights".
//
// Seven parts (§14), at most 250 words with the closing guardrail sentence (§23); each part has more detail that the
// screen and the PDF can show expanded:
//   1 leading option and its headline figures (its range from the Monte Carlo, or from a tornado run on the leader);
//   2 why it leads: the axis differences against #2, in score points;
//   3 what it gives up: where #2 or the best option on an axis does better;
//   4 confidence: the lead, the options close to it, the defaults behind it, the rank probability of a Monte Carlo;
//   5 what would change the answer: the smallest change of one weight that changes the leader (exact: the score is
//     linear in the weights and the axis ranges do not depend on them); the two nearest breakevens when the breakeven
//     table (breakeven.js, work package 17) has been run on the leader;
//   6 open flags on the leader: resilience, permitting, fuel and utilities, any other major flag, and site fit only
//     while the Site tab (Beta) is on (never in the PDF);
//   7 inputs with most influence: from a tornado run on the leader, by swing, data confidence breaking ties.
// Pure: no UI, no browser APIs.

import { CHOICES, choiceLabel, getRegistry, LABEL } from './defaults.js';
import { NA } from './generator.js';
import { sameFigures, supplyKey } from './cards.js';
import { SCORE_KEYS, isRequirementCompliant, longStopOf } from './scoring.js';
import { lateInfo, lateLine, isRealismOption } from './labels.js';
import { visibleFlags } from './view.js';
import { sortRows, measureById } from './sensitivity.js';
import { nearestFlips } from './breakeven.js';
import { GUARDRAIL, perMWh, money, sig } from '../format.js';

export const SUMMARY_TITLE = 'Summary';
export const SUMMARY_WORD_LIMIT = 250;
// Words the templates never use (§14 "no advice or directive language"); the tests read the generated text against it.
export const DIRECTIVE_WORDS = /\b(we recommend|recommend|recommended|recommendation|you should|should|must choose|choose|invest|get)\b/i;

// Words: the tokens with a letter or a digit ("·", "→", "%" and "—" are not words).
export const wordCount = (s) => String(s || '').trim().split(/\s+/).filter((t) => /[A-Za-z0-9]/.test(t)).length;

const AXIS_BASE = { cost: 'cost', carbon: 'carbon', ttp: 'time-to-power', deliverability: 'deliverability' };
// Realism rebuild (OPEN-QUESTIONS 251): the third axis is the delay against the plan, the fourth buildability.
const AXIS_REAL = { ...AXIS_BASE, ttp: 'delay against plan', deliverability: 'buildability' };
let AXIS_NAME = AXIS_BASE;
const adequate = (o) => !(o.adequacy && o.adequacy.adequate === false);
const pct0 = (x) => `${Math.round(x * 100)} %`;
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const list = (xs) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const pts = (x) => { const a = Math.abs(x); return a < 0.005 ? 'less than 0.01' : a < 10 ? a.toFixed(2) : a.toFixed(1); };
const plural = (n, one, many = `${one}s`) => `${n.toLocaleString('en-GB')} ${n === 1 ? one : many}`;

// The scores that set the order: each axis before it is held at 0 to 100 (scoring.js). They equal the scores shown unless
// an option lies past the end of a scale.
const orderScoreOf = (o) => o.orderScore ?? o.score;
const orderAxisOf = (o, k) => (o.rawScores || o.axisScores)[k];

// The figure behind each axis, as the run measures it (settings.costMetric, settings.carbonMetric). `delay`: a value of
// delay is entered (run.scoring.delay), so the cost that is scored holds the money of the delay too.
function axisFigure(k, settings, delay = null) {
  if (k === 'cost' && delay) return { name: 'cost with the value of delay', tag: 'cost with the value of delay', get: (o) => o.metrics.cost, fmt: settings.costMetric === 'npv' ? (x, n) => money(x, n) : (x, n) => perMWh(x, n) };
  if (k === 'cost') return settings.costMetric === 'npv'
    ? { name: 'NPV of net cost', tag: 'NPV', get: (o) => o.eco.npvCost, fmt: (x, n) => money(x, n) }
    : { name: 'LCOE', tag: 'LCOE', get: (o) => o.eco.lcoe, fmt: (x, n) => perMWh(x, n) };
  if (k === 'carbon') {
    if (settings.carbonMetric === 'cfe') return { name: 'hourly carbon-free energy', tag: 'hourly CFE', get: (o) => o.carbon.cfePct, fmt: (x, n) => `${sig(x * 100, n)} %` };
    const market = settings.carbonMetric === 'market';
    return { name: `carbon (${market ? 'market' : 'location'}-based)`, tag: market ? 'market-based' : '', get: (o) => (market ? o.carbon.marketG : o.carbon.locationG), fmt: (x, n) => `${sig(x, n)} g/kWh` };
  }
  if (k === 'ttp') return { name: 'time-to-power', get: (o) => o.ttp.metric, fmt: (x, n) => (x < 0.05 ? 'on time' : `${sig(x, n)} months late`) };
  return { name: 'deliverability', get: (o) => o.deliv.score, fmt: (x, n) => `${sig(x, n)} points` };
}
// The name of what an axis measures, as the run measures it: "carbon", "market-based carbon", "hourly CFE".
function figureName(k, f) { return k === 'carbon' && f.tag ? (f.tag === 'market-based' ? 'market-based carbon' : f.tag) : AXIS_NAME[k]; }
// Two values that read differently: more significant figures until they do (at most 5).
function pair(f, a, b) {
  for (let n = 3; n <= 5; n++) { const x = f.fmt(f.get(a), n), y = f.fmt(f.get(b), n); if (x !== y || n === 5) return [x, y]; }
  return [f.fmt(f.get(a), 3), f.fmt(f.get(b), 3)];
}

// "€152/MWh" and "€153/MWh" → "€152" and "€153/MWh": the unit after the last digit is written once when both share it.
function compactPair(a, b) {
  const m = /^(.*\d)(\D+)$/.exec(a);
  return m && b.endsWith(m[2]) && /\d/.test(b) ? [m[1], b] : [a, b];
}

// The options the leader is ranked with: the same power adequacy and, with "rank requirement-compliant options
// first" on, the same compliance (scoring.js rankOptions). Only these can take its place by a weight change.
function rankGroup(options, leader, compliantFirst) {
  // Realism rebuild: the options with the leader's rank keys (scoring.js rankKeys), set by the last scoring.
  if (leader.groupRank !== undefined) return options.filter((o) => o.groupRank === leader.groupRank);
  const same = (o) => adequate(o) === adequate(leader) && (!compliantFirst || isRequirementCompliant(o) === isRequirementCompliant(leader));
  return options.filter(same);
}

// The choices on which two options differ (C-list order), strategy choices first.
const STRATEGY = ['C1', 'C2', 'C3', 'C4', 'C5'];
function differingChoices(a, b) {
  const d = CHOICES.filter((c) => a.v[c.id] !== b.v[c.id] && !(a.v[c.id] === NA && b.v[c.id] === NA));
  return [...d.filter((c) => STRATEGY.includes(c.id)), ...d.filter((c) => !STRATEGY.includes(c.id))]
    .map((c) => ({ id: c.id, name: c.name, value: b.v[c.id] === NA ? 'n/a' : choiceLabel(c.id, b.v[c.id]) }));
}

// The smallest change of one weight that changes the leader (part 5). Each axis is raised towards 100 % or lowered
// towards 0 %, the others scaled in proportion; the score of every option is then (1 − t)·S + t·D, where D is its
// score under the target weights, so the crossing with the leader is exact. The reported weight is the first whole
// per cent past the crossing, and the new leader is the best option at that weight (it is checked, not assumed).
export function weightChanges(run) {
  const opts = run.options;
  if (!opts.length) return [];
  const w = run.scoring.weights;
  const leader = opts.reduce((a, b) => (a.rank < b.rank ? a : b));
  const group = rankGroup(opts, leader, !!(run.inputs.settings && run.inputs.settings.rankCompliantFirst));
  if (group.length < 2) return [];
  const out = [];
  const S = orderScoreOf, A = orderAxisOf; // the crossing is the ranking's own
  for (const k of SCORE_KEYS) {
    if (k === 'ttp' && run.scoring.delay) continue; // the delay is money on the cost axis: it has no weight of its own
    for (const dir of ['up', 'down']) {
      // Nothing to raise at 100 % or to lower at 0 %; lowering the only weighted axis leaves no weights to scale up.
      if (w[k] >= 1 - 1e-12 || (dir === 'down' && w[k] <= 1e-12)) continue;
      // D: each option's score under the target weights (all of k, or none of k with the rest in proportion).
      const D = (o) => (dir === 'up' ? A(o, k) : (S(o) - w[k] * A(o, k)) / (1 - w[k]));
      const dL = D(leader);
      let tMin = Infinity;
      for (const o of group) {
        if (o === leader) continue;
        const gap = S(leader) - S(o), gain = D(o) - dL;
        if (gain <= 1e-12) continue;
        const t = Math.max(0, gap) / (Math.max(0, gap) + gain);
        if (t < tMin) tMin = t;
      }
      if (!Number.isFinite(tMin)) continue;
      const exact = dir === 'up' ? w[k] + tMin * (1 - w[k]) : w[k] * (1 - tMin);
      const toPct = dir === 'up' ? Math.floor(exact * 100 + 1e-9) + 1 : Math.ceil(exact * 100 - 1e-9) - 1;
      if (toPct > 100 || toPct < 0) continue;
      const t = dir === 'up' ? (toPct / 100 - w[k]) / (1 - w[k]) : 1 - toPct / 100 / w[k];
      if (!(t > 0 && t <= 1 + 1e-12)) continue;
      const at = (o) => (1 - t) * S(o) + t * D(o);
      let best = leader;
      for (const o of group) { const s = at(o), sb = at(best); if (s > sb + 1e-12 || (Math.abs(s - sb) <= 1e-12 && o.id < best.id)) best = o; }
      if (best === leader) continue;
      out.push({ axis: k, dir, fromPct: Math.round(w[k] * 100), exactPct: exact * 100, toPct, change: Math.abs(toPct - w[k] * 100), newLeader: { id: best.id, rank: best.rank, name: best.name } });
    }
  }
  return out.sort((a, b) => a.change - b.change || (a.axis < b.axis ? -1 : 1));
}

// The first clause of a flag message, short enough for the summary.
export function shortFlag(m) {
  let s = String(m).split(/(?<=\.)\s/)[0].replace(/\.$/, '').replace(/\s*\(flagged in \u00a7[^)]*\)/, '');
  if (wordCount(s) > 16 && s.includes(': ')) s = s.split(': ')[0];
  if (wordCount(s) > 16) {
    // Cut at the last clause boundary (comma, semicolon, bracket) inside the first 16 words; a word cut only without one.
    const head = s.split(/\s+/).slice(0, 16).join(' ');
    const k = Math.max(head.lastIndexOf(', '), head.lastIndexOf('; '), head.lastIndexOf(' ('));
    s = k > 20 ? `${head.slice(0, k)}…` : `${head}…`;
  }
  return /^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s;
}

const RES_TEXT = { Meets: 'meets the requirement', 'Meets with flags': 'meets the requirement with flags', 'Does not meet': 'does not meet the requirement' };
const CONF_ORDER = { C: 0, B: 1, A: 2 };

// Sentences: { t: text, p: priority, keep }. Required (req): stays in the text while it fits the word limit. Optional
// (opt): moved to the part's detail first, the highest p first.
const req = (t) => ({ t, p: 0 });
const opt = (t, p) => ({ t, p });
// A required sentence the word fit never removes (Opus review N-2, owner 2026-10-30, OPEN-QUESTIONS 109): the
// nearest breakevens and the Monte Carlo's rank probability and robust pick. The flags part (its first sentence and its count line) is kept whole as well.
const keep = (t) => ({ t, p: 0, keep: true });
const part = (id, heading, sentences, more = [], condensed = null) => ({ id, heading, sentences: sentences.filter((x) => x && x.t), more, condensed });

// The cost figure is named (LCOE or NPV); a carbon figure is already named by figureName ("hourly CFE").
const vs = (k, f, a, b) => {
  const tag = k === 'cost' && f.tag ? `${f.tag} ` : '';
  const [x0, y0] = pair(f, a, b);
  if (x0 === y0) return `${tag}both ${x0}`;
  const [x, y] = compactPair(x0, y0);
  return `${tag}${x} against ${y}`;
};

// The lowest and highest LCOE of a tornado, one input at a time.
function tornadoRange(tor) {
  const vals = [tor.base.lcoe, ...tor.allRows.flatMap((r) => [r.low.lcoe, r.high.lcoe])].filter(Number.isFinite);
  return compactPair(perMWh(Math.min(...vals)), perMWh(Math.max(...vals))).join(' to ');
}

// The summary of a run. opts.sensitivity: the last tornado result (sensitivity.js), used when it was run on the leader;
// opts.siteBeta: the Site tab (Beta) is on (site-fit flags are left out otherwise, and always in the PDF).
//
// Each part is a list of sentences; a sentence with a priority p > 0 is optional. When the text would pass the word
// limit, optional sentences are moved to the part's detail, the highest p first (from the last part back), until it
// fits; nothing is lost.
export function plainSummary(run, { sensitivity = null, breakevens = null, monteCarlo = null, siteBeta = false, wordLimit = SUMMARY_WORD_LIMIT } = {}) {
  if (!run || !run.options || !run.options.length) return null;
  const settings = run.inputs.settings || {};
  const w = run.scoring.weights;
  // The leader and #2 by a linear pass (the run can hold 50,000 options and the summary updates on every weight change,
  // BRIEF §19 ≤ 300 ms); the full order only when #2 has the same figures as #1.
  let L = null, R = null;
  for (const o of run.options) { if (o.rank === 1) L = o; else if (o.rank === 2) R = o; }
  if (!L) L = run.options.reduce((a, b) => (a.rank < b.rank ? a : b));
  const group = rankGroup(run.options, L, !!settings.rankCompliantFirst);
  // A set for membership: with every combination screened (work package 23, 17,344 options on T1) an array lookup
  // inside the loop over all options below cost about 200 ms per summary.
  const inGroup = new Set(group);
  // With the realism rebuild the leader's group is its rank group, not every adequate option (known issue 56): name
  // it so, and say once which options it holds.
  const realGroup = L.groupRank !== undefined && !!L.rankKeys;
  const kind = realGroup ? '' : `${adequate(L) ? 'adequate ' : ''}${settings.rankCompliantFirst ? 'requirement-compliant ' : ''}`;
  const groupName = realGroup ? 'options in its rank group' : `${kind}options`;
  const groupDef = realGroup ? (() => {
    const k = L.rankKeys;
    const bits = [k.adequate ? 'serve the load in every hour' : 'do not serve the load in every hour', ...(k.buildings ? [k.fullCampus ? 'power every planned building' : 'do not power every planned building'] : []), k.likely ? 'are likely to be built (tier A or B)' : 'are unlikely to be built (tier C)', k.resilient ? 'meet the resilience requirement' : 'do not meet the resilience requirement', `power ${sig(k.poweredIT, 3)} MW of IT`, ...(Number.isFinite(longStopOf(run.inputs)) ? [k.onTime ? "start every building within the tenant's long-stop" : "start a building after the tenant's long-stop"] : [])];
    return `Its rank group: the ${group.length.toLocaleString('en-GB')} option${group.length === 1 ? '' : 's'} that ${list(bits)}. Options outside it rank below it whatever their score.`;
  })() : null;
  const tor = sensitivity && sensitivity.optionId === L.id && Array.isArray(sensitivity.allRows) ? sensitivity : null;
  // Monte Carlo (work package 18) finished for this leader: ranges, rank probability and the robust pick.
  const mc = monteCarlo && monteCarlo.complete && monteCarlo.leaderId === L.id && Array.isArray(monteCarlo.rows) ? monteCarlo : null;
  const mcL = mc ? mc.rows.find((r) => r.id === L.id) : null;
  AXIS_NAME = run.scoring && run.scoring.realism ? AXIS_REAL : AXIS_BASE;
  const cmp = comparedOption(run, L, R);
  const wc = weightChanges(run);
  const be = breakevens && breakevens.leaderId === L.id && Array.isArray(breakevens.rows) ? breakevens : null;
  // What the parts below read: the leader (L) and #2 (R), the option it is compared with, its rank group and how that is
  // named, and the results the text may draw on (null when not run on this leader).
  const facts = { run, settings, w, L, R, cmp, group, inGroup, realGroup, kind, groupName, groupDef, tor, mc, mcL };
  const parts = [
    leaderPart(facts),
    whyPart(facts),
    givesUpPart(facts),
    confidencePart(facts),
    changePart(facts, wc, be),
    flagsPart(L, siteBeta),
    inputsPart(facts, sensitivity),
  ];
  const notBuilt = []; // nothing the summary names is missing from the tool; kept for its readers (the screen, the PDF)
  const notRun = [...(mc ? [] : ['the Monte Carlo']), ...(be ? [] : ['the breakevens']), ...(tor ? [] : ['the tornado on #1'])];
  const { words, moved } = fitWords(parts, wordLimit);
  const out = parts.map((p) => ({ id: p.id, heading: p.heading, text: p.sentences.map((x) => x.t).join(' ') }));
  const details = Object.fromEntries(parts.map((p) => [p.id, p.more]));
  const text = `${out.map((p) => `${p.heading}. ${p.text}`).join('\n')}\n${GUARDRAIL}`;
  return {
    title: SUMMARY_TITLE, leaderId: L.id, leaderName: L.name, comparedWith: cmp ? cmp.id : null,
    parts: out, details, guardrail: GUARDRAIL, text, words, wordLimit, overLimit: words > wordLimit, moved,
    weightChanges: wc, usedTornado: !!tor, usedBreakevens: !!(breakevens && breakevens.leaderId === L.id), usedMonteCarlo: !!mc, notBuilt, notRun,
  };
}

// The option the leader is compared with: #2, or the best-ranked one with other figures when #2 has the same.
function comparedOption(run, L, R) {
  if (!R || !sameFigures(L, R)) return R;
  return run.options.slice().sort((a, b) => a.rank - b.rank).find((o) => o !== L && !sameFigures(L, o)) || null;
}

// Against the plan (realism rebuild, OPEN-QUESTIONS 248; owner, 2026-11-11: "Building starts late, this will need
// to be highlighted though"): the first part ("Leading option", BRIEF §14 keeps its seven parts) says, straight after
// the option's name, the IT it powers, any late start with its building, months, new date and cause, and its tier.
// Never trimmed.
function planFacts(run, L, li) {
  const en = li.en;
  const it = en.powered === en.buildings ? `all ${en.buildings} building${en.buildings === 1 ? '' : 's'} (${sig(en.poweredIT, 3)} MW IT)` : `${en.powered} of ${en.buildings} buildings (${sig(en.poweredIT, 3)} of ${sig(en.plannedIT, 3)} MW IT)`;
  const lateS = li.onPlan ? `The leading option powers ${it} on the planned dates.`
    : li.late.length ? `The leading option powers ${it}, with a late start: ${lateLine(li.worst).replace(/^Building/, 'building').replace(/ \((?!planned)[^()]*\)/g, '')}${li.late.length > 1 ? `; ${li.late.length - 1} more building${li.late.length - 1 === 1 ? ' is' : 's are'} late` : ''}.`
    : `The leading option powers ${it}: ${li.notBuilt.why}.`;
  const d = L.deliv;
  const tierS = d.tier === 'A' ? 'It is tier A: buildable, with no conditions beyond the standard consents.'
    : d.tier === 'B' ? `It is tier B: buildable with ${plural(d.conditions.length, 'condition')} (${d.conditions[0].text.split(':')[0].split(' (')[0]}${d.conditions.length > 1 ? `, and ${d.conditions.length - 1} more` : ''}).`
    : `It is tier C: unlikely to be built as it stands (${d.unlikely[0].text.split(':')[0]}).`;
  const more = [...li.late.map((x) => `${lateLine(x)}.`), ...d.unlikely.map((x) => `Unlikely: ${x.text}.`), ...d.conditions.map((x) => `Condition: ${x.text}.`)];
  const other = otherStart(run, L);
  // Work package 50: an option that powers the whole campus leads even when it is unlikely to be built; the summary then
  // names the best one a developer could build, with the buildings it leaves out. And when no option powers it all.
  const part0 = run.scoring && run.scoring.delivery && run.scoring.delivery.noneFull ? keep(run.scoring.delivery.text) : en.powered === en.buildings && d.tier === 'C' ? buildablePartial(run) : null;
  if (other) more.push(`The other way to start, with the same permanent supply: #${other.alt.rank} ${other.alt.name}.`);
  return { sentences: [keep(lateS.replace(/^The leading option powers/, 'It powers')), keep(tierS.replace(/^It is tier/, 'Tier')), part0, other ? other.sentence : null, li.onPlan ? null : onPlanSentence(run, L)], more };
}

// The best-ranked option that a developer could build (tier A or B, resilience met) among those that do not power the whole
// campus: named when the leader powers it all but is unlikely to be built.
function buildablePartial(run) {
  let p = null;
  for (const o of run.options) { const k = o.rankKeys; if (k && k.adequate && !k.fullCampus && k.likely && k.resilient && k.powered > 0 && (!p || o.rank < p.rank)) p = o; }
  if (!p) return keep('No option that a developer could build as it stands was found, for the whole campus or for part of it.');
  return keep(`The best option that can be built powers part of the campus: #${p.rank}, ${p.name}, ${p.rankKeys.powered} of ${p.rankKeys.buildings} buildings (${sig(p.rankKeys.poweredIT, 3)} of ${sig(p.rankKeys.plannedIT, 3)} MW IT) at ${perMWh(p.eco.lcoe)}.`);
}

// The best-ranked option that keeps every planned date, when the leader does not.
function onPlanSentence(run, L) {
  let alt = null;
  for (const o of run.options) { const e = o.sizing && o.sizing.energise; if (e && e.powered === e.buildings && e.maxLate === 0 && o.groupRank !== undefined && (!alt || o.rank < alt.rank)) alt = o; }
  return alt ? opt(`The best-ranked option that keeps every planned date is #${alt.rank}, ${alt.name}: LCOE ${perMWh(alt.eco.lcoe)} against ${perMWh(L.eco.lcoe)}.`, 2.5) : opt('No option keeps every planned date (see the plan check).', 2.5);
}

// The other way to start: with a bridge the leader is compared with the best-ranked option of the same permanent
// supply that waits for the grid, and the other way round. Null when there is none.
function otherStart(run, L) {
  const en = L.sizing.energise;
  // A bridge with no bridging duty (known issue 50) is a top-up bought early, not a bridge.
  const real = (o) => o.v.C1 === 'bridge' && (!!o.sizing.hire || (o.sizing.bridge && o.sizing.bridge.shortfallMW > 0 && !o.sizing.bridgeDropped && !o.sizing.bridgeNoDuty));
  const key = supplyKey(L), lb = real(L);
  let alt = null;
  for (const o of run.options) {
    if (o === L || o.groupRank === undefined || !o.sizing.energise || supplyKey(o) !== key || Math.abs(o.sizing.energise.poweredIT - en.poweredIT) > 1e-6) continue;
    if (real(o) === lb || o.v.C1 === 'islanded') continue;
    if (!alt || o.rank < alt.rank) alt = o;
  }
  if (!alt) return null;
  const a = alt.sizing.energise.late[0] ?? 0, b = en.late[0] ?? 0;
  return {
    alt,
    sentence: opt(lb
      ? `Waiting for the grid instead (#${alt.rank}) starts building 1 ${plural(Math.max(0, a - b), 'month')} later and costs ${perMWh(alt.eco.lcoe)} against ${perMWh(L.eco.lcoe)}.`
      : `Bridging instead (#${alt.rank}, ${alt.name.split(' · ')[0]}) starts building 1 ${plural(Math.max(0, b - a), 'month')} earlier and costs ${perMWh(alt.eco.lcoe)} against ${perMWh(L.eco.lcoe)}.`, 2.6),
  };
}

// 1. Leading option.
function leaderPart({ run, settings, w, L, tor, mc, mcL }) {
  const li = isRealismOption(L) ? lateInfo(L, run.inputs.project.analysisStart) : null;
  const plan = li ? planFacts(run, L, li) : { sentences: [], more: [] };
  const wText = SCORE_KEYS.filter((k) => !(k === 'ttp' && run.scoring.delay)).map((k) => `${AXIS_NAME[k]} ${pct0(w[k])}`).join(', ');
  const ttp = li ? (li.onPlan ? 'no delay against the plan' : `average delay ${sig(L.ttp.metric, 3)} months`) : L.ttp.metric < 0.05 ? 'power on time' : `time-to-power ${sig(L.ttp.metric, 3)} months late`;
  const more = [`Score ${L.score.toFixed(2)}; axis scores: ${SCORE_KEYS.map((k) => `${AXIS_NAME[k]} ${L.axisScores[k].toFixed(1)}`).join(', ')}.`,
    `NPV of net cost ${money(L.eco.npvCost)}; hourly carbon-free energy ${Math.round(L.carbon.cfePct * 100)} %; ${AXIS_NAME.deliverability} ${sig(L.deliv.score)} points.`];
  let range;
  if (mcL) {
    const [a, b] = compactPair(perMWh(mcL.lcoe.p10), perMWh(mcL.lcoe.p90));
    range = req(`In ${mc.samples.toLocaleString('en-GB')} Monte Carlo samples its LCOE is ${a} to ${b} (P10 to P90; P50 ${perMWh(mcL.lcoe.p50)}).`);
    more.push(`Monte Carlo P10–P90: NPV of net cost ${money(mcL.npv.p10)} to ${money(mcL.npv.p90)}; capex ${money(mcL.capex.p10)} to ${money(mcL.capex.p90)}; carbon ${sig(mcL.carbon.p10)} to ${sig(mcL.carbon.p90)} g/kWh (location-based).`);
    if (tor) more.push(`Tornado (one input at a time): LCOE ${tornadoRange(tor)}.`);
  } else if (tor) {
    // Optional, but kept longer than the inputs that follow it in part 7 (priority 1.5 against 1).
    range = opt(`With the ${plural(tor.allRows.length, 'tested input')} moved one at a time across their ranges, its LCOE is ${tornadoRange(tor)}.`, 1.5);
    more.push('That range is one input at a time (the tornado on the Sensitivity tab), not a joint range.');
  } else range = opt('These are single values: the Monte Carlo has not been run for this result (Sensitivity tab).', 4);
  // The value of delay: entered, or what the weights imply (scoring.js).
  const sc = run.scoring;
  if (sc.delay) more.push(`A month of delay is valued at ${money(sc.delay.value, 3)} per MW of IT (entered): it is added to the cost that is scored, not to the LCOE shown.`);
  else if (sc.impliedDelay) more.push(`These weights value a month of average delay at ${perMWh(sc.impliedDelay.perMWhPerMonth)}, about ${money(sc.impliedDelay.perMWMonth, 2)} per MW of IT and month.`);
  if (settings.rankCompliantFirst) more.push('Requirement-compliant options are ranked first (run setting).');
  return part('leader', 'Leading option', [
    req(`The option that leads under the current weights (${wText}${run.scoring.equalWeightsUsed ? ', equal because every weight was 0' : ''}) is #1, ${L.name}, with a score of ${L.score.toFixed(1)}.`),
    req(`LCOE ${perMWh(L.eco.lcoe)}${settings.costMetric === 'npv' ? ` (NPV of net cost ${money(L.eco.npvCost)})` : ''}, capex ${money(L.eco.capex)}, carbon ${sig(L.carbon.locationG)} g/kWh (location-based${settings.carbonMetric === 'market' ? `; market-based ${sig(L.carbon.marketG)} g/kWh` : settings.carbonMetric === 'cfe' ? `; hourly CFE ${Math.round(L.carbon.cfePct * 100)} %` : ''}), ${ttp}.`),
    ...plan.sentences,
    adequate(L) ? null : req('No option serves the load in every hour; it is the best-scoring of those that do not.'),
    range,
  ], [...plan.more, ...more]);
}

// 2. Why it leads.
function whyPart({ run, settings, w, L, R, cmp, group }) {
  if (!R) return part('why', 'Why it leads', [req('It is the only option in the run.')]);
  const s = [], more = [];
  if (sameFigures(L, R)) s.push(req('#2 has the same figures, so their order is by option code only.'));
  if (cmp && group.includes(cmp)) {
    const diffs = differingChoices(L, cmp);
    const contrib = SCORE_KEYS.map((k) => ({ k, c: w[k] * (orderAxisOf(L, k) - orderAxisOf(cmp, k)), f: axisFigure(k, settings, run.scoring.delay) }));
    const pos = contrib.filter((x) => x.c > 0.005).sort((a, b) => b.c - a.c);
    const neg = contrib.filter((x) => x.c < -0.005).sort((a, b) => a.c - b.c);
    const level = contrib.filter((x) => Math.abs(x.c) <= 0.005).map((x) => AXIS_NAME[x.k]);
    // Every part that favours #1 is named with its figures, and every part that favours #2 by its points (its figures
    // are in part 3), so the named parts add up to the gap (to rounding; parts below 0.005 points are left out).
    const negText = neg.length ? `, less ${list(neg.map((x) => `${pts(x.c)} points on ${figureName(x.k, x.f)}`))}, where #${cmp.rank} does better` : '';
    s.push(req(`It is ${pts(orderScoreOf(L) - orderScoreOf(cmp))} points ahead of #${cmp.rank}${pos.length ? `: ${list(pos.map((x) => `${pts(x.c)} points from ${figureName(x.k, x.f)} (${vs(x.k, x.f, L, cmp)})`))}${negText}` : ', a difference that rounds away on every axis'}.`));
    if (diffs.length) s.push(opt(`#${cmp.rank} differs in ${plural(diffs.length, 'choice')}, among them ${diffs[0].name.toLowerCase()}: ${diffs[0].value}.`, 3));
    if (level.length && pos.length) s.push(opt(`They are level on ${list(level)}.`, 4));
    more.push(`#${cmp.rank}: ${cmp.name} (score ${cmp.score.toFixed(2)}).`);
    if (diffs.length) more.push(`Choices of #${cmp.rank} that differ from #1: ${diffs.map((d) => `${d.id} ${d.name}: ${d.value}`).join('; ')}.`);
    for (const x of contrib) more.push(`${cap(figureName(x.k, x.f))}: ${vs(x.k, x.f, L, cmp)}; ${Math.abs(x.c) < 0.005 ? 'no weighted difference (less than 0.01 points)' : `weighted difference ${x.c > 0 ? '+' : '−'}${pts(x.c)} points, in favour of #${x.c > 0 ? 1 : cmp.rank}`}.`);
  } else if (cmp) s.push(req(`#${cmp.rank} and every option below it rank lower because ${settings.rankCompliantFirst ? 'they do not serve the load in every hour or do not meet the resilience requirement' : 'they do not serve the load in every hour'}.`));
  return part('why', 'Why it leads', s, more);
}

// 3. What it gives up.
function givesUpPart({ run, settings, w, L, cmp, group, inGroup, groupName, groupDef }) {
  const s = [], more = [];
  if (cmp && group.includes(cmp)) {
    const worse = SCORE_KEYS.map((k) => ({ k, c: w[k] * (orderAxisOf(L, k) - orderAxisOf(cmp, k)) })).filter((x) => x.c < -0.005);
    if (worse.length) s.push(req(`Against #${cmp.rank} it gives up ${list(worse.map((x) => { const f = axisFigure(x.k, settings, run.scoring.delay); return `${figureName(x.k, f)} (${vs(x.k, f, L, cmp)}, ${pts(x.c)} points)`; }))}.`));
  }
  // The best option of the group on each axis (axis score; ties keep the leader).
  const bestOn = SCORE_KEYS.map((k) => {
    const best = group.reduce((a, o) => (o.axisScores[k] > a.axisScores[k] + 1e-12 ? o : a), L);
    return { k, best, gap: best.axisScores[k] - L.axisScores[k] };
  });
  const GAP = 0.5; // axis points (of 100) below which a gap is not reported in the summary (it is in the detail)
  const gaps = bestOn.filter((x) => x.gap > GAP).sort((a, b) => b.gap - a.gap);
  gaps.slice(0, 2).forEach((x, i) => {
    const f = axisFigure(x.k, settings, run.scoring.delay);
    const [a, b] = pair(f, L, x.best);
    const t = `On ${figureName(x.k, f)} it has ${a}; the best of the ${groupName}, #${x.best.rank}, has ${b}.`;
    s.push((s.length && i === 0) || i > 0 ? opt(t, 2) : req(t));
  });
  for (const x of bestOn.filter((y) => y.gap > 1e-9)) { const f = axisFigure(x.k, settings, run.scoring.delay); const [a, b] = pair(f, L, x.best); more.push(`${cap(figureName(x.k, f))}: ${a}; best of the ${groupName}: #${x.best.rank} ${x.best.name}, ${b} (axis score ${x.best.axisScores[x.k].toFixed(1)} against ${L.axisScores[x.k].toFixed(1)}).`); }
  // Options outside the leader's group (they rank below it whatever their score) that do better on an axis (H5, M2).
  const outside = SCORE_KEYS.map((k) => {
    let best = null;
    for (const o of run.options) if (!inGroup.has(o) && o.axisScores[k] > L.axisScores[k] + GAP && (!best || o.axisScores[k] > best.axisScores[k])) best = o;
    return best ? { k, best, gap: best.axisScores[k] - L.axisScores[k] } : null;
  }).filter(Boolean).sort((a, b) => b.gap - a.gap);
  let none;
  if (group.length === 1) {
    none = `It is the only one of the ${groupName}, so nothing in its group does better${outside.length ? `; options that rank below it ${adequate(L) ? 'because they do not serve the load in every hour ' : ''}do better on ${list(outside.slice(0, 2).map((x) => { const f = axisFigure(x.k, settings, run.scoring.delay); return `${figureName(x.k, f)} (#${x.best.rank}, ${f.fmt(f.get(x.best), 3)})`; }))}` : ''}.`;
  } else if (bestOn.every((x) => x.gap <= 1e-9)) none = `It is the best of the ${groupName} on every axis, so it gives up nothing to them.`;
  else none = `On every axis it is within ${GAP} points (of 100) of the best of the ${groupName}.`;
  for (const x of outside) { const f = axisFigure(x.k, settings, run.scoring.delay); more.push(`Outside its group: #${x.best.rank} ${x.best.name} does better on ${figureName(x.k, f)} (${f.fmt(f.get(x.best), 3)} against ${f.fmt(f.get(L), 3)}).`); }
  if (groupDef) more.unshift(groupDef);
  return part('gives-up', 'What it gives up', s.length ? s : [req(none)], more);
}

// 4. Confidence.
function confidencePart({ L, group, realGroup, kind, groupName, mc, mcL }) {
  const more = [];
  const close = group.filter((o) => o !== L && orderScoreOf(L) - orderScoreOf(o) <= 1 + 1e-12).length;
  const assumed = L.flags.filter((f) => f.assumed && f.path);
  const reg = Object.values(getRegistry());
  const unv = reg.filter((r) => r.label === LABEL).length;
  // What the Monte Carlo cannot say exactly (check H6, MED-2 and LOW-2), in the detail.
  if (mc && mc.screening) more.push('The Monte Carlo ran on representative days: adequacy and the order of the options are approximate, and now and then a full-year run would put a different option first in a sample.');
  if (mc && mc.drivers.some((d) => d.widened)) more.push(`Inputs entered outside their record's range were sampled over a widened range: ${mc.drivers.filter((d) => d.widened).map((d) => d.label).join('; ')}.`);
  if (assumed.length) more.push(`Key inputs at their defaults: ${assumed.map((f) => f.message.replace(/^Assumed /, '').split(':')[0]).join('; ')}.`);
  const within = [0.1, 1, 5].map((d) => [d, group.filter((o) => o !== L && orderScoreOf(L) - orderScoreOf(o) <= d + 1e-12).length]);
  more.push(`Other ${groupName} close to the leader: ${within.map(([d, n]) => `${n.toLocaleString('en-GB')} within ${d} point${d === 1 ? '' : 's'}`).join(', ')}.`);
  return part('confidence', 'Confidence', [
    req(close ? `${plural(close, `other ${kind}option`)}${realGroup ? ' in its rank group' : ''} score${close === 1 ? 's' : ''} within 1 point of it.` : `No other ${kind}option${realGroup ? ' in its rank group' : ''} scores within 1 point of it.`),
    mcL ? keep(`In ${mc.samples.toLocaleString('en-GB')} Monte Carlo samples (top ${mc.rows.length} options) it leads in ${Math.round(mcL.pRank1 * 100)} % and is in the top three in ${Math.round(mcL.pTop3 * 100)} %; ${robustPickText(L, mc, mcL)}.`)
      : opt('Rank probability and the robust pick come from the Monte Carlo, not run for this result.', 3),
    req(`${assumed.length ? `It uses ${plural(assumed.length, 'key input')} left at ${assumed.length === 1 ? 'its default' : 'their defaults'}` : 'No key input it uses is left at its default'}; ${unv.toLocaleString('en-GB')} of ${reg.length.toLocaleString('en-GB')} default records are ${LABEL}.`),
  ], more);
}

function robustPickText(L, mc, mcL) {
  const pick = mc.rows.find((r) => r.id === mc.robustPickId);
  const how = `robust pick (most often within ${Math.round(mc.band * 100)} % of the best)`;
  if (pick && pick.id !== L.id) return `the ${how} is #${pick.rank}, not the leader (${pick.nRobust} of ${mc.samples.toLocaleString('en-GB')} samples against ${mcL.nRobust})`;
  return `it is also the ${how}${mc.robustLevelWithId ? ', level with another option within the noise of sampling' : ''}`;
}

// 5. What would change the answer.
function changePart({ group, groupName }, wc, be) {
  const s = [], more = [];
  const words = (x) => `the ${AXIS_NAME[x.axis]} weight ${x.dir === 'up' ? 'rose' : 'fell'} from ${x.fromPct} % to ${x.toPct} %`;
  if (wc.length) {
    const first = wc[0];
    const second = wc.find((x) => x.axis !== first.axis);
    if (second && second.newLeader.id === first.newLeader.id) {
      s.push(req(`#${first.newLeader.rank} would lead if ${words(first)}, or if ${words(second)}, the other weights scaled in proportion.`));
    } else {
      s.push(req(`#${first.newLeader.rank} would lead if ${words(first)}, the other weights scaled in proportion.`));
      if (second) s.push(opt(`#${second.newLeader.rank} would lead if ${words(second)}.`, 2));
    }
    for (const x of wc) more.push(`${cap(words(x))} (crossing at ${x.exactPct.toFixed(1)} %): #${x.newLeader.rank} ${x.newLeader.name} leads.`);
    more.push('Not listed: a weight at exactly 100 %, where many options tie on that axis and the order between them is by option code, and lowering a weight that is already 100 %.');
  } else s.push(req(group.length < 2 ? `No weight change alters the leader: it is the only one of the ${groupName}.` : 'No change of a single weight alters the leader.'));
  // Breakevens (work package 17, OPEN-QUESTIONS 97): the two flips nearest the current values, when the table was run on
  // this leader; otherwise said not to have been run.
  if (be) {
    const nf = nearestFlips(be, 2);
    if (nf.length) s.push(keep(`Breakevens: ${nf.map((f) => f.text).join('; ')}.`));
    else if (!be.competitors.length) s.push(keep('Breakevens: no other option with different figures was available to test against.'));
    else s.push(keep(`Breakevens: none of the ${plural(be.competitors.length, 'competitor')} overtakes it on the ${plural(be.rows.length, 'driver')} tested, within their ranges.`));
    for (const f of nearestFlips(be, Infinity)) more.push(`${cap(f.text)} (${Math.round(f.distance * 100)} % of the driver's range from today's value).`);
    more.push('The breakeven search checks a grid of points on each side of today\'s value: a swap that reverses again between two checked points is not seen.');
  } else s.push(opt('Breakevens have not been run for this result (Sensitivity tab).', 4));
  return part('change', 'What would change the answer', s, more);
}

// 6. Open flags on the leader.
function flagsPart(L, siteBeta) {
  const vis = visibleFlags(L, siteBeta).filter((f) => !f.assumed);
  const CATS = ['Permitting', 'Fuel and utilities', ...(siteBeta ? ['Site fit'] : [])];
  const resF = vis.filter((f) => f.category === 'Resilience' && f.severity !== 'info');
  const s = [req(`Resilience: ${RES_TEXT[L.resilience.status] || L.resilience.status}${resF.length ? ` (${resF.slice(0, 2).map((f) => shortFlag(f.message).replace(/: /g, ', ')).join('; ')}${resF.length > 2 ? `; and ${resF.length - 2} more` : ''})` : ''}.`)];
  for (const c of CATS) {
    const fs = vis.filter((f) => f.category === c && f.severity !== 'info');
    if (!fs.length) continue;
    const maj = fs.filter((f) => f.severity === 'major'), min = fs.filter((f) => f.severity === 'minor');
    let t;
    if (maj.length) t = `${maj.map((f) => shortFlag(f.message)).join('; ')}, ${maj.length === 1 ? 'a major flag' : `${maj.length} major flags`}${min.length ? `, and ${plural(min.length, 'minor flag')}` : ''}`;
    else t = min.length === 1 ? `${shortFlag(min[0].message)}, a minor flag` : plural(min.length, 'minor flag');
    t = t.replace(/: /g, ', ');
    s.push(maj.length ? req(`${c}: ${t}.`) : opt(`${c}: ${t}.`, 2));
  }
  const otherMajor = vis.filter((f) => f.severity === 'major' && f.category !== 'Resilience' && !CATS.includes(f.category));
  if (otherMajor.length) s.push(req(`Other major flags: ${otherMajor.map((f) => shortFlag(f.message).replace(/: /g, ', ')).join('; ')}.`));
  if (s.length === 1) s.push(req('No permitting or fuel flags.'));
  const more = vis.filter((x) => x.severity !== 'info').map((f) => `${f.category} (${f.severity}): ${f.message}`);
  // When the text is still too long with only required sentences, part 6 keeps its first sentence and this count.
  const rest = vis.filter((f) => f.severity !== 'info' && f.category !== 'Resilience');
  const nMaj = rest.filter((f) => f.severity === 'major').length, nMin = rest.length - nMaj;
  return part('flags', 'Open flags on the leader', s, more, rest.length ? `Other flags: ${plural(nMaj, 'major flag')} and ${plural(nMin, 'minor flag')}, listed in More detail.` : null);
}

// 7. Inputs with most influence.
function inputsPart({ run, tor }, sensitivity) {
  const s = [], more = [];
  if (tor) {
    const m = measureById(tor.measure === 'score' ? 'lcoe' : tor.measure);
    const reg = getRegistry();
    const conf = (r) => (reg[r.record] && reg[r.record].confidence) || 'C';
    const rows = sortRows(tor.allRows, m.id).filter((r) => r.measureSwing > 0)
      .sort((a, b) => b.measureSwing - a.measureSwing || CONF_ORDER[conf(a)] - CONF_ORDER[conf(b)] || (a.id < b.id ? -1 : 1));
    const fmt = (x) => (m.id === 'lcoe' ? perMWh(x) : m.id === 'npv' ? money(x) : `${sig(x)} ${m.unit}`);
    const ttpOf = (r) => Math.abs((r.high.ttpMetric ?? 0) - (r.low.ttpMetric ?? 0));
    // "Capex (every line)" → "capex": the short name in the summary (the full label is in the detail).
    const low = (t) => t.replace(/\s*\([^)]*\)$/, '').replace(/^[A-Z][a-z]/, (x) => x.toLowerCase());
    const ttpText = (r) => (ttpOf(r) >= 1 ? ` and time-to-power by up to ${sig(ttpOf(r), 2)} months` : '');
    if (rows.length) {
      const [a, b, c] = rows;
      s.push(req(`Of the ${plural(tor.allRows.length, 'input')} tested on #1, ${low(a.label)} (confidence ${conf(a)}) moves ${m.label} by up to ${fmt(a.measureSwing)}${ttpText(a)} across its range.`));
      if (b) s.push(opt(`Next: ${[b, c].filter(Boolean).map((r) => `${low(r.label)} (${conf(r)}), ${fmt(r.measureSwing)}${ttpText(r)}`).join('; ')}.`, 1));
    } else s.push(req(`None of the ${plural(tor.allRows.length, 'input')} tested on #1 moves its ${m.label}.`));
    more.push(`Ordered by the swing in ${m.label}; data confidence breaks ties (C, the least certain, first).`);
    for (const r of rows) more.push(`${r.label} (${r.recordLabel}, confidence ${conf(r)}): ${m.label} ${fmt(m.get(r.low))} at ${r.low.text}, ${fmt(m.get(r.high))} at ${r.high.text}.`);
  } else if (sensitivity && sensitivity.optionId) {
    const o = run.options.find((x) => x.id === sensitivity.optionId);
    s.push(req(`The last tornado was run on ${o ? `#${o.rank}` : 'another option'}, not on #1, so the inputs with most influence on the leader are not listed.`));
  } else s.push(req('The tornado has not been run on #1 (Sensitivity tab), so the inputs with most influence are not listed.'));
  return part('inputs', 'Inputs with most influence', s, more);
}

// Fit the parts to the word limit (in place): move sentences to the detail until the text fits. Returns the words left
// and the sentences moved.
function fitWords(parts, wordLimit) {
  // Optional sentences first, the highest priority number first.
  const count = () => parts.reduce((a, p) => a + p.sentences.reduce((b, x) => b + wordCount(x.t), 0), 0) + wordCount(GUARDRAIL);
  const moved = [];
  const prios = [...new Set(parts.flatMap((p) => p.sentences.map((x) => x.p)).filter((x) => x > 0))].sort((a, b) => b - a);
  for (const pr of prios) {
    if (count() <= wordLimit) break;
    for (let i = parts.length - 1; i >= 0 && count() > wordLimit; i--) {
      const p = parts[i];
      for (let j = p.sentences.length - 1; j >= 0 && count() > wordLimit; j--) {
        if (p.sentences[j].p === pr) { p.more.unshift(p.sentences[j].t); moved.push(p.sentences[j].t); p.sentences.splice(j, 1); }
      }
    }
  }
  // Still over the limit with required sentences only: first, from the last part back, move sentences after the first to the detail, but never the flags part or a
  // sentence marked keep (Opus review N-2): the leader's open flags and the nearest breakevens stay in the text, even
  // if that leaves it over the limit (reported as overLimit).
  for (let i = parts.length - 1; i >= 0 && count() > wordLimit; i--) {
    const p = parts[i];
    if (p.id === 'flags') continue;
    for (let j = p.sentences.length - 1; j >= 1 && count() > wordLimit; j--) {
      if (p.sentences[j].keep) continue;
      const [x] = p.sentences.splice(j, 1); p.more.unshift(x.t); moved.push(x.t);
    }
  }
  // Then, only if still over the limit (H5, M1: several major flags, a long option name), part 6 is condensed to its
  // first sentence and a count line, which stays (Opus review N-2). The sentences moved go to the detail.
  if (count() > wordLimit) {
    const fp = parts.find((p) => p.id === 'flags');
    if (fp && fp.condensed && fp.sentences.length > 1) {
      const gone = fp.sentences.slice(1).map((x) => x.t);
      fp.more.unshift(...gone); moved.push(...gone);
      fp.sentences = [fp.sentences[0], req(fp.condensed)];
    }
  }
  return { words: count(), moved };
}

// The key of the result a summary describes: the inputs, the leader, the weights and scoring settings, and what the text
// drew on (the Site tab, a tornado and breakevens on the leader; H5, H1 and L6). A user note written for one key is shown
// as written for an earlier result when the key changes.
export function summaryKey(run, { siteBeta = false, usedTornado = false, usedBreakevens = false, usedMonteCarlo = false } = {}) {
  if (!run || !run.options || !run.options.length) return '';
  const L = run.options.reduce((a, b) => (a.rank < b.rank ? a : b));
  return `${run.inputHash || ''}|${L.id}|${SCORE_KEYS.map((k) => Math.round(run.scoring.weights[k] * 1000)).join(',')}|${run.inputs.settings.costMetric}|${run.inputs.settings.carbonMetric}|${run.inputs.settings.rankCompliantFirst ? 1 : 0}|s${siteBeta ? 1 : 0}|t${usedTornado ? 1 : 0}|b${usedBreakevens ? 1 : 0}|m${usedMonteCarlo ? 1 : 0}`;
}
