import React, { useMemo, useState } from 'react';
import { Mk } from './Realism.jsx';
import { rebuildOption } from '../engine/detail.js';
import { CHOICES, choiceLabel } from '../engine/defaults.js';
import { NA } from '../engine/generator.js';
import { sig, money, monthLabel, pct, perMWh, lastFullText } from '../format.js';
import OptionDetail from './OptionDetail.jsx';
import { isRealismOption, lateInfo, lateLine, TIER_SHORT } from '../engine/labels.js';
import { visibleFlags } from '../engine/view.js';

// Compare (BRIEF §12.7; work package 7): up to three options side by side, chosen from the cards, the options table or
// the trade-off chart; the headline figures, the choices on which they differ, and a deep-dive card each.
const ROWS = [
  ['Rank', (o) => `#${o.rank}`],
  ['Weighted score', (o) => o.score.toFixed(1)],
  ['Axis scores (cost · carbon · TTP · deliverability)', (o) => ['cost', 'carbon', 'ttp', 'deliverability'].map((k) => o.axisScores[k].toFixed(0)).join(' · ')],
  ['Power adequacy', (o) => (o.adequacy ? o.adequacy.status : '—')],
  ['LCOE', (o) => perMWh(o.eco.lcoe)],
  ['NPV of net cost', (o) => money(o.eco.npvCost, 3)],
  ['Capex', (o) => money(o.eco.capex, 3)],
  ['Carbon, location-based', (o) => `${sig(o.carbon.locationG)} g/kWh`],
  ['Carbon, market-based', (o) => `${sig(o.carbon.marketG)} g/kWh`],
  ['Hourly CFE', (o) => pct(o.carbon.cfePct)],
  ['First power · last building at full load', null],
  // Known issue 49 (OPEN-QUESTIONS 285): the supply month is a different month from the last building's.
  ['Supply ready for the full design load', (o, siteBeta, start) => monthLabel(start, o.ttp.fullLoadM)],
  ['Deliverability', (o) => sig(o.deliv.score, 2)],
  ['Resilience', (o) => o.resilience.status],
  ['Unmet load (dispatched years)', (o) => `${sig(o.unmet.mwh, 2)} MWh`],
  // The same flags as the options table and the detail: Site (Beta) flags only with the Site tab on (known issue 48).
  ['Flags (major · minor · info)', (o, siteBeta) => { const fl = visibleFlags(o, siteBeta); return ['major', 'minor', 'info'].map((s) => fl.filter((f) => f.severity === s && !f.assumed).length).join(' · '); }],
  ['Assumed defaults (key inputs not entered)', (o) => String(o.flags.filter((f) => f.assumed && f.path).length)],
];
// Realism rebuild (2026-11-11): the tier, the IT delivered and any late start, in words, at the head of the table.
const REALISM_ROWS = [
  ['Buildability tier', (o) => `${TIER_SHORT[o.deliv.tier]}${o.deliv.conditions.length ? `: ${o.deliv.conditions.length} condition${o.deliv.conditions.length === 1 ? '' : 's'}` : ''}${o.deliv.unlikely.length ? `: ${o.deliv.unlikely.map((u) => u.text.split(':')[0]).join('; ')}` : ''}`],
  ['IT delivered', (o) => { const en = o.sizing.energise; return `${sig(en.poweredIT, 3)} of ${sig(en.plannedIT, 3)} MW · ${en.powered} of ${en.buildings} buildings`; }],
  ['Against the plan', (o, start) => { const x = lateInfo(o, start); return x.onPlan ? 'Every building on its planned date' : [...x.late.map(lateLine), x.notBuilt ? `Building${x.notBuilt.to > x.notBuilt.from ? `s ${x.notBuilt.from} to ${x.notBuilt.to}` : ` ${x.notBuilt.from}`} not built: ${x.notBuilt.why}` : null].filter(Boolean).join('. '); }],
];

export default function CompareView({ run, ids, onRemove, onClear, start, siteBeta = false }) {
  const [openId, setOpenId] = useState(null);
  // Visual rework, work package 39: "Differences first" by default; "All rows" shows the table of before.
  const [view, setView] = useState('diff');
  // Work package 23: a compared option outside the best 2,000 is rebuilt with the run's own chain.
  const opts = useMemo(() => ids.map((id) => run.options.find((o) => o.id === id)).filter(Boolean).map((o) => (o.light ? rebuildOption(run, o) : o)), [ids, run]);
  if (!opts.length) {
    return (
      <section className="compare" aria-labelledby="cmp-h">
        <h2 id="cmp-h">Compare</h2>
        <p className="note">No options chosen. Tick "Compare" on a top-five card, or use "Add to compare" in an option's detail (options table or trade-off chart). Up to three options.</p>
      </section>
    );
  }
  const diff = CHOICES.filter((c) => new Set(opts.map((o) => o.v[c.id])).size > 1);
  const open = openId ? opts.find((o) => o.id === openId) : null;
  const realism = opts.every(isRealismOption);
  const differencesFirst = view === 'diff' && opts.length > 1;
  const head = (
    <thead>
      <tr><th scope="col">Figure</th>{opts.map((o) => (
        <th scope="col" key={o.id}>
          <button type="button" className="row-btn" onClick={() => setOpenId(openId === o.id ? null : o.id)} aria-expanded={openId === o.id}>#{o.rank} {o.name}</button>
          <div><button type="button" className="link-btn" onClick={() => onRemove(o.id)}>Remove</button></div>
        </th>
      ))}</tr>
    </thead>
  );
  return (
    <section className="compare" aria-labelledby="cmp-h">
      <div className="cmp-head">
        <div>
          <h2 id="cmp-h">Compare ({opts.length} of 3)</h2>
          {opts.length > 1 ? <p className="cmp-sub">{differencesFirst ? `Choices first. Rows that differ are in bold with the best value marked (lowest cost and carbon, highest score, earliest last building at full load: a marking only, the order does not change). Rows that are the same are grey, in one line.` : 'Every row, in the order of before.'}</p> : null}
        </div>
        <div className="cmp-tools">
          {opts.length > 1 ? (
            <div className="seg" role="group" aria-label="Rows shown">
              <button type="button" aria-pressed={view === 'diff'} onClick={() => setView('diff')}>Differences first</button>
              <button type="button" aria-pressed={view === 'all'} onClick={() => setView('all')}>All rows</button>
            </div>
          ) : null}
          <button type="button" className="chip-btn" onClick={onClear}>Clear</button>
        </div>
      </div>
      {differencesFirst ? (
        <div className="table-wrap" role="region" aria-label="Comparison" tabIndex={0}>
          <table className="mini compare-table cmp-diff">
            {head}
            <tbody>
              {groupsFor(opts, start, siteBeta, realism, diff).map((g) => (
                <React.Fragment key={g.title}>
                  <tr className="cmp-group"><th scope="colgroup" colSpan={opts.length + 1}>{g.title}</th></tr>
                  {g.rows.map((r) => {
                    const same = opts.length > 1 && new Set(r.texts).size === 1;
                    if (same) {
                      return (
                        <tr key={r.label} className="cmp-same" data-same="1">
                          <th scope="row">{r.label}</th>
                          <td colSpan={opts.length}><span className="cmp-same-k">same for {opts.length === 2 ? 'both' : 'all three'}:</span> <span className={r.cls ? r.cls(opts[0]) : undefined}>{r.texts[0]}</span></td>
                        </tr>
                      );
                    }
                    const best = bestIndexes(r);
                    return (
                      <tr key={r.label} className="cmp-differ" data-same="0">
                        <th scope="row">{r.label}</th>
                        {opts.map((o, k) => (
                          <td key={o.id} className={r.cls ? r.cls(o) : undefined}>
                            <strong>{r.texts[k]}</strong>
                            {best.includes(k) ? <span className="badge badge-ok cmp-best"><Mk c="✓" />best</span> : null}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <>
          <div className="table-wrap" role="region" aria-label="Comparison" tabIndex={0}>
            <table className="mini compare-table">
              {head}
              <tbody>
                {realism ? REALISM_ROWS.map(([label, f]) => (
                  <tr key={label}>
                    <th scope="row">{label}</th>
                    {opts.map((o) => <td key={o.id} className={label === 'Against the plan' && o.sizing.energise.shifted ? 'flag-text' : ''}>{f(o, start)}</td>)}
                  </tr>
                )) : null}
                {ROWS.map(([label, f]) => (
                  <tr key={label}>
                    <th scope="row">{realism ? label.replace('TTP · deliverability', 'delay · buildability').replace(/^Deliverability$/, 'Buildability score') : label}</th>
                    {opts.map((o) => <td key={o.id}>{f ? f(o, siteBeta, start) : `${monthLabel(start, o.ttp.firstPowerM)} · ${lastFullText(o, start)}`}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h3>Choices on which they differ</h3>
          {diff.length ? (
            <table className="mini compare-table">
              <tbody>{diff.map((c) => <tr key={c.id}><th scope="row">{c.id} {c.name}</th>{opts.map((o) => <td key={o.id}>{o.v[c.id] === NA ? 'n/a' : choiceLabel(c.id, o.v[c.id])}</td>)}</tr>)}</tbody>
            </table>
          ) : <p className="small">The options share every choice.</p>}
        </>
      )}
      <p className="small"><button type="button" className="link-btn" onClick={onClear}>Clear the comparison</button> · Select an option's name for its deep-dive card.</p>
      {open ? <OptionDetail o={open} run={run} start={start} onClose={() => setOpenId(null)} /> : null}
    </section>
  );
}

// Visual rework, work package 39 (item 10, shots/05-compare.png): "Differences first". The same figures as the table of
// before (ROWS and REALISM_ROWS), grouped: choices, result, cost, carbon, programme and risk. A row's texts decide
// whether it differs; "best" is a marking only and never changes an order.
const pick = (label) => (ROWS.find((r) => r[0] === label) || [])[1];
const pickR = (label) => (REALISM_ROWS.find((r) => r[0] === label) || [])[1];
function groupsFor(opts, start, siteBeta, realism, diff) {
  const row = (label, text, extra = {}) => ({ label, texts: opts.map(text), nums: extra.num ? opts.map(extra.num) : null, ...extra });
  const g = [];
  g.push({ title: 'What makes them different (choices)', rows: diff.length ? diff.map((c) => row(`${c.id} ${c.name}`, (o) => (o.v[c.id] === NA ? 'n/a' : choiceLabel(c.id, o.v[c.id])))) : [row('Choices', () => 'the options share every choice')] });
  g.push({ title: 'Result', rows: [
    row('Rank · weighted score', (o) => `#${o.rank} · ${o.score.toFixed(1)}`, { num: (o) => o.score, better: 'high' }),
    row(realism ? 'Axis scores (cost · carbon · delay · buildability)' : 'Axis scores (cost · carbon · TTP · deliverability)', pick('Axis scores (cost · carbon · TTP · deliverability)')),
    row('Power adequacy', pick('Power adequacy')),
    ...(realism ? [row('Buildability tier', (o) => pickR('Buildability tier')(o, start)), row('IT delivered', (o) => pickR('IT delivered')(o, start))] : []),
  ] });
  g.push({ title: 'Cost', rows: [
    row('LCOE', pick('LCOE'), { num: (o) => o.eco.lcoe, better: 'low' }),
    row('NPV of net cost', pick('NPV of net cost'), { num: (o) => o.eco.npvCost, better: 'low' }),
    row('Capex', pick('Capex'), { num: (o) => o.eco.capex, better: 'low' }),
  ] });
  g.push({ title: 'Carbon', rows: [
    row('Carbon, location-based', pick('Carbon, location-based'), { num: (o) => o.carbon.locationG, better: 'low' }),
    row('Carbon, market-based', pick('Carbon, market-based'), { num: (o) => o.carbon.marketG, better: 'low' }),
    row('Hourly CFE', pick('Hourly CFE')),
  ] });
  g.push({ title: 'Programme and risk', rows: [
    row('First power → last building at full load', (o) => `${monthLabel(start, o.ttp.firstPowerM)} → ${lastFullText(o, start)}`, { num: (o) => (o.ttp.lastFullM == null ? Infinity : o.ttp.lastFullM), better: 'low' }),
    row('Supply ready for the full design load', (o) => monthLabel(start, o.ttp.fullLoadM)),
    ...(realism ? [row('Against the plan', (o) => pickR('Against the plan')(o, start), { cls: (o) => (o.sizing.energise.shifted ? 'flag-text' : undefined) })] : []),
    row(realism ? 'Buildability score' : 'Deliverability', pick('Deliverability')),
    row('Resilience', pick('Resilience')),
    row('Unmet load (dispatched years)', pick('Unmet load (dispatched years)')),
    row('Flags (major · minor · info)', (o) => pick('Flags (major · minor · info)')(o, siteBeta)),
    row('Assumed defaults (key inputs not entered)', pick('Assumed defaults (key inputs not entered)')),
  ] });
  return g;
}
// The columns holding the best value: the best figure, and every column whose shown text equals the best one's.
function bestIndexes(r) {
  if (!r.nums) return [];
  const fin = r.nums.map((v, k) => [v, k]).filter(([v]) => Number.isFinite(v));
  if (!fin.length) return [];
  const [, kb] = fin.reduce((a, b) => ((r.better === 'high' ? b[0] > a[0] : b[0] < a[0]) ? b : a));
  return r.texts.map((t, k) => (t === r.texts[kb] ? k : -1)).filter((k) => k >= 0);
}
