// Equipment classes: the flags of work package 36 and the equipment suggestions after a run (owner 2026-11-13,
// OPEN-QUESTIONS 261–269).
//
// Flags (evaluate.js optionFlags): "needs SCR" (264), step loads need a battery (265), fuel cells untested in Europe
// (268), and the engineer's equipment figures (267). Flag only: none changes a score, a rank or a size (principle 5).
//
// Suggestions (261, 262, 269): for each plant of an option, the three best-fit named models from the bundled catalogue
// (data/equipment-catalogue.js), and for rented plant the three best-fit rental providers. Advice only: worked out from
// the option's own record after the run; no figure of the option changes and nothing re-runs.
// Pure: no UI, no browser APIs.

import { TECH, NOX, realismOn, EQUIPMENT_BASE, equipmentEdits, applyEquipment, getRegistry, instantTech } from './defaults.js';
import { MODELS, RENTAL, CATALOGUE_AS_OF, RENTAL_AS_OF } from '../data/equipment-catalogue.js';
import { priceBias, hoursNote } from './pricebias.js';
import { nuclearBar, NUCLEAR_CONDITION } from './countryrules.js';

// Plain names of the equipment figures (the Equipment section of the inputs and the flags).
const FIGURE_NAMES = {
  capexPerKW: 'Capital cost', capexPerKWh: 'Capital cost (energy)', fomPerKW: 'Fixed O&M', fomPct: 'Fixed O&M (share of capex)', vomPerMWh: 'Variable O&M',
  eff: 'Efficiency', rte: 'Round-trip efficiency', msl: 'Minimum stable load', unitMW: 'Unit size', life: 'Life', m2PerMW: 'Footprint', m2PerMWh: 'Footprint',
  m2PerUnit: 'Footprint per unit', stackM: 'Stack height', planM: 'Planning time', procM: 'Procurement time', buildM: 'Construction time',
  stdUnits: 'Units within the procurement time', unitsPerMonth: 'Further units delivered',
  rentalPerKWMonth: 'Hire price', stackLife: 'Stack life', stackFraction: 'Stack replacement cost', heatToPower: 'Recoverable heat',
  absorptionCOP: 'Absorption chiller COP', sizeFraction: 'Size (share of average load)', earliestYear: 'Earliest year', fuelPerMWhE: 'Fuel cost',
  storageHours: 'Hydrogen stored', socInit: 'Starting charge', noxMg: 'NOx without clean-up',
};
export const figureName = (k) => FIGURE_NAMES[k] || k;
const fmt = (x) => Number(Number(x).toPrecision(6)).toLocaleString('en-GB');
const r0 = (x) => Math.round(x).toLocaleString('en-GB');
const r1 = (x) => (Math.round(x * 10) / 10).toLocaleString('en-GB');

// Most hours a plant runs in one dispatched year, in the given roles (as buildability.js).
function maxHours(disp, tech, roles) {
  let h = 0;
  for (const y of (disp && disp.years) || []) for (const q of y.plants || []) if (q.tech === tech && roles.includes(q.role)) h = Math.max(h, q.hours || 0);
  return h;
}

// The NOx limit a plant of this kind and size meets without clean-up (OPEN-QUESTIONS 264), with the rule's name.
// opts (work package 50, decision 21; study finding B-12): the country, and the heat input of one unit. A unit below 15 MW of
// heat is not part of a large combustion plant, so the sum of the plant does not set its limit; Germany has its own limit
// for gas engines. Without opts the limit goes by the plant's sum alone, as before.
export function noxLimit(kind, mwth, opts = null) {
  if (opts && opts.unitMWth > 0) {
    const small = opts.unitMWth < NOX.smallUnitMWth;
    if (kind === 'gasEngine' && opts.country === 'DE' && (small || mwth < 50)) return { limit: NOX.gasEngineDE, rule: 'Germany, 44. BImSchV §16, gas engines' };
    if (small) mwth = opts.unitMWth;
  }
  if (kind === 'turbine') return mwth >= 50 ? { limit: NOX.turbineLcp, rule: 'BAT range for new gas turbine plant above 50 MWth, yearly average' } : { limit: NOX.turbineMcp, rule: 'MCPD, new gas turbines' };
  if (kind === 'liquidEngine') return { limit: NOX.liquidEngine, rule: 'MCPD, new diesel or gas-oil engines' };
  return mwth >= 50 ? { limit: NOX.gasEngineIed, rule: 'IED Annex V, gas engines of 50 MWth or more' } : { limit: NOX.gasEngineMcp, rule: 'MCPD, new gas engines of 1–50 MWth' };
}
export const exemptHoursOf = (country) => (country === 'DE' ? NOX.exemptHoursDE : NOX.exemptHours);
const exemptRule = (country) => (country === 'DE' ? 'Germany, 44. BImSchV §16' : 'MCPD Article 6');

// The running plants of an option on the campus: [{ p, t, roles, hours }].
function runningPlants(sz, disp, v) {
  const out = [];
  const add = (p, roles) => { const t = p && TECH[p.tech]; if (!t || !(p.mw > 0) || t.offsite || t.existingPlant) return; out.push({ p, t, roles, hours: maxHours(disp, p.tech, roles) }); };
  add(sz.prime, ['prime']);
  add(sz.bridge, ['bridge', 'bridgeKept']);
  add(sz.hire, ['bridge']); // the hired sets of a staged bridge (work package 50)
  if (sz.backup && sz.backup.tech && sz.backup.mw > 0) add({ tech: sz.backup.tech, mw: sz.backup.mw, role: 'backup' }, ['backupPrime', 'backupFlex']);
  void v;
  return out;
}

// Classes that are gas engines, gas turbines or fuel cells for the step-load rule (OPEN-QUESTIONS 265; Claude's reading,
// OPEN-QUESTIONS 299: gas CHP and rented gas units are gas engines).
const STEP_TECH = new Set(['gasRecip', 'gasRecipHs', 'gasTurbine', 'gasTurbineCc', 'fuelCell', 'chp', 'rented']);

// The NOx of each running plant against its limit (work package 50, decision 21). need: 'scr' = clean-up needed, 'tune' = the
// maker's low-NOx setting meets the limit. Plant within the exempt hours, or below the limit as it is, is not listed.
function noxNeeds(ctx, v, sz, disp) {
  const out = [], exempt = exemptHoursOf(ctx.country), reg = getRegistry();
  for (const { p, t, roles, hours } of runningPlants(sz, disp, v)) {
    if (!t.combustion || !(t.p.noxMg > 0) || hours <= exempt) continue;
    const eff = t.p.eff || 1;
    const { limit, rule } = noxLimit(t.noxKind, p.mw / eff, { country: ctx.country, unitMWth: (p.unitMW || t.p.unitMW) / eff });
    if (t.p.noxMg <= limit) continue;
    const r = reg[`tech.${p.tech}.noxMg`], low = r && r.low > 0 ? r.low : t.p.noxMg;
    out.push({ p, t, roles, hours, limit, rule, low, need: low <= limit ? 'tune' : 'scr' });
  }
  return out;
}

// The NOx clean-up an option has to buy or hire (work package 50, decision 21: costed since 2026-12-23, before that a flag
// only). [{ tech, roles, mw, hired, capexPerKW, perMWh, capex }]. Read by the ledger (evaluate.js bookNoxCleanUp).
export function noxCleanUp(ctx, v, sz, disp) {
  if (!realismOn(ctx.inputs)) return [];
  return noxNeeds(ctx, v, sz, disp).filter((x) => x.need === 'scr').map(({ p, t, roles }) => {
    // Units bought only to be standby after the grid (retained plant) do not run, so they need none.
    const mw = p.retainedPhasing && p.retainedPhasing.bridgingUnits > 0 ? p.retainedPhasing.bridgingUnits * p.unitMW : p.mw;
    const hired = !!t.rental;
    const capexPerKW = hired ? 0 : t.noxKind === 'turbine' ? NOX.scrTurbinePerKW : NOX.scrEnginePerKW;
    return { plant: p, tech: p.tech, name: t.name, roles, mw, hired, capexPerKW, perMWh: hired ? NOX.scrHiredPerMWh : NOX.scrPerMWh, capex: mw * 1000 * capexPerKW };
  });
}

export function equipmentFlags(ctx, v, sz, disp, flag) {
  const out = [];
  const country = ctx.country;
  // 1. Needs SCR (OPEN-QUESTIONS 264): combustion plant running above the exemption hours whose NOx exceeds the limit.
  const exempt = exemptHoursOf(country);
  if (realismOn(ctx.inputs)) {
    const bought = noxCleanUp(ctx, v, sz, disp);
    for (const { p, t, hours, limit, rule, low, need } of noxNeeds(ctx, v, sz, disp)) {
      const runs = `${t.name} runs up to ${r0(hours)} h a year${hoursNote(priceBias(ctx, p.tech))}, above the ${exempt} h below which the emission limits need not apply (${exemptRule(country)}), and gives about ${fmt(t.p.noxMg)} mg/Nm³ NOx (15 % O₂) without clean-up; the limit is ${limit} (${rule})`;
      const b = bought.find((x) => x.plant === p);
      if (need === 'scr') out.push(flag('nox-scr', 'minor', 'Permitting', `Needs NOx clean-up (SCR): ${runs}. Its cost is in the figures: ${b && b.hired ? `€${fmt(b.perMWh)}/MWh, hired with the sets` : `€${(b.capex / 1e6).toFixed(1)} m (€${fmt(b.capexPerKW)}/kW) and €${fmt(b.perMWh)}/MWh of urea and catalyst`} (judgement). Screening flag, not a permitting determination.`, { tech: p.tech, value: hours, threshold: exempt, capex: b ? b.capex : 0 }));
      else out.push(flag('nox-tune', 'info', 'Permitting', `Low-NOx setting: ${runs}. The maker's low-NOx setting (about ${fmt(low)} mg/Nm³) meets it, at about one point less efficiency (not in the figures), so no clean-up is costed. Screening flag, not a permitting determination.`, { tech: p.tech, value: hours, threshold: exempt }));
    }
  } else for (const { p, t, hours } of runningPlants(sz, disp, v)) {
    if (!t.combustion || !(t.p.noxMg > 0) || hours <= exempt) continue;
    const mwth = p.mw / (t.p.eff || 1);
    const { limit, rule } = noxLimit(t.noxKind, mwth);
    if (t.p.noxMg <= limit) continue;
    out.push(flag('nox-scr', 'minor', 'Permitting', `Needs SCR: ${t.name} runs up to ${r0(hours)} h a year${hoursNote(priceBias(ctx, p.tech))}, above the ${exempt} h a year below which the emission limits need not apply (${exemptRule(country)}); at about ${fmt(t.p.noxMg)} mg/Nm³ NOx (15 % O₂, the class figure without clean-up) it is above the limit of ${limit} mg/Nm³ (${rule}). Selective catalytic reduction (SCR) would be needed; its cost is not in the figures (OPEN-QUESTIONS 264). Screening flag, not a permitting determination.`, { tech: p.tech, value: hours, threshold: exempt }));
  }
  // 2. Step loads (OPEN-QUESTIONS 265): an island, bridging or prime option on gas engines, turbines or fuel cells whose
  // batteries are below 30 % of that plant's MW.
  const battMW = ((sz.storage && sz.storage.mw) || 0) + ((sz.backup && sz.backup.bessMW) || 0);
  for (const p of [sz.prime, sz.bridge, sz.hire]) {
    if (!p || !(p.mw > 0) || !STEP_TECH.has(p.tech)) continue;
    if (battMW >= 0.3 * p.mw - 1e-9) continue;
    const t = TECH[p.tech];
    out.push(flag('step-load', 'minor', 'Technology', `Step loads need a battery or flywheel, typically 30–50 % of plant MW: ${t.name}, ${r1(p.mw)} MW, with ${battMW > 0 ? `batteries of ${r1(battMW)} MW (${Math.round((100 * battMW) / p.mw)} %)` : 'no battery'}. Projects pair them so: Pure DC, Dublin 33 %; Liberty Energy 50 % on average; Wärtsilä (research of November 2026). No battery is added and no cost (OPEN-QUESTIONS 265).`, { tech: p.tech, value: battMW, threshold: 0.3 * p.mw }));
  }
  // 3. Fuel cells untested in Europe (OPEN-QUESTIONS 268, 284).
  const fc = [sz.prime, sz.bridge].find((p) => p && p.tech === 'fuelCell' && p.mw > 0);
  if (fc) out.push(flag('fuelcell-europe', 'minor', 'Technology', `Fuel cells (SOFC): no European data centre deployment was named by the maker in October 2026; the ${TECH.fuelCell.p.procM} + ${TECH.fuelCell.p.buildM} months to power is a United States claim, once gas and permits are in place. Plan on European gas-connection and permitting timelines (research of November 2026; OPEN-QUESTIONS 268, 284).`, { tech: 'fuelCell' }));
  // 3b. New nuclear plant (work package 50, decision 13): the licence, on every option that has one.
  const nuke = realismOn(ctx.inputs) && [sz.prime, sz.bridge].find((p) => p && p.mw > 0 && TECH[p.tech].fuel === 'nuclear');
  if (nuke) {
    const bar = nuclearBar(country);
    out.push(flag('nuclear-licence', bar ? 'major' : 'minor', 'Permitting', bar
      ? `${TECH[nuke.tech].name}: the law grants no licence: ${bar.text}. Source: ${bar.source}${bar.url ? `, ${bar.url}, accessed ${bar.accessed}` : ''} (${bar.label}). Screening flag, not a legal determination.`
      : `${TECH[nuke.tech].name}: ${NUCLEAR_CONDITION}. Its value left at the end of the period is not counted in the score. Screening flag, not a legal determination.`, { tech: nuke.tech }));
  }
  // 4. Rented HVO sets as bridging plant are diesel plant that runs (as HVO-diesel prime, §8 C2).
  if (v.C2 === 'rentedHvo') out.push(flag('fuel-diesel-prime', 'minor', 'Fuel and utilities', 'Rented HVO-diesel bridging (flagged in §8 C2, as HVO-diesel prime)'));
  // 5. The engineer's equipment figures (OPEN-QUESTIONS 267), on every option that uses the class.
  const used = new Set([sz.prime && sz.prime.tech, sz.bridge && sz.bridge.units > 0 && sz.bridge.tech, sz.hire && sz.hire.tech, sz.backup && sz.backup.tech].filter(Boolean));
  if ((sz.storage && sz.storage.mw > 0) || (sz.backup && sz.backup.bessMW > 0)) used.add('bess');
  const reg = getRegistry();
  // The what-if "available at once" (OPEN-QUESTIONS 411), on every option that uses the class.
  const atOnce = instantTech(ctx.inputs), now = [...used].filter((id) => atOnce.has(id));
  if (now.length) out.push(flag('equipment-instant', 'info', "Engineer's value", `What-if: ${now.map((id) => TECH[id].name).join(', ')} taken as available at once (no delivery time; building and consents still count)`, { path: 'settings.instantEquipment', entered: true }));
  for (const e of equipmentEdits(ctx.inputs)) {
    if (!used.has(e.id) || (atOnce.has(e.id) && ['procM', 'stdUnits', 'unitsPerMonth'].includes(e.k))) continue;
    const r = reg[`tech.${e.id}.${e.k}`];
    const unit = r && r.unit ? ` ${r.unit.split(' (')[0]}` : '';
    out.push(flag('equipment-edit', 'info', "Engineer's value", `Engineer's value: ${TECH[e.id].name}, ${figureName(e.k).toLowerCase()} ${fmt(e.value)}${unit} (default ${fmt(e.def)}${unit}, ${r ? r.label : 'indicative — unverified'}${r && r.source ? `: ${r.source.split(':')[0]}` : ''})`, { path: `equipment.${e.id}.${e.k}`, entered: true }));
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------
// Suggestions (OPEN-QUESTIONS 261, 262, 269)
// ---------------------------------------------------------------------------------------------------------------------

// The catalogue class of a plant: standby gensets share one list; HVO-diesel prime uses it with continuous ratings only.
const CAT_CLASS = { backupDiesel: 'standby', backupHvo: 'standby', dieselPrime: 'standby', bess: 'bess' };
const catClass = (tech) => CAT_CLASS[tech] || tech;
const RUNS_MOST = 4380; // hours a year: plant that runs most of the year is ranked on efficiency too

// Redundant units of a plant for a model of another size: the option's own rule (N+1 per block, 2N, N).
function unitsFor(needMW, modelMW, plant) {
  const n = Math.max(1, Math.ceil(needMW / modelMW - 1e-9));
  if (plant.topology === '2N') return { n, total: 2 * n };
  if (plant.topology === 'N') return { n, total: n };
  const extra = plant.units > 0 && plant.nUnits > 0 ? Math.max(1, plant.units - plant.nUnits) : 1;
  return { n, total: n + extra };
}

// One plant's suggestions: { role, tech, name, needMW, hours, delivery, picks: [...], ruledOut: [...] }.
function plantSuggestions(plant, role, hours, country, realism) {
  const t = TECH[plant.tech];
  const cls = catClass(plant.tech);
  const models = MODELS.filter((m) => m.cls === cls);
  if (!models.length) return null;
  const needMW = plant.shortfallMW > 0 ? plant.shortfallMW : plant.nUnits > 0 ? plant.nUnits * plant.unitMW : plant.mw;
  const standby = role === 'standby';
  const running = role === 'prime' || role === 'bridging';
  const runsMost = hours > RUNS_MOST;
  const exempt = exemptHoursOf(country);
  const ruledOut = [], cands = [];
  for (const m of models) {
    const why = [];
    if (m.hz50 === false) why.push('no 50 Hz rating');
    if (standby && m.startS != null && m.startS > 10) why.push(`starts in ${m.startText}, not within 10 s`);
    if (standby && m.oneStep === false) why.push('cannot take the full load in one step');
    if (running && m.rating === 'standby') why.push('standby rating only (prime or bridging plant needs a continuous rating)');
    if (why.length) { ruledOut.push({ model: m, why: why.join('; ') }); continue; }
    const u = unitsFor(needMW, m.mw, plant);
    const installed = u.total * m.mw;
    const spare = installed - needMW;
    const kind = t.noxKind || (cls === 'standby' ? 'liquidEngine' : 'gasEngine');
    const eff = m.eff || t.p.eff || 0.4;
    const lim = noxLimit(kind, installed / eff, realism ? { country, unitMWth: m.mw / eff } : null);
    const noxRelevant = t.combustion && hours > exempt;
    const noxMeets = m.noxMg == null ? null : m.noxMg <= lim.limit;
    cands.push({ model: m, units: u.total, nUnits: u.n, installedMW: installed, spareMW: spare, noxRelevant, noxMeets, limit: lim.limit });
  }
  // Ranking (OPEN-QUESTIONS 262; the weights are Claude's reading, OPEN-QUESTIONS 299): points for spare capacity (% of
  // the need), less 2 points per point of efficiency above the worst candidate for plant that runs most of the year,
  // plus up to 10 points for a slow or unknown start for standby and bridging plant, plus 10 points where the NOx is
  // known to miss the limit for the hours it runs.
  const effs = cands.map((c) => c.model.eff).filter((x) => x != null);
  const effMin = effs.length ? Math.min(...effs) : 0;
  for (const c of cands) {
    let pts = (100 * c.spareMW) / Math.max(needMW, 1e-6);
    if (runsMost) pts -= c.model.eff != null ? 200 * (c.model.eff - effMin) : -2;
    if (standby || role === 'bridging') pts += c.model.startS == null ? 5 : Math.min(10, c.model.startS / 60);
    if (c.noxRelevant && c.noxMeets === false) pts += 10;
    c.points = pts;
  }
  cands.sort((a, b) => a.points - b.points || a.spareMW - b.spareMW || String(a.model.id).localeCompare(String(b.model.id)));
  const picks = cands.slice(0, 3).map((c, i) => ({
    ...c,
    why: [
      `${c.units} × ${fmt(c.model.mw)} MW = ${r1(c.installedMW)} MW for ${r1(needMW)} MW needed (${r1(c.spareMW)} MW spare, ${Math.round((100 * c.spareMW) / Math.max(needMW, 1e-6))} %)`,
      runsMost ? (c.model.eff != null ? `${(c.model.eff * 100).toFixed(1)} % efficient, for plant that runs ${r0(hours)} h a year` : 'efficiency not published') : null,
      standby || role === 'bridging' ? `start: ${c.model.startText}` : null,
      c.noxRelevant ? (c.noxMeets === true ? `NOx meets the ${c.limit} mg/Nm³ limit without SCR` : c.noxMeets === false ? `NOx above the ${c.limit} mg/Nm³ limit: needs SCR at ${r0(hours)} h a year` : 'NOx not published: check against the limit') : null,
    ].filter(Boolean).join('; '),
    rank: i + 1,
  }));
  return {
    role, tech: plant.tech, name: t.name, needMW, hours, delivery: { procM: t.p.procM, buildM: t.p.buildM, extraM: lastUnitsM(plant) },
    picks, ruledOut,
  };
}

// Battery suggestions: fewest spare MW and MWh, then round-trip efficiency.
function bessSuggestions(storage) {
  const needMW = storage.mw, needMWh = storage.mwh || storage.mw;
  const cands = MODELS.filter((m) => m.cls === 'bess').map((m) => {
    const n = Math.max(Math.ceil(needMW / m.mw - 1e-9), Math.ceil(needMWh / m.mwh - 1e-9));
    const spare = (n * m.mw - needMW) / Math.max(needMW, 1e-6) + (n * m.mwh - needMWh) / Math.max(needMWh, 1e-6);
    return { model: m, units: n, installedMW: n * m.mw, installedMWh: n * m.mwh, spareMW: n * m.mw - needMW, points: 100 * spare - (m.rte != null ? 100 * (m.rte - 0.9) : -1) };
  }).sort((a, b) => a.points - b.points || String(a.model.id).localeCompare(String(b.model.id)));
  const picks = cands.slice(0, 3).map((c, i) => ({ ...c, rank: i + 1, why: `${c.units} enclosures: ${r1(c.installedMW)} MW / ${r1(c.installedMWh)} MWh for ${r1(needMW)} MW / ${r1(needMWh)} MWh needed${c.model.rte != null ? `; ${(c.model.rte * 100).toFixed(1)} % round trip (the maker's basis)` : ''}` }));
  return { role: 'battery', tech: 'bess', name: TECH.bess.name, needMW, needMWh, hours: null, delivery: { procM: TECH.bess.p.procM, buildM: TECH.bess.p.buildM }, picks, ruledOut: [] };
}

// Rental providers for a rented plant (OPEN-QUESTIONS 269): the site's country first, then a European data centre
// reference, then a published unit size; the 3 best, with units needed for the plant's MW.
function rentalSuggestions(plant, country) {
  const fuel = plant.tech === 'rentedHvo' ? 'hvo' : 'gas';
  const needMW = plant.shortfallMW > 0 ? plant.shortfallMW : plant.mw;
  const list = RENTAL.filter((p) => p.unitText && p.unitText[fuel]).map((p) => {
    const inCountry = p.countries === 'Europe' || (Array.isArray(p.countries) && p.countries.includes(country));
    const dcRef = !!(p.reference && !/^not a data centre|^none/.test(p.reference));
    const unit = p.units && p.units[fuel];
    const pts = (inCountry ? 0 : 10) + (dcRef ? 0 : 3) + (unit ? 0 : 1);
    return { provider: p, fuel, inCountry, dcRef, unitMW: unit || null, units: unit ? Math.ceil(needMW / unit - 1e-9) + 1 : null, points: pts };
  }).sort((a, b) => a.points - b.points || String(a.provider.id).localeCompare(String(b.provider.id)));
  return { role: 'rented', tech: plant.tech, name: TECH[plant.tech].name, needMW, fuel, asOf: RENTAL_AS_OF, picks: list.slice(0, 3).map((x, i) => ({ ...x, rank: i + 1 })) };
}

// Every suggestion for an option (o: a run's option record with sizing, dispatch and choices; country: the run's;
// inputs: the run's inputs, whose equipment figures are put back first, so the class delivery times shown are the run's).
export function equipmentSuggestions(o, country, inputs = null) {
  const sz = o && o.sizing;
  if (!sz) return null;
  if (inputs) applyEquipment(inputs);
  const realism = !!inputs && realismOn(inputs);
  const disp = o.dispatch;
  const plants = [];
  let rental = null;
  if (sz.bridge && sz.bridge.units > 0 && TECH[sz.bridge.tech] && !TECH[sz.bridge.tech].existingPlant && !TECH[sz.bridge.tech].offsite) {
    if (TECH[sz.bridge.tech].rental) rental = rentalSuggestions(sz.bridge, country);
    else { const s = plantSuggestions(sz.bridge, 'bridging', maxHours(disp, sz.bridge.tech, ['bridge', 'bridgeKept']), country, realism); if (s) plants.push(s); }
  }
  if (sz.hire) rental = rentalSuggestions(sz.hire, country);
  if (sz.prime && sz.prime.units > 0 && TECH[sz.prime.tech] && !TECH[sz.prime.tech].existingPlant && !TECH[sz.prime.tech].offsite) {
    const s = plantSuggestions(sz.prime, 'prime', maxHours(disp, sz.prime.tech, ['prime']), country, realism); if (s) plants.push(s);
  }
  if (sz.backup && sz.backup.tech && sz.backup.units > 0) {
    const s = plantSuggestions({ ...sz.backup, shortfallMW: 0 }, 'standby', maxHours(disp, sz.backup.tech, ['backupPrime', 'backupFlex']), country, realism); if (s) plants.push(s);
  }
  if (sz.storage && sz.storage.mw > 0) plants.push(bessSuggestions(sz.storage));
  return { asOf: CATALOGUE_AS_OF, plants, rental };
}

// The text of the delivery time of a class (months of procurement + construction).
export const deliveryText = (d) => (d && d.procM != null ? `${d.procM} + ${d.buildM ?? 0} months (procurement + construction, the class figure)${d.extraM > 0 ? `; ${d.extraM} more for the last units of this order` : ''}` : 'not known');
// The months between the class delivery time and the last unit of this order.
const lastUnitsM = (p) => { const t = TECH[p.tech].p, n = p.units || 0; return t.unitsPerMonth > 0 && n > t.stdUnits ? Math.ceil((n - t.stdUnits) / t.unitsPerMonth - 1e-9) : 0; };
export { EQUIPMENT_BASE };
