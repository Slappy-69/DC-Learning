# Decisions waiting for the owner, 2026-12-18

Written by a records session on `docs/records-2026-12-18`. Records only: nothing in the app changed.

**How to read it.** One entry for each decision. Each has the question in one sentence, the options, Claude's suggested answer with a one-line reason, and whether it is hard to reverse. Entries 1 to 12 block the merge of `feature/site-3d-model`, or are the merge itself. Entries 13 onwards do not block a merge.

**The owner's answer to the whole list (2026-12-19, 14:05 local): "Follow your recommendation in all 37".** So every entry takes its **Suggest** line, including the merges (entries 8, 11, 12, 32) and the branch tidy-up (31, 37). Entries 1 to 3, 5 and 6 were answered one by one first, the same way. Two points need a word: entry 4, where he asked for something else first (row 350), now takes (a); and entries 24 and 36 suggest different things for the number of buildings (entry 24: up to 30 and hand edits wiped; entry 36: confirm the build's up to 20 and hand edits kept), so that one is asked.

**Added 2026-12-19:** section D, the three branches finished overnight (Advanced site planning, the review fixes, package 45), their readings and the order to merge them.

**Where things stand (2026-12-18, GitHub checked about 22:40 UTC).** `main` is at 2ad3f3a; its checks passed and the Windows program is built from it. `feature/site-3d-model` is at dab2ee4 and is not merged. Its last checks were cancelled by the owner on 2026-12-16.

---

## A. What blocks the merge of `feature/site-3d-model`

### 1. Confirm Claude's readings for the 3D site (row 317)
- **Question:** Are these seven readings right for the "Site in 3D" view? The site is the launch study (ten buildings of 125 MW on 170 ha); it is a seventh view; plant comes from the option shown; it is space planning only; what finds no room is drawn beside the site in red; a month slider; coolers stand where the building design puts them.
- **Options:** (a) confirm all; (b) change named ones. Each reading can be changed later.
- **Suggest:** (a). Reason: the owner has seen the view and asked for further changes, not for these to be undone.
- **Hard to reverse:** No.
- **Answer (owner, 2026-12-19, 14:00 local): (a), confirm all.**

### 2. Confirm Claude's readings for two halls across each building (row 323)
- **Question:** Is "2 data halls wide" read right: two halls side by side on every floor, building 353 × 130 m (was 705 × 65 m), solar left out of the 3D picture only, every cooler on the roof (102 on each building)?
- **Options:** (a) confirm; (b) change. Note: no real building with two 65 m rows was found; the deepest found is 116 m.
- **Suggest:** (a). Reason: it is what the owner asked for, and it is an input that can go back to one hall.
- **Hard to reverse:** No. The opening study's campus land need falls from 152.7 to 137.1 ha.
- **Answer (owner, 2026-12-19): (a), confirm.**

### 3. Confirm Claude's readings for engines beside the halls (row 324)
- **Question:** Are the engines right as built? The 413 gas engines stand in strips 28 m deep along both long sides of each building, 41 or 42 at each building, 2 or 3 centred on each hall; rented engines first; a switch puts them back in yards. It is a picture only. No cost, score or rank changes.
- **Options:** (a) confirm; (b) change the strip depth or the sharing.
- **Suggest:** (a). Reason: it is what the owner asked for. Real design must still check noise, exhaust from 12 m stacks beside a 17 m building, and gas safety beside occupied halls.
- **Hard to reverse:** No.
- **Answer (owner, 2026-12-19): (a), confirm.**

### 4. Size of each building in the opening study (row 319)
- **Question:** Should the opening study keep ten buildings of 125 MW?
- **Options:** (a) keep ten of 125 MW. (b) Open with about 23 buildings of about 54 MW, as at Nierstein; this needs the number-of-buildings input (row 316) first. (c) Keep one phase per 125 MW and split each phase into two or three buildings.
- **Suggest:** (a) for now. Reason: (b) is the better answer and comes with row 316; row 323 already made the buildings shorter.
- **Hard to reverse:** No.
- **Owner, 2026-12-19 (asked this):** no choice made; he asked instead: "Make the site tab support infrastructure adapt to what the best option rank is and automatically create it during the run" (being built on `feature/site-follows-leader`, row 350). Still open.

### 5. Land for gas turbines (row 320)
- **Question:** Should turbines take 200 m² per MW in place of 120?
- **Options:** (a) 200, range 120 to 240. (b) Keep 120. (c) Another figure.
- **Suggest:** (a). Reason: Shannonbridge takes 208 with fuel tanks; Kilshane 240 for the whole site.
- **Hard to reverse:** No. Turbine options would need more land.
- **Answer (owner, 2026-12-19): (a), 200 m² per MW, range 120 to 240.**

### 6. The standby generator yard (row 321)
- **Question:** Should the standby yard use sets 6.25 m apart in a yard 25 m deep (about 155 m² a set) in place of 5 m and 21 m (105 m² a set)?
- **Options:** (a) the new figures. (b) Keep the old. (c) Keep the old and add a second row or two levels when a full yard does not fit.
- **Suggest:** (a). Reason: three drawings show 6.1 to 6.3 m and two show yards 23 to 27.5 m deep; the one whole yard known is 152 m² a set.
- **Hard to reverse:** No. It makes every campus a little bigger.
- **Answer (owner, 2026-12-19): (a), sets 6.25 m apart in a yard 25 m deep.**

### 7. Spacing rules, one at a time (row 322)
- **Question:** Which spacing rules should the Site tab use? Three parts: (a) gap between buildings; (b) distance from batteries to occupied buildings; (c) transformers.
- **Options:** (a) keep 15 m and assume sprinklers, or ask and flag. (b) 30 m everywhere (UK fire chiefs), or each country's own rule. (c) open gaps, or fire walls, which take less land.
- **Suggest:** (a) keep 15 m, flag it; (b) 30 m everywhere now, country rules later; (c) open gaps now. Reason: the safe side first; each can be refined.
- **Hard to reverse:** No. Claude asks these one at a time.

### 8. Merge `feature/site-3d-model` into `main`
- **Question:** Merge package 49 (Site in 3D, engines beside halls, two halls across, fuel cells 210 m² per MW, the layout research) into `main`?
- **Options:** (a) merge once its checks pass (entry 9). (b) Merge now without new checks. (c) Wait until the two rebuilds (Advanced site planning, look of the app) are in, then merge all in order.
- **Suggest:** (a) after entries 1 to 3 are answered. Reason: `main` is already inside the branch, so it merges straight in, and its last full run failed on a fixed fault (B59) and a timing bound (B40). Ask the rebuild agents which files they share with it before choosing (c).
- **Hard to reverse:** Fairly easy (a merge can be undone), but it changes every opening screen of the Windows program once rebuilt. Needs the owner's written yes.

### 9. Re-run the checks on `feature/site-3d-model`
- **Question:** Start GitHub's checks again on dab2ee4? The owner cancelled them on 2026-12-16 ("Stop any githubs or other integration runs … I want to change some features"). The full Node suite and the full browser suite have never run on this code.
- **Options:** (a) the owner presses "Re-run all jobs" on run 49807472400 (about 80 minutes). (b) A session pushes one more commit to the branch, which starts a run. (c) Wait until the owner has made his feature changes.
- **Suggest:** (c) if more changes are coming, otherwise (a). Reason: a run before the changes is wasted.
- **Hard to reverse:** No. It costs GitHub minutes only.
- **Update 2026-12-19:** no longer needed. `feature/advanced-site-planning` is built on this branch and passed GitHub's checks in full (run 50465656275), so this code has been checked.

### 10. The timing bounds of B9 and B40
- **Question:** Should the two browser checks that fail on timing be loosened? B9 (repaint after a weight change) has a 300 ms bound: GitHub's median was 399 ms, and 410 ms on the owner's computer. B40 (a timer) has a 250 ms bound: GitHub read 285 and 379 ms. Each failed once on the same code that passed on another run.
- **Options:** (a) widen both, for example B9 to 500 ms and B40 to 400 ms. (b) Keep them and re-run on a failure. (c) Remove them from the list that blocks a merge, and keep them as warnings.
- **Suggest:** (a). Reason: the app is as fast as before; the bounds were set for T1, and the launch study has 10,920 options.
- **Hard to reverse:** No. It is a test change. Brief §13 or the owner's speed target (OPEN-QUESTIONS 35) may name the 300 ms; check before changing.

### 11. Merge the records branches into `main`
- **Question:** Merge `docs/records-2026-12-16` and `docs/records-2026-12-18` (records only) into `main`, after the Sonnet review's records?
- **Options:** (a) yes, in order, after `docs/sonnet-review-2026-12-18`. (b) No; keep them off `main` until the code merges. (c) Merge only this one.
- **Suggest:** (a). Reason: `main` says "tidy" in places where the records now know better, and no check runs on docs branches.
- **Hard to reverse:** No. Needs the owner's written yes.

### 12. Merge `feature/known-issue-35` (known issue 35)
- **Question:** Merge the fix for known issue 35 that the owner chose on 2026-11-02 (choice B, row 131)? The Windows build with no weather stations gets an empty station list, and a new launch check D5c. It is two commits, in packaging only, never merged.
- **Options:** (a) merge. (b) Drop it. A fresh Windows build now passes anyway, because full weather data exists. (c) Rebuild it on the current `main`, then merge.
- **Suggest:** (c) then merge. Reason: it is a month old; `main` has moved far; test D5 on a fresh build first.
- **Hard to reverse:** No. Needs the owner's yes.

---

## B. Answers on built work (Claude's readings, for the owner to confirm)

Each reading below is reversible. Suggest: **confirm all** unless the owner has seen a fault. They are in `main` already.

### 13. Package 36 readings (row 299)
- **Question:** Are the 11 readings right for equipment classes? Starter set ticks both engine speeds and both rented fuels; combined cycle is firm plant only and unticked; old studies open with the new classes unticked; lead times replaced (gas engines 36 months, turbines 18, fuel cells 6 + 3); NOx limits by class; step loads; fuel cells flagged "untested in Europe"; best-fit rules.
- **Options:** (a) confirm; (b) change named ones.
- **Suggest:** (a). Reason: they follow the research the owner approved (rows 261 to 269). One effect to know: medium-speed engines (36 months) now take the "lead time over 24 months" penalty of 5 points.
- **Hard to reverse:** No.

### 14. Package 42 readings (row 301)
- **Question:** Are the readings right for "run only when asked"? Weather station found after opening; "Add and run again" becomes "Add to the inputs"; "Run simulation" always runs; a changed project name makes results out of date; the PDF of old results says so on its first page and in every footer.
- **Options:** (a) confirm; (b) change.
- **Suggest:** (a). Reason: they follow the owner's row 300 and 311.
- **Hard to reverse:** No.

### 15. Package 41 part 2 readings (row 302)
- **Question:** Are the readings right? Two months ("supply ready for the full design load" and "last building at full load"); "on the programme" counts every building; a bridge with no bridging duty is renamed; gas plant note on base-year prices (no figure changes); the Step down card rule.
- **Options:** (a) confirm; (b) change.
- **Suggest:** (a). Reason: they are the owner's choices of 2026-12-09 worked out in detail.
- **Hard to reverse:** No.

### 16. Package 43 readings (row 303)
- **Question:** Are the readings right for the building designer? Five views at first ("Buildings on the site" made six, row 307); one block per phase, with unequal phases drawn as equal blocks; the designer's 3D drawn by the tool; the design saved in the study but not read by any run; changing type asks first.
- **Options:** (a) confirm; (b) change.
- **Suggest:** (a). Reason: the owner has used the tab and moved it out of Beta (row 305).
- **Hard to reverse:** No.

### 17. Package 44 readings (row 304)
- **Question:** Are the readings right for the sizing search? Count limit 2,000; the search's size grid (battery 5 to 100 % in 5 % steps, 1 to 8 hours; solar and wind 10 to 100 %); up to 3 sizes per mix join the list, marked "sized by search"; no site layout for sizes tried; the weights used are those of the run.
- **Options:** (a) confirm; (b) change the grid or the limit.
- **Suggest:** (a). Reason: the menu stays as the cross-check, and T1's leader did not change. Also still waiting: the owner's look at the T1 comparison (`verification/sizing-search-44/COMPARISON-T1.md`): with the search the best option found on T1 has a smaller battery; the sizing search shrinks every battery to its smallest size, so the 13 best options have no battery.
- **Hard to reverse:** No. "Menu sizes only" switches it off.

### 18. The launch study's gap values (row 306)
- **Question:** Are Claude's gap values right for the study the app opens with? Grid now 100 MW; full 750 MW at month 36; one building per phase, every six months from month 18; 170 ha; gas available; hybrid PPA at 100 %; T1's location. With these, the leader's site-fit status reads "Does not fit" (status only).
- **Options:** (a) confirm; (b) give other values (the owner knows the real case).
- **Suggest:** (b) for any value he knows; otherwise (a). Reason: they are guesses where the owner gave none.
- **Hard to reverse:** No.

### 19. "Buildings on the site" readings (row 307)
- **Question:** Are the readings right? The designer's campus is placed whole inside the buildable area, turned and mirrored so the substation is nearest the grid connection; the site's setbacks replace the designer's; what does not fit is flagged, not moved; nothing is in the PDF.
- **Options:** (a) confirm; (b) change.
- **Suggest:** (a). Reason: the 3D work (rows 317 to 324) has built on this view, and the Advanced site planning rebuild may replace the whole-block placement.
- **Hard to reverse:** No.

### 20. The road round each building (row 308)
- **Question:** Are the readings right? The road runs on all four faces, 7.5 m wide and 3 m clear of the building; the 15 m gap and 8 m loop road stay as they were; the road and strip are counted in the land. Effect: the launch study's fenced campus grew from 91.6 to 111.4 ha; T1 needs 16.18 ha against its 15 ha.
- **Options:** (a) confirm; (b) lower the 15 m gap now that each building has its own road.
- **Suggest:** (b) is worth a look; otherwise (a). Reason: the 15 m gap and the new roads may count the same space twice. It is an input.
- **Hard to reverse:** No.

### 21. The site picture readings (row 310)
- **Question:** Are the readings right? Upload up to 2,400 pixels, kept in the study; scale by two points or by width; turned, moved and faded; the outline drawn on it becomes the site boundary and makes results out of date; nothing in the PDF or the run.
- **Options:** (a) confirm; (b) change. Not done: placing a picture by known coordinates, KML overlays, cropping, more than one picture.
- **Suggest:** (a). Reason: the owner asked for exactly this. The Advanced site planning rebuild draws an irregular outline, so tell the rebuild agent the answer.
- **Hard to reverse:** No.

### 22. Running: readings 2 and 3 (row 311)
- **Question:** (2) The results tabs, the Site tab among them, appear only after a run. Is that right? (3) The browser and packaging checks press "Run simulation" after opening. Is that right?
- **Options:** (2) (a) keep, so the Site tab and the site picture are reached after the first run; (b) show the Site tab before any run, since it needs no run. (3) (a) keep; (b) none: it only describes the checks.
- **Suggest:** (2) (b). Reason: the owner said on 2026-12-14 that he could not find the Site tab, and the tab needs no run for space planning. (3) (a).
- **Hard to reverse:** No. (2)(b) is a change of the screen and needs a work package line.

### 23. The Beta wording readings (row 312)
- **Question:** Are the readings right? An edited summary note is always printed in the PDF; the site-fit ranking inputs and penalty stay Beta controls, off by default, with no Beta badge on screen.
- **Options:** (a) confirm; (b) show the Beta badge on those controls; (c) remove the controls.
- **Suggest:** (a). Reason: the owner said "do whatever you think".
- **Hard to reverse:** No.

### 24. Number of buildings: the three open points (row 316)
- **Question:** For the number-of-buildings input with automatic phasing: how are the phase dates set, what is the most buildings allowed, and what happens to hand edits when the tick box is cleared? The rebuild of package 45 takes readings (rows 330 to 339); check them first.
- **Options:** (1) Dates: a first date and a gap in months, or another way. (2) Most buildings: 10 (today's table), or about 30. (3) Hand edits: kept after the tick is cleared, or wiped by the automatic phasing.
- **Suggest:** (1) a first date and a gap, default 6 months, as the launch study has. (2) 30. Reason: row 319 shows about 23 buildings of 54 MW is a real campus. (3) Wiped by the automatic phasing, after a warning. Reason: a clean rule is easier to explain.
- **Hard to reverse:** No, until built.
- **Update 2026-12-19:** the package 45 rebuild took other readings (row 330): up to 20 buildings, and hand edits kept when the tick is cleared. Answer this entry and entry 36 together.
- **Answer (owner, 2026-12-19): as built in package 45: up to 20 buildings, hand edits kept when the tick is cleared.**

---

## C. Older questions still marked open

### 25. Fuel-cell delivery allowance and first-of-a-kind SMR cost (row 284)
- **Question:** Should a European delivery allowance for fuel cells, and a first-of-a-kind cost for an SMR, be researched and added?
- **Options:** (a) research them (as part of entry 28) and add them. (b) Leave them out and keep the flags: fuel cells "no European data centre deployment named"; SMR at €8,000/kW.
- **Suggest:** (a), later. Reason: today's flags are honest, but fuel cells and SMRs rank on figures with no European backing.
- **Hard to reverse:** No. Left out since 2026-12-09.

### 26. The realism review's design questions (rows 277 to 283)
- **Question:** Which of the seven design changes from the review of 2026-11-14 should be built? They have no default.
- **Options, one line each:** 277 starting options obey the ticks, or are labelled "not selected" (known issue 74); and a new technology such as an SMR becomes tier C or tier B with its consents. 278 cards by strategy with "wait" and "best bridge" lines (known issue 75). 279 a money value for a delayed MW (lost rent), blank by default. 280 which conditions make an option tier C. 281 plant ordered at risk (known issue 42). 282 no options a developer would not build, or ranked below. 283 which missing concept first: a flexible grid connection, an operating plant's connection, rental depth (known issue 77).
- **Suggest:** the review's own recommendations: 277 (a) and (i); 278 (a); 279 (a); 280 (a); 281 (a); 282 (a); 283 (a). Reason: they came from a review of the whole option set. Decide 277, 278 and 283 first; they close known issues 74, 75 and 77.
- **Hard to reverse:** Mixed. Each changes figures or ranks and needs its own work package. Easy until built.

### 27. The 500 MW Pego case as a study of its own (row 254 (d))
- **Question:** Should the 500 MW IT Pego case (rented gas bridge removed at grid arrival, gas-engine top-up, about €124 to 128/MWh) be made a study?
- **Options:** (a) yes; (b) no.
- **Suggest:** (b) for now. Reason: it needs the realism rebuild's later changes first; it is a client piece of work.
- **Hard to reverse:** No.

### 28. Package 0: the defaults research (paused 2026-11-02)
- **Question:** Restart the defaults research? About 590 of 640 records are "indicative — unverified"; none is "verified".
- **Options:** (a) restart, starting with the values that move the ranking most: gas price (known issue 61), the grid adder (63), grid-side capex (62), the SMR and fuel-cell figures (284). The owner approves each source and each change. (b) Keep paused. (c) Research only the four above.
- **Suggest:** (c). Reason: they close four known issues and the tool is used for client work now.
- **Hard to reverse:** No. Nothing changes without the owner's approval of each default.

### 29. Older readings from work packages 22 to 31 (rows 148 to 152, 236 to 243, 289)
- **Question:** Confirm Claude's readings from the builds of 2026-11 and 2026-12? They cover the PDF's front figures, plain flag lines, shorter appendices, new figures and recommendations (148 to 152); grid charges and country adders (236); cable and gas defaults (237); GB commitment fee and Ireland's de-rated test (238); supply contracts (239); renewable plants (240); technology ticks (241); renewable plants in the analysis (243); and the visual rework (289).
- **Options:** (a) confirm all; (b) go through each.
- **Suggest:** (a). Reason: the app has run with them for weeks and the owner has not objected; he said to build without questions.
- **Hard to reverse:** No.

### 30. Draft package 46: the Site tab's space planning
- **Question:** Agree package 46 as written, now that part is built (package 49) and the Advanced site planning rebuild is running?
- **Options:** (a) agree it as the plan, with the rebuild's outline, buildings placed one by one, ponds and MW limit added. (b) Run the research brief first (`docs/research/site-layout-research-brief-2026-12.md`; it is ready, and the 3D work has already done much of it). (c) Leave it a draft.
- **Suggest:** (a) after the rebuild reports. Reason: the rebuild decides what is left in 46.
- **Hard to reverse:** No.

### 31. Branch tidy-up (package 48, step 5)
- **Question:** Delete the branches that are fully in `main`? The list is in `STATUS.md`. A session cannot delete branches; only the owner can.
- **Options:** (a) delete the "fully in main" group; (b) also the two old records branches; (c) keep all.
- **Suggest:** (a). Reason: nothing is lost; each can be recreated from its last commit. Keep the others until entries 11 and 12 are answered.
- **Hard to reverse:** Easy (recreate from the commit), but only until GitHub drops the commit.

---

## D. New on 2026-12-19: three finished branches

All three are pushed and not merged. Checked on GitHub on 2026-12-19.

### 32. The order to merge
- **Question:** In which order should the finished branches go into `main`?
- **Options:** (a) `feature/site-3d-model` (49), then `feature/advanced-site-planning` (built on 49), then `feature/review-fixes-48`, then `feature/app-look` (45); (b) another order; (c) hold some back.
- **Suggest:** (a). Reason: the second is built on the first, and 45 changes the most files, so it goes last and takes the small clashes (`App.jsx`, `Field.jsx`, `SiteView.jsx`, the user guide).
- **Hard to reverse:** A merge into `main` can be undone, but it is untidy. Each merge needs the owner's yes.

### 33. Advanced site planning readings (rows 325 to 329)
- **Question:** Are these right? The substation goes nearest the grid connection, then each building nearest it, 15 m apart (325); "complete" means every plot, the substation and every plant compound on the site (326); ponds may fall short by one small pond, 60 × 40 m (327); "Site in 3D" opens with each building placed on its own (328); the live page is left as it is (329).
- **Checks:** GitHub run 50465656275 on 690c8f5 passed in full. Node suite 157/157.
- **Suggest:** confirm all. Reason: they replay the 16 December build that the owner saw.
- **Hard to reverse:** No.

### 34. Review fixes readings (rows 345 to 349) and known issue 79
- **Question:** Are these right? A new run lets go of the stored tornado, breakeven and Monte Carlo results, so they are run again after it (345); opening a study (346); the Site tab keeps its state across a run (347); the site picture checks (348); the launch study's example values carry an "example value" tag (349). Known issue 79: those example values are not yet flagged on each option, because that would change the cards' counts and the PDF.
- **Checks:** GitHub run 50467392360 on b25e8fd passed in full. Node suite 157/157.
- **Suggest:** confirm 345 to 349; for 79, flag them on each option too (the rule in `CLAUDE.md`), as a small later fix.
- **Hard to reverse:** No.

### 35. Review findings left for the owner (N-5, N-10)
- **N-5:** the browser checks open the T1 example through a test address (`?example=t1`) that ships in the app, and the launch study misses two layout bounds (B19, B48). Options: (a) keep T1 for those checks and add launch-study checks with their own bounds; (b) move every check to the launch study. Suggest (a).
- **N-10:** the road round each building joins the campus roads only on a face with no yard. Options: (a) add a link road through each yard; (b) leave it as a drawing note. Suggest (a), with package 46.
- **Hard to reverse:** No.

### 36. Package 45 readings (rows 330 to 333)
- **Question:** Are these right? Phase dates from a first building date and a 6-month gap, up to 20 buildings, the hand-edited table kept when the tick box is cleared (330); the tab order and the results views as a second row after a run (331); the Overview's top three are three different strategies, the diagram not in the PDF (332); the help says what each input is and how it is used, with no decision history (333).
- **Checks:** Node suite 156/156 and PWA 12/12 here. GitHub's run on a13347f (50493344500) was still running when this was written; read it first.
- **Suggest:** confirm all. Reason: they follow the owner's words in rows 313, 315 and 316.
- **Hard to reverse:** No.

### 37. Branch to delete: `wip/review-fixes-48`
- A safety copy of the review fixes, made when an agent stopped mid-work. Everything in it is in `feature/review-fixes-48`. Safe to delete.
