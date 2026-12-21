import React, { useMemo, useRef } from 'react';
import { useWidth, niceTicks } from './StackChart.jsx';
import { monthName } from './PhasingChart.jsx';
import { sig } from '../format.js';
import { itShape, itInstalledByMonth, monthOf } from '../engine/context.js';

// Load graphs on the Load page (owner, 2026-12-21; OPEN-QUESTIONS 357): the ramp as the buildings arrive, and one year of
// IT load at full build. Drawing only: the numbers are the engine's own (context.js itInstalledByMonth and itShape).
// IT load only: cooling and losses depend on the option, so the facility load is not shown here.

const H = 260, L = 52, R = 12, T = 10, B = 30;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const mw = (v) => sig(v, 3);
const step = (x, y, a) => a.map((v, i) => `${i ? 'V' : `M${x(0).toFixed(1)},`}${y(v).toFixed(1)}H${x(i + 1).toFixed(1)}`).join('');

function Frame({ id, label, max, n, xTicks, children }) {
  const wrap = useRef(null);
  const W = useWidth(wrap, 640);
  const t = niceTicks(0, max, 4);
  const x = (i) => L + (i / n) * (W - L - R), y = (v) => T + (1 - v / (t.hi || 1)) * (H - T - B);
  return (
    <div ref={wrap} className="load-chart">
      <svg id={id} width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
        {t.ticks.map((v) => <g key={v}><line className="lc-grid" x1={L} x2={W - R} y1={y(v)} y2={y(v)} /><text className="lc-tick" x={L - 6} y={y(v) + 4} textAnchor="end">{v.toLocaleString('en-GB')}</text></g>)}
        <text className="lc-tick" x={4} y={H - 8}>MW</text>
        {xTicks.map((k, i) => (i && x(k.at) - x(xTicks[i - 1].at) < 24 ? null : <text key={k.at} className="lc-tick" x={x(k.at)} y={H - 8}>{k.text}</text>))}
        {children(x, y)}
      </svg>
    </div>
  );
}

export default function LoadCharts({ norm }) {
  const data = useMemo(() => {
    const phases = (norm.load.phases || []).filter((p) => Number(p.itMW) > 0);
    if (!phases.length) return null;
    const start = norm.project.analysisStart;
    const last = Math.max(...phases.map((p) => monthOf(norm, p.date)));
    const n = Math.max(24, Math.ceil((last + (Number(norm.load.rampMonths) || 0) + 13) / 12) * 12);
    const installed = Array.from(itInstalledByMonth(norm, n));
    const full = phases.reduce((s, p) => s + Number(p.itMW), 0);
    const shape = itShape(norm, norm.project.seed);
    const avgShape = shape.reduce((a, v) => a + v, 0) / shape.length;
    const days = Array.from({ length: 365 }, (_, d) => {
      let lo = Infinity, hi = -Infinity, sum = 0;
      for (let h = d * 24; h < d * 24 + 24; h++) { const v = shape[h] * full; sum += v; if (v < lo) lo = v; if (v > hi) hi = v; }
      return { lo, hi, avg: sum / 24 };
    });
    let d0 = 0;
    const months = DAYS.map((len, i) => { const part = days.slice(d0, d0 + len); const out = { name: MONTHS[i], at: d0, lo: Math.min(...part.map((q) => q.lo)), hi: Math.max(...part.map((q) => q.hi)), avg: part.reduce((s, q) => s + q.avg, 0) / len }; d0 += len; return out; });
    return { start, n, installed, used: installed.map((v) => v * avgShape), full, avgShape, days, months };
  }, [norm]);
  if (!data) return null;
  const { start, n, installed, used, full, avgShape, days, months } = data;
  const years = Array.from({ length: n / 12 }, (_, i) => i * 12);
  return (
    <div className="load-charts">
      <h3>Load as the buildings arrive</h3>
      <p className="note"><span className="lc-key lc-installed" aria-hidden="true" /> IT installed, after the ramp <span className="lc-key lc-used" aria-hidden="true" /> average IT drawn ({Math.round(avgShape * 100)} % of installed). Planned dates; a run may start a building later.</p>
      <Frame id="load-ramp-chart" label={`IT load by month from ${monthName(start, 0)}: installed rising to ${mw(installed[n - 1])} MW by ${monthName(start, n - 1)}. The table below has the figures.`} max={Math.max(...installed)} n={n} xTicks={years.map((m) => ({ at: m, text: monthName(start, m).slice(-4) }))}>
        {(x, y) => <><path className="lc-installed" d={step(x, y, installed)} /><path className="lc-used" d={step(x, y, used)} /></>}
      </Frame>
      <details><summary>The ramp as a table</summary>
        <table className="mini"><thead><tr><th scope="col">From</th><th scope="col">IT installed, MW</th><th scope="col">Average drawn, MW</th></tr></thead>
          <tbody>{years.map((m) => <tr key={m}><th scope="row">{monthName(start, m)}</th><td>{mw(installed[m])}</td><td>{mw(used[m])}</td></tr>)}</tbody></table>
      </details>
      <h3>One year at full build</h3>
      <p className="note"><span className="lc-key lc-used" aria-hidden="true" /> daily average <span className="lc-key lc-band" aria-hidden="true" /> lowest to highest hour of each day. {mw(full)} MW of IT installed; the load shape above; IT only, without cooling or losses.</p>
      <Frame id="load-year-chart" label={`IT load over one year at full build: daily average about ${mw(full * avgShape)} MW, hours from ${mw(Math.min(...days.map((d) => d.lo)))} to ${mw(Math.max(...days.map((d) => d.hi)))} MW. The table below has the figures.`} max={full} n={365} xTicks={months.map((m) => ({ at: m.at, text: m.name }))}>
        {(x, y) => <>
          <path className="lc-band" d={`M${days.map((d, i) => `${x(i + 0.5).toFixed(1)},${y(d.hi).toFixed(1)}`).join('L')}L${days.map((d, i) => `${x(i + 0.5).toFixed(1)},${y(d.lo).toFixed(1)}`).reverse().join('L')}Z`} />
          <path className="lc-used" d={`M${days.map((d, i) => `${x(i + 0.5).toFixed(1)},${y(d.avg).toFixed(1)}`).join('L')}`} />
        </>}
      </Frame>
      <details><summary>The year as a table</summary>
        <table className="mini"><thead><tr><th scope="col">Month</th><th scope="col">Lowest hour, MW</th><th scope="col">Average, MW</th><th scope="col">Highest hour, MW</th></tr></thead>
          <tbody>{months.map((m) => <tr key={m.name}><th scope="row">{m.name}</th><td>{mw(m.lo)}</td><td>{mw(m.avg)}</td><td>{mw(m.hi)}</td></tr>)}</tbody></table>
      </details>
    </div>
  );
}
