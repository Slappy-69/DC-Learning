import React, { useMemo } from 'react';
import { supplyStages, stageCaption, itemText, mwText, lower } from './supplyStages.js';
import { monthName } from './PhasingChart.jsx';

// The supply diagram (work package 45, item 3; owner, 2026-12-15): a simple single-line style drawing of what feeds the
// campus, one panel per stage over the years, so the story is told by the drawing (for example engines bridging until
// the grid arrives, then retired or kept on standby). Boxes for the grid, each kind of plant (with the number of units
// and their size), the batteries, solar and wind, the campus, and the standby plant; arrows from each supply to the
// campus. Every figure is the option's own (supplyStages.js); the drawing changes nothing. It is not tied to the Site
// tab and not in the PDF (Claude's reading, OPEN-QUESTIONS 332).

const BOX_W = 168, BOX_H = 40, GAP = 10, BUS_X = 196, CAMPUS_X = 220, CAMPUS_W = 116, W = 364, TOP = 8, SB_W = CAMPUS_W + 28;

function SourceBox({ i, y }) {
  const lines = [i.label, i.key === 'grid' ? `${mwText(i.mw)} MW${i.ppa ? ` · ${i.ppa}` : ''}`
    : i.spare ? `${i.units} × ${mwText(i.unitMW)} MW, ${i.spare} spare`
    : i.units && i.unitMW ? `${i.units} × ${mwText(i.unitMW)} MW = ${mwText(i.mw)} MW${i.mwFrom != null ? ` (from ${mwText(i.mwFrom)})` : ''}`
      : i.mwh ? `${mwText(i.mw)} MW / ${mwText(i.mwh)} MWh` : `${mwText(i.mw)} ${i.unit || 'MW'}`];
  return (
    <g className={`sd-box sd-${i.src || 'grid'}${i.firm === false ? ' sd-notfirm' : ''}`}>
      <rect x={1} y={y} width={BOX_W} height={BOX_H} rx={4} className="sd-rect" />
      <rect x={1} y={y} width={6} height={BOX_H} rx={2} className="sd-stripe" />
      <text x={13} y={y + 16} className="sd-t1">{lines[0].length > 26 ? `${lines[0].slice(0, 25)}…` : lines[0]}</text>
      <text x={13} y={y + 32} className="sd-t2">{lines[1]}</text>
      <line x1={BOX_W + 1} y1={y + BOX_H / 2} x2={BUS_X} y2={y + BOX_H / 2} className="sd-wire" />
    </g>
  );
}

function StagePanel({ st, stages, start, ppa }) {
  const items = st.supply.map((i) => (i.key === 'grid' && ppa ? { ...i, ppa } : i));
  const nSrc = Math.max(1, items.length);
  const srcH = nSrc * BOX_H + (nSrc - 1) * GAP;
  const campusH = 64;
  const sb = st.standby;
  const busTop = TOP + BOX_H / 2, busBot = TOP + srcH - BOX_H / 2;
  const cy = TOP + Math.max(0, Math.min(srcH / 2 - campusH / 2, srcH - campusH));
  // The drawing's height: the sources, or the campus with its standby boxes under it (each 34 high, 40 apart), whichever
  // reaches lower.
  const H = Math.max(TOP + srcH, cy + campusH + (sb.length ? 22 + (sb.length - 1) * 40 + 34 : 0)) + 8;
  const midBus = (busTop + busBot) / 2;
  const caption = stageCaption(stages, st.i);
  const when = `${monthName(start, st.from)}${st.to > st.from ? ` to ${monthName(start, st.to)}` : ''}${st.last ? ' and after' : ''}`;
  const c = st.campus;
  const label = `Stage ${st.i + 1}, ${when}. ${caption} Supplies: ${items.map(itemText).join('; ')}. Campus: ${c.n} of ${c.of} buildings, ${mwText(c.it)} MW IT.${sb.length ? ` Standby: ${sb.map((s) => `${lower(s.label)} ${mwText(s.mw)} MW`).join('; ')}.` : ''}`;
  return (
    <li className="sd-stage">
      <p className="sd-when"><strong>Stage {st.i + 1}</strong> · {when}</p>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={label} className="sd-svg">
        <defs>
          <marker id={`sd-arrow-${st.i}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" className="sd-arrowhead" />
          </marker>
        </defs>
        {items.map((i, k) => <SourceBox key={i.key} i={i} y={TOP + k * (BOX_H + GAP)} />)}
        {items.length ? <line x1={BUS_X} y1={busTop} x2={BUS_X} y2={Math.max(busBot, busTop + 0.01)} className="sd-bus" /> : null}
        <line x1={BUS_X} y1={midBus} x2={CAMPUS_X - 2} y2={Math.max(cy + 12, Math.min(cy + campusH - 12, midBus))} className="sd-wire" markerEnd={`url(#sd-arrow-${st.i})`} />
        <g className="sd-campus">
          <rect x={CAMPUS_X} y={cy} width={CAMPUS_W} height={campusH} rx={4} className="sd-rect sd-campus-rect" />
          <text x={CAMPUS_X + 8} y={cy + 17} className="sd-t1">Campus</text>
          <text x={CAMPUS_X + 8} y={cy + 34} className="sd-t2">{c.n} of {c.of} building{c.of === 1 ? '' : 's'}</text>
          <text x={CAMPUS_X + 8} y={cy + 51} className="sd-t2">{mwText(c.it)} MW IT</text>
        </g>
        {sb.map((s, k) => {
          const y = cy + campusH + 22 + k * 40;
          return (
            <g key={s.key} className="sd-standby">
              <line x1={CAMPUS_X + CAMPUS_W / 2} y1={cy + campusH} x2={CAMPUS_X + CAMPUS_W / 2} y2={y} className="sd-wire sd-dash" />
              <rect x={CAMPUS_X - 4} y={y} width={SB_W} height={34} rx={4} className="sd-rect sd-sb-rect" />
              <text x={CAMPUS_X + 4} y={y + 14} className="sd-t3">{s.label.length > 23 ? `${s.label.slice(0, 22)}…` : s.label}</text>
              <text x={CAMPUS_X + 4} y={y + 28} className="sd-t3">{s.units && s.unitMW ? `${s.units} × ${mwText(s.unitMW)} MW` : `${mwText(s.mw)} MW`}{/standby/i.test(s.label) ? '' : ' · standby'}</text>
            </g>
          );
        })}
      </svg>
      <p className="sd-caption">{caption}</p>
    </li>
  );
}

export default function SupplyDiagram({ option: o, run, start }) {
  const stages = useMemo(() => (o && run ? supplyStages(o, run) : []), [o, run]);
  const ppa = useMemo(() => {
    const p = String((o && o.name) || '').split(' · ').find((x) => /^PPA /.test(x));
    return p || null;
  }, [o]);
  if (!o) return null;
  return (
    <section className="supply-diagram" aria-labelledby={`sd-h-${o.id}`}>
      <h3 id={`sd-h-${o.id}`} className="sd-title">How it is supplied, stage by stage</h3>
      {stages.length ? (
        <>
          <p className="note sd-key"><span className="sd-k sd-k-firm" aria-hidden="true" /> supplies the campus <span className="sd-k sd-k-sb" aria-hidden="true" /> standby only (backup) · units × unit size = MW · a battery outlined in dashes is not counted as firm supply</p>
          {/* Focusable, so a keyboard can scroll the stages sideways when they are wider than the page (axe: scrollable-region-focusable). */}
          <ol className="sd-stages" tabIndex={0} aria-label={`${stages.length} supply stage${stages.length === 1 ? '' : 's'}; scroll sideways for more`}>
            {stages.map((st) => <StagePanel key={st.i} st={st} stages={stages} start={start} ppa={ppa} />)}
          </ol>
        </>
      ) : <p className="note">No supply reaches the campus within the timeline.</p>}
    </section>
  );
}
