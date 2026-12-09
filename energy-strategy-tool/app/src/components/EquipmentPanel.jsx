// The Equipment section of the inputs (work package 36; owner 2026-11-13, OPEN-QUESTIONS 267): every figure of each
// equipment class, folded shut by default, each with its default and source. A changed figure is kept in
// inputs.equipment ({ class: { figure: value } }), used by the next run, and flagged on every option that uses it as the
// engineer's value. Empty = the default.
import React, { useEffect, useId, useState } from 'react';
import { TECH, EQUIPMENT_CLASSES, EQUIPMENT_BASE, getRegistry, isSourced } from '../engine/defaults.js';
import { figureName } from '../engine/equipment.js';
import { UnverifiedTag } from './Field.jsx';

const num = (x) => Number(Number(x).toPrecision(6)).toLocaleString('en-GB');
const edited = (eq, id, k) => eq && eq[id] && eq[id][k] != null && Number.isFinite(Number(eq[id][k])) && Number(eq[id][k]) !== EQUIPMENT_BASE[id][k];

function FigureInput({ id, k, value, onCommit, label }) {
  const shown = value == null ? '' : String(value);
  const [draft, setDraft] = useState(shown);
  useEffect(() => setDraft(shown), [shown]);
  const commit = () => {
    const t = draft.trim();
    if (t === '') { if (value != null) onCommit(null); return; }
    const x = Number(t);
    if (!Number.isFinite(x)) { setDraft(shown); return; }
    if (x !== value) onCommit(x);
  };
  return (
    <input type="number" inputMode="decimal" step="any" className="eq-input" value={draft} placeholder={num(EQUIPMENT_BASE[id][k])} aria-label={label}
      onChange={(e) => setDraft(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
  );
}

function ClassBlock({ id, eq, setFigure, resetClass }) {
  const reg = getRegistry();
  const t = TECH[id];
  const keys = Object.keys(EQUIPMENT_BASE[id]).filter((k) => typeof EQUIPMENT_BASE[id][k] === 'number');
  const nEdited = keys.filter((k) => edited(eq, id, k)).length;
  const hid = useId();
  return (
    <details className="eq-class" data-class={id}>
      <summary><span className="eq-class-name">{t.name}</span> <span className="eq-class-sum">{nEdited ? `${nEdited} figure${nEdited === 1 ? '' : 's'} changed` : 'defaults'}</span></summary>
      <table className="mini eq-table" aria-describedby={hid}>
        <caption id={hid} className="sr-only">{t.name}: each figure with your value (empty = the default), the default and its source</caption>
        <thead><tr><th scope="col">Figure</th><th scope="col">Your value</th><th scope="col">Default</th><th scope="col">Unit</th><th scope="col">Source</th></tr></thead>
        <tbody>
          {keys.map((k) => {
            const path = `tech.${id}.${k}`;
            const r = reg[path];
            const v = eq && eq[id] ? eq[id][k] : null;
            const ch = edited(eq, id, k);
            return (
              <tr key={k} className={ch ? 'eq-changed' : undefined}>
                <th scope="row">{figureName(k)}{ch ? <span className="eq-mark"> · your value</span> : null}</th>
                <td><FigureInput id={id} k={k} value={v == null ? null : Number(v)} label={`${figureName(k)}, ${t.name}${r && r.unit ? ` (${r.unit})` : ''}`} onCommit={(x) => setFigure(id, k, x)} /></td>
                <td className="num">{num(EQUIPMENT_BASE[id][k])}</td>
                <td className="small">{r ? r.unit : ''}</td>
                <td className="small eq-src">{r ? <><UnverifiedTag path={path} compact />{isSourced(r) && r.source ? <span className="eq-src-t"> {r.source.split(':')[0]}</span> : null}</> : null}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {nEdited ? <button type="button" className="link-btn" onClick={() => resetClass(id)}>Use the defaults for {t.name}</button> : null}
    </details>
  );
}

export default function EquipmentPanel({ inputs, update }) {
  const eq = inputs.equipment && typeof inputs.equipment === 'object' ? inputs.equipment : {};
  const setFigure = (id, k, x) => {
    const cls = { ...(eq[id] || {}) };
    if (x == null || x === EQUIPMENT_BASE[id][k]) delete cls[k]; else cls[k] = x;
    const next = { ...eq };
    if (Object.keys(cls).length) next[id] = cls; else delete next[id];
    update('equipment', next);
  };
  const resetClass = (id) => { const next = { ...eq }; delete next[id]; update('equipment', next); };
  return (
    <div className="equipment" id="equipment-panel">
      <p className="note">Every figure of each equipment class, with its default and source (hover the label for the source in full). Leave a figure empty for the default. A figure you change is used by the next run and flagged on every option that uses it as your value (OPEN-QUESTIONS 267). The named models that fit each option best are suggested in the option detail, as advice only.</p>
      {EQUIPMENT_CLASSES.map((id) => <ClassBlock key={id} id={id} eq={eq} setFigure={setFigure} resetClass={resetClass} />)}
    </div>
  );
}

export function equipmentSummary(inputs) {
  const eq = inputs.equipment && typeof inputs.equipment === 'object' ? inputs.equipment : {};
  let n = 0;
  for (const id of EQUIPMENT_CLASSES) for (const k of Object.keys((eq[id] || {}))) if (k in EQUIPMENT_BASE[id] && edited(eq, id, k)) n += 1;
  return n ? `${n} figure${n === 1 ? '' : 's'} changed` : `${EQUIPMENT_CLASSES.length} classes at their defaults`;
}
