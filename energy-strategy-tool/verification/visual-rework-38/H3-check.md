# Verification H3: work package 38, items 5 to 7 (visual rework, phase 2, rest)

2026-12-08 · Claude Haiku 5.5 (claude-haiku-5-5), verifier · Commit d12257d on feature/visual-rework (HEAD; changes one line of STATUS.md after fe60e81). Read-only: no source changed; npm, node, builds and browser tests not run.

| # | Item | Result | Evidence |
|---|---|---|---|
| 1 | Engine and report untouched | VERIFIED | `git diff --stat main...HEAD` on `app/src/engine` and `app/src/report` is empty. |
| 2 | Item 5, same rows | VERIFIED | One `rows` list feeds both views (`RankedList.jsx:240, 568–571`). Note 1. |
| 3 | Item 5, nothing hidden | FAILED | Failure 1. |
| 4 | Item 5, said once | VERIFIED | `pageFacts` (`265–282`) states a fact only when every row on the page shares it. |
| 5 | Item 6, nothing lost | VERIFIED | Every block of the old detail is present (`OptionDetail.jsx:308–398, 312, 263, 367, 373, 322, 383`); five figures (`216–222`). |
| 6 | Item 6, the panel | VERIFIED | Dialog (`DetailPanel.jsx:63`); focus to the h3 (`OptionDetail.jsx:192`); Tab kept inside (`52–57`); `#root` inert (`28`); Escape, backdrop, Close (`44–50, 62`; `OptionDetail.jsx:198`); focus returned (`39–40`). |
| 7 | Item 6, where it opens | VERIFIED | Panel only in `RankedList.jsx:6, 316`; inline in `ParetoView.jsx:200` and `CompareView.jsx:88`. The Verdict (`App.jsx:514–517`) is outside the tabs. |
| 8 | Item 7, the rest | VERIFIED | Band names in the margin (`StackChart.jsx:141–142, 208–224, 258–263`); balance rows, shares, totals and zero lines (`DispatchView.jsx:480–507`). |
| 9 | Tests | FAILED | Failures 2 to 5. B3, B8, B44 and B47 are present (`browser-tests.mjs:278, 446, 1573, 1787`). |
| 10 | Records | FAILED | Failures 6 to 9. |
| 11 | Wording | FAILED | Failure 10. A search of the components found no US spelling of the words searched for (labeled, modeled, optimiz-, analyz-, behavior, organiz-, favorit-, catalog, center) in visible text. |
| 12 | Anything else | VERIFIED | The diff adds no fetch, URL, WebSocket or worker. |

**Failures (file and line)**

1. `RankedList.jsx:92, 102, 117–121`: a compact late mark shows "▲ 9 mo"; its screen-reader text is "Late · up to 9 months". The building, new date, reason and IT are in the hover title (`120`) unless the page sentence (`265–282`) covers them; the tier conditions (`117–118`) are hover-only too. The owner's rule (`Realism.jsx:8–10`): a late start is "in words on the page (never only a tooltip)". Touch users cannot see hover text. T1 page 1 passes: its 50 rows share the core.
2. `browser-tests.mjs:1862–1864`: B48 checks marks on row 1 only.
3. `browser-tests.mjs:1896, 1900, 1921`: B48 opens Columns by mouse; its keyboard test covers Filters only (`1902–1904`).
4. `browser-tests.mjs:1937, 1946–1947`: B49 does not check the name or score (it waits for an h3, `1937`). Its height limit is 1,800 px (`1947`); the title says about 1,500.
5. Acceptance gaps (BUILD-PLAN 38): PPA plus grid against the old band, hour by hour (B47 checks the week's total and key, `1836–1838`); balance totals as numbers (`port-tests.mjs:366` checks words only); filter rows against the old table; B48's axe run is light only (`1911`).
6. `STATUS.md:5` says B48 and B49 "pass". No recorded run shows it, and d12257d's message says the item 6 checks are "running".
7. `BUILD-NOTES.md:2432` ("every one of the 47 checks has passed") is unsupported. The run before items 5 and 6 passed 43 of the 46 it reached; the final build re-ran four checks; B48 and B49 have no run.
8. `BUILD-NOTES.md:2429` ("as text for screen readers") and guide `03-part3b.md:85` ("a screen reader reads the words", naming the late building and the IT) overstate it: screen-reader text is the short word only (`RankedList.jsx:102, 117–121`). `BUILD-NOTES.md:2430` gives the panel "a menu"; it has folds and the flag editor.
9. Guide `03-part3b.md`: line 89 (the inputs column narrows only from 1,280 to 1,359 px, `styles.css:1232`); line 123 (a name search is in the tool row, `RankedList.jsx:445–447`, not Filters); line 128 ("dashed label"; the compact tag is solid, `styles.css:1217`); line 130 (the header strip, retired in package 37, `Verdict.jsx:14`); line 143 (no Flags and Defaults counts, `OptionDetail.jsx:230–231`). `README.md:60` and `STATUS.md:5` call re-taken pictures "new": git shows s13 to s16 and s18 to s20 modified, and only s01 and s27 added.
10. Wording: `RankedList.jsx:359` writes "CO₂ · delay · build." on a realism run (`engine/labels.js:9`), against "Carbon · Delay · Build." at `551`; "Land take ha" has no Beta label (`367`, `560`), while the Columns menu says "(Beta)" (`257`); `DispatchView.jsx:502` lower-cases "PPA", so the zero line reads "ppa delivered".

**Notes for the Opus review (not failures)**

1. "One per strategy" also sets Dominance to All (`RankedList.jsx:292`); the old chip did not (`9829995:RankedList.jsx:186`). BUILD-NOTES 2429 records this; confirm it is intended.

**Not checked:** sizes and row heights (the notes give 1,006 px, 816 px and 1,421 px; not measured), T1 switch counts, contrast, label fit in the band margin, the Windows network check (D12), and the Node and browser runs on d12257d (STATUS says the Node suite is running). `verification/HISTORY.md` not edited; the caller should add a line.

Summary: 8 VERIFIED (1, 2, 4 to 8, 12); 4 FAILED (3, 9, 10, 11).
