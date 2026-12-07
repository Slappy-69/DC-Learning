// Parts of an option record, set out for the cards, the verdict and the detail (visual rework, work package 38).
// Presentation only: every figure is read from the option's own record (its name, choices and sizing); nothing is
// worked out anew, re-ranked or hidden.
import { TECH } from '../engine/defaults.js';
import { SOURCE_OF_TECH } from '../engine/blocks.js';
import { bridgeMWAt, primeMWAt } from '../engine/supply.js';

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
  const take = variant.findIndex((p) => /grid connection taken over$/.test(p));
  if (take >= 0) { strategy.push(variant[take]); variant = variant.filter((_, i) => i !== take); }
  return { strategy: strategy.join(' · '), variant: variant.join(' · ') };
}

// What supplies the campus once every building is built, and the standby plant (backup only), from the option's own
// sizing record: the offered grid connection (none when islanded: the grid is then backup only), the firm plant in
// place after the last building (the phasing chart's last month: supply.js primeMWAt and bridgeMWAt), a battery that
// counts as firm supply, solar (MWp) and wind; then the standby gensets and any bridging plant kept as backup or for
// grid services.
export function fullBuildSupply(o) {
  const s = o && o.sizing;
  if (!s) return null;
  const v = o.v || {};
  const END = 1e6;
  const supply = [];
  const islanded = v.C1 === 'islanded';
  if (!islanded && s.grid && s.grid.fullMW > 0) supply.push({ key: 'grid', src: 'grid', label: 'Grid', mw: s.grid.fullMW, unit: 'MW' });
  if (s.prime && s.prime.mw > 0) supply.push({ key: 'prime', src: sourceOf(s.prime.tech), label: techShort(s.prime.tech), mw: primeMWAt(s.prime, END), unit: 'MW' });
  const kept = s.bridge && s.bridge.mw > 0 ? bridgeMWAt(v, END, s.T, s.bridge) : 0;
  if (kept > 0) supply.push({ key: 'bridge', src: sourceOf(s.bridge.tech), label: techShort(s.bridge.tech), mw: kept, unit: 'MW' });
  if (s.shortfallBess && s.shortfallBess.rechargeOK && s.shortfallBess.mw > 0) supply.push({ key: 'bess', src: 'bess', label: 'Battery', mw: s.shortfallBess.mw, unit: 'MW' });
  if (s.solarMWp > 0) supply.push({ key: 'solar', src: 'solar', label: 'PV', mw: s.solarMWp, unit: 'MWp' });
  if (s.windMW > 0) supply.push({ key: 'wind', src: 'wind', label: 'Wind', mw: s.windMW, unit: 'MW' });
  const standby = [];
  if (s.backup && s.backup.mw > 0) standby.push({ key: 'backup', label: `Standby ${STANDBY[s.backup.tech] || techShort(s.backup.tech)}`, mw: s.backup.mw, note: 'backup only' });
  const rest = s.bridge && v.C1 === 'bridge' && ['backup', 'split', 'gridServices'].includes(v.C3) ? s.bridge.mw - kept : 0;
  if (rest > 1e-9) standby.push({ key: 'bridgeRest', label: techShort(s.bridge.tech), mw: rest, note: v.C3 === 'gridServices' ? 'kept for grid services' : 'kept as backup' });
  return { supply, standby, islanded };
}
export const sumMW = (items) => items.reduce((a, x) => a + (x.mw || 0), 0);
