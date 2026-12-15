> Perplexity's reply, copied word for word on 2026-12-15. Not checked by Claude against the documents. Summary: `../site-layout-plant-2026-12.md`.
>
> **Corrected later:** the advice to raise the substation to 4.5 ha is withdrawn (Topic 10). "No published value found" here often means "not searched".

# Energy-plant dimensions and spacing for the campus tool: full report

**This is the most I could source in two passes, and it is not complete.** I found sourced unit sizes for most plant types and sourced rules for batteries, oil bunds and UK building separation. I also found substation compound areas. I did not find any measured whole-yard layout, so there is no sourced figure for m² per MW including roads and clearances. Where I found nothing, I say "No published value found" and name the search. All sources were accessed on 15 December 2026.

## Part 1. Plant types

### 1. High-speed gas gensets

| Item | Value | Label | Source |
|---|---|---|---|
| Jenbacher J620 genset (3.3 MW) | 9,500 × 2,200 × 3,000 mm | sourced | Jenbacher J620 page, 21 Oct 2026  |
| Jenbacher J624 genset | 12,800 × 2,500 × 3,100 mm | sourced | Jenbacher Type 6 sheet  |
| Jenbacher container package J612–J624 | 12,000–20,500 × 3,000–6,000 × 3,800–15,000 mm | sourced |  |
| J620 container, Dublin DUB15 | 17,500 × 4,000 × 7,700 mm, 94 t | sourced | Irish EPA file, September 2021  |
| Cat G3520, 1.75–2.5 MW | 8,534 × 2,386 × 3,230 mm | sourced | Cat product page, 11 Dec 2026  [cat](https://www.cat.com/en_US/products/new/power-systems/electric-power/gas-generator-sets/15970443.html) |
| Cat G3520 Fast Response, 3.12 MW | 6,597 × 2,188 × 2,509 mm | sourced | Cat product page  [nfpa](https://www.nfpa.org/api/files?path=/files/AboutTheCodes/855/TIA_855_23_1.pdf) |
| J620 container footprint per MWe | 17.5 × 4.0 = 70 m²; 70 ÷ 3.3 ≈ 21 m²/MWe | derived |  |

The Jenbacher container comes in a 2-container or 3-container layout. The 3-container layout puts a ventilation module on top. The J620 container is about 7.5 m high without roof equipment . Radiators, stacks, silencers, transformers and gas trains sit outside this footprint. The Jenbacher sheets list roof-mounted equipment as extra. No published value found for the yard per unit. I searched manufacturer sheets only. I did not find the Pure, Winthrop or Yondr drawings in readable form.

I did not search for mtu 20V4000 or for 1.5 MW rental modules. No published value found.

### 2. Medium-speed gas engines

| Item | Value | Label | Source |
|---|---|---|---|
| Wärtsilä 34SG pitch in the engine hall | 5,400 mm centre to centre | sourced | W34SG product guide, Scribd copy  |
| Grouping | Sets in threes, each group sharing header pipes in the auxiliary modules | sourced |  |

I did not find the hall size per engine, the 50SG data or the J920 data. No published value found.

### 3. Gas turbines

| Item | Value | Label | Source |
|---|---|---|---|
| LM2500XPRESS generator (35 MWe, ESB North Wall) | 27.7 × 10.75 × 11 m | sourced | Irish EPA licence file  |
| Control house | 6.76 × 2.62 × 3.39 m | sourced |  |
| Gas compressor (3 for 6 units) | 16.1 × 2.43 × 3.14 m | sourced |  |
| Generator footprint per MWe | 27.7 × 10.75 = 297.8 m²; ÷ 35 ≈ 8.5 m²/MWe | derived |  |

I found nothing on the air inlet, stack or step-up transformer sizes, or on SGT-800, Titan or TM2500. No published value found.

### 4. Standby diesel or HVO sets

| Item | Value | Label | Source |
|---|---|---|---|
| Cat C175-16 3 MW data centre module | One 40 ft high-cube container, 12 m long × 2.438 m wide × 2.896 m high, with a separate upper container | sourced | Cat C175 module manual  [cat](https://www.cat.com/en_US/products/new/power-systems/electric-power/gas-generator-sets/130060.html) |
| Footprint of that container per MW | 12 × 2.438 = 29.3 m²; ÷ 3 ≈ 9.8 m²/MW | derived |  [cat](https://www.cat.com/en_US/products/new/power-systems/electric-power/gas-generator-sets/130060.html) |

No published value found for a 2.4–3.3 MWe enclosure drawing with clearances or a double-stacked layout. The November figure of 105 m² per set stays as judgement.

### 5. Batteries

| Item | Value | Label | Source |
|---|---|---|---|
| Tesla Megapack 2 XL | 8,800 × 1,650 × 2,785 mm, up to 38,100 kg | sourced | Tesla system specification  |
| Back-to-back gap | 460 mm recommended; 230 mm with Tesla review | sourced |  |
| Anchor spacing between units | 140 mm centre to centre in the anchor table | sourced | Tesla design manual  |
| Footprint | 8.8 × 1.65 = 14.5 m² | derived |  |

Tesla advises leaving enough room between back-to-back units to reach the rear anchors . I did not find the Sungrow or Huawei data, the inverter and transformer skid sizes, or the number of containers per skid. No published value found. A Spanish project file for a 66 kV battery plant in Inca (Mallorca) uses the Megapack 2 XL and may hold a layout drawing. I did not read it .

### 6. Fuel cells

| Item | Value | Label | Source |
|---|---|---|---|
| Bloom Energy Server 325 kW | 9.0 × 1.3 × 2.5 m with skid (29 ft 5 in × 4 ft 4 in × 8 ft 2 in), 13 t | sourced | Bloom brochure 2025  [manuals](https://manuals.plus/m/a2fdf8b45fd9f9164fd10afccf1cf713dd3765222870c3c0355eaa20a7cddeab) |
| Layouts | Linear, or back to back | sourced |  [manuals](https://manuals.plus/m/a2fdf8b45fd9f9164fd10afccf1cf713dd3765222870c3c0355eaa20a7cddeab) |
| Older Bloom models | 14 ft 4 in × 8 ft 8 in × 6 ft 9 in, or 28 ft 8 in × 4 ft 4 in × 7 ft 2 in | sourced | Connecticut Siting Council filing  [consult.environment-agency.gov](https://consult.environment-agency.gov.uk/psc/sl0-9jq-amazon-data-services-uk-limited-epr-a001/supporting_documents/application-bespoke-a001-2324033-bat-v3-10062026pdf) |
| Footprint per MW | 9.0 × 1.3 = 11.7 m²; ÷ 0.325 = 36 m²/MW, unit only | derived |  [manuals](https://manuals.plus/m/a2fdf8b45fd9f9164fd10afccf1cf713dd3765222870c3c0355eaa20a7cddeab) |

The tool's 120 m²/MW is about three times the bare unit footprint. That is plausible once aisles are included, but I found no layout to confirm it. I did not find the spacing between rows.

### 7. Bulk fuel storage

| Item | Value | Label | Source |
|---|---|---|---|
| Bund capacity | At least 110% of the tank's content | sourced | GOV.UK oil storage rules for businesses  [bloomenergy](https://www.bloomenergy.com/wp-content/uploads/bloom-energy-server-brochure-2025.pdf) |
| Tank to bund wall and floor | Recommended 750 mm to the wall and 600 mm to the base | sourced | UK Environment Agency guidance  [portal.ct](https://portal.ct.gov/-/media/CSC/3_Petitions-medialibrary/Petitions_MediaLibrary/MediaPetitionNos1501-1600/PE1540/PetitionerSubmissions/PetitionFiling/PE1540-ReNew-Exhibit-B---Equipment-Specification-Sheets.pdf) |
| Placement | Away from driveways and tanker turning circles | sourced | GOV.UK  [bloomenergy](https://www.bloomenergy.com/wp-content/uploads/bloom-energy-server-brochure-2025.pdf) |
| Distance to a borehole or surface water (Wales) | 50 m from a borehole, 10 m from surface water, where practicable | sourced | Welsh Government  [gov](https://www.gov.uk/guidance/storing-oil-at-a-home-or-business) |

The UK sources are England and Wales rules. Scotland uses the same 110% rule. For Ireland, the Netherlands (PGS 30) and Germany (AwSV), No published value found. I did not search for them. I also did not search for NFPA 30 tank-to-building distances. [assets.publishing.service.gov](https://assets.publishing.service.gov.uk/media/5a789bf2ed915d07d35b1066/pb5765-oil-storage-011101.pdf)

### 8. Gas reception

No published value found. I did not search IGEM or ATEX sources in this pass.

### 9. Grid substation

| Item | Value | Label | Source |
|---|---|---|---|
| Five Estuaries 132 kV, AIS | 280 × 210 m = 58,800 m² (5.88 ha) | sourced | Planning Inspectorate design principles  [gov](https://www.gov.wales/sites/default/files/publications/2019-06/oil-storage-regulations.pdf) |
| Same site, GIS | 250 × 180 m = 45,000 m² | sourced |  [gov](https://www.gov.wales/sites/default/files/publications/2019-06/oil-storage-regulations.pdf) |
| Iver 400/132 kV, six super grid transformers | 45,600 m² (4.5 ha) fenced | sourced | Buckinghamshire committee report  [consult.environment-agency.gov](https://consult.environment-agency.gov.uk/psc/bs11-0yu-avonmouth-data-centre-limited/supporting_documents/contents-pagepdf) |
| Laois–Kilkenny 400 kV, two transformers | 46,864.5 m² (235.5 × 199 m) | sourced | Eirgrid document  [sepa.org](https://www.sepa.org.uk/media/02zbwpzt/wat-g-060_gbr_26_27_28_oil_storage.docx) |
| Wishaw 132 kV (Scotland), whole site | 25,519 m² (2.55 ha) | sourced | SP Energy Networks site plan  [consult.environment-agency.gov](https://consult.environment-agency.gov.uk/psc/nw2-7ba-pdcg-group-services-limited-v002/supporting_documents/Application%20Variation%20Environmental%20Risk%20Assessment%20V002%20%20190923.pdf) |
| AIS against GIS | Another applicant says there is no material difference in land needed | sourced | Vattenfall submission  [infrastructure.planninginspectorate.gov](https://infrastructure.planninginspectorate.gov.uk/wp-content/ipc/uploads/projects/EN010115/EN010115-000402-9.4%20Onshore%20Substation%20Design%20Principles%20Document.pdf) |

These are grid-operator and offshore-wind substations, not data centre connections. I found no area against MVA for a 2-transformer data centre substation. The November values of 0.9 ha (GIS) and 2.5 ha (AIS) are much smaller than the figures above. Treat the larger figures as a cautious upper bound (assumption taken). I did not read the Wishaw drawing's details, so I do not know its transformer count. I did not find the transformer fire-wall or gap rules (IEC 61936-1, FM 5-4).

### 10. Ground-level heat rejection

Evapco publishes recommended clearances for dry coolers in its layout manual (Table 1, distances D₁–D₈), but I did not read the values. Parker's dry cooler manual says minimum distances must be followed, especially for several units in windy areas. No published value found for the numbers. [epawebapp.epa](https://epawebapp.epa.ie/licences/lic_eDMS/090151b2808412d9.pdf)

## Part 2. Spacing and fire separation

| Rule | Value | Country | Source |
|---|---|---|---|
| Battery unit to unit | At least 3 ft (0.9 m), less if fire tests allow | International (US standard) | NFPA 855 amendment  |
| Battery to occupied building | Initial 30 m, before mitigation such as blast walls. It also applies to transformers and switchgear. | UK | NFCC guidance, December 2025  [unece](https://unece.org/sites/default/files/2021-04/frPartyC132_16.04.2021_Annex11.pdf) |
| Basis of the 30 m | The 100 ft remote-installation distance in NFPA 855:2023 | UK |  [unece](https://unece.org/sites/default/files/2021-04/frPartyC132_16.04.2021_Annex11.pdf) |
| Battery enclosures | The old 6 m gap can fall to about 1 m with UL 9540A test data | UK | Essex Fire Service  [spenergynetworks.co](https://www.spenergynetworks.co.uk/userfiles/file/Wishaw-substation-Site-Location-Plan.pdf) |
| Oil bund | 110% of the tank | England, Scotland, Wales |  [bloomenergy](https://www.bloomenergy.com/wp-content/uploads/bloom-energy-server-brochure-2025.pdf) |
| Building to boundary | Distance depends on unprotected wall area. The tables go to 1 m. A 6 m × 30 m rectangle with up to 40% unprotected needs 6.5 m or 3.5 m, depending on building use. | England | Approved Document B and BR 187  [infrastructure.planninginspectorate.gov](https://infrastructure.planninginspectorate.gov.uk/wp-content/ipc/uploads/projects/EN010084/EN010084-001819-Vattenfall%20Wind%20Power%20Limited%20-%20D5_Appendix1_AnnexB_TEOW_ExQ2_2.3.3_RevA.pdf) |

The Approved Document B figure is for a boundary, not for the gap between two of your buildings. Two buildings on one site can be treated as one, or separated by a notional boundary. I did not find a data centre rule, so the 15 m in your November values stays as inference. I also did not find rules from Ireland, the Netherlands (PGS 15/37) or Germany for batteries, or any rule on tanks to engines, gas reception, noise setbacks or crane pads. No published value found.

## Part 3. Real campuses

- **Pure Data Centre, Manchester:** 40 new 3.3 MW gas engines go beside the west side of building LON1B1 (drawings PURE/B047734/GEN/01 and GA Proposed Site Plan Phase 02) . This is a plant block next to one building.
- **Ridgeway, Iver (Amazon):** each generator has its own flue, 25 m above ground. The flues are close together but separate. Appendix 01 holds the layout .
- **Avonmouth:** Drawing 002 (site layout and permit boundary) and Appendix B (engine specifications) .
- **ESB North Wall, Dublin:** six LM2500XPRESS units on an existing station, listed in .

I did not find Winthrop, Equinix DB5, KMW, Green Mountain, Microsoft Sweden, Crusoe or xAI. No published value found.

## Part 4. Drawing guide

Each row is based on the sourced sizes above. The positions are judgement unless stated.

| Plant | Element | Shape | Dimensions | Position |
|---|---|---|---|---|
| High-speed gas | Container | Rectangle | 17.5 × 4.0 m (J620) | In rows, long side parallel |
| High-speed gas | Radiator | Rectangle | Not found | On the container roof or beside it |
| High-speed gas | Stack | Circle | Not found | At the container end |
| Medium-speed gas | Engine bay | Rectangle | 5.4 m pitch | Groups of three |
| Turbine | Generator block | Rectangle | 27.7 × 10.75 m | Control house 6.76 × 2.62 m beside it |
| Standby diesel | Container | Rectangle | 12 × 2.44 m | Upper container shown as stacked |
| Battery | Megapack | Rectangle | 8.8 × 1.65 m | Rows; 0.9 m side gap; 0.46 m back to back |
| Fuel cell | Bloom block | Rectangle | 9.0 × 1.3 m | Linear or back to back |
| Fuel tank | Tank in a bund | Circle in a rectangle | Bund holds 110% | Clear of tanker routes |
| Substation | Fenced compound | Rectangle | 4.5–5.9 ha at 132–400 kV | Transformers in bays |

## Part 5. Building

No published value found. I did not search this part.

## Summary against the tool's values

| Tool value | Found | Recommendation |
|---|---|---|
| Gas gensets, 200 m²/MWe | Container alone about 21 m²/MWe | Keep; whole-yard check missing |
| Turbines, 120 m²/MWe | Generator alone about 8.5 m²/MWe | Keep; whole-yard check missing |
| Fuel cells, 120 m²/MW | Unit alone 36 m²/MW | Keep |
| Diesel standby, 40 m²/MW | Container alone about 9.8 m²/MW | Keep |
| Batteries, 50 m²/MWh | 14.5 m² per Megapack; MWh per unit not found | Keep |
| Medium-speed engines, 200 m²/MWe | 5.4 m pitch only | Keep |
| Substation 0.9 ha (GIS) or 2.5 ha (AIS) | 2.55–5.9 ha at 132–400 kV | Raise to a cautious 4.5 ha until a data centre example is found |
| 30 m battery distance | Confirmed by NFCC | Keep |
| 110% bund | Confirmed | Keep |
| 15 m between buildings | No rule found | Keep as inference |
| Others (stacks, yard depth, roads, fences) | Nothing new | Keep as judgement |

## Questions for the owner

- Do you accept the larger substation default (assumption taken: yes)?
- Is the 30 m battery distance a hard limit or a starting value that mitigation can reduce?
- Which countries come first, so that I research their tank, battery and gas rules next?

## Spreadsheet table (tab-free, one row per line)

| part | plant_type | item | unit | default | low | high | label | source_name | source_type | url | published | accessed | country | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | gas genset | J620 genset length | mm | 9500 | | | sourced | Jenbacher J620 | manufacturer | [https://www.jenbacher.com/en/gas-engines/type-6/j620/](https://www.jenbacher.com/en/gas-engines/type-6/j620/) | 2026-10-21 | 2026-12-15 | EU | 2,200 × 3,000 |
| 1 | gas genset | J620 container length | mm | 17500 | 12000 | 20500 | sourced | Irish EPA DUB15 file | regulator | [https://leap.epa.ie/docs/ea14b37e-d0ec-47e1-b289-ac785224a3e5.pdf](https://leap.epa.ie/docs/ea14b37e-d0ec-47e1-b289-ac785224a3e5.pdf) | 2021-09-10 | 2026-12-15 | IE | 4,000 × 7,700 |
| 1 | gas genset | Cat G3520 length | mm | 8534 | | | sourced | Cat G3520 | manufacturer | [https://www.cat.com/en_US/products/new/power-systems/electric-power/gas-generator-sets/15970443.html](https://www.cat.com/en_US/products/new/power-systems/electric-power/gas-generator-sets/15970443.html) | 2026-12-11 | 2026-12-15 | | 2,386 × 3,230 |
| 1 | medium-speed | W34SG pitch | mm | 5400 | | | sourced | W34SG guide | manufacturer | [https://www.scribd.com/doc/131216152/W34SG-Global-ProductGuide](https://www.scribd.com/doc/131216152/W34SG-Global-ProductGuide) | 2025-05-27 | 2026-12-15 | | Copy on third-party host |
| 1 | turbine | LM2500XPRESS length | m | 27.7 | | | sourced | ESB EPA file | regulator | [https://epawebapp.epa.ie/licences/lic_eDMS/090151b2808412d9.pdf](https://epawebapp.epa.ie/licences/lic_eDMS/090151b2808412d9.pdf) | | 2026-12-15 | IE | 10.75 × 11 |
| 1 | standby | C175 module container length | m | 12 | | | sourced | Cat C175 module | manufacturer | [https://manuals.plus/m/a2fdf8b45fd9f9164fd10afccf1cf713dd3765222870c3c0355eaa20a7cddeab](https://manuals.plus/m/a2fdf8b45fd9f9164fd10afccf1cf713dd3765222870c3c0355eaa20a7cddeab) | 2009-11-11 | 2026-12-15 | | 2.438 × 2.896 |
| 1 | battery | Megapack 2 XL width | mm | 8800 | | | sourced | Tesla specification | manufacturer | [https://www4.erie.gov/sardinia/sites/www4.erie.gov.sardinia/files/2026-12/13b-megapack_2_xl_system_specification.pdf](https://www4.erie.gov/sardinia/sites/www4.erie.gov.sardinia/files/2026-12/13b-megapack_2_xl_system_specification.pdf) | | 2026-12-15 | | 1,650 × 2,785 |
| 1 | battery | Back-to-back gap | mm | 460 | 230 | 460 | sourced | Tesla specification | manufacturer | same | | 2026-12-15 | | 230 with Tesla review |
| 1 | fuel cell | Bloom 325 kW length | m | 9.0 | | | sourced | Bloom brochure | manufacturer | [https://www.bloomenergy.com/wp-content/uploads/bloom-energy-server-brochure-2025.pdf](https://www.bloomenergy.com/wp-content/uploads/bloom-energy-server-brochure-2025.pdf) | 2025 | 2026-12-15 | | 1.3 × 2.5 |
| 1 | fuel tank | Bund capacity | % | 110 | | | sourced | GOV.UK oil storage | regulator | [https://www.gov.uk/guidance/storing-oil-at-a-home-or-business](https://www.gov.uk/guidance/storing-oil-at-a-home-or-business) | 2015-05-05 | 2026-12-15 | UK | |
| 1 | substation | 132 kV AIS compound | m² | 58800 | | | sourced | Five Estuaries design principles | planning document | [https://infrastructure.planninginspectorate.gov.uk/wp-content/ipc/uploads/projects/EN010115/EN010115-000402-9.4%20Onshore%20Substation%20Design%20Principles%20Document.pdf](https://infrastructure.planninginspectorate.gov.uk/wp-content/ipc/uploads/projects/EN010115/EN010115-000402-9.4%20Onshore%20Substation%20Design%20Principles%20Document.pdf) | | 2026-12-15 | UK | GIS 45,000 |
| 1 | substation | Iver 400/132 kV compound | m² | 45600 | | | sourced | Buckinghamshire committee report | planning document | [https://buckinghamshire.moderngov.co.uk/documents/s86016/Committee%20Report%20-%20Iver%20substation%200449.pdf](https://buckinghamshire.moderngov.co.uk/documents/s86016/Committee%20Report%20-%20Iver%20substation%200449.pdf) | | 2026-12-15 | UK | Six transformers |
| 2 | battery | Unit gap | m | 0.9 | | | sourced | NFPA 855 amendment | standard | [https://www.nfpa.org/api/files?path=/files/AboutTheCodes/855/TIA_855_23_1.pdf](https://www.nfpa.org/api/files?path=/files/AboutTheCodes/855/TIA_855_23_1.pdf) | | 2026-12-15 | US | |
| 2 | battery | Distance to occupied building | m | 30 | | | sourced | NFCC guidance | regulator | [https://nfcc.org.uk/our-services/building-safety/grid-scale-energy-storage-system-planning-guidance-for-fire-and-rescue-services/](https://nfcc.org.uk/our-services/building-safety/grid-scale-energy-storage-system-planning-guidance-for-fire-and-rescue-services/) | 2025-12-19 | 2026-12-15 | UK | Before mitigation |
