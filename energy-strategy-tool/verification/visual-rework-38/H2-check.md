# Verification H2: work package 38 (visual rework, phase 2, in part)

2026-12-07 · Claude Haiku 5.5 (claude-haiku-5-5), verifier · Commit 75d0c71 on feature/visual-rework (parent 8edf673). Read-only: no source changed; npm and browser tests not run.

File names: components are under `app/src/components/`, engine files under `app/src/engine/`, tests and `BUILD-NOTES.md` under `app/`; `STATUS.md`, `docs/` and the guide are under `energy-strategy-tool/`.

| # | Item | Result | Evidence |
|---|---|---|---|
| 1 | Engine and report untouched | VERIFIED | `git diff` on `app/src/engine` and `app/src/report` is empty against main and against 8edf673. |
| 2 | Card figures | VERIFIED | Same calls as 8edf673 (`TopFive.jsx:140, 149–156, 161–163, 172`). New supply and date figures are covered under 3 and 5. |
| 3 | Supply at full build | FAILED | `optionParts.js:39–44` reads the plant at month 1e6 with no dates. Failures 1–3. |
| 4 | Name split | FAILED | Order and count match `generator.js:568–597` (`optionParts.js:21`); nothing dropped. The takeover part never moves into the strategy. Failure 4. |
| 5 | Detail holds what left the card | VERIFIED | Building dates `Realism.jsx:93–109`; conditions and findings `Realism.jsx:113` (no cap); assumed defaults with sources `OptionDetail.jsx:221–223`; axis scores `OptionDetail.jsx:147–150`; pros and cons `TopFive.jsx:166–170`. |
| 6 | Status and colour | VERIFIED | Marks and words (`TopFive.jsx:148–150, 160–163`; `Realism.jsx:22–35`). "Step down" and "Stands on its own" have a word but no mark (`TopFive.jsx:128`), as the neutral level is designed. The four axis bars have no visible names (`TopFive.jsx:141–143`). |
| 7 | Hourly dispatch and balance | VERIFIED | `DispatchView.jsx:144` keeps the old sum order. The energy bar uses the chart's own series over the same window (`157–160`, `257–270`). In and Out bars read `B.*` (`272–282`, `469–476`). Hourly and balance tables unchanged (`452`, `480–496`). Nit: all firm plant takes the first group's colour in the In bar (`275`). |
| 8 | StackChart help | VERIFIED | `StackChart.jsx:217` and `:271` share `helpId`. Whether a closed fold is announced is not tested. |
| 9 | Keyboard | VERIFIED | Native `details` (`TopFive.jsx:107, 166`; `StackChart.jsx:271`). The name (`136`) and "Detail" (`177`) both call `open` (`119`). |
| 10 | Tests | FAILED | B47 (`browser-tests.mjs:1775`) checks only that a supply segment exists (`1783`) and the PPA key text (`1813`), not the values or the band. Port 12e allows `--src-ppa` (`port-tests.mjs:373`): VERIFIED. Acceptance gaps: PPA plus grid equal to the old band, balance totals, and hover text on every badge (`TopFive.jsx:149–150`). The browser run and axe are not recorded. |
| 11 | Records | FAILED | Failures 5–10. |
| 12 | Wording | FAILED | Failures 11–14. |

Not checked: card heights and "three cards a row" (need a browser measure).

**Failures (file and line)**

1. `optionParts.js:39–46`: no gates. The chart applies availability, fuel and end month (`inspect.js:130`; `sizing.js:760–761`). So the bar can show plant that is not there: a new gas plant with gas availability "No" (`sizing.js:46, 202`; flag `evaluate.js:836`, "does not run"); existing, leased, bought or contract plant that closes before full build (`sizing.js:66–70, 518`; `defaults.js:715–716, 730`); a plant whose grid connection is taken over (`sizing.js:68`; `context.js:312`). The grid's full-connection month (`sizing.T`) does not gate the grid MW shown. `optionParts.js:31–32` wrongly says the bar matches "the phasing chart's last month".
2. The bar contradicts its own card. `docs/user-guide/src/img/s27-top5-cards.png`, card "Grid · SMR" (rank 3818): bar Grid 120 MW plus SMR 80 MW; its text says supply "never covers the design load of buildings 1 to 4 (150 MW)" (`energise.js:32, 63`). Both cannot hold at the end of the timeline.
3. The bar misses plant that is there: the bridging battery (`sizing.bridgeBess`; counted at `supply.js:41` and `inspect.js:134`; shown as "Battery bridging MW" at `DispatchView.jsx:337`); the nearby renewable plant (`sizing.js:745–751`; `dispatch.js:143`); the replacement standby (`sizing.js:533–536`).
4. `optionParts.js:25–26` never matches. The takeover label ends "…in place of part of the new one" (`defaults.js:705`) or "…as well as the new one" (`defaults.js:706`), so the part stays in the variant. `app/BUILD-NOTES.md:2424` and `docs/user-guide/src/03-part3b.md:58` say it moves.
5. `STATUS.md:5` says the full browser run is recorded in `app/BUILD-NOTES.md`. It is not: `BUILD-NOTES.md:2430` says the result "is in the next commit", and no commit follows 75d0c71.
6. `BUILD-NOTES.md:2430`: after the port fix only `NODE_ONLY='^12'` was run (5/5), not the full suite. STATUS.md should say so.
7. `BUILD-NOTES.md:2426` says the key and the help text "say the same" as the readout. The readout says "Grid import, not PPA"; the key says "Grid: import not covered by the PPA" (`DispatchView.jsx:249`).
8. `docs/BUILD-PLAN.md:315` (item 7) asks for "a short table with shares" and a "100-word explanation". The balance table has no shares, it is not listed as unbuilt, and the help text is 139 words.
9. Guide: `03-part3b.md:58` (failure 4); `:67` "the same figures" (supply and date figures are new, and one late building is shown in words: `TopFive.jsx:152`); `:219` "Year 1 to Year 6 for T1" (`s19-dispatch-hourly.png` shows tabs Year 1 to Year 7).
10. `STATUS.md:5` "Push: tried after each commit": no remote branch on this computer contains 75d0c71 (`git branch -r --contains`: none), so the push is not confirmed.
11. `TopFive.jsx:149`: "Adequate" with no "power"; the unassessed case reads "Power adequacy not assessed".
12. `TopFive.jsx:167`: "All pros and cons (3 + 0)" should read "3 pros, 0 cons".
13. `TopFive.jsx:88` gives "Jun 2029" and the late line (`Realism.jsx:37–57`) gives "2029-06", on one card (s27).
14. `DispatchView.jsx:249`: "not covered by the PPA" is hard to follow; use "Grid import, not PPA". Name the four axis bars on screen (`TopFive.jsx:141–143`). "Carbon" (`TopFive.jsx:156`) should say location-based, as the guide does.

Summary: 7 VERIFIED (1, 2, 5, 6, 7, 8, 9); 5 FAILED (3, 4, 10, 11, 12). `verification/HISTORY.md` not edited; the caller should add a line.
