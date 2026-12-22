import React, { useId, useMemo, useRef } from 'react';
import { Pattern, PATTERNS } from './site/SitePlan.jsx';
import { sig } from '../format.js';
import { useWidth, niceTicks, bandPath, stepLine, ChartSwatch, useCrosshair, Crosshair, Readout } from './stepChart.jsx';

// Stacked step chart for the Dispatch tab (hand-written SVG, one y axis). Port of the other line's StackChart
// (commit f236acc), adapted to this line's energy-source colour system (§16): series colours are the --src-*
// tokens the site plan uses, and wind, which shares the grid hue, carries the plan's wind hatch.
//  - pos: series stacked upwards from zero, bottom to top in the order given (merit order).
//  - neg: series stacked downwards from zero (energy that does not serve the facility).
//  - line: one reference line (demand), 2 px in the primary ink.
//  - strip: a status strip above the plot in the flag colour (--bad) where its value > 0 (unmet load, power gap);
//    it never touches the source bands.
// Every value is per interval (an hour or a month), so bands and the line are steps. Hover or the arrow keys move
// a crosshair; the readout lists every series at that interval and a polite live region repeats it for keyboard
// users. Text uses the ink tokens only; colour never carries identity alone (legend, readout, tables).

export function fmtMW(v, unit = 'MW') {
  return `${sig(v, 3)} ${unit}`;
}

export default function StackChart({
  id, n, offset = 0, pos = [], neg = [], line = null, strip = null, xTicks = [],
  unit = 'MW', height = 220, readout, ariaLabel, legendItems = [], initialWidth = null, help = null, bandNames = false,
}) {
  const wrapRef = useRef(null);
  const W = useWidth(wrapRef, initialWidth);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');

  const geom = useMemo(() => {
    const at = (arr, i) => {
      const v = arr ? arr[offset + i] : 0;
      return Number.isFinite(v) && v > 0 ? v : 0;
    };
    let base = new Float64Array(n);
    const posS = pos.map((s) => {
      const top = new Float64Array(n);
      let any = false;
      for (let i = 0; i < n; i++) { const v = at(s.values, i); top[i] = base[i] + v; if (v > 1e-9) any = true; }
      const out = { ...s, base, top, any };
      base = top;
      return out;
    });
    const posTop = base;
    let nb = new Float64Array(n);
    const negS = neg.map((s) => {
      const bot = new Float64Array(n);
      let any = false;
      for (let i = 0; i < n; i++) { const v = at(s.values, i); bot[i] = nb[i] - v; if (v > 1e-9) any = true; }
      const out = { ...s, base: nb, top: bot, any };
      nb = bot;
      return out;
    });
    const lineV = line ? Float64Array.from({ length: n }, (_, i) => at(line.values, i)) : null;
    let hi = 0;
    let lo = 0;
    for (let i = 0; i < n; i++) {
      if (posTop[i] > hi) hi = posTop[i];
      if (lineV && lineV[i] > hi) hi = lineV[i];
      if (nb[i] < lo) lo = nb[i];
    }
    const runs = [];
    if (strip) {
      let s0 = null;
      for (let i = 0; i <= n; i++) {
        const on = i < n && at(strip.values, i) > 1e-6;
        if (on && s0 === null) s0 = i;
        if (!on && s0 !== null) { runs.push([s0, i]); s0 = null; }
      }
    }
    return { posS, negS, lineV, runs, ticks: niceTicks(lo, hi > lo ? hi : lo + 1, height >= 150 ? 5 : 3) };
  }, [n, offset, pos, neg, line, strip, height]);

  // bandNames (visual rework, work package 38, item 7): each band's name in the right margin, beside the band, on
  // charts wide enough for it (the legend and the readout still name every band).
  const named = bandNames && W >= 640;
  const M = { l: 46, r: named ? 132 : 10, b: 24 };
  const plotW = Math.max(60, W - M.l - M.r);
  const x = (i) => M.l + (i / n) * plotW;
  const charW = 6.1; // average width of a tick label character
  const stripH = strip ? 14 : 0;
  M.t = 6 + stripH;
  const H = M.t + height + M.b;
  const { lo, hi, ticks } = geom.ticks;
  const y = (v) => M.t + (1 - (v - lo) / (hi - lo)) * height;
  const bw = plotW / n;
  const { hover, kbd, chartProps, plotProps } = useCrosshair({ n, left: M.l, plotW, viewKey: `${n}|${offset}` });

  // Tick labels: every k-th, so that labels never overlap (k from the widest label and the tick spacing).
  const tickEvery = xTicks.length > 1 ? (x(xTicks[1].i) - x(xTicks[0].i)) : plotW;
  const labelW = Math.max(0, ...xTicks.map((t) => t.label.length)) * charW + 10;
  const skip = Math.max(1, Math.ceil(labelW / Math.max(1, tickEvery)));
  const tickLabels = xTicks.filter((t, k) => k % skip === 0);

  const ro = hover != null && readout ? readout(hover) : null;
  const helpId = `${id || uid}-help`;
  const hatchIds = new Map();
  const patFor = (s) => {
    if (!s.hatch) return null;
    const k = PATTERNS[s.hatch] || s.hatch;
    if (!hatchIds.has(k)) hatchIds.set(k, `scp${uid}${hatchIds.size}`);
    return hatchIds.get(k);
  };
  const bands = [...geom.posS, ...geom.negS].filter((s) => s.any).map((s) => ({ s, pat: patFor(s) }));
  // Band names: each at the middle of its band where it is thickest in the last quarter of the window (or anywhere, if
  // it is empty there), moved apart so that no two overlap.
  const endLabels = [];
  if (named) {
    for (const { s } of bands) {
      const thick = (i) => Math.abs(s.top[i] - s.base[i]);
      let k = Math.floor(n * 0.75);
      for (let i = k; i < n; i++) if (thick(i) > thick(k)) k = i;
      if (!(thick(k) > 1e-9)) { k = 0; for (let i = 0; i < n; i++) if (thick(i) > thick(k)) k = i; }
      endLabels.push({ key: s.key, label: s.label, color: s.color, y: y((s.top[k] + s.base[k]) / 2) });
    }
    endLabels.sort((a, b) => a.y - b.y);
    let prev = -Infinity;
    for (const l of endLabels) { l.y = Math.max(l.y, prev + 13); prev = l.y; }
    const over = prev - (M.t + height + 8);
    if (over > 0) for (const l of endLabels) l.y -= over;
  }

  return (
    <div className="sc">
      {legendItems.length ? (
        <ul className="sc-legend" aria-label="Legend">
          {legendItems.map((it) => (
            <li key={it.label}><ChartSwatch color={it.color} hatch={it.hatch} kind={it.kind} /><span>{it.label}</span></li>
          ))}
        </ul>
      ) : null}
      <div className="sc-wrap" ref={wrapRef} id={id} tabIndex={0} role="application"
        aria-label={`${ariaLabel} Left and right arrow keys read the values, Shift moves faster, Home and End go to the ends.`}
        aria-describedby={help ? helpId : undefined}
        {...chartProps}>
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false" className="sc-svg">
          {hatchIds.size ? <defs>{[...hatchIds.entries()].map(([k, pid]) => <Pattern key={pid} id={pid} kind={k} />)}</defs> : null}
          {ticks.map((t) => (
            <g key={`t${t}`}>
              <line x1={M.l} x2={M.l + plotW} y1={Math.round(y(t)) + 0.5} y2={Math.round(y(t)) + 0.5} className={Math.abs(t) < 1e-12 ? 'sc-zero' : 'sc-grid'} />
              <text x={M.l - 6} y={y(t)} className="sc-tick" textAnchor="end" dominantBaseline="middle">{sig(t, 3)}</text>
            </g>
          ))}
          <text x={4} y={M.t - stripH - 4 > 8 ? M.t - stripH - 4 : 10} className="sc-unit">{unit}</text>
          {bands.map(({ s, pat }) => {
            const d = bandPath(x, y, s.base, s.top, n);
            return (
              <g key={`b${s.key}`} data-series={s.key}>
                <path d={d} style={{ fill: s.color }} className="sc-band" />
                {pat ? <path d={d} fill={`url(#${pat})`} className="sc-band-pat" /> : null}
              </g>
            );
          })}
          {geom.lineV ? <path d={stepLine(x, y, geom.lineV, n)} className="sc-line" /> : null}
          {endLabels.map((l) => (
            <g key={`n${l.key}`} className="sc-endlabel" data-band={l.key}>
              <rect x={M.l + plotW + 6} y={l.y - 4} width={8} height={8} rx={1.5} style={{ fill: l.color }} />
              <text x={M.l + plotW + 18} y={l.y} dominantBaseline="middle">{l.label}</text>
            </g>
          ))}
          {strip ? geom.runs.map(([a, b]) => <rect key={`s${a}`} x={x(a)} y={M.t - stripH + 2} width={Math.max(1.5, x(b) - x(a))} height={8} className="sc-strip" />) : null}
          {tickLabels.map((t) => {
            const px = x(t.i);
            const end = px + t.label.length * charW > M.l + plotW;
            return <text key={`x${t.i}`} x={end ? M.l + plotW : px + 2} y={M.t + height + 15} className="sc-tick" textAnchor={end ? 'end' : 'start'}>{t.label}</text>;
          })}
          {hover != null ? <Crosshair x={x(hover)} width={bw} top={M.t} height={height} /> : null}
          <rect x={M.l} y={M.t - stripH} width={plotW} height={height + stripH} fill="transparent" {...plotProps} />
        </svg>
        <Readout ro={ro} middle={hover != null ? x(hover) + bw / 2 : 0} chartW={W} maxW={270} top={M.t + 4} spoken={kbd} />
      </div>
      {/* Visual rework (work package 38, item 7): the explanation sits behind "How to read this chart"; the chart keeps it
          as its description for screen readers. */}
      {help ? <details className="sc-how"><summary>How to read this chart</summary><p id={helpId} className="note sc-help">{help}</p></details> : null}
    </div>
  );
}
