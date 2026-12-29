// The PDF report. Work package 10 (BRIEF §12.10) built it inputs first; work package 21 (owner 2026-11-02, "I want the
// app reports to look more like your reports … Everything really"; OPEN-QUESTIONS 141–146) rebuilt it in the layout of
// Claude's study report: the answer first, charts, short numbered sections in plain words, recommendations written by
// fixed rules, and the full inputs, defaults and tables in appendices.
//
//   front page (the answer, four headline figures, what decides it), then the sections and appendices of REPORT_SECTIONS.
//
// The Site tab (Beta) is never included: no site plan, no site-fit figures, no site geometry inputs.
// Pure: built from the run and the view state handed in; no browser APIs.
//
// The files: report.js (this one: the front page and sections 1 to 9), appendices.js, figures.js (the charts), facts.js
// (figures worked out from the run), inputs.js (the list of inputs), words.js and plain.js (texts), pdf.js (the writer).

import { PdfDoc, A4, INK, MUTED, FLAG, HEAD_FILL, STATUS_RGB, wrap } from './pdf.js';
import { flagHeadline, lower } from './plain.js';
import { inputRows } from './inputs.js';
import { monthName, plural, listText, techName, firstPart, resText, adeqText, plantText, noBridgeClause, dispatchPriceNote, mainIssue, strategyName, techPlain } from './words.js';
import { againstNoBridge, waitReference, refName, refWhat, rankingRuleText, programmeLate, bridgeClaim, gapSeries, leaderPhasing, costBuildUp, carbonByYear } from './facts.js';
import { drawGap, drawAlternatives, drawTornado, drawPhasing, timelineRows, drawTimeline, drawBuildUp, drawMix, drawCarbon } from './figures.js';
import { appendixInputs, appendixDefaults, appendixRankedList, appendixCompared, appendixEnergyBalance, appendixFlags, appendixMethod } from './appendices.js';
import { usedUtilisation, SHAPE_NAMES } from '../engine/context.js';
import { getRegistry, normalizeInputs, LABEL, LABEL_SOURCED, COUNTRIES, instantText } from '../engine/defaults.js';
import { noDutyRole } from '../engine/generator.js';
import { weatherSummary } from '../engine/weather.js';
import { topCards, cardOptions } from '../engine/cards.js';
import { measureById, sortRows } from '../engine/sensitivity.js';
import { plainSummary, summaryKey } from '../engine/summary.js';
import { isRealismOption, isRealismRun, axisLabels, lateInfo, lateLine } from '../engine/labels.js';
import { nearestFlips, gridDateAt } from '../engine/breakeven.js';
import { recommendations, gapFacts, runnerUp, bridgeDates } from '../engine/recommend.js';
import { campusDelivery, noneFullText, buildablePartialText, hireOf, lcoeWithoutPpaLoss, nearLimitsOf, powersAll, waitingForHireEnd, buildingsText } from '../engine/optionfacts.js';
import { equipmentSuggestions } from '../engine/equipment.js';
import { ensureDetail, detailIds } from '../engine/detail.js';
import { isSiteFlag } from '../engine/view.js';
import { GUARDRAIL, sig, money, monthLabel, pct, perMWh, displayCurrency, lastFullText } from '../format.js';

export { inputRows, valueText, SITE_BETA_KEYS } from './inputs.js';
export { monthName } from './words.js';
export { againstNoBridge, rankingRuleText, programmeLate, bridgeClaim, gapSeries, costBuildUp, carbonByYear } from './facts.js';

// The section headings, in order (tests and the bookmarks use them).
export const REPORT_SECTIONS = [
  '1 · The question and what was modelled', '2 · Power need against grid supply', '3 · The alternatives', '4 · Does it make financial sense?',
  '5 · Energy and carbon over the years', '6 · Permitting, land and resilience', '7 · How robust is the answer?', '8 · Recommendations', '9 · Limits of this report and what to do next',
  'Appendix A · Inputs', 'Appendix B · Defaults used', 'Appendix C · Ranked list', 'Appendix D · Compared options', 'Appendix E · Energy balance', 'Appendix F · Flags', 'Appendix G · Summary and method',
];

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// Builds the report; returns { bytes, pages, sections }. view: { compareIds, sensitivity (a tornado result or null),
// sensitivityMeasure, created (Date), appVersion, summaryNote, breakevens, monteCarlo, details: { question,
// preparedFor, preparedBy } }.
export function buildReport(run0, view = {}) {
  const R = reportContext(run0, view);
  frontPage(R);
  sectionQuestion(R);
  sectionPowerNeed(R);
  sectionAlternatives(R);
  sectionFinance(R);
  sectionEnergyCarbon(R);
  sectionPermitting(R);
  sectionRobustness(R);
  sectionRecommendations(R);
  sectionLimits(R);
  appendixInputs(R);
  appendixDefaults(R);
  appendixRankedList(R);
  appendixCompared(R);
  appendixEnergyBalance(R);
  appendixFlags(R);
  appendixMethod(R);
  const bytes = R.doc.bytes({ created: R.created });
  return { bytes, pages: R.doc.pages.length, sections: R.sections };
}

// Everything worked out once and read by the sections: the document and its helpers (H1 starts a section, P writes a
// paragraph, fig counts the figures), the run, its options and the tests run on it.
function reportContext(run0, view) {
  const { compareIds = [], sensitivity = null, sensitivityMeasure = null, created = null, appVersion = '', showPartial = false } = view;
  // Work package 23: options outside the best 2,000 keep light records; rebuild those the report reads (the top 20, the
  // best of each of the first ten strategies, waiting for the grid, the cards and the compared options).
  const run = run0.options.some((o) => o.light) ? { ...run0 } : run0;
  if (run !== run0) {
    ensureDetail(run, detailIds(run, { topN: 20, extra: compareIds }));
    ensureDetail(run, cardOptions(run.options, 10, { showPartial }).map((c) => c.o.id));
    const w = waitReference(run);
    if (w) ensureDetail(run, [w.o.id]);
  }
  const details = view.details || {};
  const I = normalizeInputs(run.inputs);
  const start = (run.meta && run.meta.analysisStart) || I.project.analysisStart;
  const ml = (m) => (m == null ? 'not reached' : monthName(monthLabel(start, m)));
  const ranked = run.options.slice().sort((a, b) => a.rank - b.rank);
  const lead = ranked[0];
  const dateText = created instanceof Date ? created.toISOString().slice(0, 10) : '';
  const dateLong = created instanceof Date ? `${created.getUTCDate()} ${MONTHS[created.getUTCMonth()]} ${created.getUTCFullYear()}` : '—';
  // Work package 42 (OPEN-QUESTIONS 300): a report made while the inputs differ from the run's says so on its first page
  // and at the start of every page's footer (the footer is cut to one line). view.outOfDate = { ranAt } (when the run
  // shown started), or null.
  const stale = view.outOfDate || null;
  const doc = new PdfDoc({ title: `Energy strategy report: ${I.project.name}`, footer: `${stale ? 'Results out of date · ' : ''}${I.project.name} · energy strategy screening study${dateText ? ` · ${dateLong}` : ''} · concept stage, indicative figures` });
  const sections = [];
  const H1 = (n, newPage = false) => { const t = REPORT_SECTIONS[n]; if (newPage && doc.y < A4.h - doc.m - 1) doc.newPage(); sections.push(t); doc.heading(t, 1); };
  const fig = { n: 0 };
  const P = (t, o = {}) => doc.prose(t, o);

  const be = view.breakevens && lead && view.breakevens.leaderId === lead.id ? view.breakevens : null;
  const mc = view.monteCarlo && view.monteCarlo.complete && lead && view.monteCarlo.leaderId === lead.id ? view.monteCarlo : null;
  const tor = sensitivity || null;
  const sm = plainSummary(run, { sensitivity: tor, breakevens: be, monteCarlo: mc, siteBeta: false });
  const rec = recommendations(run, { sensitivity: tor, breakevens: be, monteCarlo: mc });
  const g = gapFacts(run);
  const gs = gapSeries(run);
  // The alternatives follow the tick box of the screens (work package 50): options that do not power the whole campus are
  // left out unless it is on, or no option powers it all.
  const delivery = campusDelivery(run);
  const partialOut = delivery && !delivery.noneFull && !showPartial ? delivery.partial : 0;
  const tcAll = topCards(run.options, 10, new Map(), { showPartial });
  const cards = tcAll.cards;
  const tc5 = topCards(run.options, 5, new Map(), { showPartial });
  const second = lead ? runnerUp(ranked) : null; // the runner-up
  // The best option that waits for the grid (facts.js): the reference for "what keeping the programme costs".
  const ref = waitReference(run, ranked);
  const Wref = ref && ref.o !== lead ? ref.o : null;
  // The alternatives the report compares: the best option of each strategy, and that reference.
  const alts = cards.map((c) => c.o);
  if (Wref && !alts.includes(Wref)) alts.push(Wref);
  const rows = inputRows(run.inputs);
  const rowOf = new Map(rows.map((r) => [r.path, r]));
  const reg = getRegistry();
  const allRecs = Object.values(reg);
  const unverified = allRecs.filter((r) => r.label === LABEL).length;
  const sourced = allRecs.filter((r) => r.label === LABEL_SOURCED).length;
  const defs = rows.filter((r) => r.isDefault);
  const W0 = run.scoring ? run.scoring.weights : I.weights;
  const wSum = W0.cost + W0.carbon + W0.ttp + W0.deliverability;
  const Wt = Object.fromEntries(['cost', 'carbon', 'ttp', 'deliverability'].map((k) => [k, wSum <= 1.01 ? W0[k] * 100 : (W0[k] / wSum) * 100]));
  const nAdeq = run.options.filter((o) => o.adequacy && o.adequacy.status === 'Adequate').length;
  const pueFlag = (run.runFlags || []).find((f) => f.id === 'pue-entered');
  const designT = pueFlag ? (/design temperature \(([-\d.]+) \u00b0C/.exec(pueFlag.message) || [])[1] : null;
  const country = COUNTRIES[(run.meta && run.meta.country) || (run.ctx && run.ctx.country)] || null;
  const ws = weatherSummary(I);
  const lastPhase = I.load.phases.length ? I.load.phases[I.load.phases.length - 1].date : start;
  return {
    view, created, appVersion, compareIds, sensitivityMeasure, details, stale, dateLong,
    doc, sections, H1, P, fig,
    run, I, start, ml, lastPhase, country, ws, designT,
    delivery, partialOut, listed: partialOut ? ranked.filter((o) => powersAll(o) || o.pinned || o.custom) : ranked,
    ranked, lead, second, Wref, ref, alts, cards, tcAll, tc5, nAdeq, Wt,
    be, mc, tor, sm, rec, g, gs,
    rows, rowOf, defs, allRecs, unverified, sourced,
  };
}

// ---- Front page ----

function frontPage(R) {
  const { doc, lead, g, Wref, ref, gs, ml, I, lastPhase, sm } = R;
  titleBlock(R);
  runNotices(R);
  if (lead) {
    campusNotice(R);
    answer(R);
    if (isRealismOption(lead)) againstThePlan(R);
    doc.tiles(frontTiles({ lead, g, Wref, ref, gs, ml, I, lastPhase }));
    if (sm) {
      doc.heading('What decides it', 2);
      const order = ['why', 'gives-up', 'change', 'confidence', 'inputs'];
      const items = order.map((id) => sm.parts.find((p) => p.id === id)).filter((p) => p && p.text && !/^The tornado has not been run|^The last tornado was run on/.test(p.text)).map((p) => `**${p.heading}.** ${p.text}`);
      doc.list(items, { size: 9.5 });
    }
    engineersNote(R);
  }
  doc.ensure(22); // its two lines stay together
  doc.para(GUARDRAIL, { size: 7.5, color: MUTED, gap: 2 });
}

function titleBlock(R) {
  const { doc, I, details, dateLong, run, appVersion } = R;
  doc.kicker('Energy strategy screening study · concept stage');
  for (const l of wrap(I.project.name, doc.width, 22, true)) { doc.y -= 25; doc.text(doc.m, doc.y, l, 22, true, INK); }
  doc.y -= 8;
  const subtitle = details.question && String(details.question).trim()
    ? String(details.question).trim()
    : `Which energy strategy suits the ${sig(I.load.itMW, 3)} MW campus, what it costs and what decides it`;
  for (const l of wrap(subtitle, doc.width, 11.5, 'F1')) { doc.y -= 15; doc.text(doc.m, doc.y, l, 11.5, 'F1', INK); }
  doc.rule({ before: 12, after: 9 });
  doc.columns([
    [details.preparedFor ? `**Prepared for:** ${details.preparedFor}` : null, details.preparedBy ? `**Prepared by:** ${details.preparedBy}` : null, `**Date:** ${dateLong}`].filter(Boolean),
    [`**Basis:** concept-design energy strategy tool${run.engineVersion ? ` (engine ${run.engineVersion}${appVersion ? `, app ${appVersion}` : ''})` : ''}; ${run.options.length.toLocaleString('en-GB')} strategies screened hour by hour`, '**Status:** screening study; indicative figures, not for investment decisions'],
  ]);
  doc.rule({ before: 6, after: 12 });
}

// What the reader must know before the answer: results out of date.
function runNotices(R) {
  const { P, stale } = R;
  const whatIf = instantText(R.run && R.run.inputs);
  if (whatIf) P(`**What-if run.** ${whatIf}`, { size: 10, lead: 1.4, gap: 10, color: STATUS_RGB.warn });
  if (stale) {
    const at = stale.ranAt ? new Date(stale.ranAt) : null;
    const when = at && !Number.isNaN(at.getTime()) ? ` (the run of ${at.getUTCDate()} ${MONTHS[at.getUTCMonth()]} ${at.getUTCFullYear()} at ${String(at.getUTCHours()).padStart(2, '0')}:${String(at.getUTCMinutes()).padStart(2, '0')} UTC)` : '';
    P(`**Results out of date.** The inputs were changed after the run this report shows${when}, and the run was not repeated. Every figure and every input in this report is that run's; the later changes are not in it. Run the study again for a report of the inputs as they are now.`, { size: 10, lead: 1.4, gap: 10, color: STATUS_RGB.warn });
  }
}

// No option powers the whole campus, or the leader does and is unlikely to be built: said before the answer.
function campusNotice(R) {
  const t = noneFullText(R.delivery) || buildablePartialText(R.run);
  if (t) R.P(`**${/^No option/.test(t) ? 'The whole campus' : 'Read this first'}.** ${t}`, { size: 10, lead: 1.4, gap: 8, color: STATUS_RGB.warn });
}

// The month the last building reaches full load, and how far that is from the programme (pl = programmeLate(lead)).
function lastBuildingText(lead, pl, ml) {
  if (pl.notBuilt > 0) return `, and ${plural(pl.notBuilt, 'building')} of ${pl.buildings} ${pl.notBuilt === 1 ? 'is' : 'are'} not built`;
  if (lead.ttp.lastFullM == null) return '';
  const late = plural(Math.round(pl.late), 'month');
  const against = pl.buildings
    ? (pl.late > 0 ? `; the most delayed building starts ${late} after its planned date` : '; every building starts on its planned date')
    : (pl.late > 0 ? `, ${late} after the programme` : ', on the programme');
  return ` and its last building reaches full load in ${ml(lead.ttp.lastFullM)}${against}`;
}
// The gap before the grid, and what the leader's bridging plant does about it (claim = bridgeClaim(lead, gs)).
function gapText(lead, g, claim, ml) {
  const gap = ` On the plan's dates the grid leaves a gap of up to ${sig(g.temporary.peakMW, 3)} MW at design for ${plural(g.temporary.months, 'month')} from ${ml(g.temporary.firstMonth)}`;
  // Hired sets first (a staged bridge), or hired sets alone up to the hire limit: what, how much, how long, and which
  // buildings wait for what comes after them.
  const h = lead.sizing.hire;
  if (h) {
    const br = lead.sizing.bridge, own = br && br.mw > 0 ? `${sig(br.mw, 3)} MW of ${techPlain(br.tech)}` : null;
    return `${gap}. The leader bridges it with ${hireText(h)} from ${ml(h.availMonth)} to ${ml(h.endMonth)}${own ? `; then its own ${own} ${claim && claim.bridges && lead.sizing.T > h.endMonth ? `carries the load until the grid does in ${ml(lead.sizing.T)}` : 'takes over'}` : ', when the grid takes over'}.${heldText(lead, ml)}`;
  }
  if (!claim) return `${gap}.`;
  const plant = `${sig(lead.sizing.bridge.mw, 3)} MW of ${lower(techName(lead.sizing.bridge.tech))}`;
  if (claim.bridges) {
    // The leader's own dates, when its first building starts later than planned (B-14: 60 months here, 53 of hire there).
    const bd = bridgeDates(lead);
    return bd && bd.from > g.temporary.firstMonth
      ? `${gap}. The leader's first building starts in ${ml(bd.from)}, and ${plant} carries the load from then${bd.until != null ? ` until ${ml(bd.until)}, ${plural(bd.until - bd.from, 'month')}` : ''}.`
      : `${gap}, which the leader bridges with ${plant}.`;
  }
  return `${gap}. The leader's ${plant} ${noBridgeClause(claim, ml)}${claim.noDuty ? `; it is a ${noDutyRole(lead.v)}` : ''}.`;
}
const hireText = (h) => `${sig(h.mw, 3)} MW of rented gas sets (${h.units} × ${sig(h.unitMW, 3)} MW, spare sets included)`;
// The buildings that wait for the end of the hire, each with its month; and the limit, when the hire is held at it.
function heldText(lead, ml) {
  const h = lead.sizing.hire, en = lead.sizing.energise, wait = waitingForHireEnd(en, h);
  const near = nearLimitsOf(lead).find((x) => x.id === 'hire-held');
  const held = near ? ` The hire is held at the limit of ${sig(near.limit, 3)} MW on one site` : '';
  if (!wait.length) return held ? `${held}.` : '';
  const next = lead.sizing.bridge && lead.sizing.bridge.mw > 0 ? 'its own engines' : 'the grid';
  const who = `${buildingsText(wait)} ${wait.length === 1 ? 'waits' : 'wait'} for ${next} (${listText([...new Set(wait.map((k) => ml(en.starts[k - 1])))])})`;
  return held ? `${held}, so ${who}.` : ` ${who[0].toUpperCase()}${who.slice(1)}.`;
}
// The leader against the reference (waitReference): the building dates first, then the cost.
function againstReferenceText(lead, ref) {
  const Wref = ref.o, c = againstNoBridge(lead, Wref);
  const cost = `costs ${money(Math.abs(c.d), 3)} ${c.d >= 0 ? 'more' : 'less'} in present value`;
  const against = ` Against ${refName(ref)} (#${Wref.rank}: ${refWhat(ref)}), it`;
  if (!c.dated) return `${against} ${cost}.`;
  const dates = c.same ? 'starts every building in the same month'
    : c.more > 0 ? `powers ${plural(c.more, 'more building')}`
      : c.more < 0 ? `powers ${plural(-c.more, 'building')} fewer`
        : c.avgEarlier > 0 ? `starts its buildings ${sig(c.avgEarlier, 2)} months earlier on average`
          : `starts its buildings ${sig(-c.avgEarlier, 2)} months later on average`;
  const split = c.same ? `: ${money(Math.abs(c.dCap), 3)} ${c.dCap >= 0 ? 'more' : 'less'} capex and ${money(Math.abs(c.dRun), 3)} ${c.dRun >= 0 ? 'more' : 'less'} running cost, energy, fuel and carbon` : '';
  return `${against} ${dates} and ${cost}${split}.`;
}

// The answer in one paragraph.
function answer(R) {
  const { P, lead, second, Wref, ref, g, gs, ml, rec } = R;
  // Known issue 49 (OPEN-QUESTIONS 285, both): the month the supply is ready for the full design load and the month the
  // last building reaches it are two months; "on the programme" means every building on its planned date.
  const pl = programmeLate(lead);
  const fullS = lead.ttp.fullLoadM == null ? 'its supply never carries the full design load within the timeline'
    : `its supply is ready for the full design load${pl.notBuilt ? ' of the buildings it powers' : ''} in ${ml(lead.ttp.fullLoadM)}`;
  const lastS = lastBuildingText(lead, pl, ml);
  const gapS = g && g.temporary.months > 0 ? gapText(lead, g, bridgeClaim(lead, gs), ml)
    : g ? ' The grid import carries the design load in every month of the programme.' : '';
  const permS = g && g.permanent.months > 0 ? ` At full build the design load is above the grid import by up to ${sig(g.permanent.peakMW, 3)} MW for the life of the campus.` : '';
  const wS = Wref ? againstReferenceText(lead, ref) : '';
  const rS = second && rec.items.some((x) => x.id === 'runner-up') ? ` #${second.rank} is close behind, ${(lead.score - second.score) < 0.995 ? (lead.score - second.score).toFixed(2) : sig(lead.score - second.score, 2)} points below it on the weighted score.` : '';
  const adeqS = lead.adequacy && lead.adequacy.adequate === false ? ' No option meets the power need in every hour, so this is the best of a set that falls short.' : '';
  // The hire bill beside the capex (study finding B-05): a rented fleet can cost more than everything that is bought.
  const hire = hireOf(lead), exPpa = lcoeWithoutPpaLoss(lead);
  const hireS = hire ? `, and it pays ${money(hire.total, 3)} to hire plant${hire.months ? ` for ${plural(hire.months, 'month')}${lead.sizing.hire && lead.sizing.hire.payTo > lead.sizing.hire.endMonth ? ' (with the overlap)' : ''}` : ''}, a running cost that is not in the capex` : '';
  const exS = exPpa != null ? ` The cost per MWh counts the loss on contracted PPA energy that the grid connection cannot deliver; without that loss it is ${perMWh(exPpa, 3)}.` : '';
  P(`**The answer.** The leading option is **#1 ${lead.name}**. It supplies the campus at **${perMWh(lead.eco.lcoe, 3)}** with ${sig(lead.carbon.locationG, 3)} gCO2e/kWh; ${fullS}${lastS}. Its capex is ${money(lead.eco.capex, 3)}${hireS}.${exS}${gapS}${permS}${wS}${rS}${adeqS}`, { size: 10, lead: 1.4, gap: 9 });
}

// Realism rebuild (2026-11-11; owner: "Building starts late, this will need to be highlighted though"): the IT the
// leader powers, every late start with its building, months, new date and cause, and its buildability tier.
function againstThePlan(R) {
  const { P, lead, start } = R;
  const li = lateInfo(lead, start), en = lead.sizing.energise, d = lead.deliv;
  const itS = en.powered === en.buildings ? `all ${plural(en.buildings, 'building')} (${sig(en.poweredIT, 3)} MW IT)` : `${en.powered} of ${en.buildings} buildings (${sig(en.poweredIT, 3)} of ${sig(en.plannedIT, 3)} MW IT)`;
  const lateS = li.onPlan ? 'Every building starts on its planned date.' : `${li.late.length ? `**Late against the plan:** ${li.late.map((x) => lateLine(x).replace(/ \([^()]*MW units\)/g, '')).join('. ')}.` : ''}${li.notBuilt ? ` **Not built:** building${li.notBuilt.to > li.notBuilt.from ? `s ${li.notBuilt.from} to ${li.notBuilt.to}` : ` ${li.notBuilt.from}`}: ${li.notBuilt.why}.` : ''}`;
  const tierS = d.tier === 'A' ? 'Tier A: buildable with no conditions beyond the standard consents.' : d.tier === 'B' ? `Tier B: buildable with ${plural(d.conditions.length, 'condition')}, each someone else's decision: ${d.conditions.map((c) => c.text).join('; ')}.` : `Tier C: unlikely to be built as it stands: ${d.unlikely.map((c) => c.text).join('; ')}.`;
  P(`**Against the plan.** The leading option powers ${itS}. ${lateS}`, { size: 9.6, lead: 1.35, gap: 6 });
  // The hire held at its limit is said in the answer, with the building that waits.
  const near = nearLimitsOf(lead).filter((x) => x.id !== 'hire-held');
  P(`**Buildability.** ${tierS.replace(/ \([^()]*MW units\)/g, '')}`, { size: 9.6, lead: 1.35, gap: near.length ? 6 : 10 });
  if (near.length) P(`**Close to a limit.** ${near.slice(0, 3).map((x) => x.text.replace(/\.?$/, '.')).join(' ')}${near.length > 3 ? ` And ${near.length - 3} more in section 6.` : ''}`, { size: 10, lead: 1.4, gap: 10 });
}

function engineersNote(R) {
  const { doc, P, view, run, sm } = R;
  const note = view.summaryNote && typeof view.summaryNote.text === 'string' ? view.summaryNote : null;
  if (!note) return;
  // Since 2026-12-15 an edited note is printed whether or not the Site tab was on when it was written (the Site tab
  // is out of Beta and on by default: leaving such notes out left out nearly every note). Its key is checked with
  // the Site tab as it was when the note was written.
  doc.heading("Engineer's note (edited)", 2);
  if (sm && note.key !== summaryKey(run, { siteBeta: !!note.siteBeta, usedTornado: sm.usedTornado, usedBreakevens: sm.usedBreakevens, usedMonteCarlo: sm.usedMonteCarlo })) doc.para(`Written for an earlier result (leader then: ${note.leaderName || 'not recorded'}); the figures in this report are for this run.`, { size: 8.5, color: FLAG });
  for (const t of note.text.split(/\n+/)) P(t, { size: 9.5 });
  doc.para(`Edited ${String(note.editedAt || '').slice(0, 10)}.`, { size: 7.5, color: MUTED });
}

// Four headline figures in the order of the study report: the gap, the bridging plant, the cost against waiting for
// the grid (or per MW-month of IT on time) and the months late; LCOE, capex and carbon fill any place left.
function frontTiles({ lead, g, Wref, ref, gs, ml, I, lastPhase }) {
  const t = [];
  if (g && g.temporary.months > 0) t.push({ big: `${sig(g.temporary.peakMW, 3)} MW`, caption: `gap to bridge at design: grid import below the facility load for ${plural(g.temporary.months, 'month')} from ${ml(g.temporary.firstMonth)}` });
  else if (g && g.permanent.months > 0) t.push({ big: `${sig(g.permanent.peakMW, 3)} MW`, caption: 'permanent shortfall at full build: design load above the grid import for the life of the campus' });
  else t.push({ big: '0 MW', caption: 'gap to bridge: the grid import carries the design load in every month' });
  const br = lead.sizing && lead.sizing.bridge, hs = lead.sizing && lead.sizing.hire;
  if (hs) {
    const hire = hireOf(lead), wait = waitingForHireEnd(lead.sizing.energise, hs), own = br && br.mw > 0;
    t.push({ big: `${sig(hs.mw, 3)} MW`, caption: `rented gas sets bridging the gap (${hs.units} × ${sig(hs.unitMW, 3)} MW) from ${ml(hs.availMonth)} to ${ml(hs.endMonth)}${own ? `, then ${sig(br.mw, 3)} MW of the campus's own ${techPlain(br.tech)}` : ''}${wait.length ? `; ${buildingsText(wait)} ${wait.length === 1 ? 'waits' : 'wait'} for ${own ? 'the engines' : 'the grid'}` : ''}${hire ? `; hire ${money(hire.total, 3)} in all` : ''}` });
  } else if (br && br.mw > 0) {
    const after = { remove: 'removed when the grid is ready', backup: 'then kept as backup', prime: 'then kept as prime power', split: 'then kept for the shortfall', gridServices: 'then kept for grid services' }[lead.v.C3] || '';
    // Known issue 50: plant ready only after the gap bridges none of it, and the tile says so.
    const claim = bridgeClaim(lead, gs);
    const hire = hireOf(lead);
    const units = br.units ? ` (${br.units} × ${sig(br.unitMW, 3)} MW)` : '';
    t.push({ big: `${sig(br.mw, 3)} MW`, caption: claim && !claim.bridges
      ? `${lower(techName(br.tech))}${units}${claim.why === 'covered' ? ': the firm plant carries the gap, so it bridges none of it' : claim.why === 'noGap' ? ': no gap on the leader\'s building dates, so it bridges none of it' : `, ready ${ml(claim.ready)}, after the gap: it bridges none of it`}${claim.noDuty ? `; a ${noDutyRole(lead.v)}` : ''}`
      : `${lower(techName(br.tech))} bridging the gap${units}${after ? `, ${after}` : ''}${hire ? `; hire ${money(hire.total, 3)} in all` : ''}` });
  }
  if (Wref) {
    const c = againstNoBridge(lead, Wref);
    const d = c.d;
    const itMWm = c.dated ? (c.same ? 0 : c.itMWm) : ((Wref.ttp.gapMWm || 0) - (lead.ttp.gapMWm || 0)) / gs.perMWIT;
    if (d > 0 && itMWm > 1) t.push({ big: money(d / itMWm, 3), caption: `per MW-month of IT handed over on time: the extra present value of keeping the programme (${money(d, 3)} against #${Wref.rank}, ${ref.waits ? 'which waits for the grid' : 'which has no bridging plant'}) over ${Math.round(itMWm).toLocaleString('en-GB')} MW-months` });
    else t.push({ big: `${money(Math.abs(d), 3)} ${d >= 0 ? 'more' : 'less'}`, caption: `present value of net cost than ${refName(ref)} (#${Wref.rank}), over ${I.economics.periodYears} years${c.dated && c.same ? ', with the same building dates' : ''}` });
  }
  // Known issue 49 (OPEN-QUESTIONS 285, both): the months late are the most delayed building's (every building, not only
  // the last); the caption gives both months, the supply ready for the full design load and the last building at full load.
  const pl = programmeLate(lead);
  const both = `supply ready for the full design load${pl.notBuilt ? ' of the buildings it powers' : ''} ${ml(lead.ttp.fullLoadM)}${pl.notBuilt ? '' : `; last building at full load ${ml(lead.ttp.lastFullM)}`}; last handover planned ${monthName(lastPhase)}`;
  t.push(pl.notBuilt > 0
    ? { late: true, big: `${pl.notBuilt} of ${pl.buildings}`, caption: `buildings not built (${both})` }
    : { late: true, big: plural(Math.round(pl.late), 'month'), caption: `${pl.buildings ? 'late for the most delayed building' : 'late'} against the programme (${both})` });
  const fill = [
    { big: perMWh(lead.eco.lcoe, 3), caption: `LCOE of the leader: present value of energy costs ÷ energy supplied, ${I.economics.periodYears} years at ${pct(I.economics.wacc, 1)} real` },
    { big: money(lead.eco.capex, 3), caption: `capex of the leader, with ${pct(I.economics.contingency, 0)} contingency` },
    { big: `${sig(lead.carbon.locationG, 3)} g/kWh`, caption: 'carbon of the leader, location-based (Scope 1 and 2)' },
  ];
  while (t.length < 4 && fill.length) t.push(fill.shift());
  // Keep the months late last.
  const late = t.findIndex((x) => x.late);
  const out = t.filter((_, k) => k !== late).slice(0, 3);
  out.push(t[late]);
  return out;
}

// How many options were screened, counted by where they came from (study finding B-14: "1,658 of 1,112 possible").
export function screenedText(run) {
  const n = run.options.length, g = run.generation, f = (x) => x.toLocaleString('en-GB');
  if (!g || !(g.totalCombinations > 0)) return `It screened ${plural(n, 'strategy', 'strategies')};`;
  const added = run.search && run.search.added > 0 ? run.search.added : 0, own = n - added;
  const base = own >= g.totalCombinations ? (own === 1 ? 'the one possible combination of the technology choices' : `all ${f(own)} possible combinations of the technology choices`) : `${f(own)} of the ${f(g.totalCombinations)} possible combinations of the technology choices`;
  return `It screened ${plural(n, 'strategy', 'strategies')}: ${base}${added ? `, and ${plural(added, 'further size')} found by the sizing search` : ''};`;
}

// The charge on a MWh from the grid in its parts (work package 50, decision 8), as the run used it.
function gridChargeRow(run) {
  const g = run.gridCharge || (run.ctx && run.ctx.gridCharge);
  if (!g || !Number.isFinite(g.total)) return null;
  const m = (x) => perMWh(x, 3);
  return g.separated ? `${m(g.total)}: ${listText(g.parts.map((p) => `${p.label.toLowerCase()} ${m(p.value)}`))}.${g.text ? ` ${g.text}` : ''}` : `${m(g.total)}. ${g.text}`;
}

// 1 · The question and what was modelled
function sectionQuestion(R) {
  const { doc, H1, P, details, I, start, lastPhase, country, Wt, run, nAdeq, rowOf, ws, designT, ml, defs } = R;
  H1(0, true);
  const AX = axisLabels(isRealismRun(run));
  if (details.question && String(details.question).trim()) P(`**The question.** ${String(details.question).trim()}`);
  const ph = I.load.phases;
  P(`**The campus.** ${sig(I.load.itMW, 4)} MW of IT in ${plural(ph.length, 'phase')} from ${monthName(ph[0] ? ph[0].date : start)} to ${monthName(lastPhase)}, on a site of ${sig(I.site.areaHa, 3)} ha at ${I.project.lat}, ${I.project.lon}${country ? ` (${country.name})` : ''}. The grid offers ${sig(I.grid.nowMW, 3)} MW of import now and ${sig(I.grid.fullMW, 3)} MW from ${monthName(I.grid.fullDate)}.`);
  P(`**What the tool did.** It built each strategy's plant, ran it hour by hour (8,760 hours a year) over ${I.economics.periodYears} years from ${monthName(start)} and scored it on cost (${sig(Wt.cost, 3)} %), carbon (${sig(Wt.carbon, 3)} %), ${AX.ttp.toLowerCase()} (${sig(Wt.ttp, 3)} %) and ${AX.deliverability.toLowerCase()} (${sig(Wt.deliverability, 3)} %). ${screenedText(run)} ${nAdeq.toLocaleString('en-GB')} ${nAdeq === 1 ? 'meets' : 'meet'} the power need in every hour and ${nAdeq === 1 ? 'ranks' : 'rank'} first.`);
  {
    const st = (paths, names) => {
      const ds = paths.map((p, i) => [rowOf.get(p), names[i]]).filter(([r]) => r);
      const d = ds.filter(([r]) => r.isDefault);
      if (!d.length) return 'Entered';
      if (d.length === ds.length) return `Tool default (${LABEL})`;
      return `Entered; tool default for ${listText(d.map(([, n]) => n))}`;
    };
    const byCountry = (p, unit) => { const x = getPathValue(I, p); return x === 'by country' || x == null ? 'country default' : `${sig(Number(x), 3)} ${unit}`; };
    const keyRows = [
      ['Site', `${sig(I.site.areaHa, 3)} ha at ${I.project.lat}, ${I.project.lon}${country ? `, ${country.name}` : ''}`, st(['site.areaHa', 'project.lat', 'project.country'], ['area', 'location', 'country profile'])],
      ['Weather', ws ? ws.text : `synthetic ${country ? country.name : 'country'} profile (made-up hourly temperatures)${designT ? `; design day ${designT} °C` : ''}`, rowOf.get('weather').isDefault ? `Tool default (${LABEL})` : 'Entered'],
      ['IT load and programme', `${sig(I.load.itMW, 4)} MW: ${ph.slice(0, 8).map((p) => `${sig(Number(p.itMW), 3)} MW in ${monthName(p.date)}`).join('; ')}${ph.length > 8 ? `; and ${ph.length - 8} more` : ''}`, st(['load.itMW', 'load.phases'], ['IT load', 'phasing'])],
      ['Load', `${SHAPE_NAMES[I.load.shape] || I.load.shape} shape, ${pct(usedUtilisation(I.load).value, 0)} average utilisation; each phase starts at ${pct(I.load.rampStart, 0)} and reaches full over ${plural(I.load.rampMonths, 'month')}`, st(['load.shape', usedUtilisation(I.load).path, 'load.rampStart', 'load.rampMonths'], ['shape', 'utilisation', 'ramp start', 'ramp months'])],
      ['PUE', `annual ${sig(I.load.pueAnnual, 3)}, maximum ${sig(I.load.pueMax, 3)} at the design day${designT ? ` (${designT} °C)` : ''}; the hourly PUE follows the weather between them${I.load.ancillaryFrac ? `; plus ${pct(I.load.ancillaryFrac, 1)} of IT outside the PUE` : ''}`, st(['load.pueAnnual', 'load.pueMax'], ['annual PUE', 'maximum PUE'])],
      ['Grid', `${sig(I.grid.nowMW, 3)} MW now, ${sig(I.grid.fullMW, 3)} MW from ${monthName(I.grid.fullDate)}${I.grid.steps && I.grid.steps.length ? ` (${I.grid.steps.length} steps between)` : ''}; export ${sig(I.grid.exportMW, 3)} MW; connection charge ${money(I.grid.connectionCharge, 3)}`, st(['grid.nowMW', 'grid.fullMW', 'grid.fullDate', 'grid.connectionCharge'], ['import now', 'full import', 'full date', 'connection charge'])],
      ['Gas', `${({ yes: 'available', no: 'not available', unknown: 'availability not known' })[String(I.utilities.gasAvailable).toLowerCase()] || String(I.utilities.gasAvailable)}${Number(I.utilities.gasDateMonths) > 0 ? ` from ${ml(Number(I.utilities.gasDateMonths))}` : ''}; commodity price ${byCountry('utilities.gasPrice', '€/MWh')}`, st(['utilities.gasAvailable', 'utilities.gasDateMonths', 'utilities.gasPrice'], ['availability', 'date', 'price'])],
      ['Backup', `${pct(I.requirements.backedPct, 0)} of the facility at design, ${I.requirements.topology}, ${sig(I.requirements.autonomyH, 3)} h of fuel, ${sig(I.requirements.upsMin, 3)} min UPS`, st(['requirements.backedPct', 'requirements.topology', 'requirements.autonomyH', 'requirements.upsMin'], ['share backed', 'topology', 'autonomy', 'UPS'])],
      ['Prices and carbon', `grid price ${sig(I.grid.priceMultiplier, 3)} × the country profile; carbon price ${byCountry('economics.carbonPrice', '€/t')}; electricity price escalation ${pct(I.economics.elecEscalation, 1)} a year (real)`, st(['grid.priceMultiplier', 'economics.carbonPrice', 'economics.elecEscalation'], ['grid price', 'carbon price', 'escalation'])],
      ...(gridChargeRow(run) ? [['Grid charge', gridChargeRow(run), st(['grid.priceAdder'], ['charge'])]] : []),
      ['Economics', `${I.economics.periodYears} years from ${monthName(start)}, ${pct(I.economics.wacc, 1)} real discount rate, ${pct(I.economics.contingency, 0)} contingency; costs in ${displayCurrency().code === 'EUR' ? 'euro' : `${displayCurrency().code} at ${displayCurrency().rate} per euro`}`, st(['economics.periodYears', 'economics.wacc', 'economics.contingency', 'project.analysisStart'], ['period', 'WACC', 'contingency', 'start'])],
    ];
    doc.table([{ label: 'Input', w: 0.8 }, { label: 'Value used', w: 2.6 }, { label: 'Basis', w: 1.3 }], keyRows, { size: 7.8, headSize: 7.8, zebra: false, headFill: HEAD_FILL });
    doc.caption(`Every input, with its value and whether it was entered or left at the tool's default, is in Appendix A; the ${defs.length} defaults used are in Appendix B. Every default is labelled "${LABEL}" until it is researched.`);
  }
}

// 2 · Power need against grid supply
function sectionPowerNeed(R) {
  const { doc, H1, P, g, gs, ml, I, start, fig, alts, lead, Wref, ref, run } = R;
  H1(1, true);
  const ph = I.load.phases;
  if (g) {
    const t = g.temporary, pm = g.permanent;
    const s1 = t.months > 0
      ? `With the programme kept, the first ${sig(Number(ph[0].itMW), 3)} MW of IT is handed over in ${monthName(ph[0].date)} and the grid carries the design load from ${ml(g.fullGridMonth)}. For ${plural(t.months, 'month')} from ${ml(t.firstMonth)} the facility load at design is above the grid import, by up to ${sig(t.peakMW, 3)} MW in ${ml(t.peakMonth)}: that is the gap to bridge or to wait out.`
      : 'The grid import carries the facility load at design in every month of the programme: there is no gap to bridge before the full connection.';
    const s2 = pm.months > 0 ? ` After the full connection the design load at full build (${sig(g.designMW, 3)} MW) is above the grid import (${sig(g.fullGridMW, 3)} MW) by up to ${sig(pm.peakMW, 3)} MW: a permanent shortfall that on-site plant has to cover.` : ` At full build the design load is ${sig(g.designMW, 3)} MW against ${sig(g.fullGridMW, 3)} MW of grid import (${g.fullGridMW > 0 ? `${sig(Math.max(0, 1 - g.designMW / g.fullGridMW) * 100, 2)} % headroom` : 'no grid'}).`;
    P(s1 + s2);
  }
  fig.n++;
  doc.space(8);
  doc.figure(230, (x0, y0, w, h) => drawGap(doc, gs, start, x0, y0, w, h, g));
  doc.caption(`Figure ${fig.n}. The grid import available (blue), the facility load at design (black: IT in use × maximum PUE ${sig(gs.perMWIT, 3)}, each phase ramping as entered) and the IT handed over on the programme (grey, dashed). The shaded area is the gap. The colours are those of the tool's screens.`);
  if (g && g.gridMatched && g.gridMatched.length) {
    P('If the programme waited for the grid instead, each phase could be energised only when the grid alone carries the cumulative design load:', { gap: 5 });
    doc.table([{ label: 'Phase', w: 0.45 }, { label: 'IT, cumulative', w: 0.8, align: 'right' }, { label: 'Design load', w: 0.8, align: 'right' }, { label: 'Programme', w: 0.8 }, { label: 'Grid alone carries it from', w: 1.2 }, { label: 'Delay', w: 0.7, align: 'right' }],
      g.gridMatched.map((x) => [String(x.phase), `${sig(x.cumITMW, 3)} MW`, `${sig(x.designMW, 3)} MW`, ml(x.plannedMonth), x.gridMonth == null ? 'never within the study' : ml(x.gridMonth), x.delayMonths == null ? '—' : plural(x.delayMonths, 'month')]), { size: 7.8, headSize: 7.8, zebra: false, headFill: HEAD_FILL });
  }

  {
    const rowsT = timelineRows(alts, lead, Wref, !!(ref && ref.waits));
    if (rowsT.length) {
      doc.ensure(120 + rowsT.reduce((a, r) => a + r.h, 0));
      P(`**What drives the dates.** Figure ${fig.n + 1} sets the programme beside the grid and the on-site plant of each strategy: when its plant could be ready (the tool orders it from day one and allows its permits and delivery) and when the programme needs it.`, { gap: 5 });
      fig.n++;
      doc.figure(32 + rowsT.reduce((a, r) => a + r.h, 0), (x0, y0, w, h) => drawTimeline(doc, rowsT, gs, I, start, x0, y0, w, h));
      doc.caption(`Figure ${fig.n}. Programme timeline. Diamonds: IT handovers. Grid: light until the full connection, dark after it. Each strategy: a thin line while its plant is being permitted and delivered, a thick bar once it is ready, in its technology's colour as on the screens (gas orange, fuel cells violet, SMR pink; bridging plant pale, permanent plant full colour, backup grey); a tick where the programme needs it (red when the plant is late); a dot when its last building reaches full load.`);
    }
  }

  // Work package 40 (item 12): the leader's firm supply against the design load, month by month, drawn as the Dispatch
  // tab's phasing chart draws it (the same timeline, colours and tightest month).
  if (lead) {
    let PH = null;
    try { PH = leaderPhasing(run, lead, start); } catch { PH = null; }
    if (PH) {
      doc.ensure(285);
      P(`**The leading option month by month.** ${PH.sentence}`, { gap: 5 });
      fig.n++;
      doc.figure(205, (x0, y0, w, h) => drawPhasing(doc, PH, start, x0, y0, w, h));
      doc.caption(`Figure ${fig.n}. The leader's firm supply against the design load, month by month over the build period: the grid connection offered and each on-site plant stacked, the part in use in full colour and the spare part pale, the design load as the black line${PH.anyGap ? ', a power gap in red' : ''}. Drawn as the tool's phasing chart draws it, with the same timeline, colours and tightest month.`);
    }
  }
}

// 3 · The alternatives
function sectionAlternatives(R) {
  const { doc, H1, P, alts, Wref, ref, lead, fig, I, start, ml, run, partialOut } = R;
  H1(2, true);
  P(`The best-ranked option of each distinct strategy (grid approach, bridging, permanent on-site generation and backup), skipping options with the same results as a better-ranked one.${partialOut ? ` ${plural(partialOut, 'option')} that ${partialOut === 1 ? 'does' : 'do'} not power the whole campus ${partialOut === 1 ? 'is' : 'are'} left out.` : ''} Figure ${fig.n + 1} shows what each costs against ${Wref ? `${refName(ref)} (#${Wref.rank}: ${refWhat(ref)})` : 'the leader'}, as the present value of net cost over ${I.economics.periodYears} years.`);
  fig.n++;
  doc.figure(Math.max(120, alts.length * 21 + 40), (x0, y0, w, h) => drawAlternatives(doc, alts, Wref || lead, lead, x0, y0, w, h));
  doc.caption(`Figure ${fig.n}. Present value of net cost of each strategy's best option minus that of ${Wref ? refName(ref) : 'the leader'} (${I.economics.periodYears} years at ${pct(I.economics.wacc, 1)} real). The leading option is the dark bar.${Wref ? ' A strategy that starts its buildings earlier supplies more energy in the early years, so part of its extra cost buys energy the reference does not supply.' : ''}`);
  doc.table([{ label: 'Option', w: 1.9 }, { label: 'On-site plant', w: 1.5 }, { label: 'LCOE', w: 0.6, align: 'right' }, { label: 'Carbon g/kWh', w: 0.55, align: 'right' }, { label: 'Last building at full load', w: 0.75 }, { label: 'Main issue', w: 1.45 }, { label: 'Rank', w: 0.4, align: 'right' }],
    alts.map((o) => [`${o === lead ? '**' : ''}${o.name}${o === lead ? '** (leading)' : ''}${o === Wref ? (ref.waits ? ' (waits for the grid)' : ' (no bridging plant)') : ''}`, plantText(o), perMWh(o.eco.lcoe, 3), sig(o.carbon.locationG, 3), lastFullText(o, start, (_, m) => ml(m)), mainIssue(o, start), `#${o.rank}`]),
    { size: 7, headSize: 7.5, zebra: false, highlight: new Set([alts.indexOf(lead)]), headFill: HEAD_FILL });
  doc.caption(`LCOE: present value of all energy costs ÷ present value of energy supplied. Carbon: location-based, Scope 1 and 2. Rank: the tool's, out of ${run.options.length.toLocaleString('en-GB')}; the full list is in Appendix C.`);
}

// 4 · Does it make financial sense?
function sectionFinance(R) {
  const { doc, H1, P, lead, second, Wref, ref, gs, I, fig, cards } = R;
  H1(3, true);
  if (lead) {
    const e = lead.eco;
    P(`The leader's present value of net cost over ${I.economics.periodYears} years is **${money(e.npvCost, 3)}**: ${money(e.pvCapex, 3)} of capex (${pct(e.pvCapex / e.npvCost, 0)}) and ${money(e.pvOpex, 3)} of running costs, energy, fuel and carbon. That gives an LCOE of ${perMWh(e.lcoe, 3)}. Its capex is ${money(e.capex, 3)}, between ${money(e.capexLow, 2)} and ${money(e.capexHigh, 2)} on the capex range, or ${money(e.capexPerMWIT, 3)} per MW of IT.${hireOf(lead) ? ` Hired plant costs a further ${money(hireOf(lead).total, 3)} over the period${hireOf(lead).pv != null ? ` (${money(hireOf(lead).pv, 3)} in present value)` : ''}; it is in the running costs, not in the capex.` : ''}${lcoeWithoutPpaLoss(lead) != null ? ` The LCOE counts the loss on contracted PPA energy that the grid connection cannot deliver; without it the LCOE is ${perMWh(lcoeWithoutPpaLoss(lead), 3)}.` : ''}`);
    if (Wref) {
      const c = againstNoBridge(lead, Wref);
      const d = c.d;
      const itMWm = c.dated ? c.itMWm : ((Wref.ttp.gapMWm || 0) - (lead.ttp.gapMWm || 0)) / gs.perMWIT;
      const dates = !c.dated ? '' : c.same ? ' Both start every building in the same month, so the programme is the same and the difference is not time to power.' : c.more > 0 ? ` The leader powers ${plural(c.more, 'more building')}.` : c.more < 0 ? ` The leader powers ${plural(-c.more, 'building')} fewer.` : ` The leader starts its buildings ${sig(Math.abs(c.avgEarlier), 2)} months ${c.avgEarlier >= 0 ? 'earlier' : 'later'} on average.`;
      const split = ` Of the difference, ${money(Math.abs(c.dCap), 3)} is ${c.dCap >= 0 ? 'more' : 'less'} capex and ${money(Math.abs(c.dRun), 3)} is ${c.dRun >= 0 ? 'more' : 'less'} running cost, energy, fuel and carbon, in present value.`;
      P(`**Against ${ref.waits ? 'waiting for the grid' : 'no bridging plant'}.** ${refName(ref).replace(/^t/, 'T')} (#${Wref.rank}, ${Wref.name}: ${refWhat(ref)}) has a present value of net cost of ${money(Wref.eco.npvCost, 3)}, so the leader costs ${money(Math.abs(d), 3)} ${d >= 0 ? 'more' : 'less'}.${dates}${split}${d > 0 && itMWm > 1 && !(c.dated && c.same) ? ` The reference leaves about ${Math.round(itMWm).toLocaleString('en-GB')} MW-months of IT ${c.dated ? 'handed over later' : 'without power at design'}; the leader's extra cost is about ${money(d / itMWm, 3)} per MW-month of IT handed over on time. If the value of earlier IT to the customer is above that, keeping the programme pays for itself.` : ''}`);
    }
    // Capex of the leader by line.
    const by = new Map();
    for (const c of e.capexLines || []) by.set(c.item, (by.get(c.item) || 0) + c.amount);
    const lines = [...by.entries()].sort((a, b) => b[1] - a[1]);
    const tot = lines.reduce((a, [, x]) => a + x, 0);
    const top = lines.slice(0, 9);
    const rest = lines.slice(9).reduce((a, [, x]) => a + x, 0);
    const bu = [lead, second, Wref].filter((o, k, arr) => o && arr.indexOf(o) === k && costBuildUp(o));
    if (bu.length) {
      fig.n++;
      doc.figure(60 + bu.length * 34, (x0, y0, w, h) => drawBuildUp(doc, bu, lead, Wref ? { o: Wref, tag: ref.waits ? 'waits for the grid' : 'no bridge' } : null, x0, y0, w, h));
      doc.caption(`Figure ${fig.n}. What makes up the LCOE (present value of each cost ÷ present value of energy supplied, ${I.economics.periodYears} years at ${pct(I.economics.wacc, 1)} real), for the leader${second ? `, #${second.rank}` : ''}${Wref && Wref !== second ? ` and ${refName(ref)} (#${Wref.rank})` : ''}. Grid import includes the charge on each MWh: network, levies and taxes, and system services. The parts add up to each option's LCOE, from the same ledger.`);
    }
    doc.heading("The leader's capex", 2);
    doc.table([{ label: 'Item', w: 2.6 }, { label: 'Capex', w: 0.8, align: 'right' }, { label: 'Share', w: 0.6, align: 'right' }],
      [...top.map(([k, x]) => [k, money(x, 3), pct(x / e.capex, 0)]), ...(rest > 0 ? [[`Other (${lines.length - 9} lines)`, money(rest, 3), pct(rest / e.capex, 0)]] : []), ...(e.capex - tot > 1 ? [[`Contingency (${pct(I.economics.contingency, 0)})`, money(e.capex - tot, 3), pct((e.capex - tot) / e.capex, 0)]] : []), ['**Total**', `**${money(e.capex, 3)}**`, '100 %']],
      { size: 7.8, headSize: 7.8, zebra: false, headFill: HEAD_FILL });
  }
  const periods = cards.length && cards[0].o.eco.byPeriod ? cards[0].o.eco.byPeriod.map((p) => p.years) : [];
  doc.heading('Cost of each strategy over each evaluation period', 2);
  doc.table([{ label: 'Option', w: 2.2 }, { label: 'Capex', align: 'right' }, ...(periods.length ? periods : [I.economics.periodYears]).flatMap((y) => [{ label: `LCOE ${y} yr`, align: 'right' }, { label: `NPV ${y} yr`, align: 'right' }])],
    cards.slice(0, 6).map((c) => [`#${c.o.rank} ${strategyName(c.o)}`, money(c.o.eco.capex, 3), ...(periods.length ? periods : [I.economics.periodYears]).flatMap((y) => { const p = (c.o.eco.byPeriod || []).find((q) => q.years === y); return p ? [perMWh(p.lcoe, 3), money(p.npvCost, 3)] : [perMWh(c.o.eco.lcoe, 3), money(c.o.eco.npvCost, 3)]; })]),
    { size: 7, headSize: 7, zebra: false, highlight: new Set([0]), headFill: HEAD_FILL });
  doc.caption(`NPV of net cost: present value of capex, running costs, energy, fuel and carbon less any revenue. The ${I.economics.periodYears}-year period sets the ranking. Every figure comes from the same yearly cash-flow ledger.`);
}

// 5 · Energy and carbon over the years
function sectionEnergyCarbon(R) {
  const { doc, H1, P, lead, second, Wref, ref, fig, start } = R;
  H1(4, true);
  if (lead) {
    const ys = ((lead.dispatch && lead.dispatch.years) || []).map((y, k) => ({ k, y })).filter(({ y }) => (y.demandMWh || 0) > 0);
    const last = ys.length ? ys[ys.length - 1].y : null;
    if (last) {
      const plant = (last.plants || []).reduce((a, q) => a + (q.mwh || 0), 0);
      const sh = (x) => pct((x || 0) / last.demandMWh, 0);
      P(`**Where the energy comes from.** Once every phase is at full load the leader takes ${sh(last.gridMWh)} of its energy from the grid, ${sh(last.ppaDeliveredMWh)} from the PPA, ${sh(last.reUsedMWh)} from on-site solar and wind and ${sh(plant)} from on-site plant${last.unmetMWh > 0 ? `, and leaves ${sh(last.unmetMWh)} unserved` : ''}. Figure ${fig.n + 1} shows each modelled year; later years repeat the last one.`);
      fig.n++;
      doc.figure(200, (x0, y0, w, h) => drawMix(doc, ys, start, x0, y0, w, h));
      doc.caption(`Figure ${fig.n}. Energy supplied to the leader each modelled year (GWh), by source. On-site plant covers bridging, permanent and backup plant on primary hours; the battery's discharge is shown separately.`);
    }
    const series = [lead, second, Wref].filter((o, k, arr) => o && arr.indexOf(o) === k).map((o) => ({ o, pts: carbonByYear(o) })).filter((x) => x.pts.length > 1);
    if (series.length) {
      const pl = series[0].pts, a0 = pl[0], a1 = pl[pl.length - 1];
      P(`**Carbon.** The leader's location-based carbon goes from ${sig(a0.g, 3)} gCO2e/kWh in its first year with load to ${sig(a1.g, 3)} gCO2e/kWh in year ${a1.k + 1} of the evaluation period, as the grid decarbonises and its on-site plant ${((lead.sizing.bridge && lead.sizing.bridge.mw > 0) || lead.sizing.hire) && lead.v.C3 === 'remove' ? 'leaves the site' : 'runs less or keeps running'}. Over the period it averages ${sig(lead.carbon.locationG, 3)} gCO2e/kWh; its hourly carbon-free energy is ${pct(lead.carbon.cfePct, 0)}.${dispatchPriceNote(lead)}`);
      fig.n++;
      doc.figure(190, (x0, y0, w, h) => drawCarbon(doc, series, lead, start, x0, y0, w, h));
      doc.caption(`Figure ${fig.n}. Location-based carbon intensity (Scope 1 and 2) each year of the evaluation period, for the leader${second ? `, #${second.rank}` : ''}${Wref && Wref !== second ? ` and ${refName(ref)} (#${Wref.rank})` : ''}.`);
    }
  }
}

// 6 · Permitting, land and resilience
function sectionPermitting(R) {
  const { doc, H1, P, lead, run, start, alts } = R;
  H1(5, true);
  if (lead) {
    const fl = lead.flags.filter((f) => !f.assumed && !isSiteFlag(f) && (f.severity === 'major' || f.severity === 'minor'));
    const nMaj = fl.filter((f) => f.severity === 'major').length;
    P(`**The leader.** Resilience: ${lower(resText(lead))}; power adequacy: ${lower(adeqText(lead))}. It carries ${plural(nMaj, 'major flag')} and ${plural(fl.length - nMaj, 'minor flag')}${fl.length ? ', listed below by subject' : ''}. ${rankingRuleText(run)}`);
    const ORDER = ['Permitting', 'Site', 'Resilience', 'Fuel and utilities', 'Grid', 'Technology', 'Targets and ceilings', 'Generation', 'Existing plant', 'Load', 'Adequacy', 'Model', 'Data', 'Design check'];
    const rank = (c) => { const i = ORDER.indexOf(c); return i < 0 ? ORDER.length : i; };
    const sorted = fl.slice().sort((a, b) => rank(a.category) - rank(b.category) || (a.severity === b.severity ? 0 : a.severity === 'major' ? -1 : 1));
    if (sorted.length) doc.list(sorted.map((f) => `**${f.category || 'Other'} (${f.severity}).** ${flagHeadline(f, start)}.`), { size: 9.5 });
    if (sorted.length) doc.caption('Each flag in a line; the full wording, with its thresholds and caveats, is in Appendix F.', { gap: 6 });
    P('**Land.** The Site tab is not part of this report, so whether the plant and buildings fit the site is not checked here; land flags raised without the site plan are in the list above.', { size: 9.5 });
    if (isRealismOption(lead)) buildability(R);
    const others = alts.filter((o) => o !== lead).slice(0, 6);
    if (others.length) {
      doc.heading('The main issue of each other strategy', 2);
      doc.list(others.map((o) => `**#${o.rank} ${strategyName(o)}.** ${mainIssue(o, start)}.`), { size: 9 });
    }
  }
}

// Realism rebuild (2026-11-11): the plan check, the leader's conditions and standard consents, and the country's rules.
function buildability(R) {
  const { doc, P, lead, run } = R;
  if (run.planCheck) {
    doc.heading('Plan check', 2);
    P(`Can the phasing plan be met at all? Worked out over every screened option. ${run.planCheck.longStop ? "The tenant's long-stop" : 'No contract date entered; very late'}: ${run.planCheck.longStop ? '' : 'more than '}${plural(run.planCheck.allowanceM, 'month')} after a building's planned date.`, { size: 9.5 });
    doc.list(run.planCheck.items.map((i) => `${i.severity === 'major' ? '**Check.** ' : i.severity === 'minor' ? '**Note.** ' : ''}${i.text}`), { size: 9 });
    doc.table([{ label: 'Building', w: 0.5 }, { label: 'MW IT', w: 0.5, align: 'right' }, { label: 'Planned', w: 0.6 }, { label: 'Earliest start, any option', w: 1 }, { label: 'Months late', w: 0.6, align: 'right' }, { label: 'What holds it', w: 2.6 }],
      run.planCheck.buildings.map((b) => [String(b.building), sig(b.itMW, 3), b.planned, b.earliest || 'no option powers it', b.late == null ? '-' : String(b.late), b.reason || '-']), { size: 7.8, headSize: 7.8 });
  }
  doc.heading("The leader's conditions and consents", 2);
  const d = lead.deliv;
  const lines = [...d.unlikely.map((x) => `**Unlikely.** ${x.text}.${x.source ? ` Source: ${x.source}.` : ''}`), ...d.conditions.map((x) => `**Condition.** ${x.text}.${x.source ? ` Source: ${x.source}.` : ''}`), ...d.standard.map((x) => `**Standard consent.** ${x.text}.`)];
  if (lines.length) doc.list(lines, { size: 9 }); else P('No conditions and no standard consents were found by the tests.', { size: 9.5 });
  const near = nearLimitsOf(lead);
  if (near.length) { P('**Close to a limit.** A small change of the design or of an input would put the leader on the other side of these lines, and change its programme or its tier:', { size: 9.5 }); doc.list(near.map((x) => x.text), { size: 9 }); }
  doc.caption('Buildability tests are a screening view: not a planning, permitting or legal determination.', { gap: 6 });
  if (run.countryRules && run.countryRules.rules.length) {
    doc.heading(`Rules for data centres to check in ${run.countryRules.countryName || run.countryRules.country}`, 2);
    P(`${run.countryRules.note} Found on ${run.countryRules.accessed}; ${run.countryRules.label}.`, { size: 9 });
    doc.list(run.countryRules.rules.map((x) => `**${x.status[0].toUpperCase()}${x.status.slice(1)}.** ${x.text}${x.applies ? ` ${x.applies}` : ''} Source: ${x.source}.`), { size: 8.5 });
  }
}

// 7 · How robust is the answer?
function sectionRobustness(R) {
  const { H1, P, sm } = R;
  H1(6, true);
  if (sm) {
    const ch = sm.parts.find((p) => p.id === 'change');
    if (ch && ch.text) P(`**What would change the answer.** ${ch.text}`);
    const cf = sm.parts.find((p) => p.id === 'confidence');
    if (cf && cf.text) P(`**Confidence.** ${cf.text}`);
  }
  sensitivityPart(R);
  breakevenPart(R);
  monteCarloPart(R);
}

function sensitivityPart(R) {
  const { doc, P, tor, sensitivityMeasure, fig } = R;
  doc.heading('Sensitivity (tornado)', 2);
  if (!tor) {
    P('The sensitivity test (tornado) was not run for this report. Run it in the Sensitivity tab, then make the report again to include it.', { color: MUTED });
    return;
  }
  const m = measureById(sensitivityMeasure || tor.measure);
  const srows = sortRows(tor.allRows, m.id).slice(0, tor.topN);
  const fmt = (x) => (!Number.isFinite(x) ? 'not finite' : m.id === 'npv' ? money(x, 4) : m.id === 'lcoe' ? perMWh(x, 4) : m.id === 'carbon' ? `${sig(x, 3)} g/kWh` : sig(x, 4));
  P(`#${tor.optionRank} ${firstPart(tor.optionName)}: ${m.label} at each driver's low and high value, everything else held; base ${fmt(m.get(tor.base))}. ${tor.totalDrivers} drivers tested; largest swing first. Ranges are registry records, ${LABEL}.`, { size: 9.5 });
  const vals = [m.get(tor.base), ...srows.flatMap((r) => [m.get(r.low), m.get(r.high)])].filter(Number.isFinite);
  if (vals.length > 1) {
    fig.n++;
    doc.figure(Math.max(60, srows.length * 18 + 30), (x0, y0, w, h) => drawTornado(doc, srows, m, tor, fmt, x0, y0, w, h));
    doc.caption(`Figure ${fig.n}. ${m.label} of #${tor.optionRank} at each driver's low value (light bar) and high value (dark bar); the dashed line is today's value.`);
  }
  doc.table([{ label: 'Driver', w: 1.6 }, { label: 'Low' }, { label: m.label }, { label: 'High' }, { label: m.label }, { label: 'Score low · high', w: 1.1 }],
    srows.map((r) => [r.label, r.low.text, fmt(m.get(r.low)), r.high.text, fmt(m.get(r.high)), `${sig(r.low.score, 4)} · ${sig(r.high.score, 4)}`]), { size: 7.3, headSize: 7.3, zebra: false, headFill: HEAD_FILL });
}

function breakevenPart(R) {
  const { doc, P, be } = R;
  doc.heading('Breakevens', 2);
  if (!be) {
    P('The breakeven table was not run for this report. Run it in the Sensitivity tab, then make the report again to include it.', { color: MUTED });
    return;
  }
  const nf = nearestFlips(be, 3);
  P(nf.length ? `**Nearest tipping points.** ${nf.map((f) => f.text).join('; ')}.` : "No flip within the drivers' ranges: the leader stays ahead of every competitor on every driver.");
  doc.caption(`The value of each driver, nearest its current value, at which the leader (#1) and a competitor swap places ("no flip" within the driver's range otherwise). Competitors: #2, then the best option of each other strategy; drivers: the ${be.rows.length} that move the leader's weighted score most. Each side of the current value is checked at its middle and its end and the first change of order narrowed to ${Math.round(be.tolerance * 100)} % of the range (whole-number drivers: to 1); a swap that reverses between two checked points is not seen.${be.baseModel === 'full-year re-run' ? " The run used the representative-day screening tier, so today's values of the leader and the competitors were re-run over the full year, as every other point is." : ''}`, { gap: 6 });
  const cell = (r, c, side) => { const f = c.flips[side]; return !f ? 'no flip' : r.id === 'grid-date' ? `${f.text} (${gridDateAt(be, f.at)})` : f.text; };
  doc.table([{ label: 'Driver (range)', w: 1.7 }, ...be.competitors.map((c) => ({ label: `#${c.rank}`, w: 1 }))],
    be.rows.map((r) => [`${r.label} (${r.lowText} to ${r.highText}${r.widened ? ', widened to include the value entered' : ''})`, ...r.cells.map((c) => `${r.id === 'grid-date' ? 'earlier' : 'lower'}: ${cell(r, c, 'down')}; ${r.id === 'grid-date' ? 'later' : 'higher'}: ${cell(r, c, 'up')}`)]), { size: 6.8, headSize: 7.3, zebra: false, headFill: HEAD_FILL });
  doc.bullets(be.competitors.map((c) => `#${c.rank} ${c.name}`), { size: 7.5 });
}

function monteCarloPart(R) {
  const { doc, P, mc, start } = R;
  doc.heading('Uncertainty (Monte Carlo)', 2);
  if (!mc) {
    P('The Monte Carlo was not run for this report. Run it in the Sensitivity tab, then make the report again to include it.', { color: MUTED });
    return;
  }
  const pc = (x) => `${Math.round(x * 100)} %`;
  const lr = mc.rows.find((r) => r.id === mc.leaderId), rb = mc.rows.find((r) => r.id === mc.robustPickId);
  P(`${mc.samples.toLocaleString('en-GB')} Latin hypercube samples (seed ${mc.seed}) of ${mc.drivers.length} inputs drawn together, each triangular between its low and high value around the current one; grid and gas price correlated, and the capex factors. The ${mc.rows.length} leading options re-run in each sample with ${mc.screening ? 'representative-day' : 'full-year'} dispatch and put in the ranking's order. **#1 leads in ${pc(lr.pRank1)} of samples** and is in the top three in ${pc(lr.pTop3)}; the robust pick (most often within ${Math.round(mc.band * 100)} % of the best score) is #${rb.rank}${rb.id === lr.id ? ', the leader itself' : ` (within the band in ${rb.nRobust} of ${mc.samples.toLocaleString('en-GB')} samples, against ${lr.nRobust} for #1)`}.${mc.screening ? ' Representative-day dispatch makes adequacy and the order of the options approximate: now and then a full-year run would put a different option first in a sample.' : ''}${mc.drivers.some((d) => d.widened) ? ` Inputs entered outside their record's range were sampled over a widened range: ${mc.drivers.filter((d) => d.widened).map((d) => d.label).join('; ')}.` : ''}`, { size: 9.5 });
  doc.table([{ label: 'Option', w: 0.6 }, { label: 'Leads · top 3', w: 1 }, { label: `Within ${Math.round(mc.band * 100)} %`, w: 0.8 }, { label: 'LCOE P10 · P50 · P90', w: 1.9 }, { label: 'Carbon P50', w: 0.8 }, { label: 'Last building at full load P10 – P90', w: 1.5 }, { label: 'Adequate', w: 0.7 }],
    mc.rows.map((r) => [`#${r.rank}`, `${pc(r.pRank1)} · ${pc(r.pTop3)}`, `${(r.pRobust * 100).toFixed(1)} %`, `${perMWh(r.lcoe.p10)} · ${perMWh(r.lcoe.p50)} · ${perMWh(r.lcoe.p90)}`, `${sig(r.carbon.p50, 3)} g/kWh`,
      r.lastFullM && r.lastFullM.n ? `${monthLabel(start, Math.round(r.lastFullM.p10))} – ${monthLabel(start, Math.round(r.lastFullM.p90))}` : 'not reached', pc(r.pAdequate)]), { size: 7, headSize: 7.5, zebra: false, headFill: HEAD_FILL });
}

// 8 · Recommendations
function sectionRecommendations(R) {
  const { doc, H1, rec } = R;
  H1(7, true);
  doc.caption(rec.note, { size: 8, gap: 8 });
  doc.list(rec.items.map((x) => x.text), { numbered: true, size: 9.8, lead: 1.4, gap: 4 });
  leaderEquipment(R);
}

// Work package 36 (OPEN-QUESTIONS 261, 262, 269): the named models that fit the leader's plant best, as advice.
function leaderEquipment(R) {
  const { doc, P, lead, run } = R;
  const sg = lead ? equipmentSuggestions(lead, run.country || (run.meta && run.meta.country), run.inputs) : null;
  if (!sg || !(sg.plants.length || sg.rental)) return;
  doc.heading("The leader's equipment: the named models that fit best", 2);
  P(`Advice only: worked out from the leader's own sizing after the run; no figure in this report changes. From the bundled catalogue (${sg.asOf}). Models without a 50 Hz rating, standby sets that cannot start in 10 s or take the full load in one step, and running plant with a standby rating only are ruled out; the rest are ranked on the fewest spare MW, then efficiency for plant that runs most of the year, start time for standby and bridging plant, and NOx without SCR. No prices: the makers publish none per model.`, { size: 9 });
  const ROLE = { bridging: 'Bridging plant', prime: 'Firm plant', standby: 'Standby gensets', battery: 'Battery' };
  for (const p of sg.plants) {
    doc.heading(`${ROLE[p.role] || p.role}: ${p.name}`, 3);
    if (p.picks.length) {
      doc.table([{ label: '#', w: 0.25, align: 'right' }, { label: 'Model', w: 1.7 }, { label: 'Units', w: 0.4, align: 'right' }, { label: p.role === 'battery' ? 'MW / MWh' : 'MW installed', w: 0.7, align: 'right' }, { label: 'Why', w: 3.4 }],
        p.picks.map((c) => [String(c.rank), `${c.model.maker} ${c.model.model}`, String(c.units), p.role === 'battery' ? `${sig(c.installedMW, 3)} / ${sig(c.installedMWh, 3)}` : sig(c.installedMW, 3), c.why]),
        { size: 7.4, headSize: 7.4, zebra: false, headFill: HEAD_FILL });
    } else P('No model in the catalogue fits this plant.', { size: 9 });
    if (p.ruledOut.length) doc.caption(`Ruled out: ${p.ruledOut.map((x) => `${x.model.maker} ${x.model.model} (${x.why})`).join('; ')}.`, { size: 7.6, gap: 4 });
  }
  if (sg.rental) {
    doc.heading(`Rented plant: ${sg.rental.name}`, 3);
    doc.table([{ label: '#', w: 0.25, align: 'right' }, { label: 'Provider', w: 1.6 }, { label: 'Where', w: 1.6 }, { label: 'Units', w: 1.6 }, { label: 'European data centre reference', w: 1.9 }],
      sg.rental.picks.map((x) => [String(x.rank), x.provider.name, `${x.inCountry ? '' : 'Not listed in this country: '}${x.provider.footprint}`, `${x.provider.unitText[x.fuel]}${x.units ? `; about ${x.units} units with one spare` : ''}`, x.provider.reference || 'none found']),
      { size: 7.2, headSize: 7.2, zebra: false, headFill: HEAD_FILL });
    doc.caption(`Rental providers ${sg.rental.asOf}; no prices are published.`, { size: 7.6, gap: 4 });
  }
}

// 9 · Limits and what to do next
function sectionLimits(R) {
  const { doc, H1, defs, allRecs, unverified, sourced, ws, country, sm, tcAll, tor, be, mc } = R;
  H1(8, true);
  const limits = [
    `**Concept stage.** ${GUARDRAIL}`,
    `**Defaults.** ${plural(defs.length, 'input')} of this run use the tool's default (Appendix B). The registry holds ${allRecs.length} records: ${unverified} are "${LABEL}" and ${sourced} "${LABEL_SOURCED}". None is presented as verified.`,
    ws ? `**Weather.** ${ws.text}.` : `**Weather.** A synthetic hourly year from the ${country ? country.name : 'country'} profile, not measured weather; the hourly PUE, the design day and solar output follow it.`,
    '**Site.** The Site tab is not part of this report: the layout, land take and site fit of each option are not checked here.',
  ];
  if (sm && sm.notBuilt && sm.notBuilt.length) limits.push(`**Not modelled yet.** ${sm.notBuilt.join('; ')}.`);
  if (sm && sm.notRun && sm.notRun.length) limits.push(`**Not run for this report.** ${sm.notRun.join('; ')}.`);
  if (tcAll.identical && tcAll.identical.size) limits.push(`**Options with the same results.** ${plural(tcAll.identical.size, 'option')} give exactly the same figures as a better-ranked one; they are marked in Appendix C.`);
  limits.push(`**What to do next.** Work through the recommendations in section 8, replace the defaults that matter with project figures${!tor || !be || !mc ? ', run the tests not yet run' : ''}, and make the report again. Take the leading strategies to specialists (grid, permitting, plant suppliers) before any design or investment decision.`);
  doc.list(limits, { size: 9.5 });
}

// A value at a dotted path of the inputs.
function getPathValue(I, path) { return path.split('.').reduce((o, k) => (o == null ? o : o[k]), I); }

// File name for the report: project name and date, safe for Windows.
export function reportFileName(run, created = new Date()) {
  const name = String(normalizeInputs(run.inputs).project.name || 'project').replace(/[^A-Za-z0-9 _-]+/g, '').trim().replace(/\s+/g, '-').slice(0, 60) || 'project';
  return `energy-strategy-report-${name}-${created.toISOString().slice(0, 10)}.pdf`;
}
