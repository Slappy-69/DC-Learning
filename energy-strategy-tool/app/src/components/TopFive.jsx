import React, { useMemo } from 'react';
import { topCards } from '../engine/cards.js';
import { sig, money, perMWh, inDisplayCurrency, lastFullText } from '../format.js';
import { LABEL } from '../engine/defaults.js';
import { axisLabels, isRealismRun } from '../engine/labels.js';
import { isSiteFlag } from '../engine/view.js';
import { TierBadge, ItBadge, LateBlock, Mk, allowanceOf, beyondWords } from './Realism.jsx';
import { monthName } from './PhasingChart.jsx';
import { resCls, resMk } from './statusBadge.jsx';
import { hireOf, lcoeWithoutPpaLoss, nearLimitsOf } from '../engine/optionfacts.js';
import { splitOptionName, fullBuildSupply, sumMW, laterWhen } from './optionParts.js';

// Top five cards (BRIEF §12; work package 6; OPEN-QUESTIONS 24): five distinct strategies, the best-ranked option of
// each, in rank order; pros and cons judged against every option in the run. Visual rework (work package 38, item 4;
// docs/visual-rework/shots/11-overall-results-screen.png): the name split into strategy and variant; the score with four
// small bars for the axis scores (the numbers on hover and for screen readers); the supply in the timeline's last month (as the Dispatch tab counts it) as a bar on
// one scale for all five cards, with the standby plant below it and the dates on one time axis for all five; the status
// badges in one row; three figures; the first pro, with every pro and con one click away; the counts of conditions,
// major flags (their headlines kept) and assumed defaults. Everything else is in the option detail. The late start
// stays in words on the card (owner, 2026-11-11). Nothing is ranked, hidden or resized here.
const mwText = (x) => sig(x, x < 10 ? 2 : 3);
const AXES = ['cost', 'carbon', 'ttp', 'deliverability'];

function yearMonth(start) {
  const [y, mo] = String(start).split('-').map(Number);
  return { y, mo };
}
// The time axis shared by the five cards: whole years from the earliest planned date or first power to the year after
// the latest month a last building reaches full load, or planned date (known issue 49).
function cardAxis(cards, start, realism) {
  const ms = [];
  for (const { o } of cards) {
    const T = o.ttp || {};
    const en = o.sizing && o.sizing.energise;
    if (Number.isFinite(T.firstPowerM)) ms.push(T.firstPowerM);
    if (Number.isFinite(T.lastFullM)) ms.push(T.lastFullM);
    if (realism && en && en.planned && en.planned.length) ms.push(en.planned[0], en.planned[en.planned.length - 1]);
  }
  if (!ms.length) return null;
  const { y, mo } = yearMonth(start);
  const janOf = (yr) => (yr - y) * 12 - (mo - 1);
  const yr = (m) => Math.floor((y * 12 + (mo - 1) + m) / 12);
  const y0 = yr(Math.min(...ms)), y1 = Math.max(yr(Math.max(...ms)) + 1, y0 + 2);
  return { y0, y1, m0: janOf(y0), m1: janOf(y1), janOf };
}

function SupplyBox({ o, run, scale, axis, start, realism }) {
  const f = fullBuildSupply(o, run);
  if (!f) return null;
  const pct = (mw) => `${Math.max(0, Math.min(100, (mw / scale) * 100)).toFixed(2)}%`;
  const T = o.ttp || {};
  const en = o.sizing && o.sizing.energise;
  const planned = realism && en && en.planned && en.planned.length ? en.planned[0] : null;
  const x = (m) => `${Math.max(0, Math.min(100, ((m - axis.m0) / (axis.m1 - axis.m0)) * 100)).toFixed(2)}%`;
  const first = Number.isFinite(T.firstPowerM) ? T.firstPowerM : null;
  const full = Number.isFinite(T.lastFullM) ? T.lastFullM : null; // the last building at full load (known issue 49)
  const years = [];
  if (axis) { const step = axis.y1 - axis.y0 > 6 ? 2 : 1; for (let yy = axis.y0; yy <= axis.y1; yy += step) years.push(yy); if (years[years.length - 1] !== axis.y1) years.push(axis.y1); }
  const said = f.supply.map((it) => `${it.label} ${mwText(it.mw)} ${it.unit}`).join(', ');
  const when = monthName(start, f.month);
  return (
    <div className="tc-supply">
      <p className="tc-sup-h">Supply in {when}, the end of the timeline · one scale for all five</p>
      {f.supply.length ? (
        <div className="tc-bar" role="img" aria-label={`Supply in ${when}: ${said}`}>
          {f.supply.map((it) => <span key={it.key} className="tc-seg" style={{ width: pct(it.mw), background: `var(--src-${it.src})` }} />)}
        </div>
      ) : null}
      <ul className="tc-key">
        {f.supply.map((it) => <li key={it.key} data-mw={it.mw} data-firm={it.firm ? 'true' : undefined}><span className="tc-sw" style={{ background: `var(--src-${it.src})` }} aria-hidden="true" />{it.label} {mwText(it.mw)} {it.unit}{!it.firm && it.unit === 'MWp' ? ' (not firm)' : ''}</li>)}
        {f.islanded ? <li>Islanded: the grid is backup only</li> : null}
      </ul>
      {f.later.length ? <p className="tc-later"><Mk c="▲" />Not in place in {when}: {f.later.map((it) => `${it.label} ${mwText(it.mw)} MW (${laterWhen(it, (mm) => monthName(start, mm))})`).join('; ')}</p> : null}
      {f.standby.map((it) => (
        <div key={it.key} className="tc-standby">
          <span className="tc-sbar" style={{ width: pct(it.mw) }} aria-hidden="true" />
          <span>{it.label} {mwText(it.mw)} MW ({it.note})</span>
        </div>
      ))}
      {axis && first != null ? (
        <div className="tc-tl" aria-hidden="true">
          <span className="tc-tl-axis" />
          {full != null ? <span className="tc-tl-span" style={{ left: x(first), width: `calc(${x(full)} - ${x(first)})` }} /> : null}
          {planned != null ? <span className="tc-tl-dot tc-tl-planned" style={{ left: x(planned) }} /> : null}
          <span className="tc-tl-dot tc-tl-first" style={{ left: x(first) }} />
          {full != null ? <span className="tc-tl-dot tc-tl-full" style={{ left: x(full) }} /> : null}
          {years.map((yy) => <span key={yy} className="tc-tl-year" style={{ left: x(axis.janOf(yy)) }}>{yy}</span>)}
        </div>
      ) : null}
      <p className="tc-dates">First power <strong>{first == null ? 'not reached' : monthName(start, first)}</strong>{planned != null ? ` (planned ${monthName(start, planned)})` : ''} · last building at full load <strong>{lastFullText(o, start, monthName)}</strong></p>
    </div>
  );
}

export default function TopFive({ run, onOpen, onCompare, compareIds = [], siteBeta = false, showPartial = false }) {
  const { cards, comparison } = useMemo(() => topCards(run.options, 5, run.sortedFigures, { showPartial }), [run, showPartial]);
  const realism = isRealismRun(run);
  const start = run.inputs.project.analysisStart;
  const axis = useMemo(() => (cards.length ? cardAxis(cards, start, realism) : null), [cards, start, realism]);
  const scale = useMemo(() => Math.max(1, ...cards.map(({ o }) => { const f = fullBuildSupply(o, run); return f ? Math.max(sumMW(f.supply), sumMW(f.standby)) : 0; })), [cards, run]);
  if (!cards.length) return null;
  const AX = axisLabels(realism);
  const allowance = allowanceOf(run);
  const axisName = { cost: 'cost', carbon: 'carbon', ttp: AX.ttp.toLowerCase(), deliverability: AX.deliverability.toLowerCase() };
  return (
    <section className="top5" aria-labelledby="top5-h">
      <div className="top5-head">
        <h2 id="top5-h">Top five strategies</h2>
        <details className="top5-how">
          <summary>How the five are chosen and ranked</summary>
          {realism
            ? <p className="note">The best-ranked option of each of five distinct strategies, in rank order. A strategy is the campus's permanent supply: on the grid or islanded, the firm plant, the bridging plant that keeps running, a grid connection taken over. How the time before the grid is bridged (hired plant, the campus’s own, a battery, or waiting) is part of the strategy; solar, batteries and PPAs are variants of one, and the card shows the best-ranked. One card always goes to the cheapest strategy that could be built, powers the whole campus, meets the resilience requirement and starts every building within the tenant's long-stop; when none does, the card says how late it is. An option that costs more than 1.5 times the best of the leading options takes no card, so there may be fewer than five. The last cards can be a ladder: a card marked "Step down" is the best buildable option that powers fewer buildings, shown when it is cheaper than every card above it both with and without the credit for unused plant life at the end of the evaluation period, and only when its plant powers more IT than the grid alone; a card marked "Stands on its own" is the best buildable option that needs no other owner's plant or grid connection, shown when every leading card needs one. Ranked first: options that serve every hour, power every planned building, are likely to be built (tier A or B), meet the resilience requirement, power the most IT and start every building within the tenant's long-stop; then the weighted score. Pros and cons are judged {comparison}. Every default is {LABEL}. The supply bars share one scale, and the dates one time axis, on all five cards; the supply is what the option has in the last month of the timeline, as on the Dispatch tab. The four small bars under each score are the axis scores (cost, carbon, {AX.ttp.toLowerCase()}, {AX.deliverability.toLowerCase()}, in that order); hover over them for the numbers.</p>
            : <p className="note">The best-ranked option of each of five distinct strategies (grid strategy, bridging plant, firm generation and backup), in rank order. Pros and cons are judged {comparison}. Every default is {LABEL}. The supply bars share one scale, and the dates one time axis, on all five cards; the supply is what the option has in the last month of the timeline, as on the Dispatch tab. The four small bars under each score are the axis scores (cost, carbon, {AX.ttp.toLowerCase()}, {AX.deliverability.toLowerCase()}, in that order); hover over them for the numbers.</p>}
        </details>
      </div>
      <ol className="top5-list">
        {cards.map(({ o, pros, cons, majorFlags: allMajor, step, fallback, cheapest, label, route, stepIT, topIT }) => {
          const hire = hireOf(o), exPpa = lcoeWithoutPpaLoss(o), near = nearLimitsOf(o);
          const majorFlags = siteBeta ? allMajor : allMajor.filter((f) => !isSiteFlag(f));
          const { strategy, variant } = splitOptionName(o);
          const axesText = `Axis scores: ${AXES.map((k) => `${axisName[k]} ${o.axisScores[k].toFixed(0)}`).join(', ')}`;
          const open = () => onOpen && onOpen(o.id);
          const tier = realism && o.deliv ? o.deliv.tier : null;
          const nCond = tier === 'B' ? o.deliv.conditions.length : tier === 'C' ? o.deliv.unlikely.length : 0;
          const condList = tier === 'B' ? o.deliv.conditions : tier === 'C' ? o.deliv.unlikely : [];
          const assumed = o.flags.filter((f) => f.assumed && f.path);
          return (
            <li key={o.id} className="top5-card" data-option={o.id}>
              {realism && (step || fallback || cheapest) ? (
                <p className="tc-kind small">
                  {cheapest ? <><span className="badge badge-step badge-ok">{label || 'Cheapest workable strategy'}</span>{' '}</> : null}{step ? <span className="badge badge-step badge-neutral">Step down</span> : null}{step && fallback ? ' ' : null}{fallback ? <span className="badge badge-step badge-neutral">Stands on its own</span> : null}{' '}
                  {step ? `The best-ranked buildable option that powers ${sig(stepIT, 3)} MW of IT; the leading cards power ${sig(topIT, 3)} MW.` : ''}{step && fallback ? ' ' : ''}
                  {fallback ? 'It needs no other owner’s plant or grid connection: what stands if the leading cards’ agreements do not happen.' : ''}
                </p>
              ) : null}
              <div className="tc-head">
                <div className="tc-title">
                  <span className="tc-rank">#{o.rank}</span>
                  <button type="button" className="row-btn tc-name" onClick={open}>{strategy}</button>
                  {variant ? <span className="tc-variant">{variant}</span> : null}
                </div>
                <div className="tc-scorebox">
                  <span className="tc-score">{o.score.toFixed(1)}</span>
                  <span className="tc-bars" role="img" aria-label={axesText} title={axesText}>
                    {AXES.map((k) => <span key={k} className={`tc-axbar tc-ax-${k}`}><span style={{ width: `${Math.max(0, Math.min(100, o.axisScores[k])).toFixed(0)}%` }} /></span>)}
                  </span>
                </div>
              </div>
              <SupplyBox o={o} run={run} scale={scale} axis={axis} start={start} realism={realism} />
              <p className="tc-status">
                {realism ? <><TierBadge o={o} /> <ItBadge o={o} /> </> : null}
                <span className={`badge badge-${o.adequacy && o.adequacy.adequate ? 'ok' : 'bad'}`}><Mk c={o.adequacy && o.adequacy.adequate ? '✓' : '✕'} />{o.adequacy ? (o.adequacy.adequate ? 'Power adequate' : `Power: ${o.adequacy.status.toLowerCase()}`) : 'Power adequacy not assessed'}</span>{' '}
                <span className={`badge badge-${resCls(o.resilience.status)}`}><Mk c={resMk(o.resilience.status)} />Resilience: {o.resilience.status.toLowerCase()}</span>
              </p>
              {realism ? <LateBlock o={o} start={start} allowance={allowance} beyondText={beyondWords(run)} /> : null}
              <dl className="tc-figs">
                <div><dt>LCOE</dt><dd>{perMWh(o.eco.lcoe)}</dd></div>
                {exPpa != null ? <div><dt title="Without the loss on PPA energy the grid connection cannot deliver">LCOE without the PPA loss</dt><dd>{perMWh(exPpa)}</dd></div> : null}
                <div><dt>Capex</dt><dd>{money(o.eco.capex, 3)}</dd></div>
                {hire ? <div><dt title="Hire of plant over the evaluation period, not discounted; it is a running cost, not part of the capex">Hire of plant{hire.months ? `, ${hire.months} months` : ''}</dt><dd>{money(hire.total, 3)}</dd></div> : null}
                <div><dt title="Location-based carbon">Carbon</dt><dd>{sig(o.carbon.locationG)} g/kWh</dd></div>
              </dl>
              <ul className="plain small tc-lines">
                <li><span className="tc-plus" aria-hidden="true">+</span> {pros.length ? pros[0].text : 'n/a: not in the best 10 % of the run on any listed figure'}</li>
                {nCond ? <li title={condList.map((c) => c.text).join('\n')}><Mk c={tier === 'C' ? '✕' : '▲'} />{tier === 'C' ? `${nCond} finding${nCond === 1 ? '' : 's'} that make it unlikely` : `${nCond} condition${nCond === 1 ? '' : 's'} to clear`} (option detail)</li> : null}
                {near.length ? <li title={near.map((x) => x.text).join('\n')}><Mk c="▲" />Close to a limit: {near[0].text}{near.length > 1 ? ` (+${near.length - 1} more)` : ''}</li> : null}
                {majorFlags.length
                  ? <li className="flag-text"><Mk c="✕" />Main flags: {majorFlags.slice(0, 3).map((f) => inDisplayCurrency(f.message.split(':')[0].split('.')[0])).join(' · ')}{majorFlags.length > 3 ? ` · +${majorFlags.length - 3} more` : ''}</li>
                  : <li><Mk c="✓" />No major flags</li>}
              </ul>
              <div className="tc-more-row">
              <details className="tc-pc-more">
                <summary>All pros ({pros.length}) and cons ({cons.length})</summary>
                <ul className="plain small tc-pros" aria-label="Pros">{pros.length ? pros.map((p) => <li key={p.id}><span aria-hidden="true">+</span> {p.text}</li>) : <li><span aria-hidden="true">+</span> n/a: not in the best 10 % of the run on any listed figure</li>}</ul>
                <ul className="plain small tc-cons" aria-label="Cons">{cons.length ? cons.map((p) => <li key={p.id}><span aria-hidden="true">−</span> {p.text}</li>) : <li><span aria-hidden="true">−</span> n/a: not in the worse half of the run on any listed figure</li>}</ul>
              </details>
              {assumed.length
                ? <p className="small top5-assumed" title={assumed.map((f) => inDisplayCurrency(f.message)).join('\n')}>Assumed defaults ({assumed.length}): sources in the detail</p>
                : <p className="small top5-assumed">No key input assumed.</p>}
              </div>
              <div className="tc-foot">
                {onCompare ? <label className="inline-check small"><input type="checkbox" checked={compareIds.includes(o.id)} onChange={() => onCompare(o.id)} /> <span>Compare</span></label> : <span />}
                <button type="button" className="link-btn tc-detail" onClick={open} aria-label={`Option detail of #${o.rank}`}>Detail<span aria-hidden="true"> ▸</span></button>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
