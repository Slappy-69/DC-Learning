> Perplexity's reply, copied word for word on 2026-12-15. Not checked by Claude against the documents. Summary: `../site-layout-plant-2026-12.md`.

# Topic 29: building dimensions

**A 65 m deep, two-storey building at 733 m² per MW reaches 169 m long at 30 MW, which is still inside the real range, but 282 m at 50 MW and 564 m at 100 MW are far outside it.** The real buildings found are 139 to 184 m long. I found few buildings that give both dimensions and MW in words, and none for Spain, Portugal or the Nordics. I opened no documents this round; all values are from search text. Dates accessed: 15 December 2026.

## (a) Buildings stated in words

| Building | Size and MW | Source |
|---|---|---|
| Herbata, Naas (Ireland), one of six identical buildings | Two storeys; 30 MW IT; GIA 27,261 m²; parapet 18 m; flues to 19 m; overall 184 × 91 m including the plant yard; admin block about 90 × 15 m and 15 m high; 27,261 ÷ 30 = 909 m²/MW (derived) | Architectural Design Statement [1180]; non-technical summary [1181] |
| Didcot data centre, Unit 1 | 139.2 × 67.4 m, 12.2 m to parapet; MW not stated | Planning statement 6.2.10  |
| Didcot data centre, Unit 2 | 155.9 × 67.4 m, 22.5 m to parapet; 20,800 m² on two floors (18,400 data hall plus 2,400 office); MW not stated | 6.2.11  |
| Yondr Building C, Slough | 40 MW; four data halls on two storeys; 15 m to the data halls and chiller enclosure, 12.5 m over electrical plant; external gantry with generators and heat rejection | Committee report [1191] |
| Technology Park, Dublin 17 | Data Centre A: 12,875 m² on two storeys plus mezzanines, parapet 19.8 m, plant at roof level; MW not stated | Planning notice  |
| Banbury Avenue, Slough | Five storeys, 15,089 m², parapet about 34 m, 40.2 m with roof cooling; MW not stated | Committee report  |
| Silverdale, Hayes | 1 MW; two storeys; 1,657 m² GIA; parapet about 13 m; flue to 16 m | Planning statement  |
| Mundells, Welwyn Garden City | Parapet 13.5 m, then 15.4 m, 19.85 m to the top of plant | Design and Access Statement [1190] |
| Manor Farm, Slough | Nine 8 MW halls; multi-storey halls and generators | Design and Access Statement [1187];  |

Iver, Leeds, Northumberland, Elsham, Spain (Huesca, Zaragoza, Calatorao), Portugal (Sines building dimensions), and the Nordic campuses: No published value found.

## (b) Structural grid

- **Herbata:** steel frame with composite floors; grid 9.085 × 10.60 m to 9.085 × 11.90 m (Planning Engineering Report) .
- **Colt LON4 (Arup):** 5.4 × 16.4 m over the halls, with an alternative of 5.4 × 9.7 m [1193].
- **Mumbai data centre:** 12.5 × 9.6 m [1198].
- **US precast:** clear spans of 12 to 15 m [1194].
- **General guidance:** 8.4 to 12 m column spacings are standard [1195].

## (c) Heights

- **Herbata:** storey height 10.00 m .
- **Manor Farm:** levels 21.4, 28.4, 35.4 and 42.4 m, so 7.0 m between floors (derived) [1189].
- **US precast:** 7.6 to 8.5 m floor to floor [1194].
- **Goodman FRA02:** 6.8 m floor to floor, 5.8 m clear (earlier lookup, [1131]).
- **Mumbai:** 5 m floor to floor, with racks on a 1 m raised platform [1198].
- **Office-type raised access floor:** 150 to 200 mm [1197].

## (d) Hall size and MW per hall

| Project | MW per hall | Source |
|---|---|---|
| Herbata | 3.75 MW (8 halls per 30 MW building) | [1181] |
| Yondr Building C | 10 MW (40 MW over four halls, derived) | [1191] |
| Manor Farm | 8 MW (nine halls) |  |
| EPA-licensed campus (2015) | 7.5 MW (twelve halls in three single-storey buildings) | [1184] |
| Crusoe Abilene | 25 MW per hall, four per building |  |
| WSP Madrid | 7.5 MW; 6,800 m² ÷ 4 = 1,700 m² per hall (derived) |  |

## (e) Where plant sits

The documents rarely say which long face carries each item, so these are counts of what is stated:

- **External plant yard or gantry beside or behind the hall:** 3 (Herbata, Yondr C, Mundells).
- **Plant on the roof:** 3 (Technology Park A, the 2015 campus, Banbury Avenue).
- **Plant rooms flanking the halls inside the building:** 1 (Hayes).

Offices at the front: Mundells and Herbata (admin block about 90 × 15 m).

## Building length from MW

Sum: GFA = 733 × MW; footprint = GFA ÷ 2 storeys; length = footprint ÷ 65 m.

| MW | GFA (m²) | Footprint (m²) | Length (m) | Against real range |
|---|---|---|---|---|
| 10 | 7,330 | 3,665 | 56.4 | Shorter than any large real building |
| 20 | 14,660 | 7,330 | 112.8 | Below Didcot's 139–156 m but plausible |
| 30 | 21,990 | 10,995 | 169.2 | Inside the real range (Herbata 184 m with yard) |
| 50 | 36,650 | 18,325 | 281.9 | Outside; would be two buildings |
| 100 | 73,300 | 36,650 | 563.8 | Outside |

For comparison, Herbata is 909 m²/MW (733 is 19% lower), and Didcot Unit 2 at 733 m²/MW would be 20,800 ÷ 733 = 28.4 MW (derived; its real MW is not stated).

## Searches made

"data centre planning statement building length width parapet MW Ireland"; "design and access statement building dimensions UK"; "data centre structural grid column spacing storey height". None opened.

## Spreadsheet rows

| part | plant_type | item | unit | default | low | high | label | source_name | source_type | url | published | accessed | country | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| a | data centre | Herbata GIA per MW | m²/MW | 909 | | | derived | Herbata NTS | regulator | [https://www.pleanala.ie/publicaccess/Case%20Documentation/323929/Applicant%20Documents/Application%20Documents/SID%20Application%20Herbata/2.%20Environmental%20Documents/1.%20EIAR/1.%20Non%20Tech%20Summary/EIAR%20Non%20Technical%20Summary%20D.01%20](https://www.pleanala.ie/publicaccess/Case%20Documentation/323929/Applicant%20Documents/Application%20Documents/SID%20Application%20Herbata/2.%20Environmental%20Documents/1.%20EIAR/1.%20Non%20Tech%20Summary/EIAR%20Non%20Technical%20Summary%20D.01%20)(1).pdf | 2024-06 | 2026-12-15 | IE | 27,261 ÷ 30; parapet 18 m; 184 × 91 m with yard |
| a | data centre | Didcot Unit 2 | m | 155.9 | | | sourced | Planning statement 6.2.11 | planning document | [https://valeofwhitehorse.planning-register.co.uk/Document/Download?module=PLA&recordNumber=146203&planId=1935823&imageId=111&isPlan=False&fileName=Planning%20Supporting%20Statement%20](https://valeofwhitehorse.planning-register.co.uk/Document/Download?module=PLA&recordNumber=146203&planId=1935823&imageId=111&isPlan=False&fileName=Planning%20Supporting%20Statement%20)(Supporting_Documentation).pdf | 2021-01 | 2026-12-15 | UK | 67.4 m wide, 22.5 m high; 20,800 m² |
| a | data centre | Yondr Building C | MW | 40 | | | sourced | Committee report | planning document | [https://democracy.slough.gov.uk/documents/s80063/P-00072-139%20Building%20C%20Yondr%20Data%20Centre%20Former%20AkzoNobel.pdf](https://democracy.slough.gov.uk/documents/s80063/P-00072-139%20Building%20C%20Yondr%20Data%20Centre%20Former%20AkzoNobel.pdf) | | 2026-12-15 | UK | Four halls, two storeys, 15 m |
| b | data centre | Herbata grid | m | 9.085 | | | sourced | Planning Engineering Report | regulator | [https://www.pleanala.ie/publicaccess/Case%20Documentation/323929/Applicant%20Documents/Application%20Documents/SID%20Application%20Herbata/2.%20Environmental%20Documents/1.%20EIAR/3.%20Vol%202%20Appendices/Appendix%204.2%20-%20Data%20Centre%20Application%20-%20Planning%20Engineering%20Report%20.pdf](https://www.pleanala.ie/publicaccess/Case%20Documentation/323929/Applicant%20Documents/Application%20Documents/SID%20Application%20Herbata/2.%20Environmental%20Documents/1.%20EIAR/3.%20Vol%202%20Appendices/Appendix%204.2%20-%20Data%20Centre%20Application%20-%20Planning%20Engineering%20Report%20.pdf) | 2024-04-30 | 2026-12-15 | IE | × 10.60–11.90 m |
| b | data centre | Colt LON4 grid | m | 5.4 | | | sourced | Arup structural report | planning document | [https://planning.hillingdon.gov.uk/OcellaWeb/viewDocument?file=dv_pl_files%5C38421_APP_2021_4045%5CPages+from+DCS20109-ARUP-DC-CO-XX-RP-S-00001.pdf&module=pl](https://planning.hillingdon.gov.uk/OcellaWeb/viewDocument?file=dv_pl_files%5C38421_APP_2021_4045%5CPages+from+DCS20109-ARUP-DC-CO-XX-RP-S-00001.pdf&module=pl) | 2021 | 2026-12-15 | UK | × 16.4 m |
| c | data centre | Herbata storey height | m | 10.0 | | | sourced | same | regulator | same | 2024-04-30 | 2026-12-15 | IE | Manor Farm 7.0 m derived |
| d | data centre | Herbata MW per hall | MW | 3.75 | | | sourced | Herbata NTS | regulator | same as NTS | 2024-06 | 2026-12-15 | IE | Yondr 10; Manor Farm 8; Crusoe 25 |
| e | data centre | Plant yard beside hall | count | 3 | | | derived | Herbata, Yondr C, Mundells | derived | | | 2026-12-15 | | Roof plant 3; flanking rooms 1 |
| end | data centre | Length at 733 m²/MW, 65 m deep, two storeys: 10/20/30/50/100 MW | m | 56.4 | 112.8 | 563.8 | derived | recommended | derived | | | 2026-12-15 | | 169.2 at 30 MW; 281.9 at 50 MW |
| a | data centre | Iver, Leeds, Northumberland, Elsham, Spain, Portugal, Nordics building dimensions; hall length and width | | | | | No published value found | | | | | 2026-12-15 | | |
