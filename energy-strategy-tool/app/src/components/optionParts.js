// Parts of an option record, set out for the cards, the verdict and the detail (visual rework, work package 38).
// Presentation only: every figure is read from the option's own record (its name, choices and sizing); nothing is
// worked out anew, re-ranked or hidden.
import { TECH } from '../engine/defaults.js';
import { SOURCE_OF_TECH } from '../engine/blocks.js';
import { bridgeActive, bridgeMWAt, primeMWAt, hireMWAt } from '../engine/supply.js';
import { contractLimit } from '../engine/context.js';
import { parsePlantValue } from '../engine/plants.js';

// Short names of the firm plant (the phasing chart's blocks, the cards' supply bar).
export const SHORT = { gasRecip: 'Medium-speed gas engines', gasRecipHs: 'High-speed gas engines', gasTurbine: 'Aeroderivative turbines', gasTurbineCc: 'Combined-cycle turbines', chp: 'Gas CHP', fuelCell: 'Fuel cells', dieselPrime: 'HVO-diesel gensets', rented: 'Rented gas generation', rentedHvo: 'Rented HVO generation', smr: 'SMR', hydrogen: 'Hydrogen plant' };
const STANDBY = { backupHvo: 'HVO', backupDiesel: 'diesel', backupGas: 'gas' };
export const techShort = (t) => SHORT[t] || (TECH[t] ? TECH[t].name : String(t));
const sourceOf = (t) => SOURCE_OF_TECH[t] || 'gas';
const fuelOf = (t) => (TECH[t] && TECH[t].fuel) || 'fuel';
// The words for plant not in place at the end of the timeline (the cards and the option detail say it the same way).
export const laterWhen = (it, name) => (it.noFuel ? `no ${it.fuel} supply at these inputs: does not run` : `${it.stopped ? 'stopped from' : 'from'} ${name(it.month)}`);

// What the sizing search changed, in the middle of a sentence: "battery", but "PPA coverage" (search.js WHAT).
const midSentence = (t) => (/^[A-Z]{2}/.test(t) ? t : t[0].toLowerCase() + t.slice(1));
export const searchChanges = (s) => ((s && s.changes) || []).map((c) => `${midSentence(c.what)} ${c.from} → ${c.to}`).join('; ');

// The option's name split into its strategy (the campus's permanent supply: on the grid or islanded, the bridging plant
// and what is kept of it, a firm top-up, a grid connection taken over) and its variant (standby, solar, wind,
// batteries, PPA), at the same " · " joins as engine/generator.js optionName. The words are the name's own.
export function splitOptionName(o) {
  const parts = String(o && o.name || '').split(' · ');
  const v = (o && o.v) || {};
  const sz = (o && o.sizing) || {};
  let n = (['wait', 'bridge', 'islanded', 'export'].includes(v.C1) ? 1 : 0) + (v.C4 && v.C4 !== 'none' && !sz.topUpDropped ? 1 : 0);
  n = Math.max(1, Math.min(n, parts.length));
  const strategy = parts.slice(0, n);
  let variant = parts.slice(n);
  const take = variant.findIndex((p) => /grid connection taken over/.test(p));
  if (take >= 0) { strategy.push(variant[take]); variant = variant.filter((_, i) => i !== take); }
  return { strategy: strategy.join(' · '), variant: variant.join(' · ') };
}

// The last month of the phasing timeline (the phasing chart's last month): the run's own timeline length.
function timelineOf(run) {
  if (run && run.ctx && run.ctx.nMonthsTimeline) return { n: run.ctx.nMonthsTimeline, gridCap: run.ctx.gridCap };
  if (run && run.meta && run.meta.timelineMonths) return { n: run.meta.timelineMonths, gridCap: run.meta.gridCap };
  const n = run && run.inputs && run.inputs.settings && Number(run.inputs.settings.timelineMonths);
  return { n: n > 0 ? n : 120, gridCap: null };
}
// Plant counted as firm supply in month m: available, with its fuel, and not yet stopped (sizing.js firmByMonth).
const inPlace = (p, m) => !!p && m >= (p.availMonth ?? 0) && m >= (p.fuelMonth ?? 0) && m < (p.endMonth ?? Infinity);

// What supplies the campus at the end of the phasing timeline (the phasing chart's last month), by the rules the engine
// counts firm supply with (supply.js supplyByMonth, sizing.js firmByMonth): the grid offered in that month, capped by
// the contracted capacity (none when islanded: the grid is then backup only); the firm plant then in place (available,
// with its fuel, not stopped); a bridging battery while it still bridges; a battery sized to the permanent shortfall
// that can recharge on the design day; then solar (MWp), wind and a nearby renewable plant. Plant the option orders that
// is not in place by then is listed apart, with the month it arrives or stops. Then the standby plant (backup only):
// the standby gensets, any bridging plant kept as backup or for grid services, and new standby gensets that replace it.
// Read from the option's own record; nothing is re-run. A grid connection taken over (work package 19) is added from
// the option's takeover flag.
export function fullBuildSupply(o, run) {
  return supplyAt(o, run, timelineOf(run).n - 1);
}

// The same, in any month m of the timeline (work package 45, item 3: the supply diagram reads it stage by stage).
export function supplyAt(o, run, m) {
  const s = o && o.sizing;
  if (!s) return null;
  const v = o.v || {};
  const { gridCap } = timelineOf(run);
  const supply = [], later = [], standby = [];
  const islanded = v.C1 === 'islanded';
  if (!islanded) {
    const cap = gridCap && gridCap.length > m ? gridCap[m] : (s.grid && Number(s.grid.fullMW)) || 0;
    const pv = parsePlantValue(v.C21);
    const take = pv && pv.mode === 'takeover';
    const lim = run && run.inputs ? contractLimit(run.inputs, v.C1) : Infinity;
    // A grid connection taken over (work package 19; context.js takeoverCtx): from its month the option's grid is the
    // new connection plus the MW taken over (as well as the new one: the contract caps the total; in place of part of
    // it: the new connection is reduced by those MW and capped by the contract, then the MW taken over are added). The
    // MW and the month come from the option's "plant-takeover" flag. Sonnet review N-8 (2026-12-09): before this the
    // card left the connection taken over out (Eemshaven: 220 MW on the card against 347 MW in the timeline).
    const tk = take ? (o.flags || []).find((f) => f.id === 'plant-takeover') : null;
    const tkMW = tk && Number.isFinite(tk.value) ? tk.value : 0;
    const tkM = tk ? Number((String(tk.message).match(/from month (\d+)/) || [])[1]) : NaN;
    let mw;
    if (take && tkMW > 0 && Number.isFinite(tkM) && m >= tkM) {
      const full0 = run && run.inputs && run.inputs.grid ? Number(run.inputs.grid.fullMW) || 0 : cap;
      mw = pv.add ? Math.min(cap + tkMW, lim) : Math.min(cap, Math.max(0, full0 - tkMW), lim) + tkMW;
    } else mw = Math.min(cap, lim);
    if (mw > 0) supply.push({ key: 'grid', firm: true, src: 'grid', label: take && tkMW > 0 && m >= tkM ? 'Grid, new and taken-over connections' : 'Grid', mw, unit: 'MW' });
  }
  const firm = (p, role, mwAt) => {
    if (!p || !(p.mw > 0)) return;
    const label = techShort(p.tech);
    if (inPlace(p, m)) { const mw = mwAt(m); if (mw > 0) supply.push({ key: role, firm: true, src: sourceOf(p.tech), label, mw, unit: 'MW' }); return; }
    if (role === 'bridge' && !(bridgeMWAt(v, m, s.T, p) > 0)) return; // a bridge handed over to the grid is not "later"
    const stopped = m >= (p.endMonth ?? Infinity);
    // A fuel that never arrives at these inputs (hydrogen unless its supply is "Yes", gas when its availability is
    // "No": sizing.js fuelAvailMonth gives Infinity) means the plant never runs (evaluate.js flags it): no date to give.
    const ready = Math.max(p.availMonth ?? 0, p.fuelMonth ?? 0);
    const noFuel = !stopped && !Number.isFinite(ready);
    later.push({ key: role, label, mw: stopped ? p.mw : mwAt(Math.max(m, noFuel ? (p.availMonth ?? 0) : ready)), month: stopped ? p.endMonth : noFuel ? null : ready, stopped, noFuel, fuel: noFuel ? fuelOf(p.tech) : null });
  };
  firm(s.prime, 'prime', (x) => primeMWAt(s.prime, x));
  if (s.hire && inPlace(s.hire, m)) firm(s.hire, 'hire', (x) => hireMWAt(s.hire, x)); // the hired sets of a staged bridge, while they are on site
  firm(s.bridge, 'bridge', (x) => bridgeMWAt(v, x, s.T, s.bridge));
  if (v.C2 === 'bessSolar' && s.bridgeBess && s.bridgeBess.mw > 0 && bridgeActive(v, m, s.T) && m >= (s.bridgeBess.availMonth ?? 0)) supply.push({ key: 'bridgeBess', firm: true, src: 'bess', label: 'Bridging battery', mw: s.bridgeBess.mw, unit: 'MW' });
  if (s.shortfallBess && s.shortfallBess.rechargeOK && s.shortfallBess.mw > 0 && m >= s.T && m >= (s.shortfallBess.availMonth ?? 0)) supply.push({ key: 'bess', firm: true, src: 'bess', label: 'Battery', mw: s.shortfallBess.mw, unit: 'MW' });
  if (s.solarMWp > 0) supply.push({ key: 'solar', src: 'solar', label: 'PV', mw: s.solarMWp, unit: 'MWp' });
  if (s.windMW > 0) supply.push({ key: 'wind', src: 'wind', label: 'Wind', mw: s.windMW, unit: 'MW' });
  const rp = s.renewPlant;
  if (rp && rp.mw > 0 && m >= (rp.availM ?? 0) && m < (rp.endM ?? Infinity)) supply.push({ key: 'renew', src: rp.profile === 'solar' ? 'solar' : rp.profile === 'wind' ? 'wind' : 'ppa', label: `Nearby plant ${rp.name}`, mw: rp.mw, unit: 'MW' });
  if (s.backup && s.backup.mw > 0) standby.push({ key: 'backup', label: `Standby ${STANDBY[s.backup.tech] || techShort(s.backup.tech)}`, mw: s.backup.mw, note: 'backup only' });
  const kept = inPlace(s.bridge, m) ? bridgeMWAt(v, m, s.T, s.bridge) : 0;
  const rest = s.bridge && v.C1 === 'bridge' && ['backup', 'split', 'gridServices'].includes(v.C3) && m < (s.bridge.endMonth ?? Infinity) ? s.bridge.mw - kept : 0;
  if (rest > 1e-9) standby.push({ key: 'bridgeRest', label: techShort(s.bridge.tech), mw: rest, note: v.C3 === 'gridServices' ? 'kept for grid services' : 'kept as backup' });
  const rb = s.replacementBackup;
  if (rb && rb.mw > 0 && m >= (rb.fromMonth ?? 0)) standby.push({ key: 'replacement', label: `New standby ${STANDBY[rb.tech] || techShort(rb.tech)}`, mw: rb.mw, note: `backup only, from month ${rb.fromMonth}` });
  return { supply, later, standby, islanded, month: m };
}
export const sumMW = (items) => items.reduce((a, x) => a + (x.mw || 0), 0);

// Where a steady year's facility demand comes from (the option detail's "What it is"), read from the dispatch record of
// the option's last dispatched year (dispatch.js): on-site solar and wind used directly, the PPA delivered, a nearby
// renewable plant's energy taken, battery discharge, firm plant to the load, grid import to the load, and load not
// served. Firm plant to the load is its output less its surplus at minimum stable load (curtailed, exported or charging
// the battery): that surplus is the charging from on-site sources, the curtailment and the export, less the solar and
// wind not used directly. Grid charging of the battery is left out (the battery's discharge is counted instead). The
// parts add up to the year's net demand, the Dispatch tab's "Facility demand (net)" (Opus review of 2026-12-08,
// finding 3: the first version counted the grid's charging and left out the battery and a nearby plant).
export function steadyMix(o) {
  const ys = o && o.dispatch && o.dispatch.years;
  if (!ys || !ys.length) return null;
  const y = ys[ys.length - 1];
  const sz = (o && o.sizing) || {};
  const n = (x) => (Number.isFinite(x) ? x : 0);
  const firmSurplus = Math.max(0, n(y.bessChargeMWh) - n(y.gridChargeMWh) + n(y.curtailMWh) + n(y.exportMWh) - (n(y.reGenMWh) - n(y.reUsedMWh)));
  const rp = sz.renewPlant;
  const firmSrc = sz.prime ? sourceOf(sz.prime.tech) : sz.bridge ? sourceOf(sz.bridge.tech) : 'gas';
  const parts = [
    { key: 're', label: 'On-site solar and wind used', mwh: n(y.reUsedMWh), src: sz.windMW > 0 && !(sz.solarMWp > 0) ? 'wind' : 'solar' },
    { key: 'ppa', label: 'PPA delivered', mwh: n(y.ppaDeliveredMWh), src: 'ppa' },
    { key: 'nr', label: rp && rp.name ? `Nearby plant ${rp.name}` : 'Nearby renewable plant', mwh: n(y.nrUsedMWh), src: rp && rp.profile === 'solar' ? 'solar' : rp && rp.profile === 'wind' ? 'wind' : 'ppa' },
    { key: 'bess', label: 'Battery discharge', mwh: n(y.bessDischargeMWh), src: 'bess' },
    { key: 'firm', label: 'Firm plant on site', mwh: Math.max(0, n(y.firmMWh) - firmSurplus), src: firmSrc },
    { key: 'grid', label: 'Grid import', mwh: Math.max(0, n(y.gridMWh) - n(y.gridChargeMWh)), src: 'grid' },
    { key: 'unmet', label: 'Unmet', mwh: n(y.unmetMWh), src: 'unmet' },
  ];
  return { parts, total: parts.reduce((s, x) => s + x.mwh, 0), net: n(y.netDemandMWh), firmSurplus };
}
