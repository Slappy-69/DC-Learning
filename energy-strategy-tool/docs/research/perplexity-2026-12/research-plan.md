# Research plan (2026-12-21)

**Why.** 620 of 711 default records are "indicative — unverified" (counted on main at 31a0cac, run-time input records included; the older count of 589 of 644 was on 2026-11-11). None is verified. A client will ask where the figures came from.

**How.** You run each prompt in Perplexity (Deep Research). Claude checks every answer, scores it, and writes proposals. Nothing in the tool changes until you approve it.

| Job | What it finds | What it changes in the tool | Perplexity runs | Value |
|---|---|---|---|---|
| 1. The figures that move the ranking | Independent check of the grid charges and levies (11 countries); gas prices; grid connection costs | Electricity and gas price defaults, grid-side capex (known issues 61, 62, 63) | 2 (1a, 1b) | Highest |
| 2. Plant costs | Cost, efficiency and delivery time of engines, turbines, standby sets, batteries, fuel cells, reactors, renewables | Most "indicative" technology records; fuel-cell and reactor gaps (question 284) | 2 (2a, 2b) | High |
| 3. Country gaps | Charges and levies still missing for some countries | Grid adder and grid charge for those countries | 1 | Medium |
| 4. Large-load discounts | Whether a data centre qualifies | The optional discount tick (question 216) | 1 | Medium |
| 5. Price index | Raises 2015-euro costs to today | Engine costs and O&M marked "2015 €" | 1 | Low, small job |
| 6. Map data | Fibre, district cooling, hydrogen pipelines | Map warnings only; no score or cost | 1 | Low |

**Suggested order:** 1, 2, 3, 4, 5, 6. Eight runs in all. Jobs 1 and 2 are four of them.

**Not proposed: the site layout research.** Your prompt calls it "ready, not started", but it has been run: Perplexity, then Claude's drawing measurements (`site-layout-plant-2026-12.md` and `-follow-up.md`), and figures were adopted on 2026-12-19. 44 rows are recorded gaps. They affect only drawings, not the ranking.

**Kept closed:** Italy's ARERA tables and EirGrid's 2026/27 demand tariffs (your decision, question 202).
