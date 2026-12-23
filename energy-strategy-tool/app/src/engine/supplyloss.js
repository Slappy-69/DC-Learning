// Resilience by supply, month by month (work package 50, decision 16; study finding B-01).
//
// The question a data centre operator asks: "if the grid fails, or if the gas network fails, what carries the critical
// load?" Before, the check counted bridging plant kept on site as standby as if the grid were already there: an 800 MW
// campus with 1,080 MW of gas engines as its only supply and its only standby for 36 months still "met" the requirement.
//
// The test: in every month from the first building, losing any one supply (the grid, the gas network, a hydrogen
// supply) must leave the critical load covered by plant that does not depend on it. So plant that runs counts for the
// loss of the other supply, never for the loss of its own.
//
// supplyLoss is a pure function of plain numbers; supplySources reads an option into its terms. No UI, no browser APIs.

import { TECH } from './defaults.js';
import { contractedCap } from './context.js';
import { techAvailMonth } from './sizing.js';
import { bridgeActive, primeMWAt, hireMWAt } from './supply.js';

const EPS = 1e-6;
export const SUPPLY_NAMES = { grid: 'the grid', gas: 'the gas network', hydrogen: 'the hydrogen supply' };

// critical: MW to cover in each month (0 = no building yet). sources: [{ name, needs, mw, covers }]:
//   needs   'grid', 'gas', 'hydrogen', or null for plant with its own store or fuel on site;
//   mw      a number, or MW by month;
//   covers  false for plant that supplies the campus but may not be counted as standby (a neighbour's leased plant).
// Returns { ok, losses: [{ supply, ok, shortMW, criticalMW, coveredMW, month, months, periods: [{ from, to }] }] }: one
// record per supply the option relies on; month is the worst month, months how many fall short.
export function supplyLoss({ critical, sources }) {
  const at = (s, m) => (typeof s.mw === 'number' ? s.mw : s.mw[m] || 0);
  const losses = [];
  for (const supply of [...new Set(sources.map((s) => s.needs).filter(Boolean))]) {
    const L = { supply, ok: true, shortMW: 0, criticalMW: 0, coveredMW: 0, month: null, months: 0, periods: [] };
    let seen = false, tight = Infinity;
    for (let m = 0; m < critical.length; m++) {
      const need = critical[m];
      if (!(need > EPS)) continue;
      let lost = 0, left = 0;
      for (const s of sources) { const mw = at(s, m); if (s.needs === supply) lost += mw; else if (s.covers !== false) left += mw; }
      if (!(lost > EPS)) continue; // the campus does not rely on this supply in this month
      seen = true;
      const short = need - left;
      if (short > EPS) {
        L.ok = false; L.months++;
        const p = L.periods[L.periods.length - 1];
        if (p && p.to === m - 1) p.to = m; else L.periods.push({ from: m, to: m });
        if (short > L.shortMW + EPS) Object.assign(L, { shortMW: short, criticalMW: need, coveredMW: left, month: m });
      } else if (L.ok && left - need < tight) { tight = left - need; Object.assign(L, { criticalMW: need, coveredMW: left, month: m }); }
    }
    if (seen) losses.push(L);
  }
  return { ok: losses.every((l) => l.ok), losses };
}

// An option in the terms of supplyLoss. ctx: the option's own context (its building dates).
export function supplySources(ctx, v, sz) {
  const n = ctx.nMonthsTimeline;
  const req = ctx.inputs.requirements;
  // Redundant units are out: plant is bought as N plus one unit a block, so of `units` in place N count.
  const firm = (units) => (req.topology === 'N' ? units : Math.floor((units * req.blockSize) / (req.blockSize + 1) + 1e-9));
  const byMonth = (f) => { const a = new Float64Array(n); for (let m = 0; m < n; m++) a[m] = f(m); return a; };
  const itMW = Math.max(1e-9, sz.itMW);
  const critical = byMonth((m) => (sz.criticalMW * (ctx.itInst[m] || 0)) / itMW);
  const needsOf = (t) => (t.fuel === 'gas' || t.fuel === 'hydrogen' ? t.fuel : null);
  const sources = [];
  if (v.C1 !== 'islanded') { const cc = contractedCap(ctx, v.C1); sources.push({ name: 'the grid connection', needs: 'grid', mw: byMonth((m) => cc[m] || 0) }); }

  const on = (p, m) => p.fuelMonth !== Infinity && m >= p.availMonth && m >= p.fuelMonth && m < (p.endMonth ?? Infinity);
  // A neighbour's plant that is leased or contracted supplies the campus but is not its standby (OPEN-QUESTIONS 79).
  const mayCover = (t) => !(t.existingPlant && t.lease);
  const { prime, bridge, backup } = sz;
  if (prime) {
    const t = TECH[prime.tech];
    sources.push({ name: t.name, needs: needsOf(t), covers: mayCover(t), mw: byMonth((m) => (on(prime, m) ? firm(Math.round(primeMWAt(prime, m) / prime.unitMW)) * prime.unitMW : 0)) });
  }
  if (bridge && bridge.units > 0) {
    const t = TECH[bridge.tech];
    const ph = bridge.retainedPhasing;
    // Units on site: bought in step with the buildings when kept as standby; gone after the grid when the option removes them.
    const units = (m) => {
      if (!on(bridge, m) || !(bridgeActive(v, m, sz.T) || v.C3 !== 'remove')) return 0;
      if (!ph) return bridge.units;
      let u = ph.bridgingUnits;
      ph.cumUnitsByPhase.forEach((need, k) => { if (m >= ph.phaseMonths[k]) u = Math.max(u, need); });
      return Math.min(bridge.units, u);
    };
    sources.push({ name: t.name, needs: needsOf(t), covers: mayCover(t), mw: byMonth((m) => firm(units(m)) * bridge.unitMW) });
  }
  // The hired sets of a staged bridge.
  if (sz.hire) sources.push({ name: TECH[sz.hire.tech].name, needs: needsOf(TECH[sz.hire.tech]), mw: byMonth((m) => hireMWAt(sz.hire, m)) });
  if (backup.tech && backup.nUnits > 0) {
    const t = TECH[backup.tech];
    const totIT = ctx.phases.reduce((a, p) => a + p.it, 0) || itMW;
    const perIT = sz.criticalMW / itMW;
    const pooled = backup.arrangement === 'pooled' || !ctx.phases.length;
    // The standby sets of the buildings that have started; a building backed up by the plant kept from bridging has none.
    sources.push({ name: t.name, needs: needsOf(t), mw: byMonth((m) => {
      let mw = 0;
      if (!ctx.phases.length) return backup.genCriticalMW || 0;
      ctx.phases.forEach((p, k) => { if (m >= p.m && !(!pooled && (backup.coveredByRetired || []).includes(k + 1))) mw += pooled ? ((backup.genCriticalMW || 0) * p.it) / totIT : p.it * perIT; });
      return mw;
    }) });
  }
  if (sz.replacementBackup) {
    const r = sz.replacementBackup;
    sources.push({ name: TECH[r.tech].name, needs: needsOf(TECH[r.tech]), mw: byMonth((m) => (m >= r.fromMonth ? r.nUnits * r.unitMW : 0)) });
  }
  // A battery counts for what it can hold for the whole autonomy asked for, from the month it is ready.
  if (sz.storage && sz.storage.mw > 0) {
    const ready = techAvailMonth(ctx, TECH.bess), h = Math.max(0, req.autonomyH || 0);
    const mw = h > 0 ? Math.min(sz.storage.mw, sz.storage.mwh / h) : sz.storage.mw;
    sources.push({ name: 'the battery', needs: null, mw: byMonth((m) => (m >= ready ? mw : 0)) });
  }
  return { critical, sources };
}

// The months of a loss, in words: "months 48 to 83 (36 months)", "every month from month 48".
export function lossMonths(L, nMonths) {
  const last = nMonths - 1;
  const bits = L.periods.slice(0, 3).map((p) => (p.to >= last ? `every month from month ${p.from}` : p.from === p.to ? `month ${p.from}` : `months ${p.from} to ${p.to} (${p.to - p.from + 1} months)`));
  if (L.periods.length > 3) bits.push('and later months');
  return bits.join(', ');
}
