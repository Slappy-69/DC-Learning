# Independent check: non-energy electricity charges for large data centres

Research only. Do not ask me questions back.

## What this is for

I am a data centre engineer. I am building a concept-design tool that compares energy supply options (grid, on-site gas engines and turbines, batteries, fuel cells, standby generators, renewables contracts) for data centre campuses in Europe (31 countries: the EU 27, Great Britain, Iceland, Norway and Switzerland). A typical campus is 50 to 500 MW of IT, a flat load running all year, connected at 110 to 400 kV. The tool compares options over 20 years, so prices and costs exclude VAT. Every default needs a source a client can check.

## What is already known (check it; do not just repeat it)

The tool adds one figure per country (EUR per MWh, VAT excluded) on top of the wholesale price. It stands for network charges plus levies and electricity taxes, for a flat 100 MW load at transmission level with no discounts. It is the largest single input and nobody has checked it. Great Britain's 115.6 = transmission charge GBP 10.8 + levies GBP 86.0, at 0.8377 GBP per EUR; the levies came partly from an industry guide.

| Country | Tool's figure, EUR/MWh |
|---|---|
| GB | 115.6 |
| IE | 80 |
| NL | 20 |
| DE | 50 |
| FR | 33 |
| ES | 40 |
| PT | 11.5 |
| NO | 7.6 |
| SE | 34 |
| FI | 28 |
| DK | 4.7 |

## What to find

For each of the 11 countries in the table, rebuild the figure yourself from primary sources for 2026 (and 2027 where published). Assume 100 MW contracted and peak, 85 MW average (745 GWh a year), transmission connected, data centre with no energy-intensive relief.

One table per country: each charge or levy, its rate, unit, who publishes it, and its EUR/MWh for this customer (show the arithmetic). Then the total, and how it differs from the tool's figure, with the reason. For Great Britain read each levy at the body that sets it. For Ireland check that the system services charge and the imperfections charge are not the same money counted twice.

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
