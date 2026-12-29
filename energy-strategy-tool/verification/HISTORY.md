# Verification history

Rule set by the owner on 2026-10-15: after every three Haiku checks, one Opus review.
Builder and reviewer: Claude Opus 5.5. Verifier: Claude Haiku 5.5.
Detailed reports from 2026-10-16 onwards are in the per-slice folders next to this file.

## Brief v2 (2026-10-15)

| Step | Model | Result |
|---|---|---|
| Draft | Opus | BRIEF.md, CHANGELOG.md, ASSUMPTIONS.md, OPEN-QUESTIONS.md for a concept-stage optioneering tool |
| Haiku check 1 | Haiku | FAIL: 39 findings (1 high, 20 medium, 18 low). High: the dominance filter hid options automatically, against the brief's own "nothing hidden" principle |
| Revision 2 | Opus | All 39 addressed; nothing hidden or excluded automatically; "recommendation" renamed "plain-English summary" |
| Haiku check 2 | Haiku | FAIL: 22 findings (1 high, 9 medium, 12 low). High: grid import capped by default, read as enforcing a constraint |
| Revision 3 | Opus | All 22 addressed; default grid mode renamed "Show unmet load"; run summary panel added |
| Haiku check 3 | Haiku | FAIL: 17 findings (0 high, 8 medium, 9 low) |
| Opus review (Revision 4) | Opus | 16 accepted, 1 rejected (F-08, years left to the builder by design). Found 8 problems all three checks missed (R4-1 to R4-8), fixed. Brief judged ready for a builder. Open question 18 raised |

## Core slice (2026-10-15, commit b5e4a98)

| Step | Model | Result |
|---|---|---|
| Build | Opus | Inputs, 8760-hour dispatch, option generator, scoring, ranked list. 7/8 tests; test 3 failing |

## Trackable run log and fixes (2026-10-15, commits 38cf521 and 62fff78)

| Step | Model | Result |
|---|---|---|
| Build | Opus | 12-stage run log with JSON/CSV export and progress panel. Test 3 root cause: its sample contained no option that fails resilience. Separate defect fixed: C5 = None named no failing item. 13/13 |
| Haiku check A | Haiku | 13/13; 8 of 8 claims verified; 2 caveats (root-cause wording in BUILD-NOTES; generator.js comment on the sampling cap) |
| Haiku check B | Haiku | FAIL: the single-file build still loaded worker.js at runtime, so it could stall on a phone |
| Fix | Opus | Worker inlined as a Blob URL; asynchronous worker failures fall back to the main thread; both caveats fixed. 14/14 |
| Haiku check C | Haiku | 14/14; inlined worker byte-identical to dist/worker.js; BUILD-NOTES test block verified |
| Opus review | Opus | 11 calls accepted, 0 rejected. Added a watchdog for silent or unstartable workers. Corrected the combination count (57,024 valid + 4 archetypes = 57,028). Recorded two decisions for the owner. 14/14 |

## Pareto trade-off view (2026-10-15, commit 484a042)

| Step | Model | Result |
|---|---|---|
| Build | Opus | Trade-offs tab: frontier, weighted pick, dominance marking, table alternative, keyboard access. 18/18 |
| Haiku check 1 (claims, non-regression) | Haiku | 18/18 tests; 12 of 12 claims verified; engine files unchanged by the slice. Noted: registry view settings not read by the code (hard-coded) |
| Haiku check 2 (brief §12.2) | Haiku | 45 requirements: 19 implemented, 15 partial, 10 deferred, 1 missing (land-take filter); 10 unrecorded deviations incl. a possible infinite-cost dominance bug; AC5 ambiguous |
| Haiku check 3 (browser, accessibility) | Haiku | FAIL: axe colour-contrast (27 nodes, run-progress log); chart reached only after 261 Tab presses (30 after the skip link). No console errors; no horizontal scroll at 375 px |
| Opus review (2026-10-16) | Opus | 98 findings: 92 accepted, 0 rejected, 6 deferred (need site, uncertainty or option-card slices). Contrast tokens fixed; skip link to chart (2 Tab + Enter); settings read from the registry; AC5 pick = rank 1; infinite-cost dominance bug confirmed and fixed (T1/T3 outputs unchanged); browser test suite added. npm test 22/22, npm run test:browser 13/13, axe 0 serious/critical in light and dark. Re-run independently by the orchestrator before commit: same results. Interrupted once by the plan's usage limit and resumed |

## Site slice (2026-10-16/17, branch feature/site-layout)

| Step | Model | Result |
|---|---|---|
| Build | Opus | Six stages (geometry, site model with T2/T4, blocks, auto-layout, site-fit outputs, Site tab with plan, drawing, import, small multiples). Stopped twice by the plan's usage limit and resumed. `npm test` 31/31, `npm run test:browser` 18/18. Checkpoints 87291e3 and 4f386b7 |
| Haiku check 1 (claims, regression, independent invariants) | Haiku | 31/31; 8 of 9 checks verified. Independent checker: 0 invariant violations across 8,000 layouts; baseline comparison reproduces BUILD-NOTES (leaders unchanged; 804 T1 and 719 T3 rank changes). "Failed" check 6b was a verifier-design error: site area legitimately changes residual-PV sizing (§10.4); status alone changes nothing. Found a wrong PPA statement in BUILD-NOTES |
| Haiku check 2 (brief §10) | Haiku | 91 requirements: 63 implemented, 15 partial, 8 deferred, 5 missing (gas connection cost, POC cable length, access-driven roads allowance, carport PV, screen-reader walk-through). 28 deviations, 13 unrecorded. Height rule ambiguous |
| Haiku check 3 (browser, phone, accessibility) | Haiku | Browser suite 18/18; axe 0 violations light and dark; drawing and GeoJSON import work; no console errors. FAIL: desktop horizontal overflow from the "Option shown" select; plan 36 Tab presses after the skip link; B9 never asserts its target (166 ms measured) |
| Orchestrator review of screenshots | Opus | On a phone, results and the plan start ~6,000 px down below the progress panel, log and run summary; header wording on site fit misleading |
| Opus review (2026-10-17) | Opus | 75 findings judged: 40 accepted, 12 rejected, 23 deferred (by build stage). Phone: results first, run details folded (tab bar ends at 813 px); site-fit wording corrected (status has no effect; site inputs act through residual-PV sizing; test 9g); Site tab overflow fixed at 1400 and 1000 px; "Skip to site plan" (3 Tab + Enter); B9 now asserts ≤ 300 ms; POC sets grid cable length and the gas main sets a gas pipe cost; compliant-first covers "Does not fit"; literals moved to §18 records; constrained test fixture corrected. Height rule kept soft (Brief issue 18). T1: leader unchanged (85.9634 → 85.9642), top 20 unchanged, 141 ranks move ≤ 2, capex −€1.63 m on every option; T3 unchanged. `npm test` 32/32, `npm run test:browser` 21/21, axe 0 serious/critical. The safety classifier timed out during this review, so the orchestrator audited it: brief and repository untouched, no new dependencies or network calls, generator.js change limited to stale note text; tests re-run independently with the same results. Open for the owner: T3 cost axis (Brief issue 21) |

## Port from the concept line (2026-10-18, branch feature/port-concept-line)

| Step | Model | Result |
|---|---|---|
| Build | Opus | Dispatch tab (phasing timeline, hourly dispatch, annual balance), tornado Sensitivity tab, bridging-battery timing fix, hosted-page build, loading message; owner decision 2026-10-18 applied (PPA settlement only on delivered energy; undelivered settlement reported as a hedge outside the ledger and score). `npm test` 44/44, browser 29/29 |
| Haiku check H1 (claims) | Haiku | 44/44; 13 claims verified, 2 not verified (2c denominator wording; S2 item-1 scores), 1 failed as a literal check (5c: battery first discharges in month 27, time-to-power counts it from 21). Observations O1–O5 on PPA options that cannot deliver, CFE and market-based carbon, flag wording |
| Haiku check H2 (brief, source fidelity) | Haiku | 44 requirements: 22 implemented, 13 partial, 6 deferred, 3 missing (§12.6 bridging shading and grid-date band; §17 load and bundle size). 7 unrecorded changes |
| Haiku check H3 (browser, hosted page, phone) | Haiku | PASS: 29/29; no overflow at 375 or 1400 px; axe 0 serious/critical; hosted page has no outside requests |
| Fixes after the H checks | Opus | 2c both denominators stated; the 7 changes recorded; §17 measured (JS 184 KB gzipped; inputs operable at 0.3 s, results after the first run at about 16 s); axe needs-review rule identified (`color-contrast`, every node checked); committed single file refreshed (it was still the site-slice build) |
| GitHub CI (first run, Ubuntu runner) | — | FAIL: B14 and B20, Site tab at 375 px scrolled sideways (388 px) with DejaVu Sans, the runner's default font. Fixed: site-fit table cells wrap (`overflow-wrap: anywhere`); checked with three wide fonts |
| Opus review (2026-10-18) | Opus | 57 findings judged: 31 accepted, 3 rejected (5c not a defect, confirmed from the dispatch data; H2 R30/R33 verifier errors), 23 deferred (later stages or owner decisions). 13 found in the review. Fixed: PPA hedge present value printed with the wrong sign on 23 T1 options; hosted page now pure ASCII; a record note. Record corrections (§12.6 deferral reason, B-4 evidence). S2 now verified (98.9963, 73.1602). No number, rank or flag changed on T1, T3 or T1 + BESS + solar. Owner decisions framed: O1 PPA options that can never deliver, O2 CFE and market-based carbon count undelivered volume, O3 flag headline. `npm test` 44/44, browser 29/29. Report: `port/OPUS-review.md` |


## Packaging: Windows program, phone, PWA, GitHub workflows (2026-10-18 to 2026-10-21, branch feature/packaging)

| Step | Model | Result |
|---|---|---|
| Build | Opus | PWA (12 checks), Electron desktop shell (sandbox, CSP, fuses), build script for Windows, macOS and Linux, desktop test (Linux under a virtual display), GitHub workflows (`ci.yml`, `desktop.yml`), READMEs. Fixed on the way: a crash of the Electron download through a proxy (retry in a child process); `rcodesign verify` rejecting every ad hoc macOS signature (own page-hash checker) |
| GitHub CI (first runs) | — | Desktop test failed on the runner (Chromium sandbox blocked by Ubuntu 24.04's user-namespace setting; fixed in the workflow, sandbox kept on). Browser suite found the Site tab scrolling sideways at 375 px with DejaVu Sans (fixed in the app) |
| Haiku check H1-packaging | Haiku | 7 checks: P9 (axe) had silently never run; the desktop program reached the network at start-up (Electron spell-check dictionary download); D6 could not see it; `data:` downloads not bound to the app; checker crashed on malformed input; workflow upload and README details. All fixed or recorded (`packaging/PACKAGING-PROGRESS.md`); new D12 traces every process (negative control: the pre-fix build fails it) |
| Opus review | Opus | Started 2026-10-19; stopped at the weekly usage limit without a report. **Not done** |
| Close-out (owner, 2026-10-21) | Opus | Windows and phone only: Windows program for download, Linux build kept only for the launch test, macOS and Linux downloads dropped; phone = private Claude artifact (updated). D12 false alarm on GitHub (Chromium's send-nothing IPv6 route probe) fixed. Merged to `main` |

## Brief revision 5 and the build handoff (2026-10-21 to 2026-10-22)

| Step | Model | Result |
|---|---|---|
| Revision 5 and handoff documents | Opus | The owner's walkthrough of 2026-10-21 folded into the brief; `docs/BUILD-PLAN.md`, `docs/KNOWN-ISSUES.md`, the decision log, the user guide and `CLAUDE.md` added; `STATUS.md` brought up to date. The guide's tools rebuilt the EPUB (EPUBCheck: no messages) and the PDF (171 pages), and every generator reproduced its stored files |
| Haiku check 1 | Haiku | 12 findings (2 high, 8 medium, 2 low). High: the O1 interim rule was weaker than the decision and the demotion option clashed with principle 5; the tornado's built drivers were listed wrongly. All 12 confirmed against the code and fixed (`brief-v2/CHANGELOG.md`, "Verifier findings (Haiku check, 2026-10-22)") |

## Walkthrough build: work packages 0–10 (2026-10-23)

Reports in `verification/walkthrough-build/`. The owner asked for Haiku checks only, to save usage ("You can run haiku model checks, to save credits"), and waived the Opus review that would follow three Haiku checks ("Don't bother with opus review", 2026-10-23).

| Step | Model | Result |
|---|---|---|
| H1, engine (packages 3b, 4, 5) | Haiku | 1 high, 1 medium, 5 low. High: decision 43 (every technology for bridging) not met by the default C2 set. Medium: CFE in exceedance mode. Fixed on `feature/verification-fixes`; L1 (Seveso store) and L2 (recovery after a natural end) left for the owner |
| H2, inputs, grid, screening, defaults (packages 0, 2, 3, 8) | Haiku | 1 high, 4 medium, 10 low. High: screening carbon outside ±5 % (AC 4). All fixed except L6 (no Grid + export contract input, disclosed) |
| H3, results, PDF, map, currency (packages 1, 6, 7, 9, 10) | Haiku | 2 high, 4 medium, 6 low. High: Russia's outline across 180°; coastal pins. All fixed except L5 (tornado observations, for the owner) |
| Opus review | — | Waived by the owner for this round |

## Engine fixes and new packages: work packages 11–15 (2026-10-24, branch feature/engine-fixes)

| Check | Model | Result |
|---|---|---|
| H4, packages 11–15 (engine fixes, PPA displacement, existing plant, layout scope, archetypes, study files) | Haiku | 0 high, 4 medium, 12 low (33 verified, 15 failed, 7 not verified). Medium: a land-take ceiling hid not-laid-out options; rule (o) wording; stale figures in the guide; Pego product figures not reproducible from the repository. All fixed (`app/BUILD-NOTES.md`, "Fixes after Haiku check H4") |
| Opus review | — | Waived by the owner ("Don't bother with opus review", 2026-10-23) |

## feature/plain-summary (work packages 16 and 17, 2026-10-24)

| Check | Model | Result |
|---|---|---|
| H5, package 16 (plain-English summary) and known issue 21 | Haiku | 1 high, 4 medium, 13 low (50 verified, 20 failed, 4 not verified). High: an edited note written with the Site tab on reached the PDF. Medium: the 250-word limit not enforced with many major flags; "gives up nothing" with one adequate option; hourly CFE called "carbon"; "why it leads" left out the parts favouring #2. All fixed the same day except L13 (the B38 message is the failure message, correct as written); report `plain-summary/H5-summary.md`, fixes in `app/BUILD-NOTES.md` ("Fixes after Haiku check H5") |

## Breakeven table and Monte Carlo: work packages 17 and 18 (2026-10-26, branch feature/verification-h6)

| Check | Model | Result |
|---|---|---|
| H6, packages 17 (breakeven table) and 18 (Monte Carlo) at commit 33f9c1a | Haiku | 0 high, 6 medium, 11 low (43 verified, 20 failed, 5 not verified). Medium: the competitor pool takes six cards (owner, 2026-10-26: keep six; the record was amended); the representative-day caveat too narrow; the robust pick shown on a one-sample margin as "100 %" for both; the breakeven base from the run while the re-runs use the full year; steps over 50 ms; Appendix A without the 7 Monte Carlo records (14 records missing). Fixed after the lead confirmed each against the code, except the 50 ms steps (recorded) and the three points the owner answered on 2026-10-26 (`app/BUILD-NOTES.md`, "Fixes after Haiku check H6"). Report: `verification/breakeven-montecarlo/H6-report.md`; the lead's scripts in `scripts/` |
| Opus review (2026-10-30, `verification/review-h4-h6/OPUS-review.md`) | Opus | 2 high, 4 medium, 6 low (53 verified, 15 failed, 9 not checked). Of 15 Haiku High/Medium "fixed" claims: 11 fixed or settled, 3 partly fixed, 1 not fixed (as recorded). High: the "capex (every line)" driver skips the cooling capex line, so the T1 breakeven "×1.41" flip is false (confirmed by the lead: `evaluate.js` 210–216 bypass `addCapex`); after a Monte Carlo the summary's word limit drops the leader's major permitting flag and the breakevens. Not fixed yet: waiting for the owner |

## Hourly weather (EPW upload and NOAA station years; `main` at 39e2e9b, 2026-10-31, branch feature/weather-review)

| Check | Model | Result |
|---|---|---|
| R1, EPW reader and psychrometrics (`verification/weather/R1-epw-psychrometrics.md`) | Opus | 1 high, 2 medium, 7 low (18 verified, 6 not checked). Psychrometrics within 0.009 K of an independent reference over 12,960 points (except near 0 °C); EPW fields and design-condition fields right on 8 real files. High: with a weather file the design temperature becomes the 0.4 % value, not the hottest hour, without an owner decision |
| R2, NOAA method and pipeline (`R2-noaa-method.md`) | Opus | 1 high, 6 medium, 8 low. High: fills of up to 6 h count as readings, so 6-hourly stations pass as complete and their design values come out about 1 K low |
| R3, integration in the engine, app and Windows program (`R3-integration.md`) | Opus | 0 high, 5 medium, 7 low. Engine sound; study files with a station, contradictory design flags, a chosen station printed as "Entered", desktop build may take a trial or no bundle |
| H-records, records against code (`H-records.md`) | Haiku | 60 verified, 26 failed, 7 not verifiable: station count (11,470 not 10,705), stale "not built" text, workflow described as by hand, a wrong design flag with a station |

Fixed on `feature/weather-fixes` with the owner's decision OPEN-QUESTIONS 115 (known issues 28–32); merged into `main` on 2026-11-02.

## Work package 19: existing gas plants near the site (2026-10-31, branch feature/existing-plant)

| Check | Model | Result |
|---|---|---|
| H1, arithmetic by hand against the engine (`existing-plant/H1-arithmetic.md`) | Haiku | 119 verified, 0 failed, 1 not verifiable (peak PUE from the weather profile). Observations put to the owner (OPEN-QUESTIONS 126, purchase timing fixed) |
| H2, records against code (`existing-plant/H2-records.md`) | Haiku | 86 verified, 7 failed (wording: size, plant count, label, rules l and p), 12 not verifiable. All fixed |
| H3, bundled data and offline (`existing-plant/H3-data.md`) | Haiku | 15 verified, 0 failed, 1 not verifiable. Credit link added |
| Opus review (`existing-plant/OPUS-review.md`) | Opus | 3 high, 9 medium, 10 low. Fixed: 1–11, 13, 14, 16, 17, 19, 22 (known issue 33); accepted: 18, 20; to the owner: OPEN-QUESTIONS 124–130 |


## Realism rebuild (2026-11-11, branch feature/realism-rebuild; merged 2026-11-12)

| Check | Model | Result |
|---|---|---|
| Builder's own checks (`realism-rebuild/SELF-CHECK-2026-11-11.md`) | Builder (Claude Fable 5.2) | Node 121 of 121 (13 new tests, 67 to 79); browser 44 of 44 in four parts (B44 new); study runs on Pego and Eemshaven. Eight faults found and fixed, among them known issue 40 |
| Haiku checks, Opus review | — | **Not run**: they need helper sessions, which the owner did not ask for. To do before a release |

## Numbers audit and realism review (2026-11-14, `main` at 3d34390; recorded on branch feature/audit-findings)

| Check | Model | Result |
|---|---|---|
| Independent audit of the numbers on the T1 run (`numbers-audit-2026-11-14/AUDIT.md`, scripts beside it) | Claude Fable 5.2, finished by Claude Opus 5.5 | Three options rebuilt by hand from the inputs: 81 of 82 figures within 1 % (the 82nd, engine hours, 1.5 %, a simpler minimum-load rule); ranking of the top 20 re-derived exactly; the saved PDF matches the engine in pounds. 29 findings: 6 A (wrong statements or figures a client sees), 9 B (screens or PDF disagree), 9 C (plausibility), 5 D (cosmetic). Known issues 49 to 72; 42 and 45 to 48 confirmed |
| Realism of the top options on T1, Pego (900 and 500 MW) and a private client case (`realism-review-2026-11-14/REALISM.md`, public copy without the private case) | Claude Fable 5.2, finished by Claude Opus 5.5 | "Not yet": one or two of each top five credible, not five. Eight root causes with decisions for the owner (OPEN-QUESTIONS 277 to 284); faults logged as known issues 73 to 77 |
| Fix package | — | Work package 41, to be built before 36 to 40 (owner, "Yes log all of those", 2026-11-14) |

## Work package 41, part 1 (2026-11-22, `feature/correctness-fixes`, not merged)

| Check | Model | Result |
|---|---|---|
| Builder's own checks: Node suite with the new tests 83 to 87; browser checks; T1 before and after (realism on, every combination) | Claude Opus 5.5 (builder) | Node 129/129; browser 45 checks, all pass after B8 was updated for the capex ceiling in pounds (B38's 300 ms timing missed once at 321 ms and passed at 173 ms on the rerun); T1: no LCOE changes, top 60 unchanged, 110 options tier C → B |
| Haiku checks and Opus review | — | Not run: the owner chose to merge without them ("Merge", 2026-11-23) |

## Visual rework, work package 37 (2026-12-07, branch feature/visual-rework, not merged)

| Check | Model | Result |
|---|---|---|
| Builder's own checks: browser checks B19 and B46; screenshots at 1440 px (light and dark) and 375 px (Segoe UI and Verdana) | Claude Opus 5.5 (builder) | B19 and B46 pass after two fixes (B46 now reaches Run details through "Skip to results"; the phone layout was tightened: tabs at 860 px, 929 px with Verdana). Full runs: see `app/BUILD-NOTES.md`, "Visual rework" |
| H1, package 37 against the code and the records (`visual-rework-37/H1-check.md`) | Haiku | 12 items: 9 verified; 3 failed, all minor: neutral badges ("Step down", "Dominated") have no mark (by the design system; the records now say so); the browser checks do not cover Run details opening after warnings or a failed run (Claude's reading in OPEN-QUESTIONS 289 (2), for the owner) or a changed allowance; the records overstated the marks, the screenshots and the test runs (corrected) |

## Visual rework, work package 38 (2026-12-07 and 08, branch feature/visual-rework, not merged)

| Check | Model | Result |
|---|---|---|
| Builder's own checks: Node suite; browser checks B47 (new) and the full run; screenshots at 1440 px | Claude Opus 5.5 (builder) | Node 128/129 on commit 75d0c71: port test 12e's list of colours lacked the new PPA colour; with it added, 12a to 12e pass. Full runs after the H2 fixes: see `app/BUILD-NOTES.md`, "Work package 38" |
| H2, package 38 against the code and the records (`visual-rework-38/H2-check.md`), on 75d0c71 | Haiku | 12 items: 7 verified, 5 failed. Fixed after it: the cards' supply now counts what the engine counts in the timeline's last month (it showed T1's SMR, which arrives a month after the timeline; now "Not in place in Feb 2037: SMR 80 MW (from Mar 2037)"), with the bridging battery, a nearby renewable plant and replacement standby; the takeover part of a name moves into the strategy; B47 checks the leader's firm supply against the Dispatch tab's timeline; wording ("Power adequate", "All pros (n) and cons (m)", "Grid: import other than the PPA", the axis bars named in the card note); records (supply wording, Year 1 to 7, item 7's unbuilt parts, the test runs). Not changed: the late line's "2029-06" beside "Jun 2029" (the realism rebuild's wording, read by B44) and one colour for all firm plant in the In bar |
| Builder's own checks on items 5 to 7: Node suite on item 6 (fe60e81); browser checks B48 and B49 (new) and B1 to B8, B44, B47 | Claude Opus 5.5 (builder) | `npm test` 129/129 on fe60e81; after the H3 fixes Node 12a to 12e 5/5 and browser 12/12 (B1 to B8, B44, B47, B48, B49); details in `app/BUILD-NOTES.md`, "Work package 38" |
| H3, package 38 items 5 to 7 against the code and the records (`visual-rework-38/H3-check.md`), on d12257d | Haiku | 12 items: 8 verified, 4 failed. Fixed after it: a late start in words in a compact row when the sentence above the table does not say it (owner, 2026-11-11); the plan mark's screen-reader words carry the IT powered; the axis heading "Cost · Carbon / Delay · Build." as in the full rows; "Land take ha (Beta)"; "PPA" in capitals in the balance's zero line; B48 checks every row, the late words, "Not dominated", the Columns menu by keyboard and axe in dark; B49 the row's name and score; B47 the grid and PPA bands against the table; Node 12e the balance totals; records (screen-reader wording, the 47-check sentence, stale guide lines, re-taken screenshots called new). Not changed: "One per strategy" sets Dominance to all (deliberate) |
| Sonnet review after H1, H2 and H3 (`visual-rework-38/SONNET-review.md`, scripts and pictures in `sonnet-review/`), on e11f3da; the first review by Claude Sonnet (owner, 2026-12-09: "Just do sonnet reviews instead of opus") | Sonnet | Acceptance tests: 28 verified, 1 failed (card height, left for the owner), 4 not verified; Haiku fixes: 26 fixed, 9 partly, 3 not; new findings 0 High, 3 Medium, 7 Low. Fixed after it (2026-12-09): N-2 (a failed power check in words in compact rows), N-3 (browser check B51, the red case), N-4 (the key), N-5, N-9, N-10; N-6 to N-8 left for package 40; N-1 for the owner. Found while testing: the page was 875 px wide at phone width (screen-reader words in compact rows), fixed |

## Visual rework, work package 39 (2026-12-09, branch feature/visual-rework, not merged)

| Check | Model | Result |
|---|---|---|
| Builder's own checks: `npm test`; browser checks B2 to B5, B7, B9, B11, B19 to B26, B31, B39, B40, B44 to B51 (B50 and B51 new); screenshots at 1440 px and 375 px | Claude Opus 5.5 (builder) | `npm test` 129/129 (after a guard for the synthetic runs of test 8g, which have no cards); browser: B22 and B23 failed at first (the phone-width fault above, then the Sensitivity option list), B48 failed once (a tier glyph tried for N-4 made twelve rows 1,118 px; taken out); after the fixes B22, B23 and B48 pass. B2 to B5, B7, B9, B11, B31, B39, B40 and B50 passed on the build before the review fixes; B19 to B26, B44 to B51 on the build with them. One full run on the final commit is to come with package 40. Details: `app/BUILD-NOTES.md`, "Work package 39" |
| H4, package 39 and the Sonnet review fixes against the code and the records (`visual-rework-39/H4-check.md`), on 3ffb7f3 | Haiku | 13 items: 9 verified, 4 failed. Fixed after it: tornado bar ends with the table's significant figures; B31 counts the rows exactly; B50 compares the leaders' key with the cards by id; "best n % of the options"; a dead style rule; browser logs kept in `visual-rework-40/logs/`. Not changed: B50 reads the dominated grey from the colour setting, not the Canvas |

## Visual rework, work package 40 (2026-12-09, branch feature/visual-rework, not merged)

| Check | Model | Result |
|---|---|---|
| Builder's own checks: Node tests 94 and 95 (new), 30, 52, 53; browser checks B1, B2, B9, B19, B20, B31, B33, B34, B36 to B38, B42, B43, B45, B50 to B52; the PDF rendered and read page by page; the full Node suite and one full browser run on the final build (results in `app/BUILD-NOTES.md`, "Work package 40", and `visual-rework-40/logs/`) | Claude Opus 5.5 (builder) | Test 94 failed at first on the Eemshaven run (the cards left out a connection taken over: Sonnet N-8 confirmed), passes after the fix; B42, B43, B45, B51 and B31 failed at first because the input sections now start closed or the "?" came first, pass after the checks open the section (as a user would) |
| H5, package 40 and the fixes after H4 against the code and the records (`visual-rework-40/H5-check.md`), on 487e54e | Haiku | 12 items: 8 verified, 4 failed (11 failures: dead styles and an import, a weak Node test 95 and B52 measure, logs without their code, wording). All fixed after it (see `app/BUILD-NOTES.md`); the full browser run (51/52) came before the B27 and B48 fixes, which were re-run after; GitHub's run on 487e54e passed. The Sonnet review is due after H6 |
| Sonnet N-1 (card height) closed by the owner's decision, 2026-12-09: "Accept" (OPEN-QUESTIONS 298) | — | The cards keep their height (777 to 826 px at 1440 px) and everything on them |


## Work package 36: equipment classes, editable figures and the catalogue (2026-12-09 and 10, branch feature/packages-36-42, not merged)

No Opus review (the owner's rule of 2026-12-09: Sonnet reviews instead); no Haiku check yet.

| Check | Model | Result |
|---|---|---|
| Builder's own checks: Node tests 96 to 101 (new) and the full `npm test` | Claude Opus 5.5 (builder) | `npm test` 137/137 (2026-12-09, 16:22 to 20:14, this computer; details in `app/BUILD-NOTES.md`, "Work package 36") |
| Full browser run (`npm run test:browser`) on the package's build (6f9621b), this computer (Windows 10, Intel i3-4170, Chromium 141), 2026-12-09 20:17:42 to 21:34:47 | Claude Opus 5.5 (builder) | **47/53 passed.** B9 (weight-change repaint, median 524 ms against the 300 ms bound), B38 (summary after a weight change, 538 ms against 300 ms) and B15 (a Site tab re-run not finished within 180 s; B16's took 165 s) failed here and passed on GitHub, so they are this computer's speed with T1's 10,710 options (74 % more than before the package). B48 (twelve compact rows 1,027 px against 900), B49 (option detail 1,733 px against 1,700) and B51 (one phasing arrow amber) failed here and on GitHub: fixed after it |
| GitHub's checks on 6f9621b (CI run 48395692895, 2026-12-09 20:16 to 20:45 UTC) | GitHub runner | Node suite passed (6 min 39 s); PWA tests passed; browser **50/53**: B48 (1,065 px), B49 (1,845 px) and B51 failed |
| Fixes after the browser runs (2026-12-10): B48, the compact row's variant follows the strategy in one flow and its tags and late start share one line (twelve rows 812 px, 869 px with Verdana, whose letters are as wide as GitHub's DejaVu Sans); B49, each item of "What needs attention" in two lines at most, the whole text on hover and under Flags (detail 1,465 px, 1,504 px with Verdana); B51, each phasing arrow judged by its own building's months late (T1's leader now has one building beyond six months and one within) | Claude Opus 5.5 (builder) | Committed as 3d5e041 |
| Re-run of the checks the fixes touch (`BROWSER_ONLY='^B(31\|47\|48\|49\|51)\.'`), this computer, 2026-12-10 10:13:13 to 10:20:47, on a working copy that also held package 41 part 2 | Claude Opus 5.5 (builder) | **4/5 passed**: B48 (twelve rows 812 px, no sideways scroll at 1440 px), B49 (1,465 px of content), B51 (one arrow red, the other amber, at six months) and B47. B31 failed on a count: Compare shows 20 rows, not 19, because package 41 part 2 adds the row "Last building at full load"; its expected count changes in that package (efbfd11) |


## Work packages 42, 41 part 2, 43 and 44, and version 1.0 (2026-12-09 to 12, branch feature/packages-36-42, not merged)

No Opus review (the owner's rule of 2026-12-09: Sonnet reviews instead). No Haiku check or review of packages 42 to 44 (the owner, 2026-12-12, through the coordinating session: no other agents), except the Haiku source check of package 43's defaults.

| Check | Model | Result |
|---|---|---|
| Package 41 part 2: `npm test`, this computer, 2026-12-10 10:21:53 to 10:36:28, and the re-run of its three fixes (10:41:59 to 10:43:30) | Claude Opus 5.5 (builder) | 136/139, then 4/4 (`app/BUILD-NOTES.md`) |
| Package 43: source check H1 of the building designer's defaults, 2026-12-10 | Claude Haiku | 13 links and 6 claims; six links failed; no default changed (`verification/site-tab-43/H1-source-check.md`) |
| Package 43: Node tests 5d and 104 to 110; browser checks B14 and B55, this computer, 2026-12-12 11:15:08 to 11:22:12 | Claude Opus 5.5 (builder) | 8/8 after a test fix; B14 and B55 passed (axe 0 violations in light and dark) |
| GitHub's checks on 27d0c17 (packages 36, 42 and 41 part 2; CI run 48966772774, 2026-12-12 11:06:37 to 11:39:57 UTC) | GitHub runner | Node suite, build and installable web app passed; browser **53/54**: B44 failed, because it expected T1's step-down card, which decision 288 (a) removes |
| B44 rewritten (f54df40: a step-down card is counted apart and none is expected), this computer, 2026-12-12 15:26:53 to 15:30:34 | Claude Opus 5.5 (builder) | 1/1 |
| GitHub's checks on 84fa902 (version 1.0, with packages 36 and 41 to 43; CI run 48992268565, 2026-12-12 15:34:54 to 16:08:26 UTC) | GitHub runner | **Passed**: Node suite, build, installable web app and every browser check |
| "Desktop builds" run 30 on 84fa902 (48992268600, 2026-12-12 15:34:54 to 15:37:14 UTC) | GitHub runner | Passed on Windows and Linux (the Linux launch test included); artifact `desktop-win32-x64`, 221 MB. Before package 44 |
| Package 44: `npm test`, this computer, 2026-12-12 18:33:56 to 18:49:29 | Claude Opus 5.5 (builder) | **151/151** (before its last four changes) |
| Package 44 after its last changes: `NODE_ONLY` 111 to 115 (18:49:42 to 18:51:31), then 113 and 115 (18:51:47 to 18:53:09) | Claude Opus 5.5 (builder) | 4/5 (a new check in 115 scored one mix on its own scales; fixed to the menu ranking's scales), then 2/2 |
| Package 44: the T1 comparison through both methods (19:05:03 to 19:06:15) | Claude Opus 5.5 (builder) | Leader unchanged; 201 options added, the best at #14; every menu option's figures equal; each menu option's rank move equals the options added above it (`sizing-search-44/COMPARISON-T1.md`) |
| Package 44: browser check B56 (new) alone, this computer (Windows 10, Chromium of the local Playwright), 2026-12-12 19:10:33 to 19:14:48 | Claude Opus 5.5 (builder) | **1/1** (the tag, the detail, the run note, the settings and "Menu sizes only"; axe light and dark) |
| Full browser run (`npm run test:browser`) on 28dc031's build, this computer (Windows 10, Chromium 141), 2026-12-12 19:15:19 to 21:47:07 (the computer slept from about 20:08 to 21:41, during B55) | Claude Opus 5.5 (builder) | **55/56 passed.** B38 failed on time (the summary followed a weight change in 341 ms against the 300 ms bound; this computer's speed, as with package 36; it passes on GitHub). B9's repaint median 299 ms (bound 300). B44 and B56 passed |
| GitHub's checks on 28dc031 (package 44 with B56; CI run 49014957809, 2026-12-12 19:15:16 to 20:02:13 UTC) | GitHub runner | **Passed**: Node suite, build, installable web app and every browser check |
| "Desktop builds" run 31 on 28dc031 (49014957816, 2026-12-12 19:15:16 to 19:17:15 UTC) | GitHub runner | Passed on Windows and Linux (the Linux launch test included); artifact `desktop-win32-x64`, 221 MB, kept until 2027-03-12: the Windows program 1.0 with the sizing search |
| Sonnet review of the December work of 14 and 15 December 2026 (work package 48, step 3; 2615b39 to 2ad3f3a: the Site tab out of Beta, the road round each building, "Buildings on the site", the site picture, no run on opening, Beta wording, route costs removed): `december-work-48/SONNET-review.md` | Claude Sonnet 5.5 (reviewer) | 0 High, 5 Medium, 6 Low; Node suite 153/153 and browser checks B37, B57, B58 pass; Medium: opened study keeps the old run alive (N-1), known issue 78 "fixed" on one-worker evidence (N-2), two screen sentences still say the route costs exist (N-3), a new run drops the Site tab state (N-4), checks moved to T1 with a test-only address in the product (N-5) |

## The campus studies and work package 50 (2026-12-22 and 23)

Reports in `campus-studies-50/`. The test results of the package are in `../app/BUILD-NOTES.md`.

| What was checked | Who | Result |
|---|---|---|
| Two studies of 100, 300 and 800 MW campuses in five countries, on `main` at e0ee89b: `STUDY-portugal-spain-france.md`, `STUDY-gb-germany-app.md` | Two Claude agents | 40 findings, 13 of them High. The arithmetic was right; several leaders were not ones to put to a client |
| Independent review of work package 50 at 98f8c7a: `REVIEW.md` | A Claude agent that built none of it | 11 findings: 2 High, 7 Medium, 2 Low. The owner's whole-campus rule held in every test made |
| Second look at acddaa1 and 86723b7: `REVIEW.md`, last section | The same reviewer | R-03, R-06 and R-09 fixed; the first evidence for R-06 withdrawn. Three new: S-01 High (known issue 103), S-02 Medium (104), S-03 Low |

## The owner's decisions of 28 December 2026 (work package 51)

| What was checked | Who | Result |
|---|---|---|
| The 15 engineer's cases under each delivery rule, on engine 0.7.0: `decisions-2026-12-28/CHANGES.md` | Claude (the builder) | All 15 leaders power the whole campus. Not independent |
