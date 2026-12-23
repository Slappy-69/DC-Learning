import React from 'react';
import { LABEL } from '../engine/defaults.js';
import { monthLabel, sig } from '../format.js';

// What site fit does and does not change (§5.7, §9.9, §10.4, §11), in words. The status is never a weight:
// it enters a score only through the optional site-fit penalty and the order only through "Rank
// requirement-compliant options first" (both off by default). Site inputs are another matter: the POC and
// gas-main positions set the route lengths, shown and not costed since work package 47 (OPEN-QUESTIONS 314); every
// score moves with the relative scale (§11). Ground
// solar is sized from the ground area for PV, never from the layout (OPEN-QUESTIONS 54, 2026-10-22).
function siteFitEffect(inputs) {
  const d = (inputs && inputs.deliverability) || {};
  const s = (inputs && inputs.settings) || {};
  const status = d.siteFitPenalty
    ? `The site-fit penalty is on, so the status lowers deliverability (${d.siteFitFlagsPenalty} points for "Fits with flags", ${d.siteFitNoFitPenalty} for "Does not fit").`
    : 'The status changes no score.';
  const order = s.rankCompliantFirst
    ? 'No option is hidden or demoted for not fitting; "Rank requirement-compliant options first" is on, but compliance reads the resilience status only, not site fit.'
    : 'No option is hidden or demoted for not fitting.';
  return `${status} ${order} The layout never resizes an option: ground solar comes from the ground area for PV. The POC and gas-main positions set the route lengths, which are shown and not costed.`;
}

// Grid shortfall analysis (OPEN-QUESTIONS 38, step 1, 2026-10-22): the phased design load (contracted IT at the
// design-day PUE plus ancillary) against the offered grid capacity, month by month, for each cooling type the run
// generates. Temporary = before the full grid connection date; permanent = from it on.
// One hourly PUE profile since work package 20 (the entered annual and maximum PUE), in place of one per cooling type.
const PROFILE_NAME = 'Entered PUE';
function ShortfallSection({ sf, start }) {
  const part = (x) => (x.months
    ? <>peak {sig(x.peakMW, 3)} MW in {monthLabel(start, x.peakMonth)}; {x.months} month{x.months === 1 ? '' : 's'} from {monthLabel(start, x.firstMonth)}</>
    : 'none');
  return (
    <section aria-labelledby="rs-shortfall" className="rs-wide" tabIndex={0}>
      <h3 id="rs-shortfall">Grid shortfall against the design load</h3>
      <p className="small">Design load: the full contracted IT, phased, at the design-day PUE plus ancillary load, against the offered grid capacity. Temporary shortfall is before the full grid connection ({monthLabel(start, sf.fullGridMonth)}); permanent shortfall is from it on. On-site generation must close both for an option to be adequate.</p>
      <table className="mini">
        <thead><tr><th scope="col">Cooling</th><th scope="col" className="num">Design load</th><th scope="col">Temporary shortfall</th><th scope="col">Permanent shortfall</th><th scope="col" className="num">IT the full grid supports</th></tr></thead>
        <tbody>
          {sf.byCooling.map((c) => (
            <tr key={c.cooling}>
              <th scope="row">{PROFILE_NAME}<div className="sub">design-day PUE {c.peakPUE.toFixed(2)}</div></th>
              <td className="num">{sig(c.designMW, 3)} MW</td>
              <td>{part(c.temporary)}</td>
              <td>{part(c.permanent)}</td>
              <td className="num">{sig(c.itSupportedMW, 3)} MW IT<div className="sub">on {sig(c.fullGridMW, 3)} MW grid</div></td>
            </tr>
          ))}
        </tbody>
      </table>
      <h4>IT load the grid supports, by grid period</h4>
      <table className="mini">
        <thead><tr><th scope="col">Grid period</th><th scope="col" className="num">Grid</th>{sf.byCooling.map((c) => <th key={c.cooling} scope="col" className="num">{PROFILE_NAME}</th>)}</tr></thead>
        <tbody>
          {(sf.byCooling[0] && sf.byCooling[0].periods ? sf.byCooling[0].periods : []).map((p, i) => (
            <tr key={p.fromMonth}>
              <th scope="row">{monthLabel(start, p.fromMonth)} – {monthLabel(start, p.toMonth)}</th>
              <td className="num">{sig(p.gridMW, 3)} MW</td>
              {sf.byCooling.map((c) => <td key={c.cooling} className="num">{sig(c.periods[i].itSupportedMW, 3)} MW IT</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      <h4>Grid-matched phasing (reference, not ranked)</h4>
      <p className="small">Each phase energised no earlier than planned and only once the grid alone carries the cumulative IT at the design-day PUE plus ancillary load: what the campus could do with no on-site generation.</p>
      <table className="mini">
        <thead><tr><th scope="col">Phase</th><th scope="col" className="num">Cumulative IT</th><th scope="col">Planned</th>{sf.byCooling.map((c) => <th key={c.cooling} scope="col">{PROFILE_NAME}</th>)}</tr></thead>
        <tbody>
          {(sf.byCooling[0] && sf.byCooling[0].gridMatched ? sf.byCooling[0].gridMatched : []).map((g, i) => (
            <tr key={g.phase}>
              <th scope="row">{g.phase}</th>
              <td className="num">{sig(g.cumITMW, 3)} MW</td>
              <td>{monthLabel(start, g.plannedMonth)}</td>
              {sf.byCooling.map((c) => { const x = c.gridMatched[i]; return <td key={c.cooling}>{x.gridMonth == null ? <span className="flag-text">not within the timeline</span> : <>{monthLabel(start, x.gridMonth)}{x.delayMonths > 0 ? <div className="sub">{x.delayMonths} months later</div> : <div className="sub">on time</div>}</>}</td>; })}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

// Run summary (BRIEF §12): total combinations, compatibility rules with counts, "values not
// generated" with Include controls, sampling state and counts, dispatch handling modes.
// C17/C18 notes without the site-fit count, for when the Site tab (Beta) is off (BRIEF §8 rules, walkthrough 2026-10-21).
const SITE_NOTE_BASE = { C17: 'GIS reduces substation footprint.', C18: 'Double-deck and in-building arrangements reduce genset footprint.' };

export default function RunSummary({ run, onInclude, onSamplingOff, open, onToggle, siteBeta = false }) {
  const g = run.generation;
  const fit = { Fits: 0, 'Fits with flags': 0, 'Does not fit': 0 };
  for (const o of run.options) if (o.siteFit) fit[o.siteFit.status]++;
  return (
    <details className="run-summary" open={open} onToggle={(e) => onToggle(e.currentTarget.open)}>
      <summary>
        <span className="section-title">Run summary</span>
        <span className="rs-line">
          {g.totalCombinations.toLocaleString('en-GB')} combinations · {g.screened.toLocaleString('en-GB')} screened
          {g.sampled ? ' (sampling on)' : ''} · {run.rules.filter((r) => r.id !== 'd').reduce((s, r) => s + r.removed, 0).toLocaleString('en-GB')} impossible not generated
          · {g.valuesNotGenerated.length} choices with values not generated
        </span>
      </summary>
      <div className="rs-body">
        <div className="rs-grid">
          <section aria-labelledby="rs-gen">
            <h3 id="rs-gen">Generation</h3>
            <ul className="plain">
              <li>Open-choice product: {g.rawTotal.toLocaleString('en-GB')}; after n/a collapse: {g.collapsedTotal.toLocaleString('en-GB')}; valid after compatibility rules: {g.validCombinations.toLocaleString('en-GB')}.</li>
              <li>Built-in options: {g.archetypes} ({g.archetypesOutsideSpace} sit outside the open choices and are added){(g.archetypesLeftOut || []).length ? `; ${g.archetypesLeftOut.length} left out: a technology they use is not ticked, or gas is not available` : ''}.</li>
              <li>Total combinations: <strong>{g.totalCombinations.toLocaleString('en-GB')}</strong>. Screened: <strong>{g.screened.toLocaleString('en-GB')}</strong>.</li>
              <li>
                Sample above cap: <strong>{g.sampling ? 'On' : 'Off'}</strong> <span className="tag tag-unverified" title="judgement">{LABEL}</span>. Cap {g.cap.toLocaleString('en-GB')} <span className="tag tag-unverified" title="run setting">{LABEL}</span>.
                {g.sampled ? (
                  <span className="notice-inline"> {g.screened.toLocaleString('en-GB')} of {g.totalCombinations.toLocaleString('en-GB')} combinations screened (sampling on; seeded Latin hypercube, {g.lhsRepaired} draws repaired to valid unique combinations). <button type="button" className="link-btn" onClick={onSamplingOff}>Screen all</button> · lock a choice to narrow the space.</span>
                ) : null}
              </li>
              <li>Scoring set: every screened option ({run.options.length.toLocaleString('en-GB')}){g.sampled ? ', i.e. the screened sample' : ''}. View filters never change any score or rank.</li>
            </ul>
          </section>
          <section aria-labelledby="rs-rules">
            <h3 id="rs-rules">Compatibility rules</h3>
            <table className="mini">
              <thead><tr><th scope="col">Rule</th><th scope="col" className="num">Removed</th></tr></thead>
              <tbody>
                {run.rules.map((r) => (
                  <tr key={r.id}><td title={r.detail}>{r.name}<div className="sub">{r.detail}</div></td><td className="num">{r.removed.toLocaleString('en-GB')}{r.id === 'd' ? ' collapsed' : ''}</td></tr>
                ))}
              </tbody>
            </table>
          </section>
          <section aria-labelledby="rs-vng" className="rs-wide">
            <h3 id="rs-vng">Values not generated</h3>
            <ul className="plain vng">
              {g.valuesNotGenerated.map((c) => (
                <li key={c.id}>
                  <strong>{c.noInclude ? '' : `${c.id} `}{c.name}:</strong> {c.omitted.map((o) => `${o.label}${o.reason === 'excluded by user' ? ' (excluded by user)' : ''}`).join(', ')} not generated
                  {' '}({[...new Set(c.omitted.map((o) => o.reason))].filter((r) => r !== 'excluded by user').join(', ') || 'excluded by user'})
                  {' '}{c.noInclude ? null : <button type="button" className="link-btn" onClick={() => onInclude(c.id, c.omitted.map((o) => o.value))}>{c.id === 'C11' ? 'Include wind' : 'Include'}</button>}
                  {!siteBeta && SITE_NOTE_BASE[c.id] ? <div className="sub">{SITE_NOTE_BASE[c.id]}</div>
                    : c.note ? <div className={c.doesNotFit ? 'sub site-note' : 'sub'}>{c.note}</div> : null}
                </li>
              ))}
            </ul>
          </section>
          {run.shortfall ? <ShortfallSection sf={run.shortfall} start={run.meta ? run.meta.analysisStart : run.inputs.project.analysisStart} /> : null}
          <section aria-labelledby="rs-site">
            <h3 id="rs-site">Site layout</h3>
            {run.site ? (
              <ul className="plain">
                <li>Boundary: {run.site.source === 'area' ? 'rectangle from the site area and aspect ratio' : `${run.site.source} polygon`} ({run.site.edges} edges); gross {(run.site.grossM2 / 10000).toFixed(2)} ha, buildable envelope {(run.site.envelopeM2 / 10000).toFixed(2)} ha, net developable {(run.site.netM2 / 10000).toFixed(2)} ha after the roads, parking and landscaping allowance.</li>
                <li>Exclusions {run.site.exclusions} ({run.site.hardExclusions} hard), height zones {run.site.heightZones}, receptors {run.site.receptors}. Raster {run.site.cellM} m cells ({run.site.nx} × {run.site.ny}) <span className="tag tag-unverified" title="run setting">{LABEL}</span>.</li>
                {siteBeta && !(fit.Fits + fit['Fits with flags'] + fit['Does not fit']) ? <li>Site fit: not checked option by option on a campus this size. Press Run site plan on the Site page to see whether the campus and its plant fit. {siteFitEffect(run.inputs)}</li>
                  : siteBeta ? <li>Site fit: <strong>{fit.Fits.toLocaleString('en-GB')}</strong> fit, <strong>{fit['Fits with flags'].toLocaleString('en-GB')}</strong> fit with flags, <strong>{fit['Does not fit'].toLocaleString('en-GB')}</strong> do not fit. Site fit is a status, not a weight. {siteFitEffect(run.inputs)} Site-fit penalty in deliverability: <strong>{run.inputs.deliverability && run.inputs.deliverability.siteFitPenalty ? 'on' : 'off'}</strong> <span className="tag tag-unverified" title="judgement">{LABEL}</span>.</li>
                  : <li>Site fit is shown with the Site tab, which is turned off in Settings: turn it on there to see it. It never changes a score or a rank. The POC and gas-main positions still set the route lengths below, which are shown and not costed; ground solar comes from the ground area for PV in the Site section.</li>}
                {run.site.routes ? <li>Route lengths, shown only and not costed (straight line to the buildable envelope, the same for every option): grid cable {run.site.routes.pocM == null ? 'none (no buildable area)' : `${Math.round(run.site.routes.pocM).toLocaleString('en-GB')} m from the POC${run.site.pocDefault ? ' (default POC: the access point, standing in for the road side)' : ''}`}; gas pipe {run.site.routes.gasMainM == null ? 'none (no gas main location; default: gas off-site, location unknown)' : `${Math.round(run.site.routes.gasMainM).toLocaleString('en-GB')} m from the gas main (gas-burning options only)`}.</li> : null}
                {run.layoutSummary ? <li>Auto-layout: {run.layoutSummary.distinctLayouts.toLocaleString('en-GB')} distinct layouts for {run.options.length.toLocaleString('en-GB')} options (options with the same blocks share one layout); {run.layoutSummary.placements.toLocaleString('en-GB')} block placements; ground PV placed as one block of the entered area.</li> : null}
                {run.site.warningMessages && run.site.warningMessages.length ? <li className="flag-text">{run.site.warningMessages.join(' ')}</li> : null}
              </ul>
            ) : <p className="small">No site model in this run.</p>}
          </section>
          <section aria-labelledby="rs-disp">
            <h3 id="rs-disp">Dispatch</h3>
            <ul className="plain">
              <li>Model: full-year hourly dispatch (8760 h per model year, chronological BESS state of charge) for every screened option; {run.timing.dispatchRuns.toLocaleString('en-GB')} distinct dispatch runs.</li>
              <li>Grid capacity handling: <strong>{run.dispatchHandling.grid === 'unmet' ? 'Show unmet load' : 'Show exceedance'}</strong> <span className="tag tag-unverified" title="judgement">{LABEL}</span></li>
              <li>Run-hour limit handling: <strong>{run.dispatchHandling.runHours === 'flag' ? 'Flag only' : 'Respect limit'}</strong> <span className="tag tag-unverified" title="judgement">{LABEL}</span></li>
              <li>Merit order: <ol>{run.meritOrder.map((m) => <li key={m}>{m}</li>)}</ol></li>
              <li>Profiles: {run.profileLabel} (country {run.country}).</li>
              {run.flexAnalysis ? <li>Demand flexibility trigger ({run.flexAnalysis.trigger === 'carbon' ? 'grid carbon' : run.flexAnalysis.trigger === 'stress' ? 'weather and grid stress' : 'grid price'} ≥ {run.flexAnalysis.level}{run.flexAnalysis.fixed === 'hours' ? ', the level that gives the target hours' : ''}): {run.flexAnalysis.triggerHours.toLocaleString('en-GB')} h a year in the profile; {run.flexAnalysis.events.toLocaleString('en-GB')} events, {run.flexAnalysis.eventHours.toLocaleString('en-GB')} event hours with the event length and recovery period; {run.flexAnalysis.withinLimitHours.toLocaleString('en-GB')} h within the hours-a-year limit. {(run.inputs.choices && run.inputs.choices.C16 && run.inputs.choices.C16.values && run.inputs.choices.C16.values.includes('on')) ? 'Flexibility is generated (C16).' : 'Flexibility is off (C16); open C16 to generate it.'} Synthetic profiles have no price spikes; real price data comes with the country set-up. <span className="tag tag-unverified" title="judgement">{LABEL}</span></li> : null}
            </ul>
          </section>
        </div>
      </div>
    </details>
  );
}
