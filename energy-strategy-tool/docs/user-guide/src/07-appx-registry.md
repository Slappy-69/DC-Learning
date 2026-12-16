# Appendix A. The full defaults register {#appA}

Every default value in the current version: **573 records**. Each entry gives the record's path, its value and unit, its range where one exists, its basis (source, judgement or run setting) and, where the brief names one, the source it should be checked against. **24 records** carry a published source and the label "sourced — not independently checked" (work package 0, batches 1 and 2; the source, year and access date follow the entry). The other 549 are labelled "indicative — unverified" (confidence C, not verified). None is verified. Chapter 50 compares the important values with published sources.

Abbreviations: **src** = basis "source" (should come from a published source); **judg** = judgement; **run** = run setting.


## Project

- **project.fx**: EUR 1; GBP 0.8377; NOK 10.488; SEK 11.112; DKK 7.4747; CHF 0.9211; ISK 136.2 (per EUR); src. Fixed rates; display conversion only. Engine works in EUR; **sourced — not independently checked**: European Central Bank euro foreign exchange reference rates (2026-10-22, accessed 2026-10-22).
- **project.name**: Untitled project; judg.
- **project.country**: none; judg. null = derived from location (nearest built-in country centroid); overridable.
- **project.currency**: by country (by country / EUR / GBP / CHF / NOK / SEK / DKK / ISK); judg. Display only; converted at the ECB reference rates of the release (project.fx). Inputs stay in euro.
- **project.analysisStart**: 2027-02 (YYYY-MM); judg. Today + 3 months. No source; replace with the client programme start.
- **project.seed**: 20261015 integer; run.

## Country data (values in Appendix B)

- **country.carbonPrice.euEts**: 88.3 €/tCO2e; src. EU ETS price for EU-27, Norway and Iceland. Escalates at the carbon escalation rate; **sourced — not independently checked**: ICE EUA December 2026 futures close, reported by GMK Center, "European carbon prices rose to €88/t in October" (15 Oct 2026) (2026-10-12, accessed 2026-10-22).
- **country.carbonPrice.ukEts**: 75 €/tCO2e; src. UK ETS price for the United Kingdom, rounded from €75.09. Escalates at the carbon escalation rate; **sourced — not independently checked**: ICE UKA December 2026 futures, £62.90/t on 7 Oct 2026, reported by ClearBlue Markets (9 Oct 2026); converted at the ECB reference rate of 22 Oct 2026 (0.83770 £/€) = €75.09/t (2026-10-07, accessed 2026-10-22).
- **country.gridCarbon**: by country (gCO2e/kWh, life-cycle, 2025); src. Ember 2025 for all 31 countries (one basis: life-cycle intensity of generation). The GHG Protocol location-based method often uses direct-combustion factors, which are lower; the basis is a judgement recorded in OPEN-QUESTIONS 66; **sourced — not independently checked**: Ember, Yearly Electricity Data Europe (2026): carbon intensity of electricity generation, 2025, life-cycle basis, as published by Our World in Data ("Carbon intensity of electricity generation"); values rounded to 1 g/kWh (user guide Appendix B3) (2025, accessed 2026-10-21).
- **country.wholesalePrice**: by country (€/MWh, mean day-ahead 2025); src. Batch 2 updated France 85 → 62, Finland 55 → 41, Norway 50 → 44, Portugal 75 → 66; Czechia 95 → 96 and Slovenia 105 → 106 after Haiku check H2 (to match the cited 2025 figures; Austria 100 against 100.4 kept). Cyprus, Malta, Switzerland and Iceland keep unresearched values (no published day-ahead figure found); **sourced — not independently checked**: Electricity Maps, "Electricity Grid Review 2025", mean day-ahead price 2025 for each country (France €61.5, Norway €44.2, Finland €40.8, Portugal €66.1, Austria €100.4, Czechia €95.5, Slovenia €106.0/MWh checked on 2026-10-23); other countries as in user guide Appendix B2 (2025, accessed 2026-10-23).

## Country profiles

- **profiles.countries**: built-in synthetic country set (31); src. Synthetic calibration targets for seeded synthetic hourly profiles. Not measured data. Replace with verified profiles; check against PVGIS (EU JRC), Renewables.ninja / ERA5, ENTSO-E Transparency Platform, Ember, TTF/NBP, EU ETS / UK ETS.

## Site

- **site.exclusionType.easement.hard**: hard; judg. Overhead lines and buried services; no plant over a wayleave without consent.
- **site.exclusionType.flood.hard**: soft; judg. Soft: raised ground solar can often use flood zones; critical plant cannot.
- **site.exclusionType.ecology.hard**: hard; judg.
- **site.exclusionType.tree.hard**: hard; judg. Root protection areas.
- **site.exclusionType.structure.hard**: hard; judg.
- **site.exclusionType.other.hard**: hard; judg.
- **site.aspect**: 1.5 ratio; range 1–3; judg. No source.
- **site.boundary**: none ({ points: [[lat, lon], …], source } or null); judg. null = rectangle from the site area and aspect ratio, long side east–west, centred on the project location. A drawn, typed or imported polygon replaces it and sets the site area.
- **site.setbackM**: 10 m; range 5–20; judg. No source; replace with local planning requirement.
- **site.setbackByEdge**: none (m per boundary edge (null entries = uniform setback)); judg. Per-edge override of the uniform boundary setback; null = uniform on every edge.
- **site.heightLimitM**: 25 m; range 15–40; judg.
- **site.heightZones**: none (list of { name, limitM, points }); judg. Per-zone override of the height limit; none by default.
- **site.exclusions**: none (list of { name, type, hard, points }); judg. None by default.
- **site.softUsableBySolar**: on; judg. Soft exclusions can be used by ground solar (configurable). Off: ground solar does not use them either. Other blocks never use a soft exclusion by default; only at the last relaxation level (L4), flagged "Block in soft exclusion" and "Fits with flags" (§10.4 step 5, §15).
- **site.poc**: none ([lat, lon] or null); judg. The brief default is the boundary point nearest the map's nearest road. This offline tool has no road data, so the default POC is the default access point (mid-point of the longest edge), standing in for the road side. Replace with the real POC.
- **site.gasMain**: none ([lat, lon] or null); judg. None: gas off-site, location unknown.
- **site.access**: none (list of [lat, lon] or null); judg. null = one access point at the mid-point of the longest edge.
- **site.receptors**: none (list of { name, point } or { name, points }); judg. None by default; used for distance-based noise flags only.
- **site.roadsFraction**: 0.15 fraction of net developable area; range 0.1–0.25; judg. Applied to the buildable envelope area: allowance = fraction × envelope, net developable = envelope − allowance (the brief's definition is circular). Held back as a land budget, not a located area.
- **site.pvRoofM2**: none (m² of roof available for PV, or null); judg. OPEN-QUESTIONS 53 (2026-10-22): blank = today's rule, 50 % of the free roof after roof plant is usable (solarRoof.usableFraction). An entered area replaces the rule; car-park canopies can be included here or in the ground area.
- **site.pvGroundHa**: 0 ha of ground available for PV; judg. OPEN-QUESTIONS 53 (2026-10-22): 0 = no ground solar. An entered area makes C10 "Roof + ground" available and sizes ground PV at solarGround.haPerMWp; with the Site tab on it is placed as one block of that area.
- **site.offsiteLandHa**: 0 ha; judg.
- **site.offsiteDistanceKm**: 2 km private-wire distance; range 0.5–10; judg. Used only when off-site land or off-site plant exists; replace with the real route length.
- **site.groundConditions**: assumed suitable (free text); judg. Note only; no geotechnical modelling (flat site, §10.1).

## Load and building

- **load.itMW**: none (MW IT at full build (blank = estimated from the site area)); judg. Blank: site area × building coverage × storeys ÷ gross-up × whitespace density (load.densityKWm2), the same rule the building massing uses (OPEN-QUESTIONS 26).
- **load.estimateCoverage**: 0.35 fraction of the site area covered by data halls; range 0.2–0.5; judg. Walkthrough 2026-10-21: 35 % site coverage for the IT estimate from area. To research.
- **load.rampStart**: 0.25 fraction of phase IT at energisation; range 0.1–0.5; judg. The owner's judgement (2026-10-22, OPEN-QUESTIONS 51; was 50 %). No source; replace with the client's fit-out programme.
- **load.rampMonths**: 12 months; range 6–24; judg.
- **load.utilisation**: 0.8 fraction of installed IT; range 0.6–0.95; judg.
- **load.workload**: cloud; judg. Mixed cloud.
- **load.shape**: daily (flat / daily / aiTraining / aiInference); judg. Daily fluctuation is the shape built before work package 4.
- **load.dailySwing**: none (fraction of average, ±); range 0–0.3; judg. Blank = by workload, as built: ±1 % AI training, ±8 % enterprise, ±4 % otherwise.
- **load.aiTrainUtil**: 0.9 average fraction of installed IT; range 0.7–0.98; judg. Mock-up value (walkthrough 2026-10-21); to research.
- **load.aiTrainDip**: 0.55 fraction of installed IT during a checkpoint dip; range 0.2–0.9; judg. Mock-up value; to research.
- **load.aiTrainDipEveryH**: 6 h between checkpoint dips; range 1–48; judg. Mock-up value; to research.
- **load.aiTrainDipH**: 1 h per dip; range 1–6; judg. Mock-up value; to research. The hourly model cannot show dips shorter than an hour.
- **load.aiInfUtil**: 0.7 average fraction of installed IT; range 0.4–0.95; judg. No source; to research.
- **load.aiInfTrough**: 0.6 night trough as a fraction of the daily peak; range 0.2–1; judg. No source; to research.
- **load.aiInfPeakHour**: 15 hour of the daily peak (local); range 0–23; judg. No source; to research.
- **load.aiInfWeekend**: 0.9 weekend level as a fraction of weekdays; range 0.5–1.1; judg. No source; to research.
- **load.pueAnnual**: 1.3 annual PUE (facility energy ÷ IT energy over the year); range 1.1–1.6; judg. Owner 2026-11-02 (OPEN-QUESTIONS 131, 132): entered by the engineer; default 1.3 is judgement, no source. Covers every facility load: cooling, electrical losses and offices.
- **load.pueMax**: 1.5 maximum PUE (design day, 100 % IT); range 1.2–2; judg. Owner 2026-11-02 (OPEN-QUESTIONS 131, 132): entered by the engineer; default 1.5 is judgement, no source. Sets the design facility load, the critical load for backup and the heat rejected.
- **load.densityKWm2**: 1.5 kW of IT per m² of white space; range 1–6; judg. Owner 2026-11-02 (OPEN-QUESTIONS 135): one density in place of the cooling types' own; 1.5 was the air-cooled value. Used for the IT estimate from the site area and for each building's white space.
- **load.wue**: none (litres of water per kWh of IT (blank = water not reported)); range 0–2.5; judg. Owner 2026-11-02 (OPEN-QUESTIONS 134): optional; blank leaves water use out of the results.
- **load.grossUp**: 2.2 GFA / whitespace; range 1.8–2.6; judg.
- **load.storeys**: 2 storeys; range 1–6; judg.
- **load.storeyHeightM**: 6 m; range 5–7; judg.
- **load.roofZoneM**: 4 m; range 3–6; judg.
- **load.coolingFactor**: 1 × PUE overhead (PUE above 1); range 0.8–1.2; judg. Tornado and Monte Carlo driver "PUE": scales the overhead above 1 of the annual and the maximum PUE together (work package 20, OPEN-QUESTIONS 139). No source.
- **load.ancillaryFrac**: 0 fraction of installed IT; range 0–0.04; judg. Loads outside the PUE only. Since work package 20 the entered PUE covers every facility load, so the default is 0 (was 2 % on top of the cooling-type PUE; OPEN-QUESTIONS 140, to confirm).
- **load.flexMaxPct**: 0.1 fraction of IT curtailable; range 0–0.3; judg.
- **load.flexHours**: 100 h/yr; range 0–500; judg.
- **load.flexTrigger**: price (price / carbon / stress); judg. Weather and grid stress is modelled as the ambient temperature at or above the trigger level (source to research).
- **load.flexTriggerPrice**: 250 €/MWh grid price (wholesale × multiplier + adder); range 100–1,000; judg. Mock-up value; to research against ENTSO-E price history.
- **load.flexTriggerCarbon**: 400 gCO₂e/kWh grid carbon intensity; range 100–800; judg. No source; to research.
- **load.flexTriggerTemp**: 28 °C ambient dry-bulb (weather and grid stress); range 20–40; judg. No source; to research.
- **load.flexEventH**: 4 h per event (maximum); range 1–12; judg. Mock-up value.
- **load.flexNoticeH**: 1 h notice; range 0–24; judg. Mock-up value. Recorded, not modelled: the hourly model knows prices and carbon in advance (day-ahead), so notice does not change the hours.
- **load.flexRecoveryH**: 12 h between events; range 0–48; judg. Mock-up value.
- **load.flexCostPerMWh**: 500 €/MWh of IT load curtailed; range 0–5,000; judg. Mock-up value: the cost of curtailing customer IT; to research.
- **load.flexBatteryFixed**: threshold (threshold / hours / size); judg. Walkthrough 2026-10-21: the engineer chooses which is held fixed. Threshold (default): the battery is sized to cover the trigger hours at the trigger level. Hours: the trigger level is set so the events reach the target hours, and the battery covers them. Size: the battery size is entered and the hours it covers are reported.
- **load.flexBatteryHours**: 100 h/yr of trigger events covered (when hours are held fixed); range 0–2,000; judg.
- **load.flexBatteryMW**: none (MW (when the battery size is held fixed)); judg. Blank = the trigger-hours size.
- **load.flexBatteryMWh**: none (MWh (when the battery size is held fixed)); judg. Blank = the trigger-hours size.
- **load.flexBatteryResponse**: on; judg. Walkthrough 2026-10-21: the economic battery runs the site in trigger hours before any curtailment.
- **load.phases**: none (list of {itMW, date}); judg. null = 1 phase, 100 % of IT at the grid full-connection date.

## Grid

- **grid.nowMW**: none (MW import available now (blank = not known: 0 MW)); judg. Blank = not known: no import before the full connection (grid.unknownNowMW).
- **grid.fullMW**: none (MW import at full connection (blank = not known)); judg. Blank = not known: the IT load × grid.unknownFullPerITMW, about the design facility load.
- **grid.fullDate**: none (YYYY-MM (blank = not known)); judg. Blank = not known: the analysis start + grid.unknownFullMonths.
- **grid.unknownNowMW**: 0 MW now when not known; judg. No source. Country values to research (package 0).
- **grid.unknownFullPerITMW**: 1.4 MW of grid per MW of IT when not known; range 1.1–1.6; judg. About the design facility load (IT × design-day PUE + ancillary). No source; country values to research.
- **grid.unknownFullMonths**: 48 months from the analysis start when not known; range 24–96; judg. No source; country connection lead times to research (package 0).
- **grid.steps**: none (list of {date, MW}); judg.
- **grid.exportMW**: 0 MW; judg.
- **grid.exportFactor**: 0.9 × hourly price; range 0.7–1; judg.
- **grid.priceAdder**: by country (€/MWh); src; check against National regulators (network charges, levies).
- **grid.priceMultiplier**: 1 × country profile; range 0.7–1.5; judg.
- **grid.carbonMultiplier**: 1 × country profile; range 0.8–1.2; judg.
- **grid.contractWaitMW**: none (MW contracted (blank = the full offer in each period)); judg. OPEN-QUESTIONS 19: the contracted grid capacity of every C1 = "Wait for grid" option; the import limit is the lower of this and the offer in each period. Blank = the full offer (as built before).
- **grid.contractBridgeMW**: none (MW contracted (blank = the full offer in each period)); judg. OPEN-QUESTIONS 19: the contracted grid capacity of every C1 = "Bridge until grid" option, for example 80 MW of a 120 MW offer. Blank = the full offer.
- **grid.contractExportMW**: none (MW contracted import (blank = the full offer in each period)); judg. OPEN-QUESTIONS 19: the contracted import capacity of C1 = "Grid + export" options. Blank = the full offer.
- **grid.connectionCharge**: 0 € (lump sum, the same for every grid-connected option); judg. Walkthrough 2026-10-21: default 0, the same for every option; OPEN-QUESTIONS 20: a lump sum, not paid by islanded options (0 MW contracted); OPEN-QUESTIONS 50: the expected cost (standard rate per MW × contracted MW) is shown next to the field. Every option relying on the default 0 is flagged "assumed".
- **grid.dateUncertainty**: -6 / 24 months; judg. Range of the grid-date driver in the tornado, the breakevens and the Monte Carlo (work packages 9, 17, 18).

## Utilities

- **utilities.gasAvailable**: Unknown; judg.
- **utilities.gasDateMonths**: 18 months from project start; range 12–36; judg. Gas capacity unlimited from this date.
- **utilities.gasPrice**: by country (€/MWh_th); src; check against TTF/NBP forward curves; national tariffs.
- **utilities.hydrogenAvailable**: No; judg.
- **utilities.waterAvailable**: Unknown (m³/day); judg.
- **utilities.districtHeating**: No; judg.
- **utilities.reYieldFactor**: 1 × on-site solar and wind output (capacity factors); range 0.85–1.15; judg. Tornado driver "capacity factors". No source.
- **utilities.ppaInclude**: off; judg. Owner, 2026-10-22: off unless the engineer ticks it. Options without a PPA use the national grid's standard price and carbon.
- **utilities.ppaType**: hybrid (solar / wind / hybrid / baseload / cfe247); judg.
- **utilities.ppaCoverage**: 100 % of each year's facility consumption; range 25–100; judg. One coverage, set by the engineer (OPEN-QUESTIONS 49).

## Existing plant near the site (lease)

- **existing.types.ccgt.eff**: 0.56 electrical efficiency (LHV), with a part-load allowance; range 0.5–0.6; judg. Modern F-class CCGT about 58 % at full load; 56 % allows for part load (Pego study, 2026-10-24).
- **existing.types.ccgt.msl**: 0.45 minimum stable load, fraction of one unit; range 0.35–0.5; judg. Typical for single-shaft F-class blocks; confirm with the owner of the plant.
- **existing.types.ccgt.vomPerMWh**: 3 €/MWh; range 2–5; judg.
- **existing.types.steam.eff**: 0.38 electrical efficiency (LHV); range 0.32–0.42; judg. Conventional gas-fired steam units, about 35–40 % (work package 19, 2026-10-31).
- **existing.types.steam.msl**: 0.4 minimum stable load, fraction of one unit; range 0.3–0.5; judg.
- **existing.types.steam.vomPerMWh**: 3 €/MWh; range 2–5; judg.
- **existing.include**: off; judg. Off unless the engineer enters an existing plant near the site (work package 12).
- **existing.name**: Existing plant; judg.
- **existing.type**: ccgt (ccgt / ocgt / engines); judg. Sets the efficiency, minimum stable load and variable O&M unless entered.
- **existing.units**: none (units); judg. No default: enter the units the owner offers. Used exactly, with no redundancy added.
- **existing.unitMW**: none (MW per unit); judg. No default: net output per unit at site conditions.
- **existing.availableDate**: none (YYYY-MM); judg. Empty = available from the analysis start (the plant exists). The month the lease and the connection to the campus can be ready.
- **existing.eff**: none (electrical efficiency); judg. Empty = by type.
- **existing.msl**: none (fraction of one unit); judg. Empty = by type.
- **existing.vomPerMWh**: none (€/MWh); judg. Empty = by type.
- **existing.leasePerKWMonth**: 6 €/kW/month; range 3–9; judg. Capacity payment for the lease, paid from a month before the plant is first needed (settings.rentalLeadMonths). Assumed in the Pego study (2026-10-24); replace with the owner's offer.
- **existing.linkCapex**: 0 €; judg. One-off: the connection from the plant to the campus (lines, bays). Booked when the lease starts.
- **existing.closeYear**: none (year); judg. Empty = the plant runs for the whole study and its grid connection is not offered.
- **existing.buyPerKW**: none (€/kW); judg. Empty = plants.buyPerKW.
- **existing.refurbPerKW**: none (€/kW); judg. Empty = plants.refurbPerKW.
- **existing.fomPerKW**: none (€/kW/yr); judg. Empty = plants.fomPerKW.
- **existing.buyExtraYears**: none (years); judg. Empty = plants.buyExtraYears.
- **existing.takeoverMW**: none (MW); judg. Empty = the plant's output.
- **existing.takeoverCostPerMW**: none (€/MW); judg. Empty = plants.takeoverCostFrac × the extra-high-voltage connection rate.
- **existing.takeoverLagMonths**: none (months); judg. Empty = plants.takeoverLagMonths.

## Requirements

- **requirements.backedPct**: 1 fraction of IT + essential mechanical; range 0.5–1; judg.
- **requirements.topology**: N+1; judg.
- **requirements.autonomyH**: 48 h; range 12–72; judg.
- **requirements.islanding**: No; judg. Default not stated in brief; "No" chosen (judgement).
- **requirements.upsMin**: 5 min at full IT; range 5–60; judg. The resilience reserve battery (walkthrough 2026-10-21): always kept, never used for economic duties; longer autonomy can be chosen site-wide.
- **requirements.blockSize**: 10 units per block; range 4–20; judg.
- **requirements.catcherN**: 4 blocks per catcher unit; range 2–6; judg.
- **requirements.carbonTarget**: none (gCO2e/kWh (annual average cap)); judg. None.
- **requirements.capexCeiling**: none (€); judg. None.
- **requirements.maxRunHours**: none (h/yr); judg. None.
- **requirements.iedMWth**: 50 MWth aggregated; src; check against Directive 2010/75/EU (IED), consolidated text; check 2024 revision.
- **requirements.mcpMinMWth**: 1 MWth per unit; src; check against Directive (EU) 2015/2193 (MCPD).
- **requirements.mcpMaxMWth**: 50 MWth per unit; src; check against Directive (EU) 2015/2193 (MCPD).
- **requirements.sevesoH2t**: 5 t hydrogen stored; src; check against Directive 2012/18/EU (Seveso III) Annex I lower tier.
- **requirements.permitAllowanceM**: 6 months before ordering plant that needs significant environmental permitting (IED, Seveso); range 0–18; judg. Owner's decision 2026-10-22 (OPEN-QUESTIONS 44, 45): plant is ordered from day one; only plant under the IED or Seveso waits this allowance. Wind, ground solar and SMRs keep their own planning months (OPEN-QUESTIONS 56).
- **requirements.sevesoFuelT**: 2,500 t diesel/HVO stored; src; check against Directive 2012/18/EU (Seveso III) Annex I lower tier.
- **requirements.testRunHours**: 6 h/yr per unit; range 3–24; judg. Walkthrough 2026-10-21: 6 h a year per generator (replaces 12 h), about monthly 30-minute exercise runs; check against NFPA 110 (monthly exercise runs).
- **requirements.gensetPrimaryHours**: 0 h/yr; range 0–500; judg. Walkthrough 2026-10-21: backup gensets can run as primary power for a set number of hours a year, dispatched and costed. Default 0: they never run in normal dispatch. Hours chosen: the most expensive grid-price hours of each year.
- **requirements.testRunLoad**: 0.75 fraction of rating; range 0.5–1; judg. Walkthrough 2026-10-21: test load 75 %, a separate editable input.
- **requirements.bessUpsGensetFraction**: 1 genset capacity as fraction of critical load at topology N; judg. BESS-augmented UPS replaces redundant genset units with BESS for its duration.
- **requirements.landTakeCeilingHa**: none (ha on-site land take (null = net developable area)); judg. Flag only. At the default it coincides with the "Does not fit" status; a lower value raises the minor flag "land take above ceiling" without changing the site-fit status.
- **requirements.noiseNightDbA**: 45 dB(A) at receptors, night; range 35–55; judg. No source; replace with the local planning or environmental noise criterion. Screening proxy, not an acoustic assessment.

## Economics

- **economics.periodYears**: 20 yr; range 15–25; judg.
- **economics.wacc**: 0.07 real; range 0.04–0.12; judg.
- **economics.contingency**: 0.1 fraction of capex; range 0.05–0.2; judg.
- **economics.capexLow**: -0.3 fraction (AACE Class 5); src; check against AACE International RP 18R-97 (confirm revision and year).
- **economics.capexHigh**: 0.5 fraction (AACE Class 5); src; check against AACE International RP 18R-97 (confirm revision and year).
- **economics.carbonPrice**: by country (€/tCO2e); src. The country default comes from the scheme records country.carbonPrice.euEts and country.carbonPrice.ukEts (sourced); Switzerland is unresearched; check against EU ETS / UK ETS exchange data, official projections.
- **economics.carbonEscalation**: 0.02 real per yr; range 0–0.05; src; check against EU ETS / UK ETS forward curves.
- **economics.capexFactor**: 1 × every capex line; range 0.7–1.5; judg. Tornado driver "capex"; range the AACE Class 5 band (−30 % / +50 %).
- **economics.bessCapexFactor**: 1 × battery capex; range 0.7–1.3; judg. Tornado driver "battery capex". No source.
- **economics.gridCapexFactor**: 1 × grid connection capex; range 0.5–2; judg. Tornado driver "grid connection capex". Scales the grid connection charge only (the grid cable route is not costed since 2026-12-15), not the substation, which moves with the capex driver (owner, 2026-10-26). No source.
- **economics.elecEscalation**: 0 real per yr; range -0.02–0.02; src; check against ENTSO-E / forward curves.
- **economics.gasEscalation**: 0 real per yr; range -0.02–0.02; src; check against TTF/NBP forward curves.
- **economics.salvageFraction**: 0.5 of remaining book value when removed; range 0.2–0.7; judg.
- **economics.revenueExport**: off; judg.
- **economics.displayPeriods**: 10 / 15 years, shown beside the scoring period; judg. Walkthrough 2026-10-21: several evaluation periods at once (for example 10, 15 and 20 years). The scoring period (economics.periodYears) sets the cost axis.

## Weights

- **weights.presets**: Balanced 35/25/25/15; Lowest cost 70/10/10/10; Lowest carbon 20/60/10/10; Speed to market 20/10/60/10; Lowest risk 25/15/20/40 (raw 0–100); judg. First-cut judgement, no source.
- **weights.cost**: 35 raw 0–100; judg.
- **weights.carbon**: 25 raw 0–100; judg.
- **weights.ttp**: 25 raw 0–100; judg.
- **weights.deliverability**: 15 raw 0–100; judg.

## Deliverability

- **deliverability.emergingPenalty**: 15 points per 100 % share; judg.
- **deliverability.nascentPenalty**: 40 points per 100 % share; judg.
- **deliverability.majorFlagPenalty**: 8 points per major permitting flag; judg.
- **deliverability.minorFlagPenalty**: 3 points per minor permitting flag; judg.
- **deliverability.gasUnknownPenalty**: 10 points; judg.
- **deliverability.hydrogenPenalty**: 10 points; judg.
- **deliverability.leadTimePenalty**: 5 points per technology; judg.
- **deliverability.leadTimeThresholdM**: 24 months procurement; judg.
- **deliverability.pooledBackupRisk**: minor (minor / major); judg. Client-perceived risk of backup pooled across the campus (OPEN-QUESTIONS 48, 2026-10-22): by default the same penalty as a minor permitting flag; the engineer can raise it to major for a project.
- **deliverability.siteFitPenalty**: off; judg. Off by default: the site-fit status has no effect on the deliverability or weighted score. On: the axis is labelled "Deliverability (incl. site fit)".
- **deliverability.siteFitFlagsPenalty**: 10 points for "Fits with flags"; judg. Applies only when the site-fit penalty is on.
- **deliverability.siteFitNoFitPenalty**: 25 points for "Does not fit"; judg. Applies only when the site-fit penalty is on.

## Run settings

- **settings.generationCap**: 2,000 options; run.
- **settings.sampleAboveCap**: on; judg.
- **settings.gridHandling**: unmet ("unmet" | "exceedance"); judg. Show unmet load.
- **settings.runHourHandling**: flag ("flag" | "respect"); judg. Flag only.
- **settings.costMetric**: lcoe ("lcoe" | "npv"); judg.
- **settings.carbonMetric**: location ("location" | "market" | "cfe"); judg.
- **settings.absoluteScaling**: off; judg. Hook only in this slice.
- **settings.rankCompliantFirst**: off; judg. On: options whose resilience status is "Does not meet" rank after the others; scores do not change. Site fit does not count while the Site tab is Beta (AC 27, 2026-10-22).
- **settings.hideDominated**: off; judg.
- **settings.windSiteThresholdHa**: 20 ha; judg.
- **settings.bridgeBessHours**: 24 h; judg.
- **settings.timelineMonths**: 120 months; run. Time-to-power horizon.
- **settings.rentalLeadMonths**: 1 months; range 0–6; judg. Rented bridging plant is hired this many months before it is first needed (installation and commissioning), not from the month it could first arrive (known issue 15, work package 11). No source.
- **settings.maxDispatchYears**: 15 years; range 1–30; run. Upper limit on the distinct 8760-h dispatch years; each option is dispatched until nothing changes (full load after the last phase and its ramp, grid steps, plant changes) and the last year then repeats. Was 8 until work package 11 (known issue 17): a long programme repeated a part-built year. A run flag says when the limit cuts an option short.
- **settings.screeningModel**: full ("full" | "repDays"); run. OPEN-QUESTIONS 23: full-year hourly for every option by default; representative days (the design day, the dearest day and three clustered typical days per month, about 50 days) as an optional faster screening.
- **settings.repDaysPerMonth**: 3 typical days a month (plus the dearest day and the design day); range 1–6; run. Screening model: the days of each month are grouped into this many clusters on price, solar, wind, grid carbon and temperature; each cluster is represented by its most central day, weighted by its size.
- **settings.verifyTop**: 10 options verified with the full year; range 1–50; run. OPEN-QUESTIONS 23: the best-ranked options re-run hour by hour when the screening model is on.
- **settings.autonomyBasis**: critical load; judg.
- **settings.layoutCellM**: 2 m raster cell; run. Auto-layout raster cell size; chosen for the §17 layout timing, not from a source.
- **settings.layoutCellLargeM**: 5 m raster cell (large sites); run.
- **settings.siteLayoutScope**: auto ("auto" | "all"); run. auto: every option is laid out unless the layout work is above settings.siteLayoutWorkLimit and site fit cannot change the ranking (site-fit penalty and compliant-first ranking off); then options are laid out when the Site tab shows them. all: every option, always.
- **settings.siteLayoutWorkLimit**: 20,000,000 block² (ground blocks squared, summed over the options); range 1,000,000–100,000,000; judg. T1 (14 ha, 25 MW buildings, about 21 blocks an option): about 1 million, laid out in 5 s. Pego (150 ha, nine 100 MW buildings, about 230 blocks an option): about 105 million, 9 minutes on one core (2026-10-24).
- **settings.layoutLargeSiteHa**: 50 ha gross site area above which the large cell is used; run.

## Choice default states

- **choices.C1**: open: wait, bridge, islanded; judg.
- **choices.C2**: open: gasRecip, gasTurbine, fuelCell, dieselPrime, rented; judg.
- **choices.C3**: open: remove, backup, prime, split; judg.
- **choices.C4**: open: none, chp, fuelCell; judg.
- **choices.C4s**: open: average, shortfall; judg. Both sizings generated (OPEN-QUESTIONS 58, 2026-10-23); "Permanent shortfall" only for cooling types with a permanent shortfall (rule g).
- **choices.C5**: open: hvo, diesel, retained; judg.
- **choices.C5a**: open: perBuilding, pooled; judg. Both arrangements generated (OPEN-QUESTIONS 47, 48, 2026-10-22): per building is the rule; pooled is studied alongside and carries a client-perceived risk item in deliverability.
- **choices.C6**: locked: N+1; judg.
- **choices.C7**: locked: 48; judg.
- **choices.C9**: open: roof, ground, split; judg.
- **choices.C10**: open: none, roof; judg. Default None and Roof only; Roof + ground is added when the ground area for PV (site.pvGroundHa) is above 0 (OPEN-QUESTIONS 54, 2026-10-22).
- **choices.C11**: open: none; judg. Default "None" when site area ≤ 20 ha and no off-site land; otherwise open.
- **choices.C12**: open: none, 2h25, 4h50, shortfall, trigger; judg.
- **choices.C12r**: locked: peakShave; judg. Default role "peak-shave against grid cap" (§8 C12).
- **choices.C13**: locked: none; judg. No PPA unless the engineer ticks one (utilities.ppaInclude); then None and the entered type (OPEN-QUESTIONS 49, 62).
- **choices.C14**: locked: 100; judg. The one coverage the engineer enters (utilities.ppaCoverage).
- **choices.C15**: locked: none; judg.
- **choices.C16**: locked: off; judg.
- **choices.C17**: open: AIS; judg.
- **choices.C18**: open: single; judg.
- **choices.C19**: locked: perPhase; judg.
- **choices.C20**: locked: none; judg.
- **choices.C21**: open: none; judg.
- **choices.C22**: open: none, replace; judg.

## Fuels and emission factors

- **fuel.gasTransportAdder**: 4 €/MWh_th; range 2–8; src; check against National gas transport tariffs.
- **fuel.dieselPrice**: 110 €/MWh_th; range 85–140; src; check against National fuel price statistics.
- **fuel.hvoPrice**: 170 €/MWh_th; range 130–220; src; check against Fuel supplier indications.
- **fuel.hydrogenPrice**: 246 €/MWh_th; range 210–300; src. Renewable hydrogen delivered price; €8.20/kg ÷ 33.3 kWh/kg. Range €7–10/kg; **sourced — not independently checked**: EEX HYDRIX renewable hydrogen index, 2025 average €8.20/kg; range €7–10/kg from ACER European hydrogen markets 2025, reported by pv magazine (3 Dec 2025); 33.3 kWh/kg (LHV) (2025, accessed 2026-10-22).
- **fuel.efGas**: 0.202 tCO2e/MWh_th; range 0.2–0.205; src; check against National GHG inventory emission factors.
- **fuel.efDiesel**: 0.267 tCO2e/MWh_th; range 0.264–0.27; src; check against National GHG inventory emission factors.
- **fuel.efHvo**: 0.03 tCO2e/MWh_th; range 0–0.06; src. Fossil-equivalent proxy; biogenic CO₂ not counted. Indicative; check against HVO supplier sustainability data.
- **fuel.efHydrogen**: 0 tCO2e/MWh_th; src. Scope 1 only; upstream production emissions not counted.

## PPA prices

- **ppa.strike.solar**: 57 €/MWh; range 45–70; src; **sourced — not independently checked**: LevelTen Energy European PPA Price Index Q2 2026, reported by PV Tech (23 Jul 2026): solar €56.59/MWh, wind US$95.86/MWh (at 1.1181 $/€ €85.7/MWh) (2026-Q2, accessed 2026-10-23).
- **ppa.strike.wind**: 86 €/MWh; range 70–100; src; **sourced — not independently checked**: LevelTen Energy European PPA Price Index Q2 2026, reported by PV Tech (23 Jul 2026): solar €56.59/MWh, wind US$95.86/MWh (at 1.1181 $/€ €85.7/MWh) (2026-Q2, accessed 2026-10-23).
- **ppa.strike.hybrid**: 62 €/MWh; range 50–75; src; check against PPA market indices.
- **ppa.strike.baseload**: 80 €/MWh; range 65–95; src; check against PPA market indices.
- **ppa.strike.cfe247**: 95 €/MWh; range 80–120; src; check against PPA market indices.
- **ppa.shapingAdder**: 5 €/MWh; range 2–10; src; check against PPA market indices.

## Shape of the hourly PUE (air-cooled curve; work package 20)


### Air (chilled water + free cooling)

Check against: ASHRAE TC 9.9 thermal guidelines; vendor data; published design studies.

- **tempBasis**: drybulb; src. Shape of the hourly PUE only (work package 20): its levels come from the entered annual and maximum PUE.
- **fcThreshold**: 10 °C; range 8–14; src. Shape of the hourly PUE only (work package 20): its levels come from the entered annual and maximum PUE.
- **band**: 10 K; range 6–12; src. Shape of the hourly PUE only (work package 20): its levels come from the entered annual and maximum PUE.
- **copRef**: 5 COP at tRef; range 4–6; src. Shape of the hourly PUE only (work package 20): its levels come from the entered annual and maximum PUE.
- **tRef**: 25 °C; src. Shape of the hourly PUE only (work package 20): its levels come from the entered annual and maximum PUE.
- **copSlope**: 0.12 COP per K; range 0.08–0.16; src. Shape of the hourly PUE only (work package 20): its levels come from the entered annual and maximum PUE.
- **fanFrac**: 0.07 MW per MW IT; range 0.05–0.09; src. Shape of the hourly PUE only (work package 20): its levels come from the entered annual and maximum PUE.

## Technology library


### Solar PV ground-mount

Check against: IRENA Renewable Power Generation Costs, NREL ATB, Danish Energy Agency Technology Catalogues, Lazard LCOE+, vendor indications.

- **capexPerKW**: 700 €/kWp; range 700–900; src; **sourced — not independently checked**: Fraunhofer ISE, Stromgestehungskosten Erneuerbare Energien (July 2024), Tables 1 and 2: CAPEX PV Dach groß €900–1,600/kW, PV Freifläche €700–900/kW, wind onshore €1,300–1,900/kW; fixed OPEX €21.5, €13.3 and €32/kW a year, wind variable €0.007/kWh (2024, accessed 2026-10-23).
- **fomPerKW**: 13.3 €/kWp/yr; range 10–16; src; **sourced — not independently checked**: Fraunhofer ISE, Stromgestehungskosten Erneuerbare Energien (July 2024), Tables 1 and 2: CAPEX PV Dach groß €900–1,600/kW, PV Freifläche €700–900/kW, wind onshore €1,300–1,900/kW; fixed OPEX €21.5, €13.3 and €32/kW a year, wind variable €0.007/kWh (2024, accessed 2026-10-23).
- **life**: 30 yr; range 25–35; src.
- **haPerMWp**: 1.2 ha/MWp; range 0.8–1.8; src.
- **planM**: 9 months; range 6–18; src.
- **procM**: 6 months; range 3–9; src.
- **buildM**: 6 months; range 4–9; src.

### Solar PV rooftop

Check against: IRENA Renewable Power Generation Costs, NREL ATB, Danish Energy Agency Technology Catalogues, Lazard LCOE+, vendor indications.

- **capexPerKW**: 900 €/kWp; range 900–1,600; src; **sourced — not independently checked**: Fraunhofer ISE, Stromgestehungskosten Erneuerbare Energien (July 2024), Tables 1 and 2: CAPEX PV Dach groß €900–1,600/kW, PV Freifläche €700–900/kW, wind onshore €1,300–1,900/kW; fixed OPEX €21.5, €13.3 and €32/kW a year, wind variable €0.007/kWh (2024, accessed 2026-10-23).
- **fomPerKW**: 21.5 €/kWp/yr; range 15–25; src; **sourced — not independently checked**: Fraunhofer ISE, Stromgestehungskosten Erneuerbare Energien (July 2024), Tables 1 and 2: CAPEX PV Dach groß €900–1,600/kW, PV Freifläche €700–900/kW, wind onshore €1,300–1,900/kW; fixed OPEX €21.5, €13.3 and €32/kW a year, wind variable €0.007/kWh (2024, accessed 2026-10-23).
- **life**: 25 yr; range 20–30; src.
- **m2PerKWp**: 5.5 m²/kWp; range 4.5–7; src.
- **usableFraction**: 0.5 fraction of free roof; range 0.4–0.6; src.
- **procM**: 6 months; range 3–9; src.
- **buildM**: 4 months; range 3–6; src.

### Wind onshore

Check against: IRENA Renewable Power Generation Costs, NREL ATB, Danish Energy Agency Technology Catalogues, Lazard LCOE+, vendor indications.

- **capexPerKW**: 1,350 €/kW; range 1,300–1,900; src; **sourced — not independently checked**: Fraunhofer ISE, Stromgestehungskosten Erneuerbare Energien (July 2024), Tables 1 and 2: CAPEX PV Dach groß €900–1,600/kW, PV Freifläche €700–900/kW, wind onshore €1,300–1,900/kW; fixed OPEX €21.5, €13.3 and €32/kW a year, wind variable €0.007/kWh (2024, accessed 2026-10-23).
- **fomPerKW**: 50 €/kW/yr; range 40–60; src. Fraunhofer €32/kW a year fixed + €0.007/kWh variable; at about 2,600 full-load hours that is about €50/kW a year, all booked as fixed; **sourced — not independently checked**: Fraunhofer ISE, Stromgestehungskosten Erneuerbare Energien (July 2024), Tables 1 and 2: CAPEX PV Dach groß €900–1,600/kW, PV Freifläche €700–900/kW, wind onshore €1,300–1,900/kW; fixed OPEX €21.5, €13.3 and €32/kW a year, wind variable €0.007/kWh (2024, accessed 2026-10-23).
- **life**: 25 yr; range 20–30; src.
- **turbineMW**: 5 MW; range 3–6; src.
- **tipHeightM**: 180 m; range 150–220; src.
- **toppleFactor**: 1.5 × tip height; range 1.1–2; src.
- **haPerTurbine**: 33.75 ha per turbine (5 × 3 rotor diameters); range 20–50; src.
- **planM**: 24 months; range 12–48; src.
- **procM**: 18 months; range 12–24; src.
- **buildM**: 12 months; range 9–18; src.

### Battery storage (BESS)

Check against: IRENA Renewable Power Generation Costs, NREL ATB, Danish Energy Agency Technology Catalogues, Lazard LCOE+, vendor indications.

- **capexPerKWh**: 125 €/kWh; range 100–180; src. €125/kWh + €135/kW gives €158.75/kWh for a 4-hour system (BNEF Europe 2025 turnkey); the split is a judgement; **sourced — not independently checked**: BloombergNEF Energy Storage System Cost Survey 2025, reported by Energy-Storage.news (16 Dec 2025): turnkey system price Europe US$177/kWh (global US$117, 4-hour US$110); at the ECB rate of 12 Oct 2026 (1.1181 $/€) €158/kWh. The split into energy and power cost is a judgement (2025, accessed 2026-10-23).
- **capexPerKW**: 135 €/kW; range 100–200; src. See tech.bess.capexPerKWh; **sourced — not independently checked**: BloombergNEF Energy Storage System Cost Survey 2025, reported by Energy-Storage.news (16 Dec 2025): turnkey system price Europe US$177/kWh (global US$117, 4-hour US$110); at the ECB rate of 12 Oct 2026 (1.1181 $/€) €158/kWh. The split into energy and power cost is a judgement (2025, accessed 2026-10-23).
- **fomPct**: 0.015 fraction of capex/yr; range 0.01–0.025; src.
- **rte**: 0.88 round-trip efficiency; range 0.85–0.92; src.
- **life**: 15 yr; range 12–20; src.
- **m2PerMWh**: 50 m²/MWh; range 30–90; src.
- **socInit**: 0.5 fraction; src.
- **procM**: 9 months; range 6–15; src.
- **buildM**: 6 months; range 3–9; src.

### Gas reciprocating engines

Check against: Danish Energy Agency Technology Catalogue; vendor data.

- **capexPerKW**: 900 €/kW; range 715–1,075; src; **sourced — not independently checked**: Datacentres.com Research, on-site gas generation for data centres (2026): natural gas turbines or reciprocating engines US$800–1,200/kW installed; at 1.1181 $/€ €715–1,073/kW (2026, accessed 2026-10-23).
- **fomPerKW**: 15 €/kW/yr; range 10–20; src.
- **vomPerMWh**: 8 €/MWh; range 5–12; src.
- **eff**: 0.44 electrical efficiency (LHV); range 0.4–0.48; src.
- **msl**: 0.3 min stable load fraction; range 0.2–0.4; src.
- **unitMW**: 10 MW; range 4.5–10.3; src. Data centre gas engine orders now use units of about 10 MW (was 4.5 MW); **sourced — not independently checked**: Wärtsilä press release, 16 Apr 2026: 40 Wärtsilä 34SG engines, 412 MW, for a hyperscale data centre in Ohio (about 10.3 MW per engine) (2026-04-16, accessed 2026-10-23).
- **life**: 20 yr; range 15–25; src.
- **m2PerMW**: 200 m²/MWe; range 120–300; src.
- **stackM**: 25 m; range 20–30; src.
- **procM**: 9 months; range 6–15; src.
- **buildM**: 6 months; range 4–9; src.

### Gas turbines

Check against: Danish Energy Agency Technology Catalogue; vendor data.

- **capexPerKW**: 1,450 €/kW; range 750–1,650; src. EIA aeroderivative (4 × 54 MW) US$1,606/kW at 1.1181 $/€ = €1,436, rounded to €1,450 for 30 MW aeroderivative or industrial units (was €750, then €1,100 between the EIA figures until Haiku check H2 judged that a judgement). Low end: EIA H-class simple cycle €748; high end: Lazard 2026 peaking US$1,650 = €1,476 plus margin; **sourced — not independently checked**: US EIA, Capital Cost and Performance Characteristics (AEO2025), Table 1-2: aeroderivative combustion turbine (4 × 54 MW) US$1,606/kW and H-class simple cycle US$836/kW, both 2023 dollars; at 1.1181 $/€ €1,436 and €748/kW. The default uses the aeroderivative figure, rounded to €1,450/kW, for 30 MW units (Haiku check H2) (2025, accessed 2026-10-23).
- **fomPerKW**: 12 €/kW/yr; range 8–16; src.
- **vomPerMWh**: 6 €/MWh; range 4–9; src.
- **eff**: 0.38 electrical efficiency (LHV); range 0.33–0.42; src.
- **msl**: 0.4 min stable load fraction; range 0.3–0.5; src.
- **unitMW**: 30 MW; range 10–50; src.
- **life**: 25 yr; range 20–30; src.
- **m2PerMW**: 120 m²/MWe; range 80–200; src.
- **stackM**: 30 m; range 25–40; src.
- **procM**: 12 months; range 9–24; src.
- **buildM**: 6 months; range 4–9; src.

### Gas CHP / trigeneration

Check against: Vendor data; Danish Energy Agency Technology Catalogue.

- **capexPerKW**: 1,300 €/kW; range 1,100–1,600; src.
- **fomPerKW**: 20 €/kW/yr; range 15–28; src.
- **vomPerMWh**: 10 €/MWh; range 7–14; src.
- **eff**: 0.42 electrical efficiency (LHV); range 0.38–0.46; src.
- **heatToPower**: 1 MWth recoverable per MWe; range 0.8–1.2; src.
- **absorptionCOP**: 0.7 COP; range 0.6–0.8; src.
- **msl**: 0.4 min stable load fraction; range 0.3–0.5; src.
- **unitMW**: 4.5 MW; range 2–10; src.
- **life**: 20 yr; range 15–25; src.
- **m2PerMW**: 280 m²/MWe (recip + 40 %); range 170–420; src.
- **stackM**: 25 m; range 20–30; src.
- **sizeFraction**: 1 fraction of average facility load; range 0.5–1; src.
- **procM**: 12 months; range 9–18; src.
- **buildM**: 9 months; range 6–12; src.

### Fuel cells (SOFC)

Check against: Vendor data.

- **capexPerKW**: 2,800 €/kW; range 2,200–3,500; src.
- **fomPerKW**: 40 €/kW/yr; range 30–60; src.
- **vomPerMWh**: 5 €/MWh; range 3–8; src.
- **eff**: 0.55 electrical efficiency (LHV); range 0.5–0.6; src.
- **msl**: 0.3 min stable load fraction; range 0.2–0.4; src.
- **unitMW**: 1 MW; range 0.3–2; src.
- **life**: 20 yr; range 15–25; src.
- **stackLife**: 7 yr; range 5–10; src.
- **stackFraction**: 0.25 fraction of capex; range 0.2–0.35; src.
- **m2PerMW**: 210 m²/MW; range 120–230; sourced, not independently checked (Connecticut Siting Council, petition 1533; was 120, range 60–200, before 15 December 2026).
- **procM**: 6 months; range 4–12; src.
- **buildM**: 3 months; range 2–6; src.

### HVO-diesel prime gensets

Check against: Manufacturer datasheets.

- **capexPerKW**: 450 €/kW; range 350–550; src.
- **fomPerKW**: 10 €/kW/yr; range 6–14; src.
- **vomPerMWh**: 12 €/MWh; range 8–16; src.
- **eff**: 0.4 electrical efficiency; range 0.36–0.43; src.
- **msl**: 0.3 min stable load fraction; range 0.2–0.4; src.
- **unitMW**: 2.75 MW; range 2.5–3; src.
- **life**: 15 yr; range 10–20; src.
- **m2PerMW**: 40 m²/MW; range 28–56; src.
- **stackM**: 10 m; range 8–12; src.
- **procM**: 15 months; range 12–16; src. The same 2.75 MW machines as the standby sets (52–70 weeks in 2026); was 9 months. Aligned after Haiku check H1, when turbines and HVO-diesel prime joined the default bridging set; **sourced — not independently checked**: Global Power Supply, "Generator lead times in 2026" (11 May 2026): standby diesel generators 1,250–3,250 kW, 52 to 70 weeks (2026-05-11, accessed 2026-10-23).
- **buildM**: 3 months; range 2–6; src.

### Rented temporary generation

Check against: Rental vendor indications.

- **rentalPerKWMonth**: 12 €/kW/month; range 8–18; src.
- **vomPerMWh**: 10 €/MWh; range 6–14; src.
- **eff**: 0.38 electrical efficiency; range 0.34–0.42; src.
- **msl**: 0.3 min stable load fraction; range 0.2–0.4; src.
- **unitMW**: 2 MW; range 1–3; src.
- **m2PerMW**: 150 m²/MW; range 100–250; src.
- **stackM**: 10 m; range 8–12; src.
- **procM**: 2 months; range 1–4; src.
- **buildM**: 2 months; range 1–3; src.

### Small modular reactor

Check against: Vendor and regulator publications.

- **capexPerKW**: 8,000 €/kW; range 7,000–13,000; src. EIA generic 6 × 80 MW SMR, 2023 dollars not escalated; Darlington suggests higher (about CAD17,400/kW for four 300 MWe units); **sourced — not independently checked**: US EIA, Capital Cost and Performance Characteristics (AEO2025), Table 1-2: small modular reactor (6 × 80 MW) US$8,936/kW (2023 dollars), at 1.1181 $/€ €7,992/kW. For comparison, Darlington BWRX-300 (4 × 300 MWe): CAD20.9 billion including interest and escalation, first unit in service 2030 (World Nuclear News, 23 May 2025) (2025, accessed 2026-10-23).
- **fomPerKW**: 120 €/kW/yr; range 80–160; src.
- **vomPerMWh**: 3 €/MWh; range 2–5; src.
- **fuelPerMWhE**: 9 €/MWh_e; range 6–12; src.
- **msl**: 0.5 min stable load fraction; range 0.4–0.7; src.
- **unitMW**: 80 MW; range 50–300; src; **sourced — not independently checked**: US EIA, Capital Cost and Performance Characteristics (AEO2025), Table 1-2: small modular reactor (6 × 80 MW) US$8,936/kW (2023 dollars), at 1.1181 $/€ €7,992/kW. For comparison, Darlington BWRX-300 (4 × 300 MWe): CAD20.9 billion including interest and escalation, first unit in service 2030 (World Nuclear News, 23 May 2025) (2025, accessed 2026-10-23).
- **life**: 60 yr; range 40–80; src.
- **earliestYear**: 2035 year; range 2032–2040; src.
- **planM**: 36 months; range 24–60; src.
- **procM**: 36 months; range 24–48; src.
- **buildM**: 48 months; range 36–72; src.

### Hydrogen gensets / fuel cells

Check against: National hazardous-substance regulation; specialist input; vendor data.

- **capexPerKW**: 2,500 €/kW; range 1,800–3,500; src.
- **fomPerKW**: 40 €/kW/yr; range 30–60; src.
- **vomPerMWh**: 5 €/MWh; range 3–8; src.
- **eff**: 0.5 electrical efficiency (LHV); range 0.4–0.55; src.
- **msl**: 0.2 min stable load fraction; range 0.1–0.3; src.
- **unitMW**: 1 MW; range 0.5–2; src.
- **life**: 15 yr; range 10–20; src.
- **m2PerMW**: 300 m²/MW + storage; range 200–450; src.
- **storageHours**: 24 h of full output stored on site; range 12–48; src.
- **procM**: 18 months; range 12–30; src.
- **buildM**: 9 months; range 6–12; src.

### Diesel standby gensets

Check against: Manufacturer datasheets.

- **capexPerKW**: 450 €/kW; range 350–550; src.
- **fomPerKW**: 8 €/kW/yr; range 5–12; src.
- **unitMW**: 2.75 MW; range 2.5–3; src.
- **eff**: 0.38 electrical efficiency; range 0.35–0.42; src.
- **life**: 25 yr; range 20–30; src.
- **m2PerUnit**: 100 m² per unit incl. access; range 70–140; src.
- **stackM**: 10 m; range 8–12; src.
- **procM**: 15 months; range 12–16; src. 52–70 weeks quoted for 1.25–3.25 MW standby units in 2026; was 12 months; **sourced — not independently checked**: Global Power Supply, "Generator lead times in 2026" (11 May 2026): standby diesel generators 1,250–3,250 kW, 52 to 70 weeks (2026-05-11, accessed 2026-10-23).
- **buildM**: 6 months; range 3–9; src.

### HVO standby gensets

Check against: Manufacturer datasheets.

- **capexPerKW**: 460 €/kW; range 360–560; src.
- **fomPerKW**: 8 €/kW/yr; range 5–12; src.
- **unitMW**: 2.75 MW; range 2.5–3; src.
- **eff**: 0.38 electrical efficiency; range 0.35–0.42; src.
- **life**: 25 yr; range 20–30; src.
- **m2PerUnit**: 100 m² per unit incl. access; range 70–140; src.
- **stackM**: 10 m; range 8–12; src.
- **procM**: 15 months; range 12–16; src. As diesel standby units (same machines); was 12 months; **sourced — not independently checked**: Global Power Supply, "Generator lead times in 2026" (11 May 2026): standby diesel generators 1,250–3,250 kW, 52 to 70 weeks (2026-05-11, accessed 2026-10-23).
- **buildM**: 6 months; range 3–9; src.

### Gas standby gensets

Check against: Manufacturer datasheets.

- **capexPerKW**: 550 €/kW; range 450–700; src.
- **fomPerKW**: 9 €/kW/yr; range 6–13; src.
- **unitMW**: 2 MW; range 1.5–2.5; src.
- **eff**: 0.4 electrical efficiency; range 0.36–0.43; src.
- **life**: 25 yr; range 20–30; src.
- **m2PerUnit**: 110 m² per unit incl. access; range 80–150; src.
- **stackM**: 10 m; range 8–12; src.
- **procM**: 12 months; range 9–18; src.
- **buildM**: 6 months; range 3–9; src.

### upsReserve

Check against: UPS battery cabinet vendor pricing.

- **capexPerKWh**: 500 €/kWh; range 350–800; src.
- **fomPct**: 0.01 fraction of capex/yr; range 0.005–0.02; src.
- **life**: 10 yr; range 8–15; src.

### BESS-augmented UPS

Check against: IRENA Renewable Power Generation Costs, NREL ATB, Danish Energy Agency Technology Catalogues, Lazard LCOE+, vendor indications.

- **durationH**: 2 h at redundancy capacity; range 1–4; src.

### Bulk fuel storage

Check against: Fuel storage regulations by country; fire engineer.

- **capexPerM3**: 1,200 €/m³; range 800–1,800; src.
- **m2PerM3**: 0.15 m² per m³; range 0.1–0.25; src.
- **dieselLPerKWh**: 0.26 L/kWh at full load; range 0.24–0.28; src.
- **bellyTankM3**: 0 m³ belly-tank volume credited; src.
- **densityTPerM3**: 0.84 t/m³; range 0.78–0.86; src.

### Grid connection and substation

Check against: TSO/DSO design standards and connection charging statements.

- **connCapexPerMW_mv**: 100,000 €/MW offered (11–33 kV); range 60,000–160,000; src.
- **connCapexPerMW_hv**: 150,000 €/MW offered (110–150 kV); range 90,000–250,000; src.
- **connCapexPerMW_ehv**: 120,000 €/MW offered (220–400 kV); range 70,000–200,000; src.
- **subCapexPerMW_mv**: 60,000 €/MW (11–33 kV); range 40,000–90,000; src.
- **subCapexPerMW_hv**: 80,000 €/MW (110–150 kV); range 50,000–120,000; src.
- **subCapexPerMW_ehv**: 70,000 €/MW (220–400 kV); range 45,000–110,000; src.
- **gisMultiplier**: 1.4 × AIS cost; range 1.2–1.7; src.
- **cablePerKm**: 1,500,000 €/km of cable; range 800,000–3,000,000; src. Used only for the cable from a nearby plant taken over; the cable route from the POC is not costed since 2026-12-15, so the band values are not used in the costs.
- **m2Per20MVA_mv**: 500 m² per 20 MVA; range 300–800; src.
- **haAIS_hv**: 1.2 ha; range 0.8–2; src.
- **haGIS_hv**: 0.4 ha; range 0.25–0.6; src.
- **haAIS_ehv**: 4 ha; range 2.5–6; src.
- **haGIS_ehv**: 1.2 ha; range 0.8–2; src.
- **bandMvMaxMW**: 20 MW (MV/HV band edge); src.
- **bandHvMaxMW**: 150 MW (HV/EHV band edge); src.

### Gas connection pipe

Check against: Gas network connection charging statements; pipeline cost benchmarks.

- **pipePerKm**: 800,000 €/km of connection pipe from the gas main; range 400,000–2,000,000; src. Not used in the costs since 2026-12-15 (the costs cover the energy supply only).

### Heat rejection

Check against: Vendor data.

- **m2PerMW**: 60 m² per MW rejected; range 40–100; src.
- **roofPlantFraction**: 0.4 fraction of roof if heat rejection on roof; range 0.3–0.6; src.

## Spatial library (site layout)


### building

- **lw**: 1.5 length : width; range 1–3; judg. Plan proportion of each data hall block. No source.
- **clearanceM**: 6 m to other blocks; range 4–10; judg. Fire-tender access route around the building. Not in §6.3; replace with the fire strategy.
- **clearanceMinM**: 4 m (minimum when relaxed); range 3–6; judg. Minimum access width used only when the default cannot be met (option then "Fits with flags").
- **maxHallM2**: 25,000 m² footprint per data hall block; range 10,000–40,000; judg. A phase whose footprint exceeds this is split into equal halls.
- **splitByPhase**: on; judg. One building block per phase (each phase's share of the footprint).

### substation

Check against: Utility / DNO standards, TSO/DSO design standards, vendor data.

- **lw**: 1.5 length : width; range 1–3; judg. Plan proportion. No source.
- **mvPowerFactor**: 0.9 power factor (MVA = MW ÷ power factor), 11–33 kV footprint; range 0.85–0.95; judg. §6.3 gives the 11–33 kV footprint per 20 MVA; the offered MW is converted to MVA at this power factor. No source.
- **mvHeightM**: 6 m (11–33 kV); range 5–8; src.
- **mvClearanceM**: 5 m to other blocks (11–33 kV); range 3–8; src.
- **mvClearanceMinM**: 3 m (minimum when relaxed); range 2–5; judg.
- **hvAisHeightM**: 12 m (110–150 kV AIS); range 10–15; src.
- **hvGisHeightM**: 15 m (110–150 kV GIS building); range 12–18; src.
- **ehvAisHeightM**: 15 m (220–400 kV AIS); range 12–20; src.
- **ehvGisHeightM**: 18 m (220–400 kV GIS building); range 15–22; src.
- **hvClearanceM**: 10 m to other blocks (110–400 kV); range 8–15; src.
- **hvClearanceMinM**: 5 m (minimum when relaxed); range 3–8; judg.
- **pocPreferredM**: 50 m preferred maximum distance to the POC (110–150 kV); range 30–100; src.
- **noiseLwA**: 95 dB(A) sound power, 110–400 kV substation (transformers); range 85–105; judg. Screening value; verify with transformer data.
- **noiseLwAmv**: 85 dB(A) sound power, 11–33 kV substation; range 75–95; judg.

### genset

Check against: Manufacturer datasheets.

- **unitLw**: 2.5 length : width of one unit cell; range 2–3.5; judg. Unit cell = m² per unit (incl. maintenance access) at this proportion.
- **heightM**: 7 m incl. flue stub; range 6–8; src.
- **doubleDeckHeightM**: 12 m (double-deck); range 10–14; src. Source to verify against: manufacturer / project precedent.
- **doubleDeckFootprintFactor**: 0.5 × footprint per unit (double-deck); range 0.5–0.6; src. "Halves footprint per unit" (§6.3). Read by sizing (area budget) and by the blocks: ceil(units × factor) stacked positions of one unit footprint each (0.5 = two units per position).
- **clearanceM**: 3 m between units / arrays; range 2–5; src.
- **clearanceMinM**: 1.5 m (minimum when relaxed); range 1–3; judg.
- **maxDistBuildingM**: 30 m maximum distance to the building; range 15–50; src. "Adjacent to building (≤ 30 m)" (§6.3).
- **noiseLwA**: 101 dB(A) sound power per unit (acoustic container); range 95–110; judg. Screening value; verify with the manufacturer datasheet.

### fuel

Check against: Fuel storage regulations by country; fire engineer.

- **lw**: 2 length : width; range 1–4; judg.
- **heightM**: 7 m; range 5–9; src.
- **clearanceM**: 3 m to other blocks; range 2–5; judg.
- **clearanceMinM**: 1.5 m (minimum when relaxed); range 1–3; judg.
- **sepBuildingM**: 6 m to the data hall building; range 4–10; src.
- **sepBuildingMinM**: 3 m (minimum when relaxed); range 2–6; judg. For example with a fire wall; fire engineer to confirm.
- **sepBoundaryM**: 10 m to the site boundary; range 6–15; src.
- **sepBoundaryMinM**: 6 m (minimum when relaxed); range 3–10; judg.

### bess

Check against: NFPA 855 (current edition), FM Global DS 5-33, vendor UL 9540A data.

- **unitMWh**: 4 MWh per container (array unit); range 2–6; judg. Array unit for the row/column arrangement; the footprint basis is m²/MWh (TECH).
- **unitLw**: 2 length : width of one unit cell; range 1.5–3; judg.
- **heightM**: 3.5 m; range 3–4; src.
- **clearanceM**: 3 m between units / arrays; range 1–5; src.
- **clearanceMinM**: 1.5 m (minimum when relaxed); range 1–3; judg. Less than 3 m only where UL 9540A test data supports it.
- **sepBuildingM**: 10 m to occupied buildings (data hall); range 5–15; src.
- **sepBuildingMinM**: 3 m (minimum when relaxed); range 1.5–5; judg. Reduced separation needs test data or a fire-rated barrier.
- **noiseLwA**: 85 dB(A) sound power per container (PCS and HVAC); range 75–95; judg.

### gasEngine

Check against: Danish Energy Agency Technology Catalogue; vendor data.

- **unitLw**: 1.5 length : width of one unit cell; range 1–3; judg.
- **heightM**: 12 m engine hall (recips, CHP); range 9–15; src.
- **containerHeightM**: 7 m (containerised rented / HVO-diesel units); range 5–9; judg.
- **clearanceM**: 5 m to other blocks; range 3–8; judg.
- **clearanceMinM**: 3 m (minimum when relaxed); range 2–5; judg.
- **sepBoundaryM**: 15 m to the site boundary; range 10–25; src.
- **sepBoundaryMinM**: 10 m (minimum when relaxed); range 5–15; judg.
- **noiseLwA**: 105 dB(A) sound power per engine unit (attenuated hall or container); range 95–112; judg.

### turbine

Check against: Danish Energy Agency Technology Catalogue; vendor data.

- **unitLw**: 2 length : width of one unit cell; range 1.5–3; judg.
- **heightM**: 15 m; range 12–20; src.
- **clearanceM**: 5 m to other blocks; range 3–8; judg.
- **clearanceMinM**: 3 m (minimum when relaxed); range 2–5; judg.
- **sepBoundaryM**: 15 m to the site boundary; range 10–25; src.
- **sepBoundaryMinM**: 10 m (minimum when relaxed); range 5–15; judg.
- **noiseLwA**: 108 dB(A) sound power per turbine (enclosed); range 100–115; judg.

### fuelCell

Check against: Vendor data.

- **unitLw**: 2 length : width of one unit cell; range 1.5–3; judg.
- **heightM**: 4 m; range 3–5; src.
- **clearanceM**: 5 m to other blocks; range 3–8; src.
- **clearanceMinM**: 3 m (minimum when relaxed); range 2–5; judg.
- **noiseLwA**: 75 dB(A) sound power per MW; range 65–85; judg.

### hydrogen

Check against: National hazardous-substance regulation; specialist input.

- **unitLw**: 2 length : width of one unit cell; range 1.5–3; judg.
- **heightM**: 6 m; range 4–8; src.
- **clearanceM**: 25 m hazardous-area separation (indicative); range 15–50; src. Not relaxed by the layout; flagged always.
- **noiseLwA**: 95 dB(A) sound power per MW; range 85–105; judg.

### heatRejection

Check against: Vendor data.

- **moduleMW**: 5 MW rejected per array unit; range 1–10; judg. Array unit for the row/column arrangement; footprint basis m²/MW rejected (TECH).
- **unitLw**: 2 length : width of one unit cell; range 1.5–3; judg.
- **heightM**: 4 m; range 3–6; src.
- **clearanceM**: 3 m (airflow clearance); range 2–6; src.
- **clearanceMinM**: 1.5 m (minimum when relaxed); range 1–3; judg.
- **noiseLwAperMW**: 88 dB(A) sound power per MW rejected; range 80–95; judg. Ground or roof heat rejection runs day and night.

### solarGround

Check against: NREL land-use study (Ong et al., 2013) plus recent European project data.

- **heightM**: 3 m; range 2–4; src.
- **clearanceM**: 5 m to other blocks; range 3–8; src.
- **minArrayM**: 10 m minimum width of a fill area; range 6–20; judg. Residual strips narrower than this are not filled.

### solarRoof

Check against: Vendor data, fire-access guidance.

- **heightAboveRoofM**: 1 m above the roof; range 0.5–1.5; src.
- **edgeSetbackM**: 1.5 m roof-edge setback; range 1–3; src.

### wind

Check against: National planning guidance.

- **padM2**: 1,000 m² pad per turbine (0.1 ha); range 600–2,000; src.
- **noiseBufferM**: 500 m to noise-sensitive receptors; range 300–800; src.
- **noiseLwA**: 105 dB(A) sound power per turbine; range 100–110; judg.

### smr

Check against: Vendor and regulator publications.

- **haPer100MW**: 1 ha per 100 MWe (3 ha per ~300 MWe unit); range 0.7–2; src.
- **heightM**: 40 m; range 30–60; src.
- **lw**: 1.5 length : width (on-site SMR block); range 1–3; judg. Plan proportion of an on-site SMR block. No source.
- **clearanceM**: 10 m to other blocks (on-site SMR, never relaxed); range 5–50; judg. §6.3 gives no SMR clearance ("emergency planning zone not modelled; flag always"). Used only when spatial.smr.placement is "onsite"; not relaxed by the layout.
- **placement**: offsite ("offsite" | "onsite"); judg. Not placed within a typical campus boundary by default (§6.2).

### unitArrays

- **maxUnits**: 12 units per array block; range 4–24; judg. Units are grouped into arrays of at most this many.
- **maxArrayM2**: 4,000 m² maximum array block; range 1,500–10,000; judg. Large units (engines, turbines) are grouped into fewer units per array so that no array block exceeds this area (at least one unit per array).
- **rows**: 2 rows per array; range 1–4; judg. Row/column arrangement of the units in an array (§10.3).

### noise

Check against: ISO 9613-2 (geometric divergence term only).

- **hemisphericalDb**: 8 dB: Lp = Lw − 20·log10(r) − 8 (hemispherical spreading); range 8–11; src. Geometric spreading only; no barrier, ground or air absorption.

## View settings

- **view.pareto.xAxis**: follow-scoring ("follow-scoring" | "lcoe" | "npv" | "location" | "market" | "cfe" | "ttp" | "deliverability"); judg. Default horizontal axis of the trade-off chart. "follow-scoring" = the Carbon axis metric (settings.carbonMetric, default location-based). Walkthrough 2026-10-21 (work package 6): cost vertical against carbon horizontal.
- **view.pareto.yAxis**: follow-scoring ("follow-scoring" | "lcoe" | "npv" | "location" | "market" | "cfe" | "ttp" | "deliverability"); judg. Default vertical axis of the trade-off chart. "follow-scoring" = the Cost axis metric (settings.costMetric, default LCOE).
- **view.pareto.encoding**: resilience ("resilience" | "ttp-capex"); judg. Bubble size and colour. Walkthrough 2026-10-21 (work package 6): resilience status sets size and colour; "ttp-capex" is the encoding built before (colour time-to-power, size capex).
- **view.pareto.ttpClasses**: 5 quantile classes; run. Number of colour classes for time-to-power, quantiles over the scoring set.
- **view.pareto.canvasAbove**: 500 points; run. Points are drawn on Canvas above this count (§4), SVG at or below it.
- **view.pareto.display**: chart ("chart" | "table"); judg. Chart shown first; the table alternative is one click away and holds the same rows.
- **view.site.smallMultiples**: 6 plans; run. Number of top-ranked options drawn as small-multiple plans on the Site tab, all at the same scale (§10.7 "thumbnails of pinned or top options"; pinning is not in this slice). 0 hides them.
- **view.table.pageSize**: 50 rows per page; run. Rows per page in the ranked table and the trade-off table; every page is reachable with the pager.
- **view.siteTabBeta**: on; judg. Site tab: site layout, building design (space planning), boundary drawing, GeoJSON/KML import and site fit. On by default (owner, 12 December 2026: moved out of Beta). It never affects a score, a rank or the PDF; the site-fit penalty and site-fit ranking inputs stay off by default.

## Sensitivity (tornado)

- **sensitivity.gasPriceFactor**: 1 × current gas commodity price (country default or entered value); range 0.7–1.3; judg. Tornado driver range: low and high gas commodity price as factors on the current value. No source.
- **sensitivity.carbonPriceFactor**: 1 × current carbon price (country default or entered value); range 0.5–1.5; judg. Tornado driver range: low and high EU/UK ETS carbon price as factors on the current value. No source.
- **sensitivity.itLoadFactor**: 1 × IT load of every phase; range 0.8–1.2; judg. Tornado driver range: low and high IT load as factors on the entered phases. No source.
- **sensitivity.flexTriggerFactor**: 1 × flexibility trigger level; range 0.8–1.2; judg. Tornado driver range (work package 9). No source.
- **sensitivity.defaultMeasure**: lcoe (lcoe / npv / carbon / score); judg. Walkthrough 2026-10-21: the tornado measures LCOE by default.
- **sensitivity.topDrivers**: 12 drivers shown; run. Largest-swing drivers shown in the tornado (§13.3: top 12 drivers, editable 1–30). Work package 9 offers 16 drivers with tick boxes; the code clamps this setting to 1–30.
- **sensitivity.breakevenCompetitors**: 5 competitors of the leader; run. Breakeven table: the leader against this many competitors (§13.3 default scope 5 × 8). The code clamps it to 1–10.
- **sensitivity.breakevenDrivers**: 8 drivers; run. Breakeven table: the drivers with the largest weighted-score swing in the leader's tornado (§13.3 default scope 5 × 8). The code clamps it to 1–16.
- **sensitivity.breakevenTolerance**: 0.02 share of the driver range; judg. Breakeven search: bisection stops when the flip is bracketed within this share of the driver's range (whole-number drivers: within 1). No source.

## Uncertainty (Monte Carlo)

- **uncertainty.samples**: 300 samples; run. Latin hypercube samples (§13.2 default 300). The code clamps it to 20–2,000.
- **uncertainty.options**: 20 options (from #1 down); run. The leading options re-run in every sample (§13.2: the top 20 by weighted score). The code clamps it to 2–50.
- **uncertainty.robustBand**: 0.01 share of the best score; judg. Robust pick: the option most often within this share of the best weighted score in its sample. §13.2 proposed 5 %; 1 % since work package 18 (OPEN-QUESTIONS 102): in T1 every one of the top 20 options was within 5 % of the best in at least 93 % of samples, so 5 % separated nothing. Judgement, editable.
- **uncertainty.seed**: 20,261,025 seed; run. Seed of the Latin hypercube, so the same run gives the same samples (§4 determinism).
- **uncertainty.screening**: on; run. Re-run the options with the representative-day dispatch (§9.1 screening tier) in each sample, as §13.2 says; off = the full year (slower).
- **uncertainty.correlationPrices**: 0.6 correlation coefficient; judg. Grid and gas price move together (§13.1: ρ = 0.6). No source; to review.
- **uncertainty.correlationCapex**: 0.8 correlation coefficient; judg. Capex factors move together (§13.1: ρ = 0.8 within a technology family; here the all-lines, battery and grid connection factors). No source; to review.

## Permitting

- **permitting.outlook.gasRecip**: uncertain (likely / uncertain / unlikely); judg. Gas engines running in normal operation need an IED permit with NOx limits and an air-quality assessment; consentable on many sites but site-specific.
- **permitting.outlook.gasTurbine**: uncertain (likely / uncertain / unlikely); judg. Gas turbines running in normal operation need an IED permit with NOx limits and an air-quality assessment; consentable on many sites but site-specific.
- **permitting.outlook.chp**: uncertain (likely / uncertain / unlikely); judg. Gas CHP needs an IED permit with NOx limits and an air-quality assessment; the use of the heat helps the case.
- **permitting.outlook.rented**: uncertain (likely / uncertain / unlikely); judg. Temporary gas generation running for months counts towards the installation and its permit; regulators increasingly scrutinise long-running temporary plant.
- **permitting.outlook.dieselPrime**: unlikely (likely / uncertain / unlikely); judg. Diesel or HVO engines running as prime power in normal operation are unlikely to be consented under air-quality rules in most of Europe.
- **permitting.outlook.hydrogen**: uncertain (likely / uncertain / unlikely); judg. Hydrogen storage above the Seveso threshold adds a major-accident regime and separation distances; few precedents at data centres.
- **permitting.outlook.backup**: likely (likely / uncertain / unlikely); judg. Standby gensets tested a few hours a year are routinely permitted at data centres, although they bring the site under the IED.

## Existing gas plants from the bundled list (work package 19)

- **plants.effRange**: ccgt [0.45, 0.63]; ocgt [0.28, 0.42]; engines [0.38, 0.5]; steam [0.3, 0.45] (plausible electrical efficiency by type (low, high)); judg. Work package 19: the bundled list's efficiency is used only inside this range; outside it the type's value is used (some list values are far below what the type can reach). Opus review finding 16.
- **plants.radiusKm**: 10 km from the site; judg. Owner, 2026-10-31 (OPEN-QUESTIONS 117): only plants the campus could share a site with.
- **plants.minMW**: 50 MW, smallest plant; judg. Owner, 2026-10-31 (OPEN-QUESTIONS 117).
- **plants.mergeKm**: 1 km: entries closer than this, of the same type and similar size, are one plant; judg. OPEN-QUESTIONS 118: the list carries some plants twice (from different source lists).
- **plants.mergeSizeFrac**: 0.25 fraction: the smaller entry at least 75 % of the larger; judg. OPEN-QUESTIONS 118.
- **plants.lifeYears**: 40 years after the first year, when the list gives no closure date; range 25–45; judg. OPEN-QUESTIONS 121: gas plants often run 25 to 40 years.
- **plants.buyExtraYears**: 10 years added by the refurbishment when the plant is bought; range 5–15; judg. OPEN-QUESTIONS 121.
- **plants.leasePerKWMonth**: 6 €/kW/month; range 3–9; judg. As the manual plant (work package 12, Pego study, 2026-10-24); replace with the owner's offer.
- **plants.buyPerKW**: 150 €/kW bought (the share the campus uses); range 50–400; judg. Purchase of an ageing gas plant; no published price found (work package 19, 2026-10-31). Replace with the seller's price.
- **plants.refurbPerKW**: 100 €/kW refurbishment when bought; range 50–250; judg. Life-extension works for the extra years (OPEN-QUESTIONS 121); no published figure found.
- **plants.fomPerKW**: 25 €/kW/yr fixed O&M of a bought plant; range 15–40; judg. Fixed O&M of an older CCGT, own staff and maintenance (work package 19).
- **plants.takeoverLagMonths**: 12 months from the plant closing to the campus using its connection; range 6–24; judg. OPEN-QUESTIONS 120: transfer and works.
- **plants.takeoverCostFrac**: 0.25 fraction of the standard extra-high-voltage connection rate; range 0.1–0.5; judg. OPEN-QUESTIONS 120: about €30k/MW against €120k/MW for a new connection.
- **plants.dataCentreNames**: data ?cent(er|re)|datacent|\bDC\b|echelon|profile park|winthrop|microsoft|google|amazon|\baws\b|equinix|digital realty|cyrus ?one|vantage|edgeconnex|pure dc|keppel|\bmeta\b|facebook (name pattern (case ignored)); judg. Names in the bundled list that point to a data centre's own plant (in the 2026-10-07 list: six entries, all in Dublin). They are left out of the analysis unless the engineer ticks them in.
- **plants.capMultiplier**: 5 × the generation cap when the study has options with an existing plant; range 1–20; judg. Owner, 2026-11-02 (OPEN-QUESTIONS 130): "find the best of the best"; at the default cap of 2,000, 10,000 options are screened. Run time grows about in proportion.
- **plants.sampleShare**: 0.5 fraction of the sampled options kept for options with an existing plant; range 0.2–0.8; judg. OPEN-QUESTIONS 118: each plant gets its own equal share of this, so no plant is crowded out (builder, 2026-10-31).
- **plants.unitMW.ccgt**: 400 MW per unit, when the list gives the plant total only; judg. A typical CCGT block; the list gives no unit count.
- **plants.unitMW.ocgt**: 100 MW per unit; judg. A typical heavy-duty open-cycle turbine.
- **plants.unitMW.engines**: 10 MW per unit; judg. As the tool's gas recips.
- **plants.unitMW.steam**: 300 MW per unit; judg. A typical gas-fired steam unit.
- **plants.auto**: on; judg. Owner, 2026-10-31 (OPEN-QUESTIONS 118): every gas plant of 50 MW or more within 10 km enters the analysis. Off = the bundled list is not read.
- **plants.edits**:  (corrections per plant); judg. Empty = the values of the bundled list and the defaults, each flagged with its source.

## Measured weather

- **weather.source**: none (none / epw / station); judg. none: the synthetic country temperatures (indicative — unverified). epw: a file the engineer uploads. station: the nearest bundled NOAA station (Windows program only, OPEN-QUESTIONS 114; built 2026-10-31).
