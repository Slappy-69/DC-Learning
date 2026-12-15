> Perplexity's reply, copied word for word on 2026-12-15. Not checked by Claude against the documents. Summary: `../site-layout-plant-2026-12.md`.
>
> **Corrected later:** the FM Global transformer gaps here mix two kinds of oil (Topic 1 has the right tables).

# Continuation: filling the gaps from the first two passes

**The earlier report was complete for what it covered. This pass adds rules for transformers, Dutch batteries, dry coolers and noise distances.** Gas reception, German and Irish rules, NFPA 37 and NFPA 30 are still open. Sources were accessed on 15 December 2026.

## Part 1 additions

### Item 10. Dry-cooler clearances

Evapco publishes the clearances D₁–D₈ for its eco-Air dry and adiabatic coolers. D₁, D₅ and D₇ are end-to-wall gaps. D₂, D₆ and D₈ are side-to-wall gaps. [evapco](https://www.evapco.com/sites/evapco.com/files/2026-02/EAEQPTLYT26_WEB.pdf)

- **2018 metric bulletin:** one table lists 0.9 m (D₁), 1.5 m (D₂), 1.8 m (D₃) and 3 m (D₄) for "all units". It sits next to a heading for V-configuration units, so I cannot tell which models it covers. This is sourced, but model-specific. [evapco](https://www.evapco.eu/sites/evapco.eu/files/2018-02/EVAPCO%20eco-Air%20Equipment%20Layout%20Bulletin%20320-E_0218_0.pdf)
- **June 2023 Asia bulletin:** flat units show 1.8 m and 0.9 m values in the same table. [evapcoasia](https://www.evapcoasia.com/sites/evapcoasia.com/files/2024-02/Bulletin%20320B_eco-Air%20Layout(202306).pdf)
- **2023 imperial manual:** a flat 6 ft-wide unit lists 6 ft, 3 ft, 3 ft, 6 ft, 6 ft, 3 ft, 3 ft, 3 ft and 3 ft for D₁ to D₉. [evapco](https://www.evapco.com/sites/evapco.com/files/2023-02/eco-Air%20Equipment%20Layout%20Manual.pdf)

The manuals ask for larger gaps where possible . For the tool, use about 1.8 m between ends and 0.9 m at sides as a cautious default (assumption taken). The drawn gap between coolers should follow the model chosen. Parker's HDC manual also asks for minimum distances between several units, especially in windy sites .

### Item 5. Battery layouts under PGS 37-1 (Netherlands)

The Dutch guideline PGS 37-1, version 1.0 of December 2023, sets internal distances for lithium energy storage systems (EOS). [publicatiereeksgevaarlijkestoffen](https://publicatiereeksgevaarlijkestoffen.nl/publicaties/online/pgs-37-1/2023/1-0-december-2023)

| Item | Value | Label |
|---|---|---|
| Side by side | 1.0 m minimum | sourced  [publicatiereeksgevaarlijkestoffen](https://publicatiereeksgevaarlijkestoffen.nl/publicaties/online/pgs-37-1/2023/1-0-december-2023) |
| End to end (in line) | 2.5 m minimum | sourced  [repository.officiele-overheidspublicaties](https://repository.officiele-overheidspublicaties.nl/Bijlagen/TerInzageLegging/2026/til-2026-17226/1/bijlage/22_2025W1324_rap_PGS-37_1_Checklist_Rengineers_Barneveld.pdf) |
| Between groups ("EOS-parken") | 5 m minimum | sourced  [publicatiereeksgevaarlijkestoffen](https://publicatiereeksgevaarlijkestoffen.nl/publicaties/online/pgs-37-1/2023/1-0-december-2023) |
| Group size for these distances | Up to 6 systems | sourced  [repository.officiele-overheidspublicaties](https://repository.officiele-overheidspublicaties.nl/Bijlagen/TerInzageLegging/2026/til-2026-17226/1/bijlage/22_2025W1324_rap_PGS-37_1_Checklist_Rengineers_Barneveld.pdf) |
| To a boundary, other building or flammable object | 5–10 m: 30 minutes of fire resistance; 10 m or more: no requirement | sourced  [kwsseuren](https://kwsseuren.nl/pgs-37-1) |

A March 2026 consultation on putting these rules into law gives a table by MWh and cell type (5 m for lithium iron phosphate and 10 m for nickel-manganese-cobalt at one stated size; 10 m for both at 2 MWh). I read only part of that table, so I do not use it as a rule. The PGS secondary websites are not official hosts. The RIVM method is the government reference. [solarmagazine](https://solarmagazine.nl/nieuws-zonne-energie/i43343/consultatie-gestart-voor-wettelijke-verankering-veiligheidsrichtlijnen-batterijen)

## Part 2 additions

### Transformers (FM Global DS 5-4)

| Rule | Value | Label | Source |
|---|---|---|---|
| FM-approved transformers, gap between units | 0.9 m (3 ft) | sourced | FM DS 5-4  [fm](https://www.fm.com/FMAApi/data/ApprovalStandardsDownload?itemId=%7B0F6A82B2-9B17-41FD-938F-8D878A0E35F8%7D) |
| Non-approved units, up to 10,000 gal (38 m³) | 1.5 m (5 ft) | sourced |  [fm](https://www.fm.com/FMAApi/data/ApprovalStandardsDownload?itemId=%7B0F6A82B2-9B17-41FD-938F-8D878A0E35F8%7D) |
| Non-approved units, over 10,000 gal (38 m³) | 7.6 m (25 ft) | sourced |  [fm](https://www.fm.com/FMAApi/data/ApprovalStandardsDownload?itemId=%7B0F6A82B2-9B17-41FD-938F-8D878A0E35F8%7D) |
| Gap to a building wall with a 3-hour barrier | At least 1.5 m (5 ft), barrier as tall and wide as FM Table 2 | sourced |  [fm](https://www.fm.com/FMAApi/data/ApprovalStandardsDownload?itemId=%7B0F6A82B2-9B17-41FD-938F-8D878A0E35F8%7D) |
| Oil quantity bands (older edition) | 7.6 m for 1.9–19 m³; 15.2 m above 19 m³ | sourced |  [ewh.ieee](https://ewh.ieee.org/cmte/substations/sce0/wge3/FMDS0504.pdf) |
| Transformer to wall (access and ventilation) | At least 0.9 m (3 ft) | sourced |  [fm](https://www.fm.com/FMAApi/data/ApprovalStandardsDownload?itemId=%7B0F6A82B2-9B17-41FD-938F-8D878A0E35F8%7D) |
| Oil capacity above 380 L | Separate by 3-hour fire barriers | sourced |  [ewh.ieee](https://ewh.ieee.org/cmte/substations/sce0/wge3/FMDS0504.pdf) |

The older edition is hosted on an IEEE page, and the distances in it may differ from the current datasheet. The current datasheet's Table 2.3.1.3.1-1  applies. FM Global is a US insurer standard. It is not law in the UK, Ireland, the Netherlands or Germany. I did not find IEC 61936-1. [fm](https://www.fm.com/FMAApi/data/ApprovalStandardsDownload?itemId=%7B0F6A82B2-9B17-41FD-938F-8D878A0E35F8%7D)

### Building separation (UK)

Approved Document B measures the gap to a boundary, not to another building. Two methods work above 1 m from the boundary, and BR 187 gives the more precise one . A 6 m high × 30 m wide rectangle with up to 40% unprotected area needs 6.5 m or 3.5 m, depending on use . So the 15 m gap between your buildings is more cautious than the minimum a boundary calculation would need for one building (inference). It stays a default, not a rule.

### Distances to dwellings (real examples, not rules)

- Colt Hayes, London: the nearest residential receptor is 220 m south-east of the site centre. [planning.hillingdon.gov](https://planning.hillingdon.gov.uk/OcellaWeb/viewDocument?file=dv_pl_files%5C38421_APP_2025_920%5CRFE-0351-24-06-04+Phase+1+-+Planning+Conditions+23+and+24.pdf&module=pl)
- A UK bespoke gas-engine permit: nearest homes are about 455 m north-east. [assets.publishing.service.gov](https://assets.publishing.service.gov.uk/media/5c1b6130e5274a46670520b8/Decision_Document.pdf)
- Irish EPA licence P1210-01 (three on-site energy centres): about 600 m and 820 m, and about 1 km. [leap.epa](https://leap.epa.ie/docs/35af6554-4312-4676-9885-74402c1f39a8.pdf)

Noise studies decide the real distance. These show typical separations only (labelled sourced as facts about those sites).

## Updated summary

| Tool value | Found | Recommendation |
|---|---|---|
| Battery gap between units | 0.9 m (NFPA 855); 1.0 m side and 2.5 m in line (NL) | 1.0 m side, 2.5 m end to end |
| Gap between battery groups | 5 m (NL) | Add 5 m |
| Battery to buildings | 30 m (UK); 5–10 m (NL, by fire resistance) | Keep 30 m as the cautious value |
| Transformer to transformer | 0.9–7.6 m by type and oil volume | Use 7.6 m, or a fire wall |
| Dry cooler gaps | 0.9–1.8 m, model-specific | Use 1.8 m end, 0.9 m side |
| Noise setback | 220–820 m at real sites | Show as a typical range |
| Others | Unchanged | Unchanged |

## Still open (No published value found)

I did not search these: gas reception (IGEM), ATEX zones, NFPA 37, NFPA 30, German AwSV and Industriebaurichtlinie, Irish rules, double-stacked generator drawings, stack groupings, Part 3 projects beyond those listed, and Part 5.

## Questions for the owner

- Should the tool use the Dutch 5 m battery distance, or only the UK 30 m?
- Is the transformer gap 7.6 m with no fire wall acceptable, or should every transformer have a wall?

## Spreadsheet rows (added)

| part | plant_type | item | unit | default | low | high | label | source_name | source_type | url | published | accessed | country | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2 | battery | Side gap | m | 1.0 | | | sourced | PGS 37-1 | regulator | [https://publicatiereeksgevaarlijkestoffen.nl/publicaties/online/pgs-37-1/2023/1-0-december-2023](https://publicatiereeksgevaarlijkestoffen.nl/publicaties/online/pgs-37-1/2023/1-0-december-2023) | 2023-12 | 2026-12-15 | NL | Up to 6 systems |
| 2 | battery | In-line gap | m | 2.5 | | | sourced | PGS 37-1 checklist | regulator | [https://repository.officiele-overheidspublicaties.nl/Bijlagen/TerInzageLegging/2026/til-2026-17226/1/bijlage/22_2025W1324_rap_PGS-37_1_Checklist_Rengineers_Barneveld.pdf](https://repository.officiele-overheidspublicaties.nl/Bijlagen/TerInzageLegging/2026/til-2026-17226/1/bijlage/22_2025W1324_rap_PGS-37_1_Checklist_Rengineers_Barneveld.pdf) | 2026 | 2026-12-15 | NL | |
| 2 | battery | Gap between groups | m | 5 | | | sourced | PGS 37-1 | regulator | same as the PGS 37-1 row | 2023-12 | 2026-12-15 | NL | |
| 2 | transformer | Gap, FM-approved | m | 0.9 | | | sourced | FM DS 5-4 | standard | [https://www.fm.com/FMAApi/data/ApprovalStandardsDownload?itemId=%7B0F6A82B2-9B17-41FD-938F-8D878A0E35F8%7D](https://www.fm.com/FMAApi/data/ApprovalStandardsDownload?itemId=%7B0F6A82B2-9B17-41FD-938F-8D878A0E35F8%7D) | | 2026-12-15 | US | Insurer standard |
| 2 | transformer | Gap, non-approved over 38 m³ | m | 7.6 | 1.5 | 7.6 | sourced | FM DS 5-4 | standard | same | | 2026-12-15 | US | 1.5 m up to 38 m³ |
| 1 | dry cooler | End clearance D1 | m | 1.8 | 0.9 | 1.8 | sourced | Evapco eco-Air bulletin | manufacturer | [https://www.evapcoasia.com/sites/evapcoasia.com/files/2024-02/Bulletin%20320B_eco-Air%20Layout](https://www.evapcoasia.com/sites/evapcoasia.com/files/2024-02/Bulletin%20320B_eco-Air%20Layout)(202306).pdf | 2023-06 | 2026-12-15 | | Model-specific |
| 2 | noise | Distance to nearest homes (example) | m | 455 | 220 | 820 | sourced | EA decision; Colt Hayes; EPA P1210-01 | regulator | [https://assets.publishing.service.gov.uk/media/5c1b6130e5274a46670520b8/Decision_Document.pdf](https://assets.publishing.service.gov.uk/media/5c1b6130e5274a46670520b8/Decision_Document.pdf) | | 2026-12-15 | UK, IE | Site facts, not rules |
