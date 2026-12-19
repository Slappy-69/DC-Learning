import React, { useMemo, useState } from 'react';
import { isRealismRun, lateInfo } from '../engine/labels.js';
import { perMWh } from '../format.js';
import { rankWhy, topThree } from './rankWhy.js';
import { splitOptionName } from './optionParts.js';
import { supplyStory } from './supplyStages.js';
import { monthName } from './PhasingChart.jsx';
import SupplyDiagram from './SupplyDiagram.jsx';
import { allowanceOf } from './Realism.jsx';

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

export default function Overview({ run, start, onDetail, onCompare, compareIds = [], onShowTab }) {
  const cards = useMemo(() => topThree(run), [run]);
  const [pick, setPick] = useState(0);
  const sel = cards[Math.min(pick, cards.length - 1)];
  const n = run.options.length;
  return (
    <div className="overview" id="overview">
      <h2 className="ov-title">The top three of {n.toLocaleString('en-GB')} option{n === 1 ? '' : 's'} screened</h2>
      <p className="note ov-sub">Three different strategies, best first. Each is the best-ranked option of its strategy under your weights. The options table, the trade-offs and every check are one click away, in the views above.</p>
      <ol className="ov-cards">
        {cards.map((c, i) => {
          const o = c.o;
          const { strategy, variant } = splitOptionName(o);
          const st = statusLine(o, run, start);
          const on = sel && sel.o.id === o.id;
          const inCompare = compareIds.includes(o.id);
          return (
            <li key={o.id} className={`card ov-card${on ? ' ov-on' : ''}`} data-option-id={o.id} aria-labelledby={`ov-h-${i}`}>
              <p className="ov-rank">{ORD[i] ? `The ${ORD[i]} choice` : ''} · #{o.rank}{c.step ? ' · powers less IT' : ''}</p>
              <h3 className="ov-name" id={`ov-h-${i}`}>{strategy}</h3>
              {variant ? <p className="ov-variant">{variant}</p> : null}
              <p className="ov-what">{supplyStory(o, run, monthName, start)}</p>
              <dl className="ov-figs">
                <div><dt>Cost per MWh</dt><dd className="ov-lcoe">{perMWh(o.eco.lcoe)}</dd></div>
                <div><dt>Score</dt><dd>{o.score.toFixed(1)}</dd></div>
              </dl>
              {st.length ? <p className="ov-status">{st.map(([cl, t]) => <span key={t} className={`badge badge-${cl}`}><span aria-hidden="true">{MK[cl]} </span>{t}</span>)}</p> : null}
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
