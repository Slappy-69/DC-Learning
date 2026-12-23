# Review of work package 50 (commit 98f8c7a, compared with e0ee89b)

*Copy of the reviewer's report, made for the repository. The run commands and the names of scratch scripts are left out; nothing else is changed. File names without a folder are in `energy-strategy-tool/app/src/engine/`. "Decision" 1 to 23 are OPEN-QUESTIONS 375 to 397, in the same order. The second look, at the end, corrects the first in one place (R-06). What was done about each finding is in `CHANGES.md`.*

23 December 2026. Read only. Nothing in the repository was changed.

## Findings

### R-01. High. The 24-month latest-start line flips the leader, and no warning names it

The rule predates this package (owner, 2026-11-12). The gap is that decision 19's warnings leave it out.

Case: GB, four equal buildings at months 24, 30, 36, 42; grid now 10 % of IT, full 1.35 x IT.

| 600 MW IT | Leader | EUR/MWh | Capex EUR m | NPV EUR m | Latest building | Score |
|---|---|---|---|---|---|---|
| Allowance 24 (default) | Staged bridge, engines retained + 665 MW aeroderivative turbines (4,502 h) + PPA | 252.2 | 2,527 | 9,918 | 18 months late | 59.4 |
| Allowance 26 | Staged bridge, engines removed | 231.4 | 1,528 | 8,704 | 25 months late | 61.4 (65.0 in the default run) |

- One month over the line costs about EUR 1.0 bn of capex. The turbines buy 7 months on the later buildings.
- Size sweep: 500 to 600 MW moves the leader from 223.9 to 252.2 EUR/MWh (+12.7 %).
- GB300 and GB800 leaders sit at exactly 24 months. `nearLimits` says nothing about it.
- PT800 and ES800 sit at exactly 24 too. ES800 engineer's case: grid month 48 gives "wait", month 49 gives a hired bridge.
- Code: `scoring.js` rankKeys `onTime`; `buildability.js` nearLimits (no lateness entry).
- Tried to disprove: changed only the allowance. The leader changed. It is a documented owner rule, so the rule itself is "worth revisiting", not a defect.
- Fix: add a near-limit line for the latest start, naming the option on the other side. Better: ask the owner whether the line should cost points, rising with months, as decision 18 did for hire length.

### R-02. High. Leaders buy whole engine fleets for one year

| Case (joined leader) | Own engines | Months used before removal |
|---|---|---|
| GB800 | 360 x 3 MW = 1,080 MW; EUR 731 m with clean-up; credit EUR 386 m | 12 (60 to 72) |
| GB300 | 408 MW; EUR 283 m | 12 |
| GB100 | 129 MW | 12 |
| PT100, ES100 | 123 MW | 12 (36 to 48) |
| DE800 | 1,188 MW, plus 297 MW hired first | 36 |

- Hire above 300 MW is tier C. Buying 1,188 MW for three years is only the conditions "unit count" and "resale".
- GB800 also carries 1,200 MW of HVO standby at the same time. The dispatch shows engine energy in one model year only (4,901 GWh).
- A developer would not order 1,080 MW of engines, with a 30-month consent, to run them for a year. Judgement.
- The arithmetic is consistent with a priced delay (EUR 249k per MW-month implied in GB). The fault is that nothing tests whether it can be done.
- Code: `buildability.js` (size test for hired plant only; `resale` is a condition); `evaluate.js` bookReplacementsAndResiduals.
- Tried to disprove: with resale at 0.2 (the input's own low bound) GB300, GB800 and DE800 keep the same leader. PT100 does not: it flips to 85 hired sets (capex 265 to 168 m). So resale decides PT100 and ES100 (ES100 by the same mechanism, not re-run).
- Fix: treat owned plant used under about 24 months, or an owned bridge above the hire limit, as a named finding with points that rise. At least put a warning on the leader and in the owner's report.

### R-03. Medium. The resale credit applies to the whole installed cost

- A removed plant is credited 50 % of the remaining book value of the installed price, SCR included. Installation and site works cannot be sold.
- One year of use then costs about 53 % of the price: about EUR 31 per kW-month against EUR 42 for hire. This is why buying beats hiring.
- Code: `evaluate.js` bookReplacementsAndResiduals (`* E.salvageFraction`). The 0.5 is older than this package.
- Fix: credit the equipment share only, less removal cost.

### R-04. Medium. "Cheapest workable strategy" can be four years late

| Case | Card | Months late (latest building) | Leader |
|---|---|---|---|
| DE300 | Grid, diesel standby, 158.4 EUR/MWh | 60 (start month 84) | 176.2, 12 months |
| GB300 | Grid + 456 MW engines, 204.9 | 55 (month 79) | 232.7, 24 months |
| GB100 | Grid + 168 MW engines, 206.8 | 54 | 234.1, 10 months |

- "Workable" does not test the latest acceptable start, which the client set at 24 months. The card does show the late block.
- Code: `cards.js` cheapestWorkable (no `onTime`).
- Fix: require `onTime` when any option has it; otherwise say "cheapest, but late".

### R-05. Medium. Cards still show weak or near-copy strategies (A-05 partly gone)

- ES300: cards 3 and 4 are islanded plants at 221.6 and 224.5 EUR/MWh (ranks 753 and 755, score about 21), beside a leader at 119.9.
- GB300: cards 2 to 4 are the leader's bridge with extra engines and a PPA (ranks 7, 21, 34). Card 3 adds EUR 270 m of capex.
- ES300: the top 20 of the raw list holds one strategy.
- Fix: drop strategy cards costing more than, say, 1.3 times the leader; show fewer cards.

### R-06. Medium. Typing in the implied value of delay changes the leader

| Case | Implied value shown (EUR per MW-month) | Entered back: leader |
|---|---|---|
| ES300 | 137,324 | changes: hired bridge (8 months late) to engines as backup (18 months late) |
| DE300 | 213,765 | changes: staged bridge to owned engines |
| GB300 | 252,294 | same |

- The delay weight moves to cost (0.35 to 0.60), so carbon and buildability count for less. The user expects no change.
- Code: `scoring.js` (`w = delay ? {...cost: w0.cost + w0.ttp}`), impliedRates.
- Fix: keep the cost weight and rate, or say on screen that entering a value also reweights.

### R-07. Medium. PPA prices by country are mostly not used (A-07 partly gone)

The price is the higher of the sourced figure and the tool's own market value.

| EUR/MWh, sourced / used | Solar | Hybrid |
|---|---|---|
| ES | 37.0 / 52.2 | 44.9 / 51.1 |
| PT | 39.1 / 54.5 | 44.6 / 52.1 |
| DE | 47.2 / 74.7 | 56.2 / 69.7 |
| GB | 64.6 / 87.7 | 58.6 / 80.0 |
| FR | 41.0 / 53.0 | 51.5 / 51.5 |

- Solar is overridden in all five countries. A flag says so. An entered price works.
- It compares 2027 to 2036 prices with a 2025 hourly profile, so the floor mostly measures the vintage gap. The data note itself says the tool's 2025 average is higher.
- Code: `evaluate.js` bookEnergy (`Math.max(strike.sourceValue, strike.marketValue)`).
- Fix: tell the owner plainly; or scale the market value to the same years before flooring.

### R-08. Medium. Spain and Portugal still use different bases (A-06 partly gone)

- Portugal system services: 2025 average, 13.2. Spain: one month, July 2026, 17.8. The data's own note says the 2025 yearly figure for Spain is probably lower (11.3 to 14.2 in other months).
- With about 12.6, the Spanish charge would be about 21.7, not 26.9. At PT300 and ES300 (118.3 against 119.9 EUR/MWh) the order of the two countries would probably reverse. Not run.
- Code: `gridcharges-data.js` ES.services; `prices-2026-12-data.js` ES.
- Fix: a 2025 yearly figure, or say on screen that the two are not on the same year.

### R-09. Medium. A peak-shaving battery counts as resilience cover

- The supply test counts `min(MW, MWh / 48 h)` of any battery, including one cycled daily for peak shaving.
- GB800 #44: passes "loss of gas" only through 30 MW of such a battery. Without it, 28.5 MW short for 12 months. GB300 #31: 6.6 MW short. 16 options in each of GB300 and GB800.
- Not the leader in any case run.
- Code: `supplyloss.js` ("A battery counts for what it can hold").
- Fix: count only the reserved part, or none.

### R-10. Low. Owner's rule: a full-campus option can rank below a partial one

- It happens when the full option does not serve every hour: PT300 (grid 200 MW) 16 options, DE300 (grid 100 MW) 32, DE100 (grid 80 MW) 24.
- This follows decision 1 (every hour first). No leader or card is affected.
- Those options also count in "do not power the whole campus (N)", which is not true of them.
- Fix: word the tick box "do not fully power the campus".

### R-11. Low. The "absurd hire length" (120 months) has no input on screen

`rentalAbsurdM` is in the help text but not in `InputsPanel.jsx`. Its three sister limits are.

## The old High findings, repeated

| Old | State | What I saw |
|---|---|---|
| A-01, B-04 blank defaults clash | Gone | Ten blank runs (five countries, 100 and 300 MW): grid = 1.5 x IT, grid + diesel leads, no gas plant |
| A-02, B-02 unticked reactor leads | Gone | No-gas runs in five countries: no reactor, no option buys gas plant; grid + diesel leads |
| A-03 worst option sets the value of money | Gone, by reading | Cost scale now best to 1.5 x best; carbon 0 to 500 |
| A-04 hire with no size test | Mostly gone | Leaders hire at most 297 MW. The size problem has moved to owned engines (R-02) |
| A-05 cards | Partly | R-04, R-05 |
| A-06 Spain adder | Partly | R-08 |
| A-07 one PPA price | Partly | R-07 |
| A-08 all-gas backup leads | Gone | Blank runs; supply test |
| A-09 800 MW drops the bridge | Not fixed (recorded as left) | PT800 and ES800 wait 24 months while 300 MW bridges. FR800 waits 12 |
| B-01 gas is supply and standby | Gone | DE800, DE100, GB300 late, DE300 late: full HVO standby, no short month by my own check. Residue: R-09 |
| B-03 cliffs | Mostly gone | Grid month 91/92 and 94/95 no jump. 100 to 105 MW IT: +6.4 % with a warning. New cliff: R-01 |

## Sweeps

- Size 40 to 800 MW, GB and ES: one jump over 10 % (GB 500 to 600, R-01). ES changes bridge type several times, all under 3 %.
- Grid month 24 to 120 at 300 MW, ES and GB: no jump over 10 %. ES +8.0 % at 36 to 48 and +8.2 % at 48 to 60 (12-month steps; a bridge appears).
- GB gets cheaper with a later grid after month 72 (232.4 to 218.1), because own gas is cheaper than the GB grid. Physics of the price inputs, not a fault.

## Would a developer build the 15 leaders?

| Leader | My view |
|---|---|
| FR100 | Yes. 45 MW hired for 5 months |
| FR300, FR800 | Yes, grid with diesel standby |
| PT300, ES300 | Possibly. 264 MW hired is the largest ever found in Europe; needs a firm offer |
| DE100 | Possibly. 129 MW of engines for 48 months |
| DE300 | Doubtful. 264 MW hired, then 414 MW bought for 36 months |
| PT100, ES100 | Doubtful. Engines bought for 12 months; hire is the normal answer (R-02) |
| PT800, ES800 | No. Nothing for the first building for 24 months, while the same client at 300 MW bridges |
| DE800 | No. 1.2 GW of engines bought for three years |
| GB100, GB300, GB800 | No. Engines bought for 12 months, 1,080 MW at GB800 |

## New defaults

- Labelled with a source or "judgement": hire limits, extra delivery months, order-size bands, clean-up costs, carbon top, cost top, power price link shares, grid charge parts, PPA prices. I found no unlabelled one.
- Credible as judgement: 100 and 300 MW hire lines, 120 months, order-size bands, carbon top 500.
- Weak: Spain's system services (R-08); resale at 50 % of installed cost (R-03, old); PPA floor (R-07).
- I opened none of the source links.

## Checked and found right

- Owner's rule: six partial-grid cases, five weight sets, value of delay entered, NPV metric. No option short of buildings ranked above an adequate full one. No partial option in cards or in the default view.
- Supply test against my own month-by-month rebuild, all options of GB100, GB300, GB800, DE300, FR100, PT300: the only differences are batteries (R-09). No option that fails the test still says "Meets".
- Month-by-month leader checks: GB100, GB300, GB800, DE300, FR100, PT300 cover the loss of grid and of gas.
- LCOE rediscounted from the ledger (hired, staged, PPA with losses): exact.
- Hire bills by hand: FR100 EUR 9.4 m, DE300 staged EUR 199.6 m. Exact.
- DE300: energy 2,838 GWh; engine unit price 693 EUR/kW (720 less the order discount); credit for removed engines consistent with 25-year life and 50 % resale.
- PPA loss counted equals the settlement (EUR 268 m nominal, 110 m present value; 1.5 EUR/MWh shown apart).

## Not checked

- The screens, the PDF and the saved-study files. No browser run.
- The repository's own test suites.
- Monte Carlo, tornado and breakevens (code read in part only).
- Medium and Low findings of the two studies (A-10 to A-19, B-05 to B-21), except where named above.
- Decisions 11, 12, 21 and 22 beyond reading; NOx and fuel-store figures not rebuilt.
- LCOE not rebuilt independently of the tool's dispatch and capex lines.

---

## Second look (acddaa1, then 86723b7 with unitCountUnlikely 800)

Only the unit-count default changed after the repeat tests of R-03, R-06 and R-09.

### Correction to my first pass (R-06)
My evidence that typing in the implied value of delay changes the leader came from a script that rescored with keepRanks:true,
which leaves the delay money stale while moving the weight. The app does not do that (sameRankRules compares delayValueOf), so that
evidence was wrong. The weighting concern was real by reading the code and is now fixed; whether 98f8c7a really changed the leader
under a proper recomputation was not tested.

### Repeat tests
| Item | Result |
|---|---|
| R-01 near-limit 'late-start' | Appears where the leader is within 3 months of 24. Partly open, see S-02. |
| R-02 points for short use and unit count | Applied to removed plant only; escaped by retaining. See S-01. |
| R-03 resale share 0.6 | Fixed. 0.45 and 0.75 with salvage 0.7 leave PT100, DE100, DE300, GB300 leaders unchanged. |
| R-06 delay weight | Fixed. Entering the implied value keeps the leader (ES300, DE300, GB300). |
| R-09 campus battery | Fixed. No pass-but-short case in GB100/300/800, DE300, FR100, PT300. |
| A-09 | Not changed at 800 MW. ES800 85.21 v 84.36, FR800 94.25 v 93.80, PT800 86.81 v 85.96: grid + diesel still beats the best bridge and waits 24 months. |

### S-01 (High) Keeping idle engines avoids the resale points and buys baseload gas
GB 300 and GB 800 (86723b7):

| | LCOE | capex EUR m | g/kWh | score | resale points |
|---|---|---|---|---|---|
| GB300 #1 retain + HS engines C4 | 228.1 | 774 | 254 | 61.8 | 0 |
| GB300 #21 remove + HS engines C4 | 227.8 | 774 | 254 | 58.6 | 22.0 |
| GB300 #5 remove, no C4 engines | 235.0 | 796 | 154 | 61.2 | 22.0 |
| GB800 #1 retain + HS engines C4 | 226.4 | 2,013 | 244 | 66.4 | 0 |
| GB800 #22 remove + HS engines C4 | 226.0 | 2,013 | 244 | 63.3 | 22.0 |
| GB800 #5 remove, no C4 engines | 234.8 | 2,072 | 136 | 65.6 | 22.0 |

The retain and remove twins are the same plant and cost; the word decides the winner. The retained bridge sets (51 MW, 129 MW) run 0 h
beside full HVO standby. Disproof tried: the retained sets are not needed for supply loss, because the remove twin also "Meets".
Effect: carbon of the headline option +65 % (GB300) and +79 % (GB800); 2 of 15 leaders. The points also do not scale with MW removed
(51 MW and several hundred MW both give 22.0).
The same escape lies behind the DE sweep jump at 800 MW: aeroderivative retain 195.1, capex 3,352, beats remove 173.5, capex 2,153 by 0.3 points
(+12 % cost, +EUR 1.2 bn). With the allowance at 28 months the order flips.
Where: buildability.js, 'resale' condition and bridgeShare().
Fix: apply the short-use points to bought bridge plant used under 36 months whether it is sold or kept idle, scaled by MW; or do not
offer "retain as backup" where the kept sets never run and add no required standby. Then re-run leaders.

### S-02 (Medium) The 24-month line still causes a silent 13 % step
GB sweep 500 to 600 MW: +12.7 %. At 600 MW the remove option (233.6, capex 1,528, 138 g) is late 25 months against 24 and drops below the
leader (252.2, capex 2,527, 266 g, late 18). The near-limit warning tests only the leader's lateness, so nothing says an option one month over
was displaced. Fix: also warn when a better-scoring option misses the allowance by 3 months or less, and name it. The 24-month rule itself unchanged.

### S-03 (Low) Grid date ES 48 to 60 months: +12.1 %
117.9 to 132.2 (hired-to-limit bridge gives way to own engines). Mostly physical: the remove option at 60 is 130.1. Retention adds about 2 % (S-01).

### Other jumps and movements
Size and grid-date sweeps at 86723b7: no other jump over 10 % (GB, ES size and date; DE size). ES size 350 to 400 to 500 drops the bridge and
brings it back (-6.7 %, +4.2 %), the same allowance line at small scale.

### The 15 leaders (leaders-v3.json)
Believe (with the usual concept-stage caveats): PT100, ES100, FR100 (hired sets), PT300, ES300, FR300, FR800.
Believe less: GB100 (dear, but coherent); DE100 (buys 129 MW as a bridge then removes it).
Do not believe: GB300, GB800 (S-01); PT800, ES800 (every building up to 24 months late to avoid a bridge; A-09).
Doubtful: DE300 and DE800 (buy 414 MW and 1,188 MW of engines as a bridge, then sell; rests on the resale assumption and supplier slots).

### Not checked in the second look
R-04, R-05 (being built elsewhere), screens, PDF, saved files, repository tests, Monte Carlo and breakevens, source links.
