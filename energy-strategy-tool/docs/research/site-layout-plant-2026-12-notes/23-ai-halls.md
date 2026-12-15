> Perplexity's reply, copied word for word on 2026-12-15. Not checked by Claude against the documents. Summary: `../site-layout-plant-2026-12.md`.

# Topic 23: AI halls, Spain and the Nordics

**The tool's 350 m² per MW fits the published AI campuses, which land at about 310 to 460 m² per MW.** Crusoe Abilene gives 310 to 442, Start Campus SIN02 gives 361, and Schneider's liquid-cooled reference design gives 463. I found no length, width and height for any Spanish, Portuguese or Nordic building, and nothing on structural grid. I opened two reference designs (Schneider RD108 and Vertiv RD #020); the rest is from search text. Dates accessed: 15 December 2026.

## (a) AI and high-density projects

Square feet were converted at 0.0929 m² per ft².

| Project | IT MW | Gross floor area | Storeys, cooling | m² per MW (derived) | Source |
|---|---|---|---|---|---|
| Crusoe Abilene, phase 1 (2 buildings) | 206 | 980,000 ft² = 91,045 m² (998,000 ft² in the joint-venture release) | Direct-to-chip liquid and air; 4 halls of 25 MW per building | 91,045 ÷ 206 = 442 | Crusoe  [crusoe](https://www.crusoe.ai/resources/newsroom/crusoe-expands-ai-data-center-campus-in-abilene-to-1-2-gigawatts); JV release  [crusoe](https://www.crusoe.ai/resources/newsroom/crusoe-blue-owl-capital-primary-digital-joint-venture) |
| Crusoe Abilene, 8 buildings | 1,200 | About 4 million ft² = 371,612 m² | Same | 371,612 ÷ 1,200 = 310 | Crusoe  [crusoe](https://www.crusoe.ai/resources/newsroom/crusoe-expands-ai-data-center-campus-in-abilene-to-1-2-gigawatts) |
| Microsoft Fairwater Wisconsin | Phase 1 peak power about 400 MW (not IT) | 1.2 million ft² = 111,484 m², 3 buildings | Closed-loop liquid cooling | 111,484 ÷ 400 = 279 per MW of peak power | Data Center Frontier  [datacenterfrontier](https://www.datacenterfrontier.com/hyperscale/article/55317925/inside-microsofts-global-ai-infrastructure-the-fairwater-blueprint-for-distributed-supercomputing) |
| Microsoft Fairwater Atlanta | 636 (Epoch estimate) | Over 1 million ft² = 92,903 m², two storeys | Closed-loop liquid cooling; 140 kW racks | 92,903 ÷ 636 = 146 (the area is a minimum, the MW an estimate) | 10X AI Expo  [10xaiexpo](https://www.10xaiexpo.com/data-centers.html);  [datacentremagazine](https://datacentremagazine.com/news/the-rise-of-the-ai-data-centre-super-compute-sites) |
| Start Campus SIN02, Sines | 180 | About 65,000 m² | Seawater cooling | 65,000 ÷ 180 = 361 | Datacenter Atlas  [datacenter-atlas](https://www.datacenter-atlas.com/pipeline) |
| Nscale Loughton | 50 (to 90) | 17,200 m² three-storey outline (the revised scheme is reported 50% higher; dimensions not read) | Direct liquid cooling | 17,200 ÷ 50 = 344 | Data Centre Watch  [datacentrewatch](https://datacentrewatch.uk/scheme/loughton-nscale/) |

The Abilene release also gives 35,000 ft² (3,252 m²) of white space per building for 100 MW, which is 30.8 kW per m² (derived: 100,000 ÷ 3,252). Building length, width and height for these projects: No published value found. Not found: Narvik, Gävle, Strängnäs (276 MW across three buildings, no area) and Finnish or Danish AI campuses. [datacenter-atlas](https://www.datacenter-atlas.com/pipeline)

## (b) Reference designs for 130 kW racks

| Design | Hall and plant | Derived |
|---|---|---|
| Schneider EcoStruxure RD108 (GB200): 7,392 kW, 48 racks of 132 kW plus 48 networking racks of 22 kW, one hall | IT floor space 510 m²; overall data centre space 3,424 m² | Hall: 510 ÷ 7.392 = 69 m²/MW (14.5 kW/m²); gross-up 3,424 ÷ 510 = 6.7; plant and other space (3,424 − 510) ÷ 7.392 = 394 m²/MW; overall 463 m²/MW  [download.se](https://download.se.com/files?p_enDocType=Application+Notes&p_File_Name=RD108DSR7-GB200.pdf) |
| Vertiv Reference Design #020: 6,912 kW IT, 7 MW solution, 48 racks of 130 kW, 72% liquid and 28% air | Floor areas not given |  [vertiv](https://www.vertiv.com/493cf5/globalassets/campaigns/ai-hub/vertiv-reference-design-020-ds-en-na-2024-gr-00109-web.pdf) |
| Vertiv Reference Design #019: 1.2 MW pod, 8 racks of 132 kW | Floor areas not given |  [vertiv](https://www.vertiv.com/493c85/globalassets/documents/ai-hub-reference-design/vertiv-360ai-reference-design---rd0019.pdf) |

Compared with the tool's 10 kW/m² and 3.5 gross-up (350 m²/MW), Schneider's hall is denser (14.5 kW/m²) but its gross-up is nearly twice as large because chillers, UPS and electrical rooms are counted.

## (c) Spain, Portugal and the Nordics

| Building | MW | Size | Source |
|---|---|---|---|
| WSP data centre, Madrid | 30 (four halls of 7.5 MW) | 18,532 m² on two levels; IT rooms 6,800 m² | WSP  [wsp](https://www.wsp.com/es-es/proyectos/centro-datos-30mw-madrid); 18,532 ÷ 30 = 618 m²/MW overall, 227 m²/MW hall (4.4 kW/m²), gross-up 2.7 |
| Edged Madrid-Getafe 1 | 20 | Three storeys; area not given | Edged  [edged](https://www.edged.es/madrid-getafe) |
| Start Campus SIN01, Sines | 14 MW installed at the time, now 37.5 | 21,600 m², single floor | Diário Imobiliário  [diarioimobiliario](https://diarioimobiliario.pt/Concluido-o-primeiro-edificio-do-maior-campus-de-data-centers-da-Europa-em-Sines); 21,600 ÷ 37.5 = 576 m²/MW |
| EcoDataCenter Falun, Sweden | 80 at full build | 35,000 m² total (DCD); site 80,000 m²; wood-built | DCD  [datacenterdynamics](https://www.datacenterdynamics.com/en/news/ecodatacenter-announces-new-facility-in-sweden/); 35,000 ÷ 80 = 437 m²/MW |
| Roding Campus, Chigwell (UK, for scale) | Not stated | 24,000 m², 25 m high | Loughton Town Council agenda  [loughton-tc.gov](https://www.loughton-tc.gov.uk/_UserFiles/Files/_Agendas/209758-10_PLANNING_NEW_AGENDA_-_5_October_2026.pdf) |

Only the Madrid and Sines buildings have a floor area with a storey count, and none has length, width and height from a planning document. Storey height and clear height: the Digital Realty Frankfurt halls have 3 m clear height (Topic 16 ).

## (d) Structural grid

Not searched.

## Searches made

"AI data centre planning GFA MW storeys Nscale Fairwater Sines"; "Vertiv NVIDIA GB200 reference design white space"; "datacenter Sverige Finland Norge Danmark Spanien bruttoarea"; "Crusoe Abilene square feet"; "Nscale Loughton planning GIA"; "Start Campus Sines m² pisos". Opened: Schneider RD108 and Vertiv RD #020.

## Spreadsheet rows

| part | plant_type | item | unit | default | low | high | label | source_name | source_type | url | published | accessed | country | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | data centre | Crusoe Abilene phase 1, area per MW | m²/MW | 442 | | | derived | Crusoe press release | other (operator) | [https://www.crusoe.ai/resources/newsroom/crusoe-expands-ai-data-center-campus-in-abilene-to-1-2-gigawatts](https://www.crusoe.ai/resources/newsroom/crusoe-expands-ai-data-center-campus-in-abilene-to-1-2-gigawatts) | 2025-03-18 | 2026-12-15 | US | 91,045 ÷ 206 |
| 1 | data centre | Crusoe Abilene 8 buildings, area per MW | m²/MW | 310 | | | derived | same | other (operator) | same | 2025-03-18 | 2026-12-15 | US | 371,612 ÷ 1,200 |
| 1 | data centre | SIN02 Sines, area per MW | m²/MW | 361 | | | derived | Datacenter Atlas | other (aggregator) | [https://www.datacenter-atlas.com/pipeline](https://www.datacenter-atlas.com/pipeline) | 2025-10-15 | 2026-12-15 | PT | 65,000 ÷ 180 |
| 1 | data centre | Nscale Loughton, area per MW | m²/MW | 344 | | | derived | Data Centre Watch | other (aggregator) | [https://datacentrewatch.uk/scheme/loughton-nscale/](https://datacentrewatch.uk/scheme/loughton-nscale/) | | 2026-12-15 | UK | 17,200 ÷ 50; outline only |
| 2 | data centre | Schneider RD108 overall space per MW | m²/MW | 463 | | | derived | Schneider RD108 | manufacturer | [https://download.se.com/files?p_enDocType=Application+Notes&p_File_Name=RD108DSR7-GB200.pdf](https://download.se.com/files?p_enDocType=Application+Notes&p_File_Name=RD108DSR7-GB200.pdf) | | 2026-12-15 | | 3,424 ÷ 7.392; opened |
| 2 | data centre | Schneider RD108 hall density | kW/m² | 14.5 | | | derived | same | manufacturer | same | | 2026-12-15 | | 7,392 ÷ 510; gross-up 6.7 |
| 2 | data centre | Schneider RD108 plant space per MW | m²/MW | 394 | | | derived | same | manufacturer | same | | 2026-12-15 | | (3,424 − 510) ÷ 7.392 |
| 3 | data centre | WSP Madrid 30 MW, area per MW | m²/MW | 618 | | | derived | WSP | other (engineer) | [https://www.wsp.com/es-es/proyectos/centro-datos-30mw-madrid](https://www.wsp.com/es-es/proyectos/centro-datos-30mw-madrid) | 2025-06-16 | 2026-12-15 | ES | 18,532 ÷ 30; two levels; hall 6,800 m² |
| 3 | data centre | EcoDataCenter Falun, area per MW | m²/MW | 437 | | | derived | DCD | press | [https://www.datacenterdynamics.com/en/news/ecodatacenter-announces-new-facility-in-sweden/](https://www.datacenterdynamics.com/en/news/ecodatacenter-announces-new-facility-in-sweden/) | 2022-03-11 | 2026-12-15 | SE | 35,000 ÷ 80 |
| 3 | data centre | Length, width, height for Spanish, Portuguese and Nordic buildings; AI building dimensions | | | | | No published value found | | | | | 2026-12-15 | | |
| 4 | data centre | Structural grid, storey height, clear height | | | | | Not searched | | | | | 2026-12-15 | | |
