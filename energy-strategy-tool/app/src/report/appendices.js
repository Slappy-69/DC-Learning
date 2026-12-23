// Appendices A to G of the PDF report: the full inputs, defaults, tables, flags and method behind the sections. Each
// function writes one appendix; R is what buildReport (report.js) works out once for every section.
// The Site tab (Beta) is left out here too. Pure: no browser APIs.

import { MUTED, FLAG, HEAD_FILL, MARK } from './pdf.js';
import { SECTIONS, choiceRows } from './inputs.js';
import { inputName, inputApplies } from './plain.js';
import { mwh, resText, adeqText, resCell, adeqCell } from './words.js';
import { energyBalance, rankingRuleText } from './facts.js';
import { drawScatter } from './figures.js';
import { CHOICES, choiceLabel, LABEL, LABEL_SOURCED, plantCandidates, PLANT_DEFAULTS } from '../engine/defaults.js';
import { PLANT_SOURCE, plantLeftOut } from '../engine/plants.js';
import { addMonths } from '../engine/dates.js';
import { NA } from '../engine/generator.js';
import { isRealismRun } from '../engine/labels.js';
import { noteText } from '../engine/flagnotes.js';
import { isSiteFlag } from '../engine/view.js';
import { hireOf, lcoeWithoutPpaLoss } from '../engine/optionfacts.js';
import { GUARDRAIL, sig, money, monthLabel, pct, perMWh, cur, displayCurrency, inDisplayCurrency, lastFullText } from '../format.js';

// "Default: indicative — unverified (judgement)" → "Default (judgement)"; sourced defaults say so.
const shortStatus = (st) => {
  const t = String(st || '');
  if (!t.startsWith('Default')) return t;
  if (t.includes(LABEL_SOURCED)) return 'Default (sourced, not independently checked)';
  const m = /\(([^()]*)\)\s*$/.exec(t);
  return m ? `Default (${m[1]})` : /program/.test(t) ? 'Default (chosen by the program)' : 'Default';
};
// The PDF leaves the Site (Beta) out, so its counts leave the Site flags out too, like the options table (known issue 48).
const flagCount = (o, s) => o.flags.filter((f) => f.severity === s && !f.assumed && !isSiteFlag(f)).length;

// Appendix A · Inputs
export function appendixInputs(R) {
  const { doc, H1, rows, I, run } = R;
  H1(9, true);
  const applies = rows.filter((r) => r.path === 'weather' || inputApplies(r.path, I));
  doc.para(`The ${applies.length} inputs that apply to this run, with their values and whether you entered them or the tool used its default (and the default's basis). Inputs that do not apply (for example the AI load settings with a daily load shape) and the program's own settings are left out; the study file (Save study) keeps every input. Site geometry belongs to the Site tab and is not listed.`, { size: 8.5 });
  const inputTable = (rs) => doc.table([{ label: 'Input', w: 1.5 }, { label: 'Value', w: 1.9 }, { label: 'Entered or default', w: 1.1 }], rs.map((r) => [inputName(r.path), r.value, shortStatus(r.status)]), { size: 7.2, headSize: 7.5, headFill: HEAD_FILL });
  for (const [, title] of SECTIONS) {
    const rs = applies.filter((r) => r.section === title);
    if (!rs.length) continue;
    doc.heading(title, 3);
    inputTable(rs);
  }
  doc.heading('Weather', 3);
  inputTable([rows.find((r) => r.path === 'weather')]);
  nearbyPlants(R);
  doc.heading('Technology choices generated', 3);
  doc.table([{ label: 'Choice', w: 1.5 }, { label: 'State', w: 0.6 }, { label: 'Values generated', w: 2.4 }], choiceRows(run.inputs), { size: 7, headSize: 7.5, headFill: HEAD_FILL });
}

// Existing gas plants near the site (work package 19): each with its values and where they came from.
function nearbyPlants(R) {
  const { doc, I } = R;
  const pc = plantCandidates(I).all.filter((p) => !p.manual);
  if (I.plants && I.plants.auto !== false) {
    doc.heading('Existing gas plants found near the site', 3);
    const B = { list: 'list', default: 'default', type: 'by type', entered: 'entered', none: 'not known' };
    doc.para(pc.length
      ? `Every gas plant of ${PLANT_DEFAULTS.minMW} MW or more within ${PLANT_DEFAULTS.radiusKm} km of the site, from the bundled list (${PLANT_SOURCE.credit}, ${PLANT_SOURCE.url}; built ${PLANT_SOURCE.builtAt}). Values in brackets say where each came from; check every one with the plant's owner.`
      : `No gas plant of ${PLANT_DEFAULTS.minMW} MW or more within ${PLANT_DEFAULTS.radiusKm} km of the site in the bundled list (${PLANT_SOURCE.credit}).`, { size: 8.5 });
    if (pc.length) doc.table([{ label: 'Plant', w: 1.3 }, { label: 'km', w: 0.35 }, { label: 'MW (units)', w: 0.9 }, { label: 'First year · closes', w: 1.1 }, { label: 'In the analysis', w: 1.6 }],
      pc.map((p) => [`${p.name}${p.mergedFrom.length ? ` (merged with ${p.mergedFrom.map((m) => m.name).join(', ')})` : ''}`, p.km.toFixed(1),
        `${Math.round(p.mw)} (${B[p.basis.mw]}); ${p.units} × ${Math.round(p.unitMW)} (${B[p.basis.units]})`,
        `${p.firstYear ?? '—'} (${B[p.basis.firstYear]}) · ${p.closeYear ?? '—'} (${p.basis.closeYear === 'default' ? `${PLANT_DEFAULTS.lifeYears} years` : B[p.basis.closeYear]})`,
        !p.include ? (p.dataCentre && !(I.plants.edits && I.plants.edits[p.id] && I.plants.edits[p.id].include === false) ? 'left out: probably a data centre\'s own plant' : plantLeftOut(p, I)) : [p.offersPower ? 'power, leased or bought' : null, p.offersTakeover ? `grid connection from ${addMonths(I.project.analysisStart, p.takeoverM)}` : null].filter(Boolean).join('; ') || 'nothing within the study']), { size: 7, headSize: 7.5, headFill: HEAD_FILL });
  }
}

// Appendix B · Defaults used
export function appendixDefaults(R) {
  const { doc, H1, lead, defs, allRecs, unverified, sourced } = R;
  H1(10, true);
  doc.para(`${defs.length} inputs use the tool's default; each is marked "Default" in Appendix A. The registry holds ${allRecs.length} records (inputs, technology, cost, carbon, spatial and run settings): ${unverified} are "${LABEL}" and ${sourced} are "${LABEL_SOURCED}" (researched, with source, year and link, not checked by an independent person). None is presented as verified. The full registry is in the user guide's appendix.`, { size: 8.5 });
  if (lead) {
    const ka = lead.flags.filter((f) => f.assumed && f.path && String(f.id).startsWith('assumed:'));
    doc.heading('Key inputs the leader takes from the defaults', 3);
    if (ka.length) doc.table([{ label: 'Key input', w: 1.4 }, { label: 'Value and basis', w: 3.4 }], ka.map((f) => { const m = /^Assumed (.+?): (.*)$/.exec(f.message) || [null, inputName(f.path), f.message]; return [m[1], inDisplayCurrency(m[2])]; }), { size: 7.3, headSize: 7.5, zebra: false, headFill: HEAD_FILL });
    else doc.para('None: every key input was entered.', { size: 8.5, color: MUTED });
  }
}

// Appendix C · Ranked list
export function appendixRankedList(R) {
  const { doc, H1, run, I, Wt, nAdeq, lead, start, tc5, tcAll, listed, partialOut } = R;
  H1(11, true);
  doc.para(`${run.options.length.toLocaleString('en-GB')} options were modelled hour by hour and ranked by the weighted score: cost ${sig(Wt.cost, 3)} %, carbon ${sig(Wt.carbon, 3)} %, time-to-power ${sig(Wt.ttp, 3)} %, deliverability ${sig(Wt.deliverability, 3)} % (cost measured as ${I.settings.costMetric === 'npv' ? 'NPV' : 'LCOE'}, carbon ${I.settings.carbonMetric}-based). Options that meet the power need in every hour (power adequacy) rank first: ${nAdeq.toLocaleString('en-GB')} of ${run.options.length.toLocaleString('en-GB')} are adequate.`, { size: 8.5 });
  if (lead) doc.para(`Leader: #${lead.rank} ${lead.name}, score ${sig(lead.score, 4)}, LCOE ${perMWh(lead.eco.lcoe, 3)}, ${sig(lead.carbon.locationG, 3)} gCO2e/kWh (location-based), supply ready for the full design load ${monthLabel(start, lead.ttp.fullLoadM)}, last building at full load ${lastFullText(lead, start)}.`, { size: 9, bold: true });
  doc.heading('Top five strategies', 3);
  doc.para(`The best-ranked option of each distinct strategy, skipping options with the same results as a better-ranked one. Pros and cons are judged ${tc5.comparison}.`, { size: 8, color: MUTED });
  for (const c of tc5.cards) {
    const o = c.o;
    doc.ensure(110);
    doc.para(`#${o.rank} ${o.name}${o.search ? ' (sized by the search)' : ''}`, { bold: true, size: 9.5, gap: 2 });
    doc.table([{ label: 'Score' }, { label: `LCOE ${cur().trim()}/MWh` }, { label: 'Capex' }, { label: 'Carbon g/kWh' }, { label: 'First power' }, { label: 'Last building at full load' }, { label: 'Resilience' }, { label: 'Adequacy' }],
      [[sig(o.score, 4), sig(o.eco.lcoe * displayCurrency().rate, 3), money(o.eco.capex, 3), sig(o.carbon.locationG, 3), monthLabel(start, o.ttp.firstPowerM), lastFullText(o, start), resCell(o), adeqCell(o)]], { size: 7.3, headSize: 7.3, zebra: false, headFill: HEAD_FILL });
    if (c.pros.length) doc.bullets(c.pros.map((p) => `Pro: ${p.text}`), { size: 8 });
    if (c.cons.length) doc.bullets(c.cons.map((p) => `Con: ${p.text}`), { size: 8 });
    { const h = hireOf(o), x = lcoeWithoutPpaLoss(o), t = [c.cheapest ? 'The cheapest strategy that could be built.' : null, h ? `Hire of plant ${money(h.total, 3)} over the period, in the running costs.` : null, x != null ? `LCOE without the loss on undelivered PPA energy ${perMWh(x, 3)}.` : null].filter(Boolean); if (t.length) doc.para(t.join(' '), { size: 8 }); }
    const major = c.majorFlags.filter((f) => !isSiteFlag(f));
    doc.para(major.length ? `Main flags: ${major.slice(0, 4).map((f) => inDisplayCurrency(f.message.split(':')[0].split('.')[0])).join(' · ')}${major.length > 4 ? ` · +${major.length - 4} more` : ''}` : 'No major flags.', { size: 8, color: major.length ? FLAG : MUTED, gap: 8 });
  }
  doc.heading('Ranked list (top 20)', 3);
  if (partialOut) doc.para(`${partialOut.toLocaleString('en-GB')} option${partialOut === 1 ? '' : 's'} that ${partialOut === 1 ? 'does' : 'do'} not power the whole campus ${partialOut === 1 ? 'is' : 'are'} left out of this list, as on the screens; tick "Also show options that do not power the whole campus" and make the report again to include ${partialOut === 1 ? 'it' : 'them'}.`, { size: 8, color: MUTED });
  doc.table([{ label: '#', w: 0.3, align: 'right' }, { label: 'Option', w: 3 }, { label: 'Score', w: 0.55, align: 'right' }, { label: `LCOE ${cur().trim()}/MWh`, w: 0.55, align: 'right' }, { label: 'Capex', w: 0.7, align: 'right' }, { label: 'g/kWh', w: 0.55, align: 'right' }, { label: 'Last building at full load', w: 0.75 }, { label: 'Adequate', w: 0.6 }],
    listed.slice(0, 20).map((o) => [String(o.rank), `${o.name}${o.search ? ' (sized by the search)' : ''}${tcAll.identical.has(o.id) ? ' (same results as a better-ranked option)' : ''}`, sig(o.score, 4), sig(o.eco.lcoe * displayCurrency().rate, 3), money(o.eco.capex, 3), sig(o.carbon.locationG, 3), lastFullText(o, start), o.adequacy && o.adequacy.status === 'Adequate' ? `${MARK.ok}yes` : `${MARK.bad}no`]), { size: 6.8, headSize: 7.3, headFill: HEAD_FILL });
  doc.ensure(330); // keep the heading, its line and the chart together
  doc.heading('Trade-offs: cost against carbon', 3);
  doc.para('Cost (LCOE, up) against carbon (location-based, across) for every option. Filled dots are adequate options, hollow dots are not; the top five are numbered by rank.', { size: 8.5 });
  drawScatter(doc, run, tc5);
}

// Appendix D · Compared options
export function appendixCompared(R) {
  const { doc, H1, compareIds, run, start } = R;
  H1(12, true);
  const cmp = compareIds.map((id) => run.options.find((o) => o.id === id)).filter(Boolean);
  if (!cmp.length) doc.para('No options were chosen for comparison when the report was made (tick "Compare" on a card or use "Add to compare").', { size: 9, color: MUTED });
  else {
    const figs = [
      ['Rank', (o) => `#${o.rank}`], ['Weighted score', (o) => sig(o.score, 4)], ['Power adequacy', adeqText],
      ['LCOE', (o) => perMWh(o.eco.lcoe)], ['NPV of net cost', (o) => money(o.eco.npvCost, 3)], ['Capex', (o) => money(o.eco.capex, 3)],
      ['Carbon, location-based', (o) => `${sig(o.carbon.locationG)} g/kWh`], ['Carbon, market-based', (o) => `${sig(o.carbon.marketG)} g/kWh`], ['Hourly CFE', (o) => pct(o.carbon.cfePct)],
      ['First power · last building at full load', (o) => `${monthLabel(start, o.ttp.firstPowerM)} · ${lastFullText(o, start)}`], ['Supply ready for the full design load', (o) => monthLabel(start, o.ttp.fullLoadM)], ['Deliverability', (o) => sig(o.deliv.score, 2)], ['Resilience', resText],
      ['Flags (major · minor · info)', (o) => `${flagCount(o, 'major')} · ${flagCount(o, 'minor')} · ${flagCount(o, 'info')}`],
    ];
    doc.table([{ label: 'Figure', w: 1.2 }, ...cmp.map((o) => ({ label: `#${o.rank} ${o.name}`, w: 1.4 }))], figs.map(([l, f]) => [l, ...cmp.map(f)]), { size: 7.3, headSize: 7.3, boldFirst: true, headFill: HEAD_FILL });
    const diff = CHOICES.filter((c) => new Set(cmp.map((o) => o.v[c.id])).size > 1);
    doc.heading('Choices on which they differ', 3);
    if (diff.length) doc.table([{ label: 'Choice', w: 1.2 }, ...cmp.map((o) => ({ label: `#${o.rank}`, w: 1.4 }))], diff.map((c) => [`${c.id} ${c.name}`, ...cmp.map((o) => (o.v[c.id] === NA ? 'n/a' : choiceLabel(c.id, o.v[c.id])))]), { size: 7.3, headSize: 7.3, headFill: HEAD_FILL });
    else doc.para('The options share every choice.', { size: 9 });
  }
}

// Appendix E · Energy balance
export function appendixEnergyBalance(R) {
  const { doc, H1, tc5, start } = R;
  H1(13);
  doc.para('Where each top-five option gets its energy in the last modelled year (steady state, every phase at full load) and in the first year, in GWh. Plant is on-site generation (bridging, permanent and backup on primary hours); flexibility is load turned down; unmet is demand not served. Hour-by-hour charts are in the Dispatch tab.', { size: 8.5 });
  for (const which of ['last', 'first']) {
    const er = tc5.cards.map((c) => {
      const ys = (c.o.dispatch && c.o.dispatch.years) || [];
      const yi = which === 'last' ? null : Math.max(0, ys.findIndex((y) => y.demandMWh > 0));
      return [c.o, energyBalance(c.o, yi)];
    }).filter(([, b]) => b);
    const yr = (b) => `model year ${b.year + 1}, from ${monthLabel(start, 12 * b.year)}`;
    // Each row names its own year (known issue 55): options are dispatched over different numbers of years.
    const oneYear = er.length && er.every(([, x]) => x.year === er[0][1].year);
    doc.heading(which === 'last' ? `Last modelled year, steady state${oneYear ? ` (${yr(er[0][1])})` : ' (each option, see the first column)'}` : 'First year with load (each option, see the first column)', 3);
    doc.table([{ label: 'Option', w: 2.2 }, { label: 'Demand', align: 'right' }, { label: 'Grid', align: 'right' }, { label: 'PPA', align: 'right' }, { label: 'On-site RE', align: 'right' }, { label: 'Plant', align: 'right' }, { label: 'Battery', align: 'right' }, { label: 'Flex', align: 'right' }, { label: 'Unmet', align: 'right' }],
      er.map(([o, b]) => [`#${o.rank} ${o.name}${which === 'first' || !oneYear ? ` (${yr(b)})` : ''}`, mwh(b.demand), mwh(b.grid), mwh(b.ppa), mwh(b.re), mwh(b.plant), mwh(b.battery), mwh(b.flex), mwh(b.unmet)]), { size: 6.8, headSize: 7.3, headFill: HEAD_FILL });
  }
}

// Appendix F · Flags
export function appendixFlags(R) {
  const { doc, H1, run, tc5, lead } = R;
  H1(14, true);
  doc.para(`Every flag on the leader, and the major and minor flags of the other four top strategies, in the full wording of the tool. ${rankingRuleText(run)} Site-fit flags (Site tab) are not listed.`, { size: 8.5 });
  for (const c of tc5.cards) {
    const fl = c.o.flags.filter((f) => !isSiteFlag(f) && (c.o === lead || f.severity !== 'info'));
    doc.heading(`#${c.o.rank} ${c.o.name}`, 3);
    if (!fl.length) { doc.para('No flags.', { size: 8.5, color: MUTED }); continue; }
    const order = { major: 0, minor: 1, info: 2 };
    doc.table([{ label: 'Severity', w: 0.55 }, { label: 'Category', w: 0.8 }, { label: 'Flag', w: 3.6 }], fl.slice().sort((a, b) => (order[a.severity] ?? 3) - (order[b.severity] ?? 3)).map((f) => [f.originalSeverity && f.originalSeverity !== f.severity ? `${f.severity} (was ${f.originalSeverity})` : f.severity, f.category || '', noteText(f) ? `${inDisplayCurrency(f.message)} ${noteText(f)}` : inDisplayCurrency(f.message)]), { size: 6.8, headSize: 7.3, headFill: HEAD_FILL });
  }
  if (run.runFlags && run.runFlags.length) {
    doc.heading('Run notes', 3);
    doc.bullets(run.runFlags.map((f) => inDisplayCurrency(f.message)), { size: 7.8 });
  }
}

// Appendix G · Summary and method
export function appendixMethod(R) {
  const { doc, H1, sm, run, I, appVersion } = R;
  H1(15, true);
  if (sm) {
    doc.heading('Summary as generated', 3);
    doc.para("Written by fixed templates from this run's figures, without a language model; the app's Options tab shows the same text.", { size: 8, color: MUTED });
    for (const p of sm.parts) { doc.ensure(36); doc.para(p.heading, { bold: true, size: 9, gap: 1 }); doc.para(p.text, { size: 8.5 }); }
    doc.para(sm.guardrail, { size: 8.5, bold: true, gap: 8 });
    doc.para(`The detail behind each part is on the Options tab. The flags of the leader are listed in full in Appendix F.${sm.notBuilt.length ? ` Not built yet, so not in the summary: ${sm.notBuilt.join('; ')}.` : ''}${sm.notRun.length ? ` Not run for this report: ${sm.notRun.join('; ')}.` : ''}`, { size: 7.5, color: MUTED });
  }
  doc.heading('Method', 3);
  doc.bullets([
    'Generation: every combination of the technology choices allowed by the compatibility rules, sampled above the generation cap with the archetypes always included.',
    'Sizing and dispatch: each option is sized from the design-day load and dispatched hour by hour (8,760 hours) for each year until its supply stops changing; later years repeat the last modelled year.',
    'Load: IT in use × the hourly PUE, which follows the weather between the annual and the maximum PUE entered; the design load is IT × the maximum PUE.',
    'Economics: one yearly cash-flow ledger per option gives the LCOE, the NPV and every cost breakdown (real terms, at the WACC).',
    'Carbon: location-based and market-based Scope 1 and 2, and hourly carbon-free energy (a PPA counts only against grid energy used in the same hour).',
    'Time-to-power: first power, the month the supply is ready for the full design load and the month the last building reaches full load, from the programme of each technology (ordered from day one, with a six-month permitting allowance for plant that needs significant environmental permitting); the axis counts the months late against the phasing plan (first power against phase 1, full load against the last phase) plus half the power gap in months of design load. Rented bridging plant is hired a month before it is first needed.',
    isRealismRun(run) ? 'Ranking: in groups (power-adequate; likely to be built, tier A or B; meeting the resilience requirement; more IT powered; every building within the latest acceptable start), then within each group by the weighted score of the four axes, each scaled 0-100 across the leading group. Below the leading group an axis score can fall outside 0-100: the score shown holds each axis to 0-100, while the order uses the score before it is held, so the shown score can rise a little down the list.' : 'Ranking: power-adequate options first, then by the weighted score of the four axes, each scaled 0-100 across the run.',
    'Recommendations (section 8): fixed rules from the run\'s figures (the leader, a runner-up within 3 points or 2 % of LCOE, the bridging plant, the grid margin, the major flags, the key inputs left at default, the nearest breakeven, a more robust Monte Carlo pick, measured weather and tests not run); no judgement.',
    `Profiles: ${run.profileLabel || 'synthetic hourly profiles'}.`,
    `Run settings: generation cap ${I.settings.generationCap}; ${run.search && run.search.method === 'search' ? `options sized by the sizing search (${Number(run.search.evaluations).toLocaleString('en-GB')} sizes tried for ${Number(run.search.mixesSearched).toLocaleString('en-GB')} technology mixes, count limit ${Number(run.search.countLimit).toLocaleString('en-GB')}; ${Number(run.search.added).toLocaleString('en-GB')} options added beside the menu's)` : 'menu sizes only'}; grid handling "${I.settings.gridHandling}"; run-hour handling "${I.settings.runHourHandling}"; evaluation period ${I.economics.periodYears} years; WACC ${pct(I.economics.wacc, 1)}.`,
    `Report: inputs fingerprint ${run.inputHash || '—'}; engine ${run.engineVersion || '—'}${appVersion ? `, app ${appVersion}` : ''}; made on this computer with no network connection.`,
  ], { size: 8 });
  doc.para(GUARDRAIL, { size: 8.5, bold: true });
}
