> Perplexity's reply, copied word for word on 2026-12-15. Not checked by Claude against the documents. Summary: `../site-layout-plant-2026-12.md`.

# Topic 10: substations that serve data centres

**The 0.9 ha default for a two-transformer 110 kV GIS substation is supported by a real Irish data centre substation, and the earlier advice to raise it to 4.5 ha does not stand.** That 4.5 ha figure came from a national grid substation with six 460 MVA transformers, which is a different kind of site. Most of the Irish documents give the whole application site, not the fenced compound, and none gave the MVA of the transformers. Dates accessed: 15 December 2026.

## Real examples

| Substation | Voltage, type, transformers | Area | GIS building and other sizes | Document |
|---|---|---|---|---|
| Aungierstown, Grange Castle (CyrusOne) | 110 kV, GIS, 2 | Site about 0.9163 ha = 9,163 m² | Two-storey GIS building 1,307.2 m² gross; 2.6 m fence | Site notice and Non-Technical Summary, ABP-309146-21  [pleanala](https://www.pleanala.ie/publicaccess/EIAR-NIS/309146/Planning/Planning/Site%20notice.pdf) |
| Clutterland, Grange Castle (UBC) | 110 kV, GIS, 4 | Whole site 7.7 ha (data centre included) | GIS 1,447 m²; client control building 380 m²; 2.6 m fence | Board Order ABP-308585-20, p. 1  [pleanala](https://www.pleanala.ie/anbordpleanala/media/abp/cases/orders/308/d308585.pdf) |
| Kilcarbery | 110 kV, GIS, 3 | Whole site 3.19 ha | GIS 1,477 m²; client building 51.5 m²; 2.6 m fence; a 528 m² substation building about 14.5 m high is also listed | Planning Report, case 312793  [pleanala](https://www.pleanala.ie/publicaccess/EIAR-NIS/312793/Planning%20documents/Planning/Planning%20Report.pdf) |
| Peamount | 110 kV, GIS, 3 | Not read | GIS 1,430 m²; MV control building 200 m²; 3.0 m fence | Planning Report, case 309773  [pleanala](https://www.pleanala.ie/publicaccess/EIAR-NIS/309773/Planning%20Documents/Planning/Planning%20Report.pdf) |
| Amazon, Fingal | 220 kV, GIS, 4 | Landholding 12.39 ha | GIS 1,988 m² | Inspector's Report ABP-306834-20  [leap.epa](https://leap.epa.ie/docs/090151b280865382.pdf) |
| Meath (Runways) | 220 kV, GIS, 4 | Site 14.35 ha | GIS 2,430 m²; client control 637 m²; 2.6 m fence | Board Order ABP-308130-20  [pleanala](https://www.pleanala.ie/anbordpleanala/media/abp/cases/orders/308/d308130.pdf) |
| Mooretown, Huntstown | 220 kV, GIS, 4 (220/20 kV) | Compound about 11,231 m² (EirGrid and customer together) | GIS 2,068 m² gross, about 17 m high (20 m with lightning masts); 2.6 m palisade fence | EIAR Volume 2  [pleanala](https://www.pleanala.ie/publicaccess/EIAR-NIS/311528/EIAR%EF%80%A8/Volume%202/EIA%20Volume%202-EIA%20Report-Complete.pdf); Inspector's Report ABP-311528-21  [pleanala](https://www.pleanala.ie/anbordpleanala/media/abp/cases/reports/311/r311528.pdf) |
| Meath AIS example (2018) | 220 kV, AIS, 2 | Compound about 16,620 m², 7 bays | Three single-storey buildings | Meath County Council file D301923  [epawebapp.epa](https://epawebapp.epa.ie/licences/lic_eDMS/090151b280865142.pdf) |
| Meath AIS example (larger) | 220 kV, AIS, 3 | Compound about 30,100 m², 12 bays, 27 masts of 30 m | | Planning Report, case 308130  [pleanala](https://www.pleanala.ie/publicaccess/EIAR-NIS/308130/Application%20Documents/Planning/Planning%20Report.pdf) |
| Slough 132/33 kV substation | 132/33 kV, 4 transformers | Not read | Two switchrooms, each about 43 × 18 × 11 m; two transformer enclosures, each about 18 × 11 × 9 m for two transformers | Slough committee report  [democracy.slough.gov](https://democracy.slough.gov.uk/mgConvert2PDF.aspx?ID=79484) |

The Mooretown figure "4 no. 90 …" was cut off in the text I read, so the transformer MVA is not confirmed. **MVA per transformer, GIS building length and width, bay size, road width:** No published value found for most. I searched the planning documents and found the gross floor areas only. I did not open the drawings. [pleanala](https://www.pleanala.ie/publicaccess/EIAR-NIS/311528/Planning%20Inputs%EF%80%A8/BMC%20Huntstown%20Substation%20Planning%20Report.pdf)

Not searched: Ennis, Drogheda, Middenmeer, Groningen, and German substations near Frankfurt. Hayes (Heathrow Interchange) has a two-transformer substation with control rooms 12.41 m high and transformers 9.1 m high, with no area given. [planning.hillingdon.gov](https://planning.hillingdon.gov.uk/OcellaWeb/viewDocument?file=dv_pl_files%5C71554_APP_2025_47%5CPlanning+Statement.pdf&module=pl)

## Derived areas

| Case | Sum | Result |
|---|---|---|
| 110 kV GIS, 2 transformers (Aungierstown) | 9,163 ÷ 2 | **4,582 m² per transformer** (upper bound: it is the whole site) |
| 220 kV GIS, 4 transformers (Mooretown) | 11,231 ÷ 4 | **2,808 m² per transformer** |
| 220 kV AIS, 7 bays | 16,620 ÷ 7 | **2,374 m² per bay** |
| 220 kV AIS, 12 bays | 30,100 ÷ 12 | **2,508 m² per bay** |
| Mooretown per MVA, if 4 × 90 MVA (inference) | 11,231 ÷ 360 | about 31 m²/MVA |

I could not compute m²/MVA for the others, because MVA is not stated. AIS appears to take about 2,400–2,500 m² per 220 kV bay (derived).

## How area grows with transformers

- **GIS:** 0.92 ha for two transformers at 110 kV, and 1.12 ha for four at 220 kV (Mooretown). The voltages differ, so this growth of about 22% is only a rough guide (inference). Growth is small because the GIS building holds the switchgear.
- **AIS:** 1.66 ha for two transformers with 7 bays, and 3.01 ha for three transformers with 12 bays. That is 1.8 times (derived: 30,100 ÷ 16,620). Area follows the number of bays more than the number of transformers.

## Comparison with the tool and the 4.5 ha advice

- **0.9 ha for GIS with two transformers:** Aungierstown gives 0.92 ha for the site. Keep it.
- **2.5 ha for AIS with two transformers:** the 220 kV example with two transformers is 1.66 ha, and the three-transformer one is 3.0 ha. The 2.5 ha default sits between them. Keep it as a middle value, with a 1.7 ha low and a 3.0 ha high for three transformers (derived).
- **4.5 ha:** does not stand. The Iver figure (45,600 m², six 460 MVA transformers, 400/132 kV) is a national grid substation. Data centre substations in the files above are 0.9–1.7 ha for two to four transformers, apart from 3.0 ha for a large AIS.

## Searches made

"110kV GIS substation data centre planning compound area An Bord Pleanála Grange Castle Clonshaugh"; "220kV GIS substation data centre Ireland planning compound area"; "132kV substation data centre UK planning statement compound Slough Iver Hayes". I opened none of the documents beyond the search text.

## Spreadsheet rows

| part | plant_type | item | unit | default | low | high | label | source_name | source_type | url | published | accessed | country | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | substation | 110 kV GIS, 2 transformers, site area | m² | 9163 | | | sourced | Aungierstown NTS, ABP-309146-21 | planning document | [https://www.pleanala.ie/publicaccess/EIAR-NIS/309146/EIAR/NTS.pdf](https://www.pleanala.ie/publicaccess/EIAR-NIS/309146/EIAR/NTS.pdf) | 2021-01 | 2026-12-15 | IE | GIS building 1,307.2 m²; 2.6 m fence; site, not compound |
| 1 | substation | 110 kV GIS, 4 transformers, GIS building | m² | 1447 | | | sourced | Board Order ABP-308585-20 | planning document | [https://www.pleanala.ie/anbordpleanala/media/abp/cases/orders/308/d308585.pdf](https://www.pleanala.ie/anbordpleanala/media/abp/cases/orders/308/d308585.pdf) | | 2026-12-15 | IE | Client control 380 m²; whole site 7.7 ha |
| 1 | substation | 110 kV GIS, 3 transformers, GIS building | m² | 1477 | 1430 | 1477 | sourced | Kilcarbery and Peamount planning reports | planning document | [https://www.pleanala.ie/publicaccess/EIAR-NIS/312793/Planning%20documents/Planning/Planning%20Report.pdf](https://www.pleanala.ie/publicaccess/EIAR-NIS/312793/Planning%20documents/Planning/Planning%20Report.pdf) | | 2026-12-15 | IE | Fence 2.6 m (Kilcarbery), 3.0 m (Peamount) |
| 1 | substation | 220 kV GIS, 4 transformers, compound | m² | 11231 | | | sourced | Mooretown EIAR Vol. 2 | planning document | [https://www.pleanala.ie/publicaccess/EIAR-NIS/311528/EIAR%EF%80%A8/Volume%202/EIA%20Volume%202-EIA%20Report-Complete.pdf](https://www.pleanala.ie/publicaccess/EIAR-NIS/311528/EIAR%EF%80%A8/Volume%202/EIA%20Volume%202-EIA%20Report-Complete.pdf) | | 2026-12-15 | IE | GIS 2,068 m², 17 m high; EirGrid and customer |
| 1 | substation | 220 kV GIS building, 4 transformers | m² | 2430 | 1988 | 2430 | sourced | Board Order ABP-308130-20; Inspector's Report ABP-306834-20 | planning document | [https://www.pleanala.ie/anbordpleanala/media/abp/cases/orders/308/d308130.pdf](https://www.pleanala.ie/anbordpleanala/media/abp/cases/orders/308/d308130.pdf) | | 2026-12-15 | IE | Client control 637 m²; 2.6 m fence |
| 1 | substation | 220 kV AIS, 2 transformers, 7 bays | m² | 16620 | | | sourced | Meath file D301923 | planning document | [https://epawebapp.epa.ie/licences/lic_eDMS/090151b280865142.pdf](https://epawebapp.epa.ie/licences/lic_eDMS/090151b280865142.pdf) | 2018-06 | 2026-12-15 | IE | 1.66 ha |
| 1 | substation | 220 kV AIS, 3 transformers, 12 bays | m² | 30100 | | | sourced | Planning Report, case 308130 | planning document | [https://www.pleanala.ie/publicaccess/EIAR-NIS/308130/Application%20Documents/Planning/Planning%20Report.pdf](https://www.pleanala.ie/publicaccess/EIAR-NIS/308130/Application%20Documents/Planning/Planning%20Report.pdf) | | 2026-12-15 | IE | 27 masts of 30 m |
| 1 | substation | Area per transformer, 110 kV GIS | m² | 4582 | | | derived | Aungierstown | planning document | same as the first row | 2021-01 | 2026-12-15 | IE | 9,163 ÷ 2; site is an upper bound |
| 1 | substation | Area per transformer, 220 kV GIS | m² | 2808 | | | derived | Mooretown | planning document | same as the Mooretown row | | 2026-12-15 | IE | 11,231 ÷ 4 |
| 1 | substation | AIS area per 220 kV bay | m² | 2400 | 2374 | 2508 | derived | Meath AIS files | planning document | as the two AIS rows | | 2026-12-15 | IE | 16,620 ÷ 7; 30,100 ÷ 12 |
| 1 | substation | Slough transformer enclosure | m | 18 | | | sourced | Slough committee report | planning document | [https://democracy.slough.gov.uk/mgConvert2PDF.aspx?ID=79484](https://democracy.slough.gov.uk/mgConvert2PDF.aspx?ID=79484) | | 2026-12-15 | UK | 11 × 9 m high, for 2 transformers |
| 1 | substation | MVA, bay size, road width, GIS length and width; NL and DE examples | | | | | No published value found / Not searched | | | | | 2026-12-15 | | |
