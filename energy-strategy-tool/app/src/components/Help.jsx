import React, { useId, useState } from 'react';
import { helpFor } from '../engine/help.js';

// The "?" next to a parameter (work package 31, OPEN-QUESTIONS 181, 183, 184): what it is, its basis and what it does
// in the T1 example, shown on click (works without a mouse and on a phone).
// Visual rework, work package 40 (item 13): the "?" sits beside the field's label, and its text opens under the input;
// useHelp gives the two parts apart so a field can place them. HelpButton keeps them together (toggles).
export function useHelp(path, label) {
  const [open, setOpen] = useState(false);
  const id = useId();
  if (!path) return [null, null];
  const h = open ? helpFor(path) : null;
  const button = <button type="button" className="help-btn" aria-expanded={open} aria-controls={id} aria-label={`What is "${label}"?`} onClick={() => setOpen(!open)}>?</button>;
  const panel = open ? (
    <span id={id} className="help-panel" role="note">
      {h ? <>
        {h.what ? <span className="help-line">{h.what}</span> : null}
        <span className="help-line">{h.basis}{h.range ? ` ${h.range}` : ''}</span>
        <span className="help-line">{h.example}</span>
      </> : <span className="help-line">No record for this parameter.</span>}
    </span>
  ) : null;
  return [button, panel];
}
export function HelpButton({ path, label }) {
  const [button, panel] = useHelp(path, label);
  if (!button) return null;
  return <span className="help">{button}{panel}</span>;
}
