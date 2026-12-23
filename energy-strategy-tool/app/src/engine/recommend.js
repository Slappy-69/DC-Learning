// Recommendations for the PDF report (work package 21; owner 2026-11-02, "Everything really": the report copies the
// layout of Claude's study report, recommendations included; OPEN-QUESTIONS 141–146).
//
// Written by fixed rules from the run's own figures, deterministic and offline (no language model). They name actions
// that follow from the figures: the leading option, a close runner-up, the bridging plant, the grid margin, the major
// flags, the defaults that matter most, the nearest tipping point, a more robust pick, measured weather and the tests
// not yet run. They cannot weigh what the tool does not know about the project; the report says so above the list.
// Pure: no browser APIs.

import { CHOICES, choiceLabel, TECH, getRegistry, LABEL, normalizeInputs } from './defaults.js';
import { NA, noDutyRole } from './generator.js';
import { sameFigures } from './cards.js';
import { nearestFlips } from './breakeven.js';
import { weatherSummary } from './weather.js';
import { flagHeadline } from '../report/plain.js';
import { sig, money, monthLabel, perMWh } from '../format.js';

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monthText = (start, m) => { const [y, k] = String(monthLabel(start, m)).split('-').map(Number); return y && k ? `${MON[k - 1]} ${y}` : String(monthLabel(start, m)); };
const lower = (s) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);

// A runner-up is "close" within this many score points (scores run 0–100) or this share of the leader's LCOE
// (judgement, OPEN-QUESTIONS 143).
export const CLOSE_POINTS = 3;
export const CLOSE_LCOE = 0.02;
// The grid margin is "thin" when the design load at full build takes this share of the grid import or more (judgement).
const THIN_MARGIN = 0.95;

const plural = (n, w, p = `${w}s`) => `${n.toLocaleString('en-GB')} ${n === 1 ? w : p}`;
const listText = (xs) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const techName = (t) => (TECH[t] ? TECH[t].name : t);
// Capex lines of an option whose item matches a pattern (summed over years, real terms).
export const capexOf = (o, re) => ((o.eco && o.eco.capexLines) || []).filter((c) => re.test(c.item)).reduce((t, c) => t + c.amount, 0);
// The largest yearly hire of rented plant in the option's ledger (real terms).
export const hirePerYear = (o) => Math.max(0, ...((o.eco && o.eco.ledger) || []).map((y) => y.rental || 0));
const GAS_TECH = new Set(['gasRecip', 'gasRecipHs', 'gasTurbine', 'gasTurbineCc', 'chp', 'fuelCell', 'rented', 'backupGas']);
// Peak gas the option's running plant can burn (MW thermal): each plant's MW × its fuel per MWh from the dispatch.
export function gasNeed(o) {
  const sz = o.sizing || {};
  const years = (o.dispatch && o.dispatch.years) || [];
  const out = [];
  for (const role of ['bridge', 'prime']) {
    const p = sz[role];
    if (!p || !(p.mw > 0) || !GAS_TECH.has(p.tech)) continue;
    let rate = 0;
    for (const y of years) for (const q of y.plants || []) if (q.role === role && q.tech === p.tech && q.mwh > 0) rate = Math.max(rate, q.fuelMWhTh / q.mwh);
    if (rate > 0) out.push({ role, tech: p.tech, mw: p.mw, mwth: p.mw * rate });
  }
  return out;
}

// The choices on which two options differ, as "C2 bridging technology: rented temporary generation against gas turbines".
function choiceDifferences(a, b) {
  return CHOICES.filter((c) => a.v[c.id] !== b.v[c.id] && a.v[c.id] !== undefined && b.v[c.id] !== undefined)
    .map((c) => ({ id: c.id, name: c.name, a: a.v[c.id] === NA ? 'n/a' : choiceLabel(c.id, a.v[c.id]), b: b.v[c.id] === NA ? 'n/a' : choiceLabel(c.id, b.v[c.id]) }));
}

// The first option after the leader whose figures differ from it (the breakeven table's #2 rule).
export function runnerUp(ranked) {
  const L = ranked[0];
  return ranked.slice(1).find((o) => !sameFigures(L, o)) || null;
}

// The months the leader's bridging plant is needed on the option's own dates: from its first building's start (or the
// first month the grid falls short of its buildings) until the grid carries the design load. hireFrom: the month hired or
// leased plant arrives. null when the option bridges nothing (study finding B-14: the text used the plan's dates).
export function bridgeDates(o) {
  const s = (o && o.sizing) || {}, br = s.bridge;
  if (!br || !(br.mw > 0) || !o.v || o.v.C1 !== 'bridge' || s.bridgeNoDuty || s.bridgeDropped) return null;
  // After a hire (a staged bridge) the plant is needed from the month it takes over.
  if (s.hire) return { from: s.hire.endMonth, until: Number.isFinite(s.T) && s.T > s.hire.endMonth ? s.T : null, hireFrom: null, afterHire: true };
  const po = (s.permitOutlook || []).find((p) => p.role === 'bridge' && p.neededMonth != null);
  const st = s.energise && s.energise.starts ? s.energise.starts.filter((m) => m != null) : [];
  const from = po ? po.neededMonth : st.length ? Math.min(...st) : null;
  if (from == null) return null;
  const until = Number.isFinite(s.T) && s.T > from ? s.T : null;
  return { from, until, hireFrom: TECH[br.tech] && TECH[br.tech].lease ? br.availMonth : null };
}

// "The hire is held at the 300 MW limit; building 3 waits for the grid." (buildability.js nearLimits); '' when it is not held.
function heldText(o) {
  const x = ((o.deliv && o.deliv.nearLimits) || []).find((q) => q.id === 'hire-held');
  return x ? ` ${x.text}.` : '';
}

// Gap facts used by the report and the rules: from the run's shortfall analysis (design load against grid import).
export function gapFacts(run) {
  const sf = run.shortfall && run.shortfall.byCooling && run.shortfall.byCooling[0];
  if (!sf) return null;
  return { temporary: sf.temporary, permanent: sf.permanent, designMW: sf.designMW, fullGridMW: sf.fullGridMW, peakPUE: sf.peakPUE, fullGridMonth: run.shortfall.fullGridMonth, gridMatched: sf.gridMatched };
}

// opts: { sensitivity (a tornado result), breakevens, monteCarlo } as handed to the report.
export function recommendations(run, opts = {}) {
  if (!run || !run.options || !run.options.length) return { items: [], note: '' };
  const I = normalizeInputs(run.inputs);
  const start = (run.meta && run.meta.analysisStart) || I.project.analysisStart;
  const country = (run.meta && run.meta.country) || run.country || (run.ctx && run.ctx.country) || null;
  const ranked = run.options.slice().sort((a, b) => a.rank - b.rank);
  const L = ranked[0];
  const items = [];
  const add = (id, text) => items.push({ id, text });
  const adequate = L.adequacy ? L.adequacy.adequate !== false : true;

  // 1. The leading option.
  if (adequate) {
    add('lead', `**Take #1 forward: ${L.name}.** It ranks first of the ${plural(run.options.length, 'option')} screened, meets the power need in every hour and supplies the campus at ${perMWh(L.eco.lcoe, 3)} with ${sig(L.carbon.locationG, 3)} gCO2e/kWh (location-based), for ${money(L.eco.capex, 3)} of capex.${L.resilience && L.resilience.status === 'Does not meet' ? ' It does not meet the resilience requirement: settle the backup before going further.' : ''}`);
  } else {
    const share = L.unmet && L.dispatch && L.dispatch.years && L.dispatch.years.length ? L.unmet.mwh / Math.max(1, L.dispatch.years.reduce((a, y) => a + (y.demandMWh || 0), 0)) : null;
    add('lead', `**Change the programme, the grid offer or the plant allowed: no option meets the power need in every hour.** The best, #1 ${L.name}, leaves ${sig((L.unmet && L.unmet.mwh) || 0, 3)} MWh unmet${share != null ? ` (${sig(share * 100, 2)} % of demand over the modelled years)` : ''}. Take no option forward until one is adequate.`);
  }

  // 2. A close runner-up.
  const R = runnerUp(ranked);
  if (R) {
    const dPts = L.score - R.score;
    const dL = Number.isFinite(L.eco.lcoe) && Number.isFinite(R.eco.lcoe) && L.eco.lcoe > 0 ? (R.eco.lcoe - L.eco.lcoe) / L.eco.lcoe : null;
    if (dPts <= CLOSE_POINTS || (dL != null && Math.abs(dL) <= CLOSE_LCOE)) {
      const diff = choiceDifferences(L, R).slice(0, 3).map((d) => `${lower(d.name)} (${lower(d.b)} against ${lower(d.a)})`);
      add('runner-up', `**Keep #${R.rank} open alongside it: ${R.name}.** It scores ${dPts < 0.995 ? `${dPts.toFixed(2)} points` : `${sig(dPts, 2)} points`} below the leader (out of 100)${dL != null ? ` and its LCOE is ${dL >= 0 ? `${sig(dL * 100, 2)} % higher` : `${sig(-dL * 100, 2)} % lower`}` : ''}, so a small change of input or weight can swap them.${diff.length ? ` It differs in ${listText(diff)}.` : ''}`);
    }
  }

  // 3. The bridging plant.
  const g = gapFacts(run);
  const br = L.sizing && L.sizing.bridge;
  const nd = L.sizing && L.sizing.bridgeNoDuty;
  if (nd && br && br.mw > 0) {
    // Known issue 50 (OPEN-QUESTIONS 286 (a)): bridging plant ready only after the gap bridges nothing; it is the plant
    // kept after the grid arrives, bought early. The recommendation says so and claims no bridging.
    const gapTxt = g && g.temporary && g.temporary.months > 0 ? ` (${plural(g.temporary.months, 'month')} from ${monthText(start, g.temporary.firstMonth)})` : '';
    add('bridge', `**Plan the ${lower(techName(br.tech))} as a ${noDutyRole(L.v)}, not as bridging plant.** ${sig(br.mw, 3)} MW${br.units ? ` (${br.units} × ${sig(br.unitMW, 3)} MW)` : ''} could be ready in ${monthText(start, nd.readyMonth)}, ${nd.why === 'noGap' ? `but the leader's buildings start later than planned, and on their dates there is no gap before the grid${gapTxt ? ` (the plan's gap: ${gapTxt.slice(2, -1)})` : ''}` : `after the gap before the grid${gapTxt}`}: it bridges none of it. ${noDutyRole(L.v) === 'backup plant' ? 'Every unit is needed as the campus backup, so it is kept.' : 'Every unit is needed after the grid arrives, so it is kept; ordering it now buys it earlier than the need.'}`);
  } else if (br && br.mw > 0 && g && g.temporary && g.temporary.months > 0) {
    const permit = br.permitRegimes && br.permitRegimes.length ? ` It needs ${br.permitRegimes.length === 1 ? 'a permit' : 'permits'} under ${listText(br.permitRegimes)}; the programme allows ${plural(br.permitM || 0, 'month')} for ${br.permitRegimes.length === 1 ? 'it' : 'them'}.` : '';
    const after = { remove: 'removed when the grid is ready', backup: 'kept as the campus backup', prime: 'kept running as prime power', split: 'kept for the permanent shortfall, the rest as backup', gridServices: 'kept for grid services' }[L.v.C3] || '';
    const hire = TECH[br.tech] && TECH[br.tech].rental ? hirePerYear(L) : 0;
    const bought = capexOf(L, /\((bridging|retained as backup)\)$/);
    const budget = hire > 0 ? ` Budget about ${money(hire, 2)} a year of hire while it runs, with fuel and carbon on top.` : bought > 0 ? ` Budget about ${money(bought, 2)} of capex for it, with fuel and carbon on top.` : '';
    // The option's own dates (B-14), with the plan's first month beside them when the two differ.
    const bd = bridgeDates(L), end = bd && bd.until != null ? bd.until : g.fullGridMonth;
    const from = bd ? bd.from : g.temporary.firstMonth;
    const neededText = `needed from ${monthText(start, from)}${bd && bd.afterHire ? ' (when the hired sets hand over)' : bd && bd.from > g.temporary.firstMonth ? ` (this option's first building; the plan's was ${monthText(start, g.temporary.firstMonth)})` : ''} ${end != null ? `for ${plural(end - from, 'month')} until the grid carries the design load (${monthText(start, end)})` : 'until the grid carries the design load'}${bd && bd.hireFrom != null && end != null && bd.hireFrom < from ? `, and hired from ${monthText(start, bd.hireFrom)}, ${plural(end - bd.hireFrom, 'month')} in all` : ''}`;
    add('bridge', `**Secure the bridging plant now.** ${sig(br.mw, 3)} MW of ${techName(br.tech).toLowerCase()}${br.units ? ` (${br.units} × ${sig(br.unitMW, 3)} MW)` : ''}, ${neededText}${after ? `, then ${after}` : ''}.${budget}${permit}`);
  }

  // 3b. A staged bridge (work package 50, decision 23): the hire comes first, the engines take over.
  const hireFirst = L.sizing && L.sizing.hire;
  if (hireFirst && !br) add('hire-first', `**Get a firm offer for the hire.** ${sig(hireFirst.mw, 3)} MW of rented gas sets (${hireFirst.units} × ${sig(hireFirst.unitMW, 3)} MW) from ${monthText(start, hireFirst.availMonth)} until the grid's full connection in ${monthText(start, hireFirst.endMonth)}. Budget about ${money(hirePerYear(L), 2)} in the dearest year of hire.${heldText(L)}`);
  else if (hireFirst) add('hire-first', `**Hire first, and order the engines at the same time.** ${sig(hireFirst.mw, 3)} MW of rented gas sets (${hireFirst.units} × ${sig(hireFirst.unitMW, 3)} MW) from ${monthText(start, hireFirst.availMonth)} until the campus's own ${lower(techName(br.tech))} are ready in ${monthText(start, hireFirst.endMonth)}. Budget about ${money(hirePerYear(L), 2)} in the dearest year of hire.${heldText(L)}`);

  // 4. The grid margin at full build.
  if (g && g.fullGridMW > 0) {
    const share = g.designMW / g.fullGridMW;
    if (g.permanent && g.permanent.months > 0) add('grid-margin', `**Ask the network operator for more import capacity, or plan the permanent shortfall.** At full build the design load is ${sig(g.designMW, 3)} MW (IT × maximum PUE ${sig(g.peakPUE, 3)}) against ${sig(g.fullGridMW, 3)} MW of grid import, so up to ${sig(g.permanent.peakMW, 3)} MW must come from on-site plant for the life of the campus.`);
    else if (share >= THIN_MARGIN) add('grid-margin', `**Check the grid margin with the network operator.** At full build the design load is ${sig(g.designMW, 3)} MW (IT × maximum PUE ${sig(g.peakPUE, 3)}) against ${sig(g.fullGridMW, 3)} MW of grid import: ${share >= 1 - 1e-9 ? 'no headroom' : `${sig((1 - share) * 100, 2)} % headroom`}. Ask about extra capacity, or plan load management or batteries for the hottest hours.`);
  }

  // 5. Major flags on the leader.
  const major = L.flags.filter((f) => f.severity === 'major' && !f.assumed && !f.siteFit);
  if (major.length) add('flags', `**Clear the major flags early.** ${major.slice(0, 3).map((f) => `${flagHeadline(f, start)}.`).join(' ')}${major.length > 3 ? ` And ${major.length - 3} more (Appendix F).` : ''}`);

  // 5b. Consents: each permit of the leader's plant, with the tool's allowance and when the plant is needed.
  const po = ((L.sizing && L.sizing.permitOutlook) || []).filter((p) => p.regimes && p.regimes.length);
  if (po.length) {
    const allowance = Number(I.requirements.permitAllowanceM) || 0;
    const late = po.filter((p) => p.readyMonth > p.neededMonth);
    // The months the programme gives each plant's consents (its own consent steps; else the general allowance).
    const consentOf = (p) => { const q = p.role === 'bridge' ? L.sizing.bridge : p.role === 'prime' ? L.sizing.prime : null; return q && q.consent && q.consent.months > 0 ? q.consent.months : allowance; };
    const ms = po.slice(0, 4).map((p) => ({ name: lower(p.name), m: consentOf(p) }));
    const allowText = ms.every((x) => x.m === ms[0].m) ? `${plural(ms[0].m, 'month')} for ${ms.length === 1 ? 'it' : 'each'}` : listText(ms.map((x) => `${plural(x.m, 'month')} for the ${x.name}`));
    add('permits', `**Start the consents now.** ${po.slice(0, 4).map((p) => `${cap(lower(p.name))} (${p.role === 'bridge' ? 'bridging' : p.role}): ${p.regimes.join(' and ')} permit, outlook ${p.outlook}; needed ${monthText(start, p.neededMonth)}, ready ${monthText(start, p.readyMonth)} on the tool's programme${p.readyMonth > p.neededMonth ? `, ${p.readyMonth - p.neededMonth} months late` : ''}.`).join(' ')} The programme allows ${allowText}; ask planning advisers whether that holds${late.length ? ', and close the late ones first' : ''}.`);
  }

  // 5c. The fuel store against the hazardous-substances threshold (COMAH in Great Britain, Seveso elsewhere).
  const sev = L.flags.find((f) => f.id === 'permit-seveso-fuel');
  const sx = sev && /([\d,.]+) t .*?(?:\u2265|>=)\s*([\d,.]+) t/.exec(sev.message);
  if (sx) {
    const t = Number(sx[1].replace(/,/g, '')), thr = Number(sx[2].replace(/,/g, '')), h = Number(I.requirements.autonomyH);
    const hBelow = t > 0 && h > 0 ? Math.floor((h * thr) / t) : null;
    add('fuel', `**Decide the standby fuel hours early.** ${h} h of fuel is about ${sig(t, 3)} t, above the ${sig(thr, 3)} t lower-tier hazardous-substances (${country === 'GB' ? 'COMAH' : 'Seveso'}) threshold, which brings a safety regime and a longer consent.${hBelow ? ` ${hBelow} h (about ${sig((t * hBelow) / h, 3)} t) stays below it.` : ''} Check what the customers' resilience requirements allow.`);
  }

  // 5d. The gas supply the leader's running plant needs.
  const gn = gasNeed(L);
  if (gn.length) {
    const tot = gn.reduce((a, x) => a + x.mwth, 0);
    const need = po.filter((p) => GAS_TECH.has(p.tech)).map((p) => p.neededMonth);
    const from = need.length ? Math.min(...need) : null;
    const gasAt = Number(I.utilities.gasDateMonths) || 0;
    const known = String(I.utilities.gasAvailable).toLowerCase();
    add('gas', `**Confirm the gas supply.** Up to about ${sig(tot, 3)} MW thermal (${gn.map((x) => `${x.role === 'bridge' ? 'bridging' : 'prime'} ${sig(x.mw, 3)} MW of ${lower(techName(x.tech))}`).join(', ')})${from != null ? ` from ${monthText(start, from)}` : ''}. ${known === 'yes' ? `Gas is entered as available${gasAt > 0 ? ` from ${monthText(start, gasAt)}` : ''}` : known === 'no' ? 'Gas is entered as not available, so this option cannot run as modelled' : 'Gas availability is not known'}; get the capacity and the date in writing from the gas network.`);
  }

  // 5e. The backup the leader keeps, with its capex.
  const bk = L.sizing && L.sizing.backup;
  if (bk && bk.mw > 0) {
    const bc = capexOf(L, /gensets \((N|2N)/) + capexOf(L, /^Bulk fuel storage$/);
    add('backup', `**Plan the permanent backup.** ${bk.units ? `${bk.units} × ${sig(bk.unitMW, 3)} MW ` : `${sig(bk.mw, 3)} MW of `}${lower(techName(bk.tech))}${bk.topology ? ` (${bk.topology})` : ''} with ${sig(bk.autonomyH || I.requirements.autonomyH, 3)} h of fuel${bc > 0 ? `, about ${money(bc, 2)} of capex with the fuel store` : ''}${L.v.C3 === 'backup' ? '; the bridging plant is kept as part of it' : ''}.`);
  }

  // 6. Defaults that matter: the leader's key inputs left at their default, those with the largest tornado swing first.
  const assumed = L.flags.filter((f) => f.assumed && f.path && f.id.startsWith('assumed:'));
  if (assumed.length) {
    const tor = opts.sensitivity && opts.sensitivity.optionId === L.id ? opts.sensitivity : null;
    const swing = new Map();
    if (tor) for (const r of tor.allRows || []) if (r.record) swing.set(r.record, Math.max(swing.get(r.record) || 0, r.swing || 0));
    const named = assumed.map((f, i) => ({ name: f.message.replace(/^Assumed /, '').split(':')[0], s: swing.get(f.path) || 0, i }))
      .sort((a, b) => b.s - a.s || a.i - b.i);
    const reg = Object.values(getRegistry());
    const unverified = reg.filter((r) => r.label === LABEL).length;
    add('defaults', `**Replace the defaults that matter with project figures.** The leader uses ${plural(assumed.length, 'key input')} left at the tool's default${tor ? ', those that move its score most first' : ''}: ${listText(named.slice(0, 6).map((x) => lower(x.name)))}${named.length > 6 ? `, and ${named.length - 6} more` : ''}. Behind them, ${unverified} of ${reg.length} default records are ${LABEL}.`);
  }

  // 7. The nearest tipping point (breakevens, when run on this leader).
  const be = opts.breakevens && opts.breakevens.leaderId === L.id ? opts.breakevens : null;
  if (be) {
    const nf = nearestFlips(be, 2);
    if (nf.length) add('tipping', `**Watch the nearest tipping points.** ${cap(nf.map((f) => f.text).join('; '))}. Firm up these inputs before the choice is fixed.`);
  }

  // 8. A more robust pick (Monte Carlo, when run on this leader).
  const mc = opts.monteCarlo && opts.monteCarlo.complete && opts.monteCarlo.leaderId === L.id ? opts.monteCarlo : null;
  if (mc) {
    const lr = mc.rows.find((r) => r.id === mc.leaderId), rb = mc.rows.find((r) => r.id === mc.robustPickId);
    if (rb && lr && rb.id !== lr.id) add('robust', `**Consider #${rb.rank} as the safer choice.** Across ${mc.samples.toLocaleString('en-GB')} samples of the uncertain inputs it stays within ${Math.round(mc.band * 100)} % of the best score in ${rb.nRobust}, against ${lr.nRobust} for #1.`);
  }

  // 9. Measured weather.
  const ws = weatherSummary(I);
  if (!ws) add('weather', `**Load measured weather for the site.** This run uses a made-up hourly year from the country profile; the hourly PUE, the design day and the solar output all follow it. An EPW file for the nearest station replaces it (inputs section 1).`);
  else if (I.weather.source === 'station') add('weather', `**Check the weather station.** The program chose ${ws.text.split(';')[0]}; replace it with an EPW file if a closer or more suitable record exists.`);

  // 10. Tests not run for this report.
  const notRun = [];
  if (!(opts.sensitivity && opts.sensitivity.optionId === L.id)) notRun.push('the sensitivity test (tornado) on #1');
  if (!be) notRun.push('the breakevens');
  if (!mc) notRun.push('the uncertainty test (Monte Carlo)');
  if (notRun.length) add('tests', `**Run ${listText(notRun)} before relying on the order.** ${notRun.length === 1 ? 'It was' : 'They were'} not run for this report (Sensitivity tab); make the report again afterwards to include ${notRun.length === 1 ? 'it' : 'them'}.`);

  return {
    items,
    note: "Written by fixed rules from this run's figures, not by an engineer's judgement: check each one against what the tool does not know about the project (the client's priorities, the site, the market and the permitting authority).",
  };
}
