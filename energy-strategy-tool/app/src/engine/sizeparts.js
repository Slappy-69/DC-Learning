// The sizes an option carries in its choice vector (work package 44, the sizing search; owner's option B,
// OPEN-QUESTIONS 2, decisions A to E of 2026-12-08). No imports, so the sizing, the generator and the labels can all read it.
//
// The menu sizes a battery as "h hours at p % of the design facility load" (C12, for example 2h25) and a PPA as a
// coverage in per cent (C14). The search writes other values of the same form (C12 = 3h35, C14 = 65), so every module
// that reads C12 and C14 reads a searched size the same way. Solar and wind have no size on the menu (the roof, the ground
// area and the land set them); the search writes their share in one more field, SZ ("pv=60,wt=50": 60 % of the solar
// the menu would fit, 50 % of the turbines). SZ is absent at 100 % / 100 %, so menu options keep their keys and ids.

const FIXED_BESS = /^([1-9])h(\d{1,3})$/;

// A battery of fixed size (h hours at pct % of the design facility load), or null (none, shortfall, trigger, n/a).
export function bessOf(c12) {
  const m = FIXED_BESS.exec(typeof c12 === 'string' ? c12 : '');
  if (!m) return null;
  const pct = Number(m[2]);
  return pct > 0 && pct <= 100 ? { h: Number(m[1]), pct } : null;
}

// The menu's own battery sizes (defaults.js CHOICES C12) and PPA coverages (C14): a size off this list was found by the
// sizing search.
export const MENU_BESS = ['1h25', '1h50', '2h25', '2h50', '4h25', '4h50'];
export const MENU_PPA = ['25', '50', '75', '80', '100'];

// Solar and wind shares (per cent of what the menu would fit), 100 when absent.
export function sharesOf(v) {
  const out = { pv: 100, wt: 100 };
  const s = v && typeof v.SZ === 'string' ? v.SZ : '';
  if (!s) return out;
  for (const part of s.split(',')) {
    const [k, x] = part.split('=');
    const n = Number(x);
    if ((k === 'pv' || k === 'wt') && Number.isFinite(n)) out[k] = Math.max(1, Math.min(100, Math.round(n)));
  }
  return out;
}

// The SZ string of the shares ('' at 100 % and 100 %).
export function sharesString({ pv = 100, wt = 100 } = {}) {
  const parts = [];
  if (pv !== 100) parts.push(`pv=${pv}`);
  if (wt !== 100) parts.push(`wt=${wt}`);
  return parts.join(',');
}

// Label of a battery or PPA value that is not on the menu (the menu's own labels come from defaults.js).
export function offMenuLabel(id, value) {
  if (id === 'C12') { const b = bessOf(value); return b ? `${b.h} h at ${b.pct} %` : null; }
  if (id === 'C14' && /^\d{1,3}$/.test(String(value)) && Number(value) > 0 && Number(value) <= 100) return `${Number(value)} %`;
  return null;
}
