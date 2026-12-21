# Job 1a part a (GB, IE): Perplexity free search, round 1

Run 2026-12-21, https://www.perplexity.ai/session/20eb8a7d-edfb-4cc1-b105-e8fc0b6efa2c. 137 sources listed. Condensed by Claude: the CSV rows are copied; the prose is shortened. **Not yet checked at source.**

Headline: GB EUR 95.27/MWh (tool 115.6); IE EUR 72.87/MWh (tool 80). GBP 0.8377 per EUR.

- GB difference: mainly the CfD interim levy, day-weighted GBP 5.44/MWh for 2026/27.
- IE: system services and imperfections charges are stated to be separate bills (TUoS and SEM). Perplexity suggests the tool used older rates.
- 2027: CCL GBP 0.00827/kWh; CfD operational levy GBP 0.1714/MWh.

```csv
job,country,item,applies_to,value,low,high,unit,currency,price_year,label,source_name,source_type,url,published,accessed,notes
GB-DC-2026,GB,TNUoS demand residual T-Demand4,100 MW,10.205,,,GBP/MWh,GBP,2026/27,derived,NESO Statement of Use of System Charges,regulator,https://www.neso.energy/document/379596/download,2026-01-30,2026-12-21,"GBP 20,829.236682/site/day x 365 / 745,000 MWh"
GB-DC-2026,GB,TNUoS locational demand average HH,100 MW,0.375,,,GBP/MWh,GBP,2026/27,derived,NESO Statement of Use of System Charges,regulator,https://www.neso.energy/document/379596/download,2026-01-30,2026-12-21,"GBP 2.793189/kW"
GB-DC-2026,GB,Renewables Obligation,100 MW,32.728,,,GBP/MWh,GBP,2026/27,derived,Ofgem RO buy-out price,regulator,https://www.ofgem.gov.uk/data/renewables-obligation-buy-out-price-and-mutualisation-threshold-and-ceilings-2026-2027,2026-03-31,2026-12-21,"69.34/ROC x 0.472 ROC/MWh"
GB-DC-2026,GB,Feed-in Tariff levy,100 MW,7.785,,,GBP/MWh,GBP,2025/26,derived,Ofgem FIT Quarterly Report Issue 64,regulator,https://www.ofgem.gov.uk/sites/default/files/2026-06/Feed-in-Tariffs-FIT-Quarterly-Report-Issue-64.pdf,2026-06-29,2026-12-21,"Old year"
GB-DC-2026,GB,CfD interim levy day-weighted,100 MW,5.4373,,,GBP/MWh,GBP,2026/27,derived,EMR Settlement Key Figures 2026/27,settlement body,https://www.emrsettlement.co.uk/document/settlement-data/key-figures-for-payment-2026-27/,2026-11-06,2026-12-21,
GB-DC-2026,GB,CfD operational costs levy,100 MW,0.1463,,,GBP/MWh,GBP,2026/27,sourced,EMR Settlement Key Figures 2026/27,settlement body,https://www.emrsettlement.co.uk/document/settlement-data/key-figures-for-payment-2026-27/,2026-11-06,2026-12-21,
GB-DC-2026,GB,Nuclear RAB interim levy,100 MW,4.251,,,GBP/MWh,GBP,2026/27,derived,"LCCC via EMR (URL is a broker)",settlement body,https://www.purelyenergy.co.uk/tools/charges/nuclear-rab-levy,2026-12-21,2026-12-21,"BROKER SOURCE"
GB-DC-2026,GB,Nuclear RAB operational levy,100 MW,0.063,,,GBP/MWh,GBP,2026/27,sourced,"LCCC via EMR (URL is a broker)",settlement body,https://www.purelyenergy.co.uk/tools/charges/nuclear-rab-levy,2026-12-21,2026-12-21,"BROKER SOURCE"
GB-DC-2026,GB,Capacity Market supplier charge,100 MW,10.360,,,GBP/MWh,GBP,2026/27,inference,"EMR Settlement (URL is a broker)",settlement body,https://www.purelyenergy.co.uk/tools/charges/capacity-market-supplier-obligation,2026-11-06,2026-12-21,"BROKER SOURCE; GBP 3.474bn, assumed 45 GW peak"
GB-DC-2026,GB,Climate Change Levy,100 MW,8.010,,,GBP/MWh,GBP,2026/27,sourced,GOV.UK Climate Change Levy rates,government,https://www.gov.uk/guidance/climate-change-levy-rates,2026-04-01,2026-12-21,
GB-DC-2026,GB,AAHEDC,100 MW,0.443,,,GBP/MWh,GBP,2026/27,sourced,NESO Charging Statement,regulator,https://www.neso.energy/document/384481/download,2026-07-15,2026-12-21,
GB-DC-2026,GB,Total,100 MW,95.27,,,EUR/MWh,EUR,2026/27,derived,Sum of rows,calculation,,2026-12-21,2026-12-21,"GBP 79.80"
IE-DC-2026,IE,TUoS demand network capacity DTS-T,100 MW,0.336,,,EUR/MWh,EUR,2026/27,derived,EirGrid Statement of Charges,grid operator,https://www.eirgrid.ie/sites/default/files/publications/Statement_of_Charges_2026-2027.pdf,2026-09-09,2026-12-21,"EUR 2,502.8933/MW/yr"
IE-DC-2026,IE,TUoS demand network transfer DTS-T,100 MW,4.6316,,,EUR/MWh,EUR,2026/27,sourced,EirGrid Statement of Charges,grid operator,https://www.eirgrid.ie/sites/default/files/publications/Statement_of_Charges_2026-2027.pdf,2026-09-09,2026-12-21,
IE-DC-2026,IE,TUoS system services DTS-T,100 MW,24.172,,,EUR/MWh,EUR,2026/27,derived,EirGrid Statement of Charges,grid operator,https://www.eirgrid.ie/sites/default/files/publications/Statement_of_Charges_2026-2027.pdf,2026-09-09,2026-12-21,"2 h at 26.3695, 22 h at 23.9722"
IE-DC-2026,IE,Network imperfections charge,100 MW,18.81,,,EUR/MWh,EUR,2026/27,sourced,SEM Committee decision,regulator,https://www.semcommittee.com/files/semcommittee/2026-08/2808SEM-26-462627ImperfectionsChargesDecisionPaper.pdf,2026-08-28,2026-12-21,
IE-DC-2026,IE,Supplier capacity charge,100 MW,24.53,,,EUR/MWh,EUR,2026/27,sourced,SEM Committee decision,regulator,https://www.semcommittee.com/files/semcommittee/2026-08/SEM2652SEMTariffsandChargesforTY2026-27DecisionPaper.pdf,2026-08-01,2026-12-21,
IE-DC-2026,IE,PSO levy large commercial,100 MW,0.387,,,EUR/MWh,EUR,2026/27,derived,CRU PSO decision,regulator,https://www.cru.ie/about-us/news/cru-approves-202627-electricity-network-charges-and-reduced-pso-levy/,2026-07-29,2026-12-21,"EUR 0.24/kVA/month"
IE-DC-2026,IE,Total,100 MW,72.87,,,EUR/MWh,EUR,2026/27,derived,Sum of rows,calculation,,2026-12-21,2026-12-21,
```

Perplexity's questions: which GB TNUoS zone; Capacity Market exposure; whether an Irish 110 kV site is DTS-T; SEMO market operator charge (about EUR 0.13/MWh) omitted; CfD reconciliation.

Assumptions it took: T-Demand4 band; average locational tariff; 45 GW GB winter peak; FiT from 2025/26; flat load two hours a day at the Irish peak rate; kVA = kW for the PSO levy.
