# Verification H1: work package 37 (visual rework, phase 1)

2026-12-07 · Claude Haiku 5.5 (claude-haiku-5-5), verifier · Commit ec1ea1a on feature/visual-rework (base c253e8d), plus uncommitted STATUS.md and BUILD-PLAN.md edits. Read-only: no source changed; npm and browser tests not run.

| # | Item | Result | Evidence |
|---|---|---|---|
| 1 | Engine untouched | VERIFIED | Diff stat against c253e8d for app/src/engine is empty; no untracked engine files. |
| 2 | Header strip content kept | VERIFIED | All nine items found: run-facts (App.jsx:535-542), Verdict (Verdict.jsx:36-52, 93-113), late lines (Realism.jsx:47-52; DispatchView.jsx:274), pill (App.jsx:426-430). Run facts sit in a Run details line closed after a run (App.jsx:530), as BUILD-PLAN 37 intends. |
| 3 | Phasing chart keeps its table | VERIFIED | Table keeps every old column and adds Spare MW (DispatchView.jsx:298-306). Chart and table share `tl` (DispatchView.jsx:151, 287) and `tightestMonth` (PhasingChart.jsx:32-40; DispatchView.jsx:193, 306). Stacked blocks come from the table's columns (DispatchView.jsx:183-190). |
| 4 | Late colours | VERIFIED | Amber (▲) at or below the allowance, red (✕) beyond it (Realism.jsx:41-47). Same boundary as the engine's minor and major flag (evaluate.js:970). Default 24 via allowanceOf (Realism.jsx:20). Nit: DispatchView.jsx:182, 195 and PhasingChart.jsx:251 have no 24 fallback; a blank input commits 0, so this is unreachable from the UI. |
| 5 | Marks with words | FAILED (minor) | Every listed file marks its badges, except TopFive.jsx:32: "Step down" and "Stands on its own" have a word and an outline but no mark. PROPOSAL §2 makes Step down a Neutral (outline) level, so the code follows the design, but the check's mark list omits Neutral. |
| 6 | Unverified defaults | VERIFIED | Ring mode (Field.jsx:37-43) keeps the tooltip and hidden description and adds a screen-reader word. Five call sites moved to ring (InputsPanel.jsx; Field.jsx Label and ToggleField). None removed. |
| 7 | Verdict figures | VERIFIED | LCOE, capex and range, carbon and first and full load come from the leader's record (Verdict.jsx:100-103). Other options appear only in text (Verdict.jsx:66, 73-78). Watch out omits site majors when Site (Beta) is off (Verdict.jsx:79), as known issues 48 and 54 already do. |
| 8 | Site tab | VERIFIED | view.siteTabBeta defaults to false (defaults.js:1593); siteBeta default unchanged (App.jsx:117; main 114). Beta label App.jsx:568. Site fit shows only when on (Verdict.jsx:54; App.jsx:538). |
| 9 | Offline | VERIFIED | Added app/src lines contain no http(s), @import, url(), font-face, remote script or link, or fetch; no font change. The rebuilt single-file HTML adds citation text only. |
| 10 | Tests | FAILED (gaps) | B46 (browser-tests.mjs:1702) covers the 1440 × 900 screen, Run details by keyboard and during a run, Table, arrow read-out, tightest month and ring title. B19 (line 1030) covers the phone. Port 12e (port-tests.mjs:364-368) covers the title and one tightest row. Gaps: failures 2 and 3. Not in the browser suite: T1 results unchanged (common item 1) and the offline packaging check (common item 7). Not run here. |
| 11 | Records | FAILED | Failures 4 to 11. The OPEN-QUESTIONS 289 facts I checked match the code: 0.35 s (useCompute.js:277), Run button (App.jsx:452), 13 stages (runlog.js). |
| 12 | Wording | VERIFIED (nits) | New strings are British and plain. Nits: "Resilience meets" (Verdict.jsx:34); "58 % of the run cost less" (Verdict.jsx:100), which reads ambiguously; "B1 not built" (PhasingChart.jsx:243); "rank group" (Verdict.jsx:75). |

Failures (file and line):

1. c:/Users/user/DC-Learning/energy-strategy-tool/app/src/components/TopFive.jsx:32: Neutral badges carry no mark (item 5). Owner to decide: add a mark, or confirm that Neutral has none.
2. c:/Users/user/DC-Learning/energy-strategy-tool/app/tests/browser-tests.mjs:1741-1744 (B46): the colour check passes with no amber or red case required, reads Options-tab badges only, and hard-codes 24. Unchecked: Verdict.jsx:46-49, DispatchView.jsx:274, PhasingChart.jsx:251, and a changed allowance. Line 1718's failure message reads the wrong way round.
3. BUILD-PLAN 37 acceptance ("opens by itself ... or has warnings"): no check for the warnings case, and none for a failed run (c:/Users/user/DC-Learning/energy-strategy-tool/app/src/App.jsx:335-339).
4. c:/Users/user/DC-Learning/energy-strategy-tool/STATUS.md:5 says the full Node and browser runs are recorded in BUILD-NOTES "Visual rework"; c:/Users/user/DC-Learning/energy-strategy-tool/app/BUILD-NOTES.md:2401-2416 has no test-run record.
5. c:/Users/user/DC-Learning/energy-strategy-tool/app/BUILD-NOTES.md:2408 says step badges carry status marks; TopFive.jsx:32 has none.
6. c:/Users/user/DC-Learning/energy-strategy-tool/app/BUILD-NOTES.md:2412 puts the verdict fold under "below 600 px"; the fold is below 768 px (App.jsx:124; Verdict.jsx:105). 600 px is the header rule (styles.css:1055).
7. c:/Users/user/DC-Learning/energy-strategy-tool/STATUS.md:5 and c:/Users/user/DC-Learning/energy-strategy-tool/docs/user-guide/src/01-part1.md:224 ("the same four marks everywhere") overstate: Neutral badges (TopFive.jsx:32) and the dominated badge (RankedList.jsx:246) carry no mark.
8. c:/Users/user/DC-Learning/energy-strategy-tool/docs/user-guide/src/01-part1.md:134 says the verdict "hides nothing"; Verdict.jsx:79 omits site majors when Site (Beta) is off.
9. c:/Users/user/DC-Learning/energy-strategy-tool/docs/user-guide/src/01-part1.md:218 lists Site (Beta) last; App.jsx:370 places it before Dispatch.
10. c:/Users/user/DC-Learning/energy-strategy-tool/brief-v2/OPEN-QUESTIONS.md:313 (row 289): (a) its reading of "or has warnings" is narrower than BUILD-PLAN 37 (owner to confirm), and App.jsx:328-330 does not test "shown elsewhere"; (b) "also checked with Verdana" has no test (only BUILD-NOTES.md:2412 records it); (c) the About-this-map change is package 40's item 14 (MapPicker.jsx:351), built in this commit.
11. c:/Users/user/DC-Learning/energy-strategy-tool/STATUS.md:5 says "two new screenshots": one is new (s01-results-first-screen.png), one is replaced (s18-dispatch-phasing.png), one is removed (s01-header-strip.png).

Not verifiable: the run figures in the records (15 and 5 warnings, Aug 2029 at 5.94 MW, 6,170 options, 860 and 929 px) need the run output. B46 checks the callout against the table, not these figures.

HISTORY.md: no line added (no files changed except this report). The caller should add one.
