// Facts about a finished run and its options that the screens and the PDF both say (work package 50, 2026-12-23): how many
// options power the whole campus, the hire bill beside the capex, the two LCOE figures of an option with a PPA, and the
// figures of an option that lie near a limit. Each figure is read from the engine's own field; where a run was made
// before the field existed it is worked out from the option's ledger, or left out. Pure: no UI, no browser APIs.
import { TECH } from './defaults.js';

// ---- Does an option power the whole campus? -----------------------------------------------------------------------------
const energiseOf = (o) => (o && o.sizing ? o.sizing.energise : null) || null;
export function powersAll(o) {
  if (o && typeof o.deliversAll === 'boolean') return o.deliversAll;
  const en = energiseOf(o);
  return !en || en.powered === en.buildings;
}
// { total, partial, noneFull, best (the option that powers the most, when none powers it all) } for a run with building
// dates; null for a run without them (the realism rebuild off).
export function campusDelivery(run) {
  const options = (run && run.options) || [];
  if (!options.some((o) => energiseOf(o))) return null;
  let partial = 0, best = null;
  for (const o of options) {
    if (powersAll(o)) continue;
    partial++;
    const en = energiseOf(o);
    if (en && (!best || en.powered > best.sizing.energise.powered || (en.powered === best.sizing.energise.powered && o.rank < best.rank))) best = o;
  }
  const noneFull = partial > 0 && partial === options.length;
  return { total: options.length, partial, noneFull, best: noneFull ? best : null };
}
// The sentence for a run in which no option powers the whole campus (owner, 2026-12-23: the top options deliver all the
// power; when none can, everything is shown and this says so).
export function noneFullText(d) {
  if (!d || !d.noneFull) return null;
  const en = energiseOf(d.best);
  return `No option powers the whole campus, so every option is shown.${en ? ` The most any option powers is ${en.powered} of ${en.buildings} buildings (${Math.round(en.poweredIT).toLocaleString('en-GB')} of ${Math.round(en.plannedIT).toLocaleString('en-GB')} MW of IT).` : ''}`;
}
export const partialLabel = (n) => `Also show options that do not power the whole campus (${Number(n).toLocaleString('en-GB')})`;
// When the leader powers the whole campus but is unlikely to be built (tier C): the best-ranked option that could be built
// and powers part of it. Null otherwise.
export function buildablePartial(run) {
  const ranked = (run && run.options) || [];
  const L = ranked.reduce((a, b) => (!a || b.rank < a.rank ? b : a), null);
  if (!L || !L.deliv || L.deliv.tier !== 'C' || !powersAll(L)) return null;
  let best = null;
  for (const o of ranked) {
    if (powersAll(o) || !o.deliv || o.deliv.tier === 'C' || (o.adequacy && o.adequacy.adequate === false) || (o.resilience && o.resilience.status === 'Does not meet')) continue;
    if (!energiseOf(o) || !(energiseOf(o).powered > 0)) continue;
    if (!best || o.rank < best.rank) best = o;
  }
  return best;
}
export function buildablePartialText(run) {
  const o = buildablePartial(run);
  if (!o) return null;
  const en = energiseOf(o);
  return `The leading option powers the whole campus, but it is unlikely to be built as it stands (tier C). The best option that could be built powers ${en.powered} of ${en.buildings} buildings: #${o.rank} ${o.name}.`;
}

// ---- The hire bill ------------------------------------------------------------------------------------------------------
// What the option pays to hire or lease plant over the evaluation period, in the money of the study (undiscounted) and as a
// present value. months: how long the bridging plant is on hire, when it leaves as the grid arrives. Null when it hires none.
export function hireOf(o) {
  const e = (o && o.eco) || {}, ledger = Array.isArray(e.ledger) ? e.ledger : [];
  let total = Number.isFinite(e.hireTotal) ? e.hireTotal : null, pv = Number.isFinite(e.hirePV) ? e.hirePV : null;
  if (total == null && ledger.length) total = ledger.reduce((a, y) => a + (y.rental || 0), 0);
  if (pv == null && ledger.length) pv = ledger.reduce((a, y) => a + (y.rental || 0) * (y.opex > 0 ? y.pvOpex / y.opex : 0), 0);
  if (!(total > 0)) return null;
  const sz = o.sizing || {}, br = sz.bridge, t = br && TECH[br.tech];
  const leaves = o.v && o.v.C1 === 'bridge' && o.v.C3 === 'remove' && Number.isFinite(sz.T);
  // Hired sets of a staged bridge, or held at the hire limit: from the first delivery until they are paid off.
  const h = sz.hire;
  if (h && h.payTo > h.availMonth) return { total, pv, months: h.payTo - h.availMonth };
  return { total, pv, months: t && t.lease && leaves && sz.T > br.availMonth ? sz.T - br.availMonth : null };
}

// The buildings that wait for what comes after a hire: they start only when it ends (the grid, or the campus's own engines
// after a staged hire), later than planned. Building numbers from 1; en: sizing.energise.
export function waitingForHireEnd(en, hire) {
  if (!en || !hire || !Array.isArray(en.starts) || !en.planned) return [];
  return en.starts.map((m, k) => (m != null && m >= hire.endMonth && m > en.planned[k] ? k + 1 : null)).filter((x) => x != null);
}
export const buildingsText = (ns) => (ns.length === 1 ? `building ${ns[0]}` : `buildings ${ns.slice(0, -1).join(', ')} and ${ns[ns.length - 1]}`);

// ---- Two LCOE figures with a PPA ------------------------------------------------------------------------------------------
// The LCOE counts what the campus loses on contracted energy the grid cannot deliver; the other figure leaves it out. Null
// when the two are the same to the eye.
export function lcoeWithoutPpaLoss(o) {
  const e = (o && o.eco) || {};
  return Number.isFinite(e.lcoeExPpaLoss) && Number.isFinite(e.lcoe) && Math.abs(e.lcoe - e.lcoeExPpaLoss) >= 0.05 ? e.lcoeExPpaLoss : null;
}

// ---- Near a limit ---------------------------------------------------------------------------------------------------------
// The figures of an option within about 10 % of a line that would change its programme or its tier (buildability.js).
export function nearLimitsOf(o) {
  const xs = o && o.deliv && Array.isArray(o.deliv.nearLimits) ? o.deliv.nearLimits : [];
  return xs.filter((x) => x && x.text).map((x) => ({ ...x, text: x.text.replace(/\.?$/, '.') }));
}
