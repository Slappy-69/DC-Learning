// Review script s2: WCAG contrast ratios for the design tokens in styles.css (light and dark), read from the file.
import { readFileSync } from 'node:fs';
const css = readFileSync('/home/claude/review-wt/energy-strategy-tool/app/src/styles.css', 'utf8');
const lum = (hex) => { const n = parseInt(hex.slice(1), 16); const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const grab = (block) => Object.fromEntries([...block.matchAll(/--([a-zA-Z0-9-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]));
const light = grab(css.slice(0, css.indexOf('@media (prefers-color-scheme: dark)')));
const darkBlock = css.slice(css.indexOf(':root[data-theme="dark"]'), css.indexOf('* { box-sizing'));
const dark = { ...light, ...grab(darkBlock) };
// the technology colours are declared at about line 369 (light) and 375/381 (dark)
const lines = css.split('\n');
const srcLight = grab(lines.slice(366, 372).join('\n')), srcDark = grab(lines.slice(379, 383).join('\n'));
Object.assign(light, srcLight); Object.assign(dark, srcDark);
const out = [];
for (const [mode, t] of [['light', light], ['dark', dark]]) {
  const p = (name, fg, bg, min) => { const r = cr(t[fg], t[bg]); out.push(`${mode.padEnd(5)} ${name.padEnd(34)} ${r.toFixed(2)}:1 ${r >= min ? 'ok' : 'BELOW ' + min}`); };
  for (const k of ['ok', 'warn', 'bad', 'info', 'unv']) p(`${k} text on ${k}-bg`, k, k + '-bg', 4.5);
  for (const k of ['ok', 'warn', 'bad']) p(`${k} text on surface`, k, 'surface', 4.5);
  for (const k of ['ok', 'warn', 'bad']) p(`${k} text on surface-2`, k, 'surface-2', 4.5);
  p('ink-3 on surface-2', 'ink-3', 'surface-2', 4.5);
  p('white-ish on grid blue (label on blue)', 'surface', 'src-grid', 4.5);
  p('ink on grid blue', 'ink', 'src-grid', 4.5);
  for (const s of ['src-grid', 'src-ppa', 'src-gas', 'src-solar', 'src-bess', 'src-fuelCell', 'src-diesel', 'src-nuclear', 'src-fuel']) p(`${s} vs surface (graphic, 3:1)`, s, 'surface', 3);
}
console.log(out.join('\n'));
