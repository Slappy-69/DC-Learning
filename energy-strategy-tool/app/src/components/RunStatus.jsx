import React, { useMemo } from 'react';
import { getRegistry, LABEL, COUNTRIES, activeFilterCount } from '../engine/index.js';
import { realismOn } from '../engine/defaults.js';
import { applyView, effectiveWeights } from '../engine/scoring.js';
import { sig, inDisplayCurrency } from '../format.js';

// What the page says about the run: the pill in the top bar, and inside "Run details" (work package 37) its one line, the
// run notes and the facts.

const stageText = (progress) => (progress && progress.current ? ` · ${progress.current.label} ${Math.round(progress.current.pct * 100)} %` : '');

// The pill's words sit in .pill-text, which ends in "…" if a phone-width header has no room for them all.
export function RunPill({ compute, run, running, outOfDate }) {
  const { status, progress } = compute;
  if (running) return <span className="run-pill pill-run"><span className="spinner" aria-hidden="true" /><span className="pill-text">Running{stageText(progress)}</span></span>;
  if (status === 'error') return <span className="run-pill pill-bad"><span aria-hidden="true">✕</span><span className="pill-text">Run failed</span></span>;
  if (status === 'done' && run && outOfDate) return <span className="run-pill pill-stale"><span aria-hidden="true">▲</span><span className="pill-text"><span className="pill-long">Results out of date</span><span className="pill-short">Out of date</span> · inputs changed</span></span>;
  if (status === 'done' && run) return <span className="run-pill pill-ok"><span aria-hidden="true">✓</span><span className="pill-text"><span className="pill-long">Results up to date</span><span className="pill-short">Up to date</span> · {run.options.length.toLocaleString('en-GB')} options · run {sig(compute.ms / 1000, 2)} s</span></span>;
  if (status === 'idle') return <span className="run-pill pill-note"><span aria-hidden="true">i</span><span className="pill-text"><span className="pill-long">No run yet: press Run simulation</span><span className="pill-short">No run yet</span></span></span>;
  return <span className="run-pill pill-note"><span aria-hidden="true">i</span><span className="pill-text">Waiting for the required inputs</span></span>;
}

// The line on the closed "Run details".
export function RunDetailsLine({ compute, run, running }) {
  const { status, progress } = compute;
  const nWarn = progress ? progress.warnings : 0;
  const stagesDone = progress ? progress.stages.filter((x) => x.status === 'done').length : 0;
  const nNotes = run ? run.runFlags.length : 0;
  const nCaution = run ? run.runFlags.filter((f) => f.severity === 'major' || f.severity === 'minor').length : 0;
  const state = running ? <>Running{stageText(progress)}</>
    : status === 'error' ? <span className="rd-bad"><span aria-hidden="true">✕ </span>Run failed</span>
      : status === 'idle' ? 'No run yet' : 'Complete';
  return (
    <>
      {state}
      {progress ? ` · ${stagesDone} of ${progress.stages.length} stages` : ''}
      {run ? ` · ${run.generation.screened.toLocaleString('en-GB')} of ${run.generation.totalCombinations.toLocaleString('en-GB')} screened${status === 'done' ? ` in ${sig(compute.ms / 1000, 2)} s` : ''}` : ''}
      {nWarn ? <> · <span className="rd-warn"><span aria-hidden="true">▲ </span>{nWarn} warning{nWarn === 1 ? '' : 's'}</span></> : ''}
      {run ? ` · ${nNotes} run note${nNotes === 1 ? '' : 's'}` : ''}{run && nCaution ? <> (<span className="rd-warn"><span aria-hidden="true">▲ </span>{nCaution} to check</span>)</> : null}
      <span className="rd-hint">{' · event log, rules applied, values not generated'}</span>
    </>
  );
}

const SEVERITY = { major: ['✕', 'Problem'], minor: ['▲', 'Caution'], info: ['i', 'Note'] };
export function RunNotes({ flags }) {
  if (!flags.length) return null;
  return (
    <>
      <h3 className="rd-notes-h">Run notes ({flags.length})</h3>
      <ul className="run-flags">
        {flags.map((f) => {
          const [mark, word] = SEVERITY[f.severity] || SEVERITY.info;
          return <li key={f.id} className={`sev-${f.severity}`}><span className="sev"><span aria-hidden="true">{mark} </span>{word} · {f.severity}</span> <span className="cat">{f.category}</span> {inDisplayCurrency(f.message)}</li>;
        })}
      </ul>
    </>
  );
}

// settings: those the results were run with (work package 42: the inputs can differ from them until the next run).
export function RunFacts({ run, view, inputs, settings, penaltyOn, siteBeta }) {
  const { w } = effectiveWeights(inputs.weights);
  const [unverifiedCount, recordCount] = useMemo(() => {
    const reg = Object.values(getRegistry());
    return [reg.filter((r) => r.label === LABEL).length, reg.length];
  }, []);
  const shown = useMemo(() => applyView(run.options, view).list.length, [run, view]);
  const viewFilterCount = activeFilterCount(view);
  const dominated = run.options.filter((o) => o.dominatedBy).length;
  const adequate = run.options.filter((o) => !o.adequacy || o.adequacy.adequate).length;
  const fitCounts = useMemo(() => {
    const c = { Fits: 0, 'Fits with flags': 0, 'Does not fit': 0 };
    for (const o of run.options) if (o.siteFit) c[o.siteFit.status]++;
    return c;
  }, [run]);
  const laidOut = fitCounts.Fits + fitCounts['Fits with flags'] + fitCounts['Does not fit'] > 0; // a large campus is not (study finding B-21: "0 fit, 0 with flags, 0 do not fit")
  return (
    <dl className="run-facts">
      <div><dt>Options</dt><dd>{shown.toLocaleString('en-GB')} shown / {run.options.length.toLocaleString('en-GB')} screened / {run.generation.totalCombinations.toLocaleString('en-GB')} combinations · {dominated.toLocaleString('en-GB')} dominated</dd></div>
      <div><dt>Power adequacy</dt><dd><span aria-hidden="true">✓ </span>{adequate.toLocaleString('en-GB')} adequate · <span aria-hidden="true">✕ </span>{(run.options.length - adequate).toLocaleString('en-GB')} not adequate. Adequate options rank first; none is hidden.</dd></div>
      {siteBeta && !laidOut ? <div><dt>Site fit</dt><dd>Not checked option by option in the run on a campus this size. Press Run site plan on the Site page to see whether the campus and its plant fit.</dd></div> : null}
      {siteBeta && laidOut ? <div><dt>Site fit</dt><dd><span aria-hidden="true">✓ </span>{fitCounts.Fits.toLocaleString('en-GB')} fit · <span aria-hidden="true">▲ </span>{fitCounts['Fits with flags'].toLocaleString('en-GB')} with flags · <span aria-hidden="true">✕ </span>{fitCounts['Does not fit'].toLocaleString('en-GB')} do not fit. {penaltyOn ? 'Site-fit penalty on: deliverability includes site fit.' : 'Status only: it changes no score or rank.'} The POC and gas-main positions set the route lengths, which are shown and not costed.</dd></div> : null}
      <div><dt>Model</dt><dd>{run.verification ? `Screening (representative days); best ${run.verification.verified} verified with the full year` : 'Full-year hourly (8760 h)'} · synthetic profiles · {COUNTRIES[run.country].name}</dd></div>
      <div><dt>Settings</dt><dd>Sample above cap: {settings.sampleAboveCap ? 'On' : 'Off'} · Hide dominated: {view.hideDominated ? 'On' : 'Off'} · View filters: {viewFilterCount}{settings.gridHandling === 'exceedance' ? <> · <strong className="warn-text">Grid capacity: exceedance mode</strong></> : null}{settings.rankCompliantFirst ? <> · <strong>Requirement-compliant options ranked first</strong></> : null}{penaltyOn ? <> · <strong>Site-fit penalty in deliverability: on</strong></> : null}</dd></div>
      <div><dt>Weights</dt><dd>Cost {(w.cost * 100).toFixed(0)} · Carbon {(w.carbon * 100).toFixed(0)} · {realismOn(inputs) ? 'Delay' : 'TTP'} {(w.ttp * 100).toFixed(0)} · {realismOn(inputs) ? 'Buildability' : penaltyOn ? 'Deliverability (incl. site fit)' : 'Deliv.'} {(w.deliverability * 100).toFixed(0)} %</dd></div>
      <div><dt>Unverified defaults</dt><dd>{unverifiedCount} of {recordCount} default records are <span className="tag tag-unverified">{LABEL}</span>{recordCount - unverifiedCount > 0 ? <> · {recordCount - unverifiedCount} <span className="tag tag-sourced">sourced — not independently checked</span></> : null}. The count affecting the leader needs a per-option record map (not in this slice).</dd></div>
    </dl>
  );
}
