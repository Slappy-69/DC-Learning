# Job 1a part d (NO, SE, FI, DK): Perplexity free search, round 1

Run 2026-12-21, follow-up in the same chat as part c. Condensed by Claude from the answer. **Sources not yet checked**, except where noted in the tracker.

| Country | Item | Rate | EUR/MWh | Publisher |
|---|---|---|---|---|
| NO (NO3) | Statnett capacity charge, large consumption | 67.50 NOK/kW/yr | 0.85 | Statnett |
| NO | Electricity tax, standard | 7.13 øre/kWh | 6.66 | Skatteetaten |
| NO | **Total before losses** | | **7.51** (tool 7.6); 2027 about 8.91 | |
| SE (SE3, Avesta) | SvK capacity charge | 48 SEK/kW/yr | 0.57 | Svenska kraftnät |
| SE | SvK loss charge, at EUR 50 spot | -0.2 % | -0.10 | Svenska kraftnät |
| SE | Energy tax | 36.0 öre/kWh | 31.91 | Skatteverket |
| SE | **Total** | | **32.37** (tool 34); 2027 about 32.1 | |
| FI | Fingrid consumption fee | 10.47 winter weekdays, 2.97 other | 3.75 | Fingrid |
| FI | Fingrid output fee | 1.07 | 1.07 | Fingrid |
| FI | Electricity tax class I, incl. stockpile fee | 2.325 c/kWh | 23.25 | Vero |
| FI | **Total** | | **28.07** (tool 28) | |
| DK | Energinet capacity subscription | 59,187 DKK/MW/yr | 1.06 | Energinet |
| DK | System tariff | 7.2 øre/kWh | 9.63 | Energinet |
| DK | Grid loss, at EUR 50 spot | 1.42 % | 0.71 | Energinet |
| DK | Electricity tax 2026 and 2027 | 0.8 øre/kWh | 1.07 | Act 1775 of 29 Dec 2025 |
| DK | **Total** | | **12.47** (tool 4.7) | |

Exchange rates used: NOK 10.70, SEK 11.283, DKK 7.4756 per EUR.

Data-centre tax rates, as Perplexity states them: Norway's reduced rate abolished in 2023; Sweden's from 1 July 2023; Finland's ended 1 July 2026; Denmark never had one.

**Clashes with the repo:** the November research dated Norway's change only as "has ended", and dated Finland's change 1 July 2026 (same). 

## Claude's check

- **DK system tariff: error.** Energinet's 2026 tariff table (https://en.energinet.dk/electricity/tariffs/current-tariffs/, read 2026-12-21) gives 7.2 øre/kWh, but **0.72 øre/kWh for consumption above 100 GWh a year**. Perplexity used 7.2 on all 745 GWh.
- Corrected: (100 GWh x DKK 72 + 645 GWh x DKK 7.2) / 745,000 MWh = DKK 15.90 = EUR 2.13/MWh. **DK total about 4.97** (tool 4.7).
- Capacity fee 59,187 DKK/MW and grid loss 1.42 % confirmed in the same table.
