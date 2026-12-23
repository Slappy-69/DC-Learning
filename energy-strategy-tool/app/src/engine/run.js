// Run pipeline: inputs -> context -> generate -> size -> dispatch (8760 h, cached by dispatch
// configuration) -> evaluate -> score -> rank. Pure; no UI and no browser APIs.

import { buildContext, usedUtilisation, SHAPE_NAMES } from './context.js';
import { normalizeInputs, phasingMode, getRegistry, PLANT_DEFAULTS, COOLING_ID, WORKLOADS } from './defaults.js';
import { generateOptions, optionName, RULES, RULE_D } from './generator.js';
import { sizeOption } from './sizing.js';
import { dispatchConfig, dispatchKey, dispatchAll, dispatchYearsNeeded, MERIT_ORDER, representativeHours } from './dispatch.js';
import { verifySteps, FULL_MODEL } from './verify.js';
import { timeToPower, economics, carbon, resilience, allOptionFlags, unmetSummary, deliverability, flag } from './evaluate.js';
import { scoreOptions } from './scoring.js';
import { strategyOf } from './cards.js';
import { hashString } from './prng.js';
import { PROFILE_LABEL } from './profiles.js';
import { PLANT_SOURCE, plantLeftOut } from './plants.js';
import { createRunLog, STAGE, hashInputs, shortHash, mergeLogs } from './runlog.js';
import { paretoView } from './pareto.js';
import { siteSummary } from './site.js';
import { buildBlocks, blockSetKey } from './blocks.js';
import { layoutManySteps } from './layout.js';
import { layoutFacts, siteFitOf, notLaidOut } from './sitefit.js';
import { layoutForOption } from './siteapi.js';
import { adequacyOf, shortfallAnalysis } from './adequacy.js';
import { planCheck, countryRulesFor } from './plancheck.js';
import { triggerAnalysis } from './triggers.js';
import { searchStage, searchRunFlagText, searchOn } from './search.js';

// Raised when results change (Opus review N-11): 0.3.0 for the fixes of 2026-10-30 (capex factor, delivered energy).
// 0.4.0 for the realism rebuild of 2026-11-11. 0.4.1 for work package 41, part 1 (2026-11-22: rule R4, a temporary
// bridge's land counted on its own). One plain string: the packaging reads it from the bundle
// (packaging/lib/common.mjs, engineVersionFromHtml). The rebuild's run setting does not change the version. 0.5.0 for
// work package 44 (2026-12-12): the sizing search adds options to the list (settings.sizingMethod; off, the menu alone
// gives the figures of 0.4.1 for the same inputs). 0.5.1 for the fuel cells' land, 120 to 210 m² per MW (owner,
// 2026-12-15, OPEN-QUESTIONS 318): only options with fuel cells change.
export const ENGINE_VERSION = '0.6.0';

// Items between "progress" events for the per-option stages other than dispatch (dispatch reports
// every option). Count-based, so the log content does not depend on machine speed.
export const PROGRESS_EVERY = 250;
const YIELD_EVERY = 25;

// notLaidOut (work package 13) lives in sitefit.js since work package 18 (option.js uses it too); exported here as before.
export { notLaidOut };

// The pipeline as a generator: it yields between work items so a caller can run it in time slices
// (main-thread fallback with a live progress panel). runModel() drains it synchronously.
// Stages run as passes over the option list in the order of STAGES (runlog.js), so the event log
// has one start and one end per stage per source.
export function* runModelSteps(rawInputs, opts = {}) {
  const log = opts.log || createRunLog({ source: opts.source || 'main', t0Abs: opts.t0Abs ?? null, onEvent: opts.onEvent || null });
  const t0 = nowMs();

  // ---- 1. Input normalisation ----
  const { inputs, inputHash } = inputStage(log, rawInputs);
  yield;

  // ---- 2. Context build ----
  const ctx = contextStage(log, inputs);
  yield;

  // ---- 3. Option generation ----
  const { gen, todo } = generationStage(log, inputs, opts);
  const s = gen.summary;
  yield;

  const n = todo.length;
  const recs = todo.map((g) => ({ g, id: `O${(hashString(g.key) >>> 0).toString(36).toUpperCase()}` }));
  // Per-option stage pass with progress every PROGRESS_EVERY items and a yield every YIELD_EVERY.
  function* pass(stage, fn, endDetail) {
    log.start(stage, n);
    for (let i = 0; i < n; i++) {
      fn(recs[i], i);
      if ((i + 1) % PROGRESS_EVERY === 0 && i + 1 < n) log.progress(stage, i + 1, n);
      if ((i + 1) % YIELD_EVERY === 0) yield;
    }
    const extra = endDetail ? endDetail() : {};
    log.end(stage, n, n, extra);
    yield;
  }

  // ---- 4. Per-option sizing ----
  const d0 = demandStats(ctx);
  yield* pass(STAGE.sizing, (r) => { r.sz = sizeOption(ctx, r.g.v); }, () => {
    const d1 = demandStats(ctx);
    return { cacheHits: d1.hits - d0.hits, cacheMisses: d1.misses - d0.misses, cache: 'hourly demand by cooling approach and model year' };
  });

  // ---- 5. Site layout (§10.3 blocks, §10.4 auto-layout, §10.6 site fit), cached by block-set key ----
  const layoutSummary = yield* layoutStage(log, ctx, inputs, gen, recs);
  yield;

  // ---- 6. Dispatch (8760 h), cached by configuration key ----
  // Screening model (work package 8): representative days when settings.screeningModel = 'repDays' (off by default).
  const rep = inputs.settings.screeningModel === 'repDays' ? representativeHours(ctx) : null;
  const modelLabel = rep ? rep.label : FULL_MODEL;
  const simulated = yield* dispatchStage(log, ctx, recs, opts.recordYears || null, rep);
  yield;

  // ---- 7. Time-to-power ----
  let notFull = 0;
  yield* pass(STAGE.ttp, (r) => { r.ttp = timeToPower(ctx, r.g.v, r.sz); if (!r.ttp.reachedFull) notFull++; }, () => {
    if (notFull) log.warning(STAGE.ttp, 'full-load-not-reached', `${notFull} of ${n} options do not reach full load within the ${ctx.nMonthsTimeline}-month timeline`, { options: notFull });
    return { notReachingFullLoad: notFull };
  });

  // ---- 8. Economics ----
  let nonFinite = 0;
  yield* pass(STAGE.economics, (r) => { r.eco = economics(ctx, r.g.v, r.sz, r.disp); if (!Number.isFinite(r.eco.lcoe)) nonFinite++; }, () => {
    if (nonFinite) log.warning(STAGE.economics, 'lcoe-non-finite', `${nonFinite} options have no delivered energy, so LCOE is not finite`, { options: nonFinite });
    return { ledgers: n };
  });

  // ---- 9. Carbon and water ----
  yield* pass(STAGE.carbon, (r) => { r.carb = carbon(ctx, r.sz, r.eco, r.disp); });

  // ---- 10. Resilience ----
  const statuses = { Meets: 0, 'Meets with flags': 0, 'Does not meet': 0 };
  yield* pass(STAGE.resilience, (r) => { r.res = resilience(ctx, r.g.v, r.sz); statuses[r.res.status]++; }, () => {
    if (statuses['Does not meet']) log.warning(STAGE.resilience, 'requirement-not-met', `${statuses['Does not meet']} of ${n} options do not meet the resilience requirement (flagged; still ranked and shown)`, { options: statuses['Does not meet'] });
    return { statuses: { ...statuses } };
  });

  // ---- 11. Flags ----
  let withMajor = 0;
  yield* pass(STAGE.flags, (r) => {
    // §15 flags, the site-fit flags (none carries permitting: true, so they never enter deliverability) and the data
    // flag on every option (all defaults are C-tagged), assembled by the function option.js also uses.
    r.flags = allOptionFlags(ctx, r.g.v, r.sz, r.disp, r.ttp, r.eco, r.carb, r.res, r.siteFit);
    if (r.flags.some((f) => f.severity === 'major')) withMajor++;
  }, () => ({ optionsWithMajorFlags: withMajor }));

  // ---- 12. Deliverability ----
  const options = [];
  yield* pass(STAGE.deliverability, (r) => {
    const { g, sz, disp, ttp, eco, carb, res, flags } = r;
    const deliv = deliverability(ctx, g.v, sz, disp, flags, r.siteFit);
    const unmet = unmetSummary(disp);
    const adequacy = adequacyOf(disp, ttp, unmet);
    options.push({
      id: r.id, key: g.key, v: g.v, archetype: g.archetype, archetypeName: g.archetypeName, custom: false, pinned: false,
      name: optionName(g.v, sz), sizing: sz, dispatchKey: r.cfgKey, dispatch: disp, ttp, eco, carbon: carb, resilience: res, flags, deliv, unmet, adequacy,
      siteFit: r.siteFit, layoutKey: r.layoutKey,
      model: modelLabel, ...strategyOf(inputs, { v: g.v, sizing: sz, dispatch: disp, deliv }),
    });
  });
  const t3 = nowMs();

  // ---- 13. Scoring and ranking (whole screened set; in the worker pool this runs in mergeRuns) ----
  let scoring = opts.skipScore ? null : scoreAndLog(log, options, inputs, null);
  // ---- 14. Sizing search (work package 44): the best technology mixes of the ranked menu, sized again (search.js) ----
  let search = null;
  if (!opts.skipScore) {
    // The sizes tried are laid out only when site fit can change the ranking (the Beta site-fit penalty): the Site tab
    // (Beta) leaves it out, as for a large campus (work package 13). With "Site layout in the run" set
    // to every option, the options the search adds are laid out at the end.
    const st = yield* searchStage({ log, ctx, inputs, options, scoring, skipLayout: !inputs.deliverability.siteFitPenalty, layoutFound: inputs.settings.siteLayoutScope === 'all', rep, modelLabel });
    scoring = st.scoring;
    search = st.summary;
  }
  // Screening tier: verify the best-ranked options with the full-year model and re-score (verify.js).
  let verification = null;
  if (scoring && rep) {
    const vr = { options, scoring };
    yield* verifySteps(vr, inputs, { ctx });
    scoring = vr.scoring;
    verification = vr.verification;
  }
  const t4 = nowMs();

  if (!opts.skipScore) s.valuesNotGenerated = withSiteFitNotes(s.valuesNotGenerated, options);
  // Realism rebuild (OPEN-QUESTIONS 248, 250): the plan check and the country's rules, shown above the options.
  const plan = opts.skipScore ? null : planCheck(options, inputs);
  const rulesOfCountry = countryRulesFor(inputs, ctx.country);

  return {
    engineVersion: ENGINE_VERSION,
    inputs,
    inputHash,
    orderKeys: gen.options.map((g) => g.key),
    ctx,
    options,
    generation: s,
    rules: [...RULES.map((r) => ({ id: r.id, name: r.name, detail: r.detail, removed: s.removedByRule[r.id] })), { ...RULE_D, removed: s.removedByRule.d }],
    scoring,
    search,
    verification,
    runFlags: runFlagsOf({ ctx, inputs, generation: s, options, search, layoutSummary, truncated: simulated.truncated, plan, rulesOfCountry, rep }),
    planCheck: plan,
    gridCharge: ctx.gridCharge, // the charge on a MWh from the grid, as its parts (work package 50)
    countryRules: rulesOfCountry,
    shortfall: shortfallAnalysis(ctx, [COOLING_ID]),
    flexAnalysis: triggerAnalysis(ctx),
    meritOrder: MERIT_ORDER,
    dispatchHandling: { grid: inputs.settings.gridHandling, runHours: inputs.settings.runHourHandling },
    profileLabel: PROFILE_LABEL,
    site: { ...siteSummary(ctx.site), warningMessages: ctx.site.warnings.map((w) => w.message) },
    layoutSummary,
    country: ctx.country,
    profileStats: ctx.prof.stats,
    log: log.events,
    dispatchKeys: simulated.keys,
    timing: { totalMs: t4 - t0, evaluateMs: t3 - t0, scoreMs: t4 - t3, dispatchRuns: simulated.misses, dispatchCacheHits: simulated.hits, dispatchYearsTotal: simulated.yearsSimulated },
  };
}

const demandStats = (ctx) => ({ ...ctx.demandStats });

// Stage 1: the inputs with every default filled in, and their hash.
function inputStage(log, rawInputs) {
  log.start(STAGE.input, 1);
  const inputs = normalizeInputs(rawInputs);
  const inputHash = hashInputs(inputs);
  const rawChoices = (rawInputs && rawInputs.choices) || {};
  const choicesAtDefault = Object.keys(inputs.choices).filter((id) => !rawChoices[id]).length;
  // Work package 45: a phasing table, or a number of buildings or first-building date for the automatic phasing.
  const rawLoad = (rawInputs && rawInputs.load) || {};
  const phasingGiven = phasingMode(rawLoad) === 'hand' || (rawLoad.buildings != null && rawLoad.buildings !== '') || (rawLoad.firstBuildingDate != null && rawLoad.firstBuildingDate !== '');
  if (!phasingGiven) log.warning(STAGE.input, 'phases-derived', `No phasing table: one phase of ${inputs.load.itMW} MW IT at the grid full-connection date ${inputs.grid.fullDate} is assumed`);
  const required = { 'project.lat': inputs.project.lat, 'project.lon': inputs.project.lon, 'site.areaHa': inputs.site.areaHa, 'load.itMW': inputs.load.itMW, 'grid.nowMW': inputs.grid.nowMW, 'grid.fullMW': inputs.grid.fullMW, 'grid.fullDate': inputs.grid.fullDate };
  const missing = Object.entries(required).filter(([, x]) => x === null || x === undefined || x === '' || (typeof x === 'number' && !Number.isFinite(x))).map(([k]) => k);
  if (missing.length) log.warning(STAGE.input, 'required-missing', `Required inputs missing: ${missing.join(', ')}`, { fields: missing });
  log.end(STAGE.input, 1, 1, { inputHash, engineVersion: ENGINE_VERSION, seed: inputs.project.seed, choices: Object.keys(inputs.choices).length, choicesAtDefault });
  return { inputs, inputHash };
}

// Stage 2: what every option shares (weather, prices, demand, site).
function contextStage(log, inputs) {
  log.start(STAGE.context, 1);
  const ctx = buildContext(inputs);
  log.warning(STAGE.context, 'profiles-synthetic', `${PROFILE_LABEL} (country ${ctx.country})`);
  const recs = Object.values(getRegistry());
  const unv = recs.filter((r) => r.verified !== true && r.confidence === 'C').length;
  log.warning(STAGE.context, 'defaults-unverified', `${unv} of ${recs.length} default records are indicative — unverified; ${recs.length - unv} are sourced — not independently checked; none is verified`);
  for (const w of ctx.site.warnings) log.warning(STAGE.context, `site-${w.code}`, w.message);
  log.end(STAGE.context, 1, 1, {
    country: ctx.country, months: ctx.nMonths, timelineMonths: ctx.nMonthsTimeline, coolingProfiles: Object.keys(ctx.cooling).length,
    phases: ctx.phases.length, firstPhaseMonth: ctx.firstPhaseM, lastPhaseMonth: ctx.lastPhaseM, fullGridMonth: ctx.fullGridM,
    site: siteSummary(ctx.site),
  });
  return ctx;
}

// Stage 3: the options to screen; `todo` is this source's share of them.
function generationStage(log, inputs, opts) {
  log.start(STAGE.generation, null, { cap: inputs.settings.generationCap, plantCapMultiplier: PLANT_DEFAULTS.capMultiplier, sampleAboveCap: inputs.settings.sampleAboveCap });
  const gen = generateOptions(inputs);
  const s = gen.summary;
  log.progress(STAGE.generation, s.validCombinations, s.rawTotal, { step: 'enumerate', rawTotal: s.rawTotal, collapsedTotal: s.collapsedTotal, validCombinations: s.validCombinations });
  for (const r of [...RULES, RULE_D]) log.progress(STAGE.generation, s.removedByRule[r.id], s.rawTotal, { step: 'compatibility-rule', rule: r.id, name: r.name, removed: s.removedByRule[r.id] });
  log.progress(STAGE.generation, s.archetypes, s.archetypes, { step: 'archetypes', archetypes: s.archetypes, outsideOpenChoices: s.archetypesOutsideSpace });
  const capDecision = s.sampled ? 'sampled (seeded Latin hypercube, archetypes kept)' : s.totalCombinations > s.cap ? 'cap exceeded, sampling off: all screened' : 'below cap: all screened';
  log.progress(STAGE.generation, s.screened, s.totalCombinations, { step: 'cap', cap: s.cap, sampling: s.sampling, sampled: s.sampled, decision: capDecision, screened: s.screened, totalCombinations: s.totalCombinations, lhsRepaired: s.lhsRepaired });
  if (s.truncated) log.warning(STAGE.generation, 'enumeration-truncated', 'Enumeration stopped at the leaf limit; counts are incomplete');
  if (s.sampled) log.warning(STAGE.generation, 'cap-sampling', `Sampling above cap: ${s.screened} of ${s.totalCombinations} combinations screened`, { screened: s.screened, totalCombinations: s.totalCombinations });
  // Optional slicing for a worker pool: each worker evaluates every k-th option of the same
  // deterministic generated list; scoring then runs once over the merged set (scoring scope = all).
  const sliceCount = opts.sliceCount || 1;
  const sliceIndex = opts.sliceIndex || 0;
  const todo = sliceCount > 1 ? gen.options.filter((_, i) => i % sliceCount === sliceIndex) : gen.options;
  if (sliceCount > 1) log.progress(STAGE.generation, todo.length, gen.options.length, { step: 'slice', sliceIndex, sliceCount });
  log.end(STAGE.generation, gen.options.length, s.totalCombinations, { screened: s.screened, totalCombinations: s.totalCombinations, sampled: s.sampled, slice: sliceCount > 1 ? `${sliceIndex + 1}/${sliceCount}` : null, optionsThisSource: todo.length });
  return { gen, todo };
}

// Stage 5: site layout and site fit. Blocks are built per option; options with the same block set share one layout, and
// the distinct sets are laid out as one batch that places shared leading blocks once (layout.js). Ground PV that fills
// the space left feeds the site fit only; no sizing depends on the layout (Haiku check H4, L-12).
function* layoutStage(log, ctx, inputs, gen, recs) {
  const n = recs.length;
  const site = ctx.site;
  log.start(STAGE.layout, n, { cache: 'layout block-set key', cellM: site.grid.cell, nx: site.grid.nx, ny: site.grid.ny, envelopeM2: Math.round(site.areas.envelopeM2), netM2: Math.round(site.areas.netM2) });
  const keyIndex = new Map();
  const sets = [];
  for (let i = 0; i < n; i++) {
    const r = recs[i];
    r.bs = buildBlocks(ctx, r.g.v, r.sz);
    r.layoutKey = blockSetKey(r.bs);
    let k = keyIndex.get(r.layoutKey);
    if (k === undefined) { k = sets.length; keyIndex.set(r.layoutKey, k); sets.push(r.bs); }
    r.layoutIdx = k;
    if ((i + 1) % YIELD_EVERY === 0) yield;
  }
  const misses = sets.length, hits = n - misses;
  log.progress(STAGE.layout, n, n, { step: 'blocks', options: n, distinctLayouts: misses, cacheHits: hits, cacheMisses: misses });
  // Work package 13 (OPEN-QUESTIONS 83): lay out every option only when the run can afford it or site fit can change the
  // ranking; otherwise the Site tab (Beta) lays out the options it shows, when it shows them.
  const work = layoutWork(ctx, gen);
  // Only the Beta site-fit penalty lets site fit move the ranking; compliance reads the resilience status only since the
  // walkthrough (scoring.js), so "compliant first" no longer forces a full layout (Opus review N-9).
  const fitRanks = !!inputs.deliverability.siteFitPenalty;
  const layAll = inputs.settings.siteLayoutScope === 'all' || fitRanks || work <= (inputs.settings.siteLayoutWorkLimit ?? 2e7);
  if (!layAll) {
    const netM2 = Math.round(site.areas.netM2 || 0);
    for (let i = 0; i < n; i++) recs[i].siteFit = notLaidOut(netM2);
    log.end(STAGE.layout, n, n, { onDemand: true, work, workLimit: inputs.settings.siteLayoutWorkLimit, distinctLayouts: misses, cellM: site.grid.cell });
    return { cacheHits: hits, cacheMisses: misses, distinctLayouts: misses, placements: 0, searches: 0, maskBuilds: 0, solarFills: 0, unplacedBlocks: 0, relaxedRules: 0, cellM: site.grid.cell, onDemand: true, work };
  }
  let lastReported = 0;
  const layouts = yield* layoutManySteps(site, sets, {
    yieldEvery: 5,
    onProgress: (done, total, st) => {
      if (done === total || done - lastReported >= PROGRESS_EVERY) {
        if (done < total) log.progress(STAGE.layout, done, total, { step: 'layout', placements: st.placements, searches: st.searches });
        lastReported = done;
      }
    },
  });
  const facts = new Array(sets.length);
  const statuses = { Fits: 0, 'Fits with flags': 0, 'Does not fit': 0 };
  let relaxedRules = 0, unplacedBlocks = 0;
  for (let i = 0; i < n; i++) {
    const r = recs[i];
    const L = layouts[r.layoutIdx];
    if (!facts[r.layoutIdx]) facts[r.layoutIdx] = layoutFacts(site, r.bs, L);
    r.layout = L;
    r.siteFit = siteFitOf(ctx, site, r.bs, L, facts[r.layoutIdx], r.g.v, r.sz);
    statuses[r.siteFit.status]++;
    relaxedRules += r.siteFit.relaxed.length;
    unplacedBlocks += r.siteFit.unplaced.length;
    if ((i + 1) % YIELD_EVERY === 0) yield;
  }
  log.progress(STAGE.layout, n, n, { step: 'site-fit', statuses: { ...statuses } });
  if (statuses['Does not fit']) log.warning(STAGE.layout, 'site-does-not-fit', `${statuses['Does not fit']} of ${n} options do not fit the site (flagged with the area shortfall; still ranked and shown)`, { options: statuses['Does not fit'] });
  if (statuses['Fits with flags']) log.warning(STAGE.layout, 'site-fits-with-flags', `${statuses['Fits with flags']} of ${n} options fit only with flags (relaxed rules or limits exceeded, named on each option)`, { options: statuses['Fits with flags'] });
  const st = layouts.stats;
  log.end(STAGE.layout, n, n, {
    cacheHits: hits, cacheMisses: misses, distinctLayouts: misses, placements: st.placements, searches: st.searches, maskBuilds: st.maskBuilds, solarFills: st.fills,
    statuses: { ...statuses }, unplacedBlocks, relaxedRules, cellM: site.grid.cell,
  });
  return { cacheHits: hits, cacheMisses: misses, distinctLayouts: misses, placements: st.placements, searches: st.searches, maskBuilds: st.maskBuilds, solarFills: st.fills, unplacedBlocks, relaxedRules, cellM: site.grid.cell };
}

// Layout work: ground blocks squared, summed over the options of the run, estimated from the same fixed sample of the
// whole generated list (every k-th option, about 200) in every source, so all the workers of a pool and a one-thread
// run take the same decision (Haiku check H4, L-1; before, each worker scaled its own slice).
function layoutWork(ctx, gen) {
  const every = Math.max(1, Math.ceil(gen.options.length / 200));
  let sum = 0, sampled = 0;
  for (let i = 0; i < gen.options.length; i += every) {
    const { v } = gen.options[i];
    const { ground } = buildBlocks(ctx, v, sizeOption(ctx, v));
    sum += ground.length * ground.length;
    sampled++;
  }
  return Math.round((sum * gen.options.length) / Math.max(1, sampled));
}

// Stage 6: options with the same dispatch configuration share one simulation.
function* dispatchStage(log, ctx, recs, recordYears, rep) {
  const n = recs.length;
  const dispCache = new Map(); // key -> { disp, first: option id that was simulated, short }
  let hits = 0;
  let misses = 0;
  let yearsSimulated = 0;
  const unmetCfgs = new Set();
  const truncated = []; // configurations dispatched for fewer years than they need (known issue 17)
  const exceedCfgs = new Set();
  const d0 = demandStats(ctx);
  log.start(STAGE.dispatch, n, { cache: 'dispatch configuration key' });
  for (let i = 0; i < n; i++) {
    const r = recs[i];
    const cfg = dispatchConfig(ctx, r.g.v, r.sz);
    const key = dispatchKey(cfg);
    let c = dispCache.get(key);
    if (!c) {
      const disp = dispatchAll(ctx, cfg, recordYears, rep);
      const needY = dispatchYearsNeeded(ctx, cfg);
      if (needY > disp.nExplicit) truncated.push({ id: r.id, needY, explicit: disp.nExplicit });
      c = { disp, first: r.id, short: shortHash(key) };
      dispCache.set(key, c);
      misses++;
      yearsSimulated += disp.years.length;
      log.progress(STAGE.dispatch, i + 1, n, { option: r.id, cfg: c.short, cache: 'miss', years: disp.years.length, explicitYears: disp.nExplicit, key });
      const maxErr = disp.years.reduce((m, y) => Math.max(m, y.maxBalanceError), 0);
      if (maxErr > 1e-6) log.warning(STAGE.dispatch, 'balance-error', `Hourly energy balance error ${maxErr.toExponential(2)} MWh in configuration ${c.short}`, { cfg: c.short });
      if (disp.years.some((y) => y.unmetMWh > 1e-6)) unmetCfgs.add(key);
      if (disp.years.some((y) => y.exceedMWh > 1e-6)) exceedCfgs.add(key);
    } else {
      hits++;
      log.progress(STAGE.dispatch, i + 1, n, { option: r.id, cfg: c.short, cache: 'hit', firstSimulatedFor: c.first });
    }
    r.cfgKey = key;
    r.disp = c.disp;
    yield;
  }
  if (unmetCfgs.size) log.warning(STAGE.dispatch, 'unmet-load', `${unmetCfgs.size} of ${dispCache.size} configurations leave unmet load (flagged "Grid capacity binding" on the options; sizing kept)`, { configurations: unmetCfgs.size });
  if (exceedCfgs.size) log.warning(STAGE.dispatch, 'grid-exceedance', `${exceedCfgs.size} of ${dispCache.size} configurations import above the offered grid capacity ("Show exceedance" mode)`, { configurations: exceedCfgs.size });
  const d1 = demandStats(ctx);
  log.end(STAGE.dispatch, n, n, { cacheHits: hits, cacheMisses: misses, distinctConfigurations: dispCache.size, yearsSimulated, demandCacheHits: d1.hits - d0.hits, demandCacheMisses: d1.misses - d0.misses });
  return { keys: [...dispCache.keys()], hits, misses, yearsSimulated, truncated };
}

// The flags of the run as a whole, in the order they are shown.
function runFlagsOf({ ctx, inputs, generation: s, options, search, layoutSummary, truncated, plan, rulesOfCountry, rep }) {
  const runFlags = [];
  const removedImpossible = RULES.reduce((a, r) => a + (s.removedByRule[r.id] || 0), 0);
  runFlags.push(flag('gen-rules', 'info', 'Generation', `Compatibility rules: ${removedImpossible.toLocaleString('en-GB')} impossible combinations not generated; ${s.removedByRule.d.toLocaleString('en-GB')} collapsed as n/a`));
  if (search) runFlags.push(flag('gen-search', 'info', 'Generation', searchRunFlagText(search)));
  if (s.valuesNotGenerated.length) runFlags.push(flag('gen-values', 'info', 'Generation', `Values not generated by default or excluded: ${s.valuesNotGenerated.length} choices`));
  if (s.sampled) runFlags.push(flag('gen-sampling', 'info', 'Generation', `Sampling above cap active: ${s.screened.toLocaleString('en-GB')} of ${s.totalCombinations.toLocaleString('en-GB')} combinations screened`));
  const windNote = s.valuesNotGenerated.find((x) => x.id === 'C11' && x.note);
  if (windNote) runFlags.push(flag('tech-wind-default', 'info', 'Technology', windNote.note));
  // An unknown word in a study file made by hand was accepted without a message (study finding B-21).
  if (!WORKLOADS.includes(inputs.load.workload)) runFlags.push(flag('load-workload-unknown', 'minor', 'Load', `Workload "${inputs.load.workload}" is not known to the tool, so the figures for a mixed cloud are used. The workloads are: ${WORKLOADS.join(', ')}`));
  if (inputs.load.workload === 'ai-training') runFlags.push(flag('load-ai', 'info', 'Load', 'AI training transient load not modelled'));
  runFlags.push(...pueFlags(ctx.cooling[COOLING_ID], inputs.load.coolingFactor ?? 1));
  if (layoutSummary.onDemand) runFlags.push(flag('site-layout-on-demand', 'info', 'Site', `Site layout: this large campus was not laid out option by option in the run (layout work ${(layoutSummary.work / 1e6).toFixed(1)} million block², limit ${Number(((inputs.settings.siteLayoutWorkLimit ?? 2e7) / 1e6).toPrecision(3)).toLocaleString('en-GB')} million), because site fit does not change the ranking. Only the leader is laid out, after the run. To lay out every option in the run, set "Site layout in the run" to every option`));
  // Existing plant ticked but incomplete (work package 12): not generated, and the run says why.
  if (ctx.existing && ctx.existing.include && !ctx.existing.entered) runFlags.push(flag('existing-incomplete', 'minor', 'Technology', `Existing plant near the site is ticked but not generated: enter its ${ctx.existing.missing.join(' and ')}`));
  // Existing gas plants near the site (work package 19): what the bundled list found, and how the sample was shared.
  if (ctx.plants && inputs.plants && inputs.plants.auto !== false) {
    const pl = ctx.plants.all.filter((p) => !p.manual);
    const share = s.plantSampling || {};
    runFlags.push(flag('plants-found', pl.length ? 'minor' : 'info', 'Existing plant', pl.length
      ? `${pl.length} gas plant${pl.length === 1 ? '' : 's'} of ${PLANT_DEFAULTS.minMW} MW or more within ${PLANT_DEFAULTS.radiusKm} km of the site, from the bundled list (${PLANT_SOURCE.credit}): ${pl.map((p) => `${p.name} (${Math.round(p.mw)} MW, ${p.km.toFixed(1)} km, ${p.include ? `${p.dataCentre ? 'probably a data centre\'s own plant, ticked in; ' : ''}${p.status}${share[p.id] ? `; ${share[p.id].drawn.toLocaleString('en-GB')} of ${share[p.id].combinations.toLocaleString('en-GB')} combinations screened` : ''}` : p.dataCentre ? 'left out: probably a data centre\'s own plant' : plantLeftOut(p, inputs)})`).join('; ')}. Their values come from the list and labelled defaults: check them with the plants' owners.`
      : `No gas plant of ${PLANT_DEFAULTS.minMW} MW or more within ${PLANT_DEFAULTS.radiusKm} km of the site in the bundled list (${PLANT_SOURCE.credit}).`));
  }
  if (truncated.length) {
    const maxNeed = Math.max(...truncated.map((t) => t.needY)), ex = truncated[0].explicit;
    runFlags.push(flag('dispatch-truncated', 'minor', 'Model', `Dispatch covers only the first ${ex} model years (the run setting "Most dispatch years") for ${truncated.length.toLocaleString('en-GB')} configuration${truncated.length === 1 ? '' : 's'} that need up to ${maxNeed} before nothing changes: the later years repeat a year that is not yet steady (load, grid or plant still changing). Raise the setting to ${maxNeed}`));
  }
  runFlags.push(adequacyRunFlag(options));
  runFlags.push(...realismRunFlags(plan, rulesOfCountry));
  if (rep) runFlags.push(screeningRunFlag(inputs, rep));
  runFlags.push(flag('load-util', 'info', 'Load', `IT utilisation used for the energy: ${(usedUtilisation(inputs.load).value * 100).toFixed(0)} % of installed IT on average (${SHAPE_NAMES[inputs.load.shape || 'daily'] || inputs.load.shape} load shape); sizing uses 100 %`));
  return runFlags;
}

// Entered PUE (work package 20): what the hourly PUE does with the two figures on this weather year.
function pueFlags(cp, cf) {
  const out = [];
  const fmt = (x) => (Math.round(x * 1000) / 1000).toFixed(3).replace(/0+$/, '').replace(/\.$/, '');
  out.push(flag('pue-entered', 'info', 'Load', `PUE entered: annual ${fmt(cp.annualEntered)}, maximum ${fmt(cp.maxEntered)} at the design temperature (${(Math.round(cp.designT * 10) / 10).toFixed(1)} °C dry bulb)${cf !== 1 ? `; overhead scaled × ${fmt(cf)}` : ''}. Hourly PUE follows the weather between them: lowest ${fmt(1 + Math.min(...cp.coolFrac))}, year's mean ${fmt(1 + cp.coolAvg)}.`));
  if (cp.maxBelowAnnual) out.push(flag('pue-max-below', 'minor', 'Load', `Maximum PUE ${fmt(cp.maxEntered)} is below the annual PUE ${fmt(cp.annualEntered)}: the PUE is held flat at the annual value and the design load uses it too.`));
  if (cp.clampedHours > 0) out.push(flag('pue-clamped', 'minor', 'Load', `The maximum PUE is far above the annual PUE for this weather: in ${cp.clampedHours.toLocaleString('en-GB')} cold hours the overhead would fall below 0 and is held at PUE 1.0, so the year's mean PUE is ${fmt(1 + cp.coolAvg / cf)} instead of ${fmt(cp.annualEntered)}.`));
  return out;
}

// Realism rebuild: one run flag for the plan check and one for the country's rules (replaced after a pooled merge).
function realismRunFlags(plan, rules) {
  const out = [];
  if (plan) {
    const worst = plan.items.some((i) => i.severity === 'major') ? 'major' : plan.items.some((i) => i.severity === 'minor') ? 'minor' : 'info';
    out.push(flag('plan-check', worst, 'Programme', `Plan check: ${plan.items.filter((i) => i.severity !== 'info' || i.id === 'counts').map((i) => i.text).join(' ')}`));
  }
  if (rules && rules.rules.length) {
    const caught = rules.rules.filter((r) => r.caught);
    out.push(flag('country-rules', caught.length ? 'major' : 'info', 'Country rules', `${rules.rules.length} rule${rules.rules.length === 1 ? '' : 's'} for data centres to check in ${rules.country} (in force, adopted, in draft or announced on ${rules.accessed}; ${rules.label})${caught.length ? `: ${caught.map((r) => r.applies).join(' ')}` : ''}. They are listed with the results.`));
  }
  return out;
}

// Power adequacy first (OPEN-QUESTIONS 38): how many options serve every hour; options that do not are ranked last.
// Recomputed over the merged set in a pooled run.
function adequacyRunFlag(options) {
  const nAdequate = options.filter((o) => o.adequacy.adequate).length;
  return flag(nAdequate ? 'adequacy-count' : 'adequacy-none', nAdequate ? 'info' : 'major', 'Adequacy', nAdequate
    ? `${nAdequate.toLocaleString('en-GB')} of ${options.length.toLocaleString('en-GB')} options serve their load in every hour; the other ${(options.length - nAdequate).toLocaleString('en-GB')} rank below them (power adequacy first)`
    : `No option serves its load in every hour: all ${options.length.toLocaleString('en-GB')} are ranked by score, and none is adequate. See the shortfall analysis in the run summary`);
}

// After verification in a pooled run (useCompute): the adequacy count over the verified figures.
export function refreshAdequacyFlag(run) {
  run.runFlags = run.runFlags.map((f) => (f.category === 'Adequacy' ? adequacyRunFlag(run.options) : f));
  return run;
}

// Screening tier note (work package 8): which model produced which figures.
function screeningRunFlag(inputs, rep) {
  return flag('screening-model', 'minor', 'Model', `Screening model on: options dispatched over ${rep.days.length} representative days a year; the best ${inputs.settings.verifyTop} by rank re-run hour by hour for the full year (verified) and every option re-scored. Power adequacy of options not verified is approximate`);
}

// Synchronous run (tests, worker): drains the generator.
export function runModel(rawInputs, opts = {}) {
  const it = runModelSteps(rawInputs, opts);
  let r = it.next();
  while (!r.done) r = it.next();
  return r.value;
}

// Scoring and ranking stage with its log events. `merge` (pool only) is recorded as a progress step.
function scoreAndLog(log, options, inputs, merge) {
  log.start(STAGE.scoring, options.length);
  if (merge) log.progress(STAGE.scoring, options.length, options.length, { step: 'merge', ...merge });
  const scoring = scoreOptions(options, inputs);
  if (scoring.equalWeightsUsed) log.warning(STAGE.scoring, 'equal-weights', 'All weights are 0: equal weights (25 % each) used');
  const nonFinite = options.filter((o) => Object.values(o.metrics).some((x) => !Number.isFinite(x))).length;
  if (nonFinite) log.warning(STAGE.scoring, 'metric-non-finite', `${nonFinite} options have a non-finite axis metric (scored 0 on that axis)`, { options: nonFinite });
  const leader = options.length ? options.reduce((a, b) => (a.rank < b.rank ? a : b)) : null;
  log.end(STAGE.scoring, options.length, options.length, {
    leader: leader ? leader.id : null, leaderScore: leader ? Number(leader.score.toFixed(3)) : null,
    dominated: options.filter((o) => o.dominatedBy).length, equalWeightsUsed: scoring.equalWeightsUsed,
    rankCompliantFirst: !!inputs.settings.rankCompliantFirst, weights: Object.fromEntries(Object.entries(scoring.weights).map(([k, x]) => [k, Number(x.toFixed(6))])),
  });
  return scoring;
}

// Main-thread part of a pooled run: the input-normalisation stage (also gives the input hash used in
// log file names). Workers then repeat stages 1–11 on their slices; mergeRuns adds stage 12.
export function startPooledRun(rawInputs, { t0Abs, onEvent } = {}) {
  const log = createRunLog({ source: 'main', t0Abs, onEvent });
  log.start(STAGE.input, 1, { role: 'pool coordinator' });
  const inputs = normalizeInputs(rawInputs);
  const inputHash = hashInputs(inputs);
  log.end(STAGE.input, 1, 1, { inputHash, engineVersion: ENGINE_VERSION });
  return { log, inputs, inputHash };
}

// Merge slices from a worker pool into one run and score across the full set. Each part carries its
// own event log (part.log); the merged log is ordered by stage, then source (main, worker 0, 1, …),
// then each source's own sequence number, and renumbered 0..N-1.
export function mergeRuns(parts, inputs, opts = {}) {
  const log = opts.log || createRunLog({ source: 'main', t0Abs: opts.t0Abs ?? null, onEvent: opts.onEvent || null });
  const base = parts[0];
  const options = parts.flatMap((p) => p.options);
  const order = new Map(base.orderKeys.map((k, i) => [k, i]));
  options.sort((a, b) => order.get(a.key) - order.get(b.key));
  const merged = { ...base, options };
  const distinct = new Set(parts.flatMap((p) => p.dispatchKeys || [])).size;
  const dispatchRuns = parts.reduce((a, p) => a + p.timing.dispatchRuns, 0);
  merged.timing = { ...base.timing, evaluateMs: Math.max(...parts.map((p) => p.timing.evaluateMs)), dispatchRuns, distinctConfigurations: distinct, workers: parts.length };
  merged.scoring = scoreAndLog(log, options, normalizeInputs(inputs), { workers: parts.length, options: options.length, distinctConfigurations: distinct, duplicatedAcrossWorkers: dispatchRuns - distinct });
  merged.generation = { ...base.generation, valuesNotGenerated: withSiteFitNotes(base.generation.valuesNotGenerated, options) };
  // Layout cache counts summed over the workers (each worker caches its own slice).
  if (parts.every((p) => p.layoutSummary)) {
    const sum = (k) => parts.reduce((a, p) => a + p.layoutSummary[k], 0);
    merged.layoutSummary = { ...base.layoutSummary, cacheHits: sum('cacheHits'), cacheMisses: sum('cacheMisses'), distinctLayouts: new Set(options.map((o) => o.layoutKey)).size, placements: sum('placements'), searches: sum('searches'), maskBuilds: sum('maskBuilds'), solarFills: sum('solarFills'), unplacedBlocks: sum('unplacedBlocks'), relaxedRules: sum('relaxedRules'), workers: parts.length };
  }
  // Adequacy count and shortfall analysis over the whole set (each worker saw only its slice's cooling types).
  merged.runFlags = base.runFlags.map((f) => (f.category === 'Adequacy' ? adequacyRunFlag(options) : f));
  // The plan check over the whole set (each worker saw only its slice).
  merged.planCheck = planCheck(options, normalizeInputs(inputs));
  {
    const fresh = realismRunFlags(merged.planCheck, merged.countryRules);
    merged.runFlags = [...merged.runFlags.filter((f) => f.id !== 'plan-check' && f.id !== 'country-rules'), ...fresh];
  }
  if (parts.every((p) => p.shortfall)) {
    const byId = new Map();
    for (const p of parts) for (const c of p.shortfall.byCooling) if (!byId.has(c.cooling)) byId.set(c.cooling, c);
    merged.shortfall = { ...base.shortfall, byCooling: [...byId.keys()].sort().map((k) => byId.get(k)) };
  }
  // Work package 44: the sizing search over the merged, ranked menu (the app runs it in time slices instead: opts.search
  // false, then searchMergedSteps and appendLogEvents).
  if (opts.search !== false) { const it = searchMergedSteps(merged, inputs, log); let r = it.next(); while (!r.done) r = it.next(); }
  merged.log = mergeLogs([log.events, ...parts.map((p) => p.log || [])]);
  merged.dispatchKeys = undefined;
  return merged;
}

// The sizing search of a pooled run (work package 44), on the main thread after the merge has ranked the menu, as a
// generator so the app can run it in time slices (useCompute.js). Adds the options found, scores the list again and
// brings the run flags, the plan check and the site-fit notes up to date. Returns the run.
export function* searchMergedSteps(run, rawInputs, log) {
  const inputs = normalizeInputs(rawInputs);
  const on = searchOn(inputs);
  const ctx = on ? buildContext(inputs) : null;
  const rep = on && inputs.settings.screeningModel === 'repDays' ? representativeHours(ctx) : null;
  const st = yield* searchStage({ log, ctx, inputs, options: run.options, scoring: run.scoring, skipLayout: !inputs.deliverability.siteFitPenalty, layoutFound: inputs.settings.siteLayoutScope === 'all', rep, modelLabel: rep ? rep.label : FULL_MODEL });
  afterSearch(run, inputs, st);
  return run;
}

// The search's results in a run built outside runModelSteps (the pool): its scoring, its summary and flag, and the parts
// of the run that read every option.
function afterSearch(run, inputs, st) {
  run.scoring = st.scoring;
  run.search = st.summary;
  const flags = run.runFlags.filter((f) => f.id !== 'gen-search');
  const at = flags.findIndex((f) => f.id === 'gen-rules');
  flags.splice(at >= 0 ? at + 1 : 0, 0, flag('gen-search', 'info', 'Generation', searchRunFlagText(st.summary)));
  run.runFlags = flags;
  if (!st.added.length) return;
  run.runFlags = run.runFlags.map((f) => (f.category === 'Adequacy' ? adequacyRunFlag(run.options) : f));
  run.planCheck = planCheck(run.options, inputs);
  const fresh = realismRunFlags(run.planCheck, run.countryRules);
  run.runFlags = [...run.runFlags.filter((f) => f.id !== 'plan-check' && f.id !== 'country-rules'), ...fresh];
  run.generation = { ...run.generation, valuesNotGenerated: withSiteFitNotes(run.generation.valuesNotGenerated, run.options) };
}

// Events logged after a merge (the app's sizing search phase) added to the merged log, numbered on: the search stage is
// the last stage and runs on the main thread only, so this is the order mergeLogs would give.
export function appendLogEvents(merged, events) {
  const n0 = merged.length;
  return merged.concat(events.map((e, i) => ({ ...e, seq: n0 + i, detail: { ...e.detail, wseq: e.seq } })));
}

// Run summary "values not generated" notes for C17 and C18 (§8): when any screened option does not fit,
// the entry says how many, next to its Include control. The choice itself never opens automatically.
function withSiteFitNotes(vng, options) {
  const nNoFit = options.filter((o) => o.siteFit && o.siteFit.status === 'Does not fit').length;
  return vng.map((c) => {
    if (c.id !== 'C17' && c.id !== 'C18') return c;
    const base = c.id === 'C17' ? 'GIS reduces substation footprint.' : 'Double-deck and in-building arrangements reduce genset footprint.';
    const note = nNoFit > 0
      ? `${nNoFit.toLocaleString('en-GB')} option${nNoFit === 1 ? '' : 's'} do${nNoFit === 1 ? 'es' : ''} not fit; ${c.id === 'C17' ? 'GIS reduces substation footprint' : 'double-deck and in-building arrangements reduce genset footprint'}.`
      : `All screened options fit the site. ${base}`;
    return { ...c, note, doesNotFit: nNoFit };
  });
}

function nowMs() {
  return typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
}

// ---- Hooks (null = never filled in here: the tornado and the Monte Carlo live in sensitivity.js and montecarlo.js, the
// report in src/report/, the representative-day tier in dispatch.js and verify.js) ----
export const HOOKS = Object.freeze({
  paretoView, // (run, axes, view) => Pareto view model (pareto.js; trade-off slice). Reads scores, never changes them.
  sensitivity: null,
  scenario: null,
  layout: layoutForOption, // (site, inputs, option) => { blocks, layout, facts, siteFit } (siteapi.js; site slice)
  export: null,
  monteCarlo: null,
  screeningModel: null,
});

// Slim, structured-clone-friendly copy of a run for the UI thread (drops the context and
// per-month arrays; keeps everything the ranked list, scoring and option detail need).
export function slimOption(o) {
  const { firmByMonth, designByMonth, plants, grid, ...sz } = o.sizing;
  const { supplyByMonth, ...ttp } = o.ttp;
  return {
    ...o,
    sizing: { ...sz, grid: { band: grid.band, fullMW: grid.fullMW, shortfalls: grid.shortfalls, cableKm: grid.cableKm } },
    ttp,
    dispatch: { nExplicit: o.dispatch.nExplicit, years: o.dispatch.years.map(({ hourly, ...y }) => y) },
    eco: { ...o.eco, ledger: o.eco.ledger },
  };
}

export function toTransferable(run, mapOption = slimOption) {
  const options = run.options.map((o) => mapOption(o));
  const { ctx, dispatchKeys, ...rest } = run;
  return {
    dispatchKeys,
    ...rest,
    options,
    meta: {
      analysisStart: ctx.inputs.project.analysisStart,
      firstPhaseM: ctx.firstPhaseM,
      lastPhaseM: ctx.lastPhaseM,
      fullGridM: ctx.fullGridM,
      gridCap: Array.from(ctx.gridCap.slice(0, ctx.nMonthsTimeline)),
      country: ctx.country,
      currency: ctx.cdata.currency,
      timelineMonths: ctx.nMonthsTimeline,
    },
  };
}
