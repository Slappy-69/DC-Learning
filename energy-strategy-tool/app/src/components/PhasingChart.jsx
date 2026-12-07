import React, { useEffect, useMemo, useRef, useState } from 'react';
import { sig } from '../format.js';
import { useWidth, niceTicks, ChartSwatch } from './StackChart.jsx';

// Phasing chart, alternative A (visual rework, work package 37; OPEN-QUESTIONS 272;
// docs/visual-rework/shots/01-phasing-chart-A-stacked-supply.png). Drawing only: every number is the option's
// timeline from engine/inspect.js, the same numbers as the "Timeline as a table" under the chart.
//  - Supply blocks stacked from the bottom (grid connection first, then on-site plant, then battery bridging), in the
//    plain technology colours. The part of each block under the design load is in use (full colour); the part above
//    it is spare (pale). Names and MW sit on the blocks where they fit; the key underneath names every block.
//  - The design load is a step line. A power gap is a red block between the supply and the load, with a mark.
//  - The tightest month (least spare while there is load) is called out with its spare, worked out from the table's
//    own supply and load columns (tightestMonth below).
//  - Two lanes under the time axis: supply events (a block arriving, changing or leaving) and buildings (planned date,
//    start, the late start as an arrow, amber inside the latest acceptable start and red beyond it; a building that is
//    not built is a red mark).
// Keyboard: the chart is one focusable application; the arrow keys read each month aloud (live region) and on screen.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// "Aug 2029" for month m after the analysis start ("2027-03").
export function monthName(start, m) {
  const [y, mo] = String(start).split('-').map(Number);
  const t = y * 12 + (mo - 1) + Math.round(m);
  return `${MONTHS[((t % 12) + 12) % 12]} ${Math.floor(t / 12)}`;
}
export function yearOf(start, m) {
  const [y, mo] = String(start).split('-').map(Number);
  return Math.floor((y * 12 + (mo - 1) + Math.round(m)) / 12);
}

// The month with the least spare (supply − design load) among the months with load; negative spare is a gap.
export function tightestMonth(tl) {
  let best = null;
  for (let m = 0; m < tl.months; m++) {
    if (!(tl.design[m] > 1e-9)) continue;
    const s = tl.supply[m] - tl.design[m];
    if (!best || s < best.spare - 1e-9) best = { m, spare: s };
  }
  return best;
}

// The build period: from three months before the first building is planned (or first power, or the first change of
// supply or load) to a year after the last change. The whole study is the other view.
export function buildPeriod(tl, blocks, en = null, T = null) {
  const n = tl.months;
  const series = [tl.design, ...blocks.map((b) => b.values)];
  let first = n, last = 0;
  for (let m = 1; m < n; m++) {
    for (const s of series) if (Math.abs((s[m] || 0) - (s[m - 1] || 0)) > 1e-9) { if (m < first) first = m; if (m > last) last = m; }
  }
  for (let m = 0; m < n; m++) if (tl.design[m] > 1e-9) { first = Math.min(first, m); break; }
  if (en) {
    for (const p of en.planned || []) if (p != null) { first = Math.min(first, p); last = Math.max(last, p); }
    for (const s of en.starts || []) if (s != null) last = Math.max(last, s);
  }
  if (T && T.firstPowerM != null) first = Math.min(first, T.firstPowerM);
  if (first >= n) return [0, n];
  const lo = Math.max(0, first - 3);
  const hi = Math.min(n, Math.max(last + 13, lo + 24));
  return [lo, hi];
}

const f1 = (v) => (Math.round(v * 10) / 10).toString();
function bandPath(x, y, base, top, n) {
  let d = `M${f1(x(0))},${f1(y(top[0]))}H${f1(x(1))}`;
  for (let i = 1; i < n; i++) d += `V${f1(y(top[i]))}H${f1(x(i + 1))}`;
  for (let i = n - 1; i >= 0; i--) d += `V${f1(y(base[i]))}H${f1(x(i))}`;
  return `${d}Z`;
}
function stepLine(x, y, vals, n) {
  let d = `M${f1(x(0))},${f1(y(vals[0]))}H${f1(x(1))}`;
  for (let i = 1; i < n; i++) d += `V${f1(y(vals[i]))}H${f1(x(i + 1))}`;
  return d;
}
const CHAR = 6.4; // average width of a 12 px label character, for placing labels without overlaps
const textW = (t) => t.length * CHAR;

// Supply events in the view: a block arriving, changing or leaving. A block that changes often (a ramp) shows only
// its first and last change.
function supplyEvents(blocks, lo, hi) {
  const out = [];
  for (const b of blocks) {
    const ch = [];
    for (let m = Math.max(1, lo); m < hi; m++) {
      const a = b.values[m - 1] || 0, c = b.values[m] || 0;
      if (Math.abs(c - a) > 1e-6) ch.push({ m, a, c });
    }
    const keep = ch.length > 4 ? [ch[0], ch[ch.length - 1]] : ch;
    for (const { m, a, c } of keep) {
      const text = b.key === 'grid' ? `Grid → ${sig(c, 3)} MW`
        : a < 1e-6 ? `${b.short} on · ${sig(c, 3)} MW` : c < 1e-6 ? `${b.short} off` : `${b.short} → ${sig(c, 3)} MW`;
      out.push({ m, text, up: c > a });
    }
  }
  return out.sort((p, q) => p.m - q.m);
}

// Items of a lane placed left to right in as many rows as needed (at most four) so that their labels never overlap.
function placeRows(items, maxRows = 4) {
  const rows = [];
  for (const it of items.sort((a, b) => a.left - b.left)) {
    let r = 0;
    while (r < maxRows - 1 && rows[r] != null && rows[r] > it.left - 6) r++;
    it.row = r;
    rows[r] = Math.max(rows[r] ?? -Infinity, it.right);
  }
  return Math.max(1, rows.length);
}

export default function PhasingChart({
  id, tl, blocks, start, range, en = null, allowance = null, readout, ariaLabel, initialWidth = null, gapMonths = 0,
}) {
  const wrapRef = useRef(null);
  const W = useWidth(wrapRef, initialWidth);
  const [hover, setHover] = useState(null);
  const [kbd, setKbd] = useState(false);
  const [lo, hi] = range;
  const n = Math.max(1, hi - lo);
  useEffect(() => { setHover(null); }, [lo, hi]);
  const narrow = W < 560;
  const M = { l: 44, r: narrow ? 10 : 128, t: 24, b: 22 };
  const plotW = Math.max(60, W - M.l - M.r);
  const height = narrow ? 210 : 260;
  const x = (i) => M.l + (i / n) * plotW;
  const bw = plotW / n;

  const geom = useMemo(() => {
    let base = new Float64Array(n);
    const out = blocks.map((b) => {
      const top = new Float64Array(n), used = new Float64Array(n);
      let any = false;
      for (let i = 0; i < n; i++) {
        const m = lo + i;
        const v = Math.max(0, b.values[m] || 0);
        const d = Math.max(0, tl.design[m] || 0);
        top[i] = base[i] + v;
        used[i] = base[i] + Math.min(v, Math.max(0, d - base[i]));
        if (v > 1e-9) any = true;
      }
      const r = { ...b, base, top, used, any };
      base = top;
      return r;
    });
    const design = Float64Array.from({ length: n }, (_, i) => Math.max(0, tl.design[lo + i] || 0));
    const gapBase = Float64Array.from({ length: n }, (_, i) => design[i] - Math.max(0, tl.gap[lo + i] || 0));
    let ymax = 0;
    for (let i = 0; i < n; i++) ymax = Math.max(ymax, base[i], design[i]);
    return { blocks: out, total: base, design, gapBase, anyGap: gapBase.some((v, i) => v < design[i] - 1e-9), ticks: niceTicks(0, ymax > 0 ? ymax * 1.05 : 1, narrow ? 4 : 5) };
  }, [blocks, tl, lo, n, narrow]);

  const { lo: ylo, hi: yhi, ticks } = geom.ticks;
  const y = (v) => M.t + (1 - (v - ylo) / (yhi - ylo)) * height;
  const plotBottom = M.t + height;

  // Year ticks (January of each year in view), thinned so that labels never overlap.
  const xTicks = [];
  for (let i = 0; i < n; i++) if (monthName(start, lo + i).startsWith('Jan')) xTicks.push({ i, label: String(yearOf(start, lo + i)) });
  const every = xTicks.length > 1 ? x(xTicks[1].i) - x(xTicks[0].i) : plotW;
  const skip = Math.max(1, Math.ceil(40 / Math.max(1, every)));
  const tickLabels = xTicks.filter((t, k) => k % skip === 0);

  // Block labels: on each plateau of a block, in its larger part (in use or spare) when the label fits.
  const labels = [];
  for (const b of geom.blocks) {
    if (!b.any) continue;
    let a = 0;
    for (let i = 1; i <= n; i++) {
      const v = (k) => b.top[k] - b.base[k];
      if (i < n && Math.abs(v(i) - v(a)) < 1e-6) continue;
      const val = v(a);
      if (val > 1e-6) {
        let cb = -Infinity, ct = Infinity, cu = Infinity, cuMax = -Infinity;
        for (let k = a; k < i; k++) { cb = Math.max(cb, b.base[k]); ct = Math.min(ct, b.top[k]); cu = Math.min(cu, b.used[k]); cuMax = Math.max(cuMax, b.used[k]); }
        const text = b.labelFor ? b.labelFor(val) : `${b.short} · ${sig(val, 3)} MW`;
        const wpx = x(i) - x(a), tw = textW(text) + 12;
        const usedH = y(cb) - y(cu), spareH = y(cuMax) - y(ct), allH = y(cb) - y(ct);
        let cy = null;
        if (usedH >= 22 && usedH >= spareH) cy = (y(cb) + y(cu)) / 2;
        else if (spareH >= 22) cy = (y(cuMax) + y(ct)) / 2;
        else if (allH >= 22) cy = (y(cb) + y(ct)) / 2;
        if (cy != null && wpx >= tw + 6) labels.push({ key: `${b.key}${a}`, text, cx: (x(a) + x(i)) / 2, cy, w: tw });
      }
      a = i;
    }
  }

  // The tightest month (over the whole study, as the table), called out when it is in view.
  const tight = tightestMonth(tl);
  let callout = null;
  if (tight && tight.m >= lo && tight.m < hi) {
    const i = tight.m - lo;
    const px = x(i) + bw / 2, py = y(tl.design[tight.m]);
    const l1 = tight.spare >= 0 ? `Tightest month: ${monthName(start, tight.m)}` : `Largest gap: ${monthName(start, tight.m)}`;
    const l2 = tight.spare >= 0 ? `${sig(tight.spare, 3)} MW spare` : `${sig(-tight.spare, 3)} MW short`;
    const bwid = Math.max(textW(l1), textW(l2)) + 12;
    let left = px - 14 - bwid;
    if (left < M.l + 2) left = Math.min(px + 14, M.l + plotW - bwid);
    let top = py - 58;
    if (top < M.t + 2) top = Math.min(py + 16, plotBottom - 40);
    callout = { px, py, left, top, w: bwid, l1, l2, bad: tight.spare < 0 };
  }

  // "Design load" written on its line where the load first reaches half its highest value in view.
  let loadLabel = null;
  const dMax = Math.max(0, ...geom.design);
  if (dMax > 0) {
    const i = geom.design.findIndex((v) => v >= dMax * 0.5);
    const lx = x(i) + 10, ly = y(geom.design[i]) + 8;
    const w = textW('Design load') + 12;
    if (lx + w < M.l + plotW && !(callout && lx < callout.left + callout.w && lx + w > callout.left && ly < callout.top + 36 && ly + 20 > callout.top)) loadLabel = { x: lx, y: ly, w };
  }

  // Right-hand labels at the end of the view: supply, load and the spare between them.
  let ends = null;
  if (!narrow) {
    const S = geom.total[n - 1], D = geom.design[n - 1];
    let yS = y(S), yD = y(D);
    if (Math.abs(yS - yD) < 16) { yS = Math.min(yS, yD) - 9; yD = yS + 18; }
    let changesLater = false;
    for (let m = hi; m < tl.months && !changesLater; m++) if (Math.abs(tl.supply[m] - tl.supply[hi - 1]) > 1e-6 || Math.abs(tl.design[m] - tl.design[hi - 1]) > 1e-6) changesLater = true;
    ends = {
      yS, yD, S, D, spare: S - D,
      after: hi < tl.months && !changesLater ? `no change to ${yearOf(start, tl.months - 1)}` : null,
    };
  }

  // Lanes: supply events and buildings. The month the design load first reaches its highest value.
  const dTop = Math.max(0, ...Array.from(tl.design));
  const fullM = dTop > 0 ? Array.from(tl.design).findIndex((v) => v >= dTop - 1e-6) : null;
  const sEv = supplyEvents(blocks, lo, hi).map((e) => {
    const px = x(e.m - lo);
    const w = Math.max(textW(e.text), textW(monthName(start, e.m))) + 16;
    return { ...e, px, left: px - 7, right: px + w };
  });
  const sRows = placeRows(sEv);
  const bItems = [];
  if (en) {
    (en.starts || []).forEach((s, k) => {
      const p = en.planned[k];
      if (s == null) {
        if (p == null || p < lo || p >= hi) return;
        const px = x(p - lo);
        const text = `B${k + 1} not built`;
        bItems.push({ k, kind: 'none', px, text, sub: `planned ${monthName(start, p)}`, left: px - 9, right: px + 14 + textW(text) });
        return;
      }
      if (s < lo || s >= hi) return;
      const px = x(s - lo);
      const late = en.late[k] || 0;
      const pp = late > 0 && p != null ? x(Math.max(0, p - lo)) : null;
      const beyond = allowance != null && late > allowance;
      const text = `${monthName(start, s)} · +${sig(en.it[k], 3)} MW IT`;
      bItems.push({ k, kind: late > 0 ? (beyond ? 'beyond' : 'late') : 'on', px, pp, late, text, planned: p != null ? monthName(start, p) : '', left: (pp ?? px) - 9, right: px + 14 + textW(text) });
    });
    if (fullM != null) {
      const m = fullM, dm = tl.design[m];
      if (m >= lo && m < hi) {
        const px = x(m - lo);
        const text = 'Design load reached';
        bItems.push({ k: 'full', kind: 'full', px, text, sub: `${monthName(start, m)} · ${sig(dm, 3)} MW`, left: px - 7, right: px + 14 + Math.max(textW(text), textW(`${monthName(start, m)} · ${sig(dm, 3)} MW`)) });
      }
    }
  }
  const bRows = en ? placeRows(bItems) : 0;
  const ROW = 34;
  const axisH = 20;
  const laneTop1 = plotBottom + axisH + 6;
  const lane1H = sEv.length ? sRows * ROW + 6 : 0;
  const laneTop2 = laneTop1 + lane1H + (lane1H ? 6 : 0);
  const lane2H = en && bItems.length ? bRows * ROW + 6 : 0;
  const H = laneTop2 + lane2H + 4;
  const laneX = 4;

  const onMove = (e) => {
    const svg = e.currentTarget.ownerSVGElement || e.currentTarget;
    const r = svg.getBoundingClientRect();
    const i = Math.floor(((e.clientX - r.left - M.l) / plotW) * n);
    setKbd(false);
    setHover(i >= 0 && i < n ? i : null);
  };
  const onKey = (e) => {
    const step = e.shiftKey ? Math.max(1, Math.round(n / 12)) : 1;
    let next = null;
    if (e.key === 'ArrowRight') next = hover == null ? 0 : Math.min(n - 1, hover + step);
    else if (e.key === 'ArrowLeft') next = hover == null ? n - 1 : Math.max(0, hover - step);
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = n - 1;
    else if (e.key === 'Escape') { setHover(null); return; }
    else return;
    e.preventDefault();
    setKbd(true);
    setHover(next);
  };
  const ro = hover != null && readout ? readout(lo + hover) : null;
  const tipBelow = W < 480;
  const tipW = tipBelow ? null : Math.min(280, W - 8);
  const tipLeft = hover != null ? (x(hover) + bw / 2 + 14 + tipW <= W ? x(hover) + bw / 2 + 14 : Math.max(4, x(hover) + bw / 2 - 14 - tipW)) : 0;
  const roText = ro ? `${ro.title}. ${ro.rows.filter(Boolean).map((r) => `${r.label} ${r.text}`).join('; ')}` : '';
  const markerMonths = [...new Set([...sEv.map((e) => e.m), ...(en && fullM != null ? [fullM] : [])])];

  return (
    <div className="ph">
      <div className="sc-wrap ph-wrap" ref={wrapRef} id={id} tabIndex={0} role="application"
        aria-label={`${ariaLabel} Left and right arrow keys read the values month by month, Shift moves faster, Home and End go to the ends.`}
        onKeyDown={onKey} onBlur={() => { if (kbd) setHover(null); }}>
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false" className="sc-svg ph-svg">
          {ticks.map((t) => (
            <g key={`t${t}`}>
              <line x1={M.l} x2={M.l + plotW} y1={Math.round(y(t)) + 0.5} y2={Math.round(y(t)) + 0.5} className={Math.abs(t) < 1e-12 ? 'sc-zero' : 'sc-grid'} />
              <text x={M.l - 6} y={y(t)} className="sc-tick" textAnchor="end" dominantBaseline="middle">{sig(t, 3)}</text>
            </g>
          ))}
          <text x={4} y={10} className="sc-unit">MW</text>
          {geom.blocks.filter((b) => b.any).map((b) => (
            <g key={b.key} data-block={b.key}>
              <path d={bandPath(x, y, b.used, b.top, n)} style={{ fill: b.color }} className="ph-spare" />
              <path d={bandPath(x, y, b.base, b.used, n)} style={{ fill: b.color }} className="ph-used" />
            </g>
          ))}
          {geom.anyGap ? <path d={bandPath(x, y, geom.gapBase, geom.design, n)} className="ph-gap" data-block="gap" /> : null}
          {markerMonths.filter((m) => m >= lo && m < hi).map((m) => <line key={`mk${m}`} x1={Math.round(x(m - lo)) + 0.5} x2={Math.round(x(m - lo)) + 0.5} y1={M.t} y2={laneTop2 + lane2H} className="sc-marker" />)}
          <path d={stepLine(x, y, geom.design, n)} className="sc-line ph-load" />
          {labels.map((l) => (
            <g key={l.key} className="ph-label">
              <rect x={l.cx - l.w / 2} y={l.cy - 10} width={l.w} height={20} rx={3} />
              <text x={l.cx} y={l.cy} textAnchor="middle" dominantBaseline="central">{l.text}</text>
            </g>
          ))}
          {loadLabel ? (
            <g className="ph-label ph-label-load">
              <rect x={loadLabel.x} y={loadLabel.y} width={loadLabel.w} height={20} rx={3} />
              <text x={loadLabel.x + 6} y={loadLabel.y + 10} dominantBaseline="central">Design load</text>
            </g>
          ) : null}
          {callout ? (
            <g className={`ph-callout${callout.bad ? ' ph-callout-bad' : ''}`} data-tightest={tight.m}>
              <line x1={callout.left + (callout.left < callout.px ? callout.w : 0)} y1={callout.top + 34} x2={callout.px} y2={callout.py} className="ph-lead" />
              <circle cx={callout.px} cy={callout.py} r={4} className="ph-dot" />
              <rect x={callout.left} y={callout.top} width={callout.w} height={38} rx={3} />
              <text x={callout.left + 6} y={callout.top + 13} className="ph-c1">{callout.l1}</text>
              <text x={callout.left + 6} y={callout.top + 29} className="ph-c2">{callout.l2}</text>
            </g>
          ) : null}
          {ends ? (
            <g className="ph-ends">
              <text x={M.l + plotW + 8} y={ends.yS} dominantBaseline="central" className="ph-end-k">Supply {sig(ends.S, 3)} MW</text>
              <text x={M.l + plotW + 8} y={ends.yD} dominantBaseline="central" className="ph-end-k">Load {sig(ends.D, 3)} MW</text>
              {ends.D > 1e-9 ? <text x={M.l + plotW + 8} y={ends.yD + 16} dominantBaseline="central" className={ends.spare >= -1e-9 ? 'ph-end-ok' : 'ph-end-bad'}>{ends.spare >= -1e-9 ? `✓ ${sig(ends.spare, 3)} MW spare` : `✕ ${sig(-ends.spare, 3)} MW short`}</text> : null}
              {ends.after ? <text x={M.l + plotW + 8} y={ends.yD + 32} dominantBaseline="central" className="ph-end-sub">{ends.after}</text> : null}
            </g>
          ) : null}
          {tickLabels.map((t) => <text key={`x${t.i}`} x={x(t.i) + 2} y={plotBottom + 15} className="sc-tick">{t.label}</text>)}
          {sEv.length ? (
            <g className="ph-lane">
              <rect x={M.l} y={laneTop1} width={plotW} height={lane1H} rx={4} className="ph-lane-bg" />
              {!narrow ? <text x={laneX} y={laneTop1 + 14} className="ph-lane-k">Supply</text> : null}
              {sEv.map((e) => {
                const ty = laneTop1 + 6 + e.row * ROW;
                return (
                  <g key={`se${e.m}${e.text}`}>
                    <path d={e.up ? `M${e.px},${ty + 3}l5,9h-10z` : `M${e.px},${ty + 12}l5,-9h-10z`} className="ph-ev-mark" />
                    <text x={e.px + 9} y={ty + 11} className="ph-ev-t">{e.text}</text>
                    <text x={e.px + 9} y={ty + 25} className="ph-ev-s">{monthName(start, e.m)}</text>
                  </g>
                );
              })}
            </g>
          ) : null}
          {en && bItems.length ? (
            <g className="ph-lane">
              <rect x={M.l} y={laneTop2} width={plotW} height={lane2H} rx={4} className="ph-lane-bg" />
              {!narrow ? <text x={laneX} y={laneTop2 + 14} className="ph-lane-k">Buildings</text> : null}
              {bItems.map((b) => {
                const cy = laneTop2 + 6 + b.row * ROW + 9;
                if (b.kind === 'full') {
                  return (
                    <g key="full">
                      <path d={`M${b.px},${cy - 6}l6,6l-6,6l-6,-6z`} className="ph-full-mark" />
                      <text x={b.px + 10} y={cy + 1} className="ph-ev-t">{b.text}</text>
                      <text x={b.px + 10} y={cy + 15} className="ph-ev-s">{b.sub}</text>
                    </g>
                  );
                }
                if (b.kind === 'none') {
                  return (
                    <g key={`b${b.k}`} className="ph-b-none">
                      <circle cx={b.px} cy={cy} r={8} className="ph-b-none-c" />
                      <text x={b.px} y={cy} textAnchor="middle" dominantBaseline="central" className="ph-b-none-x">✕</text>
                      <text x={b.px + 12} y={cy + 1} className="ph-ev-t">{b.text}</text>
                      <text x={b.px + 12} y={cy + 15} className="ph-ev-s">{b.sub}</text>
                    </g>
                  );
                }
                const lateCls = b.kind === 'beyond' ? 'ph-late-bad' : 'ph-late';
                return (
                  <g key={`b${b.k}`}>
                    {b.pp != null ? (
                      <g className={lateCls}>
                        <circle cx={b.pp} cy={cy} r={7} className="ph-planned" />
                        <line x1={b.pp + 8} y1={cy} x2={b.px - 12} y2={cy} className="ph-arrow" />
                        <path d={`M${b.px - 10},${cy - 4}l6,4l-6,4z`} className="ph-arrow-head" />
                        {b.px - b.pp > 70 ? <text x={(b.pp + b.px) / 2} y={cy - 10} textAnchor="middle" className="ph-late-t">{b.kind === 'beyond' ? '✕' : '▲'} {b.late} month{b.late === 1 ? '' : 's'} late</text> : null}
                        <text x={b.pp - 8} y={cy + 19} className="ph-ev-s">B{b.k + 1} planned {b.planned}</text>
                      </g>
                    ) : null}
                    <circle cx={b.px} cy={cy} r={9} className="ph-b" />
                    <text x={b.px} y={cy} textAnchor="middle" dominantBaseline="central" className="ph-b-t">B{b.k + 1}</text>
                    <text x={b.px + 13} y={cy + 1} className="ph-ev-t">{b.text}</text>
                    {b.pp != null && b.px - b.pp <= 70 ? <text x={b.px + 13} y={cy + 15} className={`ph-ev-s ${lateCls}-s`}>{b.kind === 'beyond' ? '✕' : '▲'} {b.late} month{b.late === 1 ? '' : 's'} late</text> : null}
                  </g>
                );
              })}
            </g>
          ) : null}
          {hover != null ? (bw >= 6
            ? <rect x={x(hover)} y={M.t} width={bw} height={height} className="sc-hoverband" />
            : <line x1={x(hover) + bw / 2} x2={x(hover) + bw / 2} y1={M.t} y2={plotBottom} className="sc-cross" />) : null}
          <rect x={M.l} y={M.t} width={plotW} height={height} fill="transparent" onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => { if (!kbd) setHover(null); }} />
        </svg>
        {ro ? (
          <div className={`sc-tip${tipBelow ? ' sc-tip-below' : ''}`} style={tipBelow ? null : { left: tipLeft, top: M.t + 4, width: tipW }} aria-hidden="true">
            <div className="sc-tip-title">{ro.title}</div>
            {ro.rows.filter(Boolean).map((r) => (
              <div key={r.label} className={`sc-tip-row${r.sub ? ' sc-tip-sub' : ''}`}>
                {r.key === 'line' || r.key === 'strip' ? <ChartSwatch kind={r.key} /> : r.color ? <ChartSwatch color={r.color} /> : <span className="sc-key-none" />}
                <strong>{r.text}</strong>
                <span>{r.label}</span>
              </div>
            ))}
          </div>
        ) : null}
        <p className="sr-only" aria-live="polite" data-readout="">{kbd ? roText : ''}</p>
      </div>
      <ul className="sc-legend ph-key" aria-label="Key">
        {geom.blocks.filter((b) => b.any).map((b) => <li key={b.key}><ChartSwatch color={b.color} /><span>{b.label}</span></li>)}
        <li><ChartSwatch kind="line" /><span>Design load</span></li>
        <li><span className="ph-key-pale" aria-hidden="true" /><span>pale = spare capacity</span></li>
        <li><span className="ph-key-gap" aria-hidden="true">✕</span><span>red = power gap ({gapMonths > 0 ? `${gapMonths} month${gapMonths === 1 ? '' : 's'}` : 'none here'})</span></li>
        {en && bItems.some((b) => b.kind === 'late' || b.kind === 'beyond') ? <li><span className="ph-key-late" aria-hidden="true">▲</span><span>late start: amber inside the latest acceptable start{allowance != null ? ` (${allowance} months)` : ''}, red beyond it</span></li> : null}
      </ul>
    </div>
  );
}
