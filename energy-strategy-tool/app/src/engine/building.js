// The data centre building block (site calculation port, branch feature/site-building-calc, 2026-12-08).
// Ported from the owner's artifact "Data centre building block" (claude.ai artifact a6fe145d-6c43-4ee1-a558-a231d83b1cc6,
// version 1794776593-970a), which rests on the research report "Data centre building block layout" (15 November 2026).
// Notes: docs/planning/SITE-BUILDING-CALC-PORT.md.
//
// One self-contained building, sized from its IT load:
//  - white space from the density, gross floor from the gross-up, footprint per storey; the depth is fixed and the
//    length follows; offices and loading take a strip at the west end; halls sit in one row per floor between a
//    mechanical gallery and the electrical gallery on the yard side;
//  - standby generators: peak facility load over the set rating, plus spares; one yard or two by a frontage test;
//    flue height from the parapet rule with a minimum;
//  - heat rejection: units on a grid with clear gaps, on the roof first if chosen, the rest on the ground at the east end;
//  - fuel: belly tanks per set, and a tank farm for any hours beyond them;
//  - sprinklers and the tanker stand (in the yard's spare length, otherwise at the west end) and parking.
// The campus repeats the block (one building per phase, capped at the block's IT load), adds the on-site substation,
// the loop road, the fence zone, the setback and the site allowances, and keeps the grid that needs the least land.
// The checks compare the results with the ranges the research report found.
//
// Pure functions: inputs in, numbers and plain text out. No page, no drawing, no network, no imports.
// Work package 43 (2026-12-10): the Site tab's building designer (components/site/) reads it, for space planning only
// (OPEN-QUESTIONS 296). No engine file, run, report or PDF imports it (test 109), so the run, the ranking, the costs
// and the PDF do not change. Every default keeps the label the artifact gives it (Sourced, Calculated, Inference,
// Judgement, Your input) with its reason and link, and the source check of 2026-12-10 adds what was found at the link
// and the project's label (`buildingRecord`). None is presented as verified.
// The arithmetic follows the artifact line for line, in the same order, so the rounding comes out the same.

export const BUILDING_REPORT = 'Research report "Data centre building block layout" (15 November 2026)';
export const BUILDING_ARTIFACT = { title: 'Data centre building block', slug: 'a6fe145d-6c43-4ee1-a558-a231d83b1cc6', version: '1794776593-970a' };

// The artifact's labels. "Engineer's value" marks an input changed from its preset.
export const BUILDING_KIND = { S: 'Sourced', C: 'Calculated', I: 'Inference', J: 'Judgement', U: 'Your input', E: "Engineer's value" };
export const BUILDING_KIND_MEANING = {
  S: 'read in a cited document',
  C: 'worked from sourced figures',
  I: 'reasoned from evidence but stated nowhere',
  J: 'no source found yet',
  U: 'an example value for the engineer to replace',
  E: 'changed by the engineer',
};
export const BUILDING_NOT_VERIFIED = 'Not independently checked. The source check is a later, separate step.';

const LINK = {
  rics: 'https://ww3.rics.org/uk/en/journals/construction-journal/data-centre-demand-retrofit.html',
  lon6: 'https://www.cyrusone.com/hubfs/Icons/C1_LON6_DataSheet_DD_11June2025%20%281%29.pdf?hsLang=en',
  aung: 'https://www.pleanala.ie/publicaccess/EIAR-NIS/309146/Planning/Planning/Planning%20Report.pdf',
  herb: 'https://www.pleanala.ie/publicaccess/EIAR-NIS/323677/323677%20-%20eiar%20f.i.%20-%20revised%20architectural%20design%20statement.pdf',
  didcot: 'https://consult.environment-agency.gov.uk/psc/ox11-7bf-amazon-data-services-uk-limited/supporting_documents/application-bespoke-a001-250930-r-794-des-arc-30974-jb-didcot-data-centre-v2-r1-non-technical-summary-30092025pdf',
  iron: 'https://consult.environment-agency.gov.uk/psc/sl1-4pf-iron-mountain-uk-data-centre-limited-a001/supporting_documents/Application%20%20Bespoke%20%20Operations%20Report_REH2023N04112RAMRP00001%2030092024.pdf',
  rd99: 'https://download.schneider-electric.com/doc/RD99DSR0_EN/RD99DSR5.pdf',
  aire: 'https://www.airedale.com/products/chillers/turbochill-dcs/',
  smc: 'https://www.supermicro.com/datasheet/datasheet_Dry_Cooler.pdf',
  poyle: 'https://www.slough.gov.uk/downloads/file/5324/cd-1-36-design-and-access-statement-part-2',
  nfcc: 'https://nfcc.org.uk/our-services/building-safety/grid-scale-energy-storage-system-planning-guidance-for-fire-and-rescue-services/',
  wmedia: 'https://w.media/the-rack-not-the-room-how-ai-redrew-the-data-centres-grey-white-line/',
  se26: 'https://blog.se.com/datacenter/2026/06/12/ai-factory-cooling-vs-cloud-data-centers-why-liquid-cooling-is-essential-for-high-density-ai-workloads/',
  ssen: 'https://www.ssen-transmission.co.uk/globalassets/projects/new-coupar-angus-132kv-substation/march-events/coupar-angus-consultation-booklet-web.pdf',
};

// The inputs, in the artifact's groups and order, with its ranges. integer: the page rounds the value.
// drawingOnly: used only by the artifact's drawings; no number here depends on it.
const opt = (pairs) => pairs.map(([value, label]) => ({ value, label }));
export const BUILDING_INPUTS = Object.freeze([
  { group: 'Block', key: 'itMW', label: 'IT load of one building (campus cap)', unit: 'MW', step: 1, min: 1, max: 400 },
  { group: 'Block', key: 'hallMW', label: 'Target IT load per data hall', unit: 'MW', step: 0.5, min: 0.5, max: 100 },
  { group: 'Building', key: 'density', label: 'White space density', unit: 'kW/m²', step: 0.1, min: 0.5, max: 40 },
  { group: 'Building', key: 'grossUp', label: 'Gross floor ÷ white space', unit: '×', step: 0.05, min: 1.2, max: 8 },
  { group: 'Building', key: 'storeys', label: 'Storeys', unit: '', step: 1, min: 1, max: 8, integer: true },
  { group: 'Building', key: 'f2f', label: 'Floor-to-floor height', unit: 'm', step: 0.5, min: 4, max: 15 },
  { group: 'Building', key: 'roofAllow', label: 'Roof plant and screens above the parapet', unit: 'm', step: 0.5, min: 0, max: 15 },
  { group: 'Building', key: 'depth', label: 'Depth for each row of halls (the length follows)', unit: 'm', step: 1, min: 20, max: 150 },
  { group: 'Building', key: 'hallsWide', label: 'Data halls across the building', options: opt([['2', 'Two, either side of a central gallery'], ['1', 'One']]) },
  { group: 'Building', key: 'shSup', label: 'Offices, entrance, welfare, loading', unit: '% of floor', step: 0.5, min: 0, max: 40 },
  { group: 'Building', key: 'shEl', label: 'Electrical share of the rest of the grey space', unit: '%', step: 1, min: 0, max: 100 },
  { group: 'Standby power', key: 'facFactor', label: 'Peak facility load ÷ IT load (peak PUE)', unit: '', step: 0.01, min: 1, max: 2.5 },
  { group: 'Standby power', key: 'genMWe', label: 'Generator set rating', unit: 'MWe', step: 0.05, min: 0.5, max: 5 },
  { group: 'Standby power', key: 'redundancy', label: 'Spare sets', options: opt([['P10', 'One per ten (tool rule)'], ['N1', 'N+1'], ['N2', 'N+2'], ['DR', 'Distributed, 4 make 3'], ['N2N', '2N']]) },
  { group: 'Standby power', key: 'yardMode', label: 'Generator yards', options: opt([['auto', 'Frontage test'], ['1', 'One long face'], ['2', 'Both long faces']]) },
  { group: 'Standby power', key: 'stackLevels', label: 'Generator levels (stacked)', unit: '', step: 1, min: 1, max: 3, integer: true },
  { group: 'Standby power', key: 'pitch', label: 'Set pitch along the yard', unit: 'm', step: 0.1, min: 2, max: 12 },
  { group: 'Standby power', key: 'yardD', label: 'Yard depth, with service road', unit: 'm', step: 0.5, min: 8, max: 40 },
  { group: 'Standby power', key: 'trafo', label: 'MV/LV transformers', options: opt([['yard', 'Pads in the yard'], ['in', 'Indoors']]) },
  { group: 'Standby power', key: 'stackAbove', label: 'Flue height above the parapet', unit: 'm', step: 0.5, min: 0, max: 30 },
  { group: 'Standby power', key: 'stackMin', label: 'Minimum flue height', unit: 'm', step: 0.5, min: 5, max: 60 },
  { group: 'Standby power', key: 'autonomy', label: 'Fuel held on site', unit: 'h', step: 1, min: 0, max: 240 },
  { group: 'Standby power', key: 'bellyH', label: 'Of which in belly tanks', unit: 'h', step: 1, min: 0, max: 120 },
  { group: 'Standby power', key: 'fuelRate', label: 'Fuel use at full load', unit: 'L/MWh', step: 1, min: 150, max: 400 },
  { group: 'Standby power', key: 'fuelArea', label: 'Tank farm land beyond the belly tanks', unit: 'm²/m³', step: 0.1, min: 0.2, max: 5 },
  { group: 'Standby power', key: 'tankerBay', label: 'Tanker stand', unit: 'm²', step: 10, min: 0, max: 2000 },
  { group: 'Standby power', key: 'genL', label: 'Enclosure length (drawing)', unit: 'm', step: 0.5, min: 3, max: 30, drawingOnly: true },
  { group: 'Standby power', key: 'genH', label: 'Enclosure height (drawing)', unit: 'm', step: 0.1, min: 2, max: 8, drawingOnly: true },
  { group: 'Standby power', key: 'gantryH', label: 'Gantry level height (drawing)', unit: 'm', step: 0.5, min: 4, max: 10, drawingOnly: true },
  { group: 'Heat rejection', key: 'hrLoc', label: 'Location', options: opt([['roof', 'Roof first, rest on the ground'], ['ground', 'All on the ground']]) },
  { group: 'Heat rejection', key: 'coolRatio', label: 'Installed heat rejection ÷ IT load', unit: '', step: 0.01, min: 0.8, max: 2.5 },
  { group: 'Heat rejection', key: 'hrMW', label: 'Capacity per unit', unit: 'MW', step: 0.05, min: 0.1, max: 5 },
  { group: 'Heat rejection', key: 'hrL', label: 'Unit length', unit: 'm', step: 0.1, min: 1, max: 30 },
  { group: 'Heat rejection', key: 'hrW', label: 'Unit width', unit: 'm', step: 0.05, min: 0.5, max: 6 },
  { group: 'Heat rejection', key: 'hrH', label: 'Unit height (drawing)', unit: 'm', step: 0.1, min: 0.5, max: 6, drawingOnly: true },
  { group: 'Heat rejection', key: 'hrSide', label: 'Clear gap between long sides', unit: 'm', step: 0.1, min: 0, max: 10 },
  { group: 'Heat rejection', key: 'hrEnd', label: 'Clear gap at the ends', unit: 'm', step: 0.1, min: 0, max: 10 },
  { group: 'Heat rejection', key: 'hrSpare', label: 'Spare units on top', unit: '', step: 1, min: 0, max: 50, integer: true },
  { group: 'Heat rejection', key: 'roofUse', label: 'Usable share of the roof', unit: '%', step: 1, min: 10, max: 100 },
  { group: 'Block extras', key: 'sprinkler', label: 'Sprinkler tanks and pump house', unit: 'm²', step: 50, min: 0, max: 5000 },
  { group: 'Block extras', key: 'parkRatio', label: 'Floor area per parking space', unit: 'm²', step: 10, min: 50, max: 5000 },
  { group: 'Block extras', key: 'spaceArea', label: 'Land per parking space', unit: 'm²', step: 1, min: 10, max: 60 },
  { group: 'Campus', key: 'campusMW', label: 'Campus IT load', unit: 'MW', step: 5, min: 1, max: 3000 },
  { group: 'Campus', key: 'siteHa', label: 'Site area to test', unit: 'ha', step: 0.5, min: 0.5, max: 2000 },
  { group: 'Campus', key: 'blockGap', label: 'Clear gap between blocks', unit: 'm', step: 1, min: 0, max: 100 },
  { group: 'Campus', key: 'loopRoad', label: 'Perimeter loop road', unit: 'm', step: 0.5, min: 0, max: 30 },
  { group: 'Campus', key: 'bldgRoad', label: 'Road round each building (0: none)', unit: 'm', step: 0.5, min: 0, max: 20 },
  { group: 'Campus', key: 'bldgClear', label: 'Clear strip between the building and its road', unit: 'm', step: 0.5, min: 0, max: 20 },
  { group: 'Campus', key: 'fenceZone', label: 'Fence zone', unit: 'm', step: 0.5, min: 0, max: 30 },
  { group: 'Campus', key: 'setback', label: 'Boundary setback', unit: 'm', step: 1, min: 0, max: 150 },
  { group: 'Campus', key: 'landscape', label: 'Landscape and biodiversity, counting the setback', unit: '% of site', step: 1, min: 0, max: 60 },
  { group: 'Campus', key: 'suds', label: 'Open drainage (SuDS)', unit: '% of site', step: 1, min: 0, max: 30 },
  { group: 'Campus', key: 'corridors', label: 'Utility corridors and easements', unit: '% of site', step: 1, min: 0, max: 20 },
  { group: 'Campus', key: 'entrances', label: 'Entrances with gatehouse', unit: '', step: 1, min: 0, max: 6, integer: true },
  { group: 'Campus', key: 'gatehouse', label: 'Land per entrance', unit: 'ha', step: 0.005, min: 0, max: 0.5 },
  { group: 'Campus', key: 'importRatio', label: 'Grid import ÷ IT load', unit: 'MVA/MW', step: 0.05, min: 1, max: 2.5 },
  { group: 'Campus', key: 'subType', label: 'On-site substation', options: opt([['GIS', 'Gas-insulated (GIS)'], ['AIS', 'Air-insulated (AIS)']]) },
  { group: 'Campus', key: 'subKV', label: 'Grid voltage', options: opt([['132', '110 to 150 kV'], ['400', '220 to 400 kV']]) },
].map((p) => Object.freeze(p)));

// The two presets, as the artifact defines them, plus the owner's road round each building (2026-12-14, OPEN-QUESTIONS
// 308: bldgRoad 7.5 m and bldgClear 3 m) and the owner's two halls across each building (2026-12-15, OPEN-QUESTIONS 323:
// hallsWide), which the artifact does not have; with the road and strip at 0 and one hall across, the figures are the
// artifact's.
export const BUILDING_PRESETS = Object.freeze({
  cloud: Object.freeze({
    name: 'Cloud, air-cooled',
    itMW: 30, hallMW: 4, density: 3.0, grossUp: 2.2, storeys: 2, f2f: 8.5, roofAllow: 5, depth: 65, hallsWide: '2', shSup: 9, shEl: 55,
    facFactor: 1.5, genMWe: 2.8, redundancy: 'P10', yardMode: 'auto', stackLevels: 1, pitch: 6.25, yardD: 25, trafo: 'yard', stackAbove: 4, stackMin: 18,
    autonomy: 48, bellyH: 48, fuelRate: 265, fuelArea: 1.0, tankerBay: 300, genL: 14, genH: 4.2, gantryH: 6,
    hrLoc: 'roof', coolRatio: 1.3, hrMW: 1.6, hrL: 14.4, hrW: 2.9, hrH: 2.6, hrSide: 2.5, hrEnd: 1.5, hrSpare: 0, roofUse: 70,
    sprinkler: 500, parkRatio: 400, spaceArea: 25,
    campusMW: 100, siteHa: 15, blockGap: 15, loopRoad: 8, bldgRoad: 7.5, bldgClear: 3, fenceZone: 6, setback: 10, landscape: 15, suds: 8, corridors: 4, entrances: 1, gatehouse: 0.075, importRatio: 1.6, subType: 'GIS', subKV: '132',
  }),
  ai: Object.freeze({
    name: 'AI, liquid-cooled',
    itMW: 60, hallMW: 10, density: 10, grossUp: 3.5, storeys: 2, f2f: 8.5, roofAllow: 5, depth: 65, hallsWide: '2', shSup: 9, shEl: 60,
    facFactor: 1.3, genMWe: 2.8, redundancy: 'P10', yardMode: 'auto', stackLevels: 1, pitch: 6.25, yardD: 25, trafo: 'yard', stackAbove: 4, stackMin: 18,
    autonomy: 48, bellyH: 48, fuelRate: 265, fuelArea: 1.0, tankerBay: 300, genL: 14, genH: 4.2, gantryH: 6,
    hrLoc: 'roof', coolRatio: 1.3, hrMW: 1.0, hrL: 12.2, hrW: 2.45, hrH: 2.9, hrSide: 2.5, hrEnd: 1.5, hrSpare: 0, roofUse: 70,
    sprinkler: 500, parkRatio: 400, spaceArea: 25,
    campusMW: 100, siteHa: 15, blockGap: 15, loopRoad: 8, bldgRoad: 7.5, bldgClear: 3, fenceZone: 6, setback: 10, landscape: 15, suds: 8, corridors: 4, entrances: 1, gatehouse: 0.075, importRatio: 1.3, subType: 'GIS', subKV: '132',
  }),
});

// Label, reason and link for every default, as the artifact gives them (the research report, tables 1 to 4).
// [kind, reason, link]. The AI preset overrides some of them (SOURCES_AI).
const SOURCES = {
  itMW: ['S', '30 MW IT per cloud building (20 to 72): Herbata, Ark UP4, RICS 2024. One building per phase; split larger phases.', LINK.rics],
  hallMW: ['C', '4 MW per cloud hall (3 to 9): Herbata 3.75; CyrusOne LON6 uses 9 MW halls.', LINK.herb],
  density: ['S', '3.0 kW/m² (2.25 to 4.0): RICS 2024 gives 2.5 to 4.0 kW/m² of net hall; VIRTUS 2.25 to 2.5; CyrusOne LON6 3.0.', LINK.rics],
  grossUp: ['S', '2.2 (2.0 to 2.5): RICS 2024 puts net hall at 40 to 50 % of gross floor; LON6 is 2.1. With 3.0 kW/m² this gives 733 m² per MW, the median of 18 European schemes.', LINK.lon6],
  storeys: ['S', '2 on greenfield (Herbata, Aungierstown, SIN02); 3 in West London, Slough and Cambois; 5 to 8 on dense urban plots.'],
  f2f: ['S', '8.5 m (7 to 10): RICS 8 to 9 m clear; Herbata 18 m over two storeys; Premier Park 30 m over three with roof plant.', LINK.rics],
  roofAllow: ['S', '5 m (3 to 6): Segro Iver 5.5 m, East Havering 5 m, Wexham Road 3 m.'],
  depth: ['S', '65 m (55 to 90): Aungierstown hall block 292.2 × 65.2 m; Herbata about 67 m. It replaces the plan ratio; the length follows from the floor area.', LINK.aung],
  hallsWide: ['J', 'Two data halls side by side across the building, with the mechanical gallery between them and an electrical gallery on each long face (the owner\'s rule, 15 December 2026, OPEN-QUESTIONS 323). Each row of halls takes the depth above, so the building is twice as deep and half as long. A building with only one hall on each floor keeps one across. Not in the artifact.'],
  shSup: ['S', '9 % of floor as a 15 to 17 m strip at one short end: Herbata 9.2 % (90 × 15 m).', LINK.herb],
  shEl: ['J', 'No source splits electrical and mechanical space in cloud buildings.'],
  facFactor: ['J', 'Peak PUE for sizing generators: 1.5, as the tool uses. Installed standby in published schemes is 1.2 to 2.0 MWe per MW IT.'],
  genMWe: ['S', '2.8 MWe (2.4 to 3.3): EA permit documents for Colt Hayes, Amazon Didcot, Iron Mountain LON3 and VDC LHR21 (2023 to 2025).', LINK.didcot],
  redundancy: ['J', 'One spare per ten is the tool’s own rule.'],
  yardMode: ['I', 'One yard while the sets and the ancillaries fit along one long face; otherwise both faces. This frontage test is the report’s construction, not a published rule.'],
  stackLevels: ['S', 'Single level for a greenfield cloud block. Didcot double-stacks 38 sets per building; Iron Mountain and Poyle use three-storey gantries.', LINK.poyle],
  pitch: ['S', '6.25 m per set (the owner, 19 December 2026, OPEN-QUESTIONS 321): 6.1 to 6.3 m measured by Claude on the EPA licence drawings of Amazon Grange Castle and Amazon Drogheda, 6.24 m at Mission College (California). With a 25 m yard, about 155 m² per set; the one whole yard known, Clonshaugh, is 152. Was 5 m (judgement).', 'https://epawebapp.epa.ie/licences/lic_eDMS/090151b2807f5a71.pdf'],
  yardD: ['S', '25 m with a service road (the owner, 19 December 2026, OPEN-QUESTIONS 321): measured by Claude on the EPA licence drawings, 23 m to the front of the sets and 27.5 m to the road at Amazon Grange Castle, 25.5 m at Amazon Drogheda. Was 21 m (judgement).', 'https://epawebapp.epa.ie/licences/lic_eDMS/090151b2808c8938.pdf'],
  trafo: ['J', 'No source says whether MV/LV transformers stand indoors or on yard pads. UPS and switchgear are indoors in every UK permit read.'],
  stackAbove: ['I', '4 m above the parapet (3 to 5): stacks of 18 to 38.6 m in EA permits; the EA’s draft data centre FAQ asks operators to consider stacks above the roofline. The real height comes from the air-quality model.'],
  stackMin: ['S', '18 m beside Didcot’s single-storey building.', LINK.didcot],
  autonomy: ['S', '48 h (24 to 72): Iron Mountain and Colt 48 h, VDC 24 h. The EA’s 72 h outage is a modelling assumption, not a storage rule.', LINK.iron],
  bellyH: ['S', 'Iron Mountain holds at least 48 h in a 42 m³ integrally bunded belly tank per set, with no bulk store.', LINK.iron],
  fuelRate: ['C', '265 L/MWh (255 to 272): Kohler KD3500-E 272, mtu 3.2 MWe 256, at full load.'],
  fuelArea: ['J', '1.0 m² per m³ stored (0.5 to 1.5), only beyond the belly tanks. Tank farm areas and separations were not found.'],
  tankerBay: ['J', '300 m² tanker stand beside the yard.'],
  genL: ['J', 'Drawing only. The only sizes found: a 1 MVA mtu container, 7.1 × 2.2 m, and the KD3500 engine, 3.24 × 1.78 m.'],
  genH: ['J', 'Drawing only.'],
  gantryH: ['J', 'Drawing only.'],
  hrLoc: ['I', 'Roof up to four storeys for cloud halls. UK schemes put chillers on the roof: Iron Mountain, Poyle, Segro Iver, QTS Cambois.'],
  coolRatio: ['S', '1.3 installed per MW IT (1.15 to 1.5): Schneider RD99 has 4,993 kW of chillers for 3,818 kW of IT, with N+1.', LINK.rd99],
  hrMW: ['S', 'Airedale TurboChill DCS, 1,600 kW.', LINK.aire],
  hrL: ['S', 'Airedale TurboChill DCS 1,600 kW: 14.39 m long. Unit-only plan is 25 to 31 m² per MW.', LINK.aire],
  hrW: ['S', 'Airedale TurboChill DCS 1,600 kW: 2.9 m wide.', LINK.aire],
  hrH: ['J', 'Drawing only.'],
  hrSide: ['I', '2.5 m assumed between long sides; with the ends this gives 50 to 75 m² per MW. No manufacturer clearance was found.'],
  hrEnd: ['I', '1.5 m assumed at the ends.'],
  hrSpare: ['J', 'The 1.3 ratio already includes N+1.'],
  roofUse: ['I', '70 % of the roof usable (50 to 80).'],
  sprinkler: ['J', '500 m² per building (0 to 1,000); 0 when the tank is buried, as at VDC.'],
  parkRatio: ['C', 'One space per 400 m² of floor (280 to 780) across four Irish and London schemes.'],
  spaceArea: ['J', '25 m² per space, aisles included.'],
  campusMW: ['U', 'T1 example: 100 MW IT.'],
  siteHa: ['U', 'T1 example: 15 ha.'],
  blockGap: ['J', '15 m (10 to 25), kept by the owner on 19 December 2026 (OPEN-QUESTIONS 322 (a)): a judgement that assumes sprinklers. No published fire-separation rule for data centre buildings was found. Under BR 187 (UK), two walls 100 m long and 15 m high need 9 m with sprinklers and 18 m without when 20 % of the walls is unprotected, 18 and 36 m at 40 %. Earlier reason: a 3.7 m fire road and a 6.2 m high-reach strip make 9.9 m; the rest is a crane margin.', LINK.nfcc],
  loopRoad: ['I', '8 m (5.5 to 10): 6 m carriageway and 2 m verge. Floors: 3.7 m fire road (Approved Document B), 5 m transformer road (SPEN).'],
  bldgRoad: ['J', 'The owner\'s rule (14 December 2026, OPEN-QUESTIONS 308): a 7.5 m road against every face of each building, so there is road access to all four sides. The generator yards, the heat rejection yard and the parking zone sit outside the road. Not in the artifact.'],
  bldgClear: ['J', 'The owner\'s rule (14 December 2026, OPEN-QUESTIONS 308): 3 m clear between each face of the building and its road. Used only with a road. Not in the artifact.'],
  fenceZone: ['S', '6 m: a 3 m anti-climb fence with 3 m clear on each side at Poyle.', LINK.poyle],
  setback: ['S', '10 m as a floor (10 to 65): South Dublin’s 10 m watercourse buffer; Dublin halls sit 65 m from a regional road.'],
  landscape: ['I', '15 % of the site (10 to 25), counting the setback strip. Enter ecology land and long road setbacks as their own constraints.'],
  suds: ['I', '8 % (0 to 15). One flood authority asks for 12 to 15 % for open storage; tanks and permeable yards need less.'],
  corridors: ['I', '4 % (2 to 8) for cable routes and easements.'],
  entrances: ['J', 'One entrance.'],
  gatehouse: ['I', '0.075 ha per entrance (0.05 to 0.1); the Poyle gatehouse itself is 37 m².'],
  importRatio: ['C', '1.6 MVA per MW IT (1.3 to 1.8): Pure DC Park Royal 1.25, VIRTUS Saunderton 1.60, CyrusOne LON6 1.78.'],
  subType: ['U', 'GIS at 0.9 ha is the one measured customer compound (Aungierstown, 110 kV, two transformers). AIS at 2.5 ha is inference from SSEN and TenneT platforms.', LINK.aung],
  subKV: ['U', '220 to 400 kV areas are inference: GIS about 3 ha from the EirGrid standard layout; AIS about 8 ha (Amprion Telgte).'],
};
const SOURCES_AI = {
  itMW: ['S', '60 MW IT per AI building (50 to 180): Pure DC 56 to 70; SIN02 and Quest Park 180.'],
  hallMW: ['S', '10 MW per AI hall (7 to 60): Schneider RD109 7.4 and RD113 10.2 to 12.7 MW; Quest Park 60 MW is a proposal.', LINK.se26],
  density: ['C', '10 kW/m² (7 to 20): the only liquid-cooled room with a published area, Schneider RD99 Room 2, is 11.4 kW/m². No hall area is public for 130 to 227 kW racks.', LINK.rd99],
  grossUp: ['I', '3.5 (2.8 to 5.3). With 10 kW/m² it gives 350 m² per MW, the centre of the 230 to 450 seen for AI buildings (Quest Park, Pure DC, US).'],
  shEl: ['I', 'About 60 % of the grey space: 9.6 m of electrical space against 6 to 7 m of mechanical space per 9 m pod.', LINK.wmedia],
  facFactor: ['J', 'Peak PUE 1.3 for liquid cooling; installed standby about 1.5 MWe per MW IT (1.2 to 1.8).'],
  importRatio: ['C', '1.3 MVA per MW IT (1.25 to 1.5).'],
  coolRatio: ['S', '1.3 per MW IT (1.15 to 2.0). Size AI blocks on their final IT load: AI plants may need up to 100 % more for an IT refresh.', LINK.se26],
  hrLoc: ['I', 'Roof at one or two storeys; split between roof and ground, or ground, from three.'],
  hrMW: ['I', 'Dry cooler module about 1 MW; US vendor, rating conditions not stated.', LINK.smc],
  hrL: ['S', 'Dry cooler module 12.2 m long.', LINK.smc],
  hrW: ['S', 'Dry cooler module 2.45 m wide.', LINK.smc],
  hrH: ['S', 'Dry cooler module 2.9 m high.', LINK.smc],
};

// The source check of 2026-12-10 (OPEN-QUESTIONS 294, decision D: every default checked against its source before
// the build). Each link was opened and the figure looked for (Haiku check H1, `verification/site-tab-43/
// H1-source-check.md`; the Poyle statement, over the check's 10 MB limit, downloaded and read by the builder).
// [result, what was found]. result: 'found' (the page states the default or a range that holds it), 'partly' (some of
// the reason's figures found, the default itself not stated), 'different' (the page gives another figure),
// 'not reachable' (the link failed on the day), 'not checked' (no link and no search made), 'main inputs' (the Site
// tab takes the value from the main inputs, OPEN-QUESTIONS 292 and 297). Inference and judgement records keep their
// label; the check's note is shown beside them where a link was opened.
export const BUILDING_CHECK_DATE = '2026-12-10';
export const BUILDING_CHECK_REPORT = 'verification/site-tab-43/H1-source-check.md';
const CHECK = {
  itMW: ['main inputs', 'Each building takes the IT load of its phase in the main inputs. RICS: "A mid-sized 30MW centre" is a worked example; the 20 to 72 MW range was not found.'],
  hallMW: ['different', 'Herbata: no figure per hall; 180 MW over at most 44 halls is 4.1 MW or more per hall, not 3.75. CyrusOne LON6: "ten 9 MW data halls" (found).'],
  density: ['found', 'RICS (10 July 2024): "typically 2,500–4,000W/m2 of net data hall space". LON6 3.0 is 90 MW over 30,000 m² of "technical space" (arithmetic, not stated).'],
  grossUp: ['found', 'RICS: net hall "generally 40–50% of the gross internal area", which is a gross-up of 2.0 to 2.5. LON6 2.1 was not found in its data sheet.'],
  storeys: ['found', 'Herbata: "6 no. two storey data centre buildings" on "a greenfield site" (design statement, p6).', LINK.herb],
  f2f: ['partly', 'RICS: "8–9m between the structural floor slab and the structural ceiling or soffit" (a clear height, not floor to floor); Herbata: data halls 18 m to the parapet over two storeys.'],
  roofAllow: ['not checked', 'No link; the planning articles searched refused automated reading.'],
  depth: ['found', 'Aungierstown: "292.2m in length by some 65.2m in width" (planning report, p4), for the halls and office together.'],
  shSup: ['partly', 'Herbata: admin block "approx. 90m x 15m" (p28); the 9.2 % share is not stated.'],
  genMWe: ['not reachable', 'The Didcot permit summary link gave "not found" (404).'],
  stackLevels: ['partly', 'Poyle: "The generator units are located in a 3-storey gantry structure" (found); the Didcot and Iron Mountain links failed.'],
  stackMin: ['not reachable', 'The Didcot permit summary link gave "not found" (404).'],
  autonomy: ['not reachable', 'The Iron Mountain operations report link gave "not found" (404).'],
  bellyH: ['not reachable', 'The Iron Mountain operations report link gave "not found" (404).'],
  fuelRate: ['not reachable', 'The KD3500-E data sheet refused automated reading; search excerpts (not checked) give about 252 to 258 L/MWh, not 272. The mtu figure was not found.'],
  coolRatio: ['not reachable', 'The Schneider RD99 link redirects to a page that gives "not found" (404).'],
  hrMW: ['found', 'Airedale TurboChill DCS: "Nominal cooling (gross) kW … 1600" (model TCF24R24G).'],
  hrL: ['found', 'Airedale TurboChill DCS: 14,385 mm, which the page labels "Width L".'],
  hrW: ['partly', 'Airedale TurboChill DCS: 2,900 mm is on the page but labelled "Depth H", so it may be the height, not the width.'],
  parkRatio: ['not checked', 'No link and no search made.'],
  blockGap: ['partly', 'NFCC: a minimum road width of 3.7 m between kerbs for pumps and high-reach appliances (found); the 6.2 m high-reach strip was not found.'],
  fenceZone: ['found', 'Poyle: "an anti-climb perimeter fence, with a 3-meter no-build buffer on each side" (design and access statement, part 2).'],
  setback: ['found', 'South Dublin County Council: "a minimum 10m vegetated riparian buffer from the top of the riverbank" (hydromorphological assessment guidance, December 2023, p3).', 'https://www.sdcc.ie/en/devplan2022/adopted-plan/environmental-reports/hydromorphological-assessment-guidance-note.pdf'],
  gatehouse: ['partly', 'Poyle: the gatehouse area (37 m²) was not found in part 2 of the statement.'],
  importRatio: ['partly', 'CyrusOne LON6: "160 MVA" for "90 MW of IT capacity" (1.78, arithmetic); Pure DC Park Royal: "70MVA" for "56MW of IT capacity" (1.25, arithmetic, bebeez.eu); VIRTUS Saunderton not searched.'],
  campusMW: ['main inputs', 'The campus IT load is the sum of the phases in the main inputs.'],
  siteHa: ['main inputs', 'The site area is the main inputs’ site area, or the boundary’s.'],
  subType: ['found', 'Aungierstown: "an area of c. 0.9163 hectares", "110kV Gas Insulated Switchgear (GIS)" with "two transformers" (planning report, p1).'],
};
const CHECK_AI = {
  itMW: ['main inputs', 'Each building takes the IT load of its phase in the main inputs. Start Campus SIN02: "180 MW IT Power. Three 60 MW data halls." (found); Pure DC: 56 MW of IT on the site, not per building.'],
  hallMW: ['not reachable', 'The Schneider blog refused automated reading (403).'],
  density: ['not reachable', 'The Schneider RD99 link gives "not found" (404).'],
  shEl: ['found', 'w.media: "the electrical infrastructure serving them measured 9.6 metres" and "a further six to seven metres of mechanical infrastructure".'],
  importRatio: ['not checked', 'No link and no search made.'],
  coolRatio: ['not reachable', 'The Schneider blog refused automated reading (403).'],
  hrMW: ['not reachable', 'The Supermicro data sheet refused automated reading.'],
  hrL: ['not reachable', 'The Supermicro data sheet refused automated reading.'],
  hrW: ['not reachable', 'The Supermicro data sheet refused automated reading.'],
  hrH: ['not reachable', 'The Supermicro data sheet refused automated reading.'],
};
// The project's labels (brief §18; the same words as `LABEL` and `LABEL_SOURCED` in defaults.js, written out because
// this module imports nothing).
export const BUILDING_PROJECT_LABEL = {
  checked: 'sourced — not independently checked',
  indicative: 'indicative — unverified',
  judgement: 'judgement',
};

// A default's full record: the artifact's label, reason and link, the source check, and the project's label. A
// sourced or calculated default whose figure was found at its link on the day is "sourced — not independently
// checked" (the owner has not approved it yet, so no approval date); every other sourced, calculated or example value
// stays "indicative — unverified"; inference and judgement are "judgement" with the artifact's reason. Never
// presented as verified.
export function buildingRecord(key, preset = 'cloud') {
  const src = buildingSource(key, preset);
  const c = (preset === 'ai' && CHECK_AI[key]) || CHECK[key] || (src.url ? ['not checked', 'Not looked at by the check.'] : ['not checked', '']);
  const [result, found, foundUrl] = c;
  const project = src.kind === 'I' || src.kind === 'J' ? BUILDING_PROJECT_LABEL.judgement
    : (src.kind === 'S' || src.kind === 'C') && result === 'found' ? BUILDING_PROJECT_LABEL.checked
      : BUILDING_PROJECT_LABEL.indicative;
  return { ...src, url: src.url || foundUrl || null, check: { result, found, date: BUILDING_CHECK_DATE, report: BUILDING_CHECK_REPORT }, project };
}

// The artifact's number formats (en-GB grouping): whole, one decimal, two decimals.
const f0 = (n) => Math.round(n).toLocaleString('en-GB');
const f1 = (n) => (Math.round(n * 10) / 10).toLocaleString('en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = (n) => n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function presetOf(name) {
  const p = BUILDING_PRESETS[name];
  if (!p) throw new Error(`Unknown building preset "${name}": use "cloud" or "ai".`);
  return p;
}

// A fresh copy of a preset's values (without its name).
export function buildingPreset(name = 'cloud') {
  const { name: _n, ...values } = presetOf(name);
  return values;
}

// The label, reason and link of one default. Never verified: the source check is a later step.
export function buildingSource(key, preset = 'cloud') {
  const m = (preset === 'ai' && SOURCES_AI[key]) || SOURCES[key] || ['J', ''];
  return { key, kind: m[0], label: BUILDING_KIND[m[0]], reason: m[1], url: m[2] || null, verified: false, note: BUILDING_NOT_VERIFIED };
}

// True when the engineer has changed an input from its preset value (the artifact compares the values as text).
export const isEngineerValue = (P, key, preset = 'cloud') => String(P[key]) !== String(presetOf(preset)[key]);

// Every input with its label: the default's own label, or "Engineer's value" with the preset value when changed.
export function buildingInputLabels(P, preset = 'cloud') {
  return BUILDING_INPUTS.map((p) => {
    const src = buildingSource(p.key, preset);
    if (!isEngineerValue(P, p.key, preset)) return { ...src, value: P[p.key] };
    return { ...src, kind: 'E', label: BUILDING_KIND.E, value: P[p.key], presetValue: presetOf(preset)[p.key] };
  });
}

// The page's input handling: start from the preset, take each value given, round the whole-number inputs, refuse
// values outside the input's range, then the two cross-checks. A refused value keeps the preset's value.
export function prepareBuildingInputs(values = {}, preset = 'cloud') {
  const P = buildingPreset(preset);
  const errors = {};
  for (const p of BUILDING_INPUTS) {
    if (!(p.key in values)) continue;
    const raw = values[p.key];
    if (p.options) {
      if (p.options.some((o) => o.value === String(raw))) P[p.key] = String(raw);
      else errors[p.key] = `Choose one of: ${p.options.map((o) => o.value).join(', ')}.`;
      continue;
    }
    const v = typeof raw === 'number' ? raw : parseFloat(raw);
    if (raw === '' || raw == null || Number.isNaN(v)) errors[p.key] = 'Enter a number.';
    else if (v < p.min || v > p.max) errors[p.key] = `Use a value from ${p.min} to ${p.max}.`;
    else P[p.key] = p.integer ? Math.round(v) : v;
  }
  Object.assign(errors, crossCheckErrors(P, errors));
  return { inputs: P, errors, ok: Object.keys(errors).length === 0 };
}

function crossCheckErrors(P, already = {}) {
  const out = {};
  if (!already.shSup && 1 / P.grossUp + P.shSup / 100 >= 0.97) out.shSup = 'White space and offices leave no room for the galleries. Lower this or the gross-up.';
  if (!already.bellyH && P.bellyH > P.autonomy) out.bellyH = 'Belly tanks cannot hold more hours than the site holds.';
  return out;
}

// On-site substation compound in hectares (report table 4). kv is '132' (110 to 150 kV) or '400' (220 to 400 kV).
// At 110 to 150 kV, one station per 400 MVA; above 180 MVA a station has 3 to 4 transformers and a larger compound.
export function substationArea(type, kv, mva) {
  if (String(kv) === '400') return { ha: type === 'GIS' ? 3.0 : 8.0, text: '220 to 400 kV', stations: 1 };
  const n = Math.max(1, Math.ceil(mva / 400)), per = mva / n, big = per > 180;
  return { ha: n * (type === 'GIS' ? (big ? 1.2 : 0.9) : (big ? 4.0 : 2.5)), text: (n > 1 ? n + ' stations of ' : '') + (big ? '3 to 4 transformers' : '2 transformers'), stations: n };
}

const SPARES = { P10: (n) => Math.ceil(n / 10), N1: () => 1, N2: () => 2, DR: (n) => Math.ceil(n / 3), N2N: (n) => n };

// One block. Lengths in m, areas in m², loads in MW. The plan runs west to east along the length (x) and south to
// north across the depth (y); the first generator yard is on the north face, the second on the south face.
export function computeBlock(P) {
  // Building: white space from the density, gross floor from the gross-up, footprint per storey; the depth is fixed
  // and the length follows. Two halls across (hallsWide, the owner's rule, OPEN-QUESTIONS 323): two rows of halls, each
  // with the depth entered, so twice as deep and half as long; a building with one hall on each floor keeps one across.
  const perFloor = P.itMW / P.storeys, wide = Number(P.hallsWide) === 2 && Math.round(perFloor / P.hallMW) > 1 ? 2 : 1;
  const D = P.depth * wide, ws = P.itMW * 1000 / P.density, gia = ws * P.grossUp, fp = gia / P.storeys, Lb = fp / D;
  const fWS = 1 / P.grossUp, fSu = P.shSup / 100, grey = Math.max(0, 1 - fWS - fSu), fEl = grey * P.shEl / 100, fMe = grey - fEl;
  const s = fSu * Lb, Lh = Lb - s, h = fWS * fp / Lh, e = fEl * fp / Lh, m = fMe * fp / Lh;
  const perRow = Math.max(1, Math.round(perFloor / P.hallMW / wide)), k = perRow * wide, hallMWa = perFloor / k, halls = k * P.storeys, Hb = P.storeys * P.f2f;

  // Standby generators: peak facility load over the set rating, plus spares.
  const runMW = P.itMW * P.facFactor, Nreq = Math.ceil(runMW / P.genMWe - 1e-9);
  const red = SPARES[P.redundancy] ? SPARES[P.redundancy](Nreq) : 0, Ng = Nreq + red;
  // Frontage test: one yard while the sets fit along one long face, keeping 10 m clear for access at the ends
  // (judgement). Sprinklers and the tanker stand use spare yard length if there is any, otherwise the west end.
  // A link road through each yard at the building's east end, the road round the building's width, so that the road joins
  // the campus roads on every face (Sonnet review N-10, 2026-12-18; the owner, 2026-12-19: "Follow your recommendation").
  // It takes the 10 m kept clear at the ends, so the yard holds as many sets as before while the road is 7.5 m or less.
  const linkW = Math.max(0, P.bldgRoad || 0), endClear = Math.max(10, linkW > 0 ? linkW + 2.5 : 0);
  const Lv = Math.max(1, Math.round(P.stackLevels)), ancLen = (P.sprinkler + P.tankerBay) / P.yardD, Lu = Math.max(P.pitch, Lb - endClear);
  const front1 = Math.ceil(Ng / Lv) * P.pitch;
  const two = P.yardMode === '2' || (P.yardMode === 'auto' && front1 > Lu);
  const nA = two ? Math.ceil(Ng / 2) : Ng, nB = Ng - nA, cap = Math.max(1, Math.floor(Lu / P.pitch));
  const yard = (n) => {
    if (!n) return { sets: 0, rows: 0, positions: 0, depthM: 0, usedM: 0 };
    const rows = Math.ceil(n / (cap * Lv)), pos = Math.min(cap, Math.ceil(n / (rows * Lv)));
    return { sets: n, rows, positions: pos, depthM: rows * P.yardD, usedM: pos * P.pitch };
  };
  const north = yard(nA), south = yard(nB);
  let ancIn = null;
  if (north.sets && Lu - north.usedM >= ancLen) ancIn = 'north'; else if (south.sets && Lu - south.usedM >= ancLen) ancIn = 'south';
  const ancOver = ancIn ? 0 : (P.sprinkler + P.tankerBay);

  // Cross-section, south to north. One yard: mechanical, halls, electrical, yard to the north.
  // Two yards: electrical (south), mechanical, halls, electrical (north).
  // Two halls across: electrical (south), halls, mechanical in the middle, halls, electrical (north), with one or two yards.
  let y = -D / 2;
  const band = {}, list = [];
  const take = (kind, w) => { if (w > 0) list.push({ kind, y0: y, y1: y + w }); y += w; return [y - w, y]; };
  if (wide === 2) { band.elB = take('electrical', e / 2); take('halls', h / 2); band.mech = take('mechanical', m); take('halls', h / 2); band.elA = take('electrical', D / 2 - y); band.hall = [0, h]; }
  else if (two) { band.elB = [y, y + e / 2]; y += e / 2; band.mech = [y, y + m]; y += m; band.hall = [y, y + h]; y += h; band.elA = [y, D / 2]; }
  else { band.mech = [y, y + m]; y += m; band.hall = [y, y + h]; y += h; band.elA = [y, D / 2]; }
  const width = (b) => (b ? b[1] - b[0] : 0);
  if (wide === 1) for (const [kind, b] of [['electrical', band.elB], ['mechanical', band.mech], ['halls', band.hall], ['electrical', band.elA]]) if (width(b) > 0) list.push({ kind, y0: b[0], y1: b[1] });

  const stackH = Math.max(P.stackMin, Hb + P.stackAbove);

  // Heat rejection: units on a grid with clear gaps; roof first if chosen (usable share of the roof, both
  // orientations tried), the rest in a ground yard east of the building.
  const coolMW = P.itMW * P.coolRatio, nHR = Math.ceil(coolMW / P.hrMW - 1e-9) + Math.round(P.hrSpare);
  const cellA = (P.hrW + P.hrSide) * (P.hrL + P.hrEnd), u = P.roofUse / 100;
  let roofN = 0, roofCap = 0, roofShare = 0;
  if (P.hrLoc === 'roof') {
    const Lr = Lb * Math.sqrt(u), Wr = D * Math.sqrt(u);
    const oA = { nx: Math.floor(Lr / (P.hrW + P.hrSide)), ny: Math.floor(Wr / (P.hrL + P.hrEnd)) };
    const oB = { nx: Math.floor(Lr / (P.hrL + P.hrEnd)), ny: Math.floor(Wr / (P.hrW + P.hrSide)) };
    const o = (oB.nx * oB.ny > oA.nx * oA.ny) ? oB : oA;
    roofCap = o.nx * o.ny; roofN = Math.min(nHR, roofCap);
    if (roofN > 0) roofShare = roofN * cellA / (u * fp);
  }
  const gN = nHR - roofN, cX = P.hrW + P.hrSide, cY = P.hrL + P.hrEnd, perCol = Math.max(1, Math.floor((D - 2) / cY));
  const gCols = gN > 0 ? Math.ceil(gN / perCol) : 0, hrDepth = gN > 0 ? 3 + gCols * cX : 0;

  // West zone: parking, the sprinklers and tanker stand when the yard has no spare length, and bulk fuel beyond the
  // belly tanks.
  const bulkH = Math.max(0, P.autonomy - P.bellyH), bulkM3 = bulkH * runMW * P.fuelRate / 1000, fuelLand = bulkM3 * P.fuelArea;
  const spaces = Math.ceil(gia / P.parkRatio), parkA = spaces * P.spaceArea, westA = parkA + ancOver + fuelLand, dW = westA / D;

  // The road round the building (the owner's rule, 2026-12-14, OPEN-QUESTIONS 308): a clear strip, then the road, on
  // all four faces; the yards, the heat rejection yard and the west zone sit outside it. None when the road is 0.
  const rdW = Math.max(0, P.bldgRoad || 0), rcW = rdW > 0 ? Math.max(0, P.bldgClear || 0) : 0, ringW = rdW + rcW;
  const ringM2 = (Lb + 2 * ringW) * (D + 2 * ringW) - Lb * D, roadM2 = (Lb + 2 * ringW) * (D + 2 * ringW) - (Lb + 2 * rcW) * (D + 2 * rcW);

  // The block's rectangle: building, its road, yards north and south, heat rejection to the east, the west zone.
  const cx0 = -Lb / 2 - ringW - dW, cx1 = Lb / 2 + ringW + hrDepth, cy1 = D / 2 + ringW + north.depthM, cy0 = -D / 2 - ringW - south.depthM;
  const Lc = cx1 - cx0, Wc = cy1 - cy0, comp = Lc * Wc, yards = (north.depthM + south.depthM) * Lb, hrY = hrDepth * D;

  return {
    itMW: P.itMW,
    building: {
      depthM: D, lengthM: Lb, whiteSpaceM2: ws, grossFloorM2: gia, footprintM2: fp, storeys: P.storeys,
      heightM: Hb, topOfRoofPlantM: Hb + P.roofAllow,
      shares: { whiteSpace: fWS, electrical: fEl, mechanical: fMe, support: fSu },
      supportStripM: s,
      crossSection: { mechanicalM: width(band.mech), hallsM: width(band.hall), electricalNorthM: width(band.elA), electricalSouthM: width(band.elB) },
      bands: list, // the cross-section from south to north, in metres from the middle of the building
    },
    halls: { perFloor: k, across: wide, perRow, count: halls, hallMW: hallMWa, whiteSpaceEachM2: ws / halls },
    generators: {
      peakMW: runMW, needed: Nreq, spare: red, sets: Ng, levels: Lv, setMWe: P.genMWe,
      installedMWe: Ng * P.genMWe, mwePerMWIT: Ng * P.genMWe / P.itMW,
      oneYardFrontageM: front1, usableFaceM: Lu, positionsPerRow: cap,
      twoYards: two, north, south, yardAreaM2: yards,
      ancillaryLengthM: ancLen, ancillaryInYard: ancIn, ancillaryOutsideM2: ancOver,
      transformers: P.trafo === 'yard' ? 'yard' : 'indoors',
      flueHeightM: stackH,
    },
    heatRejection: {
      installedMW: coolMW, units: nHR, unitMW: P.hrMW, onRoof: roofN, roofCapacity: roofCap, roofShare,
      onGround: gN, groundColumns: gCols, groundDepthM: hrDepth, groundAreaM2: hrY, cellM2: cellA,
    },
    fuel: { bellyM3PerSet: P.bellyH * P.genMWe * P.fuelRate / 1000, bulkHours: bulkH, bulkM3, tankFarmM2: fuelLand, tankerStandM2: P.tankerBay },
    parking: { spaces, areaM2: parkA },
    westAreaM2: westA,
    block: {
      lengthM: Lc, widthM: Wc, areaM2: comp,
      cornersM2: Math.max(0, comp - fp - yards - hrY - westA - ringM2),
      buildingAndYardsM2: fp + yards + hrY,
      extent: { x0: cx0, x1: cx1, y0: cy0, y1: cy1 },
      road: { widthM: rdW, clearM: rcW, ringM: ringW, roadM2, clearM2: ringM2 - roadM2, ringM2, linkM: linkW },
    },
  };
}

// The campus: identical blocks on a grid, the substation at the east end or the north side, the loop road and fence
// round them, the setback outside, then the site allowances. One building per phase, capped at the block's IT load:
// the campus splits into equal buildings, each worked out with the same rules. Every grid and both substation
// positions are tried; the one needing the least land wins, with a penalty for long thin sites (ratio over 2.5).
// nBuildings (the Site tab, OPEN-QUESTIONS 297): the number of buildings from the main inputs' phases, in place of the
// artifact's split by the block's IT load; the campus IT is still shared equally between them.
// only (the Site tab's 3D view, OPEN-QUESTIONS 324): one arrangement, { columns, side }, in place of the one needing the
// least land.
export function computeCampus(P, block, nBuildings = null, only = null) {
  const n = nBuildings > 0 ? Math.round(nBuildings) : Math.max(1, Math.ceil(P.campusMW / P.itMW - 1e-9)), mwEach = P.campusMW / n;
  const unit = Math.abs(mwEach - P.itMW) > 1e-6 ? computeBlock({ ...P, itMW: mwEach }) : (block || computeBlock(P));
  const N = unit, gap = P.blockGap, Lc = N.block.lengthM, Wc = N.block.widthM;
  const mva = P.campusMW * P.importRatio, sub = substationArea(P.subType, String(P.subKV), mva), Asub = sub.ha * 1e4;
  const ring = P.loopRoad + P.fenceZone, sb = P.setback, gateA = P.entrances * P.gatehouse * 1e4, kk = (P.suds + P.corridors) / 100, land = P.landscape / 100;
  let best = null;
  for (let c = 1; c <= n; c++) {
    if (only && c !== only.columns) continue;
    const r = Math.ceil(n / c), Lg = c * Lc + (c - 1) * gap, Wg = r * Wc + (r - 1) * gap;
    for (const sd of ['east', 'north']) {
      if (only && sd !== only.side) continue;
      let sw, sh, Lin, Win;
      if (sd === 'east') { sh = Wg; sw = Asub / Wg; Lin = Lg + gap + sw; Win = Wg; } else { sw = Lg; sh = Asub / Lg; Lin = Lg; Win = Wg + gap + sh; }
      const Lf = Lin + 2 * ring, Wf = Win + 2 * ring, F = Lf * Wf + gateA, S = (Lf + 2 * sb) * (Wf + 2 * sb) - Lf * Wf;
      let G = F / Math.max(0.05, 1 - kk - land);
      if (land * G < S) G = (F + S) / Math.max(0.05, 1 - kk);
      const ar = Math.max(Lf, Wf) / Math.min(Lf, Wf), score = G * (1 + 0.2 * Math.max(0, ar - 2.5));
      if (!best || score < best.score) best = { c, r, Lg, Wg, side: sd, sw, sh, Lin, Win, Lf, Wf, F, S, G, score };
    }
  }
  const B = best, G = B.G, landTop = Math.max(0, land * G - B.S), subGap = gap * (B.side === 'east' ? B.Wg : B.Lg);
  const parts = {
    buildings: n * N.building.footprintM2,
    yards: n * N.generators.yardAreaM2,
    heatRejection: n * N.heatRejection.groundAreaM2,
    outsideYards: n * N.westAreaM2,
    buildingRoads: n * N.block.road.ringM2,
    gaps: B.Lg * B.Wg - n * N.block.areaM2 + n * N.block.cornersM2 + subGap + gateA,
    substation: Asub,
    roadAndFence: B.Lf * B.Wf - B.Lin * B.Win,
    setbackAndLandscape: B.S + landTop,
    drainageAndCorridors: kk * G,
  };
  return {
    buildings: n, mwEach, block: unit,
    columns: B.c, rows: B.r, gapM: gap, gridLengthM: B.Lg, gridWidthM: B.Wg,
    substationSide: B.side, substationLengthM: B.sw, substationWidthM: B.sh,
    insideLengthM: B.Lin, insideWidthM: B.Win, fenceLengthM: B.Lf, fenceWidthM: B.Wf,
    fencedM2: B.F, setbackM2: B.S, siteM2: G, score: B.score,
    importMVA: mva, substation: sub, landscapeBeyondSetbackM2: landTop, parts,
    mwPerHa: P.campusMW / (G / 1e4), buildingCover: n * N.building.footprintM2 / G,
  };
}

// The artifact's reading of the tool today, for its comparison table: halls 1.5 kW/m² × 2.2 ÷ 2 storeys
// (733 m² per MW), standby yard 68 m² per MW (T1 leader), substation AIS 1.2 ha or GIS 0.4 ha, inside a 10 m setback
// with 15 % held back, on a square site. Site area in m².
export function toolTodaySiteM2(P) {
  const need = P.campusMW * (733.3 + 68) + (P.subType === 'AIS' ? 12000 : 4000), a = Math.sqrt(need / 0.85) + 20;
  return a * a;
}

// The checks, in the artifact's order and words. level: ok, caution or note (the artifact has no "problem" check).
// Pass the preset to add the artifact's last line, the count of inputs changed from it.
export function buildingChecks(P, block, campus, preset) {
  const n = block, g = n.generators, hr = n.heatRejection, fu = n.fuel, C = campus, out = [];
  const add = (level, text) => out.push({ level, text });
  const air = P.density < 6, giaMW = n.building.grossFloorM2 / P.itMW, rg = air ? [500, 910] : [230, 450], t = air ? 'air-cooled cloud' : 'liquid-cooled AI';
  if (giaMW >= rg[0] && giaMW <= rg[1]) add('ok', 'Gross floor ' + f0(giaMW) + ' m² per MW IT, inside the ' + rg[0] + ' to ' + rg[1] + ' seen for ' + t + ' buildings.');
  else add('caution', 'Gross floor ' + f0(giaMW) + ' m² per MW IT, outside the ' + rg[0] + ' to ' + rg[1] + ' seen for ' + t + ' buildings. Check the density and the gross-up together.');
  const hrg = air ? [3, 9] : [7, 60], hallWord = air ? 'cloud' : 'AI';
  if (n.halls.hallMW >= hrg[0] - 1e-9 && n.halls.hallMW <= hrg[1] + 1e-9) add('ok', n.halls.count + ' halls of ' + f1(n.halls.hallMW) + ' MW, inside the ' + hrg[0] + ' to ' + hrg[1] + ' MW range for ' + hallWord + ' halls.');
  else add('caution', n.halls.count + ' halls of ' + f1(n.halls.hallMW) + ' MW, outside the ' + hrg[0] + ' to ' + hrg[1] + ' MW range for ' + hallWord + ' halls.');
  if (n.halls.across === 2) add('note', 'Two data halls across, ' + n.halls.perRow + ' along: the building is ' + f0(n.building.depthM) + ' m deep and ' + f0(n.building.lengthM) + ' m long. The published halls behind the depth are 55 to 90 m deep.');
  const rows = Math.max(g.north.rows, g.south.rows), faceUse = g.north.usedM / n.building.lengthM * 100;
  if (rows > 1) add('caution', 'The sets need ' + rows + ' rows in a yard. Stack them (generator levels) or use both faces.');
  else add(g.twoYards ? 'note' : 'ok', (g.twoYards ? 'Two yards: ' : 'One yard: ') + g.sets + ' sets use ' + f0(faceUse) + ' % of the ' + f0(n.building.lengthM) + ' m face' + (g.twoYards ? ' on each side.' : '.') + (g.ancillaryInYard ? ' Sprinklers and the tanker stand fit in the spare length.' : ' Sprinklers and the tanker stand go to the west end.'));
  const mwe = g.sets * P.genMWe / P.itMW, mr = air ? [1.2, 2.0] : [1.2, 1.8], mrt = f1(mr[0]) + ' to ' + f1(mr[1]);
  if (mwe >= mr[0] && mwe <= mr[1]) add('ok', 'Installed standby ' + f2(mwe) + ' MWe per MW IT, inside the ' + mrt + ' seen in published schemes.');
  else add('caution', 'Installed standby ' + f2(mwe) + ' MWe per MW IT, outside the ' + mrt + ' seen in published schemes.');
  if (P.hrLoc === 'roof') {
    if (hr.onGround > 0) add('caution', 'The roof holds ' + hr.onRoof + ' of ' + hr.units + ' heat rejection units. The other ' + hr.onGround + ' go to a ground yard at the east end.');
    else add('ok', 'All ' + hr.units + ' heat rejection units fit on the roof, using ' + f0(hr.roofShare * 100) + ' % of the usable roof.');
  } else add('note', 'All ' + hr.units + ' heat rejection units on the ground: ' + f0(hr.groundAreaM2) + ' m² of yard.');
  if (fu.bellyM3PerSet <= 42) add('ok', 'Belly tanks of about ' + f0(fu.bellyM3PerSet) + ' m³ per set hold ' + P.bellyH + ' h at full load. Iron Mountain uses 42 m³ for 48 h.');
  else add('caution', 'Belly tanks would need about ' + f0(fu.bellyM3PerSet) + ' m³ per set for ' + P.bellyH + ' h at full load, more than the 42 m³ seen. Hold fewer hours in the belly tanks.');
  if (fu.bulkM3 > 0) add('note', 'Bulk fuel ' + f0(fu.bulkM3) + ' m³ for ' + fu.bulkHours + ' h beyond the belly tanks: about ' + f0(fu.tankFarmM2) + ' m² of tank farm (judgement).');
  if (n.block.road && n.block.road.widthM > 0) add('note', 'A ' + f1(n.block.road.widthM) + ' m road runs round every face of each building, ' + f1(n.block.road.clearM) + ' m clear of it; the yards and the parking zone sit outside the road (the owner\'s rule, 14 December 2026).');
  const top = n.building.topOfRoofPlantM, stackH = g.flueHeightM;
  add('note', 'Building ' + f1(top) + ' m to the top of the roof plant; flues ' + f1(stackH) + ' m. Dublin consents sit at 13 to 20 m, West London and Slough at 23 to 30 m.');
  if (stackH < top) add('caution', 'The flues end ' + f1(top - stackH) + ' m below the top of the roof plant. The parapet-plus rule is a planning value; the air-quality model may push the flues higher.');
  if (C.buildingCover >= 0.15 && C.buildingCover <= 0.30) add('ok', 'Buildings cover ' + f0(C.buildingCover * 100) + ' % of the campus site, inside the 15 to 30 % seen on Irish and UK campuses.');
  else add('note', 'Buildings cover ' + f0(C.buildingCover * 100) + ' % of the campus site; Irish and UK campuses show 15 to 30 %.');
  if (C.mwPerHa >= 3.4 && C.mwPerHa <= 11.6) add('ok', f1(C.mwPerHa) + ' MW IT per gross hectare, inside the 3.4 to 11.6 of edge-of-town campuses (median 6.6).');
  else add('note', f1(C.mwPerHa) + ' MW IT per gross hectare; edge-of-town campuses show 3.4 to 11.6 (median 6.6). Dense urban plots go higher.');
  if (String(P.subKV) === '132' && C.importMVA > 400) add('note', 'About ' + f0(C.importMVA) + ' MVA at 110 to 150 kV needs ' + C.substation.stations + ' stations here; a 220 to 400 kV connection is more likely (inference).');
  // The gap between buildings (the owner, 2026-12-19, OPEN-QUESTIONS 322 (a)): kept, and flagged as a judgement that
  // assumes sprinklers. A flag, never a limit.
  if (C && C.buildings > 1) add('caution', 'The ' + f0(P.blockGap) + ' m gap between buildings is a judgement that assumes sprinklers: no published fire-separation rule for data centre buildings was found. Without sprinklers, BR 187 (UK) asks for 18 m between walls 100 m long and 15 m high when 20 % of them is unprotected, and 36 m at 40 %. Check it with the fire engineer.');
  if (preset) {
    const eng = BUILDING_INPUTS.filter((p) => isEngineerValue(P, p.key, preset)).length;
    if (eng) add('note', eng + ' input' + (eng > 1 ? 's differ' : ' differs') + ' from the preset and ' + (eng > 1 ? 'are' : 'is') + ' marked as your value.');
  }
  return out;
}

// The area schedule for one block, as the artifact lists it: the parts of the block, then the floor inside the
// building. Each row: m², m² per MW IT and share of the total.
export function blockSchedule(P, block) {
  const n = block, itMW = block.itMW, tot = n.block.areaM2, b = n.building, g = n.generators;
  const row = (key, label, m2, total) => ({ key, label, m2, m2PerMW: m2 / itMW, share: m2 / total });
  const parts = [row('footprint', 'Building footprint, ' + f0(b.lengthM) + ' × ' + f0(b.depthM) + ' m', b.footprintM2, tot)];
  const rd = n.block.road;
  if (rd && rd.ringM2 > 0) parts.push(row('road', 'Road round the building, ' + f1(rd.widthM) + ' m wide, ' + f1(rd.clearM) + ' m clear of each face', rd.ringM2, tot));
  parts.push(row('yards', 'Generator yard' + (b.lengthM < b.depthM ? (g.twoYards ? 's, north and south faces' : ', north face') : g.twoYards ? 's, both long faces' : ', one long face') + ', ' + f0(P.yardD) + ' m deep', g.yardAreaM2, tot));
  if (n.heatRejection.groundAreaM2 > 0) parts.push(row('heatRejection', 'Heat rejection on the ground', n.heatRejection.groundAreaM2, tot));
  if (n.parking.areaM2 > 0) parts.push(row('parking', 'Parking, ' + n.parking.spaces + ' spaces', n.parking.areaM2, tot));
  if (g.ancillaryOutsideM2 > 0) parts.push(row('ancillaries', 'Sprinklers and tanker stand outside the yard', g.ancillaryOutsideM2, tot));
  if (n.fuel.tankFarmM2 > 0) parts.push(row('bulkFuel', 'Bulk fuel beyond the belly tanks', n.fuel.tankFarmM2, tot));
  if (n.block.cornersM2 > 1) parts.push(row('corners', 'Corners beside the yards', n.block.cornersM2, tot));
  const gia = b.grossFloorM2;
  const inside = [
    row('whiteSpace', 'White space, ' + n.halls.count + ' halls' + (n.halls.across === 2 ? ', two across' : ''), b.whiteSpaceM2, gia),
    row('electrical', 'Electrical gallery: UPS, batteries, LV boards', gia * b.shares.electrical, gia),
    row('mechanical', 'Mechanical gallery: ' + (P.density < 6 ? 'fan walls or CRAH units' : 'CDUs and pumps'), gia * b.shares.mechanical, gia),
    row('support', 'Offices, entrance, welfare, loading', gia * b.shares.support, gia),
  ];
  return {
    parts, total: row('block', 'Block, ' + f0(n.block.lengthM) + ' × ' + f0(n.block.widthM) + ' m', tot, tot),
    inside, grossFloor: row('grossFloor', 'Gross floor area', gia, gia),
    buildingAndYardsPerMW: n.block.buildingAndYardsM2 / itMW,
  };
}

// The campus land schedule, as the artifact lists it: rows under 0.5 m² are left out. Each row: m², ha, m² per MW IT
// of the campus and share of the site.
export function campusSchedule(P, campus) {
  const C = campus, p = C.parts, G = C.siteM2, b = C.block.building;
  const row = (key, label, m2) => ({ key, label, m2, ha: m2 / 1e4, m2PerMW: m2 / P.campusMW, share: m2 / G });
  const rows = [
    row('buildings', 'Building footprints, ' + C.buildings + ' × ' + f1(C.mwEach) + ' MW IT (' + f0(b.lengthM) + ' × ' + f0(b.depthM) + ' m)', p.buildings),
    row('yards', 'Generator yards', p.yards),
    row('heatRejection', 'Heat rejection on the ground', p.heatRejection),
    row('outsideYards', 'Parking and items outside the yards', p.outsideYards),
    row('buildingRoads', 'Roads round the buildings, with the clear strips', p.buildingRoads),
    row('gaps', 'Gaps between blocks, corners, gatehouse', p.gaps),
    row('substation', 'Substation, ' + (P.subType === 'AIS' ? 'AIS' : 'GIS') + ', ' + C.substation.text + ', ' + f0(C.importMVA) + ' MVA', p.substation),
    row('roadAndFence', 'Loop road and fence zone', p.roadAndFence),
    row('setbackAndLandscape', 'Setback and landscape', p.setbackAndLandscape),
    row('drainageAndCorridors', 'Drainage and utility corridors', p.drainageAndCorridors),
  ].filter((r) => r.m2 > 0.5);
  return { rows, total: row('site', 'Site needed', G) };
}

// The artifact's "Copy inputs and results" figures, with its names and rounding.
export function buildingSummary(P, block, campus) {
  const n = block, C = campus;
  return {
    whiteSpace_m2: Math.round(n.building.whiteSpaceM2), grossFloor_m2: Math.round(n.building.grossFloorM2), footprint_m2: Math.round(n.building.footprintM2),
    building_LxDxH_m: [+n.building.lengthM.toFixed(1), n.building.depthM, +n.building.topOfRoofPlantM.toFixed(1)],
    halls: n.halls.count, hall_MW: +n.halls.hallMW.toFixed(2), generatorSets: n.generators.sets, generatorYards: n.generators.twoYards ? 2 : 1,
    heatRejectionUnits: n.heatRejection.units, roofUnits: n.heatRejection.onRoof,
    buildingAndYards_m2_per_MW: Math.round(n.block.buildingAndYardsM2 / P.itMW), block_m2: Math.round(n.block.areaM2),
    campusBlocks: C.buildings, campusFenced_ha: +(C.fencedM2 / 1e4).toFixed(2), campusSite_ha: +(C.siteM2 / 1e4).toFixed(2),
    campus_MW_per_ha: +C.mwPerHa.toFixed(1), buildingCover_pct: +(C.buildingCover * 100).toFixed(1),
    substation_ha: C.substation.ha, leftOnSite_ha: +(P.siteHa - C.siteM2 / 1e4).toFixed(2),
  };
}

// Everything at once, as the artifact's page works it out: the inputs (preset plus changes), then the block, the
// campus, the checks, the schedules and the summary. With any input error, only the inputs and the errors come back,
// as the page shows the errors and stops.
export function buildingBlock(values = {}, preset = 'cloud') {
  const { inputs: P, errors, ok } = prepareBuildingInputs(values, preset);
  const labels = buildingInputLabels(P, preset);
  if (!ok) return { preset, inputs: P, errors, labels };
  const block = computeBlock(P), campus = computeCampus(P, block);
  return {
    preset, inputs: P, errors, labels, block, campus,
    checks: buildingChecks(P, block, campus, preset),
    schedule: blockSchedule(P, block), campusSchedule: campusSchedule(P, campus),
    summary: buildingSummary(P, block, campus),
    toolTodaySiteM2: toolTodaySiteM2(P),
    siteLeftHa: P.siteHa - campus.siteM2 / 1e4,
  };
}
