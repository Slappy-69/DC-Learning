import React, { useMemo } from 'react';
import { prosCons } from '../engine/cards.js';
import { lateInfo, isRealismRun } from '../engine/labels.js';
import { isSiteFlag } from '../engine/view.js';
import { sig, money, perMWh, inDisplayCurrency, lastFullText } from '../format.js';
import { monthName } from './PhasingChart.jsx';
import { Mk, allowanceOf } from './Realism.jsx';
import { splitOptionName } from './optionParts.js';
import { hireOf, lcoeWithoutPpaLoss, nearLimitsOf } from '../engine/optionfacts.js';

// Verdict panel (visual rework, work package 37; accepted point 2; docs/visual-rework/shots/11-overall-results-screen.png):
// the leading strategy under the engineer's weights, its status as marks and words, four key figures, why it leads and
// what to watch, and links to the full summary, the option detail and the Sensitivity tab. Every figure is the leader's
// own, from the run's ledger; the panel ranks nothing, hides nothing and resizes nothing. It replaces the leader, plan
// and adequacy boxes of the eight-box header strip (the rest of the strip is in the header pill and Run details).

const MARK = { ok: '✓', warn: '▲', bad: '✕', arch: 'i' };
const LEVEL = { ok: 0, arch: 0, warn: 1, bad: 2 };

// Share of the run strictly better (lower) than x on a figure.
function betterShare(options, get, x) {
  let n = 0, k = 0;
  for (const o of options) { const v = get(o); if (Number.isFinite(v)) { n++; if (v < x - 1e-12) k++; } }
  return n ? k / n : 0;
}

function leaderChips(run, L, start, siteBeta = false) {
  const chips = [];
  const ad = L.adequacy;
  chips.push(ad ? (ad.adequate ? ['ok', 'Power adequate'] : ['bad', 'Not adequate']) : ['arch', 'Power adequacy not assessed']);
  const rs = L.resilience && L.resilience.status;
  if (rs) chips.push(rs === 'Meets' ? ['ok', 'Resilience requirement met'] : rs === 'Meets with flags' ? ['warn', 'Resilience requirement met, with flags'] : ['bad', `Resilience: ${rs.toLowerCase()}`]);
  const en = L.sizing && L.sizing.energise;
  if (isRealismRun(run) && en && L.deliv && L.deliv.tier) {
    chips.push(en.powered === en.buildings
      ? ['ok', `${sig(en.poweredIT, 3)} MW IT · ${en.powered} of ${en.buildings} building${en.buildings === 1 ? '' : 's'}`]
      : ['bad', `${sig(en.poweredIT, 3)} of ${sig(en.plannedIT, 3)} MW IT · ${en.powered} of ${en.buildings} buildings`]);
    const t = L.deliv.tier;
    const nC = t === 'B' ? L.deliv.conditions.length : t === 'C' ? L.deliv.unlikely.length : 0;
    chips.push(t === 'A' ? ['ok', 'Tier A · no conditions'] : t === 'B' ? ['warn', `Tier B · ${nC} condition${nC === 1 ? '' : 's'}`] : ['bad', `Tier C · unlikely${nC ? ` (${nC})` : ''}`]);
    const x = lateInfo(L, start);
    if (x && x.onPlan) chips.push(['ok', 'On plan']);
    else if (x) {
      const allow = allowanceOf(run);
      if (x.late.length) {
        const beyond = x.en.maxLate > allow;
        chips.push([beyond ? 'bad' : 'warn', `Late ${x.en.maxLate} month${x.en.maxLate === 1 ? '' : 's'}${beyond ? ' · beyond the latest acceptable start' : ''}`]);
      }
      if (x.notBuilt) chips.push(['bad', `Building${x.notBuilt.to > x.notBuilt.from ? `s ${x.notBuilt.from} to ${x.notBuilt.to}` : ` ${x.notBuilt.from}`} not built`]);
    }
  }
  if (siteBeta && L.siteFit) chips.push([L.siteFit.status === 'Fits' ? 'ok' : L.siteFit.status === 'Fits with flags' ? 'warn' : 'bad', `Site fit: ${L.siteFit.status}`]);
  return chips;
}

// compact (below 768 px): "Why it leads" and "Watch out" fold into one line that says how many major flags the leader
// has; one tap opens it; the line inviting a Monte Carlo run is left out until there is one (the
// Sensitivity link stays). Everything else is as on a wide screen (browser check B19 keeps the tabs within the first
// 1,000 px of a phone).
export default function Verdict({ run, leader: L, start, siteBeta = false, monteCarlo = null, settingsNotes = [], compact = false, onFullSummary, onDetail, onSensitivity }) {
  const second = useMemo(() => run.options.find((o) => o.rank === 2) || null, [run]);
  const pc = useMemo(() => prosCons(L, run.options, run.sortedFigures || new Map()), [L, run]);
  const within1 = useMemo(() => run.options.filter((o) => o.id !== L.id && (L.groupRank === undefined || o.groupRank === L.groupRank) && Math.abs(o.score - L.score) <= 1).length, [run, L]);
  const lcoeShare = useMemo(() => betterShare(run.options, (o) => o.eco.lcoe, L.eco.lcoe), [run, L]);
  const chips = leaderChips(run, L, start, siteBeta);
  const worst = Math.max(0, ...chips.map(([c]) => LEVEL[c]));
  const { strategy, variant } = splitOptionName(L);
  const T = L.ttp || {};
  const share = Math.round(lcoeShare * 100); // as the cards' pros and cons (engine/cards.js)
  const why = pc.pros.slice(0, 2).map((p) => p.text);
  if (second) {
    const d = L.score - second.score;
    why.push(d >= 0 ? `${d.toFixed(2)} points ahead of #2` : `ranks above #2 by its rank group (#2 scores ${(-d).toFixed(2)} points more)`);
  }
  const watch = pc.cons.slice(0, 2).map((c) => c.text);
  watch.push(`${within1.toLocaleString('en-GB')} other option${within1 === 1 ? '' : 's'} within 1 point of its score`);
  const majors = (L.flags || []).filter((f) => f.severity === 'major' && (siteBeta || !isSiteFlag(f)));
  if (majors.length) watch.push(`${majors.length} major flag${majors.length === 1 ? '' : 's'}: ${majors.slice(0, 2).map((f) => inDisplayCurrency(String(f.message).split(':')[0].split('.')[0])).join(' · ')}${majors.length > 2 ? ` · +${majors.length - 2} more` : ''}`);
  const hire = hireOf(L), exPpa = lcoeWithoutPpaLoss(L);
  for (const x of nearLimitsOf(L)) watch.push(`Close to a limit: ${x.text}`);
  const mcRow = monteCarlo && monteCarlo.rows ? monteCarlo.rows.find((r) => r.id === L.id) : null;
  const whyEl = (
    <div className="vd-why">
      <div><h3>Why it leads</h3><ul>{why.map((t) => <li key={t}><span aria-hidden="true">+ </span>{t}</li>)}</ul></div>
      <div><h3>Watch out</h3><ul>{watch.map((t) => <li key={t}><span aria-hidden="true">▲ </span>{t}</li>)}</ul></div>
    </div>
  );
  return (
    <section className={`card verdict${worst === 2 ? ' vd-problem' : worst === 1 ? ' vd-caution' : ''}`} aria-labelledby="verdict-h" data-leader={L.name} data-leader-id={L.id}>
      <div className="vd-top">
        <div>
          <p className="vd-kicker">Leading strategy under your weights</p>
          <h2 id="verdict-h" className="vd-name">#{L.rank} · {strategy}</h2>
          {variant ? <p className="vd-variant">{variant}</p> : null}
        </div>
        <div className="vd-score"><span className="vd-score-k">Score</span><span className="vd-score-v">{L.score.toFixed(1)}</span></div>
      </div>
      <p className="vd-chips">{chips.map(([c, t]) => <span key={t} className={`badge badge-${c}`}><Mk c={MARK[c]} />{t}</span>)}</p>
      <dl className="vd-figs">
        <div className="vd-fig"><dt>LCOE</dt><dd>{perMWh(L.eco.lcoe)}<span className="vd-fig-sub">{lcoeShare === 0 ? 'lowest in the run' : share <= 50 ? `best ${Math.max(1, share)} % of the options` : `${share} % of the options cost less`}{exPpa != null ? ` · ${perMWh(exPpa)} without the PPA loss` : ''}</span></dd></div>
        <div className="vd-fig"><dt>Capex</dt><dd>{money(L.eco.capex, 3)}<span className="vd-fig-sub">range {money(L.eco.capexLow, 2)}–{money(L.eco.capexHigh, 2)}{hire ? <> · <strong>plus {money(hire.total, 3)} of hire</strong>{hire.months ? ` over ${hire.months} months` : ''}</> : null}</span></dd></div>
        <div className="vd-fig"><dt>Carbon</dt><dd>{sig(L.carbon.locationG)} g/kWh<span className="vd-fig-sub">location · {sig(L.carbon.marketG)} market</span></dd></div>
        <div className="vd-fig"><dt>First power</dt><dd>{T.firstPowerM == null ? 'not reached' : monthName(start, T.firstPowerM)}<span className="vd-fig-sub">last building at full load {lastFullText(L, start, monthName)}</span></dd></div>
      </dl>
      {compact ? (
        <details className="vd-fold">
          <summary>Why it leads · Watch out{majors.length ? ` (${majors.length} major flag${majors.length === 1 ? '' : 's'})` : ''}</summary>
          {whyEl}
        </details>
      ) : whyEl}
      {settingsNotes.length ? <p className="vd-note"><strong>Ranking settings:</strong> {settingsNotes.join(' · ')}</p> : null}
      {mcRow ? <p className="vd-note">{`Leads in ${Math.round(mcRow.pRank1 * 100)} % of ${monteCarlo.samples.toLocaleString('en-GB')} Monte Carlo samples (top ${monteCarlo.rows.length}).`}</p>
        : compact ? null : <p className="vd-note">Rank probability: run the Monte Carlo (Sensitivity tab).</p>}
      <p className="vd-links">
        {onFullSummary ? <button type="button" className="link-btn" onClick={onFullSummary}>Full summary<span className="vd-arrow" aria-hidden="true"> ▸</span></button> : null}
        {onDetail ? <button type="button" className="link-btn" onClick={onDetail}>Option detail<span className="vd-arrow" aria-hidden="true"> ▸</span></button> : null}
        {onSensitivity ? <button type="button" className="link-btn" onClick={onSensitivity}>Sensitivity<span className="vd-arrow" aria-hidden="true"> ▸</span></button> : null}
      </p>
    </section>
  );
}
