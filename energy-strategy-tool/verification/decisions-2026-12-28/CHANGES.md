# The owner's decisions of 28 December 2026: what changed

Branch `feature/decisions-2026-12-28`, engine 0.7.0. OPEN-QUESTIONS 412 to 421. The cases are the 15 of the campus studies; `cases.mjs` runs them.

## The delivery rules on the 15 cases

Each cell: €/MWh of the leader · months the latest building is late · buildings powered. In the first column every building is powered.

| Case (MW of IT) | Steady pace (28 December) | Strict rule on everything | As built: strict, standby sets on the steady pace, and every other decision | Leader as built |
|---|---|---|---|---|
| PT100 | 122.5 · 8 | 118.6 · 12 · 2 of 2 | 122.5 · 8 · 2 of 2 | hired gas · HVO N+1 |
| PT300 | 117.8 · 12 | 110.0 · 57 · 3 of 3 | 117.8 · 12 · 3 of 3 | hired gas to its limit · HVO N+1 |
| PT800 | 108.5 · 24 | 111.9 · 57 · 3 of 8 | 108.5 · 24 · 8 of 8 | Grid · Diesel N+1 |
| ES100 | 122.1 · 8 | 118.2 · 12 · 2 of 2 | 122.1 · 8 · 2 of 2 | hired gas · HVO N+1 |
| ES300 | 117.4 · 12 | 109.7 · 57 · 3 of 3 | 117.4 · 12 · 3 of 3 | hired gas to its limit · HVO N+1 |
| ES800 | 108.1 · 24 | 111.6 · 57 · 3 of 8 | 108.1 · 24 · 8 of 8 | Grid · Diesel N+1 |
| FR100 | 115.8 · 8 | 116.2 · 12 · 2 of 2 | 114.4 · 8 · 2 of 2 | own engines, kept as standby · HVO N+1 pooled |
| FR300 | 113.0 · 12 | 114.9 · 57 · 3 of 3 | 113.0 · 12 · 3 of 3 | Grid · Diesel N+1 |
| FR800 | 113.2 · 12 | 116.9 · 57 · 3 of 8 | 113.2 · 12 · 8 of 8 | Grid · Diesel N+1 |
| GB100 | 235.8 · 10 | 235.7 · 12 · 2 of 2 | 227.5 · 10 · 2 of 2 | hired gas · HVO N+1 · PPA |
| GB300 | 252.5 · 18 | 240.0 · 44 · 3 of 3 | 219.7 · 26 · 3 of 3 | hired gas to its limit · High-speed gas engines · HVO N+1 · PPA |
| GB800 | 253.3 · 19 | 232.3 · 75 · 4 of 8 | 220.4 · 36 · 8 of 8 | hired gas to its limit · HVO N+1 · PPA |
| DE100 | 171.0 · 11 | 171.3 · 12 · 2 of 2 | 176.4 · 8 · 2 of 2 | hired gas, then own engines · HVO N+1 · PPA |
| DE300 | 179.6 · 13 | 170.7 · 66 · 3 of 3 | 204.3 · 9 · 3 of 3 | hired gas to its limit · gas turbines · HVO N+1 · PPA |
| DE800 | 177.8 · 13 | 186.9 · 41 · 8 of 8 | 170.3 · 42 · 8 of 8 | hired gas, then own engines · HVO N+1 · PPA |

Files: `before-queue-rule.json`, `proportional-all.json`, `final-defaults.json`; `proportional-power-plant.json` is the strict rule for power plant only, before the later decisions were built. The costs of the last column hold all the decisions, so its differences from the first are not from delivery alone: in Great Britain and Germany a PPA now leads, because the farm's earnings are taken for the same years as its price (418).

**What it shows.** In strict proportion for everything, the standby sets of a large campus set its dates: at 800 MW only 3 of 8 buildings get power in Portugal, Spain and France, and 4 of 8 in Great Britain. With the standby sets on the steady pace, all 15 leaders power the whole campus. Whether standby sets should wait longer is the owner's to confirm.

**The study the app opens with is hit hardest.** It is a 1,250 MW campus in the United Kingdom with 750 MW of grid, so it needs about 900 MW of plant of its own for good. At 100 MW for each delivery time, no option powers all ten buildings:

| Delivery rule for power plant | Most buildings any option powers |
|---|---|
| Strict, 100 MW at a time (as built) | 6 of 10 |
| Strict, 200 MW at a time | 9 of 10 (the leader 8) |
| Strict, 300 MW at a time | 10 of 10, the last in month 102 (planned 72) |
| Steady pace of 28 December | 10 of 10, on the planned date for the last two |

The results page says so at the top. The figure is one field on the Equipment page. For the owner to judge.

## Options, off by default

Runs with one tick each, made before the last decisions were built:

- **Flexible grid connection:** PT 300 MW falls from €117.8 to €109.3 per MWh.
- **Real day-ahead prices:** ES 300 MW €116.8 (€117.4 without).

Limits: a real operator cuts a flexible connection when its network is full, not in the dearest hours; the order of single hours in the rebuilt prices is not real; the grid price stays at 2025 while PPA earnings are for 2027 to 2036.

No independent review of this work has been made.
