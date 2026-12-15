# Energy plant and buildings on the site plan: sizes, spacing and layouts

Research of 2026-12-15 for the Site tab's plant layout (draft work package 46 in `../BUILD-PLAN.md`).

**Follow-up:** Claude then opened and measured real drawings. `site-layout-plant-2026-12-follow-up.md` has the results. Where it disagrees with this report, use the follow-up.

**How it was done.** Perplexity did the searching. Claude wrote the briefs, read every reply and sent corrections back. The owner stopped it after topic 30. Claude then wrote the drawing guide from the values found; Perplexity's own final summary was not written.

**Status: evidence only, with one exception: the owner agreed 210 m² per MW for fuel cells on 2026-12-15, and it is built.** "Sourced" below means Perplexity said it read the value in the named source. In many topics it read only the search extract, not the document. Claude did not open the sources. If a value is adopted, its label is "sourced — not independently checked" until someone opens the source.

| File | What it holds |
|---|---|
| This report | What was found, what it means for the tool, what is still open |
| `site-layout-plant-2026-12-drawing-guide.md` | How to draw each kind of plant, and a worked example on a 400 × 300 m site with every gap checked |
| `site-layout-plant-2026-12.csv` | All 386 rows, with source and link. The last column, `later_check`, marks rows that were later confirmed, corrected or withdrawn. Read it before using a row. 44 rows record a gap and hold no value |
| `site-layout-plant-2026-12-notes/` | The 33 replies word for word, with their links. A note at the top warns where a reply was later corrected. `briefs.md` holds every brief, including three that were not sent |

## 1. What matters most

1. **Fuel cells need more land than the tool assumes.** Real two-row Bloom sites take 200 to 227 m² per MW. The tool uses 120, which fits only a single row.
2. **Gas turbines probably do too.** Shannonbridge takes 196 m² per MWe. The tool uses 120.
3. **The generator pitch of 5 m is too tight.** At Mission College (California) the sets stand 6.2 m apart, centre to centre.
4. **15 m between buildings works only with sprinklers or few openings.** Without sprinklers, two buildings 100 m long and 15 m high need 18 m if 20 % of the facing walls is unprotected, and 36 m at 40 % (BR 187, UK).
5. **Most of the tool's other values hold up:** gas engines 200, batteries 50, GIS substation 0.9 ha, 733 m² of floor per MW for cloud and 350 for AI.

## 2. The tool's values against what was found

Areas are m² per MW of electrical output unless stated. "Proposal" is Claude's, for the owner to decide. Topic numbers are the files in the notes folder.

### Energy plant

| Item | Tool today (range) | Found | Proposal | Confidence | Topics |
|---|---|---|---|---|---|
| Containerised gas engines | 200 (120–300) | Westbury 133, Hindlow 150, Protos 200 (224 with its road), Greenoakhill 200, Chapel-en-le-Frith 235. Rayleigh 444 includes farmland | Keep 200 | Medium: five compact UK sites. Very large plants may be denser: Thurrock's permitted block works out at about 83 | 2, 21, 26 |
| Medium-speed engines in a hall | 200 (120–300) | Athlone 176, Profile Park 186 (147 in an earlier design) | Keep 200, or 180 | Medium: two Irish plants; Profile Park's site area was not confirmed | 3, 26, 30 |
| Aeroderivative or industrial turbines | 120 (80–200) | Shannonbridge 196; North Wall 143, though it is unclear what its 3 ha covers | Raise to about 175 (120–240) | Medium to low: two plants | 4, 24, 30 |
| Heavy-duty or combined cycle | 150 | South Humber Bank 164. Single-cycle plants run from 67 to 729, depending on whether the plant or the whole site is counted | Keep 150 | Low: one combined-cycle plant | 24 |
| Gas CHP | 280 (170–420) | 107 to 500, often the building only | Keep 280 | Low: masterplans, not built plants | 24 |
| Fuel cells | 120 (60–200) | Two rows: 200, 208, 216, 227. Single row: 121 | Raise to 210 (120–230) | Medium: all in Connecticut, USA; the 216 was not confirmed | 7, 30 |
| Standby diesel or HVO | 40 (28–56) | 39 for the set and its side gap only. A whole yard is larger: see below | Review with the yard depth | Low | 5, 17 |
| Rented modules | 150 (100–250) | Shannonbridge 196, Huntstown 840, Tarbert 903. The last two are whole sites | Keep 150 | Low | 24 |
| Hydrogen fuel cells | 300 (200–450) | Daesan (Korea) 400, hydrogen by pipe | Keep 300; consider 400 | Low: one plant | 24 |
| Batteries, m² per MWh | 50 (30–90) | Shannon 46 (1 hour), Coolkeeragh 62.5 (4 hours), Lower Larks 60 (not confirmed) | Keep 50 | Medium | 6, 22, 30 |
| Heat rejection, m² per MW rejected | 60 (40–100) | Chillers 19–29 bare, about 72 with gaps, 98 in a trade article. Dry coolers about 24 | Keep 60 | Medium to low | 11 |
| Grid substation, GIS, two transformers | 0.9 ha | Aungierstown (110 kV, Dublin) 0.92 ha. Slough 0.64 ha for 147 MVA. Mooretown (220 kV, four transformers) 1.12 ha | Keep 0.9 ha | Medium to high | 10, 27, 30 |
| Grid substation, AIS, two transformers | 2.5 ha | 1.66 ha (two transformers) and 3.01 ha (three), both 220 kV | Keep 2.5 ha | Medium to low: no 110 kV example | 10 |

### The standby generator yard

The tool uses 21 m deep, 5 m pitch and 105 m² per set (21 × 5).

- **Pitch:** 6.24 m at Mission College, confirmed. 7.2 m at McLaren, not confirmed.
- **Area per set:** Perplexity reported 98 to 106 m² and said this matches the tool. It does not. That figure is only the set and the gap beside it, with no aisle, road or fence.
- **What follows (Claude's sum):** 21 m × 6.24 m = **131 m² per set**. The one whole yard measured, at Clonshaugh in Dublin, is 152 m² per set.
- **Proposal:** pitch 6.25 m, and 130 m² per set (105–150). At 2.5 MW per set that is about 52 m² per MW, against 40 today. Stacking roughly halves it.
- No source states a yard depth, so 21 m is still judgement.

### Buildings and campus

| Item | Tool today | Found | Proposal | Topics |
|---|---|---|---|---|
| Building depth | 65 m (55–90) | 67 m at Didcot, 82 m at Leeds, 91 m at Herbata with its yard; extremes 32 and 116 m | Keep 65; widen the range | 16, 29 |
| Gross floor per MW of IT, cloud | 733 m² | 540 to 943 for large sites; Herbata 909 | Keep | 16, 29 |
| Gross floor per MW of IT, AI halls | 350 m² | Abilene 310–442, Loughton 344, Sines 361, Schneider's reference design 463 | Keep | 23 |
| Building length | follows the MW | At 65 m deep and two storeys: 169 m for 30 MW, 282 m for 50 MW. The large real buildings found are 139 to 191 m long | Flag a building over about 200 m; suggest two | 13, 29 |
| Gap between buildings | 15 m | Havering uses 15 m as a minimum; Hayes has 17 and 24 m; BR 187 as in section 3 | Keep 15 m with sprinklers; flag it without | 13, 19, 28 |
| Loop road | 8 m | Fire access needs 3.7 m (UK, Ireland) or 3 m (Germany); Herbata uses 5.5 and 7.5 m | Keep | 13, 14, 19 |
| Fence zone | 6 m | Fence heights of 2.4 to 3 m; no source for a clear strip | Keep as judgement | 14 |
| Fire road | 3.7 m | Confirmed (UK and Irish fire tables) | Keep | 19 |
| Transformer delivery road | 5 m | One manual asks for more than 5 m; an Irish project uses 6 m paved plus shoulders | Keep 5 m; 6 m is safer | 14, 25 |
| Strip round the grid operator's fence | 7 m | Not found again | Keep, not re-checked | 19 |

## 3. Spacing rules

| Between | Distance | Rule and country | Topic |
|---|---|---|---|
| Oil transformers, or transformer to a non-combustible wall | 5 m (2,000 to 20,000 L of oil), 10 m (to 45,000 L), 15 m (above) | IEC 61936-1, international | 1 |
| Transformer to a combustible wall | 10, 20 and 30 m for the same sizes | IEC 61936-1 | 1 |
| Oil transformers, insurer's rule | 7.6 m up to 19 m³ of oil, 15.2 m above | FM Global 5-4, mineral oil | 1 |
| Battery to an occupied building | 30 m before mitigation | UK fire chiefs, December 2025 | 19, 30 |
| Battery to buildings or the boundary | 5 to 10 m with 30 minutes of fire resistance; none from 10 m | PGS 37-1, Netherlands | 00c, 18 |
| Battery container to container | 0.9 m (NFPA 855), 1.0 m side to side (PGS 37-1), 1.5 m on door sides (FM Global 5-33) | US, Netherlands, insurer | 6, 12, 30 |
| Battery to transformers, generators or fuel tanks | 10 m | Aviva, UK insurer | 28 |
| Engine to a building opening or combustible wall | 1.5 m | NFPA 37, US | 12 |
| Diesel tank to buildings | 10 m up to 50 m³, 15 m above | PGS 30, Netherlands | 18, 30 |
| Diesel tank to the site boundary | 5 m, or 3 m with measures | PGS 30, Netherlands | 18 |
| Hydrogen store to ignition sources, site boundary, air intakes | 5, 8 and 15 m | EIGA Doc 15, Europe | 24, 30 |
| Exhaust flue to an air intake | 5 m | ASHRAE 62.1, US | 28 |
| Building to the boundary, Germany | 0.2 × height in industrial areas, at least 3 m | Hessen and Bavaria building codes | 12, 18 |

**Two data centre buildings facing each other, UK.** Walls 100 m long and 15 m high, from BR 187 (Topic 28):

| Unprotected wall area | Gap without sprinklers | Gap with sprinklers |
|---|---|---|
| 20 % | 18 m | 9 m |
| 40 % | 36 m | 18 m |

With sprinklers, 15 m allows roughly 30 % unprotected. Louvres and glazing normally count as unprotected (Claude's note, not from these sources).

## 4. How real campuses arrange the plant

- **The plant stands apart from the halls.** All 11 campuses where it is stated use a separate energy centre or yard (Topics 15 and 20).
- **One stack per engine is the most common arrangement** (4 campuses); 2 group several engines into shared stacks.
- **Stacks for gas engine plants are usually 25 m high** in Ireland.
- **Nearest homes:** 190 m at Microsoft Grange Castle and about 300 m at Vantage DUB11.
- **Engine containers:** 17.5 × 4.0 m for a 3.3 MWe engine, 17 × 6 m for 4.5 MWe. Use Topic 26 for the layouts, not Topic 21.

## 5. Mistakes found and corrected

| First said | Right value | Where |
|---|---|---|
| Transformer gap of 7.6 m for large units | That is for low-flammability fluid. Mineral oil above 19 m³ needs 15.2 m (FM Global) | Topic 1 |
| Raise the substation to 4.5 ha | Withdrawn. It came from a national grid site with six 460 MVA transformers | Topic 10 |
| UK fire table: 12.5 m to the boundary for a fully unprotected wall | 25 m. The column for homes was read by mistake | Topic 19 |
| Engine yards at 38 and 56 m² per MWe | Withdrawn. The containers were too small. Redone: 164 and 194, partly on assumed areas | Topic 26 |
| Protos with its road: 226 m² per MWe | 224 | Topic 30 |
| Colchester fuel cell site: 0.69 acre | 0.28 acre. The 227 m² per MW stands | Topic 30 |

**Not confirmed when Perplexity re-checked its own work (Topic 30):** Profile Park's 1.9 ha, the McLaren spacing, the Plainville pad, Lower Larks Farm, the 2.5 m end gap in PGS 37-1, and the German ring road rule above 5,000 m². Do not use these without opening the source.

## 6. Still open

- **Drawings.** Perplexity read text, not site drawings. Row spacing, aisle widths and yard depths are mostly missing. Measuring the named drawings by hand would settle the most.
- **Gas reception compound.** Sizes were found (40 × 40 m above 500 MW; 50 × 50 m at Thurrock). Safety distances are in paid standards (IGEM/TD/13, IGEM/SR/25).
- **Clearances for large standby sets.** The makers' figures found are for small sets.
- **Outside the UK and Ireland.** Very few real plants or buildings from Spain, Portugal, the Nordics, the Netherlands or Germany.
- **Tanker stand and crane pad sizes.** Only the truck's turning circle and one crane maker's pad table were found.
- **Distances with no rule found.** Gas compound to engines, fuel to engines, and gas compound to fuel. The drawing guide uses judgement for these.

## 7. Questions for the owner

To be taken one at a time. None has a default.

1. **Fuel cells:** raise from 120 to 210 m² per MW?
2. **Gas turbines:** raise from 120 to about 175 m² per MWe?
3. **Generator yard:** change the pitch from 5 to 6.25 m, and the area from 105 to 130 m² per set?
4. **Gap between buildings:** should the tool assume sprinklers and keep 15 m, or ask and flag?
5. **Battery distance:** one value everywhere (30 m, the UK figure), or each country's own rule?
6. **Transformers:** draw them with open gaps, or with fire walls between them, which takes less land?
7. **Standards:** where a country has no rule of its own, use the US or insurer's rule (NFPA, FM Global) and label it so?

The area per MW is an engine default, not only a drawing size: `app/src/engine/sizing.js` uses it to work out the land each option needs. Changing the values in questions 1 to 3 there could change results, so it would need the usual source record, tests and checks. The Site tab itself is for space planning only (OPEN-QUESTIONS 296).
