// Gas plant dispatched at the base year's prices (known issue 52; OPEN-QUESTIONS 287, decided 2026-12-09: (c), leave
// the dispatch and flag the gas plant's hours and carbon as estimates, accepted by the owner as Claude's recommendation).
//
// The hourly dispatch runs each plant against the grid at the base year's gas and carbon prices in every year; the cost
// ledger bills each year's own prices (the gas and carbon price paths, or the entered escalation rates, against the
// grid's escalation). Where a later year's prices make gas plant dearer against the grid than it was dispatched at, it
// would run fewer hours that year, so the hours shown, and the fuel and carbon that follow from them, are upper
// estimates; where they make it cheaper, lower estimates. This module says which, for one gas-fired plant. It changes
// no figure. Pure: no UI.

import { TECH } from './defaults.js';
import { fuelPrice, fuelEF } from './dispatch.js';
import { gasPathFactor, carbonPathFactor } from './countryrules.js';

// A move of the plant's running cost against the grid's of more than this share counts (judgement: smaller moves are
// within the screening model's other approximations).
export const PRICE_BIAS_TOL = 0.05;

// ctx: the run's context (inputs, base year, gas and carbon prices). tech: a TECH id.
// Returns null when the plant does not burn gas on site, or no year moves by more than the tolerance; otherwise
// { dir: 'upper' | 'lower' | 'mixed', fromYear, mcDispatch, mcFirst, mcLast, firstYear, lastYear } (€/MWh electric).
export function priceBias(ctx, tech) {
  const t = TECH[tech];
  if (!t || t.fuel !== 'gas' || t.contract || t.offsite || !(t.p && t.p.eff > 0)) return null;
  // A context without the economics (a hand-made one in a test) has no price paths to compare: no direction.
  const E = ctx && ctx.inputs && ctx.inputs.economics;
  if (!E || !Number.isFinite(ctx.baseYear)) return null;
  const N = Math.max(1, E.periodYears || 1);
  const eff = t.p.eff;
  const fuel = fuelPrice(ctx, 'gas') / eff, vom = t.p.vomPerMWh || 0, co2 = (ctx.carbonPrice * fuelEF('gas')) / eff;
  const mc0 = fuel + vom + co2;
  if (!(mc0 > 0)) return null;
  let up = null, down = null, mcFirst = null, mcLast = null, sum = 0;
  for (let y = 0; y < N; y++) {
    const cal = ctx.baseYear + y;
    const gasEsc = Number.isFinite(E.gasEscalation) ? Math.pow(1 + E.gasEscalation, y) : gasPathFactor(cal);
    const cEsc = Number.isFinite(E.carbonEscalation) ? Math.pow(1 + E.carbonEscalation, y) : carbonPathFactor(cal, ctx.carbonPrice);
    const elecEsc = Math.pow(1 + (E.elecEscalation || 0), y);
    const mc = fuel * gasEsc + vom + co2 * cEsc;
    if (y === 0) mcFirst = mc;
    mcLast = mc;
    const rel = mc / (mc0 * elecEsc);
    sum += rel;
    if (rel > 1 + PRICE_BIAS_TOL && up == null) up = cal;
    if (rel < 1 - PRICE_BIAS_TOL && down == null) down = cal;
  }
  if (up == null && down == null) return null;
  // The direction over the evaluation period as a whole (each year alike): on the published paths the gas price falls
  // a little in the first years and the carbon price then rises steeply, so most years make gas plant dearer.
  const avg = sum / N;
  const dir = avg > 1 + PRICE_BIAS_TOL ? 'upper' : avg < 1 - PRICE_BIAS_TOL ? 'lower' : 'mixed';
  return { dir, fromYear: dir === 'lower' ? down : up ?? down, upFrom: up, downFrom: down, avgRel: avg, mcDispatch: mc0, mcFirst, mcLast, firstYear: ctx.baseYear, lastYear: ctx.baseYear + N - 1 };
}

// The words after a run-hours figure: "(an upper estimate: dispatched at the base year's prices)", or '' when the
// prices do not move it.
export function hoursNote(b) {
  if (!b) return '';
  return b.dir === 'upper' ? " (an upper estimate: dispatched at the base year's gas and carbon prices)"
    : b.dir === 'lower' ? " (a lower estimate: dispatched at the base year's gas and carbon prices)"
      : " (an estimate: dispatched at the base year's gas and carbon prices)";
}
