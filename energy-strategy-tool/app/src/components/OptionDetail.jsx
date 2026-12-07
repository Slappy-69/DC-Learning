import React, { useMemo } from 'react';
import { FlagWithNote, useFlagNotes } from './FlagNotes.jsx';
import { annotateFlags, optionNoteKey } from '../engine/flagnotes.js';
import { rebuildOption } from '../engine/detail.js';
import { CHOICES, choiceLabel } from '../engine/defaults.js';
import { NA } from '../engine/generator.js';
import { sig, money, monthLabel, pct, perMWh, inDisplayCurrency } from '../format.js';
import { visibleFlags } from '../engine/view.js';
import { adequacyText } from '../engine/adequacy.js';
import { axisLabels, isRealismOption } from '../engine/labels.js';
import { RealismDetail, allowanceOf } from './Realism.jsx';

function FitBadge({ s }) {
  const cls = s === 'Fits' ? 'ok' : s === 'Fits with flags' ? 'warn' : s === 'Not laid out' ? 'arch' : 'bad';
  const icon = s === 'Fits' ? '✓' : s === 'Fits with flags' ? '▲' : s === 'Not laid out' ? '–' : '✕';
  return <span className={`badge badge-${cls}`}><span aria-hidden="true">{icon}</span> {s}</span>;
}

// Site fit (§10.6) summary for the option detail; the full outputs and the plan are on the Site tab.
function SiteFitSummary({ o, onShowSite }) {
  const f = o.siteFit;
  if (!f) return null;
  if (f.skipped) {
    return (
      <div className="detail-site">
        <h4>Site fit <span className="beta-badge">Beta</span> <FitBadge s={f.status} /></h4>
        <p className="small">Not laid out in the run: a large campus, and site fit does not change the ranking. The Site tab lays this option out when it shows it.</p>
        {onShowSite ? <button type="button" className="link-btn" onClick={() => onShowSite(o.id)}>Lay out this option on the Site tab</button> : null}
      </div>
    );
  }
  return (
    <div className="detail-site">
      <h4>Site fit <span className="beta-badge">Beta</span> <FitBadge s={f.status} /></h4>
      {f.reasons.length ? <ul className="plain small">{f.reasons.map((r, i) => <li key={i}>{r}</li>)}</ul> : <p className="small">Every block placed with the default clearances, separations and height limits.</p>}
      {f.unplaced.length ? (
        <p className="small"><strong>Unplaced tray:</strong> {f.unplaced.map((u) => `${u.name} (${u.areaM2.toLocaleString('en-GB')} m²; ${u.reason})`).join('; ')}.</p>
      ) : null}
      <table className="mini">
        <tbody>
          <tr><th scope="row">Land take on site</th><td className="num">{sig(f.landTakeHa, 3)} ha of {sig(f.netM2 / 10000, 3)} ha net developable{f.budgetShortfallM2 > 0 ? ` (${f.budgetShortfallM2.toLocaleString('en-GB')} m² beyond 100 %)` : ''}</td></tr>
          {f.fillM2 > 0 ? <tr><th scope="row">Ground PV fill</th><td className="num">{f.fillM2.toLocaleString('en-GB')} m² → {sig(f.fillMWp, 3)} MWp</td></tr> : null}
          <tr><th scope="row">Residual net area</th><td className="num">{f.residualM2.toLocaleString('en-GB')} m²</td></tr>
          {f.offsite.length ? <tr><th scope="row">Off site</th><td className="num">{f.offsite.map((x) => `${x.name}: ${sig(x.landHa, 2)} ha, ${x.distanceKm} km private wire`).join('; ')}</td></tr> : null}
          <tr><th scope="row">Expansion headroom (estimate)</th><td className="num">{sig(f.expansionMW, 2)} MW IT</td></tr>
        </tbody>
      </table>
      {onShowSite ? <button type="button" className="link-btn" onClick={() => onShowSite(o.id)}>Show this option's layout on the Site tab</button> : null}
    </div>
  );
}

// Power adequacy (OPEN-QUESTIONS 37–41, 2026-10-22): serves the load in every hour, no import above the grid
// capacity, and firm supply at or above the design load (full contracted IT at design-day PUE plus ancillary) in
// every month. No tolerance. Not adequate ranks below every adequate option; it is never hidden.
export function AdequacySummary({ a }) {
  return (
    <div className={`detail-adequacy ${a.adequate ? 'ok' : 'bad'}`}>
      <h4>Power adequacy: {a.status}</h4>
      <p className="small">{adequacyText(a)}{a.adequate ? '' : ' It ranks below every adequate option, by its weighted score among the options that are not adequate.'}</p>
      <table className="mini">
        <tbody>
          <tr><th scope="row">Unmet load (all dispatched years)</th><td className="num">{sig(a.unmetMWh)} MWh · {a.unmetHours.toLocaleString('en-GB')} h · peak {sig(a.unmetPeakMW)} MW · longest event {a.longestH.toLocaleString('en-GB')} h</td></tr>
          <tr><th scope="row">Import above the grid capacity</th><td className="num">{sig(a.exceedMWh)} MWh · {a.exceedHours.toLocaleString('en-GB')} h</td></tr>
          {a.shedMWh > 0 ? <tr><th scope="row">IT shed by flexibility against a shortfall</th><td className="num">{sig(a.shedMWh)} MWh · {a.shedHours.toLocaleString('en-GB')} h</td></tr> : null}
          <tr><th scope="row">Power gap against the design load</th><td className="num">{sig(a.gapMWm)} MW-months · {a.gapMonths} month{a.gapMonths === 1 ? '' : 's'}</td></tr>
        </tbody>
      </table>
    </div>
  );
}

// Permitting outlook (OPEN-QUESTIONS 46, 2026-10-22): plant held by the IED or Seveso, its outlook (judgement by
// technology, indicative — unverified), and whether it is ready when first needed.
export function PermitOutlook({ items, start }) {
  return (
    <div className="detail-permit">
      <h4>Permitting outlook</h4>
      <table className="mini">
        <thead><tr><th scope="col">Plant</th><th scope="col">Outlook</th><th scope="col">Ready / needed</th></tr></thead>
        <tbody>
          {items.map((x) => (
            <tr key={`${x.role}-${x.tech}`}>
              <th scope="row">{x.name}<div className="sub">{x.role === 'bridge' ? 'bridging' : x.role} · {x.regimes.join(', ')}</div></th>
              <td><span className={`badge badge-${x.outlook === 'likely' ? 'ok' : x.outlook === 'uncertain' ? 'warn' : 'bad'}`}><span aria-hidden="true">{x.outlook === 'likely' ? '✓' : x.outlook === 'uncertain' ? '▲' : '✕'}</span> {x.outlook}</span><div className="sub">{x.reason}</div></td>
              <td>{monthLabel(start, x.readyMonth)}{x.neededMonth != null ? <> / {monthLabel(start, x.neededMonth)}<div className={`sub ${x.floatMonths < 0 ? 'flag-text' : ''}`}>{x.floatMonths >= 0 ? `${x.floatMonths} months' float` : `${-x.floatMonths} months late`}</div></> : null}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="note">Screening judgement, indicative — unverified; not a permitting determination. The same outlook in every country until country differences are researched.</p>
    </div>
  );
}

// PPA hedge (owner decision 2026-10-18): settlement on contracted PPA volume that is not delivered physically,
// reported next to the economics but never in the ledger, LCOE, NPV or score (evaluate.js economics).
export function PpaHedgeRow({ h }) {
  const und = h.undeliveredMWh;
  // The present value names its own sign when it differs from the total's (Opus review 2026-10-18).
  const word = (x) => (x >= 0 ? 'income' : 'cost');
  const pvWord = word(h.pv) === word(h.total) ? '' : `net ${word(h.pv)} `;
  return (
    <tr className="hedge-row">
      <th scope="row">PPA hedge (not counted)</th>
      <td className="num">
        {und > 1e-6
          ? <>net {word(h.total)} {money(Math.abs(h.total))} (present value {pvWord}{money(Math.abs(h.pv))}) on {sig(und / 1e6, 3)} TWh not delivered of {sig(h.contractMWh / 1e6, 3)} TWh contracted</>
          : <>none: all {sig(h.contractMWh / 1e6, 3)} TWh contracted is delivered</>}
      </td>
    </tr>
  );
}

export default function OptionDetail({ o: o0, run = null, start, onClose, dominator = null, onShowSite = null, onShowDispatch = null, siteBeta = false, onCompare = null, inCompare = false }) {
  // Work package 23: an option outside the best 2,000 keeps a light record; its detail is rebuilt here, with the run's
  // own per-option chain, so every figure is the run's (the first one takes about a second: the context is built once).
  const o = useMemo(() => (o0 && o0.light && run ? rebuildOption(run, o0) : o0), [o0, run]);
  // Work package 27: the engineer's comments beside each flag (an option rebuilt from a light record gets them here).
  const fnCtx = useFlagNotes();
  if (o && o.light) return <section className="detail"><p className="note">The detail of this option was not kept (it ranks below the best 2,000).</p></section>;
  const shownFlags = visibleFlags(fnCtx ? { ...o, flags: annotateFlags(o.flags, fnCtx.notes, optionNoteKey(o)) } : o, siteBeta);
  const sz = o.sizing;
  const ss = o.dispatch.years[o.dispatch.years.length - 1];
  return (
    <section className="detail" aria-labelledby={`det-${o.id}`}>
      <header className="detail-head">
        <h3 id={`det-${o.id}`}>#{o.rank} · {o.name}</h3>
        {onCompare ? <button type="button" className="chip-btn" aria-pressed={inCompare} onClick={() => onCompare(o.id)}>{inCompare ? 'In compare ✓' : 'Add to compare'}</button> : null}
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close option detail">×</button>
      </header>
      <p className="model-badge">{o.model || 'Full-year hourly (8760 h)'} · synthetic profiles · all defaults indicative — unverified</p>
      {o.verified && o.screening ? <p className="small">Verified: the screening model (representative days) gave LCOE {perMWh(o.screening.lcoe)} and {sig(o.screening.carbonG)} gCO₂e/kWh; the full year gives {perMWh(o.eco.lcoe)} and {sig(o.carbon.locationG)} gCO₂e/kWh (rank {o.screening.rank} before verification).</p> : null}
      <p className="small">
        {o.dominatedBy
          ? <>Dominated by #{dominator ? dominator.rank : '?'} {dominator ? dominator.name : o.dominatedBy}: equal or better on cost, carbon, time-to-power and deliverability, and better on at least one, with no worse resilience status. Still ranked and shown.</>
          : 'Not dominated on cost, carbon, time-to-power and deliverability.'}
      </p>
      {isRealismOption(o) ? <RealismDetail o={o} start={start} allowance={allowanceOf(run)} /> : null}
      {o.adequacy ? <AdequacySummary a={o.adequacy} /> : null}
      <div className="detail-grid">
        <div>
          <h4>Scores</h4>
          <table className="mini">
            <tbody>
              <tr><th scope="row">Weighted score</th><td className="num">{o.score.toFixed(1)}</td></tr>
              <tr><th scope="row">Cost</th><td className="num">{o.axisScores.cost.toFixed(0)}</td></tr>
              <tr><th scope="row">Carbon</th><td className="num">{o.axisScores.carbon.toFixed(0)}</td></tr>
              <tr><th scope="row">{axisLabels(isRealismOption(o)).ttp}</th><td className="num">{o.axisScores.ttp.toFixed(0)}</td></tr>
              <tr><th scope="row">{isRealismOption(o) ? 'Buildability' : o.deliv.includesSiteFit ? 'Deliverability (incl. site fit)' : 'Deliverability'}</th><td className="num">{o.axisScores.deliverability.toFixed(0)}</td></tr>
            </tbody>
          </table>
          {siteBeta ? <SiteFitSummary o={o} onShowSite={onShowSite} /> : null}
          <h4>Economics</h4>
          <table className="mini">
            <tbody>
              <tr><th scope="row">LCOE</th><td className="num">{perMWh(o.eco.lcoe)}</td></tr>
              <tr><th scope="row">NPV of net cost</th><td className="num">{money(o.eco.npvCost)}</td></tr>
              <tr><th scope="row">Capex (incl. contingency)</th><td className="num">{money(o.eco.capex)} <span className="range">({money(o.eco.capexLow, 2)}–{money(o.eco.capexHigh, 2)})</span></td></tr>
              <tr><th scope="row">Opex, first year with load / steady state</th><td className="num">{money(o.eco.opexYear1)} / {money(o.eco.opexSteady)}</td></tr>
              <tr><th scope="row">Capex share of PV cost</th><td className="num">{pct(o.eco.capexShare)}</td></tr>
              {o.eco.ppaHedge ? <PpaHedgeRow h={o.eco.ppaHedge} /> : null}
            </tbody>
          </table>
          {o.eco.byPeriod && o.eco.byPeriod.length > 1 ? (
            <table className="mini by-period">
              <caption className="small">By evaluation period (the scoring period sets the ranking)</caption>
              <thead><tr><th scope="col">Period</th><th scope="col">LCOE</th><th scope="col">NPV of net cost</th></tr></thead>
              <tbody>{o.eco.byPeriod.map((p) => <tr key={p.years}><th scope="row">{p.years} years{p.scoring ? ' (scoring)' : ''}</th><td className="num">{perMWh(p.lcoe)}</td><td className="num">{money(p.npvCost)}</td></tr>)}</tbody>
            </table>
          ) : null}
          <p className="note">Capex scope: energy, backup (including the resilience reserve battery), grid connection, substation and cooling delta only. Data hall shell and IT fit-out excluded.{o.eco.ppaHedge ? ' PPA settlement counts only on PPA energy delivered over the grid connection; the PPA hedge is reported outside the ledger, LCOE, NPV and score.' : ''}</p>
        </div>
        <div>
          <h4>Carbon and energy</h4>
          <table className="mini">
            <tbody>
              <tr><th scope="row">Location-based</th><td className="num">{sig(o.carbon.locationG)} gCO₂e/kWh</td></tr>
              <tr><th scope="row">Market-based</th><td className="num">{sig(o.carbon.marketG)} gCO₂e/kWh</td></tr>
              <tr><th scope="row">Hourly CFE</th><td className="num">{pct(o.carbon.cfePct)}</td></tr>
              <tr><th scope="row">Scope 1 / Scope 2 (loc.) per yr</th><td className="num">{sig(o.carbon.scope1Annual)} / {sig(o.carbon.scope2LocAnnual)} tCO₂e</td></tr>
              <tr><th scope="row">WUE</th><td className="num">{o.carbon.wue == null ? 'not reported (no WUE entered)' : `${sig(o.carbon.wue, 2)} L/kWh`}</td></tr>
            </tbody>
          </table>
          <h4>Steady-state year energy (MWh)</h4>
          <table className="mini">
            <tbody>
              <tr><th scope="row">Facility demand</th><td className="num">{sig(ss.grossDemandMWh)}</td></tr>
              <tr><th scope="row">On-site renewables used</th><td className="num">{sig(ss.reUsedMWh)}</td></tr>
              <tr><th scope="row">PPA delivered</th><td className="num">{sig(ss.ppaDeliveredMWh)}</td></tr>
              <tr><th scope="row">Firm on-site</th><td className="num">{sig(ss.firmMWh)}</td></tr>
              <tr><th scope="row">Grid import</th><td className="num">{sig(ss.gridMWh)}</td></tr>
              <tr><th scope="row">BESS charge / discharge / losses</th><td className="num">{sig(ss.bessChargeMWh)} / {sig(ss.bessDischargeMWh)} / {sig(ss.bessLossMWh)}</td></tr>
              <tr><th scope="row">Curtailment</th><td className="num">{sig(ss.curtailMWh)}</td></tr>
              <tr><th scope="row">Unmet (all dispatched years)</th><td className="num">{sig(o.unmet.mwh)} MWh · {o.unmet.hours} h · peak {sig(o.unmet.peakMW)} MW</td></tr>
            </tbody>
          </table>
        </div>
        <div>
          <h4>Time-to-power</h4>
          <table className="mini">
            <tbody>
              <tr><th scope="row">First power</th><td>{monthLabel(start, o.ttp.firstPowerM)}</td></tr>
              <tr><th scope="row">Full load</th><td>{monthLabel(start, o.ttp.fullLoadM)}</td></tr>
              <tr><th scope="row">Power gap</th><td className="num">{sig(o.ttp.gapMWm)} MW-months</td></tr>
              <tr><th scope="row">Axis metric (months late against the phasing plan, plus half the power gap)</th><td className="num">{sig(o.ttp.metric)} months</td></tr>
            </tbody>
          </table>
          {onShowDispatch ? <button type="button" className="link-btn" onClick={() => onShowDispatch(o.id)}>Show this option's phasing and hourly dispatch on the Dispatch tab</button> : null}
          {o.sizing.permitOutlook && o.sizing.permitOutlook.length ? <PermitOutlook items={o.sizing.permitOutlook} start={start} /> : null}
          <h4>Resilience: {o.resilience.status}</h4>
          <ul className="plain small">{o.resilience.items.map((i) => <li key={i.item}>{i.ok ? '✓' : '✕'} <strong>{i.item}:</strong> {i.text}</li>)}</ul>
          <h4>{isRealismOption(o) ? 'Buildability score' : o.deliv.includesSiteFit ? 'Deliverability (incl. site fit)' : 'Deliverability'} {sig(o.deliv.score, 2)}</h4>
          <ul className="plain small">{o.deliv.items.map((i) => <li key={i.item}>{i.item}: {i.points.toFixed(1)}</li>)}</ul>
        </div>
      </div>
      <h4>Sizing</h4>
      <ul className="sizing">{sz.sentences.map((s, i) => <li key={i}>{s}</li>)}</ul>
      <h4>Flags ({shownFlags.filter((f) => !f.assumed).length})</h4>
      <ul className="flags-list">{shownFlags.filter((f) => !f.assumed).map((f, i) => <li key={i} className={`sev-${f.severity}`}><span className="sev"><span aria-hidden="true">{f.severity === 'major' ? '✕' : f.severity === 'minor' ? '▲' : 'i'} </span>{f.severity}{f.originalSeverity && f.originalSeverity !== f.severity ? ` (was ${f.originalSeverity})` : ''}</span> <span className="cat">{f.category}</span> {inDisplayCurrency(f.message)}<FlagWithNote f={f} o={o} /></li>)}</ul>
      <h4>Assumed defaults ({shownFlags.filter((f) => f.assumed && f.path).length})</h4>
      <p className="small">Values you did not enter that this option uses, with their source. Entering a value removes its flag from every option (§15).</p>
      <ul className="flags-list assumed-list">{shownFlags.filter((f) => f.assumed).map((f, i) => <li key={i} className="sev-info" data-assumed={f.path || 'records'}><span className="sev">info</span> {inDisplayCurrency(f.message.replace(/^Assumed /, ''))}</li>)}</ul>
      <h4>Choice vector</h4>
      <table className="mini choice-vector">
        <tbody>{CHOICES.map((c) => <tr key={c.id}><th scope="row">{c.id} {c.name}</th><td>{o.v[c.id] === NA ? 'n/a' : choiceLabel(c.id, o.v[c.id])}</td></tr>)}</tbody>
      </table>
    </section>
  );
}
