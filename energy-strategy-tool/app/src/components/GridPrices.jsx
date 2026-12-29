import React, { useMemo } from 'react';
import { LineChart, HeatMap, Bars } from './charts.jsx';
import { GRID_PRICES, PRICE_META } from '../data/grid-prices.js';
import { COUNTRIES } from '../engine/defaults.js';

// Real grid prices for the site's country (owner, 2026-12-22: "show me grid prices for that country... a bit more
// visual"). Past day-ahead wholesale prices, bundled with the program (tools/make-grid-prices.py): for reference only.
// A run reads them only when grid.realPrices is ticked (2026-12-28, OPEN-QUESTIONS 417); the page says which.

const BLUE = '#3987e5', AQUA = '#199e70', ORANGE = '#d95926';
const HOURS = Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, '0')}:00`);
const HOUR_TICKS = [0, 6, 12, 18, 23].map((h) => ({ at: h, text: HOURS[h] }));
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const eur = (v) => { const x = Math.round(v) || 0; return `${x < 0 ? '−' : ''}€${Math.abs(x).toLocaleString('en-GB')}`; };
const longDate = (s) => { const [y, m, d] = s.split('-').map(Number); return `${d} ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m - 1]} ${y}`; };

function Tile({ value, label, sub = null }) {
  return <div className="gp-tile"><dd>{value}</dd><dt>{label}{sub ? <span className="gp-sub">{sub}</span> : null}</dt></div>;
}

export default function GridPrices({ country, used = false }) {
  const d = GRID_PRICES[country], name = COUNTRIES[country].name;
  const ranking = useMemo(() => Object.entries(GRID_PRICES).map(([k, v]) => ({ key: k, name: COUNTRIES[k] ? COUNTRIES[k].name : k, value: v.years[v.full].avg })).sort((a, b) => b.value - a.value), []);
  if (!d) return <div className="gp wide"><h3>Grid prices in {name}</h3><p className="note">No published hourly market prices for {name} in the source used.</p></div>;
  const full = d.years[d.full], now = d.years[String(Number(d.full) + 1)];
  const mid = ranking.map((r) => r.value).sort((a, b) => a - b), median = mid.length % 2 ? mid[(mid.length - 1) / 2] : (mid[mid.length / 2 - 1] + mid[mid.length / 2]) / 2;
  const gap = full.avg - median, months = d.months.map(([m]) => `${MONTHS[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}`);
  const yearTicks = d.months.map(([m], i) => (m.endsWith('-01') ? { at: i, text: m.slice(0, 4) } : null)).filter(Boolean);
  // The top and bottom hundredth are left off: a few extreme hours would flatten the rest.
  const curveValues = d.duration.slice(1, -1), curve = curveValues.map((_, i) => `${i + 1} % of hours`);
  return (
    <div className="gp wide" id="grid-prices">
      <h3>Grid prices in {name}</h3>
      <p className="note">Real day-ahead wholesale prices, to {longDate(PRICE_META.last)}. Network charges, levies and taxes are not in them.</p>
      <dl className="gp-tiles">
        <Tile value={eur(full.avg)} label={`per MWh, average in ${d.full}`} />
        {now ? <Tile value={eur(now.avg)} label={`per MWh, ${Number(d.full) + 1} so far`} sub={`${now.avg >= full.avg ? '▲ up' : '▼ down'} ${Math.abs(Math.round((now.avg / full.avg - 1) * 100))} % on ${d.full}`} /> : null}
        <Tile value={`${gap >= 0 ? '+' : '−'}${eur(Math.abs(gap))}`} label="against the middle European country" sub={`${d.full}; the middle is ${eur(median)}`} />
        <Tile value={full.neg.toLocaleString('en-GB')} label={`hours below zero in ${d.full}`} />
        <Tile value={`${eur(full.p5)} to ${eur(full.p95)}`} label={`usual range in ${d.full}`} sub="9 hours in 10" />
      </dl>
      <LineChart id="gp-months" title="Month by month" unit="€/MWh" zero x={months} xTicks={yearTicks} xName="Month" series={[{ name: 'Monthly average', color: BLUE, values: d.months.map((m) => m[1]) }]} label={`Average day-ahead price in ${name} by month`} />
      <div className="ch-pair">
        <LineChart id="gp-day" title={`Through the day, ${d.full}`} unit="€/MWh" zero x={HOURS} xTicks={HOUR_TICKS} xName="Hour" label={`Average price by hour of the day in ${name} in ${d.full}`}
          series={[{ name: 'Whole year', color: BLUE, values: d.day.year }, { name: 'Summer', color: AQUA, values: d.day.summer }, { name: 'Winter', color: ORANGE, values: d.day.winter }]} />
        <HeatMap id="gp-heat" title={`Month and hour, ${d.full}`} unit="€/MWh" rows={MONTHS} cols={HOURS} values={d.map} label={`Average price by month and hour of the day in ${name} in ${d.full}`} />
        <LineChart id="gp-duration" title={`Hours ordered by price, ${d.full}`} note="How much of the year the price is at least this high; the most extreme 1 % at each end is left off" unit="€/MWh" zero step x={curve} xTicks={[1, 25, 50, 75, 99].map((p) => ({ at: p - 1, text: `${p} %` }))} xName="Share of hours" series={[{ name: 'Price', color: BLUE, values: curveValues }]} label={`Price duration curve for ${name} in ${d.full}`} />
        <Bars id="gp-rank" title={`Against other countries, ${d.full}`} unit="€/MWh" items={ranking} picked={country} />
      </div>
      <p className="note">Source: <a href={PRICE_META.url} target="_blank" rel="noreferrer">Ember, European wholesale electricity price data</a> (CC BY 4.0), from ENTSO-E and the British and Irish market operators; accessed {longDate(PRICE_META.accessed)}.</p>
      {used ? <p className="note" id="gp-used"><strong>The simulation uses these prices.</strong> It keeps the {d.full} average, peaks, low hours and daily pattern, laid over the weather of the run, and adds {eur(COUNTRIES[country].adder)}/MWh of charges.</p> : <p className="gp-warn"><strong>The simulation does not use these prices.</strong> It builds its own price profile for {name}: an average of {eur(COUNTRIES[country].price)}/MWh plus {eur(COUNTRIES[country].adder)}/MWh of charges (network, levies and taxes, system services; built-in figures, not independently checked), unless you enter your own below.</p>}
    </div>
  );
}
