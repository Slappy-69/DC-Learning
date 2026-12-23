import React, { useId } from 'react';
import { campusDelivery, noneFullText, partialLabel, buildablePartialText, buildablePartial } from '../engine/optionfacts.js';

// The tick box of the Overview, Options and Trade-offs views (owner, 2026-12-23: "The top options need to be options that
// deliver all the power ... And then if there's a tick box or something for the rest, that's fine."). Off by default. It
// always shows how many options it brings in, and it is a view setting: no run, score or rank changes with it. When no
// option powers the whole campus there is nothing to leave out: one sentence says so and every option is shown.
export default function CampusTick({ run, view, setView, onChange = null }) {
  const id = useId();
  const d = campusDelivery(run);
  if (!d || d.noneFull) return null;
  const set = (on) => { if (onChange) onChange(); setView({ ...view, showPartial: on }); };
  return (
    <span className={`campus-tick${d.partial ? '' : ' campus-tick-none'}`}>
      <input id={id} type="checkbox" checked={!!d.partial && view.showPartial === true} disabled={!d.partial} onChange={(e) => set(e.target.checked)} />
      <label htmlFor={id}>{partialLabel(d.partial)}</label>
    </span>
  );
}

// What the reader must know first: no option powers it all, or the leader does but is unlikely to be built.
export function CampusNote({ run, onDetail = null }) {
  const none = noneFullText(campusDelivery(run));
  const tierC = none ? null : buildablePartialText(run);
  if (!none && !tierC) return null;
  const o = tierC ? buildablePartial(run) : null;
  return (
    <p className="campus-note" role="note"><span className="mk" aria-hidden="true">▲</span> {none || tierC}{o && onDetail ? <> <button type="button" className="link-btn" onClick={() => onDetail(o.id)}>Detail<span aria-hidden="true"> ▸</span></button></> : null}</p>
  );
}
