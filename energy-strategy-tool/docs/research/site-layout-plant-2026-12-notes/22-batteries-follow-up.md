> Perplexity's reply, copied word for word on 2026-12-15. Not checked by Claude against the documents. Summary: `../site-layout-plant-2026-12.md`.

# Topic 22: battery storage

**Real Irish plants give 46 m² per MWh for a 1-hour system and 62.5 m² per MWh for a 4-hour system (whole site), and Tesla's installation clearances are 2.44 m in front and 0.15 m at the sides and back.** I found only one 4-hour plant, not two, and no continental European plant with MW, MWh and area together. I opened the Megapack 2 XL specification, the FM Data Sheet 1-20 and one Irish fire safety report. Everything else is search text. Dates accessed: 15 December 2026.

## (a) Real plants

| Plant | MW and MWh | Area | m² per MWh (derived) | Source |
|---|---|---|---|---|
| Shannon LNG BESS, Kerry | 120 MW / 120 MWh (1 h), 27 containers of about 4.5 MWh plus PCS skids; height 6.296 m | About 5,552.7 m² | 5,552.7 ÷ 120 = 46.3 (about 206 m² per container) | Board Order ABP-319566-24  [pleanala](https://www.pleanala.ie/anbordpleanala/media/abp/cases/orders/319/d319566.pdf) |
| Coolkeeragh, Derry | 140 MW, redesigned from 2 h to 4 h = 560 MWh (derived: 140 × 4) | About 3.5 ha | 35,000 ÷ 560 = 62.5 | ABO Energy  [aboenergy](https://www.aboenergy.com/uk/company/projects/northern-ireland/coolkeeragh-battery-storage.html) |
| Lumcloon (2020 screening) | 25 MWh, building and outdoor switchgear | 2.5 ha | 25,000 ÷ 25 = 1,000 (old, building-based design) | Screening report  [lumcloonenergy](https://lumcloonenergy.com/vs/2020/09/Lumcloon-Report-1.pdf) |
| LEL Castlelost | 65 MW / 520 MWh (8 h), with a GIS substation | Whole site 7.58 ha | 75,800 ÷ 520 = 146 (substation included) | Planning statement  [pleanala](https://www.pleanala.ie/publicaccess/EIAR-NIS/312783/SEP-0347%20LEL%20GIS%20CASTLELOST%20-%20PLANNING/SEP-0347%20LEL%20GIS%20CASTLELOST%20-%20PLANNING%20STATEMENT_v1.pdf) |
| Poolbeg BESS | 75 MW, up to 24 container arrangements, 24 inverters, 24 transformers | 5.3 ha site (existing station included) | MWh not stated | EPA documents  [epawebapp.epa](https://epawebapp.epa.ie/licences/lic_eDMS/090151b2807aece2.pdf) |
| Offaly (Bord na Móna) | 75 MW, 80–104 containers | About 1.6 ha | MWh not stated | Offaly Independent  [offalyindependent](https://www.offalyindependent.ie/2026/10/02/major-battery-storage-station-planned-near-cloghan-2/) |

Belgium, Germany, Netherlands, Sweden and Finland, Pollington, Minety, Kilathmoy: No published value found / Not searched.

## (b) Installation clearances

| Product | Front | Back | Sides | Above | Source |
|---|---|---|---|---|---|
| Tesla Megapack 2 XL | 2,440 mm (Table 53, callout 2); drive aisle 1,960 mm from foundation | Back-to-back 460 mm recommended, 230 mm with Tesla review | Side-to-side 150 mm; service side 915 mm | Vertical 2,440 mm | Megapack 2 XL System Specification, Tables 52–53 (opened)  |
| Sungrow PowerTitan | Spacing figures in section 4.2.3 not shown; back-to-back under 150 mm needs fixing; liquid-cooled 2.0: not less than 3.5 m between containers if steps are fitted | | | | System manual  [apps.planningportal.nsw.gov](https://apps.planningportal.nsw.gov.au/prweb/PRRestService/DocMgmt/v1/PublicDocuments/DATA-WORKATTACH-FILE%20PEC-DPE-EP-WORK%20PPSNTH-251!20240826T060531.812%20GMT); replacement note  [scribd](https://www.scribd.com/document/1060743688/PowerTitan2-0-PACK-PCS-Replacement-Instruction) |
| Fluence Gridstack Pro, Huawei LUNA2000, CATL EnerC | No published value found | | | | |

The Megapack 2 XL is 8,800 × 1,650 × 2,785 mm and up to 38,100 kg; the 4-hour C012 version holds up to 4,300 kWh at 1,075 kW . A UL 9540A analysis supports 150 mm at the sides and back and 8 ft (2.44 m) in front. [hinchinbrook.qld.gov](https://www.hinchinbrook.qld.gov.au/files/assets/public/v/1/plan-develop-amp-build/documents/material-change-of-use/attachment_1_-_tesla_megapack_2_and_xl_fpe_report_final.pdf)

## (c) MV skids

SMA MV Power Station 4000-S2 to 4600-S2: 4,000–4,600 kVA in one 20 ft high-cube container of 6,058 × 2,896 (high) × 2,438 mm, under 18 t. The Sunny Central Storage inverter alone is 2,815 × 2,318 × 1,588 mm. Sungrow MVS, Power Electronics, Ingeteam: No published value found. [files.sma](https://files.sma.de/downloads/MVPS-S2-SC4xxxUP-DS-en-20.pdf)

## (d) Real row arrangements

Rows per container, aisle and fence offset: No published value found in the plans I could read. The Tirawley fire report says Megapacks can sit 150 mm apart at the sides and back with 2.4 m at the front, and that roads follow TGD B (3.7 m wide, 3.1 m gate, 12.5 t, 20 m dead end). [pleanala](https://www.pleanala.ie/publicaccess/Case%20Documentation/323778/Applicant%20Documents/Application%20Documents/Environmental/Volume%20IV%20-%20Appendices/Appendix%2016.1%20-%20Fire%20Safety%20Assessment%20and%20Advice%20Report.pdf)

## (e) FM Data Sheet 1-20 (opened)

Table 2, minimum safe separation for fire-rated exposed walls from an exposing building (storage occupancy, "HC-3" in my reading): exposure height up to 9 m: 1-hour wall 9 m, 2-hour wall 6 m, 3-hour wall 1.5 m; 9.1–13.5 m: 12 m (1 h), 9 m (2 h), 1.5 m (3 h); over 13.5 m: 15 m (1 h), 10.5 m (2 h), 1.5 m (3 h); 4 hours or more: no separation. For HC-1/HC-2 (offices, manufacturing) the 1-hour value is 3 m. An unrated wall uses SM = SB × U × M from Figures 1 and 2; one worked example gives SB = 38 m for a 30.5 m long exposure . Whether FM classes battery containers as category 3 was not shown.

## Recommended layouts (derived, my design)

Assumptions: Megapack 2 XL 4-hour, 4.3 MWh each; units side by side at 0.15 m and back to back at 0.46 m; 4.0 m aisles (front clearance 2.44 m, fire road 3.7 m); 3.0 m perimeter strip; 0.915 m service space at row ends; NFCC static water 180,000 L in an 8 m diameter tank at least 10 m from containers; SMA 4.6 MVA skids of 6.06 × 2.44 m.

| Item | 100 MWh | 400 MWh |
|---|---|---|
| Megapack count | 24 (24 × 4.3 = 103.2 MWh) | 96 (412.8 MWh) |
| Rows | 4 rows of 6, in 2 back-to-back pairs | 8 rows of 12, in 4 back-to-back pairs |
| Row length | 6 × 8.95 − 0.15 + 1.83 = 55.4 m | 12 × 8.95 − 0.15 + 1.83 = 109.1 m |
| Block width | 5.0... 3 aisles × 4.0 + 2 pairs × 3.76 = 19.52 m | 5 aisles × 4.0 + 4 pairs × 3.76 = 35.04 m |
| MV skids | 6 (25.8 MW ÷ 4.6) | 23 (103 MW ÷ 4.6) |
| Skid zone | 10 m deep | 24 m deep |
| Water tank | 8 m, ≥10 m from containers | 8 m |
| Compound length | 3 + 55.4 + 10 + 8 + 3 = 79.4 m | 3 + 109.1 + 24 + 8 + 3 = 147.1 m |
| Compound width | 3 + 19.52 + 3 = 25.5 m | 3 + 35.04 + 3 = 41.0 m |
| Area | 79.4 × 25.5 = 2,026 m² | 147.1 × 41.0 = 6,037 m² |
| m² per MWh | 2,026 ÷ 103.2 = 19.6 | 6,037 ÷ 412.8 = 14.6 |

These are tight, minimum-clearance blocks. Real sites run 2 to 3 times larger (46–62 m² per MWh), because they add internal roads, a substation, drainage and fire-separation distances (NFCC 30 m to occupied buildings, from Topic 19).

## Searches made

"battery storage plant MW MWh site area hectares planning Ireland UK"; "Tesla Megapack 2 XL installation manual clearance; Sungrow PowerTitan; Fluence"; "FM Global DS 1-20 hazard category 3; Sungrow MVS5140; SMA MV Power Station dimensions". Opened: FM DS 1-20, Megapack 2 XL specification, Tirawley fire report.

## Spreadsheet rows

| part | plant_type | item | unit | default | low | high | label | source_name | source_type | url | published | accessed | country | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | battery | Shannon LNG BESS area | m² | 5552.7 | | | sourced | Board Order ABP-319566-24 | regulator | [https://www.pleanala.ie/anbordpleanala/media/abp/cases/orders/319/d319566.pdf](https://www.pleanala.ie/anbordpleanala/media/abp/cases/orders/319/d319566.pdf) | | 2026-12-15 | IE | 120 MWh, 1 h |
| 1 | battery | Area per MWh, Shannon | m²/MWh | 46.3 | | | derived | same | regulator | same | | 2026-12-15 | IE | 5,552.7 ÷ 120 |
| 1 | battery | Area per MWh, Coolkeeragh 4 h | m²/MWh | 62.5 | | | derived | ABO Energy | other (developer) | [https://www.aboenergy.com/uk/company/projects/northern-ireland/coolkeeragh-battery-storage.html](https://www.aboenergy.com/uk/company/projects/northern-ireland/coolkeeragh-battery-storage.html) | | 2026-12-15 | UK | 35,000 ÷ 560 |
| 2 | battery | Megapack 2 XL front clearance | mm | 2440 | | | sourced | Megapack 2 XL System Specification Table 53 | manufacturer | [https://www4.erie.gov/sardinia/sites/www4.erie.gov.sardinia/files/2026-12/13b-megapack_2_xl_system_specification.pdf](https://www4.erie.gov/sardinia/sites/www4.erie.gov.sardinia/files/2026-12/13b-megapack_2_xl_system_specification.pdf) | | 2026-12-15 | | Opened |
| 2 | battery | Megapack side and back clearance | mm | 150 | | | sourced | same | manufacturer | same | | 2026-12-15 | | Back-to-back 460 recommended; service side 915; vertical 2,440 |
| 2 | battery | Megapack 2 XL size | mm | 8800 | | | sourced | same, Table 25 | manufacturer | same | | 2026-12-15 | | 1,650 × 2,785; 38,100 kg; 4.3 MWh (4 h) |
| 3 | battery | SMA MVPS 4600-S2 | mm | 6058 | | | sourced | SMA datasheet | manufacturer | [https://files.sma.de/downloads/MVPS-S2-SC4xxxUP-DS-en-20.pdf](https://files.sma.de/downloads/MVPS-S2-SC4xxxUP-DS-en-20.pdf) | | 2026-12-15 | | 2,896 high × 2,438 deep; 4.6 MVA |
| 5 | battery | FM DS 1-20 separation, HC-1/HC-2, 1 h wall | m | 3 | | | sourced | FM Global DS 1-20 Table 2 | insurer | [https://fireprotectionsupport.nl/wp-content/uploads/2020/08/FMDS0120-2016-10.pdf](https://fireprotectionsupport.nl/wp-content/uploads/2020/08/FMDS0120-2016-10.pdf) | 2016 | 2026-12-15 | | Storage 9 / 12 / 15 m by exposure height; opened |
| 6 | battery | Layout, 100 MWh, area | m² | 2026 | | | derived | recommended layout | derived | | | 2026-12-15 | | 79.4 × 25.5 m; 19.6 m²/MWh |
| 6 | battery | Layout, 400 MWh, area | m² | 6037 | | | derived | recommended layout | derived | | | 2026-12-15 | | 147.1 × 41.0 m; 14.6 m²/MWh |
| 1 | battery | Belgium, Germany, NL, Nordics plants; Fluence, Huawei, CATL clearances; Sungrow MVS, Power Electronics, Ingeteam; row and aisle data | | | | | No published value found / Not searched | | | | | 2026-12-15 | | |
