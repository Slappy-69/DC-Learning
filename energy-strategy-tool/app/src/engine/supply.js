// Firm supply month by month (BRIEF §9.8): what an option can put against its design load. One rule, read by
// time-to-power (evaluate.js), the energise schedule (energise.js) and the Dispatch tab's timeline (inspect.js).
// Pure: no UI, no browser APIs.

import { TECH } from './defaults.js';
import { contractedCap } from './context.js';

export function bridgeActive(v, m, T) {
  if (v.C1 === 'islanded') return true;
  if (v.C1 !== 'bridge') return false;
  if (m < T) return true;
  return v.C3 === 'prime';
}

// Bridging plant MW running in month m (before availability and fuel checks): the whole plant while bridgeActive; the
// kept share after the full grid date for C3 = Keep shortfall share as prime (OPEN-QUESTIONS 59).
export function bridgeMWAt(v, m, T, bridge) {
  if (bridgeActive(v, m, T)) return Math.min(bridge.mw, arrivedMW(bridge, m));
  if (v.C1 === 'bridge' && v.C3 === 'split' && m >= T) return Math.min(bridge.primeMW || 0, arrivedMW(bridge, m));
  return 0;
}

// Units delivered by month m, when a large order arrives over some months (owner, 2026-12-28, OPEN-QUESTIONS 410).
// `arrive`: [{ month, units }], one step for each building's units; absent when they all come together.
export function arrivedUnits(p, m) {
  if (!p.arrive) return Infinity;
  let u = 0;
  for (const s of p.arrive) if (s.month <= m) u += s.units;
  return u;
}
export const arrivedMW = (p, m) => (p.arrive ? arrivedUnits(p, m) * p.unitMW : Infinity);
// The month in which the first `units` of the order are there.
export function arriveMonth(p, units) {
  if (!p.arrive) return p.availMonth;
  let u = 0;
  for (const s of p.arrive) { u += s.units; if (u >= units) return s.month; }
  return p.arrive[p.arrive.length - 1].month;
}

// Firm plant bought in step with the need (realism rebuild, OPEN-QUESTIONS 248): the MW in place in month m.
export function primeMWAt(prime, m) {
  if (!prime) return 0;
  if (!prime.steps) return prime.mw;
  let u = 0;
  for (const s of prime.steps) if (s.month <= m) u += s.units;
  return u * prime.unitMW;
}

// The hired sets of a staged bridge (work package 50, decision 23): MW they can supply in month m, spare sets left out.
// `steps`: the sets in place from each month on ({ month, units, n }), hired in step with the buildings.
export function hireStepAt(hire, m) {
  if (!hire || m >= hire.endMonth) return null;
  let x = null;
  for (const s of hire.steps) if (s.month <= m) x = s;
  return x;
}
export function hireMWAt(hire, m) { const s = hireStepAt(hire, m); return s ? s.n * hire.unitMW : 0; }

// Supply against the design load in each month of the timeline: the contracted grid (none when islanded), the firm
// plant on site, and batteries that count as firm (a bridging battery while it bridges; a battery sized to the
// permanent shortfall that can recharge on the design day, OPEN-QUESTIONS 60).
export function supplyByMonth(ctx, v, sz) {
  const n = ctx.nMonthsTimeline;
  const supply = new Float64Array(n);
  const cc = contractedCap(ctx, v.C1);
  for (let m = 0; m < n; m++) {
    let s = v.C1 === 'islanded' ? 0 : cc[m];
    s += sz.firmByMonth[m];
    // Bridging battery counts from its supply-available month, like every other source; the same month sizing records
    // (sz.bridgeBess.availMonth) and dispatch uses (port of e1161ce).
    if (v.C2 === 'bessSolar' && bridgeActive(v, m, sz.T) && m >= sz.bridgeBess.availMonth) s += sz.bridgeBess.mw;
    if (sz.shortfallBess && sz.shortfallBess.rechargeOK && m >= sz.T && m >= sz.shortfallBess.availMonth) s += sz.shortfallBess.mw;
    supply[m] = s;
  }
  return supply;
}

// Whether an option burns gas on the campus: firm, bridging or backup plant on gas (an existing plant beside the campus
// does not count: it has its own gas connection).
export function burnsGasOnSite({ prime, bridge, backup }) {
  return [prime, bridge].some((p) => p && TECH[p.tech].fuel === 'gas' && !TECH[p.tech].offsite) || !!(backup.tech && TECH[backup.tech].fuel === 'gas');
}
