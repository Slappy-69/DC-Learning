# Site layouts: real drawings opened and measured

Follow-up of 2026-12-15 to `site-layout-plant-2026-12.md`. Perplexity read text and could not measure drawings, so row spacing, aisles and yard depths were missing. Claude opened about 60 public planning and licence documents and measured or read the ones below. The measurements are used in the Site tab's "Site in 3D" view.

**How far to trust it.** "Measured" means Claude measured the drawing on screen, from its printed scale or grid, or from something of known size. Expect an error of about 3 % where there is a printed grid and up to 15 % where noted. "Stated" means the document says it in words. Nobody else has checked any of it, so if a value is adopted its label is "sourced — not independently checked". **Only the fuel cell value has been adopted** (owner, 2026-12-15).

Every value, with page and link, is in `site-layout-plant-2026-12-measured.csv`.

## 1. What changes from the first report

| Item | Tool today | First report | Now | Claude's proposal |
|---|---|---|---|---|
| Building size | One building per phase; the opening study gives 125 MW in 353 × 130 m, two halls across (705 × 65 m before the owner's change of 2026-12-15) | Flag above about 200 m | Real halls are 180 to 290 m long. Nierstein puts 482 MW in nine buildings of about 54 MW, each about 200 × 62 m | Split a large phase into buildings of about 50 to 60 MW |
| Standby set pitch | 5 m | 6.24 m at one site | 6.1 to 6.3 m at two more sites | 6.25 m. Three drawings now agree |
| Standby yard depth | 21 m, judgement | No source found | 23 m to the front of the sets and 27.5 m to the road at Grange Castle; 25.5 m at Drogheda | 25 m |
| Standby yard, area per set | 105 m² | 131 m² | 6.25 × 25 m = 156 m². The one whole yard known, at Clonshaugh, is 152 m² | 155 m², in place of the earlier 130 |
| Gas turbines | 120 m² per MW | About 175 | Shannonbridge 208 with its fuel tanks; Kilshane 240 for the whole site | 200, range 120 to 240 |
| Gas engines in containers | 200 m² per MW | Keep 200 | 110 at Microsoft's Dublin yard, without the gas compound and main substation | Keep 200. It is on the safe side for a large plant |
| Gas engines in a hall | 200 m² per MW | Keep 200, or 180 | Thurrock's engine block alone is 51; Profile Park's whole site is 186 | Keep 200 |
| Fuel cells | 120 m² per MW | Raise to 210 | Colchester measured: 31.8 × 35.7 m for 4.99 MW, which is 227 | **210. Agreed by the owner and built** |

## 2. How each kind of plant is arranged

**Gas engines in containers.** Microsoft's Grange Castle campus in Dublin has 22 engines of about 3.3 MW in a yard of about 70 × 114 m.
- Two rows of units either side of an aisle about 10 m wide.
- Units 20.6 × 4.5 m, 7.1 m apart centre to centre. One 25 m stack each.
- Switch rooms of 6.9 × 19.4 m down one side. One transformer for each pair of engines.
- The gas network's own compound is about 29 × 34 m.

At Hindlow, Buxton, smaller units of 15.3 × 3.4 m stand 6.0 m apart on average, with silencers on the ground between pairs and a 4.5 m noise fence. At Finglas, Dublin, 38 engines of 1.43 MW share 12 groups of flues and ten transformers.

**Gas engines in a hall.** At Thurrock the halls are 24.5 m wide with engines 7.0 m apart, a roof ridge at 11.15 m and stacks 40 m high. At Profile Park, Dublin, five large engines (about 102 MW) stand 8.0 m apart in a hall of 48.8 × 32.3 m. Their stacks stand 25 m from the hall wall.

**Gas turbines.** At Shannonbridge eight 33 MW units stand about 30 m apart (to about 15 %). Each has a stack 30 m high and 3.3 m across. Three tanks of 2,060 m³ stand in a bund.

**Fuel cells.** At Colchester, Connecticut, eight double rows stand in the fenced compound with the electrical pads between them.

**Batteries.** At Old Wood Energy Park containers of 6.06 × 2.5 m stand 9.0 m apart along the row. Rows are 5.4 m apart, with tracks 4 to 4.5 m wide.

**Fuel tanks.** At Profile Park two 966 m³ tanks, 10.5 m across, stand 15.2 m apart centre to centre (1.45 times the diameter) in a bund of 31.5 × 16 m. The tanks at Shannonbridge are 13.5 m across and 14.4 m high.

**Gas reception.** 28 × 38 m at Profile Park and about 29 × 34 m at Microsoft Grange Castle. The first report had 40 × 40 m above 500 MW.

**Open-air substation.** At Thurrock (275 kV) the transformers stand 29 m apart in bunds of 18.5 × 14.4 m, with bays 14 m apart, in a compound of 97 × 96 m. Bingally (400/132 kV) covers 376 × 271 m.

**Indoor substation.** At Amazon's Drogheda campus (110 kV) the switchgear building is 19 × 55 m. Transformers stand 12.7 m apart with fire walls between them, beside a medium-voltage building of 16 × 54 m.

**Standby sets.** 6.1 to 6.3 m apart at Amazon Grange Castle and 6.3 m at Drogheda.

## 3. Rules found

**High-pressure gas pipe to occupied buildings** (IGEM/TD/1 Edition 5, UK, figures 5 and 6). This gives the least distance from a pipe at 75 bar. A gas installation keeps the same distance or its own site fence, whichever is greater (clause 11.2.2). The newest edition should be checked before design use.

| Pipe | Open country | Built-up area |
|---|---|---|
| 457 to 610 mm | 51 m | 21 m with a wall under 9.52 mm; 11 m from 9.52 mm; 3 m from 11.91 mm |
| 610 to 762 mm | 65 m | Same as above |

**Tanker stand.** At least 17.5 × 5 m, in the open, with a way out forwards (Ministry of Defence guide, clause 8.3.2).

**Batteries.** The UK fire chiefs' guidance asks for 30 m to occupied buildings and 6 m between units, unless the design shows less is safe.

## 4. What the default site shows in 3D

The opening study is ten buildings of 125 MW on 170 ha in the UK. Its best option has a 750 MW grid connection, 413 gas engines of 3 MW, 830 standby sets, and 74 rented engines for two months.

- Arranged as in the real drawings, **all the plant fits on the 170 ha**. The run's site fit says "Does not fit" because it puts half the coolers on the ground. The building design finds room for all of them on the roofs.
- The 413 engines stand beside the data halls they serve (the owner's choice, 2026-12-15): 2 or 3 centred on each hall, on strips 28 m deep that take 19.7 ha in all. Together in yards they would take about 15 ha in 21 yards. The run allows 24.8 ha.
- With the strips the fenced campus is 125 ha. With yards it is 100 ha, and the yards stand outside it. None of the drawings opened shows engines at every hall; the strip is Claude's arrangement of containers measured at Grange Castle.
- The fuel tanks take about 1.3 ha. The run allows 0.4 ha, which leaves out bunds, the tanker road and the fence.
- Each building has two data halls side by side (the owner's choice, 2026-12-15) and is 353 × 130 m. Before that it was 705 × 65 m, more than twice as long as any real hall found.
- **The buildings are still larger than real ones found.** Those are 180 to 290 m long. The deepest is 116 m, at Offenbach in Germany (188 × 116 m, three storeys, read by Perplexity on a summary site and not opened by Claude).
- All 102 coolers each building needs are on its roof. The option's 66.7 MWp of roof solar is not drawn.

## 5. Still not found

- Data centre building sizes in Spain, Portugal and the Nordic countries.
- The gas installation standard IGEM/TD/13, which must be bought.
- Crane pad sizes.
- The power rating of Hindlow's engines, so its land per MW cannot be worked out from the drawing.
- Read in a search extract only, not opened: Harker's 400 kV indoor substation (about 113 × 28 × 14.5 m). The 3D view uses it for the size of a 400 kV building.

## 6. Questions this leaves for the owner

None of these has been changed in the tool. They are to be taken one at a time.

1. Building size: split large phases into buildings of about 50 to 60 MW?
2. Gas turbines: raise 120 to 200 m² per MW?
3. Standby yard: pitch 6.25 m, depth 25 m, about 155 m² per set?
4. Gap between buildings: keep 15 m and assume sprinklers, or ask and flag?
5. Batteries: 30 m everywhere, or each country's own rule?
6. Transformers: open gaps or fire walls?
7. Where a country has no rule: use the US or insurer's rule and say so?
