# Research brief: the plant yard and the building block, for the Site tab

**Status:** ready to run; **not started** (the owner, 2026-12-15, by voice: "don't start it now … set it up so that then we do a deep research study for it"). It feeds draft work package 46 (`docs/BUILD-PLAN.md`). Nothing is built from it until the owner has checked the findings.

**How to run it.** Start a new chat in the claude.ai project "Energy Strategy" with Research turned on. Paste everything below the line. It is a large job and uses a fair share of the owner's usage. It can also run in a Claude session with the repository attached; there, also write the CSV.

**Earlier work it builds on:** `claude/research-2026-11/data-centre-building-block-layout-2026-11-15.md` (the building, its standby yard, the substation, roads and allowances) and `claude/research-2026-11/generation-equipment-2026-11.md` (unit sizes, efficiency, cost and delivery, but not footprints).

---

Research only. Do all of it, from start to finish, without asking me anything. If something is unclear, take the more cautious reading, write "assumption taken" beside it, and carry on.

## What this is for

I am a data centre engineer. I am building a concept-design tool for data centre campuses in Europe (31 countries; the UK, Ireland, the Netherlands, Germany, France, Spain, Portugal and the Nordics matter most). The tool picks an energy supply for a campus: grid, on-site gas engines or turbines, batteries, fuel cells, standby generators, and so on. Its Site tab then draws the campus on the real site:

1. **One data centre building** with its own plant around it (generator yard, heat rejection, fuel, road round it). The user changes only a few of its dimensions.
2. **Copies of that building**, as many as the study needs, which the tool places one at a time on the traced site, with proper spacing.
3. **The energy plant** that the chosen option needs: the grid substation, the gas engines or turbines, the batteries, the fuel storage, the gas reception, and any ground-level heat rejection. Each is sized from the option's plant (number and size of units, MWh of storage, and so on).

The drawing must look like something that would really be built: engines in rows with their stacks and coolers, bunded tanks, battery containers in lines with their inverter skids, a fenced substation compound with transformer bays, roads and fences. Not plain rectangles side by side. So I need real dimensions, real arrangements and real spacing rules, each with a source.

The money side of the tool is not part of this. Do not research costs.

## What is already known (check it, fill the gaps, do not repeat it)

From research of November 2026 (values are defaults with ranges; "judgement" and "inference" mean no source was found):

- Building: about 65 m deep (55–90), length follows the MW; two storeys; 3.0 kW of IT per m² of white space and a gross-up of 2.2 for air-cooled cloud halls; 10 kW/m² and 3.5 for liquid-cooled AI halls.
- Standby generator yard along one long face, 21 m deep (judgement); 2.4–3.3 MWe containerised diesel or HVO sets at a 5 m pitch, about 105 m² per set (judgement: no enclosure drawing was found); belly tanks of 35–42 m³ give 48 hours; double-stacking is common in the UK.
- Heat rejection on the roof up to about four storeys for cloud halls; 60 m² per MW rejected with spacing (inference: no manufacturer clearance was found).
- Substation at 110–150 kV with two transformers: about 0.9 ha as GIS, 2.5 ha as AIS (one measured example; the step to more transformers is inference); 7 m plant-free strip round the grid operator's fence (Ireland).
- Campus: 6 m fence zone (3 m fence, 3 m clear each side); 8 m loop road (inference); 15 m between buildings (inference: no fire-separation rule for data centre buildings was found); fire access road 3.7 m; transformer delivery road 5 m.
- Batteries start from 30 m to occupied buildings before mitigation (UK fire chiefs' guidance, December 2025).
- The owner's own rule (given, not to research): a 7.5 m road against every face of each building, 3 m clear of the wall.

The gaps that research named: generator enclosure sizes and clearances; chiller and dry-cooler spacing; yard depth; the gap between buildings; substation area against MVA. It suggested measuring the site layout drawings in planning and permit applications, and finding one manufacturer's general-arrangement drawing per plant type. Do both.

The tool's present footprints for the energy plant are all judgement. Check each against what you find: gas engines, medium-speed, 200 m² per MWe; high-speed containerised gas gensets, 200 m² per MWe; aeroderivative or industrial turbines, 120 m² per MWe; heavy-duty or combined cycle, 150 m² per MWe; gas CHP, 280 m² per MWe; fuel cells, 120 m² per MW; diesel or HVO standby, 40 m² per MW; rented gas or diesel modules, 150 m² per MW; hydrogen fuel cells, 300 m² per MW plus storage; batteries, 50 m² per MWh.

## Part 1. Each kind of plant: its size and how it is laid out

For each kind of plant below, find:

- **The unit:** length, width and height of current models, from manufacturers' datasheets or general-arrangement drawings, with the model named.
- **What goes with each unit and where it sits:** radiators or coolers, exhaust stack and silencer, SCR (the catalyst for NOx), step-up transformer, day tank, gas train, control and switchgear containers, lube oil.
- **How the units are arranged in real plants:** in rows or back to back, the pitch between units, aisles, stacked or not, shared stacks, where cranes stand for an engine change, lay-down areas, internal roads.
- **The whole yard per unit and per MW,** including its internal roads and clearances, measured from at least two real layouts where you can find them. Planning and permit applications publish layout drawings: the Environment Agency (England), An Bord Pleanála and the EPA (Ireland), German permit notices (BImSchG), Dutch permit decisions, and so on. Give the drawing's name and page.

The kinds of plant:

1. **High-speed gas gensets in containers**, 2–4.5 MWe (for example Jenbacher J620 and J624, Cat G3520, mtu 20V4000 GS), and the 1.5 MW rental modules.
2. **Medium-speed gas engines in an engine hall**, 10–20 MWe (for example Wärtsilä 34SG and 50SG, Jenbacher J920): the hall's size per engine, the radiators (roof or ground), the stacks.
3. **Gas turbines, aeroderivative or industrial**, 17–62 MWe (for example LM2500XPRESS, LM6000, SGT-800, Titan 130 to 350; TM2500 trailers): the package, air inlet, exhaust stack, step-up transformer.
4. **Standby diesel or HVO sets**, 2.4–3.3 MWe: the enclosure, single level and double-stacked (this is the gap named above).
5. **Battery containers** (for example Tesla Megapack, Sungrow PowerTitan, Huawei LUNA): the container, the inverter and MV transformer skids, how many containers share a skid, the gaps between containers and between rows by the manufacturer's instructions and by the fire rules in Part 2.
6. **Fuel cells** (for example Bloom Energy Server, 325 kW, about 9.0 × 1.3 × 2.5 m): how the units are grouped and spaced.
7. **Bulk fuel storage** for diesel or HVO beyond the belly tanks: tank sizes, bund size (for example 110 %), separation distances, the tanker stand.
8. **Gas reception and metering** (the compound where the gas main enters the site): its size against flow or MW served.
9. **The grid substation:** the compound's area against voltage, the number of transformers and MVA, for GIS and for AIS; the transformer bay, and the fire walls or gaps between oil-filled transformers.
10. **Ground-level heat rejection** (dry coolers and chillers, for when the roof is not enough): unit sizes and the manufacturer's clearances (the gap named above).

## Part 2. Spacing and fire separation

For each of these, give the rule, its source, and the country it applies in. Where countries differ, give the UK, Ireland, the Netherlands and Germany at least, and any EU-wide or international standard:

- between units of the same kind (engine to engine, container to container, transformer to transformer, tank to tank);
- between different kinds of plant (for example batteries to transformers, fuel tanks to engines, gas reception to anything with a flame or spark);
- from each kind of plant to a data centre building, and to an office or other occupied building;
- from each kind of plant to the site boundary, and any common setback from dwellings for noise (give typical distances only; noise studies decide the real figure);
- between data centre buildings themselves (fire spread between buildings; the gap named above);
- access: roads for heavy deliveries (transformers, engines), crane pads for engine changes, fire tender access to the plant.

Candidate sources (check them; they are not conclusions): NFPA 855 (batteries), NFPA 37 (engines and turbines), NFPA 30 (flammable liquids), NFPA 850 (power plants), FM Global data sheets (for example 5-4 transformers and 5-33 batteries), IEC 61936-1 (transformer separation), the UK fire chiefs' battery guidance (December 2025), IGEM documents for gas pressure-reduction stations, ATEX hazardous zones, UK Approved Document B and BR 187 (space separation), the German Industriebaurichtlinie and AwSV (tanks), the Dutch PGS 15 and PGS 37 (storage and batteries), and the rules for oil storage in each country. Add any better source you find.

## Part 3. How real campuses arrange the energy plant

From real projects, with their drawings where possible: where the energy plant sits relative to the buildings and the substation (one central energy centre or plant per building; next to the gas entry; away from dwellings for noise); how stacks are grouped; how the substation, the engines and the batteries connect. European examples first: Pure DC in Dublin (Wärtsilä engines), Winthrop in Dublin (Jenbacher engines), Equinix DB5 in Dublin (SGT-A05 turbines), KMW and Green Mountain in Mainz, Microsoft's battery plant in Sweden, and Irish campuses planned with on-site gas under the large energy user policy. US projects (for example Crusoe at Abilene, xAI at Memphis) only for how engines and turbines are arranged at large scale.

## Part 4. How to draw each kind of plant

For each kind of plant in Part 1, describe a simple plan drawing that reads as the real thing at site-plan scale (1:2,000 to 1:10,000): the shapes (container outline, radiator block, stack as a circle, bund wall line, transformer with fire walls, battery rows with their skids, fence), their sizes, and where each sits relative to the unit. One small table per kind of plant: element, shape, dimensions, position. Base it on the drawings found in Parts 1 and 3, and say which.

## Part 5. The building: which few dimensions to let the user change

The owner wants one building that the user can change only a little (for example width and length), with everything else following from rules. From real European designs, which dimensions do designers actually vary from site to site, and over what range? Which follow from the MW and the cooling type? Give the evidence; the owner decides the short list.

## Rules for every source and finding

- Prefer manufacturers' datasheets and drawings, standards, regulators' guidance, and planning or permit documents with drawings. Use trade press only for news, never for a dimension a drawing should give.
- For every source: name, type (manufacturer, standard, regulator or government, planning or permit document, press), URL, date published and date accessed.
- Label every value: "sourced" (read in the document), "derived" (your arithmetic on sourced figures; show it), "inference" (reasoned, stated nowhere), or "judgement" (no source; say why). Never fill a gap from memory. Where nothing is found, write exactly "No published value found" and say what you searched.
- Keep the original units. Write in your own words: at most one short quote (under 15 words) per source. Link instead of copying.
- British English, plain words, short sentences. Explain any term from outside the data centre and power field.

## What to hand back

1. A report with one section per Part, each with its tables; each table row gives the item, unit, default, low, high, label (sourced, derived, inference or judgement) and source.
2. A summary table: each value the tool uses today (the list above, and the November values) against what you found, with the recommended value.
3. A list "Questions for the owner": anything he must decide.
4. If you can write files, also a CSV with the columns: part, plant_type, item, unit, default, low, high, label, source_name, source_type, url, published, accessed, country, notes.
