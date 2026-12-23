# Agent A: Portugal, Spain and France at 100, 300 and 800 MW of IT

*Copy of the study report of 22 December 2026, made for work package 50. The commands and the names of scratch files are left out; nothing else is changed. It describes the tool at e0ee89b, before the fixes. What was done about each finding is in `CHANGES.md`.*

22 December 2026. Tool at e0ee89b. 46 runs saved: runs 1 and 2 on nine cases, run 3 on three, ten extra one-change runs.

## Summary

**The arithmetic is right. The defaults, the option list and the ranking are where it goes wrong.** I rebuilt the leader's LCOE with my own sums for all nine run 2 cases. Every one is within 0.2 % of the tool. Capacity, fuel store and capex match exactly.

**The top answer is not one I would put to a developer in most of these cases.**

1. With no gas, a reactor that nobody ticked leads in all three countries, rated "no conditions" (A-02).
2. With blank inputs, a gas plant leads all nine cases because two defaults disagree: grid 1.4 and maximum PUE 1.5 (A-01).
3. In eight of nine engineer's cases the leader hires 30 to 347 rented gas sets, four months from order to power once the consent is in hand. Nothing tests whether a fleet that size can be had (A-04).
4. The worst option in the run sets how much cost matters. At PT 100 MW the leader is EUR 14.5/MWh dearer than an option at rank 30 that starts 3.5 months later on average (A-03). The five cards do not show that option (A-05).
5. Spain comes out EUR 9.7/MWh dearer than Portugal at 300 MW. Its grid adder counts adjustment services and Portugal's does not. On the narrower definition the Spanish LCOE falls by EUR 14/MWh (11.5 %), below Portugal's (A-06).

The most believable leader is FR 800 MW: grid with diesel standby, tier A, EUR 114/MWh. It wins for a weak reason, though (A-09).

## Results

### Run 1, blank knowledge
| Case | Leader | LCOE EUR/MWh | Capex EUR m | gCO2/kWh | Tier | Average months late | Bridge units |
|---|---|---|---|---|---|---|---|
| ES-S1-r1 | Grid + high-speed gas engines top-up bought early · retained-plant backup | 103.9 | 148 | 83 | B | 0.0 | 55 (165 MW) |
| ES-S2-r1 | Grid · High-speed gas engines top-up · HVO N+1 | 107.9 | 575 | 83 | B | 0.0 | - |
| ES-S3-r1 | Grid · High-speed gas engines top-up · HVO N+1 | 108 | 1535 | 83 | B | 0.0 | - |
| FR-S1-r1 | Grid + high-speed gas engines top-up bought early · retained-plant backup | 111.1 | 148 | 31 | B | 0.0 | 55 (165 MW) |
| FR-S2-r1 | Grid · High-speed gas engines top-up · HVO N+1 | 115.2 | 575 | 31 | B | 0.0 | - |
| FR-S3-r1 | Grid · High-speed gas engines top-up · HVO N+1 | 115.2 | 1535 | 31 | B | 0.0 | - |
| PT-S1-r1 | Grid + high-speed gas engines top-up bought early · retained-plant backup | 93.5 | 148 | 69 | B | 0.0 | 55 (165 MW) |
| PT-S2-r1 | Grid · High-speed gas engines top-up · HVO N+1 | 97.5 | 575 | 69 | B | 0.0 | - |
| PT-S3-r1 | Grid · High-speed gas engines top-up · HVO N+1 | 97.6 | 1535 | 69 | B | 0.0 | - |

### Run 2, engineer's case
| Case | Leader | LCOE EUR/MWh | Capex EUR m | gCO2/kWh | Tier | Average months late | Bridge units |
|---|---|---|---|---|---|---|---|
| ES-S1-r2 | Grid + rented gas generation bridge → remove · HVO N+1 | 121 | 169 | 103 | B | 5.0 | 85 (127.5 MW) |
| ES-S2-r2 | Grid + rented gas generation bridge → remove · HVO N+1 | 121.3 | 502 | 103 | B | 3.3 | 270 (405 MW) |
| ES-S3-r2 | Grid + rented gas generation bridge → remove · HVO N+1 | 114.6 | 1339 | 92 | B | 1.3 | 347 (520.5 MW) |
| FR-S1-r2 | Grid + rented gas generation bridge → remove · HVO N+1 | 116.4 | 169 | 33 | B | 5.0 | 30 (45 MW) |
| FR-S2-r2 | Grid + rented gas generation bridge → remove · HVO N+1 | 115.7 | 502 | 32 | B | 3.3 | 65 (97.5 MW) |
| FR-S3-r2 | Grid · Diesel N+1 | 114.1 | 1326 | 31 | A | 2.3 | - |
| PT-S1-r2 | Grid + rented gas generation bridge → remove · HVO N+1 | 111.3 | 169 | 90 | B | 5.0 | 85 (127.5 MW) |
| PT-S2-r2 | Grid + rented gas generation bridge → remove · HVO N+1 | 111.6 | 502 | 90 | B | 3.3 | 270 (405 MW) |
| PT-S3-r2 | Grid + rented gas generation bridge → remove · HVO N+1 | 104.5 | 1339 | 79 | B | 1.3 | 347 (520.5 MW) |

### Run 3, stress tests at 300 MW
a: grid 24 months later. b: no gas. c: gas EUR 87.5/MWh. d: no grid now, 40 % later. e: flat load. f: no PPA.

| Case | Leader | LCOE EUR/MWh | Capex EUR m | gCO2/kWh | Tier | Average months late | Bridge units |
|---|---|---|---|---|---|---|---|
| ES-S2-r3a | Grid + rented gas generation bridge → remove · HVO N+1 | 146.7 | 502 | 147 | B | 3.3 | 275 (412.5 MW) |
| ES-S2-r3b | Grid · SMR · HVO N+1 | 123.6 | 3600 | 45 | A | 18.0 | - |
| ES-S2-r3c | Grid + rented gas generation bridge → remove · HVO N+1 | 124.7 | 502 | 103 | B | 3.3 | 270 (405 MW) |
| ES-S2-r3d | Grid + rented gas generation bridge → remove · High-speed gas engines top-up · HVO N+1 | 177.3 | 697 | 287 | B | 3.3 | 292 (438 MW) |
| ES-S2-r3e | Grid + rented gas generation bridge → remove · HVO N+1 | 125 | 502 | 103 | B | 3.3 | 270 (405 MW) |
| ES-S2-r3f | Grid + rented gas generation bridge → remove · HVO N+1 | 121.3 | 502 | 103 | B | 3.3 | 270 (405 MW) |
| FR-S2-r3a | Grid + rented gas generation bridge → remove · HVO N+1 | 140.7 | 502 | 78 | B | 3.3 | 275 (412.5 MW) |
| FR-S2-r3b | Grid · SMR · HVO N+1 | 126.4 | 3600 | 15 | A | 6.0 | - |
| FR-S2-r3c | Grid + rented gas generation bridge → remove · HVO N+1 | 115.9 | 502 | 32 | B | 3.3 | 65 (97.5 MW) |
| FR-S2-r3d | Grid · Fuel cells · HVO N+1 | 212.9 | 1481 | 198 | B | 3.3 | - |
| FR-S2-r3e | Grid + rented gas generation bridge → remove · HVO N+1 | 118.2 | 502 | 32 | B | 3.3 | 65 (97.5 MW) |
| FR-S2-r3f | Grid + rented gas generation bridge → remove · HVO N+1 | 115.7 | 502 | 32 | B | 3.3 | 65 (97.5 MW) |
| PT-S2-r3a | Grid + rented gas generation bridge → remove · HVO N+1 | 138.7 | 502 | 136 | B | 3.3 | 275 (412.5 MW) |
| PT-S2-r3b | Grid · SMR · HVO N+1 | 118.1 | 3600 | 37 | A | 18.0 | - |
| PT-S2-r3c | Grid + rented gas generation bridge → remove · HVO N+1 | 115 | 502 | 90 | B | 3.3 | 270 (405 MW) |
| PT-S2-r3d | Grid + rented gas generation bridge → remove · High-speed gas engines top-up · HVO N+1 | 172.6 | 697 | 281 | B | 3.3 | 292 (438 MW) |
| PT-S2-r3e | Grid + rented gas generation bridge → remove · HVO N+1 | 115.3 | 502 | 89 | B | 3.3 | 270 (405 MW) |
| PT-S2-r3f | Grid + rented gas generation bridge → remove · HVO N+1 | 111.6 | 502 | 90 | B | 3.3 | 270 (405 MW) |

### Extra runs
xNow240: 240 MW from the start. dEng1650: gas engines at EUR 1,650/kW (blank case). dFull15: blank grid at 1.5 x IT. xAdder74: Spanish adder 7.4. xEl90: power price x 1.38. xPPA5: solar PPA. xReduced: French reduced tax. xCond0: no condition points. xGasCap: gas capacity entered.

| Case | Leader | LCOE EUR/MWh | Capex EUR m | gCO2/kWh | Tier | Average months late | Bridge units |
|---|---|---|---|---|---|---|---|
| ES-S2-xAdder74 | Grid + rented gas generation bridge → remove · HVO N+1 | 107.3 | 502 | 103 | B | 3.3 | 270 (405 MW) |
| ES-S2-xEl90 | Grid + rented gas generation bridge → remove · HVO N+1 · PPA hybrid 100 % | 141.8 | 502 | 103 | B | 3.3 | 270 (405 MW) |
| ES-S2-xPPA5 | Grid + rented gas generation bridge → remove · HVO N+1 | 121.3 | 502 | 103 | B | 3.3 | 270 (405 MW) |
| FR-S1-dEng1650 | Grid · High-speed gas engines top-up · HVO N+1 | 117.1 | 212 | 31 | B | 0.0 | - |
| FR-S1-dFull15 | Grid · Diesel N+1 | 114.1 | 184 | 31 | A | 0.0 | - |
| FR-S2-dFull15 | Grid · Diesel N+1 | 114 | 546 | 31 | A | 0.0 | - |
| FR-S2-xNow240 | Grid · Diesel N+1 | 114.4 | 497 | 32 | A | 3.3 | - |
| FR-S2-xReduced | Grid + rented gas generation bridge → remove · HVO N+1 | 99.3 | 502 | 32 | B | 3.3 | 65 (97.5 MW) |
| FR-S3-xCond0 | Grid + rented gas generation bridge → remove · HVO N+1 | 115.1 | 1339 | 32 | B | 1.3 | 87 (130.5 MW) |
| FR-S3-xGasCap | Grid · Diesel N+1 | 114.1 | 1326 | 31 | A | 2.3 | - |

**Sense of the stress tests.** A later grid, dearer gas and less grid all raise the cost, as they should. Two need care. The gas price test does not move the grid price (A-13). The flat load test also lowers average use from 90 to 80 % (A-16). Removing the PPA changes nothing, because no PPA was in the leader.

## The director's three questions

**(a) How many different strategies?** Two in the top 20 in eight of nine run 2 cases, four in FR 300 MW. In seven cases the second is only pooled standby. The first option with its own running plant is at rank 23 to 28 in PT and ES; in FR at 23, 230 and 291.

**(b) What scales with size?** Only the substation: EUR 108, 95 and 95 per kW of IT at 100, 300 and 800 MW. Standby sets, UPS battery and fuel store cost the same per kW at every size. Unit sizes, lead times and energy prices do not change either.

**(c) Why does FR 800 MW drop the bridge?** Not the rental limit and not the permit class. The bridge saves 800 MW-months of delay in both cases. The tool averages that over all planned IT, so it earns 2.8 points at 300 MW and 1.0 at 800 MW. The two conditions cost a fixed 1.8 points. With condition points at 0, the bridge leads at 800 MW. **Not sound:** later buildings that are not affected dilute the value of the bridge. The money difference is small (EUR 114.3 against 115.1/MWh, both with HVO standby).

## Countries against sources

- **Fouju.** [RTE, January 2026](https://assets.rte-france.com/prod/public/2026-01/20260122_CP_RACCORDEMENT_FASTTRACK_CAMPUSIA_VDEF_0.pdf): 240 MW by the end of 2027 and 700 MW before the end of 2029. Month 36 is fair. "Now" of 20 to 30 MW is pessimistic. With 240 MW from the start the 300 MW campus needs no bridge: grid + diesel standby, EUR 114.4/MWh, still 3.3 months late because of the standby sets.
- **Aragon.** [El Español, 18 March 2026](https://www.elespanol.com/aragon/economia/20260318/atasco-red-transporte-energia-enchufes-espera-concurso-inversiones-retrasan/1003744173800_0.amp.html): 54 transport nodes with no free capacity. Month 48 is optimistic. Run 3a (EUR 146.7/MWh) is the more realistic case.
- **Sines.** [REN approved 1.2 GW for Start Campus in 2024](https://www.essential-business.pt/2024/08/26/ren-gives-green-light-to-double-grid-capacity-to-sines-data-centre-project/). No date found. Month 48 is **not confirmed**.
- **French power, gas and carbon.** [Opéra Énergie, close of 11 December 2026](https://opera-energie.com/wp-content/uploads/2026/12/OE_NA_A4_1412.pdf): power about EUR 66/MWh for 2029 and 2030 (tool 62); gas 28.6 and 25.2 (tool about 34 and 31 before transport); carbon EUR 85/t (tool 88). Fair from 2029, when the load starts. For 2027 the same page gives power at EUR 114, far above the tool.
- **French carbon.** 31 to 33 g/kWh for grid-led options, as expected of a nuclear grid. Gas engines do not run against it once the grid is in.
- **Spanish solar PPA.** [pv magazine, 29 October 2026](https://www.pv-magazine.com/2026/10/29/spain-solar-ppa-prices-fall-to-e30-93-mwh-as-bess-gains-ground/): EUR 30.93/MWh. I have the headline only; the page would not open.

## Findings

### A-01. Blank-knowledge defaults contradict each other: grid 1.4 MW per MW of IT, maximum PUE 1.5
**High. new.** Cases: PT-S1-r1, PT-S2-r1, PT-S3-r1, ES-S1-r1, ES-S2-r1, ES-S3-r1, FR-S1-r1, FR-S2-r1, FR-S3-r1.

Measured: every blank run has a built-in permanent shortfall (10 MW at 100 MW IT), so a gas plant leads all nine. FR 100 MW and 300 MW with the grid default at 1.5: the leader becomes grid + diesel standby with no running plant (FR 100 MW EUR 114.1/MWh, tier A).

- Code: `app/src/engine/defaults.js:1450 (1.4) against :1417 (1.5); applied at :1806`
- Fix: Set the unknown grid to IT x the maximum PUE in use, or say on the leader that the shortfall comes from two defaults.
- Confidence: high.

### A-02. A reactor that is not ticked leads every no-gas case, rated "buildable: no conditions"
**High. known (no. 74, 64, 53).** Cases: PT-S2-r3b, ES-S2-r3b, FR-S2-r3b, FR-S2-r3d (fuel cells, also not ticked).

Measured: Grid + 4 x 80 MW SMR ranks 1 in PT, ES and FR: EUR 118.1, 123.6, 126.4/MWh, capex EUR 3,600 m, ready month 120, tier A, zero conditions. EUR 2.77 bn is credited back in year 20. Without the credit: EUR 153.9, 159.4, 159.0/MWh. The next option (grid + HVO) costs EUR 96.5, 107.0, 114.1. New: it is now the headline answer, not only a card.

- Code: `app/src/engine/generator.js:196 and :418 (archetypes ignore ticks); evaluate.js bookReplacementsAndResiduals; buildability.js (no nuclear test)`
- Fix: Archetypes obey the ticks. A nuclear consent and country-policy test. Cap or drop the residual credit in the score.
- Confidence: high.

### A-03. The worst option in the run sets how much money matters
**High. new (the scale rule is a documented choice, OPEN-QUESTIONS 251).** Cases: PT-S1-r2, PT-S2-r3a, PT-S2-r3b.

Measured, PT 100 MW: cost scale EUR 94 to 335/MWh, top end set by islanded gas turbines with a battery. One month of average delay then equals EUR 7.2/MWh. The leader (EUR 111.3) beats rank 30 (own engines kept as backup, EUR 96.8) by 3.5 months. With the scale ended at 1.5 x the best cost, or at the median, rank 30 leads. PT 300 MW, grid 24 months later: the leader costs EUR 138.7 (NPV EUR 3,135 m) against EUR 102.5 (EUR 2,047 m) at rank 200, and the order flips the same way. With gas off the carbon scale shrinks to 37 to 70 g/kWh, so 33 g is worth the full 25 points (under 2 points in run 2): that puts the reactor first. Not sensitive: FR 800 MW, and ending the scale at the 90th percentile in PT 100 MW.

- Code: `app/src/engine/scoring.js:54-81`
- Fix: Fixed cost and carbon scales, or a stated EUR per MW-month of delay and EUR per tonne. Show the exchange rates on screen.
- Confidence: high on the numbers; which scale is right is a judgement.

### A-04. Leader hires 85 to 347 rented gas sets, four months from order to power after consent, with no test of fleet size
**High. new.** Cases: PT-*-r2, ES-*-r2, FR-S1-r2, FR-S2-r2.

Measured: PT and ES hire 85, 270 and 347 sets of 1.5 MW (128, 405, 521 MW) for 17 months; rent EUR 91, 289 and 372 m. FR hires 30 and 65 sets for 5 months. Read: procurement 2 + build 2 months at any size; the unit-count test leaves rented sets out. The tool's own rental price comes from one 200 MW contract. Judgement: 405 to 521 MW of rented engines at one site is not a normal offer in Europe.

- Code: `app/src/engine/buildability.js test 4 (filter excludes rental); defaults.js rented procM 2, buildM 2`
- Fix: A condition above about 100 MW rented and "unlikely" above a set limit; lead time that grows with MW.
- Confidence: high on the numbers, medium on the market limit (no source found).

### A-05. The five cards show the leader four more times with plant that never runs, and hide the cheaper routes
**High. new (card grouping is documented, OPEN-QUESTIONS 251).** Cases: PT-S1-r2, FR-S2-r2.

Measured, PT 100 MW: cards 2 to 5 are the leader plus high-speed engines, medium-speed engines, CHP and turbines. All run 0 h after the grid and add EUR 8 to 24/MWh. The own-engine bridge (#30, EUR 96.8) and waiting for the grid (#565, EUR 97.2) are on no card, because the grouping ignores how the gap is bridged. FR 300 MW: cards 2 to 5 rank 230 to 344, all 0 h.

- Code: `app/src/engine/cards.js:16-30 (supplyKey), :160`
- Fix: Leave out firm plant that runs 0 h in the steady year. Add the bridging route to the grouping, or give the cheapest route a card.
- Confidence: high.

### A-06. Spain's grid adder holds adjustment services, Portugal's does not
**High. new.** Cases: ES-*.

Read: Spain EUR 22.4/MWh = 4.65 regulated + 17.77 adjustment services (July 2026). Portugal EUR 11.5 = network 10.5 + tax 1.0. Measured, ES 300 MW: EUR 121.3/MWh as built, EUR 107.3 with 7.4 (the alternative in the tool's own note): -11.5 %. The Spain to Portugal gap in run 2 is EUR 9.7/MWh, about the size of the definition difference. The leader does not change.

- Code: `app/src/engine/prices-2026-12-data.js:316 (ES); gridcharges-data.js (PT)`
- Fix: One definition of the adder for every country, with system services as a separate line.
- Confidence: high.

### A-07. One European PPA price for every country, and no field to change it
**High. new.** Cases: ES-S2-r2, PT-*-r2.

Read: solar EUR 57, hybrid 70.2, plus 5 shaping, everywhere; no input reads a PPA price. A trade press headline of 29 October 2026 gives EUR 30.93/MWh for Spanish solar (headline only; the page could not be opened). Measured with EUR 31: a 100 % solar PPA leads in Spain at EUR 112.7 against 121.3/MWh (-7 %), market-based carbon 22 against 103 g. With the default no PPA ever leads and run 3f changes nothing in all three countries.

- Code: `app/src/engine/defaults.js:1268-1285; evaluate.js:434`
- Fix: PPA price by country and type, with an input field.
- Confidence: high on the mechanism, medium on the Spanish price.

### A-08. All-gas backup on one gas supply leads the blank 100 MW case, with gas "Unknown"
**High. known (no. 60).** Cases: PT-S1-r1, ES-S1-r1, FR-S1-r1.

Measured: 55 x 3 MW engines are top-up and standby; 0 of 150 MW critical load is covered without gas; autonomy is reported as unlimited; "meets with flags". New: it is rank 1 in three countries. Cause: since 22 December engines cost EUR 720/kW (UK peaking plant) and HVO sets EUR 910/kW. At EUR 1,650/kW the leader goes back to HVO standby. At 300 MW the unit-count test (over 60 units) probably stops it (read, not isolated). The European engine cost is the owner's choice (OPEN-QUESTIONS 374).

- Code: `app/src/engine/evaluate.js resilience(); prices-2026-12-data.js:44`
- Fix: Treat one fuel supply for prime and backup as not meeting. Cost gas and diesel sets from the same market.
- Confidence: high.

### A-09. FR 800 MW drops the bridge that FR 300 MW buys, for the same delay avoided
**High. new.** Cases: FR-S3-r2, FR-S2-r2.

Measured: in both cases the bridge brings the first two buildings forward by 4 months each, 800 MW-months. Averaged over all planned IT that is 2.7 months at 300 MW (+2.8 points) and 1.0 month at 800 MW (+1.0 point). The two conditions cost a fixed 1.8 points at any size. So it wins by 0.65 at 300 MW and loses by 0.93 at 800 MW. With condition points at 0 the bridge leads at 800 MW. Entering the gas capacity (one condition fewer) does not flip it. It is not the rental limit or the permit class.

- Code: `app/src/engine/energise.js:82 (avgLate over planned IT); evaluate.js:1233`
- Fix: Score delay in MW-months, or in money, so later buildings do not dilute it.
- Confidence: high.

### A-10. Almost nothing scales with campus size
**Medium. new.** Cases: PT-S1-r2, PT-S2-r2, PT-S3-r2, ES-S1-r2, ES-S2-r2, ES-S3-r2, FR-S1-r2, FR-S2-r2, FR-S3-r2.

Measured, EUR/kW of IT at 100 / 300 / 800 MW: substation 108 / 95 / 95; standby 1,365 / 1,365 / 1,365 (FR 800 diesel 1,350); UPS battery 42 at each; fuel store 20 at each; total with contingency 1,688 / 1,674 / 1,674. Unit sizes, lead times, energy price and grid adder are the same at each size. The only step is the substation rate at 150 MW.

- Code: `app/src/engine/evaluate.js bookGridConnection; sizing.js voltageBand`
- Fix: Size bands for standby units, bulk price, grid adder by voltage, and lead time.
- Confidence: high.

### A-11. With gas "not available", 74 % of options still buy gas plant
**Medium. new.** Cases: PT-S2-r3b.

Measured: 956 of 1,290 options buy gas plant that runs 0 h; 776 of them are tier A or B; three of the five cards are such options (for example EUR 233 m of engines). A major flag says the plant does not run.

- Code: `app/src/engine/evaluate.js:963; generator.js (no rule)`
- Fix: A generation rule, or tier C.
- Confidence: high.

### A-12. The whole rental fleet is hired from the first month
**Medium. new (no. 15 fixed the start month only).** Cases: PT-*-r2, ES-*-r2, FR-S1-r2, FR-S2-r2.

Measured by hand: hiring in step with the load ramp cuts the rent by 33 to 40 % in PT and ES (300 MW: EUR 289 m to 179 m, my estimate about EUR 4/MWh) and by 22 to 25 % in FR. It works against the option that leads, so the ranking stands.

- Code: `app/src/engine/evaluate.js:419-425`
- Fix: Hire in steps, as retained plant already is.
- Confidence: high; the EUR/MWh figure is an estimate.

### A-13. Power price stays at the 2025 average while gas falls and carbon triples
**Medium. documented choice, worth revisiting.** Cases: PT-S1-r2, PT-S2-r2, PT-S3-r2, ES-S1-r2, ES-S2-r2, ES-S3-r2, FR-S1-r2, FR-S2-r2, FR-S3-r2.

Read: gas follows a path down about 43 % by 2030 and carbon goes from EUR 88 to 298/t in 2040; power is flat. Measured: gas at EUR 87.5 moves the leader by EUR 3.4 (PT, ES) and 0.2 (FR), and the grid price does not react. The tool's own note gives a 2026 Spanish average of EUR 90.6/MWh against the 65.5 used; that level gives EUR 141.8 against 121.3/MWh and brings a 100 % PPA to rank 1. French forwards of 11 December 2026 for 2029 and 2030 are about EUR 66, close to the EUR 62 used.

- Code: `app/src/engine/defaults.js elecEscalation 0; countryrules.js GAS_PATH, CARBON_PATH`
- Fix: A power price path per country, or a link to the gas and carbon paths.
- Confidence: high.

### A-14. The top 20 holds two strategies
**Medium. new.** Cases: PT-S1-r2, PT-S2-r2, PT-S3-r2, ES-S1-r2, ES-S2-r2, ES-S3-r2, FR-S1-r2, FR-S2-r2, FR-S3-r2.

Measured: two distinct strategies in the top 20 in eight of nine run 2 cases (four in FR 300 MW). In seven cases the second is the same plant with pooled standby; in FR 800 it is HVO in place of diesel. The first option with its own running plant is at rank 23 to 28 in PT and ES, and at 23, 230 and 291 in FR. FR 800: 1,622 options, 758 different results. "PPA hybrid 5 %" shows although 100 % was entered.

- Code: `app/src/engine/search.js; RankedList.jsx`
- Fix: Group rows by strategy in the table. Keep the entered PPA coverage.
- Confidence: high.

### A-15. PPA settlement losses sit outside the LCOE
**Medium. known (no. 66).** Cases: FR-S2-r2.

Measured: FR 300 MW with a 100 % hybrid PPA: 36 % of the volume is not delivered; the loss is EUR 273 m present value, about EUR 12/MWh, not in the EUR 128.5 shown.

- Code: `app/src/engine/evaluate.js bookEnergy (hedge)`
- Fix: Show LCOE with the settlement beside it.
- Confidence: high.

### A-16. The report says 80 % IT utilisation when the run used 90 %
**Medium. new.** Cases: PT-S1-r1, PT-S2-r1, PT-S3-r1, ES-S1-r1, ES-S2-r1, ES-S3-r1, FR-S1-r1, FR-S2-r1, FR-S3-r1, PT-S1-r2, PT-S2-r2, PT-S3-r2, ES-S1-r2, ES-S2-r2, ES-S3-r2, FR-S1-r2, FR-S2-r2, FR-S3-r2.

Measured: yearly energy gives 0.900 of installed IT in AI training runs; the run note and the "assumed" flag say 0.8. Run 3e (flat) also drops the average to 80 %, so it tests two things.

- Code: `app/src/engine/run.js:421; assumed.js:32`
- Fix: Print the average the chosen shape uses.
- Confidence: high.

### A-17. Every building 1 is 8 months late because standby sets need 32 months
**Medium. known (no. 42).** Cases: PT-S1-r2, PT-S2-r2, PT-S3-r2, ES-S1-r2, ES-S2-r2, ES-S3-r2, FR-S1-r2, FR-S2-r2, FR-S3-r2.

Measured: 6 permit + 20 procurement + 6 build months. It holds in every option at every size.

- Code: `app/src/engine/programme.js; energise.js`
- Fix: Ordering at risk as an input.
- Confidence: high.

### A-18. Whole substation booked in year 0 when any grid exists today
**Low. new.** Cases: *-S1-r2, *-S2-r2.

Measured: 300 MW with 30 MW now books EUR 28.4 m in year 0; 800 MW with none books it in year 4 (PT, ES). About EUR 0.3/MWh.

- Code: `app/src/engine/evaluate.js:251-253`
- Fix: Split between the first supply and full supply dates.
- Confidence: high.

### A-19. Gas price flag names the April 2026 outlook; the figures are the October 2026 one
**Low. new.** Cases: PT-S1-r2, PT-S2-r2, PT-S3-r2, ES-S1-r2, ES-S2-r2, ES-S3-r2, FR-S1-r2, FR-S2-r2, FR-S3-r2.

Read in the code: the text and the path differ.

- Code: `app/src/engine/evaluate.js:959; countryrules.js GAS_PATH`
- Fix: Correct the text.
- Confidence: high.

## What I tried in order to disprove the High findings

- **A-01:** changed only the grid default to 1.5. The gas plant left the top answer at 100 and 300 MW in France. Not run for PT and ES.
- **A-02:** took the residual credit out by hand. My estimate is that the reactor would then fall behind grid + HVO in Portugal. It was not re-ranked in the tool.
- **A-03:** five different scale ends. FR 800 MW does not move. PT 100 MW does not move at the 90th percentile.
- **A-04:** looked for a rule that catches it. The 24-month and 60-set tests do not apply to these fleets.
- **A-05:** read the running hours of each card in the last dispatched year.
- **A-06, A-07, A-08, A-09:** one-change runs, listed above.

## Checked and found right

- LCOE rebuilt by hand, nine leaders: within 0.2 %. Carbon within 0.3 %, except FR 800 MW at 1.4 %, where my sum used the wrong fuel for test runs.
- N+1 count, 48 h fuel store, design load, start months and rent: exact.
- 1,215 automatic checks over 46 runs, none failed: energy balance, unmet load, plant efficiency, hours, capex lines, LCOE from the ledger.
- Fuel and carbon prices by year follow the stated paths (spot checked for 2029 and 2030).

## Limits

- The nine hand checks cover grid-led leaders. I did not rebuild a leader with a gas top-up or a reactor from first principles.
- I did not open the app on screen, make a PDF, or run the Monte Carlo and the tornado.
- I did not check wind and solar profiles, noise, land layout or water.
- French network charges, the carbon path to 2040 and the EUR 42/kW-month rent were read, not checked against a source.
- No source found for the largest rental fleet on offer in Europe, or for a European data centre gas plant cost. 14 of 15 web look-ups used.
- The first batch was stopped at its 30-minute limit. The two runs left over were done afterwards; none is missing.
