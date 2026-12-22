// The inputs of a run as the PDF report lists them (Appendix A): each value, and whether it was entered or a default.
// Pure: no browser APIs.

import { getRegistry, normalizeInputs, CHOICES, choiceLabel, REQUIRED_EXAMPLE } from '../engine/defaults.js';
import { weatherSummary } from '../engine/weather.js';

// Input sections in the order of the inputs panel; site geometry belongs to the Site tab (Beta) and is left out.
export const SECTIONS = [
  ['project', 'Project'], ['site', 'Site (area and land)'], ['load', 'Load'], ['grid', 'Grid'], ['utilities', 'Utilities and PPA'], ['existing', 'Existing plant near the site (not in the list)'], ['plants', 'Existing gas plants near the site (bundled list)'],
  ['requirements', 'Requirements'], ['economics', 'Economics'], ['weights', 'Weights'], ['deliverability', 'Deliverability'], ['settings', 'Run settings'],
];
export const SITE_BETA_KEYS = ['site.boundary', 'site.setbackByEdge', 'site.heightZones', 'site.exclusions', 'site.poc', 'site.gasMain', 'site.access', 'site.receptors',
  'deliverability.siteFitPenalty', 'deliverability.siteFitFlagsPenalty', 'deliverability.siteFitNoFitPenalty'];
// Notes printed without their sentences about the Site tab (Beta) or site fit (AC 26; Haiku check H3, M2).
const noSiteNote = (t) => String(t || '').split(/(?<=\.)\s+/).filter((x) => !/site tab|site[- ]fit|beta/i.test(x)).join(' ');

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export function valueText(v) {
  if (v == null) return 'not set';
  if (typeof v === 'boolean') return v ? 'yes' : 'no';
  if (typeof v === 'number') return !Number.isFinite(v) ? String(v) : Number.isInteger(v) ? String(v) : Number(v.toPrecision(6)).toLocaleString('en-GB', { maximumFractionDigits: 6 });
  if (Array.isArray(v)) {
    if (!v.length) return 'none';
    return v.map((x, i) => (x && typeof x === 'object' ? `${i + 1}: ${valueText(x)}` : valueText(x))).join('; ');
  }
  if (typeof v === 'object') return Object.entries(v).map(([k, x]) => `${k} ${valueText(x)}`).join(', ');
  return String(v);
}

// Every input with its value and whether it was entered or a default (and the default's label).
export function inputRows(inputs) {
  const reg = getRegistry();
  const I = normalizeInputs(inputs);
  const out = [];
  for (const [sec, title] of SECTIONS) {
    const obj = I[sec];
    if (!obj || typeof obj !== 'object') continue;
    for (const [k, v] of Object.entries(obj)) {
      const path = `${sec}.${k}`;
      if (SITE_BETA_KEYS.includes(path)) continue;
      const r = reg[path];
      let status;
      const A = I.assumedInputs || {};
      if (path in REQUIRED_EXAMPLE) status = 'Entered (required)';
      else if (A[path]) status = `Default: ${A[path]}`;
      else if (path === 'assumedInputs') continue;
      else if (r && same(r.value, v)) status = `Default: ${r.label}${r.basis ? ` (${r.basis})` : ''}`;
      else status = 'Entered';
      out.push({ section: title, path, value: `${valueText(v)}${r && r.unit && typeof v === 'number' ? ` ${r.unit}` : ''}`, status, note: r && r.note ? noSiteNote(r.note) : '', isDefault: !!((r && same(r.value, v) && !(path in REQUIRED_EXAMPLE)) || A[path]) });
    }
  }
  // Hourly weather: one row (the 8,760-hour arrays are not printed).
  const ws = weatherSummary(I);
  out.push(ws
    ? { section: 'Weather', path: 'weather', value: ws.text, status: I.weather.source === 'station' ? 'Default: nearest NOAA station, chosen by the program' : 'Entered', note: '', isDefault: I.weather.source === 'station' }
    : { section: 'Weather', path: 'weather', value: 'synthetic country profile (made-up hourly temperatures)', status: 'Default: indicative — unverified (judgement)', note: 'Upload an EPW file (inputs section 1) to use measured weather.', isDefault: true });
  return out;
}

export function choiceRows(inputs) {
  const I = normalizeInputs(inputs);
  return CHOICES.map((c) => {
    const st = I.choices[c.id] || {};
    const vals = (st.values || []).map((x) => choiceLabel(c.id, x)).join(', ');
    return [`${c.id} ${c.name}`, st.state || 'open', vals || '—'];
  });
}
