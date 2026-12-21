# Gas prices by country, and the cost of a transmission grid connection

Research only. Do not ask me questions back.

## What this is for

I am a data centre engineer. I am building a concept-design tool that compares energy supply options (grid, on-site gas engines and turbines, batteries, fuel cells, standby generators, renewables contracts) for data centre campuses in Europe (31 countries: the EU 27, Great Britain, Iceland, Norway and Switzerland). A typical campus is 50 to 500 MW of IT, a flat load running all year, connected at 110 to 400 kV. The tool compares options over 20 years, so prices and costs exclude VAT. Every default needs a source a client can check.

## What is already known (check it; do not just repeat it)

Gas: the tool uses the World Bank monthly "Natural gas, Europe" (TTF) series as the latest price (decided), about EUR 55/MWh of fuel heat (lower heating value unit to be confirmed) from July 2026, with a fall to 44 in 2027 and 40 in 2030. The press reported TTF at EUR 85.6/MWh in November 2026. The high-price test multiplies by 1.3. A transport charge of EUR 4/MWh is added (judgement).

Grid connection: substation EUR 80,000 per MW at 110-150 kV and EUR 70,000 at 220-400 kV (air insulated; gas insulated 1.4 times); cable EUR 680,000 per km at 110-150 kV and 2,080,000 at 220 kV (ACER 2026); a connection charge of EUR 100,000 to 150,000 per MW. A review said the substation and cable totals look low.

The tool uses that one TTF figure for every country except Cyprus, Malta and Iceland, which have their own (higher) judgement figures.

## What to find

1. Gas: the latest monthly value of the World Bank series, with its month and the conversion used (say whether it is gross or net calorific value). Published forward prices or official forecasts for 2027 to 2030. The range TTF actually moved over 2022 to 2026, so a fair high and low test can be set.
2. Gas by country: how much large industrial users pay above or below TTF in each of the countries above (Eurostat's largest bands, national regulators), and gas transmission exit charges per MWh for a large directly connected user.
3. Grid connection: what developers actually pay for a 100 to 500 MW demand connection at 110 to 400 kV: connection charges, substation and cable or line costs, from regulators' cost databases, operators' published connection offers and planning documents. Give GB, IE, NL, DE, FR and ES at least, and say what each figure includes.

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
