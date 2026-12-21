# Job 1a part b (NL, DE, FR): Perplexity free search, round 1

Run 2026-12-21, https://www.perplexity.ai/session/ce262b9a-bea0-4025-a7f3-46177f06a03c. Condensed by Claude from the answer. All rates 2026, EUR.

| Country | Item | Rate | EUR/MWh | Source |
|---|---|---|---|---|
| NL | TenneT fixed | 12,478.96 /yr | 0.02 | ACM Tarievenbesluit TenneT 2026 https://www.acm.nl/system/files/documents/tarievenbesluit-tennet-2026-acm.pdf |
| NL | TenneT contracted capacity | 49.28 /kW/yr | 6.61 | same |
| NL | TenneT monthly maximum | 6.17 /kW/month | 9.94 | same |
| NL | Energy tax above 10 GWh | 0.00310 /kWh | 3.10 | Belastingdienst, tarieven energiebelasting |
| NL | **Total (their figure)** | | **19.67** (tool 20) | |
| DE | EHV capacity, 2,500 h or more | 53.06 /kW/yr | 7.12 | 50Hertz Price Sheet 2026 |
| DE | EHV energy | 0.69 ct/kWh | 6.90 | same |
| DE | Offshore levy | 0.941 ct/kWh | 9.41 | Bundesnetzagentur |
| DE | KWKG levy | 0.446 ct/kWh | 4.46 | Netztransparenz |
| DE | §19 StromNEV levy, group A' | 1.559 ct/kWh | 15.59 **WRONG** | Netztransparenz |
| DE | Electricity tax | 20.50 /MWh | 20.50 | StromStG §3 |
| DE | **Total (their figure)** | | **63.98, not accepted** (tool 50) | |
| FR | TURPE HTB2 capacity | 40.68 /kW/yr (five bands added) | 5.46 | CRE deliberation 2026-104 |
| FR | TURPE HTB2 energy | 0.60 ct/kWh (equal weights assumed) | 6.00 | same |
| FR | TURPE management | 15,857.88 /yr | 0.02 | same |
| FR | CTA | 5 % of fixed TURPE | 0.27 | CNIEG |
| FR | Accise, high power | 26.35 /MWh | 26.35 | DGFiP table 2026 |
| FR | **Total (their figure)** | | **38.11** (tool 33) | |

2027 (provisional): NL about 16.90; DE levies only 36.21; FR no published value.

## Claude's check

- **DE §19 levy: error.** Netztransparenz 2026: A' 1.559 ct/kWh covers only the first 1,000,000 kWh per point of delivery; above that B' is 0.050 (read 2026-12-21). Claude reads B' as replacing A' above 1 GWh (the page says "additional maximum", so this is Claude's reading). Then the levy is about 0.52 EUR/MWh, and the DE total is about **48.9**, against the tool's 50.
- **FR: its remark that the tool's 33 leaves out the accise is wrong.** The tool's 33 is network 7.0 plus accise 26.35 (see the November research). The difference is in the network part.
- **FR capacity formula** (adding five coefficients at 100 MW each) has not been checked. The capacity mechanism charge (from November 2026) is missing.
