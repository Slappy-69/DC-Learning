import { lateLineOf, lateLineWords } from '../engine/scoring.js';
import React, { createContext, useContext, useRef } from 'react';
import { useWidth } from './stepChart.jsx';
import { monthName, yearOf } from './PhasingChart.jsx';
import { resolutionFor } from '../engine/resolve.js';
import { lateInfo, lateLine, TIER_SHORT, isRealismOption } from '../engine/labels.js';
import { TIER_TEXT } from '../engine/buildability.js';
import { sig } from '../format.js';

// Realism rebuild (2026-11-11): the badges and blocks that show an option's tier, its conditions and its dates
// against the plan. Owner, 2026-11-11: "Building starts late, this will need to be highlighted though": a late start
// is a badge with the building, the months, the new date and what holds it, in words on the page (never only a
// tooltip), on the cards, in the ranked list, in the option detail and in the comparison. Visual rework (work package
// 37, OPEN-QUESTIONS 273): "Late" is amber with ▲ when the start is inside the tenant's long-stop (the engine's
// MINOR flag) and red with ✕ beyond it (MAJOR); a building not built is red with ✕. Every status badge carries its
// mark and its word, never colour alone.

// The status mark written before a badge's word (✓ OK, ▲ caution, ✕ problem, i note).
export function Mk({ c }) {
  return <span className="mk" aria-hidden="true">{c}</span>;
}
// Where late turns red: the tenant's long-stop (Requirements), or 24 months without one (scoring.js).
export const allowanceOf = (run) => lateLineOf(run && run.inputs);
export const beyondWords = (run) => lateLineWords(run && run.inputs);

export function TierBadge({ o }) {
  if (!isRealismOption(o)) return null;
  const t = o.deliv.tier;
  const n = t === 'B' ? o.deliv.conditions.length : t === 'C' ? o.deliv.unlikely.length : 0;
  return <span className={`badge badge-tier badge-${t === 'A' ? 'ok' : t === 'B' ? 'warn' : 'bad'}`} title={TIER_TEXT[t]}><Mk c={t === 'A' ? '✓' : t === 'B' ? '▲' : '✕'} />{TIER_SHORT[t]}{n ? ` (${n})` : ''}</span>;
}

export function ItBadge({ o }) {
  const en = o && o.sizing && o.sizing.energise;
  if (!en) return null;
  if (en.powered === en.buildings) return <span className="badge badge-ok"><Mk c="✓" />{sig(en.poweredIT, 3)} MW IT · all {en.buildings} building{en.buildings === 1 ? '' : 's'}</span>;
  return <span className="badge badge-bad"><Mk c="✕" />Powers {en.powered} of {en.buildings} buildings · {sig(en.poweredIT, 3)} of {sig(en.plannedIT, 3)} MW IT</span>;
}

// The late badge and its line of words. full: every late building (cards, detail); otherwise the worst one.
export function LateBlock({ o, start, allowance = null, beyondText = null, full = false }) {
  const x = lateInfo(o, start);
  if (!x) return null;
  if (x.onPlan) return <div className="late-block"><span className="badge badge-ok"><Mk c="✓" />On plan</span> <span className="small">every building starts on its planned date</span></div>;
  // The engine's rule (evaluate.js, flag "late-start"): minor up to the allowance, major beyond it.
  const allow = allowance != null ? allowance : 24;
  const beyond = x.en.maxLate > allow;
  const list = full ? x.late : x.worst ? [x.worst] : [];
  return (
    <div className={`late-block${beyond ? ' beyond' : ''}`}>
      {x.late.length ? <span className={`badge badge-late${beyond ? ' badge-late-beyond' : ''}`}><Mk c={beyond ? '✕' : '▲'} />Late · up to {x.en.maxLate} month{x.en.maxLate === 1 ? '' : 's'}{beyond ? ` · ${beyondText || 'very late'}` : ''}</span> : null}
      {x.notBuilt ? <span className="badge badge-notbuilt"><Mk c="✕" />Not built: building{x.notBuilt.to > x.notBuilt.from ? `s ${x.notBuilt.from} to ${x.notBuilt.to}` : ` ${x.notBuilt.from}`}</span> : null}
      <ul className="plain small late-list">
        {list.map((l) => <li key={l.building} className={l.months > allow ? 'late-beyond' : undefined}>{lateLine(l)}.</li>)}
        {!full && x.late.length > 1 ? <li>{x.late.length - 1} more building{x.late.length - 1 === 1 ? '' : 's'} late (option detail).</li> : null}
        {x.notBuilt ? <li>Building{x.notBuilt.to > x.notBuilt.from ? `s ${x.notBuilt.from} to ${x.notBuilt.to} are` : ` ${x.notBuilt.from} is`} not built: {x.notBuilt.why}.</li> : null}
      </ul>
    </div>
  );
}

// The resolver (work package 35): the inputs and the update function, so a condition can be ticked as resolved.
export const ResolveContext = createContext(null);

// Conditions and "unlikely" findings of an option.
function ConditionList({ o }) {
  if (!isRealismOption(o)) return null;
  const u = o.deliv.unlikely, c = o.deliv.conditions;
  if (!u.length && !c.length) return <p className="small">No conditions: nothing in this option waits on someone else's decision beyond the standard consents.</p>;
  const all = [...u.map((x) => ({ ...x, kind: 'Unlikely' })), ...c.map((x) => ({ ...x, kind: 'Condition' }))];
  return (
    <ul className="plain small cond-list">
      {all.map((x, i) => <li key={i} className={x.kind === 'Unlikely' ? 'flag-text' : ''}><strong>{x.kind}:</strong> {x.text}.{x.source ? <span className="sub"> Source: {x.source}.</span> : null}<ResolveButton cond={x} /></li>)}
    </ul>
  );
}

// A tier B condition that a tick in the inputs resolves (decision of 2026-11-12). Since work package 42 the tick only
// changes the input: the results say they are out of date until "Run simulation" (OPEN-QUESTIONS 300).
function ResolveButton({ cond }) {
  const ctx = useContext(ResolveContext);
  if (!ctx || cond.kind !== 'Condition') return null;
  const r = resolutionFor(cond, ctx.inputs);
  if (!r) return null;
  return <> <button type="button" className="link-btn" onClick={() => ctx.update(r.path, r.value)}>{r.label} (then press Run simulation)</button></>;
}

// Option detail: the building dates, the plant's consent steps, the tier with every finding.
export function RealismDetail({ o, start, allowance = null, beyondText = null }) {
  const en = o && o.sizing && o.sizing.energise;
  if (!en || !isRealismOption(o)) return null;
  const x = lateInfo(o, start);
  const plants = [o.sizing.prime, o.sizing.bridge].filter((p) => p && p.consent && p.consent.steps.length);
  return (
    <div className="detail-realism">
      <h4>Against the plan <ItBadge o={o} /></h4>
      <LateBlock o={o} start={start} allowance={allowance} beyondText={beyondText} full />
      <table className="mini">
        <thead><tr><th scope="col">Building</th><th scope="col" className="num">MW IT</th><th scope="col">Planned</th><th scope="col">Starts</th><th scope="col" className="num">Months late</th><th scope="col">What holds it</th></tr></thead>
        <tbody>
          {en.starts.map((s, k) => {
            const l = x.late.find((q) => q.building === k + 1);
            return (
              <tr key={k}>
                <th scope="row">{k + 1}</th><td className="num">{sig(en.it[k], 3)}</td><td>{l ? l.planned : lateInfoDate(start, en.planned[k])}</td>
                <td>{s == null ? <span className="flag-text">not built</span> : lateInfoDate(start, s)}</td>
                <td className={`num ${en.late[k] > (allowance != null ? allowance : 24) ? 'flag-text' : en.late[k] > 0 ? 'warn-text' : ''}`}>{s == null ? '—' : en.late[k] > 0 ? <><Mk c={en.late[k] > (allowance != null ? allowance : 24) ? '✕' : '▲'} /> {en.late[k]}</> : en.late[k]}</td>
                <td>{en.reasons[k] ? en.reasons[k].text : s == null ? 'the building in front of it is not built' : '—'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {plants.length ? <p className="small">Consent before ordering: {plants.map((p) => `${p.role === 'prime' ? 'firm plant' : 'bridging plant'} ${p.consent.months} months (${p.consent.steps.map((s) => s.text).join('; ')})`).join('. ')}. Standby plant ready in month {o.sizing.standbyReadyM}.</p> : <p className="small">Standby plant ready in month {o.sizing.standbyReadyM}.</p>}
      <h4>Buildability: tier <TierBadge o={o} /></h4>
      <p className="small">{TIER_TEXT[o.deliv.tier]}. A screening view, not a planning, permitting or legal determination.</p>
      <ConditionList o={o} />
      {o.deliv.standard.length ? <p className="small"><strong>Standard consents</strong> (no effect on the tier): {o.deliv.standard.map((s) => s.text).join('; ')}.</p> : null}
      {o.rankNote ? <p className="small flag-text"><strong>Ranks below the leading group:</strong> {o.rankNote}.</p> : null}
    </div>
  );
}
function lateInfoDate(start, m) {
  const [y, mo] = String(start).split('-').map(Number);
  const t = (y * 12 + (mo - 1)) + m;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`;
}

// The plan check and the country's rules, above the options (engine/plancheck.js). Visual rework, work package 39
// (item 8, docs/visual-rework/shots/07-plan-check-and-run-notes.png): the finding in the title, the buildings on one
// time line (planned date, earliest start of any option, the slip in red), the checks as flag lines, and one bar for how
// the options split against the tenant's long-stop. The building table and the country's rules stay one click away.
const plural = (n, w) => `${n.toLocaleString('en-GB')} ${w}${n === 1 ? '' : 's'}`;
const andList = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const buildingsText = (bs) => `building${bs.length === 1 ? '' : 's'} ${andList(bs.map((b) => String(b.building)))}`;
function planCheckTitle(pc) {
  const late = pc.buildings.filter((b) => b.earliestM != null && b.late > 0);
  const none = pc.buildings.filter((b) => b.earliestM == null);
  const parts = [];
  if (late.length) parts.push(`${buildingsText(late)} cannot start on ${late.length === 1 ? 'its date' : 'their dates'}`);
  if (none.length) parts.push(`no option powers ${buildingsText(none)}`);
  return parts.length ? parts.join('; ') : 'every building can start on its date';
}

function PlanTimeline({ pc, start }) {
  const wrap = useRef(null);
  const W = useWidth(wrap, 760);
  const narrow = W < 560;
  const bs = pc.buildings;
  const ms = bs.flatMap((b) => [b.plannedM, b.earliestM]).filter((m) => m != null);
  const y0 = yearOf(start, Math.min(...ms)), y1 = yearOf(start, Math.max(...ms)) + 1;
  // Month index of 1 January of a year, counted from the analysis start.
  const [sy, smo] = String(start).split('-').map(Number);
  const jan = (y) => y * 12 - (sy * 12 + smo - 1);
  const lo = jan(y0), hi = jan(y1);
  const labelW = narrow ? 0 : 150, right = narrow ? 16 : 250, top = 30;
  const rowH = narrow ? 50 : 34;
  const x = (m) => labelW + 8 + ((m - lo) / Math.max(1, hi - lo)) * Math.max(60, W - labelW - 8 - right);
  const H = top + bs.length * rowH + 6;
  const years = [];
  for (let y = y0; y <= y1; y++) years.push(y);
  const said = bs.map((b) => (b.earliestM == null ? `Building ${b.building}, ${sig(b.itMW, 3)} MW, planned ${monthName(start, b.plannedM)}: no option powers it.`
    : b.late > 0 ? `Building ${b.building}, ${sig(b.itMW, 3)} MW, planned ${monthName(start, b.plannedM)}: earliest start ${monthName(start, b.earliestM)}, ${plural(b.late, 'month')} late.`
      : `Building ${b.building}, ${sig(b.itMW, 3)} MW: on its date, ${monthName(start, b.plannedM)}.`)).join(' ');
  return (
    <div className="pc-tl" ref={wrap}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Each building's planned date and the earliest start of any option. ${said}`}>
        {years.map((y) => (
          <g key={y} aria-hidden="true">
            <line x1={x(jan(y))} x2={x(jan(y))} y1={top - 8} y2={H - 4} className="pc-tl-grid" />
            <text x={x(jan(y))} y={14} textAnchor="middle" className="pc-tl-year">{y}</text>
          </g>
        ))}
        {bs.map((b, i) => {
          const yc = top + i * rowH + (narrow ? 26 : rowH / 2);
          const label = `Building ${b.building} · ${sig(b.itMW, 3)} MW`;
          const xp = x(b.plannedM);
          const none = b.earliestM == null, late = !none && b.late > 0;
          const xe = none ? xp : x(b.earliestM);
          const tx = narrow ? 0 : (late ? xe : xp) + 12, ty = narrow ? yc + 18 : yc + 4;
          return (
            <g key={b.building} aria-hidden="true" data-building={b.building}>
              <text x={narrow ? 0 : labelW} y={narrow ? yc - 12 : yc + 4} textAnchor={narrow ? 'start' : 'end'} className="pc-tl-label">{label}</text>
              {late ? (
                <>
                  <line x1={xp} x2={xe} y1={yc} y2={yc} className="pc-tl-slip" />
                  <circle cx={xp} cy={yc} r={5.5} className="pc-tl-planned" />
                  {!narrow ? <text x={xp} y={yc - 10} textAnchor="middle" className="pc-tl-sub">planned {monthName(start, b.plannedM)}</text> : null}
                  <circle cx={xe} cy={yc} r={6} className="pc-tl-late" />
                  <text x={tx} y={ty} className="pc-tl-bad">✕ {plural(b.late, 'month')} late<tspan className="pc-tl-sub2"> · earliest {monthName(start, b.earliestM)}{narrow ? ` (planned ${monthName(start, b.plannedM)})` : ''}</tspan></text>
                </>
              ) : none ? (
                <>
                  <circle cx={xp} cy={yc} r={5.5} className="pc-tl-planned" />
                  <text x={tx} y={ty} className="pc-tl-bad">✕ no option powers it<tspan className="pc-tl-sub2"> · planned {monthName(start, b.plannedM)}</tspan></text>
                </>
              ) : (
                <>
                  <circle cx={xp} cy={yc} r={6} className="pc-tl-ok-dot" />
                  <text x={tx} y={ty} className="pc-tl-ok">✓ on its date<tspan className="pc-tl-sub2"> · {monthName(start, b.plannedM)}</tspan></text>
                </>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// How the options split against the plan: one bar, its parts named in the key below (never colour alone).
function PlanSplit({ counts, allowanceM }) {
  const n = counts.options || 1;
  const parts = [
    { k: 'onPlan', cls: 'ok', mark: '✓', text: `meet every planned date` },
    { k: 'lateWithin', cls: 'warn', mark: '▲', text: `late, within ${plural(allowanceM, 'month')}` },
    { k: 'lateBeyond', cls: 'bad', mark: '✕', text: `later than ${plural(allowanceM, 'month')}` },
    { k: 'partial', cls: 'grey', mark: '■', text: 'do not power every building' },
  ];
  return (
    <div className="pc-split">
      <p className="pc-split-h">What this does to the {counts.options.toLocaleString('en-GB')} options</p>
      <div className="pc-bar" aria-hidden="true">
        {parts.filter((p) => counts[p.k] > 0).map((p) => (
          <span key={p.k} className={`pc-seg pc-seg-${p.cls}`} style={{ width: `${(counts[p.k] / n) * 100}%` }} data-part={p.k}>
            {counts[p.k] / n > 0.06 ? counts[p.k].toLocaleString('en-GB') : ''}
          </span>
        ))}
      </div>
      <ul className="pc-split-key">
        {parts.map((p) => (
          <li key={p.k} className={counts[p.k] ? '' : 'pc-zero'} data-part={p.k}><span className={`pc-sw pc-seg-${p.cls}`} aria-hidden="true" /><span className={`pc-mk pc-mk-${p.cls}`} aria-hidden="true">{p.mark}</span> <strong>{counts[p.k].toLocaleString('en-GB')}</strong> {p.text}</li>
        ))}
      </ul>
    </div>
  );
}

export function PlanCheck({ run }) {
  const pc = run.planCheck, cr = run.countryRules;
  if (!pc && !cr) return null;
  const start = run.inputs.project.analysisStart;
  const lateB = pc ? pc.buildings.filter((b) => b.earliestM != null && b.late > 0) : [];
  const noneB = pc ? pc.buildings.filter((b) => b.earliestM == null) : [];
  const sevWord = { major: 'Major', minor: 'Minor', info: 'Note' };
  const sevMark = { major: '✕', minor: '▲', info: 'i' };
  // The counts item is drawn as the bar; every other check is a flag line.
  const items = pc ? pc.items.filter((i) => i.id !== 'counts') : [];
  const countsItem = pc ? pc.items.find((i) => i.id === 'counts') : null;
  return (
    <section className="plan-check card" aria-labelledby="plan-check-h">
      {pc ? (
        <>
          <div className="pc-head">
            <div>
              <h2 id="plan-check-h">Plan check: {planCheckTitle(pc)}</h2>
              <p className="pc-sub">Worked out over every screened option, before any is ranked. {pc.longStop ? <>The tenant's long-stop: {plural(pc.allowanceM, 'month')} after a building's planned date (Requirements).</> : <>No contract date is entered (Requirements), so {plural(pc.allowanceM, 'month')} marks very late.</>}</p>
            </div>
            {lateB.length || noneB.length
              ? <span className="badge badge-bad pc-badge"><Mk c="✕" />{[lateB.length ? `${plural(lateB.length, 'building')} late in every option` : null, noneB.length ? `${plural(noneB.length, 'building')} not powered` : null].filter(Boolean).join(' · ')}</span>
              : <span className="badge badge-ok pc-badge"><Mk c="✓" />Every building on its date in at least one option</span>}
          </div>
          <PlanTimeline pc={pc} start={start} />
          {items.length ? (
            <ul className="plain small plan-items pc-flags">
              {items.map((i) => <li key={i.id} className={`sev-${i.severity}`}><span className={`pc-sev pc-sev-${i.severity}`}><span aria-hidden="true">{sevMark[i.severity] || 'i'}</span> {sevWord[i.severity] || 'Note'}</span> <span>{i.text}{i.source ? <span className="sub"> Source: {i.source}.</span> : null}</span></li>)}
            </ul>
          ) : null}
          {pc.counts ? <PlanSplit counts={pc.counts} allowanceM={pc.allowanceM} /> : null}
          {countsItem ? <p className="sr-only">{countsItem.text}</p> : null}
          <details className="pc-more">
            <summary>The building dates as a table</summary>
            <div className="table-wrap" role="region" aria-label="Earliest start of each building" tabIndex={0}>
              <table className="mini">
                <thead><tr><th scope="col">Building</th><th scope="col" className="num">MW IT</th><th scope="col">Planned</th><th scope="col">Earliest start, any option</th><th scope="col" className="num">Months late</th><th scope="col">What holds it</th></tr></thead>
                <tbody>
                  {pc.buildings.map((b) => (
                    <tr key={b.building}><th scope="row">{b.building}</th><td className="num">{sig(b.itMW, 3)}</td><td>{b.planned}</td><td>{b.earliest || <span className="flag-text">no option powers it</span>}</td><td className={`num ${b.late > 0 ? 'flag-text' : ''}`}>{b.late == null ? '—' : b.late}</td><td>{b.reason || '—'}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      ) : <h2 id="plan-check-h">Plan check</h2>}
      {cr && cr.rules.length ? (
        <details className="country-rules pc-more">
          <summary>Rules for data centres in {cr.countryName || cr.country}: {cr.rules.length} to check{cr.rules.some((r) => r.caught) ? ' (one applies to this campus)' : ''}</summary>
          <p className="note">{cr.note} Found on {cr.accessed}; {cr.label}.</p>
          <ul className="plain small">
            {cr.rules.map((r) => <li key={r.id}><span className={`badge badge-${r.status === 'in force' ? 'warn' : 'arch'}`}><Mk c={r.status === 'in force' ? '▲' : 'i'} />{r.status}</span> {r.text}{r.applies ? <strong> {r.applies}</strong> : null}<span className="sub"> Source: {r.source}.</span></li>)}
          </ul>
        </details>
      ) : null}
    </section>
  );
}
