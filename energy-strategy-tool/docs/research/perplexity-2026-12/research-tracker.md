# Research tracker

States: not started, prompt written, sent to Perplexity, answer received, quality scored, reprompt written, checked, proposal written, owner decided.

| Job | State | Round | Verdict | Last change |
|---|---|---|---|---|
| 1a grid charges and levies check | quality scored | 1 (free search, four parts) | accept in part; round 2 needed | 2026-12-21 |
| 1b gas price and grid capex | prompt written | 1 | | 2026-12-21 |
| 2a gas and diesel plant | prompt written | 1 | | 2026-12-21 |
| 2b batteries, fuel cells, reactors, renewables | prompt written | 1 | | 2026-12-21 |
| 3 country gaps | prompt written | 1 | | 2026-12-21 |
| 4 large-load discounts | prompt written | 1 | | 2026-12-21 |
| 5 price index | prompt written | 1 | | 2026-12-21 |
| 6 map data | prompt written | 1 | | 2026-12-21 |

## Score tables

One per answer, when it arrives.

| Test | Passed / partly / failed | Note |
|---|---|---|
| Completeness | | |
| Source quality | | |
| Traceability | | |
| Detail | | |
| Honest labels | | |
| Currency | | |
| Consistency | | |

Verdict: accept, accept in part, or reprompt. At most two follow-up rounds per job.

## Notes

- 2026-12-21: tried to send job 1a in the owner's Chrome. Perplexity's Deep Research ("Pesquisa aprofundada") asks for a paid plan; the account is on the free plan. Nothing was sent. Waiting for the owner's choice of route.

## Job 1a, round 1 (free Perplexity search, 2026-12-21)

| Test | Result | Note |
|---|---|---|
| Completeness | partly | All 11 countries answered; French capacity mechanism and some 2027 totals missing |
| Source quality | partly | Mostly primary; three British rows cite a broker's page |
| Traceability | partly | URLs and dates given; the Feed-in Tariff URL does not show the total quoted |
| Detail | passed | Rates, units and arithmetic shown |
| Honest labels | partly | Some broker figures labelled as if from the settlement body |
| Currency | passed | 2026 rates; old values marked |
| Consistency | failed | Banded charges applied to all consumption (Germany, Denmark) |

Random check of five GB and IE rows: four confirmed (RO, Climate Change Levy, Irish capacity charge, AAHEDC), one not confirmed (Feed-in Tariff total).

| Country | Tool | Perplexity | After Claude's check | State |
|---|---|---|---|---|
| GB | 115.6 | 95.3 | not settled | Feed-in, nuclear and capacity market rows need primary sources; CfD not checked |
| IE | 80 | 72.9 | 72.9 | one row confirmed, rest not checked |
| NL | 20 | 19.7 | 19.7 | not checked at source; agrees with the tool |
| DE | 50 | 64.0 (wrong) | about 48.9 | levy band checked at source |
| FR | 33 | 38.1 | doubtful | Claude believes the capacity coefficients are wrongly added up (would give about 34); not checked |
| ES | 40 | 4.6 | not checked | the tool's 40 was never sourced |
| PT | 11.5 | 11.9 | not checked | agrees with the tool |
| NO | 7.6 | 7.5 | not checked | agrees with the tool |
| SE | 34 | 32.4 | not checked | close |
| FI | 28 | 28.1 | not checked | agrees with the tool |
| DK | 4.7 | 12.5 (wrong) | about 5.0 | checked at source |

Verdict: **accept in part**. Nothing changes in the tool.
