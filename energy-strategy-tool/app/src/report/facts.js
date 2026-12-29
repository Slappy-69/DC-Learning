// Figures the PDF report works out from a finished run: comparisons with the leader, monthly and yearly series, and the
// split of the LCOE. Pure: no browser APIs.

import { delayText } from '../engine/scoring.js';
import { ACCENT, PALE, TECH_RGB } from './pdf.js';
import { monthName, techName } from './words.js';
import { lower } from './plain.js';
import { inspectOption } from '../engine/inspect.js';
import { tightestMonth, buildPeriod } from '../components/phasing.js';
import { normalizeInputs } from '../engine/defaults.js';
import { addMonths } from '../engine/dates.js';
import { isRealismRun } from '../engine/labels.js';
import { itInstalledByMonth, gridCapByMonth, monthOf } from '../engine/context.js';
import { gapFacts } from '../engine/recommend.js';
import { sig } from '../format.js';

// The reference for "what keeping the programme costs" (known issue 51; study finding B-10, 2026-12-23): the best option
// that waits for the grid, so its buildings start when the grid can carry them. An option with no bridging plant is not
// enough: its own firm plant can start buildings years before the grid. An option waits when no plant of its own
// supplies the campus before the full grid connection, and it takes over no other connection. In order: serves every
// hour, powers the most buildings, has no firm plant at all, rank. When no option waits, the best-ranked option with no
// bridging plant is used, and the words say so. Returns { o, waits, plant (its own firm plant in words, or null) }.
export function waitReference(run, ranked = run.options.slice().sort((a, b) => a.rank - b.rank)) {
  const cands = ranked.filter((o) => o.v.C1 === 'wait');
  if (!cands.length) return null;
  const full = run.shortfall ? run.shortfall.fullGridMonth : null;
  const prime = (o) => (o.sizing && o.sizing.prime && o.sizing.prime.mw > 0 ? o.sizing.prime : null);
  const waits = (o) => {
    const sz = o.sizing || {}, p = prime(o);
    if (o.v.C21 && o.v.C21 !== 'none' && o.v.C21 !== 'n/a') return false;
    if (sz.shortfallBess && sz.shortfallBess.mw > 0 && sz.shortfallBess.rechargeOK) return false;
    return !p || (full != null && Math.max(p.availMonth, p.fuelMonth || 0) >= full);
  };
  const short = (o) => (o.adequacy && o.adequacy.adequate === false ? 1 : 0);
  const powered = (o) => (o.sizing && o.sizing.energise ? o.sizing.energise.powered : 0);
  const best = cands.filter(waits).sort((a, b) => short(a) - short(b) || powered(b) - powered(a) || (prime(a) ? 1 : 0) - (prime(b) ? 1 : 0) || a.rank - b.rank)[0] || null;
  const o = best || cands[0], p = prime(o);
  return { o, waits: !!best, plant: p ? `${sig(p.mw, 3)} MW of ${lower(techName(p.tech))}` : null };
}
// The reference in words: its name for headings and captions, and what it is.
export const refName = (ref) => (ref.waits ? 'the best option that waits for the grid' : 'the best option with no bridging plant');
export const refWhat = (ref) => (ref.waits
  ? (ref.plant ? `the grid first, then ${ref.plant}` : 'the grid and standby plant only')
  : ref.plant ? `which does not wait: its own ${ref.plant} can start buildings before the grid is complete` : 'which does not wait for the full grid connection');

// Known issue 51: the comparison is
// on the months the buildings start, not on the "full load" month, and it says where a cost difference comes from.
export function againstNoBridge(lead, W) {
  const d = lead.eco.npvCost - W.eco.npvCost;
  const dCap = (lead.eco.pvCapex || 0) - (W.eco.pvCapex || 0), dRun = (lead.eco.pvOpex || 0) - (W.eco.pvOpex || 0);
  const a = lead.sizing && lead.sizing.energise, b = W.sizing && W.sizing.energise;
  if (!a || !b || !a.starts || !b.starts) return { d, dCap, dRun, dated: false };
  const more = a.powered - b.powered;
  const same = more === 0 && a.starts.length === b.starts.length && a.starts.every((x, k) => x === b.starts[k]);
  const avgEarlier = (b.avgLate || 0) - (a.avgLate || 0);
  // IT handed over earlier, in MW-months: only when both power the same buildings (otherwise the count says more).
  const itMWm = more === 0 ? (b.lateMWm || 0) - (a.lateMWm || 0) : null;
  return { d, dCap, dRun, dated: true, same, more, avgEarlier, itMWm };
}

// The ranking rule in the PDF's words, as the brief lists it (known issue 57): with the realism rebuild on, the order
// has more groups than power adequacy and some combinations are not generated.
export function rankingRuleText(run) {
  if (!isRealismRun(run)) return 'Flags never hide, demote or resize an option (the one exception agreed by the owner: power-adequate options rank first).';
  return 'Flags never hide or resize an option, with these exceptions, which are part of the realism rebuild and reversible with its run setting: options are ranked in groups (serving every hour above not; powering every planned building above not; likely to be built, tier A or B, above unlikely; meeting the resilience requirement above not; powering more IT above less; starting every building within the tenant\'s long-stop above not, when one is entered), and only then by score; each building starts when its power and standby are ready, so an option whose supply cannot carry every building is sized for less IT; and the generation rules R1 to R7 leave out combinations no developer would build, that use one plant twice or that burn gas where there is none, each counted in the run notes. Nothing is hidden, and each option below the leading group says why.' + (delayText(run.inputs) ? ` ${delayText(run.inputs)}` : '');
}

// Energy balance of one dispatched year of an option (MWh).
export function energyBalance(o, yi = null) {
  const ys = o.dispatch && o.dispatch.years ? o.dispatch.years : [];
  if (!ys.length) return null;
  const y = ys[yi == null ? ys.length - 1 : yi];
  const firm = (y.plants || []).reduce((a, p) => a + (p.mwh || 0), 0);
  return {
    year: yi == null ? ys.length - 1 : yi,
    demand: y.demandMWh, grid: y.gridMWh, ppa: y.ppaDeliveredMWh, re: y.reUsedMWh, plant: firm,
    battery: y.bessDischargeMWh, flex: y.flexMWh, unmet: y.unmetMWh, curtail: y.curtailMWh,
  };
}

// Known issue 49 (OPEN-QUESTIONS 285, both, 2026-12-09): how far an option is from the programme: the latest
// building's delay (every building, not only the last) and the buildings not built.
export function programmeLate(o) {
  const en = o.sizing && o.sizing.energise;
  if (en) return { late: en.maxLate || 0, notBuilt: en.buildings - en.powered, buildings: en.buildings };
  return { late: Math.max(o.ttp.delayFirst || 0, o.ttp.delayFull || 0), notBuilt: 0, buildings: 0 };
}
// Known issue 50 (OPEN-QUESTIONS 286 (a), 2026-12-09): bridging is claimed only for plant with a bridging duty that is
// ready before the gap ends. With the realism rebuild the sizing has tested the duty on the option's own building
// dates (bridgeNoDuty, bridgeDropped); before it, the plant's ready month is set against the last month of the gap on
// the programme. null when the option has no bridging plant. why, when it bridges none of the gap: 'late' (ready only
// after the gap), 'noGap' (no gap before the grid on its own building dates) or 'covered' (the firm plant carries it).
export function bridgeClaim(o, gs) {
  const s = o.sizing || {}, b = s.bridge;
  if (!b || !(b.mw > 0) || !o.v || o.v.C1 !== 'bridge') return null;
  const ready = Math.max(b.earliestMonth ?? b.availMonth, b.fuelMonth === Infinity ? 0 : (b.fuelMonth || 0));
  let gapEnd = null;
  if (gs) for (let m = 0; m < Math.min(gs.fullGrid, gs.design.length); m++) if (gs.design[m] > gs.grid[m] + 1e-9) gapEnd = m;
  let why = null;
  if (s.bridgeNoDuty) why = s.bridgeNoDuty.why || 'late';
  else if (s.bridgeDropped) why = s.bridgeDropped.reason === 'covered' ? 'covered' : s.bridgeDropped.reason === 'none' ? 'noGap' : 'late';
  else if (!(b.shortfallMW > 0)) why = 'noGap';
  else if (!s.energise && gapEnd != null && ready > gapEnd) why = 'late';
  return { ready, gapEnd, bridges: why == null, why, noDuty: !!s.bridgeNoDuty };
}

// Month-by-month series for figure 1: IT handed over on the programme, the facility load at design (IT in use × the
// design PUE, plus any load outside the PUE) and the grid import available.
export function gapSeries(run) {
  const I = normalizeInputs(run.inputs);
  const g = gapFacts(run);
  const nT = (run.meta && run.meta.timelineMonths) || (run.ctx && run.ctx.nMonthsTimeline) || 12 * (I.economics.periodYears + 2);
  const grid = run.meta && run.meta.gridCap ? run.meta.gridCap.slice(0, nT) : run.ctx ? Array.from(run.ctx.gridCap.slice(0, nT)) : Array.from(gridCapByMonth(I, nT));
  const inst = itInstalledByMonth(I, nT);
  const perMWIT = (g ? g.peakPUE : I.load.pueMax) + (I.load.ancillaryFrac || 0);
  const phases = I.load.phases.map((p) => ({ m: monthOf(I, p.date), it: Number(p.itMW) }));
  const handed = Array.from({ length: nT }, (_, m) => phases.reduce((a, p) => a + (m >= p.m ? p.it : 0), 0));
  const design = Array.from(inst, (x) => x * perMWIT);
  const first = Math.min(...phases.map((p) => p.m)), last = Math.max(...phases.map((p) => p.m));
  const fullGrid = g && g.fullGridMonth != null ? g.fullGridMonth : last;
  const m0 = Math.max(0, Math.min(first, fullGrid) - 6);
  const m1 = Math.min(nT - 1, Math.max(last + (I.load.rampMonths || 0) + 12, fullGrid + 12, m0 + 24));
  return { m0, m1, handed, design, grid, perMWIT, first, last, fullGrid };
}

// The leader's phasing (work package 40, item 12): its timeline from the same re-run the Dispatch tab makes, grouped as
// the Dispatch tab groups it (the grid, each on-site source, battery bridging), over the Dispatch tab's build period.
const SOURCE_NAME_PDF = { gas: 'Gas plant', fuelCell: 'Fuel cells', diesel: 'HVO-diesel plant', hydrogen: 'Hydrogen plant', nuclear: 'Nuclear (SMR)' };
export function leaderPhasing(run, lead, start) {
  const I = inspectOption(run.inputs, lead.v);
  const tl = I.timeline;
  if (!tl || !tl.months) return null;
  const groups = [];
  for (const p of tl.plants) {
    let g = groups.find((x) => x.source === p.source);
    if (!g) { g = { key: `firm-${p.source}`, source: p.source, name: SOURCE_NAME_PDF[p.source] || p.source, color: TECH_RGB[p.source] || TECH_RGB.gas, values: new Float64Array(tl.months) }; groups.push(g); }
    for (let m = 0; m < tl.months; m++) g.values[m] += p.values[m];
  }
  const blocks = [
    { key: 'grid', name: I.islanded ? 'Grid (islanded: not counted)' : 'Grid connection (offered)', color: TECH_RGB.grid, values: tl.grid },
    ...groups,
    { key: 'bess', name: 'Battery bridging', color: TECH_RGB.bess, values: tl.bess },
  ].filter((b) => Array.from(b.values).some((v) => v > 1e-9));
  const en = lead.sizing && lead.sizing.energise ? lead.sizing.energise : null;
  const [lo, hi] = buildPeriod(tl, blocks, en, I.ttp);
  const tight = tightestMonth(tl);
  let anyGap = false;
  for (let m = lo; m < hi; m++) if (tl.design[m] > tl.supply[m] + 1e-6) anyGap = true;
  const endM = hi - 1;
  const ml = (m) => monthName(addMonths(start, m));
  const sentence = tight
    ? `${tight.spare >= 0 ? `The leader has firm supply above the design load in every month with load. The tightest month is ${ml(tight.m)}, with ${sig(tight.spare, 3)} MW spare.` : `The largest gap is in ${ml(tight.m)}: ${sig(-tight.spare, 3)} MW short of the design load.`} In ${ml(endM)} the firm supply is ${sig(tl.supply[endM], 3)} MW against a design load of ${sig(tl.design[endM], 3)} MW.`
    : `In ${ml(endM)} the firm supply is ${sig(tl.supply[endM], 3)} MW against a design load of ${sig(tl.design[endM], 3)} MW.`;
  return { tl, blocks, lo, hi, tight, anyGap, sentence };
}

// The LCOE split by cost, from the option's ledger: each cost's present value ÷ the present value of energy supplied
// (the same sums as the LCOE, so the parts add up to it exactly).
export const BUILD_UP = [
  ['capex', 'Capex', ACCENT], ['om', 'O&M', PALE], ['grid', 'Grid import and network charges', TECH_RGB.grid], ['ppa', 'PPA', TECH_RGB.ppa],
  ['fuel', 'Fuel', TECH_RGB.gas], ['rental', 'Hire of rented plant', [0.96, 0.72, 0.42]], ['carbon', 'Carbon', [0.55, 0.55, 0.57]], ['other', 'Tests and flexibility', [0.82, 0.82, 0.8]], ['revenue', 'Revenue', [0.75, 0.86, 0.75]],
];
export function costBuildUp(o) {
  const L = o.eco && o.eco.ledger;
  if (!Array.isArray(L) || !L.length) return null;
  const pv = Object.fromEntries(BUILD_UP.map(([k]) => [k, 0]));
  let pvE = 0;
  for (const y of L) {
    const df = y.opex > 0 ? y.pvOpex / y.opex : 0;
    pv.capex += y.pvCapex || 0;
    pv.om += ((y.fom || 0) + (y.vom || 0)) * df;
    pv.grid += ((y.grid || 0) + (y.gridFixed || 0)) * df; pv.ppa += ((y.ppa || 0) + (y.ppaLoss || 0)) * df; pv.fuel += (y.fuel || 0) * df; pv.rental += (y.rental || 0) * df; pv.carbon += (y.carbon || 0) * df;
    pv.other += ((y.testRun || 0) + (y.flex || 0)) * df;
    pv.revenue -= (y.revenue || 0) * df;
    pvE += (y.deliveredMWh || 0) * df;
  }
  if (!(pvE > 0)) return null;
  const parts = Object.fromEntries(Object.entries(pv).map(([k, x]) => [k, x / pvE]));
  return { parts, total: Object.values(parts).reduce((a, x) => a + x, 0) };
}

// Carbon intensity each year of the evaluation period (location-based, gCO2e/kWh), from the ledger.
export function carbonByYear(o) {
  const L = (o.eco && o.eco.ledger) || [];
  return L.map((y, k) => ({ k, g: y.deliveredMWh > 0 ? (((y.scope1T || 0) + (y.scope2LocT || 0)) * 1000) / y.deliveredMWh : null })).filter((p) => p.g != null);
}
