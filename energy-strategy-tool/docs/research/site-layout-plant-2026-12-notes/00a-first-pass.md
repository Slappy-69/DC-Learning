> Perplexity's reply, copied word for word on 2026-12-15. Not checked by Claude against the documents. Summary: `../site-layout-plant-2026-12.md`.
>
> First pass, very shallow. Read the later topics first.

# Research report: partial pass on energy-plant dimensions and spacing

**This pass covers only part of the brief.** It gives sourced unit dimensions for four plant types and one battery spacing rule. It also lists the permit drawings to measure next. I did not measure any whole-yard layout, so no yard m² per MW is established. Every other item below is "No published value found" in this pass. That means I did not search for it, not that no value exists. Dates accessed are 15 December 2026.

## Part 1. Unit sizes found

| Plant | Item | Value | Label | Source |
|---|---|---|---|---|
| High-speed gas | J620 genset, 3.3 MW | 9,500 × 2,200 × 3,000 mm | sourced | Jenbacher J620 page, 21 Oct 2026  [jenbacher](https://www.jenbacher.com/en/gas-engines/type-6/j620/) |
| High-speed gas | J612–J624 container package | 12,000–20,500 × 3,000–6,000 × 3,800–15,000 mm | sourced | Jenbacher J620 page  [jenbacher](https://www.jenbacher.com/en/gas-engines/type-6/j620/) |
| High-speed gas | J624 genset | 12,800 × 2,500 × 3,100 mm | sourced | Jenbacher Type 6 sheet  [jenbacher](https://www.jenbacher.com/wp-content/uploads/2025/05/IJB_ETS_A4_NU_T6_Bangladesch_HH_2026_Screen_IJB-126006-EN-HH_RZ.pdf) |
| High-speed gas | J620 container for a Dublin project (DUB15) | 17,500 × 4,000 × 7,700 mm, 94 t | sourced | Irish EPA licence file  [leap.epa](https://leap.epa.ie/docs/ea14b37e-d0ec-47e1-b289-ac785224a3e5.pdf) |
| High-speed gas | DUB15 container footprint per MWe | 17.5 × 4.0 = 70 m². 70 ÷ 3.3 ≈ 21 m²/MWe | derived | Same source, with the 3.3 MW rating from  [jenbacher](https://www.jenbacher.com/en/gas-engines/type-6/j620/) |
| Medium-speed gas | Wärtsilä 34SG engine-hall spacing | 5,400 mm centre to centre. Sets are grouped in threes with common exhaust headers. | sourced | W34SG product guide, a Scribd copy  [scribd](https://www.scribd.com/doc/131216152/W34SG-Global-ProductGuide) |
| Turbine | LM2500XPRESS generator (6 units, 35 MWe each, ESB North Wall) | 27.7 m long × 10.75 m wide × 11 m high | sourced | Irish EPA file  [epawebapp.epa](https://epawebapp.epa.ie/licences/lic_eDMS/090151b2808412d9.pdf) |
| Turbine | Control house | 6.76 × 2.62 × 3.39 m | sourced | Irish EPA file  [epawebapp.epa](https://epawebapp.epa.ie/licences/lic_eDMS/090151b2808412d9.pdf) |
| Turbine | Gas compressor (3 for 6 units) | 16.1 × 2.43 × 3.14 m | sourced | Irish EPA file  [epawebapp.epa](https://epawebapp.epa.ie/licences/lic_eDMS/090151b2808412d9.pdf) |
| Turbine | Generator footprint per MWe | 27.7 × 10.75 = 297.8 m². 297.8 ÷ 35 ≈ 8.5 m²/MWe, unit only | derived | Same source |
| Battery | Tesla Megapack 2 XL | 8,800 × 1,650 × 2,785 mm, up to 38,100 kg | sourced | Tesla system specification  [www4.erie](https://www4.erie.gov/sardinia/sites/www4.erie.gov.sardinia/files/2026-12/13b-megapack_2_xl_system_specification.pdf) |
| Battery | Back-to-back gap | 460 mm recommended. 230 mm with prior Tesla review. | sourced | Tesla system specification  [www4.erie](https://www4.erie.gov/sardinia/sites/www4.erie.gov.sardinia/files/2026-12/13b-megapack_2_xl_system_specification.pdf) |
| Battery | Footprint per unit | 8.8 × 1.65 = 14.5 m² | derived | Same source |

- **Jenbacher containers:** the J620 container comes in a 2-container or 3-container layout. The 3-container layout stacks the ventilation module on top. That is why the height reaches about 7.5 m.
- **Footprint check:** the 21 m²/MWe for the J620 container is well below the tool's 200 m²/MWe. That is expected, because it covers the container only. It excludes the radiators, stacks, transformer, roads and clearances. The 200 m²/MWe figure can only be tested against whole-yard measurements.
- **Turbine check:** the 8.5 m²/MWe is likewise unit only. The tool's 120 m²/MWe cannot be confirmed or rejected from it.
- **Batteries:** the Megapack energy rating per unit is not in the material I read. I could not check the 50 m²/MWh figure.

## Part 2. Spacing rules found

| Rule | Value | Country | Source |
|---|---|---|---|
| Gap between battery units | At least 3 ft (0.9 m), unless fire testing shows a smaller gap is safe | International standard (US-origin) | NFPA 855 interim amendment  [nfpa](https://www.nfpa.org/api/files?path=/files/AboutTheCodes/855/TIA_855_23_1.pdf), second draft report  [docinfofiles.nfpa](https://docinfofiles.nfpa.org/files/AboutTheCodes/855/855_SDR_A2025.pdf) |
| Battery to occupied buildings | 30 m before mitigation. This is the tool's present value, from the UK fire chiefs' guidance, which I did not re-check. | UK | Prior research, not re-checked |

NFPA 855 is a US standard. In Europe it is a reference, not law. All other Part 2 items are not researched in this pass. That covers NFPA 37, NFPA 30 and FM Global. It also covers IEC 61936-1, IGEM, Approved Document B, BR 187, AwSV and PGS 15 and 37.

## Part 3. Real campuses and drawings to measure

These are published layout drawings that I identified but have not measured.

- **Pure Data Centre, Manchester (LON1B1):** it is adding 40 gas engines of 3.3 MW each, on the west side of building LON1B1. The drawings are PURE/B047734/GEN/01 and "GA Proposed Site Plan (East and West) – Phase 02". Source: Environment Agency permit variation, September 2023. This is a Manchester-area site, not the Dublin Pure DC site named in the brief. [consult.environment-agency.gov](https://consult.environment-agency.gov.uk/psc/nw2-7ba-pdcg-group-services-limited-v002/supporting_documents/Application%20Variation%20Environmental%20Risk%20Assessment%20V002%20%20190923.pdf)
- **Ridgeway Data Centre, Iver (Amazon):** the application has site drawings in Appendix 01, with a Site Layout and Emissions Point Plan. Each generator has its own flue terminating at 25 m, and the flues sit close together. [consult.environment-agency.gov](https://consult.environment-agency.gov.uk/psc/sl0-9jq-amazon-data-services-uk-limited-epr-a001/supporting_documents/application-bespoke-a001-2324033-bat-v3-10062026pdf)
- **Avonmouth Data Centre:** the May 2026 permit application includes a Drawing 002 Site Layout Plan and an Appendix B with engine specifications. [consult.environment-agency.gov](https://consult.environment-agency.gov.uk/psc/bs11-0yu-avonmouth-data-centre-limited/supporting_documents/contents-pagepdf)
- **Yondr, Slough:** the drawing reference is LON1X0-SBR-A1-00-DR Y-0100. [consult.environment-agency.gov](https://consult.environment-agency.gov.uk/psc/sl2-5ds-yondr-group-limited/supporting_documents/Application%20Bespoke%20RFI%20Response%20Letter%20%2005052023.pdf)
- **ESB North Wall, Dublin:** a six-unit LM2500XPRESS layout, with the equipment list above. [epawebapp.epa](https://epawebapp.epa.ie/licences/lic_eDMS/090151b2808412d9.pdf)
- **Not found:** Winthrop, Equinix DB5, Green Mountain, KMW, Microsoft Sweden, Crusoe and xAI.

## Part 4. Drawing guide from the sourced sizes

| Plant | Element | Shape | Dimensions | Position |
|---|---|---|---|---|
| High-speed gas | Genset container | Rectangle | About 17.5 × 4.0 m | Rows side by side. The pitch is not found. |
| Medium-speed gas | Engine bay | Rectangle per engine | 5.4 m pitch | Groups of three, with a shared exhaust header |
| Turbine | Generator block | Rectangle | 27.7 × 10.75 m | Control house 6.76 × 2.62 m beside it |
| Battery | Megapack | Rectangle | 8.8 × 1.65 m | Rows, 0.9 m side gap, 0.46 m back to back |

No sourced values exist yet for stacks, bunds, transformer fire walls, skids, fences or fuel tanks.

## Part 5. Building

No published value found. I did not search for it.

## Summary against the tool's current values

| Tool value | Found | Recommendation |
|---|---|---|
| High-speed gas, 200 m²/MWe | Container alone is about 21 m²/MWe. No whole-yard figure. | Keep the value until yards are measured |
| Turbine, 120 m²/MWe | Generator alone is about 8.5 m²/MWe. No whole-yard figure. | Keep the value until yards are measured |
| Battery, 50 m²/MWh | Megapack footprint is 14.5 m². Energy per unit not found. | Keep the value; use the sourced gaps for the drawing |
| Medium-speed engine pitch | 5.4 m centre to centre | Use 5.4 m |
| Battery gap | 0.9 m, and 0.46 m back to back | Use these |
| All other values | Not tested | Keep, still judgement |

## Questions for the owner

- Should the next pass measure the Pure, Ridgeway, Avonmouth and Yondr drawings first? Assumption taken: yes.
- Do you want US-origin standards such as NFPA 855 as the default, with national rules overriding them where they exist? Assumption taken: yes, as the more cautious reading.

## Spreadsheet table

| part | plant_type | item | unit | default | low | high | label | source_name | source_type | url | published | accessed | country | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | high-speed gas | J620 genset length | mm | 9500 | | | sourced | Jenbacher J620 | manufacturer | [https://www.jenbacher.com/en/gas-engines/type-6/j620/](https://www.jenbacher.com/en/gas-engines/type-6/j620/) | 2026-10-21 | 2026-12-15 | EU | 2,200 wide, 3,000 high |
| 1 | high-speed gas | J620 container (DUB15) | mm | 17500 | 12000 | 20500 | sourced | Irish EPA licence file | regulator | [https://leap.epa.ie/docs/ea14b37e-d0ec-47e1-b289-ac785224a3e5.pdf](https://leap.epa.ie/docs/ea14b37e-d0ec-47e1-b289-ac785224a3e5.pdf) | 2021-09-10 | 2026-12-15 | IE | 4,000 wide, 7,700 high; the range is the manufacturer's container length |
| 1 | medium-speed gas | W34SG engine pitch | mm | 5400 | | | sourced | W34SG product guide (Scribd copy) | manufacturer | [https://www.scribd.com/doc/131216152/W34SG-Global-ProductGuide](https://www.scribd.com/doc/131216152/W34SG-Global-ProductGuide) | 2025-05-27 | 2026-12-15 | | Copy hosted by a third party |
| 1 | turbine | LM2500XPRESS generator length | m | 27.7 | | | sourced | ESB North Wall EPA file | regulator | [https://epawebapp.epa.ie/licences/lic_eDMS/090151b2808412d9.pdf](https://epawebapp.epa.ie/licences/lic_eDMS/090151b2808412d9.pdf) | | 2026-12-15 | IE | 10.75 wide, 11 high |
| 1 | battery | Megapack 2 XL width | mm | 8800 | | | sourced | Megapack 2 XL specification | manufacturer | [https://www4.erie.gov/sardinia/sites/www4.erie.gov.sardinia/files/2026-12/13b-megapack_2_xl_system_specification.pdf](https://www4.erie.gov/sardinia/sites/www4.erie.gov.sardinia/files/2026-12/13b-megapack_2_xl_system_specification.pdf) | | 2026-12-15 | | 1,650 deep, 2,785 high |
| 1 | battery | Back-to-back gap | mm | 460 | 230 | 460 | sourced | Megapack 2 XL specification | manufacturer | same as above | | 2026-12-15 | | 230 mm only with prior Tesla review |
| 2 | battery | Unit-to-unit gap | m | 0.9 | | | sourced | NFPA 855 interim amendment | standard | [https://www.nfpa.org/api/files?path=/files/AboutTheCodes/855/TIA_855_23_1.pdf](https://www.nfpa.org/api/files?path=/files/AboutTheCodes/855/TIA_855_23_1.pdf) | | 2026-12-15 | US | Smaller gap allowed with fire testing |
