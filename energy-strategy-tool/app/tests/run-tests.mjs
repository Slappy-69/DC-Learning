// Node test script for the core slice. Run: node tests/run-tests.mjs
// Uses only node:assert; prints real numbers. Exit code 1 on any failure.
//
// Tests:
//  1. Per-hour energy balance on a full 8760-h year (recorded hourly arrays), for every archetype
//     and a sample of generated options on T1 and T3:
//       supply (on-site gen + PPA delivered + BESS discharge + grid import) = demand + losses + curtailment + unmet-adjusted
//     stated in the brief's form: supply = demand + losses + curtailment + unmet, where
//       supply   = renewables + PPA + BESS discharge + firm + grid import (incl. grid charging) + unmet (served-by-nobody, counted on supply side)
//       demand   = net facility demand (after absorption-chiller credit and flex)
//       losses   = BESS round-trip losses (charge − discharge − ΔSOC), checked per hour against SOC
//     Implemented as: gen + imports + discharge + unmet = demand + charge + curtailment + export, per hour,
//     plus per-hour SOC recursion soc[h] = soc[h−1] + η·charge − discharge/η, which makes losses explicit.
//  2. Grid connection never resized: every option's grid connection per month equals the offered
//     profile; every hour's physical import ≤ offered capacity in "Show unmet load".
//  3. No option hidden by default: default view shows every screened option; archetypes present;
//     options that do not meet resilience are still shown (exercised by a T1 variant that includes
//     C5 = None, which must fail the 100 % backed-load requirement).
//  4. View filters never change score or rank.
//  5. Extra: determinism (same inputs + seed → identical outputs); exceedance mode removes unmet load.
//  6. Run event log: completeness (every stage has start and end, contiguous seq, stage order),
//     identical content (timestamps excluded) across two runs, worker-pool merge and main-thread
//     fallback, dispatch progress with cache hit/miss, export formats.
//  7. Single-file build (dist/energy-tool-single-file.html, run `npm run build` first): no relative
//     "worker.js" reference and no <script src>, <link href> or other relative file reference; the
//     worker source inlined for the Blob URL is extracted, equals dist/worker.js, parses as
//     JavaScript, and runs one slice in a Node worker_thread.
//  8. Pareto trade-off view (HOOKS.paretoView, src/engine/pareto.js):
//     8a. 2-D Pareto set on a hand-checked example, and on a synthetic screened set scored by the engine.
//     8b. Weighted pick = highest weighted score (checked by hand from axis scores and weights), and it
//         moves when the weights change, with no dispatch re-run (dispatch objects untouched, timed).
//     8c. Dominance marking removes no option from the view or the ranking.
//     8d. Every point in the rendered chart has a matching row in the rendered table alternative.
//     8e. Dominance is marked when the dominated option has an infinite cost (regression for the
//         scoring.js tolerance fix, Pareto review).
//     8f. Every registered view setting (view.*) and run setting (settings.*) is the value the code
//         uses: changing the record changes the behaviour, and a view record with no check fails.
//     8g. AC5: the highlighted pick is the weighted leader (rank 1), the same option as the header
//         leader, with "Rank requirement-compliant options first" on or off; the highest weighted
//         score is marked separately when it differs; a pick that is not drawn says why.
//     8h. Every active view filter is a removable chip; the header filter count matches applyView().
//  9. Site slice (tests/site-tests.mjs): geometry kernel, site model, blocks, auto-layout, site fit, Site tab.
// 10–14. Port slice (tests/port-tests.mjs): bridging-battery timing (10), PPA settlement only on physical delivery
//     and the ledger reconciliation (11), Dispatch tab inspector (12), tornado sensitivity (13), loading message,
//     startup errors and the hosted page (14).
// Browser checks (Canvas drawing, keyboard, table paging, skip links, axe) are in tests/browser-tests.mjs.

import './test-env.mjs'; // first: work package 23's screen-all limit off for the pinned sampled runs
import { referenceT1, referenceT3, runModel } from '../src/engine/index.js';
import { coreTests } from './core-tests.mjs';
import { runLogTests, singleFileTests } from './runlog-tests.mjs';
import { paretoTests } from './pareto-tests.mjs';
import { geometryTests, siteModelTests, blockTests, layoutTests, siteFitTests } from './site-tests.mjs';
import { batteryTimingTests, ppaTests, inspectorTests, sensitivityTests, hostedPageTests } from './port-tests.mjs';
import { betaTests } from './beta-tests.mjs';
import { solarTests } from './solar-tests.mjs';
import { adequacyTests } from './adequacy-tests.mjs';
import { programmeTests } from './programme-tests.mjs';
import { topupTests } from './topup-tests.mjs';
import { splitTests } from './split-tests.mjs';
import { outlookTests } from './outlook-tests.mjs';
import { gridRefTests } from './gridref-tests.mjs';
import { backupTests } from './backup-tests.mjs';
import { bessShortfallTests } from './bess-shortfall-tests.mjs';
import { package4Tests } from './package4-tests.mjs';
import { ppaRuleTests } from './ppa-tests.mjs';
import { cardsTests } from './cards-tests.mjs';
import { reportTests } from './report-tests.mjs';
import { gridContractTests } from './grid-contract-tests.mjs';
import { inputModelTests } from './input-model-tests.mjs';
import { screeningTests } from './screening-tests.mjs';
import { locationTests } from './location-tests.mjs';
import { engineFixesTests } from './engine-fixes-tests.mjs';
import { existingPlantTests } from './existing-plant-tests.mjs';
import { layoutScopeTests } from './layout-scope-tests.mjs';
import { archetypeTests } from './archetype-tests.mjs';
import { studyTests } from './study-tests.mjs';
import { summaryTests } from './summary-tests.mjs';
import { breakevenTests } from './breakeven-tests.mjs';
import { reviewFixTests } from './review-fixes-tests.mjs';
import { weatherTests, stationTests } from './weather-tests.mjs';
import { weatherTmyTests } from './weathertmy-tests.mjs';
import { monteCarloTests } from './montecarlo-tests.mjs';
import { plantTests } from './plants-tests.mjs';
import { pueTests } from './pue-tests.mjs';
import { reportDesignTests } from './report-design-tests.mjs';
import { reportReviewTests } from './report-review-tests.mjs';
import { screenAllTests } from './screen-all-tests.mjs';
import { detailTests } from './detail-tests.mjs';
import { agreedTests } from './agreed-tests.mjs';
import { realismTests } from './realism-tests.mjs';
import { resolveTests } from './resolve-tests.mjs';
import { correctnessTests } from './correctness-tests.mjs';
import { visualReworkTests } from './visual-rework-tests.mjs';
import { equipmentTests } from './equipment-tests.mjs';
import { runRequestTests } from './run-request-tests.mjs';
import { buildingTests } from './building-tests.mjs';
import { sitePictureTests } from './sitepicture-tests.mjs';
import { site3dTests } from './site3d-tests.mjs';
import { leaderSiteTests } from './leader-site-tests.mjs';
import { pricesTests } from './prices-tests.mjs';
import { package50ATests } from './package50-a-tests.mjs';
import { review48Tests } from './review-48-tests.mjs';
import { versionTests } from './version-tests.mjs';
import { searchTests } from './search-tests.mjs';
import { lookTests } from './look-tests.mjs';
import { faultTests } from './fault-tests.mjs';
import { package50bTests } from './package50-b-tests.mjs';
import { package50cTests } from './package50-c-tests.mjs';
import { package50fTests } from './package50-f-tests.mjs';
import { package50dTests } from './package50-d-tests.mjs';
import { getViewBundle } from './view-bundle.mjs';

const START = '2027-01';
const results = [];
let failures = 0;
// NODE_ONLY=<regex> runs only the matching tests (development aid; the full run is the check of record).
const ONLY = process.env.NODE_ONLY ? new RegExp(process.env.NODE_ONLY) : null;
async function test(name, fn) {
  if (ONLY && !ONLY.test(name)) return;
  const t0 = performance.now();
  try {
    const info = await fn();
    results.push({ name, ok: true, ms: performance.now() - t0, info });
    console.log(`PASS  ${name}  (${(performance.now() - t0).toFixed(0)} ms)${info ? `\n      ${info}` : ''}`);
  } catch (e) {
    failures++;
    results.push({ name, ok: false, ms: performance.now() - t0, info: e.message });
    console.log(`FAIL  ${name}\n      ${e.stack}`);
    // On GitHub a failure is also an annotation, which can be read without a login (the log cannot).
    if (process.env.GITHUB_ACTIONS) console.log(`::error title=${name.slice(0, 60).replace(/[\r\n,:]+/g, ' ')}::${String(e.message).slice(0, 600).replace(/%/g, '%25').replace(/\r?\n/g, '%0A')}`);
  }
}

console.log('Running core-slice tests…');
const t1Inputs = referenceT1({ analysisStart: START });
const t0 = performance.now();
const runT1 = runModel(t1Inputs);
const runT1Ms = performance.now() - t0;
console.log(`T1 run: ${runT1.options.length} options screened of ${runT1.generation.totalCombinations} combinations in ${(runT1Ms / 1000).toFixed(2)} s (single thread, ${runT1.timing.dispatchRuns} distinct dispatch runs, ${runT1.timing.dispatchYearsTotal} 8760-h years)`);
const t3Inputs = referenceT3({ analysisStart: START });
const t3s = performance.now();
const runT3 = runModel(t3Inputs);
const runT3Ms = performance.now() - t3s;
console.log(`T3 run: ${runT3.options.length} options in ${(runT3Ms / 1000).toFixed(2)} s`);

const base = { runT1, runT3, t1Inputs, t3Inputs, START };
// 1 to 5. Core slice (tests/core-tests.mjs)
const { runFail, runT1Again } = await coreTests(test, base);
// 6. Run event log; 7. the single-file build (tests/runlog-tests.mjs)
await runLogTests(test, { ...base, runFail, runT1Again });
await singleFileTests(test, base);
// 8. Pareto trade-off view (tests/pareto-tests.mjs)
await paretoTests(test, { ...base, runFail, runT1Ms });

// ---------------------------------------------------------------------------
// 9. Site slice (§10): geometry kernel, site model, blocks, auto-layout, site fit (tests/site-tests.mjs)
// ---------------------------------------------------------------------------
await geometryTests(test);
await siteModelTests(test);
const siteRuns = { runT1, runT3, START, getViewBundle };
await blockTests(test, siteRuns);
await layoutTests(test, siteRuns);
await siteFitTests(test, siteRuns);

// ---------------------------------------------------------------------------
// 10–14. Port slice (2026-10-18): bridging-battery timing, PPA physical delivery, Dispatch tab inspector,
// tornado sensitivity, loading message and hosted page (tests/port-tests.mjs)
// ---------------------------------------------------------------------------
const portRuns = { runT1, runT3, START, getViewBundle };
await batteryTimingTests(test, portRuns);
await ppaTests(test, portRuns);
await inspectorTests(test, portRuns);
await sensitivityTests(test, portRuns);
await hostedPageTests(test);

// ---------------------------------------------------------------------------
// 15. Site tab as a Beta feature (walkthrough, 2026-10-21; AC 27) (tests/beta-tests.mjs)
// ---------------------------------------------------------------------------
await betaTests(test, siteRuns);

// 16. Solar areas and removed choices (OPEN-QUESTIONS 52–54, 2026-10-22) (tests/solar-tests.mjs)
await solarTests(test, siteRuns);

// 17. Power adequacy first (OPEN-QUESTIONS 37–41, 2026-10-22; build plan 3b) (tests/adequacy-tests.mjs)
await adequacyTests(test, siteRuns);

// 18. Ordering from day one and the permitting allowance (OPEN-QUESTIONS 44, 45, 56; build plan 3b) (tests/programme-tests.mjs)
await programmeTests(test, siteRuns);

// 19. Firm generation sized two ways (OPEN-QUESTIONS 58; build plan 3b) (tests/topup-tests.mjs)
await topupTests(test, siteRuns);

// 20. Split bridging plant (OPEN-QUESTIONS 59; build plan 3b) (tests/split-tests.mjs)
await splitTests(test, siteRuns);

// 21. Permitting outlook (OPEN-QUESTIONS 46; build plan 3b) (tests/outlook-tests.mjs)
await outlookTests(test, siteRuns);

// 22. Grid periods and grid-matched phasing (OPEN-QUESTIONS 38; build plan 3b) (tests/gridref-tests.mjs)
await gridRefTests(test, siteRuns);

// 23. Backup per building or pooled (OPEN-QUESTIONS 47, 48; build plan 3b) (tests/backup-tests.mjs)
await backupTests(test, siteRuns);

// 24. Shortfall battery as firm supply (OPEN-QUESTIONS 60; build plan 3b) (tests/bess-shortfall-tests.mjs)
await bessShortfallTests(test, siteRuns);

// 25–27. Work package 4: gensets, load shapes, flexibility and batteries (AC 19, AC 20) (tests/package4-tests.mjs)
await package4Tests(test, siteRuns);

// 28. Work package 5: PPA rules O1–O3 and the PPA tick (AC 21–23) (tests/ppa-tests.mjs)
await ppaRuleTests(test, siteRuns);

// 29. Work package 6: top-five cards, trade-off defaults, weight-change description (tests/cards-tests.mjs)
await cardsTests(test, siteRuns);
await reportTests(test, siteRuns);
await gridContractTests(test, siteRuns);
await inputModelTests(test, siteRuns);
await screeningTests(test, siteRuns);
await locationTests(test, siteRuns);

// 35–37. Work package 11: engine fixes from the Haiku checks and the Pego study (tests/engine-fixes-tests.mjs)
await engineFixesTests(test, siteRuns);

// 39. Work package 12: existing plant near the site, leased (tests/existing-plant-tests.mjs)
await existingPlantTests(test, siteRuns);

// 40. Work package 13: site layout in the run (tests/layout-scope-tests.mjs)
await layoutScopeTests(test, siteRuns);

// 41. Work package 14: archetypes and identical options (tests/archetype-tests.mjs)
await archetypeTests(test, siteRuns);

// 42. Work package 15: study files (tests/study-tests.mjs)
await studyTests(test, siteRuns);

// 43–44. Work package 16: the plain-English summary; known issue 21 (tests/summary-tests.mjs)
await summaryTests(test, siteRuns);

// 45. Work package 17: the breakeven table (tests/breakeven-tests.mjs)
await breakevenTests(test, siteRuns);

// 46. Work package 18: uncertainty by Monte Carlo (tests/montecarlo-tests.mjs)
await monteCarloTests(test, siteRuns);

// 47. Fixes from the Opus review of H4–H6 (tests/review-fixes-tests.mjs)
await reviewFixTests(test, siteRuns);

// 48. Measured hourly weather: EPW upload (tests/weather-tests.mjs)
await weatherTests(test, siteRuns);
await stationTests(test);

// 49. NOAA station years → typical year (tests/weathertmy-tests.mjs)
await weatherTmyTests(test);

// 50. Work package 19: existing gas plants near the site from the bundled list (tests/plants-tests.mjs)
await plantTests(test);

// 51. Work package 20: PUE entered directly in place of the cooling types (tests/pue-tests.mjs)
await pueTests(test, siteRuns);
// 52. Work package 21: the report in the study layout (OPEN-QUESTIONS 141–146).
await reportDesignTests(test, siteRuns);
// 53. Work package 22: the report review (OPEN-QUESTIONS 147–152).
await reportReviewTests(test, siteRuns);
// 54. Work package 23: screen every combination below a limit (OPEN-QUESTIONS 153).
await screenAllTests(test, siteRuns);
// 55. Work package 23: detail kept for the best options only (OPEN-QUESTIONS 154).
await detailTests(test, siteRuns);
// 56 onwards. Work packages 24 to 32: everything agreed in OPEN-QUESTIONS 155–235 (tests/agreed-tests.mjs).
await agreedTests(test, siteRuns);
// 67 onwards. The realism rebuild of 2026-11-11 (OPEN-QUESTIONS 247 onward) (tests/realism-tests.mjs).
await realismTests(test, siteRuns);
await resolveTests(test);
// 83 onwards. Work package 41: correctness fixes from the numbers audit and the realism review (tests/correctness-tests.mjs).
await correctnessTests(test, siteRuns);
await visualReworkTests(test, siteRuns);
// 96 onwards. Work package 36: equipment classes, the engineer's equipment figures and the catalogue (tests/equipment-tests.mjs).
await equipmentTests(test, siteRuns);
// 102. Work package 42: a run only when asked for, and the out-of-date notice (tests/run-request-tests.mjs).
await runRequestTests(test, siteRuns);
// 104 to 109. The building block ported from the owner's artifact; not wired into the run (tests/building-tests.mjs).
await buildingTests(test);
await sitePictureTests(test);
// 118 and 119. The whole site in 3D (site3d-tests.mjs).
await site3dTests(test, siteRuns);
// 145 to 149. The leader's site, made by the run (leader-site-tests.mjs; OPEN-QUESTIONS 350 to 354).
await leaderSiteTests(test, siteRuns);
// 200. The researched prices of December 2026 (prices-tests.mjs).
await pricesTests(test);
await package50ATests(test);
// 111. The program version 1.0 (version-tests.mjs).
await versionTests(test);
// 112 to 115. The sizing search (work package 44) (search-tests.mjs).
await searchTests(test, siteRuns);
// 130–132. Work package 45: the look of the app (automatic phasing, supply stages, the top three's words, the help text).
await lookTests(test, siteRuns);
// 140 to 143. Fixes from the Sonnet review of the work of 14 and 15 December 2026 (tests/review-48-tests.mjs).
await review48Tests(test, siteRuns);
// 150. Faults in the words of the screens (tests/fault-tests.mjs).
await faultTests(test, siteRuns);
// 50b. Work package 50: the ranking, the money and the prices (tests/package50-b-tests.mjs).
await package50bTests(test, siteRuns);
// 220 onwards. Work package 50, builder C: words, PDF and screens after the campus studies (tests/package50-c-tests.mjs).
await package50cTests(test, siteRuns);
// 240 onwards. Work package 50, second phase: what was finished on the joined code (tests/package50-f-tests.mjs).
await package50fTests(test, siteRuns);
// 50d. Work package 50: the fixes after the independent review (tests/package50-d-tests.mjs).
await package50dTests(test, siteRuns);
// 251 onwards. Delivery by the number of units, and equipment available at once (tests/delivery-tests.mjs).
const { deliveryTests } = await import('./delivery-tests.mjs');
await deliveryTests(test);
// 254 to 256. The value of delay by customer, and the tenant's long-stop (tests/customer-tests.mjs).
const { customerTests } = await import('./customer-tests.mjs');
await customerTests(test);
const { streetTests } = await import('./streets-tests.mjs');
await streetTests(test);

const passed = results.filter((r) => r.ok).length;
console.log(`\n${passed}/${results.length} tests passed.`);
console.log(`Timing (single thread, Node ${process.version}): T1 full run ${(runT1Ms / 1000).toFixed(2)} s for ${runT1.options.length} options; T3 ${(runT3Ms / 1000).toFixed(2)} s.`);
process.exit(failures ? 1 : 0);
