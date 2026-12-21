# Cost and performance of batteries, fuel cells, hydrogen, small reactors and renewables

Research only. Do not ask me questions back.

## What this is for

I am a data centre engineer. I am building a concept-design tool that compares energy supply options (grid, on-site gas engines and turbines, batteries, fuel cells, standby generators, renewables contracts) for data centre campuses in Europe (31 countries: the EU 27, Great Britain, Iceland, Norway and Switzerland). A typical campus is 50 to 500 MW of IT, a flat load running all year, connected at 110 to 400 kV. The tool compares options over 20 years, so prices and costs exclude VAT. Every default needs a source a client can check.

## What is already known (check it; do not just repeat it)

- bess: capexPerKWh=120 €/kWh; capexPerKW=465 €/kW; fomPct=0.015 fraction of capex/yr; rte=0.88 round-trip efficiency; life=15 yr; m2PerMWh=50 m²/MWh; socInit=0.5 fraction; procM=12 months; buildM=6 months
- fuelCell: capexPerKW=2800 €/kW; fomPerKW=40 €/kW/yr; vomPerMWh=5 €/MWh; eff=0.55 electrical efficiency (LHV); msl=0.3 min stable load fraction; unitMW=0.325 MW; life=20 yr; stackLife=4 yr; stackFraction=0.25 fraction of capex; m2PerMW=210 m²/MW; procM=6 months; buildM=3 months
- hydrogen: capexPerKW=2500 €/kW; fomPerKW=40 €/kW/yr; vomPerMWh=5 €/MWh; eff=0.5 electrical efficiency (LHV); msl=0.2 min stable load fraction; unitMW=1 MW; life=15 yr; m2PerMW=300 m²/MW + storage; storageHours=24 h of full output stored on site; procM=18 months; buildM=9 months
- smr: capexPerKW=8000 €/kW; fomPerKW=120 €/kW/yr; vomPerMWh=3 €/MWh; fuelPerMWhE=9 €/MWh_e; msl=0.5 min stable load fraction; unitMW=80 MW; life=60 yr; earliestYear=2035 year; planM=36 months; procM=36 months; buildM=48 months
- solarGround: capexPerKW=700 €/kWp; fomPerKW=13.3 €/kWp/yr; life=30 yr; haPerMWp=1.2 ha/MWp; planM=9 months; procM=6 months; buildM=6 months
- solarRoof: capexPerKW=900 €/kWp; fomPerKW=21.5 €/kWp/yr; life=25 yr; m2PerKWp=5.5 m²/kWp; usableFraction=0.5 fraction of free roof; procM=6 months; buildM=4 months
- wind: capexPerKW=1350 €/kW; fomPerKW=50 €/kW/yr; life=25 yr; turbineMW=5 MW; tipHeightM=180 m; toppleFactor=1.5 × tip height; haPerTurbine=33.75 ha per turbine (5 × 3 rotor diameters); planM=24 months; procM=18 months; buildM=12 months
- contract (PPA) prices, EUR/MWh: solar 57, wind 86, hybrid 62, baseload 80, 24/7 carbon-free 95.

## What to find

For each technology above: installed capex (saying what is included), fixed and variable O&M, efficiency, life (and stack or cell replacement), lead time and build time in Europe, with default, low and high. Two named gaps: (1) the extra cost of delivering fuel cells in Europe compared with the United States; (2) the extra cost of a first-of-a-kind small modular reactor, and the earliest realistic year of operation by country (GB, FR, SE, PL, CZ, RO, FI, NL). Also the latest published European PPA price levels by country and type.

## Rules for every source and finding

- Research only. Do all of it without asking me anything. If something is unclear, take the more cautious reading, write "assumption taken" beside it, and carry on.
- Use primary sources: regulators, grid and gas operators, governments, EU bodies, standards bodies, manufacturers' datasheets, planning and permit documents. Trade press is for news only. Never use a blog or a supplier's sales page for a value that matters; if it is all there is, say so.
- For every value give: source name, source type (regulator, operator, government, EU body, standard, manufacturer, permit document, dataset, press), URL, date published, date accessed.
- Label every value "sourced" (you read it in that document), "derived" (your arithmetic on sourced figures: show it), "inference" (reasoned, stated nowhere) or "judgement" (no source: say why).
- Never fill a gap from memory. Where nothing is found, write exactly "No published value found" and say what you searched.
- Give the latest year available. Mark any value older than 2025 as old.
- Keep the original currency and units. At most one short quote (under 15 words) per source. Link, do not copy.
- British English, plain words, short sentences.

## What to hand back

1. Markdown tables, one section per question.
2. Then one CSV block with exactly these columns, one row per value (leave a cell empty if it does not apply):

```
job,country,item,applies_to,value,low,high,unit,currency,price_year,label,source_name,source_type,url,published,accessed,notes
```

3. Then a short list: "Questions for the owner" and "Assumptions taken".
