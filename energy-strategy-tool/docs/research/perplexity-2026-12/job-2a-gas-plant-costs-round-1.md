# Cost, performance and delivery time of gas and diesel plant

Research only. Do not ask me questions back.

## What this is for

I am a data centre engineer. I am building a concept-design tool that compares energy supply options (grid, on-site gas engines and turbines, batteries, fuel cells, standby generators, renewables contracts) for data centre campuses in Europe (31 countries: the EU 27, Great Britain, Iceland, Norway and Switzerland). A typical campus is 50 to 500 MW of IT, a flat load running all year, connected at 110 to 400 kV. The tool compares options over 20 years, so prices and costs exclude VAT. Every default needs a source a client can check.

## What is already known (check it; do not just repeat it)

- gasRecip: capexPerKW=1650 €/kW; fomPerKW=9.75 €/kW/yr (2015 €); vomPerMWh=5.4 €/MWh (2015 €); eff=0.48 electrical efficiency (LHV); msl=0.3 min stable load fraction; unitMW=12 MW; life=25 yr; m2PerMW=200 m²/MWe; stackM=25 m; procM=36 months; buildM=12 months; noxMg=190 mg/Nm³ NOx at 15 % O₂, without SCR
- gasRecipHs: capexPerKW=1650 €/kW; fomPerKW=9.75 €/kW/yr (2015 €); vomPerMWh=5.4 €/MWh (2015 €); eff=0.44 electrical efficiency (LHV); msl=0.3 min stable load fraction; unitMW=3 MW; life=25 yr; m2PerMW=200 m²/MWe; stackM=12 m; procM=24 months; buildM=6 months; noxMg=190 mg/Nm³ NOx at 15 % O₂, without SCR
- gasTurbine: capexPerKW=2050 €/kW; fomPerKW=12 €/kW/yr; vomPerMWh=6 €/MWh; eff=0.38 electrical efficiency (LHV); msl=0.4 min stable load fraction; unitMW=35 MW; life=25 yr; m2PerMW=200 m²/MWe; stackM=30 m; procM=18 months; buildM=6 months; noxMg=31 mg/Nm³ NOx at 15 % O₂, without SCR
- gasTurbineCc: capexPerKW=2150 €/kW; fomPerKW=20 €/kW/yr; vomPerMWh=4 €/MWh; eff=0.57 electrical efficiency (LHV); msl=0.4 min stable load fraction; unitMW=150 MW; life=30 yr; m2PerMW=150 m²/MWe; stackM=40 m; procM=48 months; buildM=24 months; noxMg=31 mg/Nm³ NOx at 15 % O₂, without SCR
- chp: capexPerKW=1300 €/kW; fomPerKW=20 €/kW/yr; vomPerMWh=10 €/MWh; eff=0.42 electrical efficiency (LHV); heatToPower=1 MWth recoverable per MWe; absorptionCOP=0.7 COP; msl=0.4 min stable load fraction; unitMW=4.5 MW; life=20 yr; m2PerMW=280 m²/MWe (recip + 40 %); stackM=25 m; sizeFraction=1 fraction of average facility load; procM=21 months; buildM=9 months; noxMg=190 mg/Nm³ NOx at 15 % O₂, without SCR
- rented: rentalPerKWMonth=42 €/kW/month; vomPerMWh=10 €/MWh; eff=0.38 electrical efficiency; msl=0.3 min stable load fraction; unitMW=1.5 MW; m2PerMW=150 m²/MW; stackM=10 m; procM=2 months; buildM=2 months; noxMg=190 mg/Nm³ NOx at 15 % O₂, without SCR
- backupDiesel: capexPerKW=900 €/kW; fomPerKW=8 €/kW/yr; unitMW=2.5 MW; eff=0.38 electrical efficiency; life=25 yr; m2PerUnit=100 m² per unit incl. access; stackM=10 m; procM=20 months; buildM=6 months; noxMg=750 mg/Nm³ NOx at 15 % O₂, without SCR
- backupGas: capexPerKW=550 €/kW; fomPerKW=9 €/kW/yr; unitMW=2 MW; eff=0.4 electrical efficiency; life=25 yr; m2PerUnit=110 m² per unit incl. access; stackM=10 m; procM=12 months; buildM=6 months; noxMg=190 mg/Nm³ NOx at 15 % O₂, without SCR

Names: gasRecip = 12 MW medium-speed gas engines; gasRecipHs = 3 MW high-speed gas gensets; gasTurbine = 35 MW open cycle; gasTurbineCc = combined cycle; chp = gas engine with heat recovery; rented = rented modules; backupDiesel and backupGas = standby sets.

## What to find

For each of the eight plant types: installed capex (EUR or original currency per kW, saying what is included: equipment only, EPC, or total installed), fixed O&M per kW a year, variable O&M per MWh, net electrical efficiency (LHV), minimum stable load, asset life, lead time from order to delivery in Europe in 2026, build time, and NOx before abatement. Also the cost and O&M of NOx abatement (SCR). Give default, low and high. Prefer 2024 to 2026 sources; say the price year.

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
