import React, { useRef, useState } from 'react';
import { useWidth, niceTicks } from './StackChart.jsx';

// Small shared charts for the Load and Grid pages (owner, 2026-12-22): hand-written SVG, one y axis, a readout on hover
// or with the arrow keys, a legend for two series or more, and the figures as a table. Drawing only: no sums here.

const L = 52, R = 12, T = 10, B = 26;
const nf = (digits) => (v) => (v == null ? '–' : v.toLocaleString('en-GB', { maximumFractionDigits: digits, minimumFractionDigits: digits }));

export function Legend({ series, band = null }) {
  if (series.length < 2 && !band) return null;
  return (
    <p className="ch-legend">
      {series.map((s) => <span key={s.name}><i className="ch-key" style={{ borderTopColor: s.color, borderTopStyle: s.dash ? 'dashed' : 'solid' }} aria-hidden="true" />{s.name}</span>)}
      {band ? <span><i className="ch-key ch-key-band" aria-hidden="true" />{band.name}</span> : null}
    </p>
  );
}

// x: the names of the points (all of them); xTicks: [{ at, text }]; zero: start the y axis at 0.
export function LineChart({ id, title, note = null, label, series, band = null, x: names, xTicks, unit, digits = 1, height = 220, zero = false, step = false, xName = 'At' }) {
  const wrap = useRef(null);
  const W = useWidth(wrap, 480), H = height, n = names.length;
  const [at, setAt] = useState(null);
  const all = series.flatMap((s) => s.values).concat(band ? [...band.lo, ...band.hi] : []).filter((v) => v != null);
  let lo = Math.min(...all), hi = Math.max(...all);
  const pad = (hi - lo) * 0.12 || Math.abs(hi) * 0.02 || 1;
  lo = zero ? Math.min(0, lo) : lo - pad; hi += pad;
  const t = niceTicks(lo, hi, 4);
  const x = (i) => L + ((i + (step ? 0 : 0.5)) / (step ? Math.max(1, n - 1) : n)) * (W - L - R), y = (v) => T + (1 - (v - t.lo) / (t.hi - t.lo || 1)) * (H - T - B);
  const path = (vals) => vals.map((v, i) => (v == null ? '' : `${i && vals[i - 1] != null ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`)).join('');
  const f = nf(digits), tickF = (v) => v.toLocaleString('en-GB', { maximumFractionDigits: 3 });
  const move = (e) => { const r = e.currentTarget.getBoundingClientRect(), px = ((e.clientX - r.left) / r.width) * W; let best = 0; for (let i = 1; i < n; i++) if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i; setAt(best); };
  const key = (e) => { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; e.preventDefault(); setAt((i) => Math.max(0, Math.min(n - 1, (i ?? 0) + (e.key === 'ArrowRight' ? 1 : -1)))); };
  const read = at == null ? null : `${names[at]}: ${series.map((s) => `${series.length > 1 ? `${s.name} ` : ''}${f(s.values[at])}`).join(', ')}${band ? `, ${band.name.toLowerCase()} ${f(band.lo[at])} to ${f(band.hi[at])}` : ''} ${unit}`;
  return (
    <figure className="ch" id={id}>
      <figcaption><strong>{title}</strong> <span className="ch-unit">{unit}</span>{note ? <span className="ch-note">{note}</span> : null}</figcaption>
      <Legend series={series} band={band} />
      <div ref={wrap} className="ch-plot">
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} tabIndex={0} onPointerMove={move} onPointerLeave={() => setAt(null)} onKeyDown={key} onBlur={() => setAt(null)}>
          {t.ticks.map((v) => <g key={v}><line className="lc-grid" x1={L} x2={W - R} y1={y(v)} y2={y(v)} /><text className="lc-tick" x={L - 6} y={y(v) + 4} textAnchor="end">{tickF(v)}</text></g>)}
          {xTicks.map((k, i) => (i && x(k.at) - x(xTicks[i - 1].at) < 30 ? null : <text key={k.at} className="lc-tick" x={x(k.at)} y={H - 7} textAnchor="middle">{k.text}</text>))}
          {band ? <path className="lc-band" d={`${path(band.hi)}L${band.lo.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).reverse().join('L')}Z`} /> : null}
          {series.map((s) => <path key={s.name} d={path(s.values)} fill="none" stroke={s.color} strokeWidth="2" strokeDasharray={s.dash ? '5 3' : undefined} strokeLinejoin="round" />)}
          {at != null ? <g><line className="ch-cross" x1={x(at)} x2={x(at)} y1={T} y2={H - B} />{series.map((s) => (s.values[at] == null ? null : <circle key={s.name} cx={x(at)} cy={y(s.values[at])} r="4" fill={s.color} className="ch-dot" />))}</g> : null}
        </svg>
      </div>
      <p className="ch-read" aria-live="polite">{read || 'Point at the graph, or use the arrow keys, to read a value.'}</p>
      <details><summary>As a table</summary>
        <div className="table-wrap ch-table"><table className="mini"><thead><tr><th scope="col">{xName}</th>{series.map((s) => <th scope="col" key={s.name}>{s.name}, {unit}</th>)}</tr></thead>
          <tbody>{names.map((nm, i) => <tr key={nm}><th scope="row">{nm}</th>{series.map((s) => <td key={s.name}>{f(s.values[i])}</td>)}</tr>)}</tbody></table></div>
      </details>
    </figure>
  );
}

// A grid of cells, one hue from dark (low) to light (high). rows: names; cols: names; values[row][col].
const RAMP = ['#16324f', '#1d4874', '#255f9a', '#3178bd', '#4f95d6', '#7fb4e8', '#b7d6f5'];
export function HeatMap({ id, title, note = null, label, rows, cols, values, unit }) {
  const [at, setAt] = useState(null);
  const all = values.flat(), lo = Math.min(...all), hi = Math.max(...all), f = nf(0);
  const fill = (v) => RAMP[Math.min(RAMP.length - 1, Math.floor(((v - lo) / (hi - lo || 1)) * RAMP.length))];
  return (
    <figure className="ch" id={id}>
      <figcaption><strong>{title}</strong> <span className="ch-unit">{unit}</span>{note ? <span className="ch-note">{note}</span> : null}</figcaption>
      <div className="table-wrap">
        <table className="ch-heat" aria-label={label}>
          <thead><tr><td />{cols.map((c, i) => <th scope="col" key={c}>{i % 3 ? <span className="sr-only">{c}</span> : c}</th>)}</tr></thead>
          <tbody>{rows.map((r, i) => <tr key={r}><th scope="row">{r}</th>{values[i].map((v, j) => <td key={cols[j]} style={{ background: fill(v) }} title={`${r}, ${cols[j]}: ${f(v)} ${unit}`} onPointerEnter={() => setAt([i, j])}><span className="sr-only">{f(v)}</span></td>)}</tr>)}</tbody>
        </table>
      </div>
      <p className="ch-ramp" aria-hidden="true">{f(lo)}{RAMP.map((c) => <i key={c} style={{ background: c }} />)}{f(hi)}</p>
      <p className="ch-read" aria-live="polite">{at ? `${rows[at[0]]}, ${cols[at[1]]}: ${f(values[at[0]][at[1]])} ${unit}` : 'Point at a square to read it.'}</p>
    </figure>
  );
}

// Horizontal bars, one row each; the picked row stands out. items: [{ key, name, value }].
export function Bars({ id, title, note = null, items, picked, unit }) {
  const max = Math.max(...items.map((i) => i.value)), f = nf(0);
  return (
    <figure className="ch" id={id}>
      <figcaption><strong>{title}</strong> <span className="ch-unit">{unit}</span>{note ? <span className="ch-note">{note}</span> : null}</figcaption>
      <ol className="ch-bars">{items.map((i) => (
        <li key={i.key} className={i.key === picked ? 'on' : ''} title={`${i.name}: ${f(i.value)} ${unit}`}>
          <span className="ch-bar-name">{i.name}{i.key === picked ? <span className="sr-only"> (this site)</span> : null}</span>
          <span className="ch-bar-track"><span style={{ width: `${(Math.max(0, i.value) / max) * 100}%` }} /></span>
          <span className="ch-bar-v">{f(i.value)}</span>
        </li>
      ))}</ol>
    </figure>
  );
}
