# Design note: the Site tab with the building designer

Status: **design only, for the owner to review. Nothing is built.** Follows `SITE-TAB-REWORK-PLAN.md`, decisions 2026-12-08 (A to D and the order).

Written for: the owner, to check the screens, the inputs and the rules before any code.

## 1. The idea in one paragraph

The Site tab keeps the campus: the boundary, the map, the editor and the import. Each building in the campus is designed by the building designer, which is the artifact's calculation. The designer works out the halls, galleries, generator yard, heat rejection, fuel, sprinklers and the substation, and shows them in 3D, in plan and in an area schedule. Every building is one cloud or one AI type, the same for the whole campus (decision C). The buildings then feed the engine, so the land and the plant in the ranking match the drawings.

## 2. Where things live

| Part | Where | Notes |
|---|---|---|
| Main inputs (IT load, campus load, site area, grid, weights) | Main inputs column | Entered once (decision B). The Site tab reads them and does not repeat them. |
| Campus inputs (boundary, entrances, road, fence, setback, landscape, SuDS, corridors, substation) | Site tab, left column | Campus-only. The artifact's campus group moves here, except IT load and site area, which come from the main inputs. |
| Building type (cloud or AI) | Site tab, top | One choice for the campus (decision C). Changing it re-runs the building design, with a confirmation. |
| Building inputs (halls, density, storeys, floor height, depth, offices share, electrical share) | Site tab, "Building" group | Starts from the chosen type's preset. Each field shows its label and source. |
| Standby power, fuel, heat rejection, block extras | Site tab, groups inside the building group | As in the artifact. Each group closed by default, with its main values on the closed line. |

Inputs in the Site tab keep the project's rules: every default is labelled and shows its source; a value the engineer changes is marked as entered.

**Decision 2026-12-08 (owner):** the Site tab is for space planning only. It does not change the finance, the costs, the ranking or the PDF. This replaces the "feeds the engine" part of decision A in `SITE-TAB-REWORK-PLAN.md` and the engine link in §6 below. Switching the designer on changes nothing in the results.

## 3. Screens

The Site tab has five views. The first is the default.

1. **Campus (plan and map).** The boundary, the buildings placed on it, roads, fence, setbacks and the substation. This is today's map, with each building drawn at its designed footprint. A list on the side lists the buildings with their status (fits, flagged).
2. **Building (3D and plan).** One building drawn in 3D and as a plan to scale, from the artifact. Turn, zoom, and a plan beside it. A legend in the project's colours (one colour per technology, as in the visual rework).
3. **Area schedule.** The artifact's schedule for one building, plus the campus total. Each row shows its share.
4. **Plant and checks.** The generator yard (sets, spares, yards, flue height), heat rejection, fuel, the substation, and the checks list. Each check is a flag, never a block (decision in §4).
5. **Compare with today's tool.** The artifact's comparison, kept as a table so the owner can see where the two methods differ.

The Site tab stays Beta: hidden by default, labelled Beta, and kept out of the ranking and the PDF through the settings. **Note:** the building designer does feed the ranking (decision A), so the Beta label and the PDF exclusion need a decision on how the ranking shows the change (see §5, question 1).

## 4. Rules that stay

- **Flag, never enforce.** A breached limit (a generator yard that does not fit, a flue too low, a building too tall for the plan) is a flag on the building. It never hides, demotes or resizes an option.
- **One ledger.** Cost figures from the building design go into the same yearly ledger as LCOE and NPV.
- **Source on every default.** The artifact's labels and links carry over, after the source check (decision D). Each default shows its label and source on hover and in the table.
- **Offline.** The 3D library is bundled. No network connection in the Windows program.
- **Reproducible.** The same inputs give the same drawings and numbers.

## 5. Questions for the owner (to settle before building)

1. **Beta and the ranking.** The building designer drives the engine (decision A), so it affects the ranking. Should the designer stay Beta and keep the ranking unchanged until switched on, or should it change the ranking as soon as it is on? *Recommendation:* hidden by default, and when on, it changes the ranking and the figures, labelled as a change, with the old figures kept in the run record.
2. **Campus building count. DECIDED 2026-12-08 (owner, "Yes"):** the Site tab reads the number of buildings and the phasing directly from the main inputs (section 2, "Load and phasing"). It does not ask for them again. The campus building list is derived from those inputs. (Claude's reading of the owner's words; the owner can correct it.) Original question: Today the campus is set as blocks in a table. With one building design per campus, should the number of buildings come from the campus IT load divided by the building's IT load, or should each building be entered? *Recommendation:* from the campus load, with an override per building.
3. **Campus placement.** When a building does not fit the boundary, should the tool place fewer buildings and flag the shortfall, or show all buildings and flag the overlap? *Recommendation:* show all and flag, consistent with "flag, never enforce".
4. **The artifact's 3D view in the PDF.** The PDF does not include the Site tab (Beta). Should the PDF stay as it is? *Recommendation:* yes, for now.

## 6. What changes in the engine

**Decided 2026-12-08:** nothing in the finance, the costs, the ranking or the PDF changes. The engine does not read the building designer.

- **Buildings:** the designer's buildings are for the Site tab's drawings and schedules only.
- **Ground solar land:** still taken from today's site layout, as now. **Confirmed 2026-12-08 (owner, "Yes").**
- **Layout runs:** today the layout runs inside every option run and is gated by the work limit. The designer runs once per building type and per inputs change, so it is cheap; the placement is the part that is repeated. This should be checked in a prototype before the build.
- **Tests:** the artifact's numbers reproduced for the cloud and AI presets, the checks, and the placement.

## 7. What I have not checked

- The artifact's full calculation (its lower half was not read in detail). The port depends on it, and it will be read in full when the port starts.
- The run-time cost of the placement inside an option run. Needs a prototype.
- How the artifact's 3D view performs on a phone-width screen (the project checks layouts at phone width).

## 8. Order of the work when it starts

1. Port the building calculation into the engine, with tests reproducing the artifact's numbers.
2. Campus placement and the flags.
3. Screens: campus, building, schedule, plant and checks, compare.
4. Engine links: buildings, ground-solar land, run flags.
5. User guide chapter and checks (Haiku each step, Opus every third).
6. Owner's yes before any merge.
