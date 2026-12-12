// The Site tab's building designer (work package 43; OPEN-QUESTIONS 291 to 297): the building block of the owner's
// artifact "Data centre building block" (engine/building.js) for the campus of the main inputs.
//  - Space planning only (row 296): nothing here feeds the run, the ranking, the costs or the PDF. The designer's
//    inputs (inputs.siteDesign) are left out of the run's inputs (normalizeInputs), so changing them needs no run.
//  - One building type for the whole campus, cloud (air-cooled) or AI (liquid-cooled) (row 293).
//  - The IT load, the campus load and the site area come from the main inputs (row 292); one building per phase of
//    "Load and phasing" (row 297). The artifact repeats one block, so the campus is drawn as that many equal buildings
//    at the average IT; when the phases differ, a note says so.
//  - Every check is a flag, never a limit: a campus that needs more land than the site has is drawn in full.
// Pure: no page.

import {
  BUILDING_INPUTS, BUILDING_PRESETS, prepareBuildingInputs, buildingRecord, isEngineerValue, computeBlock, computeCampus,
  buildingChecks, blockSchedule, campusSchedule, buildingSummary, toolTodaySiteM2,
} from '../../engine/building.js';

// Inputs taken from the main inputs, never entered in the designer.
export const FROM_MAIN = Object.freeze(['itMW', 'campusMW', 'siteHa']);
export const DESIGN_TYPES = Object.freeze([['cloud', 'Cloud, air-cooled'], ['ai', 'AI, liquid-cooled']]);
export const DESIGN_GROUPS = Object.freeze(['Building', 'Block', 'Standby power', 'Heat rejection', 'Block extras', 'Campus']);

const f1 = (n) => (Math.round(n * 10) / 10).toLocaleString('en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = (n) => n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// The designer's own state from the inputs: the type, and the engineer's values for the designer's inputs only.
export function siteDesignOf(inputs) {
  const d = inputs && inputs.siteDesign;
  const type = d && d.type === 'ai' ? 'ai' : 'cloud';
  const values = {};
  if (d && d.values && typeof d.values === 'object') {
    for (const p of BUILDING_INPUTS) if (!FROM_MAIN.includes(p.key) && Object.prototype.hasOwnProperty.call(d.values, p.key)) values[p.key] = d.values[p.key];
  }
  return { type, values };
}

// The campus of the main inputs: one building per phase with its IT load and date (row 297); the campus IT is their
// sum; the site area is the run's (a boundary sets it, otherwise the entered area).
export function campusFromMain(nInputs, siteAreaHa = null) {
  const buildings = ((nInputs.load && nInputs.load.phases) || [])
    .map((p, i) => ({ n: i + 1, itMW: Number(p.itMW) || 0, date: p.date || null }))
    .filter((b) => b.itMW > 0);
  const campusMW = buildings.reduce((s, b) => s + b.itMW, 0);
  const siteHa = siteAreaHa != null && siteAreaHa > 0 ? siteAreaHa : Number(nInputs.site && nInputs.site.areaHa) || 0;
  return { buildings, campusMW, siteHa };
}

// Everything the designer shows. nInputs: the normalised main inputs; design: siteDesignOf(inputs); siteAreaHa: the
// site model's gross area in ha (optional).
export function designerModel(nInputs, design, siteAreaHa = null) {
  const { type, values } = design;
  const main = campusFromMain(nInputs, siteAreaHa);
  const { inputs: P0, errors } = prepareBuildingInputs(values, type);
  const n = main.buildings.length;
  const mwEach = n ? main.campusMW / n : 0;
  const P = { ...P0, itMW: mwEach, campusMW: main.campusMW, siteHa: main.siteHa };
  const records = BUILDING_INPUTS.map((p) => {
    const fromMain = FROM_MAIN.includes(p.key);
    return {
      input: p, record: buildingRecord(p.key, type), value: P[p.key], fromMain,
      engineer: !fromMain && isEngineerValue(P, p.key, type),
      presetValue: BUILDING_PRESETS[type][p.key], error: errors[p.key] || null,
      entered: Object.prototype.hasOwnProperty.call(values, p.key) ? values[p.key] : null,
    };
  });
  const changed = records.filter((r) => r.engineer).length;
  if (!n) return { type, main, P, records, changed, errors: { ...errors, itMW: 'The main inputs have no phase with an IT load.' }, ok: false };
  if (Object.keys(errors).length) return { type, main, P, records, changed, errors, ok: false };

  const block = computeBlock(P);
  const campus = computeCampus(P, block, n);
  const checks = buildingChecks(P, block, campus).map((c) => ({ ...c }));
  const needHa = campus.siteM2 / 1e4;
  // The campus against the site (flag, never enforce: every building is drawn).
  if (main.siteHa > 0) {
    if (needHa > main.siteHa + 1e-9) checks.unshift({ level: 'caution', key: 'site-short', text: `The campus needs ${f2(needHa)} ha; the site has ${f2(main.siteHa)} ha, ${f2(needHa - main.siteHa)} ha short. All ${n} buildings are drawn: this is a flag, not a limit.` });
    else checks.unshift({ level: 'ok', key: 'site-fits', text: `The campus needs ${f2(needHa)} ha of the site's ${f2(main.siteHa)} ha; ${f2(main.siteHa - needHa)} ha are left.` });
  }
  const equal = main.buildings.every((b) => Math.abs(b.itMW - main.buildings[0].itMW) < 1e-6);
  if (!equal) checks.push({ level: 'note', key: 'phases-differ', text: `The phases differ (${main.buildings.map((b) => `${f1(b.itMW)} MW`).join(', ')}). The building block repeats one design, so the campus is drawn as ${n} equal buildings of ${f1(mwEach)} MW IT.` });
  if (changed) checks.push({ level: 'note', key: 'changed', text: `${changed} input${changed > 1 ? 's differ' : ' differs'} from the ${type === 'ai' ? 'AI' : 'cloud'} preset and ${changed > 1 ? 'are' : 'is'} marked as your value.` });

  return {
    type, main, P, records, changed, errors, ok: true,
    equalBuildings: equal, block, campus, checks,
    schedule: blockSchedule(P, block), campusSchedule: campusSchedule(P, campus),
    summary: buildingSummary(P, block, campus),
    toolTodayHa: toolTodaySiteM2(P) / 1e4,
    needHa, leftHa: main.siteHa - needHa,
  };
}

// The words for a check's level, as the screens' marks (the project's status marks).
export const CHECK_MARK = { ok: '✓', caution: '▲', note: '·' };
