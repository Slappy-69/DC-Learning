# Sonnet review of the work of 14 and 15 December 2026 (work package 48, step 3)

Reviewer: Claude Sonnet 5.5. Date: 2026-12-18.
Commit range: 2615b39 (the Site tab out of Beta, the 3D building view, the launch study: read in full) and everything after it to 2ad3f3a (`main`, 24 commits). Working copy: `docs/sonnet-review-2026-12-18` at 2ad3f3a. No app code changed.

## Method

- Read `CLAUDE.md`, `STATUS.md`, package 48, OPEN-QUESTIONS 305 to 316, known issue 78, and BUILD-NOTES for each change. Read the diff of `app/src` from 2615b39 to 2ad3f3a (App, `useCompute`, `runState`, `study`, `evaluate`, `sizing`, `building`, `campusOnSite`, `sitepicture`, `SiteView`, `SitePicturePanel`, `BuildingDesigner`, `SitePlan`, `RankedList`, `report`) and the test changes.
- Ran: `npm ci`, `npm run build`, `npm test` (**153/153 passed**; the built `energy-tool-single-file.html` is byte-identical to the committed one). Ran browser checks B37, B57 and B58 (**3/3 passed**). Did not run the other 55 browser checks, the packaging checks or the Windows program.
- My own scripts (in `/tmp`, not kept): the road geometry and area sums for both presets with the road on, off and extreme; placement time on sites from 170 ha down to 1 ha; where the road ring meets the block edge.
- Not checked: phone width, the 3D view in a real browser with WebGL, memory with three workers (needs more RAM than this shared computer has).

## Findings

New findings: **0 High, 5 Medium, 6 Low.**

### Medium

**N-1. Opening a study keeps the old run alive, so the memory release of 311 does not hold on that path.**
`app/src/App.jsx:281` stores `before: compute.run` in `openedStudy`, and `App.jsx:286-289` clears it only when a later run finishes with the same input hash. Failing case: run the launch study, open a study file (the results are let go), press Run simulation. The old run is still held by `openedStudy.before` while the new run is built, which is the "old and new together" pattern known issue 78 was about. If the engineer changes an input before running, the hash never matches, `openedStudy` is never cleared, the old run stays in memory for the session and the line "Opened … No run yet …" stays on screen after later runs.
Fix: keep a small token, not the run (for example `before: compute.ranAt`, compared with `compute.ranAt`). Clear `openedStudy` and `studyMsg` when Run starts with other inputs, and in `onLoadT1` and `onReset`.

**N-2. Known issue 78 is marked "Fixed" on evidence that does not cover the failing case.**
`docs/KNOWN-ISSUES.md` row 78; BUILD-NOTES "No run on opening…". The failure was on GitHub's three workers, at about 6 GB, in the third launch-study run. The fix was measured with one worker only: peaks of 5.2, 5.1 and 5.0 GB (before: 4.5, 4.9 and 5.2), and about 2.8 GB still held after each run. So the first-run peak did not fall; only the run-on-run climb stopped. The three-worker case was not repeated, and the browser checks that failed were moved to T1 (N-5), so nothing on GitHub runs the launch study three times. Also, letting go of `compute.run` does not free everything: `engine/detail.js:122` keeps the last run's context (`CACHE.ctx`) and `detail.js:128-129` keeps up to 400 rebuilt options until a detail is asked for under another run; `SiteView.jsx` keeps 48 layouts; the sensitivity, break-even and Monte Carlo caches keep 4 to 6 results each.
Fix: say in row 78 "fixed for one worker; three workers not re-measured", or re-measure with three workers forced. Clear `CACHE`, `REBUILT` and the layout cache when a run starts. Keep a check that runs the launch study three times in one page, even if it runs only on request.

**N-3. Two on-screen sentences still say the route costs exist (work package 47 / row 314).**
`app/src/components/RunSummary.jsx:19`: "The POC and gas-main positions set the cable and gas-pipe route costs." (shown under the site-fit sentence with the Site tab on). `RunSummary.jsx:150`: "The site inputs still set the route costs below" (Site tab off). Both are now false: the POC and gas main set only the lengths, shown "not costed". Failing case: open any run's "Run summary" > site section; the sentence above the "Route lengths, shown only and not costed" line says the opposite. Related, Low: `NearbyPlantsBox.jsx:74` says "the grid cable and gas pipe stay as entered".
The cost paths themselves are clean (see "Found sound").
Fix: change the three sentences to "The POC and gas-main positions set the route lengths, which are shown and not costed."

**N-4. A new run removes the Site tab and everything held in it; and the Site tab says "needs no run" but cannot be reached without one.**
`App.jsx:610-615`: while a run goes, `run` is `null` (`useCompute.js`), so `SiteView` unmounts. Its local state (`view`, `edit`, `draft`, notice, `SiteView.jsx:188-193`) is lost. Failing case: draw a new outline on the picture (the results go out of date, by design), press Run simulation (60 to 75 s on the launch study): the tab row vanishes, comes back with "Campus layout" showing, and a half-drawn outline or scale is gone. Second part: `SiteView.jsx:253` and the guide say the building design "needs no run", but since 311 (2) the Site tab appears only after a run, so the picture, the outline and the designer wait behind a full run on the default (wrong) boundary first. This is disclosed in OPEN-QUESTIONS 311 (2); the on-screen words are not updated.
Fix (small): lift `view` and the draft out of `SiteView`, or keep it mounted; change the sentence to "needs no run, but opens after the first run". Fix (bigger, for the owner): show the Site tab before a run, since it reads no result.

**N-5. The browser checks were moved to T1 instead of being met on the study the app opens with; a test-only address ships in the product.**
`App.jsx:50-52, 77` (`?example=t1`); `tests/browser-tests.mjs` (B19, B43, B44, B48, B51, B53, B55 and others now call `openPage({ example: 't1' })`). Disclosed in BUILD-NOTES and STATUS, and the reason is real (GitHub's runner and the third launch-study run). But the bounds B19 (phone, first content at 1,000 px) and B48 (twelve rows within 900 px) were owner-agreed density targets; on the launch study they read 1,009 px and about 2,450 px, so what the owner sees on opening misses both, and no check says so. The link `?example=t1` also works in the Windows program and the hosted page.
Fix: keep the T1 checks, add one check per bound that measures the launch study and records the figure without failing, or put the bound in the owner's list of decisions. Strip `?example=t1` from the release builds (the build already has `__HOSTED__` and similar switches).

### Low

**N-6. The "no run on opening" tests read the source text, not the behaviour.**
`tests/run-request-tests.mjs` (test 102) matches regular expressions against `App.jsx` and `useCompute.js` (`n: 0, key: null`, `status: 'running', run: null,`). A change that keeps the text and breaks the behaviour passes. The browser checks B2 and B37 do cover the behaviour, but only on GitHub's full run. Fix: one jsdom-free test that calls the reducer logic, or accept and say so in BUILD-NOTES.

**N-7. User guide and records disagree with the code.**
`docs/user-guide/src/01-part1.md:111` still says the program opens with T1 and starts a run, two paragraphs above line 130, which says the opposite. Line 130 says the results area reads "No results yet"; the app says "No run yet" (`App.jsx:457, 613`). `03-part3b.md:393` still has "Beta" in a heading and `:401-402`, `:396` and `02-part2.md:324`, `03-part3a.md:235`, `04-part4a.md:28`, `03-part3b.md:71, 142` still say "not merged" or name a feature branch, though all are in `main`. For the records agent.

**N-8. "Beta" is still in a Settings sentence.**
`SettingsPanel.jsx:66`: "Shown by default (out of Beta since 14 December 2026)". The owner (row 312) said to remove all Beta wording. The remaining mentions in code comments are fine. Fix: "Shown by default."

**N-9. The 3D view does not release its WebGL context.**
`BuildingDesigner.jsx:259`: `renderer.dispose()` without `renderer.forceContextLoss()`. Each change to a designer input rebuilds the scene with a new renderer; after about 16 the browser logs "Too many active WebGL contexts" and drops the oldest, which are the disposed ones, so probably harmless. Not run in a real WebGL browser here. Fix: call `forceContextLoss()` in the clean-up, or keep one renderer.

**N-10. The road round a building is not joined to the campus roads on every layout.**
`campusOnSite.js:46` and OPEN-QUESTIONS 308 (2) say a building's road joins the loop road where its block touches it. In my runs of the launch study (north yard only) the ring reaches the block's south edge (and the east edge with no ground heat rejection), so the claim holds. With yards on both long faces and ground heat rejection, no face of the ring reaches the block's edge (by the geometry; I could not make the model give two yards). No link roads are drawn across the 15 m gap, as the row says. Say "on faces without a yard or zone" in the row and the guide.

**N-11. Smaller points.**
(a) `placeCampusOnSite` reruns on every fade-slider tick because `designerModel` is rebuilt when `inputs.siteImage` changes (`nInputs` is a new object each time); 31 ms on 170 ha, 215 to 300 ms on a 1 to 5 ha site. Memoise the model on the inputs it reads. (b) `newSitePicture` returns `null` when the boundary is invalid, and `SitePicturePanel.jsx:49` then clears the picture with no message. (c) The two-point scale accepts any distance; 1e9 m would stretch the plan to fit the picture's corners (`widenExtent`). Cap at the field's 50,000 m. (d) The launch study's gap values (170 ha, the dates, gas, PPA 100 %) differ from the registry default, so `isAtDefault` shows them as entered, with no "default" label; only row 306 and the project name say who chose them. Same as the T1 example, but T1's values were the brief's. (e) The edited summary note now prints in the PDF even when it talks about site fit, under a page that says the Site tab is not part of the report. Intended by 312; worth one line in the guide. (f) `help-t1.js` still lists `cablePerKm_*` and `pipePerKm` as swept drivers (zero effect); regenerate at the next release.

## What was checked and found sound

- **Route costs gone (314, package 47).** `grep` of `src` finds no use of `cablePerKm_*`, `pipePerKm` or `sz.gasConnection.perKm` outside `defaults.js` records; `evaluate.js` has no cable or pipe capex line; `economics.gridCapexFactor` scales the connection charge only; T1 test 9j now asserts no option has a route line and that the 10 m lengths show with "Not costed"; the takeover plant's cable (`defaults.js:654`, `linkCapex`) is still costed. Lengths show as "not costed" in the run summary, the Site tab's table and the sizing sentences. The records say "not used in the costs".
- **One ledger and energy only.** No second cost path exists; no building cost is read from the designer; the area figures of the road (+22 % of site needed on the launch study) change no cost. The campus and block schedules still add up exactly to their totals with the road on, off, 0 m road with a clear strip, and 20 m/20 m (checked).
- **Site tab is space planning only.** `campusOnSite.js`, `SitePicturePanel`, `sitepicture.js` read the site model and draw; nothing writes to the run, the key (`computeKeyOf` leaves out `siteImage`), the hash (`normalizeInputs`), the PDF, a score, a rank or the ground-solar land. Test 117 checks the key, hash and study round trip; B58 passes.
- **Offline.** No `fetch`, URL or script added; the picture is a `data:` URL, accepted only as PNG, JPEG or WebP held in the file (`SRC_RE`, 12 million characters), and `img-src` in the Windows program allows `data:`. three.js 0.128.0 is bundled.
- **Old study files.** `readStudyFile` gives `siteImage: null` with no notice for a file saved before; a damaged picture is dropped with a notice (test 117).
- **Flag, never enforce.** Parts outside the buildable area, on soft exclusions or above a height limit are flagged and every building is drawn. With the area too small, all ten buildings are still placed (1 ha to 60 ha run).
- **No run on opening.** `n: 0, key: null` leaves the hook idle; the three actions call `clearRun`; Run restarts cleanly (effect depends on `computeKey`, 1 to 0 to 1 re-fires); an in-flight run is dropped (`reqRef` bumped, workers terminated). The stale-study fix for B37 works (B37 passes here). `prevLeader` now holds `ranAt`, not the run.
- **Beta wording.** Gone from the other screen strings and PDF sentences I read; the site-fit ranking inputs stay Beta controls and off.
- **Defaults.** `bldgRoad` and `bldgClear` carry a source line (`building.js` `SOURCES`, judgement, the owner's rule). The picture's record is labelled judgement.
- **Geometry.** Picture turn is clockwise on both the plan and the SVG; the 360-degree wrap is right; scale by two points and by width are right (test 117); placement picks the whole-fit nearest the POC and falls back to most buildable land.
- **Tests.** The route-cost test, the Beta tests and the summary test were changed to the new rule, and each now asserts the new rule (not a loosened bound).  I did not check B9 and B40 (the timing bounds that failed on GitHub); they are not part of this change.
