# Do data centres qualify for discounts on network charges and levies?

Research only. Do not ask me questions back.

## What this is for

I am a data centre engineer. I am building a concept-design tool that compares energy supply options (grid, on-site gas engines and turbines, batteries, fuel cells, standby generators, renewables contracts) for data centre campuses in Europe (31 countries: the EU 27, Great Britain, Iceland, Norway and Switzerland). A typical campus is 50 to 500 MW of IT, a flat load running all year, connected at 110 to 400 kV. The tool compares options over 20 years, so prices and costs exclude VAT. Every default needs a source a client can check.

## What is already known (check it; do not just repeat it)

Germany: bandload discount, StromNEV section 19(2): at least 7,000 use hours and over 10 GWh a year; charge no less than 20 % (15 % at 7,500 h, 10 % at 8,000 h); regulator approval; the ordinance's future after 2028 is open. Leads not checked: Spain Royal Decree 1106/2020; Portugal reductions on the CIEG part; France's reduction for electro-intensive sites; Hungary MEKH decree 10/2024; Poland's 15 % and 25 % rates; Switzerland's refunds; Croatia's and Slovenia's reduced classes.

## What to find

For each of the 31 countries (countries with a lead above first): can a data centre qualify (yes, no, only with conditions)? The rule and its legal reference; the size of the reduction and what it applies to (network charge, levies or both); the conditions (hours, volume, sector code, approval); the expiry or review date; and the official web page that states it.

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
