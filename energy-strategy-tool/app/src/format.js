import { addMonths } from './engine/dates.js';

export const GUARDRAIL = 'Concept-stage screening only. Figures are indicative and must be verified with project-specific data and specialist advice before any design or investment decision. This tool is decision support, not financial or engineering advice.';

// 2 significant figures in summary views, 3 in detail views (BRIEF §13.4).
export function sig(x, n = 3) {
  if (x == null || !Number.isFinite(x)) return '—';
  if (x === 0) return '0';
  const d = Math.max(0, n - 1 - Math.floor(Math.log10(Math.abs(x))));
  const r = Number(x.toPrecision(n));
  return sigFormat(Math.min(d, 6)).format(r);
}
// One formatter per number of decimals, made once: the same text as toLocaleString('en-GB', options), which builds a
// new formatter on every call (a weight change formats thousands of numbers; browser check B38 times it).
const SIG_FORMATS = new Map();
function sigFormat(maxFrac) {
  let f = SIG_FORMATS.get(maxFrac);
  if (!f) { f = new Intl.NumberFormat('en-GB', { minimumFractionDigits: 0, maximumFractionDigits: maxFrac }); SIG_FORMATS.set(maxFrac, f); }
  return f;
}

// Display currency (work package 1; BRIEF §5.1): results can be shown in the site's currency at the fixed release
// rate (project.fx). The engine and the inputs work in euro; only the display converts. Default: euro.
const SYMBOL = { EUR: '€', GBP: '£', CHF: 'CHF ', NOK: 'NOK ', SEK: 'SEK ', DKK: 'DKK ', ISK: 'ISK ' };
let DISPLAY = { code: 'EUR', symbol: '€', rate: 1 };
export function setDisplayCurrency(code, rate) {
  DISPLAY = code && code !== 'EUR' && Number.isFinite(rate) && rate > 0 ? { code, symbol: SYMBOL[code] || `${code} `, rate } : { code: 'EUR', symbol: '€', rate: 1 };
  return DISPLAY;
}
export const displayCurrency = () => DISPLAY;
export const cur = () => DISPLAY.symbol;
// A unit string with the euro sign replaced by the display currency ("€/MWh" → "£/MWh").
export const curUnit = (u) => (DISPLAY.code === 'EUR' ? u : String(u).replace(/\u20AC/g, DISPLAY.symbol.trim()));
// Cost per MWh in the display currency.
export function perMWh(x, n = 3) {
  if (x == null || !Number.isFinite(x)) return '—';
  return `${DISPLAY.symbol}${sig(x * DISPLAY.rate, n)}/MWh`;
}

export function money(x, n = 3) {
  if (x == null || !Number.isFinite(x)) return '—';
  const y = x * DISPLAY.rate, S = DISPLAY.symbol;
  const a = Math.abs(y);
  if (a >= 1e9) return `${S}${sig(y / 1e9, n)} bn`;
  if (a >= 1e6) return `${S}${sig(y / 1e6, n)} m`;
  if (a >= 1e3) return `${S}${sig(y / 1e3, n)} k`;
  return `${S}${sig(y, n)}`;
}

export function monthLabel(start, m) {
  if (m == null) return 'not reached';
  return addMonths(start, m);
}

// Known issue 49 (OPEN-QUESTIONS 285, both, 2026-12-09): the month the last building reaches full load (ttp.lastFullM),
// or why there is none. ttp.fullLoadM is a different month: the supply ready for the full design load. fmt: a month
// formatter (start, m) → text, monthLabel ("2032-08") by default.
export function lastFullText(o, start, fmt = monthLabel) {
  const T = (o && o.ttp) || {};
  if (T.lastFullM != null) return fmt(start, T.lastFullM);
  const en = o && o.sizing && o.sizing.energise;
  if (en && en.powered < en.buildings) return `not reached (${en.buildings - en.powered} of ${en.buildings} buildings not built)`;
  return 'not reached';
}

export function pct(x, n = 0) {
  if (x == null || !Number.isFinite(x)) return '—';
  return `${(x * 100).toFixed(n)} %`;
}

// Euro amounts inside engine texts (flags, run notes) in the display currency (known issue 47). The engine writes
// its texts in euro; when results are shown in another currency, each "€12.3 m", "€26.35/MWh" or "€1,200" gets the
// display figure first and keeps the euro figure in brackets: "£10.3 m (€12.3 m)". Tariffs quoted after the number
// ("8.77 €/kVA") are published figures and stay as written. In euro the text is returned unchanged.
const EURO_AMOUNT = /\u20AC(\d[\d,]*(?:\.\d+)?)(\s?(?:bn|m|k)\b)?((?:\/[A-Za-z]+)+)?/g;
export function inDisplayCurrency(text) {
  if (DISPLAY.code === 'EUR' || text == null) return text;
  return String(text).replace(EURO_AMOUNT, (all, num, unit = '', per = '') => {
    const x = Number(num.replace(/,/g, ''));
    if (!Number.isFinite(x)) return all;
    const y = x * DISPLAY.rate;
    const shown = Math.abs(y) >= 1000 && !unit ? Math.round(y).toLocaleString('en-GB') : sig(y, 3);
    return x === 0 ? `${DISPLAY.symbol}0${unit}${per}` : `${DISPLAY.symbol}${shown}${unit}${per} (${all})`;
  });
}
