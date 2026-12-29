import { longStopOf } from '../engine/scoring.js';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { applyView } from '../engine/scoring.js';
import { defaultView, tablePageSize, flagFilters, visibleFlags, activeFilterChips } from '../engine/view.js';
import { sig, money, monthLabel, pct, cur, displayCurrency, lastFullText } from '../format.js';
import OptionDetail from './OptionDetail.jsx';
import DetailPanel from './DetailPanel.jsx';
import FilterChips from './FilterChips.jsx';
import { UnverifiedTag } from './Field.jsx';
import { axisLabels, isRealismRun, isRealismOption, lateInfo, lateLine, TIER_SHORT } from '../engine/labels.js';
import { TIER_TEXT } from '../engine/buildability.js';
import { TierBadge, ItBadge, LateBlock, PlanCheck, Mk, allowanceOf, beyondWords } from './Realism.jsx';
import { strategyKey } from '../engine/cards.js';
import TopFive from './TopFive.jsx';
import { identicalResults } from '../engine/cards.js';
import { splitOptionName, searchChanges } from './optionParts.js';
import CampusTick, { CampusNote } from './CampusTick.jsx';
import { campusDelivery, powersAll } from '../engine/optionfacts.js';
import { resCls, resMk, SiteFitBadge } from './statusBadge.jsx';
import Pager from './Pager.jsx';
import { useMediaQuery } from './useMediaQuery.js';

// The rest of the ranking rule, in the order the engine applies it (work package 50, decision 1: the whole campus first).
const RANK_ORDER_REST = 'power every planned building, are likely to be built (tier A or B), meet the resilience requirement and power the most IT';
const RES_STATUSES = ['Meets', 'Meets with flags', 'Does not meet'];
const FIT_STATUSES = ['Fits', 'Fits with flags', 'Does not fit'];

// Visual rework, work package 38 item 5 (docs/visual-rework/shots/04-options-table.png): the options table in compact
// rows by default, today's rows one click away ("Full"). Layout and wording only: the same rows in the same order, the
// same sorting, paging and view filters. Every badge of a full row is still there in a compact row, as a mark with its
// words on hover and for screen readers; a fact that is true of every row on the page is said once above the table.

// Work package 44: what the sizing search did for an option, in one line (the tag's tooltip and its screen-reader text).
function searchTitle(o) {
  const s = o.search;
  if (!s) return '';
  const ch = searchChanges(s);
  return `Sized by the search${ch ? `: ${ch}` : ''}; the menu's size of this mix stays in the list`;
}

// A drop-down panel under the table's tool row ("Filters", "Columns"): a native details element, so it opens and closes
// by keyboard; a click outside it or Escape (with focus inside) closes it, Escape gives focus back to its button. One
// panel is open at a time. Its content is always in the page (closed, it is not drawn), so the filters keep their labels.
function DropPanel({ className, label, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const onDown = (e) => { const d = ref.current; if (d && d.open && !d.contains(e.target)) d.open = false; };
    const onKey = (e) => {
      const d = ref.current;
      if (e.key !== 'Escape' || !d || !d.open || !d.contains(document.activeElement)) return;
      d.open = false;
      const s = d.querySelector('summary');
      if (s) s.focus();
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, []);
  const onToggle = (e) => {
    if (!e.currentTarget.open) return;
    const me = e.currentTarget;
    me.closest('.rl-tools').querySelectorAll('details.rl-menu[open]').forEach((d) => { if (d !== me) d.open = false; });
  };
  return (
    <details ref={ref} className={`rl-menu ${className}`} onToggle={onToggle}>
      <summary>{label}<span aria-hidden="true"> ▾</span></summary>
      <div className="rl-pop">{children}</div>
    </details>
  );
}

// The columns a compact row can show besides rank, option and score; the Columns menu ticks them on and off. The
// choice is kept while the app is open (module state), so it survives a change of tab.
const COMPACT_DEFAULT = ['axes', 'lcoe', 'capex', 'carbon', 'dates', 'status', 'siteFit', 'flags'];
let savedColPick = {};

const itText = (en) => (en.powered === en.buildings
  ? `${sig(en.poweredIT, 3)} MW IT · all ${en.buildings} building${en.buildings === 1 ? '' : 's'}`
  : `Powers ${en.powered} of ${en.buildings} buildings · ${sig(en.poweredIT, 3)} of ${sig(en.plannedIT, 3)} MW IT`);

// What a row says about its dates against the plan (the late badge and its line of words, LateBlock), as one text.
function planFacts(o, start, allow, beyondText) {
  const x = lateInfo(o, start);
  if (!x) return null;
  const it = itText(x.en);
  if (x.onPlan) return { cls: 'ok', mark: '✓', short: 'on plan', word: 'On plan', worst: 'Every building starts on its planned date.', more: '', notBuiltText: '', text: 'Every building starts on its planned date.', it, notBuilt: null };
  const beyond = x.en.maxLate > allow;
  const worst = x.late.length ? `${lateLine(x.worst)}.` : '';
  const more = x.late.length > 1 ? `${x.late.length - 1} more building${x.late.length - 1 === 1 ? '' : 's'} late (option detail).` : '';
  const notBuiltText = x.notBuilt ? `Building${x.notBuilt.to > x.notBuilt.from ? `s ${x.notBuilt.from} to ${x.notBuilt.to} are` : ` ${x.notBuilt.from} is`} not built: ${x.notBuilt.why}.` : '';
  const word = x.late.length ? `Late · up to ${x.en.maxLate} month${x.en.maxLate === 1 ? '' : 's'}${beyond ? ` · ${beyondText}` : ''}` : '';
  return {
    cls: beyond || (x.notBuilt && !x.late.length) ? 'bad' : 'warn', mark: beyond || (x.notBuilt && !x.late.length) ? '✕' : '▲', short: x.late.length ? `${x.en.maxLate} mo` : '', word,
    worst, more, notBuiltText, text: [worst, more, notBuiltText].filter(Boolean).join(' '), it,
    notBuilt: x.notBuilt ? { short: `${x.en.powered} of ${x.en.buildings}`, word: `Not built: building${x.notBuilt.to > x.notBuilt.from ? `s ${x.notBuilt.from} to ${x.notBuilt.to}` : ` ${x.notBuilt.from}`}` } : null,
  };
}

// One status mark: its sign and short text drawn, its words on hover (title) and for screen readers.
function RowMark({ cls, mark, short = '', word, title }) {
  return <span className={`rl-mk rl-mk-${cls}`} title={title || word}>{mark ? <span className="mk" aria-hidden="true">{mark}</span> : null}{short ? <span aria-hidden="true">{short}</span> : null}<span className="sr-only">{word}</span></span>;
}

// The status marks of a compact row: power adequacy, resilience, and in a realism run the tier and the dates. A screen
// reader hears the plan mark's words with the IT the option powers, unless the sentence above the table says it once.
function StatusMarks({ o, plan, realism, itSaid = false }) {
  const a = o.adequacy;
  const aWord = !a ? 'Power adequacy not assessed' : a.adequate ? 'Power adequate' : `Power not adequate: ${adequacyReasons(a)}`;
  const s = o.resilience.status;
  const tier = realism && isRealismOption(o) ? o.deliv.tier : null;
  const conds = tier === 'B' ? o.deliv.conditions : tier === 'C' ? o.deliv.unlikely : [];
  const tierWord = tier ? `Tier ${TIER_SHORT[tier]}${conds.length ? ` (${conds.length})` : ''}` : '';
  return (
    <span className="rl-marks">
      <RowMark cls={!a ? 'info' : a.adequate ? 'ok' : 'bad'} mark={!a ? 'i' : a.adequate ? '✓' : '✕'} word={aWord} />
      <RowMark cls={resCls(s)} mark={resMk(s)} word={`Resilience: ${s.toLowerCase()}`} />
      {tier ? <RowMark cls={tier === 'A' ? 'ok' : tier === 'B' ? 'warn' : 'bad'} short={`${tier}${conds.length ? `·${conds.length}` : ''}`} word={tierWord}
        title={[`${tierWord}: ${TIER_TEXT[tier]}`, ...conds.map((c) => `– ${c.text}`)].join('\n')} /> : null}
      {realism && plan ? <>
        {plan.word || plan.cls === 'ok' ? <RowMark cls={plan.cls} mark={plan.mark} short={plan.short} word={[plan.word, itSaid ? '' : plan.it].filter(Boolean).join('. ')} title={[plan.word, plan.text, plan.it].filter(Boolean).join('\n')} /> : null}
        {plan.notBuilt ? <RowMark cls="bad" mark="✕" short={plan.notBuilt.short} word={`${plan.notBuilt.word}. ${plan.it}`} title={[plan.notBuilt.word, plan.text, plan.it].join('\n')} /> : null}
      </> : null}
    </span>
  );
}

// A ceiling view filter (§11): a number typed in the units shown, committed on blur or Enter; empty = no ceiling. A view
// filter only: it never changes a score or rank. `shown` is the ceiling in force as text, `commitNumber` takes what
// was typed.
function CeilingField({ label, value, shown, onClear, commitNumber }) {
  const [draft, setDraft] = useState(shown);
  useEffect(() => setDraft(shown), [shown]);
  const commit = () => {
    const t = draft.trim();
    if (t === '') { if (value != null) onClear(); return; }
    const x = Number(t);
    if (!Number.isFinite(x) || x < 0) { setDraft(shown); return; }
    commitNumber(x);
  };
  return (
    <label className="inline-number">
      <span>{label}</span>
      <input type="number" min={0} step="any" inputMode="decimal" placeholder="none" value={draft}
        onChange={(e) => setDraft(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') commit(); }} />
    </label>
  );
}

// Land-take ceiling, in ha on site (the land-take ceiling input in step 5 is another thing: it raises a flag).
function LandTakeFilter({ value, onCommit }) {
  const shown = value == null ? '' : String(+value.toPrecision(10));
  return <CeilingField label="Land take at most (ha)" value={value} shown={shown} onClear={() => onCommit(null)} commitNumber={(x) => { if (x !== value) onCommit(x); }} />;
}

// Capex ceiling. Stored in euro (the engine's currency); typed and shown in the display currency, so a ceiling read off
// the table filters at that level (known issue 46).
function CapexFilter({ value, onCommit }) {
  const rate = displayCurrency().rate;
  const shown = value == null ? '' : String(+((value * rate) / 1e6).toPrecision(10));
  const commitNumber = (x) => {
    const eur = (x * 1e6) / rate;
    if (value == null || Math.abs(eur - value) > 1e-6 * Math.max(1, Math.abs(value))) onCommit(eur);
  };
  return <CeilingField label={`Capex at most (${cur().trim()} m)`} value={value} shown={shown} onClear={() => onCommit(null)} commitNumber={commitNumber} />;
}

function sevCounts(flags) {
  const c = { major: 0, minor: 0, info: 0 };
  for (const f of flags) c[f.severity]++;
  return c;
}

// Power adequacy (OPEN-QUESTIONS 38, 2026-10-22): adequate options rank above every option that is not.
function AdequacyBadge({ a }) {
  if (!a) return <span className="badge badge-arch"><span aria-hidden="true">i</span> not assessed</span>;
  return a.adequate
    ? <span className="badge badge-ok"><span aria-hidden="true">✓</span> Adequate</span>
    : <span className="badge badge-bad"><span aria-hidden="true">✕</span> Not adequate</span>;
}
const ADQ_REASON = { unmet: 'unmet load', exceed: 'above grid capacity', gap: 'power gap', shed: 'IT shed for a shortfall' };
const adequacyReasons = (a) => (a && !a.adequate ? a.reasons.map((r) => ADQ_REASON[r]).join(', ') : '');

function ResBadge({ s }) {
  return <span className={`badge badge-${resCls(s)}`}><span aria-hidden="true">{resMk(s)}</span> {s}</span>;
}

// Facts true of every option on the page, said once above the compact table (and on hover in each row). plans: planFacts
// of each row.
function factsOfPage(plans) {
  if (plans.length < 2 || plans.some((x) => !x)) return null;
  // The badge, the worst building's line and any building not built, alike on every row; a second late building
  // that only some rows have is counted, and stays on those rows' marks.
  const core = (x) => `${x.word}|${x.worst}|${x.notBuiltText}`;
  const sameCore = plans.every((x) => core(x) === core(plans[0]));
  const sameIt = plans.every((x) => x.it === plans[0].it);
  if (!sameCore && !sameIt) return null;
  let plan = null;
  if (sameCore) {
    const nMore = plans.filter((x) => x.more).length;
    const moreSaid = plans.every((x) => x.more === plans[0].more);
    const extra = moreSaid ? plans[0].more : `${nMore} of the ${plans.length} also have a later building late.`;
    plan = { ...plans[0], moreSaid, line: [plans[0].word ? `${plans[0].word}.` : '', plans[0].worst, plans[0].notBuiltText, extra].filter(Boolean).join(' ') };
  }
  return { plan, it: sameIt ? plans[0].it : null };
}

// The cells of a row. In them and in the rows, `t` is what every row of the table reads besides its option: start,
// realism, AX (the axis names), allowance, siteBeta, carbonMetric, planOf and pageFacts (above), nameById, sameAs,
// shownCols, openId and onOpen.
const axisBars = (o, AX) => (
  <span className="axis-bars" role="img" aria-label={`Axis scores: cost ${o.axisScores.cost.toFixed(0)}, carbon ${o.axisScores.carbon.toFixed(0)}, ${AX.ttp.toLowerCase()} ${o.axisScores.ttp.toFixed(0)}, ${AX.deliverability.toLowerCase()} ${o.axisScores.deliverability.toFixed(0)}`}>
    {['cost', 'carbon', 'ttp', 'deliverability'].map((k) => (
      <span key={k} className={`axis-bar ax-${k}`} title={`${k} ${o.axisScores[k].toFixed(0)}`}><span style={{ width: `${o.axisScores[k]}%` }} /></span>
    ))}
  </span>
);
const unmetCell = (o) => <td className={`num ${o.unmet.mwh > 0 ? 'flag-text' : ''}`}>{o.unmet.mwh > 0 ? sig(o.unmet.mwh, 2) : '0'}{o.unmet.hours ? <div className="sub">{o.unmet.hours.toLocaleString('en-GB')} h</div> : null}</td>;
const landCell = (o) => <td className="num">{o.siteFit && !o.siteFit.skipped ? sig(o.siteFit.landTakeHa, 3) : '—'}{o.siteFit && o.siteFit.offsiteHa > 0 ? <div className="sub">+{sig(o.siteFit.offsiteHa, 2)} off site</div> : null}</td>;
// A light record may hold the status without the shortfall: the row then says the status alone (it blanked the page).
const fitCell = (o) => <td><SiteFitBadge s={o.siteFit ? o.siteFit.status : null} />{o.siteFit && o.siteFit.status === 'Does not fit' && o.siteFit.unplacedM2 != null ? <div className="sub">{o.siteFit.unplacedM2.toLocaleString('en-GB')} m² short</div> : null}</td>;
// In compact rows the site fit is a mark with its words on hover, as the other status marks (2026-12-14: with the Site
// tab on by default the full badge's column left T1's twelve rows at 966 px on a 900 px screen; browser check B48).
const fitMarkCell = (o) => {
  const s = o.siteFit ? o.siteFit.status : null;
  const cls = !s || s === 'Not laid out' ? 'info' : s === 'Fits' ? 'ok' : s === 'Fits with flags' ? 'warn' : 'bad';
  const mark = !s ? 'i' : s === 'Fits' ? '✓' : s === 'Fits with flags' ? '▲' : s === 'Not laid out' ? '–' : '✕';
  const word = `Site fit: ${s || 'not assessed'}`;
  const short = s === 'Does not fit' && o.siteFit.unplacedM2 != null ? `${o.siteFit.unplacedM2.toLocaleString('en-GB')} m² short` : '';
  return <td><RowMark cls={cls} mark={mark} word={short ? `${word}, ${short}` : word} /></td>;
};
const carbonCell = (o, t) => <td className="num">{sig(o.metrics.carbon, 2)}{t.carbonMetric === 'cfe' ? '' : ' g'}</td>;

// The cells of a compact row, by column (the columns of OPT_COLS below).
const COMPACT_CELL = {
  axes: (o, t) => <td className="axis-cell">{axisBars(o, t.AX)}</td>,
  lcoe: (o) => <td className="num">{sig(o.eco.lcoe * displayCurrency().rate)}</td>,
  capex: (o) => <td className="num">{money(o.eco.capex, 2)}</td>,
  carbon: carbonCell,
  cfe: (o) => <td className="num">{pct(o.carbon.cfePct)}</td>,
  dates: (o, t) => <td className="rl-dates">{monthLabel(t.start, o.ttp.firstPowerM)}<span aria-hidden="true"> → </span><span className="sr-only"> first power, last building at full load </span>{lastFullText(o, t.start)}</td>,
  unmet: unmetCell,
  status: (o, t) => <td><StatusMarks o={o} plan={t.planOf.get(o.id)} realism={t.realism} itSaid={!!(t.pageFacts && t.pageFacts.it)} /></td>,
  landTake: landCell,
  siteFit: fitMarkCell,
  flags: (o, t) => {
    const c = sevCounts(visibleFlags(o, t.siteBeta).filter((f) => !f.assumed));
    return (
      <td className="num">
        <span className="flag-counts rl-fc" title={`${c.major} major, ${c.minor} minor, ${c.info} info`}>
          {c.major ? <span className="fc fc-major"><span className="mk" aria-hidden="true">✕</span>{c.major}<span className="sr-only"> major</span></span> : null}
          {c.minor ? <span className="fc fc-minor"><span className="mk" aria-hidden="true">▲</span>{c.minor}<span className="sr-only"> minor</span></span> : null}
          <span className="fc fc-info"><span className="mk" aria-hidden="true">i</span>{c.info}<span className="sr-only"> information</span></span>
        </span>
      </td>
    );
  },
};

// An option whose bridging plant is not bought is named "Grid": the row says so, with the reason on hover (and in the detail).
const noBridgeFlag = (o) => (o.sizing && o.sizing.bridgeDropped && !(o.sizing.bridge && o.sizing.bridge.units > 0) ? (o.flags || []).find((f) => f.id === 'bridge-not-bought') : null);
function NoBridgeTag({ o }) {
  const f = noBridgeFlag(o);
  return f ? <span className="rl-tag rl-tag-nobridge" title={f.message}>{o.sizing.bridgeDropped.reason === 'late' ? 'bridge too late, not bought' : 'no bridge needed'}<span className="sr-only">: {f.message}</span></span> : null;
}

function CompactRow({ o, t }) {
  const { realism, nameById, sameAs, pageFacts, onOpen } = t;
  const open = t.openId === o.id;
  const { strategy, variant } = splitOptionName(o);
  const dom = o.dominatedBy ? nameById.get(o.dominatedBy) : null;
  const same = sameAs.has(o.id) ? sameAs.get(o.id) : null;
  // In "One per strategy": the strategy's other options, one press away. Options with the same figures share a row.
  const sk = t.perStrategy.size ? strategyKey(o) : null;
  const isOther = sk != null && t.openStrategies.has(sk) && !t.leads.has(o.id);
  const nStrat = sk != null && !isOther ? (t.perStrategy.get(sk) || 1) - 1 : 0;
  const nSame = t.sameCount.get(o.id) || 0;
  // A late start in words on the page, never only on hover (owner, 2026-11-11): the worst building's line under the
  // name, unless the sentence above the table says it for every row (then only a later late building, if any).
  const plan = realism ? t.planOf.get(o.id) : null;
  const said = pageFacts && pageFacts.plan;
  const lateWords = !plan || plan.cls === 'ok' ? '' : said ? (said.moreSaid ? '' : plan.more) : plan.text;
  return (
    <tr className={`${open ? 'row-open' : ''}${isOther ? ' rl-other' : ''}`} data-row-id={o.id}>
      <td className="num">{o.rank}</td>
      <td className="name-cell rl-name">
        <button type="button" className="row-btn" aria-haspopup="dialog" onClick={() => onOpen(o.id)}>
          <span className="rl-strategy">{strategy}</span>{variant ? <><span className="rl-sep"> · </span><span className="rl-variant">{variant}</span></> : null}
        </button>
        {/* The tags and the late start share one line under the name (work package 36: twelve rows within a screen). */}
        {o.archetype || o.search || same || dom || lateWords || nStrat || nSame || noBridgeFlag(o) ? (
          <span className="rl-sub">
            {o.archetype || o.search || same || dom || nStrat || nSame || noBridgeFlag(o) ? (
              <span className="rl-tags">
                {o.archetype ? <span className="rl-tag" title={`Archetype ${o.archetype}: ${o.archetypeName}`}>{o.archetype}<span className="sr-only"> archetype: {o.archetypeName}</span></span> : null}
                {/* Work package 44: a size found by the sizing search, with the menu option it started from. */}
                {o.search ? <span className="rl-tag rl-tag-search" title={searchTitle(o)}>sized by search<span className="sr-only">: {searchTitle(o)}</span></span> : null}
                <NoBridgeTag o={o} />
                {nStrat ? <button type="button" className="rl-tag rl-tag-btn" aria-expanded={t.openStrategies.has(sk)} onClick={() => t.onStrategy(sk)}><span aria-hidden="true">{t.openStrategies.has(sk) ? '▾' : '▸'} </span>{nStrat.toLocaleString('en-GB')} more of this strategy</button> : null}
                {nSame ? <span className="rl-tag" title="These options have exactly the same figures: the choices that differ change no number">+{nSame.toLocaleString('en-GB')} with the same results</span> : null}
                {same ? <span className="rl-tag" title={`Same results as #${same.rank}: every figure equals a better-ranked option's; the choices that differ change no number`}>same as #{same.rank}</span> : null}
                {dom ? <span className="rl-tag rl-tag-dom" title={`Dominated by #${dom.rank} ${dom.name}`}>dominated by #{dom.rank}<span className="sr-only"> {dom.name}</span></span> : null}
              </span>
            ) : null}
            {lateWords ? <span className={`rl-late rl-late-${plan.cls}`}>{lateWords}</span> : null}
          </span>
        ) : null}
        {/* Sonnet review N-2 (2026-12-09): a failed power check in words on the page too, with the unmet energy. */}
        {o.adequacy && !o.adequacy.adequate ? <span className="rl-late rl-late-bad"><span aria-hidden="true">✕ </span>Power not adequate: {adequacyReasons(o.adequacy)}; unmet {sig(o.unmet.mwh, 2)} MWh in the dispatched years.</span> : null}
      </td>
      <td className="num strong">{o.score.toFixed(1)}</td>
      {t.shownCols.map((id) => <React.Fragment key={id}>{COMPACT_CELL[id](o, t)}</React.Fragment>)}
    </tr>
  );
}

// A "Full" row: the table as it was before the compact rows.
function FullRow({ o, t }) {
  const { start, realism, siteBeta, nameById, sameAs } = t;
  const c = sevCounts(visibleFlags(o, siteBeta).filter((f) => !f.assumed));
  const open = t.openId === o.id;
  const dom = o.dominatedBy ? nameById.get(o.dominatedBy) : null;
  const domText = o.dominatedBy ? `Dominated by #${dom?.rank} ${dom?.name}` : '';
  return (
    <tr className={open ? 'row-open' : ''} data-row-id={o.id}>
      <td className="num">{o.rank}</td>
      <td className="name-cell">
        <button type="button" className="row-btn" aria-haspopup="dialog" onClick={() => t.onOpen(o.id)}>{o.name}</button>
        <div className="row-tags">
          {realism ? <><TierBadge o={o} /> <ItBadge o={o} /></> : null}
          {o.archetype ? <span className="badge badge-arch">{o.archetype} {o.archetypeName}</span> : null}
          {o.search ? <span className="badge badge-arch badge-search" title={searchTitle(o)}>Sized by the search</span> : null}
          {sameAs.has(o.id) ? <span className="badge badge-arch" title="Every figure equals a better-ranked option's: the choices that differ change no number">Same results as #{sameAs.get(o.id).rank}</span> : null}
          {domText ? <span className="badge badge-dom" title={domText}>{domText}</span> : null}
        </div>
        {realism && o.sizing.energise && o.sizing.energise.shifted ? <LateBlock o={o} start={start} allowance={t.allowance} beyondText={t.beyondText} /> : null}
      </td>
      <td className="num strong">{o.score.toFixed(1)}</td>
      <td className="num axis-cell">{axisBars(o, t.AX)}</td>
      <td className="num">{sig(o.eco.lcoe * displayCurrency().rate)}</td>
      <td className="num">{money(o.eco.capex, 2)}</td>
      {carbonCell(o, t)}
      <td className="num">{pct(o.carbon.cfePct)}</td>
      <td>{monthLabel(start, o.ttp.firstPowerM)}</td>
      <td>{lastFullText(o, start)}</td>
      <td><AdequacyBadge a={o.adequacy} />{o.adequacy && !o.adequacy.adequate ? <div className="sub">{adequacyReasons(o.adequacy)}</div> : null}</td>
      {unmetCell(o)}
      {siteBeta ? landCell(o) : null}
      {siteBeta ? fitCell(o) : null}
      <td><ResBadge s={o.resilience.status} /></td>
      <td className="num"><span className="flag-counts" title={`${c.major} major, ${c.minor} minor, ${c.info} info`}>{c.major ? <span className="fc fc-major">{c.major}</span> : null}{c.minor ? <span className="fc fc-minor">{c.minor}</span> : null}<span className="fc fc-info">{c.info}</span></span></td>
    </tr>
  );
}

const toggleIn = (arr, x) => (arr.includes(x) ? arr.filter((y) => y !== x) : [...arr, x]);

// The "Filters" panel. change(patch) sets fields of the view and goes back to the first page.
function ViewFilters({ view, change, siteBeta }) {
  const flagChoices = flagFilters(siteBeta);
  const hideByDefault = defaultView().hideDominated;
  return (
    <div className="filters" role="group" aria-label="View filters (never change score or rank)">
      <span className="filters-label">View filters</span>
      {RES_STATUSES.map((s) => (
        <button key={s} type="button" className={`chip ${view.resilience.includes(s) ? 'on' : ''}`} aria-pressed={view.resilience.includes(s)}
          onClick={() => change({ resilience: toggleIn(view.resilience, s) })}>{s}</button>
      ))}
      {siteBeta ? <>
        <span className="filters-sep" aria-hidden="true">·</span>
        {FIT_STATUSES.map((s) => (
          <button key={s} type="button" className={`chip ${(view.siteFit || []).includes(s) ? 'on' : ''}`} aria-pressed={(view.siteFit || []).includes(s)}
            onClick={() => change({ siteFit: toggleIn(view.siteFit || [], s) })}>{s}</button>
        ))}
        <LandTakeFilter value={view.landTakeCeilingHa ?? null} onCommit={(v) => change({ landTakeCeilingHa: v })} />
      </> : null}
      <label className="inline-select">
        <span>Show only</span>
        <select value="" onChange={(e) => { if (e.target.value) { change({ flagIds: toggleIn(view.flagIds, e.target.value) }); } }}>
          <option value="">options with flag…</option>
          {flagChoices.map(([id, l]) => <option key={id} value={id}>{view.flagIds.includes(id) ? '✓ ' : ''}{l}</option>)}
        </select>
      </label>
      <label className="inline-select">
        <span>Hide</span>
        <select value="" onChange={(e) => { if (e.target.value) { change({ hideFlagIds: toggleIn(view.hideFlagIds, e.target.value) }); } }}>
          <option value="">options with flag…</option>
          {flagChoices.map(([id, l]) => <option key={id} value={id}>{view.hideFlagIds.includes(id) ? '✓ ' : ''}{l}</option>)}
        </select>
      </label>
      <CapexFilter value={view.capexCeiling} onCommit={(v) => change({ capexCeiling: v })} />
      <label className="inline-select">
        <span>Dominance</span>
        <select value={view.dominated} onChange={(e) => change({ dominated: e.target.value })}>
          <option value="all">All options</option>
          <option value="non">Non-dominated only</option>
          <option value="only">Dominated only</option>
        </select>
      </label>
      <button type="button" className={`chip ${view.archetypesOnly ? 'on' : ''}`} aria-pressed={view.archetypesOnly} onClick={() => change({ archetypesOnly: !view.archetypesOnly })}>Archetypes only</button>
      <label className="inline-check">
        <input type="checkbox" checked={view.hideDominated} onChange={(e) => change({ hideDominated: e.target.checked })}
          aria-describedby={view.hideDominated === hideByDefault ? 'ranked-hd-basis' : undefined} />
        <span>Hide dominated options</span>
        {view.hideDominated === hideByDefault ? <UnverifiedTag path="settings.hideDominated" compact descId="ranked-hd-basis" /> : null}
      </label>
    </div>
  );
}

export default function RankedList({ run, view, setView, start, onShowSite, onShowDispatch = null, siteBeta = false, onCompare = null, compareIds = [], summary = null, openRequest = null, tableMode = null, onTableMode = null }) {
  const [page, setPage] = useState(0);
  const [openId, setOpenId] = useState(null);
  // Realism rebuild (OPEN-QUESTIONS 251): "One row per strategy" keeps the best-ranked option of each permanent supply
  // (the strategy of the cards); a view filter like the others, it never changes a score or a rank.
  const [oneRow, setOneRow] = useState(false);
  const [openStrategies, setOpenStrategies] = useState(() => new Set());
  // Compact or Full rows (work package 38): App.jsx holds the choice (package 40 puts it in the settings panel).
  const [modeLocal, setModeLocal] = useState('compact');
  const mode = tableMode || modeLocal;
  const setMode = onTableMode || setModeLocal;
  const compact = mode !== 'full';
  const [colPick, setColPickState] = useState(savedColPick);
  const setColPick = (x) => { savedColPick = x; setColPickState(x); };
  // Below 1,360 px wide the axis bars start in the Columns menu (the inputs column narrows too: styles.css).
  const narrowCols = useMediaQuery('(max-width: 1359px)');
  const { list: fullList, hiddenDominated, mergedSame = 0 } = useMemo(() => applyView(run.options, view), [run, view]);
  const showPartial = view.showPartial === true;
  // The options the list starts from: those that power the whole campus, unless the tick box is on or none does.
  const delivery = useMemo(() => campusDelivery(run), [run]);
  const pool = useMemo(() => (!delivery || delivery.noneFull || showPartial || !('partial' in applyView([], view)) ? run.options : run.options.filter((o) => powersAll(o) || o.pinned || o.custom)), [run, delivery, showPartial]); // eslint-disable-line react-hooks/exhaustive-deps
  const partialOut = run.options.length - pool.length;
  const list = useMemo(() => {
    if (!oneRow) return fullList;
    const best = new Map();
    for (const o of fullList) { const k = strategyKey(o); const b = best.get(k); if (!b || o.rank < b.rank) best.set(k, o); }
    const keep = new Set([...best.values()].map((o) => o.id));
    // An open strategy shows its other options under its best one (work package 50: the list grouped by strategy).
    if (!openStrategies.size) return fullList.filter((o) => keep.has(o.id));
    const rest = new Map();
    for (const o of fullList) if (!keep.has(o.id)) { const k = strategyKey(o); if (openStrategies.has(k)) { if (!rest.has(k)) rest.set(k, []); rest.get(k).push(o); } }
    return fullList.filter((o) => keep.has(o.id)).flatMap((o) => [o, ...(rest.get(strategyKey(o)) || [])]);
  }, [fullList, oneRow, openStrategies]);
  // How many options each strategy holds in this view, for the "One per strategy" rows; and how many share a row's figures.
  const perStrategy = useMemo(() => { const m = new Map(); if (oneRow) for (const o of fullList) { const k = strategyKey(o); m.set(k, (m.get(k) || 0) + 1); } return m; }, [fullList, oneRow]);
  const sameCount = useMemo(() => { const m = new Map(); if (mergedSame) for (const o of pool) if (o.sameAs) m.set(o.sameAs, (m.get(o.sameAs) || 0) + 1); return m; }, [pool, mergedSame]);
  const dominatedCount = useMemo(() => pool.filter((o) => o.dominatedBy).length, [pool]);
  const strategyCount = useMemo(() => new Set(pool.map((o) => strategyKey(o))).size, [pool]);
  // The verdict panel's "Option detail" (work package 37): open the leader's detail (package 38: in the detail panel,
  // which takes the focus and gives it back to the verdict's button when it closes).
  useEffect(() => {
    if (!openRequest) return;
    const i = list.findIndex((x) => x.id === openRequest.id);
    if (i >= 0) setPage(Math.floor(i / PAGE));
    setOpenId(openRequest.id);
  }, [openRequest]); // eslint-disable-line react-hooks/exhaustive-deps
  const PAGE = tablePageSize();
  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  const p = Math.min(page, pages - 1);
  const rows = list.slice(p * PAGE, p * PAGE + PAGE);
  const realism = isRealismRun(run);
  const AX = axisLabels(realism);
  const allow = allowanceOf(run), allowance = allow, beyondText = beyondWords(run), stop = Number.isFinite(longStopOf(run.inputs));
  const nameById = useMemo(() => new Map(run.options.map((o) => [o.id, o])), [run]);
  const sameAs = useMemo(() => identicalResults(run.options), [run]); // KNOWN-ISSUES item 5
  const adequateCount = useMemo(() => run.options.filter((o) => !o.adequacy || o.adequacy.adequate).length, [run]);
  // In rank order, a divider row marks where the options that do not serve every hour begin.
  const rankOrder = view.sortKey === 'rank' && view.sortDir === 1;
  const firstShortIdx = rankOrder ? list.findIndex((o) => o.adequacy && !o.adequacy.adequate) : -1;

  // Compact columns: rank, option and score always; the rest as the Columns menu has them.
  const OPT_COLS = [
    ['axes', `Axis bars (${AX.cost.toLowerCase()}, carbon, ${AX.ttp.toLowerCase()}, ${AX.deliverability.toLowerCase()})`],
    ['lcoe', `LCOE ${cur().trim()}/MWh`], ['capex', 'Capex'], ['carbon', 'Carbon'], ['cfe', 'CFE'],
    ['dates', 'First power → last building at full load'], ['unmet', 'Unmet MWh'], ['status', realism ? 'Status marks (power, resilience, tier, plan)' : 'Status marks (power, resilience)'],
    ...(siteBeta ? [['landTake', 'Land take ha'], ['siteFit', 'Site fit']] : []), ['flags', 'Flags'],
  ];
  const colOn = (id) => (id in colPick ? colPick[id] : COMPACT_DEFAULT.includes(id) && !(narrowCols && id === 'axes'));
  const shownCols = OPT_COLS.map(([id]) => id).filter(colOn);
  const cols = compact ? 3 + shownCols.length : siteBeta ? 16 : 14;

  const planOf = useMemo(() => new Map(rows.map((o) => [o.id, realism ? planFacts(o, start, allow, beyondText) : null])), [rows, realism, start, allow, beyondText]);
  const pageFacts = useMemo(() => (compact && realism ? factsOfPage(rows.map((o) => planOf.get(o.id))) : null), [compact, realism, rows, planOf]);

  const sortBy = (k) => setView({ ...view, sortKey: k, sortDir: view.sortKey === k ? -view.sortDir : 1 });
  const th = (k, label, cls = '') => (
    <th scope="col" className={cls} aria-sort={view.sortKey === k ? (view.sortDir === 1 ? 'ascending' : 'descending') : 'none'}>
      <button type="button" className="sort-btn" onClick={() => sortBy(k)}>{label}{view.sortKey === k ? (view.sortDir === 1 ? ' ▲' : ' ▼') : ''}</button>
    </th>
  );
  const which = oneRow ? 'one' : view.dominated === 'non' ? 'non' : view.dominated === 'all' ? 'all' : null;
  const setWhich = (w) => { setPage(0); setOpenStrategies(new Set()); setOneRow(w === 'one'); setView({ ...view, dominated: w === 'non' ? 'non' : 'all' }); };
  // The Filters menu counts what it holds (the search box and the switch beside it show their own state).
  const nFilters = new Set(activeFilterChips(view).filter((c) => c.kind !== 'search' && !(c.kind === 'dominated' && view.dominated === 'non')).map((c) => c.kind)).size + (view.hideDominated ? 1 : 0);
  const toPlanCheck = () => {
    const el = document.querySelector('.plan-check');
    if (!el) return;
    el.scrollIntoView({ block: 'start' });
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  };
  const fmt = (n) => n.toLocaleString('en-GB');
  const from = list.length ? p * PAGE + 1 : 0, to = p * PAGE + rows.length;

  const dividers = (o, i) => <>
    {realism && rankOrder && o.rankNote && (p * PAGE + i === 0 || list[p * PAGE + i - 1].groupRank !== o.groupRank) ? (
      <tr className="adequacy-divider group-divider"><th scope="rowgroup" colSpan={cols}><span className="adequacy-divider-text">Ranked below the options above: {o.rankNote}.</span></th></tr>
    ) : null}
    {!realism && p * PAGE + i === firstShortIdx ? (
      <tr className="adequacy-divider"><th scope="rowgroup" colSpan={cols}><span className="adequacy-divider-text">Not adequate: these options do not serve their load in every hour, or their firm supply falls short of the design load in some months. They rank below every adequate option.</span></th></tr>
    ) : null}
  </>;
  // The option detail (work package 38, item 6): a panel over the results column, whichever card, row or button opened it.
  const openOpt = openId ? nameById.get(openId) : null;
  const detailPanel = openOpt ? (
    <DetailPanel key={openOpt.id} label={`Option detail: #${openOpt.rank} ${openOpt.name}`} onClose={() => setOpenId(null)}
      fallbackFocus={() => document.querySelector(`[data-row-id="${openOpt.id}"] .row-btn`)}>
      <OptionDetail o={openOpt} run={run} start={start} dominator={openOpt.dominatedBy ? nameById.get(openOpt.dominatedBy) : null} onClose={() => setOpenId(null)} onShowSite={siteBeta ? onShowSite : null} onShowDispatch={onShowDispatch} siteBeta={siteBeta} onCompare={onCompare} inCompare={compareIds.includes(openOpt.id)} />
    </DetailPanel>
  ) : null;
  const HEAD = {
    axes: () => <th scope="col" className="rl-axes-h" title={`The four axis scores: ${AX.cost.toLowerCase()}, carbon, ${AX.ttp.toLowerCase()}, ${AX.deliverability.toLowerCase()}`}>{AX.cost} · Carbon<br />{AX.ttpShort} · {AX.delivShort}</th>,
    lcoe: () => th('lcoe', `LCOE ${cur().trim()}/MWh`, 'num'),
    capex: () => th('capex', 'Capex', 'num'),
    carbon: () => th('carbon', 'Carbon', 'num'),
    cfe: () => th('cfe', 'CFE', 'num'),
    dates: () => <th scope="col">First power → last building at full load</th>,
    unmet: () => th('unmet', 'Unmet MWh', 'num'),
    status: () => <th scope="col">{realism ? 'Power · resilience · tier · plan' : 'Power · resilience'}</th>,
    landTake: () => th('landTake', 'Land take ha', 'num'),
    siteFit: () => th('siteFit', 'Site fit'),
    flags: () => th('flags', 'Flags', 'num'),
  };

  const leads = useMemo(() => { const m = new Map(); if (oneRow) for (const o of fullList) { const k = strategyKey(o), b = m.get(k); if (!b || o.rank < b.rank) m.set(k, o); } return new Set([...m.values()].map((o) => o.id)); }, [fullList, oneRow]);
  const rowContext = { leads, perStrategy, openStrategies, sameCount, onStrategy: (k) => setOpenStrategies((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; }), start, realism, AX, allowance, beyondText, siteBeta, carbonMetric: run.inputs.settings.carbonMetric, planOf, pageFacts, nameById, sameAs, shownCols, openId, onOpen: setOpenId };

  return (
    <div className="ranked">
      {summary}
      {realism ? <PlanCheck run={run} /> : null}
      <div className="campus-row">
        <CampusNote run={run} onDetail={setOpenId} />
        <CampusTick run={run} view={view} setView={setView} onChange={() => setPage(0)} />
      </div>
      <TopFive run={run} siteBeta={siteBeta} showPartial={showPartial} onOpen={(id) => { const i = list.findIndex((x) => x.id === id); if (i >= 0) setPage(Math.floor(i / PAGE)); setOpenId(id); }} onCompare={onCompare} compareIds={compareIds} />
      <section className="rl" aria-labelledby="rl-h">
        <div className="rl-head">
          <h2 id="rl-h" className="rl-title">All options</h2>
          <span className="rl-sub">{fmt(run.options.length)} screened{partialOut ? ` · ${fmt(partialOut)} left out: they do not power the whole campus` : ''} · {fmt(dominatedCount)} dominated · {realism ? 'ranked by group, then score' : 'adequate options first, then score'}</span>
          <span className="rl-rows">Rows {fmt(from)} to {fmt(to)} of {fmt(list.length)}{list.length < run.options.length ? ' shown' : ''}</span>
        </div>
        <div className="rl-tools">
          <label className="inline-search">
            <span className="sr-only">Search option names</span>
            <input type="search" placeholder="Search names" value={view.search} onChange={(e) => { setPage(0); setView({ ...view, search: e.target.value }); }} />
          </label>
          <div className="seg rl-which" role="group" aria-label="Which options to list">
            <button type="button" aria-pressed={which === 'all'} onClick={() => setWhich('all')}>All {fmt(pool.length)}</button>
            <button type="button" aria-pressed={which === 'non'} onClick={() => setWhich('non')}>Not dominated {fmt(pool.length - dominatedCount)}</button>
            {realism ? <button type="button" aria-pressed={which === 'one'} onClick={() => setWhich('one')}>One per strategy {fmt(strategyCount)}</button> : null}
          </div>
          <DropPanel className="rl-filters" label={<>Filters{nFilters ? <span className="rl-count"> · {nFilters} on</span> : null}</>}>
            <ViewFilters view={view} change={(patch) => { setPage(0); setView({ ...view, ...patch }); }} siteBeta={siteBeta} />
            <p className="small rl-pop-note">Filters change only what is shown, never a score or a rank. Each filter that is on shows as a chip under these tools, with its own remove button.</p>
          </DropPanel>
          {compact ? (
            <DropPanel className="rl-columns" label="Columns">
              <fieldset className="rl-colset">
                <legend>Columns of the compact rows</legend>
                {OPT_COLS.map(([id, l]) => (
                  <label key={id} className="inline-check"><input type="checkbox" checked={colOn(id)} onChange={() => setColPick({ ...colPick, [id]: !colOn(id) })} /><span>{l}</span></label>
                ))}
              </fieldset>
              <p className="small rl-pop-note">Rank, option and score are always shown. {narrowCols && !('axes' in colPick) ? 'On a screen narrower than 1,360 px the axis bars start here, unticked: tick them to show them. ' : ''}"Full" shows every column, as the table was before.</p>
            </DropPanel>
          ) : null}
          <div className="seg rl-mode" role="group" aria-label="Rows: compact or full">
            <button type="button" aria-pressed={compact} onClick={() => setMode('compact')}>Compact</button>
            <button type="button" aria-pressed={!compact} onClick={() => setMode('full')}>Full</button>
          </div>
        </div>
        <FilterChips view={view} setView={setView} hiddenDominated={hiddenDominated} onChange={() => setPage(0)} clearAll />
        {mergedSame ? <p className="small rl-merged">{fmt(mergedSame)} option{mergedSame === 1 ? '' : 's'} with exactly the same results as a better-ranked one {mergedSame === 1 ? 'shares its row' : 'share their rows'}. <button type="button" className="link-btn" onClick={() => { setPage(0); setView({ ...view, mergeSame: false }); }}>Show each on its own row</button></p>
          : view.mergeSame === false ? <p className="small rl-merged">Options with exactly the same results each have a row. <button type="button" className="link-btn" onClick={() => { setPage(0); setView({ ...view, mergeSame: true }); }}>One row for each result</button></p> : null}
        <details className="rl-how">
          <summary>How the list is ranked</summary>
          <p className="note">Showing {list.length.toLocaleString('en-GB')} of {run.options.length.toLocaleString('en-GB')} screened options ({dominatedCount.toLocaleString('en-GB')} dominated, all shown unless hidden). Scores are relative to the scoring set (all screened options); filters change only what is shown.</p>
          {realism
            ? <p className="note">Ranked first: options that serve their load in every hour, {RANK_ORDER_REST}{stop ? `, and start every building within the tenant's long-stop (${allowance} months)` : ''}; within each group the order is by weighted score, on scales taken over the {(run.scoring.scaleScope || 0).toLocaleString('en-GB')} options of the leading group. Options that rank below stay in the list and say why. Below the leading group an axis can fall off its scale: the score shown holds each axis to 0–100, while the order uses the score before it is held, so a shown score can rise a little down the list.</p>
            : <p className="note">Power adequacy first: {adequateCount.toLocaleString('en-GB')} of {run.options.length.toLocaleString('en-GB')} options serve their load in every hour and rank above the {(run.options.length - adequateCount).toLocaleString('en-GB')} that do not. Within each group the order is by weighted score. Options that are not adequate stay in the list.</p>}
        </details>
        {pageFacts ? (
          <p className={`rl-allrows rl-allrows-${pageFacts.plan ? pageFacts.plan.cls : 'ok'}`}>
            <strong className="rl-allrows-h">{pageFacts.plan ? <Mk c={pageFacts.plan.mark} /> : null}Every option on this page:</strong>{' '}
            {pageFacts.plan ? <>{pageFacts.plan.line} </> : null}
            {pageFacts.it ? <>Each {pageFacts.it.startsWith('Powers ') ? pageFacts.it.replace(/^Powers /, 'powers ') : `powers ${pageFacts.it}`}. </> : null}
            <span className="rl-allrows-why">Said once here; each row keeps a mark with its own words on hover.</span>{' '}
            <button type="button" className="link-btn" onClick={toPlanCheck}>Plan check<span aria-hidden="true"> ▸</span></button>
          </p>
        ) : null}

        <div className="table-wrap" role="region" aria-label="Ranked options" tabIndex={0}>
          <table className={`rank-table${compact ? ' rank-compact' : ''}`}>
            <thead>
              {compact ? (
                <tr>
                  {th('rank', 'Rank', 'num')}
                  {th('name', 'Strategy · variant')}
                  {th('score', 'Score', 'num')}
                  {shownCols.map((id) => <React.Fragment key={id}>{HEAD[id]()}</React.Fragment>)}
                </tr>
              ) : (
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
                  <th scope="col">Last building at full load</th>
                  <th scope="col">Adequacy</th>
                  {th('unmet', 'Unmet MWh', 'num')}
                  {siteBeta ? th('landTake', 'Land take ha', 'num') : null}
                  {siteBeta ? th('siteFit', 'Site fit') : null}
                  <th scope="col">Resilience</th>
                  {th('flags', 'Flags', 'num')}
                </tr>
              )}
            </thead>
            <tbody>
              {rows.map((o, i) => (
                <React.Fragment key={o.id}>
                  {dividers(o, i)}
                  {compact ? <CompactRow o={o} t={rowContext} /> : <FullRow o={o} t={rowContext} />}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
        {compact ? (
          <p className="note rl-key">
            Key: power and resilience <span aria-hidden="true">✓</span> meets, <span aria-hidden="true">▲</span> meets with flags, <span aria-hidden="true">✕</span> does not meet
            {realism ? <>; the tier A, B or C, whose letter is its mark (A likely, B·2: buildable with 2 conditions, C unlikely); plan <span aria-hidden="true">▲</span> 9 mo: late by up to 9 months, inside {stop ? "the tenant's long-stop" : `${allow} months`} (<span aria-hidden="true">✕</span> beyond it); <span aria-hidden="true">✕</span> 3 of 4: 3 of the 4 buildings powered</> : null}
            ; flags <span aria-hidden="true">✕</span> major, <span aria-hidden="true">▲</span> minor, <span aria-hidden="true">i</span> information. Hover over a mark for its words{realism ? '; a late building is named under the option unless the sentence above the table says it' : ''}; select a name for the option detail.
          </p>
        ) : null}
        <Pager label="Pages" page={p} pages={pages} pageSize={PAGE} setPage={setPage} />
      </section>
      {detailPanel}
    </div>
  );
}
