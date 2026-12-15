> Perplexity's reply, copied word for word on 2026-12-15. Not checked by Claude against the documents. Summary: `../site-layout-plant-2026-12.md`.

# Topic 15: how real campuses arrange the energy plant

**Every campus I could check puts its generation in a separate energy centre or yard, not spread among the data halls. I did not find a measured distance from any energy plant to a dwelling, substation or gas entry.** Most of the planning drawings were not opened, so plant areas and layout distances are missing. Dates accessed: 15 December 2026.

## Campuses found

| Campus | IT and plant | Units | Stacks | Source |
|---|---|---|---|---|
| Equinix DB5 (EPA P1168-01) | Three data centre buildings; IT MW not read. Nine units of 18.64 MWth each = 167.8 MWth (derived: 9 × 18.64). Primary supply for the first two years | 9 dual-fuel open-cycle turbines | 9 separate stacks, 15 m high (cut from 18 m), diameter 2.5 m (up from 2.2 m); emission points are in the services yard | EPA Inspector's Report ; licence ; noise report  [epawebapp.epa](https://epawebapp.epa.ie/licences/lic_eDMS/090151b280819642.pdf) |
| Crag Digital, Clondalkin (P1113) | One energy centre plus four ICT buildings. Revised from 12 gas engines of 21.3 MWth to 10 gas turbines of 42–46 MWth; up to 7 run for 120 MWe | 10 turbines | 8 stacks of 33 m and 2 of 15 m (before: 4 stacks of 33 m for 12 engines, so 3 engines per stack, derived); black start set 8.4 MWth with a 14 m stack | EPA non-technical summary  [leap.epa](https://leap.epa.ie/docs/f1672e02-4390-4781-98e5-d7b2da312aec.pdf) |
| Echelon DUB20, Arklow | 90 MW IT in phase 1, 200 MW eventually; 112.5 MW from the grid. A gas energy centre permitted: GEM lists units of 99.6 and 149.4 MW (249 MW, derived). A 30-engine licence (P1202, 580.65 MWth) was withdrawn. 60 diesel backup sets of 7.6 MWth (456 MWth, derived) | Gas energy centre and 60 backup generators | Not read | StackPath summary  [stackpath](https://stackpath.ie/data-centres/echelon-arklow); GEM  [gem](https://www.gem.wiki/Echelon_DUB20_power_station); DCD  [datacenterdynamics](https://www.datacenterdynamics.com/en/news/irelands-echelon-breaks-ground-at-200mw-county-wicklow-data-center-campus-outside-dublin/) |
| Art Data Centres, Ennis | About 200 MW demand: about 80 MW from the grid at 110 kV and about 120 MW from an on-site gas energy centre (about 6.7 MWe per engine, derived: 120 ÷ 18). Six buildings | 18 lean-burn gas engines, plus 66 standby diesel sets (11 per building) | 18 flues about 25 m high | Inspector's Report ACP 314474 pages 6 and 57, as quoted by StackPath  [stackpath](https://stackpath.ie/data-centres/art-data-centres-ennis) |
| Vantage DUB1 | 52 MW IT (two phases); on-site plant 100 MVA, mainly HVO and gas from Gas Networks Ireland | 24 Aggreko gensets in two compounds of 12, at the south-east corner of the site; each container 106 dB(A) sound power | Not read | DCD  [datacenterdynamics](https://www.datacenterdynamics.com/en/news/vantage-plans-1bn-dublin-data-center-campus-in-ireland-with-on-site-power-generation/); noise assessment  |
| Vantage DUB11 | 107.5 MWe from 11 gas engines of 21.4 MWth (9.78 MWe each); backup 33 × 6.2 MWth plus 2 × 3 MWth; temporary farm of 24 × 2.6 MWth | 11 gas engines | Not read | EPA operations report  [epawebapp.epa](https://epawebapp.epa.ie/licences/lic_eDMS/090151b280927627.pdf) |
| Winthrop Technologies, Dublin | 60 MW continuous (59.4 MW per GEM, about 2.7 MW per engine, derived: 59.4 ÷ 22); IT MW not read | 22 containerised Jenbacher Type 6 engines | Not read | DCD  [datacenterdynamics](https://www.datacenterdynamics.com/en/product-news/innio-groups-jenbacher-engines-power-a-60-mw-hyperscale-data-center-in-support-of-irelands-transition-to-net-zero/); GEM  [gem](https://www.gem.wiki/Winthrop_Dublin_power_station) |

Not searched: Pure DC, KMW and Green Mountain (Mainz), Microsoft Sweden, EngineNode, EdgeConneX, Microsoft Grange Castle, Crusoe, xAI. For Echelon, the DCD article calls the plant 293 MW, which does not match the GEM units, so the figure is uncertain.

Distances to the substation, gas entry and nearest dwellings, plant area or compound size, and drawing pages: Not read for every project. Searching these needs the planning drawings, which I did not open.

## Repeating arrangements

| Pattern | Projects showing it |
|---|---|
| One central energy centre or yard separate from the data halls | 5 of the 5 where location is stated: Equinix, Crag, Echelon, Ennis, Vantage DUB1 |
| Standby diesel sets kept per building, gas plant central | 1 (Ennis, 11 sets per building) |
| Individual stack per unit | 1 (Equinix, 9 stacks) |
| Several units sharing a stack | 1 (Crag, 3 engines per stack in the earlier design) |
| Stack height 15 m (turbines or backup) to 25–33 m (engine and turbine plants) | Equinix 15 m, Ennis 25 m, Crag 33 m |
| Gensets in compounds of 12 | 1 (Vantage DUB1) |

These counts come from a small sample of seven campuses, so they are only indicative.

## Searches made

"Equinix DB5 SGT-A05 nine turbines EPA P1168 stack height"; "Echelon Arklow DUB20 gas engines MWe stack height"; "Art Data Centres Ennis gas plant; Vantage DUB1 Aggreko; Winthrop Jenbacher Dublin". I opened none of the documents beyond the search text.

## Spreadsheet rows

| part | plant_type | item | unit | default | low | high | label | source_name | source_type | url | published | accessed | country | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | on-site generation | Equinix DB5 turbines | count | 9 | | | sourced | EPA Inspector's Report P1168-01 | regulator | [https://epawebapp.epa.ie/licences/lic_eDMS/090151b280842cda.pdf](https://epawebapp.epa.ie/licences/lic_eDMS/090151b280842cda.pdf) | | 2026-12-15 | IE | 18.64 MWth each; 167.8 MWth total (derived) |
| 1 | on-site generation | Equinix DB5 stack height | m | 15 | | | sourced | EPA noise report | regulator | [https://epawebapp.epa.ie/licences/lic_eDMS/090151b280819642.pdf](https://epawebapp.epa.ie/licences/lic_eDMS/090151b280819642.pdf) | | 2026-12-15 | IE | Diameter 2.5 m; services yard |
| 1 | on-site generation | Crag Digital stacks, revised | count | 10 | | | sourced | Crag Digital NTS | regulator | [https://leap.epa.ie/docs/f1672e02-4390-4781-98e5-d7b2da312aec.pdf](https://leap.epa.ie/docs/f1672e02-4390-4781-98e5-d7b2da312aec.pdf) | | 2026-12-15 | IE | 8 × 33 m and 2 × 15 m; 120 MWe |
| 1 | on-site generation | Ennis gas engines | count | 18 | | | sourced | Inspector's Report ACP 314474, p. 6, via StackPath | planning document | [https://stackpath.ie/data-centres/art-data-centres-ennis](https://stackpath.ie/data-centres/art-data-centres-ennis) | | 2026-12-15 | IE | Flues about 25 m; about 120 MW; secondary source |
| 1 | on-site generation | Vantage DUB1 gensets | count | 24 | | | sourced | Vantage DUB1 noise assessment | regulator | [https://epawebapp.epa.ie/licences/lic_eDMS/090151b2808ec308.pdf](https://epawebapp.epa.ie/licences/lic_eDMS/090151b2808ec308.pdf) | | 2026-12-15 | IE | 2 compounds of 12; 106 dB(A) each |
| 1 | on-site generation | Vantage DUB11 gas engines | MWe | 9.78 | | | sourced | EPA operations report | regulator | [https://epawebapp.epa.ie/licences/lic_eDMS/090151b280927627.pdf](https://epawebapp.epa.ie/licences/lic_eDMS/090151b280927627.pdf) | | 2026-12-15 | IE | 11 engines, 107.5 MWe |
| 1 | on-site generation | Winthrop Dublin engines | count | 22 | | | sourced | DCD, INNIO | press | [https://www.datacenterdynamics.com/en/product-news/innio-groups-jenbacher-engines-power-a-60mw-hyperscale-data-center-in-support-of-irelands-transition-to-net-zero/](https://www.datacenterdynamics.com/en/product-news/innio-groups-jenbacher-engines-power-a-60mw-hyperscale-data-center-in-support-of-irelands-transition-to-net-zero/) | 2024-11-21 | 2026-12-15 | IE | 60 MW |
| 1 | on-site generation | Echelon DUB20 diesel backup | MWth | 456 | | | derived | StackPath, EPA P1240-01 | planning document | [https://stackpath.ie/data-centres/echelon-arklow](https://stackpath.ie/data-centres/echelon-arklow) | | 2026-12-15 | IE | 60 × 7.6 MWth |
| 1 | on-site generation | Plant area, distances to dwellings, substation, gas entry; Pure DC, Mainz, Sweden, EngineNode, EdgeConneX, Microsoft, Crusoe, xAI | | | | | Not searched | | | | | 2026-12-15 | | |
