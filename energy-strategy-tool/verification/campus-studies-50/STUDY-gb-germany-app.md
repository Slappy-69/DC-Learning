# Agent B: Great Britain and Germany, and the app on screen (22 December 2026)

*Copy of the study report of 22 December 2026, made for work package 50. The commands and the names of scratch files are left out; nothing else is changed. It describes the tool at e0ee89b, before the fixes. What was done about each finding is in `CHANGES.md`.*

## 1. Summary

Six cases and 24 engine runs on `main` e0ee89b, plus the app on screen at three sizes. **The arithmetic is sound. Several leading answers are not ones I would put to a client.**

- **Standby before the grid (B-01, High).** The German 100 and 800 MW leaders use gas engines as main supply and as standby. At 800 MW, for 36 months, losing the gas supply loses all 1,080 MW. The tool says "resilience requirement met, with flags".
- **Small reactor (B-02, High).** With no gas, an SMR that nobody ticked ranks first in both countries, "Tier A, no conditions". German law grants no licence for one.
- **Two cliffs decide the answer (B-03, High).** 100 to 105 MW of IT in Germany moves the leader from 156 to 193 EUR/MWh. One month of grid delay (91 to 92) moves it from 200 to 158 and the first building from month 32 to 48.
- **Clashing defaults (B-04, High).** Default grid is 1.4 MW per MW of IT, default maximum PUE 1.5. All six blank runs therefore buy gas plant.
- **Good news.** Supply covers design load in every month, also with the spare units out, for all nine leaders checked. LCOE, carbon and unit counts rebuild exactly. Screen, PDF and engine agree. The campus fits at all three sizes. No page errors.

Would a developer build the leaders? Hiring 412 MW (DE) to 1,115 MW (GB) of 1.5 MW gas sets for 38 to 53 months is not something I found a European example of. The approved Elsham scheme plans about 50 MW on site for a 1 GW draw. That is judgement, not proof.

## 2. Results by case (rank 1)

| Case | Leader | EUR/MWh | Capex EUR m | g/kWh | Buildings start (month) | Score |
|---|---|---|---|---|---|---|
| DE-100-r1 | Grid + high-speed gas engines top-up bought early · retained-plant backup | 155.7 | 148 | 188 | 48 | 96.86 |
| DE-100-r2 | Grid + high-speed gas engines bridge → retain as backup · HVO N+1 pooled · PPA hybrid 100 % | 155.8 | 144 | 226 | 35, 36 | 87.86 |
| DE-300-r1 | Grid · High-speed gas engines top-up · HVO N+1 | 159.7 | 575 | 188 | 48 | 96.01 |
| DE-300-r2 | Grid + rented gas generation bridge → remove · HVO N+1 · PPA hybrid 100 % | 194.8 | 502 | 247 | 32, 32, 36 | 83.46 |
| DE-300-r3-a-late | Grid + high-speed gas engines bridge → retain as backup · retained-plant backup · PPA hybrid 100 % | 161 | 399 | 241 | 48, 48, 48 | 78.53 |
| DE-300-r3-b-nogas | Grid · SMR · HVO N+1 | 149.3 | 3600 | 56 | 84, 84, 84 | 70.66 |
| DE-300-r3-c-gas875 | Grid + rented gas generation bridge → remove · HVO N+1 · PPA hybrid 100 % | 209.7 | 502 | 247 | 32, 32, 36 | 83.88 |
| DE-300-r3-d-grid40 | Grid + rented gas generation bridge → remove · Medium-speed gas engines · HVO N+1 · PPA hybrid 100 % | 217.5 | 740 | 349 | 32, 32, 36 | 81.02 |
| DE-300-r3-e-flat | Grid + rented gas generation bridge → remove · HVO N+1 · PPA hybrid 100 % | 200.8 | 502 | 246 | 32, 32, 36 | 83.39 |
| DE-300-r3-f-noppa | Grid + rented gas generation bridge → remove · HVO N+1 | 196.3 | 502 | 247 | 32, 32, 36 | 83.41 |
| DE-800-r1 | Grid · High-speed gas engines top-up · HVO N+1 | 159.7 | 1535 | 188 | 48 | 96 |
| DE-800-r2 | Grid + high-speed gas engines bridge → retain as backup · retained-plant backup · PPA hybrid 100 % | 156.3 | 1061 | 213 | 48, 48, 48, 48, 48, 54, 60, 66 | 89.3 |
| GB-100-r1 | Grid · High-speed gas engines top-up · HVO N+1 | 226.3 | 196 | 156 | 48 | 89.58 |
| GB-100-r2 | Grid + rented gas generation bridge → remove · HVO N+1 · PPA hybrid 100 % | 232.9 | 169 | 170 | 33, 34 | 77.85 |
| GB-300-r1 | Grid · High-speed gas engines top-up · HVO N+1 | 227.2 | 575 | 146 | 48 | 87.24 |
| GB-300-r2 | Grid + rented gas generation bridge → remove · HVO N+1 · PPA hybrid 100 % | 233.7 | 502 | 173 | 34, 34, 36 | 79.98 |
| GB-300-r3-a-late | Grid + high-speed gas engines bridge → retain as backup · retained-plant backup · PPA hybrid 100 % | 207.3 | 399 | 161 | 60, 60, 60 | 55.57 |
| GB-300-r3-b-nogas | Grid · SMR · HVO N+1 | 179.3 | 3600 | 46 | 72, 72, 72 | 70.66 |
| GB-300-r3-c-gas875 | Grid + rented gas generation bridge → remove · HVO N+1 · PPA hybrid 100 % | 244.8 | 502 | 173 | 34, 34, 36 | 90.94 |
| GB-300-r3-d-grid40 | Grid + rented gas generation bridge → remove · High-speed gas engines · HVO N+1 · PPA hybrid 100 % | 227.1 | 740 | 348 | 34, 34, 36 | 88.54 |
| GB-300-r3-e-flat | Grid + rented gas generation bridge → remove · HVO N+1 · PPA hybrid 100 % | 239 | 502 | 173 | 34, 34, 36 | 79.49 |
| GB-300-r3-f-noppa | Grid + rented gas generation bridge → remove · HVO N+1 | 237.8 | 502 | 177 | 34, 34, 36 | 76.92 |
| GB-800-r1 | Grid + high-speed gas engines top-up bought early · HVO N+1 | 227.9 | 1535 | 145 | 49 | 85.27 |
| GB-800-r2 | Grid + rented gas generation bridge → remove · HVO N+1 · PPA hybrid 100 % | 239.2 | 1339 | 157 | 34, 34, 36, 42, 48, 54, 60, 66 | 83.93 |

Run 2 plan: first building month 24, then every 6 months. Grid full at month 72 (GB) and 84 (DE).

## 3. The director's four leads

- **(a) The 300 MW jump in Germany.** Proven: the environmental assessment step at 300 MW of heat (18 months instead of 6). Best owned-engine option at 300 MW: rank 91, EUR 156.0/MWh, score 78.4, against 194.8 and 83.5. Both are tier B; only lateness holds it down (18 against 3.3 months on average, about 15 points; cost gives back about 8). At 800 MW only four of eight buildings are late, so engines win again.
- **(b) Hire length.** GB 38 months at every size; DE-300 53 months. All above 24, so a condition and tier B. Above 60 the tier changes to C as designed.
- **(c) Development consent.** Yes, rented plant above 50 MW in England takes the 30-month step: ready in month 34.
- **(d) Lateness.** PDF page 1: plain, with dates and reasons. First results screen: only a chip, "Late 8 months".

## 4. Findings, in order of severity

### B-01 · High · new (related to 60, which covers islanded campuses only)
**Gas engines are both the only supply and the only standby for years before the grid, and the option still "meets" resilience.** Cases: DE-100 r2, DE-800 r2, GB-300 r3a, DE-300 r3a.

DE-800 leader: 396 x 3 MW engines, 0 MW grid and 0 MW liquid-fuel standby in months 48 to 83 (36 months). Losing the gas supply loses all 1,080 MW. DE-100: 92 of 135 MW (69 %) unserved, 47 months short. DE-300 grid +24: 375 of 405 MW, 60 months. The check counts the bridging plant as backup as if the grid were already there. Best option with full liquid standby: DE-800 rank 38, 169.0 against 156.3 EUR/MWh (+8 %), capex 2,280 against 1,061 m; DE-100 rank 23, 167.0 against 155.8. 71 of the top 100 at DE-800 have the gap. The only warning is a minor flag about gas "during a grid outage".

- Basis: measured (hand check by month) and read in code. Confidence: high.
- Code: `engine/evaluate.js:673-790 (bridgeRetained at 695, gasFlag at 785)`
- Tried to disprove: Looked for grid or liquid standby in those months (none at DE-800), and for any flag, summary or PDF page 1 sentence about the bridging years (none found). GB run 2 leaders and DE-300 run 2 do carry full HVO standby and pass.
- Fix: Test resilience twice: before and after the full grid date. Before it, plant that is running cannot count as its own standby. Fail the check, or raise a major flag naming the MW and months.

### B-02 · High · known (74, 53, 277); new: it takes rank 1, and Germany bans it
**Small reactor (SMR) ranks first although it is not ticked, as "Tier A, no conditions".** Cases: GB-300 r3b, DE-300 r3b, GB-300 and DE-100 r1 with grid default 1.5.

No gas: rank 1 in both countries, 179.3 (GB) and 149.3 (DE) EUR/MWh, score 70.7 against 38.4 and 47.6 for the next option. Capex 3,600 m, ready month 120, buildings at month 72 / 84. It also leads run 1 once the default grid is large enough (190.8 GB, 151.4 DE-100). It is the lowest-cost option in all six run 2 cases (rank 121 in GB, about 1,240 in DE). German Atomic Energy Act section 7(1) grants no licences for new commercial nuclear power.

- Basis: measured; law read on gesetze-im-internet.de. Confidence: high.
- Code: `engine/generator.js:196, 418; engine/buildability.js (no SMR test)`
- Tried to disprove: Checked techs.smr is false in the inputs. Checked it is not a one-off: two countries, two run types.
- Fix: Built-in options obey the ticks. Add a country bar for new nuclear (Germany at least) and a nuclear licence condition elsewhere.

### B-03 · High · new
**Two hard thresholds decide the leader and move cost by about EUR 37 to 43/MWh.** Cases: DE-100, DE-300, DE-800, GB-300.

(1) EIA at 300 MW of heat adds 12 months to engines. DE-100 sits at 293 MWth, so engines lead at 155.8; 105 MW IT gives rented plant at 192.7; 100 MW with a 250 MWth line gives 191.8; DE-300 with a 6-month EIA gives engines at 154.9. (2) Hire over 60 months is tier C. DE-300: grid month 91 -> rented, 200.2; month 92 -> rented falls to rank 1,317, engines lead at 157.6 and buildings start at month 48 instead of 32. GB flips between months 94 and 95 (240.2 to 207.6; start 34 to 60). The reader is not told that the answer hangs on one unit or one month.

- Basis: measured. Confidence: high.
- Code: `engine/programme.js:41; engine/buildability.js:111; defaults.js:1509, 1516`
- Tried to disprove: Changed one input at a time; each switch reversed the leader. The 300 MW figure itself is right for Germany (UVPG Annex 1, 1.1.1).
- Fix: Say on the leader when it lies within about 10 % of a threshold and show the option on the other side. Replace the 60-month cliff by a rising penalty. Between 50 and 300 MWth in Germany, show the preliminary EIA check as a risk.

### B-04 · High · new
**Two defaults disagree, so every "blank knowledge" run buys gas engines.** Cases: all six r1.

Default grid = 1.4 MW per MW IT; default maximum PUE = 1.5. Every run 1 therefore has a permanent shortfall of 0.1 MW per MW IT (10, 30, 80 MW), and all six leaders buy gas engines to fill it (or keep them as backup, DE-100). With 1.5 the engines go: GB-300 grid plus HVO is 230.0 (rank 17, behind the SMR).

- Basis: measured. Confidence: high.
- Code: `engine/defaults.js:1417, 1447-1450, 1806`
- Tried to disprove: Set the ratio to 1.5 with nothing else changed: the top-up disappears.
- Fix: Make the default grid equal IT x maximum PUE plus other load, as its own note says it should.

### B-05 · Medium · new
**The first results screen does not show that a strategy 20 % cheaper exists.** Cases: DE-300 r2.

Overview shows three cards and Options five; all are the same rented bridge, four of them with 315 to 324 MW of gas plant added beside a full 405 MW grid. Owned engines (rank 91, 156.0 EUR/MWh, 14.7 months later on average) are the sixth strategy, so they miss the cards. They appear only in one line of the summary and of PDF page 1. The leader's stated advantage is "capex in the best 3 %" (EUR 502 m), while its hire bill of about EUR 918 m (undiscounted) is not on the card or PDF page 1.

- Basis: measured on screen. Confidence: high.
- Code: `engine/cards.js; components/Overview.jsx`
- Fix: Always give one card to the cheapest adequate strategy, treat "same bridge plus unneeded plant" as one strategy, and show total hire beside capex.

### B-06 · Medium · new
**The whole rented fleet is hired for the first building.** Cases: GB-800 r2, (small at 100 and 300).

GB-800: 743 x 1.5 MW hired from month 34 although buildings start from month 34 to 66. 42,351 MW-months against 30,374 if hired in step. Present value EUR 1,280 m against 901 m: LCOE overstated by EUR 7.1/MWh (3 %). At 300 MW: 0.2 to 0.9.

- Basis: measured (own rebuild). Confidence: high.
- Code: `engine/evaluate.js:423 (steps only when retained)`
- Fix: Hire in step with the buildings, as retained plant already is.

### B-07 · Medium · new (judgement)
**Lead times and unit costs do not change with size.** Cases: all.

Rented gas: 2 + 2 months after consent for 85, 275 and 743 units (128 to 1,115 MW). Standby gensets: 20 + 6 months for 60 to 480 sets, and EUR 1,365 per kW of IT at every size. No market check on whether 1.1 GW can be hired. The approved real scheme at Elsham plans about 50 MW of on-site generation for a 1 GW draw.

- Basis: read in code and judged. Confidence: medium.
- Code: `engine/defaults.js:495-503`
- Fix: Lead time by fleet size, and a condition above a stated MW (for example 100 MW) that the hire market can supply it.

### B-08 · Medium · known (43); size new
**No option rents first and then moves to owned engines.** Cases: DE-300 r2.

The tool must choose between rented for 53 months (194.8, first building month 32) and engines (156.0, month 48). Renting for 17 months and then switching would keep the early dates at roughly EUR 172 to 182/MWh (hand estimate, not a run).

- Basis: estimate. Confidence: medium.
- Code: `engine/generator.js (one bridge choice)`
- Fix: Add a staged bridge.

### B-09 · Medium · known (66) and owner decision of 2026-10-18; effect on rank new
**In Germany the PPA leads only because its losses are left out.** Cases: DE-100, DE-300, DE-800.

Settlement left out of LCOE: EUR 7.3, 7.0 and 6.9/MWh (present value EUR 156 m at 300, 346 m at 800). With it, the leader costs 163.0 / 201.8 / 163.2 against 157.5 / 196.3 / 157.7 for the same option with no PPA. In GB it is under 1 and changes nothing. About half the contract is never delivered. Documented choice, worth revisiting.

- Basis: measured. Confidence: high.
- Code: `engine/evaluate.js (bookEnergy; ppaHedgeFlags 891)`
- Fix: Show LCOE with and without settlement; size the PPA to what the grid can deliver.

### B-10 · Medium · new (left over from the fix of 51)
**PDF: the comparison option "which waits for the grid" does not wait.** Cases: DE-300 and GB-100 PDFs.

DE-300 page 1 compares with #1159 "which waits for the grid". It has 9 x 35 MW gas turbines and starts two buildings in month 42. The option that really waits is #1287: month 84, 158.3 EUR/MWh, NPV 2,233 m. Against it the leader costs 2,098 m more (PDF: 732 m) for buildings 51 months earlier (PDF: 21). The EUR 116k per MW-month tile rests on this. In the GB-100 PDF the comparison option (#121) is the unticked small reactor of B-02, not named as one on page 1; the "GBP 158k per MW-month" tile rests on it.

- Basis: measured. Confidence: high.
- Code: `report/report.js:114, 216, 425`
- Fix: Say "has no bridging plant", or compare with grid only.

### B-11 · Medium · new
**Screen and PDF state 80 % IT utilisation; the AI training shape runs at 90 %.** Cases: all.

Energy at full load is 2,838 GWh = 300 MW x 0.90 x 1.2 x 8,760 h; 80 % would be 2,523. Run note, assumed-default flag and PDF page 2 all say 80 %. Stress (e), flat shape, does use 80 %, so its higher LCOE (+5.3 GB, +6.0 DE) is mostly a utilisation change, not a shape change.

- Basis: measured. Confidence: high.
- Code: `engine/run.js:421; report/report.js:335; engine/context.js:128-143`
- Fix: Print the utilisation the shape uses.

### B-12 · Medium · new
**NOx limit quoted from the wrong rule for small engines.** Cases: all with running engines.

The flag tests the summed heat input and quotes 75 mg/Nm3 (IED, 50 MWth or more) for engines of 3.9 to 6.8 MWth each. German law leaves units under 15 MWth out of that sum and out of those limits (13. BImSchV section 4(3)). 44. BImSchV section 16 sets 0.1 g/m3 for natural gas engines; at 5 % oxygen (my knowledge, not on the page read) that is about 37 mg at 15 %, stricter than quoted. "SCR needed" stays right. SCR cost is still left out.

- Basis: law read; conversion judged. Confidence: medium.
- Code: `engine/equipment.js:38-41; defaults.js:1207`
- Fix: Apply the 15 MWth rule and the German limit; add SCR cost for plant running 8,760 h.

### B-13 · Medium · new; may follow from OPEN-QUESTIONS 365, but differs from 350 and 351
**After a run the Site page does not draw the leader.** Cases: GB-100, DE-300, GB-800, DE-800.

The plant picker stays on "Gas engines, high-speed": it draws 6, 17 and 44 x 3 MW engines, sized at 1.5 x IT and not the entered 1.35. The leader is rented plant. Choosing #1 by hand draws it correctly (85, 275, 743 x 1.5 MW; DE-800 396 x 3 MW, labelled "rented plant" though owned). Everything fits at 20, 50 and 130 ha either way.

- Basis: measured on screen. Confidence: high.
- Code: `components/SiteView.jsx:103-108; components/site/SitePlanPanel.jsx`
- Fix: Start on the leader after a run; size the design plant from the entered PUE; label the plant by what it is.

### B-14 · Medium · new
**PDF sentences that contradict each other.** Cases: DE-300 PDF.

Bridge "needed from Mar 2029 for 60 months" (recommendation 3) against 53 months of hire and "needed Nov 2029" (page 1, recommendation 6). Recommendation 3 "allows 18 months" for permits; recommendation 6 "allows 6 months". "Screened 1,658 of 1,112 possible strategies". Garbled: "applies to the rented temporary generation (gas)), 6.6 MWth (HVO standby gensets (3.9 MWth per unit)". The UK term COMAH is used for a German site.

- Basis: measured. Confidence: high.
- Code: `engine/recommend.js:117, 136; report/report.js:321; report/plain.js:31`
- Fix: Use the option's own dates and consent months; count search sizes separately; fix the two-plant sentence.

### B-15 · Medium · new (related to 5)
**Identical options fill the top of the list.** Cases: r1 runs.

GB-300 r1: 11 options have exactly the leader's figures; the top 20 hold 3 distinct results. They are "no bridge needed" copies with a different unused bridge.

- Basis: measured. Confidence: high.
- Code: `engine/generator.js; engine/sizing.js (bridgeDropped)`
- Fix: Merge options whose bridge was dropped.

### B-16 · Medium · documented choice, worth revisiting
**The same weights price delay differently in each country.** Cases: DE-300, GB-300.

One month of average delay is worth EUR 5.2/MWh in DE and 1.4 in GB, because cost is scored on the spread of the leading group (156 to 331 against 218 to 265) and delay on a fixed 24 months.

- Basis: measured. Confidence: high.
- Code: `engine/scoring.js (scoreOptions)`
- Fix: Show the EUR per month implied by the weights, or let the user enter it.

### B-17 · Low · new
**PPA flag gives the full settlement twice.** Cases: all with PPA.

DE-300: 24.1 % and 75.9 % of the undelivered volume are each said to cost EUR 338 m. The total is 338 m.

- Basis: measured. Confidence: high.
- Code: `engine/evaluate.js:905`
- Fix: Split it or say it once.

### B-18 · Low · new
**"Left out by the engineer" when nobody left it out.** Cases: GB all.

Glanford Brigg (199 MW, 9.1 km) is unticked by default. Ticking it does not change the GB-300 top five.

- Basis: measured. Confidence: high.
- Code: `engine/run.js:411; report/appendices.js:65`
- Fix: Say "not ticked".

### B-19 · Low · new
**Breakevens print "x 1".** Cases: GB-100.

"#16 would lead if PUE rose to x 1". The grid is exactly 1.35 x IT, so any rise leaves a shortfall; the factor is rounded away.

- Basis: measured on screen; cause judged. Confidence: medium.
- Code: `components/BreakevenPanel.jsx`
- Fix: More digits, and say that the grid has no margin.

### B-20 · Low · new
**Fuel store about 6 % short for the stated efficiency.** Cases: all.

0.26 L/kWh against about 0.275 at 38 % efficiency and 34.4 MJ/L (my figure for HVO). 48 h becomes about 45 h.

- Basis: own calculation. Confidence: medium.
- Code: `engine/defaults.js (fuelStorage)`
- Fix: Derive it from efficiency and fuel.

### B-21 · Low · new
**Small screen points.** Cases: screen.

The engine accepts an unknown workload word without a message. Opening a study leaves the run log open, pushing the cards about 300 px down. "Options updated. Leader unchanged" after a first run. Large campus: "0 fit, 0 with flags, 0 do not fit". One run fell back from the worker to the main thread (30 s silence, on a shared machine; not seen again).

- Basis: measured on screen. Confidence: medium.
- Code: `useCompute.js:52; RunSummary.jsx`
- Fix: Minor fixes.

## 5. Stress tests on 300 MW (change from run 2)

| Test | GB (233.7) | DE (194.8) | Sensible? |
|---|---|---|---|
| a. Grid +24 months | 207.3, engines, start 60 | 161.0, engines, start 48 | No: a later grid makes power cheaper. The 60-month hire limit removes rented plant |
| b. No gas | 179.3, SMR | 149.3, SMR | No: B-02 |
| c. Gas 87.5 | 244.8 (+11.1) | 209.7 (+14.9) | Yes; the German rise matches a hand scaling of the fuel line |
| d. No grid now, 40 % later | 227.1, plus engines; 348 g | 217.5, plus engines; 349 g | Direction right on carbon. GB gets cheaper because gas undercuts the GB grid price |
| e. Flat load | 239.0 (+5.3) | 200.8 (+6.0) | Misleading: utilisation also falls from 90 to 80 % |
| f. No PPA | 237.8 (+4.1) | 196.3 (+1.5) | Yes, but see B-09 |

## 6. Checked and found right

- Hand checks: design load, N+1 counts, 48 h fuel rule, energy balance within 0.001 GWh, LCOE and carbon for the six run 2 leaders and three others. One per size was checked in full: GB-100, DE-300, GB-800.
- No month short of supply, also with one unit out per block of ten. HVO standby covers a gas loss in all GB run 2 cases and DE-300.
- England: 50 MW consent rule applied to owned and rented plant. Germany: 300 MW assessment threshold confirmed; 50 to 300 MW needs a preliminary check, which the tool does not show.
- Typing DE-300 from scratch gave the engine's figures. GB figures in pounds agree on screen and PDF.
- Site page: 2, 3 and 8 buildings fit on 20, 50 and 130 ha with the leader's plant. Plans took 3 to 5 s.
- Run times on screen: 20 to 54 s on one worker, 100 s once on the main thread. The computer was shared, so these are not clean timings.
- Compare, tornado and breakevens work.

## 7. Sources (14 searches or page reads; read 22 December 2026)

- [UVPG Annex 1](https://www.gesetze-im-internet.de/uvpg/anlage_1.html), [13. BImSchV section 4](https://www.gesetze-im-internet.de/bimschv_13_2021/__4.html), [44. BImSchV section 16](https://www.gesetze-im-internet.de/bimschv_44/__16.html), [Atomic Energy Act section 7](https://www.gesetze-im-internet.de/atg/__7.html).
- Grid wait: an industry survey puts the average at 6.1 years for 100 MW or more across five markets including GB and DE ([Data Center Knowledge, 16 December 2026](https://www.datacenterknowledge.com/energy-power-supply/europe-s-six-year-grid-wait-pushes-data-centers-toward-on-site-power)). It supports 72 months; 84 is plausible. I found no date for either site.
- Elsham: [Computer Weekly, 12 March 2026](https://www.computerweekly.com/news/366639995/Enormous-AI-growth-zone-datacentre-gets-planning-approval).

## 8. Limits

- Not checked against a source: GB and DE electricity prices, levies, carbon prices, equipment prices, hire rate, consent durations. The search allowance went on permits and grid dates.
- Not run: Monte Carlo, phone width, light theme, screen reader, the Windows program. Of the PDFs I read DE-300 pages 1 to 12 closely and page 1 of the others; appendices were only searched for broken values.
- First runs used `load.workload = 'aiTraining'`; the right word is `ai-training`. Two cases re-run: same figures.
- B-08 is a hand estimate. B-07 is judgement.
- The app was driven by script, so "confusing" is my reading of screenshots, not a user test.
