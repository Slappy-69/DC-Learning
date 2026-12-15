> Perplexity's reply, copied word for word on 2026-12-15. Not checked by Claude against the documents. Summary: `../site-layout-plant-2026-12.md`.

# Topic 1: gaps between oil-filled transformers, and from transformers to buildings

**IEC 61936-1, FM Global and UK utility specifications agree on the main oil figures.** The clearance steps are 3 m, 5 m, 10 m and 15 m for oil volumes of 1,000, 2,000, 20,000 and 45,000 litres. A less-flammable fluid needs far less. I could not find reliable sizes for 40 MVA and 100 MVA transformers. Dates accessed: 15 December 2026.

## (a) FM Global Data Sheet 5-4

I opened the current FM file, "DS 5-4 Transformers", at the FM site . Its footer reads ©2019–2025. The revision date was not in the text I read, so I cannot state the edition month. The tables are Table 2.3.1.1.1-1 (to buildings, pages 22–23) and Table 2.3.1.3.1-1 (between transformers, page 25). Distances run from the inside edge of the spill containment, not from the tank.

**Which fluid the 10,000 gal limit belongs to:** the 10,000 gal (38 m³) limit applies only to FM Approved less-flammable fluid. Mineral oil has its own limits, at 500 gal and 5,000 gal. My last reply mixed the two, and the tables below separate them.

### Table A. Mineral oil (non-approved liquid)

| Oil volume | To other transformers | To building, 2-hour wall | To building, non-combustible wall | To building, combustible wall |
|---|---|---|---|---|
| Under 500 gal (1.9 m³) | 5 ft (1.5 m) | 5 ft (1.5 m) | 15 ft (4.6 m) | 25 ft (7.6 m) |
| Up to 5,000 gal (19 m³) | 25 ft (7.6 m) | 15 ft (4.6 m) | 25 ft (7.6 m) | 50 ft (15.2 m) |
| Over 5,000 gal (19 m³) | 50 ft (15.2 m) | 25 ft (7.6 m) | 50 ft (15.2 m) | 100 ft (30.5 m) |

Sourced from Table 2.3.1.3.1-1 and Table 2.3.1.1.1-1 . The old-edition figures you queried (7.6 m for 1.9–19 m³, and 15.2 m above 19 m³) match the non-combustible column for the middle band and the combustible column for it, with the transformer-to-transformer column. The old values came from an IEEE-hosted copy of an earlier edition . The current table is the one to use.

### Table B. Less-flammable (FM Approved) fluid

| Case | To other transformers | To building, 2-hour wall | To building, non-combustible wall | To building, combustible wall |
|---|---|---|---|---|
| FM Approved transformer (any volume) | 3 ft (0.9 m) | 3 ft (0.9 m) | 3 ft (0.9 m) | 3 ft (0.9 m) |
| Approved fluid in a non-approved transformer, up to 10,000 gal (38 m³) | 5 ft (1.5 m) | 5 ft (1.5 m) | One value was not legible in my copy | 25 ft (7.6 m) |
| Same, over 10,000 gal (38 m³) | 25 ft (7.6 m) | 15 ft (4.6 m) | One value was not legible in my copy | 50 ft (15.2 m) |

Sourced from Table 2.3.1.1.1-1 and Table 2.3.1.3.1-1 . The FM Approved transformer row shows 3 ft in the building table, and I read it as applying to all three wall types. The one missing value in each approved-fluid row sits in the middle column.

## (b) IEC 61936-1 (EN 61936-1)

I opened the iTeh preview of IEC 61936-1:2010/AMD1:2014, which reprints clause 8.7.2.1 and the new Table 3. G₁ is the clearance to other transformers or to a non-combustible building surface. G₂ is the clearance to a combustible building surface. [cdn.standards.iteh](https://cdn.standards.iteh.ai/samples/17311/217c2112cd97480480fca7eec0b12a53/IEC-61936-1-2010-AMD1-2014.pdf)

| Transformer type | Liquid volume | G₁ (m) | G₂ (m) |
|---|---|---|---|
| Oil (O) | 1,000 to under 2,000 L | 3 | 7.5 |
| Oil (O) | 2,000 to under 20,000 L | 5 | 10 |
| Oil (O) | 20,000 to under 45,000 L | 10 | 20 |
| Oil (O) | 45,000 L and over | 15 | 30 |
| Less flammable (K), no enhanced protection | 1,000 L up to the limit below | 1.5 | 7.5 |
| K, no enhanced protection | Above the limit | 4.5 | 15 |
| K, enhanced protection | Any volume | 0.9 horizontal, 1.5 vertical | Same, to building surface or adjacent transformer |

The K limit is printed as 3,800 L in the preview, but a German paper marks it as corrected to 38,000 L. A Spanish note also gives 38,000 L. FM's 38 m³ agrees, so use 38,000 L (a misprint in the preview is my inference). Enhanced protection means a stronger tank, pressure relief, and protection against low and high fault currents. Transformers under 1,000 L need no special distance. Below those clearances, the standard asks for fire walls, and extinguishing systems may reduce the clearances if the user and supplier agree. [cdn.standards.iteh](https://cdn.standards.iteh.ai/samples/17311/217c2112cd97480480fca7eec0b12a53/IEC-61936-1-2010-AMD1-2014.pdf)

## (c) Fire wall size

| Source | Wall | Height | Length or reach |
|---|---|---|---|
| IEC 61936-1 AMD1, clause 8.7.2.1  [cdn.standards.iteh](https://cdn.standards.iteh.ai/samples/17311/217c2112cd97480480fca7eec0b12a53/IEC-61936-1-2010-AMD1-2014.pdf) | EI 60 between transformers. REI 90 for a building wall if there is no separate wall. | Top of the expansion chamber, or the tank top if none | Width or length of the sump |
| FM DS 5-4, Fig. 2.3.1.3.2-1  | 2-hour barrier between transformers | 0.3 m above pressurised parts (bushings, vents, radiators, tap changer) | 0.6 m beyond them |
| FM DS 5-4, Table 2.3.1.1.1-2, mineral oil over 5,000 gal  | 2-hour barrier to a building | Z = 30.5 m (100 ft) or the building height plus 0.75 m parapet, whichever is less | Y = 15.2 m (50 ft) beyond the containment edge (noncombustible wall); 30.5 m (combustible) |
| SP Energy Networks SUB-03-034, clause 12.10.1  [spenergynetworks.co](https://www.spenergynetworks.co.uk/userfiles/file/SUB-03-034.pdf) | 4-hour wall | 1 m above oil-containing parts | 2 m each side, or return walls |
| HDI risk guideline, Risk Engineering Guideline  [hdi](https://www.hdi.global/globalassets/_local/international/downloads/group_transformers/reg_transformatoren_201130_dt_einzelseiten.pdf) | Wall between transformers | At least 1 m above the transformer and its expansion tank | At least 1 m beyond |

FM's wall dimensions for a smaller-volume or approved-fluid transformer are in the same table (for example X 1.5 m, Y 1.5 m, Z 7.6 m for approved fluid up to 38 m³ at a non-combustible wall) . The HDI document is an insurer's guidance and its host is not official.

## (d) Transformer size and oil volume

I opened few documents with usable sizes. These are tender-specification values from India and a mobile unit, so they are not UK or EU data.

| Rating | Oil | Plan size | Source |
|---|---|---|---|
| 63 MVA, 132/33 kV | 44,200 L (39,340 kg) | Shipping size 6.4 × 3.0 × 4.2 m, 78 t without oil | BHEL tender specification  [bhel](https://www.bhel.com/sites/default/files/63-mva-tender--1601376244.pdf) |
| 63 MVA, 132/33 kV | About 36,000 L | Overall 11.4 × 6.6 × 6.9 m | A Scribd data sheet  [scribd](https://www.scribd.com/document/508852994/GTP-63-MVA-R0-FINAL) |
| 80 / 50 / 31.5 MVA, 132/33 kV | Not read | Maximum overall length × width 5.5 × 6.5 m, 5.0 × 6.0 m, 4.5 × 5.0 m | CEA manual on power transformers  [aptransco.gov](https://www.aptransco.gov.in/documents/154/cea-manual-on-power-transformers.pdf) |

The two 63 MVA rows differ by nearly a factor of two in plan size, because one is the shipping size and the other the installed size with radiators and fittings (inference). I did not open the Electricity North West ES324 specification with its datasheet, which holds the 60 and 90 MVA oil entries blank. [enwl.co](https://www.enwl.co.uk/globalassets/get-connected/cic/icpsidnos/g81-policy/policy-library-documents/plant-and-equipment/es324---132kv-to-lower-voltage-transformers-and-earthing--or-auxiliary-transformers-i9.pdf)

**No published value found** for 40 MVA and 100 MVA oil volume and plan size. Searches: "132/33kV 40 MVA 80 MVA transformer overall dimensions oil quantity litres technical particulars UK DNO"; "132kV 63 MVA power transformer dimensions oil volume litres length width height transport". The results gave tender sheets with blank forms. Do not choose a row from these alone. A 63 MVA unit holds about 36,000–44,000 L, so it falls in the 20,000–45,000 L band (G₁ 10 m); a 100 MVA unit probably crosses 45,000 L (inference, no source).

## (e) National rules

- **UK (England and Wales, Scotland):** SP Energy Networks SUB-03-034 repeats the IEC bands but measures from the bund edge to adjacent oil-containing parts, with 3, 5, 10 and 15 m, and 7.5, 10, 20 and 30 m to combustible buildings. Less-flammable fluid is 0.9 m horizontal and 1.5 m vertical for all volumes. The inner bund face must be at least 1 m clear of oil-containing parts. The National Grid TS 3.01.03 and TS 2.20 specifications set the same method (distance first, then barriers, then deluge). The North Hyde review records that one transformer was built about 30 m from the others for this reason. TS 2.20 asks for 2 m between oil-filled parts and the bund wall, with 0.75 m where the space is used for access. I did not open TS 3.01.03. [spenergynetworks.co](https://www.spenergynetworks.co.uk/userfiles/file/SUB-03-034.pdf)
- **Germany:** DIN EN 61936-1 (VDE 0101-1):2011-11 carries the IEC table, now by liquid volume rather than electrical power, with modified K distances. An Amprion permit fire-protection concept in Saarland cites more than 15 m between transformers over 45,000 L, and more than 30 m to combustible building parts. [dke](https://www.dke.de/de/normen-standards/dokument?id=3022256&type=dke%7Cdokument)
- **Ireland:** Not searched.
- **Netherlands:** Not searched.

## Searches made

"FM Global 5-4 transformers separation distance oil-filled fire wall"; IEC 61936-1 table clearance (three variants); National Grid TS 3.01 / bund separation; 132/33 kV 40 and 80 MVA dimensions; 132 kV 63 MVA dimensions; DIN VDE 0101 Transformatoren Abstand. I opened the FM file, the iTeh IEC preview, and SP SUB-03-034. I did not open the full paid standard.

## Spreadsheet rows

| part | plant_type | item | unit | default | low | high | label | source_name | source_type | url | published | accessed | country | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2 | transformer | Mineral oil, to other transformers, under 1.9 m³ | m | 1.5 | | | sourced | FM DS 5-4 Table 2.3.1.3.1-1 | standard | [https://www.fm.com/FMAApi/data/ApprovalStandardsDownload?itemId=%7B0F6A82B2-9B17-41FD-938F-8D878A0E35F8%7D](https://www.fm.com/FMAApi/data/ApprovalStandardsDownload?itemId=%7B0F6A82B2-9B17-41FD-938F-8D878A0E35F8%7D) | 2019-2025 footer | 2026-12-15 | US | Edition month not shown |
| 2 | transformer | Mineral oil, to other transformers, up to 19 m³ | m | 7.6 | | | sourced | FM DS 5-4 Table 2.3.1.3.1-1 | standard | same | 2019-2025 footer | 2026-12-15 | US | |
| 2 | transformer | Mineral oil, to other transformers, over 19 m³ | m | 15.2 | | | sourced | FM DS 5-4 Table 2.3.1.3.1-1 | standard | same | 2019-2025 footer | 2026-12-15 | US | |
| 2 | transformer | Mineral oil over 19 m³, to non-combustible wall | m | 15.2 | 7.6 | 30.5 | sourced | FM DS 5-4 Table 2.3.1.1.1-1 | standard | same | 2019-2025 footer | 2026-12-15 | US | 7.6 m to 2-hour wall; 30.5 m to combustible |
| 2 | transformer | FM Approved transformer, to other transformers or building | m | 0.9 | | | sourced | FM DS 5-4 Table 2.3.1.3.1-1 | standard | same | 2019-2025 footer | 2026-12-15 | US | Any volume |
| 2 | transformer | Approved fluid in non-approved tank, over 38 m³, to other transformers | m | 7.6 | 1.5 | 7.6 | sourced | FM DS 5-4 Table 2.3.1.3.1-1 | standard | same | 2019-2025 footer | 2026-12-15 | US | 1.5 m up to 38 m³ |
| 2 | transformer | G1, oil 20,000 to 45,000 L | m | 10 | 3 | 15 | sourced | IEC 61936-1 AMD1 Table 3 | standard | [https://cdn.standards.iteh.ai/samples/17311/217c2112cd97480480fca7eec0b12a53/IEC-61936-1-2010-AMD1-2014.pdf](https://cdn.standards.iteh.ai/samples/17311/217c2112cd97480480fca7eec0b12a53/IEC-61936-1-2010-AMD1-2014.pdf) | 2014-02 | 2026-12-15 | International | 3 m at 1,000 L, 15 m at 45,000 L and over |
| 2 | transformer | G2, oil 20,000 to 45,000 L, to combustible building | m | 20 | 7.5 | 30 | sourced | IEC 61936-1 AMD1 Table 3 | standard | same | 2014-02 | 2026-12-15 | International | |
| 2 | transformer | G1, K fluid up to 38,000 L | m | 1.5 | | | sourced | IEC 61936-1 AMD1 Table 3, corrected value | standard | [https://www.tugraz.at/fileadmin/user_upload/tugrazExternal/4778f047-2e50-4e9e-b72d-e5af373f95a4/files/lf/Session_D5/452_LF_Pagger.pdf](https://www.tugraz.at/fileadmin/user_upload/tugrazExternal/4778f047-2e50-4e9e-b72d-e5af373f95a4/files/lf/Session_D5/452_LF_Pagger.pdf) | | 2026-12-15 | International | 4.5 m above 38,000 L; preview prints 3,800 L |
| 2 | transformer | K fluid with enhanced protection, horizontal | m | 0.9 | | | sourced | IEC 61936-1 AMD1 Table 3 | standard | [https://cdn.standards.iteh.ai/samples/17311/217c2112cd97480480fca7eec0b12a53/IEC-61936-1-2010-AMD1-2014.pdf](https://cdn.standards.iteh.ai/samples/17311/217c2112cd97480480fca7eec0b12a53/IEC-61936-1-2010-AMD1-2014.pdf) | 2014-02 | 2026-12-15 | International | Vertical 1.5 m |
| 2 | transformer | Fire wall extent beyond tank (SPEN) | m | 2 | | | sourced | SP SUB-03-034 clause 12.10.1 | regulator | [https://www.spenergynetworks.co.uk/userfiles/file/SUB-03-034.pdf](https://www.spenergynetworks.co.uk/userfiles/file/SUB-03-034.pdf) | | 2026-12-15 | UK | 1 m above; 4-hour wall |
| 2 | transformer | FM wall beyond pressurised parts | m | 0.6 | | | sourced | FM DS 5-4 section 2.3.1.3.2 | standard | [https://www.fm.com/FMAApi/data/ApprovalStandardsDownload?itemId=%7B0F6A82B2-9B17-41FD-938F-8D878A0E35F8%7D](https://www.fm.com/FMAApi/data/ApprovalStandardsDownload?itemId=%7B0F6A82B2-9B17-41FD-938F-8D878A0E35F8%7D) | 2019-2025 footer | 2026-12-15 | US | 0.3 m above |
| 1 | transformer | 63 MVA 132/33 kV oil volume | L | 44200 | 36000 | 44200 | sourced | BHEL tender specification | press/other: tender document | [https://www.bhel.com/sites/default/files/63-mva-tender--1601376244.pdf](https://www.bhel.com/sites/default/files/63-mva-tender--1601376244.pdf) | | 2026-12-15 | India | Shipping size 6.4 × 3.0 × 4.2 m |
| 1 | transformer | 63 MVA overall size | m | 11.4 | | | sourced | GTP 63 MVA data sheet | other (hosted on Scribd) | [https://www.scribd.com/document/508852994/GTP-63-MVA-R0-FINAL](https://www.scribd.com/document/508852994/GTP-63-MVA-R0-FINAL) | 2025-09-06 | 2026-12-15 | India | 6.6 wide × 6.9 high |
| 1 | transformer | 40 and 100 MVA oil and size | | | | | No published value found | | | | | 2026-12-15 | | Searches listed above |
