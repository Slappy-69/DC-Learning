# Build plan: the walkthrough changes

> **State (2026-10-25):** every package below, 0 to 18 and 3b, is built and in `main` (0 to 15 merged on 2026-10-24, 16 to 18 on 2026-10-25, each with the owner's yes). "Not merged" in the older progress lines was written before those merges.

The owner's walkthrough of 2026-10-21 agreed a set of changes to the tool. This plan breaks them into work packages in the order recorded in the project's handoff note at the end of the walkthrough (`claude/handoff-concept-tool.md` in the owner's Claude project); **The owner confirmed this order on 2026-10-22** (as recorded, 0 to 10) and asked to start package 0. Take the packages in order unless the owner says otherwise.

The specification is `../brief-v2/BRIEF.md` (revision 5). Each package below lists the brief sections, the open questions to ask the owner first, the acceptance tests (brief §21) and the user-guide chapters and mock-ups that show the agreed design. The working rules are in `../../CLAUDE.md`.

## For every package

1. **Read** the brief sections listed, the open questions listed (`../brief-v2/OPEN-QUESTIONS.md`), `KNOWN-ISSUES.md`, and the user-guide chapters listed (`user-guide/src/`). Open the mock-ups listed in a browser (`user-guide/mock/*.html`); they are drawings of the agreed screens, and their layout and wording are illustrative.
2. **Ask the owner** the listed open questions, **one question per message**, in plain words, with the options and what each would mean. Do not assume an answer. Record each answer, with its date, in `OPEN-QUESTIONS.md` and the brief.
3. **Branch** from `main`: `feature/<short-name>`. Push it as work progresses. GitHub runs the checks on every push to a `feature/` branch.
4. **Build and test.** `npm test` and `npm run test:browser` in `app/` must pass. Add tests for each acceptance test listed. Compare T1 results with the "before" export in `user-guide/data/` (a full T1 run of 2026-10-21) and explain every difference.
5. **Verify** (the owner's rule): builder and reviewer Claude Opus, verifier Claude Haiku; after every three Haiku checks, one Opus review. Reports go in `../verification/<package>/` and a line in `../verification/HISTORY.md`.
6. **Record**: update `../STATUS.md` after every completed step, `../app/BUILD-NOTES.md` for defaults, decisions and test runs, and the user guide (move the feature from "Agreed" to "Built", replace its mock-up with a screenshot of the program, update the status table in chapter 56). Rebuild the EPUB and PDF only when the owner asks (`user-guide/README.md`).
7. **Ask before merging** into `main`. Explain what changed in plain words.

## Work packages

### 0. Research the defaults before the first release

- **Goal:** every value labelled judgement or indicative gets a source, year, link and access date, or stays labelled "judgement" with a reason.
- **Scope:** the research list in the decision log (`walkthrough-decisions-2026-10-21.md`, "Open research before first release"); the defaults that chapter 50 of the user guide marks "update suggested" (UK carbon price, hydrogen price, exchange rates, wholesale prices for seven countries, grid carbon for 19 countries, roof PV O&M, battery and gas-turbine capex, wind PPA, genset unit size and lead time, SMR) and the basis for grid carbon; the new country tables (grid availability, connection time, connection capex); the data sources in brief §18.
- **Start from:** user guide chapter 50 (important defaults compared with published values on 2026-10-21, with sources), Appendix B (country data against Ember 2025, wholesale prices and ECB rates), chapter 52 (data sources and APIs), chapter 53 (licences), chapter 59 (references).
- **Ask the owner:** propose each change of a default with its source; the owner approves before the default changes. OPEN-QUESTIONS 26 (density rule) is part of this research.
- **Acceptance:** AC 9 and AC 15 still pass; every changed default has a filled §18 record; Appendix A of the guide is regenerated from the registry (`user-guide/tools/make_appendices.py`).

### 1. Map pin and country setup

- **Brief:** §4, §5.1, §10.2, §18. **Acceptance:** AC 17.
- **Decisions:** location by a pin on a map bundled with the program (OpenStreetMap data in Protomaps PMTiles format, all of Europe, roads level); country from the pin, shown and editable; currency per site from a fixed list; nearest ASHRAE design station named with its distance and flagged; hourly weather from NOAA station records cleaned into a usable year by the app (method to research), or an uploaded EPW file.
- **Ask the owner:** the map licence, attribution and file size found in research (the size adds to the 370 MB program); the ASHRAE licence result; whether weather processing (NOAA cleaning) belongs here or in package 0.
- **Watch:** the Windows program must still make no network connection (packaging check D12 traces every process); the map must load from the program's own files.
- **Mock-up:** `m01-location`. **Guide:** chapters 2, 14, 52, 53.
- **Progress:** built 2026-10-23 on `feature/input-model` (with packages 2 and 8), not merged: OPEN-QUESTIONS 63–65 answered with Claude's recommendations (Natural Earth outlines bundled, ASHRAE not bundled and flagged, weather processing moved to package 0); AC 17 tested. Not built: roads on the map, editable exchange rates, NOAA/EPW weather.

### 2. Input model with flagged defaults (and the Beta switch)

- **Brief:** §2 principles 3 and 10, §3, §5 (all sections), §12.12, §15 "Assumed defaults". **Acceptance:** AC 16, AC 27.
- **Decisions:** only the location and site area are required; the IT load can be estimated from area; the grid values can be "Not known" (country defaults); every value not entered raises an "assumed default" flag on each option that uses it, with its source; an economics section (evaluation periods, WACC with its plain explanation, latest carbon and gas prices with dates, escalation forecasts, revenue options off, currency); the cooling type chosen by the engineer with a typical PUE and maximum demand offered; site area as one number, and the Site tab as Beta (general settings page with the switch, off by default; Beta label; kept out of the ranking and the PDF).
- **Ask the owner:** OPEN-QUESTIONS 21 (which evaluation period scores), 25 (land budget for ground solar and wind with the Site tab hidden), 26 (density rule), 28 (cooling before a choice; comparing types).
- **Started out of order (2026-10-22), on branch `feature/site-tab-beta` while the owner was away ("progress independently on sections without comments"):** the Site tab's Beta switch and AC 27 only. Built: the general-settings switch, the Beta label, site fit out of the ranking, "compliant first" and dominance, and out of the main views when off. Not started: everything else in this package, which waits for its open questions.
- **Code before 2026-10-22:** "Rank requirement-compliant options first" also counted "Does not fit" (`app/src/engine/scoring.js`, `isRequirementCompliant`), and the site layout runs in every run and sets the land for ground solar. With the Site tab as Beta, site fit must not count in the ranking (AC 27); how ground solar gets its land without the layout is OPEN-QUESTIONS 25.
- **Mock-ups:** `m02-knowledge-levels`, `m05-economics`, `m10-settings`. **Guide:** chapters 14–19, 28, 30, 32, 42.
- **Progress:** built 2026-10-23 on `feature/input-model` (from `feature/grid-contract`), not merged: OPEN-QUESTIONS 21, 25, 26, 28 answered with Claude's recommendations (accepted in advance by the owner); AC 16 tested; KNOWN-ISSUES item 6 resolved. Not built: country values for "Not known" grid inputs and dated prices (package 0), currency (package 1), typical PUE beside the cooling input.

### 3. Contracted grid capacity and the fixed grid connection charge

- **Brief:** §5.4, §9.2, §9.4, §9.5. **Acceptance:** AC 14, AC 18.
- **Decisions:** each option has its own contracted grid capacity, set by the engineer (its import limit); one fixed grid connection charge, the same for every option; grid connection capex and reinforcement default 0 with the country value shown for reference, flagged as assumed. Brief revision 5 reads the charge and the capex as one; whether they are is part of OPEN-QUESTIONS 20.
- **Ask the owner:** OPEN-QUESTIONS 19 (how the capacity is set for generated options), 20 (how the charge is entered; islanded options at 0 MW).
- **Code today:** grid connection in `app/src/engine/sizing.js`; the import limit in `dispatch.js` (shared offered profile); the connection capex in `evaluate.js` line 99 (`KNOWN-ISSUES.md` item 7).
- **Guide:** chapters 9, 17, 19, 35, 37, 39.
- **Progress:** built 2026-10-23 on `feature/grid-contract` (from `feature/results-cards`), not merged: OPEN-QUESTIONS 19 and 20 answered with Claude's recommendations (accepted in advance by the owner), 50 built; KNOWN-ISSUES item 7 resolved. AC 14 and AC 18 tested. Not built: editing one option's contracted capacity after the run.

### 3b. Power adequacy (added by the owner, 2026-10-22)

- **Decision:** OPEN-QUESTIONS 37 (the tool's main question: maximise IT load with up to five nines of availability) and 38 (power adequacy first).
- **Scope:** adequacy status per option and an adequacy-first ranking (an owner-made exception to principle 5; options are never hidden); a shortfall analysis stage before generation (temporary and permanent shortfall: when, peak MW, MWh, hours, longest event); options sized to close the shortfall (bridging to the peak temporary shortfall; shortfall-sized batteries with a recharge check; shortfall-sized on-site generation); the IT load the contracted grid supports in each period and a "grid-matched phasing" reference option; unmet load shown as MWh, hours, peak MW and longest event, before and after full connection.
- **Answered (2026-10-22, OPEN-QUESTIONS 39–41):** adequacy is tested against peak site demand (full contracted IT at design-day PUE); zero unmet hours, no tolerance; no availability measure (the owner uses a RAMS model). Still open for this package: the owner's points on option 1 of the example (bridging plant left idle after the grid arrives: rent for the bridge or retire plant into backup; dual-fuel engines; gas turbines), listed in the example file.
- **Also decided for this package (2026-10-22, OPEN-QUESTIONS 42–48):** both bridging alternatives (rent the bridge and own only the permanent gap; or buy and retire the surplus into backup, dual-fuel on HVO where needed), split by what the option owns after the grid; every technology considered for bridging, including gas turbines; long-lead plant ordered from day one, after a six-month allowance only for plant needing significant environmental permitting (IED, Seveso); a permitting outlook (likely, uncertain, unlikely) for those items; one backup technology per building, mixed across the campus allowed; a site-wide pooled backup option ranked with a "client-perceived risk" deliverability item (minor by default, raisable to major).
- **Background:** worked example `docs/examples/example-5x100MW-2026-10-22.md`.
- **Progress (2026-10-23, branch `feature/adequacy-first`, not merged):** part 1, adequacy status, adequacy-first ranking and dominance, the `adequacy-short` flag, the longest unmet event, the grid shortfall analysis and the screens; part 2, ordering from day one with the six-month permitting allowance (OPEN-QUESTIONS 44, 45, 56, 57); part 3, firm generation sized two ways, baseload and top-up (58); part 4, bridging plant split into a kept share and backup (59), which with rented bridging plus a top-up covers both alternatives of 42; part 5, the permitting outlook (46); part 6, the IT the grid supports by period and the grid-matched phasing reference (38, step 3); part 7, backup per building or pooled (47, 48). Part 8: a battery sized to the permanent shortfall on the design day, with a recharge check, counted as firm supply (60). **Package 3b is built.** Left: country differences in the permitting outlook (research, package 0); independent verification of the branch.

### 4. Flexibility and battery logic

- **Brief:** §5.3 (load shape, demand flexibility, battery response), §5.5 (resilience reserve, backup gensets), §8 C12 and C16, §9.2, §9.4, §9.7. **Acceptance:** AC 19, AC 20.
- **Decisions:** load shapes (flat, daily fluctuation, AI training, AI inference) with editable defaults and the sub-hour caveat; flexibility off by default with the full parameter set and a historical analysis of trigger hours; battery response sized by default to cover the trigger hours, with the engineer choosing which of battery size, trigger threshold or hours covered is held fixed; batteries split into a resilience reserve (5 minutes of UPS, always kept) and an economic battery; battery capex in the ledger; gensets tested 6 h a year at a separate 75 % test load; optional primary-power hours, dispatched and costed.
- **Ask the owner:** OPEN-QUESTIONS 33 (C12 and the economic battery), 34 (flexibility in the merit order); the AI load-shape defaults found in research.
- **Mock-ups:** `m03-load-flexibility`, `m04-batteries-backup`. **Guide:** chapters 5, 7, 16, 18, 35, 37.
- **Progress:** built 2026-10-23 on `feature/flex-batteries` (from `feature/adequacy-first`), not merged: AC 19 and AC 20; OPEN-QUESTIONS 33, 34, 61 answered. Not built: autonomy from fuel, batteries or a combination (§5.5). The trigger defaults need real price data (package 1).

### 5. The O1–O3 PPA and carbon rules

- **Brief:** §8 C13, §9.6, §11, §15. **Acceptance:** AC 21, AC 22, AC 23.
- **Decisions:** O1, a PPA that cannot be delivered (no grid, islanded) is flagged and the equivalent no-PPA option is preferred; O2, hourly CFE counts PPA energy only against grid energy used in that hour; O3, two `grid-ppa` flags (import-limited, and other undelivered volume above the load), each with its share of the undelivered volume.
- **Ask the owner:** OPEN-QUESTIONS 22 (how O1 works in the ranking).
- **Code today:** the `grid-ppa` flag in `evaluate.js` `optionFlags()`; CFE in `dispatch.js` (`cfeMWh`) and `evaluate.js` `carbon()`; ranking in `scoring.js`. Background: `../verification/port/OPUS-review.md` section 7.
- **Progress:** built 2026-10-23 on `feature/ppa-rules` (from `feature/flex-batteries`), not merged: O1 as rule (k) (OPEN-QUESTIONS 22), O2, O3, and the PPA tick (49, 62); known issue 13 fixed with the owner's approval.
- **Guide:** chapters 12, 40, 42, 44.

### 6. Results cards and the trade-off chart

- **Brief:** §11 (weight-change description), §12, §12.2, §12.11, §16. **Acceptance:** AC 24 (cards and trade-off parts).
- **Decisions:** the results open on the top five cards (scores, LCOE, carbon intensity, resilience, capex, main flags, assumed defaults with sources, up to three pros and three cons, with the comparison set stated); the trade-off chart defaults to cost (vertical) against carbon (horizontal) with resilience as bubble size and colour, either axis switchable; the effect of each weight change described live.
- **Ask the owner:** OPEN-QUESTIONS 24 (which five; comparison set), 29 (screen structure), 30 (run progress), 35 (repaint target); `KNOWN-ISSUES.md` item 5 (identical options).
- **Mock-ups:** `m06-top5`, `m11-tradeoff`. **Guide:** chapters 13, 22, 24, 45.
- **Progress:** built 2026-10-23 on `feature/results-cards` (from `feature/ppa-rules`), not merged: OPEN-QUESTIONS 24, 29, 30, 35 answered with Claude's recommendations (accepted in advance by the owner); KNOWN-ISSUES item 5 handled by "same results as" marks. Not built: the assumed-defaults list on each card (package 2).

### 7. Compare

- **Brief:** §12.7. **Acceptance:** AC 24 (compare part).
- **Decisions:** up to three options side by side, chosen from the cards or the trade-off chart, with a deep-dive card each; headline figures and the choices on which they differ.
- **Mock-up:** `m07-compare`. **Guide:** chapter 25.
- **Progress:** built 2026-10-23 on `feature/results-cards`, not merged: Compare tab, up to three options from the cards, the options table or the trade-off chart.

### 8. Dispatch views (and the screening tier)

- **Brief:** §9.1, §12.13, §17. **Acceptance:** AC 25, and AC 4 (screening against verification within ±5 %).
- **Decisions:** representative-day screening for every option, full 8,760-hour verification for the top options; dispatch views of any period of the year, for verified options only; every figure says which model produced it.
- **Ask the owner:** OPEN-QUESTIONS 23 (representative-day method; number verified).
- **Watch:** this is the largest engine change. The owner's run time today is 15–20 s for 2,000 options; the brief's targets need the screening tier. The Dispatch and Sensitivity tabs re-run an option and check it reproduces the ranking's figures; keep that check.
- **Guide:** chapters 10, 26, 37.
- **Progress:** built 2026-10-23 on `feature/input-model` (with package 2), not merged: OPEN-QUESTIONS 23 answered with Claude's recommendation (optional, off by default; three day types per month; 10 verified); AC 4 (LCOE within ±5 % on T1) and AC 25 tested.

### 9. Tornado

- **Brief:** §13.3. **Acceptance:** AC 24 (tornado part).
- **Decisions:** a tick-box list of drivers: the seven the decision log names (gas price, grid price, WACC, carbon price, capex, capacity factors, grid connection date) plus additions such as IT load, PUE, battery capex, grid connection capex, evaluation period, escalation, flexibility trigger and generator test hours; the result measured defaults to LCOE, with NPV, carbon and weighted score selectable.
- **Built today:** seven fixed drivers: grid connection date, grid price, grid carbon, gas price, carbon price, WACC and IT load. Capex, capacity factors and the other additions are new.
- **Code today:** `app/src/engine/sensitivity.js`; `KNOWN-ISSUES.md` item 3 affects the grid-price bar.
- **Mock-up:** `m08-tornado`. **Guide:** chapters 27, 46.
- **Progress:** built 2026-10-23 on `feature/results-cards`, not merged: 16 drivers, seven ticked by default, LCOE / NPV / carbon / score. Not built: PPA price, per-technology capex, lead times.

### 10. PDF export

- **Brief:** §12.10. **Acceptance:** AC 26.
- **Decisions:** one PDF, inputs first, results after, saved through a file dialog; no Excel; the Site tab (Beta) is not included.
- **Ask the owner:** OPEN-QUESTIONS 32 (sections and order).
- **Watch:** the program must stay offline; the run log already uses a save dialog (see `../packaging/README.md`).
- **Mock-up:** `m09-pdf`. **Guide:** chapter 29.
- **Progress:** built 2026-10-23 on `feature/results-cards`, not merged: OPEN-QUESTIONS 32 answered with Claude's recommendation; nine sections; written by the app (no library, no network); Windows save dialog with a PDF filter. Not built: the executive summary (§14).

### 11. Engine fixes from the Haiku checks and the Pego study (added 2026-10-24)

- **Why:** the Pego study (revision 3) and Haiku check H1 found defects that bent results: time-to-power rewarding early plant, rented plant paid early, retained plant bought at once, dispatch stopping before full load, plant at minimum load wasting fuel, a gas-dependency flag raised wrongly, running HVO stores missed by the Seveso test, and an ignored grid price adder. The small fixes 1, 2, 3, 8 and 9 were added.
- **Decisions:** OPEN-QUESTIONS 68–76, Claude's recommendations accepted in advance by the owner (2026-10-24).
- **Acceptance tests:** Node tests 35–38 (38: known issue 19, PPA energy displaced by plant at its minimum stable load, OPEN-QUESTIONS 77) (`app/tests/engine-fixes-tests.mjs`); on the old code the minimum-load check finds 1,176 hours importing while curtailing in 24 sampled T1 options, on the new code none.
- **User guide:** chapters 9, 17, 19, 22, 23, 33, 35, 37, 38, 39, 41, 54 and 56.
- **Progress:** built 2026-10-24 on `feature/engine-fixes` (from `feature/verification-fixes`), not merged.

### 12. Existing plant near the site, leased (added 2026-10-24)

- **Why:** known issue 12. The Pego study needed a study build of the tool for the Elecgás CCGT next to the site; the library had no existing plant and sized bridging plant N+1, so two offered units became three.
- **Decisions:** OPEN-QUESTIONS 78–82, Claude's recommendations accepted in advance by the owner (2026-10-24).
- **What:** an input group in section 4; C2 and C4 value "Existing plant (lease)"; rules (l)–(n); exactly the units offered; the lease by the month from a month before first need; a connection-to-the-campus capex line; outside the campus (own consent, own gas supply, not in the IED aggregation, not on the plan); a run flag when ticked but incomplete; the PDF lists the inputs.
- **Acceptance tests:** Node test 39 (`app/tests/existing-plant-tests.mjs`).
- **User guide:** chapters 17, 34, 35, 39 and 56.
- **Progress:** built 2026-10-24 on `feature/engine-fixes`, not merged.

### 13. Site layout in the run (added 2026-10-24)

- **Why:** known issue 20, found when Pego was run on the product with the existing-plant input: the site-layout stage took minutes to hours on a large campus although site fit (Beta) does not change the ranking.
- **Decision:** OPEN-QUESTIONS 83, Claude's recommendation accepted in advance by the owner (2026-10-24).
- **What:** `settings.siteLayoutScope` (auto / all) and `settings.siteLayoutWorkLimit` (20 million block²); above the limit, with the site-fit penalty and compliant-first ranking off, options are "Not laid out" and the Site tab lays out what it shows; an info run flag; the screens show "Not laid out" without figures; the inspector does not compare site fit for such options.
- **Acceptance tests:** Node test 40 (`app/tests/layout-scope-tests.mjs`).
- **User guide:** chapters 19, 28 and 36.
- **Progress:** built 2026-10-24 on `feature/engine-fixes`, not merged.

### 14. Archetypes and identical options (added 2026-10-24)

- **Why:** known issues 4 and 5: archetypes took air cooling when cooling was open, and 37 T1 options repeated another option's results.
- **Decisions:** OPEN-QUESTIONS 84 and 85, Claude's recommendations accepted in advance by the owner (2026-10-24).
- **What:** archetypes take the engineer's cooling, or the open type with the lowest design load; rule (o), heat rejection location only with rooftop solar; "Retain for grid services" out of the default C3 set while its revenue is not modelled.
- **Acceptance tests:** Node test 41 (`app/tests/archetype-tests.mjs`); test 9c sizes its air-cooled reference explicitly.
- **User guide:** chapters 22, 34 and 47.
- **Progress:** built 2026-10-24 on `feature/engine-fixes`, not merged.

### 15. Study files: save and reopen (added 2026-10-24)

- **Why:** OPEN-QUESTIONS 27: without it an engineer cannot return to a study.
- **Decision:** OPEN-QUESTIONS 27, Claude's recommendation accepted in advance by the owner (2026-10-24).
- **What:** `src/engine/study.js` (`studyFile`, `readStudyFile`, `compareWithSaved`, schema `dc-energy-study/1`); "Save study" and "Open study…" in the header; a status line under the header.
- **Acceptance tests:** Node test 42 (`app/tests/study-tests.mjs`); browser check B37.
- **User guide:** chapters 4, 29 and 56.
- **Progress:** built 2026-10-24 on `feature/engine-fixes`, not merged.

### 16. Plain-English summary (added 2026-10-24)

- **Why:** BRIEF §14 and AC 12: a short text that says what the run shows, for the engineer and for the PDF reader.
- **Decision:** OPEN-QUESTIONS 12 and 86–92, Claude's recommendations accepted in advance by the owner (2026-10-24).
- **What:** `src/engine/summary.js` (`plainSummary`, `weightChanges`, `summaryKey`); `src/components/SummaryPanel.jsx` at the top of the Options tab; a Summary page after the PDF cover; the edited note in the study file (`notes.summary`).
- **Acceptance tests:** Node test 43 (`app/tests/summary-tests.mjs`); browser check B38; test 30 now expects the Summary section first. Test 44: known issue 21, found while building it (assumed-default flags missing in pool workers), fixed.
- **User guide:** chapters 22, 29, 44, 54 and 56.
- **Progress:** built 2026-10-24 on `feature/plain-summary` (from `main` after packages 0–15 were merged); merged into `main` on 2026-10-25 with the owner's yes.

### 17. Breakeven table (added 2026-10-24)

- **Why:** BRIEF §13.3: at which driver value the leader loses its place, against which option. It also fills the summary's "what would change the answer".
- **Decision:** OPEN-QUESTIONS 93–97, Claude's recommendations accepted in advance by the owner (2026-10-24).
- **What:** `src/engine/breakeven.js` (`breakevenSteps`, `breakevens`, `breakevenCompetitors`, `nearestFlips`); `src/components/BreakevenPanel.jsx` on the Sensitivity tab; the table in the PDF's section 7; the summary's part 5; three run-setting records (`sensitivity.breakevenCompetitors`, `sensitivity.breakevenDrivers`, `sensitivity.breakevenTolerance`).
- **Acceptance tests:** Node test 45 (`app/tests/breakeven-tests.mjs`); browser check B39.
- **User guide:** chapters 27, 29, 46, 54 and 56; appendix A (three new records).
- **Progress:** built 2026-10-24 on `feature/plain-summary`; merged into `main` on 2026-10-25 with the owner's yes.

### 18. Uncertainty: Monte Carlo (added 2026-10-25)

- **Why:** BRIEF §13.1–13.2: P10/P50/P90 ranges, how often the leader leads, and the robust pick; the summary's confidence part needs them.
- **Decision:** OPEN-QUESTIONS 98–104, Claude's recommendations accepted in advance by the owner (2026-10-25).
- **What:** `src/engine/montecarlo.js` (`monteCarloSteps`, `monteCarlo`, `latinHypercube`, `triangular`); `evaluateOption` takes `rep` (representative days) and `skipLayout`; `notLaidOut` moved to `sitefit.js`; `src/components/UncertaintyPanel.jsx` on the Sensitivity tab; the header strip, the summary (parts 1 and 4) and the PDF (section 7); seven records `uncertainty.*`.
- **Acceptance tests:** Node test 46 (`app/tests/montecarlo-tests.mjs`); browser check B40.
- **User guide:** chapters 13, 22, 27, 29, 46, 54 and 56; appendix A.
- **Progress:** built 2026-10-25 on `feature/plain-summary`; merged into `main` on 2026-10-25 with the owner's yes.

### 19. Existing gas plant near the site, in the analysis (added 2026-10-31)

- **Why:** the owner, 2026-10-31: "I want the app to use local assets as more and more gas plants get decommissioned from the grid and can be used to data centres … They should be part of the analysis." Work package 12 handles one plant, typed in, leased; the owner wants every suitable plant near the site found and explored in every way it could be used.
- **Research:** `docs/research/existing-plant-2026-10-31.md`.
- **What (draft, to be settled by the decisions):** (1) buy as well as lease, with purchase price and refurbishment; (2) taking over the plant's grid connection when it closes; (3) a closure date and remaining life; (4) several plants per study; (5) a list of European gas plants bundled at each release, with the plants near the site proposed automatically. The generator makes options for each plant and each way of using it, ranked with the new-build strategies; every value taken from the list or a default is flagged with its source.
- **Decisions:** OPEN-QUESTIONS 116–123, all answered by the owner on 2026-10-31.
- **User guide:** chapters 17, 34, 35, 39 and 56 (as for package 12), and the research note.
- **Acceptance tests:** Node test 50 (`app/tests/plants-tests.mjs`, 50a–e).
- **Progress:** research done, decisions taken and built 2026-10-31 on `feature/existing-plant` (owner's go-ahead the same day); verified the same day (`verification/existing-plant/`: three Haiku checks and an Opus review); the review's findings fixed and its seven owner decisions (OPEN-QUESTIONS 124–130) built by 2026-11-02 (choices C21 two ways, C22, rules (q) and (r), bought whole, data-centre plants left out, five times the cap with plants). Merged into `main` on 2026-11-02 with the owner's yes.

### 20. PUE entered directly, in place of the cooling types (added 2026-11-02)

- **Why:** the owner, 2026-11-02: "I want to ditch the cooling options and let the user set up PUE and max PUE." Found in a real study: a cooling-energy factor calibrated on the synthetic weather gave a different peak PUE when the Windows program swapped in the nearest NOAA station, and with a zero grid margin the ranking turned over. Engineers usually have the client's PUE figures, not a cooling type.
- **What:** choice C8 and `load.coolingApproach` removed, with the evaporative, DLC and immersion types; new inputs `load.pueAnnual` (default 1.3) and `load.pueMax` (default 1.5), both judgement; hourly PUE = 1 + a + b × s(h) from the air-cooled curve, set so the weather year averages the annual figure and the design hour reaches the maximum (`engine/profiles.js`, `pueProfile`); critical load for backup and heat rejected at the maximum PUE; no cooling capex delta; optional WUE (`load.wue`); one white-space density (`load.densityKWm2`, 1.5); no CHP absorption-chiller credit (flag `tech-chp-no-credit`); the "PUE" driver scales both overheads; run flags `pue-entered`, `pue-clamped`, `pue-max-below`; `load.ancillaryFrac` default 0 (OPEN-QUESTIONS 140, to confirm).
- **Decisions:** OPEN-QUESTIONS 131–139, answered by the owner on 2026-11-02 ("A" for the hourly shape, then "Do 1 to 9" of Claude's list); 140 Claude's default, confirmed by the owner the same day. Point 10 of the list (mapping old study files' cooling types to PUE values) was not chosen: an old study opens on the PUE defaults with the standard "left out" message.
- **User guide:** chapters on load and building inputs and the PUE model (see `docs/user-guide/README.md`).
- **Acceptance tests:** Node test 51 (`app/tests/pue-tests.mjs`); tests 24, 32, 41, 44, 47a, 50, 25–27 and the run tests updated for the single PUE profile.
- **Progress:** built 2026-11-02 on `feature/pue-inputs`; merged into `main` on 2026-11-02 with the owner's yes ("Go ahead with the merge"), with work package 21. Not verified by Haiku (paused by the owner, 2026-11-02). Row 140 confirmed by the owner the same day.

### 21. The PDF report in the layout of the study report (added 2026-11-02)

- **Why:** the owner, 2026-11-02, after the first study for a real project: "I want the app reports to look more like your reports", then "Everything really" to the list: answer-first front page, charts, short sections with the inputs at the back, recommendations. The PDF of work package 10 ran to 23 pages, mostly tables of inputs and defaults, with one chart.
- **What:** `report/pdf.js` gains Times (body) beside Helvetica, "**bold**" runs in paragraphs, numbered lists, headline-figure tiles, a letter-spaced kicker, paths for charts, a rule-above section heading. `report/report.js` rebuilt: front page; sections 1–8 with figure 1 (IT handed over, facility load at design and grid import by month, the gap shaded), figure 2 (present value of net cost of each strategy's best option against waiting for the grid) and figure 3 (tornado); appendices A–G. `engine/recommend.js`: recommendations by fixed rules. Report details (question, prepared for, prepared by) in inputs section 1, kept in the study file (`notes.report`).
- **Decisions:** OPEN-QUESTIONS 141–146, all answered or confirmed by the owner on 2026-11-02.
- **User guide:** chapter 29 (the PDF report).
- **Acceptance tests:** Node test 52 (`app/tests/report-design-tests.mjs`); test 30 and the summary test 43 updated for the new order.
- **Progress:** built 2026-11-02 on `feature/report-redesign` (on top of `feature/pue-inputs`); merged into `main` on 2026-11-02 with the owner's yes ("Go ahead with the merge"), a fast-forward to c6b63f5. Rows 142–146 confirmed by the owner the same day. Not verified by Haiku (paused). The owner will come back to the report's content ("We'll come back to the report").

### 22. Report review (added 2026-11-02)

- **Why:** the owner's review of the work package 21 sample, from Claude's tick-box list, then "Make the app report more like something you've created" (OPEN-QUESTIONS 147).
- **What:** study-style front figures; one plain line per flag (`report/plain.js`, `flagHeadline`), the full wording in Appendix F; plain input names (`INPUT_NAMES`) and only the inputs that apply (`inputApplies`); four new figures (programme timeline, LCOE build-up, energy by source each year, carbon each year) and a new section 5, "Energy and carbon over the years" (nine sections now); call-outs on figure 1; new recommendations (consents, fuel store, gas supply, backup) and budgets; Appendices B, F and G shortened.
- **Decisions:** row 147 answered by the owner; 148–152 Claude's defaults, for the owner to confirm.
- **User guide:** chapter 29.
- **Acceptance tests:** Node test 53 (`app/tests/report-review-tests.mjs`); tests 30 and 52 updated.
- **Progress:** built 2026-11-02 on `feature/report-review`; merged into `main` on 2026-11-06 with the owner's yes ("Merge"), a fast-forward to 2817d2d after GitHub's checks passed on it.

### 23. Screen every combination below a limit (added 2026-11-06)

- **Why:** the trial of 2 November 2026 (`docs/research/local-search-trial-2026-11-02.md`): the 2,000-option sample missed the best option on T1 and T3. The owner chose "Screen all below a limit" (OPEN-QUESTIONS 153).
- **What:** `settings.screenAllBelow` (default 20,000): a run screens every valid combination up to it, and samples up to the generation cap above it; 0 always samples. Shown in the run settings and in the Choices panel's projected count. The Node test suite sets 0 (`tests/test-env.mjs`) so its pinned sampled runs keep their figures; test 54 checks the new path on T3.
- **Effect on T1:** all 17,344 combinations are screened (about 50 s on one thread instead of 17 s); the leader becomes the best of every combination (gas engines kept as prime with diesel backup in the trial).
- **Acceptance tests:** Node test 54 (`app/tests/screen-all-tests.mjs`); the browser checks run T1 with the default.
- **Memory** (owner 2026-11-06, "Keep detail for the top 2,000", OPEN-QUESTIONS 154): with T1 screened in full the page held about 1 GB and a re-run crashed it. The best 2,000 options keep their full detail; the others keep the figures the ranking and the views read, and are rebuilt when shown (`engine/detail.js`, Node test 55). T1: 1,033 MB to 287 MB.
- **Progress:** built 2026-11-06 on `feature/screen-all`; Node 97/97, browser 43/43, GitHub's checks passed; merged into `main` the same day with the owner's yes ("Merge").

### 24 to 32. Everything agreed in OPEN-QUESTIONS 155–235 (added 2026-11-08)

The owner, 2026-11-08, 00:04 local: "Update the app with everything we've discussed and agreed that wasn't implemented yet. Go uninterrupted. Update the windows app too." So no questions between packages; where a decision left a small point open, Claude takes the cautious reading, flags it on screen and logs it in `OPEN-QUESTIONS.md` (rows 236 onwards) for the owner to confirm. Built in this order on `feature/agreed-decisions`, pushed after each package; not merged into `main` without the owner's yes. The Windows program is built from the work branch by the "Desktop builds" workflow.

| # | Package | Decisions |
|---|---|---|
| 24 | Grid charges, levies and data centre tax rules: country adder = network + levies where both are published and clear; per-MW grid charge tick (unticked) on contracted MW, taken out of the adder when ticked; GB residual as a lump sum; Germany's flat-load discount tick; data centre tax flags, normal rate by default with a reduced-rate tick (FR, GB); Latvia flag; Ireland double-count and price-calibration flags | 160–165, 201–205, 216–218, 233 |
| 25 | Defaults batch 3: grid cable cost by voltage band (ACER 2026); gas pipe €2.08 m/km; gas price from the World Bank monthly series; gas and carbon escalation from the World Bank outlook then TYNDP 2026; engine minimum load 30 % kept as judgement; agency values "2015 €" | 226–232 |
| 26 | Country rules: takeover flag by country and "export is not import"; Ireland's large energy user flag and de-rated test; Great Britain's commitment fee tick | 155, 198, 199, 206–215 |
| 27 | Engineer's comment on a flag: one option or the flag type; mitigated; lowered severity changes the score; printed beside the flag | 170–176 |
| 28 | Nearby plants from the results: first run without plants; drop box on the results; re-run with the plant; "Nearby plants" settings section shown only once a plant is ticked | 156–158, 179, 193 |
| 29 | New plant uses: A private wire, B supply contract, C plant keeps selling, D standby and flexibility income; committed-output flag | 159, 161, 166–169, 177–178, 180, 188–192 |
| 30 | Renewable plants near the site from powerplantmatching, German turbines grouped into farms, engineer sets size and distance | 194–196, 219–221 |
| 31 | Simple first run and a "?" on every parameter (starter set of technologies, first-run inputs, T1 example numbers) | 181–187 |
| 32 | Utility map warnings: seven utilities, warnings only; "no open data bundled" where nothing is bundled | 200, 222–225, 234–235 |

- **Acceptance tests:** each package adds Node tests in `app/tests/` and keeps the existing suites passing; `STATUS.md` records each package as it lands.
- **Progress:** see `STATUS.md`.

### 34. The realism rebuild (added 2026-11-11; merged 2026-11-12)

- **Why:** the ranking study and the review of the option set (2026-11-11): the leading options were ones no developer would build (rented sets kept for 20 years, plant bought with nothing to do, dates no plant could meet). The owner: "I'm happy to go through the rebuild"; "Building starts late, this will need to be highlighted though"; then "fix all of that above and add anything else you think it's worth it… I give you carte blanch in decision. Just make it more realistic. Also look up country new rules for DC that just came in or are planned for the future" (OPEN-QUESTIONS 247).
- **What:** buildings start when their power and standby are ready (248); a consent step and lead times of 2026 (249); buildability tests and tiers (250); the ranking in groups, the cards as strategies with a ladder, the summary (251); generation rules R1 to R3 and gas turbines as firm plant (252); the plan check and the country rules for data centres (253). One run setting turns it all off. Limits: 255.
- **Decisions:** all Claude's under the owner's carte blanche, each reversible, none assumed to be the owner's own. The latest acceptable start: 24 months, set by the owner on 2026-11-12 (OPEN-QUESTIONS 257).
- **Acceptance tests:** Node tests 67 to 79 (`app/tests/realism-tests.mjs`); browser check B44; with the rebuild off the 108 earlier tests pass unchanged (test 77).
- **Description and study results:** `docs/REALISM-REBUILD-2026-11-11.md`.
- **Progress:** built 2026-11-11; Node 121 of 121, browser 44 of 44 (in four parts). **Merged into `main` on 2026-11-12** with the owner's yes, "Merge into main when everything is passing and ready" (2026-11-12, 09:39 local), after GitHub's checks passed. No Haiku or Opus round. The user guide has a note only.

### 36. Equipment classes, editable equipment figures and the equipment catalogue (added 2026-11-13; built 2026-12-09; merged into `main` 2026-12-12)

(Work package 35, the condition resolver, is recorded in `STATUS.md` and OPEN-QUESTIONS 258–259.)

- **Why:** the research on equipment makers, sizes, costs, delivery times and rental companies (`docs/research/generation-equipment-2026-11.md`, notes in `docs/research/generation-equipment-2026-11-notes/`): the app's equipment figures were too cheap and too fast, and one class blended machines that differ by a year or more in delivery.
- **What:** (a) the class split (OPEN-QUESTIONS 263): new records for high-speed gas engines, heavy-duty combined-cycle turbines (firm plant only) and rented HVO; the choices C2 and C4 and the starter set updated; saved studies mapped as row 263 says. (b) The default figures of row 268 and the rental price of row 266, each with its source, range and note in `defaults.js` and `app/BUILD-NOTES.md`, and in chapter 50 of the user guide. (c) An "Equipment" section in the inputs, folded shut, with every class figure editable and flagged when changed (267). (d) The SCR flag (264) and the step-load battery flag (265). (e) The catalogue: a bundled data file of named models with their figures and source links, a best-fit step after the run (262), the rental providers by country (269), a panel in the option detail and a section in the PDF report.
- **Questions to ask first:** none open. Claude's readings made during the build go in OPEN-QUESTIONS as "Claude's reading", each reversible.
- **Acceptance tests:** Node tests from 83 (class split and old-study mapping; edited figures reach the ledger and are flagged; the two flags; best fit ranks and rules out as row 262 says; no option figure changes when the suggestions are made); a browser check for the Equipment section and the suggestions panel; the existing suites pass.
- **Progress:** decisions recorded 2026-11-13 on `feature/equipment-plan`. **Built 2026-12-09** on `feature/packages-36-42` (Node tests 96 to 101, numbers 83 to 95 being taken; browser check B53); Claude's readings in OPEN-QUESTIONS 299; merged into `main` 2026-12-12.

### 37. Visual rework, phase 1: foundations (added 2026-11-13; built 2026-12-07 on `feature/visual-rework`, merged into `main` 2026-12-09 with the owner's yes)

**For all four packages, 37 to 40 (the visual rework):**

- **Source:** the owner accepted seven of Claude's eight improvements (OPEN-QUESTIONS 270), asked for an app-wide review (271) and took all of its suggestions (272 to 275). The review: `docs/visual-rework/PROPOSAL.md`, with mock-ups in `docs/visual-rework/shots/`, today's screens in `docs/visual-rework/evidence/` and the first round's pictures in `docs/visual-rework/first-round/`. The mock-ups are drawings made from the T1 run's numbers, not code; their layout and wording are illustrative.
- **The rule:** layout, drawing and wording only. No figure, rule or ranking changes; nothing is hidden, demoted or resized (brief §2, principle 5). Every default keeps its flag and its source; every chart keeps its table.
- **Order:** 37 first (the others use its colours, status marks and type sizes), then 38, 39 and 40. Each can be built, checked and merged on its own.
- **Effort** as the review gives it: S up to a day, M two to four days, L a week or more (Claude building, including tests).
- **Known issues 45 to 48** (found by the review) are not part of the rework. Known issue 45 sits in the options table that package 38 redraws; ask the owner before fixing any of them.
- **Acceptance tests, every package:** (1) the T1 run gives the same ranked list, LCOE, NPV, carbon and flags before and after (the engine is not touched, so the Node suite passes unchanged except where it reads the screens); (2) `npm test` and `npm run test:browser` pass, with the browser checks updated where element names change; (3) the axe check passes in light and dark; (4) contrast: white text on the grid blue (`#2a78d6`) is 4.4 to 1, just under 4.5 to 1, so labels on blue are 14 px bold or larger, or the blue is one step darker; dark ink on orange and yellow; (5) colour is never the only signal: each status has a mark and a word, each chart has names on it, a key and a table; (6) keyboard use stays (folded sections open and close by keyboard; panels hold focus and give it back); (7) the Windows program still makes no network connection (check D12): system fonts only, nothing downloaded.
- **Records when built:** `STATUS.md`, `app/BUILD-NOTES.md`, the user guide (chapters and mock-ups, package 40), and a new `app/dist/energy-tool-single-file.html` copied over `energy-tool-single-file.html`.

**Package 37:**

- **Why:** the owner's comment on point 4, "I think the graph is just difficult to read" (OPEN-QUESTIONS 270); red is used for gas, for 380 kV lines and for "late", so it no longer means "problem"; the tabs start 6,197 px down the Options tab.
- **What:**
  - (1) **Phasing chart, alternative A** (OPEN-QUESTIONS 272; `docs/visual-rework/shots/01-phasing-chart-A-stacked-supply.png`): stacked blocks in plain colour, the part in use full colour and the spare pale, names and MW on the blocks; opens on the build period with a switch to the whole study; two milestone lanes (supply events; buildings); the late start as an amber arrow; the tightest month called out. A power gap stays a red block. Alternative B (`02-phasing-chart-B-headroom-and-lanes.png`) is kept for reference only.
  - (2) **Design tokens** (`docs/visual-rework/shots/13-design-system.png`): one colour per technology (gas orange, standby grey, fuel cells violet, PPA green: OPEN-QUESTIONS 275), five status levels each with a mark and a word, six type sizes, six spacing steps, shared cards, tables, buttons and flags, as named values in `styles.css`, with dark-mode values. "Late" amber inside the 24-month window, red only beyond it; the plan check stays red (OPEN-QUESTIONS 273). A default not yet verified is a hollow amber ring beside its label, its source on hover and in the detail.
  - (3) **Results first** (accepted points 1, 2, 7 and 8; `docs/visual-rework/shots/11-overall-results-screen.png` and `12-overall-results-screen-1280.png`): the clearer header (status pill, Run button, study buttons grouped); the verdict panel and the map card side by side (OPEN-QUESTIONS 274); run progress, run summary and the run notes folded into one "Run details" line, which opens by itself during a run or when the run has warnings; the eight-box header strip goes (its content moves into the verdict, the header pill and Run details).
- **Questions to ask first:** none open (answered in OPEN-QUESTIONS 272 to 275).
- **Acceptance tests (besides the common ones):** "spare" and "tightest month" match the chart's own table (for the option in the mock-up: July 2029, 5.9 MW spare); the chart's Table button and its arrow-key read-out still work; an option late inside the window shows "Late" in amber with its mark, one beyond it in red; Run details is reachable by keyboard and opens by itself while a run is in progress or has warnings (as accepted on 2026-12-08, OPEN-QUESTIONS 289 (2): during a run, after a failed run, or when the run has a caution or problem note not shown elsewhere on the page; T1's five warnings do not open it); at 1440 × 900 the verdict, the map and the tabs are on the first screen.
- **Effort:** items 1, 2 and 3 each M: about 6 to 12 days in all.
- **Risk:** item 1 low to medium (the chart part is shared with the hourly chart, and browser checks read its parts); item 2 medium (it touches every screen; contrast to re-check; dark mode needs its own values); item 3 low.
- **Files likely to change** (checked against `app/src` on 2026-11-13): `app/src/styles.css`; `app/src/components/StackChart.jsx`, `DispatchView.jsx` (the phasing chart, and where firm plant gets its hatch today); `Realism.jsx` (the "Late" badge, `LateBlock`), `FlagNotes.jsx`, `TopFive.jsx`, `RankedList.jsx`; `site/SitePlan.jsx` (the hatch patterns, which the dispatch charts share; the Site tab stays Beta and must keep working); `App.jsx` (header, header strip, run notes), `RunProgress.jsx`, `RunSummary.jsx`, `SummaryPanel.jsx`, `MapPicker.jsx`, and `InputsPanel.jsx` (correction to the review: the map is drawn inside the inputs panel today, so the map card on the results needs it too); `app/tests/browser-tests.mjs`.
- **Progress:** recorded 2026-11-13; built 2026-12-07 by Claude Opus 5.5 on `feature/visual-rework` (commit ec1ea1a and later); **merged into `main` on 2026-12-09** with the owner's yes. Readings taken while building: OPEN-QUESTIONS 289. Records: `app/BUILD-NOTES.md` ("Visual rework"), `verification/visual-rework-37/`.

### 38. Visual rework, phase 2: the screens used most (added 2026-11-13; built on `feature/visual-rework` on 2026-12-07 and 08, merged into `main` 2026-12-09 with the owner's yes)

The common points, rule and tests are under package 37.

- **Card height, decided 2026-12-09** (OPEN-QUESTIONS 298): the owner accepted the built height (777 to 826 px at 1440 px, Sonnet review N-1); nothing moves off the cards.
- **Why:** the strategy cards are 808 to 932 px tall, mostly sentences; the options table shows five rows a screen and runs 1,544 px wide in a 1,008 px space; the option detail is 4,007 px tall, opens about 2,000 px below the card clicked and runs off the right edge; the hourly chart hides PPA (67 % of the year for the option in the review) inside the grid band.
- **What:**
  - (4) **Strategy cards** (accepted point 3; in `docs/visual-rework/shots/11-overall-results-screen.png`): the name split into strategy (bold) and variant (small); the supply bar and timeline in the new colours, the planned date as a dashed ring; status marks in one row; three figures; one "+" line and a count of conditions. Everything else moves to the detail. About 400 px tall.
  - (5) **Options table** (`docs/visual-rework/shots/04-options-table.png`): compact rows (strategy and variant, score with four small bars, LCOE, capex, carbon, first power → full load, four status marks, flag counts); twelve rows a screen, no sideways scroll at 1440 px; a fact true of every row said once above the table; one search box, one three-way switch, "Filters" and "Columns" menus; a Compact / Full switch brings back today's rows. Below 1,360 px the inputs column narrows and one column moves into the Columns menu. Nothing hidden or reordered: every badge stays as a mark with a hover text.
  - (6) **Option detail** (`docs/visual-rework/shots/08-option-detail.png`): a panel the width of the results column; at the top, name, score, status marks and five key figures; section tabs; Overview with "what it is" (energy mix bar, plant list) and "what needs attention" (major flags first); score make-up and cost by period. Everything else keeps today's content, folded, one click away. About 1,500 px.
  - (7) **Hourly dispatch and energy balance** (`docs/visual-rework/shots/03-hourly-dispatch-and-energy-balance.png`): PPA as its own green band above grid import, from the columns already in the hourly table ("Grid to load", "PPA delivered"); plain colours with names on the bands; one row of controls; a bar for the week's energy mix; the 100-word explanation behind "How to read this chart". Energy balance: an In bar and an Out bar, then a short table with shares; the zero rows fold into one line.
- **Questions to ask first:** none on the design (OPEN-QUESTIONS 270 to 275). Ask the owner whether known issue 45 (the LCOE column in euro under a "£/MWh" header) is fixed with this package: the mock-up shows the pound figures.
- **Acceptance tests (besides the common ones):** sorting, paging and filters give the same rows in the same order as today; the Compact / Full switch shows today's rows; every badge reachable as a mark with hover text; Node test 55 (`app/tests/detail-tests.mjs`, light records rebuilt when the detail opens) and the "Add comment" buttons on flags still work; the detail panel holds keyboard focus and gives it back; the PPA band plus the grid band equal today's grid band hour by hour; the energy balance totals are unchanged.
- **Effort:** item 4 S to M, item 5 M, item 6 L, item 7 M: about 10 to 17 days or more.
- **Risk:** items 4 and 7 low (7 low to medium: shared chart part); items 5 and 6 medium (several browser checks read the table; the PDF takes some text from the same places as the detail).
- **Files likely to change** (checked 2026-11-13): `app/src/components/TopFive.jsx` and `Realism.jsx` (the cards take their tier, IT and late badges from it); `RankedList.jsx`, `FilterChips.jsx`, and possibly `app/src/engine/view.js` for the Compact / Full view setting (a view setting, not an engine change); `OptionDetail.jsx`, `FlagNotes.jsx`, and `ParetoView.jsx` and `CompareView.jsx` (correction to the review: the detail also opens from these two, not only from `RankedList.jsx`); `StackChart.jsx`, `DispatchView.jsx`; `app/src/styles.css`; `app/tests/browser-tests.mjs`.
- **Progress:** recorded 2026-11-13. Built on 2026-12-07 and 08 by Claude Opus 5.5 on `feature/visual-rework`; **merged into `main` on 2026-12-09** with the owner's yes: item 4 (the cards: strategy and variant, supply in the timeline’s last month on one scale, dates on one axis, status marks together, three figures, the first pro, counts, every pro and con one click away) and item 7 in part (the PPA band, the week's energy bar, "How to read this chart", In and Out bars for the energy balance). Item 7 finished on 2026-12-08 (names on the bands, the controls in one row, the balance with shares and its zero lines folded). Item 5 built on 2026-12-08: compact rows by default with a Compact / Full switch, one tool row (search, All / Not dominated / One per strategy, Filters, Columns), facts true of every row on the page said once above the table, no sideways scroll at 1440 px (1,006 px) and twelve rows in 816 px; below 1,360 px the inputs column narrows and the axis bars start in the Columns menu (browser check B48). Item 6 built on 2026-12-08: on the Options tab the detail opens as a panel over the results column that holds the keyboard focus and gives it back; on top the name, score, status marks and five key figures; section buttons; an overview (what it is, what needs attention, the score’s make-up, cost by period); everything else in eight folds, one click away; 1,421 px for T1’s leader with the folds closed (4,007 px before); on the Trade-offs tab and in Compare the detail stays under the chart or table, with the same layout (browser check B49). Known issue 45 was fixed in package 41, part 1 (merged 2026-11-23), so its question no longer applies. Records: `app/BUILD-NOTES.md` ("Work package 38"), `verification/visual-rework-38/`.

### 39. Visual rework, phase 3: the analysis tabs (added 2026-11-13; built 2026-12-09 on `feature/visual-rework`, merged into `main` 2026-12-09 with the owner's yes)

The common points, rule and tests are under package 37.

- **Why:** the plan check's key fact (building 1 cannot start on time in any option) is in its second sentence; the Sensitivity tab is 3,085 px with the driver list before any result and 75 "no flip" entries in the breakeven table; Compare gives 19 rows the same weight, 9 of them identical; the trade-off chart draws 6,170 dots at one weight.
- **What:**
  - (8) **Plan check and run notes** (`docs/visual-rework/shots/07-plan-check-and-run-notes.png`): a four-row timeline (planned date, earliest start, the slip in red); the cause in one line; one bar for how the options split (on T1: 3,841 late inside the window, 1,716 beyond it, 613 not powering every building); the eight run notes fold into Run details (package 37).
  - (9) **Sensitivity** (`docs/visual-rework/shots/06-sensitivity.png`): titles that state the finding; tornado with the input value and LCOE at each bar end, the swing in a column, the drivers behind a menu; breakevens with a dot for "no change", amber cells for the changes of leader and the nearest ones in a line above; Monte Carlo as a "leads / top three" bar and a score range line, the leader and the steadier pick marked.
  - (10) **Compare** (`docs/visual-rework/shots/05-compare.png`): choices first, then result, cost, carbon, programme and risk; rows that differ in bold with the best marked (lowest cost and carbon, highest score, earliest full load; a marking only); identical rows grey, "same for all three"; a switch shows every row as today.
  - (11) **Trade-off chart** (accepted point 5; `docs/visual-rework/first-round/point-5-a-tidier-trade-off-chart.png`): faded grey dots, the five leaders numbered with a key; the control rows folded into one; the key uses the status marks.
- **Questions to ask first:** none open (OPEN-QUESTIONS 270 to 275).
- **Acceptance tests (besides the common ones):** every table stays one click away; the tornado and the trade-off chart keep their keyboard use; Compare's switch shows all 19 rows; the "best" mark never changes an order; the weight-change repaint check (300 ms, OPEN-QUESTIONS 35) still passes with 6,170 points.
- **Effort:** items 8 and 10 S to M, items 9 and 11 M: about 6 to 16 days.
- **Risk:** low, except item 11 medium (canvas drawing; keyboard movement between 6,170 points).
- **Files likely to change** (checked 2026-11-13): `app/src/components/Realism.jsx` (`PlanCheck`), `RankedList.jsx` (correction to the review: it draws the plan check, about line 132), `App.jsx` (the run notes); `SensitivityView.jsx`, `BreakevenPanel.jsx`, `UncertaintyPanel.jsx`; `CompareView.jsx`; `ParetoChart.jsx`, `ParetoView.jsx`; `app/src/styles.css`; `app/tests/browser-tests.mjs`.
- **Progress:** recorded 2026-11-13; **built 2026-12-09** by Claude Opus 5.5 on `feature/visual-rework`; **merged into `main` on 2026-12-09** with the owner's yes ("Merge", 14:28 local): items 8 to 11 as above (the plan check's flag lines keep the engine's words; the Monte Carlo shows all 20 rows). New browser checks B50 and B51 (B51 for the Sonnet review's N-3). Records: `app/BUILD-NOTES.md` ("Work package 39"), `verification/visual-rework-39/`.

### 40. Visual rework, phase 4: consistency and the edges (added 2026-11-13; built 2026-12-09 on `feature/visual-rework`, merged into `main` 2026-12-09 with the owner's yes)

The common points, rule and tests are under package 37.

- **Why:** the PDF has its own colours (orange is the facility load on page 3 and on-site plant on page 8); with every section open the inputs column is 16,964 px tall and settings live in four places; the full-screen map opens on all of Europe; the user guide's mock-ups show the old screens.
- **What:**
  - (12) **PDF report** (`docs/visual-rework/shots/10-pdf-report-page.png`): the same technology colours and status marks as the screens; the leader's phasing figure drawn as on the Dispatch tab; existing figures keep their content, only colours, labels and keys change; figure 1 keeps grid blue, load as the black line and the gap shaded. Times and Helvetica stay. The PDF fonts cannot draw ✓ or ▲ (the writer prints "yes" and "x" today), so the marks are drawn as small shapes.
  - (13) **Inputs column and settings** (accepted point 6; `docs/visual-rework/shots/09-general-settings.png` and the left column of `11-overall-results-screen.png`): the six first-run fields, then each section as one closed line showing its main values; "?" beside the labels; a side panel that gathers today's settings (Site tab Beta switch, display currency, "Sample above cap", rows per page) plus the Compact / Full choice, with Load T1 example and Reset to defaults moved into it. Checked on 2026-11-13: the app has no colour theme switch (the styles follow the computer's light or dark setting; no code sets a theme), so none is added.
  - (14) **Full-screen map and the user guide**: the map opens zoomed to the site; the layers panel closed until asked for; sources behind "About this map"; the voltage colours stay (engineers know them from grid maps; the key says so); the site ring changes from red to dark ink. The user guide mock-ups (`docs/user-guide/mock/m06` to `m11`) and chapters updated to match what is built.
- **Questions to ask first:** none open (OPEN-QUESTIONS 270 to 275). Rebuild the user guide's EPUB and PDF only when the owner asks.
- **Acceptance tests (besides the common ones):** the three report test files pass, updated for layout and page count; the PDF's colours and marks match the screens'; the settings panel holds focus while open and gives it back on close; every setting that exists today is reachable in the panel; the full-screen map opens on the pin.
- **Effort:** item 12 M, item 13 M, item 14 S for the map and M for the user guide: about 7 to 13 days.
- **Risk:** item 12 medium (three report test files check layout and page count); item 13 low to medium (focus handling); item 14 low.
- **Files likely to change** (checked 2026-11-13): `app/src/report/report.js` (its colour list, `MIX`) and `app/src/report/pdf.js` (correction to the review's paths: the report code is in `app/src/report/`); `app/tests/report-tests.mjs`, `report-design-tests.mjs`, `report-review-tests.mjs`; `app/src/components/InputsPanel.jsx`, `Field.jsx` (the "unverified" tag), `Help.jsx`, `App.jsx` (General settings, header buttons); `RankedList.jsx` and `ParetoView.jsx` (correction to the review: "rows per page" sits under both tables); `MapPicker.jsx`; `app/src/styles.css` (the site ring, `--m-ring`); `docs/user-guide/` (chapters and `mock/m06` to `m11`, including `m09-pdf.html`).
- **Progress:** recorded 2026-11-13; **built 2026-12-09** by Claude Opus 5.5 on `feature/visual-rework`; **merged into `main` on 2026-12-09** with the owner's yes ("Merge", 14:28 local): items 12 to 14 as above, with these readings: the rows a page are shown in the panel with their source but not set from the screen (a registry view setting today); the currency shown and "Sample above cap" moved from the inputs into the panel; Load T1 example and Reset to defaults moved there from the "More actions" menu, which is gone; the remaining mock-ups (m06 to m11) were replaced by screenshots and deleted. Also from the Sonnet review: the cards' supply with a grid connection taken over (N-8, Node test 94). New tests: Node 94 and 95, browser B52. Records: `app/BUILD-NOTES.md` ("Work package 40"), `verification/visual-rework-40/`.

### 41. Correctness fixes from the numbers audit and the realism review (added 2026-11-14; part 1 built 2026-11-22 and merged into `main` 2026-11-23; part 2 built 2026-12-09 and merged into `main` 2026-12-12; the wider design points stay open)

- **Why:** two independent reviews of 2026-11-14 (`verification/numbers-audit-2026-11-14/AUDIT.md`, `verification/realism-review-2026-11-14/REALISM.md`; OPEN-QUESTIONS 276). The engine's arithmetic checks out (81 of 82 hand-checked figures within 1 %), but some statements a client reads are wrong, some screens disagree with each other and with the PDF, and the engine generates one kind of impossible option. The owner: "Yes log all of those" (2026-11-14), with this package to come before the other work, because client reports go out now.
- **What:**
  - Wrong statements and figures a client sees: known issues 49 ("full load" and "on the programme"), 50 (a bridge with no bridging duty), 51 (the PDF's comparison with waiting), 52 (gas plant dispatched at base-year prices; changes figures), 53 (the "Step down" card rule).
  - Screens and the PDF disagreeing: 45 (euro under "£" in the options table and the tornado axis), 46 (capex filter in euro), 47 (euro in flag texts), 48 and 54 (Site (Beta) flags counted in Compare, the cards and the PDF comparison), 55 (Appendix E years), 56 (the summary's group name), 57 (the PDF's ranking rule), 58 (order against shown score: a note), 59 (carbon-price help text).
  - Faults in what is generated: 73 (the same plant bought twice: a twin-plant generation rule), 76 (temporary bridge land counted as permanent).
- **Questions to ask first:** OPEN-QUESTIONS 285 (full-load wording), 286 (bridge naming), 287 (dispatch with each year's prices), 288 (step-down card rule), one at a time. The rest are fixes with one obvious answer.
- **Acceptance tests:** the audit's list (`AUDIT.md`, "Tests that would have caught the A and B findings", 14 tests) as Node and browser tests; a twin-plant test on the Pego study (no option uses a plant and its twin); a temporary-land test; the existing suites pass, with expected changes listed. Re-run the audit's hand calculation (`verification/numbers-audit-2026-11-14/scripts/`): figures move only where 52 says (carbon and run hours of gas options; LCOE by about 0.1 %). Show the owner the PDF's first page and the T1 cards before and after.
- **Effort and risk:** about a week of building (M to L). Medium risk: the PDF wording, three report test files and several browser tests change; 52 changes figures in every gas option.
- **Files likely to change:** `app/src/engine/evaluate.js`, `dispatch.js`, `sizing.js`, `cards.js`, `generator.js`, `summary.js`, `scoring.js`, `countryrules.js`; `app/src/report/report.js`, `plain.js`; `app/src/components/RankedList.jsx`, `SensitivityView.jsx`, `CompareView.jsx`, `TopFive.jsx`, `InputsPanel.jsx`; tests in `app/tests/`; the user guide where wording changes.
- **Not in this package** (decisions needed first): the realism review's design changes (OPEN-QUESTIONS 277 to 284) and the plausibility points (known issues 60 to 66, 70). Cosmetic points 68, 69, 71 and 72 go with the visual rework.
- **Progress:** recorded 2026-11-14; merged into `main` 2026-11-15 (records only). **Part 1 built 2026-11-22** on `feature/correctness-fixes` (owner: "Build the current work package and leave the questions for later", "Use opus 5.5 for the build"): known issues 45 to 48, 51, 54 to 59, 73 (rule R4) and 76; Node tests 83 to 87 (`app/tests/correctness-tests.mjs`). Part 1 merged into `main` 2026-11-23 (owner: "Merge"). **Part 2 built 2026-12-09** on `feature/packages-36-42` (merged into `main` 2026-12-12), with the owner's answers of 2026-12-09 to OPEN-QUESTIONS 285 (c), 286 (a), 287 (c) and 288 (a) (Claude's recommendations, accepted): known issues 49 (two months: supply ready for the full design load, last building at full load), 50 (a bridge with no bridging duty named for what it is), 52 (a note on gas plant hours and carbon; no figure changes) and 53 (the step-down card rule); Node test 103; readings OPEN-QUESTIONS 302. Pushed 2026-11-23 with the owner's yes to push access; GitHub's checks on 8b91c51 passed (CI run 45191417105).

### 42. Run only when asked: a "Run simulation" button and an "out of date" notice (added 2026-12-08; built 2026-12-09 on `feature/packages-36-42`; merged into `main` 2026-12-12)

- **Source:** the owner's request of 2026-12-08 (OPEN-QUESTIONS 290), passed on by the coordinating session during the visual rework build.
- **Why:** today a run starts by itself 0.35 s after every input change (`app/src/useCompute.js`: a `useEffect` on the inputs with a 350 ms settle delay; BRIEF §12). The owner wants the engineer to change several inputs and then run once.
- **What:**
  - No automatic re-run when an input changes. A run starts only when the engineer presses **Run simulation** (the header's Run button, `#run-now`, built in package 37; its hover text changes to match). The first run when the app opens, and the run after "Load T1 example", "Reset to defaults" or opening a study file: ask the owner (below).
  - When an input has changed since the run on screen, a notice says so, for example: **"Results out of date: inputs changed since the last run. Press Run to update."**, and the header pill changes from "Results up to date" to an "out of date" state with a mark and a word (never colour alone). The old results stay on screen, unchanged, until Run is pressed.
  - Keep the Run button and the "Results up to date" pill as the mock-ups show them (`docs/visual-rework/shots/11-overall-results-screen.png`).
  - Layout and behaviour only: no figure, rule, ranking or threshold changes.
- **Questions to ask first:** (1) whether the app still runs by itself once when it opens and after "Load T1 example", "Reset to defaults" or opening a saved study (where the results on screen would otherwise belong to other inputs); (2) whether the PDF export, Compare and the Sensitivity tab may use results that are out of date, with the notice repeated, or ask for a run first. Settings that change only the view (filters, display currency, rows per page, the Site tab Beta switch) need no run today and need none after.
- **Acceptance tests:** changing an input starts no run (the status pill and the run counter stay; no worker starts); the notice appears at once and names the change as unrun; the results on screen are the earlier run's, figure for figure; pressing Run starts one run with the current inputs and the notice goes when it finishes; changing an input back to its value at the last run clears the notice, or says it is still out of date (ask the owner which); a failed run keeps the notice; the keyboard reaches the Run button and the notice; axe passes in light and dark; the browser checks that wait for a run after an input change (for example B42, the EPW upload; B46, the Run button) press Run first; the Node suite is unaffected (the engine is not touched).
- **Effort and risk:** S to M. Low to medium risk: many browser checks change an input and wait for the re-run, and they must press Run instead; the study file and the "Run details" panel must not start runs by themselves.
- **Files likely to change:** `app/src/useCompute.js` (start a run only on a run request), `app/src/App.jsx` (the Run button, the pill, the notice, the saved study and the example loader), `app/src/styles.css`, `app/tests/browser-tests.mjs`; `app/BUILD-NOTES.md`; the user guide's chapters on running a study; BRIEF §12 (the "results update automatically" rule) with an "as built" note.
- **Progress:** recorded 2026-12-08; the two questions answered 2026-12-09 (OPEN-QUESTIONS 300: the app runs by itself on opening, after "Load T1 example", "Reset to defaults" and opening a study, and not otherwise; the PDF, Compare and Sensitivity may use out-of-date results with the notice repeated; the notice clears when the inputs match the last run again). **Built 2026-12-09** on `feature/packages-36-42` (merged into `main` 2026-12-12): `src/runState.js` (the rules), `useCompute.js` (runs only on a request), `App.jsx` (the request on opening, Load T1, Reset and opening a study; "Run simulation"; the pill, the notice and its repeats), `report.js` (the PDF notice); Claude's readings in OPEN-QUESTIONS 301. Tests: Node test 102; browser check B54 (new) and B14 to B16, B33, B36, B42, B43, B51 and B53 press "Run simulation" after their changes. The owner: do not merge without a yes.

### 43. The Site tab rework: the building designer (added 2026-12-10; built 2026-12-10 on `feature/packages-36-42`; merged into `main` 2026-12-12; out of Beta 2026-12-14)

- **Source:** the owner's decisions of 2026-12-08 (OPEN-QUESTIONS 291 to 297; `docs/planning/SITE-TAB-REWORK-PLAN.md` and `SITE-TAB-DESIGN-NOTE.md`, written by the coordinating session) and the order of row 295 (after 37 to 40 and 42; before the sizing search). The calculation was ported on `feature/site-building-calc` (commit 12c8273), merged here with its tests renumbered 104 to 109.
- **What:** the artifact "Data centre building block" designs the buildings in the Site tab, for space planning only (row 296): no cost, score, rank or PDF page changes, and no run is needed. One type for the campus (row 293); the IT load, the campus load and the site area from the main inputs, one building per phase (rows 292 and 297). Five views: "Campus layout" (the tab as before) and the designer's "Building" (3D and plan), "Area schedule", "Plant and checks" and "Compare with today's tool". Every check is a flag. Every default checked against its source before the build (row 294): `verification/site-tab-43/H1-source-check.md`.
- **Acceptance tests:** Node tests 109 (only the Site tab reads the module; the worker does not carry it) and 110 (buildings from the phases, the artifact's campus for T1, uneven phases noted, a small site flagged with every building drawn, one type, the main inputs' values not enterable, the source check's labels, no run and no hash change, kept in a study); browser check B55 (the five views, the 3D view turns, a changed value marked and no out-of-date notice, the type change asks first, the tables and checks, axe light and dark).
- **Progress:** built 2026-12-10 to 12 (Claude's readings: OPEN-QUESTIONS 303). Merged into `main` 2026-12-12.

### 44. The sizing search: options sized by a search beside the menu (added 2026-12-12; built 2026-12-12 on `feature/packages-36-42`; merged into `main` 2026-12-12)

- **Source:** the owner's choice of option B for OPEN-QUESTIONS 2 and the five design decisions A to E (2026-12-08; `docs/planning/SIZING-SEARCH-PLAN.md`, written by the coordinating session); the order of row 295 (after the Site tab rework); the count limit's first value, 2,000, labelled "a setting to be tuned" (passed on by the coordinating session, 2026-12-12).
- **What:** after the menu is screened and ranked, a compass search sizes the best technology mixes again: the battery's power and hours, the PPA coverage, and the shares of the solar and of the turbines that the menu fits. Each size goes through the run's own per-option chain and ledger. For each mix, up to three sizes that rank above its best menu size join the list, marked "sized by search". The menu's options all stay, unchanged, as the cross-check. Two run settings: "How options are sized" (the search, or menu sizes only) and "Search count limit (a setting to be tuned)". Engine version 0.5.0.
- **Acceptance tests:** Node tests 112 (the sizes travel in the choice vector; menu keys, ids and names unchanged; the sizing reads every size), 113 (T1 with a count limit of 150: the menu whole and unchanged; each size found ranks above its mix's best menu size on the menu's scales, sits on the grid and re-evaluates to the same figures; the count limit holds; the flag, the summary and the log), 114 (the worker pool and the app's path give the same list as the one-thread run) and 115 (the settings, the records, the screens and the PDF; with every option laid out, the sizes added are laid out); browser check B56 (the tag with what changed on hover, the option detail's paragraph, the run note, the two run settings, "Menu sizes only" and a run giving the menu alone; axe light and dark). The comparison run of T1 through both methods: `verification/sizing-search-44/COMPARISON-T1.md`.
- **Progress:** built 2026-12-12 (Claude's readings: OPEN-QUESTIONS 304). No Haiku check or review (the owner: no other agents). Merged into `main` 2026-12-12.

### 45. The look of the app: tabs along the top, calmer results, a supply diagram (added 2026-12-15; agreed by the owner 2026-12-16, "Do 45"; built on `feature/app-look`; merged with the release of 2026-12-19 (`feature/release-2026-12-19`; the owner's yes, 2026-12-19: "Follow your recommendation in all 37"))

- **Source:** the owner, by voice, 2026-12-15 (OPEN-QUESTIONS 313): "I'm really not quite happy with the way that app is looking at the moment". He said this package will grow as he adds more; it is a write-up only until he agrees it.
- **What, so far:**
  1. **Tabs along the top**, like an office program's ribbon (for example Site, Load, Grid, … Results). Each tab fills the whole screen below it, in place of today's narrow inputs column on the left and the results on the right, so the inputs get as much room as the results.
  2. **Calmer results.** Less at once. The results open with the **top three** options side by side (the owner: if the customer does not like the first, there is something else there), each with a plain line on what it is, its cost per MWh and why it ranks where it does. Everything else sits one click deeper.
  3. **A supply diagram, not tied to the Site tab:** a simple single-line style drawing with boxes for the grid, the engines (with their number and size), the batteries and the campus, and arrows between them, shown for each stage over the years (for example engines bridging until the grid arrives, then retired or kept on standby), so the story is told by the drawing rather than by sentences. The owner: the wording of the results is hard to follow today, with the engines bought for bridging and then retired as the example.
  4. **Help text that explains** (OPEN-QUESTIONS 315). Each "?" says, in plain words, what the input is and how the calculation uses it (for example, which cost or which check it feeds, and what a higher value does). The decision history (dates, OPEN-QUESTIONS numbers, who agreed what) comes out of the help; it stays in the records and the source list. Today the help repeats each default's note, which is often that history. This is a writing job across every input on screen.
  5. **Number of buildings, with automatic phasing** (OPEN-QUESTIONS 316). At the top of the load inputs, beside the IT load (for example 1,500 MW), the user picks the number of data centre buildings. The phasing then fills itself: one phase per building, each with the IT load divided by the number of buildings. A tick box lets the user edit the phases by hand; left unticked, the phasing stays automatic. The same number of buildings is the number of copies the Site tab places (package 46).
- **Questions for the owner before the build** (one at a time): for item 5, how the phase dates are set, the most buildings allowed (the phasing table holds 10 today) and what happens to hand edits when the tick box is cleared; the tabs' names and order, and where the results' sub-views go; what the top three show and in what order; what stays one click deeper; the diagram's stages (by year, by phase or by event) and whether it goes in the PDF; whether the phone layout keeps its own form.
- **Later, a separate item:** the same story drawn on the site plan (plant shaded, arrows for what feeds what over time), once the Site tab works well (package 46); the owner does not want to build on the Site tab before then.
- **Acceptance tests:** Node tests 130 (the number of buildings sets the phasing; the launch study's phases and input hash unchanged; a saved table kept), 131 (the supply diagram's stages, read from the cards' own supply) and 132 (the top three's "why" lines; a written help text, with no decision history, for every input with a "?"), in `app/tests/look-tests.mjs`. Browser checks rewritten for the tabs along the top (the helpers `showPage`, `selectView` and `reveal`; B12, B19, B24, B25, B36, B41, B46 and B52 in full).
- **Progress:** the owner said "Do 45" on 2026-12-16 (in a chat; the questions above were not asked: Claude's readings, OPEN-QUESTIONS 330 to 333). Built that day on a local branch `feature/app-look`, whose push was blocked; that copy was lost. **Rebuilt 2026-12-18 on `feature/app-look`** (from `main` at 2ad3f3a), by replaying the old chat's edit steps, which were recovered whole: all five items. Merged with the release of 2026-12-19 (`feature/release-2026-12-19`), after packages 49 and the review fixes; `main` moves to it once GitHub's checks pass. Item "later" (the story drawn on the site plan) is not built. Records: `app/BUILD-NOTES.md`, "Work package 45".

### 46. The Site tab's space planning, made sound (added 2026-12-15; DRAFT, not agreed; part built as package 49 and in the "Advanced site planning" work, both merged with the release of 2026-12-19)

- **Source:** the owner, 2026-12-15, by voice, asked for an honest critique of the Site tab's space planning and said it may need its own package. Claude's critique, as the starting point:
  - **Good:** the buildings are placed whole inside the buildable area, the substation near the grid connection, and what does not fit is flagged, not hidden.
  - **Weak:** a rough block layout (buildings, roads and plant as boxes on a grid) with no real treatment of access, fire separation, or where the engines and fuel sit; the land figures move a lot with judgement values (the road round each building took the launch study's fenced campus from about 92 to 111 ha); and the site picture is only a backdrop that the tool does not read, so the boundary is traced by hand.
  - **So:** fit for "does it roughly fit?", not yet a layout to show a customer.
  - **Not in scope:** joining the layout to the costs (the owner, 2026-12-15: the money side covers energy only; OPEN-QUESTIONS 314).
- **What, as discussed with the owner (2026-12-15, by voice), first step: a proper plant yard.**
  1. **Footprints** for each kind of plant the run picks: per gas engine or turbine (with its stack and coolers), per MWh and MW of battery (containers), per fuel tank (bunded), and the substation compound by voltage. Each with a source, or labelled judgement.
  2. **Spacing rules:** between units, between plant and buildings, from the boundary, and above all the fire separation for fuel and batteries. Each with a source, or labelled judgement.
  3. **Arranged and drawn like something that would be built**, not blocks side by side: engines in rows with their stacks and coolers, bunded tanks, battery containers in lines, a fenced substation compound, roads and fences; each kind in its own zone round the buildings, the substation nearest the grid connection. Sized from the plant of the option shown.
- **The building, as discussed with the owner (2026-12-15, by voice).** The owner: the "Data centre building block" artifact "was the best looking model that you had done so far"; "Per building for the site tab, I want something that looks generally like that … just a single building, and then you can add all the amenities that you need for it"; the user "changes some width, some length, whatever … but very restricted changes"; then "on the full site with the spacing … you then automatically find the position for the number of buildings that are equal to that one."
  4. **One building, drawn like the artifact**, with its own amenities (its plant yards, generators, heat rejection, road ring, parking and so on). Each part sized with a source, or labelled judgement.
  5. **Few settings for the user**: only a short list such as the building's width and length; the rest follows from sourced rules. Today's designer shows many more inputs; which few stay is for the owner to agree.
  6. **The tool places the copies itself**: as many identical buildings as the study needs, each placed on its own on the traced site with the spacing rules, so that odd-shaped sites are used well. Today's "Buildings on the site" view moves the whole campus as one fixed block; this replaces that.
  - **Claude does the research** on footprints and spacing (the owner: "I'm expecting you to do almost, if not all, of this research and spacing") and brings it with sources for the owner to check before anything is built, since that is where the judgement sits. It is set up as a deep research study, ready to run and not started (the owner, 2026-12-15: "don't start it now … set it up so that then we do a deep research study for it"): `docs/research/site-layout-research-brief-2026-12.md`, also in the claude.ai project.
  - **Not blocks** (the owner: "I don't just want blobs together"; "It needs to look like something that actually would get built"): every part is drawn with its real arrangement, not as plain rectangles side by side.
  - **Later steps, not yet agreed:** sourced rules for road widths, fire gaps and setbacks across the campus; tracing the boundary from a map in place of by hand.
- **What else:** to be agreed with the owner.
- **The owner's wish of 2026-12-16, "Advanced site planning"** (as passed on by the coordinating session; the owner's own words are in the rebuild branch's records): the site is not a rectangle but an **irregular outline** the engineer draws; **each building is placed on its own** on that outline, not as one block; **ponds** (water that takes land) on the site; and a **limit in MW of IT** that the layout works to. He had the 3D site put on its own private page for this ("Advanced site planning", https://claude.ai/artifact/KpjRu61UieS1ofbR3cctKp); that page already holds the feature as built on 2026-12-16. The work on `feature/advanced-site-planning` was lost on 2026-12-16 (never pushed) and is being rebuilt on 2026-12-18 by another agent; its rows are OPEN-QUESTIONS 325 to 329. It matches draft package 46's step 6 (the tool places the copies itself); the rest of 46 stays a draft.
- **Progress:** draft only. The research is done (2026-12-15; `docs/research/site-layout-plant-2026-12-follow-up.md`), and item 3, plant drawn as it would be built, is built in package 49. Open questions: OPEN-QUESTIONS 319 to 322. Item 6, each building placed on its own on a site outline drawn by hand, with the most IT the site holds, is built on the "Advanced site planning" page and in the Site tab's "Site in 3D" view (`feature/advanced-site-planning`, OPEN-QUESTIONS 325 to 329; built 2026-12-16, lost, rebuilt 2026-12-18; merged with the release of 2026-12-19). "Buildings on the site" still places one block.

### 47. The grid cable route and the gas connection pipe no longer costed (added 2026-12-15; built on `feature/no-route-costs`; merged into `main` 2026-12-15)

- **Source:** the owner, 2026-12-15, by voice (OPEN-QUESTIONS 314): the money side covers the energy supply only. He first kept these two costs ("let them stay in"), then: "just actually remove them again"; then: "leave it on a work package".
- **What:** take the capex lines "Grid cable route (POC to site)" and "Gas connection pipe" out of the ledger. The route lengths are still worked out from the site model and shown, marked "not costed", in the run summary, the Site tab's table and the sizing sentences. The cost-per-km records stay as reference, marked "not used in the costs". The cable from a nearby plant taken over (work package 19) is part of that option's supply and stays.
- **Effect:** grid and gas options get cheaper by their route cost: on T1 about €7,000 to €15,000 per grid-connected option (10 m route); more where the POC is far or a gas main is entered.
- **Acceptance tests:** Node test 9j (no route lines on any option; the lengths and the "not costed" sentences checked); the full Node suite; GitHub's checks on the branch.
- **Progress:** built on `feature/no-route-costs` (from `feature/site-picture`), with the user guide, `app/BUILD-NOTES.md` and the records. Full Node suite 153/153 (2026-12-15). Not in `feature/site-picture`. Waits for its checks and the owner's go-ahead; it can be merged after `feature/site-picture`.

### 48. Releasing the December work (added 2026-12-15; steps 1 to 4 done, step 3 with its fixes merged with the release of 2026-12-19; 5 waits for the owner)

- **Source:** the owner, 2026-12-15: "make sure everything that needs to be done is on a work package".
- **What, in order, each with the owner's yes where marked:**
  1. GitHub's checks pass on `feature/site-picture`; the owner says yes; merge it into `main` (it holds the road rule, "Buildings on the site", the site picture, no run on opening, the Beta tidy-up, Load/Reset/study waiting for Run, and the fixes for the ten browser checks that fail on `main`).
  2. Work package 47 (owner's yes), merged after it.
  3. A Sonnet review of the work of 14 and 15 December (owner's yes first: he asked for no other agents until he says), with its fixes.
  4. The Windows program rebuilt from `main` and its download link recorded.
  5. Old branches tidied on GitHub (the owner deletes; a session cannot).
- **Also open, small:** at phone width the launch study's first content starts at 1,009 px (browser check B19 measures T1 only).
- **Progress:** steps 1 and 2 done on 2026-12-15 (23:08 local): the owner, "Merge all into main". `main` moved forward to `feature/no-route-costs`, which holds all of `feature/site-picture` plus package 47. Checks before the merge: `feature/no-route-costs` at cfc0870 passed all of GitHub's checks (run 49558531665, 58/58 browser checks); `feature/site-picture` at 95432a1 passed 57/58 twice (run 49558457957: B40's timer bound, 379 ms against 250 ms; its re-run: B9's repaint bound, median 399 ms against 300 ms), timing checks only, on the same code that passed in full on the other branch. GitHub's checks on `main` at 2ad3f3a passed in full (CI run 49670745593). Step 4 done: the Windows program built from `main` (Desktop builds run 49670745637; download `desktop-win32-x64` from that run's page, kept until 2027-03-15). Step 3 done: the Sonnet review (2026-12-18, `docs/sonnet-review-2026-12-18`; 0 High, 5 Medium, 6 Low) and its fixes (`feature/review-fixes-48`; OPEN-QUESTIONS 345 to 349), merged with the release of 2026-12-19 (`feature/release-2026-12-19`). Step 5 (the branch tidy-up) is not started: the owner deletes; the list is in `STATUS.md`. **Also open, small:** the timing bounds of B9 and B40 are tight for GitHub's shared runner with the launch study (10,920 options); one failed on each of two runs of the same code.

### 49. The whole site in 3D, with the research behind it (added 2026-12-15; built on `feature/site-3d-model`, then `feature/advanced-site-planning`; merged with the release of 2026-12-19 (`feature/release-2026-12-19`; the owner's yes, 2026-12-19: "Follow your recommendation in all 37"))

- **Source:** the owner, 2026-12-15: "Do further deep research picking up on what perplexity left / And build a 3d model of our site default"; then "Run until the task is complete". OPEN-QUESTIONS 317, 318, 323 and 324. It builds the part of draft package 46 about drawing the plant as it would be built; the rest of 46 (few settings, buildings placed one by one, rules the owner agrees) stays a draft.
- **What:**
  1. **"Site in 3D"**, a seventh view on the Site tab: the designed campus and the plant of one option, with roads, fences, ponds and trees; buttons for each part of the site; a month slider; layers; names on pointing; a table of what is drawn against what the option holds; where each arrangement comes from.
  2. **The research:** `docs/research/site-layout-plant-2026-12*` (Perplexity's 30 topics, checked by Claude) and its follow-up, with real drawings opened and measured (53 values, each with its page and link).
  3. **Fuel cells take 210 m² per MW** (was 120), sourced.
  4. **Two data halls across each building** (OPEN-QUESTIONS 323), an input of the building design; no solar in the 3D view; every cooler the design needs on the roof.
  5. **The gas engines beside the halls they serve** (OPEN-QUESTIONS 324; the owner: "Spread the engines to be centred per data hall that they are serving"), a group centred on each hall, with a switch back to yards.
- **Effect on results:** none from the 3D view. Options with fuel cells need more land; fuel cells are off unless ticked.
- **Acceptance tests:** Node tests 118 (the opening study: everything the option holds is drawn, by month, with nothing overlapping or outside the site; each group of engines centred on its hall; a small site flags what has no room; no engine file reads it), 119 (every mix of plant in the T1 and T3 runs), 120 (two halls across: the same floor, halls, sets and coolers) and 96 (the fuel cell figure and its source); browser checks B55 and B59.
- **Progress:** built. GitHub's run on dab2ee4 (49807472400) was cancelled by the owner on 2026-12-16 ("Stop any githubs or other integration runs … I want to change some features"); the run before, on 80642e1, failed B59 (fixed since) and B40 (a timing bound). The "Advanced site planning" work (each building placed on its own, the MW IT limit, the ponds; OPEN-QUESTIONS 325 to 329) was built on top of it on `feature/advanced-site-planning`. **Merged with the release of 2026-12-19** (`feature/release-2026-12-19`, with work package 45 and the review fixes of package 48); the owner confirmed the readings of 317, 323, 324 and 325 to 329 on 2026-12-19 and answered 319 to 322 ("Follow your recommendation in all 37"). `main` (with the December work and package 47) was brought into it on 2026-12-16, so it can merge straight into `main`. Open questions it raises: 319 to 322. From 2026-12-16 it is developed further in its own conversation, with the private page "Advanced site planning" (`STATUS.md` has the link; `app/tools/site-page/` builds it); draft package 46 holds what the owner has said about where it should go.

- **The leader's supporting infrastructure, made by the run** (owner, 2026-12-19, 14:05 local: "Make the site tab support infrastructure adapt to what the best option rank is and automatically create it during the run"; OPEN-QUESTIONS 350 to 354): built 2026-12-19 on `feature/site-follows-leader` (from `feature/advanced-site-planning`; not merged). After the ranking the run lays out its leader for "Campus layout", "Site in 3D" and "Buildings on the site", which now draws the leader's plant, standby sets and ponds round the designed campus; each new run goes back to the leader. About 2 s on the launch study (4 % of the run). Node tests 145 to 149. Also built there on 2026-12-19: the owner's figures of OPEN-QUESTIONS 320 to 322 and the link road through each yard (review N-10). Waits for GitHub's checks and the owner's yes.

### 51. The owner's decisions of 28 December 2026 (built on `feature/decisions-2026-12-28`; not merged)

- **Source:** 13 decisions of the owner, one by one, on 2026-12-28, then "Build" (2026-12-29). OPEN-QUESTIONS 412 to 421; it confirms 380, 395 and 400.
- **What:** delivery in strict proportion to the order; a penalty for late starts that rises past the line or the tenant's date; engines bought only to bridge are unlikely above 600 MW; transformers set dates; a flexible grid connection; runs on real day-ahead prices (optional); PPA prices for the same years as the grid's; the Irish rule for large users as a gate; the reactor laws of Switzerland and Austria read; street maps inside the Windows program.
- **Acceptance tests:** Node tests 254 to 262; desktop check D5c; the 15 engineer's cases (`verification/decisions-2026-12-28/`).
- **Before the merge:** the owner tries the test Windows program and says yes.

### Next, chosen by the owner (2026-11-02)

From Claude's list of 20 next steps the owner chose: the report review (package 22, above); a search around the leaders ("local search", a cheap trial first); research of each country's rules for taking over a closing plant's grid connection; the user guide pictures (re-export the T1 worked examples, a new inputs screenshot and a new picture of the PDF contents, after the report and the search). Modelling ideas put on the list (owner, 2026-11-02, from "make them more relatable to actual data centre development"): **energy centre as a service** (bridging or prime power from a third party on a per-MWh or per-MW-month contract, against owning the plant) and **earning from the standby fleet** (Capacity Market and frequency response from standby gensets and a grid-interactive UPS, within the permits' run-hour limits). Not chosen then: lost rent and delay penalties, an interim or flexible grid offer. Paused: the Haiku check, the OpenStreetMap substations, known issue 35, the defaults research. On hold: rebuilding the Windows program and the phone page.

## Not scheduled

Ask the owner before starting any of these:

- Known issues: 1–34 resolved; 35 open (a Windows build without weather stations fails launch check D5; logged 2026-11-02, fix not decided).
- From the package 19 work, suggested by Claude and not asked for: a second search around the leaders (local search) to find the best option more surely than sampling (put to the owner as option A of OPEN-QUESTIONS 130; the owner chose a bigger sample); research of each country's rules for taking over a closing plant's grid connection (every takeover is flagged as an assumption until then); a link from the plant list's "Eemshaven" 1976 entry to Eemscentrale (the list may hold it twice).
- Scenarios (§13.3); every numeric parameter's own range in the Monte Carlo (§13.1); its automatic re-run in a worker (§13.2).
- Parallel coordinates, the choice-impact chart, the schematic, key quantities, presentation mode, snapshots, undo and redo (§12, §16).
- Code signing for the Windows program (`../packaging/README.md`).
- The packaging Opus review that did not complete, and the NVDA screen-reader walk-through.
