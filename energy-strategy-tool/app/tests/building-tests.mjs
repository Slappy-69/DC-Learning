// 104 to 109 (88 to 93 on feature/site-building-calc). The building block ported from the owner's artifact "Data centre building block" (claude.ai artifact
// a6fe145d-6c43-4ee1-a558-a231d83b1cc6, version 1794776593-970a) into src/engine/building.js. Notes:
// docs/planning/SITE-BUILDING-CALC-PORT.md. The module is not wired into the run, the ranking, the costs, the PDF or any
// screen (test 109).
//
// Every expected figure below is a figure the artifact's page displays for its two presets, or for the changed inputs
// named, read off the artifact's own calculation on 2026-12-08: the tiles, the area schedule, "Building and plant",
// the checks, the campus table, the comparison with the tool today and "Copy inputs and results". The helpers f0, f1
// and f2 are the artifact's number formats.

import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import {
  BUILDING_INPUTS, BUILDING_PRESETS, BUILDING_KIND, BUILDING_NOT_VERIFIED, buildingPreset, buildingSource, buildingInputLabels,
  prepareBuildingInputs, substationArea, computeBlock, computeCampus, buildingChecks, buildingBlock,
  buildingRecord, BUILDING_PROJECT_LABEL,
} from '../src/engine/building.js';
import { designerModel, siteDesignOf, FROM_MAIN } from '../src/components/site/designerModel.js';
import { placeCampusOnSite, campusPieces } from '../src/components/site/campusOnSite.js';
import { buildSiteModel } from '../src/engine/site.js';
import { referenceT1, normalizeInputs, buildDefaultInputs } from '../src/engine/defaults.js';
import { computeKeyOf } from '../src/runState.js';
import { hashInputs } from '../src/engine/runlog.js';
import { studyFile, readStudyFile } from '../src/engine/study.js';

const f0 = (n) => Math.round(n).toLocaleString('en-GB');
const f1 = (n) => (Math.round(n * 10) / 10).toLocaleString('en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = (n) => n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// What the artifact's page shows, built from the port's numbers in the page's own words and formats.
function shown(r) {
  const P = r.inputs, b = r.block, B = b.building, g = b.generators, hr = b.heatRejection, C = r.campus;
  const row = (x, total) => `${x.label} | ${f0(x.m2)} | ${f0(x.m2PerMW)} | ${total ? '100' : f1(x.share * 100)} %`;
  const yard = (S, nm) => (S.sets ? `${nm} ${S.sets} sets, ${S.positions} positions × ${f0(P.pitch)} m${S.rows > 1 ? `, ${S.rows} rows` : ''}${g.levels > 1 ? `, ${g.levels} levels` : ''}` : '');
  const cs = B.crossSection;
  return {
    tiles: [
      `Building and yards per MW IT: ${f0(b.block.buildingAndYardsM2 / P.itMW)} m²; building ${f0(B.footprintM2 / P.itMW)} m²`,
      `Campus for ${f0(P.campusMW)} MW IT: ${f1(C.siteM2 / 1e4)} ha; ${C.buildings} × ${f1(C.mwEach)} MW, ${f1(C.mwPerHa)} MW IT per hectare`,
      `Site per MW IT: ${f0(C.siteM2 / P.campusMW)} m²; fenced campus ${f0(C.fencedM2 / P.campusMW)} m²`,
      `${r.siteLeftHa >= 0 ? 'Left on' : 'Short on'} a ${f1(P.siteHa)} ha site: ${f1(Math.abs(r.siteLeftHa))} ha`,
    ],
    schedule: [...r.schedule.parts.map((x) => row(x)), row(r.schedule.total, true)],
    inside: [...r.schedule.inside.map((x) => row(x)), row(r.schedule.grossFloor, true)],
    plant: [
      `Building: ${f0(B.lengthM)} × ${f0(B.depthM)} m (${f1(B.lengthM / B.depthM)} : 1), ${P.storeys} storey${P.storeys > 1 ? 's' : ''}, ${f1(B.topOfRoofPlantM)} m to the top of the roof plant`,
      `Cross-section: Mechanical ${f1(cs.mechanicalM)} m, halls ${f1(cs.hallsM)} m, electrical ${g.twoYards ? `${f1(cs.electricalSouthM)} + ${f1(cs.electricalNorthM)}` : f1(cs.electricalNorthM)} m; offices and loading ${f1(B.supportStripM)} m at the west end`,
      `Data halls: ${b.halls.count} halls of ${f1(b.halls.hallMW)} MW, ${b.halls.perFloor} per floor, ${f0(b.halls.whiteSpaceEachM2)} m² each`,
      `Standby generators: ${g.sets} × ${f2(P.genMWe)} MWe = ${f1(g.installedMWe)} MWe for a ${f1(g.peakMW)} MW peak (${g.needed} needed + ${g.spare} spare)`,
      `Yards: ${[yard(g.north, 'North:'), yard(g.south, 'South:')].filter(Boolean).join('; ')}`,
      `Flues: ${f1(g.flueHeightM)} m above ground`,
      `Heat rejection: ${hr.units} units × ${f2(P.hrMW)} MW = ${f1(hr.units * P.hrMW)} MW installed: ${hr.onRoof} on the roof, ${hr.onGround} on the ground`,
      `Fuel: About ${f0(b.fuel.bellyM3PerSet)} m³ belly tank per set${b.fuel.bulkM3 > 0 ? `; bulk ${f0(b.fuel.bulkM3)} m³` : '; no tank farm'}; tanker stand ${f0(P.tankerBay)} m²`,
    ],
    campus: [
      ...r.campusSchedule.rows.map((x) => `${x.label} | ${f2(x.ha)} | ${f0(x.m2PerMW)} | ${f1(x.share * 100)} %`),
      `Site needed | ${f2(r.campusSchedule.total.ha)} | ${f0(r.campusSchedule.total.m2PerMW)} | 100 %`,
      `${C.buildings} equal buildings on a ${C.columns} × ${C.rows} grid ${f0(P.blockGap)} m apart, substation at the ${C.substationSide === 'east' ? 'east end' : 'north side'}; fenced campus ${f2(C.fencedM2 / 1e4)} ha`,
    ],
    compare: `Site for ${f0(P.campusMW)} MW IT: tool today ${f1(r.toolTodaySiteM2 / 1e4)} ha, this model ${f1(C.siteM2 / 1e4)} ha; substation ${f2(C.substation.ha)} ha ${P.subType}; this model leaves ${f1(P.siteHa - C.siteM2 / 1e4)} ha`,
  };
}
const checksOf = (r) => r.checks.map((c) => `${c.level}: ${c.text}`);
// The artifact has no road round each building (the owner's rule of 2026-12-14, OPEN-QUESTIONS 308; inputs bldgRoad and
// bldgClear) and one row of halls (the owner's two halls across of 2026-12-15, OPEN-QUESTIONS 323; input hallsWide):
// all three are turned off to compare with the artifact's own figures, and the count line those values raise is left
// out, so the artifact's words and figures stand as before.
// The standby yard of the artifact too (5 m pitch, 21 m deep; the owner's 6.25 m and 25 m of 2026-12-19, OPEN-QUESTIONS
// 321), and its words without the gap flag the owner asked for on 2026-12-19 (OPEN-QUESTIONS 322 (a)).
const NO_ROAD = Object.freeze({ bldgRoad: 0, bldgClear: 0, hallsWide: '1', pitch: 5, yardD: 21 });
function artBlock(values = {}, preset = 'cloud') {
  const r = buildingBlock({ ...NO_ROAD, ...values }, preset);
  if (!r.checks) return r;
  const checks = [];
  for (const c of r.checks) {
    if (/gap between buildings is a judgement that assumes sprinklers/.test(c.text)) continue;
    const m = /^(\d+) inputs? differs? from the preset/.exec(c.text);
    if (!m) { checks.push(c); continue; }
    const k = Number(m[1]) - Object.keys(NO_ROAD).length;
    if (k > 0) checks.push({ ...c, text: `${k} input${k > 1 ? 's differ' : ' differs'} from the preset and ${k > 1 ? 'are' : 'is'} marked as your value.` });
  }
  return { ...r, checks };
}
// The figures of the artifact's "Copy inputs and results", for the keys given.
function summaryHas(r, want) {
  for (const [k, v] of Object.entries(want)) {
    if (typeof v === 'number' && !Number.isInteger(v)) assert.ok(Math.abs(r.summary[k] - v) < 1e-9, `${k}: ${r.summary[k]}, the artifact shows ${v}`);
    else assert.deepEqual(r.summary[k], v, k);
  }
}

// The checks every preset shows on the flues: the default flue rule (4 m above the parapet) ends below the roof plant (5 m).
const FLUES = [
  'note: Building 22.0 m to the top of the roof plant; flues 21.0 m. Dublin consents sit at 13 to 20 m, West London and Slough at 23 to 30 m.',
  'caution: The flues end 1.0 m below the top of the roof plant. The parapet-plus rule is a planning value; the air-quality model may push the flues higher.',
];

export async function buildingTests(test) {
  await test('104. Building block (artifact port), cloud preset: the artifact\'s tiles, area schedule, building and plant, campus table and copied results', () => {
    const r = artBlock({}, 'cloud');
    assert.deepEqual(r.errors, {});
    assert.deepEqual(shown(r), {
      tiles: [
        'Building and yards per MW IT: 485 m²; building 367 m²',
        'Campus for 100 MW IT: 12.6 ha; 4 × 25.0 MW, 8.0 MW IT per hectare',
        'Site per MW IT: 1,258 m²; fenced campus 918 m²',
        'Left on a 15.0 ha site: 2.4 ha',
      ],
      schedule: [
        'Building footprint, 169 × 65 m | 11,000 | 367 | 67.2 %',
        'Generator yard, one long face, 21 m deep | 3,554 | 118 | 21.7 %',
        'Parking, 55 spaces | 1,375 | 46 | 8.4 %',
        'Corners beside the yards | 444 | 15 | 2.7 %',
        'Block, 190 × 86 m | 16,373 | 546 | 100 %',
      ],
      inside: [
        'White space, 8 halls | 10,000 | 333 | 45.5 %',
        'Electrical gallery: UPS, batteries, LV boards | 5,511 | 184 | 25.1 %',
        'Mechanical gallery: fan walls or CRAH units | 4,509 | 150 | 20.5 %',
        'Offices, entrance, welfare, loading | 1,980 | 66 | 9.0 %',
        'Gross floor area | 22,000 | 733 | 100 %',
      ],
      plant: [
        'Building: 169 × 65 m (2.6 : 1), 2 storeys, 22.0 m to the top of the roof plant',
        'Cross-section: Mechanical 14.6 m, halls 32.5 m, electrical 17.9 m; offices and loading 15.2 m at the west end',
        'Data halls: 8 halls of 3.8 MW, 4 per floor, 1,250 m² each',
        'Standby generators: 19 × 2.80 MWe = 53.2 MWe for a 45.0 MW peak (17 needed + 2 spare)',
        'Yards: North: 19 sets, 19 positions × 5 m',
        'Flues: 21.0 m above ground',
        'Heat rejection: 25 units × 1.60 MW = 40.0 MW installed: 25 on the roof, 0 on the ground',
        'Fuel: About 36 m³ belly tank per set; no tank farm; tanker stand 300 m²',
      ],
      campus: [
        'Building footprints, 4 × 25.0 MW IT (141 × 65 m) | 3.67 | 367 | 29.2 %',
        'Generator yards | 1.18 | 118 | 9.4 %',
        'Parking and items outside the yards | 0.46 | 46 | 3.7 %',
        'Gaps between blocks, corners, gatehouse | 1.26 | 126 | 10.0 %',
        'Substation, GIS, 2 transformers, 160 MVA | 0.90 | 90 | 7.2 %',
        'Loop road and fence zone | 1.71 | 171 | 13.6 %',
        'Setback and landscape | 1.89 | 189 | 15.0 %',
        'Drainage and utility corridors | 1.51 | 151 | 12.0 %',
        'Site needed | 12.58 | 1,258 | 100 %',
        '4 equal buildings on a 2 × 2 grid 15 m apart, substation at the east end; fenced campus 9.18 ha',
      ],
      compare: 'Site for 100 MW IT: tool today 11.2 ha, this model 12.6 ha; substation 0.90 ha GIS; this model leaves 2.4 ha',
    });
    assert.deepEqual(r.summary, {
      whiteSpace_m2: 10000, grossFloor_m2: 22000, footprint_m2: 11000, building_LxDxH_m: [169.2, 65, 22], halls: 8, hall_MW: 3.75,
      generatorSets: 19, generatorYards: 1, heatRejectionUnits: 25, roofUnits: 25, buildingAndYards_m2_per_MW: 485, block_m2: 16373,
      campusBlocks: 4, campusFenced_ha: 9.18, campusSite_ha: 12.58, campus_MW_per_ha: 8, buildingCover_pct: 29.2, substation_ha: 0.9, leftOnSite_ha: 2.42,
    });
    // The artifact's own reference: "report: 485 cloud". The campus is 12.58 ha, not the report's 12.8 (see the notes).
    return 'cloud: 485 m² per MW IT of building and yards (the report\'s 485), 12.58 ha for 100 MW IT, 19 sets in one yard, 25 roof units';
  });

  await test('105. Building block (artifact port), AI preset: the artifact\'s tiles, area schedule, building and plant, campus table and copied results', () => {
    const r = artBlock({}, 'ai');
    assert.deepEqual(r.errors, {});
    assert.deepEqual(shown(r), {
      tiles: [
        'Building and yards per MW IT: 288 m²; building 175 m²',
        'Campus for 100 MW IT: 8.3 ha; 2 × 50.0 MW, 12.1 MW IT per hectare',
        'Site per MW IT: 825 m²; fenced campus 602 m²',
        'Left on a 15.0 ha site: 6.7 ha',
      ],
      schedule: [
        'Building footprint, 162 × 65 m | 10,500 | 175 | 53.9 %',
        'Generator yards, both long faces, 21 m deep | 6,785 | 113 | 34.9 %',
        'Parking, 53 spaces | 1,325 | 22 | 6.8 %',
        'Corners beside the yards | 856 | 14 | 4.4 %',
        'Block, 182 × 107 m | 19,466 | 324 | 100 %',
      ],
      inside: [
        'White space, 6 halls | 6,000 | 100 | 28.6 %',
        'Electrical gallery: UPS, batteries, LV boards | 7,866 | 131 | 37.5 %',
        'Mechanical gallery: CDUs and pumps | 5,244 | 87 | 25.0 %',
        'Offices, entrance, welfare, loading | 1,890 | 32 | 9.0 %',
        'Gross floor area | 21,000 | 350 | 100 %',
      ],
      plant: [
        'Building: 162 × 65 m (2.5 : 1), 2 storeys, 22.0 m to the top of the roof plant',
        'Cross-section: Mechanical 17.8 m, halls 20.4 m, electrical 13.4 + 13.4 m; offices and loading 14.5 m at the west end',
        'Data halls: 6 halls of 10.0 MW, 3 per floor, 1,000 m² each',
        'Standby generators: 31 × 2.80 MWe = 86.8 MWe for a 78.0 MW peak (28 needed + 3 spare)',
        'Yards: North: 16 sets, 16 positions × 5 m; South: 15 sets, 15 positions × 5 m',
        'Flues: 21.0 m above ground',
        'Heat rejection: 78 units × 1.00 MW = 78.0 MW installed: 78 on the roof, 0 on the ground',
        'Fuel: About 36 m³ belly tank per set; no tank farm; tanker stand 300 m²',
      ],
      campus: [
        'Building footprints, 2 × 50.0 MW IT (135 × 65 m) | 1.75 | 175 | 21.2 %',
        'Generator yards | 1.13 | 113 | 13.7 %',
        'Parking and items outside the yards | 0.22 | 22 | 2.7 %',
        'Gaps between blocks, corners, gatehouse | 0.67 | 67 | 8.1 %',
        'Substation, GIS, 2 transformers, 130 MVA | 0.90 | 90 | 10.9 %',
        'Loop road and fence zone | 1.35 | 135 | 16.4 %',
        'Setback and landscape | 1.24 | 124 | 15.0 %',
        'Drainage and utility corridors | 0.99 | 99 | 12.0 %',
        'Site needed | 8.25 | 825 | 100 %',
        '2 equal buildings on a 1 × 2 grid 15 m apart, substation at the north side; fenced campus 6.02 ha',
      ],
      compare: 'Site for 100 MW IT: tool today 11.2 ha, this model 8.3 ha; substation 0.90 ha GIS; this model leaves 6.7 ha',
    });
    assert.deepEqual(r.summary, {
      whiteSpace_m2: 6000, grossFloor_m2: 21000, footprint_m2: 10500, building_LxDxH_m: [161.5, 65, 22], halls: 6, hall_MW: 10,
      generatorSets: 31, generatorYards: 2, heatRejectionUnits: 78, roofUnits: 78, buildingAndYards_m2_per_MW: 288, block_m2: 19466,
      campusBlocks: 2, campusFenced_ha: 6.02, campusSite_ha: 8.25, campus_MW_per_ha: 12.1, buildingCover_pct: 21.2, substation_ha: 0.9, leftOnSite_ha: 6.75,
    });
    // The artifact's own reference: "report: 288 AI". The campus is 8.25 ha, not the report's 9.6 (see the notes).
    return 'AI: 288 m² per MW IT of building and yards (the report\'s 288), 8.25 ha for 100 MW IT, 31 sets in two yards, 78 roof units';
  });

  await test('106. Building block (artifact port): the artifact\'s checks, word for word, for both presets', () => {
    assert.deepEqual(checksOf(artBlock({}, 'cloud')), [
      'ok: Gross floor 733 m² per MW IT, inside the 500 to 910 seen for air-cooled cloud buildings.',
      'ok: 8 halls of 3.8 MW, inside the 3 to 9 MW range for cloud halls.',
      'ok: One yard: 19 sets use 56 % of the 169 m face. Sprinklers and the tanker stand fit in the spare length.',
      'ok: Installed standby 1.77 MWe per MW IT, inside the 1.2 to 2.0 seen in published schemes.',
      'ok: All 25 heat rejection units fit on the roof, using 28 % of the usable roof.',
      'ok: Belly tanks of about 36 m³ per set hold 48 h at full load. Iron Mountain uses 42 m³ for 48 h.',
      ...FLUES,
      'ok: Buildings cover 29 % of the campus site, inside the 15 to 30 % seen on Irish and UK campuses.',
      'ok: 8.0 MW IT per gross hectare, inside the 3.4 to 11.6 of edge-of-town campuses (median 6.6).',
    ]);
    assert.deepEqual(checksOf(artBlock({}, 'ai')), [
      'ok: Gross floor 350 m² per MW IT, inside the 230 to 450 seen for liquid-cooled AI buildings.',
      'ok: 6 halls of 10.0 MW, inside the 7 to 60 MW range for AI halls.',
      'note: Two yards: 31 sets use 50 % of the 162 m face on each side. Sprinklers and the tanker stand fit in the spare length.',
      'ok: Installed standby 1.45 MWe per MW IT, inside the 1.2 to 1.8 seen in published schemes.',
      'ok: All 78 heat rejection units fit on the roof, using 72 % of the usable roof.',
      'ok: Belly tanks of about 36 m³ per set hold 48 h at full load. Iron Mountain uses 42 m³ for 48 h.',
      ...FLUES,
      'ok: Buildings cover 21 % of the campus site, inside the 15 to 30 % seen on Irish and UK campuses.',
      'note: 12.1 MW IT per gross hectare; edge-of-town campuses show 3.4 to 11.6 (median 6.6). Dense urban plots go higher.',
    ]);
    // The checks raise notes and cautions only: nothing is hidden or resized (brief §2, principle 5).
    const r = artBlock({ itMW: 120 }, 'ai');
    assert.ok(r.block && r.campus, 'a block that breaks a range is still worked out');
    return 'cloud: 8 ok, 1 note, 1 caution (flues below the roof plant); AI: 6 ok, 3 notes, 1 caution';
  });

  await test('107. Building block (artifact port): the artifact\'s figures with changed inputs (substation, campus size, stacking, yards, ground cooling, storeys, bulk fuel, spares) and its input errors', () => {
    const out = [];
    // Substation type and voltage (report table 4). The report's own 100 MW campus figures are 12.8 ha cloud with GIS,
    // 14.7 with AIS, 9.6 ha AI with GIS, 11.8 with AIS; the artifact's calculation gives 12.58, 15.10, 8.25 and 10.79.
    let r = artBlock({ subType: 'AIS' }, 'cloud');
    summaryHas(r, { campusFenced_ha: 11.02, campusSite_ha: 15.1, campus_MW_per_ha: 6.6, buildingCover_pct: 24.3, substation_ha: 2.5, leftOnSite_ha: -0.1 });
    assert.equal(shown(r).tiles[3], 'Short on a 15.0 ha site: 0.1 ha');
    r = artBlock({ subType: 'AIS' }, 'ai');
    summaryHas(r, { campusFenced_ha: 7.88, campusSite_ha: 10.79, campus_MW_per_ha: 9.3, buildingCover_pct: 16.2, substation_ha: 2.5, leftOnSite_ha: 4.21 });
    r = artBlock({ subKV: '400' }, 'cloud');
    summaryHas(r, { campusFenced_ha: 11.6, campusSite_ha: 15.89, campus_MW_per_ha: 6.3, buildingCover_pct: 23.1, substation_ha: 3, leftOnSite_ha: -0.89 });
    r = artBlock({ subType: 'AIS', subKV: '400' }, 'ai');
    summaryHas(r, { campusFenced_ha: 13.97, campusSite_ha: 19.14, campus_MW_per_ha: 5.2, buildingCover_pct: 9.1, substation_ha: 8, leftOnSite_ha: -4.14 });
    assert.ok(checksOf(r).includes('note: Buildings cover 9 % of the campus site; Irish and UK campuses show 15 to 30 %.'));
    assert.ok(checksOf(r).includes('note: 2 inputs differ from the preset and are marked as your value.'));
    out.push('AIS 15.10 ha cloud, 10.79 ha AI');
    // A 600 MW campus: 20 buildings, three 110 to 150 kV stations, and the note that a higher voltage is more likely.
    r = artBlock({ campusMW: 600 }, 'cloud');
    summaryHas(r, { campusBlocks: 20, campusFenced_ha: 47.89, campusSite_ha: 65.6, campus_MW_per_ha: 9.1, buildingCover_pct: 33.5, substation_ha: 3.6, leftOnSite_ha: -50.6 });
    assert.equal(r.campusSchedule.rows.find((x) => x.key === 'substation').label, 'Substation, GIS, 3 stations of 3 to 4 transformers, 960 MVA');
    assert.ok(checksOf(r).includes('note: About 960 MVA at 110 to 150 kV needs 3 stations here; a 220 to 400 kV connection is more likely (inference).'));
    assert.ok(checksOf(r).includes('note: Buildings cover 34 % of the campus site; Irish and UK campuses show 15 to 30 %.'));
    // A 120 MW AI building: one long yard, the sprinklers and tanker stand go to the west end; stacked two high, they fit.
    r = artBlock({ itMW: 120 }, 'ai');
    summaryHas(r, { footprint_m2: 21000, building_LxDxH_m: [323.1, 65, 22], halls: 12, generatorSets: 62, generatorYards: 1, heatRejectionUnits: 156, roofUnits: 156, buildingAndYards_m2_per_MW: 232, block_m2: 32316, campusBlocks: 1, campusSite_ha: 8.25 });
    assert.ok(checksOf(r).includes('ok: One yard: 62 sets use 96 % of the 323 m face. Sprinklers and the tanker stand go to the west end.'));
    assert.ok(shown(r).schedule.includes('Sprinklers and tanker stand outside the yard | 800 | 7 | 2.5 %'), shown(r).schedule.join(' / '));
    r = artBlock({ itMW: 120, stackLevels: 2 }, 'ai');
    summaryHas(r, { generatorSets: 62, generatorYards: 1, block_m2: 31258, campusFenced_ha: 5.33, campusSite_ha: 7.3, campus_MW_per_ha: 13.7, buildingCover_pct: 24 });
    assert.ok(checksOf(r).includes('ok: One yard: 62 sets use 48 % of the 323 m face. Sprinklers and the tanker stand fit in the spare length.'));
    assert.equal(shown(r).plant[4], 'Yards: North: 62 sets, 31 positions × 5 m, 2 levels');
    out.push('120 MW AI building: 62 sets, 96 % of the face; 48 % stacked two high');
    // Both long faces forced; heat rejection all on the ground.
    r = artBlock({ yardMode: '2' }, 'cloud');
    summaryHas(r, { generatorYards: 2, buildingAndYards_m2_per_MW: 604, block_m2: 20371, campusFenced_ha: 10.73, campusSite_ha: 14.7 });
    assert.ok(checksOf(r).includes('note: Two yards: 19 sets use 30 % of the 169 m face on each side. Sprinklers and the tanker stand fit in the spare length.'));
    r = artBlock({ hrLoc: 'ground' }, 'cloud');
    summaryHas(r, { roofUnits: 0, heatRejectionUnits: 25, buildingAndYards_m2_per_MW: 597, block_m2: 20811, campusFenced_ha: 10.93, campusSite_ha: 14.97, leftOnSite_ha: 0.03 });
    assert.ok(checksOf(r).includes('note: All 25 heat rejection units on the ground: 3,354 m² of yard.'));
    assert.ok(shown(r).schedule.includes('Heat rejection on the ground | 3,354 | 112 | 16.1 %'), shown(r).schedule.join(' / '));
    // Four storeys of AI: the sets need two rows, and the roof holds only 40 of 78 units.
    r = artBlock({ storeys: 4 }, 'ai');
    summaryHas(r, { footprint_m2: 5250, building_LxDxH_m: [80.8, 65, 39], halls: 8, hall_MW: 7.5, generatorSets: 31, roofUnits: 40, buildingAndYards_m2_per_MW: 257, block_m2: 24728, campusSite_ha: 9.48 });
    assert.ok(checksOf(r).includes('caution: The sets need 2 rows in a yard. Stack them (generator levels) or use both faces.'));
    assert.ok(checksOf(r).includes('caution: The roof holds 40 of 78 heat rejection units. The other 38 go to a ground yard at the east end.'));
    assert.ok(checksOf(r).includes('note: Building 39.0 m to the top of the roof plant; flues 38.0 m. Dublin consents sit at 13 to 20 m, West London and Slough at 23 to 30 m.'));
    out.push('four AI storeys: 2 rows of sets, 40 of 78 units on the roof');
    // 72 h on site with 24 h in the belly tanks: a tank farm for the other 48 h.
    r = artBlock({ autonomy: 72, bellyH: 24 }, 'cloud');
    summaryHas(r, { block_m2: 17130, campusFenced_ha: 9.5, campusSite_ha: 13.01, campus_MW_per_ha: 7.7, buildingCover_pct: 28.2 });
    assert.ok(checksOf(r).includes('ok: Belly tanks of about 18 m³ per set hold 24 h at full load. Iron Mountain uses 42 m³ for 48 h.'));
    assert.ok(checksOf(r).includes('note: Bulk fuel 572 m³ for 48 h beyond the belly tanks: about 572 m² of tank farm (judgement).'));
    assert.equal(shown(r).plant[7], 'Fuel: About 18 m³ belly tank per set; bulk 572 m³; tanker stand 300 m²');
    // 2N sets and indoor transformers.
    r = artBlock({ redundancy: 'N2N', trafo: 'in' }, 'cloud');
    summaryHas(r, { generatorSets: 34, generatorYards: 2, buildingAndYards_m2_per_MW: 604, campusSite_ha: 14.7 });
    assert.ok(checksOf(r).includes('caution: Installed standby 3.17 MWe per MW IT, outside the 1.2 to 2.0 seen in published schemes.'));
    assert.equal(r.block.generators.transformers, 'indoors');
    out.push('72 h with 24 h in belly tanks: 572 m³ bulk; 2N: 34 sets, 3.17 MWe per MW IT');
    // The page's input errors stop the calculation.
    r = artBlock({ shSup: 40, grossUp: 1.2 }, 'cloud');
    assert.deepEqual(r.errors, { shSup: 'White space and offices leave no room for the galleries. Lower this or the gross-up.' });
    assert.equal(r.block, undefined);
    r = artBlock({ bellyH: 60 }, 'cloud');
    assert.deepEqual(r.errors, { bellyH: 'Belly tanks cannot hold more hours than the site holds.' });
    return out.join('; ');
  });

  await test('108. Building block (artifact port): every default keeps the artifact\'s label, reason and link; none is verified; changed inputs are marked as the engineer\'s; inputs and the substation table', () => {
    const keys = BUILDING_INPUTS.map((p) => p.key);
    assert.equal(keys.length, 58);
    assert.equal(new Set(keys).size, 58);
    for (const name of ['cloud', 'ai']) {
      const P = BUILDING_PRESETS[name];
      assert.deepEqual(Object.keys(P).filter((k) => k !== 'name').sort(), [...keys].sort(), `${name}: one value per input`);
      assert.ok(Object.isFrozen(P), `${name} preset cannot be changed by accident`);
      const v = buildingPreset(name); v.itMW = 1;
      assert.notEqual(BUILDING_PRESETS[name].itMW, 1, 'buildingPreset returns a copy');
    }
    assert.equal(BUILDING_PRESETS.cloud.name, 'Cloud, air-cooled');
    assert.equal(BUILDING_PRESETS.ai.name, 'AI, liquid-cooled');
    const count = (name) => {
      const c = {};
      for (const k of keys) {
        const s = buildingSource(k, name);
        assert.ok(['S', 'C', 'I', 'J', 'U'].includes(s.kind), `${name} ${k}: ${s.kind}`);
        assert.equal(s.label, BUILDING_KIND[s.kind]);
        assert.ok(s.reason.length > 5, `${name} ${k}: a reason`);
        assert.equal(s.verified, false, `${name} ${k}: never presented as verified`);
        assert.equal(s.note, BUILDING_NOT_VERIFIED);
        assert.ok(s.url === null || /^https:\/\//.test(s.url), `${name} ${k}: link`);
        c[s.kind] = (c[s.kind] || 0) + 1;
      }
      return c;
    };
    // 2026-12-19 (OPEN-QUESTIONS 321, 322 (a)): the set pitch and the yard depth sourced from measured drawings (were
    // judgement); the gap between buildings a judgement that assumes sprinklers (was inference).
    assert.deepEqual(count('cloud'), { S: 21, C: 4, J: 18, I: 11, U: 4 });
    assert.deepEqual(count('ai'), { S: 20, C: 4, I: 14, J: 16, U: 4 });
    // The artifact's words for a few, and the AI overrides.
    assert.deepEqual(buildingSource('density', 'cloud'), { key: 'density', kind: 'S', label: 'Sourced', reason: '3.0 kW/m² (2.25 to 4.0): RICS 2024 gives 2.5 to 4.0 kW/m² of net hall; VIRTUS 2.25 to 2.5; CyrusOne LON6 3.0.', url: 'https://ww3.rics.org/uk/en/journals/construction-journal/data-centre-demand-retrofit.html', verified: false, note: BUILDING_NOT_VERIFIED });
    assert.equal(buildingSource('density', 'ai').kind, 'C');
    assert.match(buildingSource('density', 'ai').reason, /Schneider RD99 Room 2, is 11\.4 kW\/m²/);
    assert.equal(buildingSource('shEl', 'cloud').kind, 'J');
    assert.equal(buildingSource('shEl', 'ai').kind, 'I');
    assert.equal(buildingSource('hrMW', 'ai').kind, 'I');
    assert.equal(buildingSource('redundancy', 'ai').reason, 'One spare per ten is the tool’s own rule.', 'no AI override: the cloud record stands');
    for (const k of ['campusMW', 'siteHa', 'subType', 'subKV']) assert.equal(buildingSource(k, 'cloud').kind, 'U');
    // A changed input becomes the engineer's value, with the preset's value beside it, and the checks count it.
    const one = buildingBlock({ itMW: 40 }, 'cloud');
    const L = one.labels.find((x) => x.key === 'itMW');
    assert.deepEqual([L.kind, L.label, L.value, L.presetValue], ['E', "Engineer's value", 40, 30]);
    assert.equal(one.labels.filter((x) => x.kind === 'E').length, 1);
    assert.equal(checksOf(one).at(-1), 'note: 1 input differs from the preset and is marked as your value.');
    assert.ok(!checksOf(buildingBlock({}, 'ai')).some((t) => /differ/.test(t)), 'no count line when nothing is changed');
    assert.equal(buildingChecks(one.inputs, one.block, one.campus).length, one.checks.length - 1, 'no preset given: no count line');
    assert.equal(buildingInputLabels(buildingPreset('ai'), 'ai').filter((x) => x.kind === 'E').length, 0);
    // The drawing-only inputs change no number.
    const base = buildingPreset('cloud'), drawn = { ...base, genL: 9, genH: 3, gantryH: 8, hrH: 4 };
    assert.deepEqual(computeCampus(drawn, computeBlock(drawn)), computeCampus(base, computeBlock(base)));
    assert.deepEqual(BUILDING_INPUTS.filter((p) => p.drawingOnly).map((p) => p.key), ['genL', 'genH', 'gantryH', 'hrH']);
    // The page's input handling: whole numbers rounded, ranges and options enforced, text read as numbers.
    let p = prepareBuildingInputs({ storeys: 2.6, entrances: '2', itMW: '45' }, 'cloud');
    assert.deepEqual([p.ok, p.inputs.storeys, p.inputs.entrances, p.inputs.itMW], [true, 3, 2, 45]);
    p = prepareBuildingInputs({ density: 0.1, redundancy: 'N3', hallMW: '' }, 'cloud');
    assert.deepEqual(p.errors, { density: 'Use a value from 0.5 to 40.', redundancy: 'Choose one of: P10, N1, N2, DR, N2N.', hallMW: 'Enter a number.' });
    assert.equal(p.inputs.density, 3, 'a refused value keeps the preset\'s value');
    assert.throws(() => buildingPreset('edge'), /Unknown building preset/);
    // The substation table (report table 4): one 110 to 150 kV station per 400 MVA; above 180 MVA a station is larger.
    assert.deepEqual(substationArea('GIS', '132', 160), { ha: 0.9, text: '2 transformers', stations: 1 });
    assert.deepEqual(substationArea('GIS', '132', 200), { ha: 1.2, text: '3 to 4 transformers', stations: 1 });
    assert.deepEqual(substationArea('AIS', '132', 130), { ha: 2.5, text: '2 transformers', stations: 1 });
    assert.deepEqual(substationArea('AIS', '132', 300), { ha: 4.0, text: '3 to 4 transformers', stations: 1 });
    assert.deepEqual(substationArea('GIS', '132', 700), { ha: 2.4, text: '2 stations of 3 to 4 transformers', stations: 2 });
    assert.deepEqual(substationArea('AIS', '132', 720), { ha: 8.0, text: '2 stations of 3 to 4 transformers', stations: 2 });
    assert.deepEqual(substationArea('GIS', '400', 1000), { ha: 3.0, text: '220 to 400 kV', stations: 1 });
    assert.deepEqual(substationArea('AIS', 400, 1000), { ha: 8.0, text: '220 to 400 kV', stations: 1 });
    return '58 inputs (55 from the artifact, the owner\'s two road inputs and the halls across); cloud 19 sourced, 4 calculated, 12 inference, 19 judgement, 4 your input; AI 18, 4, 15, 17, 4; none verified';
  });

  // Work package 43 (2026-12-10): the Site tab's building designer reads the module, for space planning only
  // (OPEN-QUESTIONS 296). Before it, nothing imported the module and the built page did not carry it.
  await test('109. Building block (artifact port): only the Site tab\'s building designer reads it (components/site/); no engine file, report or run does (except the fitted load, OPEN-QUESTIONS 356); it imports nothing and makes no network call; the worker carries it for the fitted load only', () => {
    const srcDir = new URL('../src/', import.meta.url);
    const files = readdirSync(srcDir, { recursive: true }).map(String).filter((f) => /\.(m?js|jsx)$/.test(f));
    const reads = (f, mod) => {
      const t = readFileSync(new URL(f.replace(/\\/g, '/'), srcDir), 'utf8');
      return new RegExp(`from\\s+['"][^'"]*\\/${mod}(\\.jsx?)?['"]`).test(t) || new RegExp(`import\\(\\s*['"][^'"]*\\/${mod}(\\.jsx?)?['"]`).test(t);
    };
    const importers = files.filter((f) => !/engine[\\/]building\.js$/.test(f)).filter((f) => reads(f, 'building')).map((f) => f.replace(/\\/g, '/')).sort();
    // "Site in 3D" (owner, 2026-12-15; OPEN-QUESTIONS 317) is a second screen of the Site tab that shows the design; its
    // scene arranges the buildings again when engines stand beside the halls (OPEN-QUESTIONS 324).
    assert.deepEqual(importers, ['components/site/BuildingDesigner.jsx', 'components/site/Site3DPanel.jsx', 'components/site/designerModel.js', 'components/site/siteScene.js'], 'only the Site tab\'s building views import engine/building.js');
    const designerReaders = files.filter((f) => reads(f, 'designerModel') || reads(f, 'BuildingDesigner')).map((f) => f.replace(/\\/g, '/')).sort();
    // The leader's site, laid out on the page's own thread after the ranking for the Site tab (OPEN-QUESTIONS 350), reads
    // the design too; it feeds nothing back (test 146), and the worker that runs the model still does not carry it (below).
    assert.deepEqual(designerReaders, ['components/SiteView.jsx', 'components/site/BuildingDesigner.jsx', 'components/site/Site3DPanel.jsx', 'components/site/fitLoad.js', 'components/site/leaderSite.js'], 'only the Site tab and the fitted load read the designer');
    // The one exception (owner, 2026-12-21; OPEN-QUESTIONS 356): with "Run with the IT load that fits" ticked, the run's
    // load follows the building design. The worker carries the designer for that search alone.
    const wsrc = readFileSync(new URL('worker.js', srcDir), 'utf8');
    assert.equal(wsrc.split('fitForSite(').length, 2, 'the worker uses the fit in one place only');
    const own = readFileSync(new URL('engine/building.js', srcDir), 'utf8');
    assert.ok(!/^\s*import\s/m.test(own) && !/\bfrom\s+['"]/.test(own), 'building.js imports nothing');
    for (const bad of [/\bfetch\s*\(/, /XMLHttpRequest/, /WebSocket/, /\bimport\s*\(/, /\brequire\s*\(/, /navigator\./, /document\./, /window\./]) {
      assert.ok(!bad.test(own), `building.js has no ${bad}`);
    }
    const worker = new URL('../dist/worker.js', import.meta.url);
    let built = 'not built';
    if (existsSync(worker)) {
      const w = readFileSync(worker, 'utf8');
      const html = readFileSync(new URL('../dist/energy-tool-single-file.html', import.meta.url), 'utf8');
      assert.ok(html.includes('Roof plant and screens above the parapet') && w.includes('Roof plant and screens above the parapet'), 'the page and the worker carry the designer');
      built = 'the page carries it for the Site tab, the worker for the fitted load';
    }
    return `${files.length} source files checked; read by ${importers.join(' and ')} only; ${built}`;
  });

  await test('110. The Site tab\'s building designer (work package 43, OPEN-QUESTIONS 291 to 297): one building per phase of the main inputs, the campus IT and the site area from the main inputs; one type for the campus; the source check on every default with the project\'s labels; a campus too big for the site is drawn in full and flagged; the design needs no run and changes no input hash; saved and reopened with a study', () => {
    const t1 = referenceT1('2027-01');
    const n1 = normalizeInputs(t1);
    // Space planning only: left out of the run's inputs, its key and its hash.
    assert.ok(!('siteDesign' in n1) && t1.siteDesign && t1.siteDesign.type === 'cloud', 'normalizeInputs leaves the design out');
    const changed = { ...t1, siteDesign: { type: 'ai', values: { storeys: 3 } } };
    assert.equal(computeKeyOf(changed), computeKeyOf(t1), 'a design change needs no run');
    assert.equal(hashInputs(normalizeInputs(changed)), hashInputs(n1), 'a design change leaves the input hash');
    // T1: four phases of 25 MW give four buildings; the artifact's own campus for 100 MW is also four of 25 MW.
    const cloud = designerModel(n1, siteDesignOf(t1), null);
    assert.ok(cloud.ok && cloud.main.buildings.length === 4 && cloud.main.campusMW === 100 && cloud.main.siteHa === 15);
    const art = buildingBlock({}, 'cloud');
    assert.equal(cloud.campus.buildings, art.campus.buildings);
    assert.ok(Math.abs(cloud.campus.siteM2 - art.campus.siteM2) < 1e-6, `campus ${cloud.campus.siteM2} against the artifact's ${art.campus.siteM2}`);
    // With the owner's road round each building (OPEN-QUESTIONS 308) T1's campus needs more than its 15 ha (flagged,
    // not enforced); without the road it fits, as the artifact's own campus does.
    assert.equal(cloud.checks[0].key, 'site-short');
    assert.equal(designerModel(n1, { type: 'cloud', values: { ...NO_ROAD } }, null).checks[0].key, 'site-fits');
    // The main inputs set the buildings: three phases of 40 MW, then unequal phases (a note), then a small site (a flag).
    const three = { ...t1, load: { ...t1.load, itMW: 120, phases: [12, 24, 36].map((m, i) => ({ itMW: 40, date: t1.load.phases[i].date })) } };
    const m3 = designerModel(normalizeInputs(three), siteDesignOf(three), null);
    assert.ok(m3.ok && m3.campus.buildings === 3 && Math.abs(m3.campus.mwEach - 40) < 1e-9 && Math.abs(m3.block.itMW - 40) < 1e-9);
    const uneven = { ...t1, load: { ...t1.load, itMW: 100, phases: [20, 30, 50].map((mw, i) => ({ itMW: mw, date: t1.load.phases[i].date })) } };
    const mu = designerModel(normalizeInputs(uneven), siteDesignOf(uneven), null);
    assert.ok(mu.ok && mu.campus.buildings === 3 && mu.checks.some((c) => c.key === 'phases-differ' && c.level === 'note'));
    const small = designerModel(n1, siteDesignOf(t1), 5);
    assert.ok(small.ok && small.campus.buildings === 4 && small.checks[0].key === 'site-short' && small.checks[0].level === 'caution', 'a campus that does not fit is drawn in full and flagged');
    // One type for the campus; the engineer's values (never the main inputs' three).
    const ai = designerModel(n1, siteDesignOf({ siteDesign: { type: 'ai', values: { storeys: 3, itMW: 999, campusMW: 5 } } }), null);
    assert.ok(ai.ok && ai.type === 'ai' && ai.P.storeys === 3 && ai.P.itMW === 25 && ai.P.campusMW === 100 && ai.changed === 1, 'the main inputs\' values cannot be entered in the designer');
    assert.ok(ai.checks.some((c) => c.key === 'changed'));
    const bad = designerModel(n1, siteDesignOf({ siteDesign: { type: 'cloud', values: { density: 99 } } }), null);
    assert.ok(!bad.ok && bad.errors.density && bad.records.find((r) => r.input.key === 'density').value === BUILDING_PRESETS.cloud.density);
    // The source check (OPEN-QUESTIONS 294): every default has the project's label and a check result.
    const results = new Set(['found', 'partly', 'different', 'not reachable', 'not checked', 'main inputs']);
    const tally = {};
    for (const type of ['cloud', 'ai']) {
      for (const p of BUILDING_INPUTS) {
        const r = buildingRecord(p.key, type);
        assert.ok(Object.values(BUILDING_PROJECT_LABEL).includes(r.project), `${type} ${p.key}: label ${r.project}`);
        assert.ok(results.has(r.check.result) && r.check.date === '2026-12-10', `${type} ${p.key}: check ${r.check.result}`);
        if (r.kind === 'I' || r.kind === 'J') assert.equal(r.project, 'judgement');
        if (r.project === BUILDING_PROJECT_LABEL.checked) assert.ok(r.check.result === 'found' && /^https:\/\//.test(r.url || '') && (r.kind === 'S' || r.kind === 'C'), `${type} ${p.key}: sourced needs a link where it was found`);
        if (FROM_MAIN.includes(p.key)) assert.equal(r.check.result, 'main inputs');
        assert.equal(r.verified, false);
        tally[`${type} ${r.project}`] = (tally[`${type} ${r.project}`] || 0) + 1;
      }
    }
    // Saved and reopened with a study; a study saved before the package opens with the cloud preset and no notice.
    const file = studyFile(changed, null, { savedAt: new Date('2026-12-10T12:00:00Z') });
    const back = readStudyFile(JSON.stringify(file));
    assert.ok(back.ok && back.inputs.siteDesign.type === 'ai' && back.inputs.siteDesign.values.storeys === 3, 'the design is kept in a study');
    const old = JSON.parse(JSON.stringify(file)); delete old.inputs.siteDesign;
    const back2 = readStudyFile(JSON.stringify(old));
    assert.ok(back2.ok && back2.inputs.siteDesign.type === 'cloud' && Object.keys(back2.inputs.siteDesign.values).length === 0 && !back2.added.some((a) => /siteDesign/.test(a)), 'an older study opens with the cloud preset');
    assert.ok(buildDefaultInputs().siteDesign.type === 'cloud');
    return `T1: ${cloud.campus.buildings} buildings of ${cloud.campus.mwEach} MW, ${(cloud.campus.siteM2 / 1e4).toFixed(2)} ha (buildingBlock on the same preset: ${(art.campus.siteM2 / 1e4).toFixed(2)}; the artifact's 12.58 without the road); 3 × 40 MW; uneven phases noted; 5 ha site flagged with all 4 drawn; labels ${Object.entries(tally).map(([k, v]) => `${k} ${v}`).join(', ')}; no run needed and the hash unchanged; kept in a study`;
  });
  await test('120. Two data halls across each building (owner, 2026-12-15; OPEN-QUESTIONS 323): the same floor, halls, sets and coolers in a building twice as deep and half as long; the mechanical gallery between the rows and an electrical gallery on each long face; a building with one hall on each floor keeps one across', () => {
    const out = [];
    for (const type of ['cloud', 'ai']) for (const itMW of [125, 60]) {
      const base = { ...buildingPreset(type), itMW, campusMW: itMW * 10 }, one = computeBlock({ ...base, hallsWide: '1' }), two = computeBlock(base), B = two.building;
      assert.deepEqual([one.halls.across, two.halls.across], [1, 2], type + ' ' + itMW);
      assert.ok(Math.abs(B.depthM - 2 * one.building.depthM) < 1e-9 && Math.abs(B.lengthM - one.building.lengthM / 2) < 1e-9, 'twice as deep, half as long');
      for (const k of ['whiteSpaceM2', 'grossFloorM2', 'footprintM2']) assert.ok(Math.abs(B[k] - one.building[k]) < 1e-6, k);
      assert.deepEqual([two.generators.sets, two.heatRejection.units], [one.generators.sets, one.heatRejection.units]);
      assert.equal(two.heatRejection.onRoof, two.heatRejection.units, 'every cooler on the roof');
      assert.ok(two.halls.perFloor === 2 * two.halls.perRow && two.halls.count === two.halls.perFloor * base.storeys && Math.abs(two.halls.count * two.halls.hallMW - itMW) < 1e-9);
      // The bands from south to north fill the depth, the same on both sides of the middle.
      assert.deepEqual(B.bands.map((x) => x.kind), ['electrical', 'halls', 'mechanical', 'halls', 'electrical']);
      B.bands.forEach((x, i) => { const y = B.bands[4 - i]; assert.ok(Math.abs(x.y0 + y.y1) < 1e-9 && (i === 0 ? Math.abs(x.y0 + B.depthM / 2) < 1e-9 : Math.abs(x.y0 - B.bands[i - 1].y1) < 1e-9)); });
      const halls = B.bands.filter((x) => x.kind === 'halls').reduce((s, x) => s + x.y1 - x.y0, 0); assert.ok(Math.abs(halls * (B.lengthM - B.supportStripM) * base.storeys - B.whiteSpaceM2) < 1e-6, 'the halls hold the white space');
      out.push(`${type} ${itMW} MW: ${f0(one.building.lengthM)} × ${f0(one.building.depthM)} m becomes ${f0(B.lengthM)} × ${f0(B.depthM)} m, ${two.halls.perRow} halls along`);
    }
    const small = computeBlock({ ...buildingPreset('cloud'), itMW: 8 }); assert.deepEqual([small.halls.across, small.halls.perFloor, small.building.depthM], [1, 1, 65]);
    assert.ok(buildingBlock({ itMW: 60 }).checks.some((c) => c.level === 'note' && /^Two data halls across, 4 along: the building is 130 m deep and 169 m long/.test(c.text)));
    assert.deepEqual(prepareBuildingInputs({ hallsWide: '3' }).errors, { hallsWide: 'Choose one of: 2, 1.' });
    return out.join('; ') + '; 8 MW: one hall on each floor, one across';
  });

  await test('116. The building design on the site plan (owner, 2026-12-14; OPEN-QUESTIONS 307): the designer\'s campus is placed whole inside the buildable area when it fits, with the substation nearest the grid POC; each block shows its building, generator yards, heat rejection and parking parts with the schedule\'s areas; a site too small draws every building and reports the part outside; nothing in the run reads it except the fitted load', () => {
    // T1 on 20 ha: with the owner's road round each building its campus needs about 16.2 ha, more than T1's own 15.
    const t0 = referenceT1('2027-01');
    const t1 = { ...t0, site: { ...t0.site, areaHa: 20 } };
    const n1 = normalizeInputs(t1);
    const model = designerModel(n1, siteDesignOf(t1), null);
    const site = buildSiteModel(n1);
    const pl = placeCampusOnSite(site, model);
    assert.ok(pl && pl.fits && pl.outsideM2 === 0, `T1 should fit: ${pl && pl.outsideHa} ha outside`);
    assert.equal(pl.buildings.length, 4);
    assert.ok(pl.flagged.every((p) => !(p.outsideShare > 0)), 'a piece of a campus that fits lies outside');
    // The parts carry the schedule's areas: buildings, generator yards, ground heat rejection and the west zones.
    const area = (k) => pl.pieces.filter((p) => p.kind === k).reduce((s, p) => s + (p.uv.x1 - p.uv.x0) * (p.uv.y1 - p.uv.y0), 0);
    const C = model.campus;
    const near = (a, b, what) => assert.ok(Math.abs(a - b) <= 1e-6 * Math.max(1, b), `${what}: ${a} against ${b}`);
    near(area('building'), C.parts.buildings, 'buildings');
    // The link road through each yard (review N-10, 2026-12-19) is yard land drawn as road.
    const links = pl.frame.links.reduce((s, q) => s + (q.rect.x1 - q.rect.x0) * (q.rect.y1 - q.rect.y0), 0);
    assert.ok(links > 0 && pl.frame.links.length >= pl.buildings.length, 'no link road through the yards');
    near(area('yard') + links, C.parts.yards, 'generator yards');
    near(area('hr'), C.parts.heatRejection, 'heat rejection on the ground');
    near(area('west'), C.parts.outsideYards, 'parking, fuel and extras');
    near(area('substation'), C.parts.substation, 'substation');
    // The road round each building (the owner's rule, OPEN-QUESTIONS 308): 7.5 m wide, 3 m clear of every face, with
    // the yards and the parking zone outside it; its land is the schedule's.
    const cp0 = campusPieces(model);
    assert.ok(cp0.road.widthM === 7.5 && cp0.road.clearM === 3 && cp0.roads.length === 4, 'a road round each of the four buildings');
    const ringArea = cp0.roads.reduce((s, q) => s + (q.outer.x1 - q.outer.x0) * (q.outer.y1 - q.outer.y0), 0) - C.parts.buildings;
    near(ringArea, C.parts.buildingRoads, 'roads round the buildings with their clear strips');
    for (const q of cp0.roads) {
      const b = cp0.pieces.find((p) => p.kind === 'building' && p.building === q.building).rect;
      for (const [k, d] of [['x0', b.x0 - q.inner.x0], ['y0', b.y0 - q.inner.y0], ['x1', q.inner.x1 - b.x1], ['y1', q.inner.y1 - b.y1]]) assert.ok(Math.abs(d - 3) < 1e-6, `clear strip ${k}: ${d}`);
      for (const [k, d] of [['x0', q.inner.x0 - q.outer.x0], ['y0', q.inner.y0 - q.outer.y0], ['x1', q.outer.x1 - q.inner.x1], ['y1', q.outer.y1 - q.inner.y1]]) assert.ok(Math.abs(d - 7.5) < 1e-6, `road ${k}: ${d}`);
      for (const p of cp0.pieces.filter((x) => x.building === q.building && x.kind !== 'building')) {
        const r = p.rect, inside = Math.min(r.x1, q.outer.x1) - Math.max(r.x0, q.outer.x0) > 1e-6 && Math.min(r.y1, q.outer.y1) - Math.max(r.y0, q.outer.y0) > 1e-6;
        assert.ok(!inside, `${p.name} lies on the road round building ${q.building}`);
      }
    }
    // Every part lies inside the fence, and no two parts overlap.
    const cp = campusPieces(model);
    for (const p of cp.pieces) assert.ok(p.rect.x0 >= -1e-6 && p.rect.y0 >= -1e-6 && p.rect.x1 <= cp.lengthM + 1e-6 && p.rect.y1 <= cp.widthM + 1e-6, `${p.name} outside the fence`);
    for (let i = 0; i < cp.pieces.length; i++) for (let j = i + 1; j < cp.pieces.length; j++) {
      const a = cp.pieces[i].rect, b = cp.pieces[j].rect;
      const ov = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), oh = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
      assert.ok(!(ov > 1e-6 && oh > 1e-6), `${cp.pieces[i].name} overlaps ${cp.pieces[j].name}`);
    }
    // The substation follows the POC: on the east edge, then on the west edge.
    const bb = site.boundary.xy.reduce((m, q) => ({ x0: Math.min(m.x0, q[0]), x1: Math.max(m.x1, q[0]), y: m.y + q[1] / site.boundary.xy.length }), { x0: Infinity, x1: -Infinity, y: 0 });
    const subX = (poc) => {
      const t = { ...t1, site: { ...t1.site, poc: site.toLatLon(poc) } };
      const s2 = buildSiteModel(normalizeInputs(t));
      const p2 = placeCampusOnSite(s2, model);
      const sub = p2.pieces.find((p) => p.kind === 'substation').uv;
      return { x: s2.toXYfromUV([(sub.x0 + sub.x1) / 2, (sub.y0 + sub.y1) / 2])[0], d: p2.subPocM, fits: p2.fits };
    };
    const east = subX([bb.x1, bb.y]), west = subX([bb.x0, bb.y]);
    assert.ok(east.fits && west.fits && east.x > west.x, `substation east ${east.x.toFixed(0)} m, west ${west.x.toFixed(0)} m`);
    // A site too small: every building drawn, the part outside reported and flagged.
    const tight = { ...t1, site: { ...t1.site, areaHa: 6 } };
    const nt = normalizeInputs(tight);
    const pt = placeCampusOnSite(buildSiteModel(nt), designerModel(nt, siteDesignOf(tight), null));
    assert.ok(pt && !pt.fits && pt.outsideHa > 0 && pt.buildings.length === 4 && pt.flagged.length > 0, 'a 6 ha site should not fit four 25 MW buildings');
    assert.ok(pt.res.layout.placed.some((q) => q.broken.some((r) => /outside the buildable area/.test(r.rule))));
    // Space planning only, except the fitted load (OPEN-QUESTIONS 356): no engine file, report or run imports it, and it imports nothing.
    const srcDir = new URL('../src/', import.meta.url);
    const own = readFileSync(new URL('components/site/campusOnSite.js', srcDir), 'utf8');
    assert.ok(!/^\s*import\s/m.test(own) && !/\bfrom\s+['"]/.test(own), 'campusOnSite.js imports nothing');
    const readers = readdirSync(srcDir, { recursive: true }).map(String).filter((f) => /\.(m?js|jsx)$/.test(f))
      .filter((f) => /from\s+['"][^'"]*\/campusOnSite(\.js)?['"]/.test(readFileSync(new URL(f.replace(/\\/g, '/'), srcDir), 'utf8'))).map((f) => f.replace(/\\/g, '/'));
    assert.deepEqual(readers.sort(), ['components/site/BuildingDesigner.jsx', 'components/site/fitLoad.js', 'components/site/siteScene.js'], 'only the building designer, the 3D site and the fitted load read it');
    return `T1 on 20 ha: fence ${f0(pl.lengthM)} × ${f0(pl.widthM)} m fits, ${pl.alongLongSide ? 'along' : 'across'} the long side, substation ${f0(pl.subPocM)} m from the POC; POC east/west moves the substation (${f0(east.x)} / ${f0(west.x)} m); 6 ha: ${f2(pt.outsideHa)} ha outside, ${pt.flagged.length} parts flagged, 4 buildings drawn`;
  });
}
