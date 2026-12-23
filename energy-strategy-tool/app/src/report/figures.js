// The figures of the PDF report. Each draws on the document inside the box it is given (x0, y0 = the lower left corner,
// w, h). The colours are those of the tool's screens (work package 40, item 12). Pure: no browser APIs.

import { INK, MUTED, ACCENT, FLAG, LINE, ORANGE, PALE, TECH_RGB, STATUS_RGB, paleOf, textWidth, wrap, toWinAnsi } from './pdf.js';
import { strategyName, monthName } from './words.js';
import { BUILD_UP, costBuildUp } from './facts.js';
import { plantSource } from '../engine/inspect.js';
import { addMonths } from '../engine/dates.js';
import { monthOf } from '../engine/context.js';
import { sig, money, perMWh, displayCurrency } from '../format.js';

// Nice axis ticks between lo and hi (about n of them).
function ticks(lo, hi, n = 5) {
  const span = hi - lo || Math.abs(hi) || 1;
  const raw = span / n, mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((k) => k >= raw) || raw;
  const out = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-9; v += step) out.push(Math.abs(v) < step * 1e-9 ? 0 : v);
  return { step, values: out };
}
// The last line that fits, cut short with an ellipsis (\x85 in WinAnsi).
const cutShort = (l) => `${l.replace(/\s*\S{0,2}$/, '')}\x85`;
// Horizontal grid lines at the ticks, from x over width w, with their values to the left.
function yGrid(doc, values, Y, x, w, { color, size }) {
  for (const v of values) {
    doc.line(x, Y(v), x + w, Y(v), { color, lw: 0.4 });
    doc.labelRight(x - 4, Y(v) - 2.4, sig(v, 3), size, 'F1', MUTED);
  }
}
// Month m of the analysis as a calendar month (0 = January) and as its year; p = the start as [year, month].
const calendarMonth = (p, m) => ((p[1] - 1 + m) % 12 + 12) % 12;
const yearText = (p, m) => String(p[0] + Math.floor((p[1] - 1 + m) / 12));

// Figure 1: IT handed over, facility load at design and grid import by month, with the gap shaded.
export function drawGap(doc, gs, start, x0, y0, w, h, g = null) {
  const { m0, m1, handed, design, grid } = gs;
  const L = 38, B = 30, T = 14, R = 8;
  const pw = w - L - R, ph = h - B - T;
  let ymax = 0;
  for (let m = m0; m <= m1; m++) ymax = Math.max(ymax, design[m] || 0, grid[m] || 0, handed[m] || 0);
  const tk = ticks(0, ymax * 1.08 || 1, 5);
  const yTop = tk.values[tk.values.length - 1] >= ymax ? tk.values[tk.values.length - 1] : ymax * 1.08;
  const X = (m) => x0 + L + ((m - m0) / (m1 + 1 - m0)) * pw;
  const Y = (v) => y0 + B + (v / yTop) * ph;
  yGrid(doc, tk.values, Y, x0 + L, pw, { color: [0.91, 0.905, 0.89], size: 6.8 });
  doc.label(x0 + L - 18, y0 + h - 8, 'MW', 6.8, 'F1', MUTED);
  // x labels: January of each year (every six months on a short window).
  const span = m1 + 1 - m0;
  const every = span <= 42 ? 6 : 12;
  const p = String(start).split('-').map(Number);
  for (let m = m0; m <= m1 + 1; m++) {
    const mm = calendarMonth(p, m);
    if (mm % every !== 0) continue;
    doc.line(X(m), y0 + B, X(m), y0 + B - 3, { color: MUTED, lw: 0.5 });
    doc.labelCentre(X(m), y0 + B - 11, monthName(addMonths(start, m)), 6.8, 'F1', MUTED);
  }
  doc.line(x0 + L, y0 + B, x0 + L + pw, y0 + B, { color: MUTED, lw: 0.6 });
  // Gap: where the design load is above the grid import.
  for (let m = m0; m <= m1; m++) {
    const d = design[m] || 0, gr = grid[m] || 0;
    if (d > gr + 1e-6) doc.rect(X(m), Y(gr), X(m + 1) - X(m), Y(d) - Y(gr), { fill: paleOf(STATUS_RGB.bad, 0.22) });
  }
  // Work package 40 (item 12): as on the screens, the grid blue, the design load the black line, the gap shaded red; the
  // IT handed over is a grey dashed line.
  const step = (arr) => { const pts = []; for (let m = m0; m <= m1; m++) { const v = arr[m] || 0; pts.push([X(m), Y(v)], [X(m + 1), Y(v)]); } return pts; };
  doc.path(step(grid), { stroke: TECH_RGB.grid, lw: 1.4 });
  doc.path(step(handed), { stroke: MUTED, lw: 0.9, dash: [3, 2] });
  doc.path(step(design), { stroke: INK, lw: 1.4 });
  // Call-outs: the bridging gap and a permanent shortfall.
  const callout = (m, v, text) => {
    const px = X(m), py = Y(v);
    const tw = textWidth(toWinAnsi(text), 6.8, 'F2');
    const tx = Math.min(Math.max(x0 + L + 4, px - tw / 2), x0 + L + pw - tw - 4), ty = Math.min(py + 26, y0 + h - T - 4);
    doc.line(px, py + 2, px, ty - 3, { color: INK, lw: 0.5 });
    doc.rect(tx - 3, ty - 3.5, tw + 6, 11, { fill: [1, 1, 1] });
    doc.label(tx, ty, text, 6.8, 'F2', INK);
  };
  if (g && g.temporary && g.temporary.months > 0 && g.temporary.peakMonth >= m0 && g.temporary.peakMonth <= m1) callout(g.temporary.peakMonth + 0.5, design[g.temporary.peakMonth] || 0, `${g.temporary.months}-month gap: up to ${sig(g.temporary.peakMW, 3)} MW at design`);
  if (g && g.permanent && g.permanent.months > 0) {
    const pmM = Math.min(m1, Math.max(m0, g.permanent.peakMonth));
    callout(pmM - (m1 - m0) * 0.12, design[Math.max(m0, Math.min(m1, Math.round(pmM - (m1 - m0) * 0.12)))] || 0, `Permanent shortfall: up to ${sig(g.permanent.peakMW, 3)} MW`);
  }
  // Legend, lower right.
  const lx = x0 + L + pw - 190, ly = y0 + B + 10;
  doc.rect(lx - 6, ly - 6, 192, 42, { fill: [1, 1, 1], stroke: [0.88, 0.87, 0.84], lw: 0.4 });
  [[INK, null, 'Facility load at design (IT in use × maximum PUE)'], [MUTED, [3, 2], 'IT handed over (programme)'], [TECH_RGB.grid, null, 'Grid import available']].forEach(([c, dash, t], i) => {
    const yy = ly + 26 - i * 11;
    doc.line(lx, yy + 2, lx + 16, yy + 2, { color: c, lw: 1.3, dash });
    doc.label(lx + 21, yy, t, 6.6, 'F1', INK);
  });
}

// Figure 2: present value of net cost of each strategy against the reference, as horizontal bars.
export function drawAlternatives(doc, alts, ref, lead, x0, y0, w, h) {
  const L = 205, R = 52, T = 6, B = 26;
  const d = alts.map((o) => o.eco.npvCost - ref.eco.npvCost);
  let lo = Math.min(0, ...d), hi = Math.max(0, ...d);
  if (hi - lo < 1) { hi = 1; lo = -1; }
  const pad = (hi - lo) * 0.04;
  lo -= lo < 0 ? pad : 0; hi += pad;
  const G = 8, pw = w - L - R - G;
  const X = (v) => x0 + L + G + ((v - lo) / (hi - lo)) * pw;
  const rowH = (h - B - T) / alts.length;
  const tk = ticks(lo, hi, 5);
  for (const v of tk.values) {
    if (v < lo - 1e-9 || v > hi + 1e-9) continue;
    doc.line(X(v), y0 + B, X(v), y0 + h - T, { color: [0.91, 0.905, 0.89], lw: 0.4 });
    doc.labelCentre(X(v), y0 + B - 10, v < 0 ? `−${money(-v, 2)}` : money(v, 2), 6.6, 'F1', MUTED);
  }
  doc.line(X(0), y0 + B, X(0), y0 + h - T, { color: INK, lw: 0.7 });
  alts.forEach((o, i) => {
    const yc = y0 + h - T - (i + 0.5) * rowH;
    const lab = wrap(`#${o.rank} ${strategyName(o, alts)}`, L - 10, 6.8, o === lead ? 'F2' : 'F1');
    const ls = lab.length > 2 ? [lab[0], cutShort(lab[1])] : lab;
    ls.forEach((l, j) => doc.text(x0 + L - 8 - textWidth(l, 6.8, o === lead ? 'F2' : 'F1'), yc + (ls.length === 1 ? -2.4 : 1.6 - j * 8), l, 6.8, o === lead ? 'F2' : 'F1', INK));
    const bh = Math.min(12, rowH * 0.62);
    const a = X(Math.min(0, d[i])), b = X(Math.max(0, d[i]));
    doc.rect(a, yc - bh / 2, Math.max(0.8, b - a), bh, { fill: o === lead ? ACCENT : PALE });
    const txt = o === ref ? 'reference' : `${d[i] >= 0 ? '+' : '−'}${money(Math.abs(d[i]), 3)}`;
    doc.label(b + 4, yc - 2.4, txt, 6.8, 'F1', INK);
  });
  doc.labelCentre(x0 + L + G + pw / 2, y0 + 2, 'Present value of net cost against the reference (more cost to the right)', 6.8, 'F1', MUTED);
}

// Figure 3: the tornado of the leader.
export function drawTornado(doc, srows, m, tor, fmt, x0, y0, w, h) {
  const vals = [m.get(tor.base), ...srows.flatMap((r) => [m.get(r.low), m.get(r.high)])].filter(Number.isFinite);
  const L = 170, R = 10, B = 18;
  let lo = Math.min(...vals), hi = Math.max(...vals);
  const pad = (hi - lo) * 0.08 || Math.abs(lo) * 0.01 || 1;
  lo -= pad; hi += pad;
  const X = (v) => x0 + L + ((Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : hi)) - lo) / (hi - lo)) * (w - L - R);
  const bx = X(m.get(tor.base));
  srows.forEach((r, i) => {
    const yy = y0 + h - 14 - i * 18;
    const lab = wrap(r.label, L - 8, 7.3, 'F1');
    doc.text(x0, yy, lab.length > 1 ? cutShort(lab[0]) : lab[0], 7.3, 'F1', INK);
    const xl = X(m.get(r.low)), xh = X(m.get(r.high));
    doc.rect(Math.min(bx, xl), yy - 3, Math.max(0.8, Math.abs(xl - bx)), 10, { fill: PALE });
    doc.rect(Math.min(bx, xh), yy - 3, Math.max(0.8, Math.abs(xh - bx)), 10, { fill: ACCENT });
  });
  doc.line(bx, y0 + B - 4, bx, y0 + h, { color: INK, lw: 0.6, dash: [2, 2] });
  doc.label(x0 + L, y0 + 2, `Axis ${fmt(lo)} to ${fmt(hi)}.`, 6.8, 'F1', MUTED);
}

// Cost against carbon for every option, the top five numbered.
export function drawScatter(doc, run, tc) {
  const pts = run.options.filter((o) => Number.isFinite(o.eco.lcoe) && Number.isFinite(o.carbon.locationG));
  if (!pts.length) return;
  doc.figure(260, (x0, y0, w, h) => {
    const L = 46, B = 28, T = 24, R = 10;
    const xs = pts.map((o) => o.carbon.locationG), ys = pts.map((o) => o.eco.lcoe);
    let xl = Math.min(...xs), xh = Math.max(...xs), yl = Math.min(...ys), yh = Math.max(...ys);
    const px = (xh - xl) * 0.05 || 1, py = (yh - yl) * 0.05 || 1;
    xl -= px; xh += px; yl -= py; yh += py;
    const X = (v) => x0 + L + ((v - xl) / (xh - xl)) * (w - L - R);
    const Y = (v) => y0 + B + ((v - yl) / (yh - yl)) * (h - B - T);
    doc.rect(x0 + L, y0 + B, w - L - R, h - B - T, { stroke: LINE });
    for (let i = 0; i <= 4; i++) {
      const vx = xl + ((xh - xl) * i) / 4, vy = yl + ((yh - yl) * i) / 4;
      doc.label(X(vx) - 8, y0 + B - 11, sig(vx, 3), 7, false, MUTED);
      doc.label(x0 + 4, Y(vy) - 2, sig(vy * displayCurrency().rate, 3), 7, false, MUTED);
      doc.line(X(vx), y0 + B, X(vx), y0 + h - T, { color: [0.92, 0.91, 0.89], lw: 0.4 });
      doc.line(x0 + L, Y(vy), x0 + w - R, Y(vy), { color: [0.92, 0.91, 0.89], lw: 0.4 });
    }
    doc.label(x0 + L, y0 + 2, 'Carbon, location-based (gCO2e/kWh)', 7.5, false, INK);
    doc.label(x0 + 4, y0 + h - 8, `LCOE (${displayCurrency().code}/MWh)`, 7.5, false, INK);
    for (const o of pts) {
      const ad = o.adequacy && o.adequacy.status === 'Adequate';
      doc.circle(X(o.carbon.locationG), Y(o.eco.lcoe), 1.6, ad ? { fill: [0.55, 0.62, 0.7] } : { stroke: [0.65, 0.65, 0.65], lw: 0.4 });
    }
    for (const c of tc.cards) {
      const o = c.o;
      if (!Number.isFinite(o.eco.lcoe) || !Number.isFinite(o.carbon.locationG)) continue;
      doc.circle(X(o.carbon.locationG), Y(o.eco.lcoe), 4, { fill: ACCENT, stroke: [1, 1, 1], lw: 0.8 });
      doc.label(X(o.carbon.locationG) + 6, Y(o.eco.lcoe) + 2, `#${o.rank}`, 8, true, ACCENT);
    }
  });
}

export function drawPhasing(doc, PH, start, x0, y0, w, h) {
  const { tl, blocks, lo, hi, tight } = PH;
  const L = 38, R = 8, T = 12, B = 44;
  const pw = w - L - R, ph = h - B - T;
  let ymax = 0;
  for (let m = lo; m < hi; m++) ymax = Math.max(ymax, tl.design[m] || 0, blocks.reduce((a, b) => a + (b.values[m] || 0), 0));
  const tk = ticks(0, ymax * 1.06 || 1, 5);
  const yTop = Math.max(tk.values[tk.values.length - 1], ymax * 1.06);
  const X = (m) => x0 + L + ((m - lo) / (hi - lo)) * pw;
  const Y = (v) => y0 + B + (Math.min(v, yTop) / yTop) * ph;
  yGrid(doc, tk.values, Y, x0 + L, pw, { color: [0.91, 0.905, 0.89], size: 6.8 });
  doc.label(x0 + L - 18, y0 + h - 8, 'MW', 6.8, 'F1', MUTED);
  // Stacked blocks: the part in use (up to the design load) in full colour, the spare part pale; a gap in red.
  for (let m = lo; m < hi; m++) {
    let base = 0;
    const d = tl.design[m] || 0;
    for (const b of blocks) {
      const v = b.values[m] || 0;
      if (!(v > 1e-9)) continue;
      const used = Math.max(0, Math.min(v, d - base));
      if (used > 1e-9) doc.rect(X(m), Y(base), X(m + 1) - X(m) + 0.15, Y(base + used) - Y(base), { fill: b.color });
      if (v - used > 1e-9) doc.rect(X(m), Y(base + used), X(m + 1) - X(m) + 0.15, Y(base + v) - Y(base + used), { fill: paleOf(b.color) });
      base += v;
    }
    if (d > base + 1e-6) doc.rect(X(m), Y(base), X(m + 1) - X(m) + 0.15, Y(d) - Y(base), { fill: STATUS_RGB.bad });
  }
  // The design load as a black step line.
  const pts = [];
  for (let m = lo; m < hi; m++) { const v = tl.design[m] || 0; pts.push([X(m), Y(v)], [X(m + 1), Y(v)]); }
  doc.path(pts, { stroke: INK, lw: 1.3 });
  // Years along the bottom.
  const p = String(start).split('-').map(Number);
  for (let m = lo; m <= hi; m++) {
    if (calendarMonth(p, m) !== 0) continue;
    doc.line(X(m), y0 + B, X(m), y0 + B - 3, { color: MUTED, lw: 0.5 });
    doc.labelCentre(X(m), y0 + B - 11, yearText(p, m), 6.8, 'F1', MUTED);
  }
  doc.line(x0 + L, y0 + B, x0 + L + pw, y0 + B, { color: MUTED, lw: 0.6 });
  // The tightest month (or the largest gap), called out as on the Dispatch tab.
  if (tight && tight.m >= lo && tight.m < hi) {
    const px = X(tight.m + 0.5), py = Y(tl.design[tight.m] || 0);
    const t1 = tight.spare >= 0 ? `Tightest month: ${monthName(addMonths(start, tight.m))}` : `Largest gap: ${monthName(addMonths(start, tight.m))}`;
    const t2 = tight.spare >= 0 ? `${sig(tight.spare, 3)} MW spare` : `${sig(-tight.spare, 3)} MW short`;
    const tw = Math.max(textWidth(toWinAnsi(t1), 6.8, 'F2'), textWidth(toWinAnsi(t2), 6.6, 'F1'));
    const tx = Math.min(Math.max(x0 + L + 4, px - tw / 2), x0 + L + pw - tw - 6), ty = Math.min(py + 30, y0 + h - T - 14);
    doc.line(px, py + 2, px, ty - 3, { color: INK, lw: 0.5 });
    doc.circle(px, py, 1.6, { fill: INK });
    doc.rect(tx - 3, ty - 3.5, tw + 6, 20, { fill: [1, 1, 1], stroke: [0.8, 0.8, 0.8], lw: 0.4 });
    doc.label(tx, ty + 8, t1, 6.8, 'F2', INK);
    doc.label(tx, ty - 0.5, t2, 6.6, 'F1', tight.spare >= 0 ? STATUS_RGB.ok : STATUS_RGB.bad);
  }
  // Key under the chart.
  let lx = x0 + L, ly = y0 + 4;
  const keyItem = (draw, text) => {
    const iw = textWidth(toWinAnsi(text), 6.4, 'F1') + 26;
    if (lx + iw > x0 + w - R && lx > x0 + L) { lx = x0 + L; ly -= 9; }
    draw(lx, ly); doc.label(lx + 12, ly, text, 6.4, 'F1', INK); lx += iw;
  };
  ly = y0 + 13;
  for (const b of blocks) keyItem((x, y) => doc.rect(x, y - 0.5, 8, 6, { fill: b.color }), b.name);
  keyItem((x, y) => doc.line(x, y + 2.5, x + 9, y + 2.5, { color: INK, lw: 1.3 }), 'Design load');
  keyItem((x, y) => doc.rect(x, y - 0.5, 8, 6, { fill: paleOf(TECH_RGB.grid) }), 'pale = spare');
  if (PH.anyGap) keyItem((x, y) => doc.rect(x, y - 0.5, 8, 6, { fill: STATUS_RGB.bad }), 'power gap');
}

// Rows of the programme timeline: the handovers, the grid, then each strategy with its plant (from the permit outlook).
export function timelineRows(alts, lead, Wref, waits = false) {
  const rows = [{ kind: 'handovers', h: 22 }, { kind: 'grid', h: 20 }];
  const pick = alts.filter((o) => o !== Wref).slice(0, 5);
  if (Wref) pick.push(Wref);
  for (const o of pick) {
    const pl = ((o.sizing && o.sizing.permitOutlook) || []).filter((p) => ['bridge', 'prime', 'backup'].includes(p.role));
    // Hired sets have no consent programme of their own in the permit outlook: from their delivery to the end of the hire.
    const h = o.sizing && o.sizing.hire;
    if (h) pl.unshift({ role: 'hire', tech: h.tech, readyMonth: h.availMonth, neededMonth: Math.max(h.availMonth, Math.min(...(o.sizing.energise ? o.sizing.energise.starts.filter((m) => m != null) : [h.availMonth]))), endMonth: h.endMonth });
    // After a hire the campus's own engines are needed from the month the hire ends.
    if (h) for (let k = 1; k < pl.length; k++) if (pl[k].role === 'bridge') pl[k] = { ...pl[k], neededMonth: h.endMonth };
    rows.push({ kind: 'option', o, lead: o === lead, wait: o === Wref, waits, plants: pl, h: Math.max(17, 7 + pl.length * 6) });
  }
  return rows;
}
export function drawTimeline(doc, rows, gs, I, start, x0, y0, w, h) {
  const L = 170, R = 8, T = 6, B = 24;
  const m0 = 0, m1 = gs.m1;
  const pw = w - L - R;
  const X = (m) => x0 + L + ((Math.max(m0, Math.min(m1 + 1, m)) - m0) / (m1 + 1 - m0)) * pw;
  // Years.
  const p = String(start).split('-').map(Number);
  for (let m = m0; m <= m1 + 1; m++) {
    if (calendarMonth(p, m) !== 0) continue;
    doc.line(X(m), y0 + B, X(m), y0 + h - T, { color: [0.92, 0.915, 0.9], lw: 0.4 });
    doc.labelCentre(X(m), y0 + B - 10, yearText(p, m), 6.6, 'F1', MUTED);
  }
  let y = y0 + h - T;
  const ROLE = { bridge: ORANGE, prime: ACCENT, backup: [0.5, 0.5, 0.52] };
  for (const r of rows) {
    const yc = y - r.h / 2;
    if (r.kind === 'handovers') {
      doc.label(x0, yc - 2.4, 'IT handovers (programme)', 7, 'F2', INK);
      let lastLabel = -Infinity;
      for (const ph of I.load.phases) {
        const m = monthOf(I, ph.date), px = X(m + 0.5);
        doc.path([[px, yc + 4], [px + 3.5, yc], [px, yc - 4], [px - 3.5, yc]], { fill: INK });
        // Close handovers: the MW of the first of them only, so the figures never run into each other.
        if (px - lastLabel >= 26) { doc.labelCentre(px, yc + 6, `${sig(Number(ph.itMW), 3)} MW`, 5.8, 'F1', MUTED); lastLabel = px; }
      }
    } else if (r.kind === 'grid') {
      doc.label(x0, yc - 2.4, `Grid import (${sig(I.grid.nowMW, 3)} MW now, ${sig(I.grid.fullMW, 3)} MW full)`, 7, 'F2', INK);
      const full = Math.max(...gs.grid.slice(0, m1 + 1));
      for (let m = m0; m <= m1; m++) {
        const share = full > 0 ? (gs.grid[m] || 0) / full : 0;
        doc.rect(X(m), yc - 3.5, X(m + 1) - X(m) + 0.2, 7, { fill: share >= 1 - 1e-9 ? [0.25, 0.28, 0.33] : share > 0 ? [0.78, 0.8, 0.84] : [0.95, 0.95, 0.95] });
      }
    } else {
      const o = r.o;
      const lab = wrap(`#${o.rank} ${strategyName(o)}${r.wait ? (r.waits ? ' (waits for the grid)' : ' (no bridge)') : ''}`, L - 8, 6.6, r.lead ? 'F2' : 'F1');
      lab.slice(0, 2).forEach((l, j) => doc.text(x0, yc + (lab.length > 1 ? 1.5 - j * 7.5 : -2.4), j === 1 && lab.length > 2 ? cutShort(l) : l, 6.6, r.lead ? 'F2' : 'F1', INK));
      r.plants.forEach((q, j) => {
        const yy = yc + (r.plants.length - 1) * 3 - j * 6;
        // Work package 40 (item 12): each plant in its technology's colour, as on the screens (bridging plant pale,
        // permanent plant full colour); backup grey.
        const tc = TECH_RGB[plantSource(q.tech)];
        const c = q.role === 'backup' ? TECH_RGB.diesel : tc ? (q.role === 'bridge' || q.role === 'hire' ? paleOf(tc, 0.55) : tc) : ROLE[q.role] || MUTED;
        doc.line(X(m0), yy, X(q.readyMonth), yy, { color: [0.7, 0.7, 0.72], lw: 0.6 });
        doc.rect(X(q.readyMonth), yy - 2, Math.max(0.8, X(q.endMonth != null ? Math.min(q.endMonth, m1 + 1) : m1 + 1) - X(q.readyMonth)), 4, { fill: c });
        const nx = X(q.neededMonth);
        doc.line(nx, yy - 3.5, nx, yy + 3.5, { color: q.readyMonth > q.neededMonth ? FLAG : INK, lw: 1 });
      });
      if (Number.isFinite(o.ttp.lastFullM) && o.ttp.lastFullM <= gs.m1) doc.circle(X(o.ttp.lastFullM + 0.5), yc, 2.6, { fill: r.lead ? ACCENT : [1, 1, 1], stroke: INK, lw: 0.6 });
    }
    doc.line(x0, y - r.h, x0 + w - R, y - r.h, { color: [0.93, 0.925, 0.91], lw: 0.3 });
    y -= r.h;
  }
}

export function drawBuildUp(doc, opts, lead, ref, x0, y0, w, h) {
  const L = 150, R = 50, T = 4, B = 40;
  const bus = opts.map((o) => costBuildUp(o));
  const neg = Math.min(0, ...bus.map((b) => b.parts.revenue));
  const hi = Math.max(...bus.map((b) => b.total - b.parts.revenue));
  const pw = w - L - R;
  const X = (v) => x0 + L + ((v - neg) / (hi - neg || 1)) * pw;
  const tk = ticks(neg, hi, 5);
  for (const v of tk.values) { doc.line(X(v), y0 + B, X(v), y0 + h - T, { color: [0.92, 0.915, 0.9], lw: 0.4 }); doc.labelCentre(X(v), y0 + B - 10, perMWh(v, 3), 6.3, 'F1', MUTED); }
  const rowH = (h - B - T) / opts.length;
  opts.forEach((o, i) => {
    const yc = y0 + h - T - (i + 0.5) * rowH, b = bus[i];
    const lab = wrap(`#${o.rank} ${strategyName(o, opts)}${ref && o === ref.o ? ` (${ref.tag})` : ''}`, L - 10, 6.8, o === lead ? 'F2' : 'F1');
    lab.slice(0, 2).forEach((l0, j) => { const l = j === 1 && lab.length > 2 ? cutShort(l0) : l0; doc.text(x0 + L - 8 - textWidth(l, 6.8, o === lead ? 'F2' : 'F1'), yc + (lab.length > 1 ? 1.5 - j * 8 : -2.4), l, 6.8, o === lead ? 'F2' : 'F1', INK); });
    let at = 0;
    for (const [k, , c] of BUILD_UP) {
      const v = b.parts[k];
      if (k === 'revenue' || !(v > 0)) continue;
      doc.rect(X(at), yc - 7, Math.max(0.4, X(at + v) - X(at)), 14, { fill: c });
      if (X(at + v) - X(at) > 26) doc.labelCentre((X(at) + X(at + v)) / 2, yc - 2.4, sig(v * displayCurrency().rate, 2), 6.2, 'F1', k === 'capex' || k === 'grid' ? [1, 1, 1] : INK);
      at += v;
    }
    if (b.parts.revenue < 0) doc.rect(X(b.parts.revenue), yc - 7, X(0) - X(b.parts.revenue), 14, { fill: BUILD_UP[BUILD_UP.length - 1][2] });
    doc.label(X(at) + 4, yc - 2.4, perMWh(b.total, 3), 6.8, 'F2', INK);
  });
  // Legend.
  let lx = x0 + L, ly = y0 + 6;
  for (const [k, name, c] of BUILD_UP) {
    if (!bus.some((b) => Math.abs(b.parts[k]) > 1e-9)) continue;
    const tw = textWidth(toWinAnsi(name), 6.4, 'F1') + 18;
    if (lx + tw > x0 + w) { lx = x0 + L; ly -= 9; }
    doc.rect(lx, ly - 0.5, 8, 6, { fill: c });
    doc.label(lx + 11, ly, name, 6.4, 'F1', INK);
    lx += tw + 6;
  }
}

// Energy supplied by source in each modelled year with load (GWh).
// The screens' technology colours (work package 40, item 12): grid blue, PPA green, solar yellow, on-site plant in the gas
// colour (orange), battery teal; red only for energy not served.
const MIX = [['grid', 'Grid', TECH_RGB.grid], ['ppa', 'PPA', TECH_RGB.ppa], ['re', 'On-site solar and wind', TECH_RGB.solar], ['plant', 'On-site plant', TECH_RGB.gas], ['battery', 'Battery', TECH_RGB.bess], ['unmet', 'Not served', STATUS_RGB.bad]];
export function drawMix(doc, ys, start, x0, y0, w, h) {
  const L = 40, R = 8, T = 16, B = 34;
  const vals = ys.map(({ y }) => ({ grid: y.gridMWh || 0, ppa: y.ppaDeliveredMWh || 0, re: y.reUsedMWh || 0, plant: (y.plants || []).reduce((a, q) => a + (q.mwh || 0), 0), battery: y.bessDischargeMWh || 0, unmet: y.unmetMWh || 0 }));
  const top = Math.max(...vals.map((v) => Object.values(v).reduce((a, x) => a + x, 0))) / 1000;
  const tk = ticks(0, top * 1.05, 5);
  const yTop = Math.ceil((top * 1.05) / tk.step) * tk.step;
  if (tk.values[tk.values.length - 1] < yTop - 1e-9) tk.values.push(yTop);
  const pw = w - L - R, ph = h - B - T;
  const Y = (v) => y0 + B + (v / yTop) * ph;
  yGrid(doc, tk.values, Y, x0 + L, pw, { color: [0.92, 0.915, 0.9], size: 6.6 });
  doc.label(x0, y0 + h - 6, 'GWh', 6.6, 'F1', MUTED);
  const bw = Math.min(46, (pw / vals.length) * 0.62);
  vals.forEach((v, i) => {
    const cx = x0 + L + (i + 0.5) * (pw / vals.length);
    let at = 0;
    for (const [k, , c] of MIX) { const g = v[k] / 1000; if (!(g > 0)) continue; doc.rect(cx - bw / 2, Y(at), bw, Y(at + g) - Y(at), { fill: c }); at += g; }
    doc.labelCentre(cx, Y(at) + 3, sig(at, 3), 6.3, 'F1', INK);
    doc.labelCentre(cx, y0 + B - 10, `Year ${ys[i].k + 1}`, 6.6, 'F1', MUTED);
    doc.labelCentre(cx, y0 + B - 18, monthName(addMonths(start, 12 * ys[i].k)), 5.8, 'F1', MUTED);
  });
  const ly = y0 + 2;
  let lx = x0 + L;
  for (const [k, name, c] of MIX) {
    if (!vals.some((v) => v[k] > 0)) continue;
    doc.rect(lx, ly - 0.5, 8, 6, { fill: c });
    doc.label(lx + 11, ly, name, 6.4, 'F1', INK);
    lx += textWidth(toWinAnsi(name), 6.4, 'F1') + 24;
  }
}

export function drawCarbon(doc, series, lead, start, x0, y0, w, h) {
  const L = 40, R = 120, T = 16, B = 26;
  const all = series.flatMap((s) => s.pts);
  const k0 = Math.min(...all.map((p) => p.k)), k1 = Math.max(...all.map((p) => p.k));
  const gmax = Math.max(...all.map((p) => p.g)) * 1.08 || 1;
  const tk = ticks(0, gmax, 5);
  const yTop = Math.ceil(gmax / tk.step) * tk.step;
  if (tk.values[tk.values.length - 1] < yTop - 1e-9) tk.values.push(yTop);
  const pw = w - L - R, ph = h - B - T;
  const X = (k) => x0 + L + ((k - k0) / Math.max(1, k1 - k0)) * pw;
  const Y = (v) => y0 + B + (v / yTop) * ph;
  yGrid(doc, tk.values, Y, x0 + L, pw, { color: [0.92, 0.915, 0.9], size: 6.6 });
  doc.label(x0, y0 + h - 6, 'gCO2e/kWh', 6.6, 'F1', MUTED);
  const p = String(start).split('-').map(Number);
  for (let k = k0; k <= k1; k++) if ((k - k0) % Math.max(1, Math.round((k1 - k0) / 8)) === 0) doc.labelCentre(X(k), y0 + B - 10, String(p[0] + k), 6.6, 'F1', MUTED);
  const COL = [ACCENT, [0.55, 0.55, 0.57], ORANGE];
  series.forEach((s, i) => doc.path(s.pts.map((q) => [X(q.k), Y(q.g)]), { stroke: COL[i % 3], lw: s.o === lead ? 1.6 : 1, dash: i === 2 ? [3, 2] : null }));
  // End labels, two lines each, pushed apart so they do not overlap.
  const labs = series.map((s, i) => ({ s, i, y: Y(s.pts[s.pts.length - 1].g), x: X(s.pts[s.pts.length - 1].k) })).sort((a, b) => b.y - a.y);
  for (let j = 1; j < labs.length; j++) if (labs[j - 1].y - labs[j].y < 17) labs[j].y = labs[j - 1].y - 17;
  for (const { s, i, y, x } of labs) {
    const l2 = wrap(`#${s.o.rank} ${strategyName(s.o)}`, R - 12, 6.2, s.o === lead ? 'F2' : 'F1');
    l2.slice(0, 2).forEach((l, j) => doc.text(x + 6, y - 2 + 3.5 - j * 7.2, j === 1 && l2.length > 2 ? cutShort(l) : l, 6.2, s.o === lead ? 'F2' : 'F1', COL[i % 3]));
  }
}
