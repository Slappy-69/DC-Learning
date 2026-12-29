import React, { useMemo, useRef } from 'react';
import { FlagWithNote, useFlagNotes } from './FlagNotes.jsx';
import { annotateFlags, optionNoteKey } from '../engine/flagnotes.js';
import { rebuildOption } from '../engine/detail.js';
import { CHOICES, choiceLabel } from '../engine/defaults.js';
import { NA } from '../engine/generator.js';
import { sig, money, monthLabel, pct, perMWh, inDisplayCurrency, lastFullText } from '../format.js';
import { visibleFlags } from '../engine/view.js';
import { adequacyText } from '../engine/adequacy.js';
import { axisLabels, isRealismOption, lateInfo } from '../engine/labels.js';
import { RealismDetail, allowanceOf, beyondWords, Mk, TierBadge, ItBadge } from './Realism.jsx';
import { splitOptionName, fullBuildSupply, laterWhen, steadyMix, searchChanges } from './optionParts.js';
import { hireOf, lcoeWithoutPpaLoss, nearLimitsOf } from '../engine/optionfacts.js';
import EquipmentSuggestions from './EquipmentSuggestions.jsx';
import { resCls, resMk, SiteFitBadge } from './statusBadge.jsx';

// Site fit (§10.6) summary for the option detail; the site in 3D is on the Site tab.
function SiteFitSummary({ o, onShowSite }) {
  const f = o.siteFit;
  if (!f) return null;
  if (f.skipped) {
    return (
      <div className="detail-site">
        <h4>Site fit <SiteFitBadge s={f.status} /></h4>
        <p className="small">{o.search ? 'Not laid out in the run: sized by the search, and site fit does not change the ranking while the site-fit penalty is off.' : 'Not laid out in the run: a large campus, and site fit does not change the ranking.'}</p>
        {onShowSite ? <button type="button" className="link-btn" onClick={() => onShowSite(o.id)}>Show this option on the Site tab</button> : null}
      </div>
    );
  }
  return (
    <div className="detail-site">
      <h4>Site fit <SiteFitBadge s={f.status} /></h4>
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
      {onShowSite ? <button type="button" className="link-btn" onClick={() => onShowSite(o.id)}>Show this option on the Site tab</button> : null}
    </div>
  );
}

// Power adequacy (OPEN-QUESTIONS 37–41, 2026-10-22): serves the load in every hour, no import above the grid
// capacity, and firm supply at or above the design load (full contracted IT at design-day PUE plus ancillary) in
// every month. No tolerance. Not adequate ranks below every adequate option; it is never hidden.
function AdequacySummary({ a }) {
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
function PermitOutlook({ items, start }) {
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
function PpaHedgeRow({ h }) {
  const und = h.undeliveredMWh;
  // The present value names its own sign when it differs from the total's (Opus review 2026-10-18).
  const word = (x) => (x >= 0 ? 'income' : 'cost');
  const pvWord = word(h.pv) === word(h.total) ? '' : `net ${word(h.pv)} `;
  // Work package 50, decision 6: the loss counts in the LCOE and the rank, a gain does not.
  if (h.lossCounted !== undefined) {
    return (
      <tr className="hedge-row">
        <th scope="row">Loss on PPA energy the campus cannot take</th>
        <td className="num">
          {und <= 1e-6 ? <>none: all {sig(h.contractMWh / 1e6, 3)} TWh contracted is delivered</>
            : <>{h.lossCounted > 0 ? <>{money(h.lossCounted)} (present value {money(h.lossCountedPV)}), counted in the LCOE and the rank</> : 'none; a gain is not counted'} · {sig(und / 1e6, 3)} TWh not delivered of {sig(h.contractMWh / 1e6, 3)} TWh contracted</>}
        </td>
      </tr>
    );
  }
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

// Visual rework, work package 38 item 6 (docs/visual-rework/shots/08-option-detail.png): the detail opens with the name,
// the score, the status marks and five key figures; a row of section buttons; an overview of what the option is (where a
// steady year's energy comes from, the plant at the end of the timeline) and what needs attention (major flags first);
// the score's make-up and the cost by evaluation period. Everything else is today's content, folded one click away.
// Layout and wording only: every figure, table, flag and default of before is still here.
const AXES = ['cost', 'carbon', 'ttp', 'deliverability'];
const firstSentence = (t) => { const s = String(t); const i = s.search(/\.\s/); return i > 20 && i < 220 ? s.slice(0, i + 1) : s; };

export default function OptionDetail({ o: o0, run = null, start, onClose, dominator = null, onShowSite = null, onShowDispatch = null, siteBeta = false, onCompare = null, inCompare = false }) {
  // Work package 23: an option outside the best 2,000 keeps a light record; its detail is rebuilt here, with the run's
  // own per-option chain, so every figure is the run's (the first one takes about a second: the context is built once).
  const o = useMemo(() => (o0 && o0.light && run ? rebuildOption(run, o0) : o0), [o0, run]);
  // Work package 27: the engineer's comments beside each flag (an option rebuilt from a light record gets them here).
  const fnCtx = useFlagNotes();
  const rootRef = useRef(null);
  if (o && o.light) return <section className="detail"><p className="note">The detail of this option was not kept (it ranks below the best 2,000).</p></section>;
  const shownFlags = visibleFlags(fnCtx ? { ...o, flags: annotateFlags(o.flags, fnCtx.notes, optionNoteKey(o)) } : o, siteBeta);
  const realFlags = shownFlags.filter((f) => !f.assumed);
  const assumedFlags = shownFlags.filter((f) => f.assumed);
  const nAssumed = shownFlags.filter((f) => f.assumed && f.path).length;
  const sz = o.sizing;
  const ss = o.dispatch.years[o.dispatch.years.length - 1];
  const realism = isRealismOption(o);
  const AX = axisLabels(realism);
  const delivLabel = realism ? 'Buildability' : o.deliv.includesSiteFit ? 'Deliverability (incl. site fit)' : 'Deliverability';
  const { strategy, variant } = splitOptionName(o);
  const nRun = run && run.options ? run.options.length : null;
  const sec = (k) => `od-${String(o.id).replace(/[^A-Za-z0-9_-]/g, '')}-${k}`;
  // A section button opens its fold and brings it into view; "Overview" goes back to the top.
  const go = (k) => {
    const root = rootRef.current;
    if (!root) return;
    if (k === 'top') { const h = root.querySelector('h3'); root.scrollIntoView({ block: 'start' }); if (h) h.focus({ preventScroll: true }); return; }
    const d = root.querySelector(`#${sec(k)}`);
    if (!d) return;
    d.open = true;
    d.scrollIntoView({ block: 'start' });
    const s = d.querySelector('summary');
    if (s) s.focus({ preventScroll: true });
  };

  // The status marks, each with its mark and its word.
  const a = o.adequacy;
  const late = realism ? lateInfo(o, start) : null;
  const allow = allowanceOf(run);
  const major = realFlags.filter((f) => f.severity === 'major');
  const minor = realFlags.filter((f) => f.severity === 'minor');
  const notes = realFlags.filter((f) => f.severity === 'info');

  // Five key figures.
  const per = o.eco.byPeriod && o.eco.byPeriod.length > 1 ? o.eco.byPeriod : null;
  const otherPer = per ? per.filter((p) => !p.scoring) : [];
  const scoringYears = per ? (per.find((p) => p.scoring) || {}).years : null;
  const planned = late && late.en && late.en.planned && late.en.planned.length ? monthLabel(start, late.en.planned[0]) : null;
  const ppa = o.v && o.v.C13 && o.v.C13 !== 'none' && o.v.C13 !== NA ? `PPA ${choiceLabel('C13', o.v.C13).toLowerCase()}${o.v.C14 && o.v.C14 !== NA ? ` ${choiceLabel('C14', o.v.C14)}` : ''}` : null;

  const hire = hireOf(o), exPpa = lcoeWithoutPpaLoss(o), near = nearLimitsOf(o);

  // What it is: where a steady year's energy comes from, and the plant at the end of the timeline (as on the cards).
  const fb = fullBuildSupply(o, run);
  const sm = steadyMix(o);
  const mix = sm ? sm.parts.filter((x) => x.mwh > 0.5) : [];
  const mixTotal = sm ? sm.total : 0;
  const gwh = (x) => `${sig(x / 1000, 3)} GWh`;
  const weights = run && run.scoring && run.scoring.weights ? run.scoring.weights : null;

  return (
    <section className="detail od" aria-labelledby={`det-${o.id}`} ref={rootRef}>
      <header className="detail-head od-head">
        <div className="od-head-main">
          <p className="od-kicker">Option detail · rank #{o.rank}{nRun ? ` of ${nRun.toLocaleString('en-GB')}` : ''} · {o.dominatedBy ? `dominated by #${dominator ? dominator.rank : '?'}` : 'not dominated on any axis'}</p>
          <h3 id={`det-${o.id}`} tabIndex={-1}>#{o.rank} · <span className="od-strategy">{strategy}</span>{variant ? <><span className="sr-only"> · </span><span className="od-variant">{variant}</span></> : null}</h3>
        </div>
        <div className="od-score"><span className="od-score-k">Score</span><span className="od-score-v">{o.score.toFixed(1)}</span></div>
        <div className="od-actions">
          {onCompare ? <button type="button" className="chip-btn" aria-pressed={inCompare} onClick={() => onCompare(o.id)}>{inCompare ? 'In compare ✓' : 'Add to compare'}</button> : null}
          {onShowDispatch ? <button type="button" className="chip-btn" onClick={() => onShowDispatch(o.id)}>Dispatch<span aria-hidden="true"> ▸</span></button> : null}
          <button type="button" className="icon-btn od-close" onClick={onClose} aria-label="Close option detail"><span aria-hidden="true">✕</span> Close</button>
        </div>
      </header>
      <p className="od-marks">
        {a ? <span className={`badge badge-${a.adequate ? 'ok' : 'bad'}`}><Mk c={a.adequate ? '✓' : '✕'} />{a.adequate ? 'Power adequate' : `Power: ${a.status.toLowerCase()}`}</span> : null}{' '}
        <span className={`badge badge-${resCls(o.resilience.status)}`}><Mk c={resMk(o.resilience.status)} />Resilience: {o.resilience.status.toLowerCase()}</span>{' '}
        {realism ? <><ItBadge o={o} /> <TierBadge o={o} /> </> : null}
        {late && !late.onPlan && late.late.length ? <span className={`badge badge-late${late.en.maxLate > allow ? ' badge-late-beyond' : ''}`}><Mk c={late.en.maxLate > allow ? '✕' : '▲'} />Late · up to {late.en.maxLate} month{late.en.maxLate === 1 ? '' : 's'}</span> : null}
        {late && late.onPlan ? <span className="badge badge-ok"><Mk c="✓" />On plan</span> : null}{' '}
        {major.length ? <span className="badge badge-bad"><Mk c="✕" />{major.length} major flag{major.length === 1 ? '' : 's'}</span> : <span className="badge badge-ok"><Mk c="✓" />No major flags</span>}
      </p>
      <p className="model-badge">{o.model || 'Full-year hourly (8760 h)'} · synthetic profiles · all defaults indicative — unverified</p>
      {o.verified && o.screening ? <p className="small">Verified: the screening model (representative days) gave LCOE {perMWh(o.screening.lcoe)} and {sig(o.screening.carbonG)} gCO₂e/kWh; the full year gives {perMWh(o.eco.lcoe)} and {sig(o.carbon.locationG)} gCO₂e/kWh (rank {o.screening.rank} before verification).</p> : null}
      <p className="small">
        {o.dominatedBy
          ? <>Dominated by #{dominator ? dominator.rank : '?'} {dominator ? dominator.name : o.dominatedBy}: equal or better on cost, carbon, time-to-power and deliverability, and better on at least one, with no worse resilience status. Still ranked and shown.</>
          : 'Not dominated on cost, carbon, time-to-power and deliverability.'}
      </p>
      {/* Work package 44: a size found by the sizing search, against the menu's size it started from (the cross-check). */}
      {o.search ? (() => {
        const s = o.search;
        const from = run && Array.isArray(run.options) ? run.options.find((x) => x.id === s.fromId) : null;
        const nth = ['best', 'second best', 'third best'][s.place - 1] || `number ${s.place}`;
        return (
          <p className="small od-search">
            <strong>Sized by the search.</strong> It started from the menu’s best size of this technology mix{from ? ` (now #${from.rank}, score ${from.score.toFixed(1)}, LCOE ${perMWh(from.eco.lcoe)})` : ''}, tried {s.tried.toLocaleString('en-GB')} sizes for the mix and keeps this one as its {nth}.
            {(s.changes || []).length ? <> Changed: {searchChanges(s)}.</> : null}
            {' '}The menu’s size stays in the list as the cross-check; the same sizing rules, dispatch and yearly ledger give both.
          </p>
        );
      })() : null}
      <dl className="od-figs">
        <div><dt>LCOE</dt><dd>{perMWh(o.eco.lcoe)}</dd><dd className="od-fig-sub">{scoringYears ? `${scoringYears} years` : 'scoring period'}{otherPer.length ? ` · ${otherPer.map((p) => `${p.years} years ${perMWh(p.lcoe)}`).join(' · ')}` : ''}{exPpa != null ? ` · ${perMWh(exPpa)} without the PPA loss` : ''}</dd></div>
        <div><dt>Capex</dt><dd>{money(o.eco.capex)}</dd><dd className="od-fig-sub">range {money(o.eco.capexLow, 2)} to {money(o.eco.capexHigh, 2)}{hire ? ` · plus ${money(hire.total, 3)} of hire${hire.months ? ` over ${hire.months} months` : ''}` : ''}</dd></div>
        <div><dt>Carbon</dt><dd>{sig(o.carbon.locationG)} g/kWh</dd><dd className="od-fig-sub">location-based · market {sig(o.carbon.marketG)}{(() => { // known issue 52: gas plant dispatched at the base year's prices
          const d = new Set(o.flags.filter((f) => f.id === 'dispatch-base-prices').map((f) => f.carbonDir));
          return d.size ? ` · ${d.size === 1 && d.has('upper') ? 'an upper estimate' : d.size === 1 && d.has('lower') ? 'a lower estimate' : 'an estimate'} (gas prices: see Flags)` : '';
        })()}</dd></div>
        <div><dt>First power</dt><dd>{monthLabel(start, o.ttp.firstPowerM)}</dd><dd className="od-fig-sub">{planned ? `plan ${planned} · ` : ''}last building at full load {lastFullText(o, start)}</dd></div>
        <div><dt>Hourly carbon-free</dt><dd>{pct(o.carbon.cfePct)}</dd><dd className="od-fig-sub">{ppa || 'no PPA'}</dd></div>
      </dl>
      <nav className="od-nav" aria-label="Sections of this option detail">
        <button type="button" onClick={() => go('top')}>Overview</button>
        <button type="button" onClick={() => go('prog')}>Programme</button>
        <button type="button" onClick={() => go('cost')}>Cost</button>
        <button type="button" onClick={() => go('carbon')}>Carbon and energy</button>
        <button type="button" onClick={() => go('res')}>Resilience and permitting</button>
        <button type="button" onClick={() => go('sizing')}>Sizing</button>
        <button type="button" onClick={() => go('equip')}>Equipment</button>
        <button type="button" onClick={() => go('flags')}>Flags {realFlags.length}</button>
        <button type="button" onClick={() => go('defaults')}>Defaults {nAssumed}</button>
        <button type="button" onClick={() => go('choices')}>Choices</button>
      </nav>

      <div className="od-overview">
        <div className="od-card od-what">
          <h4>What it is</h4>
          {mixTotal > 0 ? (
            <div className="od-mix">
              <p className="od-mix-h">Where a steady year’s {gwh(mixTotal)} of facility demand (net) comes from</p>
              <div className="dv-mix-bar" role="img" aria-label={`Steady year: ${mix.map((x) => `${x.label} ${gwh(x.mwh)}, ${Math.round((100 * x.mwh) / mixTotal)} %`).join('; ')}`}>
                {mix.map((x) => <span key={x.key} style={{ width: `${(100 * x.mwh) / mixTotal}%`, background: x.src === 'unmet' ? 'var(--bad)' : `var(--src-${x.src})` }} />)}
              </div>
              <ul className="dv-mix-key">
                {mix.map((x) => <li key={x.key}><span className="dv-sw" aria-hidden="true" style={{ background: x.src === 'unmet' ? 'var(--bad)' : `var(--src-${x.src})` }} />{x.label} {gwh(x.mwh)} ({Math.round((100 * x.mwh) / mixTotal)} %)</li>)}
              </ul>
            </div>
          ) : null}
          {fb ? (
            <>
              <p className="od-mix-h">Plant in the last month of the timeline ({monthLabel(start, fb.month)})</p>
              <ul className="plain od-plant">
                {fb.supply.map((x) => <li key={x.key}><span className="dv-sw" aria-hidden="true" style={{ background: `var(--src-${x.src})` }} /><span className="od-plant-n">{x.label}</span><span className="od-plant-v">{sig(x.mw, 3)} {x.unit}{x.firm ? '' : ' (not firm)'}</span></li>)}
                {fb.later.map((x) => <li key={`l-${x.key}`} className="od-later"><span className="mk" aria-hidden="true">▲</span><span className="od-plant-n">{x.label}</span><span className="od-plant-v">{sig(x.mw, 3)} MW, {x.stopped || x.noFuel ? '' : 'not yet in place: '}{laterWhen(x, (mm) => monthLabel(start, mm))}</span></li>)}
                {fb.standby.map((x) => <li key={`s-${x.key}`}><span className="dv-sw" aria-hidden="true" style={{ background: 'var(--src-diesel)' }} /><span className="od-plant-n">{x.label}</span><span className="od-plant-v">{sig(x.mw, 3)} MW, {x.note}</span></li>)}
                {ppa ? <li><span className="dv-sw" aria-hidden="true" style={{ background: 'var(--src-ppa)' }} /><span className="od-plant-n">Off-site PPA</span><span className="od-plant-v">{ppa.replace(/^PPA /, '')} of yearly use</span></li> : null}
              </ul>
            </>
          ) : null}
        </div>
        <div className="od-card od-attn">
          <h4>What needs attention <button type="button" className="link-btn od-all" onClick={() => go('flags')}>All {realFlags.length} flags<span aria-hidden="true"> ▸</span></button></h4>
          {a && !a.adequate ? <AdequacySummary a={a} /> : null}
          {near.length ? <div className="od-near"><p className="od-mix-h">Close to a limit</p><ul className="plain od-attn-list">{near.map((x, i) => <li key={i} className="od-attn-minor"><Mk c="▲" />{' '}{x.text}</li>)}</ul></div> : null}
          {major.length || minor.length ? (
            <ul className="plain od-attn-list">
              {[...major, ...minor].slice(0, 8).map((f, i) => (
                <li key={i} className={`od-attn-${f.severity}`} title={`${f.severity} · ${f.category} · ${inDisplayCurrency(firstSentence(f.message))}`}><span className="sev"><Mk c={f.severity === 'major' ? '✕' : '▲'} />{f.severity}</span> <span className="cat">{f.category}</span> · {inDisplayCurrency(firstSentence(f.message))}</li>
              ))}
              {major.length + minor.length > 8 ? <li className="small">+{major.length + minor.length - 8} more under Flags.</li> : null}
            </ul>
          ) : <p className="small"><Mk c="✓" /> No major or minor flags.</p>}
          {notes.length ? <p className="small">{notes.length} note{notes.length === 1 ? '' : 's'} (facts and assumptions, not problems) are under Flags; {nAssumed} assumed default{nAssumed === 1 ? '' : 's'} under Defaults.</p> : null}
        </div>
        <div className="od-card od-scorecard">
          <h4>Score {o.score.toFixed(1)}: how it is made up</h4>
          <table className="mini od-scores">
            <tbody>
              <tr><th scope="row">Weighted score</th><td /><td className="num">{o.score.toFixed(1)}</td></tr>
              {AXES.map((k) => (
                <tr key={k}>
                  <th scope="row">{k === 'cost' ? 'Cost' : k === 'carbon' ? 'Carbon' : k === 'ttp' ? AX.ttp : delivLabel}{weights ? <span className="od-w"> · {Math.round((weights[k] || 0) * 100)} %</span> : null}</th>
                  <td className="od-bar-cell"><span className={`od-bar ax-${k}`}><span style={{ width: `${Math.max(0, Math.min(100, o.axisScores[k]))}%` }} /></span></td>
                  <td className="num">{o.axisScores[k].toFixed(0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="note">Each bar is the option’s mark out of 100 on that axis{weights ? '; the percentage is the weight in the score' : ''}.</p>
        </div>
        <div className="od-card od-costcard">
          <h4>Cost by evaluation period</h4>
          {per ? (
            <table className="mini by-period">
              <caption className="small">By evaluation period (the scoring period sets the ranking)</caption>
              <thead><tr><th scope="col">Period</th><th scope="col">LCOE</th><th scope="col">NPV of net cost</th></tr></thead>
              <tbody>{per.map((p) => <tr key={p.years}><th scope="row">{p.years} years{p.scoring ? ' (scoring)' : ''}</th><td className="num">{perMWh(p.lcoe)}</td><td className="num">{money(p.npvCost)}</td></tr>)}</tbody>
            </table>
          ) : (
            <table className="mini"><tbody>
              <tr><th scope="row">LCOE</th><td className="num">{perMWh(o.eco.lcoe)}</td></tr>
              <tr><th scope="row">NPV of net cost</th><td className="num">{money(o.eco.npvCost)}</td></tr>
            </tbody></table>
          )}
          <p className="note">What the capex covers, the opex and the PPA hedge: under Cost.</p>
        </div>
      </div>

      <div className="od-rest">
        <p className="od-rest-h">The rest, one click away</p>
        <details className="od-sec" id={sec('prog')}>
          <summary><strong>Programme</strong> <span className="od-sum">{realism && late ? `${late.en.buildings} building${late.en.buildings === 1 ? '' : 's'} against the plan · ` : ''}first power {monthLabel(start, o.ttp.firstPowerM)} · last building at full load {lastFullText(o, start)}</span></summary>
          {realism ? <RealismDetail o={o} start={start} allowance={allowanceOf(run)} beyondText={beyondWords(run)} /> : null}
          <h4>Time-to-power</h4>
          <table className="mini">
            <tbody>
              <tr><th scope="row">First power</th><td>{monthLabel(start, o.ttp.firstPowerM)}</td></tr>
              <tr><th scope="row">Supply ready for the full design load</th><td>{monthLabel(start, o.ttp.fullLoadM)}</td></tr>
              <tr><th scope="row">Last building at full load</th><td>{lastFullText(o, start)}</td></tr>
              <tr><th scope="row">Power gap</th><td className="num">{sig(o.ttp.gapMWm)} MW-months</td></tr>
              <tr><th scope="row">Axis metric (months late against the phasing plan, plus half the power gap)</th><td className="num">{sig(o.ttp.metric)} months</td></tr>
            </tbody>
          </table>
          {onShowDispatch ? <button type="button" className="link-btn" onClick={() => onShowDispatch(o.id)}>Show this option's phasing and hourly dispatch on the Dispatch tab</button> : null}
        </details>
        <details className="od-sec" id={sec('cost')}>
          <summary><strong>Cost</strong> <span className="od-sum">capex {money(o.eco.capex)} · opex {money(o.eco.opexYear1)} first year with load, {money(o.eco.opexSteady)} steady{o.eco.ppaHedge ? (o.eco.ppaHedge.lossCounted === undefined ? ' · PPA hedge, not counted' : o.eco.ppaHedge.lossCounted > 0 ? ' · PPA loss counted' : '') : ''}</span></summary>
          <h4>Economics</h4>
          <table className="mini">
            <tbody>
              <tr><th scope="row">LCOE</th><td className="num">{perMWh(o.eco.lcoe)}</td></tr>
              <tr><th scope="row">NPV of net cost</th><td className="num">{money(o.eco.npvCost)}</td></tr>
              <tr><th scope="row">Capex (incl. contingency)</th><td className="num">{money(o.eco.capex)} <span className="range">({money(o.eco.capexLow, 2)}–{money(o.eco.capexHigh, 2)})</span></td></tr>
              {hire ? <tr><th scope="row">Hire of plant over the period{hire.months ? ` (${hire.months} months)` : ''}, in the running costs</th><td className="num">{money(hire.total)}{hire.pv != null ? ` (present value ${money(hire.pv)})` : ''}</td></tr> : null}
              {exPpa != null ? <tr><th scope="row">LCOE without the loss on undelivered PPA energy</th><td className="num">{perMWh(exPpa)}</td></tr> : null}
              <tr><th scope="row">Opex, first year with load / steady state</th><td className="num">{money(o.eco.opexYear1)} / {money(o.eco.opexSteady)}</td></tr>
              <tr><th scope="row">Capex share of PV cost</th><td className="num">{pct(o.eco.capexShare)}</td></tr>
              {o.eco.ppaHedge ? <PpaHedgeRow h={o.eco.ppaHedge} /> : null}
            </tbody>
          </table>
          <p className="note">Capex scope: energy, backup (including the resilience reserve battery), grid connection, substation and cooling delta only. Data hall shell and IT fit-out excluded.{o.eco.ppaHedge ? (o.eco.ppaHedge.lossCounted === undefined ? ' PPA settlement counts only on PPA energy delivered over the grid connection; the PPA hedge is reported outside the ledger, LCOE, NPV and score.' : ' The campus pays for contracted PPA energy it cannot take: a year’s loss on it counts, a year’s gain does not.') : ''}</p>
        </details>
        <details className="od-sec" id={sec('carbon')}>
          <summary><strong>Carbon and energy</strong> <span className="od-sum">Scope 1 {sig(o.carbon.scope1Annual)} t, Scope 2 {sig(o.carbon.scope2LocAnnual)} t a year · the steady-state year's energy</span></summary>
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
              {ss.nrUsedMWh > 0.5 ? <tr><th scope="row">Nearby renewable plant used</th><td className="num">{sig(ss.nrUsedMWh)}</td></tr> : null}
              <tr><th scope="row">Grid import{ss.gridChargeMWh > 0.5 ? ` (${sig(ss.gridChargeMWh)} of it charging the battery)` : ''}</th><td className="num">{sig(ss.gridMWh)}</td></tr>
              <tr><th scope="row">BESS charge / discharge / losses</th><td className="num">{sig(ss.bessChargeMWh)} / {sig(ss.bessDischargeMWh)} / {sig(ss.bessLossMWh)}</td></tr>
              <tr><th scope="row">Curtailment</th><td className="num">{sig(ss.curtailMWh)}</td></tr>
              <tr><th scope="row">Unmet (all dispatched years)</th><td className="num">{sig(o.unmet.mwh)} MWh · {o.unmet.hours} h · peak {sig(o.unmet.peakMW)} MW</td></tr>
            </tbody>
          </table>
        </details>
        <details className="od-sec" id={sec('res')}>
          <summary><strong>Resilience and permitting</strong> <span className="od-sum">resilience: {o.resilience.status.toLowerCase()}{a ? ` · power ${a.adequate ? 'adequate' : a.status.toLowerCase()}` : ''}{sz.permitOutlook && sz.permitOutlook.length ? ` · permitting outlook: ${sz.permitOutlook.map((x) => `${x.name} ${x.outlook}`).join(', ')}` : ''}</span></summary>
          {a && a.adequate ? <AdequacySummary a={a} /> : null}
          <h4>Resilience: {o.resilience.status}</h4>
          <ul className="plain small">{o.resilience.items.map((i) => <li key={i.item}>{i.ok ? '✓' : '✕'} <strong>{i.item}:</strong> {i.text}</li>)}</ul>
          {sz.permitOutlook && sz.permitOutlook.length ? <PermitOutlook items={sz.permitOutlook} start={start} /> : null}
          <h4>{realism ? 'Buildability score' : o.deliv.includesSiteFit ? 'Deliverability (incl. site fit)' : 'Deliverability'} {sig(o.deliv.score, 2)}</h4>
          <ul className="plain small">{o.deliv.items.map((i) => <li key={i.item}>{i.item}: {i.points.toFixed(1)}</li>)}</ul>
          {siteBeta ? <SiteFitSummary o={o} onShowSite={onShowSite} /> : null}
        </details>
        <details className="od-sec" id={sec('sizing')}>
          <summary><strong>Sizing</strong> <span className="od-sum">{sz.sentences.length} worked lines: design load, plant, backup, fuel, solar, PPA and grid</span></summary>
          <h4>Sizing</h4>
          <ul className="sizing">{sz.sentences.map((s, i) => <li key={i}>{s}</li>)}</ul>
        </details>
        <details className="od-sec" id={sec('equip')}>
          <summary><strong>Equipment</strong> <span className="od-sum">named models that fit this option's plant best · advice only</span></summary>
          <h4>Equipment suggestions</h4>
          <EquipmentSuggestions o={o} run={run} />
        </details>
        <details className="od-sec" id={sec('flags')}>
          <summary><strong>All flags ({realFlags.length})</strong> <span className="od-sum">{major.length} major · {minor.length} minor · {notes.length} notes, each with "Add comment"</span></summary>
          <h4>Flags ({realFlags.length})</h4>
          <ul className="flags-list">{realFlags.map((f, i) => <li key={i} className={`sev-${f.severity}`}><span className="sev"><span aria-hidden="true">{f.severity === 'major' ? '✕' : f.severity === 'minor' ? '▲' : 'i'} </span>{f.severity}{f.originalSeverity && f.originalSeverity !== f.severity ? ` (was ${f.originalSeverity})` : ''}</span> <span className="cat">{f.category}</span> {inDisplayCurrency(f.message)}<FlagWithNote f={f} o={o} /></li>)}</ul>
        </details>
        <details className="od-sec" id={sec('defaults')}>
          <summary><strong>Assumed defaults ({nAssumed})</strong> <span className="od-sum">values you did not enter, each with its source</span></summary>
          <h4>Assumed defaults ({nAssumed})</h4>
          <p className="small">Values you did not enter that this option uses, with their source. Entering a value removes its flag from every option (§15).</p>
          <ul className="flags-list assumed-list">{assumedFlags.map((f, i) => <li key={i} className="sev-info" data-assumed={f.path || 'records'}><span className="sev">info</span> {inDisplayCurrency(f.message.replace(/^Assumed /, ''))}</li>)}</ul>
        </details>
        <details className="od-sec" id={sec('choices')}>
          <summary><strong>Choices ({CHOICES.length})</strong> <span className="od-sum">the option's full choice list, {CHOICES[0].id} to {CHOICES[CHOICES.length - 1].id}</span></summary>
          <h4>Choice vector</h4>
          <table className="mini choice-vector">
            <tbody>{CHOICES.map((c) => <tr key={c.id}><th scope="row">{c.id} {c.name}</th><td>{o.v[c.id] === NA ? 'n/a' : choiceLabel(c.id, o.v[c.id])}</td></tr>)}</tbody>
          </table>
        </details>
      </div>
    </section>
  );
}
