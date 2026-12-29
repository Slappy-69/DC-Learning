// Buildability tests and tiers (realism rebuild of 2026-11-11, OPEN-QUESTIONS 250; owner: the top options "should be
// something that is likely to be built and represents a valid option for the dc developers").
//
// Before the rebuild the fourth axis, deliverability, took points off for every permitting flag. Two flags sat on
// every option of a large campus (the 50 MW thermal line and the fuel store), so the score told options apart by
// little, and an option that leased a neighbour's power station scored 100 because none of its plant was on site.
//
// The rebuild puts each option through named tests. Every finding is one of three kinds:
//   unlikely  — a rule in force that the option breaks, or something a regulator, a plant owner or the site itself is
//               unlikely to allow. One of these makes the option tier C.
//   condition — someone else's decision the option depends on, named so the developer can go and get it (an agreement
//               with a plant owner, an environmental assessment, a gas supply). One or more makes the option tier B.
//   standard  — a consent any campus of this size needs. Listed, with no effect on the tier or the score.
// Tier A: no conditions. Tier B: buildable with the conditions listed. Tier C: unlikely to be built as it stands.
// (There is no tier D input: an option that powers no building at all ranks last on its own.)
//
// Flag, never enforce (BRIEF §2, principle 5): nothing is hidden or resized. Tier C options rank below the others
// and say why. Screening only: not a planning, permitting or legal determination.
// Pure: no UI, no browser APIs.

import { waitingForHireEnd, buildingsText } from './optionfacts.js';
import { TECH, COUNTRIES } from './defaults.js';
import { takeoverRule, takeoverOutlook, TAKEOVER_GENERAL, nuclearBar, NUCLEAR_CONDITION } from './countryrules.js';
import { dcRule, ruleSource, isEUMember } from './dcrules.js';
import { priceBias, hoursNote } from './pricebias.js';

export const TIER_TEXT = { A: 'Buildable: no conditions', B: 'Buildable with conditions', C: 'Unlikely to be built as it stands' };
// Judgement thresholds of the tests that have no input of their own (recorded in BUILD-NOTES).
const NL_NITROGEN_KM = 25;     // the Netherlands: running plant within this distance of a Natura 2000 site
const HABITATS_KM = 5;         // other EU states: an appropriate assessment is likely within this distance
const GAS_CAPACITY_ASK_MWTH = 50; // from this size (the 50 MW thermal line), a gas supply with no capacity entered is a condition
const LAND_TIGHT = 0.25;       // land take up to 25 % over the net site: a condition (the footprints are indicative); beyond: unlikely
const PT_GAS_SHARE = 0.5;      // Portugal's planned decree: a supply that is mostly gas

const onSite = (p) => p && !TECH[p.tech].offsite && !TECH[p.tech].existingPlant;
const r0 = (x) => Math.round(x).toLocaleString('en-GB');

// Most hours a plant runs in one dispatched year, in its running roles.
function maxHours(disp, p, roles) {
  let h = 0;
  for (const y of disp.years) for (const q of y.plants || []) if (q.tech === p.tech && roles.includes(q.role)) h = Math.max(h, q.hours || 0);
  return h;
}

// ctx: the option's own context (context.js ctxFor with the sizing). flags: the option's flags (the Ireland test).
export function buildabilityTests(ctx, v, sz, disp, flags) {
  const inputs = ctx.inputs, req = inputs.requirements, cc = ctx.country;
  const unlikely = [], conditions = [], standard = [];
  const U = (id, text, extra = {}) => unlikely.push({ id, text, ...extra });
  const C = (id, text, extra = {}) => conditions.push({ id, text, ...extra });
  const S = (id, text, extra = {}) => standard.push({ id, text, ...extra });
  const prime = sz.prime, bridge = sz.bridge;
  const hPrime = prime ? maxHours(disp, prime, ['prime']) : 0;
  const hBridge = bridge ? maxHours(disp, bridge, ['bridge', 'bridgeKept']) : 0;
  const hoursOf = (p) => (p === prime ? hPrime : hBridge);
  const ss = disp.years[disp.years.length - 1];

  // 1. Someone else's plant: an agreement with its owner, unless ticked as agreed (plants.agreed).
  const agreed = (inputs.plants && inputs.plants.agreed) || {};
  const third = new Map();
  const note = (id, name, use, wire) => { const x = third.get(id) || { name, uses: [], wire: false }; x.uses.push(use); x.wire = x.wire || !!wire; third.set(id, x); };
  for (const p of [prime, bridge]) {
    if (!p || !TECH[p.tech].existingPlant) continue;
    const t = TECH[p.tech];
    note(t.plantKey || 'manual', t.name.replace(/ \((lease|bought|bought whole|bought, units used|supply contract)\)$/, ''), t.contract ? 'a supply contract' : t.bought ? 'its purchase' : 'a lease', t.contract ? t.p.contractRoute === 'wire' : true);
  }
  if (ctx.takeover) note(ctx.takeover.plant.id, ctx.takeover.plant.name, 'the takeover of its grid connection', false);
  if (sz.renewPlant) note(`r:${sz.renewPlant.id}`, sz.renewPlant.name, sz.renewPlant.mode === 'contract' ? 'a supply contract' : 'its purchase', sz.renewPlant.route !== 'grid');
  for (const [id, x] of third) {
    if (agreed[id] === true) continue;
    // A connection taken over from a plant with no closure date: the month it comes free is a guess (OPEN-QUESTIONS 125).
    const guess = ctx.takeover && ctx.takeover.plant.id === id && ctx.takeover.plant.defaultPassed ? `; ${x.name} has no closure date, so month ${ctx.takeover.month} for its connection is a guess to settle with its owner` : '';
    C('third-party', `Agreement with the owner of ${x.name} (${x.uses.join(' and ')}): not agreed yet${x.wire ? '; the private wire also needs a direct-line authorisation' : ''}${guess}`, { plant: id });
  }

  // 1b. A grid connection taken over from a plant: the plant's connection is a right to feed in, and the campus needs
  // a right to take power. The country research (countryrules.js, OPEN-QUESTIONS 155, 214, 215) says where the route
  // looks closed; elsewhere the grid operator must confirm it. Ticked as confirmed (plants.importConfirmed): no finding.
  if (ctx.takeover && ctx.takeover.mw > 0) {
    const k = ctx.takeover;
    const confirmed = ((inputs.plants && inputs.plants.importConfirmed) || {})[k.plant.id] === true;
    if (!confirmed) {
      const text = `${k.plant.name}'s grid connection (${r0(k.mw)} MW from month ${k.month}): ${takeoverRule(cc)} ${TAKEOVER_GENERAL.replace(/ \(OPEN-QUESTIONS 215\)/, '')}`;
      if (takeoverOutlook(cc) === 'unlikely') U('takeover-import', `Taking over ${text}`, { plant: k.plant.id });
      else C('takeover-import', `The grid operator's agreement to an import right on ${text}`, { plant: k.plant.id });
    }
  }

  // 1c. A flexible grid connection: the operator's offer, and its terms (OPEN-QUESTIONS 416).
  if (ctx.flexGrid) {
    const f = ctx.flexGrid;
    C('flex-grid', `The grid operator's offer of a flexible connection: ${r0(f.fullMW)} MW from month ${f.month}, cut to ${r0(f.firmMW)} MW for up to ${f.hours} hours a year until month ${f.endMonth}. No finished data centre on such a connection was found in Europe, and the permit of the standby sets must allow those hours`);
  }

  // 2. Consent for plant that runs on the campus.
  for (const p of [prime, bridge]) {
    if (!onSite(p)) continue;
    const t = TECH[p.tech];
    const h = hoursOf(p);
    const ol = (sz.permitOutlook || []).find((x) => x.role === p.role && x.tech === p.tech);
    const eia = p.consent && p.consent.steps.find((s) => s.id === 'EIA');
    const dco = p.consent && p.consent.steps.find((s) => s.id === 'DCO');
    if (ol && ol.outlook === 'unlikely') U('permit-unlikely', `${t.name}: a permit to run this plant is unlikely (${ol.reason})`, { tech: p.tech });
    else if (t.combustion && eia) {
      // One assessment for the campus's running plant, whatever the number of plants.
      const prev = conditions.find((x) => x.id === 'eia');
      if (prev) prev.text = prev.text.replace(/^([^:]+):/, `$1 and ${t.name}:`);
      else C('eia', `${t.name}: ${eia.text}, then the environmental permit${cc === 'GB' ? ' with a decarbonisation readiness report' : ''}`, { tech: p.tech, source: ruleSource(cc === 'GB' ? dcRule('gb-dr') : null) });
    }
    else if (t.combustion && ((p.permitRegimes && p.permitRegimes.length) || h > req.limitedRunHours)) C('permit-running', `${t.name}: environmental permit for plant that runs (up to ${r0(h)} h a year here${hoursNote(priceBias(ctx, p.tech))}; above ${req.limitedRunHours} h the emission limits apply; any NOx clean-up they need is in the figures)${cc === 'GB' ? ', with a decarbonisation readiness report' : ''}`, { tech: p.tech });
    if (dco && !(prime && bridge && p === bridge && onSite(prime) && prime.consent && prime.consent.steps.some((s) => s.id === 'DCO'))) C('dco', `England: ${dco.text}`, { source: ruleSource(dcRule('gb-dco')) });
  }

  // 2b. New nuclear plant (work package 50, decision 13): no licence where the law bars it, a licence condition elsewhere.
  for (const p of [prime, bridge]) {
    if (!onSite(p) || TECH[p.tech].fuel !== 'nuclear') continue;
    const bar = nuclearBar(cc);
    const name = COUNTRIES[cc] ? COUNTRIES[cc].name : cc;
    if (bar) U('nuclear-barred', `${TECH[p.tech].name}: ${bar.text} (${name})`, { tech: p.tech, source: [bar.source, bar.url, bar.accessed ? `accessed ${bar.accessed}` : '', bar.label].filter(Boolean).join(', ') });
    else C('nuclear-licence', `${TECH[p.tech].name}: ${NUCLEAR_CONDITION}`, { tech: p.tech });
  }

  // 3. Rented generation is temporary plant.
  let hireMonths = null;
  const hired = hiredPlant(sz);
  if (hired) {
    const end = sz.hire ? sz.hire.payTo : v.C1 === 'islanded' || v.C3 !== 'remove' ? inputs.economics.periodYears * 12 : sz.T;
    const months = Math.max(0, end - hired.availMonth);
    hireMonths = months;
    // Work package 50 (decision 18): the points lost rise from 0 at the condition length, with no jump, to those of an
    // "unlikely" finding at rentalUnlikelyM and on. Tier C only at a length whose rent alone is several times the price of
    // the plant (rentalAbsurdM); before, one month past 60 turned the answer of a study over.
    const points = hirePoints(months, req, inputs.deliverability.unlikelyPenalty);
    if (months > req.rentalAbsurdM) U('rental-long', `Rented generation stays on site for ${months} months (${(months / 12).toFixed(1)} years): over that time the rent is several times the price of the plant, so nobody would sign it (longer than ${req.rentalAbsurdM} months)`, { points });
    else if (months > req.rentalConditionM) C('rental-long', `Rented generation stays on site for ${months} months: a permit and a contract for long-running temporary plant (longer than ${req.rentalConditionM} months; the points lost rise with each month)`, { points });
    // Work package 50 (decision 17): the size of the fleet.
    const t = TECH[hired.tech], fleet = `${hired.units} sets, ${r0(hired.mw)} MW`;
    if (hired.mw > req.rentalUnlikelyMW + 1e-9) U('rental-size', `Rented generation of ${r0(hired.mw)} MW (${hired.units} sets) on one site: the largest temporary plant found in Europe is about 260 MW, so a hire above ${r0(req.rentalUnlikelyMW)} MW is unlikely to be on offer`, { tech: t.id });
    else if (hired.mw > req.rentalConditionMW + 1e-9) C('rental-size', `Rented generation of ${fleet} on one site: a firm offer for a fleet of this size and its delivery date (above ${r0(req.rentalConditionMW)} MW)`, { tech: t.id });
  }

  // 3b. Bought bridging plant that has no work after the grid: sold (the ledger credits part of its price, which assumes a
  // buyer) or kept as standby beside generators that already carry the whole critical load. Both lose the same points
  // (second review of work package 50, S-01: the same plant lost points when sold and none when it stood idle, so the
  // word "retain" decided a leader), in proportion to the part of the campus's need the plant is.
  const idle = keptIdle(v, sz);
  if (bridge && v.C1 === 'bridge' && (v.C3 === 'remove' || idle) && bridge.units > 0 && onSite(bridge) && !TECH[bridge.tech].lease && !TECH[bridge.tech].rental) {
    const months = Math.max(0, sz.T - bridge.availMonth);
    const size = sz.designMW > 0 ? Math.min(1, bridge.mw / sz.designMW) : 1;
    const plant = `${TECH[bridge.tech].name} (${bridge.units} units, ${r0(bridge.mw)} MW)`;
    const short = months < req.ownedShortUseM ? `. Plant used for less than ${req.ownedShortUseM} months is rarely bought new: the points lost rise as the use gets shorter` : '';
    C('resale', idle
      ? `${plant} is bought to bridge for ${months} months and then stands idle: the standby generators carry the whole critical load without it${short}`
      : `${plant} is bought to bridge for ${months} months and sold when the grid arrives: the figures credit ${Math.round((inputs.economics.salvageFraction ?? 0) * 100)} % of its remaining book value, which assumes a buyer${short}`,
    { tech: bridge.tech, points: size * rampPoints(req.ownedShortUseM - months, 0, req.ownedShortUseM, inputs.deliverability) });
    // The size of plant bought only to bridge (owner, 2026-12-28, OPEN-QUESTIONS 414; known issue 102).
    if (bridge.mw > req.ownedBridgeUnlikelyMW + 1e-9) U('bridge-size', `${plant} is bought only to bridge the wait for the grid: a fleet of more than ${r0(req.ownedBridgeUnlikelyMW)} MW for that use is unlikely (a judgement)`, { tech: bridge.tech });
  }

  // 4. Number of running units.
  // Engines and turbines the campus owns (rented sets and fuel-cell modules are built to be many).
  const counted = [prime, bridge].filter((p) => onSite(p) && TECH[p.tech].combustion && !TECH[p.tech].rental);
  const units = counted.reduce((a, p) => a + (p.units || 0), 0);
  if (units > req.unitCountCondition) C('unit-count', `${units} engines or turbines on site (${counted.map((p) => `${p.units} × ${p.unitMW} MW ${TECH[p.tech].name}`).join(', ')}): a plant of more than ${req.unitCountCondition} units is rare, and the points lost rise with their number`, { points: rampPoints(units, req.unitCountCondition, req.unitCountUnlikely, inputs.deliverability) });

  // 5. Gas supply as a capacity.
  let gasMWth = 0;
  for (const p of [prime, bridge]) if (onSite(p) && TECH[p.tech].fuel === 'gas' && p.fuelMonth !== Infinity) gasMWth += p.mw / (TECH[p.tech].p.eff || 1);
  if (sz.backup.tech && TECH[sz.backup.tech].fuel === 'gas') gasMWth += sz.backup.mw / (TECH[sz.backup.tech].p.eff || 1);
  // A staged bridge: the hired sets run before the engines, never beside them, so the larger of the two counts.
  if (sz.hire) gasMWth += Math.max(0, sz.hire.mw / TECH[sz.hire.tech].p.eff - (bridge && bridge.fuelMonth !== Infinity ? bridge.mw / (TECH[bridge.tech].p.eff || 1) : 0));
  if (gasMWth > 0) {
    const capGas = inputs.utilities.gasCapacityMWth;
    const avail = inputs.utilities.gasAvailable;
    if (capGas != null && gasMWth > capGas + 1e-9) U('gas-supply', `Gas supply: the plant needs ${r0(gasMWth)} MW of gas (thermal); the network can supply ${r0(capGas)} MW (entered)`);
    else if (avail === 'Unknown') C('gas-supply', `Gas supply of ${r0(gasMWth)} MW (thermal) not confirmed: gas availability is "Unknown"`, { points: inputs.deliverability.gasUnknownPenalty });
    else if (capGas == null && gasMWth >= GAS_CAPACITY_ASK_MWTH) C('gas-supply', `Gas supply of ${r0(gasMWth)} MW (thermal) not confirmed: no network capacity entered (a supply of this size needs a high-pressure connection with its own lead time)`);
  }

  // 6. Land: the area budget of the sizing against the net site.
  if (sz.area && sz.area.netM2 > 0 && sz.area.landTakeM2 > sz.area.netM2) {
    const over = sz.area.landTakeM2 / sz.area.netM2 - 1;
    const txt = `Land: buildings and plant need ${(sz.area.landTakeM2 / 1e4).toFixed(1)} ha; the net site is ${(sz.area.netM2 / 1e4).toFixed(1)} ha (${Math.round(over * 100)} % over)`;
    if (over > LAND_TIGHT) U('land', `${txt}: it does not fit the site`); else C('land', `${txt}: tight, needs a layout to confirm`);
  }

  // 7. Firm plant with no spare unit (existing plant near the site).
  if (prime && TECH[prime.tech].existingPlant && prime.units >= 1) {
    const last = ctx.nMonthsTimeline - 1;
    const grid = v.C1 === 'islanded' ? 0 : ctx.gridCap[Math.min(last, ctx.gridCap.length - 1)];
    const kept = bridge && v.C3 === 'split' ? bridge.primeMW || 0 : bridge && (v.C3 === 'prime' || v.C1 === 'islanded') ? bridge.mw : 0;
    const short = sz.designMW - grid - kept - (prime.units - 1) * prime.unitMW;
    if (short > 1e-6) C('outage', `${TECH[prime.tech].name}: no spare unit. With one unit out (${r0(prime.unitMW)} MW) the campus is ${r0(short)} MW short at design load; a planned outage of weeks would fall on the standby gensets, beyond their test hours`);
  }

  // 8. Country rules where the power strategy changes the outcome (dcrules.js).
  const runsLong = [prime, bridge].some((p) => onSite(p) && TECH[p.tech].combustion && hoursOf(p) > req.limitedRunHours);
  const gasMWh = ss.plants.filter((q) => TECH[q.tech] && TECH[q.tech].fuel === 'gas').reduce((a, q) => a + (q.mwh || 0), 0);
  const served = Math.max(1, ss.servedMWh || ss.netDemandMWh || ss.demandMWh || 1);
  if (cc === 'IE') {
    const leu = flags.find((f) => f.id === 'ireland-leu');
    if (leu && leu.pass === false) U('ie-cru', `Ireland: ${dcRule('ie-cru').text} This option's dispatchable plant is ${r0(leu.value)} MW short`, { source: ruleSource(dcRule('ie-cru')) });
    if (v.C1 === 'islanded') U('ie-islanded', `Ireland: ${dcRule('ie-islanded').text}`, { source: ruleSource(dcRule('ie-islanded')) });
    const ppaPct = v.C13 && v.C13 !== 'none' ? Number(v.C14) || 0 : 0;
    if (v.C1 !== 'islanded' && ppaPct < 80) C('ie-renew', `Ireland: ${dcRule('ie-renew').text} This option contracts ${ppaPct} %`, { source: ruleSource(dcRule('ie-renew')) });
  }
  if (cc === 'NL' && runsLong) {
    const km = inputs.site.natureSiteKm;
    if (km == null) C('nl-nitrogen', `Netherlands: ${dcRule('nl-nitrogen').text} The distance to the nearest protected site is not entered`, { source: ruleSource(dcRule('nl-nitrogen')) });
    else if (km <= NL_NITROGEN_KM) U('nl-nitrogen', `Netherlands: plant that runs for long hours ${km} km from a Natura 2000 site (within ${NL_NITROGEN_KM} km, a judgement): the nature permit is hard to obtain`, { source: ruleSource(dcRule('nl-nitrogen')) });
  } else if (cc !== 'NL' && isEUMember(cc) && runsLong && inputs.site.natureSiteKm != null && inputs.site.natureSiteKm <= HABITATS_KM) {
    C('habitats', `Plant that runs for long hours ${inputs.site.natureSiteKm} km from a protected nature site: an appropriate assessment under the Habitats Directive is likely (judgement: within ${HABITATS_KM} km)`);
  }
  if (cc === 'DE' && gasMWh / served > 0.01) C('de-enefg', `Germany: ${dcRule('de-enefg').text} Here ${Math.round((gasMWh / served) * 100)} % of the energy comes from gas plant`, { source: ruleSource(dcRule('de-enefg')) });
  if (cc === 'ES' && v.C1 !== 'islanded' && inputs.grid.fullMW >= 10) {
    const cfe = (ss.cfeMWh || 0) / served;
    if (cfe < 0.8) C('es-decree', `Spain (draft rule): ${dcRule('es-decree').text} This option's carbon-free share, hour by hour, is ${Math.round(cfe * 100)} %`, { source: ruleSource(dcRule('es-decree')) });
  }
  if (cc === 'PT' && gasMWh / served > PT_GAS_SHARE) C('pt-decree', `Portugal (announced rule): ${dcRule('pt-decree').text} Here ${Math.round((gasMWh / served) * 100)} % of the energy comes from gas plant`, { source: ruleSource(dcRule('pt-decree')) });

  // The hired sets' own consents where nothing else on the campus runs (a hire held at its limit).
  if (sz.hire && !bridge && sz.hire.consent) {
    const eia = sz.hire.consent.steps.find((s) => s.id === 'EIA'), dco = sz.hire.consent.steps.find((s) => s.id === 'DCO'), t = TECH[sz.hire.tech];
    if (eia && !conditions.some((x) => x.id === 'eia')) C('eia', `${t.name}: ${eia.text}, then the environmental permit${cc === 'GB' ? ' with a decarbonisation readiness report' : ''}`, { tech: t.id });
    else if (!eia) C('permit-running', `${t.name}: environmental permit for plant that runs (above ${req.limitedRunHours} h the emission limits apply; any NOx clean-up they need is in the figures)`, { tech: t.id });
    if (dco && !conditions.some((x) => x.id === 'dco')) C('dco', `England: ${dco.text}`, { source: ruleSource(dcRule('gb-dco')) });
  }

  // Standard consents: listed, no effect on the tier or the score.
  if (sz.backup.tech && sz.backup.permitRegimes && sz.backup.permitRegimes.length) S('standby-permit', `Environmental permit for the standby gensets (${sz.backup.permitRegimes.join(', ')}): ${sz.backup.units} sets, tested for a few hours a year`);
  const sev = flags.find((f) => f.id === 'permit-seveso-fuel');
  if (sev) S('seveso', sev.message.replace(/\s*Screening only.*$/, ''));
  const runMWth = [prime, bridge].filter(onSite).reduce((a, p) => a + p.mw / (TECH[p.tech].p.eff || 1), 0);
  if (runMWth > 20) S('ets', `Carbon market permit: ${r0(runMWth)} MW (thermal) of running plant on site, above 20 MW (its carbon cost is in the figures)`);

  const share = bridgeShare(v, sz);
  if (share < 1) for (const c of conditions) if (BRIDGE_CONDITIONS.has(c.id)) c.points = (c.points ?? inputs.deliverability.conditionPenalty) * share;

  const tier = unlikely.length ? 'C' : conditions.length ? 'B' : 'A';
  return { tier, unlikely, conditions, standard, nearLimits: nearLimits(ctx, sz, { units, hireMonths }) };
}

// The hired plant of an option: the sets of a staged bridge, or rented bridging plant.
const hiredPlant = (sz) => sz.hire || (sz.bridge && sz.bridge.units > 0 && TECH[sz.bridge.tech] && TECH[sz.bridge.tech].rental ? sz.bridge : null);

// Points lost that rise in a straight line from those of a condition (at `from`) to those of an "unlikely" finding (at `to`
// and past it): no jump, so one engine or one month never turns an answer over.
export function rampPoints(x, from, to, P) {
  const share = to > from ? Math.max(0, Math.min(1, (x - from) / (to - from))) : 0;
  return P.conditionPenalty + share * (P.unlikelyPenalty - P.conditionPenalty);
}

// Bridging plant kept as standby that nothing needs: the generators bought for standby are sized for the whole
// critical load. (Where the kept plant takes the place of some of them, it has work and loses nothing here.)
function keptIdle(v, sz) {
  const b = sz.backup;
  if (v.C3 !== 'backup' || v.C5 === 'none' || v.C5 === 'retained' || !b || !(b.units > 0)) return false;
  return (b.genCriticalMW || 0) + 1e-6 >= sz.criticalMW;
}

// Conditions that belong to plant that only bridges the wait for the grid and then leaves. They put at risk the buildings
// that would start before the grid, not the whole campus, so their points count by that share of the planned IT (review
// of work package 50, finding A-09: delay is averaged over the whole campus, these points were not, so a campus of 800 MW
// refused the bridge that one of 300 MW bought for the same delay avoided).
const BRIDGE_CONDITIONS = new Set(['eia', 'permit-running', 'dco', 'rental-long', 'rental-size', 'resale', 'unit-count', 'gas-supply']);
function bridgeShare(v, sz) {
  const en = sz.energise; // the planned dates, not the dates this option reaches
  if (v.C1 !== 'bridge' || !(v.C3 === 'remove' || keptIdle(v, sz)) || onSite(sz.prime) || !(sz.T > 0) || !en || !(en.plannedIT > 0)) return 1;
  return en.planned.reduce((a, m, k) => a + (m < sz.T ? en.it[k] : 0), 0) / en.plannedIT;
}

// Points lost for the length of a hire: 0 at the condition length, the points of an "unlikely" finding at rentalUnlikelyM,
// a straight line through both.
export function hirePoints(months, req, unlikelyPenalty) {
  const from = req.rentalConditionM, to = req.rentalUnlikelyM;
  if (!(months > from)) return 0;
  return to > from ? (unlikelyPenalty * (months - from)) / (to - from) : unlikelyPenalty;
}

// Lines that decide a programme or a tier and that this option is close to (work package 50, decision 19; study finding
// B-03: one engine or one month changed the leader and moved its cost by about 40 EUR/MWh, and nothing said so).
// Within 10 % on either side: { id, text, value, limit, unit, above }. Information only: no points, no tier.
const NEAR = 0.1;
export function nearLimits(ctx, sz, { units = 0, hireMonths = null } = {}) {
  const req = ctx.inputs.requirements, out = [];
  const facts = sz.consentFacts || {};
  const fleet = hiredPlant(sz), hired = fleet ? fleet.mw : 0;
  const add = (id, value, limit, unit, crossed, effect) => {
    if (!(value > 0) || !(limit > 0) || !Number.isFinite(limit) || Math.abs(value - limit) > NEAR * limit + 1e-9) return;
    out.push({ id, value, limit, unit, above: crossed, text: `${effect.what}: ${Number(value.toFixed(value < 10 ? 1 : 0)).toLocaleString('en-GB')} ${unit}, close to the line of ${limit.toLocaleString('en-GB')} ${unit}. ${crossed ? effect.over : effect.under}` });
  };
  const heat = facts.runningMWth || 0;
  add('eia-heat', heat, req.eiaMWth, 'MW of heat', heat >= req.eiaMWth, { what: 'Running plant on site', over: `Just below it, no environmental assessment is needed and the plant could be ordered up to ${Math.max(0, req.eiaAllowanceM - req.permitAllowanceM)} months sooner`, under: `At the line an environmental assessment is needed: up to ${Math.max(0, req.eiaAllowanceM - req.permitAllowanceM)} months more before the plant is ordered` });
  if (ctx.country === 'GB') {
    const gen = facts.generatingMWe || 0;
    add('dco-mw', gen, req.dcoMWe, 'MW', gen > req.dcoMWe, { what: 'Generating plant on site (England)', over: `At or below it, no development consent order is needed (${req.dcoAllowanceM} months)`, under: `Above the line a development consent order is needed (${req.dcoAllowanceM} months)` });
  }
  // A hire held at its limit (known issue 95): the limit already decides this option's programme, however far below it the
  // sets that fit come to (whole sets, spares, and later buildings that wait), so it is said first and in its own words.
  if (sz.hire && sz.hire.capped) {
    const wait = waitingForHireEnd(sz.energise, sz.hire), next = sz.bridge && sz.bridge.units > 0 ? "the campus's own engines" : 'the grid', lim = req.rentalUnlikelyMW.toLocaleString('en-GB');
    out.push({ id: 'hire-held', value: sz.hire.mw, limit: req.rentalUnlikelyMW, unit: 'MW', above: false,
      text: `The hire is held at the ${lim} MW limit${Math.round(sz.hire.mw) < Math.round(req.rentalUnlikelyMW) ? ` (${Math.round(sz.hire.mw).toLocaleString('en-GB')} MW on site)` : ''}; ${wait.length ? `${buildingsText(wait)} ${wait.length === 1 ? 'waits' : 'wait'}` : 'the buildings above it wait'} for ${next}` });
  } else add('hire-mw', hired, req.rentalUnlikelyMW, 'MW', hired > req.rentalUnlikelyMW, { what: 'Hired fleet', over: 'At or below it, the hire is a condition and not "unlikely"', under: 'Above the line the hire is rated unlikely (tier C)' });
  add('hire-mw-condition', hired, req.rentalConditionMW, 'MW', hired > req.rentalConditionMW, { what: 'Hired fleet', over: 'At or below it, the size of the hire is not a condition', under: 'Above the line the size of the hire is a condition and delivery takes longer' });
  add('hire-months', hireMonths, req.rentalAbsurdM, 'months', hireMonths > req.rentalAbsurdM, { what: 'Length of the hire', over: 'At or below it, the hire is a condition and not "unlikely"', under: 'Above the line the hire is rated unlikely (tier C)' });
  add('hire-months-condition', hireMonths, req.rentalConditionM, 'months', hireMonths > req.rentalConditionM, { what: 'Length of the hire', over: 'At or below it, the length of the hire is not a condition', under: 'Above the line the length of the hire is a condition' });
  const bought = sz.bridge && sz.bridge.units > 0 && onSite(sz.bridge) && !TECH[sz.bridge.tech].rental && !TECH[sz.bridge.tech].lease ? sz.bridge.mw : 0;
  add('bridge-mw', bought, req.ownedBridgeUnlikelyMW, 'MW', bought > req.ownedBridgeUnlikelyMW, { what: 'Plant bought to bridge', over: 'At or below it, buying it only to bridge is a condition and not "unlikely"', under: 'Above the line, buying it only to bridge is rated unlikely (tier C)' });
  add('unit-count', units, req.unitCountCondition, 'units', units > req.unitCountCondition, { what: 'Engines or turbines on site', over: 'At or below it, the number of units is not a condition', under: 'Above the line the number of units is a condition' });
  return out;
}
