# Verification H4: work package 39 (visual rework, phase 3) and the Sonnet review fixes

2026-12-09 · Claude Haiku 5.5 (claude-haiku-5-5), verifier · Commit 3ffb7f3 on `feature/visual-rework` (detached copy at `/home/claude/review-wt`) · Read-only: no source file changed; nothing committed or pushed. Ran: `npm test` in `app/` (129/129, exit 0, on 3ffb7f3; a first attempt stopped at 570 s with 91 PASS and no FAIL); `git diff` and `grep` on the diff and the records. Not run: the browser suite, `npm run build`, any rendering. Wrote only this file; logs went to `/tmp`.

| # | Item | Result | Evidence |
|---|---|---|---|
| 1 | Engine and report untouched | VERIFIED | `git diff 6d6f094 3ffb7f3 -- app/src/engine app/src/report` gives 0 lines. |
| 2 | Item 8, plan check (`Realism.jsx`) | VERIFIED | Every engine item except `counts` is a flag line (`Realism.jsx:246`, `:270-272`). `counts` is drawn as the bar (`PlanSplit`, `:267`); its keys `onPlan`, `lateWithin`, `lateBeyond`, `partial` match `engine/plancheck.js`. The engine sentence stays for screen readers (`:268`). Title from `planCheckTitle` (`:134`). Building table and country rules are in folds (`:269`, `pc-more`). |
| 3 | Item 9, tornado (`SensitivityView.jsx`) | FAILED | Failure 1. LCOE, carbon and the swing column use the same figures as the table. Keyboard read-out and live region are unchanged (`rowReadout`). `#sens-option` (`SensitivityView.jsx` select, `styles.css:1367`), `#sens-measure` and `input[data-driver-tick]` exist; the drivers sit in the closed "Drivers" menu. |
| 4 | Item 9, breakevens (`BreakevenPanel.jsx`) | VERIFIED | Every cell keeps both sides: a flipping side is visible (`:107`), a side that does not flip has "no flip" for screen readers (`:107`). The title count (`nFlips`, `:71`) equals the status line count ("N flips found"). The nearest-flips line is the first `p.small` (`:92`). |
| 5 | Item 9, Monte Carlo (`UncertaintyPanel.jsx`) | VERIFIED | Every old column is kept (the new "Score range" column is added, none removed). All rows are mapped, none sliced. The scale is shared and stated: `sLo` and `sHi` (`:83-84`), in the column head and in the key (`:115`). |
| 6 | Item 10, Compare (`CompareView.jsx`) | VERIFIED | "Differences first" covers all 16 `ROWS` and all 3 `REALISM_ROWS` (`groupsFor`, `:160-190`; "Rank" and "Weighted score" share one row). "All rows" keeps the old table. Columns keep their order: nothing sorts them. The best rule is lowest LCOE, NPV, capex and both carbon figures, highest score and earliest full load (`bestIndexes`, `:192`). Ties are marked by shown text (see Notes). |
| 7 | Item 11, trade-off chart (`ParetoChart.jsx`, `ParetoView.jsx`) | VERIFIED | Dominated options are drawn (Canvas `:160`; SVG paths `:273-276`). Keyboard moves over all plotted points, dominated ones included (`byX`, `byY`, `:193-194`; `pts` at `:117` filters only `plotted`). The tooltip names the leader (`:314`). Leaders come from `topCards`, as on the cards (`ParetoView.jsx:56`; `TopFive.jsx:96`). "Chart options" menu holds "Hide dominated options" and "Size and colour" (`ParetoView.jsx`, `details`). Legend matches the drawing (`:194` and the leader key). |
| 8 | Sonnet fixes N-2, N-3, N-4, N-5, N-9, N-10 | VERIFIED | N-2: compact row says "Power not adequate … unmet … MWh" in words (`RankedList.jsx:400`). N-3: browser check B51 added (`browser-tests.mjs:2130`); its selectors exist (`.badge-late-beyond` at `Realism.jsx:49`; `.verdict` at `Verdict.jsx:86`; `rank-table` and `data-row-id` at `RankedList.jsx:385, 547`; `ph-late-bad` at `PhasingChart.jsx:394`). B51 was read, not run. N-4: key says the letter is the mark (`RankedList.jsx:589`). N-5: "(not firm)" on PV (`TopFive.jsx:70`). N-9: "Resilience requirement met" (`Verdict.jsx:31`), "% of the options cost less" (`Verdict.jsx:97`), guide line fixed (`03-part3b.md`); OPEN-QUESTIONS 272 to 275 say "Built". N-10: BUILD-PLAN 37 acceptance line says "as accepted on 2026-12-08" (`docs/BUILD-PLAN.md:300`). |
| 9 | Phone-width fix (`styles.css`) | VERIFIED | `.table-wrap, .dv-scroll { position: relative; }` (`styles.css:1452`), `.field-hint` (`:1453`), `#sens-option` (`:1367`) are present. The BUILD-NOTES reasoning fits the CSS: `.sr-only` is absolute and needs a positioned ancestor; the scrolling wrapper is that ancestor. Not rendered at 375 px. |
| 10 | Tests (B5, B23, B31, B39, B40, B50, B51) | FAILED | Failures 2 and 3. B5, B23, B39 and B40 match their descriptions: B5 opens "Chart options" and ticks the box (`browser-tests.mjs:379-384`); B23 checks the title, the end labels and the swing, and opens the menu by keyboard; B39 checks the dots, amber cells and the count (`:656` onwards); B40 checks the title, the two tags and 20 P50 dots (`:688`, `:706`). |
| 11 | Records | FAILED | Failure 4. Checked and matching: STATUS top entry (its "pushed" claim is not confirmed here, see failure 4); HISTORY package 39 row; OPEN-QUESTIONS 272 to 275 (say "Built 2026-12-07"); BUILD-PLAN 37 and 39 progress lines; user guide chapters 22, 24, 25, 27 (images `s28` to `s30` exist; `m07` and `m08` removed, no links left); README and chapter 06 row. |
| 12 | Wording | FAILED | Failure 5. No US spelling in added lines (searched: color, center, behavior, optimiz-, analyz-, labeled, favorit-, organiz-, modeled). Plain words elsewhere. |
| 13 | Anything else | VERIFIED | No fetch, URL, WebSocket, font, worker, `<link>` or `<script>` in added lines under `app/src` (searched). Nothing hidden: moved content sits in folds with a summary (plan check table and country rules, tornado values and method, breakevens method, Monte Carlo method, Drivers menu, Chart options menu) and stays one click away. Accessibility: each new mark has a word; the "no flip" cell shows only "·" to a sighted reader, explained by the legend line above the table. |

**Failures (file and line)**

1. **Item 3, tornado values (`app/src/components/SensitivityView.jsx`).** The bar ends round NPV and the score to three figures (`shortValue`, `:53-59`: `money(v, 3)`, `sig(v, 3)`). The table gives four (`measureText`, `:38` `money(x, 4)`; `:40` `sig(x, 4) points`). The same value reads differently in the two places (for example 57.8 at the bar end and 57.85 in the table). LCOE, carbon and the swing agree. Fix: use the table's figures at the bar ends.

2. **Item 10, test B31 (`app/tests/browser-tests.mjs:547-551`).** `same` and `differ` are counted and written to the output but never asserted. `allRows >= 16` is a loose bound: a run with realism on has 19 rows. Nothing checks that "Differences first" shows all 19 rows, although BUILD-NOTES says B31 checks "the rows that differ and are the same". Fix: assert the row count (`same + differ` equals 19) and `allRows === 19`, or reword the note.

3. **Item 10, test B50 (`browser-tests.mjs:2089-2097`, and the "dominated colour" check near `:2100`).** The names of the top-five cards are read into `cards`, but only their count is compared with the key (`lead.keys.length`). The order is not compared, though the description says the key is "in the order of the top-five cards". The dominated-colour check reads the CSS variable `--pc-dom` (`getComputedStyle`), not the drawing; the Canvas has no nodes, so it does not show that the dots are drawn grey. Fix: compare `lead.keys` with `cards` in order; say that the grey is checked as a token only.

4. **Item 11, records.** `docs/BUILD-PLAN.md:338` names `verification/visual-rework-39/` as the record folder for package 39. The folder is not in commit 3ffb7f3 (package 38 keeps its logs in `visual-rework-38/sonnet-review/logs/`). BUILD-NOTES "Work package 39" and the HISTORY row report `npm test` 129/129 and browser checks B2 to B5, B7, B9, B11, B19 to B26, B31, B39, B40, B44 to B51 as passing, with no log in the commit. The `npm test` claim holds on 3ffb7f3 (run here). The browser claims cannot be checked from the repo. STATUS says the branch is "pushed"; no remote-tracking branch in this copy contains 3ffb7f3 (`git branch -r --contains 3ffb7f3` gives nothing), so the push is not confirmed here. Fix: add the logs to the folder, or cite where they are; confirm the push.

5. **Item 12, wording (`app/src/components/Verdict.jsx:97`).** One line gives "best N % of the run" and, beside it, "N % of the options cost less". The same card uses two phrasings for one measure. Fix: "best N % of the options".

**Notes for the Sonnet review (not failures)**

- The Node suite passes on 3ffb7f3: 129/129, exit 0. The builder's and Sonnet's Node claims now hold for this commit. The browser suite was not run here.
- Compare ties: `bestIndexes` marks columns whose shown text is equal, so two values that round to the same figure are both marked "best", even if the unrounded values differ. The plan says ties are marked, so this is a reasonable reading. It should be stated in the guide if it matters.
- "Lowest cost" is read as LCOE, NPV and capex (the plan says "cost"). This is a wide reading; say so in BUILD-NOTES.
- Chart text: package 39 adds 11 px text (`.pc-tl-sub`, `.pc-sev`, `.pc-split-h`, `.tor-end`, `.tor-basel`, `.mc-tag`). This is the same issue as Sonnet N-6, which is not closed. The `.pc-seg-*` fills (`#e8c35f`, `#4a4f57`, `#9aa0a7`) are hard-coded, not tokens.
- `styles.css:322` `.pc-pt.pc-dom { fill: none; stroke-width: 1.25; }` is overridden by the inline fill (`ParetoChart.jsx`, SVG path). It is a dead rule; remove it in package 40.
- The tornado base label "Base £X" (`tor-basel`, `SensitivityView.jsx`) may overlap the axis title or the swing header at some widths. Not rendered here.
- The Monte Carlo key is `aria-hidden` as a whole (`UncertaintyPanel.jsx:115`). The words are read through the table headings and the cells instead. Acceptable, but say so.
- The user guide's examples are not checked against the T1 run: chapter 25 ("June 2030, fifteen months before"), chapter 27 ("27 % of 300 samples; #11 the robust pick", "+7 months (2030-04)"), and the tornado title example.
- The plan check's title and bar agree with the engine in the code read; the B50 count check is the test that would catch a drift.

**Not checked**

- The browser suite, and each browser check named in item 10 (read, not run). B51's result is the builder's claim.
- Rendering: layout, pixel sizes, phone width (375 px), dark mode, axe. The Sonnet review's pictures are the only visual evidence.
- `npm run build` and whether `app/dist` matches the commit.
- Windows packaging check (D12).
- Card height (Sonnet N-1, 777 to 826 px against the plan's 400 px); not re-measured.
- The user guide's T1 example numbers (see Notes).
- Whether 3ffb7f3 is on GitHub.

**Summary:** 13 items: 9 VERIFIED, 4 FAILED (items 3, 10, 11, 12). 5 failures listed. Node suite 129/129 on 3ffb7f3 (exit 0).
