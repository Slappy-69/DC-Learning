// The text behind the "?" next to every parameter (work package 31; owner 2026-11-07, OPEN-QUESTIONS 181, 183, 184).
// Work package 45, item 4 (owner, 2026-12-15, OPEN-QUESTIONS 315): in plain words, what the input is and how the
// calculation uses it (src/data/help-text.js), then its default in one line, then what it does in one example study that
// is the same for every parameter (T1, worked out at release by scripts/build-help.mjs and bundled). The decision
// history (dates, OPEN-QUESTIONS numbers, who agreed what) is no longer shown here: it stays in the records.
import { getRegistry, registryValue } from './defaults.js';
import { HELP_T1 } from '../data/help-t1.js';
import { HELP_TEXT } from '../data/help-text.js';

const recOf = (path) => { const r = getRegistry()[path]; if (r) return r; try { registryValue(path); } catch { return null; } return getRegistry()[path] || null; };
const fmt = (x) => (Math.abs(x) >= 1000 ? Math.round(x).toLocaleString('en-GB') : String(+Number(x).toPrecision(4)));

// The default in a few words: its value (blank, a number with its unit, a word) and its label.
function defaultText(r) {
  const v = r.value;
  const unit = r.unit ? String(r.unit).split(' (')[0] : '';
  let val;
  if (v === null || v === undefined || v === '') val = 'blank';
  else if (typeof v === 'number') val = `${fmt(v)}${unit && unit.length <= 24 && !/^(toggle|fraction|ratio|real|integer)/.test(unit) ? ` ${unit}` : ''}`;
  else if (typeof v === 'boolean') val = v ? 'ticked' : 'not ticked';
  else if (Array.isArray(v)) val = v.length ? v.join(', ') : 'none';
  else if (typeof v === 'object') val = 'none entered';
  else val = String(v);
  return `Default: ${val} (${r.label}).`;
}

export function helpFor(path) {
  const r = recOf(path);
  const text = HELP_TEXT[path];
  if (!r && !text) return null;
  const what = text ? text[0] : (r && r.unit ? `Unit: ${r.unit}.` : '');
  const how = text ? text[1] : '';
  const dflt = r ? defaultText(r) : '';
  const range = r && Number.isFinite(r.low) && Number.isFinite(r.high) ? `Range considered: ${fmt(r.low)} to ${fmt(r.high)}.` : '';
  const t = HELP_T1.params[path];
  let example, effect = false;
  const head = `In the T1 example (100 MW IT; its best option's LCOE €${HELP_T1.base.lcoe}/MWh)`;
  if (t && t[6]) example = `${head}: no effect in this example, since that option does not use ${t[6]}.`;
  else if (t && t[2] === t[3] && t[4] === t[5]) example = `${head}: no effect in this example (the same LCOE and cost at ${fmt(t[0])} and ${fmt(t[1])}).`;
  else if (t) { example = `${head}: at ${fmt(t[0])} the LCOE is €${t[2]}/MWh; at ${fmt(t[1])}, €${t[3]}/MWh.`; effect = true; }
  else example = `${head}: its effect on the example was not worked out (it has no single low–high range, such as a choice, a date or a toggle).`;
  return { what, how, basis: dflt, dflt, range, example, effect };
}
