> Perplexity's reply, copied word for word on 2026-12-15. Not checked by Claude against the documents. Summary: `../site-layout-plant-2026-12.md`.
>
> **Doubt:** Lower Larks Farm (3 acres for 200 MWh) was not confirmed when re-checked (Topic 30).

# Topic 6: battery plants

**Battery units take only 2 to 4 m² per MWh as bare footprint, but the one real 2-hour plant I could measure uses 60 m²/MWh, so the tool's 50 is a fair figure for a plant with substation and roads.** I found one real European plant with MWh and compound area, and two with partial data. I found no 4-hour plant with an area. Dates accessed: 15 December 2026.

## (a) Unit sizes

| Unit | Size | Weight | MWh per unit | m² per MWh, unit only (derived) | Source |
|---|---|---|---|---|---|
| Megapack 2 XL | 8,800 × 1,650 × 2,785 mm | 38,100 kg | 3.854 MWh (2-hour), 3.916 MWh (4-hour) | 8.8 × 1.65 = 14.5 m²; ÷ 3.916 = 3.7 | Tesla datasheet  [sumnerwa](https://sumnerwa.gov/wp-content/uploads/2024/05/9.-Megapack-datasheet.pdf) |
| Megapack 3 | 8.1 × 1.6 × 2.8 m | 38,000 kg (press), about 39 t (Tesla) | About 5 MWh | 8.1 × 1.6 = 13.0 m²; ÷ 5 = 2.6 | energy-storage.news, 4 Sep 2026  [energy-storage](https://www.energy-storage.news/under-the-hood-inside-teslas-megapack-3-as-texas-production-begins) |
| Megablock | Four Megapack 3 with transformer and switchgear | Not read | About 20 MWh | Tesla claims up to 248 MWh per acre, so 4,047 ÷ 248 = 16 m²/MWh (derived) | pv magazine, 9 Sep 2025  [pv-magazine-mexico](https://www.pv-magazine-mexico.com/2025/09/09/tesla-presenta-una-nueva-generacion-de-baterias-a-escala-industrial-megapack-3-y-megablock/); Joulepost  [joulepost](https://www.joulepost.com/tesla-megapack-cost-capacity-explained-2026) |
| Sungrow PowerTitan 3.0 (ST6900UX-8H) | W 6,058 × H 2,896 × D 2,438 mm | 55,000 kg | 6,904 kWh, with 450 kVA × 2 power conversion inside | 6.058 × 2.438 = 14.8 m²; ÷ 6.904 = 2.1 | Sungrow datasheet (preliminary)  [info-support.sungrowpower](https://info-support.sungrowpower.com/datasheet-materials/1ee485cf-69a9-40c9-83d0-b84d43470387.pdf) |

The Megapack 3 figures are from trade press, because I did not find Tesla's own datasheet. The Joulepost "248 MWh per acre" is a Tesla claim relayed by a website. Treat it as a vendor figure.

**No published value found** for Sungrow PowerTitan 2.0 (only a press mention of 5 MWh in a 20 ft container ), Huawei LUNA2000 (not found), Fluence Gridstack Pro dimensions and weight (only 4.9–5.6 MWh in 20 ft ), and CATL TENER dimensions and weight (only 6.25 MWh in 20 ft ). Searches: "Sungrow PowerTitan 3.0 dimensions weight MWh; Fluence Gridstack Pro dimensions MWh; CATL TENER dimensions". [voltcrave-battery](https://voltcrave-battery.com/what-are-the-dimensions-of-a-bess-container/)

## (b) Inverter and transformer skids

- **Tesla:** The inverter sits inside the Megapack. Megablock puts four Megapack 3 units on one integrated transformer and switchgear. [pv-magazine-mexico](https://www.pv-magazine-mexico.com/2025/09/09/tesla-presenta-una-nueva-generacion-de-baterias-a-escala-industrial-megapack-3-y-megablock/)
- **Sungrow:** PowerTitan 3.0 is a "transformerless" container with its power converters inside. A separate MV skid is not described in what I read. [info-support.sungrowpower](https://info-support.sungrowpower.com/datasheet-materials/1ee485cf-69a9-40c9-83d0-b84d43470387.pdf)
- **Skid size, MVA, and containers per skid:** No published value found. I searched Sungrow and Tesla material. The Cellarhead planning statement counts 112 containers and 56 transformers, which is 2 containers per transformer (derived: 112 ÷ 56). The Tollgate statement says "typically two" power converters per container. [publicaccess.staffsmoorlands.gov](http://publicaccess.staffsmoorlands.gov.uk/portal/servlets/AttachmentShowServlet?ImageName=315024)

## (c) Manufacturer clearances

Only Tesla's back-to-back gap is known: 460 mm recommended, 230 mm with Tesla review (from Topic 6's first reply, Megapack 2 XL specification, Table 25). Side, end, front and wall clearances from any manufacturer: **Not searched** in this pass. A Sungrow or Fluence installation manual was not opened.

## (d) FM Global Data Sheet 5-33

I opened the FM file. It is "Interim Revision April 2025", 25 pages, ©2017–2025. Section 2.3.2 (outdoor enclosures and containers), page 4: [fm](https://www.fm.com/FMAApi/data/ApprovalStandardsDownload?itemId=%7BFB314761-0A9C-4B8C-9410-A31D6792170B%7D)

| Case | Gap | Section |
|---|---|---|
| Lithium iron phosphate (LFP) containers: aisle on sides with panels, doors or vents | At least 5 ft (1.5 m) | 2.3.2.2 |
| Nickel manganese cobalt (NMC) containers, wall unknown or under 1 hour rated | At least 13 ft (4.0 m) | 2.3.2.3 |
| NMC containers with a 1-hour ASTM E119 wall | At least 8 ft (2.4 m) | 2.3.2.3 |
| Solid walls with no openings | Gap set by installation-level tests showing no propagation | 2.3.2.4 |
| To adjacent buildings and critical utilities | Per FM Data Sheet 1-20, hazard category 3 for the exposing occupancy | 2.3.2.5 |
| Dedicated battery building to other buildings | Same, per Data Sheet 1-20, category 3 | 2.3.3.2 |

The gaps assume doors on one side only and active cooling. I did not open Data Sheet 1-20, so I have no metre figure to a building or the site boundary. **No published value found** for the site boundary in 5-33. The earlier 2020 edition asked for 20 ft (6 m) between enclosures. A risk-control note quotes 3 m (10 ft) between enclosures and to buildings, but that is secondary. [fm](https://www.fm.com/FMAApi/data/ApprovalStandardsDownload?itemId=%7BFB314761-0A9C-4B8C-9410-A31D6792170B%7D)

## (e) Real plants

| Plant | MW, MWh | Containers | Compound | m² (derived) | Document |
|---|---|---|---|---|---|
| Lower Larks Farm (UK) | 100 MW, 2-hour = 200 MWh | Not stated | About 3 acres = 1.2 ha, with a new 132 kV substation | 12,000 ÷ 200 = **60 m²/MWh** | Planning, Design and Access Statement  [docs.planning.org](https://docs.planning.org.uk/20220721/15/REJXYROKHPN00/8ta3m8kw7ibjucdy.pdf) |
| Tollgate Farm, Welham Green (UK) | 49.5 MW; MWh not stated | 25 containers | Hardcore area about 3,360 m² | 3,360 ÷ 49.5 = 68 m²/MW. At an assumed 2-hour (99 MWh): 34 m²/MWh (inference) | Planning Statement, drawing 2066-02-03  [planning.welhat.gov](https://planning.welhat.gov.uk/Document/Download?module=PLA&recordNumber=85821&planId=854176&imageId=1&isPlan=False&fileName=2066-01%20Planning%20Statement%20-%20Final.pdf) |
| Winking Hill Farm (UK) | 99.9 MW; MWh not stated | About 64 enclosures, 6.1 × 2.4 × 2.9 m | 4.5 ha whole site | 45,000 ÷ 99.9 = 450 m²/MW (whole site, includes landscaping) | Planning Statement, drawing 04875-RES-LAY-DR-PT-001 Rev 4  [docs.planning.org](https://docs.planning.org.uk/20250206/64/SOZI1NNLMYG00/9qnv5oh75lw5djje.pdf) |

Also checked but not usable for m²/MWh: Batham Gate (10 containers, main compound 95 × 40 m = 3,800 m², MW not stated); South Tees (1.28 ha, minimum 3 m between containers); a Northumberland site with 24 containers on 0.4 ha, MW not stated; Coylton, East Ayrshire (150 MW total, 38 battery units, 13.1 ha). [planning.highpeak.gov](http://planning.highpeak.gov.uk/portal/servlets/AttachmentShowServlet?ImageName=392517)

**Row spacing and internal road width:** No published value found. Tollgate has an internal track through the middle of the compound; South Tees has an east–west access road. Neither states a width. I did not open the drawings. [planning.welhat.gov](https://planning.welhat.gov.uk/Document/Download?module=PLA&recordNumber=85821&planId=854176&imageId=1&isPlan=False&fileName=2066-01%20Planning%20Statement%20-%20Final.pdf)

All three are UK sites. I found no continental European plant with a layout. For a reference only, a solver tool (BESSlayout, not a real plant) gives 3,892 m² of fenced area for 100 MW / 200 MWh, or 3,892 ÷ 200 = 19.5 m²/MWh. I do not use it as evidence. [besslayout](https://www.besslayout.com/uk/layouts/100-mw-bess)

**Comparison with 50 m²/MWh:** the single 2-hour plant gives 60. The Tollgate inference gives 34. Unit footprints give 2–4. For a 4-hour plant the figure should be lower per MWh, because the same fenced plant holds twice the energy, but I have no sourced 4-hour area (inference).

## Searches made

"Megapack 2 XL MWh; Megapack 3 Megablock dimensions"; "Sungrow PowerTitan 3.0 / Fluence Gridstack Pro / CATL TENER dimensions"; "battery energy storage planning statement MW MWh containers site area hectares"; "FM Global Data Sheet 5-33 spacing between containers". I opened the FM data sheet, South Tees and Tollgate statements.

## Spreadsheet rows

| part | plant_type | item | unit | default | low | high | label | source_name | source_type | url | published | accessed | country | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | battery | Megapack 3 length | m | 8.1 | | | sourced | energy-storage.news | press | [https://www.energy-storage.news/under-the-hood-inside-teslas-megapack-3-as-texas-production-begins](https://www.energy-storage.news/under-the-hood-inside-teslas-megapack-3-as-texas-production-begins) | 2026-09-04 | 2026-12-15 | | 1.6 × 2.8 m; 38,000 kg; about 5 MWh |
| 1 | battery | Megapack 2 XL energy | MWh | 3.916 | 3.854 | 3.916 | sourced | Megapack 2 XL datasheet | manufacturer | [https://sumnerwa.gov/wp-content/uploads/2024/05/9.-Megapack-datasheet.pdf](https://sumnerwa.gov/wp-content/uploads/2024/05/9.-Megapack-datasheet.pdf) | | 2026-12-15 | | 2-hour 3.854; 4-hour 3.916 |
| 1 | battery | PowerTitan 3.0 container width | mm | 6058 | | | sourced | Sungrow ST6900UX-8H datasheet (preliminary) | manufacturer | [https://info-support.sungrowpower.com/datasheet-materials/1ee485cf-69a9-40c9-83d0-b84d43470387.pdf](https://info-support.sungrowpower.com/datasheet-materials/1ee485cf-69a9-40c9-83d0-b84d43470387.pdf) | | 2026-12-15 | | H 2,896, D 2,438; 55,000 kg; 6,904 kWh |
| 1 | battery | Unit footprint per MWh, Megapack 2 XL | m²/MWh | 3.7 | | | derived | Tesla datasheet | manufacturer | same as above | | 2026-12-15 | | 14.5 ÷ 3.916 |
| 1 | battery | Unit footprint per MWh, PowerTitan 3.0 | m²/MWh | 2.1 | | | derived | Sungrow datasheet | manufacturer | same | | 2026-12-15 | | 14.8 ÷ 6.904 |
| 1 | battery | Megablock land use | m²/MWh | 16 | | | derived | pv magazine; Joulepost | press | [https://www.joulepost.com/tesla-megapack-cost-capacity-explained-2026](https://www.joulepost.com/tesla-megapack-cost-capacity-explained-2026) | 2026-11-09 | 2026-12-15 | | 4,047 ÷ 248; vendor claim relayed by press |
| 2 | battery | FM 5-33 aisle, LFP containers | m | 1.5 | | | sourced | FM DS 5-33 s.2.3.2.2, Interim Revision April 2025 | standard | [https://www.fm.com/FMAApi/data/ApprovalStandardsDownload?itemId=%7BFB314761-0A9C-4B8C-9410-A31D6792170B%7D](https://www.fm.com/FMAApi/data/ApprovalStandardsDownload?itemId=%7BFB314761-0A9C-4B8C-9410-A31D6792170B%7D) | 2025-04 | 2026-12-15 | US | Door, panel or vent side; 5 ft |
| 2 | battery | FM 5-33 aisle, NMC containers | m | 4.0 | 2.4 | 4.0 | sourced | FM DS 5-33 s.2.3.2.3 | standard | same | 2025-04 | 2026-12-15 | US | 2.4 m with a 1-hour wall |
| 2 | battery | FM 5-33 distance to buildings and site boundary | | | | | No published value found | | | | | 2026-12-15 | | Refers to DS 1-20, not opened |
| 3 | battery | Compound area per MWh, Lower Larks | m²/MWh | 60 | | | derived | Lower Larks Farm PDAS | planning document | [https://docs.planning.org.uk/20220721/15/REJXYROKHPN00/8ta3m8kw7ibjucdy.pdf](https://docs.planning.org.uk/20220721/15/REJXYROKHPN00/8ta3m8kw7ibjucdy.pdf) | 2022 | 2026-12-15 | UK | 12,000 ÷ 200; includes 132 kV substation |
| 3 | battery | Compound area per MW, Tollgate | m²/MW | 68 | | | derived | Tollgate Farm Planning Statement | planning document | [https://planning.welhat.gov.uk/Document/Download?module=PLA&recordNumber=85821&planId=854176&imageId=1&isPlan=False&fileName=2066-01%20Planning%20Statement%20-%20Final.pdf](https://planning.welhat.gov.uk/Document/Download?module=PLA&recordNumber=85821&planId=854176&imageId=1&isPlan=False&fileName=2066-01%20Planning%20Statement%20-%20Final.pdf) | | 2026-12-15 | UK | 3,360 ÷ 49.5; 25 containers; MWh not stated |
| 3 | battery | Site area per MW, Winking Hill | m²/MW | 450 | | | derived | Winking Hill Farm PDAS | planning document | [https://docs.planning.org.uk/20250206/64/SOZI1NNLMYG00/9qnv5oh75lw5djje.pdf](https://docs.planning.org.uk/20250206/64/SOZI1NNLMYG00/9qnv5oh75lw5djje.pdf) | 2025-02 | 2026-12-15 | UK | 45,000 ÷ 99.9; whole site |
| 1 | battery | Huawei LUNA2000, Fluence, CATL dimensions; skid sizes; manufacturer side/end/wall clearances; row spacing; road width | | | | | No published value found / Not searched | | | | | 2026-12-15 | | Clearances not searched |
