import React, { useMemo, useRef, useState } from 'react';
import { useWidth, niceTicks } from '../stepChart.jsx';
import { monthName } from '../PhasingChart.jsx';
import { sig } from '../../format.js';
import { Icon, CLASS_ICON } from './icons.jsx';
import { itInstalledByMonth, gridCapByMonth, monthOf } from '../../engine/context.js';
import { COUNTRIES, EQUIPMENT_CLASSES, EQUIPMENT_BASE, instantTech, TECH_TICKS, techTicked, realismOn } from '../../engine/defaults.js';
import { weightsInUse } from '../weightsInUse.js';


// The picture at the top of each input page (owner, 2026-12-22: "some more visual sort of cues and graphics ... or
// schematics or diagrams during the input section to help guide a new user and also a client"). One plain sentence, one
// line under it, and a drawing of what the inputs on the page mean, which follows them as they change. Drawing only: the
// figures are the inputs, or the engine's own small sums (context.js); nothing here is read by a run.

const mw = (v) => `${sig(v, 4)} MW`;
const pc = (f) => `${Math.round(f * 100)} %`;
const plural = (n, one, many = `${one}s`) => `${n} ${String(n) === '1' ? one : many}`;
const inCountry = (c) => (/^(United|Netherlands|Czech R)/.test(c) ? `the ${c}` : c);
const ym = (d) => monthName(d, 0);

// ---- Project: how the tool works, with the study's own figures; each step opens its page ----
function HowItWorks({ norm, country, combos, nTech, onGo }) {
  const n = norm.load.phases.length, g = norm.grid;
  const steps = [
    ['project', 'pin', 'Place', country, 'Sets the weather, prices and rules'],
    ['load', 'building', 'Load', `${mw(norm.load.itMW)} of IT`, `${plural(n, 'building')}, the first in ${ym(norm.load.phases[0].date)}`],
    ['grid', 'grid', 'Grid', `${mw(g.fullMW)} from ${ym(g.fullDate)}`, `${mw(g.nowMW)} at the start`],
    ['choices', 'mix', 'Ways to power it', plural(nTech, 'technology', 'technologies'), `${combos} combinations to try`],
    ['results', 'rank', 'Results', 'A ranked list', 'By cost, carbon, delay and ease of building'],
  ];
  return (
    <ol className="hw">
      {steps.map(([page, icon, k, main, sub], i) => (
        <li key={page}><button type="button" className="hw-step" onClick={() => onGo(page)} aria-label={`${i + 1}. ${k}: ${main}. ${sub}. Open the ${page === 'results' ? 'Results' : k} page`}>
          <Icon name={icon} size={30} /><span className="hw-k">{i + 1}. {k}</span><strong>{main}</strong><span className="hw-sub">{sub}</span>
        </button></li>
      ))}
    </ol>
  );
}

// ---- Load: where the power goes ----
function PowerFlow({ norm }) {
  const wrap = useRef(null), W = useWidth(wrap, 700);
  const L = norm.load, it = Number(L.itMW), f = Number(L.pueAnnual) + (Number(L.ancillaryFrac) || 0), share = 1 / f, avg = it * f, peak = it * (Number(L.pueMax) + (Number(L.ancillaryFrac) || 0));
  const n = L.phases.length, small = W < 560, H = small ? 226 : 184;
  const x0 = small ? 84 : 150, x1 = small ? W - 142 : Math.min(W * 0.46, W - 330), T = 8, band = small ? 100 : 120, h1 = band * share, h2 = Math.max(2, band - h1), gap = small ? 74 : 40;
  const y2 = T + h1 + gap, mid = (x0 + x1) / 2;
  const flow = (a, ah, b) => `M${x0},${a}C${mid},${a} ${mid},${b} ${x1},${b}V${b + ah}C${mid},${b + ah} ${mid},${a + ah} ${x0},${a + ah}Z`;
  const cols = Math.min(n, small ? 5 : 10), rows = Math.ceil(n / cols), bw = small ? 20 : Math.max(26, Math.min(44, (W - x1 - 14) / cols - 5)), bh = rows > 2 ? 15 : rows > 1 ? 24 : 38;
  const each = n ? Number(L.phases[0].itMW) : 0, same = L.phases.every((p) => Math.abs(Number(p.itMW) - each) < 0.01);
  const names = same ? `${n} × ${sig(each, 3)} MW` : plural(n, 'building');
  return (
    <div className="pg-draw">
      <div className="ch-plot" ref={wrap}><svg id="guide-load" width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Where the power goes: of ${mw(avg)} with all the IT running, ${pc(share)} reaches the IT in ${plural(n, 'building')} and ${pc(1 - share)} goes to cooling, electrical losses and other loads.`}>
        <defs><pattern id="pg-hatch-o" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="#d95926" fillOpacity="0.32" /><line x1="0" y1="0" x2="0" y2="7" stroke="#d95926" strokeWidth="2.5" /></pattern></defs>
        <rect x={x0 - 8} y={T - 4} width="8" height={band + 8} rx="2" className="pg-bus" />
        <path d={flow(T, h1, T)} fill="#3987e5" fillOpacity="0.55" />
        <path d={flow(T + h1, h2, y2)} fill="url(#pg-hatch-o)" />
        <svg x={small ? 21 : 58} y={T + band / 2 - 46} width="34" height="34" viewBox="0 0 24 24" className="gi">{<path d="M13 3 5.5 13.5H11L10 21l8-11h-5.5z" />}</svg>
        <text x={small ? 38 : 75} y={T + band / 2 + 8} textAnchor="middle" className="pg-t1" style={small ? { fontSize: 12 } : undefined}>{sig(avg, 4)} MW</text>
        <text x={small ? 38 : 75} y={T + band / 2 + 25} textAnchor="middle" className="pg-t2">{small ? 'in' : 'into the campus'}</text>
        <text x={x1 + 14} y={T + 15} className="pg-t1">{pc(share)} to the IT</text>
        <text x={x1 + 14} y={T + 32} className="pg-t2">{names}</text>
        {L.phases.map((p, i) => { const c = i % cols, r = Math.floor(i / cols), bx = x1 + 14 + c * (bw + 4), by = T + 42 + r * (bh + 7); return <g key={i} className="pg-hall"><rect x={bx} y={by + 5} width={bw} height={bh - 3} rx="1.5" /><path d={`M${bx + 3},${by + 5}v-4h5v4M${bx + bw - 9},${by + 5}v-4h5v4M${bx + 4},${by + 5 + (bh - 3) / 2}h${bw - 8}`} /></g>; })}
        <text x={x1 + 14} y={y2 + Math.max(14, h2 / 2 - 2)} className="pg-t1">{pc(1 - share)} {small ? 'the rest' : 'to everything else'}</text>
        {small ? <><text x={x1 + 14} y={y2 + Math.max(14, h2 / 2 - 2) + 16} className="pg-t2">cooling, losses,</text><text x={x1 + 14} y={y2 + Math.max(14, h2 / 2 - 2) + 31} className="pg-t2">other loads</text></>
          : <text x={x1 + 14} y={y2 + Math.max(14, h2 / 2 - 2) + 17} className="pg-t2">cooling, electrical losses, other loads</text>}
      </svg></div>
      <dl className="pg-facts">
        <div><dt>IT at full build</dt><dd>{mw(it)}</dd></div>
        <div><dt>Drawn on an average day, all IT running</dt><dd>{mw(avg)}</dd></div>
        <div><dt>Drawn on the hottest day</dt><dd>{mw(peak)}</dd></div>
      </dl>
    </div>
  );
}

// ---- Grid: what can supply the campus, and the gap between the grid and the load ----
function supplyRows(norm) {
  const g = norm.grid, u = norm.utilities, start = norm.project.analysisStart, ppa = !!u.ppaInclude;
  const rows = [
    { key: 'grid', icon: 'grid', name: 'National grid', on: g.fullMW > 0, state: g.fullMW > 0 ? `${mw(g.nowMW)} now, ${mw(g.fullMW)} from ${ym(g.fullDate)}` : 'No connection' },
    { key: 'gas', icon: 'flame', name: 'Gas network', on: u.gasAvailable === 'Yes', unsure: u.gasAvailable === 'Unknown', state: u.gasAvailable === 'Yes' ? `Available from ${monthName(start, Number(u.gasDateMonths) || 0)}` : u.gasAvailable === 'No' ? 'Not available' : 'Not known yet' },
    { key: 'ppa', icon: 'contract', name: 'Green power contract (PPA)', on: ppa, state: ppa ? `${{ wind: 'Wind', solar: 'Solar', hybrid: 'Wind and solar' }[u.ppaType] || u.ppaType}, ${u.ppaCoverage} % of the energy, over the grid` : 'Not included' },
  ];
  if (u.hydrogenAvailable && u.hydrogenAvailable !== 'No') rows.push({ key: 'h2', icon: 'h2', name: 'Hydrogen', on: u.hydrogenAvailable === 'Yes', unsure: u.hydrogenAvailable !== 'Yes', state: u.hydrogenAvailable === 'Yes' ? 'Available' : String(u.hydrogenAvailable) });
  return rows;
}
function SupplyPicture({ norm, need }) {
  const rows = supplyRows(norm);
  return (
    <figure className="pg-fig" aria-labelledby="guide-supply-h">
      <figcaption id="guide-supply-h"><strong>What can feed the campus</strong></figcaption>
      <div className="sup" id="guide-supply">
        <ul className="sup-rows">
          {rows.map((r) => <li key={r.key} className={r.on ? 'on' : r.unsure ? 'unsure' : 'off'} data-supply={r.key} data-on={r.on ? 'yes' : 'no'}><Icon name={r.icon} size={26} /><span><strong>{r.name}</strong><span className="sup-state"><b aria-hidden="true">{r.on ? '✓' : r.unsure ? '?' : '✕'}</b> {r.state}</span></span></li>)}
        </ul>
        <div className="sup-campus"><Icon name="building" size={34} /><strong>Campus</strong><span>needs up to</span><strong>{mw(need)}</strong></div>
      </div>
      <p className="ch-read">A solid line is open to the run; a dashed one is not. Plant on the site is picked on the Choices page.</p>
    </figure>
  );
}
export function gapOf(norm) {
  const phases = norm.load.phases.filter((p) => Number(p.itMW) > 0); if (!phases.length) return null;
  const last = Math.max(monthOf(norm, norm.grid.fullDate), ...phases.map((p) => monthOf(norm, p.date)));
  const n = Math.max(24, Math.ceil((last + (Number(norm.load.rampMonths) || 0) + 7) / 12) * 12);
  const f = Number(norm.load.pueMax) + (Number(norm.load.ancillaryFrac) || 0);
  const need = Array.from(itInstalledByMonth(norm, n), (v) => v * f), grid = Array.from(gridCapByMonth(norm, n));
  let worst = 0, at = 0; need.forEach((v, m) => { const d = v - grid[m]; if (d > worst + 1e-6) { worst = d; at = m; } });
  const first = need.findIndex((v, m) => v > grid[m] + 0.05);
  return { n, need, grid, worst, at, first, full: need[n - 1], fullGrid: grid[n - 1], dates: phases.map((p) => monthOf(norm, p.date)) };
}
function GapChart({ norm, gap }) {
  const wrap = useRef(null), W = useWidth(wrap, 480), H = 190, L = 48, R = 10, T = 30, B = 24;
  const { n, need, grid, dates } = gap, start = norm.project.analysisStart;
  const t = niceTicks(0, Math.max(...need, ...grid, 1), 4), x = (i) => L + (i / n) * (W - L - R), y = (v) => T + (1 - v / (t.hi || 1)) * (H - T - B);
  const step = (a) => a.map((v, i) => `${i ? 'V' : `M${x(0).toFixed(1)},`}${y(v).toFixed(1)}H${x(i + 1).toFixed(1)}`).join('');
  const short = need.map((v, m) => (v > grid[m] ? `M${x(m).toFixed(1)},${y(v).toFixed(1)}H${(x(m + 1) + 0.3).toFixed(1)}V${y(grid[m]).toFixed(1)}H${x(m).toFixed(1)}Z` : '')).join('');
  const years = Array.from({ length: n / 12 }, (_, i) => i * 12), every = Math.max(1, Math.ceil(34 / ((W - L - R) / (n / 12))));
  const shown = []; dates.forEach((m, i) => { const px = x(m), l = shown[shown.length - 1]; if (l && px - l.px < 15) l.to = i + 1; else shown.push({ px, from: i + 1, to: i + 1 }); });
  return (
    <figure className="pg-fig">
      <figcaption><strong>The grid against the load</strong> <span className="ch-unit">MW, hottest day</span></figcaption>
      <p className="ch-legend"><span><i className="ch-key" style={{ borderTopColor: '#3987e5' }} aria-hidden="true" />Needed</span><span><i className="ch-key" style={{ borderTopColor: '#2fb187', borderTopStyle: 'dashed' }} aria-hidden="true" />Grid connection</span><span><i className="ch-key pg-key-gap" aria-hidden="true" />Gap to fill</span></p>
      <div ref={wrap} className="ch-plot"><svg id="guide-gap" width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Power needed against the grid connection by month from ${monthName(start, 0)}. ${gap.worst > 0.05 ? `Largest gap ${mw(gap.worst)}, first reached in ${monthName(start, gap.at)}.` : 'The grid covers the load in every month.'} At full build ${mw(gap.full)} is needed and the grid gives ${mw(gap.fullGrid)}.`}>
        <defs><pattern id="pg-hatch-g" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="#d95926" fillOpacity="0.22" /><line x1="0" y1="0" x2="0" y2="7" stroke="#d95926" strokeWidth="2" /></pattern></defs>
        {t.ticks.map((v) => <g key={v}><line className="lc-grid" x1={L} x2={W - R} y1={y(v)} y2={y(v)} /><text className="lc-tick" x={L - 6} y={y(v) + 4} textAnchor="end">{v.toLocaleString('en-GB')}</text></g>)}
        {years.map((m, i) => (i % every ? null : <text key={m} className="lc-tick" x={x(m)} y={H - 6} textAnchor={i ? 'middle' : 'start'}>{monthName(start, m).slice(-4)}</text>))}
        <path d={short} fill="url(#pg-hatch-g)" />
        <path d={step(grid)} fill="none" stroke="#2fb187" strokeWidth="2.5" strokeDasharray="6 4" />
        <path d={step(need)} fill="none" stroke="#3987e5" strokeWidth="2.5" />
        {shown.map((s) => <g key={s.from}><line x1={s.px} x2={s.px} y1={T - 8} y2={H - B} className="pg-date" /><rect x={s.px - 7} y={T - 22} width="14" height="14" rx="2" className="pg-num" /><text x={s.px} y={T - 11.5} textAnchor="middle" className="pg-numt">{s.from}</text></g>)}
      </svg></div>
      <p className="ch-read">{gap.worst > 0.05 ? <><strong>Largest gap: {mw(gap.worst)}</strong>, from {monthName(start, gap.at)}. </> : <strong>No gap: the grid covers every month. </strong>}Numbers mark the buildings as they arrive{shown.length < dates.length ? '; close ones share a mark' : ''}.</p>
    </figure>
  );
}

// ---- Economics: what a unit of power costs, and later money counted as today's ----
function CostParts() {
  const parts = [['crane', 'Build', 'plant and connection'], ['bolt', 'Energy', 'grid power and fuel'], ['tools', 'Upkeep', 'service and spares'], ['cloud', 'Carbon', 'price of emissions']];
  return (
    <figure className="pg-fig">
      <figcaption><strong>What is counted</strong></figcaption>
      <ul className="cp">{parts.map(([i, k, s], n) => <li key={k}>{n ? <b className="cp-op" aria-hidden="true">+</b> : null}<span className="cp-tile"><Icon name={i} size={28} /><strong>{k}</strong><span>{s}</span></span></li>)}
        <li className="cp-sum"><b className="cp-op" aria-hidden="true">=</b><span className="cp-tile"><Icon name="price" size={28} /><strong>Cost per MWh</strong><span>one figure to compare</span></span></li></ul>
    </figure>
  );
}
function DiscountChart({ norm }) {
  const wrap = useRef(null), W = useWidth(wrap, 460), H = 168, N = Math.max(1, Math.min(60, Math.round(norm.economics.periodYears))), r = Number(norm.economics.wacc) || 0;
  const v = Array.from({ length: N }, (_, i) => (1 + r) ** -(i + 1)), max = Math.max(1, ...v), L = 4, T = 22, B = 22, bw = (W - 2 * L) / N, y = (a) => T + (1 - a / max) * (H - T - B);
  const lab = [0, Math.round(N / 2) - 1, N - 1].filter((i, k, a) => i >= 0 && a.indexOf(i) === k), e = (a) => `€${a.toFixed(2)}`;
  return (
    <figure className="pg-fig">
      <figcaption><strong>What €1 of running cost in a later year counts for today</strong></figcaption>
      <div ref={wrap} className="ch-plot"><svg id="guide-discount" width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`At ${sig(r * 100, 3)} % a year, €1 spent in year 1 counts as ${e(v[0])} today, and in year ${N} as ${e(v[N - 1])}.`}>
        {v.map((a, i) => <rect key={i} x={L + i * bw + 1} y={y(a)} width={Math.max(1, bw - 2)} height={H - B - y(a)} rx="1.5" fill={lab.includes(i) ? '#3987e5' : '#255f9a'} />)}
        {lab.map((i) => { const a = i === 0 ? 'start' : i === N - 1 ? 'end' : 'middle', px = i === 0 ? L + 1 : i === N - 1 ? W - L - 1 : L + (i + 0.5) * bw; return <g key={i}><text x={px} y={y(v[i]) - 6} textAnchor={a} className="pg-t1">{e(v[i])}</text><text x={px} y={H - 6} textAnchor={a} className="lc-tick">year {i + 1}</text></g>; })}
      </svg></div>
    </figure>
  );
}

// ---- Requirements: what happens when the grid fails, and what matters most ----
function Units({ topology, block, every }) {
  const n = Math.max(1, Math.min(12, Math.round(block) || 10)), spare = topology === '2N' ? n : topology === 'N' ? 0 : 1;
  const u = (k, s) => <span key={k} className={`un${s ? ' un-s' : ''}`} />;
  return (
    <>
      <span className="units" aria-hidden="true">{Array.from({ length: n }, (_, i) => u(i, false))}{spare ? <span className="un-gap" /> : null}{Array.from({ length: spare }, (_, i) => u(`s${i}`, true))}</span>
      <span>{topology === 'N' ? 'N: just the units needed, no spare' : topology === '2N' ? '2N: every unit has a full double (hatched)' : topology === 'catcher' ? `Catcher: one spare unit (hatched) for every ${every} groups of ${n}` : `N+1: one spare unit (hatched) for every ${n}`}</span>
    </>
  );
}
function Outage({ norm }) {
  const R = norm.requirements, back = Number(R.backedPct);
  return (
    <figure className="pg-fig">
      <figcaption><strong>If the grid fails</strong></figcaption>
      <ol className="out" id="guide-outage">
        <li><Icon name="grid" size={30} className="gi-off" /><strong>Grid lost</strong><span>{R.islanding === 'Yes' ? 'the site must also run with no grid at all' : 'a fault or a planned stop'}</span></li>
        <li><Icon name="battery" size={30} /><strong>{plural(sig(R.upsMin, 3), 'minute')} on battery</strong><span>until the backup plant is running</span></li>
        <li className="out-wide"><Icon name="engine" size={30} /><strong>{plural(sig(R.autonomyH, 3), 'hour')} on backup plant</strong><Units topology={R.topology} block={R.blockSize} every={R.catcherN} /></li>
        <li><Icon name="building" size={30} /><strong>{pc(back)} stays on</strong><span className="bk" aria-hidden="true"><i style={{ width: `${Math.max(0, Math.min(1, back)) * 100}%` }} /></span><span>of the critical load</span></li>
      </ol>
    </figure>
  );
}
function Priorities({ inputs }) {
  const w = weightsInUse(inputs), real = realismOn(inputs);
  const parts = [['cost', 'Cost', '#3987e5'], ['carbon', 'Carbon', '#199e70'], ['ttp', real ? 'Delay' : 'Time to power', '#9a6bd0'], ['deliverability', real ? 'Ease of building' : 'Deliverability', '#c9822b']];
  return (
    <figure className="pg-fig">
      <figcaption><strong>What matters most in the ranking</strong></figcaption>
      <ul className="pr" id="guide-weights">{parts.map(([k, name, c]) => <li key={k}><span className="pr-n">{name}</span><span className="pr-t" aria-hidden="true"><i style={{ width: `${w[k] * 100}%`, background: c }} /></span><strong>{pc(w[k])}</strong></li>)}</ul>
    </figure>
  );
}

// ---- Equipment: how long each kind takes to arrive ----
const SHORT = { gasRecipHs: 'Gas engines, high-speed', gasRecip: 'Gas engines, medium-speed', gasTurbine: 'Gas turbines, aeroderivative', gasTurbineCc: 'Gas turbines, combined cycle', chp: 'Gas CHP', fuelCell: 'Fuel cells', dieselPrime: 'HVO-diesel, prime', rented: 'Rented, gas', rentedHvo: 'Rented, HVO', backupHvo: 'Standby, HVO', backupDiesel: 'Standby, diesel', backupGas: 'Standby, gas', bess: 'Batteries', smr: 'Small nuclear (SMR)', hydrogen: 'Hydrogen plant' };
export function leadTimes(inputs) {
  const eq = inputs.equipment || {}, now = instantTech(inputs);
  return EQUIPMENT_CLASSES.map((id) => { const v = (k) => { const x = eq[id] && eq[id][k]; return x != null && Number.isFinite(Number(x)) ? Number(x) : Number(EQUIPMENT_BASE[id][k]) || 0; }; return { id, name: SHORT[id] || id, unit: v('unitMW'), months: v('planM') + (now.has(id) ? 0 : v('procM')) + v('buildM') }; }).sort((a, b) => a.months - b.months);
}
function LeadTimes({ inputs }) {
  const rows = useMemo(() => leadTimes(inputs), [inputs.equipment, inputs.settings && inputs.settings.instantEquipment]), max = Math.max(...rows.map((r) => r.months), 1); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <figure className="pg-fig">
      <figcaption><strong>From order to running</strong> <span className="ch-unit">months: delivery, building and any planning in the figures below; consents and the extra time of a large order come on top</span></figcaption>
      <ol className="lt" id="guide-lead">{rows.map((r) => <li key={r.id}><Icon name={CLASS_ICON[r.id]} size={20} /><span className="lt-n">{r.name}{r.unit ? <span className="lt-u"> {sig(r.unit, 2)} MW each</span> : null}</span><span className="lt-t" aria-hidden="true"><i style={{ width: `${(r.months / max) * 100}%` }} /></span><strong>{sig(r.months, 3)}</strong></li>)}</ol>
    </figure>
  );
}

// ---- Run: from every combination to a ranked list ----
function Funnel({ norm, count, cap, all }) {
  const s = norm.settings, search = s.sizingMethod === 'search' && s.searchCount > 0, n = (x) => Number(x).toLocaleString('en-GB');
  const tested = all ? count.total : Math.min(cap, count.total);
  const full = s.screeningModel === 'full';
  const steps = [
    [`${count.truncated ? 'More than ' : ''}${n(count.total)}`, 'combinations are possible'],
    [`${count.truncated && !s.sampleAboveCap ? 'All of them' : n(!s.sampleAboveCap ? count.total : tested)}`, full ? 'are run hour by hour, 8,760 hours a year' : 'are run on sample days, the best on the full year'],
    ...(search ? [[`Up to ${n(s.searchCount)}`, 'other sizes are tried for the best mixes']] : []),
    ['1 list', 'ranked by your priorities; nothing is hidden'],
  ];
  return (
    <ol className="fn" id="guide-funnel" style={{ '--n': steps.length }}>
      {steps.map(([a, b], i) => { const h = (k) => 6 + (k / steps.length) * 32; return <li key={b}><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d={`M0,${h(i)}L100,${h(i + 1)}V${100 - h(i + 1)}L0,${100 - h(i)}Z`} /></svg><strong>{a}</strong><span>{b}</span></li>; })}
    </ol>
  );
}

const HIDE = 'estool.hideGuides';
const readHide = () => { try { return localStorage.getItem(HIDE) === '1'; } catch { return false; } };

export default function PageGuide({ page, inputs, norm, country, count, cap, all, onGo }) {
  const [hidden, setHidden] = useState(readHide);
  const flip = () => { const h = !hidden; setHidden(h); try { localStorage.setItem(HIDE, h ? '1' : '0'); } catch { /* storage unavailable */ } };
  const gap = useMemo(() => (page === 'grid' ? gapOf(norm) : null), [page, norm]);
  const L = norm.load, combos = `${count.truncated ? 'more than ' : ''}${count.total.toLocaleString('en-GB')}`, techs = TECH_TICKS.filter(([k]) => techTicked(inputs, k) !== false).length;
  const place = COUNTRIES[country].name, est = norm.assumedInputs && norm.assumedInputs['load.itMW'];
  let head, sub, pic = null;
  if (page === 'project') {
    head = `${est ? 'About ' : ''}${mw(L.itMW)} of IT in ${inCountry(place)}, starting in ${ym(norm.project.analysisStart)}`;
    sub = 'Say where the site is and what it needs. The tool finds the ways to power it, costs each one and ranks them.';
    pic = <HowItWorks norm={norm} country={place} combos={combos} nTech={techs} onGo={onGo} />;
  } else if (page === 'load') {
    const f = Number(L.pueAnnual) + (Number(L.ancillaryFrac) || 0);
    head = `${pc(1 / f)} of the power reaches the computers`; sub = `The other ${pc(1 - 1 / f)} runs cooling, electrical losses and other loads. A lower PUE means a thinner lower band.`;
    pic = <PowerFlow norm={norm} />;
  } else if (page === 'grid') {
    head = !gap ? 'What can feed the campus' : gap.worst <= 0.05 ? 'The grid covers the load in every month' : gap.fullGrid + 0.05 < gap.full ? `At full build the grid gives ${mw(gap.fullGrid)} of the ${mw(gap.full)} needed` : `The grid covers the full load, but not until ${ym(norm.grid.fullDate)}`;
    sub = gap && gap.worst > 0.05 ? 'The gap is what plant on the site, batteries or a later start must deal with. The run compares the ways to do it.' : 'Other supplies can still cut the cost or the carbon.';
    pic = <div className="pg-two"><SupplyPicture norm={norm} need={gap ? gap.full : 0} />{gap ? <GapChart norm={norm} gap={gap} /> : null}</div>;
  } else if (page === 'economics') {
    head = `Every option is costed over ${plural(norm.economics.periodYears, 'year')}`; sub = `Later spending counts for less, at ${sig(norm.economics.wacc * 100, 3)} % a year. Power and energy supply only: no building costs.`;
    pic = <div className="pg-two"><CostParts /><DiscountChart norm={norm} /></div>;
  } else if (page === 'requirements') {
    head = 'How safe the supply must be, and what matters most'; sub = 'Change a requirement or a weight below, and the pictures follow.';
    pic = <div className="pg-two pg-two-w"><Outage norm={norm} /><Priorities inputs={inputs} /></div>;
  } else if (page === 'choices') {
    head = `${techs} of ${TECH_TICKS.length} technologies are in the search`; sub = `They combine in ${combos} ways. Tick a technology to add it; the twenty choices below set the detail.`;
  } else if (page === 'equipment') {
    const r = leadTimes(inputs), q = [...new Set(r.filter((x) => x.months === r[0].months).map((x) => (/^rented/.test(x.id) ? 'rented plant' : x.name.toLowerCase())))];
    head = 'Some plant comes in months, some takes years'; sub = `Quickest: ${q.join(' and ').replace(/hvo/g, 'HVO')}, ${sig(r[0].months, 3)} months. Slowest: ${r[r.length - 1].name.replace(/^S/, 's')}, ${sig(r[r.length - 1].months, 3)} months. Planning figures, most not yet verified: each is listed below with its source.`;
    pic = <LeadTimes inputs={inputs} />;
  } else if (page === 'run') {
    head = 'One press of Run simulation works through all of this'; sub = 'The settings below say how wide the search is. The defaults suit most studies.';
    pic = <Funnel norm={norm} count={count} cap={cap} all={all} />;
  } else return null;
  return (
    <div className={`pg pg-${page}`} data-guide={page}>
      <div className="pg-top"><div><p className="pg-head">{head}</p><p className="pg-sub">{sub}</p></div>
        {pic ? <button type="button" className="link-btn pg-hide" aria-expanded={!hidden} onClick={flip}>{hidden ? 'Show the picture' : 'Hide the picture'}</button> : null}</div>
      {pic && !hidden ? pic : null}
    </div>
  );
}

// The Site page has its own drawings: three steps only.
export function SiteSteps() {
  return <ol className="ss" aria-label="How the Site page works"><li><b>1</b> Design the site</li><li><b>2</b> Run site plan</li><li><b>3</b> See if it fits, then choose the load to simulate</li></ol>;
}
