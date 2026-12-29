import React, { useMemo, useState } from 'react';
import { isRealismRun, lateInfo } from '../engine/labels.js';
import { perMWh, money } from '../format.js';
import { campusDelivery, powersAll, hireOf, lcoeWithoutPpaLoss, nearLimitsOf } from '../engine/optionfacts.js';
import CampusTick, { CampusNote } from './CampusTick.jsx';
import { rankWhy, topThree } from './rankWhy.js';
import { splitOptionName } from './optionParts.js';
import { supplyStory } from './supplyStages.js';
import { monthName } from './PhasingChart.jsx';
import SupplyDiagram from './SupplyDiagram.jsx';
import { allowanceOf } from './Realism.jsx';
import { instantText } from '../engine/defaults.js';
import { delayText } from '../engine/scoring.js';

// The results' first view (work package 45, item 2; owner, 2026-12-15): calmer, with less at once. The top three
// options side by side ("if the customer does not like the first, there is something else there"), each with a plain
// line on what it is, its cost per MWh and why it ranks where it does; under them the supply diagram of the one picked
// (item 3). Everything else is one click deeper, on the other results views. The top three are the three best-ranked
// strategies of the strategy cards (engine/cards.js), so they are three different ways to supply the campus, not three
// sizes of one (Claude's reading, OPEN-QUESTIONS 332). Nothing is ranked, hidden or resized here.

const ORD = ['first', 'second', 'third'];

function statusLine(o, run, start) {
  const bits = [];
  if (o.adequacy && o.adequacy.adequate === false) bits.push(['bad', 'Not adequate: load unmet in some hours']);
  if (isRealismRun(run) && o.deliv && o.deliv.tier) bits.push([o.deliv.tier === 'A' ? 'ok' : o.deliv.tier === 'B' ? 'warn' : 'bad', o.deliv.tier === 'A' ? 'Tier A' : o.deliv.tier === 'B' ? 'Tier B, with conditions' : 'Tier C, unlikely as it stands']);
  const x = isRealismRun(run) ? lateInfo(o, start) : null;
  if (x && x.onPlan) bits.push(['ok', 'On plan']);
  else if (x && x.late.length) bits.push([x.en.maxLate > allowanceOf(run) ? 'bad' : 'warn', `Late ${x.en.maxLate} month${x.en.maxLate === 1 ? '' : 's'}`]);
  return bits;
}
const MK = { ok: '✓', warn: '▲', bad: '✕' };

export default function Overview({ run, start, view = {}, setView = () => {}, onDetail, onCompare, compareIds = [], onShowTab }) {
  const showPartial = view.showPartial === true;
  const cards = useMemo(() => topThree(run, { showPartial }), [run, showPartial]);
  const [pick, setPick] = useState(0);
  const sel = cards[Math.min(pick, cards.length - 1)];
  const n = run.options.length;
  const delivery = campusDelivery(run), ticked = showPartial && delivery && !delivery.noneFull && delivery.partial > 0;
  const missesStop = run.planCheck && (run.planCheck.items || []).find((x) => x.id === 'long-stop');
  return (
    <div className="overview" id="overview">
      <div className="ov-head">
        <h2 className="ov-title">The top {['one', 'two', 'three'][cards.length - 1] || 'three'} of {n.toLocaleString('en-GB')} option{n === 1 ? '' : 's'} screened</h2>
        <CampusTick run={run} view={view} setView={setView} onChange={() => setPick(0)} />
      </div>
      <CampusNote run={run} onDetail={onDetail} />
      {instantText(run.inputs) ? <p className="note" id="ov-instant"><strong>What-if run. </strong>{instantText(run.inputs)}</p> : null}
      {missesStop ? <p className="notice" id="ov-long-stop" role="status"><strong>Contract date missed. </strong>{missesStop.text}</p> : null}
      {delayText(run.inputs) ? <p className="note" id="ov-delay"><strong>Value of delay. </strong>{delayText(run.inputs)}</p> : null}
      <p className="note ov-sub">{cards.length === 3 ? 'Three different strategies, best first.' : cards.length === 2 ? 'Two different strategies, best first: the run has no third at less than 1.5 times the best cost.' : 'One strategy: the run has no other at less than 1.5 times the best cost.'} Each is the best-ranked option of its strategy under your weights{cards.some((c) => c.cheapest) ? '; one of them is always the cheapest that could be built' : ''}.{ticked && !cards.some((c) => !powersAll(c.o)) ? ` The options that do not power the whole campus rank below: none is in the top three, and they are in the options table.` : ''} The options table, the trade-offs and every check are one click away, in the views above.</p>
      <ol className="ov-cards">
        {cards.map((c, i) => {
          const o = c.o;
          const { strategy, variant } = splitOptionName(o);
          const st = statusLine(o, run, start);
          const on = sel && sel.o.id === o.id;
          const inCompare = compareIds.includes(o.id);
          const hire = hireOf(o), exPpa = lcoeWithoutPpaLoss(o), near = nearLimitsOf(o);
          return (
            <li key={o.id} className={`card ov-card${on ? ' ov-on' : ''}`} data-option-id={o.id} aria-labelledby={`ov-h-${i}`}>
              <p className="ov-rank">{ORD[i] ? `The ${ORD[i]} choice` : ''} · #{o.rank}{c.step ? ' · powers less IT' : ''}{c.cheapest ? <span className="ov-cheap">{c.label || 'Cheapest workable strategy'}</span> : null}</p>
              <h3 className="ov-name" id={`ov-h-${i}`}>{strategy}</h3>
              {variant ? <p className="ov-variant">{variant}</p> : null}
              <p className="ov-what">{supplyStory(o, run, monthName, start)}</p>
              <dl className="ov-figs">
                <div><dt>Cost per MWh</dt><dd className="ov-lcoe">{perMWh(o.eco.lcoe)}</dd>{exPpa != null ? <dd className="ov-fig-sub">{perMWh(exPpa)} without the PPA loss</dd> : null}</div>
                <div><dt>Capex</dt><dd>{money(o.eco.capex, 3)}</dd>{hire ? <dd className="ov-fig-sub">+ {money(hire.total, 3)} of hire{hire.months ? `, ${hire.months} months` : ''}</dd> : null}</div>
                <div><dt>Score</dt><dd>{o.score.toFixed(1)}</dd></div>
              </dl>
              {st.length || near.length ? <p className="ov-status">{st.map(([cl, t]) => <span key={t} className={`badge badge-${cl}`}><span aria-hidden="true">{MK[cl]} </span>{t}</span>)}{near.length ? <span className="ov-near"><span className="mk" aria-hidden="true">▲</span> <strong>Close to a limit:</strong> {near[0].text}{near.length > 1 ? ` (and ${near.length - 1} more, in the detail)` : ''}</span> : null}</p> : null}
              <p className="ov-why"><strong>Why here: </strong>{rankWhy(o, i, cards, run)}</p>
              <p className="ov-actions">
                <button type="button" className="chip-btn" aria-pressed={on} onClick={() => setPick(i)}>{on ? 'Supply shown below' : 'Show its supply'}</button>
                <button type="button" className="link-btn" onClick={() => onDetail && onDetail(o.id)}>Detail<span aria-hidden="true"> ▸</span></button>
                {onCompare ? <label className="ov-cmp"><input type="checkbox" checked={inCompare} onChange={() => onCompare(o.id)} /> Compare</label> : null}
              </p>
            </li>
          );
        })}
      </ol>
      {sel ? (
        <div className="card ov-diagram">
          <p className="ov-diagram-for">Supply of the {ORD[cards.indexOf(sel)] || ''} choice: <strong>{splitOptionName(sel.o).strategy}</strong></p>
          <SupplyDiagram option={sel.o} run={run} start={start} />
        </div>
      ) : null}
      {onShowTab ? (
        <p className="ov-more">More: <button type="button" className="link-btn" onClick={() => onShowTab('options')}>every option, the plan check and the five strategy cards</button> · <button type="button" className="link-btn" onClick={() => onShowTab('tradeoffs')}>trade-offs</button> · <button type="button" className="link-btn" onClick={() => onShowTab('dispatch')}>hour by hour</button> · <button type="button" className="link-btn" onClick={() => onShowTab('sensitivity')}>sensitivity</button></p>
      ) : null}
    </div>
  );
}
