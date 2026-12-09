# Sonnet review after Haiku checks H1, H2 and H3 (work packages 37 and 38)

Reviewer: Claude Sonnet. Date: 2026-12-09.
Commit e11f3da on `feature/visual-rework` (detached copy at `/home/claude/review-wt`; base `main` = c253e8d). No file changed outside this folder.
Scripts: `sonnet-review/scripts/s1-…` to `s7-…`; their output is in `sonnet-review/logs/`, pictures in `sonnet-review/shots/` (moved there by the builder so the Haiku reports stay apart).
Ran: `npm run build`; `npm test` (129/129, `logs/npm-test.log`); browser checks B46, B47, B48, B49 (4/4, `logs/browser-b46-b49.log`); my own scripts s1 to s7 (Playwright at 1440 × 900, Node on the engine).
Not run: the other ~45 browser checks (the full suite was not run on e11f3da), packaging check D12, phone width, any step of the Windows program, a before/after run of T1 on c253e8d (not needed: see (a)). The machine has two cores and draws with a different font from the builder's Windows machine, so pixel sizes differ a little (stated where they matter).

## (a) In one minute

1. **The rule holds.** `git diff c253e8d e11f3da` on `app/src/engine/` and `app/src/report/` is empty (0 lines). `npm test` gives 129/129. The PPA band plus the grid band equals the old grid band in every one of 192,720 hours I checked. The cards' supply equals the engine's own timeline for all 6,170 T1 options (the Haiku check had only the leader). No default, flag or source was dropped that I could find.
2. **Most Haiku fixes are real**, in code and in tests. What is not fixed: the browser checks still never exercise the red "beyond the window" case, a failed or warning run, or a power-gap chart (B46 hard-codes 24 months); and the records still claim more test runs than exist for the final commit (BUILD-NOTES.md:2432).
3. **The cards are about twice the planned height** (777 to 826 px here; the plan says "about 400 px"). The builder disclosed it and left it to the owner, but it is the one acceptance item that is plainly not met. Two smaller points: in the compact options table the reason a power supply is "not adequate" and the unmet MWh are hover-only or off by default.

Status counts for (c): **28 VERIFIED, 1 FAILED, 4 NOT VERIFIED** (33 rows).
New findings: **0 High, 3 Medium, 7 Low.**
Fixed-claims table (b): 39 rows checked: 26 Fixed, 9 Partly fixed, 3 Not fixed, 1 accepted as deliberate.

## (b) The Haiku findings and their fixes

H1 = `visual-rework-37/H1-check.md`; H2, H3 = `visual-rework-38/`. Files are under `energy-strategy-tool/`; components under `app/src/components/`.

| # | Finding | Claim | Verdict | Evidence |
|---|---|---|---|---|
| H1-1 | Neutral badges ("Step down", "Dominated") have no mark | Design system: neutral level is an outline with no mark; records now say so | Fixed (settled by design) | `TopFive.jsx:128`; BUILD-NOTES "Status marks"; guide `01-part1.md:224` now says "neutral labels … are an outline without a mark". Owner never asked to change it. |
| H1-2 | B46 colour check needs an amber and a red case, reads Options only, hard-codes 24 | History line says "do not cover … a changed allowance" | **Not fixed** | `browser-tests.mjs:1755` still `months > 24`; T1 gives only amber badges (5 late badges, all amber). I ran the red case myself (s3, below). |
| H1-3 | No check that Run details opens on warnings or after a failed run | Owner accepted a narrower reading (OPEN-QUESTIONS 289 (2)) | **Not fixed** (test) | No test for it in `browser-tests.mjs`; `App.jsx:324-339` is the code. Reading accepted by the owner, so the code is "as agreed"; the test is missing. |
| H1-4 | STATUS says runs are in BUILD-NOTES, but there is no record | Test-run paragraphs added | Partly fixed | `BUILD-NOTES.md:2417` and `:2432` now exist. The final-commit claim is still too strong (see N-3). |
| H1-5 | BUILD-NOTES says step badges carry marks | Reworded | Fixed | `BUILD-NOTES.md:2409` says no mark for the neutral level. |
| H1-6 | "Below 600 px" for the verdict fold | Fixed | Fixed | `BUILD-NOTES.md:2411` now separates "below 768 px" (verdict fold) from "below 600 px" (header). |
| H1-7 | "Same four marks everywhere" overstates | Reworded | Fixed | `01-part1.md:224`. |
| H1-8 | Guide says verdict "hides nothing" | Reworded | Fixed | `01-part1.md:134`: "ranks nothing and hides no option". True; `Verdict.jsx:76` only leaves site majors out when Site (Beta) is off, as the cards do. |
| H1-9 | Guide lists Site (Beta) last | Fixed | Fixed | `01-part1.md:218`: after Compare, as `App.jsx:370`. |
| H1-10 | OPEN-QUESTIONS 289 readings | Owner accepted (1) and (2) on 2026-12-08; (5) records the map change | Fixed (owner decision) | `OPEN-QUESTIONS.md:313`. The Verdana check still has no test (record only). |
| H1-11 | STATUS "two new screenshots" | Fixed | Fixed | git: added `s01-results-first-screen.png` and `s27-top5-cards.png`; seven retaken. STATUS now says one new and six taken again for package 38 (s18 was retaken in 37). Matches. |
| H2-1 | Supply bar reads plant at month 1e6 with no gates | Rebuilt to count what the engine counts in the last timeline month | Fixed | `optionParts.js:51-89` applies `availMonth`, `fuelMonth`, `endMonth`. **s7:** card firm supply = `o.ttp.supplyByMonth[119]` for all 6,170 T1 options (0 mismatches). Not tested: takeover and existing-plant cases (none in T1). |
| H2-2 | Bar contradicts the card text (Grid · SMR) | Late plant listed apart | Fixed | `optionParts.js:69-72`; `TopFive.jsx:84`. T1 SMR card reads "Not in place in …: SMR 80 MW (from Mar 2037)". |
| H2-3 | Bar misses bridging battery, nearby plant, replacement standby | Added | Fixed | `optionParts.js:76, 80-81, 86-87`. |
| H2-4 | Takeover part never moves into the strategy | Regex on "grid connection taken over" | Fixed (by code) | `optionParts.js:27-28`; label text from `generator.js:595`. No takeover option in T1, so not exercised. |
| H2-5 | STATUS says full browser run recorded | Rewritten | Partly fixed | `BUILD-NOTES.md:2432` now describes 43 of 46 and four re-runs. Honest, but see N-3. |
| H2-6 | After the port fix only `NODE_ONLY='^12'` ran | Full suite 129/129 on later commits | Fixed | My run on e11f3da: 129/129. |
| H2-7 | Key and read-out word the grid band differently | Reworded to "Grid import, not PPA" / "Grid: import other than the PPA" | Partly fixed | `DispatchView.jsx:249` still has two phrasings; BUILD-NOTES.md says so. Low. |
| H2-8 | Balance shares and 100-word help not built or listed | Built; 139 words recorded | Fixed | `DispatchView.jsx:480-507`; `BUILD-NOTES.md:2427`. |
| H2-9 | Guide: "the same figures", Year 1 to 6 | Reworded | Partly fixed | `03-part3b.md:67` still says the supply bar draws "figures the option already had"; the bar is new code that re-derives supply (see N-8). |
| H2-10 | Push not confirmed | STATUS says "not pushed" | Fixed (stated) | STATUS top entry. |
| H2-11 | "Adequate" without "power" | "Power adequate" | Fixed | `TopFive.jsx:149`, `Verdict.jsx:29`. |
| H2-12 | "(3 + 0)" | "All pros (3) and cons (0)" | Fixed | `TopFive.jsx:167`. |
| H2-13 | "Jun 2029" beside "2029-06" on one card | Left as is (read by B44) | **Not fixed** (declared) | HISTORY line says so. Low. |
| H2-14 | Axis bars unnamed; "Carbon" should say location-based | Named in the note; title on hover | Partly fixed | `TopFive.jsx:156`: "location-based" is hover-only. |
| H3-1 | Compact late mark "▲ 9 mo" with words only on hover | Late start in words in the row or the sentence above | Fixed | `RankedList.jsx` `lateWords` (about line 384). s1/B48: 50 late rows, each with the words (18 in the row, the rest in the sentence above). |
| H3-2 | B48 checks marks on row 1 only | Every row | Fixed | B48 output: "every row's marks carry words". s1: 200 of 200 marks have a title. |
| H3-3 | Columns menu not tested by keyboard | Added | Fixed | B48 passes ("Filters and Columns panels open and close by keyboard"). |
| H3-4 | B49 does not check name or score; height limit 1,800 px | Name and score added; limit 1,700 px | Partly fixed | B49 passed: 1,497 px of content. The limit is still 1,700 against the title's "about 1,500". |
| H3-5a | PPA plus grid against the old band hour by hour not tested | B47 compares the week's totals | Partly fixed | B47: 19,151 MWh against 19,145 MWh (sums of rounded figures). Not hour by hour; my s5 does that (below). |
| H3-5b | Balance totals as numbers | Node 12e | Fixed | `port-tests.mjs` 12e reads Total in and Total out to the MWh; 129/129. |
| H3-5c | B48 axe light only | Dark added | Fixed | B48 output: light and dark, 0 violations. |
| H3-5d | Filtered rows against the old table | Compact against Full | Partly fixed | B48 compares Compact with Full (same ids and order), not with c253e8d. Same code path (`RankedList.jsx` one `rows` list), so I accept it. |
| H3-6 | STATUS says B48 and B49 pass; no run | Run | Fixed | My run: B46 to B49 4/4 on e11f3da. |
| H3-7 | "every one of the 47 checks has passed" unsupported | Reworded to "at least once on this branch" | Partly fixed | `BUILD-NOTES.md:2432`: still no single run of the whole suite on the final commit. |
| H3-8 | Screen-reader wording overstated | Reworded | Fixed | `BUILD-NOTES.md:2429` now says the plan mark's words carry the IT powered; `RankedList.jsx:102-103`. |
| H3-9 | Stale guide lines (89, 123, 128, 130, 143) | Edited | Fixed | Read each: `03-part3b.md:89, 123, 128, 130, 143` now match the code. One stale line remains elsewhere (N-9). |
| H3-10 | Wording: "CO₂ · delay · build", "Land take ha", "ppa delivered" | Fixed | Fixed | s1 headers: "Cost · Carbon / Delay · Build." in compact and "Cost · Carbon · Delay · Build." in Full; "Land take ha (Beta)" in `RankedList.jsx` (menu and heading). The "PPA" capitals in the zero line: not seen live (T1 has no zero PPA line). |
| H3-note | "One per strategy" also sets Dominance to All | Deliberate | Accepted | `RankedList.jsx:292`; BUILD-NOTES says so. |

## (c) Acceptance tests (BUILD-PLAN 37 and 38, common tests)

| # | Test | Status | Evidence |
|---|---|---|---|
| 1 | Rule: `engine/` and `report/` unchanged | VERIFIED | `git diff c253e8d e11f3da -- app/src/engine app/src/report`: 0 lines. |
| 2 | T1 gives the same ranked list, LCOE, NPV, carbon, flags | VERIFIED | By identity: the engine and report are byte-identical, and the suite passes. I did not run T1 on both commits (not needed). |
| 3 | `npm test` | VERIFIED | 129/129 (`logs/npm-test.log`, last line "129/129 tests passed"). Includes test 55 (light records rebuilt) and the flag "Add comment" tests. |
| 4 | `npm run test:browser`, whole suite | NOT VERIFIED | I ran B46 to B49 only (4/4). The other checks were not run. |
| 5 | B46 to B49 | VERIFIED | `logs/browser-b46-b49.log`: 4/4. |
| 6 | Phasing chart: tightest month and spare match its table | VERIFIED | B46: tightest 2029-08, 5.94 MW in the callout and in the table's marked row (smallest Spare). The plan's mock-up figure (Jul 2029, 5.9 MW) differs by one month; the builder says the mock-up used an earlier start. I could not check that claim. |
| 7 | Table button and arrow-key read-out | VERIFIED | B46. Table opens; arrows read "2028-07 · month 16. Design load 0 MW; …". |
| 8 | "Late" amber inside the window, red beyond | VERIFIED | s3: at 24 months the card, verdict, row marks, phasing status and arrow are amber (▲). At 6 months (T1's 9-month late start now beyond) every one is red with ✕: 5 of 5 cards, verdict chip `badge-bad`, 50 of 50 row marks `rl-mk-bad`, phasing arrow `ph-late-bad`, page sentence "· beyond the latest acceptable start". Plan check stays red. B46 alone would not show this (N-3). |
| 9 | Run details by keyboard | VERIFIED | B46: reached in 12 Tab presses after "Skip to results"; Enter opens and closes. |
| 10 | Run details opens by itself during a run | VERIFIED | B46: open during the Run button's run, closed after. |
| 11 | Run details opens on warnings or a failed run | NOT VERIFIED | No test. T1's first screen shows it closed with "▲ 5 warnings" (s1); the owner accepted that reading (OPEN-QUESTIONS 289 (2)). |
| 12 | First screen at 1440 × 900 | VERIFIED | s1: verdict 102 to 544 px beside the map (1061 to 1424), Run details 562 to 625, tabs 635 to 672. Header strip gone. Picture: `shots/s1-first-screen-1440.png`. |
| 13 | Phasing chart for a power gap (red block, "Largest gap") | NOT VERIFIED | Code read only (`PhasingChart.jsx:170-180`, `DispatchView.jsx:324`). I did not draw a gap option. |
| 14 | Cards: content (strategy and variant, supply, dates, marks, three figures, "+" line, count, Detail) | VERIFIED | s1 and B47; `TopFive.jsx`. Every pro and con, the assumed-default names and the conditions are one click or hover away. |
| 15 | Cards "about 400 px tall" | FAILED | s1: 777, 777, 777, 826, 826 px at 1440 px. Disclosed in BUILD-NOTES and STATUS ("left for the owner"). |
| 16 | Cards' supply equals the Dispatch timeline | VERIFIED | B47 (leader, 160 MW in 2037-02) and s7 (all 6,170 T1 options, 0 mismatches). Takeover and existing-plant options not covered. |
| 17 | Options table: same rows, same order as before | VERIFIED | s1: 50 ids identical in Compact and Full. B48: also after a sort, on page 2 and under "Not dominated". Code: one `rows` list feeds both views. |
| 18 | Compact / Full switch brings back today's rows | VERIFIED | s1: Full is 14 columns, 1,544 px wide, as the review measured; `fullRow` unchanged but for one heading. |
| 19 | No sideways scroll at 1440 px | VERIFIED | s1: table 1,006 px in a 1,006 px region; scrollWidth 1,006. B48: also 946 px at 1,300 px. |
| 20 | Twelve rows a screen | VERIFIED | s1: first twelve rows 889 px here (rows 45 to 97 px; the builder's Windows figure is 830 px). |
| 21 | Every badge reachable as a mark with hover text | VERIFIED | s1: 200 of 200 `.rl-mk` marks have a `title`; tags (archetype, "same as", "dominated") have titles. Caveats: the tier chip has no ✓▲✕ mark (N-4); some words are hover-only (N-2). |
| 22 | Option detail: focus held and returned | VERIFIED | B49: focus inside, page behind inert, 45 Tab and Shift+Tab presses stay inside, Escape returns focus to the row, card or verdict button. Code: `DetailPanel.jsx:26-57`. |
| 23 | Option detail: nothing lost from the old detail | VERIFIED | I compared `OptionDetail.jsx` with the c253e8d version block by block: scores, economics, by-period table, hedge row, carbon, steady-state energy, time-to-power, resilience, permitting, buildability, sizing, flags with "Add comment", assumed defaults with sources, choice vector, dominance text, "Verified" line, site fit (Beta) are all present (folds `OptionDetail.jsx:308-398`). Panel: 1,497 px with folds closed. On Trade-offs and Compare the detail stays inline and does not hold focus (recorded decision, BUILD-NOTES). |
| 24 | PPA band + grid band = old grid band, hour by hour | VERIFIED | s5: three T1 options with a PPA, every hour of every year (192,720 h; PPA delivered in 117,826 of them): largest difference 0. Code: `DispatchView.jsx:144` and the `pos` list put the grid band, then the PPA band. B47 checks the week's totals. |
| 25 | Energy balance totals unchanged | VERIFIED | Node test 12e (inside the 129) reads Total in and Total out against the engine, to the MWh. |
| 26 | Colour never the only signal | VERIFIED | s3/s1: every status has a mark and a word. Bands have names in the margin (no clipping on 6 options, s4), a key and a table. Exceptions are Low: tier chip (N-4), neutral labels (by design). |
| 27 | Contrast, labels on grid blue `#2a78d6` | VERIFIED | s2: white on `#2a78d6` is 4.42:1, ink on it 3.74:1, so no label may sit on it. None does: band and block labels sit on white pills (`styles.css:1017-1018`) and the band names are in the margin. Status text on its background 5.6:1 to 8.9:1, light and dark. axe could not decide 15 to 1,156 contrast items per screen ("needs review"), so the automatic check proves little here; my own token check carries it. |
| 28 | axe (A and AA) light and dark | VERIFIED | B46 (Options with Run details open, light); B48 (Options, Filters open, light and dark); s6: detail panel open and Dispatch tab, light and dark: 0 violations. |
| 29 | Dark mode | VERIFIED | s2 (all pairs ≥ 4.5:1 in dark); pictures `shots/s6-phasing-dark.png`, `s6-detail-dark.png`, `s6-cards-dark.png` read well. |
| 30 | Network rule: no fetch, URL, WebSocket or font download added | VERIFIED | Added lines under `app/src` contain none of: `fetch(`, `http`, `WebSocket`, `@font-face`, `@import`, `url(`, `new Worker`, `<link`, `<script`. The page made 2 requests, both local (s1). |
| 31 | Windows program makes no connection (D12) | NOT VERIFIED | Packaging check not run. |
| 32 | Node test 55 and "Add comment" | VERIFIED | In the 129; B49 opens the editor from the panel. |
| 33 | Nothing hidden, demoted or resized; defaults keep flag and source | VERIFIED | Nothing is dropped from the data; the Full view and Columns menu restore every column. Ring marks keep the source on hover plus a screen-reader word (`Field.jsx:37-43`). See N-2 for what is only on hover. |

## (d) New findings

### High

None.

### Medium

**N-1. The strategy cards are 777 to 826 px tall; the plan says about 400 px.** `TopFive.jsx`, `styles.css` (`.top5-card`). s1: 777, 777, 777, 826, 826 px at 1440 px. The builder disclosed it (`BUILD-NOTES.md:2428`, STATUS) and left it to the owner, but the plan's acceptance wording is not met and the "three figures, one + line" card is still long. Fix: ask the owner. Options: move the late-start words and the main flags into the detail (the owner's rule of 2026-11-11 says late start stays in words), or change the plan's target to match what is built.

**N-2. In the compact options table, a failed power check and the unmet energy have no words on the page.** `RankedList.jsx:96-103` (`StatusMarks`: the reason from `adequacyReasons` goes only into `title` and the screen-reader text) and `RankedList.jsx:70` (`COMPACT_DEFAULT` leaves CFE and Unmet MWh off). The Full row shows the reason and the unmet MWh as visible text. A bare ✕ with a hover title is invisible to keyboard and touch users who can see. The same fault H3 found for the late start (and fixed there); nothing in T1's first 50 rows is inadequate, so no check catches it. Not enforcement (nothing is hidden or reordered), but it is the most serious status. Fix: show the first reason under the name when a row is not adequate, as is done for a late start, and add "unmet" to the compact default or to the row's mark.

**N-3. The tests and records still overstate.** `browser-tests.mjs:1755` (B46 hard-codes 24 and needs no red case; T1 only ever shows amber), no test for Run details after warnings or a failed run (`App.jsx:324-339`), none for a power-gap chart, and none for a takeover or existing-plant card. `BUILD-NOTES.md:2432` says "each of the 47 checks passed on this branch at least once": that mixes four different builds, and the whole suite never ran on e11f3da (I ran 4 checks). Fix: add a check that sets "Latest acceptable start" to 6 and expects red (my `scripts/s3-late-colours.mjs` does this); run `npm run test:browser` in full once on the final commit and record the result; reword the sentence.

### Low

**N-4. The tier chip in the compact table has no ✓ ▲ ✕ mark.** `RankedList.jsx:118-119` (`RowMark` with `short` and no `mark`). s1: 50 `rl-mk-warn` marks with no mark glyph. The letter ("B·2") and its hover words carry it, so it is not colour alone, but the Full row's `TierBadge` has the mark. Fix: pass `mark` (✓ ▲ ✕) as the other marks do, or say in the key that the letter is the mark.

**N-5. The cards' supply bar adds solar MWp to MW.** `TopFive.jsx:99` (the scale) and `optionParts.js:78-81` (solar in `supply` without `firm`). The bar width mixes plant MW with PV MWp; the key does say "MWp" but not "not firm". Fix: draw non-firm items apart, or write "(not firm)" in the key as the detail does.

**N-6. Chart text of 9 to 11 px.** `styles.css:1035` (`.ph-b-t` 9 px "B1"), `:1044` (10 px), `:1039-1042` (11 px). Below the project's smallest type token. Fix: raise to the smallest token (12 px) and widen the building markers.

**N-7. Four technology colours are below 3:1 against white (light mode).** s2: solar 2.17:1, battery 2.82:1, SMR 2.69:1, fuel store 2.39:1 (WCAG 1.4.11 for graphics). Each band has a name, key and table, so nothing depends on the colour, and dark mode passes. Fix: darken these four a step in light mode, or add an outline.

**N-8. The cards' supply is re-derived in view code (`optionParts.js:51-89`).** It copies the engine's rules (`supply.js`, `sizing.js`, `context.js`) instead of reading the timeline. H2 found three drifts already. s7 shows 0 mismatches on all 6,170 T1 options, but takeover, existing-plant and leased-plant options are not in T1. Fix: make s7 a Node test over T1, T3 and a takeover case; correct `03-part3b.md:67` ("figures the option already had").

**N-9. Stale wording left behind.** `03-part3b.md:324` still says "The header strip then gives the leader's chance of coming first" (the strip is gone; the Monte Carlo line is in the verdict, `Verdict.jsx:109`). `Verdict.jsx:97` "58 % of the run cost less" reads ambiguously, and `Verdict.jsx:31` "Resilience meets" lacks a word (both H1 nits, not fixed). OPEN-QUESTIONS 272 to 275 do not say "built". Fix: edit the four places.

**N-10. Run-details "warnings" reading differs from the plan's words.** BUILD-PLAN 37 says it opens "when the run has warnings"; the build opens it only for Caution or Problem notes not shown elsewhere (T1's 5 warnings do not open it). The owner accepted this (OPEN-QUESTIONS 289 (2)), so it is a record matter: add "as accepted 2026-12-08" to BUILD-PLAN 37's acceptance line.

## For the builder to fix (priority order)

1. N-2: put the reason for "not adequate" (and the unmet energy) on the page in compact rows.
2. N-3: B46 red case (use s3), Run-details-on-warnings check, one full browser run on the final commit; correct `BUILD-NOTES.md:2432`.
3. N-1: ask the owner about the card height (about 400 px in the plan, 777 to 826 px built).
4. N-8: turn s7 into a Node test, with a takeover and an existing-plant case.
5. N-4, N-5: tier mark; "(not firm)" and MWp in the card key.
6. N-9, N-10: the stale guide line, the two Verdict wordings, and the "built" marks in OPEN-QUESTIONS 272 to 275.
7. N-6, N-7: chart text size; the four pale colours in light mode.
8. Add the HISTORY.md line for this review (not done here: I changed nothing outside this folder).
