// Input model and defaults registry (BRIEF §5, §6, §8, §18, §23).
//
// Every default (numeric input, threshold, weight, penalty, run setting, view/ranking
// setting, input-state default and choice default state) is stored as a §18 record.
// A record that has not been researched has confidence "C", verified false and label
// "indicative — unverified" (§23 label rule); where the brief names a source to verify against,
// it is kept in `sourceToVerify`. A record researched and approved by the owner (work package 0,
// owner decision 2026-10-22, OPEN-QUESTIONS 36) has `source`, `year`, `url` and `accessed` filled,
// confidence "B", verified false and label "sourced — not independently checked". No record is
// verified until a person responsible for the data has checked it.

import { defaultAnalysisStart, addMonths, monthsBetween } from './dates.js';
import { makeProjection, meanLatLon, validateRing } from './geometry.js';
import { nearbyPlants, mergeDuplicates, plantValue, parsePlantValue, PLANT_SOURCE } from './plants.js';
import { GRID_CHARGE_DATA } from './gridcharges-data.js';
import { PRICE_ITEMS, PRICE_ADDERS, PRICE_WHOLESALE, PRICE_PER_MW, LEGACY_PRICES, PPA_BY_COUNTRY, PPA_BY_COUNTRY_SOURCE } from './prices-2026-12-data.js';
import { RESEARCH_NOTE } from './countryrules.js';
import { renewCandidates, renewChoiceValues, renewLabel } from './renewplants.js';
import { offMenuLabel } from './sizeparts.js';

export const LABEL = 'indicative — unverified';
export const LABEL_SOURCED = 'sourced — not independently checked';

// Source records approved by the owner (work package 0). Each: source (publication and the figure used),
// year (date of the value), url, accessed (date the link was opened), approved (owner approval date).
const SRC = {
  euEts: { source: 'ICE EUA December 2026 futures close, reported by GMK Center, "European carbon prices rose to €88/t in October" (15 Oct 2026)', year: '2026-10-12', url: 'https://gmk.center/en/news/european-carbon-prices-rose-to-e88-t-in-october/', accessed: '2026-10-22', approved: '2026-10-22' },
  ukEts: { source: 'ICE UKA December 2026 futures, £62.90/t on 7 Oct 2026, reported by ClearBlue Markets (9 Oct 2026); converted at the ECB reference rate of 22 Oct 2026 (0.83770 £/€) = €75.09/t', year: '2026-10-07', url: 'https://www.clearbluemarkets.com/knowledge-base/ukas-rally-4-on-reports-of-a-uk-eu-ets-linkage-deal', accessed: '2026-10-22', approved: '2026-10-22' },
  hydrogen: { source: 'EEX HYDRIX renewable hydrogen index, 2025 average €8.20/kg; range €7–10/kg from ACER European hydrogen markets 2025, reported by pv magazine (3 Dec 2025); 33.3 kWh/kg (LHV)', year: '2025', url: 'https://www.pv-magazine.com/2025/12/03/price-gap-between-conventional-renewable-hydrogen-widens-in-europe/', accessed: '2026-10-22', approved: '2026-10-22' },
  // Batch 2 (2026-10-23; approved in advance by the owner's standing instruction to follow Claude's recommendations).
  carbonEmber: { source: 'Ember, Yearly Electricity Data Europe (2026): carbon intensity of electricity generation, 2025, life-cycle basis, as published by Our World in Data ("Carbon intensity of electricity generation"); values rounded to 1 g/kWh (user guide Appendix B3)', year: '2025', url: 'https://ourworldindata.org/grapher/carbon-intensity-electricity', accessed: '2026-10-21', approved: '2026-10-23' },
  priceEM: { source: 'Electricity Maps, "Electricity Grid Review 2025", mean day-ahead price 2025 for each country (France €61.5, Norway €44.2, Finland €40.8, Portugal €66.1, Austria €100.4, Czechia €95.5, Slovenia €106.0/MWh checked on 2026-10-23); other countries as in user guide Appendix B2', year: '2025', url: 'https://www.electricitymaps.com/grid-in-review-2025', accessed: '2026-10-23', approved: '2026-10-23' },
  fraunhofer: { source: 'Fraunhofer ISE, Stromgestehungskosten Erneuerbare Energien (July 2024), Tables 1 and 2: CAPEX PV Dach groß €900–1,600/kW, PV Freifläche €700–900/kW, wind onshore €1,300–1,900/kW; fixed OPEX €21.5, €13.3 and €32/kW a year, wind variable €0.007/kWh', year: '2024', url: 'https://www.ise.fraunhofer.de/content/dam/ise/de/documents/publications/studies/DE2024_ISE_Studie_Stromgestehungskosten_Erneuerbare_Energien.pdf', accessed: '2026-10-23', approved: '2026-10-23' },
  bnef: { source: 'BloombergNEF Energy Storage System Cost Survey 2025, reported by Energy-Storage.news (16 Dec 2025): turnkey system price Europe US$177/kWh (global US$117, 4-hour US$110); at the ECB rate of 12 Oct 2026 (1.1181 $/€) €158/kWh. The split into energy and power cost is a judgement', year: '2025', url: 'https://www.energy-storage.news/?p=92133', accessed: '2026-10-23', approved: '2026-10-23' },
  eiaTurbine: { source: 'US EIA, Capital Cost and Performance Characteristics (AEO2025), Table 1-2: aeroderivative combustion turbine (4 × 54 MW) US$1,606/kW and H-class simple cycle US$836/kW, both 2023 dollars; at 1.1181 $/€ €1,436 and €748/kW. The default uses the aeroderivative figure, rounded to €1,450/kW, for 30 MW units (Haiku check H2)', year: '2025', url: 'https://www.eia.gov/analysis/studies/powerplants/capitalcost/pdf/capital_cost_AEO2025.pdf', accessed: '2026-10-23', approved: '2026-10-23' },
  eiaSmr: { source: 'US EIA, Capital Cost and Performance Characteristics (AEO2025), Table 1-2: small modular reactor (6 × 80 MW) US$8,936/kW (2023 dollars), at 1.1181 $/€ €7,992/kW. For comparison, Darlington BWRX-300 (4 × 300 MWe): CAD20.9 billion including interest and escalation, first unit in service 2030 (World Nuclear News, 23 May 2025)', year: '2025', url: 'https://www.eia.gov/analysis/studies/powerplants/capitalcost/pdf/capital_cost_AEO2025.pdf', accessed: '2026-10-23', approved: '2026-10-23' },
  dcGas: { source: 'Datacentres.com Research, on-site gas generation for data centres (2026): natural gas turbines or reciprocating engines US$800–1,200/kW installed; at 1.1181 $/€ €715–1,073/kW', year: '2026', url: 'https://www.datacentres.com/news/diesel-duty-cycles-and-dollars-inside-the-2-8m-per-mw-backup-power-stack-powerin-slot3-2026-09-03', accessed: '2026-10-23', approved: '2026-10-23' },
  wartsila: { source: 'Wärtsilä press release, 16 Apr 2026: 40 Wärtsilä 34SG engines, 412 MW, for a hyperscale data centre in Ohio (about 10.3 MW per engine)', year: '2026-04-16', url: 'https://www.wartsila.com/media/news/16-04-2026-wartsila-s-34sg-engine-makes-its-data-center-debut-with-new-412-mw-u-s-project-3740972', accessed: '2026-10-23', approved: '2026-10-23' },
  gensetLead: { source: 'Global Power Supply, "Generator lead times in 2026" (11 May 2026): standby diesel generators 1,250–3,250 kW, 52 to 70 weeks', year: '2026-05-11', url: 'https://globalpwr.com/blog/generator-lead-times-in-2026', accessed: '2026-10-23', approved: '2026-10-23' },
  levelten: { source: 'LevelTen Energy European PPA Price Index Q2 2026, reported by PV Tech (23 Jul 2026): solar €56.59/MWh, wind US$95.86/MWh (at 1.1181 $/€ €85.7/MWh)', year: '2026-Q2', url: 'https://www.pv-tech.org/solar-ppa-prices-buck-trends-increasing-europe-falling-north-america-q2-2026/', accessed: '2026-10-23', approved: '2026-10-23' },
  // Batch 3 (research run of November 2026; owner 2026-11-07, OPEN-QUESTIONS 226–232; built 2026-11-08, work package 25).
  acerCable: { source: 'ACER, Unit Investment Cost Indicators (24 April 2026), Table I.1: medians of underground AC cable, 110–150 kV single circuit €0.68 m/km (n = 20), 220 kV single circuit €2.08 m/km (n = 20); ranges wide (€0.36–5.56 m/km)', year: '2026-04-24', url: 'https://www.acer.europa.eu/documents/official-documents/acts-of-the-agency', accessed: '2026-11-07', approved: '2026-11-07' },
  acerPipe: { source: 'ACER, Unit Investment Cost Indicators (24 April 2026), Table I.4: onshore pipelines of 12–16 inch, median €2.08 m/km (n = 4; gas, hydrogen and biomethane blending pipelines)', year: '2026-04-24', url: 'https://www.acer.europa.eu/documents/official-documents/acts-of-the-agency', accessed: '2026-11-07', approved: '2026-11-07' },
  wbGas: { source: 'World Bank Commodity Price Data ("Pink Sheet"), series "Natural gas, Europe" (TTF): July 2026 US$18.06/mmbtu, as reported by APA (5 Aug 2026); the World Bank file itself could not be opened in the session, and later months were not read. At 0.293071 MWh/mmbtu and 1.1181 $/€: €55.1/MWh_th. 2025 average for comparison: €42.9/MWh_th', year: '2026-07', url: 'https://en.apa.az/energy-and-industry/world-bank-releases-natural-gas-price-data-for-europe-and-the-us-519077', accessed: '2026-11-08', approved: '2026-11-07' },
  dea: { source: 'Danish Energy Agency, Technology Data for Generation of Electricity and District Heating, sheet 06 (spark ignition engine, natural gas, 1–10 MWe), 2020 column, in 2015 € (not escalated: OPEN-QUESTIONS 231)', year: '2015 €', url: 'https://ens.dk/media/3283/download', accessed: '2026-11-08', approved: '2026-11-07' },
  escalation: { source: 'World Bank, Commodity Markets Outlook (October 2026): natural gas Europe US$19.0/mmbtu in 2026, 17.5 in 2027 and 12.5 in 2028 (€58.0, €53.4 and €38.2/MWh); then ENTSOG and ENTSO-E, TYNDP 2026 scenarios methodology (June 2026), Table 6, 2024 money: gas €33.1/MWh in 2030, €35.3 in 2035, €37.4 in 2040; CO2 €97.5/t in 2030, €197.5 in 2035, €297.5 in 2040', year: '2026', url: 'https://www.worldbank.org/en/research/commodity-markets', accessed: '2026-11-07', approved: '2026-11-07' },
  // Realism rebuild (2026-11-11): found by Claude on 2026-11-11 and adopted under the owner's carte blanche of that day
  // (OPEN-QUESTIONS 249); not independently checked. Mostly United States figures.
  leadEngines: { source: 'economy.ac (28 Aug 2026), lead times of large gas engines in the second quarter of 2026: Wärtsilä 34SG 18–24 months, 50SG 24–30 months, MAN 51/60G 22–28 months', year: '2026-Q2', url: 'https://economy.ac/news/2026/08/202608289699', accessed: '2026-11-11', approved: '2026-11-11' },
  leadTurbines: { source: 'Savrn, data centre supply chain tracker (2026), citing Pipeline & Gas Journal: new aeroderivative gas turbines about 40 months; Power Engineering on GE Vernova, first quarter 2026: heavy-duty turbines about three years, slots for 2029 to 2031', year: '2026', url: 'https://savrn.com/research/data-center-supply-chain-crisis', accessed: '2026-11-11', approved: '2026-11-11' },
  leadFuelCells: { source: 'Avanza Energy (2026): behind-the-meter fuel cells 16 to 18 months to power', year: '2026', url: 'https://avanzaenergy.substack.com/p/data-centers-are-killing-the-grid', accessed: '2026-11-11', approved: '2026-11-11' },
  eiaDirective: { source: 'Directive 2011/92/EU (environmental impact assessment), Annex I, point 2(a): thermal power stations and other combustion installations with a heat output of 300 MW or more', year: '2011 (as amended 2014)', url: 'https://www.legislation.gov.uk/eudr/2011/92/annex/I/data.pdf', accessed: '2026-11-11', approved: '2026-11-11' },
  // Work package 50 (decision 21): the German NOx rule by engine size.
  bimschvLimit: { source: '44. BImSchV §16 (Germany): 0.1 g/m³ NOx for natural gas engines, at 5 % O₂', year: '2019 (as amended)', url: 'https://www.gesetze-im-internet.de/bimschv_44/__16.html', accessed: '2026-12-22', approved: '2026-12-23' },
  bimschvUnits: { source: '13. BImSchV §4(3) (Germany): units below 15 MW of heat are left out of the sum that makes a large combustion plant', year: '2021', url: 'https://www.gesetze-im-internet.de/bimschv_13_2021/__4.html', accessed: '2026-12-22', approved: '2026-12-23' },
  // Work package 50 (decision 22): energy content and density of the standby fuels.
  liquidFuel: { source: 'Drivkraft Sverige, fact sheet HVO, January 2026: HVO100 780 kg/m³ and 34 MJ/L; diesel EN 590 835 to 845 kg/m³ and 36 MJ/L (lower heating values)', year: '2026', url: 'https://drivkraftsverige.se/wp-content/uploads/2026/01/DS-2026-Faktablad-HVO.pdf', accessed: '2026-12-23', approved: '2026-12-23' },
  mcpd500: { source: 'Directive (EU) 2015/2193 (medium combustion plants), Article 6: plants that operate no more than 500 hours a year may be exempted from the emission limit values', year: '2015', url: 'https://www.legislation.gov.uk/eudr/2015/2193/article/6', accessed: '2026-11-11', approved: '2026-11-11' },
  nsip: { source: 'Planning Act 2008, sections 14 and 15 (England: an onshore generating station of more than 50 MW needs a development consent order); Planning Inspectorate and National Grid factsheet: about 16 to 18 months from application to decision, after the pre-application stage', year: '2026', url: 'https://www.gov.uk/government/publications/overarching-national-policy-statement-for-energy-en-1/overarching-national-policy-statement-for-energy-en-1', accessed: '2026-11-11', approved: '2026-11-11' },
  fx: { source: 'European Central Bank euro foreign exchange reference rates', year: '2026-10-22', url: 'https://www.ecb.europa.eu/stats/shared/pdf/eurofxref.pdf', accessed: '2026-10-22', approved: '2026-10-22' },
  // Work package 36 (owner 2026-11-13, OPEN-QUESTIONS 266, 268): the research on equipment makers of November 2026
  // (docs/research/generation-equipment-2026-11.md). Mostly United States figures, converted at the ECB rate of 1.1127 $/€
  // (11 Nov 2026). The central values were approved by the owner; the low and high values are Claude's, from the research.
  eqEngines: { source: 'Research of November 2026 (generation-equipment-2026-11.md), gas engines: RaboResearch US$1,700–2,000/kW all-in (market, 2026); EIA AEO2023 US$2,240/kW for a 21 MW engine plant (2022 dollars); Datacentres.com US$800–1,200/kW kept as the low end. Unit sizes and efficiencies from the makers\' 50 Hz ratings (Jenbacher, Cat, mtu, MWM: 2.3–4.5 MWe, 43–47 %; Wärtsilä 34SG/31SG/50SG, Jenbacher J920, Everllence 51/60G, Bergen B36:45: 9.8–20 MWe, 48.7–52 %). Lead times: Wärtsilä orders of April and June 2026 (equipment 2028, delivery 2029–30); planning assumption 18–30 months (high-speed) and 24–48 months (medium-speed)', year: '2026', url: 'https://www.rabobank.com/knowledge/d011524694-the-sprint-data-centers-are-building-a-parallel-energy-system-in-the-us', accessed: '2026-11-13', approved: '2026-11-13' },
  eqTurbines: { source: 'Research of November 2026 (generation-equipment-2026-11.md), aeroderivative and industrial turbines: EIA AEO2026 aeroderivative US$2,275/kW (2025 dollars) = €2,045; new units US$2.0–2.5 m/MW, used US$1.5–1.7 m/MW (Reuters via Decrypt, 2026); 50 Hz ratings 17–62 MWe at 36–41 % simple cycle (GE LM2500XPRESS, LM6000, Siemens SGT-800, Solar Titan 350); 12–24 months new, refurbished about 12–15 months (APR Energy, ProEnergy)', year: '2026', url: 'https://www.eia.gov/outlooks/aeo/assumptions/pdf/EMM_Assumptions.pdf', accessed: '2026-11-13', approved: '2026-11-13' },
  eqCcgt: { source: 'Research of November 2026 (generation-equipment-2026-11.md), heavy-duty turbines in combined cycle: CCGT US$2,000–2,500/kW (E3 RECOST, Q1 2026); NextEra\'s CEO, US$2,400/kW (Gas Outlook); delivery around 2031 (Mitsubishi Power, October 2026), heavy-duty lead time about three years (GE Vernova); combined cycle above 64 % at full load (GE 9HA)', year: '2026', url: 'https://www.ethree.com/recost-q1-2026-update/', accessed: '2026-11-13', approved: '2026-11-13' },
  eqFuelCells: { source: 'Research of November 2026 (generation-equipment-2026-11.md), solid oxide fuel cells: Bloom Energy Server 6.5, 325 kW, 65 % falling to 53 % (LHV) over module life (datasheet, February 2026); AEP contract about US$2,944/kW; RaboResearch US$3,000–4,000/kW; "50 MW in 90 days, 100 MW in 120 days" once gas and permits are in place (a United States claim); median module life 4.9 years. No European data centre deployment named (Bloom, October 2026)', year: '2026', url: 'https://www.bloomenergy.com/wp-content/uploads/bloom-energy-server-datasheet-feb-2026.pdf', accessed: '2026-11-13', approved: '2026-11-13' },
  turbineLand: { source: 'Shannonbridge temporary gas turbines (Ireland), EPA licence LA010682, operational report, figure 3.2: eight units, 264 MW net, 5.5 ha with the fuel tanks, 208 m²/MW (worked out by Claude, 2026-12-15). Kilshane, Dublin, An Bord Pleanála file 321017: 600 MW on a whole site of 14.42 ha, 240 m²/MW', year: '2023', url: 'https://epawebapp.epa.ie/licences/lic_eDMS/090151b280880783.pdf', accessed: '2026-12-15', approved: '2026-12-19' },
  bessFireChiefs: { source: 'National Fire Chiefs Council (UK), Grid scale battery energy storage system planning: guidance for fire and rescue services, December 2025: 30 m from batteries to occupied buildings before mitigation (25 m in the 2024 version); less where the design shows it is safe', year: '2025', url: 'https://nfcc.org.uk/our-services/building-safety/grid-scale-energy-storage-system-planning-guidance-for-fire-and-rescue-services/', accessed: '2026-12-15', approved: '2026-12-19' },
  fuelCellLand: { source: 'Connecticut Siting Council, petition 1533 (Colchester, Connecticut), staff report: 4.99 MW of Bloom fuel cells in a fenced compound of 31.8 × 35.7 m, 227 m²/MW, measured from the site drawing. Three more two-row Bloom sites in Connecticut, read by Perplexity: 200 (CCSU), 208 (McDermott Avenue) and 223 (TJX Bloomfield) m²/MW; a single row takes 121 (Milford)', year: '2022', url: 'https://portal.ct.gov/-/media/CSC/4_CSC_CalendarofEvents/MeetingMaterials/2022/20221013/PE1533-SR--draft_rev3.pdf', accessed: '2026-12-15', approved: '2026-12-15' },
  eqDiesel: { source: 'Research of November 2026 (generation-equipment-2026-11.md), diesel and HVO gensets: about US$1,000/kW (United States, secondary source, scope unclear; Latitude Media); usable 50 Hz data centre continuous rating 2.2–2.7 MWe per set (Cummins, mtu, Cat, Rehlko datasheets); 52–70 weeks for 1.25–3.25 MW sets from United States dealers, new Cummins orders into the second half of 2028; planning assumption 18–24 months or more', year: '2026', url: 'https://www.latitudemedia.com/news/the-data-center-boom-is-a-diesel-generator-boom/', accessed: '2026-11-13', approved: '2026-11-13' },
  eqRental: { source: 'ESB North Wall temporary emergency generation contract with EirGrid, 200 MW, €508.7 m over five years (BreakingNews.ie): about €42/kW-month (€50 on the three-year basis), availability only, fuel and maintenance on top. No rental company publishes prices. Unit sizes: Aggreko 1.5 MW gas units (grid-code certified in 11 countries, September 2026), 1 MW Stage V diesel/HVO sets; Cat rental units 455 kW–2 MW', year: '2026', url: 'https://www.breakingnews.ie/ireland/emergency-power-plan-for-esb-north-wall-station-to-cost-e508m-over-five-years-1406362.html', accessed: '2026-11-13', approved: '2026-11-13' },
  eqNox: { source: 'Research of November 2026 (generation-equipment-2026-11.md), NOx limits at 15 % O₂: MCPD new plant, gas engines 95 and diesel or gas-oil engines 190 mg/Nm³ (DieselNet summary of Directive (EU) 2015/2193); IED Annex V, gas engines of 50 MWth or more 75; LCP BAT conclusions, new combined-cycle plant above 50 MWth 10–30 yearly (Environment Agency, Keadby BAT assessment)', year: '2015–2017', url: 'https://dieselnet.com/standards/eu/stationary.php', accessed: '2026-11-13', approved: '2026-11-13' },
  bimschv: { source: '44. BImSchV §16 (Germany): the engine NOx limit is waived only below 300 hours a year or for emergency-only operation', year: '2019 (as amended)', url: 'https://www.gesetze-im-internet.de/bimschv_44/__16.html', accessed: '2026-11-13', approved: '2026-11-13' },
  eqBess: { source: 'Modo Energy, Germany battery investment outlook Q2 2026: installed €700k/MW for 2 hours and €935k/MW for 4 hours (2026 operation); €120/kWh + €465/kW is Claude\'s fit of the two. About 18 months to site (Wärtsilä via Energy-Storage.news)', year: '2026', url: 'https://modoenergy.com/research/en/germany-battery-investment-outlook-q2-2026-executive-summary', accessed: '2026-11-13', approved: '2026-11-13' },
};

// Fill a record's source fields and give it the "sourced" label.
function applySource(r, src) {
  if (!src) return r;
  Object.assign(r, { source: src.source, year: src.year, url: src.url, accessed: src.accessed, approved: src.approved, confidence: 'B', verified: false, label: LABEL_SOURCED });
  return r;
}

const REGISTRY = {};

// Default of settings.screenAllBelow (work package 23). The Node test suite sets ESTOOL_SCREEN_ALL_BELOW=0 so the
// sampled reference runs it pins stay as they are; the app and the Windows program always use 20,000.
const SCREEN_ALL_DEFAULT = (() => {
  try {
    const e = typeof process !== 'undefined' && process.env ? process.env.ESTOOL_SCREEN_ALL_BELOW : undefined;
    return e != null && e !== '' && Number.isFinite(Number(e)) ? Math.max(0, Number(e)) : 20000;
  } catch { return 20000; }
})();

function rec(path, value, unit, opts = {}) {
  const numeric = typeof value === 'number';
  REGISTRY[path] = {
    path,
    value,
    unit: unit || '',
    low: opts.low ?? (numeric ? null : null),
    high: opts.high ?? null,
    distribution: opts.dist ?? (numeric ? 'triangular' : 'fixed'),
    basis: opts.basis ?? 'source',
    source: '',
    year: '',
    url: '',
    accessed: '',
    confidence: 'C',
    verified: false,
    sourceToVerify: opts.verify ?? '',
    note: opts.note ?? '',
    briefRef: opts.ref ?? '',
    label: LABEL,
    derived: opts.derived ?? false,
  };
  applySource(REGISTRY[path], opts.src);
  return value;
}

// ---------------------------------------------------------------------------
// Country profiles (BRIEF §5.1, §18). SYNTHETIC calibration targets, not data.
// Each row drives the seeded synthetic hourly profiles in profiles.js.
// Columns: name, currency, lat, lon, tMean (°C), tAmp (°C seasonal half-range),
// solarYield (kWh/kWp/yr), windCF, price (wholesale €/MWh), adder (non-commodity €/MWh),
// carbon (gCO2e/kWh), gas (€/MWh_th commodity), carbonPrice (€/t), eu (EU member),
// decarb2050 (grid carbon multiplier reached in 2050).
// ---------------------------------------------------------------------------
// Carbon prices (§5.6): latest market price with its date (walkthrough, 2026-10-21). One record per
// scheme; the country table takes its value from these. Switzerland keeps an unresearched value.
const EU_ETS = rec('country.carbonPrice.euEts', 88.3, '€/tCO2e', { dist: 'fixed', ref: '§5.6', src: SRC.euEts,
  note: 'EU ETS price for EU-27, Norway and Iceland. Escalates at the carbon escalation rate.' });
const UK_ETS = rec('country.carbonPrice.ukEts', 75, '€/tCO2e', { dist: 'fixed', ref: '§5.6', src: SRC.ukEts,
  note: 'UK ETS price for the United Kingdom, rounded from €75.09. Escalates at the carbon escalation rate.' });
const C = (name, currency, lat, lon, tMean, tAmp, solarYield, windCF, price, adder, carbon, gas, carbonPrice, eu, decarb2050) =>
  ({ name, currency, lat, lon, tMean, tAmp, solarYield, windCF, price, adder, carbon, gas, carbonPrice, eu, decarb2050 });

export const COUNTRIES = {
  AT: C('Austria', 'EUR', 47.6, 14.1, 8.5, 10.0, 1100, 0.24, 100, 45, 117, 42, EU_ETS, true, 0.15),
  BE: C('Belgium', 'EUR', 50.6, 4.6, 10.5, 7.5, 950, 0.28, 90, 50, 150, 40, EU_ETS, true, 0.15),
  BG: C('Bulgaria', 'EUR', 42.7, 25.5, 11.5, 11.0, 1350, 0.22, 95, 35, 276, 42, EU_ETS, true, 0.25),
  HR: C('Croatia', 'EUR', 45.1, 15.2, 12.0, 10.0, 1250, 0.25, 100, 40, 159, 42, EU_ETS, true, 0.2),
  CY: C('Cyprus', 'EUR', 35.1, 33.4, 19.5, 8.5, 1650, 0.22, 140, 40, 489, 70, EU_ETS, true, 0.3),
  CZ: C('Czechia', 'EUR', 49.8, 15.5, 8.5, 9.5, 1000, 0.24, 96, 45, 401, 42, EU_ETS, true, 0.25),
  DK: C('Denmark', 'DKK', 56.0, 10.0, 8.5, 7.5, 950, 0.34, 80, 40, 114, 40, EU_ETS, true, 0.1),
  EE: C('Estonia', 'EUR', 58.6, 25.0, 6.0, 10.5, 900, 0.30, 90, 35, 319, 42, EU_ETS, true, 0.2),
  FI: C('Finland', 'EUR', 61.9, 25.7, 4.0, 11.0, 850, 0.30, 41, 30, 57, 45, EU_ETS, true, 0.1),
  FR: C('France', 'EUR', 46.6, 2.2, 12.0, 8.0, 1200, 0.26, 62, 40, 41, 40, EU_ETS, true, 0.5),
  DE: C('Germany', 'EUR', 51.2, 10.4, 9.5, 8.5, 1000, 0.27, 95, 55, 330, 40, EU_ETS, true, 0.15),
  GR: C('Greece', 'EUR', 39.1, 21.8, 16.5, 9.5, 1550, 0.27, 105, 40, 315, 42, EU_ETS, true, 0.2),
  HU: C('Hungary', 'EUR', 47.2, 19.5, 11.0, 11.0, 1250, 0.22, 105, 40, 163, 42, EU_ETS, true, 0.2),
  IE: C('Ireland', 'EUR', 53.4, -8.2, 10.0, 5.0, 900, 0.35, 110, 50, 257, 42, EU_ETS, true, 0.15),
  IT: C('Italy', 'EUR', 42.8, 12.6, 14.5, 9.5, 1400, 0.22, 120, 45, 285, 45, EU_ETS, true, 0.2),
  LV: C('Latvia', 'EUR', 56.9, 24.6, 6.5, 10.5, 900, 0.28, 90, 35, 139, 42, EU_ETS, true, 0.15),
  LT: C('Lithuania', 'EUR', 55.2, 23.9, 7.0, 10.5, 950, 0.28, 90, 35, 138, 42, EU_ETS, true, 0.15),
  LU: C('Luxembourg', 'EUR', 49.8, 6.1, 9.5, 8.0, 980, 0.25, 95, 45, 123, 42, EU_ETS, true, 0.15),
  MT: C('Malta', 'EUR', 35.9, 14.4, 19.0, 7.5, 1650, 0.25, 130, 40, 484, 60, EU_ETS, true, 0.3),
  NL: C('Netherlands', 'EUR', 52.1, 5.3, 10.5, 7.0, 950, 0.32, 90, 45, 254, 40, EU_ETS, true, 0.15),
  PL: C('Poland', 'EUR', 51.9, 19.1, 8.5, 10.0, 1000, 0.27, 110, 40, 589, 42, EU_ETS, true, 0.3),
  PT: C('Portugal', 'EUR', 39.4, -8.2, 16.0, 6.5, 1550, 0.27, 66, 40, 128, 42, EU_ETS, true, 0.1),
  RO: C('Romania', 'EUR', 45.9, 24.9, 10.5, 11.5, 1300, 0.24, 100, 35, 251, 42, EU_ETS, true, 0.2),
  SK: C('Slovakia', 'EUR', 48.7, 19.7, 9.5, 10.5, 1150, 0.22, 100, 40, 95, 42, EU_ETS, true, 0.2),
  SI: C('Slovenia', 'EUR', 46.1, 14.9, 10.5, 10.0, 1200, 0.22, 106, 40, 183, 42, EU_ETS, true, 0.2),
  ES: C('Spain', 'EUR', 40.4, -3.7, 15.0, 9.0, 1650, 0.26, 70, 40, 154, 40, EU_ETS, true, 0.1),
  SE: C('Sweden', 'SEK', 60.1, 18.6, 6.5, 10.0, 900, 0.31, 45, 30, 35, 45, EU_ETS, true, 0.5),
  GB: C('United Kingdom', 'GBP', 52.4, -1.5, 10.0, 6.5, 950, 0.34, 95, 55, 217, 40, UK_ETS, false, 0.1),
  NO: C('Norway', 'NOK', 60.5, 8.5, 5.5, 9.0, 850, 0.32, 44, 25, 28, 45, EU_ETS, false, 0.5),
  CH: C('Switzerland', 'CHF', 46.8, 8.2, 9.0, 9.0, 1150, 0.20, 95, 50, 39, 45, 85, false, 0.5),
  IS: C('Iceland', 'ISK', 64.9, -19.0, 4.5, 6.0, 700, 0.38, 40, 25, 28, 80, EU_ETS, false, 0.8),
};
// The Node test suite keeps the indicative adders its pinned figures were set with (tests/test-env.mjs); the app and the
// Windows program always use the researched ones.
export const LEGACY_ADDERS = (() => { try { return typeof process !== 'undefined' && process.env && process.env.ESTOOL_LEGACY_ADDERS === '1'; } catch { return false; } })();
// The realism rebuild of 2026-11-11 (OPEN-QUESTIONS 247 onward, taken by Claude under the owner's carte blanche). The Node
// test suite pins figures of the engine as merged on 2026-11-11, so it sets ESTOOL_LEGACY_ENGINE=1 (tests/test-env.mjs):
// settings.realism then defaults to off and the lead times keep their earlier values. The app and the Windows program
// always run with the rebuild on; tests/realism-tests.mjs checks it.
const LEGACY_ENGINE = (() => { try { return typeof process !== 'undefined' && process.env && process.env.ESTOOL_LEGACY_ENGINE === '1'; } catch { return false; } })();
// Work package 36 (owner 2026-11-13, OPEN-QUESTIONS 261–269): the equipment classes split and the figures of the research
// of November 2026. The Node test suite pins figures set with the earlier equipment, so it sets ESTOOL_LEGACY_EQUIPMENT=1
// (tests/test-env.mjs): the earlier figures stay and the new classes stay out of the default choices. The app and the
// Windows program always use the new figures; tests/equipment-tests.mjs checks them.
const LEGACY_EQUIPMENT = (() => { try { return typeof process !== 'undefined' && process.env && process.env.ESTOOL_LEGACY_EQUIPMENT === '1'; } catch { return false; } })();
// Work package 44 (owner's option B, OPEN-QUESTIONS 2; decisions A to E of 2026-12-08): the sizing search. The Node test
// suite pins figures of the menu alone, so it sets ESTOOL_LEGACY_SIZING=1 (tests/test-env.mjs): settings.sizingMethod
// then defaults to 'menu'. The app and the Windows program search; tests/search-tests.mjs checks the search.
const LEGACY_SIZING = (() => { try { return typeof process !== 'undefined' && process.env && process.env.ESTOOL_LEGACY_SIZING === '1'; } catch { return false; } })();
export function realismOn(inputs) {
  const x = inputs && inputs.settings ? inputs.settings.realism : undefined;
  return x === undefined || x === null ? !LEGACY_ENGINE : !!x;
}
// Grid adder by country (work package 24, owner 2026-11-08; OPEN-QUESTIONS 201–205, 233): network + levies and taxes where
// both are published and clear (research run of November 2026), at the normal rate where a data centre rate depends on
// conditions. Other countries keep the indicative value (OPEN-QUESTIONS 202). One record per country.
for (const [cc, c] of Object.entries(COUNTRIES)) {
  const d = GRID_CHARGE_DATA[cc];
  const researched = d && Number.isFinite(d.adder) && !LEGACY_ADDERS;
  if (researched) c.adder = d.adder;
  const r = rec(`country.adder.${cc}`, c.adder, '€/MWh (network + levies and taxes, flat load, VAT out)', { dist: 'fixed', ref: '§5.4',
    note: researched ? `${c.name}: ${d.adderHow}.${Number.isFinite(d.adderReduced) ? ` Reduced rate on the engineer's tick: €${d.adderReduced}/MWh.` : ''}` : `${c.name}: indicative; the research of November 2026 did not find both parts published and clear (OPEN-QUESTIONS 202).`,
    verify: 'National regulators (network charges, levies)' });
  void r;
  if (researched) Object.assign(REGISTRY[`country.adder.${cc}`], { source: `Research run of November 2026, ${RESEARCH_NOTE}: ${d.adderHow}`, year: '2026', url: d.perMWUrl, accessed: d.accessed, approved: '2026-11-07', confidence: 'B', label: LABEL_SOURCED });
}
// Gas commodity price (owner 2026-11-07, OPEN-QUESTIONS 228, 229; work package 25): the latest month of the World Bank
// "Natural gas, Europe" (TTF) series for every country on the European gas network; Cyprus, Malta and Iceland (no hub
// connection) keep their indicative values (Claude's reading, OPEN-QUESTIONS 237).
export const GAS_PRICE_WB = { value: 55.1, month: '2026-07', avg2025: 42.9 };
const GAS_ISLANDS = ['CY', 'MT', 'IS'];
if (!LEGACY_ADDERS) for (const [cc, c] of Object.entries(COUNTRIES)) if (!GAS_ISLANDS.includes(cc)) c.gas = GAS_PRICE_WB.value;
rec('country.gasPrice', LEGACY_ADDERS ? 'by country (indicative)' : GAS_PRICE_WB.value, '€/MWh_th (latest month of the World Bank series; CY, MT, IS by country)', { dist: 'fixed', ref: '§5.4', src: LEGACY_ADDERS ? undefined : SRC.wbGas,
  note: `Owner 2026-11-07 (OPEN-QUESTIONS 229): the latest month, ${GAS_PRICE_WB.month}, shown with the 2025 average (€${GAS_PRICE_WB.avg2025}/MWh_th) beside it; the engineer can enter a current quote. The latest month found was July 2026 (press report of the World Bank figure); later months exist and were not read: flagged.` });
REGISTRY['profiles.countries'] = {
  path: 'profiles.countries', value: 'built-in synthetic country set (31)', unit: '', low: null, high: null,
  distribution: 'fixed', basis: 'source', source: '', year: '', url: '', accessed: '', confidence: 'C', verified: false,
  sourceToVerify: 'PVGIS (EU JRC), Renewables.ninja / ERA5, ENTSO-E Transparency Platform, Ember, TTF/NBP, EU ETS / UK ETS',
  note: 'Synthetic calibration targets for seeded synthetic hourly profiles. Not measured data. Replace with verified profiles.',
  briefRef: '§5.1, §18', label: LABEL, derived: false,
};

// Exchange rates to EUR (display only). Indicative; ECB reference rates to verify.
export const FX = { EUR: 1, GBP: 0.83770, NOK: 10.4880, SEK: 11.1120, DKK: 7.4747, CHF: 0.9211, ISK: 136.20 };
REGISTRY['project.fx'] = {
  path: 'project.fx', value: FX, unit: 'per EUR', low: null, high: null, distribution: 'fixed', basis: 'source',
  source: '', year: '', url: '', accessed: '', confidence: 'C', verified: false, sourceToVerify: 'ECB reference rates',
  note: 'Fixed rates; display conversion only. Engine works in EUR.', briefRef: '§5.1', label: LABEL, derived: false,
};
applySource(REGISTRY['project.fx'], SRC.fx);

// ---------------------------------------------------------------------------
// Choice definitions (BRIEF §8). Only choices that change the energy strategy.
// ---------------------------------------------------------------------------
export const CHOICES = [
  { id: 'C1', name: 'Grid strategy', values: [
    ['wait', 'Wait for grid'], ['bridge', 'Bridge until grid'], ['islanded', 'Islanded'], ['export', 'Grid + export']] },
  // Work package 36 (OPEN-QUESTIONS 263): gas engines split into medium-speed (the earlier "Gas recips", 10–20 MW units)
  // and high-speed (2–4.5 MW); gas turbines are the aeroderivative or industrial class (the earlier figures); rented plant
  // split into gas and HVO. Heavy-duty combined-cycle turbines are firm plant only (C4).
  { id: 'C2', name: 'Bridging supply', values: [
    ['gasRecip', 'Medium-speed gas engines'], ['gasRecipHs', 'High-speed gas engines'], ['gasTurbine', 'Aeroderivative gas turbines'], ['fuelCell', 'Fuel cells'], ['dieselPrime', 'HVO-diesel prime'],
    ['bessSolar', 'BESS + solar only'], ['rented', 'Rented gas generation'], ['rentedHvo', 'Rented HVO generation'],
    // Work package 50 (decision 23; known issue 43): hire first, up to the hire limit, until the campus's own engines are ready.
    ['stagedHs', 'Rented gas sets, then own high-speed engines'], ['stagedMs', 'Rented gas sets, then own medium-speed engines'],
    // The same hire with nothing after it but the grid: buildings beyond the hire limit wait for the grid.
    ['rentedCap', 'Rented gas sets up to the hire limit'],
    // Work package 12 (OPEN-QUESTIONS 78–82, 2026-10-24): existing plant near the site, leased; generated only when entered.
    ['existing', 'Existing plant (lease)']] },
  { id: 'C3', name: 'Bridging plant after grid arrives', values: [
    ['remove', 'Remove'], ['backup', 'Retain as backup'], ['prime', 'Retain as prime'], ['gridServices', 'Retain for grid services'],
    // OPEN-QUESTIONS 59 (2026-10-23): the owner's alternative (b) of OPEN-QUESTIONS 42.
    ['split', 'Keep shortfall share as prime, rest as backup']] },
  { id: 'C4', name: 'Primary firm on-site generation', values: [
    ['none', 'None'], ['chp', 'Gas CHP-trigen'], ['gasRecip', 'Medium-speed gas engines'], ['fuelCell', 'Fuel cells'], ['smr', 'SMR'], ['hydrogen', 'Hydrogen'],
    ['existing', 'Existing plant (lease)'],
    // Realism rebuild (2026-11-11, OPEN-QUESTIONS 252): owned gas turbines as firm plant, not only as bridging plant.
    ['gasTurbine', 'Aeroderivative gas turbines'],
    // Work package 36 (OPEN-QUESTIONS 263).
    ['gasRecipHs', 'High-speed gas engines'], ['gasTurbineCc', 'Combined-cycle gas turbines']] },
  // OPEN-QUESTIONS 58 (2026-10-23): each C4 technology sized two ways, so the ranking compares a baseload plant with
  // a top-up plant that closes the permanent shortfall.
  { id: 'C4s', name: 'Firm generation sizing', values: [['average', 'Average load (baseload)'], ['shortfall', 'Permanent shortfall (top-up)']] },
  { id: 'C5', name: 'Backup power technology', values: [
    ['diesel', 'Diesel gensets'], ['hvo', 'HVO gensets'], ['gas', 'Gas gensets'], ['bessUps', 'BESS-augmented UPS + reduced gensets'],
    ['retained', 'Retained bridging plant'], ['none', 'None']] },
  // OPEN-QUESTIONS 47 and 48 (2026-10-22): one backup technology per building, or backup pooled across the campus.
  { id: 'C5a', name: 'Backup arrangement', values: [['perBuilding', 'Per building'], ['pooled', 'Pooled across the campus']] },
  { id: 'C6', name: 'Backup topology', values: [['N', 'N'], ['N+1', 'N+1'], ['2N', '2N'], ['catcher', 'Distributed-redundant (catcher)']] },
  { id: 'C7', name: 'Autonomy / fuel storage', values: [['12', '12 h'], ['24', '24 h'], ['48', '48 h'], ['72', '72 h']] },
  // C8 (cooling approach) removed in work package 20 (owner 2026-11-02, OPEN-QUESTIONS 131): the engineer enters the PUE.
  { id: 'C9', name: 'Heat rejection location', values: [['roof', 'Roof'], ['ground', 'Ground'], ['split', 'Split']] },
  { id: 'C10', name: 'On-site solar', values: [
    ['none', 'None'], ['roof', 'Roof only'], ['roofGround', 'Roof + ground']] },
  { id: 'C11', name: 'On-site wind', values: [['none', 'None'], ['fit', 'Fit as many as separations allow'], ['offsite', 'Off-site land']] },
  { id: 'C12', name: 'BESS size', values: [
    ['none', 'None'], ['1h25', '1 h at 25 %'], ['1h50', '1 h at 50 %'], ['2h25', '2 h at 25 %'], ['2h50', '2 h at 50 %'], ['4h25', '4 h at 25 %'], ['4h50', '4 h at 50 %'],
    // OPEN-QUESTIONS 60 (2026-10-23): a battery sized to the permanent shortfall on the design day counts as firm supply.
    ['shortfall', 'Sized to the permanent shortfall'],
    // OPEN-QUESTIONS 33 (2026-10-23): generated when flexibility is on (C16).
    ['trigger', 'Sized to the trigger hours']] },
  { id: 'C12r', name: 'BESS role', values: [['peakShave', 'Peak-shave against grid cap'], ['shifting', 'Shifting'], ['bridgingSupport', 'Bridging support'], ['gridServices', 'Grid services']] },
  { id: 'C13', name: 'Offsite PPA', values: [
    ['none', 'None'], ['solar', 'Annual-matched solar'], ['wind', 'Annual-matched wind'], ['hybrid', 'Hybrid'], ['baseload', 'Baseload-shaped'], ['cfe247', '24/7-matched']] },
  { id: 'C14', name: 'PPA coverage', values: [['25', '25 %'], ['50', '50 %'], ['75', '75 %'], ['80', '80 %'], ['100', '100 %']] },
  { id: 'C15', name: 'Heat reuse', values: [['none', 'None'], ['offtake', 'Heat offtake (direct)'], ['heatPump', 'Heat pump boost']] },
  { id: 'C16', name: 'Demand flexibility', values: [['off', 'Off'], ['on', 'On']] },
  { id: 'C17', name: 'Substation type', values: [['AIS', 'AIS'], ['GIS', 'GIS']] },
  { id: 'C18', name: 'Genset arrangement', values: [['single', 'Single-deck'], ['double', 'Double-deck'], ['inBuilding', 'In-building plant room']] },
  { id: 'C19', name: 'Phasing of energy plant', values: [['phase1', 'Build all at phase 1'], ['perPhase', 'Build per phase']] },
  { id: 'C20', name: 'Fuel decarbonisation pathway', values: [['none', 'None'], ['biomethane', 'Gas to biomethane in year X'], ['hvo', 'Diesel to HVO in year X']] },
  // Work package 19 (OPEN-QUESTIONS 119–120, 2026-10-31): a nearby plant's grid connection, taken over when it closes.
  // Its values (tk:<plant id>) are added per study, like the plant values of C2 and C4 (xl:, xb:).
  // 'flex' (owner, 2026-12-28, OPEN-QUESTIONS 416): the campus's own connection, earlier, with cuts for a few hours a year.
  { id: 'C21', name: 'Another way to the grid: a flexible connection, or one taken over from a closing plant', values: [['none', 'None'], ['flex', 'Flexible grid connection']] },
  // OPEN-QUESTIONS 129 (owner, 2026-11-02, "C"): when a bought existing plant kept as the backup stops within the period,
  // the option is generated with and without new standby gensets from that month.
  { id: 'C22', name: 'Backup after a bought existing plant stops', values: [['none', 'Flag only'], ['replace', 'New standby gensets from then']] },
  // Work package 33 (OPEN-QUESTIONS 195, 243): a nearby renewable plant ticked on the results; values added per plant.
  { id: 'C23', name: 'Nearby renewable plant', values: [['none', 'None']] },
];
export const CHOICE_BY_ID = Object.fromEntries(CHOICES.map((c) => [c.id, c]));
export function choiceLabel(id, value) {
  if (value === 'existing' && PLANT_LABELS.has('existing')) return PLANT_LABELS.get('existing');
  const c = CHOICE_BY_ID[id];
  const v = c && c.values.find((x) => x[0] === value);
  if (v) return v[1];
  // A battery size or PPA coverage found by the sizing search (work package 44): "3 h at 35 %", "65 %".
  return offMenuLabel(id, value) || plantLabel(value) || renewPlantLabel(value) || value;
}
// Labels of the nearby renewable plants' C23 values (work package 33), filled when their candidates are built.
const RENEW_LABELS = new Map();
function renewPlantLabel(value) { return RENEW_LABELS.get(value) || null; }
const RENEW_COST = () => ({ solar: TECH.solarGround.p.capexPerKW, wind: TECH.wind.p.capexPerKW });
export function renewPlants(inputs) {
  const cs = renewCandidates(inputs, RENEW_COST());
  for (const c of cs) for (const m of ['contract', 'buy', 'lease']) RENEW_LABELS.set(c.values[m], renewLabel(c, m));
  return cs;
}

// A flexible (non-firm) grid connection (owner, 2026-12-28, OPEN-QUESTIONS 416): the full connection earlier than its firm
// date, on the condition that the operator may cut it to a firm part for a set number of hours a year. Offered in the search
// only when the engineer ticks it, because no finished European example was found. { date, firmMW, hours }.
export function flexGridOf(inputs) {
  const g = (inputs && inputs.grid) || {};
  if (!realismOn(inputs) || g.flexInclude !== true || !g.fullDate || !(Number(g.fullMW) > 0)) return null;
  const date = g.flexDate || addMonths(g.fullDate, -Math.max(0, Number(g.flexEarlierM ?? 24)));
  const firm = g.flexFirmMW == null || g.flexFirmMW === '' ? Number(g.nowMW) || 0 : Number(g.flexFirmMW);
  return { date, firmMW: Math.max(0, Math.min(Number(g.fullMW), firm)), hours: Math.max(0, Math.min(8760, Number(g.flexHours ?? 50))) };
}
const flexOffered = (inputs) => { const f = flexGridOf(inputs); return !!f && monthsBetween(f.date, inputs.grid.fullDate) > 0; };

// Technologies ticked into existence (work package 31; owner 2026-11-07, OPEN-QUESTIONS 181, 182): only what is ticked is
// searched. The starter set is ticked: grid, backup gensets, on-site gas engines, solar, battery; wind, PPA, fuel cells,
// hydrogen, small nuclear, heat reuse, flexibility and nearby plants start unticked. Technologies the decision did not
// name (gas turbines, HVO-diesel prime and rented bridging plant, gas CHP) keep today's default (OPEN-QUESTIONS 241).
// Work package 36 (OPEN-QUESTIONS 263; Claude's reading, OPEN-QUESTIONS 299): the starter set's "on-site gas engines" is
// both speeds and "rented temporary generation" both fuels, so the new high-speed engines and rented HVO start ticked;
// heavy-duty combined-cycle turbines (units of 90 MW and more, four to six years to deliver) start unticked.
export const TECH_TICKS = [
  ['grid', 'Grid connection', true], ['gensets', 'Backup gensets', true], ['gasEngines', 'On-site gas engines, medium-speed', true], ['gasEnginesHs', 'On-site gas engines, high-speed', !LEGACY_EQUIPMENT], ['solar', 'Solar', false], ['battery', 'Battery storage', true],
  ['gasTurbines', 'Gas turbines, aeroderivative', true], ['gasTurbinesCc', 'Gas turbines, combined cycle (firm only)', false], ['dieselPrime', 'HVO-diesel prime (bridging)', true], ['rented', 'Rented generation, gas', true], ['rentedHvo', 'Rented generation, HVO', !LEGACY_EQUIPMENT], ['chp', 'Gas CHP-trigen', true],
  ['wind', 'Wind', false], ['fuelCells', 'Fuel cells', false], ['hydrogen', 'Hydrogen', false], ['smr', 'Small nuclear (SMR)', false], ['heatReuse', 'Heat reuse', false], ['flexibility', 'Demand flexibility', false],
];
// The technology ticks added by work package 36: a study saved before it opens with them unticked (OPEN-QUESTIONS 263).
export const NEW_TICKS_36 = ['gasEnginesHs', 'gasTurbinesCc', 'rentedHvo'];
export function techTicked(inputs, k) {
  const t = inputs && inputs.techs;
  if (!t || typeof t !== 'object' || !(k in t)) return LEGACY_ADDERS ? null : (TECH_TICKS.find((x) => x[0] === k) || [0, 0, true])[2];
  return !!t[k];
}
// Values a ticked-off technology removes from a choice's default values.
const TICK_VALUES = { gasEngines: ['gasRecip', 'stagedMs'], gasEnginesHs: ['gasRecipHs', 'stagedHs'], gasTurbines: ['gasTurbine'], gasTurbinesCc: ['gasTurbineCc'], dieselPrime: ['dieselPrime'], rented: ['rented', 'rentedCap', 'stagedHs', 'stagedMs'], rentedHvo: ['rentedHvo'], chp: ['chp'], fuelCells: ['fuelCell'], hydrogen: ['hydrogen'], smr: ['smr'] };
// The technologies a set of choice values uses that the engineer has not ticked (work package 50, decision 13): their
// names. A value the engineer opened by hand in Choices counts as ticked. `values(id)`: the open values of a choice.
export function untickedIn(inputs, v, values) {
  const out = [];
  const name = (k) => (TECH_TICKS.find((x) => x[0] === k) || [0, k])[1];
  const need = (k, id) => { if (techTicked(inputs, k) === false && !values(id).includes(v[id]) && !out.includes(name(k))) out.push(name(k)); };
  for (const id of ['C2', 'C4']) for (const [k, list] of Object.entries(TICK_VALUES)) if (list.includes(v[id])) need(k, id);
  if (v.C1 && v.C1 !== 'islanded') need('grid', 'C1');
  if (['hvo', 'diesel', 'gas'].includes(v.C5)) need('gensets', 'C5');
  if (v.C5 === 'bessUps') need('battery', 'C5');
  if (v.C10 && v.C10 !== 'none') need('solar', 'C10');
  if (v.C11 && v.C11 !== 'none') need('wind', 'C11');
  if (v.C12 && v.C12 !== 'none') need('battery', 'C12');
  if (v.C13 && v.C13 !== 'none' && !inputs.utilities.ppaInclude && !values('C13').some((x) => x !== 'none')) out.push('Offsite PPA');
  return out;
}
function applyTicks(id, st, inputs) {
  if (!inputs || !st || !Array.isArray(st.values)) return st;
  const off = (k) => techTicked(inputs, k) === false;
  let vals = st.values.slice();
  if (['C2', 'C4'].includes(id)) for (const [k, list] of Object.entries(TICK_VALUES)) if (off(k)) vals = vals.filter((x) => !list.includes(x));
  // Combined-cycle turbines are firm plant only (OPEN-QUESTIONS 263): ticked, they join the firm plant of a run with the
  // realism rebuild on (gas engines and turbines are firm plant only then).
  if (id === 'C4' && techTicked(inputs, 'gasTurbinesCc') === true && realismOn(inputs) && !vals.includes('gasTurbineCc')) vals.push('gasTurbineCc');
  if (id === 'C4' && techTicked(inputs, 'smr') === true && !vals.includes('smr')) vals.push('smr');
  if (id === 'C4' && techTicked(inputs, 'hydrogen') === true && !vals.includes('hydrogen')) vals.push('hydrogen');
  if (id === 'C4' && techTicked(inputs, 'fuelCells') === true && !vals.includes('fuelCell')) vals.push('fuelCell');
  if (id === 'C2' && techTicked(inputs, 'fuelCells') === true && !vals.includes('fuelCell')) vals.push('fuelCell');
  if (id === 'C1' && off('grid')) vals = ['islanded'];
  if (id === 'C5' && off('gensets')) vals = vals.filter((x) => !['hvo', 'diesel', 'gas'].includes(x)).concat(vals.some((x) => !['hvo', 'diesel', 'gas'].includes(x)) ? [] : ['none']);
  if (id === 'C10' && off('solar')) vals = ['none'];
  if (id === 'C11' && off('wind')) vals = ['none'];
  if (id === 'C12' && off('battery')) vals = ['none'];
  if (id === 'C15' && off('heatReuse')) vals = ['none'];
  if (id === 'C16' && techTicked(inputs, 'flexibility') === true) return { state: 'open', values: ['off', 'on'] };
  if (!vals.length) vals = [st.values[0]];
  return { ...st, values: vals };
}

// Choice default states (§8 table). Some depend on other inputs (C6, C7, C11, C15).
export function defaultChoiceState(id, inputs) {
  return applyTicks(id, defaultChoiceState0(id, inputs), inputs);
}
function defaultChoiceState0(id, inputs) {
  switch (id) {
    case 'C1': return { state: 'open', values: ['wait', 'bridge', 'islanded'] };
    // OPEN-QUESTIONS 43 (2026-10-22): every technology is considered for bridging, gas turbines included; turbines and
    // HVO-diesel prime added to the default set after Haiku check H1 (2026-10-23). BESS + solar stays opt-in.
    // Work package 19: every nearby plant's power, leased and bought (the manual plant's lease keeps the value "existing").
    // Work package 36 (OPEN-QUESTIONS 263): high-speed gas engines and rented HVO join the set.
    case 'C2': return { state: 'open', values: LEGACY_EQUIPMENT
      ? ['gasRecip', 'gasTurbine', 'fuelCell', 'dieselPrime', 'rented', ...(inputs ? plantPowerValues(inputs) : [])]
      : ['gasRecip', 'gasRecipHs', 'gasTurbine', 'fuelCell', 'dieselPrime', 'rented', 'rentedHvo', ...(inputs && realismOn(inputs) ? ['stagedHs', 'stagedMs', 'rentedCap'] : []), ...(inputs ? plantPowerValues(inputs) : [])] };
    // Retain for grid services is out of the default set (work package 14, OPEN-QUESTIONS 85): with grid-service revenue not
    // modelled it repeats Retain as backup, and revenue options are off by default (walkthrough 2026-10-21).
    // Realism rebuild (2026-11-11, OPEN-QUESTIONS 252): "Retain as prime" keeps the whole bridging plant running after the
    // grid arrives; the split keeps only the share the permanent shortfall needs, so the whole-plant value leaves the
    // default set (still one tick away). Firm plant gains gas engines and gas turbines sized to the shortfall. Diesel
    // standby sets leave the default set: the same machines as HVO sets, a near-copy of every option.
    case 'C3': return realismOn(inputs) ? { state: 'open', values: ['remove', 'backup', 'split'] } : { state: 'open', values: ['remove', 'backup', 'prime', 'split'] };
    case 'C4': return realismOn(inputs)
      ? { state: 'open', values: ['none', 'gasRecip', ...(LEGACY_EQUIPMENT ? [] : ['gasRecipHs']), 'gasTurbine', 'chp', 'fuelCell', ...(inputs ? plantPowerValues(inputs) : [])] }
      : { state: 'open', values: ['none', 'chp', 'fuelCell', ...(inputs ? plantPowerValues(inputs) : [])] };
    case 'C5': return realismOn(inputs) ? { state: 'open', values: ['hvo', 'retained'] } : { state: 'open', values: ['hvo', 'diesel', 'retained'] };
    case 'C5a': return { state: 'open', values: ['perBuilding', 'pooled'] };
    case 'C6': return { state: 'locked', values: [inputs ? inputs.requirements.topology : 'N+1'] };
    case 'C7': return { state: 'locked', values: [inputs ? String(inputs.requirements.autonomyH) : '48'] };
    case 'C9': return { state: 'open', values: ['roof', 'ground', 'split'] };
    case 'C10': {
      // OPEN-QUESTIONS 54 (2026-10-22): "Roof + ground" only when the engineer has entered a ground area for PV.
      const ground = inputs ? inputs.site.pvGroundHa > 0 : false;
      return ground ? { state: 'open', values: ['none', 'roof', 'roofGround'] } : { state: 'open', values: ['none', 'roof'], groundDefault: true };
    }
    case 'C11': {
      const small = inputs ? inputs.site.areaHa <= inputs.settings.windSiteThresholdHa && !(inputs.site.offsiteLandHa > 0) : true;
      return small ? { state: 'open', values: ['none'], windDefault: true } : { state: 'open', values: ['none', 'fit', 'offsite'] };
    }
    case 'C12': return { state: 'open', values: ['none', '2h25', '4h50', 'shortfall', 'trigger'] };
    case 'C4s': return { state: 'open', values: ['average', 'shortfall'] };
    case 'C12r': return { state: 'locked', values: ['peakShave'] };
    // OPEN-QUESTIONS 49 and 62 (2026-10-22/23): no PPA unless the engineer ticks one; then each strategy is generated with
    // the entered PPA and without one, at the one coverage entered.
    case 'C13': return inputs && inputs.utilities.ppaInclude ? { state: 'open', values: ['none', inputs.utilities.ppaType] } : { state: 'locked', values: ['none'] };
    case 'C14': return { state: 'locked', values: [String(inputs ? inputs.utilities.ppaCoverage : 100)] };
    case 'C15': return inputs && inputs.utilities.districtHeating === 'Yes'
      ? { state: 'open', values: ['none', 'offtake', 'heatPump'] } : { state: 'locked', values: ['none'] };
    case 'C16': return { state: 'locked', values: ['off'] };
    case 'C17': return { state: 'open', values: ['AIS'] };
    case 'C18': return { state: 'open', values: ['single'] };
    case 'C19': return { state: 'locked', values: ['perPhase'] };
    case 'C20': return { state: 'locked', values: ['none'] };
    case 'C21': return { state: 'open', values: ['none', ...(inputs && flexOffered(inputs) ? ['flex'] : []), ...(inputs ? plantTakeoverValues(inputs) : [])] };
    case 'C23': { if (inputs) renewPlants(inputs); const r = inputs ? renewChoiceValues(inputs, RENEW_COST()) : []; return r.length ? { state: 'open', values: ['none', ...r] } : { state: 'locked', values: ['none'] }; }
    case 'C22': return { state: 'open', values: ['none', 'replace'] };
    default: return { state: 'locked', values: [CHOICE_BY_ID[id].values[0][0]] };
  }
}
for (const c of CHOICES) {
  const d = defaultChoiceState(c.id, null);
  rec(`choices.${c.id}`, d, 'choice state', {
    basis: 'judgement', ref: '§8', derived: ['C6', 'C7', 'C10', 'C11', 'C15'].includes(c.id),
    note: c.id === 'C11' ? 'Default "None" when site area ≤ 20 ha and no off-site land; otherwise open.' :
      c.id === 'C10' ? 'Default None and Roof only; Roof + ground is added when the ground area for PV (site.pvGroundHa) is above 0 (OPEN-QUESTIONS 54, 2026-10-22).' :
      c.id === 'C12r' ? 'Default role "peak-shave against grid cap" (§8 C12).' :
      c.id === 'C5a' ? 'Both arrangements generated (OPEN-QUESTIONS 47, 48, 2026-10-22): per building is the rule; pooled is studied alongside and carries a client-perceived risk item in deliverability.' :
      c.id === 'C13' ? 'No PPA unless the engineer ticks one (utilities.ppaInclude); then None and the entered type (OPEN-QUESTIONS 49, 62).' :
      c.id === 'C14' ? 'The one coverage the engineer enters (utilities.ppaCoverage).' :
      c.id === 'C4s' ? 'Both sizings generated (OPEN-QUESTIONS 58, 2026-10-23); "Permanent shortfall" only for cooling types with a permanent shortfall (rule g).' : '',
  });
}

// ---------------------------------------------------------------------------
// Technology library (BRIEF §6). Cost/performance/programme. All indicative —
// unverified (v1 indicative ranges carried at confidence C, §18).
// ---------------------------------------------------------------------------
const TECH_SOURCE = 'IRENA Renewable Power Generation Costs, NREL ATB, Danish Energy Agency Technology Catalogues, Lazard LCOE+, vendor indications';
export const TECH = {};
function tech(id, base, params) {
  TECH[id] = { id, ...base, p: {} };
  for (const [k, v] of Object.entries(params)) {
    const [value, unit, low, high] = v;
    TECH[id].p[k] = rec(`tech.${id}.${k}`, value, unit, {
      low, high, verify: base.verify || TECH_SOURCE, ref: '§6',
      dist: typeof value === 'number' ? 'triangular' : 'fixed',
    });
  }
}
// role, maturity, fuel, placement
tech('solarGround', { name: 'Solar PV ground-mount', role: 'intermittent', maturity: 'Commercial', ownConsent: true }, {
  capexPerKW: [700, '€/kWp', 700, 900], fomPerKW: [13.3, '€/kWp/yr', 10, 16], life: [30, 'yr', 25, 35],
  haPerMWp: [1.2, 'ha/MWp', 0.8, 1.8], planM: [9, 'months', 6, 18], procM: [6, 'months', 3, 9], buildM: [6, 'months', 4, 9] });
tech('solarRoof', { name: 'Solar PV rooftop', role: 'intermittent', maturity: 'Commercial' }, {
  capexPerKW: [900, '€/kWp', 900, 1600], fomPerKW: [21.5, '€/kWp/yr', 15, 25], life: [25, 'yr', 20, 30],
  m2PerKWp: [5.5, 'm²/kWp', 4.5, 7.0], usableFraction: [0.5, 'fraction of free roof', 0.4, 0.6],
  procM: [6, 'months', 3, 9], buildM: [4, 'months', 3, 6] });
tech('wind', { name: 'Wind onshore', role: 'intermittent', maturity: 'Commercial', ownConsent: true }, {
  capexPerKW: [1350, '€/kW', 1300, 1900], fomPerKW: [50, '€/kW/yr', 40, 60], life: [25, 'yr', 20, 30],
  turbineMW: [5, 'MW', 3, 6], tipHeightM: [180, 'm', 150, 220], toppleFactor: [1.5, '× tip height', 1.1, 2.0],
  haPerTurbine: [33.75, 'ha per turbine (5 × 3 rotor diameters)', 20, 50],
  planM: [24, 'months', 12, 48], procM: [18, 'months', 12, 24], buildM: [12, 'months', 9, 18] });
tech('bess', { name: 'BESS (Li-ion, containerised)', role: 'storage', maturity: 'Commercial' }, {
  capexPerKWh: [125, '€/kWh', 100, 180], capexPerKW: [135, '€/kW', 100, 200], fomPct: [0.015, 'fraction of capex/yr', 0.01, 0.025],
  rte: [0.88, 'round-trip efficiency', 0.85, 0.92], life: [15, 'yr', 12, 20], m2PerMWh: [50, 'm²/MWh', 30, 90],
  socInit: [0.5, 'fraction', 0.5, 0.5], procM: [9, 'months', 6, 15], buildM: [6, 'months', 3, 9] });
// NOx of each combustion class without clean-up (work package 36, OPEN-QUESTIONS 264), in mg/Nm³ at 15 % O₂, the
// reference of the limits: used only by the "needs SCR" flag and the equipment suggestions, never by a cost.
tech('gasRecip', { name: 'Gas engines, medium-speed (10–20 MW units)', role: 'firm', maturity: 'Commercial', fuel: 'gas', combustion: true, noxKind: 'gasEngine', verify: 'Danish Energy Agency Technology Catalogue; vendor data' }, {
  capexPerKW: [900, '€/kW', 715, 1075], fomPerKW: [9.75, '€/kW/yr (2015 €)', 7, 20], vomPerMWh: [5.4, '€/MWh (2015 €)', 4, 12], eff: [0.45, 'electrical efficiency (LHV)', 0.38, 0.48],
  msl: [0.3, 'min stable load fraction', 0.2, 0.5], unitMW: [10, 'MW', 4.5, 10.3], life: [25, 'yr', 25, 30], m2PerMW: [200, 'm²/MWe', 120, 300],
  stackM: [25, 'm', 20, 30], procM: [9, 'months', 6, 15], buildM: [12, 'months', 6, 18], noxMg: [190, 'mg/Nm³ NOx at 15 % O₂, without SCR', 94, 190] });
// Work package 36 (OPEN-QUESTIONS 263, 268): high-speed gas gensets, 2–4.5 MW, containerised. Running costs, life, footprint
// and minimum load as the medium-speed engines (judgement: the research gives none apart).
tech('gasRecipHs', { name: 'Gas engines, high-speed (2–4.5 MW units)', role: 'firm', maturity: 'Commercial', fuel: 'gas', combustion: true, noxKind: 'gasEngine', verify: 'Research of November 2026 (generation-equipment-2026-11.md); vendor data' }, {
  capexPerKW: [1650, '€/kW', 720, 2015], fomPerKW: [9.75, '€/kW/yr (2015 €)', 7, 20], vomPerMWh: [5.4, '€/MWh (2015 €)', 4, 12], eff: [0.44, 'electrical efficiency (LHV)', 0.43, 0.47],
  msl: [0.3, 'min stable load fraction', 0.2, 0.5], unitMW: [3, 'MW', 2, 4.5], life: [25, 'yr', 20, 30], m2PerMW: [200, 'm²/MWe', 120, 300],
  stackM: [12, 'm', 8, 25], procM: [24, 'months', 18, 30], buildM: [6, 'months', 3, 9], noxMg: [190, 'mg/Nm³ NOx at 15 % O₂, without SCR', 94, 190] });
tech('gasTurbine', { name: 'Gas turbines, aeroderivative or industrial (17–60 MW units)', role: 'firm', maturity: 'Commercial', fuel: 'gas', combustion: true, noxKind: 'turbine', verify: 'Danish Energy Agency Technology Catalogue; vendor data' }, {
  capexPerKW: [1450, '€/kW', 750, 1650], fomPerKW: [12, '€/kW/yr', 8, 16], vomPerMWh: [6, '€/MWh', 4, 9], eff: [0.38, 'electrical efficiency (LHV)', 0.33, 0.42],
  msl: [0.4, 'min stable load fraction', 0.3, 0.5], unitMW: [30, 'MW', 10, 50], life: [25, 'yr', 20, 30], m2PerMW: [120, 'm²/MWe', 80, 200],
  stackM: [30, 'm', 25, 40], procM: [12, 'months', 9, 24], buildM: [6, 'months', 4, 9], noxMg: [31, 'mg/Nm³ NOx at 15 % O₂, without SCR', 18, 51] });
// Work package 36 (OPEN-QUESTIONS 263, 268): heavy-duty turbines in combined cycle, firm plant only. Running costs, life,
// footprint and stack are judgement (the research gives cost, size, efficiency and delivery only).
tech('gasTurbineCc', { name: 'Gas turbines, heavy-duty combined cycle (90 MW and above)', role: 'firm', maturity: 'Commercial', fuel: 'gas', combustion: true, noxKind: 'turbine', firmOnly: true, verify: 'Research of November 2026 (generation-equipment-2026-11.md); vendor data' }, {
  capexPerKW: [2150, '€/kW', 1800, 2700], fomPerKW: [20, '€/kW/yr', 15, 30], vomPerMWh: [4, '€/MWh', 3, 6], eff: [0.57, 'electrical efficiency (LHV)', 0.5, 0.62],
  msl: [0.4, 'min stable load fraction', 0.3, 0.5], unitMW: [150, 'MW', 88, 593], life: [30, 'yr', 25, 35], m2PerMW: [150, 'm²/MWe', 100, 250],
  stackM: [40, 'm', 30, 60], procM: [48, 'months', 36, 72], buildM: [24, 'months', 18, 36], noxMg: [31, 'mg/Nm³ NOx at 15 % O₂, without SCR', 18, 51] });
tech('chp', { name: 'Gas CHP / trigeneration', role: 'firm', maturity: 'Commercial', fuel: 'gas', combustion: true, noxKind: 'gasEngine', verify: 'Vendor data; Danish Energy Agency Technology Catalogue' }, {
  capexPerKW: [1300, '€/kW', 1100, 1600], fomPerKW: [20, '€/kW/yr', 15, 28], vomPerMWh: [10, '€/MWh', 7, 14], eff: [0.42, 'electrical efficiency (LHV)', 0.38, 0.46],
  heatToPower: [1.0, 'MWth recoverable per MWe', 0.8, 1.2], absorptionCOP: [0.7, 'COP', 0.6, 0.8], msl: [0.4, 'min stable load fraction', 0.3, 0.5],
  unitMW: [4.5, 'MW', 2, 10], life: [20, 'yr', 15, 25], m2PerMW: [280, 'm²/MWe (recip + 40 %)', 170, 420], stackM: [25, 'm', 20, 30],
  sizeFraction: [1.0, 'fraction of average facility load', 0.5, 1.0],
  procM: [12, 'months', 9, 18], buildM: [9, 'months', 6, 12], noxMg: [190, 'mg/Nm³ NOx at 15 % O₂, without SCR', 94, 190] });
tech('fuelCell', { name: 'Fuel cells (SOFC)', role: 'firm', maturity: 'Emerging', fuel: 'gas', combustion: false, verify: 'Vendor data' }, {
  capexPerKW: [2800, '€/kW', 2200, 3500], fomPerKW: [40, '€/kW/yr', 30, 60], vomPerMWh: [5, '€/MWh', 3, 8], eff: [0.55, 'electrical efficiency (LHV)', 0.5, 0.6],
  msl: [0.3, 'min stable load fraction', 0.2, 0.4], unitMW: [1, 'MW', 0.3, 2], life: [20, 'yr', 15, 25], stackLife: [7, 'yr', 5, 10], stackFraction: [0.25, 'fraction of capex', 0.2, 0.35],
  m2PerMW: [120, 'm²/MW', 60, 200], procM: [6, 'months', 4, 12], buildM: [3, 'months', 2, 6] });
tech('dieselPrime', { name: 'HVO-diesel prime gensets', role: 'firm', maturity: 'Commercial', fuel: 'diesel', combustion: true, noxKind: 'liquidEngine', verify: 'Manufacturer datasheets' }, {
  capexPerKW: [450, '€/kW', 350, 550], fomPerKW: [10, '€/kW/yr', 6, 14], vomPerMWh: [12, '€/MWh', 8, 16], eff: [0.40, 'electrical efficiency', 0.36, 0.43],
  msl: [0.3, 'min stable load fraction', 0.2, 0.4], unitMW: [2.75, 'MW', 2.5, 3.0], life: [15, 'yr', 10, 20], m2PerMW: [40, 'm²/MW', 28, 56],
  stackM: [10, 'm', 8, 12], procM: [15, 'months', 12, 16], buildM: [3, 'months', 2, 6], noxMg: [750, 'mg/Nm³ NOx at 15 % O₂, without SCR', 500, 1000] });
tech('rented', { name: 'Rented temporary generation (gas)', role: 'firm', maturity: 'Commercial', fuel: 'gas', combustion: true, noxKind: 'gasEngine', verify: 'Rental vendor indications' }, {
  rentalPerKWMonth: [12, '€/kW/month', 8, 18], vomPerMWh: [10, '€/MWh', 6, 14], eff: [0.38, 'electrical efficiency', 0.34, 0.42],
  msl: [0.3, 'min stable load fraction', 0.2, 0.4], unitMW: [2, 'MW', 1, 3], m2PerMW: [150, 'm²/MW', 100, 250], stackM: [10, 'm', 8, 12],
  procM: [2, 'months', 1, 4], buildM: [2, 'months', 1, 3], noxMg: [190, 'mg/Nm³ NOx at 15 % O₂, without SCR', 94, 190] });
// Work package 36 (OPEN-QUESTIONS 263, 266, 268): rented diesel/HVO sets of about 1 MW (Stage V); hire price as rented gas.
tech('rentedHvo', { name: 'Rented temporary generation (HVO)', role: 'firm', maturity: 'Commercial', fuel: 'hvo', combustion: true, noxKind: 'liquidEngine', verify: 'Research of November 2026 (generation-equipment-2026-11.md); rental vendor indications' }, {
  rentalPerKWMonth: [42, '€/kW/month', 12, 50], vomPerMWh: [10, '€/MWh', 6, 14], eff: [0.38, 'electrical efficiency', 0.35, 0.42],
  msl: [0.3, 'min stable load fraction', 0.2, 0.4], unitMW: [1.0, 'MW', 0.455, 2], m2PerMW: [150, 'm²/MW', 100, 250], stackM: [10, 'm', 8, 12],
  procM: [2, 'months', 1, 4], buildM: [2, 'months', 1, 3], noxMg: [750, 'mg/Nm³ NOx at 15 % O₂, without SCR', 500, 1000] });
tech('smr', { name: 'Small modular reactor', role: 'firm', maturity: 'Nascent', fuel: 'nuclear', combustion: false, ownConsent: true, verify: 'Vendor and regulator publications' }, {
  capexPerKW: [8000, '€/kW', 7000, 13000], fomPerKW: [120, '€/kW/yr', 80, 160], vomPerMWh: [3, '€/MWh', 2, 5], fuelPerMWhE: [9, '€/MWh_e', 6, 12],
  msl: [0.5, 'min stable load fraction', 0.4, 0.7], unitMW: [80, 'MW', 50, 300], life: [60, 'yr', 40, 80], earliestYear: [2035, 'year', 2032, 2040],
  planM: [36, 'months', 24, 60], procM: [36, 'months', 24, 48], buildM: [48, 'months', 36, 72] });
tech('hydrogen', { name: 'Hydrogen gensets / fuel cells', role: 'firm', maturity: 'Nascent', fuel: 'hydrogen', combustion: true, verify: 'National hazardous-substance regulation; specialist input; vendor data' }, {
  capexPerKW: [2500, '€/kW', 1800, 3500], fomPerKW: [40, '€/kW/yr', 30, 60], vomPerMWh: [5, '€/MWh', 3, 8], eff: [0.5, 'electrical efficiency (LHV)', 0.4, 0.55],
  msl: [0.2, 'min stable load fraction', 0.1, 0.3], unitMW: [1, 'MW', 0.5, 2], life: [15, 'yr', 10, 20], m2PerMW: [300, 'm²/MW + storage', 200, 450],
  storageHours: [24, 'h of full output stored on site', 12, 48],
  procM: [18, 'months', 12, 30], buildM: [9, 'months', 6, 12] });
// Rented plant is hired, not bought: paid by the month from a month before it is first needed (known issue 15).
TECH.rented.lease = true;
TECH.rentedHvo.lease = true;
// Rented plant (gas or HVO, work package 36): hired by the month, temporary plant (buildability test 3).
TECH.rented.rental = true;
TECH.rentedHvo.rental = true;

// Existing plant near the site, leased (work package 12, OPEN-QUESTIONS 78–82, 2026-10-24; known issue 12). One plant
// per study, entered by the engineer in section 4 (inputs.existing). Its record is set from the inputs for every run
// (applyExistingPlant, called by buildContext): exactly the units entered (no N+1; the standby gensets cover a unit
// trip), available from the date entered, its own consent (no permitting allowance), a separate installation (not in
// the campus's IED aggregation), not drawn on the campus plan, paid by the month as a lease from a month before it is
// first needed, plus a one-off connection to the campus. Performance by type unless entered.
const EXISTING_TYPES = {
  ccgt: { label: 'Combined-cycle gas turbine (CCGT)',
    eff: rec('existing.types.ccgt.eff', 0.56, 'electrical efficiency (LHV), with a part-load allowance', { low: 0.5, high: 0.6, basis: 'judgement', ref: '§6', note: 'Modern F-class CCGT about 58 % at full load; 56 % allows for part load (Pego study, 2026-10-24).' }),
    msl: rec('existing.types.ccgt.msl', 0.45, 'minimum stable load, fraction of one unit', { low: 0.35, high: 0.5, basis: 'judgement', ref: '§6', note: 'Typical for single-shaft F-class blocks; confirm with the owner of the plant.' }),
    vomPerMWh: rec('existing.types.ccgt.vomPerMWh', 3, '€/MWh', { low: 2, high: 5, basis: 'judgement', ref: '§6' }) },
  ocgt: { label: 'Open-cycle gas turbines', eff: TECH.gasTurbine.p.eff, msl: TECH.gasTurbine.p.msl, vomPerMWh: TECH.gasTurbine.p.vomPerMWh },
  engines: { label: 'Gas engines', eff: TECH.gasRecip.p.eff, msl: TECH.gasRecip.p.msl, vomPerMWh: TECH.gasRecip.p.vomPerMWh },
  // Work package 19: the bundled list also holds gas-fired steam plant.
  steam: { label: 'Gas-fired steam plant',
    eff: rec('existing.types.steam.eff', 0.38, 'electrical efficiency (LHV)', { low: 0.32, high: 0.42, basis: 'judgement', ref: '§6', note: 'Conventional gas-fired steam units, about 35–40 % (work package 19, 2026-10-31).' }),
    msl: rec('existing.types.steam.msl', 0.4, 'minimum stable load, fraction of one unit', { low: 0.3, high: 0.5, basis: 'judgement', ref: '§6' }),
    vomPerMWh: rec('existing.types.steam.vomPerMWh', 3, '€/MWh', { low: 2, high: 5, basis: 'judgement', ref: '§6' }) },
};
// Plausible efficiency by type, to decide whether the bundled list's value is used (work package 19): outside the range
// the type's value is used and the plant's note says so.
const EFF_RANGE = rec('plants.effRange', { ccgt: [0.45, 0.63], ocgt: [0.28, 0.42], engines: [0.38, 0.5], steam: [0.3, 0.45] }, 'plausible electrical efficiency by type (low, high)', { basis: 'judgement', ref: '§5.4', note: 'Work package 19: the bundled list\'s efficiency is used only inside this range; outside it the type\'s value is used (some list values are far below what the type can reach). Opus review finding 16.' });
TECH.existing = {
  id: 'existing', name: 'Existing plant (lease)', role: 'firm', maturity: 'Commercial', fuel: 'gas', combustion: true,
  ownConsent: true, offsite: true, lease: true, fixedUnits: 1, existingPlant: true, plantKey: 'manual', verify: 'The plant owner',
  p: { unitMW: 100, eff: 0.56, msl: 0.45, vomPerMWh: 3, rentalPerKWMonth: 6, capexPerKW: 0, fomPerKW: 0, life: 25, planM: 0, procM: 0, buildM: 0, m2PerMW: 0, stackM: 0 },
};
// True when an existing plant is entered completely enough to generate options with it.
export function existingEntered(inputs) {
  const x = inputs && inputs.existing;
  return !!(x && x.include && Number(x.units) >= 1 && Number(x.unitMW) > 0);
}
// Sets TECH.existing from the inputs (every run). Returns what is missing when the plant is ticked but incomplete.
export function applyExistingPlant(inputs, monthOfDate) {
  const x = (inputs && inputs.existing) || {};
  const ty = EXISTING_TYPES[x.type] || EXISTING_TYPES.ccgt;
  const num = (v, d) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? d : Number(v));
  const t = TECH.existing;
  t.name = `${x.name && String(x.name).trim() ? String(x.name).trim() : 'Existing plant'} (lease)`;
  t.fixedUnits = Math.max(1, Math.round(num(x.units, 1)));
  t.p.unitMW = num(x.unitMW, 100);
  t.p.eff = num(x.eff, ty.eff);
  t.p.msl = num(x.msl, ty.msl);
  t.p.vomPerMWh = num(x.vomPerMWh, ty.vomPerMWh);
  t.p.rentalPerKWMonth = num(x.leasePerKWMonth, 6);
  t.p.linkCapex = num(x.linkCapex, 0);
  t.p.planM = x.availableDate && monthOfDate ? Math.max(0, monthOfDate(x.availableDate)) : 0;
  t.typeLabel = ty.label;
  const missing = [];
  if (x.include) {
    if (!(Number(x.units) >= 1)) missing.push('number of units');
    if (!(Number(x.unitMW) > 0)) missing.push('unit size');
  }
  return { include: !!x.include, entered: existingEntered(inputs), missing };
}

// ---------------------------------------------------------------------------
// Existing gas plants from the bundled list (work package 19, owner 2026-10-31, OPEN-QUESTIONS 116–123). Every gas plant
// of 50 MW or more within 10 km of the site enters the analysis (117, 118): its power leased or bought, as bridging or
// firm plant, and its grid connection taken over when it closes (119), by the rules of 120–122. The list's values are
// used as given where they are plausible; every value comes with its source and the engineer can correct it
// (inputs.plants.edits, keyed by the list entry's id). The manual plant of work package 12 (inputs.existing) stays.
// ---------------------------------------------------------------------------
const J = (note) => ({ basis: 'judgement', ref: '§5.4', note });
export const PLANT_DEFAULTS = {
  radiusKm: rec('plants.radiusKm', 10, 'km from the site', { basis: 'judgement', ref: '§5.4', note: 'Owner, 2026-10-31 (OPEN-QUESTIONS 117): only plants the campus could share a site with.' }),
  minMW: rec('plants.minMW', 50, 'MW, smallest plant', { basis: 'judgement', ref: '§5.4', note: 'Owner, 2026-10-31 (OPEN-QUESTIONS 117).' }),
  mergeKm: rec('plants.mergeKm', 1, 'km: entries closer than this, of the same type and similar size, are one plant', J('OPEN-QUESTIONS 118: the list carries some plants twice (from different source lists).')),
  mergeSizeFrac: rec('plants.mergeSizeFrac', 0.25, 'fraction: the smaller entry at least 75 % of the larger', J('OPEN-QUESTIONS 118.')),
  lifeYears: rec('plants.lifeYears', 40, 'years after the first year, when the list gives no closure date', { low: 25, high: 45, ...J('OPEN-QUESTIONS 121: gas plants often run 25 to 40 years.') }),
  buyExtraYears: rec('plants.buyExtraYears', 10, 'years added by the refurbishment when the plant is bought', { low: 5, high: 15, ...J('OPEN-QUESTIONS 121.') }),
  leasePerKWMonth: rec('plants.leasePerKWMonth', 6, '€/kW/month', { low: 3, high: 9, ...J('As the manual plant (work package 12, Pego study, 2026-10-24); replace with the owner\'s offer.') }),
  buyPerKW: rec('plants.buyPerKW', 150, '€/kW bought (the share the campus uses)', { low: 50, high: 400, ...J('Purchase of an ageing gas plant; no published price found (work package 19, 2026-10-31). Replace with the seller\'s price.') }),
  refurbPerKW: rec('plants.refurbPerKW', 100, '€/kW refurbishment when bought', { low: 50, high: 250, ...J('Life-extension works for the extra years (OPEN-QUESTIONS 121); no published figure found.') }),
  fomPerKW: rec('plants.fomPerKW', 25, '€/kW/yr fixed O&M of a bought plant', { low: 15, high: 40, ...J('Fixed O&M of an older CCGT, own staff and maintenance (work package 19).') }),
  takeoverLagMonths: rec('plants.takeoverLagMonths', 12, 'months from the plant closing to the campus using its connection', { low: 6, high: 24, ...J('OPEN-QUESTIONS 120: transfer and works.') }),
  takeoverCostFrac: rec('plants.takeoverCostFrac', 0.25, 'fraction of the standard extra-high-voltage connection rate', { low: 0.1, high: 0.5, ...J('OPEN-QUESTIONS 120: about €30k/MW against €120k/MW for a new connection.') }),
  // OPEN-QUESTIONS 127 (owner, 2026-10-31, "A"): generators inside other data centre campuses are left out unless ticked.
  dataCentreNames: rec('plants.dataCentreNames', 'data ?cent(er|re)|datacent|\\bDC\\b|echelon|profile park|winthrop|microsoft|google|amazon|\\baws\\b|equinix|digital realty|cyrus ?one|vantage|edgeconnex|pure dc|keppel|\\bmeta\\b|facebook', 'name pattern (case ignored)', J('Names in the bundled list that point to a data centre\'s own plant (in the 2026-10-07 list: six entries, all in Dublin). They are left out of the analysis unless the engineer ticks them in.')),
  // OPEN-QUESTIONS 130 (owner, 2026-11-02, "C"): with existing plants, a bigger sample (five times the generation cap:
  // 10,000 at the default), half of it for plant options.
  capMultiplier: rec('plants.capMultiplier', 5, '× the generation cap when the study has options with an existing plant', { low: 1, high: 20, basis: 'judgement', ref: '§7.2', note: 'Owner, 2026-11-02 (OPEN-QUESTIONS 130): "find the best of the best"; at the default cap of 2,000, 10,000 options are screened. Run time grows about in proportion.' }),
  sampleShare: rec('plants.sampleShare', 0.5, 'fraction of the sampled options kept for options with an existing plant', { low: 0.2, high: 0.8, ...J('OPEN-QUESTIONS 118: each plant gets its own equal share of this, so no plant is crowded out (builder, 2026-10-31).') }),
  unitMW: {
    ccgt: rec('plants.unitMW.ccgt', 400, 'MW per unit, when the list gives the plant total only', J('A typical CCGT block; the list gives no unit count.')),
    ocgt: rec('plants.unitMW.ocgt', 100, 'MW per unit', J('A typical heavy-duty open-cycle turbine.')),
    engines: rec('plants.unitMW.engines', 10, 'MW per unit', J('As the tool\'s gas recips.')),
    steam: rec('plants.unitMW.steam', 300, 'MW per unit', J('A typical gas-fired steam unit.')),
  },
};

// ---------------------------------------------------------------------------
// The sizing search (work package 44; owner's option B, OPEN-QUESTIONS 2; decisions A to E of 2026-12-08). The sizes it
// may try for each technology mix and how it shares the count limit (settings.searchCount) between the mixes. Each is a
// judgement (Claude, 2026-12-12, OPEN-QUESTIONS 304): a step fine enough to move the cost and carbon by a few per cent,
// coarse enough that a mix converges within its share of the count limit. Each value is the step; the range is in the unit.
// ---------------------------------------------------------------------------
const JS = (note) => ({ basis: 'judgement', ref: '§7.2, §8', note });
export const SEARCH_DEFAULTS = {
  bessPctStep: rec('search.bessPctStep', 5, '% of the design facility load, step (battery power 5 to 100 %)', JS('The menu offers 25 % and 50 %; the search tries every 5 % from 5 % to 100 %.')),
  bessHoursMax: rec('search.bessHoursMax', 8, 'h, longest battery (1 to 8 h in steps of 1 h)', JS('The menu offers 1, 2 and 4 h; the search tries 1 to 8 h. Longer batteries are not modelled for standby (the bridging battery has its own hours, settings.bridgeBessHours).')),
  ppaPctStep: rec('search.ppaPctStep', 5, '% of each year’s facility consumption, step (PPA coverage 5 to 100 %)', JS('The engineer’s coverage is the menu’s value and the search’s starting point; the search tries every 5 % from 5 % to 100 %.')),
  shareStep: rec('search.shareStep', 10, '% of what the menu would fit, step (solar and wind 10 to 100 %)', JS('The menu fits all the solar the roof or the ground area takes and all the turbines the land takes; the search tries 10 % to 100 % of that.')),
  perMix: rec('search.perMix', 40, 'sizes tried for one technology mix, at most', JS('The count limit divided by this gives the number of mixes searched (50 at 2,000): the best mixes of the menu, in rank order. With fewer mixes, each gets an equal share of the count limit.')),
  bestPerMix: rec('search.bestPerMix', 3, 'sizes kept for each mix searched', JS('Decision D (2026-12-08): the best few sizes of each mix; the menu’s own sizes count among them when they are as good.')),
};

const finite = (x) => x !== null && x !== undefined && x !== '' && Number.isFinite(Number(x));
const pick = (edit, k, fallback, basis) => (edit && finite(edit[k]) ? { v: Number(edit[k]), basis: 'entered' } : { v: fallback, basis });

// One candidate plant from a list entry (or the manual plant), with every value and where it came from.
function candidateFrom(p, edit, inputs, opts) {
  const start = inputs.project.analysisStart;
  const type = (edit && EXISTING_TYPES[edit.type]) ? edit.type : (EXISTING_TYPES[p.type] ? p.type : 'ccgt');
  const ty = EXISTING_TYPES[type];
  const mw = pick(edit, 'mw', p.mw, 'list');
  const unitDef = PLANT_DEFAULTS.unitMW[type] || 400;
  const unitsD = Math.max(1, Math.round(mw.v / unitDef));
  const units = pick(edit, 'units', unitsD, 'default');
  const unitMW = pick(edit, 'unitMW', mw.v / Math.max(1, units.v), units.basis === 'entered' ? 'entered' : 'default');
  const firstYear = pick(edit, 'firstYear', finite(p.dateIn) ? Number(p.dateIn) : null, 'list');
  let closeYear;
  if (edit && finite(edit.closeYear)) closeYear = { v: Number(edit.closeYear), basis: 'entered' };
  else if (finite(p.dateOut)) closeYear = { v: Number(p.dateOut), basis: 'list' };
  else if (firstYear.v != null) closeYear = { v: firstYear.v + PLANT_DEFAULTS.lifeYears, basis: 'default' };
  else closeYear = { v: null, basis: 'none' };
  const closeM0 = closeYear.v == null ? Infinity : monthsBetween(start, `${closeYear.v}-01`);
  // OPEN-QUESTIONS 125 (owner, 2026-10-31, "C"): a plant is closed only on a closure date from the list or the engineer.
  // When only the 40-year default has passed, the plant counts as running with its closure unknown (power for the whole
  // study), and its grid connection is still offered from the transfer months after the analysis start, flagged.
  const defaultPassed = closeYear.basis === 'default' && closeM0 <= 0;
  const closeM = defaultPassed ? Infinity : closeM0;
  const range = EFF_RANGE[type] || [0, 1];
  const effList = finite(p.eff) && p.eff >= range[0] && p.eff <= range[1] ? Number(p.eff) : null;
  const eff = edit && finite(edit.eff) ? { v: Number(edit.eff), basis: 'entered' } : effList != null ? { v: effList, basis: 'list' } : { v: ty.eff, basis: 'type' };
  const sp = TECH.substation.p;
  const km = p.km ?? 0;
  const link = pick(edit, 'linkCapex', Math.round(km * sp.cablePerKm), 'default');
  const tkMW = pick(edit, 'takeoverMW', mw.v, 'default');
  // Editable per plant (OPEN-QUESTIONS 120–121; Opus review finding 10).
  const tkLag = pick(edit, 'takeoverLagMonths', PLANT_DEFAULTS.takeoverLagMonths, 'default').v;
  const extraYears = pick(edit, 'buyExtraYears', PLANT_DEFAULTS.buyExtraYears, 'default').v;
  const tkCost = pick(edit, 'takeoverCostPerMW', PLANT_DEFAULTS.takeoverCostFrac * sp.connCapexPerMW_ehv, 'default');
  const status = defaultPassed ? 'running, default closure passed' : closeM <= 0 ? 'closed' : closeYear.basis === 'list' || closeYear.basis === 'entered' ? 'closure dated' : closeYear.v == null ? 'running, no closure date' : 'running';
  const periodM = inputs.economics.periodYears * 12;
  const takeoverM = defaultPassed ? tkLag : closeM === Infinity ? Infinity : Math.max(0, closeM) + tkLag;
  // A data centre's own plant (OPEN-QUESTIONS 127): left out unless the engineer ticks it in.
  const dataCentre = !opts.manual && new RegExp(PLANT_DEFAULTS.dataCentreNames, 'i').test(p.name || '');
  // Work package 28: with a ticked list, a list plant is in only when ticked (a data centre's own plant included, once
  // ticked); without one (a study saved before), the rule of work package 19.
  const include = opts.ticked && !opts.manual ? opts.ticked.includes(p.id) : edit && edit.include !== undefined && edit.include !== null ? edit.include !== false : !dataCentre;
  return {
    id: p.id, name: (edit && edit.name) || p.name, listName: p.name, type, typeLabel: ty.label, tech: p.tech || '', cc: p.cc, km, lat: p.lat, lon: p.lon,
    dataCentre, sources: p.sources || [], eic: p.eic || [], mergedFrom: p.mergedFrom || [], dateRetrofit: p.dateRetrofit ?? null, manual: !!opts.manual,
    mw: mw.v, units: units.v, unitMW: unitMW.v, firstYear: firstYear.v, closeYear: closeYear.v, closeM, defaultPassed, status, include,
    eff: eff.v, msl: pick(edit, 'msl', ty.msl, 'type').v, vomPerMWh: pick(edit, 'vomPerMWh', ty.vomPerMWh, 'type').v,
    leasePerKWMonth: pick(edit, 'leasePerKWMonth', opts.lease ?? PLANT_DEFAULTS.leasePerKWMonth, 'default').v,
    buyPerKW: pick(edit, 'buyPerKW', PLANT_DEFAULTS.buyPerKW, 'default').v, refurbPerKW: pick(edit, 'refurbPerKW', PLANT_DEFAULTS.refurbPerKW, 'default').v,
    fomPerKW: pick(edit, 'fomPerKW', PLANT_DEFAULTS.fomPerKW, 'default').v, linkCapex: link.v,
    takeoverMW: tkMW.v, takeoverM, takeoverCostPerMW: tkCost.v, takeoverLagMonths: tkLag, buyExtraYears: extraYears, availM: opts.availM || 0,
    offersPower: include && status !== 'closed', offersTakeover: include && !opts.noTakeover && takeoverM < periodM && tkMW.v > 0,
    basis: { mw: mw.basis, units: units.basis, unitMW: unitMW.basis, firstYear: firstYear.basis, closeYear: closeYear.basis, eff: eff.basis, linkCapex: link.basis, takeoverMW: tkMW.basis, takeoverCostPerMW: tkCost.basis },
    values: { lease: opts.manual ? 'existing' : plantValue.lease(p.id), buy: plantValue.buy(p.id), buyWhole: plantValue.buyWhole(p.id), takeover: plantValue.takeover(p.id), takeoverAdd: plantValue.takeoverAdd(p.id), contract: plantValue.contract(p.id) },
    uses: plantUses(edit, mw.v, inputs),
  };
}

// The new uses of a ticked plant (work package 29, owner 2026-11-07, OPEN-QUESTIONS 159, 161, 166–169, 177–180, 188–192),
// from the engineer's entries for that plant (inputs.plants.edits[id]); every value blank by default.
// B, supply contract: method 'fixed' (€/MWh), 'costPlus' (the plant's fuel, carbon and running cost + a margin) or
// 'market' (the grid's average wholesale price ± an adder); generated only once its price is entered (192); MW (default
// the plant's capacity up to the design load) and years (default the evaluation period) (168); route 'grid' or
// 'wire' (167). C, the plant keeps selling: the share of the surplus margin the campus keeps, per use (blank = 0 %,
// 177–178), at a flat price (blank = the year's average grid wholesale price, no export factor, 180, 188, 189), up to an
// export limit (blank = the plant's capacity, 190). D, standby and flexibility income: €/MW a year and €/MWh when called
// (blank = 0, 191).
const num0 = (x) => (x !== null && x !== undefined && x !== '' && Number.isFinite(Number(x)) ? Number(x) : null);
function plantUses(edit, plantMW, inputs) {
  const e = edit || {};
  const method = ['fixed', 'costPlus', 'market'].includes(e.contractMethod) ? e.contractMethod : 'fixed';
  const priceIn = method === 'fixed' ? num0(e.contractPrice) : method === 'costPlus' ? num0(e.contractMargin) : num0(e.contractAdder);
  const it = inputs && inputs.load ? Number(inputs.load.itMW) || 0 : 0;
  const design = it * (inputs && inputs.load ? Number(inputs.load.pueMax) || 1.5 : 1.5);
  return {
    contract: {
      offered: priceIn !== null, method, price: num0(e.contractPrice), margin: num0(e.contractMargin), adder: num0(e.contractAdder),
      mw: num0(e.contractMW) ?? (design > 0 ? Math.min(plantMW, design) : plantMW), mwBasis: num0(e.contractMW) != null ? 'entered' : 'default',
      years: num0(e.contractYears) ?? (inputs && inputs.economics ? inputs.economics.periodYears : 20), yearsBasis: num0(e.contractYears) != null ? 'entered' : 'default',
      route: e.contractRoute === 'grid' ? 'grid' : 'wire',
    },
    surplus: { share: { buy: num0(e.surplusShareBuy) ?? 0, lease: num0(e.surplusShareLease) ?? 0, contract: num0(e.surplusShareContract) ?? 0 }, price: num0(e.surplusPrice), exportMW: num0(e.exportLimitMW) },
    standby: { perMWYear: num0(e.standbyPerMWYear) ?? 0, perMWh: num0(e.standbyPerMWh) ?? 0 },
  };
}

// The plants of a study: list entries near the site (merged), plus the manual plant when entered. Memoised per inputs.
const CAND = new WeakMap();
export function plantCandidates(inputs) {
  if (!inputs || !inputs.project) return { plants: [], all: [], nearby: 0 };
  const P = inputs.plants || {};
  const sig = JSON.stringify([inputs.project.lat, inputs.project.lon, inputs.project.analysisStart, inputs.economics && inputs.economics.periodYears, P.auto, P.edits, P.ticked, inputs.existing]);
  const hit = CAND.get(inputs);
  if (hit && hit.sig === sig) return hit.out;
  const edits = (P.edits && typeof P.edits === 'object') ? P.edits : {};
  const auto = P.auto !== false;
  const near = auto ? nearbyPlants(Number(inputs.project.lat), Number(inputs.project.lon), { radiusKm: PLANT_DEFAULTS.radiusKm, minMW: PLANT_DEFAULTS.minMW }) : [];
  const split = new Set(Object.entries(edits).filter(([, e]) => e && e.split).map(([id]) => id));
  const merged = mergeDuplicates(near, { mergeKm: PLANT_DEFAULTS.mergeKm, sizeFrac: PLANT_DEFAULTS.mergeSizeFrac, split });
  const ticked = Array.isArray(P.ticked) ? P.ticked : null;
  const all = merged.map((p) => candidateFrom(p, edits[p.id], inputs, { ticked }));
  if (existingEntered(inputs)) {
    const x = inputs.existing;
    const m = { id: 'manual', name: x.name || 'Existing plant', type: x.type, mw: Number(x.units) * Number(x.unitMW), dateIn: null, dateOut: finite(x.closeYear) ? Number(x.closeYear) : null, km: 0, sources: [] };
    const c = candidateFrom(m, { units: x.units, unitMW: x.unitMW, eff: x.eff, msl: x.msl, vomPerMWh: x.vomPerMWh, linkCapex: x.linkCapex, closeYear: x.closeYear, leasePerKWMonth: x.leasePerKWMonth,
      buyPerKW: x.buyPerKW, refurbPerKW: x.refurbPerKW, fomPerKW: x.fomPerKW, buyExtraYears: x.buyExtraYears, takeoverMW: x.takeoverMW, takeoverCostPerMW: x.takeoverCostPerMW, takeoverLagMonths: x.takeoverLagMonths }, inputs,
      { manual: true, lease: x.leasePerKWMonth, availM: x.availableDate ? Math.max(0, monthsBetween(inputs.project.analysisStart, x.availableDate)) : 0 });
    all.unshift(c);
  }
  const out = { plants: all.filter((c) => c.include), all, nearby: near.length, source: PLANT_SOURCE };
  CAND.set(inputs, { sig, out });
  return out;
}
// A plant entered by hand that looks like a plant of the bundled list (realism rebuild, OPEN-QUESTIONS 251): the rule
// that merges the list's own duplicates (OPEN-QUESTIONS 118): the same type, the smaller at least 75 % of the larger,
// within a kilometre (of the site: a plant entered by hand has no position). The options still offer both; the cards
// treat them as one plant and the plan check says so. Returns { manual, list } or null.
export function plantTwin(inputs) {
  const c = plantCandidates(inputs).plants;
  const m = c.find((x) => x.manual && x.offersPower);
  if (!m) return null;
  let best = null;
  for (const x of c) {
    if (x.manual || !x.offersPower || x.type !== m.type) continue;
    if (Math.min(x.mw, m.mw) < (1 - PLANT_DEFAULTS.mergeSizeFrac) * Math.max(x.mw, m.mw) || Math.abs((x.km || 0) - (m.km || 0)) > PLANT_DEFAULTS.mergeKm) continue;
    if (!best || Math.abs(x.mw - m.mw) < Math.abs(best.mw - m.mw)) best = x;
  }
  return best ? { manual: m, list: best } : null;
}
// Bought whole is a value of its own only for a list plant of more than one unit (otherwise it is the same as in part).
export const plantPowerValues = (inputs) => plantCandidates(inputs).plants.filter((c) => c.offersPower).flatMap((c) => [c.values.lease, c.values.buy, ...(!c.manual && c.units > 1 ? [c.values.buyWhole] : []), ...(!c.manual && c.uses && c.uses.contract.offered ? [c.values.contract] : [])]);
export const plantTakeoverValues = (inputs) => plantCandidates(inputs).plants.filter((c) => c.offersTakeover).flatMap((c) => [c.values.takeover, c.values.takeoverAdd]);
export function plantOf(inputs, val) {
  const pv = parsePlantValue(val);
  return pv ? plantCandidates(inputs).all.find((c) => c.id === pv.id) || null : null;
}

// Labels of the plant values, for choiceLabel (kept from the last study read; values carry the plant's id).
const PLANT_LABELS = new Map();
function plantLabel(val) {
  if (PLANT_LABELS.has(val)) return PLANT_LABELS.get(val);
  const pv = parsePlantValue(val);
  return pv ? `Existing plant ${pv.id} (${pv.mode === 'takeover' ? 'its grid connection' : pv.mode})` : null;
}

// Technology records for the plants of this run (called by buildContext for every run, as applyExistingPlant).
// xl:<id> leased, xb:<id> bought; the manual plant keeps TECH.existing for the lease and gets xb:manual.
export function applyPlants(inputs) {
  for (const k of Object.keys(TECH)) if (/^x[lbw]:/.test(k)) delete TECH[k];
  TECH.existing.p.endM = Infinity;
  const cands = plantCandidates(inputs);
  // Two list plants can share a name (Eem at Eemshaven): the label carries the output (unless it is the manual plant).
  for (const c of cands.all) {
    const nm = c.manual ? c.name : `${c.name} ${Math.round(c.mw).toLocaleString('en-GB')} MW`;
    PLANT_LABELS.set(c.values.lease, `${nm} (lease)`);
    PLANT_LABELS.set(c.values.buy, c.manual ? `${nm} (bought)` : `${nm} (bought, units used)`);
    PLANT_LABELS.set(c.values.buyWhole, `${nm} (bought whole)`);
    PLANT_LABELS.set(c.values.takeover, `${nm}: its grid connection, in place of part of the new one`);
    PLANT_LABELS.set(c.values.takeoverAdd, `${nm}: its grid connection, as well as the new one`);
    PLANT_LABELS.set(c.values.contract, `${nm} (supply contract)`);
    if (!c.offersPower) continue;
    const ty = EXISTING_TYPES[c.type];
    const base = {
      role: 'firm', maturity: 'Commercial', fuel: 'gas', combustion: true, ownConsent: true, offsite: true, existingPlant: true, plantKey: c.id,
      fixedUnits: c.units, capUnits: !c.manual, typeLabel: ty.label, verify: 'The plant owner',
    };
    const p = { unitMW: c.unitMW, eff: c.eff, msl: c.msl, vomPerMWh: c.vomPerMWh, linkCapex: c.linkCapex, planM: c.availM, procM: 0, buildM: 0, m2PerMW: 0, stackM: 0, capexPerKW: 0, fomPerKW: 0, life: 25 };
    if (!c.manual) TECH[c.values.lease] = { ...base, id: c.values.lease, name: `${nm} (lease)`, lease: true, p: { ...p, rentalPerKWMonth: c.leasePerKWMonth, endM: c.closeM } };
    else TECH.existing.p.endM = c.closeM;
    const endB = c.closeM === Infinity ? Infinity : c.closeM + c.buyExtraYears * 12;
    const lifeB = endB === Infinity ? 40 : Math.max(1, Math.ceil((endB - c.availM) / 12));
    const pB = { ...p, capexPerKW: c.buyPerKW + c.refurbPerKW, buyPerKW: c.buyPerKW, refurbPerKW: c.refurbPerKW, fomPerKW: c.fomPerKW, life: lifeB, endM: endB };
    TECH[c.values.buy] = { ...base, id: c.values.buy, name: c.manual ? `${nm} (bought)` : `${nm} (bought, units used)`, lease: false, bought: true, p: pB };
    // Bought whole (OPEN-QUESTIONS 124): every unit bought, refurbished and maintained; the campus uses what it needs.
    if (!c.manual && c.units > 1) TECH[c.values.buyWhole] = { ...base, id: c.values.buyWhole, name: `${nm} (bought whole)`, lease: false, bought: true, wholePlant: true, capUnits: false, p: { ...pB } };
    // Supply contract (work package 29, OPEN-QUESTIONS 166–169, 192): no capex or lease; the energy at the contract price;
    // by private wire the link to the campus is built, through the grid the grid's per-MWh adder is added (OPEN-QUESTIONS 239).
    const k = c.uses && c.uses.contract;
    if (!c.manual && k && k.offered) {
      const units = Math.max(1, Math.min(c.units, Math.ceil(k.mw / Math.max(1e-9, c.unitMW) - 1e-9)));
      const endK = Math.min(c.closeM, c.availM + Math.round(k.years * 12));
      TECH[c.values.contract] = { ...base, id: c.values.contract, name: `${nm} (supply contract)`, lease: true, contract: true, fixedUnits: units, combustion: false,
        p: { ...p, rentalPerKWMonth: 0, linkCapex: k.route === 'wire' ? c.linkCapex : 0, endM: endK, contractMethod: k.method, contractPrice: k.price, contractMargin: k.margin, contractAdder: k.adder, contractRoute: k.route } };
    }
  }
  return cands;
}

tech('backupDiesel', { name: 'Diesel standby gensets', role: 'backup', maturity: 'Commercial', fuel: 'diesel', combustion: true, noxKind: 'liquidEngine', verify: 'Manufacturer datasheets' }, {
  capexPerKW: [450, '€/kW', 350, 550], fomPerKW: [8, '€/kW/yr', 5, 12], unitMW: [2.75, 'MW', 2.5, 3.0], eff: [0.38, 'electrical efficiency', 0.35, 0.42],
  life: [25, 'yr', 20, 30], m2PerUnit: [100, 'm² per unit incl. access', 70, 140], stackM: [10, 'm', 8, 12],
  procM: [15, 'months', 12, 16], buildM: [6, 'months', 3, 9], noxMg: [750, 'mg/Nm³ NOx at 15 % O₂, without SCR', 500, 1000] });
tech('backupHvo', { name: 'HVO standby gensets', role: 'backup', maturity: 'Commercial', fuel: 'hvo', combustion: true, noxKind: 'liquidEngine', verify: 'Manufacturer datasheets' }, {
  capexPerKW: [460, '€/kW', 360, 560], fomPerKW: [8, '€/kW/yr', 5, 12], unitMW: [2.75, 'MW', 2.5, 3.0], eff: [0.38, 'electrical efficiency', 0.35, 0.42],
  life: [25, 'yr', 20, 30], m2PerUnit: [100, 'm² per unit incl. access', 70, 140], stackM: [10, 'm', 8, 12],
  procM: [15, 'months', 12, 16], buildM: [6, 'months', 3, 9], noxMg: [750, 'mg/Nm³ NOx at 15 % O₂, without SCR', 500, 1000] });
tech('backupGas', { name: 'Gas standby gensets', role: 'backup', maturity: 'Commercial', fuel: 'gas', combustion: true, noxKind: 'gasEngine', verify: 'Manufacturer datasheets' }, {
  capexPerKW: [550, '€/kW', 450, 700], fomPerKW: [9, '€/kW/yr', 6, 13], unitMW: [2.0, 'MW', 1.5, 2.5], eff: [0.40, 'electrical efficiency', 0.36, 0.43],
  life: [25, 'yr', 20, 30], m2PerUnit: [110, 'm² per unit incl. access', 80, 150], stackM: [10, 'm', 8, 12],
  procM: [12, 'months', 9, 18], buildM: [6, 'months', 3, 9], noxMg: [190, 'mg/Nm³ NOx at 15 % O₂, without SCR', 94, 190] });
// Resilience reserve battery (UPS ride-through, walkthrough 2026-10-21): the battery energy only; the UPS electronics are
// part of the electrical fit-out, outside the capex scope.
tech('upsReserve', { name: 'Resilience reserve battery (UPS)', role: 'backup', maturity: 'Commercial', verify: 'UPS battery cabinet vendor pricing' }, {
  capexPerKWh: [500, '€/kWh', 350, 800], fomPct: [0.01, 'fraction of capex/yr', 0.005, 0.02], life: [10, 'yr', 8, 15] });
tech('bessUps', { name: 'BESS-augmented UPS', role: 'backup', maturity: 'Emerging' }, {
  durationH: [2, 'h at redundancy capacity', 1, 4] });
tech('fuelStorage', { name: 'Bulk fuel storage (bunded)', role: 'backup support', maturity: 'Commercial', verify: 'Fuel storage regulations by country; fire engineer' }, {
  capexPerM3: [1200, '€/m³', 800, 1800], m2PerM3: [0.15, 'm² per m³', 0.10, 0.25], dieselLPerKWh: [0.26, 'L/kWh at full load', 0.24, 0.28],
  bellyTankM3: [0, 'm³ belly-tank volume credited', 0, 0],
  densityTPerM3: [0.84, 't/m³', 0.78, 0.86] });
tech('substation', { name: 'Grid connection and on-site substation', role: 'grid', maturity: 'Commercial', verify: 'TSO/DSO design standards and connection charging statements' }, {
  connCapexPerMW_mv: [100000, '€/MW offered (11–33 kV)', 60000, 160000], connCapexPerMW_hv: [150000, '€/MW offered (110–150 kV)', 90000, 250000],
  connCapexPerMW_ehv: [120000, '€/MW offered (220–400 kV)', 70000, 200000],
  subCapexPerMW_mv: [60000, '€/MW (11–33 kV)', 40000, 90000], subCapexPerMW_hv: [80000, '€/MW (110–150 kV)', 50000, 120000],
  subCapexPerMW_ehv: [70000, '€/MW (220–400 kV)', 45000, 110000], gisMultiplier: [1.4, '× AIS cost', 1.2, 1.7],
  cablePerKm: [1.5e6, '€/km of cable route from the POC (route length from the site model, §5.2)', 0.8e6, 3e6],
  // Work package 25 (OPEN-QUESTIONS 226): one value per voltage band, ACER's 2026 medians where ACER has a figure.
  cablePerKm_mv: [1.5e6, '€/km of cable route, 11–33 kV', 0.8e6, 3e6], cablePerKm_hv: [0.68e6, '€/km of cable route, 110–150 kV (single circuit)', 0.36e6, 1.87e6],
  cablePerKm_ehv: [2.08e6, '€/km of cable route, 220–400 kV (ACER 220 kV single circuit)', 1.0e6, 5.56e6],
  m2Per20MVA_mv: [500, 'm² per 20 MVA', 300, 800], haAIS_hv: [1.2, 'ha', 0.8, 2.0], haGIS_hv: [0.4, 'ha', 0.25, 0.6], haAIS_ehv: [4.0, 'ha', 2.5, 6.0], haGIS_ehv: [1.2, 'ha', 0.8, 2.0],
  bandMvMaxMW: [20, 'MW (MV/HV band edge)', 20, 20], bandHvMaxMW: [150, 'MW (HV/EHV band edge)', 150, 150] });
// Gas connection (§5.2: the gas main location "drives gas-plant placement and connection cost"). Applied only to
// options that burn gas on site, and only when a gas main location is given; the route length comes from the
// site model (straight line from the gas main to the buildable envelope).
tech('gasConnection', { name: 'Gas connection pipe', role: 'utility', maturity: 'Commercial', verify: 'Gas network connection charging statements; pipeline cost benchmarks' }, {
  pipePerKm: [2080000, '€/km of connection pipe from the gas main', 400000, 3000000] });
tech('heatRejection', { name: 'Heat rejection (dry / adiabatic coolers, chillers)', role: 'cooling plant', maturity: 'Commercial', verify: 'Vendor data' }, {
  m2PerMW: [60, 'm² per MW rejected', 40, 100], roofPlantFraction: [0.4, 'fraction of roof if heat rejection on roof', 0.3, 0.6] });

// ---------------------------------------------------------------------------
// Spatial library (BRIEF §6.1 "Spatial", §6.3 indicative spatial defaults, §10.3). All indicative —
// unverified. Footprint bases already in TECH (m²/MW, m²/unit, m²/MWh, ha/MWp, substation areas) are
// not repeated here. Values the brief gives carry basis "source" with the §6.3 source to verify against;
// values the brief does not give (L:W ratios, unit cell sizes, minimum values for relaxation, sound power
// levels, the building clearance) are builder judgements and say so.
// ---------------------------------------------------------------------------
// Permitting outlook (owner, 2026-10-22, OPEN-QUESTIONS 46): for plant held by significant environmental permitting
// (IED, Seveso), a three-level outlook with its reason, to advise the client whether the plant can be consented in
// time. Judgement by technology, indicative — unverified; the same in every country until country differences are
// researched (PERMIT_OUTLOOK_COUNTRY, empty: a research item for work package 0).
export const PERMIT_OUTLOOKS = ['likely', 'uncertain', 'unlikely'];
export const PERMIT_OUTLOOK = {};
for (const [id, value, reason] of [
  ['gasRecip', 'uncertain', 'Gas engines running in normal operation need an IED permit with NOx limits and an air-quality assessment; consentable on many sites but site-specific'],
  ['gasTurbine', 'uncertain', 'Gas turbines running in normal operation need an IED permit with NOx limits and an air-quality assessment; consentable on many sites but site-specific'],
  ['chp', 'uncertain', 'Gas CHP needs an IED permit with NOx limits and an air-quality assessment; the use of the heat helps the case'],
  ['rented', 'uncertain', 'Temporary gas generation running for months counts towards the installation and its permit; regulators increasingly scrutinise long-running temporary plant'],
  ['dieselPrime', 'unlikely', 'Diesel or HVO engines running as prime power in normal operation are unlikely to be consented under air-quality rules in most of Europe'],
  // Work package 36 (Claude's reading, OPEN-QUESTIONS 299): each new class as the class it was split from.
  ['gasRecipHs', 'uncertain', 'High-speed gas engines running in normal operation need an IED permit with NOx limits and an air-quality assessment; consentable on many sites but site-specific (as the medium-speed engines)'],
  ['gasTurbineCc', 'uncertain', 'A combined-cycle plant is a large combustion plant: an IED permit with BAT NOx levels (selective catalytic reduction is usual) and an air-quality assessment; consentable on many sites but site-specific'],
  ['rentedHvo', 'unlikely', 'Rented diesel or HVO sets running as bridging power for months are diesel engines in normal operation, unlikely to be consented under air-quality rules in most of Europe (as HVO-diesel prime)'],
  ['hydrogen', 'uncertain', 'Hydrogen storage above the Seveso threshold adds a major-accident regime and separation distances; few precedents at data centres'],
  ['backup', 'likely', 'Standby gensets tested a few hours a year are routinely permitted at data centres, although they bring the site under the IED'],
]) {
  PERMIT_OUTLOOK[id] = { outlook: rec(`permitting.outlook.${id}`, value, 'likely / uncertain / unlikely', { basis: 'judgement', ref: '§9.8', note: reason }), reason };
}
export const PERMIT_OUTLOOK_COUNTRY = {};

export const SPATIAL = {};
function spatial(id, base, params) {
  SPATIAL[id] = { id, ...base, p: {} };
  for (const [k, v] of Object.entries(params)) {
    const [value, unit, low, high, basis = 'source', note = ''] = v;
    SPATIAL[id].p[k] = rec(`spatial.${id}.${k}`, value, unit, {
      low, high, basis, ref: '§6.3', note,
      verify: basis === 'source' ? (base.verify || '') : '',
      dist: typeof value === 'number' ? 'triangular' : 'fixed',
    });
  }
}
spatial('building', { name: 'Data hall building', verify: 'Project benchmarks; industry density benchmarks' }, {
  lw: [1.5, 'length : width', 1, 3, 'judgement', 'Plan proportion of each data hall block. No source.'],
  clearanceM: [6, 'm to other blocks', 4, 10, 'judgement', 'Fire-tender access route around the building. Not in §6.3; replace with the fire strategy.'],
  clearanceMinM: [4, 'm (minimum when relaxed)', 3, 6, 'judgement', 'Minimum access width used only when the default cannot be met (option then "Fits with flags").'],
  maxHallM2: [25000, 'm² footprint per data hall block', 10000, 40000, 'judgement', 'A phase whose footprint exceeds this is split into equal halls.'],
  splitByPhase: [true, 'toggle', null, null, 'judgement', 'One building block per phase (each phase\'s share of the footprint).'],
});
spatial('substation', { name: 'Substation', verify: 'Utility / DNO standards, TSO/DSO design standards, vendor data' }, {
  lw: [1.5, 'length : width', 1, 3, 'judgement', 'Plan proportion. No source.'],
  mvPowerFactor: [0.9, 'power factor (MVA = MW ÷ power factor), 11–33 kV footprint', 0.85, 0.95, 'judgement', '§6.3 gives the 11–33 kV footprint per 20 MVA; the offered MW is converted to MVA at this power factor. No source.'],
  mvHeightM: [6, 'm (11–33 kV)', 5, 8],
  mvClearanceM: [5, 'm to other blocks (11–33 kV)', 3, 8],
  mvClearanceMinM: [3, 'm (minimum when relaxed)', 2, 5, 'judgement'],
  hvAisHeightM: [12, 'm (110–150 kV AIS)', 10, 15],
  hvGisHeightM: [15, 'm (110–150 kV GIS building)', 12, 18],
  ehvAisHeightM: [15, 'm (220–400 kV AIS)', 12, 20],
  ehvGisHeightM: [18, 'm (220–400 kV GIS building)', 15, 22],
  hvClearanceM: [10, 'm to other blocks (110–400 kV)', 8, 15],
  hvClearanceMinM: [5, 'm (minimum when relaxed)', 3, 8, 'judgement'],
  pocPreferredM: [50, 'm preferred maximum distance to the POC (110–150 kV)', 30, 100],
  noiseLwA: [95, 'dB(A) sound power, 110–400 kV substation (transformers)', 85, 105, 'judgement', 'Screening value; verify with transformer data.'],
  noiseLwAmv: [85, 'dB(A) sound power, 11–33 kV substation', 75, 95, 'judgement'],
});
spatial('genset', { name: 'Standby gensets (containerised)', verify: 'Manufacturer datasheets' }, {
  unitLw: [2.5, 'length : width of one unit cell', 2, 3.5, 'judgement', 'Unit cell = m² per unit (incl. maintenance access) at this proportion.'],
  heightM: [7, 'm incl. flue stub', 6, 8],
  doubleDeckHeightM: [12, 'm (double-deck)', 10, 14, 'source', 'Source to verify against: manufacturer / project precedent.'],
  doubleDeckFootprintFactor: [0.5, '× footprint per unit (double-deck)', 0.5, 0.6, 'source', '"Halves footprint per unit" (§6.3). Read by sizing (area budget) and by the blocks: ceil(units × factor) stacked positions of one unit footprint each (0.5 = two units per position).'],
  clearanceM: [3, 'm between units / arrays', 2, 5],
  clearanceMinM: [1.5, 'm (minimum when relaxed)', 1, 3, 'judgement'],
  maxDistBuildingM: [30, 'm maximum distance to the building', 15, 50, 'source', '"Adjacent to building (≤ 30 m)" (§6.3).'],
  noiseLwA: [101, 'dB(A) sound power per unit (acoustic container)', 95, 110, 'judgement', 'Screening value; verify with the manufacturer datasheet.'],
});
spatial('fuel', { name: 'Bulk fuel storage (bunded)', verify: 'Fuel storage regulations by country; fire engineer' }, {
  lw: [2, 'length : width', 1, 4, 'judgement'],
  heightM: [7, 'm', 5, 9],
  clearanceM: [3, 'm to other blocks', 2, 5, 'judgement'],
  clearanceMinM: [1.5, 'm (minimum when relaxed)', 1, 3, 'judgement'],
  sepBuildingM: [6, 'm to the data hall building', 4, 10],
  sepBuildingMinM: [3, 'm (minimum when relaxed)', 2, 6, 'judgement', 'For example with a fire wall; fire engineer to confirm.'],
  sepBoundaryM: [10, 'm to the site boundary', 6, 15],
  sepBoundaryMinM: [6, 'm (minimum when relaxed)', 3, 10, 'judgement'],
});
spatial('bess', { name: 'BESS (Li-ion, containerised incl. PCS/MV)', verify: 'NFPA 855 (current edition), FM Global DS 5-33, vendor UL 9540A data' }, {
  unitMWh: [4, 'MWh per container (array unit)', 2, 6, 'judgement', 'Array unit for the row/column arrangement; the footprint basis is m²/MWh (TECH).'],
  unitLw: [2, 'length : width of one unit cell', 1.5, 3, 'judgement'],
  heightM: [3.5, 'm', 3, 4],
  clearanceM: [3, 'm between units / arrays', 1, 5],
  clearanceMinM: [1.5, 'm (minimum when relaxed)', 1, 3, 'judgement', 'Less than 3 m only where UL 9540A test data supports it.'],
  sepBuildingM: [10, 'm to occupied buildings (data hall)', 5, 15],
  sepBuildingMinM: [3, 'm (minimum when relaxed)', 1.5, 5, 'judgement', 'Reduced separation needs test data or a fire-rated barrier.'],
  noiseLwA: [85, 'dB(A) sound power per container (PCS and HVAC)', 75, 95, 'judgement'],
});
spatial('gasEngine', { name: 'Gas engine plant (recips, CHP, rented, HVO-diesel prime)', verify: 'Danish Energy Agency Technology Catalogue; vendor data' }, {
  unitLw: [1.5, 'length : width of one unit cell', 1, 3, 'judgement'],
  heightM: [12, 'm engine hall (recips, CHP)', 9, 15],
  containerHeightM: [7, 'm (containerised rented / HVO-diesel units)', 5, 9, 'judgement'],
  clearanceM: [5, 'm to other blocks', 3, 8, 'judgement'],
  clearanceMinM: [3, 'm (minimum when relaxed)', 2, 5, 'judgement'],
  sepBoundaryM: [15, 'm to the site boundary', 10, 25],
  sepBoundaryMinM: [10, 'm (minimum when relaxed)', 5, 15, 'judgement'],
  noiseLwA: [105, 'dB(A) sound power per engine unit (attenuated hall or container)', 95, 112, 'judgement'],
});
spatial('turbine', { name: 'Gas turbine plant', verify: 'Danish Energy Agency Technology Catalogue; vendor data' }, {
  unitLw: [2, 'length : width of one unit cell', 1.5, 3, 'judgement'],
  heightM: [15, 'm', 12, 20],
  clearanceM: [5, 'm to other blocks', 3, 8, 'judgement'],
  clearanceMinM: [3, 'm (minimum when relaxed)', 2, 5, 'judgement'],
  sepBoundaryM: [15, 'm to the site boundary', 10, 25],
  sepBoundaryMinM: [10, 'm (minimum when relaxed)', 5, 15, 'judgement'],
  noiseLwA: [108, 'dB(A) sound power per turbine (enclosed)', 100, 115, 'judgement'],
});
spatial('fuelCell', { name: 'SOFC fuel cells', verify: 'Vendor data' }, {
  unitLw: [2, 'length : width of one unit cell', 1.5, 3, 'judgement'],
  heightM: [4, 'm', 3, 5],
  clearanceM: [5, 'm to other blocks', 3, 8],
  clearanceMinM: [3, 'm (minimum when relaxed)', 2, 5, 'judgement'],
  noiseLwA: [75, 'dB(A) sound power per MW', 65, 85, 'judgement'],
});
spatial('hydrogen', { name: 'Hydrogen storage and gensets', verify: 'National hazardous-substance regulation; specialist input' }, {
  unitLw: [2, 'length : width of one unit cell', 1.5, 3, 'judgement'],
  heightM: [6, 'm', 4, 8],
  clearanceM: [25, 'm hazardous-area separation (indicative)', 15, 50, 'source', 'Not relaxed by the layout; flagged always.'],
  noiseLwA: [95, 'dB(A) sound power per MW', 85, 105, 'judgement'],
});
spatial('heatRejection', { name: 'Heat rejection (dry / adiabatic coolers, chillers)', verify: 'Vendor data' }, {
  moduleMW: [5, 'MW rejected per array unit', 1, 10, 'judgement', 'Array unit for the row/column arrangement; footprint basis m²/MW rejected (TECH).'],
  unitLw: [2, 'length : width of one unit cell', 1.5, 3, 'judgement'],
  heightM: [4, 'm', 3, 6],
  clearanceM: [3, 'm (airflow clearance)', 2, 6],
  clearanceMinM: [1.5, 'm (minimum when relaxed)', 1, 3, 'judgement'],
  noiseLwAperMW: [88, 'dB(A) sound power per MW rejected', 80, 95, 'judgement', 'Ground or roof heat rejection runs day and night.'],
});
spatial('solarGround', { name: 'Solar PV ground-mount', verify: 'NREL land-use study (Ong et al., 2013) plus recent European project data' }, {
  heightM: [3, 'm', 2, 4],
  clearanceM: [5, 'm to other blocks', 3, 8],
  minArrayM: [10, 'm minimum width of a fill area', 6, 20, 'judgement', 'Residual strips narrower than this are not filled.'],
});
spatial('solarRoof', { name: 'Solar PV rooftop', verify: 'Vendor data, fire-access guidance' }, {
  heightAboveRoofM: [1, 'm above the roof', 0.5, 1.5],
  edgeSetbackM: [1.5, 'm roof-edge setback', 1, 3],
});
spatial('wind', { name: 'Wind onshore', verify: 'National planning guidance' }, {
  padM2: [1000, 'm² pad per turbine (0.1 ha)', 600, 2000],
  noiseBufferM: [500, 'm to noise-sensitive receptors', 300, 800],
  noiseLwA: [105, 'dB(A) sound power per turbine', 100, 110, 'judgement'],
});
spatial('smr', { name: 'Small modular reactor', verify: 'Vendor and regulator publications' }, {
  haPer100MW: [1, 'ha per 100 MWe (3 ha per ~300 MWe unit)', 0.7, 2],
  heightM: [40, 'm', 30, 60],
  lw: [1.5, 'length : width (on-site SMR block)', 1, 3, 'judgement', 'Plan proportion of an on-site SMR block. No source.'],
  clearanceM: [10, 'm to other blocks (on-site SMR, never relaxed)', 5, 50, 'judgement', '§6.3 gives no SMR clearance ("emergency planning zone not modelled; flag always"). Used only when spatial.smr.placement is "onsite"; not relaxed by the layout.'],
  placement: ['offsite', '"offsite" | "onsite"', null, null, 'judgement', 'Not placed within a typical campus boundary by default (§6.2).'],
});
spatial('unitArrays', { name: 'Unit-based arrays (gensets, BESS, engines, heat rejection)', verify: '' }, {
  maxUnits: [12, 'units per array block', 4, 24, 'judgement', 'Units are grouped into arrays of at most this many.'],
  maxArrayM2: [4000, 'm² maximum array block', 1500, 10000, 'judgement', 'Large units (engines, turbines) are grouped into fewer units per array so that no array block exceeds this area (at least one unit per array).'],
  rows: [2, 'rows per array', 1, 4, 'judgement', 'Row/column arrangement of the units in an array (§10.3).'],
});
spatial('noise', { name: 'Noise proxy (screening, not an acoustic assessment)', verify: 'ISO 9613-2 (geometric divergence term only)' }, {
  hemisphericalDb: [8, 'dB: Lp = Lw − 20·log10(r) − 8 (hemispherical spreading)', 8, 11, 'source', 'Geometric spreading only; no barrier, ground or air absorption.'],
});

// Liquid fuel of standby and running sets (work package 50, decision 22; study finding B-20): the litres a kWh takes follow
// from the set's efficiency and the fuel's energy content. Before, one figure (0.26 L/kWh) stood beside an efficiency of
// 38 %, which needs about 0.28 with HVO, so a "48 hour" store lasted about 45.
const LIQUID_FUEL = {
  hvo: { mjPerL: rec('fuel.liquid.hvo.mjPerL', 34, 'MJ per litre (lower heating value)', { low: 34, high: 34.4, ref: '§9.2', src: SRC.liquidFuel }), tPerM3: rec('fuel.liquid.hvo.tPerM3', 0.78, 't/m³', { low: 0.77, high: 0.79, ref: '§9.2', src: SRC.liquidFuel }) },
  diesel: { mjPerL: rec('fuel.liquid.diesel.mjPerL', 36, 'MJ per litre (lower heating value)', { low: 35, high: 36, ref: '§9.2', src: SRC.liquidFuel }), tPerM3: rec('fuel.liquid.diesel.tPerM3', 0.84, 't/m³', { low: 0.835, high: 0.845, ref: '§9.2', src: SRC.liquidFuel }) },
};
// { lPerKWh, tPerM3 } of a set that burns liquid fuel; null for other plant. Rebuild off: the earlier figures.
export function liquidFuelUse(inputs, tech) {
  const t = TECH[tech], f = t && LIQUID_FUEL[t.fuel], fs = TECH.fuelStorage.p;
  if (!f) return null;
  return realismOn(inputs) ? { lPerKWh: 3.6 / (t.p.eff * f.mjPerL), tPerM3: f.tPerM3 } : { lPerKWh: fs.dieselLPerKWh, tPerM3: fs.densityTPerM3 };
}

// Exclusion zone types (§5.2): each has a hard/soft default; soft exclusions can be used by ground solar
// only (site.softUsableBySolar). Judgement defaults: only flood zones are soft.
export const EXCLUSION_TYPES = {};
for (const [id, label, hard, note] of [
  ['easement', 'Easement / wayleave', true, 'Overhead lines and buried services; no plant over a wayleave without consent.'],
  ['flood', 'Flood zone', false, 'Soft: raised ground solar can often use flood zones; critical plant cannot.'],
  ['ecology', 'Ecology', true, ''],
  ['tree', 'Tree protection', true, 'Root protection areas.'],
  ['structure', 'Existing structure', true, ''],
  ['other', 'Other', true, ''],
]) {
  EXCLUSION_TYPES[id] = { id, label, hard: rec(`site.exclusionType.${id}.hard`, hard, 'hard (true) / soft (false)', { basis: 'judgement', ref: '§5.2', note }) };
}

// Fuels and carbon factors
export const FUEL = {
  gasTransportAdder: rec('fuel.gasTransportAdder', 4, '€/MWh_th', { low: 2, high: 8, verify: 'National gas transport tariffs', ref: '§5.4' }),
  dieselPrice: rec('fuel.dieselPrice', 110, '€/MWh_th', { low: 85, high: 140, verify: 'National fuel price statistics', ref: '§6' }),
  hvoPrice: rec('fuel.hvoPrice', 170, '€/MWh_th', { low: 130, high: 220, verify: 'Fuel supplier indications', ref: '§6' }),
  hydrogenPrice: rec('fuel.hydrogenPrice', 246, '€/MWh_th', { low: 210, high: 300, verify: 'Hydrogen supply price indications', ref: '§5.4', src: SRC.hydrogen, note: 'Renewable hydrogen delivered price; €8.20/kg ÷ 33.3 kWh/kg. Range €7–10/kg.' }),
  efGas: rec('fuel.efGas', 0.202, 'tCO2e/MWh_th', { low: 0.2, high: 0.205, verify: 'National GHG inventory emission factors', ref: '§9.6' }),
  efDiesel: rec('fuel.efDiesel', 0.267, 'tCO2e/MWh_th', { low: 0.264, high: 0.27, verify: 'National GHG inventory emission factors', ref: '§9.6' }),
  efHvo: rec('fuel.efHvo', 0.03, 'tCO2e/MWh_th', { low: 0.0, high: 0.06, verify: 'HVO supplier sustainability data', ref: '§9.6', note: 'Fossil-equivalent proxy; biogenic CO₂ not counted. Indicative.' }),
  efHydrogen: rec('fuel.efHydrogen', 0, 'tCO2e/MWh_th', { low: 0, high: 0, ref: '§9.6', note: 'Scope 1 only; upstream production emissions not counted.' }),
};

// Hourly PUE (work package 20, owner 2026-11-02, OPEN-QUESTIONS 131-139): the engineer enters the annual and the maximum
// (design-day) PUE, and the four cooling types are gone. The hour-by-hour shape between the two comes from the air-cooled
// curve below (free cooling below a dry-bulb threshold, then mechanical cooling whose COP falls with temperature), scaled
// so that the weather year averages the annual PUE and the design hour is the maximum (engine/profiles.js, pueProfile).
// The records keep their names (cooling.air.*) so earlier notes and the user guide still point at them.
export const COOLING_ID = 'pue';
export const PUE_SHAPE = { id: 'air', name: 'Air-cooled curve (shape of the hourly PUE)', p: {} };
for (const [k, v] of Object.entries({ tempBasis: ['drybulb', ''], fcThreshold: [10, '°C', 8, 14], band: [10, 'K', 6, 12], copRef: [5.0, 'COP at tRef', 4, 6], tRef: [25, '°C', 25, 25], copSlope: [0.12, 'COP per K', 0.08, 0.16], fanFrac: [0.07, 'MW per MW IT', 0.05, 0.09] })) {
  const [value, unit, low, high] = v;
  PUE_SHAPE.p[k] = rec(`cooling.air.${k}`, value, unit, { low, high, verify: 'ASHRAE TC 9.9 thermal guidelines; vendor data; published design studies', ref: '§9.3', dist: typeof value === 'number' ? 'triangular' : 'fixed', note: 'Shape of the hourly PUE only (work package 20): its levels come from the entered annual and maximum PUE.' });
}

// Batch 2 source records (work package 0, 2026-10-23).
const SOURCED_TECH = {
  'tech.solarGround.capexPerKW': SRC.fraunhofer, 'tech.solarGround.fomPerKW': SRC.fraunhofer,
  'tech.solarRoof.capexPerKW': SRC.fraunhofer, 'tech.solarRoof.fomPerKW': SRC.fraunhofer,
  'tech.wind.capexPerKW': SRC.fraunhofer, 'tech.wind.fomPerKW': SRC.fraunhofer,
  'tech.bess.capexPerKWh': SRC.bnef, 'tech.bess.capexPerKW': SRC.bnef,
  'tech.gasRecip.capexPerKW': SRC.dcGas, 'tech.gasRecip.unitMW': SRC.wartsila,
  'tech.gasTurbine.capexPerKW': SRC.eiaTurbine, 'tech.smr.capexPerKW': SRC.eiaSmr, 'tech.smr.unitMW': SRC.eiaSmr,
  'tech.backupDiesel.procM': SRC.gensetLead, 'tech.backupHvo.procM': SRC.gensetLead, 'tech.dieselPrime.procM': SRC.gensetLead,
  'tech.substation.cablePerKm_hv': SRC.acerCable, 'tech.substation.cablePerKm_ehv': SRC.acerCable, 'tech.gasConnection.pipePerKm': SRC.acerPipe,
  'tech.gasRecip.fomPerKW': SRC.dea, 'tech.gasRecip.vomPerMWh': SRC.dea, 'tech.gasRecip.eff': SRC.dea, 'tech.gasRecip.life': SRC.dea, 'tech.gasRecip.buildM': SRC.dea,
};
const SOURCED_NOTES = {
  'tech.wind.fomPerKW': 'Fraunhofer €32/kW a year fixed + €0.007/kWh variable; at about 2,600 full-load hours that is about €50/kW a year, all booked as fixed.',
  'tech.bess.capexPerKWh': '€125/kWh + €135/kW gives €158.75/kWh for a 4-hour system (BNEF Europe 2025 turnkey); the split is a judgement.',
  'tech.bess.capexPerKW': 'See tech.bess.capexPerKWh.',
  'tech.gasRecip.unitMW': 'Data centre gas engine orders now use units of about 10 MW (was 4.5 MW).',
  'tech.substation.cablePerKm_hv': 'Not used in the costs: the cable route from the point of connection to the site is left out, since the costs cover the energy supply only. Kept for reference: ACER 110–150 kV single circuit; double circuit €1.87 m/km is the high end. Small sample (20 cables), flagged.',
  'tech.substation.cablePerKm_ehv': 'Not used in the costs: the cable route from the point of connection to the site is left out, since the costs cover the energy supply only. Kept for reference: ACER 220 kV single circuit. ACER has no 400 kV underground figure; the band covers 220–400 kV and uses the 220 kV median (Claude\'s reading, OPEN-QUESTIONS 237). Was €1.5 m/km for every band.',
  'tech.gasConnection.pipePerKm': 'Not used in the costs: the pipe from the gas main to the site is left out, since the costs cover the energy supply only. Kept for reference: switched from €0.8 m/km (judgement). The ACER figure is for 12–16 inch pipe, larger than a campus spur usually needs, from four samples: flagged.',
  'tech.gasRecip.fomPerKW': 'Owner 2026-11-07 (OPEN-QUESTIONS 231): used as published, in 2015 € (not raised for inflation, so probably below today\'s cost); at 4,000 h a year. Was €15.',
  'tech.gasRecip.vomPerMWh': 'As published, 2015 € (OPEN-QUESTIONS 231). Was €8.',
  'tech.gasRecip.eff': 'Annual average 0.45 (nominal 0.47). Was 0.44.',
  'tech.gasRecip.life': 'Agency: 25 years. Was 20.',
  'tech.gasRecip.buildM': 'Agency: 1 year (0.5–1.5). Was 6 months.',
  'tech.gasTurbine.capexPerKW': 'EIA aeroderivative (4 × 54 MW) US$1,606/kW at 1.1181 $/€ = €1,436, rounded to €1,450 for 30 MW aeroderivative or industrial units (was €750, then €1,100 between the EIA figures until Haiku check H2 judged that a judgement). Low end: EIA H-class simple cycle €748; high end: Lazard 2026 peaking US$1,650 = €1,476 plus margin.',
  'tech.smr.capexPerKW': 'EIA generic 6 × 80 MW SMR, 2023 dollars not escalated; Darlington suggests higher (about CAD17,400/kW for four 300 MWe units).',
  'tech.backupDiesel.procM': '52–70 weeks quoted for 1.25–3.25 MW standby units in 2026; was 12 months.',
  'tech.backupHvo.procM': 'As diesel standby units (same machines); was 12 months.',
  'tech.dieselPrime.procM': 'The same 2.75 MW machines as the standby sets (52–70 weeks in 2026); was 9 months. Aligned after Haiku check H1, when turbines and HVO-diesel prime joined the default bridging set.',
};
for (const [path, src] of Object.entries(SOURCED_TECH)) {
  applySource(REGISTRY[path], src);
  if (SOURCED_NOTES[path]) REGISTRY[path].note = SOURCED_NOTES[path];
}
// The Node test suite's pinned figures were set with the earlier values (tests/test-env.mjs): restore them there.
if (LEGACY_ADDERS) {
  Object.assign(TECH.gasRecip.p, { fomPerKW: 15, vomPerMWh: 8, eff: 0.44, life: 20, buildM: 6 });
  Object.assign(TECH.substation.p, { cablePerKm_mv: 1.5e6, cablePerKm_hv: 1.5e6, cablePerKm_ehv: 1.5e6 });
  TECH.gasConnection.p.pipePerKm = 800000;
}
// Realism rebuild (2026-11-11, OPEN-QUESTIONS 249): procurement lead times of 2026 for plant that runs, from the research
// of that day (docs/research/data-centre-rules-2026-11.md, section 9). The earlier values were set before the 2025–2026
// order boom: gas engines 9 months, turbines 12, CHP 12, fuel cells 6 + 3.
if (!LEGACY_ENGINE) {
  const LEAD = [
    ['tech.gasRecip.procM', 21, 18, 30, SRC.leadEngines, 'Wärtsilä 34SG 18–24 months in the second quarter of 2026 (larger engines 22–30); the middle of the 34SG range. Was 9 months.'],
    ['tech.chp.procM', 21, 18, 30, SRC.leadEngines, 'The same gas engines as the engine plant, with heat recovery. Was 12 months.'],
    ['tech.gasTurbine.procM', 40, 15, 48, SRC.leadTurbines, 'New aeroderivative turbines about 40 months in 2026; refurbished units have been contracted for about 15 months. Was 12 months.'],
    ['tech.fuelCell.procM', 12, 9, 15, SRC.leadFuelCells, '16 to 18 months to power in all: 12 months procurement and 5 months construction here. Was 6 + 3 months.'],
    ['tech.fuelCell.buildM', 5, 3, 8, SRC.leadFuelCells, 'See tech.fuelCell.procM.'],
  ];
  for (const [path, value, low, high, src, note] of LEAD) {
    const [, id, k] = path.split('.');
    TECH[id].p[k] = value;
    Object.assign(REGISTRY[path], { value, low, high, note });
    applySource(REGISTRY[path], src);
  }
}
// Work package 36 (owner 2026-11-13, OPEN-QUESTIONS 266, 268): the equipment figures of the research of November 2026
// (docs/research/generation-equipment-2026-11.md). The central values are the owner's; the low and high values are
// Claude's, from the research. They replace the realism rebuild's lead times where both set one (gas engines 21 months,
// turbines 40, fuel cells 12 + 5): the owner approved these on 2026-11-13, after the rebuild.
{
  const O = 'Owner 2026-11-13 (OPEN-QUESTIONS 268).';
  const EQ = [
    // [path, value, low, high, source, note, new class (always applied)]
    ['tech.gasRecipHs.capexPerKW', 1650, 720, 2015, SRC.eqEngines, `${O} About US$1,836/kW, between RaboResearch's US$1,700–2,000 and EIA's US$2,240; the US$800–1,200 of an earlier source kept as the low end (the sources conflict).`, true],
    ['tech.gasRecipHs.unitMW', 3, 2, 4.5, SRC.eqEngines, `${O} High-speed gensets of 2.3–4.5 MWe at 50 Hz (Jenbacher J620/J624, Cat G3520, mtu 20V4000 GS, MWM TCG 3020).`, true],
    ['tech.gasRecipHs.eff', 0.44, 0.43, 0.47, SRC.eqEngines, `${O} 43–47 % (LHV) at 50 Hz, full load.`, true],
    ['tech.gasRecipHs.procM', 24, 18, 30, SRC.eqEngines, `${O} Planning assumption 18–30 months order to delivery for containerised gensets (derived from the 2026 orders).`, true],
    ['tech.gasRecipHs.buildM', 6, 3, 9, SRC.eqEngines, `${O} Containerised units: installation and commissioning.`, true],
    ['tech.gasRecip.capexPerKW', 1650, 720, 2015, SRC.eqEngines, `${O} As the high-speed engines (no separate figure published). Was €900.`],
    ['tech.gasRecip.unitMW', 12, 9.8, 20, SRC.eqEngines, `${O} Medium-speed engines of 9.8–20 MWe at 50 Hz (Wärtsilä 34SG 9.8, 31SG 11.8, 50SG 18.4; Jenbacher J920 10.6; Bergen B36:45 11.2–12.5; Everllence 51/60G about 20). Was 10 MW.`],
    ['tech.gasRecip.eff', 0.48, 0.45, 0.52, SRC.eqEngines, `${O} 48.7–52 % (LHV) at full load; 48 % allows for part load. Was 45 % (Danish Energy Agency, 1–10 MWe engines).`],
    ['tech.gasRecip.procM', 36, 24, 48, SRC.eqEngines, `${O} Orders of April 2026 deliver equipment in 2028, an order of June 2026 in 2029–30; planning assumption 24–48 months. Was 9 months (21 with the realism rebuild).`],
    ['tech.gasTurbine.capexPerKW', 2050, 1350, 2250, SRC.eqTurbines, `${O} EIA AEO2026 aeroderivative US$2,275/kW = €2,045, rounded; used units US$1.5 m/MW = €1,350 as the low end, new US$2.5 m/MW = €2,250 as the high end. Was €1,450.`],
    ['tech.gasTurbine.unitMW', 35, 17, 62, SRC.eqTurbines, `${O} 17–62 MWe at 50 Hz (GE LM2500XPRESS 34.5–36.3, Solar Titan 350 38, Siemens SGT-800 45–62). Was 30 MW.`],
    ['tech.gasTurbine.eff', 0.38, 0.35, 0.41, SRC.eqTurbines, `${O} 36–41 % (LHV) in simple cycle at full load; 38 % allows for part load.`],
    ['tech.gasTurbine.procM', 18, 12, 40, SRC.eqTurbines, `${O} 12–24 months new, refurbished about 12–15 months; the 40 months of the realism rebuild's source kept as the high end. Was 12 months (40 with the realism rebuild).`],
    ['tech.gasTurbineCc.capexPerKW', 2150, 1800, 2700, SRC.eqCcgt, `${O} Combined cycle US$2,000–2,500/kW = €1,800–2,250; NextEra's CEO US$2,400/kW. Firm plant only.`, true],
    ['tech.gasTurbineCc.unitMW', 150, 88, 593, SRC.eqCcgt, `${O} Heavy-duty units of 88–593 MWe (GE 6F.03 to 9HA.02); 150 MW is a small combined-cycle block.`, true],
    ['tech.gasTurbineCc.eff', 0.57, 0.5, 0.62, SRC.eqCcgt, `${O} Above 64 % for large H-class blocks at full load; 57 % for a smaller block at part load. Taken as combined cycle because firm plant runs most of the year.`, true],
    ['tech.gasTurbineCc.procM', 48, 36, 72, SRC.eqCcgt, `${O} Delivery around 2031 for orders of 2026 (Mitsubishi Power); about three years (GE Vernova); six years on average (Wood Mackenzie).`, true],
    ['tech.gasTurbineCc.buildM', 24, 18, 36, SRC.eqCcgt, `${O} Combined-cycle construction (judgement within the research's range).`, true],
    ['tech.fuelCell.capexPerKW', 2800, 2600, 3600, SRC.eqFuelCells, `${O} AEP contract about US$2,944/kW = €2,646; RaboResearch US$3,000–4,000/kW = €2,700–3,600.`],
    ['tech.fuelCell.unitMW', 0.325, 0.325, 0.44, SRC.eqFuelCells, `${O} Bloom Energy Server 6.5, 325 kW. Was 1 MW.`],
    ['tech.fuelCell.eff', 0.55, 0.53, 0.58, SRC.eqFuelCells, `${O} 65 % new falling to 53 % at the end of module life; a life average of about 53–58 % (LHV).`],
    ['tech.fuelCell.procM', 6, 3, 12, SRC.eqFuelCells, `${O} "50 MW in 90 days, 100 MW in 120 days" once gas and permits are in place: a United States claim; no European deployment named, so it is flagged (OPEN-QUESTIONS 284 keeps the European allowance open). Was 6 months (12 with the realism rebuild).`],
    ['tech.fuelCell.buildM', 3, 2, 6, SRC.eqFuelCells, `${O} See tech.fuelCell.procM. Was 3 months (5 with the realism rebuild).`],
    ['tech.fuelCell.stackLife', 4, 3, 5, SRC.eqFuelCells, `${O} Median module life 4.9 years (2014–15 cohort); stack replacement every 3–5 years. Was 7 years.`],
    ['tech.fuelCell.m2PerMW', 210, 120, 230, SRC.fuelCellLand, 'Owner 2026-12-15 (OPEN-QUESTIONS 318): the land real two-row sites take, with their fence and electrical pads; a single row takes about 120. All the sites are in Connecticut, United States. Was 120 m²/MW (60–200), indicative.'],
    ['tech.dieselPrime.capexPerKW', 900, 720, 1100, SRC.eqDiesel, `${O} About US$1,000/kW = €899 (one United States figure of unclear scope); US$800–1,000 in Tesla's comparison. Was €450.`],
    ['tech.dieselPrime.unitMW', 2.5, 2.2, 2.7, SRC.eqDiesel, `${O} Data centre continuous rating 2.2–2.7 MWe per set at 50 Hz. Was 2.75 MW.`],
    ['tech.dieselPrime.procM', 20, 12, 30, SRC.eqDiesel, `${O} 52–70 weeks from United States dealers, new Cummins orders into the second half of 2028; planning assumption 18–24 months or more. Was 15 months.`],
    ['tech.backupDiesel.capexPerKW', 900, 720, 1100, SRC.eqDiesel, `${O} As HVO-diesel prime. Was €450.`],
    ['tech.backupDiesel.unitMW', 2.5, 2.2, 2.7, SRC.eqDiesel, `${O} Sized on the data centre continuous rating, 2.2–2.7 MWe per set. Was 2.75 MW.`],
    ['tech.backupDiesel.procM', 20, 12, 30, SRC.eqDiesel, `${O} As HVO-diesel prime. Was 15 months.`],
    ['tech.backupHvo.capexPerKW', 910, 730, 1110, SRC.eqDiesel, `${O} As diesel standby sets plus HVO fuel handling (the earlier €10/kW difference kept). Was €460.`],
    ['tech.backupHvo.unitMW', 2.5, 2.2, 2.7, SRC.eqDiesel, `${O} As diesel standby sets. Was 2.75 MW.`],
    ['tech.backupHvo.procM', 20, 12, 30, SRC.eqDiesel, `${O} As diesel standby sets. Was 15 months.`],
    ['tech.rented.rentalPerKWMonth', 42, 12, 50, SRC.eqRental, 'Owner 2026-11-13 (OPEN-QUESTIONS 266): a proxy that probably overstates the hire of modules (availability of a 200 MW emergency plant). Editable in the Equipment section. Was €12 (judgement, no source).'],
    ['tech.rented.unitMW', 1.5, 1, 2, SRC.eqRental, `${O} Aggreko's 1.5 MW gas units. Was 2 MW.`],
    ['tech.rentedHvo.rentalPerKWMonth', 42, 12, 50, SRC.eqRental, 'Owner 2026-11-13 (OPEN-QUESTIONS 266): as rented gas.', true],
    ['tech.rentedHvo.unitMW', 1.0, 0.455, 2, SRC.eqRental, `${O} Aggreko 1 MW Stage V diesel/HVO sets; Cat rental units 455 kW–2 MW.`, true],
    ['tech.bess.capexPerKWh', 120, 100, 180, SRC.eqBess, `${O} With €465/kW: €700k/MW at 2 hours and €945k/MW at 4 hours, against Modo's €700k and €935k for Germany. Was €125/kWh + €135/kW (BNEF Europe turnkey).`],
    ['tech.bess.capexPerKW', 465, 300, 600, SRC.eqBess, `${O} See tech.bess.capexPerKWh. Was €135/kW.`],
    ['tech.bess.procM', 12, 9, 18, SRC.eqBess, `${O} About 18 months to site in all: 12 months procurement and 6 construction. Was 9 months.`],
  ];
  for (const [path, value, low, high, src, note, always] of EQ) {
    if (LEGACY_EQUIPMENT && !always) continue;
    const [, id, k] = path.split('.');
    TECH[id].p[k] = value;
    Object.assign(REGISTRY[path], { value, low, high, note, basis: 'source' });
    applySource(REGISTRY[path], src);
  }
}
// The Site tab's space planning figures the owner decided on 2026-12-19 ("Follow your recommendation in all 37";
// OPEN-QUESTIONS 320 and 322 (b); research in docs/research/site-layout-plant-2026-12*). Turbine land is read by the run's
// land budget and site layout, so turbine options need more land; the battery gap is read by the run's site layout.
{
  const O = 'Owner 2026-12-19 (OPEN-QUESTIONS 320).';
  const SITE = [
    ['tech.gasTurbine.m2PerMW', 200, 120, 240, SRC.turbineLand, `${O} Open-cycle turbines with their fuel tanks and the whole site: Shannonbridge 208, Kilshane 240; a bare plant takes less. Was 120 m²/MW (80–200), indicative.`],
    ['spatial.bess.sepBuildingM', 30, 10, 30, SRC.bessFireChiefs, 'Owner 2026-12-19 (OPEN-QUESTIONS 322 (b)): 30 m to occupied buildings everywhere for now, the UK fire chiefs\' figure before mitigation; each country\'s own rule later (the Dutch PGS 37-1 allows 5 to 10 m with fire resistance). The relaxed minimum (3 m, with a flag) is unchanged. Was 10 m (5–15).'],
  ];
  for (const [path, value, low, high, src, note] of SITE) {
    const [kind, id, k] = path.split('.');
    (kind === 'tech' ? TECH : SPATIAL)[id].p[k] = value;
    Object.assign(REGISTRY[path], { value, low, high, note, basis: 'source' });
    applySource(REGISTRY[path], src);
  }
}
// NOx without clean-up by class (work package 36, OPEN-QUESTIONS 264): judgement from the research's conversions.
for (const id of Object.keys(TECH)) {
  const r = REGISTRY[`tech.${id}.noxMg`];
  if (!r) continue;
  Object.assign(r, { basis: 'judgement', note: TECH[id].noxKind === 'turbine' ? 'A 15 ppm dry low-NOx turbine emits about 31 mg/Nm³ (research of November 2026); 9–25 ppm gives the range.'
    : TECH[id].noxKind === 'liquidEngine' ? 'About 2,000 mg/Nm³ at 5 % O₂ for an emissions-optimised diesel or HVO set (Environment Agency BAT guidance), ≈ 750 at 15 % O₂ (× 0.375).'
      : 'The common "500 mg" tune at 5 % O₂ (Jenbacher Type 6 datasheet) ≈ 188 mg/Nm³ at 15 % O₂ (× 0.375); the "250 mg" tune gives about 94, at 1 point less efficiency.' });
}
// NOx limits and the hours below which they do not apply (work package 36, OPEN-QUESTIONS 264): the "needs SCR" flag only.
export const NOX = {
  exemptHours: rec('nox.exemptHours', 500, 'h/yr (three-year rolling average)', { dist: 'fixed', ref: '§15', src: SRC.mcpd500, note: 'Owner 2026-11-13 (OPEN-QUESTIONS 264): above this, plant carries the "needs SCR" flag where its NOx would exceed the limit. Member states may exempt plant that runs no more (MCPD Article 6).' }),
  exemptHoursDE: rec('nox.exemptHoursDE', 300, 'h/yr, Germany', { dist: 'fixed', ref: '§15', src: SRC.bimschv, note: 'Owner 2026-11-13 (OPEN-QUESTIONS 264): Germany waives the engine NOx limit only below 300 h a year or for emergency-only operation.' }),
  gasEngineMcp: rec('nox.limit.gasEngineMcp', 95, 'mg/Nm³ at 15 % O₂, new gas engines of 1–50 MWth (MCPD)', { dist: 'fixed', ref: '§15', src: SRC.eqNox, note: 'MCPD, new plant.' }),
  // Work package 50 (decision 21).
  gasEngineDE: rec('nox.limit.gasEngineDE', 37, 'mg/Nm³ at 15 % O₂, gas engines in Germany', { dist: 'fixed', ref: '§15', src: SRC.bimschvLimit, note: '0.1 g/m³ at 5 % O₂ is about 37 mg at 15 % O₂: × (20.9 − 15) ÷ (20.9 − 5). The 5 % reference is general knowledge; it was not on the page read.' }),
  smallUnitMWth: rec('nox.smallUnitMWth', 15, 'MW of heat per unit below which a unit is not part of a large combustion plant', { dist: 'fixed', ref: '§15', src: SRC.bimschvUnits, note: 'Read in German law, which follows Article 29(3) of Directive 2010/75/EU (general knowledge, not read again), so the tool uses it in every country.' }),
  scrEnginePerKW: rec('nox.scr.enginePerKW', 60, '€/kW of gas or liquid-fuel engine, NOx clean-up (SCR)', { low: 30, high: 150, basis: 'judgement', ref: '§9.5', note: 'Judgement: no published price for engine plant was found. Catalyst, housing, urea tank and dosing for each set, about 8 % of the price of the engine.' }),
  scrTurbinePerKW: rec('nox.scr.turbinePerKW', 150, '€/kW of gas turbine, NOx clean-up (SCR)', { low: 70, high: 320, basis: 'judgement', ref: '§9.5', note: 'Judgement between two worked examples of the US EPA (combustion turbine NOx control technology methodology, April 2024, 2021 dollars): 16 million USD on a 50 MW simple-cycle turbine with a new stack, about 320 USD/kW, and 6.2 million USD on a 90 MW combined cycle, about 70 USD/kW. https://www.epa.gov/system/files/documents/2024-04/attachment-5-10-combustion-turbine-nox-control-technology-methodology.pdf (accessed 2026-12-23).' }),
  scrPerMWh: rec('nox.scr.perMWh', 1.5, '€/MWh, urea and catalyst for the NOx clean-up', { low: 1, high: 3, basis: 'judgement', ref: '§9.5', note: 'Judgement: about 1 kg of NOx removed per MWh takes about 1.7 kg of urea solution (about €0.7), and the catalyst is renewed every few years.' }),
  scrHiredPerMWh: rec('nox.scr.hiredPerMWh', 4, '€/MWh, hire of the NOx clean-up on rented sets, urea included', { low: 2, high: 8, basis: 'judgement', ref: '§9.5', note: 'Judgement: €60/kW spread over about three years of running, plus urea and catalyst.' }),
  gasEngineIed: rec('nox.limit.gasEngineIed', 75, 'mg/Nm³ at 15 % O₂, gas engines of 50 MWth or more (IED Annex V)', { dist: 'fixed', ref: '§15', src: SRC.eqNox, note: 'IED Annex V.' }),
  liquidEngine: rec('nox.limit.liquidEngine', 190, 'mg/Nm³ at 15 % O₂, new diesel or gas-oil engines (MCPD)', { dist: 'fixed', ref: '§15', src: SRC.eqNox, note: 'MCPD, new plant. Used for every size: the research gives no figure for engines of 50 MWth or more (judgement).' }),
  turbineMcp: rec('nox.limit.turbineMcp', 50, 'mg/Nm³ at 15 % O₂, gas turbines of 1–50 MWth', { dist: 'fixed', ref: '§15', basis: 'judgement', note: 'MCPD value for new gas turbines on natural gas (from the directive; not in the research).' }),
  turbineLcp: rec('nox.limit.turbineLcp', 30, 'mg/Nm³ at 15 % O₂, yearly average, gas turbines above 50 MWth', { dist: 'fixed', ref: '§15', src: SRC.eqNox, note: 'Top of the 10–30 BAT range for new combined-cycle plant above 50 MWth (LCP BAT conclusions, Environment Agency Keadby assessment); a 15 ppm dry low-NOx turbine (about 31) misses it. The IED Annex V limit is 50.' }),
};

// Research of December 2026 (owner, 2026-12-22: European plant costs, adopt the new research prices). Prices and costs
// only: lead times, lives and other figures of that research are not applied. After the earlier blocks, so it wins.
const setPrice = (path, e, value = e.value) => {
  Object.assign(REGISTRY[path], { value, low: e.low ?? REGISTRY[path].low, high: e.high ?? REGISTRY[path].high, note: e.note, basis: 'source' });
  applySource(REGISTRY[path], { source: e.source, year: e.year, url: e.url, accessed: e.accessed });
};
if (!LEGACY_PRICES) {
  for (const [path, e] of Object.entries(PRICE_ITEMS)) {
    const [kind, a, b, c] = path.split('.');
    if (kind === 'tech') TECH[a].p[b] = e.value;
    else if (kind === 'existing') EXISTING_TYPES[b][c] = e.value;
    else if (kind === 'fuel') FUEL[a] = e.value;
    else continue; // PPA prices are set where they are defined
    setPrice(path, e);
  }
  EXISTING_TYPES.engines.vomPerMWh = TECH.gasRecip.p.vomPerMWh;
  for (const [cc, e] of Object.entries(PRICE_ADDERS)) {
    COUNTRIES[cc].adder = e.value;
    if (GRID_CHARGE_DATA[cc]) Object.assign(GRID_CHARGE_DATA[cc], { adder: e.value, adderHow: e.source, adderReduced: null });
    setPrice(`country.adder.${cc}`, e);
  }
  for (const [cc, e] of Object.entries(PRICE_PER_MW)) if (GRID_CHARGE_DATA[cc]) GRID_CHARGE_DATA[cc].perMW = e.value;
  for (const [cc, e] of Object.entries(PRICE_WHOLESALE)) COUNTRIES[cc].price = e.value;
}

// Delivery by the number of units (owner, 2026-12-28: "make delivery times directly proportional to the number of
// equipment"; OPEN-QUESTIONS 410). The class delivery time covers the first units of an order; every unit after them adds
// the same time, with no upper limit. Two figures for each class, both judgements and both editable on the Equipment page.
// Gas engines, turbines and gensets: most of the delivery time is the wait for a place in the factory's order book, which
// does not grow with the order, so further units come at about 100 MW a month (the pace the engines already had, work
// package 50, decision 11), and the large medium-speed engines at about 70. Fuel cells: no such queue is claimed, so the whole delivery time is in proportion: 6 months for
// the first 100 MW, 6 more for each further 100 MW.
export const DELIVERY_PACE = {
  gasRecip: [8, 6, 4, 9], gasRecipHs: [33, 33, 14, 55], chp: [22, 22], gasTurbine: [3, 3], gasTurbineCc: [1, 1], fuelCell: [308, 51, 25, 154],
  dieselPrime: [40, 40], hydrogen: [100, 17], backupHvo: [40, 40], backupDiesel: [40, 40], backupGas: [50, 50],
};
for (const [id, [first, pace, lo, hi]] of Object.entries(DELIVERY_PACE)) {
  const why = id === 'fuelCell' ? 'The class delivery time (6 months) rests on a maker\'s claim for 50 to 100 MW in the United States. Further units are in direct proportion to it: 100 MW every 6 months. The maker itself claims about three times this pace; no European project shows either.'
    : id === 'hydrogen' ? 'At the pace of the fuel cells, by MW.'
    : id === 'gasRecip' ? 'About 70 MW a month (range 45 to 105): two orders of one Wärtsilä engine in 2026, 429 and 790 MW, are planned about eight months apart (docs/research/energy-strategy-decision-logic-2026-12.md, section 7). Makers\' plans, not records of delivery.'
    : id === 'gasRecipHs' ? 'About 100 MW a month, the pace the engines had before. One published order of 2,000 MW in the United States is planned over 12 months, about 167 MW a month: the high end (docs/research/energy-strategy-decision-logic-2026-12.md, section 7).'
    : 'Most of the delivery time is the wait for a place in the order book, which does not grow with the order. Further units: about 100 MW a month, the pace the engines and standby sets had before.';
  TECH[id].p.stdUnits = rec(`tech.${id}.stdUnits`, first, 'units', { low: Math.max(1, Math.round(first / 2)), high: first * 2, basis: 'judgement', ref: '§9.8', dist: 'triangular', note: `Judgement, 2026-12-28, no source: the units that arrive within the class delivery time, about 100 MW of them.` });
  TECH[id].p.unitsPerMonth = rec(`tech.${id}.unitsPerMonth`, pace, 'units a month (0 = no extra time)', { low: lo ?? Math.max(1, Math.round(pace / 3)), high: hi ?? pace * 3, basis: 'judgement', ref: '§9.8', dist: 'triangular', note: `Judgement, 2026-12-28, no source. ${why}` });
}
// The rule of 2026-12-28 (owner, by multiple choice: "Strictly proportional", then "100 MW, with a minimum wait"): the class
// delivery time stands for an order of DELIVERY.refMW; an order of twice the MW takes twice as long, one of half the MW half
// as long, but never less than DELIVERY.minM months. settings.deliveryRule = 'queue' brings back the rule above (the first
// 100 MW or so in the class time, then a steady pace), so that the two can be compared on any study.
export const DELIVERY = { refMW: 100, minM: 12 };
const STANDBY_SETS = new Set(['backupHvo', 'backupDiesel', 'backupGas']);
export const deliveryRuleOf = (inputs) => (inputs && inputs.settings && inputs.settings.deliveryRule === 'queue' ? 'queue' : 'proportional');
// The months an order of `units` takes beyond the class delivery time, until its last unit is there; below zero for an
// order that takes less than the class time.
export function deliveryExtraM(inputs, tech, units) {
  const p = TECH[tech] && TECH[tech].p;
  if (!realismOn(inputs) || !p || !(p.unitsPerMonth > 0) || !(units > 0) || !(p.procM > 0)) return 0;
  if (deliveryRuleOf(inputs) === 'proportional' && !(STANDBY_SETS.has(tech) && inputs.settings.deliveryStandby !== 'proportional')) {
    const s = inputs.settings, ref = Number(s.deliveryRefMW) > 0 ? Number(s.deliveryRefMW) : DELIVERY.refMW, min = Number(s.deliveryMinM) >= 0 && s.deliveryMinM != null ? Number(s.deliveryMinM) : DELIVERY.minM;
    return Math.max(min, Math.ceil((p.procM * units * p.unitMW) / ref - 1e-9)) - p.procM;
  }
  return units > p.stdUnits ? Math.ceil((units - p.stdUnits) / p.unitsPerMonth - 1e-9) : 0;
}

// "Equipment available at once" (owner, 2026-12-28; OPEN-QUESTIONS 411): a what-if, off by default. For the kinds of
// equipment ticked in Settings the delivery time is zero, whatever the size of the order; building and consents stay.
export const INSTANT_KINDS = [
  ['engines', 'Gas engines and CHP', ['gasRecip', 'gasRecipHs', 'chp']],
  ['turbines', 'Gas turbines', ['gasTurbine', 'gasTurbineCc']],
  ['fuelCells', 'Fuel cells', ['fuelCell']],
  ['liquid', 'HVO-diesel engines (prime power)', ['dieselPrime']],
  ['hydrogen', 'Hydrogen plant', ['hydrogen']],
  ['hired', 'Hired sets', ['rented', 'rentedHvo']],
  ['standby', 'Standby sets', ['backupHvo', 'backupDiesel', 'backupGas']],
  ['batteries', 'Batteries', ['bess']],
  ['transformers', 'High-voltage transformers', []],
];
export const instantKinds = (inputs) => {
  const on = inputs && inputs.settings && inputs.settings.instantEquipment;
  return Array.isArray(on) ? INSTANT_KINDS.filter(([id]) => on.includes(id)) : [];
};
export const instantTech = (inputs) => new Set(instantKinds(inputs).flatMap((x) => x[2]));
// The words for a run made with it; '' without it.
export function instantText(inputs) {
  const on = instantKinds(inputs);
  if (!on.length) return '';
  const names = on.length === INSTANT_KINDS.length ? 'all equipment' : on.map((x) => x[1].replace(/^(?!CHP|HVO)./, (c) => c.toLowerCase())).join(', ');
  return `This run takes ${names} as available at once: no delivery time, whatever the size of the order. Building time and consents still count. Its dates are not a programme.`;
}

// The equipment classes the engineer can edit (work package 36, OPEN-QUESTIONS 267): every figure of each class, in the
// Equipment section of the inputs (inputs.equipment = { class: { figure: value } }), folded shut by default. The engine
// starts each run from these defaults and puts the engineer's figures on top (applyEquipment, called by buildContext);
// a changed figure is flagged on every option that uses it (evaluate.js).
export const EQUIPMENT_CLASSES = ['gasRecipHs', 'gasRecip', 'gasTurbine', 'gasTurbineCc', 'chp', 'fuelCell', 'dieselPrime', 'rented', 'rentedHvo', 'backupHvo', 'backupDiesel', 'backupGas', 'bess', 'smr', 'hydrogen'];
export const EQUIPMENT_BASE = Object.fromEntries(EQUIPMENT_CLASSES.map((id) => [id, Object.freeze({ ...TECH[id].p })]));
const finiteNum = (x) => x !== null && x !== undefined && x !== '' && typeof x !== 'boolean' && Number.isFinite(Number(x));
// The engineer's figures that differ from the defaults: [{ id, k, value, def }].
export function equipmentEdits(inputs) {
  const eq = inputs && inputs.equipment && typeof inputs.equipment === 'object' ? inputs.equipment : {};
  const out = [];
  for (const id of EQUIPMENT_CLASSES) {
    const e = eq[id];
    if (!e || typeof e !== 'object') continue;
    for (const [k, x] of Object.entries(e)) if (k in EQUIPMENT_BASE[id] && finiteNum(x) && Number(x) !== EQUIPMENT_BASE[id][k]) out.push({ id, k, value: Number(x), def: EQUIPMENT_BASE[id][k] });
  }
  return out;
}
// Sets every equipment class's figures for a run: the default, or the engineer's figure where one is entered.
export function applyEquipment(inputs) {
  for (const id of EQUIPMENT_CLASSES) Object.assign(TECH[id].p, EQUIPMENT_BASE[id]);
  for (const e of equipmentEdits(inputs)) TECH[e.id].p[e.k] = e.value;
  // The what-if "available at once" goes over both.
  for (const id of instantTech(inputs)) { TECH[id].p.procM = 0; if (TECH[id].p.unitsPerMonth !== undefined) TECH[id].p.unitsPerMonth = 0; }
}
// Gas engine minimum stable load (owner 2026-11-07, OPEN-QUESTIONS 230): kept at 30 % as judgement.
Object.assign(REGISTRY['tech.gasRecip.msl'], { basis: 'judgement', note: 'Owner 2026-11-07 (OPEN-QUESTIONS 230): 30 % kept as judgement, the lower end of the Danish Energy Agency\'s 30–50 % range; its central value 50 % shown for comparison.' });
Object.assign(REGISTRY['tech.substation.cablePerKm_mv'], { basis: 'judgement', note: 'Not used in the costs: the cable route from the point of connection to the site is left out, since the costs cover the energy supply only. Kept for reference: ACER has no figure below 110 kV, so €1.5 m/km stays as judgement.' });
Object.assign(REGISTRY['tech.substation.cablePerKm'], { basis: 'judgement', note: 'Used only for the cable from a nearby plant taken over to the campus. The cable route from the point of connection to the site is not costed.' });
rec('country.gridCarbon', 'by country', 'gCO2e/kWh, life-cycle, 2025', { dist: 'fixed', ref: '§5.4, §18', src: SRC.carbonEmber, note: 'Ember 2025 for all 31 countries (one basis: life-cycle intensity of generation). The GHG Protocol location-based method often uses direct-combustion factors, which are lower; the basis is a judgement recorded in OPEN-QUESTIONS 66.' });
rec('country.wholesalePrice', 'by country', '€/MWh, mean day-ahead 2025', { dist: 'fixed', ref: '§5.4, §18', src: SRC.priceEM, note: 'Batch 2 updated France 85 → 62, Finland 55 → 41, Norway 50 → 44, Portugal 75 → 66; Czechia 95 → 96 and Slovenia 105 → 106 after Haiku check H2 (to match the cited 2025 figures; Austria 100 against 100.4 kept). Cyprus, Malta, Switzerland and Iceland keep unresearched values (no published day-ahead figure found).' });

export const PPA = {
  strike: {
    solar: rec('ppa.strike.solar', 57, '€/MWh', { low: 45, high: 70, verify: 'PPA market indices (e.g. LevelTen, Pexapark)', ref: '§9.5', src: SRC.levelten }),
    wind: rec('ppa.strike.wind', 86, '€/MWh', { low: 70, high: 100, verify: 'PPA market indices', ref: '§9.5', src: SRC.levelten }),
    hybrid: rec('ppa.strike.hybrid', 62, '€/MWh', { low: 50, high: 75, verify: 'PPA market indices', ref: '§9.5' }),
    baseload: rec('ppa.strike.baseload', 80, '€/MWh', { low: 65, high: 95, verify: 'PPA market indices', ref: '§9.5' }),
    cfe247: rec('ppa.strike.cfe247', 95, '€/MWh', { low: 80, high: 120, verify: 'PPA market indices', ref: '§9.5' }),
  },
  shapingAdder: rec('ppa.shapingAdder', 5, '€/MWh', { low: 2, high: 10, verify: 'PPA market indices', ref: '§9.5' }),
};

// ---------------------------------------------------------------------------
// Inputs (BRIEF §5). R = required (example values only), D = default, A = derived.
// ---------------------------------------------------------------------------
if (!LEGACY_PRICES) for (const k of ['wind', 'hybrid']) {
  const e = PRICE_ITEMS[`ppa.strike.${k}`];
  PPA.strike[k] = e.value;
  setPrice(`ppa.strike.${k}`, { ...e, low: e.low ?? REGISTRY[`ppa.strike.${k}`].low, high: e.high ?? REGISTRY[`ppa.strike.${k}`].high });
}

// The price of a PPA before the shaping cost (work package 50, decision 9): the engineer's figure, or the country's, or the
// European index where the country has none. Returns { value, low, high, basis, source }.
export function ppaStrike(inputs, country, type) {
  const x = inputs && inputs.utilities ? inputs.utilities.ppaPrice : null;
  if (x !== null && x !== undefined && x !== '' && Number.isFinite(Number(x))) return { value: Number(x), basis: 'entered', source: 'entered by the engineer' };
  const c = !LEGACY_PRICES && PPA_BY_COUNTRY[country] && PPA_BY_COUNTRY[country][type];
  if (c) return { value: c[0], low: c[1], high: PPA.strike[type], basis: 'country', ...PPA_BY_COUNTRY_SOURCE };
  const r = REGISTRY[`ppa.strike.${type}`] || {};
  return { value: PPA.strike[type], low: r.low, high: r.high, basis: 'europe', source: r.source, year: r.year, url: r.url, accessed: r.accessed, note: 'No figure for this country: the European index.' };
}
// The average power price of the years the published PPA prices are for (2027 to 2036), from the same report (owner,
// 2026-12-28, OPEN-QUESTIONS 418; known issue 100). null where the report has no figure for the country.
export function ppaYearsPrice(country) {
  const c = !LEGACY_PRICES && PPA_BY_COUNTRY[country];
  return c ? { value: c.baseload[0], years: '2027 to 2036', source: PPA_BY_COUNTRY_SOURCE.source, url: PPA_BY_COUNTRY_SOURCE.url } : null;
}
// The share of the hours in which gas-fired plant sets the power price (the power price link, decision 10). Judgement.
export const POWER_LINK_SHARE = { GB: 0.7, IE: 0.7, IT: 0.7, NL: 0.5, DE: 0.45, BE: 0.4, ES: 0.3, PT: 0.3, FR: 0.2, other: 0.4 };
rec('economics.powerPriceLinkShares', POWER_LINK_SHARE, 'share of a gas-fired plant\'s running cost that reaches the grid price, by country', { basis: 'judgement', ref: '§5.6', dist: 'fixed', note: 'Judgement, 2026-12-23, no source: high where gas sets the price in most hours (Great Britain, Ireland, Italy), low where nuclear or solar does (France, Spain, Portugal). Used only when the power price link is on.' });

// The workloads the load shape knows (the Load page's list).
export const WORKLOADS = Object.freeze(['cloud', 'ai-training', 'ai-inference', 'enterprise']);
export const PRESETS = {
  Balanced: { cost: 35, carbon: 25, ttp: 25, deliverability: 15 },
  'Lowest cost': { cost: 70, carbon: 10, ttp: 10, deliverability: 10 },
  'Lowest carbon': { cost: 20, carbon: 60, ttp: 10, deliverability: 10 },
  'Speed to market': { cost: 20, carbon: 10, ttp: 60, deliverability: 10 },
  'Lowest risk': { cost: 25, carbon: 15, ttp: 20, deliverability: 40 },
};
REGISTRY['weights.presets'] = {
  path: 'weights.presets', value: PRESETS, unit: 'raw 0–100', low: null, high: null, distribution: 'fixed', basis: 'judgement',
  source: '', year: '', url: '', accessed: '', confidence: 'C', verified: false, sourceToVerify: '', note: 'First-cut judgement, no source.',
  briefRef: '§5.7', label: LABEL, derived: false,
};

// Pareto trade-off view settings (§12.2) and table display settings. View settings only: they never
// change any score or rank, and are not part of the inputs (so they never trigger a re-run). Labelled
// under the §23 rule. The code reads each value from here at the point of use (registryValue, and
// engine/view-defaults.js), so the record and the behaviour cannot drift apart; test 8f checks it.
function viewRec(path, value, unit, basis, note, briefRef = '§12.2') {
  REGISTRY[path] = {
    path, value, unit, low: null, high: null, distribution: 'fixed', basis,
    source: '', year: '', url: '', accessed: '', confidence: 'C', verified: false, sourceToVerify: '', note,
    briefRef, label: LABEL, derived: false,
  };
}
viewRec('view.pareto.xAxis', 'follow-scoring', '"follow-scoring" | "lcoe" | "npv" | "location" | "market" | "cfe" | "ttp" | "deliverability"', 'judgement', 'Default horizontal axis of the trade-off chart. "follow-scoring" = the Carbon axis metric (settings.carbonMetric, default location-based). Walkthrough 2026-10-21 (work package 6): cost vertical against carbon horizontal.');
viewRec('view.pareto.yAxis', 'follow-scoring', '"follow-scoring" | "lcoe" | "npv" | "location" | "market" | "cfe" | "ttp" | "deliverability"', 'judgement', 'Default vertical axis of the trade-off chart. "follow-scoring" = the Cost axis metric (settings.costMetric, default LCOE).');
viewRec('view.pareto.encoding', 'resilience', '"resilience" | "ttp-capex"', 'judgement', 'Bubble size and colour. Walkthrough 2026-10-21 (work package 6): resilience status sets size and colour; "ttp-capex" is the encoding built before (colour time-to-power, size capex).');
viewRec('view.pareto.ttpClasses', 5, 'quantile classes', 'run setting', 'Number of colour classes for time-to-power, quantiles over the scoring set.');
viewRec('view.pareto.canvasAbove', 500, 'points', 'run setting', 'Points are drawn on Canvas above this count (§4), SVG at or below it.');
viewRec('view.pareto.display', 'chart', '"chart" | "table"', 'judgement', 'Chart shown first; the table alternative is one click away and holds the same rows.');
viewRec('view.showPartial', false, 'toggle', 'judgement', 'Tick box "Also show options that do not power the whole campus". Owner, 2026-12-23: the top options must deliver all the power; the rest sit behind a tick box, off by default. A view setting: no score or rank changes with it.', '§11');
viewRec('view.table.pageSize', 50, 'rows per page', 'run setting', 'Rows per page in the ranked table and the trade-off table; every page is reachable with the pager.');

// The fixed scales of the realism ranking (work package 50, decision 3; scoring.js fixedRanges).
rec('scoring.costTop', 1.5, '× the best cost of the leading group, where the cost score reaches 0', { low: 1.25, high: 2, basis: 'judgement', ref: '§11', dist: 'fixed', note: 'Technical director, 2026-12-23. Before, the cost scale ran to the worst option of the leading group (EUR 94 to 335 per MWh at Sines), so one absurd option set what a euro was worth.' });
rec('scoring.carbonTop', 500, 'g CO2e per kWh, where the carbon score reaches 0', { low: 300, high: 700, basis: 'judgement', ref: '§11', dist: 'fixed', note: 'Judgement, 2026-12-23. 500 g/kWh is about what a campus that runs on its own gas plant emits: gas at 202 g/kWh of heat gives 460 g/kWh from an engine of 44 % and 530 from a turbine of 38 %. With the default weights and a best cost of EUR 110 per MWh it values a tonne at about EUR 80, close to the EU carbon price of EUR 88. The scale is the same in every country and every run, so the same carbon always earns the same points.' });

// Tornado sensitivity (§13.3, port slice): driver ranges that have no input record of their own (the gas and carbon
// prices are "by country" and the IT load is a required input), and the number of drivers shown. The other drivers
// read their input's record (grid.dateUncertainty, grid.priceMultiplier, grid.carbonMultiplier, economics.wacc).
rec('sensitivity.gasPriceFactor', 1, '× current gas commodity price (country default or entered value)', { low: 0.7, high: 1.3, basis: 'judgement', ref: '§13.3', note: 'Tornado driver range: low and high gas commodity price as factors on the current value. No source.' });
rec('sensitivity.carbonPriceFactor', 1, '× current carbon price (country default or entered value)', { low: 0.5, high: 1.5, basis: 'judgement', ref: '§13.3', note: 'Tornado driver range: low and high EU/UK ETS carbon price as factors on the current value. No source.' });
rec('sensitivity.itLoadFactor', 1, '× IT load of every phase', { low: 0.8, high: 1.2, basis: 'judgement', ref: '§13.3', note: 'Tornado driver range: low and high IT load as factors on the entered phases. No source.' });
rec('sensitivity.flexTriggerFactor', 1, '× flexibility trigger level', { low: 0.8, high: 1.2, basis: 'judgement', ref: '§13.3', note: 'Tornado driver range (work package 9). No source.' });
rec('sensitivity.defaultMeasure', 'lcoe', 'lcoe / npv / carbon / score', { basis: 'judgement', ref: '§13.3', dist: 'fixed', note: 'Walkthrough 2026-10-21: the tornado measures LCOE by default.' });
rec('sensitivity.topDrivers', 12, 'drivers shown', { basis: 'run setting', ref: '§13.3', dist: 'fixed', note: 'Largest-swing drivers shown in the tornado (§13.3: top 12 drivers, editable 1–30). Work package 9 offers 16 drivers with tick boxes; the code clamps this setting to 1–30.' });
// Uncertainty, Monte Carlo (§13.1–13.2; work package 18, OPEN-QUESTIONS 98–104, 2026-10-25).
rec('uncertainty.samples', 300, 'samples', { basis: 'run setting', ref: '§13.2', dist: 'fixed', note: 'Latin hypercube samples (§13.2 default 300). The code clamps it to 20–2,000.' });
rec('uncertainty.options', 20, 'options (from #1 down)', { basis: 'run setting', ref: '§13.2', dist: 'fixed', note: 'The leading options re-run in every sample (§13.2: the top 20 by weighted score). The code clamps it to 2–50.' });
rec('uncertainty.robustBand', 0.01, 'share of the best score', { basis: 'judgement', ref: '§13.2', dist: 'fixed', note: 'Robust pick: the option most often within this share of the best weighted score in its sample. §13.2 proposed 5 %; 1 % since work package 18 (OPEN-QUESTIONS 102): in T1 every one of the top 20 options was within 5 % of the best in at least 93 % of samples, so 5 % separated nothing. Judgement, editable.' });
rec('uncertainty.seed', 20261025, 'seed', { basis: 'run setting', ref: '§4', dist: 'fixed', note: 'Seed of the Latin hypercube, so the same run gives the same samples (§4 determinism).' });
rec('uncertainty.screening', true, 'toggle', { basis: 'run setting', ref: '§9.1, §13.2', dist: 'fixed', note: 'Re-run the options with the representative-day dispatch (§9.1 screening tier) in each sample, as §13.2 says; off = the full year (slower).' });
rec('uncertainty.correlationPrices', 0.6, 'correlation coefficient', { basis: 'judgement', ref: '§13.1', dist: 'fixed', note: 'Grid and gas price move together (§13.1: ρ = 0.6). No source; to review.' });
rec('uncertainty.correlationCapex', 0.8, 'correlation coefficient', { basis: 'judgement', ref: '§13.1', dist: 'fixed', note: 'Capex factors move together (§13.1: ρ = 0.8 within a technology family; here the all-lines, battery and grid connection factors). No source; to review.' });
// Breakeven table (§13.3; work package 17, OPEN-QUESTIONS 93–97, 2026-10-24).
rec('sensitivity.breakevenCompetitors', 5, 'competitors of the leader', { basis: 'run setting', ref: '§13.3', dist: 'fixed', note: 'Breakeven table: the leader against this many competitors (§13.3 default scope 5 × 8). The code clamps it to 1–10.' });
rec('sensitivity.breakevenDrivers', 8, 'drivers', { basis: 'run setting', ref: '§13.3', dist: 'fixed', note: 'Breakeven table: the drivers with the largest weighted-score swing in the leader\'s tornado (§13.3 default scope 5 × 8). The code clamps it to 1–16.' });
rec('sensitivity.breakevenTolerance', 0.02, 'share of the driver range', { basis: 'judgement', ref: '§13.3', dist: 'fixed', note: 'Breakeven search: bisection stops when the flip is bracketed within this share of the driver\'s range (whole-number drivers: within 1). No source.' });

// Required inputs (walkthrough 2026-10-21, knowledge levels): only the location and the site area. The app
// pre-fills the T1 reference example so it can run on load; these are marked "example value — replace" in the UI.
// The IT load and the three grid values have defaults since work package 2 (blank = "Not known").
export const REQUIRED_EXAMPLE = {
  'project.lat': 52.29, 'project.lon': -1.53,
  'site.areaHa': 15,
};
// The T1 values that were required before work package 2 (referenceT1 sets them).
const T1_EXAMPLE = { itMW: 100, gridNowMW: 20, gridFullMW: 120, gridFullMonthsFromStart: 30 };

// Size of the order → price (work package 50, decision 11): straight lines between the points of economics.orderSizes,
// flat outside them. { price: × unit price }. The delivery goes by the number of units since 2026-12-28 (deliveryExtraM).
export const ORDER_SIZES = [[100, 1], [300, 0.97], [800, 0.94]];
export function orderSize(inputs, mw) {
  const pts = (realismOn(inputs) && inputs.economics && Array.isArray(inputs.economics.orderSizes) ? inputs.economics.orderSizes : [])
    .filter((x) => Array.isArray(x) && x.every((y) => Number.isFinite(Number(y)))).map((x) => x.map(Number)).sort((a, b) => a[0] - b[0]);
  if (!pts.length || !(mw > 0)) return { price: 1 };
  let a = pts[0], b = pts[0];
  if (mw >= pts[pts.length - 1][0]) a = b = pts[pts.length - 1];
  else for (let i = 1; i < pts.length; i++) if (mw < pts[i][0]) { a = mw <= pts[0][0] ? pts[0] : pts[i - 1]; b = mw <= pts[0][0] ? pts[0] : pts[i]; break; }
  const f = b[0] > a[0] ? (mw - a[0]) / (b[0] - a[0]) : 0;
  return { price: a[1] + f * (b[1] - a[1]) };
}
const ORDERED = new Set(['gasRecip', 'gasRecipHs', 'dieselPrime', 'backupHvo', 'backupDiesel', 'backupGas']);
export const orderSized = (tech) => ORDERED.has(tech);

export function buildDefaultInputs(opts = {}) {
  const start = opts.analysisStart || defaultAnalysisStart(opts.today);
  const inputs = {
    project: {
      name: rec('project.name', 'Untitled project', '', { basis: 'judgement', ref: '§5.1' }),
      lat: REQUIRED_EXAMPLE['project.lat'],
      lon: REQUIRED_EXAMPLE['project.lon'],
      country: rec('project.country', null, '', { basis: 'judgement', derived: true, note: 'null = derived from location (nearest built-in country centroid); overridable.', ref: '§5.1' }),
      // Display currency (work package 1): results shown in this currency at the fixed release rate (project.fx); the
      // engine and the inputs work in euro. 'by country' = the country's currency.
      currency: rec('project.currency', 'by country', 'by country / EUR / GBP / CHF / NOK / SEK / DKK / ISK', { basis: 'judgement', derived: true, ref: '§5.1', note: 'Display only; converted at the ECB reference rates of the release (project.fx). Inputs stay in euro.' }),
      // The record holds the default itself, today + 3 months, whatever start this call was given (known issue 34: it held the
      // last start passed in, so whether a start counted as "assumed" depended on which inputs were built last).
      analysisStart: (rec('project.analysisStart', defaultAnalysisStart(opts.today), 'YYYY-MM', { basis: 'judgement', note: 'Today + 3 months. No source; replace with the client programme start.', ref: '§5.1' }), start),
      seed: rec('project.seed', 20261015, 'integer', { basis: 'run setting', ref: '§4' }),
    },
    site: {
      areaHa: REQUIRED_EXAMPLE['site.areaHa'],
      aspect: rec('site.aspect', 1.5, 'ratio', { low: 1, high: 3, basis: 'judgement', note: 'No source.', ref: '§5.2' }),
      boundary: rec('site.boundary', null, '{ points: [[lat, lon], …], source } or null', { basis: 'judgement', ref: '§5.2', note: 'null = rectangle from the site area and aspect ratio, long side east–west, centred on the project location. A drawn, typed or imported polygon replaces it and sets the site area.' }),
      setbackM: rec('site.setbackM', 10, 'm', { low: 5, high: 20, basis: 'judgement', note: 'No source; replace with local planning requirement.', ref: '§5.2' }),
      setbackByEdge: rec('site.setbackByEdge', null, 'm per boundary edge (null entries = uniform setback)', { basis: 'judgement', ref: '§5.2', note: 'Per-edge override of the uniform boundary setback; null = uniform on every edge.' }),
      heightLimitM: rec('site.heightLimitM', 25, 'm', { low: 15, high: 40, basis: 'judgement', ref: '§5.2' }),
      heightZones: rec('site.heightZones', [], 'list of { name, limitM, points }', { basis: 'judgement', ref: '§5.2', note: 'Per-zone override of the height limit; none by default.' }),
      exclusions: rec('site.exclusions', [], 'list of { name, type, hard, points }', { basis: 'judgement', ref: '§5.2', note: 'None by default.' }),
      softUsableBySolar: rec('site.softUsableBySolar', true, 'toggle', { basis: 'judgement', ref: '§5.2', note: 'Soft exclusions can be used by ground solar (configurable). Off: ground solar does not use them either. Other blocks never use a soft exclusion by default; only at the last relaxation level (L4), flagged "Block in soft exclusion" and "Fits with flags" (§10.4 step 5, §15).' }),
      poc: rec('site.poc', null, '[lat, lon] or null', { basis: 'judgement', ref: '§5.2', note: 'The brief default is the boundary point nearest the map\'s nearest road. This offline tool has no road data, so the default POC is the default access point (mid-point of the longest edge), standing in for the road side. Replace with the real POC.' }),
      gasMain: rec('site.gasMain', null, '[lat, lon] or null', { basis: 'judgement', ref: '§5.2', note: 'None: gas off-site, location unknown.' }),
      access: rec('site.access', null, 'list of [lat, lon] or null', { basis: 'judgement', ref: '§5.2', note: 'null = one access point at the mid-point of the longest edge.' }),
      receptors: rec('site.receptors', [], 'list of { name, point } or { name, points }', { basis: 'judgement', ref: '§5.2', note: 'None by default; used for distance-based noise flags only.' }),
      roadsFraction: rec('site.roadsFraction', 0.15, 'fraction of net developable area', { low: 0.1, high: 0.25, basis: 'judgement', ref: '§5.2', note: 'Applied to the buildable envelope area: allowance = fraction × envelope, net developable = envelope − allowance (the brief\'s definition is circular). Held back as a land budget, not a located area.' }),
      pvRoofM2: rec('site.pvRoofM2', null, 'm² of roof available for PV, or null', { low: null, high: null, basis: 'judgement', ref: '§5.2, §8 C10', note: "OPEN-QUESTIONS 53 (2026-10-22): blank = today's rule, 50 % of the free roof after roof plant is usable (solarRoof.usableFraction). An entered area replaces the rule; car-park canopies can be included here or in the ground area." }),
      pvGroundHa: rec('site.pvGroundHa', 0, 'ha of ground available for PV', { low: 0, high: null, basis: 'judgement', ref: '§5.2, §8 C10', note: 'OPEN-QUESTIONS 53 (2026-10-22): 0 = no ground solar. An entered area makes C10 "Roof + ground" available and sizes ground PV at solarGround.haPerMWp; with the Site tab on it is placed as one block of that area.' }),
      offsiteLandHa: rec('site.offsiteLandHa', 0, 'ha', { basis: 'judgement', ref: '§5.2' }),
      offsiteDistanceKm: rec('site.offsiteDistanceKm', 2, 'km private-wire distance', { low: 0.5, high: 10, basis: 'judgement', ref: '§5.2', note: 'Used only when off-site land or off-site plant exists; replace with the real route length.' }),
      // Realism rebuild (2026-11-11, OPEN-QUESTIONS 250): distance to the nearest protected nature site.
      natureSiteKm: rec('site.natureSiteKm', null, 'km to the nearest protected nature site (Natura 2000), blank = not known', { basis: 'judgement', ref: '§5.2', note: 'Used by the buildability tests for plant that runs: in the Netherlands the nitrogen rules make a nature permit hard to get near a protected site.' }),
      groundConditions: rec('site.groundConditions', 'assumed suitable', 'free text', { basis: 'judgement', ref: '§5.2', note: 'Note only; no geotechnical modelling (flat site, §10.1).' }),
    },
    load: {
      // Work package 2 (knowledge levels; OPEN-QUESTIONS 26 answered 2026-10-23 with Claude's recommendation, accepted
      // in advance by the owner): blank = estimated from the site area with the building massing rule inverted.
      itMW: rec('load.itMW', null, 'MW IT at full build (blank = estimated from the site area)', { basis: 'judgement', derived: true, ref: '§5.3', note: 'Blank: site area × building coverage × storeys ÷ gross-up × whitespace density (load.densityKWm2), the same rule the building massing uses (OPEN-QUESTIONS 26).' }),
      estimateCoverage: rec('load.estimateCoverage', 0.35, 'fraction of the site area covered by data halls', { low: 0.2, high: 0.5, basis: 'judgement', ref: '§5.3', note: 'Walkthrough 2026-10-21: 35 % site coverage for the IT estimate from area. To research.' }),
      phases: null, // set below
      rampStart: rec('load.rampStart', 0.25, 'fraction of phase IT at energisation', { low: 0.1, high: 0.5, basis: 'judgement', ref: '§5.3', note: "The owner's judgement (2026-10-22, OPEN-QUESTIONS 51; was 50 %). No source; replace with the client's fit-out programme." }),
      rampMonths: rec('load.rampMonths', 12, 'months', { low: 6, high: 24, basis: 'judgement', ref: '§5.3' }),
      utilisation: rec('load.utilisation', 0.8, 'fraction of installed IT', { low: 0.6, high: 0.95, basis: 'judgement', ref: '§5.3' }),
      workload: rec('load.workload', 'cloud', '', { basis: 'judgement', note: 'Mixed cloud', ref: '§5.3' }),
      // Load shape (walkthrough 2026-10-21; work package 4): flat, daily fluctuation, AI training or AI inference. The AI
      // defaults are the mock-up's illustrative values, to research. The hourly model cannot show sub-hour swings.
      shape: rec('load.shape', 'daily', 'flat / daily / aiTraining / aiInference', { basis: 'judgement', ref: '§5.3', note: 'Daily fluctuation is the shape built before work package 4.' }),
      dailySwing: rec('load.dailySwing', null, 'fraction of average, ±', { low: 0, high: 0.3, basis: 'judgement', ref: '§5.3', note: 'Blank = by workload, as built: ±1 % AI training, ±8 % enterprise, ±4 % otherwise.' }),
      aiTrainUtil: rec('load.aiTrainUtil', 0.9, 'average fraction of installed IT', { low: 0.7, high: 0.98, basis: 'judgement', ref: '§5.3', note: 'Mock-up value (walkthrough 2026-10-21); to research.' }),
      aiTrainDip: rec('load.aiTrainDip', 0.55, 'fraction of installed IT during a checkpoint dip', { low: 0.2, high: 0.9, basis: 'judgement', ref: '§5.3', note: 'Mock-up value; to research.' }),
      aiTrainDipEveryH: rec('load.aiTrainDipEveryH', 6, 'h between checkpoint dips', { low: 1, high: 48, basis: 'judgement', ref: '§5.3', note: 'Mock-up value; to research.' }),
      aiTrainDipH: rec('load.aiTrainDipH', 1, 'h per dip', { low: 1, high: 6, basis: 'judgement', ref: '§5.3', note: 'Mock-up value; to research. The hourly model cannot show dips shorter than an hour.' }),
      aiInfUtil: rec('load.aiInfUtil', 0.7, 'average fraction of installed IT', { low: 0.4, high: 0.95, basis: 'judgement', ref: '§5.3', note: 'No source; to research.' }),
      aiInfTrough: rec('load.aiInfTrough', 0.6, 'night trough as a fraction of the daily peak', { low: 0.2, high: 1, basis: 'judgement', ref: '§5.3', note: 'No source; to research.' }),
      aiInfPeakHour: rec('load.aiInfPeakHour', 15, 'hour of the daily peak (local)', { low: 0, high: 23, basis: 'judgement', ref: '§5.3', note: 'No source; to research.' }),
      aiInfWeekend: rec('load.aiInfWeekend', 0.9, 'weekend level as a fraction of weekdays', { low: 0.5, high: 1.1, basis: 'judgement', ref: '§5.3', note: 'No source; to research.' }),
      // PUE entered directly (work package 20, owner 2026-11-02, OPEN-QUESTIONS 131-139), in place of the cooling types.
      pueAnnual: rec('load.pueAnnual', 1.3, 'annual PUE (facility energy ÷ IT energy over the year)', { low: 1.1, high: 1.6, basis: 'judgement', ref: '§5.3, §9.3', note: 'Owner 2026-11-02 (OPEN-QUESTIONS 131, 132): entered by the engineer; default 1.3 is judgement, no source. Covers every facility load: cooling, electrical losses and offices.' }),
      maxDemandBasis: rec('load.maxDemandBasis', 'pue', "how the maximum demand is entered: 'pue' (maximum PUE) or 'mw' (maximum facility demand)", { basis: 'judgement', ref: '§5.3', note: 'Owner 2026-11-07 (OPEN-QUESTIONS 187): either, whichever is known; the tool works out the other (demand = IT load × maximum PUE).' }),
      maxDemandMW: rec('load.maxDemandMW', null, 'MW, maximum facility demand on the design day (used when entered as MW)', { basis: 'judgement', ref: '§5.3', note: 'Owner 2026-11-07 (OPEN-QUESTIONS 186, 187).' }),
      pueMax: rec('load.pueMax', 1.5, 'maximum PUE (design day, 100 % IT)', { low: 1.2, high: 2.0, basis: 'judgement', ref: '§5.3, §9.3', note: 'Owner 2026-11-02 (OPEN-QUESTIONS 131, 132): entered by the engineer; default 1.5 is judgement, no source. Sets the design facility load, the critical load for backup and the heat rejected.' }),
      densityKWm2: rec('load.densityKWm2', 1.5, 'kW of IT per m² of white space', { low: 1.0, high: 6.0, basis: 'judgement', ref: '§5.3', note: "Owner 2026-11-02 (OPEN-QUESTIONS 135): one density in place of the cooling types' own; 1.5 was the air-cooled value. Used for the IT estimate from the site area and for each building's white space." }),
      wue: rec('load.wue', null, 'litres of water per kWh of IT (blank = water not reported)', { low: 0, high: 2.5, basis: 'judgement', ref: '§5.3', note: 'Owner 2026-11-02 (OPEN-QUESTIONS 134): optional; blank leaves water use out of the results.' }),
      grossUp: rec('load.grossUp', 2.2, 'GFA / whitespace', { low: 1.8, high: 2.6, basis: 'judgement', ref: '§5.3' }),
      storeys: rec('load.storeys', 2, 'storeys', { low: 1, high: 6, basis: 'judgement', ref: '§5.3' }),
      storeyHeightM: rec('load.storeyHeightM', 6.0, 'm', { low: 5, high: 7, basis: 'judgement', ref: '§5.3' }),
      roofZoneM: rec('load.roofZoneM', 4.0, 'm', { low: 3, high: 6, basis: 'judgement', ref: '§5.3' }),
      coolingFactor: rec('load.coolingFactor', 1, '× PUE overhead (PUE above 1)', { low: 0.8, high: 1.2, basis: 'judgement', ref: '§13.3', note: 'Tornado and Monte Carlo driver "PUE": scales the overhead above 1 of the annual and the maximum PUE together (work package 20, OPEN-QUESTIONS 139). No source.' }),
      ancillaryFrac: rec('load.ancillaryFrac', 0, 'fraction of installed IT', { low: 0, high: 0.04, basis: 'judgement', ref: '§5.3', note: 'Loads outside the PUE only. Since work package 20 the entered PUE covers every facility load, so the default is 0 (was 2 % on top of the cooling-type PUE; OPEN-QUESTIONS 140, to confirm).' }),
      flexMaxPct: rec('load.flexMaxPct', 0.1, 'fraction of IT curtailable', { low: 0, high: 0.3, basis: 'judgement', ref: '§5.3' }),
      flexHours: rec('load.flexHours', 100, 'h/yr', { low: 0, high: 500, basis: 'judgement', ref: '§5.3' }),
      // Flexibility with triggers (walkthrough 2026-10-21; OPEN-QUESTIONS 34, 61): mock-up values, judgement, to research.
      flexTrigger: rec('load.flexTrigger', 'price', 'price / carbon / stress', { basis: 'judgement', ref: '§5.3', note: 'Weather and grid stress is modelled as the ambient temperature at or above the trigger level (source to research).' }),
      flexTriggerPrice: rec('load.flexTriggerPrice', 250, '€/MWh grid price (wholesale × multiplier + adder)', { low: 100, high: 1000, basis: 'judgement', ref: '§5.3', note: 'Mock-up value; to research against ENTSO-E price history.' }),
      flexTriggerCarbon: rec('load.flexTriggerCarbon', 400, 'gCO₂e/kWh grid carbon intensity', { low: 100, high: 800, basis: 'judgement', ref: '§5.3', note: 'No source; to research.' }),
      flexTriggerTemp: rec('load.flexTriggerTemp', 28, '°C ambient dry-bulb (weather and grid stress)', { low: 20, high: 40, basis: 'judgement', ref: '§5.3', note: 'No source; to research.' }),
      flexEventH: rec('load.flexEventH', 4, 'h per event (maximum)', { low: 1, high: 12, basis: 'judgement', ref: '§5.3', note: 'Mock-up value.' }),
      flexNoticeH: rec('load.flexNoticeH', 1, 'h notice', { low: 0, high: 24, basis: 'judgement', ref: '§5.3', note: 'Mock-up value. Recorded, not modelled: the hourly model knows prices and carbon in advance (day-ahead), so notice does not change the hours.' }),
      flexRecoveryH: rec('load.flexRecoveryH', 12, 'h between events', { low: 0, high: 48, basis: 'judgement', ref: '§5.3', note: 'Mock-up value.' }),
      flexCostPerMWh: rec('load.flexCostPerMWh', 500, '€/MWh of IT load curtailed', { low: 0, high: 5000, basis: 'judgement', ref: '§5.3', note: 'Mock-up value: the cost of curtailing customer IT; to research.' }),
      flexBatteryFixed: rec('load.flexBatteryFixed', 'threshold', 'threshold / hours / size', { basis: 'judgement', ref: '§5.3', note: 'Walkthrough 2026-10-21: the engineer chooses which is held fixed. Threshold (default): the battery is sized to cover the trigger hours at the trigger level. Hours: the trigger level is set so the events reach the target hours, and the battery covers them. Size: the battery size is entered and the hours it covers are reported.' }),
      flexBatteryHours: rec('load.flexBatteryHours', 100, 'h/yr of trigger events covered (when hours are held fixed)', { low: 0, high: 2000, basis: 'judgement', ref: '§5.3' }),
      flexBatteryMW: rec('load.flexBatteryMW', null, 'MW (when the battery size is held fixed)', { low: 0, basis: 'judgement', ref: '§5.3', note: 'Blank = the trigger-hours size.' }),
      flexBatteryMWh: rec('load.flexBatteryMWh', null, 'MWh (when the battery size is held fixed)', { low: 0, basis: 'judgement', ref: '§5.3', note: 'Blank = the trigger-hours size.' }),
      flexBatteryResponse: rec('load.flexBatteryResponse', true, 'toggle', { basis: 'judgement', ref: '§5.3', note: 'Walkthrough 2026-10-21: the economic battery runs the site in trigger hours before any curtailment.' }),
    },
    grid: {
      // Work package 2: the three grid values can be "Not known" (blank); the tool then assumes the defaults below,
      // labelled indicative, and flags them on every grid-connected option (§5.4, §15).
      nowMW: rec('grid.nowMW', null, 'MW import available now (blank = not known: 0 MW)', { basis: 'judgement', derived: true, ref: '§5.4', note: 'Blank = not known: no import before the full connection (grid.unknownNowMW).' }),
      fullMW: rec('grid.fullMW', null, 'MW import at full connection (blank = not known)', { basis: 'judgement', derived: true, ref: '§5.4', note: 'Blank = not known: the IT load × grid.unknownFullPerITMW, about the design facility load.' }),
      fullDate: rec('grid.fullDate', null, 'YYYY-MM (blank = not known)', { basis: 'judgement', derived: true, ref: '§5.4', note: 'Blank = not known: the analysis start + grid.unknownFullMonths.' }),
      unknownNowMW: rec('grid.unknownNowMW', 0, 'MW now when not known', { basis: 'judgement', ref: '§5.4', note: 'No source. Country values to research (package 0).' }),
      // Work package 50 (decision 15): blank = the campus's own peak demand, IT × (maximum PUE + other load), worked out when
      // the study is read. Before, a separate 1.4 stood beside a default maximum PUE of 1.5, so every study with an unknown
      // grid had a built-in shortfall of 0.1 MW per MW of IT and bought gas plant to fill it.
      unknownFullPerITMW: rec('grid.unknownFullPerITMW', LEGACY_ENGINE ? 1.4 : null, 'MW of grid per MW of IT when not known (blank = the peak demand: maximum PUE plus other load)', { low: 1.1, high: 1.6, basis: 'judgement', derived: !LEGACY_ENGINE, ref: '§5.4', note: 'Judgement: a developer asks for the campus\'s own peak demand, so an unknown grid is taken as that. Worked out from the IT load and the maximum PUE in use, never a separate number. Country values to research.' }),
      unknownFullMonths: rec('grid.unknownFullMonths', 48, 'months from the analysis start when not known', { low: 24, high: 96, basis: 'judgement', ref: '§5.4', note: 'No source; country connection lead times to research (package 0).' }),
      steps: rec('grid.steps', [], 'list of {date, MW}', { basis: 'judgement', ref: '§5.4' }),
      exportMW: rec('grid.exportMW', 0, 'MW', { basis: 'judgement', ref: '§5.4' }),
      exportFactor: rec('grid.exportFactor', 0.9, '× hourly price', { low: 0.7, high: 1, basis: 'judgement', ref: '§5.4' }),
      priceAdder: rec('grid.priceAdder', 'by country', '€/MWh', { basis: 'source', derived: true, verify: 'National regulators (network charges, levies)', ref: '§5.4' }),
      priceMultiplier: rec('grid.priceMultiplier', 1, '× country profile', { low: 0.7, high: 1.5, basis: 'judgement', ref: '§5.4' }),
      carbonMultiplier: rec('grid.carbonMultiplier', 1, '× country profile', { low: 0.8, high: 1.2, basis: 'judgement', ref: '§5.4' }),
      // Work package 3 (walkthrough 2026-10-21; OPEN-QUESTIONS 19, 20, 50 answered 2026-10-23 with Claude's
      // recommendation, accepted in advance by the owner): contracted capacity per grid strategy, set before the run.
      contractWaitMW: rec('grid.contractWaitMW', null, 'MW contracted (blank = the full offer in each period)', { basis: 'judgement', ref: '§5.4, §9.2', note: 'OPEN-QUESTIONS 19: the contracted grid capacity of every C1 = "Wait for grid" option; the import limit is the lower of this and the offer in each period. Blank = the full offer (as built before).' }),
      contractBridgeMW: rec('grid.contractBridgeMW', null, 'MW contracted (blank = the full offer in each period)', { basis: 'judgement', ref: '§5.4, §9.2', note: 'OPEN-QUESTIONS 19: the contracted grid capacity of every C1 = "Bridge until grid" option, for example 80 MW of a 120 MW offer. Blank = the full offer.' }),
      contractExportMW: rec('grid.contractExportMW', null, 'MW contracted import (blank = the full offer in each period)', { basis: 'judgement', ref: '§5.4, §9.2', note: 'OPEN-QUESTIONS 19: the contracted import capacity of C1 = "Grid + export" options. Blank = the full offer.' }),
      realPrices: rec('grid.realPrices', false, 'toggle', { basis: 'run setting', ref: '§5.4', note: 'Owner, 2026-12-28 (OPEN-QUESTIONS 417): optional, off by default. On: the hourly grid prices follow the real day-ahead prices of the last complete year for the country (Ember, CC BY 4.0): the real average, daily pattern by month, peaks and negative hours, laid over the windy and still days of the weather the run uses. Off: a modelled pattern around the 2025 average.' }),
      flexInclude: rec('grid.flexInclude', false, 'toggle', { basis: 'judgement', ref: '§5.4', note: 'Owner, 2026-12-28 (OPEN-QUESTIONS 416). Off: no option uses a flexible connection. On: every option with a grid connection and standby sets is also made with one. Off by default because no finished European data centre on such a connection was found (docs/research/energy-strategy-decision-logic-2026-12.md, section 3).' }),
      flexDate: rec('grid.flexDate', null, 'YYYY-MM (blank = grid.flexEarlierM before the full connection)', { basis: 'judgement', ref: '§5.4', note: "The operator's date for the flexible connection." }),
      flexEarlierM: rec('grid.flexEarlierM', 24, 'months before the full connection, when no date is entered', { low: 6, high: 60, basis: 'judgement', ref: '§5.4', note: 'Judgement. A study of six sites in the United States found three to five years; 24 months is a cautious figure for Europe, with no European case behind it.' }),
      flexFirmMW: rec('grid.flexFirmMW', null, 'MW that stay during a cut (blank = the import available now)', { basis: 'judgement', ref: '§5.4', note: 'The firm part of the connection until the full date.' }),
      flexHours: rec('grid.flexHours', 50, 'h/yr the connection may be cut', { low: 20, high: 500, basis: 'source', ref: '§5.4', src: { source: 'Camus, encoord and Princeton study of six 500 MW sites in the United States, reported by Verdantix: on-site plant would run 40 to 70 hours a year', year: '2026', url: 'https://www.verdantix.com/insights/blog/data-centre-load-flexibility-is-becoming-the-new-currency-for-quicker-grid-access', accessed: '2026-12-28', approved: '2026-12-28' }, note: 'The cuts are placed in the dearest hours of each year, when the network is likely to be tight. The operator\'s own terms replace it.' }),
      // Work package 24 (owner 2026-11-07, OPEN-QUESTIONS 160–165, 203, 216, 217, 233): optional yearly grid charge per MW.
      perMWInclude: rec('grid.perMWInclude', false, 'toggle', { basis: 'judgement', ref: '§5.4', note: 'Owner, 2026-11-07 (OPEN-QUESTIONS 160): unticked by default. Ticked: the per-MW part comes out of the adder (at the flat load it was worked out for) and is charged on each option\'s own contracted grid MW, month by month (OPEN-QUESTIONS 162, 203).' }),
      perMWCharge: rec('grid.perMWCharge', 'by country', '€ per MW of contracted capacity a year', { basis: 'source', derived: true, ref: '§5.4', note: 'Research of November 2026 per country, transmission level (OPEN-QUESTIONS 163, 164). Where no usable value was found the field is blank and flagged "no published value found"; nothing is charged until the engineer enters a figure (OPEN-QUESTIONS 165).' }),
      lumpSumPerYear: rec('grid.lumpSumPerYear', 'by country', '€ a year per site (Great Britain: TNUoS residual)', { basis: 'source', derived: true, ref: '§5.4', note: 'Owner, 2026-11-07 (OPEN-QUESTIONS 217): Great Britain\'s residual transmission charge as a yearly lump sum, the same for every option that uses the grid; charged only with the per-MW tick. NESO 2026/27, band T-Demand4.' }),
      flatLoadDiscount: rec('grid.flatLoadDiscount', false, 'toggle', { basis: 'judgement', ref: '§5.4', note: 'Owner, 2026-11-07 (OPEN-QUESTIONS 216): off by default. Germany only (StromNEV § 19(2)): at 7,000 / 7,500 / 8,000 use hours a year the network part falls to 20 / 15 / 10 %. Other countries: further research list, item 1.' }),
      dcReducedRate: rec('grid.dcReducedRate', false, 'toggle', { basis: 'judgement', ref: '§5.4', note: 'Owner, 2026-11-07 (OPEN-QUESTIONS 233): the normal tax rate is used until the engineer ticks that the conditions for the data centre rate are met (France: reduced excise; Great Britain: Climate Change Agreement).' }),
      // Work package 26 (owner 2026-11-07, OPEN-QUESTIONS 199, 206–209): Great Britain's proposed commitment fee.
      gbFeeInclude: rec('grid.gbFeeInclude', false, 'toggle', { basis: 'judgement', ref: '§5.4', note: 'Owner, 2026-11-07 (OPEN-QUESTIONS 199): an optional tick, unticked by default; Great Britain only, connections of 40 MW or more (OPEN-QUESTIONS 238).' }),
      gbFeePerMW: rec('grid.gbFeePerMW', null, '€ per MW of contracted capacity (blank = not entered)', { basis: 'judgement', ref: '§5.4', note: 'Owner, 2026-11-07 (OPEN-QUESTIONS 206): starts blank, with Ofgem\'s proposed range (£237,500 to £712,500 per MW, 29 July 2026) beside it. A cash deposit paid on day 1, returned stage by stage as the grid capacity comes (207–209).' }),
      connectionCharge: rec('grid.connectionCharge', 0, '€ (lump sum, the same for every grid-connected option)', { basis: 'judgement', ref: '§5.4, §9.5', note: 'Walkthrough 2026-10-21: default 0, the same for every option; OPEN-QUESTIONS 20: a lump sum, not paid by islanded options (0 MW contracted); OPEN-QUESTIONS 50: the expected cost (standard rate per MW × contracted MW) is shown next to the field. Every option relying on the default 0 is flagged "assumed".' }),
      dateUncertainty: rec('grid.dateUncertainty', [-6, 24], 'months', { basis: 'judgement', note: 'Range of the grid-date driver in the tornado, the breakevens and the Monte Carlo (work packages 9, 17, 18).', ref: '§5.4' }),
    },
    utilities: {
      gasAvailable: rec('utilities.gasAvailable', 'Unknown', '', { basis: 'judgement', ref: '§5.4' }),
      gasDateMonths: rec('utilities.gasDateMonths', 18, 'months from project start', { low: 12, high: 36, basis: 'judgement', ref: '§5.4', note: 'Gas capacity unlimited from this date.' }),
      gasPrice: rec('utilities.gasPrice', 'by country', '€/MWh_th', { basis: 'source', derived: true, verify: 'TTF/NBP forward curves; national tariffs', ref: '§5.4' }),
      // Realism rebuild (2026-11-11, OPEN-QUESTIONS 250): gas supply as a capacity, tested against each option's gas plant.
      gasCapacityMWth: rec('utilities.gasCapacityMWth', null, 'MW of gas (thermal) the network can supply, blank = not confirmed', { basis: 'judgement', ref: '§5.4', note: 'Blank: gas plant on site carries the condition "gas supply not confirmed". Entered: an option whose gas plant needs more is treated as unlikely.' }),
      hydrogenAvailable: rec('utilities.hydrogenAvailable', 'No', '', { basis: 'judgement', ref: '§5.4' }),
      waterAvailable: rec('utilities.waterAvailable', 'Unknown', 'm³/day', { basis: 'judgement', ref: '§5.4' }),
      districtHeating: rec('utilities.districtHeating', 'No', '', { basis: 'judgement', ref: '§5.4' }),
      reYieldFactor: rec('utilities.reYieldFactor', 1, '× on-site solar and wind output (capacity factors)', { low: 0.85, high: 1.15, basis: 'judgement', ref: '§13.3', note: 'Tornado driver "capacity factors". No source.' }),
      // Offsite PPA (OPEN-QUESTIONS 49, 62): off unless ticked; one type and one coverage, each strategy with and without.
      ppaInclude: rec('utilities.ppaInclude', false, 'toggle', { basis: 'judgement', ref: '§8 C13', note: "Owner, 2026-10-22: off unless the engineer ticks it. Options without a PPA use the national grid's standard price and carbon." }),
      ppaType: rec('utilities.ppaType', 'hybrid', 'solar / wind / hybrid / baseload / cfe247', { basis: 'judgement', ref: '§8 C13' }),
      ppaPrice: rec('utilities.ppaPrice', null, '€/MWh, before the shaping cost (blank = by country and type)', { low: 20, high: 150, basis: 'source', derived: true, ref: '§9.5', note: 'Work package 50, decision 9. 20 to 150 is the usual range of offers; the box takes 0 to 300. A blank price is never taken below what the same farm would earn at the tool\'s own hourly prices. Blank: the figure for the country and the type of PPA (KYOS, June 2026), or the European index (LevelTen, second quarter of 2026) where the country has none. The shaping cost (ppa.shapingAdder) is added either way.' }),
      ppaCoverage: rec('utilities.ppaCoverage', 100, '% of each year\'s facility consumption', { low: 25, high: 100, basis: 'judgement', ref: '§8 C14', note: 'One coverage, set by the engineer (OPEN-QUESTIONS 49).' }),
    },
    requirements: {
      backedPct: rec('requirements.backedPct', 1.0, 'fraction of IT + essential mechanical', { low: 0.5, high: 1, basis: 'judgement', ref: '§5.5' }),
      topology: rec('requirements.topology', 'N+1', '', { basis: 'judgement', ref: '§5.5' }),
      autonomyH: rec('requirements.autonomyH', 48, 'h', { low: 12, high: 72, basis: 'judgement', ref: '§5.5' }),
      islanding: rec('requirements.islanding', 'No', '', { basis: 'judgement', ref: '§5.5', note: 'Default not stated in brief; "No" chosen (judgement).' }),
      upsMin: rec('requirements.upsMin', 5, 'min at full IT', { low: 5, high: 60, basis: 'judgement', ref: '§5.5', note: 'The resilience reserve battery (walkthrough 2026-10-21): always kept, never used for economic duties; longer autonomy can be chosen site-wide.' }),
      blockSize: rec('requirements.blockSize', 10, 'units per block', { low: 4, high: 20, basis: 'judgement', ref: '§9.2' }),
      catcherN: rec('requirements.catcherN', 4, 'blocks per catcher unit', { low: 2, high: 6, basis: 'judgement', ref: '§9.2' }),
      carbonTarget: rec('requirements.carbonTarget', null, 'gCO2e/kWh (annual average cap)', { basis: 'judgement', ref: '§5.5', note: 'None' }),
      capexCeiling: rec('requirements.capexCeiling', null, '€', { basis: 'judgement', ref: '§5.5', note: 'None' }),
      maxRunHours: rec('requirements.maxRunHours', null, 'h/yr', { basis: 'judgement', ref: '§5.5', note: 'None' }),
      iedMWth: rec('requirements.iedMWth', 50, 'MWth aggregated', { basis: 'source', verify: 'Directive 2010/75/EU (IED), consolidated text; check 2024 revision', ref: '§5.5' }),
      mcpMinMWth: rec('requirements.mcpMinMWth', 1, 'MWth per unit', { basis: 'source', verify: 'Directive (EU) 2015/2193 (MCPD)', ref: '§5.5' }),
      mcpMaxMWth: rec('requirements.mcpMaxMWth', 50, 'MWth per unit', { basis: 'source', verify: 'Directive (EU) 2015/2193 (MCPD)', ref: '§5.5' }),
      sevesoH2t: rec('requirements.sevesoH2t', 5, 't hydrogen stored', { basis: 'source', verify: 'Directive 2012/18/EU (Seveso III) Annex I lower tier', ref: '§5.5' }),
      permitAllowanceM: rec('requirements.permitAllowanceM', 6, 'months before ordering plant that needs significant environmental permitting (IED, Seveso)', { low: 0, high: 18, basis: 'judgement', ref: '§9.8', note: "Owner's decision 2026-10-22 (OPEN-QUESTIONS 44, 45): plant is ordered from day one; only plant under the IED or Seveso waits this allowance. Wind, ground solar and SMRs keep their own planning months (OPEN-QUESTIONS 56)." }),
      sevesoFuelT: rec('requirements.sevesoFuelT', 2500, 't diesel/HVO stored', { basis: 'source', verify: 'Directive 2012/18/EU (Seveso III) Annex I lower tier', ref: '§5.5' }),
      // Realism rebuild (2026-11-11, OPEN-QUESTIONS 248–251): the consent step, the run-hours classes and the latest
      // acceptable start.
      eiaMWth: rec('requirements.eiaMWth', 300, 'MW heat of running combustion plant on site', { basis: 'source', ref: '§9.8', src: SRC.eiaDirective, note: 'At or above this, the plant needs an environmental impact assessment before consent. Counted on plant that runs (firm and bridging plant), not on standby gensets (not tested for them: a limit).' }),
      eiaAllowanceM: rec('requirements.eiaAllowanceM', 18, 'months before ordering plant that needs an environmental impact assessment', { low: 12, high: 30, basis: 'judgement', ref: '§9.8', note: 'Judgement: scoping, a year of surveys, the statement and the decision. Not researched by country (OPEN-QUESTIONS 249).' }),
      dcoMWe: rec('requirements.dcoMWe', 50, 'MW of generating capacity on site (England)', { basis: 'source', ref: '§9.8', src: SRC.nsip, note: 'England only (the tool applies it to Great Britain, and says so): above this a generating station needs a development consent order.' }),
      dcoAllowanceM: rec('requirements.dcoAllowanceM', 30, 'months before ordering plant that needs a development consent order', { low: 24, high: 42, basis: 'judgement', ref: '§9.8', note: 'About 16 to 18 months from application to decision (sourced, see requirements.dcoMWe) after about a year of pre-application work (judgement).' }),
      limitedRunHours: rec('requirements.limitedRunHours', 500, 'h/yr', { basis: 'source', ref: '§9.8', src: SRC.mcpd500, note: 'Plant that runs no more than this many hours a year can be exempted from the emission limits. Plant that runs longer is treated as prime plant by the buildability tests.' }),
      lateAllowanceM: rec('requirements.lateAllowanceM', 24, 'months a building may start after its planned date', { low: 0, high: 36, basis: 'judgement', ref: '§11', note: 'Latest acceptable start: set by the owner, 2026-11-12, "Make it 24 months" (OPEN-QUESTIONS 257; Claude\'s default of 12 months before). Until 2026-12-28 an option that started any building later ranked below every option that did not; now each month past it counts for more (requirements.latePastWeight). It is also the end of the fixed scale of the delay axis: 24 months late scores 0.' }),
      // Owner, 2026-12-28 (OPEN-QUESTIONS 409, 413): the line is no longer a wall. Past it a month of lateness counts for more.
      tenantDate: rec('requirements.tenantDate', null, "YYYY-MM, the tenant's latest date for the first building (blank = not known)", { basis: 'judgement', ref: '§11', note: "Owner, 2026-12-28 (OPEN-QUESTIONS 413): the tenant's own date, when there is one, takes the place of the latest acceptable start. The months between the first building's planned date and this date are the line for every building: a later building is allowed the same number of months after its own planned date. Blank: requirements.lateAllowanceM." }),
      latePastWeight: rec('requirements.latePastWeight', 1, 'extra weight of each month past the line (0 = none; 1 = it counts twice)', { low: 0, high: 4, basis: 'judgement', ref: '§11', note: 'Judgement, 2026-12-28, no source: contracts give the tenant more rights the later a building is, so a month past the line weighs more than one before it. Each building counts by its share of the planned IT, so there is no jump: one month over changes the score by very little.' }),
      ownedBridgeUnlikelyMW: rec('requirements.ownedBridgeUnlikelyMW', 600, 'MW of plant bought only to bridge, on one site, above which it is unlikely', { low: 300, high: 1500, basis: 'judgement', ref: '§9.9', note: "Owner, 2026-12-28 (OPEN-QUESTIONS 414), Claude's figure: a judgement with no source. Plant bought to bridge and then sold or left idle. Plant that stays and runs is not affected." }),
      transformerLeadM: rec('requirements.transformerLeadM', 30, 'months from the start until high-voltage transformers can be in service', { low: 20, high: 60, basis: 'source', ref: '§9.8', src: { source: 'gridreadiness.com, transformer lead times in Europe: 20 to 32 months from second-tier European makers, 48 to 60 from the largest; L.E.K. Consulting gives an average above 32 months', year: '2026', url: 'https://gridreadiness.com/insights/transformer-lead-times-europe', accessed: '2026-12-28', approved: '2026-12-28' }, note: 'Owner, 2026-12-28 (OPEN-QUESTIONS 415). No step up in the grid connection at 66 kV or more, and no owned plant of requirements.transformerPlantMW or more, counts before this month. 30 is a judgement inside the range of the source.' }),
      transformersOrdered: rec('requirements.transformersOrdered', false, 'toggle', { basis: 'judgement', ref: '§9.8', note: 'Tick it when the transformers are on order or in hand: they then set no date.' }),
      transformerPlantMW: rec('requirements.transformerPlantMW', 100, 'MW of owned plant on site from which it needs step-up transformers', { low: 40, high: 200, basis: 'judgement', ref: '§9.8', note: 'Judgement, no source: smaller plant can feed the campus at medium voltage. Hired sets bring their own transformers and are left out.' }),
      // Work package 50 (technical director, 2026-12-23): what a month of delay is worth, when the engineer knows it.
      standbyOrderAtRisk: rec('requirements.standbyOrderAtRisk', false, 'toggle', { basis: 'judgement', ref: '§9.8', note: 'Work package 50, decision 12. Off: standby sets are ordered when their permit is in hand. On: they are ordered on day one, before the permit, so the permit runs beside the delivery. If the permit is refused or changed, the order is at risk.' }),
      delayValuePerMWMonth: rec('requirements.delayValuePerMWMonth', null, '€ per MW of IT per month of delay (blank = the weights set it)', { low: 0, high: 500000, basis: 'judgement', ref: '§11', note: 'Blank: the delay is scored on its own axis with its own weight, and the run shows the value that implies. Entered: the delay is turned into this money, added to the cost that is scored (the LCOE and NPV shown do not change), and the weight of the delay is shared between the other three in proportion. In the money of today; discounted once, at the average planned start.' }),
      rentalConditionM: rec('requirements.rentalConditionM', 24, 'months of rented generation before it is a condition', { low: 12, high: 36, basis: 'judgement', ref: '§9.9', note: 'Rented generation on site longer than this is a named condition (permit and contract for long-running temporary plant). Judgement.' }),
      rentalUnlikelyM: rec('requirements.rentalUnlikelyM', 60, 'months of rented generation at which it loses as many points as an "unlikely" finding', { low: 36, high: 96, basis: 'judgement', ref: '§9.9', note: 'Work package 50 (decision 18): the points lost rise in a straight line from 0 at the condition length to the points of an "unlikely" finding here, and go on rising. Before, one month past this line moved an option from tier B to tier C and changed the answer. Judgement.' }),
      // Work package 50 (decisions 17 and 18): the size of a hired fleet, its delivery time and the length no one would sign.
      rentalAbsurdM: rec('requirements.rentalAbsurdM', 120, 'months of rented generation at which hire is unlikely (tier C)', { low: 84, high: 240, basis: 'judgement', ref: '§9.9', note: 'Judgement: at €42/kW a month, ten years of hire costs about €5,000/kW, about seven times the price of the engines. Nobody would sign it; below this length the cost itself says so.' }),
      rentalConditionMW: rec('requirements.rentalConditionMW', 100, 'MW of rented generation on one site before it is a condition', { low: 50, high: 200, basis: 'judgement', ref: '§9.9', note: 'Judgement: above this a hire is a project, not a catalogue order. The four temporary plants Ireland took for 2023 to 2028 are 50, 150, 193 and 256 MW each, bought or hired under a State programme.' }),
      rentalUnlikelyMW: rec('requirements.rentalUnlikelyMW', 300, 'MW of rented generation on one site before it is unlikely', { low: 200, high: 600, basis: 'judgement', ref: '§9.9', note: 'Judgement: the largest temporary plant found on one site in Europe is Shannonbridge in Ireland, 256 to 264 MW in eight turbines for the State, and 300 is that size rounded up; no larger hire was found. Read: EirGrid, Temporary Emergency Generation information note, 26 March 2025, https://cms.eirgrid.ie/sites/default/files/publications/TEG-Information-Note-Ver-1_0-2025-03-26.pdf (accessed 2026-12-23), and GE Vernova on the same plants.' }),
      rentalExtraMonths: rec('requirements.rentalExtraMonths', 2, 'months more to deliver for each further 100 MW of rented generation', { low: 0, high: 6, basis: 'judgement', ref: '§9.8', note: 'Judgement: the class delivery time (2 + 2 months) holds up to the condition size; a larger fleet comes from several depots and needs its own substation and gas works. Ireland decided on its temporary plants in 2022 and the first unit ran at the end of 2023.' }),
      unitCountCondition: rec('requirements.unitCountCondition', 60, 'running units on site before it is a condition', { low: 30, high: 120, basis: 'judgement', ref: '§9.9', note: 'More running units than this (engines, turbines, fuel cells, rented sets) is a named condition: a plant of that many units is rare. The largest engine plant found for a data centre in 2026 has 40 engines (Wärtsilä, 412 MW). Judgement.' }),
      // Review of work package 50 (R-02): the size and the use of plant the campus buys to bridge.
      unitCountUnlikely: rec('requirements.unitCountUnlikely', 800, 'engines or turbines on one site at which the points lost reach those of an "unlikely" finding', { low: 300, high: 1600, basis: 'judgement', ref: '§9.9', note: 'Judgement: the points rise in a straight line from those of a condition at unitCountCondition to those of an "unlikely" finding here, and no further. 800 units of 2.5 MW are 2 GW, the size of the engine order for one data centre campus in West Virginia; one in Utah plans 4 GW of the same engines (Power Magazine, https://www.powermag.com/engine-power-plants-surge-as-data-centers-drive-unprecedented-demand/, read 23 December 2026). No such plant was found in Europe.' }),
      ownedShortUseM: rec('requirements.ownedShortUseM', 36, 'months of use below which buying plant to bridge loses more points', { low: 12, high: 60, basis: 'judgement', ref: '§9.9', note: 'Judgement: plant bought new and sold within three years needs a buyer who will wait for it. The points rise in a straight line from those of a condition at this length to those of an "unlikely" finding at no use at all.' }),
      testRunHours: rec('requirements.testRunHours', 6, 'h/yr per unit', { low: 3, high: 24, basis: 'judgement', ref: '§5.5, §9.4', verify: 'NFPA 110 (monthly exercise runs)', note: 'Walkthrough 2026-10-21: 6 h a year per generator (replaces 12 h), about monthly 30-minute exercise runs.' }),
      gensetPrimaryHours: rec('requirements.gensetPrimaryHours', 0, 'h/yr', { low: 0, high: 500, basis: 'judgement', ref: '§5.5, §9.4', note: 'Walkthrough 2026-10-21: backup gensets can run as primary power for a set number of hours a year, dispatched and costed. Default 0: they never run in normal dispatch. Hours chosen: the most expensive grid-price hours of each year.' }),
      testRunLoad: rec('requirements.testRunLoad', 0.75, 'fraction of rating', { low: 0.5, high: 1, basis: 'judgement', ref: '§5.5, §9.4', note: 'Walkthrough 2026-10-21: test load 75 %, a separate editable input.' }),
      bessUpsGensetFraction: rec('requirements.bessUpsGensetFraction', 1.0, 'genset capacity as fraction of critical load at topology N', { basis: 'judgement', ref: '§8 C5', note: 'BESS-augmented UPS replaces redundant genset units with BESS for its duration.' }),
      landTakeCeilingHa: rec('requirements.landTakeCeilingHa', null, 'ha on-site land take (null = net developable area)', { basis: 'judgement', derived: true, ref: '§5.5', note: 'Flag only. At the default it coincides with the "Does not fit" status; a lower value raises the minor flag "land take above ceiling" without changing the site-fit status.' }),
      noiseNightDbA: rec('requirements.noiseNightDbA', 45, 'dB(A) at receptors, night', { low: 35, high: 55, basis: 'judgement', ref: '§10.6', note: 'No source; replace with the local planning or environmental noise criterion. Screening proxy, not an acoustic assessment.' }),
    },
    economics: {
      periodYears: rec('economics.periodYears', 20, 'yr', { low: 15, high: 25, basis: 'judgement', ref: '§5.6' }),
      wacc: rec('economics.wacc', 0.07, 'real', { low: 0.04, high: 0.12, basis: 'judgement', ref: '§5.6' }),
      contingency: rec('economics.contingency', 0.10, 'fraction of capex', { low: 0.05, high: 0.2, basis: 'judgement', ref: '§5.6' }),
      capexLow: rec('economics.capexLow', -0.30, 'fraction (AACE Class 5)', { basis: 'source', verify: 'AACE International RP 18R-97 (confirm revision and year)', ref: '§5.6' }),
      capexHigh: rec('economics.capexHigh', 0.50, 'fraction (AACE Class 5)', { basis: 'source', verify: 'AACE International RP 18R-97 (confirm revision and year)', ref: '§5.6' }),
      carbonPrice: rec('economics.carbonPrice', 'by country', '€/tCO2e', { basis: 'source', derived: true, verify: 'EU ETS / UK ETS exchange data, official projections', ref: '§5.6', note: 'The country default comes from the scheme records country.carbonPrice.euEts and country.carbonPrice.ukEts (sourced); Switzerland is unresearched.' }),
      carbonEscalation: rec('economics.carbonEscalation', LEGACY_ADDERS ? 0.02 : 'published forecast', 'real per yr, or the published forecast path', { low: 0, high: 0.05, basis: 'source', verify: 'EU ETS / UK ETS forward curves', ref: '§5.6', src: SRC.escalation, note: 'Owner 2026-11-07 (OPEN-QUESTIONS 232): from the latest price (its date) in a straight line to the TYNDP 2026 values for the EU ETS (€97.5/t in 2030, €197.5 in 2035, €297.5 in 2040), flat after; the UK ETS follows the same ratios (Claude\'s reading, OPEN-QUESTIONS 237). A number replaces it with a constant real rate. Was 2 % a year.' }),
      // Sensitivity multipliers (work package 9): 1 = as entered; the tornado moves them. Judgement, no source.
      capexFactor: rec('economics.capexFactor', 1, '× every capex line', { low: 0.7, high: 1.5, basis: 'judgement', ref: '§13.3', note: 'Tornado driver "capex"; range the AACE Class 5 band (−30 % / +50 %).' }),
      bessCapexFactor: rec('economics.bessCapexFactor', 1, '× battery capex', { low: 0.7, high: 1.3, basis: 'judgement', ref: '§13.3', note: 'Tornado driver "battery capex". No source.' }),
      gridCapexFactor: rec('economics.gridCapexFactor', 1, '× grid connection capex', { low: 0.5, high: 2, basis: 'judgement', ref: '§13.3', note: 'Tornado driver "grid connection capex". Scales the grid connection charge and the grid cable route only, not the substation, which moves with the capex driver (owner, 2026-10-26). No source.' }),
      // Work package 50, decision 10: grid energy price linked to the gas and carbon paths; off by default (nothing changes).
      powerPriceLink: rec('economics.powerPriceLink', false, 'toggle', { basis: 'judgement', ref: '§5.6', note: 'Off: the grid energy price stays at its 2025 average, with the escalation entered. On: it also moves year by year with the running cost of a gas-fired power station (gas and carbon paths), by the share below. Plant is still dispatched at the base prices.' }),
      powerPriceLinkShare: rec('economics.powerPriceLinkShare', null, 'share, 0 to 1 (blank = by country)', { low: 0, high: 1, basis: 'judgement', ref: '§5.6', note: 'Blank: by country, judgement (economics.powerPriceLinkShares). Used only when the link is on.' }),
      // Decision 11: price of standby sets and owned engines by the size of the order; straight lines between.
      orderSizes: rec('economics.orderSizes', ORDER_SIZES, 'list of [MW of the order, × unit price]', { basis: 'judgement', ref: '§5.6, §9.8', note: 'Judgement, 2026-12-23, no source: makers give a small discount on a large order. Standby sets and owned engines only. Straight lines between the points. The delivery time goes by the number of units (the Equipment page).' }),
      elecEscalation: rec('economics.elecEscalation', 0, 'real per yr', { low: -0.02, high: 0.02, basis: 'source', verify: 'ENTSO-E / forward curves', ref: '§5.6' }),
      gasEscalation: rec('economics.gasEscalation', LEGACY_ADDERS ? 0 : 'published forecast', 'real per yr, or the published forecast path', { low: -0.02, high: 0.02, basis: 'source', verify: 'TTF/NBP forward curves', ref: '§5.6', src: SRC.escalation, note: 'Owner 2026-11-07 (OPEN-QUESTIONS 232): World Bank outlook for 2026 and 2027, then the TYNDP 2026 path (2024 money), flat after 2040; applied as the ratio of the forecast in each year to the forecast in the year of the gas price\'s date. A number replaces it with a constant real rate. Both forecasts sit far below the price of November 2026 (TTF €85.6/MWh), so gas gets cheaper over time; a flag says so.' }),
      salvageFraction: rec('economics.salvageFraction', 0.5, 'of remaining book value when removed', { low: 0.2, high: 0.7, basis: 'judgement', ref: '§9.5' }),
      resaleShare: rec('economics.resaleShare', 0.6, 'share of the installed price that can be sold on (the machine itself)', { low: 0.45, high: 0.75, basis: 'judgement', ref: '§9.5', note: 'Judgement, 2026-12-23: a gas engine plant is about 60 % generating sets and 40 % building, foundations, pipework, electrical work and installation, which stay behind. The NOx clean-up and the contingency are not sold either. Applies to plant bought to bridge and removed when the grid arrives.' }),
      revenueExport: rec('economics.revenueExport', false, 'toggle', { basis: 'judgement', ref: '§5.6' }),
      // Work package 2 (OPEN-QUESTIONS 21 answered 2026-10-23 with Claude's recommendation): the evaluation period above
      // sets the score; these further periods are shown beside it (LCOE and NPV), from the same ledger rule.
      displayPeriods: rec('economics.displayPeriods', [10, 15], 'years, shown beside the scoring period', { basis: 'judgement', ref: '§5.6', note: 'Walkthrough 2026-10-21: several evaluation periods at once (for example 10, 15 and 20 years). The scoring period (economics.periodYears) sets the cost axis.' }),
    },
    weights: {
      cost: rec('weights.cost', 35, 'raw 0–100', { basis: 'judgement', ref: '§5.7' }),
      carbon: rec('weights.carbon', 25, 'raw 0–100', { basis: 'judgement', ref: '§5.7' }),
      ttp: rec('weights.ttp', 25, 'raw 0–100', { basis: 'judgement', ref: '§5.7' }),
      deliverability: rec('weights.deliverability', 15, 'raw 0–100', { basis: 'judgement', ref: '§5.7' }),
    },
    deliverability: {
      emergingPenalty: rec('deliverability.emergingPenalty', 15, 'points per 100 % share', { basis: 'judgement', ref: '§9.9' }),
      nascentPenalty: rec('deliverability.nascentPenalty', 40, 'points per 100 % share', { basis: 'judgement', ref: '§9.9' }),
      majorFlagPenalty: rec('deliverability.majorFlagPenalty', 8, 'points per major permitting flag', { basis: 'judgement', ref: '§9.9' }),
      minorFlagPenalty: rec('deliverability.minorFlagPenalty', 3, 'points per minor permitting flag', { basis: 'judgement', ref: '§9.9' }),
      // Owner's decision, 2026-11-08 (OPEN-QUESTIONS 244): a held plant whose permit outlook is "unlikely" costs the same as a major flag.
      unlikelyPermitPenalty: rec('deliverability.unlikelyPermitPenalty', 8, 'points per held plant whose permit outlook is unlikely', { basis: 'judgement', ref: '§9.9' }),
      // Realism rebuild (2026-11-11, OPEN-QUESTIONS 250): points taken off the buildability score.
      conditionPenalty: rec('deliverability.conditionPenalty', 6, 'points per named condition', { basis: 'judgement', ref: '§9.9', note: 'Judgement (OPEN-QUESTIONS 250): a condition is something another party must still agree. Six points each: at the default weights one condition weighs about as much as €4 to €7/MWh of LCOE in the four study runs of 2026-11-11 (the cost scale is relative to each run), so a much cheaper option with conditions still leads, and says what it rests on.' }),
      unlikelyPenalty: rec('deliverability.unlikelyPenalty', 30, 'points per test that says "unlikely"', { basis: 'judgement', ref: '§9.9', note: 'Judgement (OPEN-QUESTIONS 250). The points matter little: an option with an "unlikely" finding is tier C and ranks below every option of tier A or B whatever its score.' }),
      gasUnknownPenalty: rec('deliverability.gasUnknownPenalty', 10, 'points', { basis: 'judgement', ref: '§9.9' }),
      hydrogenPenalty: rec('deliverability.hydrogenPenalty', 10, 'points', { basis: 'judgement', ref: '§9.9' }),
      leadTimePenalty: rec('deliverability.leadTimePenalty', 5, 'points per technology', { basis: 'judgement', ref: '§9.9' }),
      leadTimeThresholdM: rec('deliverability.leadTimeThresholdM', 24, 'months procurement', { basis: 'judgement', ref: '§9.9' }),
      pooledBackupRisk: rec('deliverability.pooledBackupRisk', 'minor', 'minor / major', { basis: 'judgement', ref: '§9.9', note: "Client-perceived risk of backup pooled across the campus (OPEN-QUESTIONS 48, 2026-10-22): by default the same penalty as a minor permitting flag; the engineer can raise it to major for a project." }),
      siteFitPenalty: rec('deliverability.siteFitPenalty', false, 'toggle', { basis: 'judgement', ref: '§9.9', note: 'Off by default: the site-fit status has no effect on the deliverability or weighted score. On: the axis is labelled "Deliverability (incl. site fit)".' }),
      siteFitFlagsPenalty: rec('deliverability.siteFitFlagsPenalty', 10, 'points for "Fits with flags"', { basis: 'judgement', ref: '§9.9', note: 'Applies only when the site-fit penalty is on.' }),
      siteFitNoFitPenalty: rec('deliverability.siteFitNoFitPenalty', 25, 'points for "Does not fit"', { basis: 'judgement', ref: '§9.9', note: 'Applies only when the site-fit penalty is on.' }),
    },
    settings: {
      // Realism rebuild (2026-11-11; OPEN-QUESTIONS 247 onward, taken by Claude under the owner's carte blanche).
      realism: rec('settings.realism', !LEGACY_ENGINE, 'toggle', { basis: 'run setting', ref: '§7, §9, §11', note: 'On: buildings start when their power and standby are ready, plant is bought in step with the need, the consent step and the 2026 lead times set the programme, every option gets buildability tests and a tier, and the ranking puts options that are likely to be built first. Off: the engine as merged on 2026-11-11.' }),
      instantEquipment: rec('settings.instantEquipment', [], 'kinds of equipment', { basis: 'run setting', ref: '§9.8', dist: 'fixed', note: 'Owner, 2026-12-28: a what-if to see the best option for the size without supply chain limits. The kinds listed have no delivery time, whatever the size of the order; building time and consents still count. None by default.' }),
      deliveryRule: rec('settings.deliveryRule', 'proportional', '"proportional" | "queue"', { basis: 'run setting', ref: '§9.8', note: 'Owner, 2026-12-28 (OPEN-QUESTIONS 410): "Strictly proportional". proportional: the class delivery time stands for an order of settings.deliveryRefMW and grows and shrinks with the MW ordered, never below settings.deliveryMinM. queue: the class time covers the first 100 MW or so, then further units come at a steady pace.' }),
      deliveryRefMW: rec('settings.deliveryRefMW', DELIVERY.refMW, 'MW, the order the class delivery time stands for', { low: 50, high: 400, basis: 'judgement', ref: '§9.8', note: 'Owner, 2026-12-28: 100 MW. No source.' }),
      deliveryMinM: rec('settings.deliveryMinM', DELIVERY.minM, 'months, the shortest delivery of any order', { low: 3, high: 18, basis: 'judgement', ref: '§9.8', note: 'Owner, 2026-12-28: "100 MW, with a minimum wait" of 12 months. No source.' }),
      deliveryStandby: rec('settings.deliveryStandby', 'queue', '"queue" | "proportional": the rule for standby sets', { basis: 'run setting', ref: '§9.8', note: "Claude's reading, 2026-12-29, for the owner to confirm: standby sets stay on the steady pace. Every campus needs them for its whole load, so in strict proportion no campus of 800 MW could power all its buildings before about 15 years, with or without plant of its own." }),
      generationCap: rec('settings.generationCap', 2000, 'options', { basis: 'run setting', ref: '§7.2' }),
      // Work package 44 (owner's option B, OPEN-QUESTIONS 2; decisions A to E of 2026-12-08): the sizing search.
      sizingMethod: rec('settings.sizingMethod', LEGACY_SIZING ? 'menu' : 'search', '"search" | "menu"', { basis: 'run setting', ref: '§7.2, §8', note: 'search: the run screens the menu, then searches other sizes of the plant each of the best technology mixes sizes freely (solar and wind shares, battery power and hours, PPA coverage), and adds the best few sizes it finds for each mix; the menu’s options stay in the list as the cross-check (decision E). menu: the menu alone, as before work package 44.' }),
      searchCount: rec('settings.searchCount', 2000, 'sizes tried (count limit)', { basis: 'judgement', ref: '§7.2', note: 'A setting to be tuned (owner, 2026-12-08, decision C: a count limit, so the same inputs always give the same answer; the first value 2,000). The search tries at most this many sizes in a run; 0 turns the search off.' }),
      // Work package 23 (owner 2026-11-02, OPEN-QUESTIONS 153): screen every combination below this many, sample above it.
      screenAllBelow: rec('settings.screenAllBelow', SCREEN_ALL_DEFAULT, 'combinations', { basis: 'run setting', ref: '§7.2', note: 'A run screens every valid combination when there are no more than this many, and samples up to the generation cap above it; 0 always samples. Owner, 2026-11-02, after a trial in which the 2,000-option sample missed the best option on T1 and T3 (docs/research/local-search-trial-2026-11-02.md). The Node test suite sets 0 through ESTOOL_SCREEN_ALL_BELOW so its sampled reference runs keep their figures.' }),
      sampleAboveCap: rec('settings.sampleAboveCap', true, 'toggle', { basis: 'judgement', ref: '§7.2' }),
      gridHandling: rec('settings.gridHandling', 'unmet', '"unmet" | "exceedance"', { basis: 'judgement', ref: '§9.4', note: 'Show unmet load' }),
      runHourHandling: rec('settings.runHourHandling', 'flag', '"flag" | "respect"', { basis: 'judgement', ref: '§9.4', note: 'Flag only' }),
      costMetric: rec('settings.costMetric', 'lcoe', '"lcoe" | "npv"', { basis: 'judgement', ref: '§11' }),
      carbonMetric: rec('settings.carbonMetric', 'location', '"location" | "market" | "cfe"', { basis: 'judgement', ref: '§9.6' }),
      absoluteScaling: rec('settings.absoluteScaling', false, 'toggle', { basis: 'judgement', ref: '§11', note: 'Hook only in this slice.' }),
      rankCompliantFirst: rec('settings.rankCompliantFirst', false, 'toggle', { basis: 'judgement', ref: '§11', note: 'On: options whose resilience status is "Does not meet" rank after the others; scores do not change. Site fit does not count unless the site-fit ranking inputs, still Beta, are turned on (AC 27, 2026-10-22; Site tab out of Beta 2026-12-14).' }),
      hideDominated: rec('settings.hideDominated', false, 'toggle', { basis: 'judgement', ref: '§7.2 step 6' }),
      windSiteThresholdHa: rec('settings.windSiteThresholdHa', 20, 'ha', { basis: 'judgement', ref: '§8 C11' }),
      bridgeBessHours: rec('settings.bridgeBessHours', 24, 'h', { basis: 'judgement', ref: '§9.2' }),
      timelineMonths: rec('settings.timelineMonths', 120, 'months', { basis: 'run setting', ref: '§9.8', note: 'Time-to-power horizon.' }),
      rentalLeadMonths: rec('settings.rentalLeadMonths', 1, 'months', { low: 0, high: 6, basis: 'judgement', ref: '§9.8', note: 'Rented bridging plant is hired this many months before it is first needed (installation and commissioning), not from the month it could first arrive (known issue 15, work package 11). No source.' }),
      maxDispatchYears: rec('settings.maxDispatchYears', 15, 'years', { low: 1, high: 30, basis: 'run setting', ref: '§9.1', note: 'Upper limit on the distinct 8760-h dispatch years; each option is dispatched until nothing changes (full load after the last phase and its ramp, grid steps, plant changes) and the last year then repeats. Was 8 until work package 11 (known issue 17): a long programme repeated a part-built year. A run flag says when the limit cuts an option short.' }),
      // Work package 8 (OPEN-QUESTIONS 23, 2026-10-23): the screening tier is optional and off by default, because power
      // adequacy needs every hour. 'repDays' dispatches every option over representative days, then verifies the best
      // settings.verifyTop options with the full year and re-scores.
      screeningModel: rec('settings.screeningModel', 'full', '"full" | "repDays"', { basis: 'run setting', ref: '§9.1', note: 'OPEN-QUESTIONS 23: full-year hourly for every option by default; representative days (the design day, the dearest day and three clustered typical days per month, about 50 days) as an optional faster screening.' }),
      repDaysPerMonth: rec('settings.repDaysPerMonth', 3, 'typical days a month (plus the dearest day and the design day)', { low: 1, high: 6, basis: 'run setting', ref: '§9.1', note: 'Screening model: the days of each month are grouped into this many clusters on price, solar, wind, grid carbon and temperature; each cluster is represented by its most central day, weighted by its size.' }),
      verifyTop: rec('settings.verifyTop', 10, 'options verified with the full year', { low: 1, high: 50, basis: 'run setting', ref: '§9.1', note: 'OPEN-QUESTIONS 23: the best-ranked options re-run hour by hour when the screening model is on.' }),
      autonomyBasis: rec('settings.autonomyBasis', 'critical load', '', { basis: 'judgement', ref: '§9.2' }),
      layoutCellM: rec('settings.layoutCellM', 2, 'm raster cell', { basis: 'run setting', ref: '§10.4', note: 'Auto-layout raster cell size; chosen for the §17 layout timing, not from a source.' }),
      layoutCellLargeM: rec('settings.layoutCellLargeM', 5, 'm raster cell (large sites)', { basis: 'run setting', ref: '§10.4' }),
      // Work package 13 (OPEN-QUESTIONS 83, 2026-10-24): the Site tab is Beta and out of the ranking, so a large campus is not
      // laid out option by option in the run unless site fit can change the ranking; the Site tab lays out on demand.
      siteLayoutScope: rec('settings.siteLayoutScope', 'auto', '"auto" | "all"', { basis: 'run setting', ref: '§10.4', note: 'auto: every option is laid out unless the layout work is above settings.siteLayoutWorkLimit and site fit cannot change the ranking (site-fit penalty and compliant-first ranking off); then options are laid out when the Site tab shows them. all: every option, always.' }),
      siteLayoutWorkLimit: rec('settings.siteLayoutWorkLimit', 20000000, 'block² (ground blocks squared, summed over the options)', { low: 1000000, high: 100000000, basis: 'judgement', ref: '§10.4', note: 'T1 (14 ha, 25 MW buildings, about 21 blocks an option): about 1 million, laid out in 5 s. Pego (150 ha, nine 100 MW buildings, about 230 blocks an option): about 105 million, 9 minutes on one core (2026-10-24).' }),
      layoutLargeSiteHa: rec('settings.layoutLargeSiteHa', 50, 'ha gross site area above which the large cell is used', { basis: 'run setting', ref: '§10.4' }),
    },
  };
  // Phasing default: 1 phase, 100 % at grid full-connection date (§5.3). null = follow the rule.
  // Existing plant near the site, leased (work package 12, OPEN-QUESTIONS 78–82): off unless ticked; the plant's size
  // and date have no default and must be entered.
  inputs.existing = {
    include: rec('existing.include', false, 'toggle', { basis: 'judgement', ref: '§5.4', note: 'Off unless the engineer enters an existing plant near the site (work package 12).' }),
    name: rec('existing.name', 'Existing plant', '', { basis: 'judgement', ref: '§5.4' }),
    type: rec('existing.type', 'ccgt', 'ccgt / ocgt / engines', { basis: 'judgement', ref: '§5.4', note: 'Sets the efficiency, minimum stable load and variable O&M unless entered.' }),
    units: rec('existing.units', null, 'units', { basis: 'judgement', ref: '§5.4', note: 'No default: enter the units the owner offers. Used exactly, with no redundancy added.' }),
    unitMW: rec('existing.unitMW', null, 'MW per unit', { basis: 'judgement', ref: '§5.4', note: 'No default: net output per unit at site conditions.' }),
    availableDate: rec('existing.availableDate', null, 'YYYY-MM', { basis: 'judgement', ref: '§5.4', note: 'Empty = available from the analysis start (the plant exists). The month the lease and the connection to the campus can be ready.' }),
    eff: rec('existing.eff', null, 'electrical efficiency', { basis: 'judgement', ref: '§5.4', note: 'Empty = by type.' }),
    msl: rec('existing.msl', null, 'fraction of one unit', { basis: 'judgement', ref: '§5.4', note: 'Empty = by type.' }),
    vomPerMWh: rec('existing.vomPerMWh', null, '€/MWh', { basis: 'judgement', ref: '§5.4', note: 'Empty = by type.' }),
    leasePerKWMonth: rec('existing.leasePerKWMonth', 6, '€/kW/month', { low: 3, high: 9, basis: 'judgement', ref: '§5.4', note: 'Capacity payment for the lease, paid from a month before the plant is first needed (settings.rentalLeadMonths). Assumed in the Pego study (2026-10-24); replace with the owner\'s offer.' }),
    linkCapex: rec('existing.linkCapex', 0, '€', { basis: 'judgement', ref: '§5.4', note: 'One-off: the connection from the plant to the campus (lines, bays). Booked when the lease starts.' }),
    // Work package 19: optional closure year; with it the plant's grid connection can be taken over (OPEN-QUESTIONS 120).
    closeYear: rec('existing.closeYear', null, 'year', { basis: 'judgement', ref: '§5.4', note: 'Empty = the plant runs for the whole study and its grid connection is not offered.' }),
    // Work package 19 (OPEN-QUESTIONS 119–121): bought and taken-over values of the manual plant; empty = the plant defaults (plants.*).
    buyPerKW: rec('existing.buyPerKW', null, '€/kW', { basis: 'judgement', ref: '§5.4', note: 'Empty = plants.buyPerKW.' }),
    refurbPerKW: rec('existing.refurbPerKW', null, '€/kW', { basis: 'judgement', ref: '§5.4', note: 'Empty = plants.refurbPerKW.' }),
    fomPerKW: rec('existing.fomPerKW', null, '€/kW/yr', { basis: 'judgement', ref: '§5.4', note: 'Empty = plants.fomPerKW.' }),
    buyExtraYears: rec('existing.buyExtraYears', null, 'years', { basis: 'judgement', ref: '§5.4', note: 'Empty = plants.buyExtraYears.' }),
    takeoverMW: rec('existing.takeoverMW', null, 'MW', { basis: 'judgement', ref: '§5.4', note: 'Empty = the plant\'s output.' }),
    takeoverCostPerMW: rec('existing.takeoverCostPerMW', null, '€/MW', { basis: 'judgement', ref: '§5.4', note: 'Empty = plants.takeoverCostFrac × the extra-high-voltage connection rate.' }),
    takeoverLagMonths: rec('existing.takeoverLagMonths', null, 'months', { basis: 'judgement', ref: '§5.4', note: 'Empty = plants.takeoverLagMonths.' }),
  };
  // Technologies ticked into existence (work package 31, OPEN-QUESTIONS 181, 182).
  inputs.techs = rec('techs', LEGACY_ADDERS ? null : Object.fromEntries(TECH_TICKS.map(([k, , on]) => [k, on])), 'technologies ticked into the search', { basis: 'judgement', ref: '§8', note: 'Owner, 2026-11-07 (OPEN-QUESTIONS 181, 182): a starter set ticked (grid, backup gensets, on-site gas engines, solar, battery); every other technology one click away.' });
  // The engineer's equipment figures (work package 36, OPEN-QUESTIONS 267): none by default.
  inputs.equipment = rec('equipment', {}, 'the engineer\'s equipment figures { class: { figure: value } }', { basis: 'judgement', ref: '§6', note: 'Owner 2026-11-13 (OPEN-QUESTIONS 267): every figure of each equipment class can be changed in the Equipment section (folded shut by default); each shows its default and source, and a changed figure is flagged on every option that uses it as the engineer\'s value.' });
  // The Site tab's building designer (work package 43, OPEN-QUESTIONS 291 to 297): the building type and the engineer's
  // values. Space planning only (row 296): normalizeInputs leaves it out, so no run reads it and changing it needs no run.
  inputs.siteDesign = rec('siteDesign', { type: 'cloud', values: {} }, 'the Site tab\'s building design { type, values }', { basis: 'judgement', ref: '§10.7', note: 'Cloud (air-cooled) by default, with the preset\'s values; the AI (liquid-cooled) preset is one choice away (OPEN-QUESTIONS 293). Each value has its own source record in the Site tab (engine/building.js, checked against its source on 2026-12-10, OPEN-QUESTIONS 294). It changes no result.' });
  // The site picture (owner, 2026-12-14, OPEN-QUESTIONS 310): a satellite picture under the site plans, to trace the
  // boundary on. A drawing aid only: normalizeInputs leaves it out, so no run reads it. None by default.
  inputs.siteImage = rec('siteImage', null, 'the site picture under the site plans { src, w, h, mPerPx, centre, rotDeg, opacity, scaleSet }', { basis: 'judgement', ref: '§10.7', note: 'None by default. The engineer uploads a picture (a satellite view or a Google Earth screenshot) and sets its scale; it is kept with the study and read by no run (owner, 2026-12-14).' });
  // The engineer's comments on flags (work package 27, OPEN-QUESTIONS 170–176): applied after the run, no re-run.
  inputs.flagNotes = rec('flagNotes', { byOption: {}, byType: {} }, 'comments on flags { byOption, byType }', { basis: 'judgement', ref: '§15', note: 'None by default. A comment can mark a flag mitigated and lower its severity; a lowered permitting flag changes the deliverability score (OPEN-QUESTIONS 172–174).' });
  // Ireland's de-rating factors (work package 26, OPEN-QUESTIONS 213): the bundled T-4 table unless the engineer
  // overrides a factor (gas, storage, wind, solar).
  inputs.ireland = { derating: rec('ireland.derating', {}, 'factor overrides { gas, storage, wind, solar }', { basis: 'source', ref: '§5.4', note: 'Empty = the latest T-4 capacity auction table bundled with the release (SEMO 2030/31, 4 August 2026).' }) };
  // Existing gas plants from the bundled list (work package 19, OPEN-QUESTIONS 116–123): found automatically; the
  // engineer's corrections are kept per list entry (edits[<id>] = { include, name, type, mw, units, unitMW, firstYear,
  // closeYear, eff, msl, vomPerMWh, leasePerKWMonth, buyPerKW, refurbPerKW, fomPerKW, linkCapex, takeoverMW,
  // takeoverCostPerMW, split }).
  inputs.plants = {
    auto: rec('plants.auto', true, 'toggle', { basis: 'judgement', ref: '§5.4', note: 'Owner, 2026-10-31 (OPEN-QUESTIONS 118): every gas plant of 50 MW or more within 10 km enters the analysis. Off = the bundled list is not read.' }),
    // Work package 28 (owner 2026-11-07, OPEN-QUESTIONS 156, 158, 179): no plant enters the first run; the results offer
    // the plants found near the site in a drop box, and a plant picked there joins the next run with every use. A study
    // saved before work package 28 has no list (undefined): every nearby plant stays in, as it was saved.
    ticked: rec('plants.ticked', [], 'ids of the nearby plants ticked into the analysis', { basis: 'judgement', ref: '§5.4', note: 'Owner, 2026-11-07 (OPEN-QUESTIONS 156, 158): the first run leaves existing plants out; the engineer picks a plant from the drop box on the results.' }),
    // Work package 30 (owner 2026-11-07, OPEN-QUESTIONS 196): renewable plants near the site, no default size or distance.
    renewables: rec('plants.renewables', [], 'nearby renewable plants ticked into the analysis (snapshots: id, name, type, MW, km)', { basis: 'judgement', ref: '§5.4', note: 'Work package 33 (OPEN-QUESTIONS 195, 243): ticked on the results; each adds its uses to choice C23.' }),
    renewEdits: rec('plants.renewEdits', {}, 'uses and corrections per renewable plant', { basis: 'judgement', ref: '§5.4', note: 'Supply contract price (fixed, or wholesale ± an adder), purchase price, rent, route, surplus shares; every value blank by default.' }),
    renewMinMW: rec('plants.renewMinMW', null, 'MW, smallest renewable plant listed (blank = none listed)', { basis: 'judgement', ref: '§5.4', note: 'Owner, 2026-11-07 (OPEN-QUESTIONS 196): the engineer sets both the size and the distance, with no default; no renewable plant appears until both are entered. The bundled list holds plants of 5 MW or more (OPEN-QUESTIONS 240).' }),
    renewRadiusKm: rec('plants.renewRadiusKm', null, 'km from the site (blank = none listed)', { basis: 'judgement', ref: '§5.4', note: 'Owner, 2026-11-07 (OPEN-QUESTIONS 196).' }),
    // Realism rebuild (2026-11-11, OPEN-QUESTIONS 250): an agreement in principle with a nearby plant's owner.
    agreed: rec('plants.agreed', {}, 'plant id → true when its owner has agreed in principle', { basis: 'judgement', ref: '§9.9', note: 'Empty: every option that leases, buys or contracts a nearby plant, or takes over its grid connection, carries the condition "agreement with the plant\'s owner". Tick a plant to remove it.' }),
    importConfirmed: rec('plants.importConfirmed', {}, 'plant id → true when the grid operator has confirmed that the campus can import on the plant\'s connection', { basis: 'judgement', ref: '§9.9', note: 'Empty: every option that takes over a nearby plant\'s grid connection carries the finding "import right on the plant\'s connection": a condition, or unlikely where the country research found the route closed (Spain, Portugal, Great Britain, Ireland, Norway). Tick a plant to remove it.' }),
    edits: rec('plants.edits', {}, 'corrections per plant', { basis: 'judgement', ref: '§5.4', derived: true, note: 'Empty = the values of the bundled list and the defaults, each flagged with its source.' }),
  };
  // Measured hourly weather (owner 2026-10-30, OPEN-QUESTIONS 106–107): an uploaded EPW file or a NOAA station year.
  // None = the synthetic country profile. The arrays are 8,760 hourly values in °C to 0.1 (engine/weather.js).
  inputs.weather = {
    source: rec('weather.source', 'none', 'none / epw / station', { basis: 'judgement', ref: '§9.3', note: 'none: the synthetic country temperatures (indicative — unverified). epw: a file the engineer uploads. station: the nearest bundled NOAA station (Windows program only, OPEN-QUESTIONS 114; built 2026-10-31).' }),
    // Every key a weather object can carry, so study files keep them all (R3 M1).
    id: null, auto: null, name: null, country: null, file: null, lat: null, lon: null, elevationM: null, years: null, dataSource: null,
    dryBulb: null, wetBulb: null, designDB: null, designWB: null, designDB50: null, designWB50: null, designKind: null, designBasis: null,
    design04DB: null, design04WB: null, readingIntervalH: null, humidityAssumedHours: null, notes: null,
  };
  inputs.load.phases = rec('load.phases', null, 'list of {itMW, date}', { basis: 'judgement', derived: true, ref: '§5.3', note: 'null = 1 phase, 100 % of IT at the grid full-connection date' });
  // Work package 45, item 5 (owner, 2026-12-15, OPEN-QUESTIONS 316): the number of data centre buildings sets the
  // phasing by itself, one phase per building, each with the IT load divided by the number of buildings. A tick box
  // (load.phasesByHand) lets the engineer edit the table instead. See phasingMode and autoPhases below.
  inputs.load.buildings = rec('load.buildings', null, 'data centre buildings (blank = 1)', { basis: 'judgement', derived: true, ref: '§5.3', note: 'Blank = one building. Each building is one phase with an equal share of the IT load.' });
  inputs.load.firstBuildingDate = rec('load.firstBuildingDate', null, 'YYYY-MM (blank = the grid full-connection date)', { basis: 'judgement', derived: true, ref: '§5.3', note: 'Blank = the grid full-connection date, as the single default phase.' });
  inputs.load.buildingGapMonths = rec('load.buildingGapMonths', 6, 'months from one building to the next', { low: 3, high: 12, basis: 'judgement', ref: '§5.3', note: "The launch study's spacing (one building every six months)." });
  inputs.load.phasesByHand = rec('load.phasesByHand', null, 'true = the phasing table is edited by hand', { basis: 'judgement', derived: true, ref: '§5.3', note: 'Blank = automatic, unless a phasing table from before this input exists.' });
  // Choice states: null = default state (§8 table), which may follow other inputs (C6, C7, C11, C15).
  inputs.choices = {};
  for (const c of CHOICES) inputs.choices[c.id] = null;
  return inputs;
}

// Work package 45, item 5 (OPEN-QUESTIONS 316): the phasing is automatic unless the engineer ticks "Edit the phases by
// hand". A study saved before the number of buildings existed, with its own phasing table, keeps that table (by hand).
export const MAX_BUILDINGS = 20;
const YM_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
export function phasingMode(load) {
  const L = load || {};
  const table = Array.isArray(L.phases) && L.phases.length > 0;
  if (L.phasesByHand === true) return table ? 'hand' : 'auto';
  if (L.phasesByHand === false) return 'auto';
  return table && (L.buildings == null || L.buildings === '') ? 'hand' : 'auto';
}
// The number of buildings the automatic phasing uses: the entered number, whole, from 1 to MAX_BUILDINGS (blank = 1).
export function buildingCount(load) {
  const n = Math.round(Number(load && load.buildings));
  return Number.isFinite(n) && n >= 1 ? Math.min(MAX_BUILDINGS, n) : 1;
}
// One phase per building: the IT load shared equally, the first building at its date (blank = the grid full-connection
// date) and each next one the gap later. itMW and the grid date must already be resolved.
export function autoPhases(load, grid) {
  const n = buildingCount(load);
  const first = load && typeof load.firstBuildingDate === 'string' && YM_RE.test(load.firstBuildingDate) ? load.firstBuildingDate : grid.fullDate;
  const g = Number(load && load.buildingGapMonths);
  const gap = Number.isFinite(g) && g >= 0 ? Math.round(g) : 6;
  const it = Number(load.itMW) / n;
  return Array.from({ length: n }, (_, i) => ({ itMW: it, date: addMonths(first, gap * i) }));
}

// Resolve derived defaults (phases, choice default states) into a fully specified copy.
// The engine always runs on normalised inputs; the UI keeps null for "at default".
export function normalizeInputs(inputs) {
  // The site picture (OPEN-QUESTIONS 310) is a drawing aid, left out before the copy: it can be a few megabytes.
  const { siteImage, ...lean } = inputs;
  void siteImage;
  const out = JSON.parse(JSON.stringify(lean));
  resolveUnknowns(out);
  // The Site tab's building design is space planning only (work package 43, OPEN-QUESTIONS 296): no run reads it, the
  // input hash leaves it out, and a saved study keeps its result record when only the design changed.
  delete out.siteDesign;
  // Work package 45, item 5: the automatic phasing (one phase per building) unless the table is edited by hand. With no
  // number of buildings and no table this is the single phase at the grid full-connection date, as before. The inputs
  // that make the automatic phasing are then left out of the copy: the run reads the phases, so two studies with the
  // same phases have the same input hash (and a study saved before this input keeps its hash).
  if (phasingMode(out.load) === 'auto') out.load.phases = autoPhases(out.load, out.grid);
  for (const k of ['buildings', 'firstBuildingDate', 'buildingGapMonths', 'phasesByHand']) delete out.load[k];
  // Site area: a valid boundary polygon sets it (§5.2 "R (one of)"); otherwise the entered area is used
  // with the aspect ratio. areaFromBoundary records which one applies (the C11 wind default and the
  // sizing area budget read site.areaHa).
  out.site.areaFromBoundary = false;
  const b = boundaryAreaHa(out.site.boundary);
  if (b != null) { out.site.areaHa = b; out.site.areaFromBoundary = true; }
  out.requirements.landTakeCeilingHa = out.requirements.landTakeCeilingHa ?? null;
  // Inputs saved before work package 12 have no existing plant.
  out.existing = { include: false, name: 'Existing plant', type: 'ccgt', units: null, unitMW: null, availableDate: null, eff: null, msl: null, vomPerMWh: null, leasePerKWMonth: 6, linkCapex: 0, closeYear: null, buyPerKW: null, refurbPerKW: null, fomPerKW: null, buyExtraYears: null, takeoverMW: null, takeoverCostPerMW: null, takeoverLagMonths: null, ...(out.existing || {}) };
  // Inputs saved before work package 19 have no plant list settings: the list is read (OPEN-QUESTIONS 118).
  out.plants = { auto: true, edits: {}, ...(out.plants || {}) };
  // Inputs saved before work package 24 have no per-MW charge settings: unticked.
  out.grid = { realPrices: false, flexInclude: false, flexDate: null, flexEarlierM: 24, flexFirmMW: null, flexHours: 50, perMWInclude: false, perMWCharge: 'by country', lumpSumPerYear: 'by country', flatLoadDiscount: false, dcReducedRate: false, gbFeeInclude: false, gbFeePerMW: null, ...out.grid };
  out.ireland = { derating: {}, ...(out.ireland || {}) };
  out.flagNotes = { byOption: {}, byType: {}, ...(out.flagNotes || {}) };
  // Inputs saved before work package 36 have no equipment figures: the defaults.
  if (!out.equipment || typeof out.equipment !== 'object' || Array.isArray(out.equipment)) out.equipment = {};
  if (out.plants) { if (!Array.isArray(out.plants.renewables)) out.plants.renewables = []; if (!out.plants.renewEdits) out.plants.renewEdits = {}; }
  // Inputs saved before the weather work have none: the synthetic profile.
  if (!out.weather || typeof out.weather !== 'object') out.weather = { source: 'none' };
  // Inputs saved before the realism rebuild (2026-11-11): the rebuild is on, with the default tests and allowances.
  if (out.settings.realism === undefined || out.settings.realism === null) out.settings.realism = !LEGACY_ENGINE;
  // Inputs saved before work package 44: the sizing search with its first count limit.
  if (out.settings.sizingMethod !== 'search' && out.settings.sizingMethod !== 'menu') out.settings.sizingMethod = LEGACY_SIZING ? 'menu' : 'search';
  { const n = Number(out.settings.searchCount); out.settings.searchCount = out.settings.searchCount === null || out.settings.searchCount === undefined || out.settings.searchCount === '' || !Number.isFinite(n) ? 2000 : Math.max(0, Math.min(20000, Math.round(n))); }
  out.requirements = { eiaMWth: 300, eiaAllowanceM: 18, dcoMWe: 50, dcoAllowanceM: 30, limitedRunHours: 500, lateAllowanceM: 24, tenantDate: null, latePastWeight: 1, ownedBridgeUnlikelyMW: 600, transformerLeadM: 30, transformersOrdered: false, transformerPlantMW: 100, standbyOrderAtRisk: false, delayValuePerMWMonth: null, rentalConditionM: 24, rentalUnlikelyM: 60, rentalAbsurdM: 120, rentalConditionMW: 100, rentalUnlikelyMW: 300, rentalExtraMonths: 2, unitCountCondition: 60, unitCountUnlikely: 800, ownedShortUseM: 36, ...out.requirements };
  out.deliverability = { conditionPenalty: 6, unlikelyPenalty: 30, ...out.deliverability };
  // Inputs saved before work package 50.
  if (out.utilities.ppaPrice === undefined) out.utilities.ppaPrice = null;
  out.economics = { powerPriceLink: false, powerPriceLinkShare: null, resaleShare: 0.6, ...out.economics };
  // Saved before 2026-12-28 a row also held months of delivery, which go by the number of units now.
  out.economics.orderSizes = Array.isArray(out.economics.orderSizes) ? out.economics.orderSizes.map((x) => (Array.isArray(x) ? x.slice(0, 2) : x)) : ORDER_SIZES.map((x) => x.slice());
  out.settings.instantEquipment = instantKinds(out).map((x) => x[0]);
  if (out.settings.deliveryRule !== 'queue') out.settings.deliveryRule = 'proportional';
  if (out.settings.deliveryStandby !== 'proportional') out.settings.deliveryStandby = 'queue';
  for (const [k, d] of [['deliveryRefMW', DELIVERY.refMW], ['deliveryMinM', DELIVERY.minM]]) if (!finiteNum(out.settings[k]) || Number(out.settings[k]) < 0 || (k === 'deliveryRefMW' && !(Number(out.settings[k]) > 0))) out.settings[k] = d;
  if (out.utilities.gasCapacityMWth === undefined) out.utilities.gasCapacityMWth = null;
  if (out.site.natureSiteKm === undefined) out.site.natureSiteKm = null;
  // Agreements with the owners of nearby plants (OPEN-QUESTIONS 250): none unless ticked.
  if (!out.plants.agreed || typeof out.plants.agreed !== 'object') out.plants.agreed = {};
  if (!out.plants.importConfirmed || typeof out.plants.importConfirmed !== 'object') out.plants.importConfirmed = {};
  out.choices = out.choices || {};
  for (const c of CHOICES) {
    if (!out.choices[c.id]) out.choices[c.id] = defaultChoiceState(c.id, out);
  }
  return out;
}

// The line past which lateness counts for more (owner, 2026-12-28, OPEN-QUESTIONS 409 and 413), in months after a building's
// planned date: from the tenant's date for the first building when one is entered, otherwise the latest acceptable start.
export function lateLineOf(inputs) {
  const q = (inputs && inputs.requirements) || {}, ph = inputs && inputs.load && Array.isArray(inputs.load.phases) ? inputs.load.phases : [];
  if (q.tenantDate && /^\d{4}-\d{2}$/.test(q.tenantDate) && ph.length) {
    const first = ph.map((p) => p.date).filter(Boolean).sort()[0];
    if (first) return Math.max(0, monthsBetween(first, q.tenantDate));
  }
  return Math.max(0, q.lateAllowanceM ?? 24);
}
export const lateLineText = (inputs) => (inputs.requirements && inputs.requirements.tenantDate ? `the tenant's date (${inputs.requirements.tenantDate} for building 1, ${lateLineOf(inputs)} months after its planned date)` : `the latest acceptable start (${lateLineOf(inputs)} months)`);

// Knowledge levels (work package 2, §5): fill the IT load and the grid values the engineer left blank, and record
// each one, with how it was set, in out.assumedInputs (path → sentence) for the "assumed default" flags. Idempotent:
// a second pass sees the filled values and keeps the record of the first.
function resolveUnknowns(out) {
  const A = { ...(out.assumedInputs || {}) };
  const L = out.load, G = out.grid;
  const areaHa = boundaryAreaHa(out.site.boundary) ?? Number(out.site.areaHa);
  const blank = (x) => x == null || x === '' || (typeof x === 'number' && !Number.isFinite(x));
  const byHand = phasingMode(L) === 'hand';
  if (blank(L.itMW)) {
    const sumPh = byHand ? L.phases.reduce((s, p) => s + (Number(p.itMW) || 0), 0) : 0;
    if (sumPh > 0) {
      L.itMW = sumPh;
      A['load.itMW'] = `the sum of the phases entered, ${round1(sumPh)} MW`;
    } else {
      const dens = Number(L.densityKWm2) > 0 ? Number(L.densityKWm2) : 1.5;
      const cov = L.estimateCoverage ?? 0.35, storeys = L.storeys || 1, gu = L.grossUp || 1;
      const mw = Math.max(1, (areaHa * 10000 * cov * storeys / gu) * dens / 1000);
      L.itMW = Math.round(mw * 10) / 10;
      A['load.itMW'] = `estimated from the site area: ${round1(areaHa)} ha × ${Math.round(cov * 100)} % coverage × ${storeys} storey${storeys === 1 ? '' : 's'} ÷ gross-up ${gu} × ${dens} kW/m² = ${L.itMW} MW`;
    }
  }
  // Maximum demand entered in MW (work package 31; owner 2026-11-07, OPEN-QUESTIONS 186, 187): the maximum PUE is worked
  // out as demand ÷ IT load. The engineer chooses which of the two is entered, so the two cannot disagree (OPEN-QUESTIONS
  // 241).
  if (L.maxDemandBasis === 'mw' && Number(L.maxDemandMW) > 0 && L.itMW > 0) {
    L.pueMax = Math.round((Number(L.maxDemandMW) / L.itMW) * 1000) / 1000;
    A['load.pueMax'] = `worked out from the maximum demand entered: ${round1(Number(L.maxDemandMW))} MW ÷ IT load ${round1(L.itMW)} MW = ${L.pueMax}`;
  }
  const start = out.project.analysisStart;
  if (blank(G.fullDate)) { G.fullDate = addMonths(start, G.unknownFullMonths ?? 48); A['grid.fullDate'] = `not known: analysis start + ${G.unknownFullMonths ?? 48} months = ${G.fullDate}`; }
  if (blank(G.fullMW)) {
    // Work package 50 (decision 15): the peak demand of the campus, rounded up so that rounding leaves no shortfall. The old
    // default of 1.4 in a saved study was never on a screen, so it is read as "not entered".
    const ratio = G.unknownFullPerITMW;
    if (realismOn(out) && (blank(ratio) || Number(ratio) === OLD_GRID_RATIO)) {
      const pue = Number(L.pueMax) > 0 ? Number(L.pueMax) : 1.5, other = Number(L.ancillaryFrac) || 0;
      G.fullMW = Math.ceil(L.itMW * (pue + other) * 10 - 1e-6) / 10;
      A['grid.fullMW'] = `not known: the campus's own peak demand, IT load ${round1(L.itMW)} MW × maximum PUE ${pue}${other > 0 ? ` plus ${Math.round(other * 1000) / 10} % other load` : ''} = ${G.fullMW} MW`;
    } else {
      G.fullMW = Math.round(L.itMW * (ratio ?? OLD_GRID_RATIO) * 10) / 10;
      A['grid.fullMW'] = `not known: IT load ${round1(L.itMW)} MW × ${ratio ?? OLD_GRID_RATIO} = ${G.fullMW} MW`;
    }
  }
  if (blank(G.nowMW)) { G.nowMW = G.unknownNowMW ?? 0; A['grid.nowMW'] = `not known: ${G.nowMW} MW before the full connection`; }
  if (!byHand && blank(L.buildings) && blank(L.firstBuildingDate)) A['load.phases'] = `one phase, ${round1(L.itMW)} MW at the grid full-connection date ${G.fullDate}`;
  out.assumedInputs = A;
  return out;
}
const round1 = (x) => Math.round(Number(x) * 10) / 10;
const OLD_GRID_RATIO = 1.4; // MW of grid per MW of IT when not known, before work package 50

// Area (ha) of a site boundary given as { points: [[lat, lon], …] }, or null if it is missing or invalid.
export function boundaryAreaHa(boundary) {
  if (!boundary || !Array.isArray(boundary.points) || boundary.points.length < 3) return null;
  const pts = boundary.points.filter((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]));
  if (pts.length < 3) return null;
  const [la, lo] = meanLatLon(pts);
  const P = makeProjection(la, lo);
  const v = validateRing(pts.map(P.toXY));
  return v.ok ? v.area / 10000 : null;
}

// T1 reference project (§21): 100 MW IT, 4 × 25 MW phases, 15 ha, grid 20 MW now, 120 MW in 30 months.
// Phase dates are not given by the brief; months 18/30/42/54 from start are used (recorded in BUILD-NOTES).
export function referenceT1(opts = {}) {
  const inputs = buildDefaultInputs(opts);
  const s = inputs.project.analysisStart;
  inputs.project.name = 'T1 reference (example)';
  // Entered values of the T1 example (required before work package 2).
  inputs.load.itMW = T1_EXAMPLE.itMW;
  inputs.grid.nowMW = T1_EXAMPLE.gridNowMW;
  inputs.grid.fullMW = T1_EXAMPLE.gridFullMW;
  inputs.grid.fullDate = addMonths(s, T1_EXAMPLE.gridFullMonthsFromStart);
  inputs.utilities.gasAvailable = 'Yes';
  inputs.load.phases = [18, 30, 42, 54].map((m) => ({ itMW: 25, date: addMonths(s, m) }));
  // The T1 example ticks a hybrid PPA at 100 % (OPEN-QUESTIONS 49), so the PPA rules stay exercised.
  inputs.utilities.ppaInclude = true;
  inputs.utilities.ppaType = 'hybrid';
  inputs.utilities.ppaCoverage = 100;
  return inputs;
}

// The study the app opens with (owner, 2026-12-13): ten buildings of 125 MW IT each (1,250 MW), a grid of about 750 MW,
// in the UK (the T1 location). The owner's values are set here; the gaps are filled as follows. Grid now 100 MW, against
// the T1 example's 20 of 100; grid full 750 MW at month 36 (T1: 120 at month 30); one building per phase, every six months
// from month 18 (last at month 72); 170 ha of site (about 7.4 MW per hectare, inside the 3.4 to 11.6 the Site tab checks
// against); gas available and the hybrid PPA at 100 %, as in the T1 example. Everything else keeps its default.
export const LAUNCH_STUDY_NAME = 'Launch example: 10 × 125 MW, UK';
export function launchStudy(opts = {}) {
  const inputs = buildDefaultInputs(opts);
  const s = inputs.project.analysisStart;
  inputs.project.name = LAUNCH_STUDY_NAME;
  inputs.project.lat = REQUIRED_EXAMPLE['project.lat'];
  inputs.project.lon = REQUIRED_EXAMPLE['project.lon'];
  inputs.site.areaHa = 170;
  inputs.load.itMW = 1250;
  // Work package 45, item 5: the same ten phases, now set by the number of buildings (automatic phasing): ten buildings,
  // the first 18 months after the start, then one every six months.
  inputs.load.buildings = 10;
  inputs.load.firstBuildingDate = addMonths(s, 18);
  inputs.load.buildingGapMonths = 6;
  inputs.load.phasesByHand = false;
  inputs.grid.nowMW = 100;
  inputs.grid.fullMW = 750;
  inputs.grid.fullDate = addMonths(s, 36);
  inputs.utilities.gasAvailable = 'Yes';
  inputs.utilities.ppaInclude = true;
  inputs.utilities.ppaType = 'hybrid';
  inputs.utilities.ppaCoverage = 100;
  return inputs;
}

// The launch study's gap values (OPEN-QUESTIONS 306): the values Claude chose where the owner gave none. They differ
// from the registry defaults, so without this the inputs showed them as if the engineer had entered them (Sonnet review
// N-11 (d), 2026-12-18; CLAUDE.md: every value the engineer did not enter is flagged, with its source). While the study
// is still the launch example (its name unchanged) and a value is still as launchStudy set it, the inputs panel tags
// it "example value" with this source. Display only: no option, flag, figure or PDF page reads it.
const LAUNCH_GAPS = {
  'site.areaHa': '170 ha of site (about 7.4 MW of IT a hectare)',
  'grid.nowMW': '100 MW of grid now',
  'grid.fullDate': 'the full grid connection at month 36 of the analysis',
  'load.phases': 'the phase dates: one building a phase, every six months from month 18 (the ten buildings of 125 MW are the owner\'s)',
  'utilities.gasAvailable': 'gas available, as in the T1 example',
  'utilities.ppaInclude': 'an offsite PPA included, as in the T1 example (its type, hybrid, and its coverage, 100 %, are the defaults, with their own rings)',
};
// Since work package 45 the launch study's phase dates come from the automatic phasing (the number of buildings, the
// first building date and the gap), so its "load.phases" tag stays only while those are still the study's own too.
const LAUNCH_GAP_ALSO = { 'load.phases': ['load.phasesByHand', 'load.buildings', 'load.firstBuildingDate', 'load.buildingGapMonths'] };
const launchRefs = new Map(); // the launch study by analysis start (its dates count from it)
export function launchGapSource(inputs, path) {
  if (!inputs || !inputs.project || inputs.project.name !== LAUNCH_STUDY_NAME || !LAUNCH_GAPS[path]) return null;
  const s = inputs.project.analysisStart;
  let ref = launchRefs.get(s);
  if (!ref) { ref = launchStudy({ analysisStart: s }); launchRefs.set(s, ref); }
  for (const q of [path, ...(LAUNCH_GAP_ALSO[path] || [])]) if (JSON.stringify(getPath(inputs, q)) !== JSON.stringify(getPath(ref, q))) return null;
  return `Example value, not entered: ${LAUNCH_GAPS[path]}. Claude chose it to fill a gap in the owner's launch study (OPEN-QUESTIONS 306, for the owner to confirm); replace it with the site's value.`;
}
export const LAUNCH_GAP_PATHS = Object.freeze(Object.keys(LAUNCH_GAPS));

export function referenceT3(opts = {}) {
  const inputs = referenceT1(opts);
  inputs.project.name = 'T3 no grid (example)';
  inputs.grid.nowMW = 0;
  inputs.grid.fullMW = 0;
  inputs.grid.fullDate = addMonths(inputs.project.analysisStart, 60);
  return inputs;
}

// T2 tight site (§21): as T1 on 6 ha with a 15 m height limit.
export function referenceT2(opts = {}) {
  const inputs = referenceT1(opts);
  inputs.project.name = 'T2 tight site (example)';
  inputs.site.areaHa = 6;
  inputs.site.heightLimitM = 15;
  return inputs;
}

// T4 small edge (§21): 5 MW IT, 1 ha urban site, grid available now. The brief gives no grid capacity or
// phase date: 8 MW now and at full connection (above the ~7 MW design facility load) and one 5 MW phase
// at month 12 are builder choices (BUILD-NOTES "Slice: Site").
export function referenceT4(opts = {}) {
  const inputs = buildDefaultInputs(opts);
  const s = inputs.project.analysisStart;
  inputs.project.name = 'T4 small edge (example)';
  inputs.site.areaHa = 1;
  inputs.load.itMW = 5;
  inputs.grid.nowMW = 8;
  inputs.grid.fullMW = 8;
  inputs.grid.fullDate = s;
  inputs.load.phases = [{ itMW: 5, date: addMonths(s, 12) }];
  return inputs;
}

// Is this record researched and approved (label "sourced — not independently checked")?
export function isSourced(r) { return !!r && r.label === LABEL_SOURCED; }

// Site tab (Beta) switch in the general settings (walkthrough, 2026-10-21; BRIEF §2 principle 3, §10, §12.12):
// off by default. A view setting: it changes what is shown, never a score, a rank or a run.
rec('view.siteTabBeta', true, 'toggle', { basis: 'judgement', dist: 'fixed', ref: '§12.12',
  note: 'Site tab: site layout, building design (space planning), boundary drawing, GeoJSON/KML import and site fit. On by default (owner, 2026-12-12: moved out of Beta). It never affects a score, a rank or the PDF; the site-fit penalty and the site-fit ranking inputs stay off by default (they change the ranking).' });

export function getRegistry() {
  return REGISTRY;
}

// Value of a §18 record. Input and run-setting records (settings.*, weights.*, …) are created by
// buildDefaultInputs(), so the registry is filled on first use if a record is not there yet.
// Throws for an unknown path, so a typo cannot silently fall back to a hard-coded value.
export function registryValue(path) {
  if (!(path in REGISTRY)) buildDefaultInputs();
  const r = REGISTRY[path];
  if (!r) throw new Error(`No §18 default record for "${path}"`);
  return r.value;
}

// Read a value by dotted path from an inputs object.
export function getPath(obj, path) {
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

// Is the value at `path` still the registry default (so the label must show)?
export function isAtDefault(inputs, path) {
  const r = REGISTRY[path];
  if (!r) return false;
  const cur = getPath(inputs, path);
  if (path.startsWith('choices.')) {
    if (cur == null) return true;
    const d = defaultChoiceState(path.slice(8), inputs);
    return JSON.stringify({ state: cur.state, values: cur.values }) === JSON.stringify({ state: d.state, values: d.values });
  }
  if (cur == null && r.derived) return true;
  // "by country" defaults: at default while no value is entered (a number entered replaces it, e.g. utilities.gasPrice).
  if (r.derived && typeof r.value === 'string' && r.value.startsWith('by ')) return cur == null || cur === r.value;
  return JSON.stringify(cur) === JSON.stringify(r.value);
}
