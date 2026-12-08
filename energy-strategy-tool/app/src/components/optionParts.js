// Parts of an option record, set out for the cards, the verdict and the detail (visual rework, work package 38).
// Presentation only: every figure is read from the option's own record (its name, choices and sizing); nothing is
// worked out anew, re-ranked or hidden.
import { TECH } from '../engine/defaults.js';
import { SOURCE_OF_TECH } from '../engine/blocks.js';
import { bridgeActive, bridgeMWAt, primeMWAt } from '../engine/supply.js';
import { contractLimit } from '../engine/context.js';
import { parsePlantValue } from '../engine/plants.js';

// Short names of the firm plant (the phasing chart's blocks, the cards' supply bar).
export const SHORT = { gasRecip: 'Gas engines', gasTurbine: 'Gas turbines', chp: 'Gas CHP', fuelCell: 'Fuel cells', dieselPrime: 'HVO-diesel gensets', rented: 'Rented gas generation', smr: 'SMR', hydrogen: 'Hydrogen plant' };
const STANDBY = { backupHvo: 'HVO', backupDiesel: 'diesel', backupGas: 'gas' };
export const techShort = (t) => SHORT[t] || (TECH[t] ? TECH[t].name : String(t));
export const sourceOf = (t) => SOURCE_OF_TECH[t] || 'gas';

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
// Read from the option's own record; nothing is re-run. A grid connection taken over (work package 19) changes the
// grid in a way the record does not hold, so the grid entry of such an option says what it covers.
export function fullBuildSupply(o, run) {
  const s = o && o.sizing;
  if (!s) return null;
  const v = o.v || {};
  const { n, gridCap } = timelineOf(run);
  const m = n - 1;
  const supply = [], later = [], standby = [];
  const islanded = v.C1 === 'islanded';
  if (!islanded) {
    const cap = gridCap && gridCap.length > m ? gridCap[m] : (s.grid && Number(s.grid.fullMW)) || 0;
    const pv = parsePlantValue(v.C21);
    const take = pv && pv.mode === 'takeover';
    const mw = take && !pv.add ? cap : Math.min(cap, run && run.inputs ? contractLimit(run.inputs, v.C1) : Infinity);
    if (mw > 0) supply.push({ key: 'grid', firm: true, src: 'grid', label: take ? (pv.add ? 'Grid, new connection (the one taken over adds to it: detail)' : 'Grid, new and taken-over connections') : 'Grid', mw, unit: 'MW' });
  }
  const firm = (p, role, mwAt) => {
    if (!p || !(p.mw > 0)) return;
    const label = techShort(p.tech);
    if (inPlace(p, m)) { const mw = mwAt(m); if (mw > 0) supply.push({ key: role, firm: true, src: sourceOf(p.tech), label, mw, unit: 'MW' }); return; }
    if (role === 'bridge' && !(bridgeMWAt(v, m, s.T, p) > 0)) return; // a bridge handed over to the grid is not "later"
    const stopped = m >= (p.endMonth ?? Infinity);
    later.push({ key: role, label, mw: stopped ? p.mw : mwAt(Math.max(m, p.availMonth ?? 0, p.fuelMonth ?? 0)), month: stopped ? p.endMonth : Math.max(p.availMonth ?? 0, p.fuelMonth ?? 0), stopped });
  };
  firm(s.prime, 'prime', (x) => primeMWAt(s.prime, x));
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
