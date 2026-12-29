# Part III. Using the app, screen by screen {#part3 .part}

This part goes through every input and every results view. For each, it says what the field means, its default, how the engine uses it, and what the walkthrough agreed to change.

**How defaults are shown in the current version.** Every field still at its default carries a yellow **unverified** tag (in full: "indicative — unverified"). Hover over the tag to see the basis of the value (source, judgement or run setting), the source it should be checked against, and any note. Required fields show a grey **required · example value** tag: the program has filled them with the T1 example so it can run, but they are not defaults and you should replace them.

::: {.callout .built}
**Built (23 October 2026, work package 2).** Only the **location** and the **site area** are required. The IT load and the three grid values can be left blank ("Not known"): the tool assumes a value, shows it in the field as "Not known (…)", and says how it was made. Every key input you did not enter is flagged on **every option that uses it, with its source**, for example "Assumed IT load at full build: estimated from the site area: 15 ha × 35 % coverage × 2 storeys ÷ gross-up 2.2 × 1.5 kW/m² = 71.6 MW (indicative — unverified)". The flags are listed under **Assumed defaults** in each option's detail, counted on the top-five cards and in Compare, and printed in the PDF; they are kept out of the flag counts. Entering a value removes its flag from every option. One further flag on each option counts the technology, cost and carbon records, all indicative — unverified. The key inputs flagged are: IT load, phasing, the three grid values, analysis start, utilisation, ramp, load shape, cooling type, grid non-commodity adder, electricity escalation, gas availability, date and price (gas-burning options), carbon price (options that burn fuel), WACC, evaluation period, backup autonomy and test hours (options with backup generation), UPS ride-through, PPA type (PPA options) and the flexibility settings (options with flexibility).
:::

# 14. Inputs: project and location {#ch14}

![Current version: section 1, Project and location, with the T1 example.](img/s02-inputs-project.png)

| Field | Default | What it does |
|---|---|---|
| Project name | Untitled project | A label only |
| Map pin, latitude, longitude | required (T1: 52.29, −1.53) | Picks the country whose outline contains the pin when "Country profile" is "From location"; sets the latitude used for the solar profile |
| Country profile | From location | Selects the country's hourly profiles and its price, network-charge, carbon, gas and carbon-price defaults |
| Analysis start | today + 3 months | Month 0 of every timeline; the base year for prices and discounting |
| Seed | 20261015 | Starting number for the synthetic profiles and the sampling of options |

**Country from location.** Since 23 October 2026 the tool picks the built-in country whose outline contains the pin. If the pin is at sea or on the coast just outside every outline, it takes the built-in country whose outline is nearest, up to 25 km away ("nearest coast"). If the pin is inside a country with no built-in profile (for example Serbia or Ukraine) but within 3 km of a built-in country, it takes that country. Otherwise it takes the nearest reference point. The outlines are simplified (Natural Earth 1:50m, rounded to about 1 km), so a pin within 3 km of a border carries a flag on every option naming the neighbour and asking you to check the country (before, it always took the nearest reference point, which could be wrong near a border). Check the label "From location (…)" and override it if needed. The 31 built-in countries are the 27 EU member states plus the United Kingdom, Norway, Switzerland and Iceland.

**Analysis start.** All dates (phases, grid steps, plant availability) are counted in months from this month. It also sets the price base year: all money is in real terms of that year.

**Seed.** The synthetic profiles and the sampling of options use a seeded random-number generator. The same inputs and seed always give exactly the same results. Change the seed to see how much the results depend on the particular synthetic year.

::: {.callout .built}
**Built (23 October 2026, work package 1; OPEN-QUESTIONS 63–65).**

- **Map pin.** Section 1 opens with a map of Europe. Click or tap to place the pin; with the map focused, the arrow keys move it by 0.1° (with Shift by 1°), and + and − zoom. The map is **Natural Earth 1:50m country outlines** (public domain), bundled with the program (about 330 kB), so it works offline. It shows countries only, no roads or place names: type the coordinates for a precise site. OpenStreetMap roads were not bundled: Europe to roads level is several gigabytes and its licence (ODbL) asks for attribution and share-alike.
- **Country from the pin**: the built-in country whose outline contains the pin, named under the map and in the Country profile hint, and editable. This replaces the nearest-reference-point rule, which picked the wrong country near borders (Strasbourg came out as Luxembourg). A pin at sea or in a country without a built-in profile (for example Serbia) uses the nearest built-in country and is flagged on every option.
- **Currency shown** (in the Settings panel since 9 December 2026, chapter 30): by country (default), or euro, pound, Swiss franc, Norwegian, Swedish or Danish krone, or Icelandic króna. Every result and the PDF are converted at the fixed ECB reference rate of the release (22 October 2026). The engine and the inputs stay in euro.
- **Climate data**: ASHRAE design-station data is licensed and cannot be bundled, so the design day stays the hottest hour of the country profile, flagged on every option ("design temperatures from the synthetic profile"). Hourly weather from NOAA records or an uploaded EPW file moves to package 0, with the profile research.
:::

![MOCK-UP of the agreed project and location section: the map pin, country from the pin, currency, analysis start, the single site-area number and the nearest climate station flag.](img/m01-location.png)

# 15. Inputs: site {#ch15}

![Current version: section 2, Site.](img/s03-inputs-site.png)

| Field | Default | What it does |
|---|---|---|
| Site area | required (T1: 15 ha) | Gross site area |
| Aspect ratio | 1.5 : 1 | With the area, gives a rectangle, long side east–west |
| Boundary setback | 10 m | Strip around the edge where nothing is built |
| Height limit | 25 m | Flags blocks and stacks above it |
| Roads, parking, landscaping | 15 % | Share of the buildable area held back |
| Noise threshold at receptors (night) | 45 dB(A) | Flags the noise proxy at houses you add |
| Roof area for PV | empty (rule) | Roof covered by PV; empty = 50 % of the free roof after roof plant. Built 22 October 2026 |
| Ground area for PV | 0 ha | Ground covered by PV; above 0 adds the C10 choice "Roof + ground". Built 22 October 2026 |
| Off-site land for generation | 0 ha | Land for off-site wind or solar |
| Private-wire distance to off-site land | 2 km | Length of the cable to it |
| Soft exclusions usable by ground solar | on | Lets ground solar use soft exclusion zones |
| Ground conditions | "assumed suitable" | A note only |

**How the area is used.** The tool works out three areas:

::: formula
| buildable envelope = the site less the boundary setback
| net developable area = envelope × (1 − roads share)
| T1: 15 ha → 13.46 ha envelope → 11.44 ha net developable
:::

The net developable area is the land budget for every block of plant and the data halls. It decides whether the plant fits and (with the 20 ha threshold) whether wind is generated. Ground solar has its own input, the ground area for PV, below.

**Boundary and features.** The boundary polygon, setbacks per edge, exclusion zones (hard, such as easements and ecology; soft, such as flood zones), height zones, the grid point of connection (POC), the gas main, access points and noise receptors are edited on the Site tab, under "Site details" (chapter 28).

::: {.callout .agreed}
**Agreed, not built yet.** The site area stays a **single number** in the main flow. The site layout, the planning constraints (setback, height, roads share) and boundary import move out of the main flow, into the Site tab, which becomes a **Beta** feature: hidden by default, turned on in the general settings, labelled Beta, and kept out of the ranking and the PDF export.
:::

::: {.callout .open}
**Open.** With the Site tab hidden, the engine still needs a land budget for the wind default. Ground solar was settled on 22 October 2026 (OPEN-QUESTIONS 53): it has its own area input.
:::

# 16. Inputs: load and building {#ch16}

![The Load tab (18 December 2026) with the T1 example changed to 1,500 MW in 7 buildings: the number of buildings beside the IT load, "Edit the phases by hand" not ticked, the first building date and the gap, and the seven phases worked out from them, 214 MW each.](img/s34-load-buildings.png)

| Field | Default | What it does |
|---|---|---|
| IT load at full build | Not known: estimated from the area (T1: 100 MW entered) | Installed IT of the whole campus |
| Data centre buildings | blank = one building | One phase per building, each with the IT load divided by the number of buildings (up to 20) |
| First building ready | blank = the grid full-connection date | The date of the first building's phase |
| Months between buildings | 6 months | The gap from one building's phase to the next |
| Edit the phases by hand | not ticked | Ticked: the phasing table is typed by hand and used as entered |
| Phasing table | worked out from the three fields above; one phase at the grid full-connection date when they are blank | IT MW and energisation date of each phase |
| Ramp: share at energisation | 25 % (was 50 % until 22 October 2026) | Share of a phase's IT drawn when it opens |
| Ramp duration | 12 months | Time to reach 100 % |
| Average IT utilisation | 80 % | Average draw as a share of installed IT (energy only) |
| Workload type | Mixed cloud | Sets the daily load wave (chapter 5) |
| Annual PUE | 1.3 (judgement) | Facility ÷ IT energy over the year (work package 20, 2 November 2026; replaces the cooling approach) |
| Maximum PUE (design day) | 1.5 (judgement) | Sets the design load, backup and heat rejected (chapter 6) |
| White-space density | 1.5 kW/m² | IT per m² of data hall, for the IT estimate and the buildings |
| Water use (WUE) | blank: not reported | Litres per kWh of IT |
| Gross-up | 2.2 | Building gross floor area ÷ data hall whitespace |
| Storeys | 2 | Storeys of data hall |
| Load outside the PUE | 0 % of IT (was 2 % "non-IT ancillary load" until 2 November 2026) | Only loads the PUE does not already cover (OPEN-QUESTIONS 140, to confirm) |

**The number of buildings and the automatic phasing.** Beside the IT load, enter the number of data centre buildings. The phasing fills itself: one phase per building, each with an equal share of the IT load (1,500 MW in 7 buildings is 214.3 MW each), the first at "First building ready" and each next one "Months between buildings" later. The table under the fields shows the phases worked out. The launch study is ten buildings of 125 MW, the first 18 months after the start, then one every six months.

**Editing the phases by hand.** Tick **Edit the phases by hand** to type the table yourself: a row per phase with its IT MW and date (year and month), up to 20 rows. Ticking it starts the table from the automatic phases. While it is ticked, the number of buildings is the number of rows. Clear the tick to go back to the automatic phasing; your table is kept, and comes back if you tick the box again. A study saved before 18 December 2026 with its own phasing table (T1, for example) opens with the box ticked and its table as it was. The sum of the phases is shown against the IT load at full build; if they differ, the phasing table is what the engine uses month by month, while sizing uses the IT load at full build.

The run reads only the phasing table, as before: the same phases give the same results whether they were worked out from the number of buildings or typed by hand.

::: {.callout .built}
**Built 18 December 2026** (work package 45, item 5; owner, 15 December 2026, OPEN-QUESTIONS 316; Claude's readings in row 330; on `feature/app-look`, not merged). Until then the phasing table was always typed by hand, up to 10 rows.
:::

**Building massing.** The tool works out the data hall building from the IT load:

::: formula
| whitespace (m²) = IT load (kW) ÷ IT density (kW/m², by cooling)
| gross floor area = whitespace × gross-up
| footprint = gross floor area ÷ storeys
| height = storeys × 6 m + 4 m roof plant zone
| T1, DLC: 100,000 ÷ 4.0 = 25,000 m²; × 2.2 = 55,000 m²; ÷ 2 = 27,500 m²; 16 m high
:::

The footprint takes land on the site plan and gives the roof area for rooftop solar.

::: {.callout .built}
**Built (23 October 2026, work package 2; OPEN-QUESTIONS 26): estimating the IT load from the area.** Leave the IT load blank and the tool estimates it with the building massing rule above, run backwards:

::: formula
| IT load ≈ site area × site coverage × storeys ÷ gross-up × white-space density
| 15 ha at the default density: 150,000 m² × 35 % × 2 ÷ 2.2 × 1.5 kW/m² = 71.6 MW
:::

Site coverage 35 % (the walkthrough's figure), the storeys and the gross-up are judgements. When the cooling is an open choice the air density, the lowest, is used. One rule now serves both the estimate and the sizing, so the same site gives the same building. The walkthrough's benchmark of 5.5 kW per m² of floor (STACK Erskine Park: 450 MW "operational capacity" on 82,020 m², not known whether IT or facility load) would give about 290 MW on 15 ha; it stays a research item (chapter 50). If you enter phases but no IT load, the IT load is their sum. The estimate is flagged as assumed on every option, and you can enter the IT load at any time.
:::

![MOCK-UP of the agreed "enter what you know" pattern: grid capacity and IT load each "Known" or assumed, with the source and the per-option flags.](img/m02-knowledge-levels.png)

::: {.callout .built}
**Built 23 October 2026: load shape and flexibility.**

- **Load shape**: flat, daily fluctuation (default, with an optional swing), AI training (average, dip level, dip interval, dip length) or AI inference (average, night trough, peak hour, weekend level). The AI inputs appear when an AI profile is chosen, with the sub-hour caveat.
- **Demand flexibility** (generated when choice C16 includes On): maximum curtailable share of IT, maximum hours a year, trigger (price, carbon, or weather and grid stress as temperature), trigger level, duration per event, notice (recorded, not modelled), recovery period, cost of curtailment.
- **Battery response**: on by default; the economic battery runs the site in trigger hours before any curtailment. **Hold fixed** decides how the C12 battery "Sized to the trigger hours" is sized: *trigger threshold* (default: the battery is the flexible share of IT for the longest trigger event), *hours covered* (the trigger level is set so the events reach the target hours a year), or *battery size* (entered; the hours it covers are reported). The battery capex is in the ledger.
:::

![MOCK-UP of the agreed load shape and flexibility section. The AI training values and the trigger values shown are illustrative, not agreed defaults; the 10 % and 100 hours are the current defaults.](img/m03-load-flexibility.png)

# 17. Inputs: utilities and grid {#ch17}

![Current version: section 4, Utilities and grid.](img/s05-inputs-grid.png)

| Field | Default | What it does |
|---|---|---|
| Grid import now | Not known: 0 MW (T1: 20 MW) | Import capacity from the analysis start |
| Grid import at full connection | Not known: the campus's own peak demand, IT load × (maximum PUE + other load) (since 23 December 2026; before, IT load × 1.4) (T1: 120 MW) | Import capacity from the full-connection date |
| Full-connection date | Not known: start + 48 months (T1: 2029-07) | When the full capacity is available |
| Grid export capacity | 0 MW | Used only by C1 "Grid + export" |
| Grid price multiplier | × 1 | Scales the country's hourly wholesale prices (import and, since 24 October 2026, export) |
| Charge on each MWh from the grid (until 23 December 2026 "Network charges and levies on grid energy"; a table under it shows the parts and their sources) | country default | €/MWh added to every MWh taken from the grid and to PPA energy carried over it; leave blank for the country value (built 24 October 2026; before, an entered value was ignored) |
| Grid carbon multiplier | × 1 | Scales the country's hourly grid carbon |
| Gas available | Unknown | Yes, No or Unknown |
| Gas available from | 18 months after start | Gas supply date (unlimited from then) |
| Gas commodity price | country default | €/MWh of gas; the transport adder (€4) is added either way |
| PPA price (shown when a PPA is included; built 23 December 2026) | by country and type | €/MWh before the shaping cost. Blank = the tool's figure for the country, or what the same farm would earn at the tool's own prices when that is higher. An entered price is used as it is |
| Run on real day-ahead prices (built 29 December 2026; not merged) | off | Uses the country's real prices of 2025 in place of the modelled ones. Rebuilt from averages by month and hour and the price curve: the mean and the spread are real, the order of single hours is not |
| Flexible grid connection (built 29 December 2026; not merged) | off | An earlier connection that the operator may cut. Tick it only if the operator offers one. By default 24 months before the full connection, cut for 50 hours a year in the dearest hours |
| Hydrogen availability | No | Hydrogen plant runs only if Yes |
| District heating offtake nearby | No | Allows heat-reuse values of C15 (not costed) |
| Existing plant near the site (not in the list) | off | A plant beside the site that is not in the bundled list (built 24 October 2026; bought as well as leased since 31 October); see below |
| Existing gas plants near the site (from the bundled list) | on | Every gas plant of 50 MW or more within 10 km of the pin enters the analysis (built 31 October 2026); see below |

**Existing plant near the site** (built 24 October 2026, work package 12). Tick it when a power plant next to the site could be leased, as the Elecgás CCGT at Pego. Enter its name, type (combined-cycle gas turbine, open-cycle gas turbines or gas engines), the **units offered** and the **net output per unit** (both required: there is no default), the month it could be available (empty: from the analysis start), and the lease in € per kW a month (default €6, a judgement from the Pego study). Efficiency, minimum stable load and variable O&M follow the type unless you enter them (CCGT: 56 %, 45 % of a unit, €3/MWh, all judgement; the other two types use the gas turbine and gas engine records). A one-off cost for the connection from the plant to the campus can be added. The tool then offers the plant as bridging plant and as firm plant (chapters 34 and 35), with exactly the units offered, and pays the lease only from a month before the plant is first needed (chapter 39). The plant stands outside the campus: it has its own consent and gas supply, is not part of the campus's emissions permit and is not drawn on the plan. Ticked but without units or unit size, the plant is not used and the run says so. Since 31 October 2026 (work package 19) the same plant is also offered **bought**, and an optional **closure year** makes it stop then (bought: 10 years later) and offers its grid connection to the campus 12 months after it stops.

**Existing gas plants near the site** (built 31 October 2026, work package 19, OPEN-QUESTIONS 116–123). As more gas plants close, their power, their site and their grid connection become available to data centres. The tool carries a list of European gas plants, **powerplantmatching** from the PyPSA project (608 plants of 50 MW or more in the tool's countries, data licence CC BY 4.0, credited on screen and in the PDF), prepared at each release and shipped in every version, so the Windows program stays offline. Every plant of 50 MW or more within 10 km of the pin enters the analysis without being asked for: a table under the toggle lists each plant with its distance, output, units, first year, closure year and status, each value marked with where it came from (the list, a default, by type, or entered). Open "Correct …" under a plant to change any value, untick it to leave it out, or keep two merged entries apart. Any such change resets choices C2, C4 and C21 to their defaults, so every plant's values are offered again; the panel says so. A study saved before the plant list says, when reopened, which plants it now gains.

How the values are set:

- **Other data centres' own plants** (generators inside a campus, such as Echelon or Microsoft's Dublin data centre) are left out: an entry whose name points to a data centre is listed as "left out: probably a data centre's own plant" and can be ticked back in (OPEN-QUESTIONS 127).
- **Output and position** come from the list. Entries closer than 1 km, of the same type and within 25 % in size are taken as one plant listed twice and merged; the table says so.
- **Units**: the list gives the plant total only, so it is split into units of a typical size by type (CCGT 400 MW, open-cycle turbine 100 MW, steam unit 300 MW, gas engine 10 MW; judgement). An option uses the units it needs, up to the plant's, with no N+1 (the standby gensets cover a unit trip).
- **Closure**: the list's closure year when it has one; otherwise 40 years after the first year (judgement; gas plants often run 25 to 40 years). A plant whose closure date (from the list or entered) falls before the analysis start counts as closed: it offers its grid connection only. A plant whose 40-year default has already passed, with no date, counts as running with its closure unknown: its power is offered for the whole study, and its grid connection from 12 months after the start, with a flag that this date is a guess (OPEN-QUESTIONS 125, owner, 31 October 2026).
- **Efficiency**: the list's value only when it is plausible for the type (a CCGT between 45 and 63 %); otherwise the type's value.
- **Lease** €6 per kW a month; **purchase** €150 per kW plus €100 per kW **refurbishment**, which adds 10 years of life; a bought plant's **fixed O&M** €25 per kW a year; the **connection to the campus** is the straight-line distance times the cable rate. All of basis "judgement" and labelled "indicative — unverified", to replace with the owner's figures; each can be changed per plant, as can the 12-month transfer and the 10 years.
- **Grid connection takeover**: the plant's full output, capped at the campus's design load, from 12 months after the plant stops, at a quarter of the standard extra-high-voltage connection rate (about €30k per MW against €120k). All judgement. Whether a closing plant's connection can pass to a new user depends on the country's rules and the network operator, which are not researched yet, so every option that uses a takeover carries a major flag saying it is an assumption; by the owner's choice it does not change the deliverability score (OPEN-QUESTIONS 128).

Each plant then appears in the design choices (chapter 20): its power as bridging plant (C2) and as firm plant (C4), leased, bought for the units the campus uses (flagged: it assumes the owner sells only those) and bought whole (every unit paid for; spare units earn nothing, as market sales are not modelled; OPEN-QUESTIONS 124), and its grid connection in the new choice C21, two ways: **in place of part of the campus's new connection** (the new connection is reduced by the MW taken over, with its substation and charge to match, and the contracted capacity then caps the new connection only) and **as well as the new connection** (paid for in full; the contract caps the total) (OPEN-QUESTIONS 126). Plant labels carry the plant's output, because two list plants can share a name (Eem at Eemshaven). A bought plant keeps its own permit and is not added to the campus's combustion total, but carries a flag that one owner of neighbouring sites may be treated as one installation; it may be kept as the campus's backup, and the resilience check then counts its units against the required topology and fails from the month it stops. A leased plant is never counted as the campus's backup. At Eemshaven, for example, the list finds Eemscentrale (3,210 MW, closure 2030 in the list), Magnum (1,311 MW, 2013), a 1,410 MW entry from 1976 that may be an older listing of Eemscentrale (not checked), and a 131 MW steam unit: the engineer should leave out or correct any entry the owner does not recognise.

Two inputs exist in the engine but are not on screen in the current version: **grid steps** (intermediate capacities between "now" and "full", each from a date) and **water available** (m³ a day, for the water flag).

**What "Unknown" gas means.** Gas plant is generated and runs (from the gas date), but every gas-using option gets a minor flag ("Gas connection unconfirmed") and loses 10 deliverability points. With "No", no option buys or hires gas plant (since 23 December 2026; before, only gas CHP was left out). A nearby plant with its own gas supply stays. With "Yes", gas plant runs from the gas date with an information flag that the capacity and date are assumed.

**Multipliers.** The price and carbon multipliers scale the whole hourly profile, for example to test a high-price future. The tornado (chapter 27) uses ranges of 0.7 to 1.5 for price and 0.8 to 1.2 for carbon.

::: {.callout .agreed}
**Agreed, not built yet.**

- **Country values for "Not known" grid capacity and connection time.** Built 23 October 2026 with one default for every country: now 0 MW, full connection 1.4 MW per MW of IT (about the design load), 48 months after the start, each labelled indicative and flagged on every grid-connected option. Country values are still to be researched.
- **Gas price**: the latest published wholesale price with its date, from a free monthly source, overridable with a current quote.
:::

# 18. Inputs: requirements, priorities and weights {#ch18}

![Current version: section 5, Requirements and priorities (first part).](img/s06-inputs-requirements-a.png)

![Current version: section 5, the weights and presets.](img/s06-inputs-requirements-b.png)

| Field | Default | What it does |
|---|---|---|
| Backed critical load | 100 % | Share of IT plus essential mechanical that backup must carry |
| Backup topology | N+1 | Required redundancy; also fixes choice C6 |
| On-site autonomy | 48 h | Required hours of backup; also fixes choice C7 |
| Islanding required | No | If Yes, on-site firm plant must carry the critical load |
| Carbon target | none | Flags options above it (g/kWh, location-based) |
| Capex ceiling | none | Flags options above it |
| Land-take ceiling | none (the net developable area) | Flags options above it |
| Max annual run-hours, on-site combustion | none | Flags (or limits) firm plant above it |
| Weights | 35 / 25 / 25 / 15 | Cost, carbon, time-to-power, deliverability |

**Requirements are checks, targets are flags.** The resilience requirement decides the backup sizing and the resilience status. The carbon target, capex ceiling, land-take ceiling and run-hour limit only raise flags; none of them removes an option.

**Weights.** Drag the sliders or pick a preset (Balanced, Lowest cost, Lowest carbon, Speed to market, Lowest risk). The effective weight of each axis is its raw value divided by the sum of all four. If all four are zero, the tool uses 25 % each and warns. Changing weights re-scores instantly, without re-running the model.

::: {.callout .built}
**Built 23 December 2026** (work package 50; not merged). New inputs on this page, all optional:

| Field | Default | What it does |
|---|---|---|
| Value of a month of delay | blank | € per MW of IT. Blank: the delay weight decides, and the page shows the value the weights imply. Entered: each month of delay is added as this money to the cost that is scored, and the delay weight is shared between the other three in proportion. Typing in the value the weights imply therefore keeps the order they gave. The LCOE shown does not change, and no new run is needed |
| Order the standby sets before their permit is in hand | off | On: the permit runs beside the delivery, so building 1 can start sooner. Each such option carries a flag that the order is at risk |

**Dates** (built 29 December 2026; not merged). **Tenant's date** (blank): the date the tenant must have the first building; it takes the place of the 24 months, and each later building has the same margin after its own planned date. **Weight of months past the line**: 1 more, so they count twice. **Large transformers**: 30 months from the order; the full grid connection, and own plant of 100 MW or more, cannot work before them. Tick **already ordered** if they are.

**Hired generating sets: how large and for how long** is one folded group; its line shows the figures in force.

| Field | Default | What it does |
|---|---|---|
| Size of the hire: a condition above | 100 MW | A larger hire is a named condition and takes longer to deliver |
| Size of the hire: unlikely above | 300 MW | A larger hire is rated unlikely (tier C). The largest temporary plant found on one site in Europe is about 260 MW |
| Extra delivery time of a large hire | 2 months | For each further 100 MW above the condition size |
| Plant bought only to bridge: unlikely above (built 29 December 2026; not merged) | 600 MW | A larger fleet that leaves when the grid arrives is tier C. The owner's figure |
| Length of the hire: a condition above | 24 months | From here the points lost rise in a straight line |
| Length of the hire: full points lost at | 60 months | As many points as an "unlikely" finding costs; the line goes on rising |
| Length of the hire: unlikely above | 120 months | The option is tier C (before 23 December 2026, above 60 months) |
:::

::: {.callout .built}
**Built 23 October 2026 (work package 4).** New inputs: **resilience reserve battery** (minutes of UPS at full IT, default 5), **genset test running** (6 h a year per unit), **genset test load** (75 %), **backup gensets as primary power** (h a year, default 0), and **client-perceived risk of pooled backup** (minor or major).
:::

::: {.callout .agreed}
**Agreed, not built yet.** Autonomy from on-site fuel and generation, batteries, or a combination (the engineer chooses). Weights stay 35/25/25/15 (provisionally accepted); the impact of each weight change is described live; the repaint target after a weight change is relaxed from 100 ms.
:::

![MOCK-UP of the agreed resilience, backup and battery inputs.](img/m04-batteries-backup.png)

# 19. Inputs: economics and run settings {#ch19}

Since 23 October 2026 the economic inputs have their own section, **5 · Economics** (below); the collapsed **Run and dispatch settings** section keeps the settings that change how the run is done or reported.

| Field | Default | What it does |
|---|---|---|
| Grid capacity handling | Show unmet load | Or "Show exceedance" (chapter 9) |
| Run-hour limit handling | Flag only | Or "Respect limit": firm plant stops at the limit |
| Cost axis metric | LCOE | Or NPV of net cost |
| Carbon axis metric | Location-based | Or market-based, or 1 − hourly CFE |
| Rank requirement-compliant options first | off | Ranks failing options after the rest; scores unchanged |
| Include site-fit penalty in deliverability | off | −10 for "Fits with flags", −25 for "Does not fit" |
| Most dispatch years | 15 years | Upper limit on the years dispatched hour by hour before the last one repeats (chapter 37); a run flag says when an option needs more (built 24 October 2026; was 8 with no flag) |
| Rented plant hired before it is needed | 1 month | Rented bridging plant arrives and is paid for this many months before the first month of shortfall (chapter 35; built 24 October 2026) |
| Screen every combination below | 20,000 combinations | Up to this many valid combinations the run screens all of them; above it the run samples up to the generation cap; 0 always samples (built 6 November 2026, work package 23, OPEN-QUESTIONS 153). With more than 2,000 options, the best 2,000 keep their full detail; the others keep every figure the ranking and the filters use, and are rebuilt, figure for figure, when you open, compare or inspect one, or when the PDF needs it. The option lists on the Dispatch, Site and Sensitivity tabs offer the best 2,000 and the option shown (OPEN-QUESTIONS 154) |
| Generation cap | 2,000 options | Maximum options screened when the run samples (above the screen-all limit) |
| Sample above cap (in the Settings panel since 9 December 2026) | on | Samples down to the cap; off screens all |
| Equipment available at once (in the Settings panel since 28 December 2026) | none | A what-if. The kinds ticked have no delivery time, whatever the size of the order; building time and consents still count. The results, every option that uses them and the PDF say so |
| How options are sized (built 12 December 2026, work package 44; merged into `main` the same day) | Sizing search | After the menu is ranked, the search sizes the best technology mixes again and adds the sizes that rank higher (chapter 34, step 6). "Menu sizes only (the cross-check)" gives the menu alone |
| Search count limit (a setting to be tuned) | 2,000 sizes | The most sizes the search tries in a run (0 to 20,000); shown with the search on. A judgement, to be tuned |
| Wind default site threshold | 20 ha | Wind not generated on smaller sites |
| Layout raster cell / large-site cell / threshold | 2 m / 5 m / 50 ha | Resolution of the auto-layout |
| Site layout in the run (shown with the Site tab on) | Every option, unless the campus is large | A large campus (layout work above 20 million block²) is not laid out option by option unless the site-fit penalty or compliant-first ranking is on; only the leader is laid out after the ranking (21 December 2026). "Every option, always" forces the full layout |


**Rank requirement-compliant options first.** Off by default (flag, don't enforce). When on, options whose resilience is "Does not meet" or whose site fit is "Does not fit" are ranked after all the others. Their scores do not change. The setting is shown in the header.

**Sampling.** With sampling on, a run with more combinations than the cap screens all archetypes plus a seeded Latin hypercube sample of the rest (chapter 34). With sampling off, every combination is screened, which can take much longer. The header and the run summary always say which applies.

**Section 5 · Economics** (built 23 October 2026, work package 2):

| Field | Default | What it does |
|---|---|---|
| WACC (real) | 7 % | "The blended return the investors require, used as the discount rate" |
| Scoring evaluation period | 20 years | Length of the ledger that sets the cost axis and the ranking (OPEN-QUESTIONS 21) |
| Further periods shown | 10, 15 years | LCOE and NPV over these periods in each option's detail and the PDF; they do not rank |
| Contingency | 10 % | Added to every capex line |
| Carbon price (Scope 1) | country default | €/t CO₂e (EU ETS or UK ETS) |
| Electricity, gas and carbon escalation | 0 %, 0 %, 2 % a year real | Price change per year over the period |

::: {.callout .built}
**Built 23 December 2026** (work package 50; not merged). Also here:

- **Move the grid energy price with the gas and carbon prices** (off). On, a share of a gas-fired station's cost change reaches the grid price. Blank = by country, a judgement: 70 % in Great Britain, Ireland and Italy, 45 % in Germany, 30 % in Spain and Portugal, 20 % in France.
- **Large orders of standby sets and engines.** Three rows give the price by the size of the order: 100 MW (100 %), 300 MW (97 %) and 800 MW (94 %), with straight lines between. A judgement: change it when you have offers. Since 28 December 2026 the delivery time goes by the number of units instead (Equipment page; chapter on the programme).
:::

The currency is the euro; revenue options (export, battery grid services, heat reuse) stay off unless opened in the choices. When the results are shown in the site's currency (pounds for a UK site), every result screen converts: the options table's LCOE, the tornado's axis and the capex filter, which takes and shows its ceiling in that currency. Flag texts are written in euro; each euro amount in them is shown with the converted figure first and the euro figure in brackets, for example "£12.4 m (€14.8 m)". Tariffs quoted from a published price list ("8.77 €/kVA a year") stay as published (work package 41, known issues 45 to 47). Capex range (−30 %/+50 %) and salvage value (50 %) have no field.

::: {.callout .agreed}
**Agreed, not built yet: the rest of the economics section.**

- **Carbon price**: the latest EU ETS market price with its date (for example €82.40/t on 5 October 2026).
- **Gas price**: the latest published wholesale price with its date (for example the TTF front month, €75.75/MWh on 5 October 2026), from a free monthly source; overridable.
- **Escalation**: a published forecast per commodity, overridable.
- **Currency** per site, from a fixed list (package 1).
:::

![MOCK-UP of the agreed economics section, including contracted grid capacity per option. Prices shown are the published values found on the dates given.](img/m05-economics.png)

::: {.callout .built}
**Answered 23 October 2026** (OPEN-QUESTIONS 19 and 20, Claude's recommendations accepted in advance by the owner): contracted capacity is a rule per grid strategy set before the run (blank = the full offer); islanded options contract 0 MW and do not pay the connection charge.
:::

# 20. Inputs: the design choices C1–C22 {#ch20}

![Current version: part of section 6, Choices. Filled values are included; outlined values are not generated.](img/s07-inputs-choices.png)

Each choice has a list of values. A choice is **open** (every included value is combined with the other choices) or **locked** (only its first included value is used). Click a value to include or exclude it; use "Open · lock to first value" or "Locked · open it" to switch. The badge on the section shows the projected number of combinations after the compatibility rules, the cap and whether sampling is on.

The table lists every choice, its values, and the values included by default (marked **bold**). "Locked" means only that value is used unless you open the choice.

| Choice | Values (default in bold) |
|---|---|
| C1 Grid strategy | **Wait for grid**, **Bridge until grid**, **Islanded**, Grid + export |
| C2 Bridging supply | **Medium-speed gas engines** (the earlier "Gas recips"), **High-speed gas engines**, Aeroderivative gas turbines, **Fuel cells**, HVO-diesel prime, BESS + solar only, **Rented gas generation**, **Rented HVO generation**, and **each nearby existing plant, leased and bought** (work package 19); the classes of work package 36 (9 December 2026), each one tick in the technology list |
| C3 Bridging plant after grid arrives | **Remove**, **Retain as backup**, **Retain as prime**, **Retain for grid services**, **Keep shortfall share as prime, rest as backup** (built 23 October 2026; only with generating plant and a permanent shortfall) |
| C4 Primary firm on-site generation | **None**, **Gas CHP-trigen**, Medium-speed gas engines, High-speed gas engines, Aeroderivative gas turbines, Combined-cycle gas turbines (only when ticked), **Fuel cells**, SMR, Hydrogen, and **each nearby existing plant, leased and bought** (work package 19) |
| C4s Firm generation sizing | **Average load (baseload)**, **Permanent shortfall (top-up)**; the top-up only when the design load leaves a permanent shortfall, or islanded (built 23 October 2026) |
| C5 Backup power technology | **Diesel gensets**, **HVO gensets**, Gas gensets, BESS-augmented UPS + reduced gensets, **Retained bridging plant**, None |
| C5a Backup arrangement | **Per building**, **Pooled across the campus** (built 23 October 2026; not applicable with no backup or retained-plant backup) |
| C6 Backup topology | locked to the required topology (**N+1**); N, 2N, catcher available |
| C7 Autonomy / fuel storage | locked to the required autonomy (**48 h**); 12, 24, 72 h |
| C8 Cooling approach | **Removed 2 November 2026** (work package 20): the PUE is entered in section 3 (chapter 6) |
| C9 Heat rejection location | **Roof**, **Ground**, **Split** |
| C10 On-site solar | **None**, **Roof only**; **Roof + ground** when the ground area for PV is above 0 |
| C11 On-site wind | **None** on sites ≤ 20 ha; otherwise **None**, **Fit as many as separations allow**, **Off-site land** |
| C12 BESS size | **None**, 1 h at 25 %, 1 h at 50 %, **2 h at 25 %**, 2 h at 50 %, 4 h at 25 %, **4 h at 50 %**, **Sized to the permanent shortfall** (built 23 October 2026; only with a grid, a permanent shortfall and the peak-shave role) |
| C12r BESS role | locked to **Peak-shave**; Shifting, Bridging support, Grid services available |
| C13 Offsite PPA | **None**, Annual-matched solar, Annual-matched wind, **Hybrid**, Baseload-shaped, 24/7-matched |
| C14 PPA coverage | **50 %**, **80 %**, **100 %** |
| C15 Heat reuse | locked to **None** unless district heating is nearby |
| C16 Demand flexibility | locked to **Off** |
| C17 Substation type | **AIS**; GIS available |
| C18 Genset arrangement | **Single-deck**; double-deck and in-building available |
| C19 Phasing of energy plant | locked to **Build per phase**; build all at phase 1 available |
| C20 Fuel decarbonisation pathway | locked to **None**; biomethane, HVO switch available |
| C22 Backup after a bought existing plant stops | **Flag only**, **New standby gensets from then**; only with C5 "Retained" and a bought existing plant that stops within the period (OPEN-QUESTIONS 129, built 2 November 2026) |
| C21 Grid connection taken over from a closing plant | **None**, and **each nearby plant's connection** that comes free within the study (work package 19, built 31 October 2026) |

::: {.callout .built}
**Built 23 December 2026** (work package 50; not merged). C2 has three new values: **Rented gas sets, then own high-speed engines**, **Rented gas sets, then own medium-speed engines** and **Rented gas sets up to the hire limit**. They are offered when their technologies are ticked. The built-in options (chapter 34) now follow the technology ticks too.
:::

**Which choices do something in the current engine.** Most choices change sizing, dispatch, costs or the layout. A few are recorded but have little or no effect yet:

- **C15 Heat reuse**: values are generated only with district heating nearby, and heat reuse is not costed.
- **C20 Fuel decarbonisation pathway**: has no effect on any calculation.
- **C3 "Retain for grid services"** behaves like "Retain as backup", and **C12r "Grid services"** like "Shifting": no grid-services income is modelled.
- **C17** (substation type) and **C18** (genset arrangement) change footprints and, for C17, the substation cost; C18 changes only the footprint.

**Not applicable values.** Some choices only matter when others take certain values: C2 and C3 only with bridging; C4s only with a firm plant; C5a only with gensets; C14 only with a PPA; the BESS role only with a BESS; C6, C7 and C18 only with gensets. Otherwise they are set to "n/a" rather than multiplying the options (chapter 34).

::: {.callout .agreed}
**Built 2 November 2026:** the cooling approach is gone; the engineer enters the annual and maximum PUE (chapter 6). **Agreed, not built yet:** the flexibility and battery choices are replaced by the parameters described in chapters 16 and 18.
:::

## Section 8: equipment figures (built 9 December 2026)

Section 8, **Equipment**, is closed at first; its line says how many figures you have changed. Inside, each of the 15 equipment classes (two speeds of gas engine, two kinds of gas turbine, gas CHP, fuel cells, HVO-diesel prime, rented gas and HVO sets, three kinds of standby genset, batteries, SMR and hydrogen) is a closed fold. Opened, it lists every figure of the class: capital cost, operating costs, efficiency, minimum stable load, unit size, life, footprint, stack height, NOx without clean-up, procurement and construction months, and for rented plant the hire price. Each row shows your value (empty = the default), the default, its unit and its source, with the usual ring for a default not yet verified.

Type a figure and press Enter (or leave the field) to use it. The row is marked "your value", the section line counts it, the next run uses it, and every option that uses the class carries an information flag naming your figure and the default it replaced. "Use the defaults for …" under the class removes your figures for that class. Your figures are saved with the study.

A study saved before 9 December 2026 opens with the three new classes (high-speed gas engines, combined-cycle turbines, rented HVO) unticked, so it searches the classes it was saved with, and a notice says the figures are today's.


# 21. Running: progress, run summary and run flags {#ch21}

## Run progress

The **Run progress** panel lists the stages of the run (chapter 31; 14 since 12 December 2026, the last being "Sizing search"), each with a bar, its cache counts and any warnings. Below it, the **event log** shows the last 200 events; **Download run log** saves the full log as JSON or CSV (in the Windows program, through a save dialog). The log is the audit trail of the run: every stage's start and end, progress every 250 items, every warning, the input hash and the leader.

## Run summary

![Current version: the run summary for the T1 run: generation counts, sampling and the compatibility rules with the number of combinations each removed.](img/s09-run-summary.png)

- **Generation**: the open-choice product, the count after the n/a collapse, the valid count after the compatibility rules, the archetypes, the total, and how many were screened. When sampling applies, the summary says so, with a **Screen all** link (switches sampling off) and a reminder that locking a choice narrows the space.
- **Compatibility rules**: each rule, what it removes, and how many combinations it removed.
- **Scoring set**: every screened option. View filters never change any score or rank.
- **Grid shortfall against the design load** (built 23 October 2026; OPEN-QUESTIONS 38): the design load (the full contracted IT at the design-day PUE plus ancillary load), the **temporary** shortfall against the offered grid before the full connection date and the **permanent** shortfall from it on (peak MW, its month, and how many months), and the IT load the full grid connection supports on its own. In T1 (120 MW grid from 2029-07) air cooling needs 137 MW, so 16.7 MW stays short from 2031-12 and the full grid supports 87.8 MW of IT; DLC needs 113 MW, has only a temporary shortfall (peak 6.5 MW in 2029-06) and the grid supports 106 MW of IT. On-site generation must close both shortfalls for an option to be adequate.
- **IT load the grid supports, by grid period** and **grid-matched phasing** (built 23 October 2026; OPEN-QUESTIONS 38, step 3): for each period of constant grid capacity, the IT it carries at the maximum PUE plus any load outside the PUE load; and a reference phasing in which each building is energised no earlier than planned and only once the grid alone carries the cumulative IT. The reference is not an option and is not ranked: it shows what the campus could do with no on-site generation. In T1 the 20 MW grid before July 2029 carries 14.6 MW of IT with air cooling, so building 1 would wait 12 months for the 120 MW connection; with air cooling building 4 never fits the grid, with DLC it does.

## Values not generated

![Current version: the "values not generated" list. Each choice with values left out says why (default subset, locked, wind default) and offers an Include link.](img/s10-values-not-generated.png)

This list matters: it tells you which strategies the run did **not** look at. If a strategy you care about is missing, select **Include** next to it and the run repeats with it. For C17 and C18 the note also says how many options do not fit the site, because GIS substations and double-deck gensets save space.

::: {.callout .built}
**Built 23 December 2026** (work package 50; not merged). The list also names the built-in options that were left out, each with the reason: a technology it uses is not ticked, or gas is not available. These lines have no **Include** link: tick the technology, or change "Gas available", and run again.
:::

## Dispatch summary

![Current version: the dispatch part of the run summary: the model, how grid capacity and run-hour limits are handled, the merit order and the profile source.](img/s11-run-summary-dispatch.png)

## Run flags

![Current version: run-level flags for the T1 run.](img/s12-run-flags.png)

Run flags apply to the whole run rather than to one option: how many combinations the rules removed; what the sizing search did (the sizes tried, the mixes searched, the options added, the count limit and the weights the sizes were found under; since 12 December 2026); how many choices have values not generated; that sampling is active; that wind was not generated on a small site; that the IT utilisation assumption applies to energy but not sizing; and, when the workload is AI training, that transient loads are not modelled.
