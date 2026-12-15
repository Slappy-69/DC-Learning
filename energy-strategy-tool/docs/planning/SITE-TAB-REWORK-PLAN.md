# Planning note: rework of the Site tab, starting from the "Data centre building block" artifact

Status: **planning only. Nothing is built.** Owner request, 2026-12-08: the Site tab should make use of the artifact (https://claude.ai/artifact/Md1rwWy4XxnrvHipVGUaQ5), as a rework with that as the starting point, not a side addition.

Written for: the owner, to decide the points in section 3 before a build.

**Research for this rework (2026-12-15):** plant sizes, spacing rules and real layouts are in `../research/site-layout-plant-2026-12.md`, with seven questions for the owner in its section 7.

## 1. What is there today

- **Screens:** `app/src/components/SiteView.jsx` and `app/src/components/site/` (including `SiteFitPanel.jsx`). Beta, hidden by default, kept out of the ranking and the PDF.
- **Engine:** `app/src/engine/site.js` (site model, 309 lines), `layout.js` (site layout, 523 lines), `sitefit.js` (site fit statuses, 319 lines), `geometry.js` (773 lines), `blocks.js` (284 lines).
- **Used beyond the Site tab:** the engine calls the site layout in every option run. `option.js` and `run.js` use `runLayout`; `context.js`, `montecarlo.js`, `breakeven.js` and `inspect.js` use the site model. The layout sets the land for ground solar, so the Site tab is not only a display.

## 2. What the artifact brings

- A 3D view, a plan drawn to scale and an area schedule for one building block.
- A generator yard, heat rejection, fuel and sprinklers, a campus roll-up and a comparison with today's tool.
- Calculations for one block, with 60 inputs in groups, two presets (cloud and AI) and a source label on every default.
- Its own defaults follow the project's labelling rule (sourced, calculated, inference, judgement, your input).

## 3. Decisions the owner needs to make first

- **A (revised 2026-12-08, owner):** the Site tab is for space planning only. The building designer does not change the finance, costs, ranking or PDF; it does not feed the engine. The rest of this item, as first decided, is superseded.
- **A. Earlier decision (2026-12-08, owner):** the artifact drives the Site tab in the sense that it designs the individual buildings. The campus side (boundary, editor, import, placement) stays. The engine's buildings and ground-solar land come from the artifact's building design, so the tab and the ranking agree. Expect ranking figures to move, and check them. Original options, for the record:
- **A (original text).** Which calculation drives the Site tab. The artifact's block calculation and today's layout engine work out land and buildings in different ways. Two sets of numbers on one tab would disagree.
  - **Option 1 (recommended):** the artifact's calculation becomes the Site tab's calculation. The engine's land for ground solar is then taken from the same calculation, so the Site tab and the ranking agree. This changes the engine, so it needs the full checks and may move some ranking figures.
  - **Option 2:** keep the engine's layout for the ranking, and show the artifact's block beside it, flagged where the two disagree. No ranking change, but the tab shows two answers.
- **B. DECIDED 2026-12-08 (owner, "Yes"):** shared inputs are entered once, in the main inputs, and the building designer uses them. (Claude's recommendation.)
- **C. DECIDED 2026-12-08 (owner, "2"):** one building type for the whole campus, cloud (air-cooled) or AI (liquid-cooled), chosen once. A mixed campus needs two studies. (Claude's recommendation was per-building choice; the owner chose one type per campus.)
- **D. DECIDED 2026-12-08 (owner, "1"):** every default in the artifact is checked against its source before the build (each link and figure confirmed; the project's labelling rule applies). This adds a step and uses usage allowance. (Claude's recommendation.)
- **C (3D library). Fixed requirement:** the 3D library is bundled inside the app, not loaded from the internet, to keep the Windows program offline (check D12).
- **B (original text). Whose inputs.** The artifact has its own inputs (IT load, generator rating, site area and others). Shared inputs (IT load, site area, campus load) should be entered once, in the main inputs. Agree?
- **C. The 3D library.** It must be bundled inside the app, not loaded from the internet, to keep the Windows program offline (check D12).

## 4. Rules that stay

- Flag, never enforce. A breached limit raises a flag and never hides, demotes or resizes an option.
- Beta. Hidden by default, labelled Beta, out of the ranking and the PDF. If Option 1 changes ranking figures, that is through the engine's land only, and must be stated to the owner.
- Every default keeps its source label and a link.
- One ledger for LCOE, NPV and cost breakdowns.

## 5. Steps (after the decisions)

1. Design note for the tab: layout, which inputs sit where, what each view shows. Owner approval.
2. Port the artifact's calculation into `app/src/engine/` as a module, with tests that reproduce the artifact's numbers for both presets.
3. Bundle the 3D library locally; check the offline rule.
4. Rebuild `SiteView.jsx` around the 3D view, the plan, the schedule and the checks.
5. Connect the shared inputs (decision B); connect the engine's ground-solar land (decision A, Option 1 only).
6. Tests, user guide chapter, Haiku checks, Opus review every third check.
7. Owner's yes before any merge.

## 6. Order with other work

**DECIDED 2026-12-08 (owner, "1"):** after the visual rework (packages 37 to 40) and the run-button change (package 42), the Site tab rework comes first, then the sizing search. (Claude's recommendation.)


The Site tab rework touches the same screens as the visual rework (packages 37 to 40) and the run-button change (package 42). Suggested order: finish the visual rework and the run-button change first, then this rework on its own branch.

## 7. What I have not checked

- How much of the artifact's calculation depends on its own page (the 3D drawing and the layout in the browser), and how much can be moved into the engine as plain code. Needs a short read of the full page.
- Whether the engine's layout can be replaced for ground solar without changing other results. Needs a test run.
