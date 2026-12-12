# H1: source check of the building designer's defaults (work package 43)

- **What:** every default of the "Data centre building block" artifact (now `app/src/engine/building.js`) checked against its source before the build, as the owner decided on 2026-12-08 (OPEN-QUESTIONS 294, decision D).
- **Who:** Claude Haiku (verifier), 2026-12-10, from a list of 13 links and 6 unlinked claims prepared by the builder (Claude Opus 5.5). The Haiku check opened each link once and searched the unlinked claims once each. The builder then downloaded the Poyle statement, which was over the check's 10 MB limit, and read it.
- **Access date:** 2026-12-10 for every link.
- **Result in the code:** `CHECK` and `CHECK_AI` in `building.js`, read by `buildingRecord(key, preset)`; shown beside every input in the Site tab ("Source"). Node test 110 checks that every default has a result and a project label.

## How the labels follow

- A sourced or calculated default whose figure (or a range that holds it) was found at the link: **"sourced — not independently checked"**, with the link and the access date. The owner has not approved these yet, so no approval date is recorded.
- Every other sourced, calculated or example value: **"indicative — unverified"**, with what the check found.
- Inference and judgement: **"judgement"**, with the artifact's reason (and the check's note where a link was opened).
- None is presented as verified.

## Results, cloud preset (the AI preset's own records below)

| Input | Artifact's label | Result | What was found |
|---|---|---|---|
| IT load of one building | Sourced | main inputs | Taken from each phase in the main inputs. RICS has a 30 MW worked example; the 20 to 72 MW range was not found. |
| IT load per hall | Calculated | **different** | Herbata gives no figure per hall; 180 MW over at most 44 halls is 4.1 MW or more per hall, not 3.75. CyrusOne LON6: "ten 9 MW data halls" (found). |
| White space density | Sourced | found | RICS (10 July 2024): "typically 2,500–4,000W/m2 of net data hall space". LON6's 3.0 is arithmetic (90 MW over 30,000 m² of "technical space"). |
| Gross floor ÷ white space | Sourced | found | RICS: net hall "generally 40–50% of the gross internal area" (a gross-up of 2.0 to 2.5). LON6's 2.1 was not found. |
| Storeys | Sourced | found | Herbata: "6 no. two storey data centre buildings" on "a greenfield site" (p6). |
| Floor-to-floor height | Sourced | partly | RICS: "8–9m between the structural floor slab and the structural ceiling or soffit" (clear height, not floor to floor); Herbata: data hall parapet 18 m over two storeys. |
| Roof plant above the parapet | Sourced | not checked | No link; the planning articles searched refused automated reading. |
| Building depth | Sourced | found | Aungierstown: "292.2m in length by some 65.2m in width" (p4). |
| Offices, entrance, welfare, loading | Sourced | partly | Herbata: admin block "approx. 90m x 15m" (p28); the 9.2 % share is not stated. |
| Generator set rating | Sourced | not reachable | Didcot permit summary: 404. |
| Generator levels | Sourced | partly | Poyle: "The generator units are located in a 3-storey gantry structure" (found by the builder); Didcot and Iron Mountain links failed. |
| Minimum flue height | Sourced | not reachable | Didcot: 404. |
| Fuel held on site; of which in belly tanks | Sourced | not reachable | Iron Mountain operations report: 404. |
| Fuel use at full load | Calculated | not reachable | The KD3500-E data sheet refused automated reading (403). Search excerpts (not checked) give about 252 to 258 L/MWh, not 272; (272 + 256) ÷ 2 is 264, not 265. The mtu figure was not found. |
| Installed heat rejection ÷ IT load | Sourced | not reachable | Schneider RD99: redirect, then 404. |
| Heat rejection unit capacity | Sourced | found | Airedale TurboChill DCS: "Nominal cooling (gross) kW … 1600" (model TCF24R24G). |
| Unit length | Sourced | found | 14,385 mm on the page, labelled "Width L". |
| Unit width | Sourced | **partly** | 2,900 mm is on the page but labelled "Depth H": it may be the height, not the width. **For the owner:** if the unit is narrower, more units fit on the roof. |
| Floor area per parking space | Calculated | not checked | No link, no search. |
| Clear gap between blocks | Inference | partly | NFCC: 3.7 m road between kerbs for pumps and high-reach appliances (found); the 6.2 m high-reach strip was not found. |
| Fence zone | Sourced | found | Poyle: "an anti-climb perimeter fence, with a 3-meter no-build buffer on each side" (found by the builder). |
| Boundary setback | Sourced | found | South Dublin County Council: "a minimum 10m vegetated riparian buffer from the top of the riverbank" (hydromorphological assessment guidance, December 2023, p3): https://www.sdcc.ie/en/devplan2022/adopted-plan/environmental-reports/hydromorphological-assessment-guidance-note.pdf |
| Land per entrance | Inference | partly | The Poyle gatehouse area (37 m²) was not found in part 2 of the statement. |
| Grid import ÷ IT load | Calculated | partly | LON6: "160 MVA" for "90 MW" (1.78, arithmetic); Pure DC Park Royal: "70MVA" for "56MW" (1.25, arithmetic; bebeez.eu); VIRTUS Saunderton not searched. |
| Campus IT load; site area | Your input | main inputs | From the main inputs. |
| On-site substation | Your input | found | Aungierstown: "c. 0.9163 hectares", "110kV Gas Insulated Switchgear (GIS)", "two transformers" (p1). Kept "indicative — unverified" because the artifact labels it an example value. |

Every other cloud default is inference or judgement with no link: labelled "judgement" with the artifact's reason.

## Results, AI preset (where it differs)

| Input | Artifact's label | Result | What was found |
|---|---|---|---|
| IT load of one building | Sourced | main inputs | From the main inputs. Start Campus SIN02: "180 MW IT Power. Three 60 MW data halls." (found); Pure DC: 56 MW of IT on the site, not per building; Quest Park not found. |
| IT load per hall | Sourced | not reachable | Schneider blog: 403. |
| White space density | Calculated | not reachable | Schneider RD99: 404. |
| Electrical share of the grey space | Inference | found | w.media: "the electrical infrastructure serving them measured 9.6 metres" and "a further six to seven metres of mechanical infrastructure". |
| Installed heat rejection ÷ IT load | Sourced | not reachable | Schneider blog: 403. |
| Dry cooler capacity, length, width, height | Inference / Sourced | not reachable | Supermicro data sheet: refused automated reading (over 10 MB for the check; 403 for the builder's download). |
| Grid import ÷ IT load | Calculated | not checked | No link, no search. |

## Counts

| Project label | Cloud | AI |
|---|---|---|
| sourced — not independently checked | 8 | 4 |
| indicative — unverified | 19 | 22 |
| judgement | 28 | 29 |

## Links that failed on 2026-12-10

Didcot permit summary (404); Iron Mountain operations report (404); Schneider RD99 (404 after a redirect); Schneider blog (403); Supermicro dry cooler data sheet (too large for the check, 403 to a download); Rehlko KD3500-E data sheet (403); DatacenterDynamics article on Segro (403).

## For the owner

1. Six links no longer work or refuse automated reading. Their defaults stay "indicative — unverified" until a working source is found.
2. Herbata's 3.75 MW per hall is not in the document (4.1 MW or more by arithmetic). The 4 MW default is unchanged.
3. The Airedale unit's 2.9 m may be its height, not its width.
4. The fuel use (265 L/MWh) may be high: search excerpts suggest 252 to 258 L/MWh for the KD3500-E.

No default was changed by the check: the figures stay as the artifact has them, flagged and labelled.
