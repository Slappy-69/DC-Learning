# Building block calculation: port notes

Branch `feature/site-building-calc`, from `main` at `c253e8d`. Written 2026-12-08.

## What this is

The owner's artifact "Data centre building block" sizes one data centre building from its IT load and repeats it to size a campus. This branch moves its calculation into the tool's engine as plain functions. Nothing in the tool uses it yet.

- Source: the artifact at https://claude.ai/artifact/Md1rwWy4XxnrvHipVGUaQ5 (slug `a6fe145d-6c43-4ee1-a558-a231d83b1cc6`, version `1794776593-970a`, 804 lines, read in full on 2026-12-08).
- The artifact rests on the research report "Data centre building block layout" (15 November 2026).
- New engine module: `app/src/engine/building.js`.
- New tests: `app/tests/building-tests.mjs` (tests 88 to 93), registered in `app/tests/run-tests.mjs`. Renumbered 104 to 109 when merged into `feature/packages-36-42` (2026-12-10), where 88 to 103 were taken.

## What was ported

Everything the artifact works out, in the same order and with the same arithmetic, so the rounding comes out the same.

| Function | What it does |
|---|---|
| `computeBlock(P)` | One building: white space, gross floor, footprint, length (the depth is fixed), height; halls per floor; galleries and the office strip; standby sets (needed, spare, one or two yards by the frontage test, rows, stacking); flue height; heat rejection (roof first, the rest on the ground); belly tanks and tank farm; sprinklers and tanker stand; parking; the block's rectangle and its corners. |
| `computeCampus(P, block)` | The campus: equal buildings up to the block's IT load, every grid tried with the substation at the east end or the north side, loop road, fence zone, setback, landscape, drainage, corridors and gatehouses. Keeps the arrangement needing least land, with a penalty for long thin sites. |
| `substationArea(type, kv, mva)` | The on-site substation compound (report table 4). |
| `buildingChecks(P, block, campus, preset)` | The artifact's checks, in its order and words: ok, caution or note. They never change a result. |
| `blockSchedule`, `campusSchedule` | The area schedules the artifact lists, with m², m² per MW IT and share. |
| `buildingSummary` | The artifact's "Copy inputs and results" figures, with its names and rounding. |
| `toolTodaySiteM2(P)` | The artifact's rough reading of the tool today, for its comparison table. |
| `prepareBuildingInputs`, `buildingBlock` | The page's input handling (ranges, whole numbers, the two cross-checks) and everything at once. |
| `BUILDING_PRESETS`, `BUILDING_INPUTS` | The two presets (cloud, air-cooled; AI, liquid-cooled) exactly as the artifact defines them, and its 55 inputs with their ranges. |
| `buildingSource`, `buildingInputLabels` | Each default's label, reason and link, as the artifact gives them. |

Left out on purpose: the page, the plan drawing, the 3D view (it loads three.js from the internet), the campus plan and the copy button. Four inputs only shape the drawings (enclosure length and height, gantry height, unit height). They stay in the presets and change no number (test 92).

## Not wired in

- No engine file, screen or report imports `building.js` (test 93 checks every source file).
- The module imports nothing and makes no network call (test 93).
- The built page is the same as the committed `energy-tool-single-file.html`, apart from Windows line endings. So nothing was copied over it.
- Existing results do not change: the full Node suite passes (see "Test results").

This fits the owner's decisions recorded on `feature/visual-rework` on 2026-12-08 (not yet on `main`): row 296, the Site tab is for space planning only and the building design does not feed the engine; row 293, one building type per campus (the two presets); row 294, every default is checked against its source before the build.

## Labels and sources

Every default keeps the label the artifact gives it, with its reason and link. Changed inputs are marked "Engineer's value", with the preset value beside them, as in the artifact.

| Label | Cloud preset | AI preset |
|---|---|---|
| Sourced (read in a cited document) | 19 | 18 |
| Calculated (worked from sourced figures) | 4 | 4 |
| Inference (reasoned from evidence, stated nowhere) | 12 | 15 |
| Judgement (no source found yet) | 16 | 14 |
| Your input | 4 | 4 |

19 records carry a link in each preset. None is presented as verified: each record has `verified: false` and the note "Not independently checked. The source check is a later, separate step." The records are not in the tool's defaults registry (brief §18) yet. That belongs with the source check (row 294).

## How the figures were checked

1. The artifact's own calculation and text functions were copied, as they stand, into a scratch file and run in Node with a stand-in for the page. That gives the figures the page displays.
2. The port was compared with it on both presets and on 6,000 random sets of changed inputs within the artifact's ranges: 5,416 worked out, and 586 refused by the input checks on both sides. Every number, check text, schedule row and summary figure matched. No differences.
3. Tests 88 to 93 pin the displayed figures as plain values, so later changes show up.

Main figures reproduced (100 MW IT campus, 15 ha site):

| | Cloud | AI |
|---|---|---|
| Building | 169 × 65 m, 2 storeys, 22.0 m to the top of the roof plant | 162 × 65 m, 2 storeys, 22.0 m |
| Gross floor per MW IT | 733 m² | 350 m² |
| Halls | 8 of 3.8 MW | 6 of 10.0 MW |
| Standby sets | 19 × 2.8 MWe, one yard (17 needed + 2 spare) | 31 × 2.8 MWe, two yards (28 + 3) |
| Heat rejection | 25 units, all on the roof | 78 units, all on the roof |
| Building and yards per MW IT | 485 m² (the report's 485) | 288 m² (the report's 288) |
| Block | 16,373 m² | 19,466 m² |
| Campus | 4 × 25 MW, 12.58 ha, 8.0 MW per ha | 2 × 50 MW, 8.25 ha, 12.1 MW per ha |
| Left on the 15 ha site | 2.42 ha | 6.75 ha |

Also reproduced: the AIS and 220 to 400 kV substations, a 600 MW campus (three stations), a 120 MW AI building, stacked sets, both yards forced, ground heat rejection, four storeys, a tank farm, 2N sets and the input errors (test 91).

## Figures not reproduced, and why

- **The report's 100 MW campus areas.** The artifact quotes them as a reference: 12.8 ha cloud with GIS (14.7 with AIS) and 9.6 ha AI (11.8 with AIS). The artifact's own calculation gives 12.58, 15.10, 8.25 and 10.79 ha. The artifact says why: the report used "a looser arrangement than this grid". The port reproduces the artifact's calculation, not the report's arrangement.
- **GIS substation 0.92 ha.** The comparison table quotes 0.92 ha measured; the calculation uses 0.9 ha (report table 4). The port follows the calculation.
- **The tool today, 11.2 ha.** This is the artifact's simple estimate of the tool's rules (733 m² per MW for the building, 68 m² per MW for the standby yard, the substation, a 10 m setback, 15 % held back, a square site). It is not a run of the tool's own site layout. Its constants still match the tool's defaults (1.5 kW/m², gross-up 2.2, substation AIS 1.2 ha and GIS 0.4 ha at 110 to 150 kV).

Every figure the artifact calculates was reproduced.

## For the owner to check

1. **The flues on both presets.** The default flue rule (4 m above the parapet, 21 m) ends 1 m below the top of the roof plant (5 m allowance, 22 m). The artifact raises a caution on its own defaults. Keep the defaults, or raise the flue allowance to at least 5 m?
2. **The AI campus density.** The AI preset gives 12.1 MW IT per gross hectare, above the 3.4 to 11.6 the report found for edge-of-town campuses. The artifact shows this as a note.
3. **How many buildings.** The artifact splits the campus into equal buildings, as few as the block's IT load allows (100 MW gives 4 × 25 MW cloud, 2 × 50 MW AI). Row 297 says the Site tab reads the number of buildings and the phasing from the main inputs. When this is wired in, the campus step must take its buildings from there; `computeBlock` already works for any one building's IT load.
4. **Cloud or AI ranges in the checks.** The checks choose the cloud or the AI ranges by density (below 6 kW/m² counts as air-cooled), not by the preset. A cloud building at 7 kW/m² would be checked against the AI ranges.
5. **Two "Your input" labels.** The artifact labels the substation type and grid voltage "Your input", although their reasons describe measured and inferred areas. Kept as given.
6. **Input names.** The port keeps the artifact's short input names (`itMW`, `shSup`, `f2f` and so on), so the two can be read side by side. They can be renamed when the screens are built.

## Records

- Not changed, as asked: `STATUS.md`, `app/BUILD-NOTES.md`, `brief-v2/OPEN-QUESTIONS.md`, the screens, the styles. The user guide is not changed: no feature is built into the app.
- No Haiku or Opus review was run, as asked. The project rules ask for one before a merge.

## Test results

Run on 2026-12-08 in `energy-strategy-tool/app`, Node 22.23.5:

- `npm ci`: passed; 11 packages added (npm reports 1 moderate advisory).
- `npm run build`: passed. The built `energy-tool-single-file.html` is the same as the committed copy, apart from Windows line endings.
- `npm test`: 135 of 135 tests passed, 0 failed (exit code 0): 129 earlier tests and the 6 new ones (88 to 93). T1 run 19.20 s for 2,000 options; T3 18.55 s.
- Browser tests: not run, as asked.
