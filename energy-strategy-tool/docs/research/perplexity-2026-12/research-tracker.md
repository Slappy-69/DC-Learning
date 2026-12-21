# Research tracker

States: not started, prompt written, sent to Perplexity, answer received, quality scored, reprompt written, checked, proposal written, owner decided.

| Job | State | Round | Verdict | Last change |
|---|---|---|---|---|
| 1a grid charges and levies check | checked | 2 (free search) | accept in part; proposals not written | 2026-12-21 |
| 1b gas price and grid capex | answer received | 1 (free search) | not scored yet | 2026-12-21 |
| 2a gas and diesel plant | quality scored | 1 (free search) | reprompt: values mostly unsourced | 2026-12-21 |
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

## Job 1a, round 2 (follow-up on ES, GB, FR, 2026-12-21)

| Test | Result | Note |
|---|---|---|
| Completeness | partly | All questions answered; British balancing charge (BSUoS) missing in both rounds |
| Source quality | passed | Broker rows replaced by primary bodies |
| Traceability | partly | Some citation links do not match the figure beside them |
| Detail | passed | Rates and arithmetic shown |
| Honest labels | failed | French HTB3 coefficients are not in the decision; "total unchanged" although the rows changed |
| Currency | passed | 2026 |
| Consistency | failed | British total does not add up; capacity charge used 100 MW, not 85 MW average |

### Checked at source by Claude

| Item | Result | Source |
|---|---|---|
| GB Feed-in Tariff, SY16: GBP 1,978,923,990 / 239,616,877 MWh = 8.26 | confirmed | Ofgem SY16 annual report |
| FR HTB3 withdrawal tariff | **not confirmed**: energy 0.42 c/kWh only, no power coefficient | CRE deliberation 2026-104, table 3.4 |
| FR HTB2 long use: b 11.64 to 4.20 EUR/kW, c 0.69 to 0.50 c/kWh | confirmed; Claude's estimate for a flat load about 7.3 EUR/MWh (hours per period approximated) | same, table 3.7 |
| FR excise for high power from 1 Aug 2026 | **not confirmed**: 26.35 EUR/MWh (20.42 plus 5.93 surcharge for the islands), not 20.42 | impots.gouv.fr form 2040-TIC-SD |
| FR formula b1 x P1 + bi x (Pi - Pi-1) | not checked | |
| FR capacity mechanism 2.5 EUR/MWh; data-centre excise rate | not checked | |
| ES system adjustment services | **disputed**: the answer put them "inside wholesale" with no source. Secondary pages give about 17 to 22 EUR/MWh on top of the day-ahead price in 2026 (papernest.es, forbes.es); not checked at a primary source | |

### Where the three countries stand

| Country | Tool | After checks (EUR/MWh) | Proposal |
|---|---|---|---|
| FR | 33.0 (400 kV network 4.1 + 26.35 excise + 2.5) | about 33 on the same basis; about 36 on 225 kV | keep the tool's figure |
| ES | 40 | 4.65 regulated charges; about 25 with system adjustment services (secondary) | none yet: depends on the owner's answer on adjustment services |
| GB | 115.6 | about 110 (GBP 92): Claude's sum of the rows, capacity charge on 85 MW, plus balancing GBP 13.1 from the tool's own secondary guide | none: difference is mainly the Contracts for Difference forecast |

Verdict: **accept in part**. No third round planned. Nothing changes in the tool. For Germany and Denmark, the figures checked in round 1 are close to the tool's (DE about 48.9 against 50; DK about 5.0 against 4.7); it was Perplexity's figures that were wrong. Small proposals at most.

## Job 2a, round 1 (2026-12-21)

Completeness passed; source quality **failed** (defaults handed back with no source); traceability failed; detail passed; honest labels passed (says judgement); currency partly; consistency partly. Verdict: **reprompt**; only the SCR costs and the US cross-checks are usable leads. Not checked at source.
