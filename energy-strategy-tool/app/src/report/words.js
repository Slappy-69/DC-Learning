// Words and small texts used across the sections of the PDF report. Pure: no browser APIs.

import { MARK } from './pdf.js';
import { flagHeadline, lower } from './plain.js';
import { TECH } from '../engine/defaults.js';
import { noDutyRole } from '../engine/generator.js';
import { isSiteFlag } from '../engine/view.js';
import { sig } from '../format.js';
import { splitOptionName } from '../components/optionParts.js';

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// "2031-07" → "Jul 2031".
export const monthName = (ym) => { const [y, m] = String(ym).split('-').map(Number); return y && m ? `${MON[m - 1]} ${y}` : String(ym); };
export const plural = (n, w, p = `${w}s`) => `${Number(n).toLocaleString('en-GB')} ${n === 1 ? w : p}`;
export const listText = (xs) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
export const techName = (t) => (TECH[t] ? TECH[t].name : String(t || ''));
export const firstPart = (name) => String(name).split(' · ')[0];
// An option's strategy: its name up to the firm plant, without the standby, solar, batteries and PPA (the cards' own split).
// peers: the other options drawn beside it; one that would read the same gets its variant too.
export const strategyName = (o, peers = []) => {
  const a = splitOptionName(o), twin = peers.some((p) => p !== o && splitOptionName(p).strategy === a.strategy);
  return twin && a.variant ? `${a.strategy} · ${a.variant}` : a.strategy;
};
// A technology in running text, without its unit range: "gas engines, high-speed".
export const techPlain = (t) => lower(techName(t).replace(/ \([^()]*MW units\)/, ''));
export const resText = (o) => (o.resilience ? o.resilience.status : '—');
export const adeqText = (o) => (o.adequacy ? o.adequacy.status : '—');
// The same, with the status mark drawn before the word (table cells only; work package 40, item 12).
export const resCell = (o) => (o.resilience ? `${MARK[o.resilience.status === 'Meets' ? 'ok' : o.resilience.status === 'Meets with flags' ? 'warn' : 'bad']}${o.resilience.status}` : '—');
export const adeqCell = (o) => (o.adequacy ? `${MARK[o.adequacy.status === 'Adequate' ? 'ok' : 'bad']}${o.adequacy.status}` : '—');
export const mwh = (x) => (Number.isFinite(x) ? `${sig(x / 1000, 3)}` : '—');

// On-site plant of an option in a few words: bridging, permanent, backup, solar and battery.
export function plantText(o) {
  const s = o.sizing || {};
  const out = [];
  if (s.hire) out.push(`hired ${s.bridge && s.bridge.mw > 0 ? 'first ' : ''}${sig(s.hire.mw, 3)} MW ${lower(techName(s.hire.tech))}`);
  if (s.bridge && s.bridge.mw > 0) out.push(`${s.bridgeNoDuty ? noDutyRole(o.v) : 'bridge'} ${sig(s.bridge.mw, 3)} MW ${lower(techName(s.bridge.tech))}`);
  if (s.prime && s.prime.mw > 0) out.push(`prime ${sig(s.prime.mw, 3)} MW ${lower(techName(s.prime.tech))}`);
  if (s.backup && s.backup.mw > 0) out.push(`backup ${sig(s.backup.mw, 3)} MW ${lower(techName(s.backup.tech))}${s.backup.topology ? ` ${s.backup.topology}` : ''}`);
  if (s.solarMWp > 0.05) out.push(`PV ${sig(s.solarMWp, 2)} MWp`);
  if (s.bess && s.bess.mw > 0) out.push(`battery ${sig(s.bess.mw, 3)} MW / ${sig(s.bess.mwh, 3)} MWh`);
  return out.length ? out.join('; ') : 'grid only';
}

// The words for a bridging plant that bridges none of the gap (known issue 50): a clause after "The leader's N MW of …".
export function noBridgeClause(claim, ml) {
  return claim.why === 'covered' ? 'bridges none of it: the firm plant already carries the load before the grid'
    : claim.why === 'noGap' ? 'bridges none of it: the leader\'s buildings start later than planned, and on their dates the grid carries the load until it is fully connected'
      : `is ready only in ${ml(claim.ready)}, after the gap, so it bridges none of it`;
}
// Known issue 52 (OPEN-QUESTIONS 287 (c), 2026-12-09): a sentence after the leader's carbon when its gas plant was
// dispatched at the base year's prices and later prices would move its run hours (the option's flag says how).
export function dispatchPriceNote(o) {
  const fs = (o.flags || []).filter((f) => f.id === 'dispatch-base-prices');
  if (!fs.length) return '';
  const one = (k, sing) => { const d = new Set(fs.map((f) => f[k])); return d.size === 1 && d.has('upper') ? `${sing ? 'an upper estimate' : 'upper estimates'}` : d.size === 1 && d.has('lower') ? `${sing ? 'a lower estimate' : 'lower estimates'}` : `${sing ? 'an estimate' : 'estimates'}`; };
  return ` Its gas plant is dispatched at the base year's gas and carbon prices in every year, while the costs are billed at each year's own prices, so its run hours and fuel are ${one('dir')} and this carbon figure is ${one('carbonDir', true)}.`;
}
// The first major flag (else the first minor one) as a few words.
export function mainIssue(o, start) {
  const fl = o.flags.filter((f) => !f.assumed && !isSiteFlag(f));
  const f = fl.find((x) => x.severity === 'major') || fl.find((x) => x.severity === 'minor');
  return f ? `${f.severity === 'major' ? 'Major' : 'Minor'}: ${flagHeadline(f, start)}` : 'No major or minor flag';
}
