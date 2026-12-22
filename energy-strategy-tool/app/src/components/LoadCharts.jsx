import React, { useMemo, useRef } from 'react';
import { useWidth, niceTicks } from './StackChart.jsx';
import { monthName } from './PhasingChart.jsx';
import { LineChart } from './charts.jsx';
import { sig } from '../format.js';
import { itShape, itInstalledByMonth, monthOf, resolveCountry } from '../engine/context.js';
import { getProfiles, pueProfile } from '../engine/profiles.js';
import { applyWeather } from '../engine/weather.js';
import { PUE_SHAPE } from '../engine/defaults.js';

// Load graphs on the Load page (owner, 2026-12-21 and 2026-12-22): the ramp as the buildings arrive, beside the first
// inputs, and how the load moves through a day at full build. Drawing only: the numbers are the engine's own (context.js
// itInstalledByMonth and itShape, profiles.js pueProfile), summed by hour of the day.

const H = 280, L = 52, R = 12, T = 10, B = 30;
const mw = (v) => sig(v, 3);
const step = (x, y, a) => a.map((v, i) => `${i ? 'V' : `M${x(0).toFixed(1)},`}${y(v).toFixed(1)}H${x(i + 1).toFixed(1)}`).join('');
const HOURS = Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, '0')}:00`);
const HOUR_TICKS = [0, 6, 12, 18, 23].map((h) => ({ at: h, text: HOURS[h] }));
const BLUE = '#3987e5', AQUA = '#199e70', ORANGE = '#d95926';

const phasesOf = (norm) => (norm.load.phases || []).filter((p) => Number(p.itMW) > 0);

export function RampChart({ norm }) {
  const wrap = useRef(null);
  const W = useWidth(wrap, 480);
  const data = useMemo(() => {
    const phases = phasesOf(norm);
    if (!phases.length) return null;
    const last = Math.max(...phases.map((p) => monthOf(norm, p.date)));
    const n = Math.max(24, Math.ceil((last + (Number(norm.load.rampMonths) || 0) + 13) / 12) * 12);
    const installed = Array.from(itInstalledByMonth(norm, n));
    const shape = itShape(norm, norm.project.seed);
    const avgShape = shape.reduce((a, v) => a + v, 0) / shape.length;
    return { start: norm.project.analysisStart, n, installed, used: installed.map((v) => v * avgShape), avgShape };
  }, [norm]);
  const { start, n, installed, used, avgShape } = data || { n: 24, installed: [0], used: [0] };
  const t = niceTicks(0, Math.max(...installed, 1), 4);
  const x = (i) => L + (i / n) * (W - L - R), y = (v) => T + (1 - v / (t.hi || 1)) * (H - T - B);
  const years = Array.from({ length: n / 12 }, (_, i) => i * 12);
  return (
    <div className="load-charts" ref={wrap}>
      <h3>Load as the buildings arrive</h3>
      {data ? <>
        <p className="note"><span className="lc-key lc-installed" aria-hidden="true" /> IT installed, after the ramp <span className="lc-key lc-used" aria-hidden="true" /> average IT drawn ({Math.round(avgShape * 100)} % of installed). Planned dates; a run may start a building later.</p>
        <div className="load-chart">
          <svg id="load-ramp-chart" width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`IT load by month from ${monthName(start, 0)}: installed rising to ${mw(installed[n - 1])} MW by ${monthName(start, n - 1)}. The table below has the figures.`}>
            {t.ticks.map((v) => <g key={v}><line className="lc-grid" x1={L} x2={W - R} y1={y(v)} y2={y(v)} /><text className="lc-tick" x={L - 6} y={y(v) + 4} textAnchor="end">{v.toLocaleString('en-GB')}</text></g>)}
            <text className="lc-tick" x={4} y={H - 8}>MW</text>
            {years.map((m, i) => (i && x(m) - x(years[i - 1]) < 30 ? null : <text key={m} className="lc-tick" x={x(m)} y={H - 8}>{monthName(start, m).slice(-4)}</text>))}
            <path className="lc-installed" d={step(x, y, installed)} /><path className="lc-used" d={step(x, y, used)} />
          </svg>
        </div>
        <details><summary>The ramp as a table</summary>
          <table className="mini"><thead><tr><th scope="col">From</th><th scope="col">IT installed, MW</th><th scope="col">Average drawn, MW</th></tr></thead>
            <tbody>{years.map((m) => <tr key={m}><th scope="row">{monthName(start, m)}</th><td>{mw(installed[m])}</td><td>{mw(used[m])}</td></tr>)}</tbody></table>
        </details>
      </> : <p className="note">Enter the IT load to see the graph.</p>}
    </div>
  );
}

const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

// The 24-hour profiles at full build.
function dayProfiles(norm) {
  const phases = phasesOf(norm);
  if (!phases.length) return null;
  const full = phases.reduce((s, p) => s + Number(p.itMW), 0);
  const shape = itShape(norm, norm.project.seed);
  const prof = applyWeather(getProfiles(resolveCountry(norm), norm.project.seed, norm.project.lat), norm);
  const cool = pueProfile(PUE_SHAPE, prof, Number(norm.load.pueAnnual), Number(norm.load.pueMax));
  const cf = norm.load.coolingFactor ?? 1, anc = norm.load.ancillaryFrac * full;
  const month = []; MONTH_DAYS.forEach((len, m) => { for (let d = 0; d < len; d++) month.push(m); });
  let hot = 0, best = -Infinity;
  for (let d = 0; d < 365; d++) { let s = 0; for (let h = 0; h < 24; h++) s += prof.temp[d * 24 + h]; if (s > best) { best = s; hot = d; } }
  // The southern half of the world has its summer in December to February.
  const south = norm.project.lat < 0, warm = south ? [11, 0, 1] : [5, 6, 7], cold = south ? [5, 6, 7] : [11, 0, 1];
  const by = (keep, value) => HOURS.map((_, h) => { let s = 0, c = 0; for (let d = 0; d < 365; d++) if (keep(d)) { s += value(d * 24 + h); c++; } return s / c; });
  const it = (h) => shape[h] * full, demand = (h) => it(h) * (1 + cool.coolFrac[h] * cf + cool.lossFrac) + anc;
  const sets = [['Winter day', BLUE, (d) => cold.includes(month[d])], ['Summer day', AQUA, (d) => warm.includes(month[d])], ['Hottest day', ORANGE, (d) => d === hot]];
  const three = (value) => sets.map(([name, color, keep]) => ({ name, color, values: by(keep, value) }));
  const lo = HOURS.map((_, h) => { let v = Infinity; for (let d = 0; d < 365; d++) v = Math.min(v, it(d * 24 + h)); return v; });
  const hi = HOURS.map((_, h) => { let v = -Infinity; for (let d = 0; d < 365; d++) v = Math.max(v, it(d * 24 + h)); return v; });
  return {
    full,
    it: [{ name: 'Weekday', color: BLUE, values: by((d) => d % 7 < 5, it) }, { name: 'Weekend day', color: ORANGE, values: by((d) => d % 7 >= 5, it), dash: true }],
    band: { name: 'Lowest to highest of the year', lo, hi },
    demand: three(demand), pue: three((h) => demand(h) / it(h)), temp: three((h) => prof.temp[h]),
  };
}

export default function DayCharts({ norm }) {
  const d = useMemo(() => dayProfiles(norm), [norm]);
  if (!d) return null;
  const common = { x: HOURS, xTicks: HOUR_TICKS, xName: 'Hour' };
  return (
    <div className="load-days">
      <h3>A day at full build</h3>
      <p className="note">{mw(d.full)} MW of IT installed, the load shape and PUE entered on this page. Averages by hour of the day. The axes do not start at zero, so the movement shows.</p>
      <div className="ch-pair">
        <LineChart id="day-it" title="IT load" unit="MW" series={d.it} band={d.band} label="IT load through a day, weekdays and weekend days" {...common} />
        <LineChart id="day-demand" title="Whole facility demand" note="IT, cooling and other loads" unit="MW" series={d.demand} label="Facility demand through a winter, summer and the hottest day" {...common} />
        <LineChart id="day-pue" title="PUE" unit="ratio" digits={3} series={d.pue} label="PUE through a winter, summer and the hottest day" {...common} />
        <LineChart id="day-temp" title="Outside temperature" unit="°C" series={d.temp} label="Outside temperature through a winter, summer and the hottest day" {...common} />
      </div>
    </div>
  );
}
