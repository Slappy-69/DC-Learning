# Open data for fibre routes, district cooling and hydrogen pipelines in Europe

Research only. Do not ask me questions back.

## What this is for

I am a data centre engineer. I am building a concept-design tool that compares energy supply options (grid, on-site gas engines and turbines, batteries, fuel cells, standby generators, renewables contracts) for data centre campuses in Europe (31 countries: the EU 27, Great Britain, Iceland, Norway and Switzerland). A typical campus is 50 to 500 MW of IT, a flat load running all year, connected at 110 to 400 kV. The tool compares options over 20 years, so prices and costs exclude VAT. Every default needs a source a client can check.

## What is already known (check it; do not just repeat it)

An offline desktop tool bundles map data and shows distance warnings only. Known: PeeringDB needs permission to redistribute; TeleGeography is a commercial licence; OpenStreetMap telecom mapping is patchy; the Hydrogen Infrastructure Map (h2inframap.eu) states no licence and offers no download; OpenStreetMap has a substance=hydrogen tag of unmeasured coverage.

## What to find

1. Fibre: any open national or European fibre backbone or route data (regulators, national broadband maps, European Commission mapping, research networks); licence and coverage; PeeringDB's policy on a bundled, dated extract.
2. District cooling: where networks exist, open location data (utility and city maps, Hotmaps, Heat Roadmap Europe, OpenStreetMap), licences; open data on cooling-water sources (sea, rivers, lakes, aquifers).
3. Hydrogen: whether ENTSOG, GIE and partners permit a bundled extract of routes and with what credit; how many km OpenStreetMap holds per country; which pipelines are built and which planned (operators' own figures); the Clean Hydrogen Observatory map's licence.
For each dataset state clearly whether it may be redistributed inside a commercial program. Put the licence in the notes column.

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
