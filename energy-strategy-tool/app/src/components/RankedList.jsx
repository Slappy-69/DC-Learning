import React, { useEffect, useMemo, useState } from 'react';
import { applyView } from '../engine/scoring.js';
import { defaultView, tablePageSize, flagFilters, visibleFlags } from '../engine/view.js';
import { sig, money, monthLabel, pct, cur, displayCurrency } from '../format.js';
import OptionDetail from './OptionDetail.jsx';
import FilterChips from './FilterChips.jsx';
import { UnverifiedTag } from './Field.jsx';
import { axisLabels, isRealismRun } from '../engine/labels.js';
import { TierBadge, ItBadge, LateBlock, PlanCheck } from './Realism.jsx';
import { strategyKey } from '../engine/cards.js';
import TopFive from './TopFive.jsx';
import { identicalResults } from '../engine/cards.js';

const RES_STATUSES = ['Meets', 'Meets with flags', 'Does not meet'];
const FIT_STATUSES = ['Fits', 'Fits with flags', 'Does not fit'];

// Land-take ceiling view filter (§11), in ha on site; commits on blur or Enter; empty = no ceiling. A view
// filter only: it never changes a score or rank (the land-take ceiling input in step 5 raises a flag).
function LandTakeFilter({ value, onCommit }) {
  const shown = value == null ? '' : String(+value.toPrecision(10));
  const [draft, setDraft] = useState(shown);
  useEffect(() => setDraft(shown), [shown]);
  const commit = () => {
    const t = draft.trim();
    if (t === '') { if (value != null) onCommit(null); return; }
    const x = Number(t);
    if (!Number.isFinite(x) || x < 0) { setDraft(shown); return; }
    if (x !== value) onCommit(x);
  };
  return (
    <label className="inline-number">
      <span>Land take at most (ha)</span>
      <input type="number" min={0} step="any" inputMode="decimal" placeholder="none" value={draft}
        onChange={(e) => setDraft(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') commit(); }} />
    </label>
  );
}

export function SiteFitBadge({ s }) {
  if (!s) return <span className="badge badge-arch"><span aria-hidden="true">i</span> not assessed</span>;
  const cls = s === 'Fits' ? 'ok' : s === 'Fits with flags' ? 'warn' : s === 'Not laid out' ? 'arch' : 'bad';
  const icon = s === 'Fits' ? '✓' : s === 'Fits with flags' ? '▲' : s === 'Not laid out' ? '–' : '✕';
  return <span className={`badge badge-${cls}`}><span aria-hidden="true">{icon}</span> {s}</span>;
}

// Capex ceiling view filter (§11). Stored in euro (the engine's currency); typed and shown in the display currency,
// so a ceiling read off the table filters at that level (known issue 46). Commits on blur or Enter; empty = no ceiling.
function CapexFilter({ value, onCommit }) {
  const rate = displayCurrency().rate;
  const shown = value == null ? '' : String(+((value * rate) / 1e6).toPrecision(10));
  const [draft, setDraft] = useState(shown);
  useEffect(() => setDraft(shown), [shown]);
  const commit = () => {
    const t = draft.trim();
    if (t === '') { if (value != null) onCommit(null); return; }
    const x = Number(t);
    if (!Number.isFinite(x) || x < 0) { setDraft(shown); return; }
    const eur = (x * 1e6) / rate;
    if (value == null || Math.abs(eur - value) > 1e-6 * Math.max(1, Math.abs(value))) onCommit(eur);
  };
  return (
    <label className="inline-number">
      <span>Capex at most ({cur().trim()} m)</span>
      <input type="number" min={0} step="any" inputMode="decimal" placeholder="none" value={draft}
        onChange={(e) => setDraft(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') commit(); }} />
    </label>
  );
}

function sevCounts(flags) {
  const c = { major: 0, minor: 0, info: 0 };
  for (const f of flags) c[f.severity]++;
  return c;
}

// Power adequacy (OPEN-QUESTIONS 38, 2026-10-22): adequate options rank above every option that is not.
export function AdequacyBadge({ a }) {
  if (!a) return <span className="badge badge-arch"><span aria-hidden="true">i</span> not assessed</span>;
  return a.adequate
    ? <span className="badge badge-ok"><span aria-hidden="true">✓</span> Adequate</span>
    : <span className="badge badge-bad"><span aria-hidden="true">✕</span> Not adequate</span>;
}
const ADQ_REASON = { unmet: 'unmet load', exceed: 'above grid capacity', gap: 'power gap', shed: 'IT shed for a shortfall' };
export const adequacyReasons = (a) => (a && !a.adequate ? a.reasons.map((r) => ADQ_REASON[r]).join(', ') : '');

function ResBadge({ s }) {
  const cls = s === 'Meets' ? 'ok' : s === 'Meets with flags' ? 'warn' : 'bad';
  const icon = s === 'Meets' ? '✓' : s === 'Meets with flags' ? '▲' : '✕';
  return <span className={`badge badge-${cls}`}><span aria-hidden="true">{icon}</span> {s}</span>;
}

export default function RankedList({ run, view, setView, start, onShowSite, onShowDispatch = null, siteBeta = false, onCompare = null, compareIds = [], summary = null, openRequest = null }) {
  const FLAG_FILTERS = flagFilters(siteBeta);
  const [page, setPage] = useState(0);
  const [openId, setOpenId] = useState(null);
  // Realism rebuild (OPEN-QUESTIONS 251): "One row per strategy" keeps the best-ranked option of each permanent supply
  // (the strategy of the cards); a view filter like the others, it never changes a score or a rank.
  const [oneRow, setOneRow] = useState(false);
  const { list: fullList, hiddenDominated } = useMemo(() => applyView(run.options, view), [run, view]);
  const list = useMemo(() => {
    if (!oneRow) return fullList;
    const best = new Map();
    for (const o of run.options) { const k = strategyKey(o); const b = best.get(k); if (!b || o.rank < b.rank) best.set(k, o); }
    const keep = new Set([...best.values()].map((o) => o.id));
    return fullList.filter((o) => keep.has(o.id));
  }, [fullList, oneRow, run]);
  const dominatedCount = useMemo(() => run.options.filter((o) => o.dominatedBy).length, [run]);
  // The verdict panel's "Option detail" (work package 37): open the leader's row and bring it into view.
  useEffect(() => {
    if (!openRequest) return;
    const i = list.findIndex((x) => x.id === openRequest.id);
    if (i >= 0) setPage(Math.floor(i / PAGE));
    setOpenId(openRequest.id);
    setTimeout(() => {
      const b = document.querySelector(`[data-row-id="${openRequest.id}"] .row-btn`);
      if (b) { b.scrollIntoView({ block: 'center' }); b.focus(); }
    }, 50);
  }, [openRequest]); // eslint-disable-line react-hooks/exhaustive-deps
  const PAGE = tablePageSize();
  const hdDefault = defaultView().hideDominated;
  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  const p = Math.min(page, pages - 1);
  const rows = list.slice(p * PAGE, p * PAGE + PAGE);
  const realism = isRealismRun(run);
  const AX = axisLabels(realism);
  const allowance = run.inputs.requirements.lateAllowanceM ?? null;
  const nameById = useMemo(() => new Map(run.options.map((o) => [o.id, o])), [run]);
  const sameAs = useMemo(() => identicalResults(run.options), [run]); // KNOWN-ISSUES item 5
  const adequateCount = useMemo(() => run.options.filter((o) => !o.adequacy || o.adequacy.adequate).length, [run]);
  // In rank order, a divider row marks where the options that do not serve every hour begin.
  const rankOrder = view.sortKey === 'rank' && view.sortDir === 1;
  const firstShortIdx = rankOrder ? list.findIndex((o) => o.adequacy && !o.adequacy.adequate) : -1;
  const cols = siteBeta ? 16 : 14;

  const sortBy = (k) => setView({ ...view, sortKey: k, sortDir: view.sortKey === k ? -view.sortDir : 1 });
  const th = (k, label, cls = '') => (
    <th scope="col" className={cls} aria-sort={view.sortKey === k ? (view.sortDir === 1 ? 'ascending' : 'descending') : 'none'}>
      <button type="button" className="sort-btn" onClick={() => sortBy(k)}>{label}{view.sortKey === k ? (view.sortDir === 1 ? ' ▲' : ' ▼') : ''}</button>
    </th>
  );
  const toggleIn = (arr, x) => (arr.includes(x) ? arr.filter((y) => y !== x) : [...arr, x]);

  return (
    <div className="ranked">
      {summary}
      {realism ? <PlanCheck run={run} /> : null}
      <TopFive run={run} siteBeta={siteBeta} onOpen={(id) => { const i = list.findIndex((x) => x.id === id); if (i >= 0) setPage(Math.floor(i / PAGE)); setOpenId(id); }} onCompare={onCompare} compareIds={compareIds} />
      <div className="filters" role="group" aria-label="View filters (never change score or rank)">
        <span className="filters-label">View filters</span>
        {RES_STATUSES.map((s) => (
          <button key={s} type="button" className={`chip ${view.resilience.includes(s) ? 'on' : ''}`} aria-pressed={view.resilience.includes(s)}
            onClick={() => { setPage(0); setView({ ...view, resilience: toggleIn(view.resilience, s) }); }}>{s}</button>
        ))}
        {siteBeta ? <>
          <span className="filters-sep" aria-hidden="true">·</span>
          {FIT_STATUSES.map((s) => (
            <button key={s} type="button" className={`chip ${(view.siteFit || []).includes(s) ? 'on' : ''}`} aria-pressed={(view.siteFit || []).includes(s)}
              onClick={() => { setPage(0); setView({ ...view, siteFit: toggleIn(view.siteFit || [], s) }); }}>{s} <span className="beta-mini">Beta</span></button>
          ))}
          <LandTakeFilter value={view.landTakeCeilingHa ?? null} onCommit={(v) => { setPage(0); setView({ ...view, landTakeCeilingHa: v }); }} />
        </> : null}
        <label className="inline-select">
          <span>Show only</span>
          <select value="" onChange={(e) => { if (e.target.value) { setPage(0); setView({ ...view, flagIds: toggleIn(view.flagIds, e.target.value) }); } }}>
            <option value="">options with flag…</option>
            {FLAG_FILTERS.map(([id, l]) => <option key={id} value={id}>{view.flagIds.includes(id) ? '✓ ' : ''}{l}</option>)}
          </select>
        </label>
        <label className="inline-select">
          <span>Hide</span>
          <select value="" onChange={(e) => { if (e.target.value) { setPage(0); setView({ ...view, hideFlagIds: toggleIn(view.hideFlagIds, e.target.value) }); } }}>
            <option value="">options with flag…</option>
            {FLAG_FILTERS.map(([id, l]) => <option key={id} value={id}>{view.hideFlagIds.includes(id) ? '✓ ' : ''}{l}</option>)}
          </select>
        </label>
        <CapexFilter value={view.capexCeiling} onCommit={(v) => { setPage(0); setView({ ...view, capexCeiling: v }); }} />
        <label className="inline-select">
          <span>Dominance</span>
          <select value={view.dominated} onChange={(e) => { setPage(0); setView({ ...view, dominated: e.target.value }); }}>
            <option value="all">All options</option>
            <option value="non">Non-dominated only</option>
            <option value="only">Dominated only</option>
          </select>
        </label>
        <button type="button" className={`chip ${view.archetypesOnly ? 'on' : ''}`} aria-pressed={view.archetypesOnly} onClick={() => { setPage(0); setView({ ...view, archetypesOnly: !view.archetypesOnly }); }}>Archetypes only</button>
        {isRealismRun(run) ? <button type="button" className={`chip ${oneRow ? 'on' : ''}`} aria-pressed={oneRow} onClick={() => { setPage(0); setOneRow(!oneRow); }}>One row per strategy</button> : null}
        <label className="inline-check">
          <input type="checkbox" checked={view.hideDominated} onChange={(e) => { setPage(0); setView({ ...view, hideDominated: e.target.checked }); }}
            aria-describedby={view.hideDominated === hdDefault ? 'ranked-hd-basis' : undefined} />
          <span>Hide dominated options</span>
          {view.hideDominated === hdDefault ? <UnverifiedTag path="settings.hideDominated" compact descId="ranked-hd-basis" /> : null}
        </label>
        <label className="inline-search">
          <span className="sr-only">Search option names</span>
          <input type="search" placeholder="Search names" value={view.search} onChange={(e) => { setPage(0); setView({ ...view, search: e.target.value }); }} />
        </label>
      </div>
      <FilterChips view={view} setView={setView} hiddenDominated={hiddenDominated} onChange={() => setPage(0)} clearAll />
      <p className="note">Showing {list.length.toLocaleString('en-GB')} of {run.options.length.toLocaleString('en-GB')} screened options ({dominatedCount.toLocaleString('en-GB')} dominated, all shown unless hidden). Scores are relative to the scoring set (all screened options); filters change only what is shown.</p>
      {realism
        ? <p className="note">Ranked first: options that serve their load in every hour, are likely to be built (tier A or B), meet the resilience requirement, power the most IT, and start every building within the latest acceptable start ({allowance} months); within each group the order is by weighted score, on scales taken over the {(run.scoring.scaleScope || 0).toLocaleString('en-GB')} options of the leading group. Options that rank below stay in the list and say why. Below the leading group an axis can fall off its scale: the score shown holds each axis to 0–100, while the order uses the score before it is held, so a shown score can rise a little down the list.</p>
        : <p className="note">Power adequacy first: {adequateCount.toLocaleString('en-GB')} of {run.options.length.toLocaleString('en-GB')} options serve their load in every hour and rank above the {(run.options.length - adequateCount).toLocaleString('en-GB')} that do not. Within each group the order is by weighted score. Options that are not adequate stay in the list.</p>}

      <div className="table-wrap" role="region" aria-label="Ranked options" tabIndex={0}>
        <table className="rank-table">
          <thead>
            <tr>
              {th('rank', 'Rank', 'num')}
              {th('name', 'Option')}
              {th('score', 'Score', 'num')}
              <th scope="col" className="num">Cost · Carbon · {AX.ttpShort} · {AX.delivShort}</th>
              {th('lcoe', `LCOE ${cur().trim()}/MWh`, 'num')}
              {th('capex', 'Capex', 'num')}
              {th('carbon', 'Carbon', 'num')}
              {th('cfe', 'CFE', 'num')}
              <th scope="col">First power</th>
              <th scope="col">Full load</th>
              <th scope="col">Adequacy</th>
              {th('unmet', 'Unmet MWh', 'num')}
              {siteBeta ? th('landTake', 'Land take ha', 'num') : null}
              {siteBeta ? th('siteFit', 'Site fit (Beta)') : null}
              <th scope="col">Resilience</th>
              {th('flags', 'Flags', 'num')}
            </tr>
          </thead>
          <tbody>
            {rows.map((o, i) => {
              const c = sevCounts(visibleFlags(o, siteBeta).filter((f) => !f.assumed));
              const open = openId === o.id;
              return (
                <React.Fragment key={o.id}>
                  {realism && rankOrder && o.rankNote && (p * PAGE + i === 0 || list[p * PAGE + i - 1].groupRank !== o.groupRank) ? (
                    <tr className="adequacy-divider group-divider"><th scope="rowgroup" colSpan={cols}><span className="adequacy-divider-text">Ranked below the options above: {o.rankNote}.</span></th></tr>
                  ) : null}
                  {!realism && p * PAGE + i === firstShortIdx ? (
                    <tr className="adequacy-divider"><th scope="rowgroup" colSpan={cols}><span className="adequacy-divider-text">Not adequate: these options do not serve their load in every hour, or their firm supply falls short of the design load in some months. They rank below every adequate option.</span></th></tr>
                  ) : null}
                  <tr className={open ? 'row-open' : ''} data-row-id={o.id}>
                    <td className="num">{o.rank}</td>
                    <td className="name-cell">
                      <button type="button" className="row-btn" aria-expanded={open} onClick={() => setOpenId(open ? null : o.id)}>{o.name}</button>
                      <div className="row-tags">
                        {realism ? <><TierBadge o={o} /> <ItBadge o={o} /></> : null}
                        {o.archetype ? <span className="badge badge-arch">{o.archetype} {o.archetypeName}</span> : null}
                        {sameAs.has(o.id) ? <span className="badge badge-arch" title="Every figure equals a better-ranked option's: the choices that differ change no number">Same results as #{sameAs.get(o.id).rank}</span> : null}
                        {o.dominatedBy ? (() => { const d = nameById.get(o.dominatedBy); const t = `Dominated by #${d?.rank} ${d?.name}`; return <span className="badge badge-dom" title={t}>{t}</span>; })() : null}
                      </div>
                      {realism && o.sizing.energise && o.sizing.energise.shifted ? <LateBlock o={o} start={start} allowance={allowance} /> : null}
                    </td>
                    <td className="num strong">{o.score.toFixed(1)}</td>
                    <td className="num axis-cell">
                      <span className="axis-bars" role="img" aria-label={`Axis scores: cost ${o.axisScores.cost.toFixed(0)}, carbon ${o.axisScores.carbon.toFixed(0)}, ${AX.ttp.toLowerCase()} ${o.axisScores.ttp.toFixed(0)}, ${AX.deliverability.toLowerCase()} ${o.axisScores.deliverability.toFixed(0)}`}>
                        {['cost', 'carbon', 'ttp', 'deliverability'].map((k) => (
                          <span key={k} className={`axis-bar ax-${k}`} title={`${k} ${o.axisScores[k].toFixed(0)}`}><span style={{ width: `${o.axisScores[k]}%` }} /></span>
                        ))}
                      </span>
                    </td>
                    <td className="num">{sig(o.eco.lcoe * displayCurrency().rate)}</td>
                    <td className="num">{money(o.eco.capex, 2)}</td>
                    <td className="num">{sig(o.metrics.carbon, 2)}{run.inputs.settings.carbonMetric === 'cfe' ? '' : ' g'}</td>
                    <td className="num">{pct(o.carbon.cfePct)}</td>
                    <td>{monthLabel(start, o.ttp.firstPowerM)}</td>
                    <td>{monthLabel(start, o.ttp.fullLoadM)}</td>
                    <td><AdequacyBadge a={o.adequacy} />{o.adequacy && !o.adequacy.adequate ? <div className="sub">{adequacyReasons(o.adequacy)}</div> : null}</td>
                    <td className={`num ${o.unmet.mwh > 0 ? 'flag-text' : ''}`}>{o.unmet.mwh > 0 ? sig(o.unmet.mwh, 2) : '0'}{o.unmet.hours ? <div className="sub">{o.unmet.hours.toLocaleString('en-GB')} h</div> : null}</td>
                    {siteBeta ? <td className="num">{o.siteFit && !o.siteFit.skipped ? sig(o.siteFit.landTakeHa, 3) : '—'}{o.siteFit && o.siteFit.offsiteHa > 0 ? <div className="sub">+{sig(o.siteFit.offsiteHa, 2)} off site</div> : null}</td> : null}
                    {siteBeta ? <td><SiteFitBadge s={o.siteFit ? o.siteFit.status : null} />{o.siteFit && o.siteFit.status === 'Does not fit' ? <div className="sub">{o.siteFit.unplacedM2.toLocaleString('en-GB')} m² short</div> : null}</td> : null}
                    <td><ResBadge s={o.resilience.status} /></td>
                    <td className="num"><span className="flag-counts" title={`${c.major} major, ${c.minor} minor, ${c.info} info`}>{c.major ? <span className="fc fc-major">{c.major}</span> : null}{c.minor ? <span className="fc fc-minor">{c.minor}</span> : null}<span className="fc fc-info">{c.info}</span></span></td>
                  </tr>
                  {open ? (
                    <tr className="detail-row"><td colSpan={cols}><OptionDetail o={o} run={run} start={start} dominator={o.dominatedBy ? nameById.get(o.dominatedBy) : null} onClose={() => setOpenId(null)} onShowSite={siteBeta ? onShowSite : null} onShowDispatch={onShowDispatch} siteBeta={siteBeta} onCompare={onCompare} inCompare={compareIds.includes(o.id)} /></td></tr>
                  ) : null}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      <nav className="pager" aria-label="Pages">
        <button type="button" className="chip-btn" disabled={p === 0} onClick={() => setPage(p - 1)}>Previous</button>
        <span>Page {p + 1} of {pages}</span>
        <button type="button" className="chip-btn" disabled={p >= pages - 1} onClick={() => setPage(p + 1)}>Next</button>
        <UnverifiedTag path="view.table.pageSize" compact text={`${PAGE} rows per page · unverified`} />
      </nav>
    </div>
  );
}
