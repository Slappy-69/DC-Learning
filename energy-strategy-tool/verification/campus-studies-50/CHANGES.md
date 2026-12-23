# Work package 50: the full list of changes

23 December 2026, branch `feature/studies-fixes`, not merged. It answers the two campus studies beside this file. "D" is the number of a decision of the technical director: decisions 1 to 23 are OPEN-QUESTIONS 375 to 397, in the same order. A-xx and B-xx in a Finding column are findings of the studies; R-xx are findings of `REVIEW.md`. Files are under `energy-strategy-tool/app/`; those without a folder are in `src/engine/`.

The lists of options (A) and ranking (B) were written afterwards from the commits, the tests and the code. Figures marked (joined) are from runs of the joined code at 98f8c7a, before the review fixes; they hold every change at once. "Judgement" means no source. No default here has been checked by a person.

## A. Options, pass tests, plant

| ID | D | Finding | Before | Now | Why | Files | Test |
|---|---|---|---|---|---|---|---|
| A1 | 13 | A-02, B-02 (known issue 74) | The built-in options were always generated, ticked or not. FR 300 MW with no gas was led by a small reactor nobody ticked: EUR 126.4/MWh, capex EUR 3,600 m. | One is generated only when every technology it uses is ticked, or opened by hand in Choices. The others are listed under "values not generated" with the reason. If nothing at all can be combined, grid only is generated. FR 300 MW with no gas (joined): led by grid with diesel standby, EUR 113.0/MWh. | A result nobody asked for led the ranking. | defaults.js (untickedIn), generator.js (openArchetypes), components/RunSummary.jsx | A1 |
| A2 | 15 | A-01, B-04 | Unknown grid = IT x 1.4, beside a default maximum PUE of 1.5: a built-in shortfall, so blank studies bought gas plant. | Unknown grid = IT x (maximum PUE + other load), rounded up to 0.1 MW. 300 MW with nothing entered: 450 MW (was 420). A saved 1.4 is read as "not entered"; any other entered ratio is kept. | Two defaults contradicted each other. | defaults.js (resolveUnknowns) | A2 |
| A3 | 20 | A-11 | With gas "No", 956 of 1,290 options (PT 300) still bought gas plant that never ran. | Rule R5: gas engines, turbines, CHP, fuel cells, hired gas sets and gas standby sets are not generated when gas is "No". A nearby plant with its own supply stays. "Unknown" removes nothing. FR 300 MW with no gas (joined): 68 options in all. | Plant that can never run is not an option. | generator.js (R5, valuesNotGenerated) | A3 |
| A4 | 13 | A-02, B-02 (277, part) | A new reactor was tier A with no conditions, in Germany too. | Germany, Ireland, Switzerland, Austria: "unlikely", tier C, with the law named and a major flag. Every other country: a licence condition (tier B) and a minor flag. | The law grants no licence there. | countryrules.js (NUCLEAR_BARRED), buildability.js, equipment.js | A4 |
| A5 | 14 | A-02 (known issues 53, 64) | EUR 2.77 bn of a reactor's price was credited back in year 20, in the score too. | The LCOE and NPV shown keep the straight-line credit. The cost that is scored leaves out the nuclear part (`eco.pvResidualUnscored`). Other plant is unchanged. | A part-used reactor has few buyers. | evaluate.js, scoring.js (axisMetrics) | A4 |
| A6 | 16 | B-01, A-08 (known issue 60) | Engines that were the only supply and the only standby "met" the requirement. DE 800 MW: 1,080 MW lost for 36 months if gas failed. | In every month from the first building, losing any one supply (the grid, the gas network, a hydrogen supply) must leave the critical load covered by plant that does not depend on it. Spare units are left out. A leased or contracted neighbour does not count as standby. (The campus battery counted at first; it no longer does: R6.) Failing = "Does not meet", with the MW and the months. No backed load, no test. | Plant cannot be its own standby. | supplyloss.js (new), evaluate.js (resilience) | A5, A6 |
| A7 | 17 | A-04, B-07 | No limit on the size of a hire: 405 MW (PT 300), 1,115 MW (GB 800). | Above 100 MW on site: a condition. Above 300 MW: unlikely, tier C. Both can be edited on the Requirements page. | The largest temporary plant found on one European site is about 260 MW. | buildability.js, defaults.js, components/InputsPanel.jsx | A7 |
| A8 | 17 | A-04, B-07 | 2 + 2 months to deliver at any size. | 2 months more for each further 100 MW above the condition size, in proportion and rounded up: 101 MW 1 month, 200 MW 2, 405 MW 7. | A large fleet comes from several depots. | programme.js (hireExtraMonths), sizing.js | A7 |
| A9 | 18 | B-03 | A hire of 61 months was tier C; 60 was not. One month of grid delay changed the DE 300 leader. | The points lost rise in a straight line from 0 at 24 months to 30 at 60, and go on. Tier C from the length alone only above 120 months. Past 24 months it is still a named condition, so tier A becomes B (the two rank together). | One month should not turn an answer over. | buildability.js (hirePoints) | A7 |
| A10 | 19 | B-03 | Nothing said the answer hung on a limit. | `o.deliv.nearLimits`: within 10 %, on either side, of 300 MW of heat, 50 MW of generating plant (Great Britain), 100 and 300 MW of hire, 24 and 120 months of hire, 60 units. It changes no points and no tier. | The reader should know. | buildability.js (nearLimits) | A8 |
| A11 | 22 | B-20 | 0.26 L/kWh for every liquid fuel, beside an efficiency that needs more; a 48 h store lasted about 45 h. | Litres = 3.6 / (efficiency x MJ per litre), by fuel; tonnes at each fuel's own density. The old 0.26 is used only with the rebuild off. | The store must last the hours asked for. | defaults.js (liquidFuelUse), sizing.js, permitting.js | A9 |
| A12 | 21 | B-12 | The NOx limit went by the heat of the whole plant: 75 mg for small engines. | A unit below 15 MW of heat is not part of a large plant, so its own size sets the limit. Gas engines in Germany: 37 mg/Nm3 at 15 % oxygen. Others stay at 95 (small) or 75 (large). | The wrong rule was quoted. | equipment.js (noxLimit), defaults.js | A10 |
| A13 | 21 | B-12 (replaces row 264, the owner's "flag only" of 2026-11-13) | A flag said clean-up (SCR) was needed and not costed. | Costed for plant that runs above the exempt hours and cannot meet the limit. Bought plant: a capex line and a cost per MWh. Hired sets: a cost per MWh. Where the maker's low-NOx setting meets the limit nothing is costed and the flag says so; the point of efficiency it loses is not costed. The clean-up is not in the dispatch's running cost. | Plant that runs all year pays for it. | equipment.js (noxCleanUp), evaluate.js (bookNoxCleanUp) | A10, and the changed test 99 |
| A14 | 23 | B-08 (known issue 43) | Hire until the grid, or own engines: not one after the other. | Two new bridging values, "Rented gas sets, then own high-speed engines" and "... medium-speed engines". The hire is held at the 300 MW limit, spare sets included, and follows the buildings; a building it cannot carry waits for the engines. One month of overlap is paid. Both plants wait for the consent of the larger. Generated only as a bridge with its own standby sets (rule R6), and only when hire and engines are both ticked. | Keeps the early dates without years of hire. | defaults.js (C2), generator.js (R6), sizing.js (sizeStagedHire), supply.js, evaluate.js | A11 |
| A15 | not in the brief | B-08, A-04 | - | A third new value, "Rented gas sets up to the hire limit": the same capped hire that ends at the grid, with no engines after it; later buildings wait for the grid. Generated only where the peak demand less today's grid is above what the limit can carry (rule R7). It leads PT and ES 300 MW (joined). | Added after the staged bridge, while building. | as A14 | A11 |

### New defaults, A

| Input | Default (range) | Source or judgement |
|---|---|---|
| `requirements.rentalConditionMW` | 100 MW (50 to 200) | Judgement |
| `requirements.rentalUnlikelyMW` | 300 MW (200 to 600) | Judgement; read: EirGrid, Temporary Emergency Generation note, 26 March 2025 (Shannonbridge 256 MW), accessed 2026-12-23. GE Vernova is named for 264 MW with no link |
| `requirements.rentalExtraMonths` | 2 months per 100 MW (0 to 6) | Judgement |
| `requirements.rentalAbsurdM` | 120 months (84 to 240) | Judgement |
| `requirements.rentalUnlikelyM` | 60 months, as before; it now means the length at which the points reach those of an "unlikely" finding | Judgement |
| `grid.unknownFullPerITMW` | blank = maximum PUE plus other load (was 1.4) | Judgement |
| `fuel.liquid.hvo` | 34 MJ/L, 0.78 t/m3 | Drivkraft Sverige, HVO fact sheet, January 2026, accessed 2026-12-23 |
| `fuel.liquid.diesel` | 36 MJ/L, 0.84 t/m3 | the same |
| `nox.limit.gasEngineDE` | 37 mg/Nm3 at 15 % O2 | 44. BImSchV section 16, accessed 2026-12-22. The 5 % reference oxygen behind the conversion is general knowledge |
| `nox.smallUnitMWth` | 15 MW of heat | 13. BImSchV section 4(3), accessed 2026-12-22; used in every country on general knowledge of Directive 2010/75/EU |
| `nox.scr.enginePerKW` | EUR 60/kW (30 to 150) | Judgement; no published price found |
| `nox.scr.turbinePerKW` | EUR 150/kW (70 to 320) | Judgement between two US EPA examples, April 2024 |
| `nox.scr.perMWh` | EUR 1.5/MWh (1 to 3) | Judgement |
| `nox.scr.hiredPerMWh` | EUR 4/MWh (2 to 8) | Judgement |
| Nuclear barred (a list in the code, not in the register) | DE, IE, CH, AT | DE: Atomic Energy Act section 7(1), read 2026-12-22. IE: Arthur Cox, 12 June 2026. CH: a Wikipedia summary; the act was not read. AT: judgement; the text was not read |

## B. Ranking, money, prices

| ID | D | Finding | Before | Now | Why | Files | Test |
|---|---|---|---|---|---|---|---|
| B1 | 1 | owner, 2026-12-23 | Groups: every hour, tier, resilience, MW of IT, start, score. An option that left a building without power could lead. | Every hour; **powers every planned building**; tier A or B; resilience; MW of IT; start within the allowance; score. New `rankKeys.fullCampus` and `o.deliversAll`. The note reads "powers 3 of 4 planned buildings (75 of 100 MW of IT)". An option that leaves a building without power no longer marks a full one as dominated. | The owner's rule. | scoring.js, summary.js | 50b.1, changed test 73 |
| B2 | 2 | owner | - | `campusOptions` leaves the partial options out unless `showPartial` is on. Pinned and hand-made ones stay. If none powers it all, every one is shown with one sentence. When the leader is tier C the summary names the best buildable partial option. C draws the box (C15, C16). | The owner's tick box. | delivery.js (new), scoring.js (applyView), cards.js, view.js, summary.js | 50b.1, 50b.2 |
| B3 | 3 | A-03, B-16 | Cost and carbon ran to the worst option of the leading group (PT 100 MW: EUR 94 to 335/MWh). | Cost: from the best cost of the leading group to 1.5 times it. Carbon: 0 to 500 g/kWh in every run. Past the end an option scores 0; the order uses the score before it is held there. PT 300 MW (joined): EUR 105.7 to 158.5/MWh. | One absurd option set what a euro was worth. | scoring.js (fixedRanges, lineScore) | 50b.3 |
| B4 | 4 | A-03, A-09, B-16 (279) | The worth of a month of delay was hidden in the weights. | `run.scoring.impliedDelay` always (EUR per MWh and per MW-month, on the leader's energy), and the implied price of a tonne. An entered value is added as money to the scored cost, discounted once at the average planned start; the delay weight moved to cost at first and is now shared (R4); the LCOE shown does not change. 0 counts as entered. Joined, 300 MW: PT about EUR 135,000, DE 214,000, GB 252,000 per MW-month. | The reader can judge it. | scoring.js, summary.js, detail.js, defaults.js | 50b.4 |
| B5 | 5 | A-05, B-05 | The cheapest sound strategy could be on no card. | One card always goes to the cheapest option that powers the whole campus, is tier A or B and meets resilience, labelled "Cheapest workable strategy". A card already within 1 % of it on the same strategy takes the label instead. | The five cards hid it. | cards.js (cheapestWorkable) | 50b.5 |
| B6 | 5 | A-05, B-05 | Cards 2 to 5 were the leader plus engines that never ran. | Firm plant with 0 hours in the last dispatched year makes no new strategy. How the gap is bridged does: hired, own plant, staged, battery, nearby plant, or waits (`bridgeRoute`, `o.strategyKey`). | Five cards, five ways to do it. | cards.js, run.js | 50b.5 |
| B7 | 5 | A-14, B-15 | Options with the same figures filled the top of the list. | `o.sameAs`; `applyView` folds them into one row (`mergeSame`), after the filters. | One result, one row. | scoring.js | 50b.5 |
| B8 | not in the brief | A-14 | The sizing search listed "PPA 5 %" and small batteries as near copies of the leader. | When the smallest battery or PPA tried is the best of its mix, and the menu holds the option without it, nothing is added. The run note counts these mixes. | The search is saying "better without". | search.js | none of its own found |
| B9 | not in the brief | - | Breakevens, tornado, Monte Carlo and the search each had their own copy of the scoring. | One function (`scoreLikeRun`) for all. | They could drift apart. | scoring.js, breakeven.js, montecarlo.js, sensitivity.js, search.js | 50b.6 |
| B10 | 6 | A-15, B-09, B-17 (known issue 66) | The settlement on PPA energy that was not delivered stood outside LCOE, NPV and score (owner, 2026-10-18). | A year with a net loss counts, in its own ledger column (`ppaLoss`), in LCOE, NPV and score. A year with a net gain still does not. `eco.lcoeExPpaLoss` gives the figure without it. The flag gives the loss once. DE 300 MW with a hybrid PPA (joined): EUR 179.8/MWh, 174.8 without the loss. | The campus pays for the energy it cannot take. | evaluate.js, report/facts.js | 50b.7 |
| B11 | 6 | A-15, B-09 | The whole contract ran from the first load, years before the grid. | Each month the contract is the share of the load the connection can carry: 0 before there is a grid, all of it once the grid carries the load. | No contract for energy that cannot arrive. | dispatch.js (ppaInForce) | 50b.7 |
| B12 | 7 | A-12, B-06 | The whole fleet was hired for the first building. | Sets are hired as the buildings start, a month before each. Not where hired plant is kept as standby (that already came in steps) or on an islanded campus. | The rent was too high. | sizing.js (hireInSteps), evaluate.js | 50b.8 |
| B13 | 7 | B-05 | The hire bill was in the opex only. | `eco.hireTotal` (not discounted) and `eco.hirePV`. Both hold the rent of leased nearby plant too. DE 300 MW leader (joined): EUR 200 m (was about EUR 918 m). | It can be as large as the capex. | evaluate.js | 50b.8 |
| B14 | 8 | A-06 (known issue 63, part) | One figure for each country; Spain's held system services, Portugal's did not. | Charge = network + levies and taxes + system services, as parts, for PT, ES, FR, DE and GB. Other countries keep one figure, and the option says system services are not shown apart. The parts are in `run.gridCharge`, in a flag on each option and, since F4, on the Grid page and in the PDF. | One definition. | gridcharges-data.js (GRID_CHARGE_PARTS), context.js, prices-2026-12-data.js | 50b.9, changed price test |
| B15 | 9 | A-07 | One European price; no input. | By country and type for DE, FR, ES, PT, GB and NL; the European index elsewhere and for hour-by-hour matching. An entered price is used as it is. **A blank price is never below what the same farm would earn at the tool's own hourly prices.** At 300 MW, hybrid (joined): PT 52.1 (country figure 44.6), DE 69.7 (56.2), GB 80.0 (58.6), FR 51.5 (51.5). | No seller takes less than the market pays. | defaults.js (ppaStrike), dispatch.js (ppaMarketValue), evaluate.js | 50b.9 |
| B16 | 10 | A-13 | The power price stayed at its 2025 average while gas and carbon moved. | An optional link, off by default: change = share x (change in gas + change in carbon x 0.202) / 0.5. Plant is still dispatched at the base prices. Off, nothing changes. | So a gas test can move the grid price. | context.js (powerLinkOf), evaluate.js | 50b.10 |
| B17 | 11 | A-10, B-07 | Same unit price and delivery at every size. | Standby sets, owned gas engines and diesel or HVO prime sets: price by the whole order, extra months by what the first building needs; straight lines between the points. Not turbines, CHP or fuel cells. | A large order is cheaper and slower. | defaults.js (orderSize), sizing.js, evaluate.js | 50b.10, changed test 69 |
| B18 | 11 | A-18 | The whole substation was booked in year 0 if any grid existed. | Booked in the years the grid arrives, by the share that arrives. Existing test example, 20 MW now and 120 MW later: 20/120 in year 0, the rest in year 2. | Paid for as it is built. | evaluate.js (gridShareByYear) | 50b.10 |
| B19 | 12 | A-17 (known issue 42; 281) | Standby sets were always ordered after their permit. | `requirements.standbyOrderAtRisk`, off by default. On: the permit runs beside the delivery, and a minor flag says the order is at risk. No sum at risk is given. | Building 1 was 8 months late in every option. | sizing.js, evaluate.js, plancheck.js | 50b.10 |

### New defaults, B

| Input | Default (range) | Source or judgement |
|---|---|---|
| `scoring.costTop` | 1.5 x the best cost (1.25 to 2) | Judgement |
| `scoring.carbonTop` | 500 g/kWh (300 to 700) | Judgement: about what a campus on its own gas plant emits |
| `view.showPartial` | off | the owner, 2026-12-23 |
| `requirements.delayValuePerMWMonth` | blank (0 to 500,000 EUR per MW-month) | Judgement; blank = the weights decide |
| `requirements.standbyOrderAtRisk` | off | Judgement |
| `economics.powerPriceLink`, `...Share` | off; blank = by country | Judgement: GB, IE, IT 0.7; NL 0.5; DE 0.45; BE 0.4; ES, PT 0.3; FR 0.2; others 0.4 |
| `economics.orderSizes` | 100 MW: 1.00, 0 months. 300 MW: 0.97, 2. 800 MW: 0.94, 4 | Judgement |
| `utilities.ppaPrice` | blank (20 to 150 EUR/MWh) | see the PPA table |

Grid charge, EUR/MWh (network + levies and taxes + system services):

| Country | Parts | Total | Was | Source of the system services |
|---|---|---|---|---|
| PT | 10.5 + 1.0 + 13.2 | 24.7 | 11.5 | ERSE, consultation 142: the 2025 average, 13.18 |
| ES | 4.6 + 4.4 + 15.8 | 24.8 | 22.4 | Red Electrica, the 2025 average (R5; one month, 17.8, at first). The electricity tax (4.4) is new |
| FR | 4.1 + 28.9 + 0 | 33.0 | 33.0 | **Judgement**: paid through the network tariff; no page read |
| DE | 14.0 + 36.0 + 0 | 50.0 | 50.0 | TransnetBW, background to the 2026 prices: paid through the network charge |
| GB | 12.9 + 87.0 + 15.7 | 115.6 | 115.6 | Balancing charge, the mean of two half-years, from the November 2026 research |

PPA prices, EUR/MWh before EUR 5 of shaping, from KYOS, PPA Insights No. 19, June 2026 (market value for 2027 to 2036, not a signed contract), accessed 2026-12-23. Hybrid is the mean of solar and wind, worked out by B.

| Country | Solar | Wind | Hybrid | Baseload |
|---|---|---|---|---|
| DE | 47.2 | 65.2 | 56.2 | 78.5 |
| FR | 41.0 | 61.9 | 51.5 | 67.8 |
| ES | 37.0 | 52.7 | 44.9 | 65.1 |
| PT | 39.1 | 50.1 | 44.6 | 63.1 |
| GB | 64.6 | 52.6 | 58.6 | 73.5 |
| NL | 42.2 | 64.3 | 53.2 | 78.2 |

## C. Screens, PDF, words

Tests are in `tests/package50-c-tests.mjs`. "Before" figures are from the German 300 MW case unless another case is named.

| ID | Finding | Before | Now | Files | Test |
|---|---|---|---|---|---|
| C1 | B-10 | The PDF compared the leader with #1159, "which waits for the grid"; it has 9 gas turbines of 35 MW and starts two buildings in month 42. The leader looked EUR 732 m dearer for buildings 21 months earlier; EUR 116k per MW-month. | It compares with the best option that really waits (no plant of its own on site before the full grid; no other connection taken over): #1287, grid and standby plant. EUR 2.1 bn dearer, 51 months earlier, EUR 138k per MW-month. If none waits, the words say "with no bridging plant" and name its own plant. | report/facts.js (waitReference), report.js, figures.js | 220 |
| C2 | B-11, A-16 | Run note, assumed flag and PDF said 80 % IT utilisation; the run used 90 %. | They give the average the load shape uses: "90 % ... (AI training load shape)". The flag names the input that applies. | engine/context.js (usedUtilisation), run.js, assumed.js, report.js | 221 |
| C3 | B-14 | "needed from Mar 2029 for 60 months" beside 53 months of hire; "allows 18 months" and "allows 6 months"; "1,658 of 1,112 possible"; a garbled two-plant sentence; COMAH on a German site. | The option's own dates (Nov 2029, 52 months, hired from Oct 2029, 53 in all) with the plan's date beside them; each plant's own consent months; "all 1,112 possible combinations ... and 546 further sizes found by the sizing search"; a clean sentence; Seveso outside Great Britain. | engine/recommend.js (bridgeDates), report.js (screenedText), plain.js | 222 |
| C4 | B-17 | Two PPA flags each gave the whole EUR 338 m. | B put this right in the engine (the loss is given once and now counts). C: the option detail's row says "Loss on PPA energy the campus cannot take", counted, in place of "PPA hedge (not counted)". | components/OptionDetail.jsx, App.jsx (footer) | B's |
| C5 | B-18 | "left out by the engineer" for a plant nobody ticked. | "not ticked, so not in the analysis"; the old words stay for a plant switched off by hand in an older study. | engine/plants.js (plantLeftOut), run.js, appendices.js | 223 |
| C6 | B-19 | "#16 would lead if PUE rose to x 1". | "if PUE rose at all (the grid connection equals the design load, with no margin)". | engine/breakeven.js, BreakevenPanel.jsx | 224 |
| C7 | B-21 | An unknown workload word was accepted in silence. | A run note at Caution level names it and lists the words. | engine/run.js, defaults.js (WORKLOADS) | 223 |
| C8 | B-21 | Run details opened by itself after a run with a caution note and pushed the cards about 300 px down. | It closes after every run that finishes; its line shows "▲ n to check". It still opens while a run is in progress and when one fails. | App.jsx, RunStatus.jsx | 225 |
| C9 | B-21 | "Options updated. Leader unchanged." after a first run. | "Options ready. Leader: ...". | App.jsx | 225 |
| C10 | B-21 | "0 fit, 0 with flags, 0 do not fit" on a large campus. | "Not checked option by option on a campus this size", with where to check it. | RunStatus.jsx, RunSummary.jsx | 225 |
| C11 | B-21 | A worker silent for 30 s was given up and the run started again on the page's own thread. | 90 s. A judgement: a shared, busy computer reached 30 s with a worker that was alive. | useCompute.js | read |
| C12 | A-19 | The gas price flag named the April 2026 outlook; the figures are the October one. | The flag takes the name from the file that holds the path. | engine/countryrules.js, evaluate.js | 223 |
| C13 | extra | Section 1 of the PDF called the last two axes "time-to-power" and "deliverability". | "delay against plan" and "buildability", as on the screens. | report.js | read |
| C14 | B-13 | The Site page sized its own plant at 1.5 x IT whatever was entered (45 MW for DE-300) and did not say it was not the leader's. | It uses the entered maximum PUE and other load (0 MW for DE-300: the grid carries it, and the page says no plant is drawn). After a run a line says "This is the design's own plant, not the leader's", names the leader and offers "Use the leader's plant" in one press. An owned bridging plant is no longer called rented. | site/sitePlan.js, SitePlanPanel.jsx, sceneReport.js | 226 |
| C15 | owner | Options that leave a building without power stood among the rest. | Tick box "Also show options that do not power the whole campus (N)" on Overview, Options and Trade-offs. Off by default, one setting for all three, no new run, N always shown (greyed at 0). Off: they are left out of cards, list, chart and the PDF's alternatives and top 20, and each place says how many. GB-300 with no gas: 190 of 894 left out. | components/CampusTick.jsx, engine/optionfacts.js, Overview, RankedList, TopFive, ParetoView, report.js, appendices.js | 227 |
| C16 | owner | Nothing said so when no option powers the whole campus. | One sentence at the top of the three views and of the PDF, with the most any option powers; everything is shown and there is no box. When the leader powers it all but is tier C, a sentence names the best option that could be built. | as C15 | 227, 228 |
| C17 | B-05 | EUR 918 m of hire was on no card and not on PDF page 1; the leader's advantage read "capex EUR 502 m". | The hire bill and its months stand beside the capex on the Overview, the five cards, the verdict, the option detail, PDF page 1 (sentence and tile), section 4 and appendix C. | optionfacts.js (hireOf) and the views | 229 |
| C18 | B-05, A-05 | The first screen did not show the cheapest strategy. | The third Overview card goes to the cheapest workable strategy when it is not one of the first two, with its own green label; the same label on the five cards. | rankWhy.js, Overview.jsx, TopFive.jsx (B picks the option) | 230 |
| C19 | B-09, A-15 | One LCOE figure. | Where the PPA loses money, "EUR 187/MWh without the PPA loss" stands under EUR 188/MWh on cards, verdict, detail and PDF. | optionfacts.js (lcoeWithoutPpaLoss) | 229 |
| C20 | B-03 | The reader was not told that the answer hangs on a limit. | "Close to a limit" on the Overview card, the five cards, the verdict's Watch out, the detail, PDF page 1 and section 6 (A gives the text). | optionfacts.js (nearLimitsOf) | 229 |
| C21 | B-16, A-03 | The worth of a month of delay was hidden in the weights. | Requirements, under the weights: the figure the weights imply (GB-300 with no gas: GBP 140k, EUR 170k, per MW of IT) and a box for your own. Entered: re-scored at once, no run; the weight display moves from delay to cost. | InputsPanel.jsx, App.jsx, runState.js, useSteppedRun.js | 230 |
| C22 | A-14, B-15 | The list repeated one strategy and copies of one result. | "One per strategy" rows open in place to show the rest of that strategy ("135 more of this strategy"); options with the same results share a row ("+7 with the same results"), with a link to show each. | RankedList.jsx | read, browser |
| C23 | new inputs | - | Fields with help text for: PPA price, power price link and its share, size of the order (three rows), standby ordered before its permit. Each shows only when the engine has the input. | InputsPanel.jsx, data/help-text.js | look test 132 |
| C24 | found on the way | A plant that comes after the timeline (a reactor in 2037) was bought and priced but not named in the card's sentence. | "Later: SMR 320 MW from Mar 2037." | supplyStages.js | 230 |
| C25 | found on the way | The "beyond the latest acceptable start" badge ran out of its card and made the Options page 59 px too wide. | It wraps. | styles.css | widths 375 to 1920 checked |
| C26 | found on the way | "rented hvo generation". | "rented HVO generation". | generator.js (one line) | read |

### Choices made while building
- The third Overview card shows the cheapest workable strategy even when it ranks far down (DE-300: rank 618). It is labelled, and "Why here" says why it ranks there.
- With N = 0 the tick box stays on the page, greyed, so it is always in the same place.
- Run details no longer opens by itself for a caution note (it was OPEN-QUESTIONS 289, Claude's own reading).
- The Site page does not pick the leader's plant by itself (technical director's decision); one press does.
- The PDF compares with an option that waits even when a better-ranked option has no bridging plant.

## F. Finished on the joined code

Tests are in `tests/package50-f-tests.mjs`. The numbers F1 to F9 are given here.

| ID | Before | Now | Files | Test |
|---|---|---|---|---|
| F1 | A hire held at the hire limit counted as "waits for the grid", so the plain grid had no card of its own. | A route of its own, "hired plant up to the hire limit until the grid arrives". | cards.js | 240 |
| F2 | "Grid (rented gas sets, then own medium-speed engines bridge too late: ready after the grid)" filled ranks 3 to 5 with one result. | The option is named "Grid". A tag and a flag say why no bridge is bought. | generator.js, evaluate.js, sizing.js, components/RankedList.jsx | 241 |
| F3 | A staged or capped hire showed its bill without its length. | The months stand beside every hire bill. | optionfacts.js | 242 |
| F4 | The parts of the grid charge showed in a flag only. | A table with the sources on the Grid page, and a row in section 1 of the PDF. The field is now called "Charge on each MWh from the grid". | context.js (gridChargeOf), components/InputsPanel.jsx, report/report.js | 243 |
| F5 | The help said a blank PPA price is the country's figure. | It gives the figure and says that the tool never goes below what the farm would earn. | components/InputsPanel.jsx, data/help-text.js | 244 |
| F6 | The three lengths of hire had no field; the Dispatch view said a PPA loss is not counted; the PDF gave the old order of the groups. | Six hire figures in one folded group; the Dispatch view and the PDF say what the engine does. | components/InputsPanel.jsx, components/DispatchView.jsx, report/facts.js | 244 |
| F7 | Page 1 of the PDF gave the gap and not what bridges it when hired sets lead. | It names the hired sets, their months, what follows and which buildings wait. | report/report.js, recommend.js | read |
| F8 | "Close to a limit" said nothing about a hire held at the limit, as 264 MW is 12 % below it. | "The hire is held at the 300 MW limit", with the buildings that wait. | buildability.js | read; seen in runs |
| F9 | Engine version 0.5.2. | 0.6.0. | run.js | 78 |

## R. After the independent review

Tests are in `tests/package50-d-tests.mjs`. The decisions are OPEN-QUESTIONS 401 to 407.

| ID | Finding | Before | Now | Files | Test |
|---|---|---|---|---|---|
| R1 | R-01 | Nothing said that an option sat at the latest acceptable start, a line that can change the leader. | Within three months of it, on either side, the option says so. The line is the owner's and is not changed. | buildability.js (nearLimits) | 50d.4 |
| R2 | R-02 | Hundreds of engines bought for a year carried the same 6 points as any condition. | Points rise from 6 at 60 units to 30 at 800 (300 at first), and from 6 at 36 months of use to 30 at none. Judgement; the 800 is set beside engine orders of 2 to 4 GW for campuses in the United States (Power Magazine). | buildability.js (rampPoints), defaults.js | 50d.1 |
| R3 | R-03 | A removed plant was credited half the remaining value of its whole installed cost, contingency and NOx clean-up included, so buying for a year beat hiring. | Only the machine is sold: 60 % of the installed price (judgement, 45 to 75), without the contingency or the clean-up. PT and ES at 100 MW now hire instead of buying. | evaluate.js, defaults.js (`economics.resaleShare`) | 50d.2 |
| R4 | R-06 | With a value of delay entered, the whole delay weight went to cost, so carbon and buildability counted for less. (The review first said this changed two leaders; it withdrew that evidence.) | The delay weight is shared between the other three in proportion, and the delay money does not stretch the cost scale. | scoring.js | 50d.3, 50b.4 |
| R5 | R-08 | Spain's system services were one month of 2026, Portugal's a year. | Both are the average of 2025. Spain's charge: 24.8 (26.9 before the review). | gridcharges-data.js, prices-2026-12-data.js | 50d.7 |
| R6 | R-09 | A battery that cuts the peak every day counted as standby. | It does not. A battery bought as standby does. | supplyloss.js | 50d.5 |
| R7 | A-09 | A bridge's conditions cost the same points on any campus, while the delay it saves is averaged over the campus. | When the bridging plant leaves and no other plant runs on site, they count by the share of the IT that would start before the grid. | buildability.js (bridgeShare) | 50d.6 |
| R8 | S-01 | Bridging engines that were kept and never ran lost no points for a short use; the same engines sold lost 22. The word decided the leader in GB 300 and 800. | Both lose the same points, in proportion to the plant's share of the design load. Kept plant that takes the place of standby generators loses none. | buildability.js (keptIdle) | 50d.8 |
| R9 | S-02 | Nothing named a better option that missed the latest acceptable start by a month. | The leader names it, how late it is and by how much it misses, up to three months. | scoring.js (noteJustLate) | 50d.9 |
| R10 | R-04 | The cheapest workable option on its card could be 60 months late. | It must start in time; if none does, the label says how late. | cards.js | 245 |
| R11 | R-05 | Cards went to options at 1.9 times the leader's cost, or to tier C options. | None past 1.5 times the best cost, none in tier C when the leader could be built; fewer cards instead. | cards.js | 246, 249 |
| R12 | GitHub's browser checks | Two faults: the Results page went blank with "Not dominated" on and full rows; the trade-off frontier ran through options the tick box hides. | Both put right. | RankedList.jsx, pareto.js | 248, B3, B48 |
| R13 | seen on screen | Cards left out the engines between the hire and the grid; labels overlapped on the phasing chart; the PDF's second page was nearly empty and several figures gave different options one name. | Put right. | supplyStages.js, PhasingChart.jsx, report.js, figures.js | read |

**Not changed after the review** (known issues 100 to 102): the PPA floor compares different years (R-07); the words of the tick box (R-10); very large bought fleets can still lead (R-02, in part).

## Built differently from the decision

| D | What differs |
|---|---|
| 9 | A blank PPA price is raised to the market value at the tool's own prices. The decision did not ask for it. |
| 11 | "Owned engines" is gas engines and diesel or HVO prime sets only. |
| 13 | The bars on new reactors in Switzerland and Austria are weakly sourced (OPEN-QUESTIONS 399). |
| 15 | A ratio of exactly 1.4 that an engineer enters is read as not entered. |
| 16 | Loss of a hydrogen supply is tested too. |
| 18 | The length alone puts a hire in tier C only above 120 months. |
| 21 | Clean-up is costed only where the low-NOx setting does not meet the limit, and does not count when the tool chooses which plant runs. |
| 23 | A third bridging value was added: a hire held at the limit that ends at the grid. |

## Two earlier decisions of the owner are reversed

Under the owner's go-ahead of 23 December 2026 to carry out the report; reversible; for the owner to confirm. NOx clean-up was "flag only, no cost" (OPEN-QUESTIONS 264, now 395). PPA settlement on energy that is not delivered stood outside the cost (2026-10-18, now 380); losses now count, gains still do not.
