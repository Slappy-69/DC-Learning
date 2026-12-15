> Perplexity's reply, copied word for word on 2026-12-15. Not checked by Claude against the documents. Summary: `../site-layout-plant-2026-12.md`.

# Topic 25: tanker stand, heavy delivery and the gas compound

**The EU limits fix the tanker envelope (16.50 m long, 2.55 m wide, turning within a 12.50 m outer and 5.30 m inner radius). I could not find tanker-bay sizes, engine delivery data, crane pad sizes or hazardous-area radii in open documents.** I opened two documents this round: the SSEN An Suidhe routing report and the Shannon STEP environmental report. The rest is from search text. Dates accessed: 15 December 2026.

## (a) Tanker stand

Directive 96/53/EC, Annex I, gives these limits [1076][1073]:

- **Length:** articulated vehicle 16.50 m.
- **Width:** 2.55 m (2.60 m for conditioned bodies).
- **Height:** 4.00 m [1078].
- **Turning circle:** swept circle with an outer radius of 12.50 m and an inner radius of 5.30 m (item 1.5 in the 1996 text, 1.6 in the 2021 codification), so the swept ring is 12.50 − 5.30 = 7.2 m wide (derived).

The Irish HSA/IRU goods-reception guide sizes gates at 4,000 × 5,100 mm (width × height) for these vehicles [1072]. Unloading-bay sizes from the Energy Institute, APEA, PEI Blue Book, PGS 28/30 and TRwS 781: No published value found. Real planning drawings of tanker bays: Not found.

## (b) Heavy delivery

| Item | Value | Source |
|---|---|---|
| Transformer, 109.65 t | 9.7 × 3.5 × 3.9 m; 12-axle Goldhofer modular drawbar trailer, bed width 3,000 mm, axles 1,500 mm apart | SSEN An Suidhe routing report (opened) [1054] |
| Load table on the trailer drawing | Applied load 109.65 t, trailer tare 38.98 t, gross 148.63 t, 12.39 t per axle, ground loading 2.75 t/m² | Same, load table (opened) |
| Turning radii on the drawing | R16,784; R11,359; R4,171; R3,911 (drawing labels "maximum turning radius", "wheel driven area", "load oversail area") | Same (opened) |
| Transformer, 102.10 t | 8.0 × 3.7 × 4.0 m, 10-axle vessel-bed trailer | SSEN Elchies [1058] |
| Transformer, 193 t | 5.15 × 3.77 × 4.65 m, 16 or 20 axle | SSEN Crossaig [1059] |
| Frame trailer limits (200 t transformer) | Convex 5.92° (10.4%) at r32 m; concave 5.08° (8.8%) at r45 m | AyM investigation [1056] |

Road width on straights and in bends, and engines of 100 to 380 t: No published value found. The route studies say both sides of the carriageway are needed at bends [1053].

## (c) Crane pad

Liebherr's operator manual (LTM 1100) gives pad sizes by supporting force and soil strength: for a 60 t outrigger force, 2.4 × 2.4 m on soil at 1 kg/cm², 1.7 × 1.7 m at 2 kg/cm² and 1.2 × 1.2 m at 4 kg/cm². The worked example needs 3.6 m² of pad on gravel allowing 20 N/cm² [1080]. The Grove GMK5100 has a 100 t capacity and a 7.5 m outrigger spread in its data [1082]. Capacities at 10 to 15 m radius for 30, 60 and 100 t, and Tadano data: Not read.

## (d) Gas compound

| Item | Value | Source |
|---|---|---|
| Shannon STEP AGI | Separate fenced compound of about 11,282 m²; dedicated access road off the main road; generator kiosk 4.8 × 3.5 m; paved internal roads 7.8 m total (6 m paved, 0.9 m shoulders), Table 2.2 | EIAR Volume 2, section 2.3.9 (opened) [1065] |
| Thurrock AGI | Fenced compound about 50 × 50 m, kiosks and valves not above 5 m, access from Station Road | Statement of Reasons 11.18; Local Impact Report  |
| Hazardous-area rules quoted | IGEM/TD/1 text: hazardous area normally should not extend beyond the site boundary; vent stack discharges vertically with the top at least 3 m above the ground or platform; zoning diagram required; IGEM/TD/13: electrical equipment at least 2 m from the security fence | [1060][1066] |

A third AGI with drawings (10 to 300 MW), IGEM/SR/25 zone radii (the tables list zoning distances but give no numbers in my text), EN 60079-10-1, DVGW G 442 and NPR 7910-1: Not found / Not searched.

## (e) Gas compound to other plant

Distances from the compound to buildings, engines, transformers and batteries in real layouts: No published value found.

## Searches made

"tanker unloading bay 16.5 m swept path 12.5 m 5.3 m, PGS 30"; "abnormal load transformer route study 100 MVA trailer axle load"; "AGI gas compound dimensions fence vent hazardous area IGEM/SR/25"; "Liebherr LTM 1100, Grove GMK5100 load chart outrigger pad". Opened: SSEN An Suidhe routing report, Shannon STEP EIAR chapter 2.

## Spreadsheet rows

| part | plant_type | item | unit | default | low | high | label | source_name | source_type | url | published | accessed | country | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| a | road | Articulated vehicle length | m | 16.5 | | | sourced | Directive 96/53/EC Annex I | regulator | [https://eur-lex.europa.eu/eli/dir/1996/53/2019-08-14/eng](https://eur-lex.europa.eu/eli/dir/1996/53/2019-08-14/eng) | 2019 | 2026-12-15 | EU | Width 2.55 m; height 4.00 m |
| a | road | Swept circle outer and inner radius | m | 12.5 | 5.3 | | sourced | same, item 1.5 | regulator | same | 2019 | 2026-12-15 | EU | Ring 7.2 m (derived) |
| a | road | Gate for articulated vehicle | mm | 4000 | | | sourced | HSA/IRU goods reception | regulator | [https://hsa.ie/media/doiakuk2/iru-safe-and-efficient-goods-reception-for-road-freight.pdf](https://hsa.ie/media/doiakuk2/iru-safe-and-efficient-goods-reception-for-road-freight.pdf) | | 2026-12-15 | IE | 4,000 × 5,100 |
| b | transport | Transformer 109.65 t, size | m | 9.7 | | | sourced | SSEN An Suidhe routing report | developer | [https://www.ssen-transmission.co.uk/globalassets/projects/an-suidhe-substation-s37-application/annexes/annex-p---routing-report.pdf](https://www.ssen-transmission.co.uk/globalassets/projects/an-suidhe-substation-s37-application/annexes/annex-p---routing-report.pdf) | 2022-09 | 2026-12-15 | UK | 3.5 × 3.9 m; opened |
| b | transport | Axle load, modular trailer | t | 12.39 | | | sourced | same, load table | developer | same | 2022-09 | 2026-12-15 | UK | Gross 148.63 t; 2.75 t/m² |
| b | transport | Turning radii on drawing | m | 16.784 | 3.911 | | sourced | same, drawing | developer | same | 2022-09 | 2026-12-15 | UK | R11,359; R4,171 |
| c | crane | Pad for 60 t force, soil 2 kg/cm² | m | 1.7 | | | sourced | Liebherr LTM 1100 manual | manufacturer | [https://es.scribd.com/document/350739088/Manual-de-Operador-de-Gruas-Movil-liebherr-LTM-1100](https://es.scribd.com/document/350739088/Manual-de-Operador-de-Gruas-Movil-liebherr-LTM-1100) | | 2026-12-15 | | 1.7 × 1.7 m; 2.4 m at 1 kg/cm² |
| d | gas compound | Shannon STEP AGI compound | m² | 11282 | | | sourced | STEP EIAR vol 2 section 2.3.9 | regulator | [https://www.pleanala.ie/publicaccess/EIAR-NIS/319566/Shannon%20Technology%20and%20Energy%20Park%20](https://www.pleanala.ie/publicaccess/EIAR-NIS/319566/Shannon%20Technology%20and%20Energy%20Park%20)(STEP)%20Power%20Plant/03_EIAR%20(Volume%201-4)/Volume%2002_EIAR%20Chapters/SLNG_02_PP_EIAR_Description%20of%20the%20PD_FINAL.pdf | | 2026-12-15 | IE | Roads 7.8 m total, 6 m paved; opened |
| d | gas compound | Thurrock AGI compound | m | 50 | | | sourced | Statement of Reasons 11.18 | planning document | [https://thurrockflexgen.co.uk/assets/documents/app-024_a4.2_statement_of_reasons_tracked-1707414883.pdf](https://thurrockflexgen.co.uk/assets/documents/app-024_a4.2_statement_of_reasons_tracked-1707414883.pdf) | | 2026-12-15 | UK | 50 × 50 m |
| d | gas compound | Vent stack top above ground | m | 3 | | | sourced | IGEM/TD/1 text | industry body | [https://www.nationalgas.com/sites/default/files/documents/E4.%20IGEM_TD_1_0.pdf](https://www.nationalgas.com/sites/default/files/documents/E4.%20IGEM_TD_1_0.pdf) | | 2026-12-15 | UK | At least 3 m |
| a–e | various | Tanker-bay sizes; engine delivery; crane capacities at 10–15 m; zone radii; EN 60079-10-1, DVGW G 442, NPR 7910-1; compound-to-plant distances | | | | | No published value found / Not searched | | | | | 2026-12-15 | | |
