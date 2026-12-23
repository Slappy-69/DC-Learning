// Generated from the verified-defaults register of 2026-12-22 (research of December 2026). Prices and costs only.
// Checked against the source by Claude, not by a person.
export const PRICE_ITEMS = {
 "tech.solarGround.capexPerKW": {
  "value": 600,
  "low": 560,
  "high": 900,
  "source": "DESNZ, Electricity Generation Costs 2025, Annex A; solar, 2030, medium GBP 500/kW",
  "year": "2024-2026",
  "url": "https://assets.publishing.service.gov.uk/media/69d8efec96c86b7513170229/annex-a-additional-estimates-and-key-assumptions-2025.xlsx",
  "accessed": "2026-12-22",
  "note": "GBP 500 = EUR 598. The Danish 2026 sheet gives 458 EUR/kWp in 2020 money, about 561 today. Fraunhofer 2024 gives 700-900: the tool uses its low end."
 },
 "tech.gasRecip.capexPerKW": {
  "value": 720,
  "low": 600,
  "high": 1800,
  "source": "DESNZ, Electricity Generation Costs 2025, Annex A; Gas reciprocating engine: GBP 500/600/700 per kW",
  "year": "2024 GBP",
  "url": "https://assets.publishing.service.gov.uk/media/69d8efec96c86b7513170229/annex-a-additional-estimates-and-key-assumptions-2025.xlsx",
  "accessed": "2026-12-22",
  "note": "GBP 600 = EUR 718. UK plant of six 3.45 MW engines for peak running. It leaves out connection costs. A continuous plant for a data centre, with NOx clean-up, may cost more. The tool's 1,650 is a United States market figure (RaboResearch USD 1,700-2,000, confirmed). The Danish sheet for a Wartsila 34SG plant gives 0.52 M/MW in 2020 money. The owner must choose the market."
 },
 "tech.gasRecip.fomPerKW": {
  "value": 12.7,
  "low": 9.1,
  "high": 26,
  "source": "Danish Energy Agency, Technology Data for Generation of Electricity and District Heating, data sheet v0019 (Aug 2026); 06 Gas engines, row 33: 10,370 EUR/MW",
  "year": "2025 EUR",
  "url": "https://ens.dk/media/8615/download",
  "accessed": "2026-12-22",
  "note": "The new edition is in 2020 money: 10.37 x 1.2255 (Eurostat prices). The UK study gives GBP 14.6 = EUR 17.5."
 },
 "tech.gasRecip.vomPerMWh": {
  "value": 7,
  "low": 5.2,
  "high": 15.6,
  "source": "Danish Energy Agency, Technology Data for Generation of Electricity and District Heating, data sheet v0019 (Aug 2026); 06 Gas engines, row 32: 5.742",
  "year": "2025 EUR",
  "url": "https://ens.dk/media/8615/download",
  "accessed": "2026-12-22",
  "note": "5.742 x 1.2255. The UK study gives EUR 4.9 to 8.1."
 },
 "tech.gasRecipHs.capexPerKW": {
  "value": 720,
  "low": 600,
  "high": 1800,
  "source": "DESNZ, Electricity Generation Costs 2025, Annex A; Gas reciprocating engine: GBP 500/600/700 per kW",
  "year": "2024 GBP",
  "url": "https://assets.publishing.service.gov.uk/media/69d8efec96c86b7513170229/annex-a-additional-estimates-and-key-assumptions-2025.xlsx",
  "accessed": "2026-12-22",
  "note": "GBP 600 = EUR 718. UK plant of six 3.45 MW engines for peak running. It leaves out connection costs. A continuous plant for a data centre, with NOx clean-up, may cost more. The tool's 1,650 is a United States market figure (RaboResearch USD 1,700-2,000, confirmed). The Danish sheet for a Wartsila 34SG plant gives 0.52 M/MW in 2020 money. The owner must choose the market."
 },
 "tech.gasRecipHs.fomPerKW": {
  "value": 12.7,
  "low": 9.1,
  "high": 26,
  "source": "Danish Energy Agency, Technology Data for Generation of Electricity and District Heating, data sheet v0019 (Aug 2026); 06 Gas engines, row 33",
  "year": "2025 EUR",
  "url": "https://ens.dk/media/8615/download",
  "accessed": "2026-12-22",
  "note": "As tech.gasRecip."
 },
 "tech.gasRecipHs.vomPerMWh": {
  "value": 7,
  "low": 5.2,
  "high": 15.6,
  "source": "Danish Energy Agency, Technology Data for Generation of Electricity and District Heating, data sheet v0019 (Aug 2026); 06 Gas engines, row 32",
  "year": "2025 EUR",
  "url": "https://ens.dk/media/8615/download",
  "accessed": "2026-12-22",
  "note": "As tech.gasRecip."
 },
 "tech.gasTurbine.fomPerKW": {
  "value": 9,
  "low": 7.7,
  "high": 25.4,
  "source": "US EIA, Assumptions to the Annual Energy Outlook 2026: Electricity Market Module (Apr 2026); Table 3: USD 9.99",
  "year": "2025 USD",
  "url": "https://www.eia.gov/outlooks/aeo/assumptions/pdf/EMM_Assumptions.pdf",
  "accessed": "2026-12-22",
  "note": "Same source as the cost. The Danish sheet for 5-40 MW gives 20.7 in 2020 money."
 },
 "tech.gasTurbineCc.capexPerKW": {
  "value": 1200,
  "low": 960,
  "high": 2250,
  "source": "DESNZ, Electricity Generation Costs 2025, Annex A; CCGT: GBP 800/1,000/1,100",
  "year": "2024 GBP",
  "url": "https://assets.publishing.service.gov.uk/media/69d8efec96c86b7513170229/annex-a-additional-estimates-and-key-assumptions-2025.xlsx",
  "accessed": "2026-12-22",
  "note": "GBP 1,000 = EUR 1,196. Fraunhofer: 900-1,300. EIA 2026: USD 1,032-1,086. The tool's 2,150 is a United States market quote (RaboResearch USD 2,300-2,500, confirmed). A 1,666 MW plant: a 150 MW block costs more per kW."
 },
 "tech.dieselPrime.vomPerMWh": {
  "value": 7.8,
  "low": 3.4,
  "high": 11.1,
  "source": "Danish Energy Agency, Technology Data for Generation of Electricity and District Heating, data sheet v0019 (Aug 2026); 50 Diesel engine farm, row 32: 6.38 (2.77-9.04)",
  "year": "2025 EUR",
  "url": "https://ens.dk/media/8615/download",
  "accessed": "2026-12-22",
  "note": "6.38 x 1.2255. The tool is above the range."
 },
 "tech.smr.capexPerKW": {
  "value": 8800,
  "low": 6000,
  "high": 16000,
  "source": "US EIA, Assumptions to the Annual Energy Outlook 2026: Electricity Market Module (Apr 2026); Table 3: USD 9,831",
  "year": "2025 USD",
  "url": "https://www.eia.gov/outlooks/aeo/assumptions/pdf/EMM_Assumptions.pdf",
  "accessed": "2026-12-22",
  "note": "EUR 8,835 at 1.1127, newer than the figure in the tool. Denmark: 6 to 16 M/MW for first units."
 },
 "tech.hydrogen.fomPerKW": {
  "value": 69,
  "low": 58,
  "high": 69,
  "source": "Danish Energy Agency, Technology Data for Generation of Electricity and District Heating, data sheet v0019 (Aug 2026); 12 LT-PEMFC, row 32",
  "year": "2020 EUR",
  "url": "https://ens.dk/media/8615/download",
  "accessed": "2026-12-22",
  "note": "5 % of capex in the source."
 },
 "existing.types.ccgt.vomPerMWh": {
  "value": 4.7,
  "low": 3.2,
  "high": 7.4,
  "source": "Danish Energy Agency, Technology Data for Generation of Electricity and District Heating, data sheet v0019 (Aug 2026); 05, row 32",
  "year": "2020 EUR",
  "url": "https://ens.dk/media/8615/download",
  "accessed": "2026-12-22",
  "note": "UK: EUR 5.3."
 },
 "tech.backupDiesel.fomPerKW": {
  "value": 9.4,
  "low": null,
  "high": null,
  "source": "Danish Energy Agency, Technology Data for Generation of Electricity and District Heating, data sheet v0019 (Aug 2026); 50 Diesel engine farm, row 33: 9.36",
  "year": "2020 EUR",
  "url": "https://ens.dk/media/8615/download",
  "accessed": "2026-12-22",
  "note": "About 11.5 in today's money."
 },
 "tech.backupHvo.fomPerKW": {
  "value": 9.4,
  "low": null,
  "high": null,
  "source": "Danish Energy Agency, Technology Data for Generation of Electricity and District Heating, data sheet v0019 (Aug 2026); 50 Diesel engine farm, row 33: 9.36",
  "year": "2020 EUR",
  "url": "https://ens.dk/media/8615/download",
  "accessed": "2026-12-22",
  "note": "About 11.5 in today's money."
 },
 "tech.substation.connCapexPerMW_hv": {
  "value": 113000,
  "low": null,
  "high": null,
  "source": "50Hertz, Preisblatt 2026; p. 4: EUR 113.15/kW",
  "year": "2026",
  "url": "https://www.50hertz.com/xspProxy/api/staticfiles/50hertz-client/dokumente/vertragspartner/netzkunden/netzzugang/251205_finales%20preisblatt%2050hertz%202026.pdf",
  "accessed": "2026-12-22",
  "note": "For the 380/110 kV transformer level in Germany."
 },
 "tech.substation.connCapexPerMW_ehv": {
  "value": 97000,
  "low": null,
  "high": null,
  "source": "50Hertz, Preisblatt 2026; p. 4: EUR 96.91/kW",
  "year": "2026",
  "url": "https://www.50hertz.com/xspProxy/api/staticfiles/50hertz-client/dokumente/vertragspartner/netzkunden/netzzugang/251205_finales%20preisblatt%2050hertz%202026.pdf",
  "accessed": "2026-12-22",
  "note": "Germany's one-off construction contribution. The plant to connect the site is extra. Other countries: not found."
 },
 "tech.substation.gisMultiplier": {
  "value": 1.15,
  "low": 0.9,
  "high": 1.2,
  "source": "ACER, Unit Investment Cost Indicators 2026; Table I.2, new AIS and new GIS medians",
  "year": "2026",
  "url": "https://www.acer.europa.eu/sites/default/files/documents/Publications/ACER-2026-Unit-Investment-Cost-Indicators.pdf",
  "accessed": "2026-12-22",
  "note": "Ratios 1.09, 0.91 and 1.17 for the three sizes."
 },
 "fuel.gasTransportAdder": {
  "value": 2.5,
  "low": 0.1,
  "high": 6.5,
  "source": "Eurostat, Gas prices components for non-household consumers (nrg_pc_203_c), 2025; NETC, band I6, EU27",
  "year": "2025",
  "url": "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/nrg_pc_203_c?lang=EN&time=2025",
  "accessed": "2026-12-22",
  "note": "EU average network cost for users above 4 PJ a year is EUR 2.3/MWh gross, 2.5 net. Range Belgium 0.1 to Finland 5.9 gross. A small on-site plant may fall in a dearer band."
 },
 "ppa.strike.wind": {
  "value": 82.6,
  "low": null,
  "high": null,
  "source": "LevelTen Energy, Corporates choose hybrid PPAs (23 Jul 2026); hybrid 24 % above solar, 15 % below wind",
  "year": "Q2 2026",
  "url": "https://www.leveltenenergy.com/post/corporates-choose-hybrid-ppas",
  "accessed": "2026-12-22",
  "note": "Within 10 %, but the tool's 86 comes from a wrong conversion. LevelTen's own ratios with solar at EUR 56.59 give 56.59 x 1.24 / 0.85 = EUR 82.6."
 },
 "ppa.strike.hybrid": {
  "value": 70.2,
  "low": null,
  "high": null,
  "source": "LevelTen Energy, Corporates choose hybrid PPAs (23 Jul 2026); \"24% higher than solar PPAs\"",
  "year": "Q2 2026",
  "url": "https://www.leveltenenergy.com/post/corporates-choose-hybrid-ppas",
  "accessed": "2026-12-22",
  "note": "56.59 x 1.24 = 70.2. A plain solar and wind average gives 69.6. Check that LevelTen's hybrid means the same product."
 }
};
export const PRICE_ADDERS = {
 "PT": {
  "value": 24.7,
  "low": 19.5,
  "high": 31.8,
  "source": "ERSE access tariff 2026 and electricity tax (November research, EUR 11.5) plus system services: ERSE, public consultation 142, supporting document, p. 4, EUR 13.18 per MWh in 2025",
  "year": "2025-2026",
  "url": "https://www.erse.pt/media/vmspkbki/cp142-2026_doc_justificativo_diretiva_custos_ss.pdf",
  "accessed": "2026-12-23",
  "note": "Work package 50: one definition for every country (network, levies and taxes, system services). Was 11.5, without system services. System services were EUR 7.99 in 2024 and 20.26 from January to May 2026."
 },
 "BE": {
  "value": 10.6,
  "low": null,
  "high": null,
  "source": "Eurostat, Electricity prices components for non-household consumers (nrg_pc_205_c), 2025; band IG (150 GWh a year or more)",
  "year": "2025",
  "url": "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/nrg_pc_205_c?lang=EN&time=2025",
  "accessed": "2026-12-22",
  "note": "Eurostat component data: network cost plus taxes, fees and levies, without VAT. Elia network 8.3 + regional surcharge from November supports it. The band includes energy-intensive users with discounts a data centre may not get."
 },
 "BG": {
  "value": 8.6,
  "low": null,
  "high": null,
  "source": "Eurostat, Electricity prices components for non-household consumers (nrg_pc_205_c), 2025; band IG (150 GWh a year or more)",
  "year": "2025",
  "url": "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/nrg_pc_205_c?lang=EN&time=2025",
  "accessed": "2026-12-22",
  "note": "Eurostat component data: network cost plus taxes, fees and levies, without VAT. Before a state compensation of EUR 8.4. The band includes energy-intensive users with discounts a data centre may not get."
 },
 "CZ": {
  "value": 18.6,
  "low": null,
  "high": null,
  "source": "ERU (Czech regulator), Price decision 13/2025 for 2026; points 2.2, 2.x and 3.1",
  "year": "2026",
  "url": "https://portal.gov.cz/vestniky/eeuaau7/1612558547.pdf",
  "accessed": "2026-12-22",
  "note": "CZK 455/MWh: capacity 203.0, use 59.41, system services 164.24, tax 28.3, at 24.435 CZK/EUR. State support for renewables ends after 2027 (November research)."
 },
 "GR": {
  "value": 7.2,
  "low": null,
  "high": null,
  "source": "Eurostat, Electricity prices components for non-household consumers (nrg_pc_205_c), 2025; band IG (150 GWh a year or more)",
  "year": "2025",
  "url": "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/nrg_pc_205_c?lang=EN&time=2025",
  "accessed": "2026-12-22",
  "note": "Eurostat component data: network cost plus taxes, fees and levies, without VAT. The transmission rate seen in November was 7.1. The band includes energy-intensive users with discounts a data centre may not get."
 },
 "HU": {
  "value": 49.5,
  "low": null,
  "high": null,
  "source": "Eurostat, Electricity prices components for non-household consumers (nrg_pc_205_c), 2025; band IG (150 GWh a year or more)",
  "year": "2025",
  "url": "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/nrg_pc_205_c?lang=EN&time=2025",
  "accessed": "2026-12-22",
  "note": "Eurostat component data: network cost plus taxes, fees and levies, without VAT. Higher than today's value. The band includes energy-intensive users with discounts a data centre may not get."
 },
 "IT": {
  "value": 32.6,
  "low": 22.4,
  "high": 33,
  "source": "e-distribuzione (ARERA tariffs), AAT2 tariff 2026 and system charges Apr-Jun 2026; lett. i), above 380 kV",
  "year": "Q2 2026",
  "url": "https://www.e-distribuzione.it/content/dam/e-distribuzione/a-chi-ci-rivolgiamo/venditori/2026/Oneri_A_UC_annuali_Del_98_26.pdf",
  "accessed": "2026-12-22",
  "note": "44.63 EUR/kW over 7,446 h = 6.0, plus energy 26.6 EUR/MWh (of which renewables 25.09). Capacity market and dispatch charges are not included. Eurostat gives 22.4, which includes discounted heavy industry. The owner had closed this gap (question 202): this source was not known then."
 },
 "LV": {
  "value": 3.3,
  "low": 3.3,
  "high": 11.1,
  "source": "AST (Latvia), Transmission tariff 2026-2028; 330 kV table",
  "year": "2026",
  "url": "https://ast.lv/en/content/transmission-tariff",
  "accessed": "2026-12-22",
  "note": "1.39 + 6.759 EUR/kW over 7,446 h + tax 1.01 (tax from November research). At a lower voltage Eurostat gives 11.1."
 },
 "PL": {
  "value": 20.4,
  "low": 20,
  "high": 25,
  "source": "PSE, Taryfa PSE S.A. 2026; Tables 1 to 5, p. 41",
  "year": "2026",
  "url": "https://www.pse.pl/documents/20182/7005343691/20260116_Tekst_Taryfy_na_2026_tekst_jednolity.pdf",
  "accessed": "2026-12-22",
  "note": "PLN 90.5/MWh: fixed 15.5, variable 10.58, quality 33.2, renewables 7.3, CHP 3.0, capacity fee about 16.0, excise 5.0 (excise not re-opened), at 4.4338 PLN/EUR. Eurostat shows 99.8, but that counts EUR 46 of environmental tax that looks like carbon cost."
 },
 "RO": {
  "value": 30.6,
  "low": null,
  "high": null,
  "source": "Eurostat, Electricity prices components for non-household consumers (nrg_pc_205_c), 2025; band IG (150 GWh a year or more)",
  "year": "2025",
  "url": "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/nrg_pc_205_c?lang=EN&time=2025",
  "accessed": "2026-12-22",
  "note": "Eurostat component data: network cost plus taxes, fees and levies, without VAT. The November build-up gives RON 142 = EUR 26.5. The band includes energy-intensive users with discounts a data centre may not get."
 },
 "SK": {
  "value": 28.4,
  "low": null,
  "high": null,
  "source": "Eurostat, Electricity prices components for non-household consumers (nrg_pc_205_c), 2025; band IG (150 GWh a year or more)",
  "year": "2025",
  "url": "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/nrg_pc_205_c?lang=EN&time=2025",
  "accessed": "2026-12-22",
  "note": "Eurostat component data: network cost plus taxes, fees and levies, without VAT. Inside the November range of 25 to 35. The band includes energy-intensive users with discounts a data centre may not get."
 },
 "ES": {
  "value": 26.9,
  "low": 7.4,
  "high": 27,
  "source": "Red Electrica, Boletin mensual, July 2026, p. 24: adjustment services EUR 17.77/MWh; regulated charges EUR 4.65; electricity tax 5.11 % of the bill (Agencia Tributaria)",
  "year": "2026",
  "url": "https://www.ree.es/sites/default/files/publication/2026/08/downloadable/boletin-mensual-julio-2026.pdf",
  "accessed": "2026-12-22",
  "note": "Regulated charges 4.65 + adjustment services 17.77 + electricity tax 4.5. Was 22.4, without the tax (work package 50: one definition for every country). Adjustment services are for one month: PwC (from ESIOS) gives 11.30 for December 2024 and 14.20 for December 2025; no yearly average was found. Eurostat 2025 gives 7.4 for network and taxes only."
 }
};
export const PRICE_WHOLESALE = {
 "BE": {
  "value": 82.8,
  "low": null,
  "high": null,
  "source": "Ember, European wholesale electricity price data, monthly; mean of 12 monthly means, 2025",
  "year": "2025",
  "url": "https://files.ember-energy.org/public-downloads/price/outputs/european_wholesale_electricity_price_data_monthly.csv",
  "accessed": "2026-12-22",
  "note": "Ember 2025 mean 82.8. 2026 to November: 124.7 (11 months). Test: within 5 %."
 },
 "BG": {
  "value": 107.2,
  "low": null,
  "high": null,
  "source": "Ember, European wholesale electricity price data, monthly; mean of 12 monthly means, 2025",
  "year": "2025",
  "url": "https://files.ember-energy.org/public-downloads/price/outputs/european_wholesale_electricity_price_data_monthly.csv",
  "accessed": "2026-12-22",
  "note": "Ember 2025 mean 107.2. 2026 to November: 140.7 (11 months). Test: within 5 %."
 },
 "HR": {
  "value": 105.6,
  "low": null,
  "high": null,
  "source": "Ember, European wholesale electricity price data, monthly; mean of 12 monthly means, 2025",
  "year": "2025",
  "url": "https://files.ember-energy.org/public-downloads/price/outputs/european_wholesale_electricity_price_data_monthly.csv",
  "accessed": "2026-12-22",
  "note": "Ember 2025 mean 105.6. 2026 to November: 145.6 (11 months). Test: within 5 %."
 },
 "EE": {
  "value": 80.9,
  "low": null,
  "high": null,
  "source": "Ember, European wholesale electricity price data, monthly; mean of 12 monthly means, 2025",
  "year": "2025",
  "url": "https://files.ember-energy.org/public-downloads/price/outputs/european_wholesale_electricity_price_data_monthly.csv",
  "accessed": "2026-12-22",
  "note": "Ember 2025 mean 80.9. 2026 to November: 88.4 (11 months). Test: within 5 %."
 },
 "DE": {
  "value": 89.7,
  "low": null,
  "high": null,
  "source": "Ember, European wholesale electricity price data, monthly; mean of 12 monthly means, 2025",
  "year": "2025",
  "url": "https://files.ember-energy.org/public-downloads/price/outputs/european_wholesale_electricity_price_data_monthly.csv",
  "accessed": "2026-12-22",
  "note": "Ember 2025 mean 89.7. 2026 to November: 125.2 (11 months). Test: within 5 %."
 },
 "LU": {
  "value": 89.7,
  "low": null,
  "high": null,
  "source": "Ember, European wholesale electricity price data, monthly; mean of 12 monthly means, 2025",
  "year": "2025",
  "url": "https://files.ember-energy.org/public-downloads/price/outputs/european_wholesale_electricity_price_data_monthly.csv",
  "accessed": "2026-12-22",
  "note": "Ember 2025 mean 89.7. 2026 to November: 125.2 (11 months). Test: within 5 %."
 },
 "PL": {
  "value": 104.5,
  "low": null,
  "high": null,
  "source": "Ember, European wholesale electricity price data, monthly; mean of 12 monthly means, 2025",
  "year": "2025",
  "url": "https://files.ember-energy.org/public-downloads/price/outputs/european_wholesale_electricity_price_data_monthly.csv",
  "accessed": "2026-12-22",
  "note": "Ember 2025 mean 104.5. 2026 to November: 133.3 (11 months). Test: within 5 %."
 },
 "RO": {
  "value": 108.5,
  "low": null,
  "high": null,
  "source": "Ember, European wholesale electricity price data, monthly; mean of 12 monthly means, 2025",
  "year": "2025",
  "url": "https://files.ember-energy.org/public-downloads/price/outputs/european_wholesale_electricity_price_data_monthly.csv",
  "accessed": "2026-12-22",
  "note": "Ember 2025 mean 108.5. 2026 to November: 148.5 (11 months). Test: within 5 %."
 },
 "ES": {
  "value": 65.5,
  "low": null,
  "high": null,
  "source": "Ember, European wholesale electricity price data, monthly; mean of 12 monthly means, 2025",
  "year": "2025",
  "url": "https://files.ember-energy.org/public-downloads/price/outputs/european_wholesale_electricity_price_data_monthly.csv",
  "accessed": "2026-12-22",
  "note": "Ember 2025 mean 65.5. 2026 to November: 90.6 (11 months). Test: within 5 %."
 }
};
export const PRICE_PER_MW = {
 "CZ": {
  "value": 61908,
  "low": null,
  "high": null,
  "source": "ERU (Czech regulator), Price decision 13/2025 for 2026; point 2.2",
  "year": "2026",
  "url": "https://portal.gov.cz/vestniky/eeuaau7/1612558547.pdf",
  "accessed": "2026-12-22",
  "note": "No value in the tool. 126,060 CZK/MW a month x 12 at 24.435 CZK/EUR."
 },
 "PL": {
  "value": 25965,
  "low": null,
  "high": null,
  "source": "PSE, Taryfa PSE S.A. 2026; Table 1, p. 41",
  "year": "2026",
  "url": "https://www.pse.pl/documents/20182/7005343691/20260116_Tekst_Taryfy_na_2026_tekst_jednolity.pdf",
  "accessed": "2026-12-22",
  "note": "No value in the tool. Group II fixed rate 9,593.67 PLN/MW a month x 12 at 4.4338 PLN/EUR."
 }
};
// PPA prices by country and type (work package 50, decision 9; finding A-07): [price, low] in EUR per MWh, before the
// shaping cost. KYOS gives, for each market, what a solar or onshore wind farm earns on the wholesale market on average
// from 2027 to 2036 when it sells as it produces, and a low figure 20 % under it that sellers may accept. Hybrid: the mean of
// solar and wind (half of the energy from each, as the tool's hybrid shape). Baseload: the average power price of the same
// years. Matched hour by hour: no country figure found, so the European one stays. Other countries: the European index.
export const PPA_BY_COUNTRY = {
  DE: { solar: [47.2, 37.8], wind: [65.2, 52.1], hybrid: [56.2, 45.0], baseload: [78.5, null] },
  FR: { solar: [41.0, 32.8], wind: [61.9, 49.5], hybrid: [51.5, 41.1], baseload: [67.8, null] },
  ES: { solar: [37.0, 29.6], wind: [52.7, 42.2], hybrid: [44.9, 35.9], baseload: [65.1, null] },
  PT: { solar: [39.1, 31.3], wind: [50.1, 40.1], hybrid: [44.6, 35.7], baseload: [63.1, null] },
  GB: { solar: [64.6, 51.7], wind: [52.6, 42.1], hybrid: [58.6, 46.9], baseload: [73.5, null] },
  NL: { solar: [42.2, 33.8], wind: [64.3, 51.4], hybrid: [53.2, 42.6], baseload: [78.2, null] },
};
export const PPA_BY_COUNTRY_SOURCE = {
  source: 'KYOS, PPA Insights No. 19 (June 2026), assessments for 2027 to 2036, pp. 2 and 3', year: '2026',
  url: 'https://www.kyos.com/app/uploads/2026/06/KYOS-PPA-Report-June-2026-No19.pdf', accessed: '2026-12-23',
  note: 'Pay-as-produced market value, not a price from a signed contract. pv magazine (29 October 2026, headline only) gives EUR 30.93 for Spanish solar, between the two figures used here. The tool\'s grid price is the average of 2025, which is above the 2027 to 2036 average behind these figures, so a PPA looks a little better here than it should.',
};
// The Node test suite pins figures set with the earlier prices (tests/test-env.mjs).
export const LEGACY_PRICES = (() => { try { return typeof process !== 'undefined' && process.env && process.env.ESTOOL_LEGACY_PRICES === '1'; } catch { return false; } })();
