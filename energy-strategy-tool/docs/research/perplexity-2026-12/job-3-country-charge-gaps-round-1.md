# Missing electricity charges and levies for some European countries

Research only. Do not ask me questions back.

## What this is for

I am a data centre engineer. I am building a concept-design tool that compares energy supply options (grid, on-site gas engines and turbines, batteries, fuel cells, standby generators, renewables contracts) for data centre campuses in Europe (31 countries: the EU 27, Great Britain, Iceland, Norway and Switzerland). A typical campus is 50 to 500 MW of IT, a flat load running all year, connected at 110 to 400 kV. The tool compares options over 20 years, so prices and costs exclude VAT. Every default needs a source a client can check.

## What is already known (check it; do not just repeat it)

Earlier research (November 2026) covered 31 countries. The items below were not found, not readable, or only found for an older year.

## What to find

For a data centre of about 100 MW at transmission level:

1. Yearly grid charge per MW of contracted or peak demand: Cyprus, Lithuania, Malta, Poland (the PSE rate table), Sweden (the Svenska kraftnät price list); 2026 values for Czechia, Croatia and France (the grid from 1 August 2026); Iceland (only a 2022 tariff was read).
2. Levies and electricity tax per MWh: Lithuania, Iceland, Malta; Hungary's KÁT charge for large users; Greece at high voltage; Luxembourg's electricity tax; Estonia's 2026 renewables fee; the missing parts for Latvia, Cyprus, Croatia, Slovenia and Bulgaria; Poland's 2026 excise; France's capacity mechanism; Norway's rate for data centres.
3. Do not search for Italy's ARERA general system charge tables or EirGrid's 2026/27 demand tariffs.

Try national-language searches and the regulator's own site. Where a page is a PDF table, give the table and row.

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
