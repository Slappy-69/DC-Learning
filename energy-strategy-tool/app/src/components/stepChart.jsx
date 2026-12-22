import React, { useEffect, useId, useLayoutEffect, useState } from 'react';
import { Pattern, PATTERNS } from './site/SitePlan.jsx';

// What the step charts share (the Dispatch tab's StackChart and PhasingChart): width, ticks, step paths, the crosshair
// moved by the pointer or the arrow keys, and the readout beside it. The width and the ticks also serve other charts.

const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

// The width of the element `ref` holds, at least `min` px; `initial` until it is measured.
export function useWidth(ref, initial, min = 240) {
  const [w, setW] = useState(initial || 640);
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const set = () => setW(Math.max(min, Math.floor(el.clientWidth || initial || 640)));
    set();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return w;
}

export function niceStep(span, n) {
  const raw = span / Math.max(1, n);
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const m = raw / p;
  return (m >= 5 ? 10 : m >= 2 ? 5 : m >= 1 ? 2 : 1) * p;
}
export function niceTicks(lo, hi, n) {
  if (!(hi > lo)) hi = lo + 1;
  const step = niceStep(hi - lo, n);
  const a = Math.floor(lo / step + 1e-9) * step;
  const b = Math.ceil(hi / step - 1e-9) * step;
  const t = [];
  for (let v = a; v <= b + step * 1e-9; v += step) t.push(Number(v.toPrecision(12)));
  return { ticks: t, lo: a, hi: b };
}

const f1 = (v) => (Math.round(v * 10) / 10).toString();

// A filled band of n steps between two step lines, and a step line.
export function bandPath(x, y, base, top, n) {
  let d = `M${f1(x(0))},${f1(y(top[0]))}H${f1(x(1))}`;
  for (let i = 1; i < n; i++) d += `V${f1(y(top[i]))}H${f1(x(i + 1))}`;
  for (let i = n - 1; i >= 0; i--) d += `V${f1(y(base[i]))}H${f1(x(i))}`;
  return `${d}Z`;
}
export function stepLine(x, y, vals, n) {
  let d = `M${f1(x(0))},${f1(y(vals[0]))}H${f1(x(1))}`;
  for (let i = 1; i < n; i++) d += `V${f1(y(vals[i]))}H${f1(x(i + 1))}`;
  return d;
}

// Legend and readout swatch: the source colour, with the source's plan hatch where the series carries one.
export function ChartSwatch({ color, hatch = null, kind = null }) {
  const id = `cs${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  if (kind === 'line') return <span className="sc-key-line" aria-hidden="true" />;
  if (kind === 'strip') return <span className="sc-key-strip" aria-hidden="true" />;
  const pk = hatch ? PATTERNS[hatch] || hatch : null;
  return (
    <svg className="sc-key-area" width="14" height="11" viewBox="0 0 14 11" aria-hidden="true" focusable="false">
      <rect x="0.5" y="0.5" width="13" height="10" rx="1.5" style={{ fill: color }} stroke="var(--surface)" />
      {pk ? <><defs><Pattern id={id} kind={pk} /></defs><rect x="0.5" y="0.5" width="13" height="10" rx="1.5" fill={`url(#${id})`} /></> : null}
    </svg>
  );
}

// The interval under the crosshair (0 to n - 1, or null), moved by the pointer over the plot or by the keys on the chart.
//  left, plotW   the plot's left edge and width in the drawing.
//  viewKey       what is in view: the crosshair goes when it changes.
// The readout is spoken only for keyboard users (`kbd`). Spread `chartProps` on the focusable chart and `plotProps` on
// the transparent rectangle over the plot.
export function useCrosshair({ n, left, plotW, viewKey }) {
  const [hover, setHover] = useState(null);
  const [kbd, setKbd] = useState(false);
  useEffect(() => { setHover(null); }, [viewKey]);
  const onMove = (e) => {
    const svg = e.currentTarget.ownerSVGElement || e.currentTarget;
    const r = svg.getBoundingClientRect();
    const i = Math.floor(((e.clientX - r.left - left) / plotW) * n);
    setKbd(false);
    setHover(i >= 0 && i < n ? i : null);
  };
  const onKey = (e) => {
    const step = e.shiftKey ? Math.max(1, Math.round(n / 12)) : 1;
    let next;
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
  return {
    hover, kbd,
    chartProps: { onKeyDown: onKey, onBlur: () => { if (kbd) setHover(null); } },
    plotProps: { onPointerMove: onMove, onPointerDown: onMove, onPointerLeave: () => { if (!kbd) setHover(null); } },
  };
}

// The crosshair: a band over the interval, or a line where intervals are too narrow for one.
export function Crosshair({ x, width, top, height }) {
  return width >= 6
    ? <rect x={x} y={top} width={width} height={height} className="sc-hoverband" />
    : <line x1={x + width / 2} x2={x + width / 2} y1={top} y2={top + height} className="sc-cross" />;
}

// The readout of the interval at `middle` (px): a box beside the crosshair, or under the chart on a phone, and the live
// region that speaks it. ro: { title, rows: [{ label, text, color?, hatch?, key?: 'line' | 'strip', sub? }] }.
export function Readout({ ro, middle, chartW, maxW, top, spoken }) {
  const below = chartW < 480;
  const width = below ? null : Math.min(maxW, chartW - 8);
  const left = middle + 14 + width <= chartW ? middle + 14 : Math.max(4, middle - 14 - width);
  const rows = ro ? ro.rows.filter(Boolean) : [];
  return (
    <>
      {ro ? (
        <div className={`sc-tip${below ? ' sc-tip-below' : ''}`} style={below ? null : { left, top, width }} aria-hidden="true">
          <div className="sc-tip-title">{ro.title}</div>
          {rows.map((r) => (
            <div key={r.label} className={`sc-tip-row${r.sub ? ' sc-tip-sub' : ''}`}>
              {r.key === 'line' || r.key === 'strip' ? <ChartSwatch kind={r.key} /> : r.color ? <ChartSwatch color={r.color} hatch={r.hatch} /> : <span className="sc-key-none" />}
              <strong>{r.text}</strong>
              <span>{r.label}</span>
            </div>
          ))}
        </div>
      ) : null}
      <p className="sr-only" aria-live="polite" data-readout="">{spoken && ro ? `${ro.title}. ${rows.map((r) => `${r.label} ${r.text}`).join('; ')}` : ''}</p>
    </>
  );
}
