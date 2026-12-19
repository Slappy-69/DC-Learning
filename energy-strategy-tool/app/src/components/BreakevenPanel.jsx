import React, { useEffect, useRef, useState } from 'react';
import { breakevenSteps, nearestFlips, gridDateAt, breakevenCompetitorCount, breakevenDriverCount } from '../engine/breakeven.js';
import { normalizeInputs } from '../engine/defaults.js';
import { UnverifiedTag } from './Field.jsx';
import { sig } from '../format.js';
import { siteFor } from './SiteView.jsx';
import { onRunRelease } from '../runCaches.js';

// Breakeven table (BRIEF §13.3; work package 17; OPEN-QUESTIONS 93–97): the leader against five competitors on the
// eight drivers that move its score most. Run on request, one re-run per tick so the page stays responsive; the run,
// its scores and its ranking are never changed.

// Results by run, weights and scoring settings (the leader and the scores depend on them); small LRU.
const beCache = new Map();
let latest = null;
// Let go when a new run starts (known issue 78).
onRunRelease('breakevens', () => { const n = beCache.size + (latest ? 1 : 0); beCache.clear(); latest = null; return n; });
export const breakevenKey = (run) => `${run.inputHash || ''}|${JSON.stringify(run.scoring.weights)}|${run.inputs.settings.costMetric}|${run.inputs.settings.carbonMetric}|${run.inputs.settings.rankCompliantFirst ? 1 : 0}`;
// The breakevens for the run on screen, if they were run for it (for the summary and the PDF).
export function latestBreakevens(run) {
  if (!latest || !run || latest.key !== breakevenKey(run)) return null;
  return latest.result;
}

function cellText(row, cell, be, side) {
  const f = cell.flips[side];
  if (!f) return 'no flip';
  if (row.id === 'grid-date') return `${f.text} (${gridDateAt(be, f.at)})`;
  return f.text;
}

export default function BreakevenPanel({ run, onResult = null }) {
  const key = breakevenKey(run);
  const [state, setState] = useState(() => ({ key, ...(beCache.get(key) || {}) }));
  const timer = useRef(null);
  useEffect(() => {
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    if (state.key !== key) setState({ key, ...(beCache.get(key) || {}) });
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const start = () => {
    if (state.busy) return;
    let it;
    try { it = breakevenSteps(run, { site: siteFor(normalizeInputs(run.inputs)) }); } catch (e) { setState({ key, error: String(e && e.message ? e.message : e) }); return; }
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    setState({ key, busy: true, progress: { done: 0, total: 1, label: 'starting' } });
    const tick = () => {
      try {
        const r = it.next();
        if (r.done) {
          const v = { result: r.value, ms: (typeof performance !== 'undefined' ? performance.now() : 0) - t0 };
          beCache.set(key, v);
          while (beCache.size > 6) beCache.delete(beCache.keys().next().value);
          latest = { key, result: r.value };
          setState({ key, ...v });
          if (onResult) onResult();
          timer.current = null;
          return;
        }
        setState((s) => (s.key === key ? { ...s, progress: r.value } : s));
        timer.current = setTimeout(tick, 0);
      } catch (e) {
        setState({ key, error: String(e && e.message ? e.message : e) });
        timer.current = null;
      }
    };
    timer.current = setTimeout(tick, 0);
  };
  const mine = state.key === key;
  const busy = mine && state.busy;
  const be = mine ? state.result : null;
  const p = mine ? state.progress : null;
  const near = be ? nearestFlips(be, 3) : [];
  const nFlips = be ? be.rows.reduce((a, r) => a + r.cells.reduce((b, c) => b + (c.flips.down ? 1 : 0) + (c.flips.up ? 1 : 0), 0), 0) : 0;
  const nComp = be ? be.competitors.length : breakevenCompetitorCount();
  const sideWord = (r, side) => (r.id === 'grid-date' ? (side === 'down' ? 'Earlier' : 'Later') : (side === 'down' ? 'Lower' : 'Higher'));
  // Visual rework, work package 39 (item 9): the finding in the title, the nearest changes of leader in a line above the
  // table, a dot for "no change of leader in the driver's range" and an amber cell where a competitor takes the lead.
  return (
    <section className="be" aria-labelledby="be-h">
      <h3 id="be-h">{be ? (nFlips ? `Breakevens: ${nFlips} change${nFlips === 1 ? '' : 's'} would put another option first` : 'Breakevens: no change within the drivers\' ranges puts another option first') : `Breakevens: the leader against ${nComp} competitor${nComp === 1 ? '' : 's'}`}</h3>
      <p className="dv-intro">For the leader (#1) and each competitor, the value of each driver, nearest its current value, at which the two swap places. Competitors: #2, then the best option of each other strategy. Drivers: the {be ? be.rows.length : breakevenDriverCount()} that move the leader's weighted score most. Each option is re-run with the engine the ranking uses; the run, its scores and ranks are not changed.</p>
      <div className="btn-row">
        <button type="button" className="chip-btn be-run" onClick={start} disabled={busy}>{busy ? 'Running…' : be ? 'Run again' : 'Run breakevens'}</button>
      </div>
      <p className="be-note" role="status" aria-live="polite">
        {busy && p ? `Re-running ${p.done} of about ${p.total}: ${p.label}.`
          : mine && state.error ? `Could not run: ${state.error}`
            : be ? `Done: ${be.competitors.length} competitors × ${be.rows.length} drivers, ${be.evaluations} re-runs${state.ms != null ? ` in ${sig(state.ms / 1000, 2)} s` : ''}; ${nFlips} flip${nFlips === 1 ? '' : 's'} found.`
              : 'About 200–400 re-runs; a few seconds to a minute on this device.'}
      </p>
      {be ? (
        <>
          {near.length
            ? <p className="small be-nearest"><strong><span aria-hidden="true">▲ </span>Nearest flips:</strong> {near.map((f) => f.text).join('; ')}.</p>
            : <p className="small be-nearest be-nearest-none"><strong><span aria-hidden="true">✓ </span>No flip</strong> within the drivers' ranges: the leader stays ahead of every competitor on every driver.</p>}
          <p className="be-legend"><span className="be-dot" aria-hidden="true">·</span> no change of leader anywhere in the driver's range · <span className="be-sw" aria-hidden="true" /> the value at which that option takes the lead (a cell names only the sides where it does)</p>
          <div className="dv-scroll" role="region" aria-label="Breakeven table" tabIndex={0}>
            <table className="mini be-table">
              <caption className="sr-only">Driver values at which a competitor and the leader swap places, below and above the current value</caption>
              <thead>
                <tr><th scope="col">Driver and its range</th>{be.competitors.map((c) => <th scope="col" key={c.id} title={c.name}>#{c.rank}<span className="be-th-sub"> would lead if…</span></th>)}</tr>
              </thead>
              <tbody>
                {be.rows.map((r) => (
                  <tr key={r.id} data-driver={r.id}>
                    <th scope="row">{r.label}<span className="dv-basis">{r.lowText} to {r.highText}{r.widened ? ' (widened to include the value you entered, outside the record\'s range)' : ''} · <UnverifiedTag path={r.record} compact /></span></th>
                    {r.cells.map((c) => {
                      const any = c.flips.down || c.flips.up;
                      if (!any) return <td key={c.competitorId} data-competitor={c.competitorId} className="be-none"><span aria-hidden="true">·</span><span className="sr-only">{sideWord(r, 'down')}: no flip. {sideWord(r, 'up')}: no flip.</span></td>;
                      return (
                        <td key={c.competitorId} data-competitor={c.competitorId} className="be-flip">
                          {['down', 'up'].map((side) => (c.flips[side]
                            ? <span key={side} className="be-side"><span className="mk" aria-hidden="true">▲</span> {sideWord(r, side)}: {cellText(r, c, be, side)}</span>
                            : <span key={side} className="sr-only">{sideWord(r, side)}: no flip.</span>))}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="plain small be-comps">{be.competitors.map((c) => <li key={c.id}>#{c.rank} {c.name} (score {sig(c.score, 4)})</li>)}</ul>
          <details className="sens-fold">
            <summary>How the breakevens are worked out</summary>
            <ul className="dv-notes">
              <li>Search: each side of the current value is checked at its middle and its end, and the first change of order is narrowed to {Math.round(be.tolerance * 100)} % of the driver's range (<UnverifiedTag path="sensitivity.breakevenTolerance" compact />), or to one month, one year or one hour for whole-number drivers. A swap that reverses again between two checked points is not seen.</li>
              <li>Order as in the ranking: power adequacy first, then the weighted score on the run's axis scales (not clipped at 0 and 100, so options beyond the run's range still compare). Scope: {be.competitors.length} competitors × {be.rows.length} drivers, run settings (§13.3 default 5 × 8) <UnverifiedTag path="sensitivity.breakevenCompetitors" compact />.{be.baseModel === 'full-year re-run' ? ' The run used the representative-day screening tier, so today\'s values of the leader and the competitors were re-run over the full year, as every other point in the table is.' : ''}</li>
            </ul>
          </details>
        </>
      ) : null}
    </section>
  );
}
