// Sizing rules (BRIEF §9.2): choice vector -> installed capacities, plant list for dispatch,
// and plain sizing sentences. Every option is sized by the same rules before any check.
// The grid connection is the offered capacity per period and is never resized.

import { TECH, COOLING_ID, SPATIAL, choiceLabel, renewPlants, realismOn, plantTwin, liquidFuelUse, deliveryExtraM } from './defaults.js';
import { parseRenewValue, renewLabel } from './renewplants.js';
import { transformerMonth, designDemandByMonth, demandYear, designDayPUE, contractedCap, ctxFor, energisedCtx } from './context.js';
import { IE_POLICY, ieGasFactor } from './countryrules.js';
import { NA, noDutyRole } from './generator.js';
import { permittingTriggers, permitRegimes, permitOutlookItem } from './permitting.js';
import { triggerSet } from './triggers.js';
import { bridgeActive, bridgeMWAt, primeMWAt, hireMWAt, burnsGasOnSite, arrivedMW, arriveMonth } from './supply.js';
import { energise } from './energise.js';
import { consentFacts, consentFor, hireExtraMonths } from './programme.js';
import { sharesOf } from './sizeparts.js';

export { bridgeActive, bridgeMWAt, primeMWAt };

const lkwh = (use) => `${Number(use.lPerKWh.toFixed(3))} L/kWh`;
const r1 = (x) => (Math.abs(x) >= 100 ? x.toFixed(0) : x.toFixed(1));

// Programme months from the analysis start (day one of the project). Plant is ordered from day one, in parallel
// with construction of the first phase (owner, 2026-10-22, OPEN-QUESTIONS 44): procurement + construction, after a
// permitting allowance only for plant that needs significant environmental permitting (IED, Seveso; OPEN-QUESTIONS
// 45; `permitM`, see permitting.js). Technologies with a consent of their own (wind, ground solar, SMR) keep their
// planning months (OPEN-QUESTIONS 56, 2026-10-23).
export function programmeMonths(t, permitM = 0) {
  const before = t.ownConsent ? (t.p.planM || 0) : permitM;
  return before + (t.p.procM || 0) + (t.p.buildM || 0);
}

// Month a technology can first supply (BRIEF §9.8 "supply available date per source"): its programme months, or
// its earliest-availability date if later. One rule for every source, batteries included: the bridging battery's
// availMonth below, time-to-power (evaluate.js), dispatch (dispatch.js) and the capex years (evaluate.js) all read
// this month (port of e1161ce).
export function techAvailMonth(ctx, t, permitM = 0) {
  let m = programmeMonths(t, permitM);
  if (t.p.earliestYear) {
    const em = (t.p.earliestYear - ctx.baseYear) * 12 - (ctx.startMonth - 1);
    m = Math.max(m, em);
  }
  return m;
}

// Month from which the fuel is available (Infinity = not available at current inputs).
function fuelAvailMonth(ctx, fuel) {
  const u = ctx.inputs.utilities;
  if (fuel === 'gas') return u.gasAvailable === 'No' ? Infinity : ctx.gasM;
  if (fuel === 'hydrogen') return u.hydrogenAvailable === 'Yes' ? 0 : Infinity;
  return 0;
}

const BRIDGE_TECH = { gasRecip: 'gasRecip', gasRecipHs: 'gasRecipHs', gasTurbine: 'gasTurbine', fuelCell: 'fuelCell', dieselPrime: 'dieselPrime', rented: 'rented', rentedHvo: 'rentedHvo', existing: 'existing', stagedHs: 'gasRecipHs', stagedMs: 'gasRecip' };
const PRIME_TECH = { chp: 'chp', gasRecip: 'gasRecip', gasRecipHs: 'gasRecipHs', gasTurbine: 'gasTurbine', gasTurbineCc: 'gasTurbineCc', fuelCell: 'fuelCell', smr: 'smr', hydrogen: 'hydrogen', existing: 'existing' };
// Existing plant (work package 12): exactly the units entered, no redundancy added. A plant from the bundled list
// (work package 19, capUnits): the units the need takes, up to the plant's units, no redundancy added.
const fixedNote = (t) => (!t.existingPlant ? '' : t.capUnits
  ? ` (existing plant: the units needed, of the plant's ${t.fixedUnits}; no N+1 added, the standby gensets cover a unit trip)`
  : t.wholePlant ? ` (existing plant bought whole: all ${t.fixedUnits} units; no N+1 added)`
  : ` (existing plant: exactly the ${t.fixedUnits} unit${t.fixedUnits === 1 ? '' : 's'} offered, no N+1 added; the standby gensets cover a unit trip)`);
// Units of an existing plant for a need of `units` (work package 19): the manual plant gives exactly what was offered.
const plantUnits = (t, need) => (t.capUnits ? Math.max(1, Math.min(t.fixedUnits, need)) : t.fixedUnits);
// The technology of a C2 / C4 value: the fixed maps, or an existing plant's own record (xl:, xb:, work package 19).
const bridgeTech = (val) => TECH[BRIDGE_TECH[val] || val];
const primeTech = (val) => TECH[PRIME_TECH[val] || val];
// Month an existing plant stops (work package 19, OPEN-QUESTIONS 121): its closure (bought: after the refurbished life);
// when the option also takes over its grid connection, it runs on until the campus can use the connection.
function plantEndMonth(ctx, t) {
  if (!t || !t.existingPlant) return Infinity;
  if (ctx.takeover && ctx.takeover.plant.id === t.plantKey) return ctx.takeover.month;
  return t.p.endM ?? Infinity;
}
const BACKUP_TECH = { diesel: 'backupDiesel', hvo: 'backupHvo', gas: 'backupGas', bessUps: 'backupHvo' };

export function voltageBand(ctx, mw) {
  const s = TECH.substation.p;
  if (mw < s.bandMvMaxMW) return 'mv';
  if (mw <= s.bandHvMaxMW) return 'hv';
  return 'ehv';
}

function unitsWithRedundancy(n, topology, blockSize, catcherN) {
  const B = Math.ceil(n / blockSize);
  switch (topology) {
    case 'N': return { total: n, blocks: B, extra: 0 };
    case 'N+1': return { total: n + B, blocks: B, extra: B };
    case '2N': return { total: 2 * n, blocks: B, extra: n };
    case 'catcher': return { total: n + Math.ceil(B / catcherN), blocks: B, extra: Math.ceil(B / catcherN) };
    default: return { total: n + B, blocks: B, extra: B };
  }
}

// Size an option. With the realism rebuild on (OPEN-QUESTIONS 248) the option is sized on the plan, its buildings are
// then started when their power and standby are ready (energise.js), and, if any building moves or is not built, the
// option is sized again on its own dates, so that no plant is bought for load that is not there.
export function sizeOption(ctx, v) {
  const base = ctxFor(ctx, v); // work package 19: a taken-over grid connection
  let sz = sizeOn(base, v);
  if (!realismOn(base.inputs) || base.energise) return sz;
  const first = sz;
  let dropped = null;
  let en = energise(base, v, sz, null);
  for (let pass = 0; en.shifted && pass < 4; pass++) {
    sz = sizeOn(energisedCtx(base, en), v);
    // The dates are checked against the plant as now sized; a building can only move later.
    const chk = energise(base, v, sz, en.starts);
    if (chk.key === en.key) break;
    en = chk;
  }
  // Bridging duty (OPEN-QUESTIONS 248): bridging plant is sized for the largest gap before the grid, but it may be
  // ready only after part of that gap has passed, or a firm plant may already carry it. The option is sized once more
  // with the bridging plant's own ready month; if the building dates still hold, the smaller plant stands.
  let noDuty = null;
  if (v.C1 === 'bridge' && sz.bridge && sz.bridge.units > 0 && sz.bridge.shortfallMW > 0) {
    const used = en.shifted ? energisedCtx(base, en) : base;
    const ready = Math.max(sz.bridge.earliestMonth ?? sz.bridge.availMonth, sz.bridge.fuelMonth === Infinity ? 0 : sz.bridge.fuelMonth);
    const lean = sizeOn(used, v, { bridgeFrom: ready });
    const leanDuty = !!(lean.bridge && lean.bridge.shortfallMW > 0);
    if ((lean.bridge ? lean.bridge.units : 0) < sz.bridge.units) {
      const chk = energise(base, v, lean, en.starts);
      if (chk.key === en.key) {
        if (!leanDuty) dropped = { tech: sz.bridge.tech, units: sz.bridge.units, mw: sz.bridge.mw, readyMonth: ready, gridMonth: sz.T, reason: ready >= sz.T ? 'late' : 'covered' };
        sz = lean; en = chk;
      }
    } else if (!leanDuty && energise(base, v, lean, en.starts).key === en.key) {
      // Known issue 50 (OPEN-QUESTIONS 286 (a), 2026-12-09): the plant is as large without its bridging duty (its kept
      // share or the backup it becomes needs every unit) and it is ready only after the gap has passed, so it bridges
      // nothing: the same plant as a top-up, bought early. It is kept as sized and costed; the name and the report say
      // what it does.
      noDuty = { tech: sz.bridge.tech, units: sz.bridge.units, mw: sz.bridge.mw, readyMonth: ready, gridMonth: sz.T, gapMonth: sz.bridge.shortfallMonth, why: 'late' };
    }
  }
  sz.energise = en;
  // A hire held at its limit on the planned dates: on the option's own dates the later buildings have moved, so it may fit.
  if (sz.hire && first.hire && first.hire.capped && !sz.hire.capped) {
    sz.hire.capped = true;
    sz.sentences.push(`The hire is held at its limit of ${r1(base.inputs.requirements.rentalUnlikelyMW)} MW: on the planned dates the buildings would need more, so a later building waits.`);
  }
  // Bridging plant that could not be ready before the grid: on the option's own dates there is nothing left to
  // bridge, so the bridging share is not bought (the share kept as prime, if any, still is). The option says so.
  const sized = (x) => (x.bridge ? x.bridge.units : 0) + (x.bridgeBess ? x.bridgeBess.mw : 0);
  if (!dropped && v.C1 === 'bridge' && first !== sz && first.bridge && first.bridge.shortfallMW > 0 && !(sz.bridge && sz.bridge.shortfallMW > 0) && sized(first) > sized(sz)) {
    dropped = { tech: first.bridge.tech, units: first.bridge.units, mw: first.bridge.mw, readyMonth: first.bridge.availMonth, gridMonth: first.T, reason: 'late' };
  }
  // A bridging choice with nothing to bridge from the first sizing (a grid connection taken over early, or a grid that
  // already carries the ramp): no bridging plant is sized or bought, and the option's name says so.
  if (!dropped && v.C1 === 'bridge' && !sz.hire && !(sz.bridge && sz.bridge.units > 0) && !(sz.bridgeBess && sz.bridgeBess.mw > 0)) {
    sz.bridgeDropped = { tech: v.C2, units: 0, mw: 0, readyMonth: null, gridMonth: sz.T, reason: sz.hireLate || first.hireLate || first.hire ? 'late' : 'none' };
  }
  if (dropped) {
    sz.bridgeDropped = dropped;
    sz.sentences.push(dropped.reason === 'late'
      ? `${TECH[dropped.tech].name} as bridging plant (${dropped.units} units, ${r1(dropped.mw)} MW) could be ready in month ${dropped.readyMonth}, not before the grid (month ${dropped.gridMonth}): there is nothing left for it to bridge, so the bridging share is not bought.`
      : `${TECH[dropped.tech].name} as bridging plant (${dropped.units} units, ${r1(dropped.mw)} MW) has nothing to bridge from the month it is ready (month ${dropped.readyMonth}): the firm plant already carries the load before the grid. The bridging share is not bought.`);
  }
  // Known issue 50 (OPEN-QUESTIONS 286 (a)), the other way to have no bridging duty: units bought with no gap before the
  // grid on the option's own building dates (they start later than planned, so the grid carries the load until it is
  // fully connected), while every unit is still needed after the grid (the kept share, or the retained backup).
  if (!noDuty && !sz.bridgeDropped && v.C1 === 'bridge' && v.C2 !== 'bessSolar' && sz.bridge && sz.bridge.units > 0 && !(sz.bridge.shortfallMW > 0)) {
    const b = sz.bridge;
    const ready = Math.max(b.earliestMonth ?? b.availMonth, b.fuelMonth === Infinity ? 0 : b.fuelMonth);
    noDuty = { tech: b.tech, units: b.units, mw: b.mw, readyMonth: ready, gridMonth: sz.T, gapMonth: first.bridge && first.bridge.shortfallMW > 0 ? first.bridge.shortfallMonth : null, why: 'noGap' };
  }
  if (noDuty) {
    sz.bridgeNoDuty = noDuty;
    const kept = `Every unit is still needed after the grid arrives (${v.C3 === 'split' ? 'its kept share for the permanent shortfall' : 'as the plant kept after the grid'}), so it is kept: in effect a ${noDutyRole(v)}.`;
    sz.sentences.push(noDuty.why === 'late'
      ? `${TECH[noDuty.tech].name} as bridging plant (${noDuty.units} units, ${r1(noDuty.mw)} MW) is ready in month ${noDuty.readyMonth}, after the gap it was sized for (largest shortfall in month ${noDuty.gapMonth}): on this option's building dates there is nothing left for it to bridge. ${kept}`
      : `${TECH[noDuty.tech].name} as bridging plant (${noDuty.units} units, ${r1(noDuty.mw)} MW): on this option's building dates there is no gap before the grid's full connection (month ${noDuty.gridMonth})${noDuty.gapMonth != null ? `; the gap on the planned dates (largest in month ${noDuty.gapMonth}) has gone because the buildings start later` : ''}, so it bridges nothing. ${kept}`);
  }
  return sz;
}

// Size an option on the dates of `ctx`. The steps run in this order because later ones read (and some change) the plant
// the earlier ones sized, and because each adds its sentences to the report in turn.
function sizeOn(ctx, v, hint = null) {
  const inputs = ctx.inputs;
  const R = realismOn(inputs);
  const L = inputs.load;
  const req = inputs.requirements;
  const sentences = [];
  const coolingId = COOLING_ID; // one hourly PUE profile since work package 20
  const cp = ctx.cooling[coolingId];
  const { arr: designByMonth, peakPUE } = designDemandByMonth(ctx, coolingId);
  const itMW = ctx.itPowered ?? L.itMW; // the IT the option powers (energise.js), or the whole campus
  const designMW = itMW * (peakPUE + L.ancillaryFrac);
  const cfTxt = (L.coolingFactor ?? 1) !== 1 ? `, overhead × ${L.coolingFactor}` : '';
  sentences.push(`Design facility load: ${r1(itMW)} MW IT × maximum PUE ${peakPUE.toFixed(3)} (entered${cfTxt}; design dry-bulb ${ctx.prof.designTemp.toFixed(1)} °C${ctx.prof.designTemp50 != null ? ', n = 20' : ''}) + ancillary ${(L.ancillaryFrac * 100).toFixed(0)} % = ${r1(designMW)} MW.`);
  // The n = 50 check (owner 2026-10-31, OPEN-QUESTIONS 115): shown, not used for sizing.
  let check50 = null;
  if (cp.coolPeak50 != null) {
    const peakPUE50 = 1 + cp.coolPeak50 + cp.lossFrac; // the hourly-PUE shape at the n = 50 temperature (work package 20)
    const mw50 = itMW * (peakPUE50 + L.ancillaryFrac);
    check50 = { designT: cp.designT50, peakPUE: peakPUE50, designMW: mw50, extraMW: mw50 - designMW };
    sentences.push(`Check at n = 50 (design dry-bulb ${cp.designT50.toFixed(1)} °C): peak PUE ${peakPUE50.toFixed(3)}, design facility load ${r1(mw50)} MW (${mw50 >= designMW ? '+' : ''}${r1(mw50 - designMW)} MW); not used for sizing.`);
  }

  // Steady-state year average facility load (for firm prime and PPA sentences).
  const lastChangeM = Math.max(ctx.lastPhaseM + L.rampMonths, 0);
  const ssYear = Math.min(Math.ceil((lastChangeM + 1) / 12), Math.floor(ctx.nMonths / 12) - 1);
  const ssDem = demandYear(ctx, coolingId, ssYear);
  const avgMW = ssDem.sum / 8760;

  // --- Building massing (for roof PV and the area budget) ---
  const whitespace = (itMW * 1000) / (Number(L.densityKWm2) > 0 ? Number(L.densityKWm2) : 1.5); // load.densityKWm2 (work package 20)
  const gfa = whitespace * L.grossUp;
  const footprint = gfa / L.storeys;
  const heightM = L.storeys * L.storeyHeightM + L.roofZoneM;

  // --- Critical load and backup (§9.2) ---
  // Work package 20 (OPEN-QUESTIONS 133): the whole facility at design, IT × maximum PUE (the entered PUE has no split
  // between cooling and electrical losses).
  const criticalMW = req.backedPct * itMW * (1 + cp.coolPeak);
  sentences.push(`Critical load for backup: ${(req.backedPct * 100).toFixed(0)} % × ${r1(itMW)} MW IT × maximum PUE ${(1 + cp.coolPeak).toFixed(3)} = ${r1(criticalMW)} MW.`);
  const backup = { tech: null, units: 0, unitMW: 0, mw: 0, nUnits: 0, fuelM3: 0, autonomyH: 0, bessMW: 0, bessMWh: 0, topology: v.C6 };
  if (v.C5 === 'none') sentences.push('Backup: none (flagged).');

  // --- Grid connection: offered capacity per period, never resized (§9.2) ---
  // The option's contracted capacity (work package 3): the offer, capped by the engineer's contracted MW for its C1.
  const gridByMonth = contractedCap(ctx, v.C1);
  const fullMW = inputs.grid.fullMW;
  const band = voltageBand(ctx, fullMW);

  // The plant entered by hand, when it is also in the bundled list: the list plant's id (for the strategy cards).
  const tw = R ? plantTwin(inputs) : null;
  const twin = tw && [v.C2, v.C4].some((x) => x === 'existing' || x === 'xb:manual') ? tw.list.id : null;

  // What every step below reads. T: the grid's full-connection month.
  const T = ctx.fullGridM;
  const job = { ctx, v, hint, inputs, req, R, L, coolingId, cp, itMW, designMW, avgMW, criticalMW, designByMonth, gridByMonth, T, sentences };
  const { prime, topUpDropped } = sizePrime(job);
  const { bridge, bridgeBess } = sizeBridge(job, prime, backup);
  if (v.C5 !== 'none' && v.C5 !== 'retained') sizeBackupGensets(job, bridge, backup);
  const { bess, shortfallBess } = sizeBess(job);
  const storage = { mw: bess.mw + bridgeBess.mw, mwh: bess.mwh + bridgeBess.mwh, role: bess.role || (bridgeBess.mw > 0 ? 'bridgingSupport' : null) };

  // --- Resilience reserve battery (§5.5, walkthrough 2026-10-21): the UPS ride-through at full IT, always kept and never
  // discharged for economic duties (it is not part of the dispatched storage); its capex is in the ledger. ---
  const reserve = { mw: itMW, mwh: itMW * (req.upsMin || 0) / 60, minutes: req.upsMin || 0 };
  sentences.push(`Resilience reserve battery (UPS ride-through): ${r1(itMW)} MW IT × ${reserve.minutes} min = ${r1(reserve.mwh)} MWh, always kept and never used for economic duties; booked per building.`);

  // --- Programme: ordered from day one; permitting allowance only under the IED or Seveso (OPEN-QUESTIONS 44, 45, 56) ---
  if (R) for (const p of [prime, bridge]) if (p) { const f = liquidFuelUse(inputs, p.tech); if (f) p.liquid = f; }
  const permits = permittingTriggers({ prime, bridge, backup }, v, req);
  const cFacts = R ? stagedFacts(job, bridge, consentFacts({ prime, bridge })) : null;
  // Bridging and firm plant of the same machine are one order: the months go by the units of both.
  if (R && prime && bridge && prime.tech === bridge.tech && prime.units > 0 && bridge.units > 0) for (const p of [prime, bridge]) p.orderScale = (prime.units + bridge.units) / p.units;
  for (const p of [prime, bridge]) if (p) setProgramme(job, p, permits, cFacts);
  for (const p of [prime, bridge]) if (p) setPlantEnd(job, p);
  const replacementBackup = sizeReplacementBackup(job, bridge);
  const hire = R ? sizeStagedHire(job, prime, bridge, cFacts) : null;
  // "Rented gas sets up to the hire limit" with a gap before the grid and no hire in time for it.
  const hireLate = R && v.C2 === 'rentedCap' && !hire && firstGap(designByMonth, gridByMonth, T) != null;

  // --- Permitting outlook (OPEN-QUESTIONS 46): held plant, its outlook, and its float against the month it is first
  // needed: bridging plant at the first month of shortfall (islanded: of load); a baseload prime at the first month of
  // load; a top-up plant, and the kept share of split bridging plant, at the first month of permanent shortfall. ---
  const firstWhere = (from, f) => { for (let m = Math.max(0, from); m < ctx.nMonthsTimeline; m++) if (f(m)) return m; return null; };
  const loadM = firstWhere(0, (m) => designByMonth[m] > 1e-6);
  const shortM = (from) => firstWhere(from, (m) => designByMonth[m] - (v.C1 === 'islanded' ? 0 : gridByMonth[m]) > 1e-6);
  const permitOutlook = [];
  if (prime) {
    const it = permitOutlookItem(prime, ctx.country, prime.sizing === 'shortfall' && v.C1 !== 'islanded' ? shortM(T) : loadM);
    if (it) permitOutlook.push(it);
  }
  if (bridge) {
    const it = permitOutlookItem(bridge, ctx.country, v.C1 === 'islanded' ? loadM : (bridge.shortfallMW > 0 ? shortM(0) : shortM(T)));
    if (it) permitOutlook.push(it);
  }
  if (bridge && startsWhenNeeded(TECH[bridge.tech])) startWhenNeeded(job, bridge, v.C1 === 'islanded' ? loadM : shortM(0));
  if (prime && startsWhenNeeded(TECH[prime.tech])) startWhenNeeded(job, prime, firmNeedMonth(job, prime, bridge, loadM));
  // Standby gensets: held by the same test; needed when the first load is energised. Their month is reported here
  // only (the engine gives backup no availability month elsewhere).
  if (backup.tech) {
    const bt = TECH[backup.tech];
    const bp = { role: 'backup', tech: bt.id };
    bp.permitRegimes = permitRegimes(bp, permits);
    const permitM = bp.permitRegimes.length ? req.permitAllowanceM : 0;
    // Work package 50: ordered before the permit when the engineer accepts the risk (the permit then runs beside the
    // delivery), and a larger first delivery takes longer to fill.
    const atRisk = R && req.standbyOrderAtRisk === true;
    const cum = unitsByBuilding(ctx, backup.units, backup.unitsByPhase);
    const firstK = cum.findIndex((u) => u > 0);
    const orderM = R && firstK >= 0 ? deliveryExtraM(inputs, bt.id, cum[firstK]) : 0;
    bp.availMonth = techAvailMonth(ctx, bt, (atRisk ? Math.max(0, permitM - bt.p.procM - orderM) : permitM) + orderM);
    if (R) { backup.permitM = permitM; backup.orderM = orderM; if (atRisk && permitM > 0) { backup.orderAtRisk = true; sentences.push(`Standby gensets ordered before their permit (at risk): ready in month ${bp.availMonth}, up to ${Math.min(permitM, bt.p.procM + orderM)} months sooner than an order placed after it.`); } }
    const it = permitOutlookItem(bp, ctx.country, loadM);
    if (it) permitOutlook.push(it);
    if (R) {
      backup.availMonth = bp.availMonth; backup.permitRegimes = bp.permitRegimes;
      // Each building waits for its own sets, not for the whole order.
      const on = cum.map((u) => bp.availMonth + (u > 0 ? Math.max(0, deliveryExtraM(inputs, bt.id, u) - orderM) : 0));
      if (on.some((m) => m > bp.availMonth)) { backup.readyByBuilding = on; sentences.push(`${bt.name}: ${backup.units} units, delivered over ${on[on.length - 1] - bp.availMonth} months after the first (${on.map((m, k) => `building ${k + 1} in month ${m}`).join(', ')}).`); }
    }
  }
  if (R && bridge && TECH[bridge.tech].rental && v.C1 === 'bridge' && !bridge.retainedPhasing) hireInSteps(job, bridge);
  const standbyReadyM = R ? standbyReadyMonth(job, bridge, bridgeBess, backup) : 0;
  const standbyByBuilding = R ? standbyByBuildingOf(job, bridge, backup, standbyReadyM) : null;
  if (R && prime && prime.sizing === 'shortfall' && !TECH[prime.tech].existingPlant && !TECH[prime.tech].lease && prime.units > 0) buyPrimeInSteps(job, prime);

  // --- Renewables and the area budget (site areas, land take). Ground solar is sized from the ground area for PV the
  // engineer enters (OPEN-QUESTIONS 53–54, 2026-10-22), never from the layout ---
  const { grossM2, netM2 } = siteAreas(ctx);
  const rejectedMW = itMW * (1 + cp.coolPeak + cp.lossFrac);
  // The sizing search (work package 44) may take a share of the solar and the turbines the menu would fit (sizeparts.js).
  const share = sharesOf(v);
  const { windMW, windTurbines } = sizeWind(job, netM2, share.wt);
  const { solarRoofMWp, solarGroundMWp, roofPvOverFreeM2 } = sizeSolar(job, footprint, rejectedMW, share.pv);
  const solarMWp = solarRoofMWp + solarGroundMWp;
  const { parts, temporaryM2 } = landParts(v, { footprint, band, fullMW, backup, storage, prime, bridge, rejectedMW, windTurbines, solarGroundMWp, hire });
  const landTakeM2 = parts.building + parts.substation + parts.backup + parts.fuel + parts.bess + parts.prime + parts.bridge + parts.heatRejection + parts.wind + parts.groundSolar;

  // PPA (C13/C14)
  const ppa = v.C13 === 'none' ? null : { type: v.C13, coverage: Number(v.C14) / 100 };
  if (ppa) sentences.push(`Offsite PPA (${choiceLabel('C13', v.C13).toLowerCase()}): ${v.C14} % of each year's facility consumption (steady state ≈ ${Math.round(ppa.coverage * ssDem.sum).toLocaleString('en-GB')} MWh/yr), delivered over the grid connection and capped by import capacity.`);

  const renewPlant = nearbyRenewablePlant(job);

  const firmByMonth = new Float64Array(ctx.nMonths);
  for (let m = 0; m < ctx.nMonths; m++) {
    let f = 0;
    if (prime && m >= prime.availMonth && m >= prime.fuelMonth && m < (prime.endMonth ?? Infinity)) f += primeMWAt(prime, m);
    if (bridge && m >= bridge.availMonth && m >= bridge.fuelMonth && m < (bridge.endMonth ?? Infinity)) f += bridgeMWAt(v, m, T, bridge);
    if (hire) f += hireMWAt(hire, m);
    firmByMonth[m] = f;
  }
  const shortfalls = gridShortfalls(job, firmByMonth, fullMW, band);
  const { cableKm, gasConnection } = connectionRoutes(job, fullMW, burnsGasOnSite({ prime, bridge, backup }));
  const plants = dispatchPlants(job, prime, bridge, backup, hire);

  return {
    coolingId, peakPUE, designMW, avgMW, criticalMW, itMW, check50,
    building: { whitespaceM2: whitespace, gfaM2: gfa, footprintM2: footprint, heightM },
    backup, prime, bridge, bridgeBess, bess, storage, permitOutlook, shortfallBess, reserve, replacementBackup,
    solarMWp, solarRoofMWp, solarGroundMWp, roofPvOverFreeM2, windMW, windTurbines, ppa, renewPlant,
    grid: { band, fullMW, byMonth: gridByMonth, shortfalls: shortfalls.map((p) => ({ from: p.from, to: p.to, mw: p.maxShort })), cableKm },
    gasConnection,
    area: { grossM2, netM2, landTakeM2, residualM2: netM2 - landTakeM2, temporaryM2, parts },
    firmByMonth, designByMonth,
    plants,
    sentences,
    T,
    rejectedMW,
    ...(R ? { standbyReadyM, ...(standbyByBuilding ? { standbyByBuilding } : {}), consentFacts: cFacts, ...(topUpDropped ? { topUpDropped } : {}), ...(hire ? { hire } : {}), ...(hireLate ? { hireLate } : {}), ...(twin ? { plantTwin: twin } : {}) } : {}),
  };
}

// Firm plant (C4): a top-up plant for the permanent shortfall, or a baseload plant sized to the average load.
function sizePrime({ ctx, v, req, R, avgMW, designByMonth, gridByMonth, T, sentences }) {
  if (v.C4 === 'none') return { prime: null, topUpDropped: null };
  const t = primeTech(v.C4);
  const avail = techAvailMonth(ctx, t);
  const fuelM = t.offsite ? 0 : fuelAvailMonth(ctx, t.fuel); // existing plant has its own fuel supply
  if (v.C4s !== 'shortfall') {
    const frac = v.C4 === 'chp' ? t.p.sizeFraction : 1.0;
    const target = frac * avgMW;
    const fixed = t.existingPlant ? plantUnits(t, Math.max(1, Math.round(target / t.p.unitMW))) : 0;
    // Ireland's rule for large users (owner, 2026-12-28, OPEN-QUESTIONS 419: "Irish rules as a gate"): the plant is sized so that
    // its de-rated capacity covers the connection's import. Before, no option in Ireland could pass, so the rule sorted none.
    let ie = 0;
    if (R && !fixed && ctx.country === 'IE' && v.C1 !== 'islanded') {
      let imp = 0; for (const x of gridByMonth) if (x > imp) imp = x;
      imp /= IE_POLICY.powerFactor;
      if (imp >= IE_POLICY.thresholdMVA) ie = Math.ceil(imp / (ieGasFactor(t.p.unitMW, (ctx.inputs.ireland || {}).derating) * t.p.unitMW) - 1e-9);
    }
    const base = Math.max(1, Math.round(target / t.p.unitMW));
    const units = fixed || Math.max(base, ie);
    const mw = units * t.p.unitMW;
    if (ie > base) sentences.push(`${t.name}: raised from ${base} to ${units} units so that its de-rated capacity covers the import of the grid connection, as Ireland asks of a new large user.`);
    const prime = { role: 'prime', tech: t.id, mw, units, unitMW: t.p.unitMW, availMonth: avail, fuelMonth: fuelM, sizing: 'average' };
    sentences.push(fixed
      ? `${t.name} (firm prime): ${units} × ${t.p.unitMW} MW = ${r1(mw)} MW${fixedNote(t)}; steady-state average facility load ${r1(avgMW)} MW.`
      : `${t.name} (firm prime): ${(frac * 100).toFixed(0)} % of steady-state average facility load ${r1(avgMW)} MW = ${r1(target)} MW → ${units} × ${t.p.unitMW} MW = ${r1(mw)} MW.`);
    return { prime, topUpDropped: null };
  }
  // Top-up plant (OPEN-QUESTIONS 58, 2026-10-23): the permanent shortfall, design load less the full grid capacity
  // from the full grid date on (islanded: the whole design load), plus N+1 per block, as bridging plant.
  let S = 0, sM = -1;
  for (let m = v.C1 === 'islanded' ? 0 : Math.max(0, T); m < ctx.nMonthsTimeline; m++) {
    const s = designByMonth[m] - (v.C1 === 'islanded' ? 0 : gridByMonth[m]);
    if (s > S) { S = s; sM = m; }
  }
  if (R && v.C1 !== 'islanded' && S <= 1e-6) {
    // Realism rebuild (OPEN-QUESTIONS 248): nothing to top up on this option's grid (a connection taken over can
    // close the shortfall). Before, one unit and its spare were bought all the same.
    sentences.push(`${t.name} (firm top-up): no permanent shortfall on this option's grid (it carries the design load from month ${T}), so no top-up plant is bought.`);
    return { prime: null, topUpDropped: { tech: t.id } };
  }
  const fixed = t.existingPlant ? plantUnits(t, Math.ceil(S / t.p.unitMW - 1e-9)) : 0;
  const n = fixed || Math.max(1, Math.ceil(S / t.p.unitMW - 1e-9));
  const extra = fixed ? 0 : Math.ceil(n / req.blockSize);
  const units = n + extra;
  const prime = { role: 'prime', tech: t.id, mw: units * t.p.unitMW, units, nUnits: n, unitMW: t.p.unitMW, availMonth: avail, fuelMonth: fuelM, sizing: 'shortfall', shortfallMW: S, shortfallMonth: sM };
  sentences.push(fixed
    ? `${t.name} (firm top-up): permanent shortfall ${r1(S)} MW${sM >= 0 ? ` in month ${sM}` : ''}; ${units} × ${t.p.unitMW} MW = ${r1(prime.mw)} MW${fixedNote(t)}${prime.mw + 1e-9 < S ? `, ${r1(S - prime.mw)} MW less than the shortfall` : ''}.`
    : `${t.name} (firm top-up): ${v.C1 === 'islanded' ? `design load ${r1(S)} MW (islanded)` : `permanent shortfall (design load − full grid capacity, from month ${T}) ${r1(S)} MW${sM >= 0 ? ` in month ${sM}` : ''}`} ÷ ${t.p.unitMW} MW = ${n} units + N+1 per block of ${req.blockSize} (+${extra}) = ${units} units (${r1(prime.mw)} MW).`);
  return { prime, topUpDropped: null };
}

// Bridging plant or battery (C1/C2), with what C5 = Retained bridging plant and C3 = Keep shortfall share add to it.
// The fuel store of retained liquid-fuel plant is set on `backup`.
function sizeBridge(job, prime, backup) {
  const { ctx, v, hint, inputs, req, designMW, designByMonth, gridByMonth, T, sentences } = job;
  let bridge = null;
  // Bridging battery (C2 = BESS + solar): supplies from the BESS programme month, like every other source (§9.8).
  const bessAvailMonth = techAvailMonth(ctx, TECH.bess);
  let bridgeBess = { mw: 0, mwh: 0, availMonth: bessAvailMonth };
  if (v.C1 !== 'bridge' && v.C1 !== 'islanded') return { bridge, bridgeBess };
  if (v.C2 === 'rentedCap') return { bridge, bridgeBess }; // hired sets only: sizeStagedHire
  let S = 0;
  let sMonth = -1;
  const horizon = v.C1 === 'islanded' ? ctx.nMonthsTimeline : Math.min(T, ctx.nMonthsTimeline);
  // Realism rebuild (OPEN-QUESTIONS 248), second pass only: the bridging duty is the gap in the months the plant
  // can serve (from hint.bridgeFrom, the month it is ready), less the firm plant already on line. Bridging units
  // with nothing to bridge are not bought.
  const dutyFrom = hint && hint.bridgeFrom != null && v.C1 === 'bridge' ? Math.max(0, hint.bridgeFrom) : 0;
  const primeOn = (m) => (hint && hint.bridgeFrom != null && prime && prime.fuelMonth !== Infinity && m >= (prime.earliestMonth ?? prime.availMonth) && m >= prime.fuelMonth ? prime.mw : 0);
  for (let m = dutyFrom; m < Math.max(horizon, 1); m++) {
    const cap = v.C1 === 'islanded' ? 0 : gridByMonth[m];
    const s = Math.max(0, designByMonth[m] - cap - primeOn(m));
    if (s > S) { S = s; sMonth = m; }
  }
  if (v.C1 === 'islanded') S = Math.max(S, designMW);
  if (v.C2 === 'bessSolar') {
    bridgeBess = { mw: S, mwh: S * inputs.settings.bridgeBessHours, availMonth: bessAvailMonth };
    sentences.push(`Bridging BESS + solar: largest shortfall ${r1(S)} MW → BESS ${r1(S)} MW / ${r1(bridgeBess.mwh)} MWh (${inputs.settings.bridgeBessHours} h), PV per C10; supplies from month ${bessAvailMonth} (BESS planning, procurement and construction, §9.8), the month time-to-power and dispatch use.`);
  } else if (S > 0) {
    const t = bridgeTech(v.C2);
    const fixed = t.existingPlant ? plantUnits(t, Math.ceil(S / t.p.unitMW - 1e-9)) : 0;
    const n = fixed || Math.ceil(S / t.p.unitMW - 1e-9);
    const extra = fixed ? 0 : Math.ceil(n / req.blockSize);
    const total = n + extra;
    const avail = techAvailMonth(ctx, t);
    const fuelM = t.offsite ? 0 : fuelAvailMonth(ctx, t.fuel); // existing plant has its own fuel supply
    bridge = { role: 'bridge', tech: t.id, mw: total * t.p.unitMW, units: total, nUnits: n, unitMW: t.p.unitMW, availMonth: avail, fuelMonth: fuelM, shortfallMW: S, shortfallMonth: sMonth };
    sentences.push(fixed
      ? `Bridging ${t.name}: ${v.C1 === 'islanded' ? 'on-site supply of design load' : `largest shortfall (design demand − offered grid) ${r1(S)} MW in month ${sMonth}`}; ${total} × ${t.p.unitMW} MW = ${r1(bridge.mw)} MW${fixedNote(t)}${bridge.mw + 1e-9 < S ? `, ${r1(S - bridge.mw)} MW less than the shortfall` : ''}.`
      : `Bridging ${t.name}: ${v.C1 === 'islanded' ? 'on-site supply of design load' : `largest shortfall (design demand − offered grid) ${r1(S)} MW in month ${sMonth}`} ÷ ${t.p.unitMW} MW = ${n} units + N+1 per block of ${req.blockSize} (+${extra}) = ${total} units (${r1(bridge.mw)} MW).`);
    if (v.C1 === 'bridge') sentences.push(`After the grid full-connection date (month ${T}) the bridging plant is: ${choiceLabel('C3', v.C3).toLowerCase()}.`);
  } else {
    sentences.push('Bridging: no shortfall between design demand and offered grid capacity before the full-connection date; no bridging plant sized.');
  }
  if (v.C5 === 'retained') {
    if (v.C2 === 'bessSolar') bridgeBess = retainBattery(job, bridgeBess);
    else bridge = retainPlant(job, bridge, backup);
  }
  if (v.C1 === 'bridge' && v.C3 === 'split' && v.C2 !== 'bessSolar') bridge = keepShortfallShare(job, prime, bridge);
  return { bridge, bridgeBess };
}

// A bridging plant record with no units yet (no gap to bridge), for the units its later duty needs.
const noBridgeUnits = (ctx, t) => ({ role: 'bridge', tech: t.id, mw: 0, units: 0, nUnits: 0, unitMW: t.p.unitMW, availMonth: techAvailMonth(ctx, t), fuelMonth: fuelAvailMonth(ctx, t.fuel), shortfallMW: 0, shortfallMonth: -1 });

// C5 = Retained bridging plant: the retained plant is the backup, so it is sized by the same
// backup rule from the stated resilience requirement (critical load, required topology), taking
// the larger of the bridging and backup sizes. Same rule for every such option, applied before any check.
function retainBattery({ req, criticalMW, sentences }, bridgeBess) {
  const needMW = Math.max(bridgeBess.mw, criticalMW);
  const needMWh = Math.max(bridgeBess.mwh, criticalMW * req.autonomyH);
  if (needMW > bridgeBess.mw + 1e-9 || needMWh > bridgeBess.mwh + 1e-9) {
    sentences.push(`Retained BESS as backup: sized to the resilience requirement, ${r1(needMW)} MW (critical load) / ${r1(needMWh)} MWh (${req.autonomyH} h autonomy).`);
  }
  return { mw: needMW, mwh: needMWh, availMonth: bridgeBess.availMonth };
}

function retainPlant({ ctx, v, inputs, R, req, itMW, criticalMW, sentences }, bridge, backup) {
  const topo = req.topology;
  const t = bridgeTech(v.C2);
  const nCrit = Math.ceil(criticalMW / t.p.unitMW - 1e-9);
  const red = unitsWithRedundancy(nCrit, topo, req.blockSize, req.catcherN);
  if (!bridge) bridge = noBridgeUnits(ctx, t);
  const bridgingUnits = bridge.units;
  if (t.existingPlant && (red.total > bridge.units || nCrit > bridge.nUnits)) {
    // A bought existing plant kept as the campus backup (work package 19, OPEN-QUESTIONS 122): bought once, up to the
    // plant's units; a shortfall against the requirement is left for the resilience check to flag.
    const units = Math.min(t.fixedUnits, red.total);
    sentences.push(`Retained ${t.name} as backup: ${r1(criticalMW)} MW critical load ÷ ${r1(t.p.unitMW)} MW = ${nCrit} units; ${topo} on blocks of ${req.blockSize} adds ${red.extra}; ${red.total} units needed, ${units} used (the plant has ${t.fixedUnits})${units < red.total ? `, ${red.total - units} short of the requirement` : ''}.`);
    bridge.units = Math.max(bridge.units, units);
    bridge.nUnits = Math.max(bridge.nUnits, Math.min(nCrit, units));
    bridge.mw = bridge.units * t.p.unitMW;
  } else if (red.total > bridge.units || nCrit > bridge.nUnits) {
    // Bought in step with the buildings (known issue 16, work package 11, 2026-10-24): the bridging units first, then
    // the units each later building's critical load needs, at that building's date.
    const totIT = ctx.phases.reduce((a, p) => a + p.it, 0) || itMW;
    let cumIT = 0;
    const cumUnitsByPhase = [], phaseMonths = [];
    for (const ph of ctx.phases) {
      cumIT += ph.it;
      const nK = Math.ceil((criticalMW * cumIT) / totIT / t.p.unitMW - 1e-9);
      cumUnitsByPhase.push(unitsWithRedundancy(nK, topo, req.blockSize, req.catcherN).total);
      phaseMonths.push(ph.m);
    }
    bridge.retainedPhasing = { bridgingUnits, cumUnitsByPhase, phaseMonths };
    sentences.push(`Retained ${t.name} as backup: ${r1(criticalMW)} MW critical load ÷ ${t.p.unitMW} MW = ${nCrit} units; ${topo} on blocks of ${req.blockSize} adds ${red.extra}; total ${red.total} units (${r1(red.total * t.p.unitMW)} MW), larger than the bridging size, so the retained plant is sized to it.`);
    bridge.units = Math.max(bridge.units, red.total);
    bridge.nUnits = Math.max(bridge.nUnits, nCrit);
    bridge.mw = bridge.units * t.p.unitMW;
    sentences.push(`Bought in step with the buildings: ${bridgingUnits} units for bridging, then ${cumUnitsByPhase.map((u, k) => `${Math.max(0, u - Math.max(bridgingUnits, k ? cumUnitsByPhase[k - 1] : 0))} with building ${k + 1}`).filter((x) => !x.startsWith('0 ')).join(', ') || 'none later'}.`);
  }
  if (t.fuel === 'diesel' || t.fuel === 'hvo') {
    const fs = TECH.fuelStorage.p;
    const use = liquidFuelUse(inputs, t.id);
    if (R) backup.liquid = use;
    backup.fuelM3 = Math.max(0, criticalMW * req.autonomyH * use.lPerKWh - fs.bellyTankM3);
    backup.autonomyH = req.autonomyH;
    sentences.push(`Fuel storage for retained HVO-diesel plant: ${r1(criticalMW)} MW × ${req.autonomyH} h × ${lkwh(use)} = ${Math.round(backup.fuelM3).toLocaleString('en-GB')} m³.`);
  }
  return bridge;
}

// C3 = Keep shortfall share as prime, rest as backup (OPEN-QUESTIONS 59, 2026-10-23): from the full grid date the
// units that cover the permanent shortfall (N+1 per block) keep running as prime; the rest are retired into
// backup. The plant is bought large enough for both its bridging and its kept share.
function keepShortfallShare({ ctx, v, req, R, designByMonth, gridByMonth, T, sentences }, prime, bridge) {
  const t = bridgeTech(v.C2);
  let SP = 0, spM = -1;
  // Realism rebuild (OPEN-QUESTIONS 248): the kept share is what the firm plant leaves uncovered (before, the firm
  // plant was ignored, so a leased plant and the kept share both covered the same shortfall).
  const primeEnd = prime ? plantEndMonth(ctx, TECH[prime.tech]) : 0;
  const primeAt = (m) => (R && prime && prime.fuelMonth !== Infinity && m < primeEnd ? prime.mw : 0);
  for (let m = Math.max(0, T); m < ctx.nMonthsTimeline; m++) { const s = designByMonth[m] - gridByMonth[m] - primeAt(m); if (s > SP) { SP = s; spM = m; } }
  const nP = Math.ceil(SP / t.p.unitMW - 1e-9);
  const keep = nP <= 0 ? 0 : t.existingPlant ? plantUnits(t, nP) : nP + Math.ceil(nP / req.blockSize);
  if (!bridge) bridge = noBridgeUnits(ctx, t);
  if (keep > bridge.units) {
    sentences.push(`Bridging ${t.name} enlarged to its kept share: ${keep} units (${r1(keep * t.p.unitMW)} MW) cover the permanent shortfall, more than the ${bridge.units} units sized for bridging.`);
    bridge.units = keep; bridge.nUnits = Math.max(bridge.nUnits, nP); bridge.mw = keep * t.p.unitMW;
  }
  bridge.primeUnits = keep;
  bridge.primeMW = keep * t.p.unitMW;
  bridge.permanentShortfallMW = SP;
  const retired = bridge.units - keep;
  sentences.push(`From the full grid date (month ${T}): permanent shortfall ${r1(SP)} MW${spM >= 0 ? ` (month ${spM})` : ''} ÷ ${t.p.unitMW} MW = ${nP} units + N+1 per block of ${req.blockSize} = ${keep} units (${r1(bridge.primeMW)} MW) keep running as prime; ${retired > 0 ? `the other ${retired} unit${retired === 1 ? '' : 's'} (${r1(bridge.mw - bridge.primeMW)} MW) ${retired === 1 ? 'is' : 'are'} retired into backup` : 'no units are left to retire into backup'}.`);
  return bridge;
}

// Backup gensets (C5): per building or pooled across the campus (OPEN-QUESTIONS 47, 48, 2026-10-22).
// Per building: one backup technology per building (phase), never mixed within a building. Bridging plant retired
// into backup after the grid arrives (C3 = Retain as backup / for grid services / the share not kept as prime)
// backs up whole buildings, in phase order, at the required topology; gensets back up the rest, each building with
// its own redundancy. Pooled: the retired plant (redundant units removed) and the gensets together make up the
// campus critical load; the gensets are sized to what is left, with campus-wide redundancy.
function sizeBackupGensets({ ctx, v, inputs, R, req, cp, itMW, criticalMW, sentences }, bridge, backup) {
  const t = TECH[BACKUP_TECH[v.C5]];
  backup.tech = t.id;
  backup.unitMW = t.p.unitMW;
  backup.arrangement = v.C5a;
  const critOf = (it) => req.backedPct * it * (1 + cp.coolPeak);
  const buildings = ctx.phases.length ? ctx.phases.map((ph, k) => ({ k, it: ph.it, crit: critOf(ph.it) })) : [{ k: 0, it: itMW, crit: criticalMW }];
  const retired = v.C1 === 'bridge' && bridge && bridge.units > 0 && ['backup', 'gridServices', 'split'].includes(v.C3) && bridge.fuelMonth !== Infinity
    ? { units: bridge.units - (bridge.primeUnits || 0), unitMW: bridge.unitMW, name: TECH[bridge.tech].name } : null;
  let critGen = 0, genN = 0, genUnits = 0, bessExtra = 0;
  const unitsByPhase = [];
  const coveredByRetired = [];
  if (v.C5a === 'pooled') {
    const retiredFirm = retired ? Math.max(0, retired.units - Math.ceil(retired.units / req.blockSize)) * retired.unitMW : 0;
    critGen = Math.max(0, criticalMW - retiredFirm);
    const n = Math.ceil(critGen / t.p.unitMW - 1e-9);
    const red = unitsWithRedundancy(n, v.C6, req.blockSize, req.catcherN);
    genN = n;
    if (v.C5 === 'bessUps') { genUnits = n; bessExtra = red.extra; } else genUnits = red.total;
    sentences.push(`${t.name}, pooled across the campus: ${r1(criticalMW)} MW critical load${retiredFirm > 0 ? ` less ${r1(retiredFirm)} MW of retired ${retired.name} (redundant units removed) = ${r1(critGen)} MW` : ''} ÷ ${t.p.unitMW} MW = ${n} units; ${v.C5 === 'bessUps' ? `the ${v.C6} redundancy (${red.extra} units) is provided by BESS` : `${v.C6} adds ${red.extra}; total ${red.total} units (${r1(red.total * t.p.unitMW)} MW)`}.`);
  } else {
    let retLeft = retired ? retired.units : 0;
    const parts = [];
    for (const b of buildings) {
      if (retired) {
        const nb = Math.ceil(b.crit / retired.unitMW - 1e-9);
        const rb = unitsWithRedundancy(nb, req.topology, req.blockSize, req.catcherN).total;
        if (rb <= retLeft) { retLeft -= rb; coveredByRetired.push(b.k + 1); unitsByPhase.push(0); continue; }
      }
      const n = Math.ceil(b.crit / t.p.unitMW - 1e-9);
      const red = unitsWithRedundancy(n, v.C6, req.blockSize, req.catcherN);
      critGen += b.crit;
      genN += n;
      if (v.C5 === 'bessUps') { genUnits += n; bessExtra += red.extra; unitsByPhase.push(n); } else { genUnits += red.total; unitsByPhase.push(red.total); }
      parts.push(`building ${b.k + 1}: ${r1(b.crit)} MW → ${n} + ${red.extra}`);
    }
    sentences.push(`${t.name}, per building (one backup technology per building)${coveredByRetired.length ? `; building${coveredByRetired.length === 1 ? '' : 's'} ${coveredByRetired.join(', ')} backed up by retired ${retired.name}` : ''}: ${parts.length ? `${parts.join('; ')} (${v.C6}${v.C5 === 'bessUps' ? ', redundancy by BESS' : ''}) = ${genUnits} units (${r1(genUnits * t.p.unitMW)} MW)` : 'no gensets needed'}.`);
  }
  backup.nUnits = genN;
  backup.units = genUnits;
  backup.mw = genUnits * t.p.unitMW;
  backup.unitsByPhase = v.C5a === 'pooled' ? null : unitsByPhase;
  backup.coveredByRetired = coveredByRetired;
  backup.genCriticalMW = critGen;
  if (v.C5 === 'bessUps') {
    backup.bessMW = bessExtra * t.p.unitMW;
    backup.bessMWh = backup.bessMW * TECH.bessUps.p.durationH;
    sentences.push(`BESS-augmented UPS: ${r1(backup.bessMW)} MW / ${r1(backup.bessMWh)} MWh BESS in place of the ${bessExtra} redundant units.`);
  }
  // Fuel storage (§9.2): liquid fuel only, for the critical load the gensets back up. Gas gensets rely on the network.
  if (t.fuel === 'diesel' || t.fuel === 'hvo') {
    const fs = TECH.fuelStorage.p;
    // Autonomy in hours only: "belly tanks only" was removed as a choice (OPEN-QUESTIONS 52, 2026-10-22).
    const hours = Number(v.C7);
    backup.autonomyH = hours;
    const use = liquidFuelUse(inputs, t.id);
    if (R) backup.liquid = use;
    const m3 = Math.max(0, (critGen * 1000 * hours * use.lPerKWh) / 1000 - fs.bellyTankM3);
    backup.fuelM3 = m3;
    sentences.push(`Fuel storage: ${r1(critGen)} MW × ${hours} h × ${lkwh(use)}${R ? ` (at ${(t.p.eff * 100).toFixed(0)} % efficiency)` : ''} = ${Math.round(m3).toLocaleString('en-GB')} m³ (${Math.round(m3 * use.tPerM3).toLocaleString('en-GB')} t).`);
  } else {
    backup.autonomyH = Infinity;
    sentences.push('Fuel storage: none; gas gensets depend on the gas network during a grid outage.');
  }
}

// Battery (C12).
function sizeBess(job) {
  const { ctx, v, L, itMW, designMW, sentences } = job;
  const bess = { mw: 0, mwh: 0, role: v.C12r === NA ? null : v.C12r };
  let shortfallBess = null;
  if (v.C12 === 'shortfall') {
    shortfallBess = batteryForShortfall(job);
    bess.mw = shortfallBess.mw;
    bess.mwh = shortfallBess.mwh;
    bess.role = 'shortfall';
  } else if (v.C12 === 'trigger') {
    // Economic battery sized to the trigger hours (OPEN-QUESTIONS 33, 2026-10-23; §5.3): power = the flexible share of
    // full IT; energy = that power for the longest trigger event (at most the event length), ÷ √RTE. With the battery
    // size held fixed, the entered MW / MWh are used instead.
    const ts = triggerSet(ctx, L);
    const eta = Math.sqrt(TECH.bess.p.rte);
    const fixedSize = L.flexBatteryFixed === 'size' && L.flexBatteryMW != null && L.flexBatteryMWh != null;
    bess.mw = fixedSize ? L.flexBatteryMW : L.flexMaxPct * itMW;
    bess.mwh = fixedSize ? L.flexBatteryMWh : (bess.mw * ts.longestEventH) / eta;
    sentences.push(fixedSize
      ? `BESS for the trigger hours: size held fixed at ${r1(bess.mw)} MW / ${r1(bess.mwh)} MWh; it serves the flexible share in trigger hours before any curtailment.`
      : `BESS for the trigger hours: ${(L.flexMaxPct * 100).toFixed(0)} % of ${r1(itMW)} MW IT = ${r1(bess.mw)} MW × longest trigger event ${ts.longestEventH} h ÷ √${TECH.bess.p.rte} = ${r1(bess.mwh)} MWh (${ts.events} events, ${ts.eventHours} event hours a year in the profile at the trigger level); it serves the flexible share in trigger hours before any curtailment.`);
  } else if (v.C12 !== 'none') {
    const h = Number(v.C12[0]);
    const pct = Number(v.C12.slice(2)) / 100;
    bess.mw = pct * designMW;
    bess.mwh = bess.mw * h;
    sentences.push(`BESS: ${(pct * 100).toFixed(0)} % of design facility load ${r1(designMW)} MW = ${r1(bess.mw)} MW × ${h} h = ${r1(bess.mwh)} MWh; role ${choiceLabel('C12r', v.C12r).toLowerCase()}; size kept as given.`);
  }
  return { bess, shortfallBess };
}

// Battery sized to the permanent shortfall on the design day (OPEN-QUESTIONS 60, 2026-10-23): for each month from the
// full grid date, the design-day hourly load (installed IT × (hourly PUE + ancillary)) against the grid capacity.
// MW = the largest hourly shortfall; usable energy = the largest daily shortfall; recharge check: the same day's
// headroom below the grid capacity, at up to the battery MW, × round-trip efficiency covers that energy.
function batteryForShortfall({ ctx, L, coolingId, gridByMonth, T, sentences }) {
  const pue = designDayPUE(ctx, coolingId);
  const anc = L.ancillaryFrac;
  const rte = TECH.bess.p.rte;
  let MW = 0, Emax = 0, worstM = -1;
  const days = [];
  for (let m = Math.max(0, T); m < ctx.nMonthsTimeline; m++) {
    let e = 0;
    const s = new Float64Array(24);
    for (let k = 0; k < 24; k++) { s[k] = ctx.itInst[m] * (pue[k] + anc) - gridByMonth[m]; if (s[k] > MW) MW = s[k]; if (s[k] > 0) e += s[k]; }
    if (e > 0) days.push({ m, e, s });
    if (e > Emax) { Emax = e; worstM = m; }
  }
  let rechargeOK = true, failM = -1;
  for (const d of days) {
    let head = 0;
    for (let k = 0; k < 24; k++) if (d.s[k] < 0) head += Math.min(MW, -d.s[k]);
    if (head * rte + 1e-9 < d.e) { rechargeOK = false; if (failM < 0) failM = d.m; }
  }
  const mwh = Emax / Math.sqrt(rte);
  sentences.push(`BESS for the permanent shortfall (design day, from month ${T}): largest hourly shortfall ${r1(MW)} MW; largest daily shortfall ${r1(Emax)} MWh${worstM >= 0 ? ` (month ${worstM})` : ''} → ${r1(MW)} MW / ${r1(mwh)} MWh (÷ √${rte} discharge efficiency); recharge from the same day's grid headroom: ${rechargeOK ? 'enough in every month, so it counts as firm supply against the design load' : `not enough from month ${failM}, so it does not count as firm supply`}.`);
  return { mw: MW, mwh, usableMWh: Emax, rechargeOK, worstMonth: worstM, failMonth: failM, availMonth: techAvailMonth(ctx, TECH.bess) };
}

// The units of an order that must be there for buildings 1 to k: those counted per building, else by share of the IT.
function unitsByBuilding(ctx, units, perPhase = null) {
  let cum = 0;
  if (perPhase && perPhase.length) return perPhase.map((u) => (cum += u));
  const tot = ctx.phases.reduce((a, p) => a + p.it, 0);
  if (!(tot > 0)) return [units];
  return ctx.phases.map((p) => { cum += p.it; return Math.min(units, Math.ceil((units * cum) / tot - 1e-9)); });
}
// The months beyond the class delivery time until the first `units` of a plant are there.
const orderMonths = (ctx, p, units) => deliveryExtraM(ctx.inputs, p.tech, units * (p.orderScale || 1));
// The delivery of an order, building by building: [{ month, units }], or null when it all comes together. base: the
// month the units within the class delivery time are ready.
function deliverySteps(ctx, p, base, notBefore = 0) {
  const steps = [];
  let have = 0;
  for (const u of unitsByBuilding(ctx, p.units)) {
    if (u <= have) continue;
    const month = Math.max(notBefore, base + orderMonths(ctx, p, u)), last = steps[steps.length - 1];
    if (last && last.month === month) last.units += u - have; else steps.push({ month, units: u - have });
    have = u;
  }
  return steps.length > 1 ? steps : null;
}

// The permits a firm or bridging plant needs and the month it can first supply.
function setProgramme({ ctx, req, R, sentences }, p, permits, cFacts) {
  const t = TECH[p.tech];
  p.permitRegimes = permitRegimes(p, permits);
  p.permitM = p.permitRegimes.length ? req.permitAllowanceM : 0;
  // Realism rebuild (OPEN-QUESTIONS 249): the consent step by size and country (programme.js).
  const cs = R ? consentFor(ctx, p, p.permitRegimes, cFacts) : null;
  if (cs) {
    p.consent = cs; p.permitM = cs.months;
    for (const st of cs.steps) if ((st.id === 'EIA' || st.id === 'DCO') && !p.permitRegimes.includes(st.id)) p.permitRegimes.push(st.id);
  }
  // A large hired fleet takes longer to deliver (work package 50, decision 17).
  const more = R ? hireExtraMonths(req, p.tech, p.mw) : 0;
  if (more) p.hireExtraM = more;
  // Plant the campus buys: the delivery grows with the number of units (OPEN-QUESTIONS 410). The plant can first supply
  // when the first building's units are there; each later building waits for its own (deliverySteps).
  const own = R && p.units > 0 && t.p.unitsPerMonth !== undefined && !t.existingPlant;
  p.orderM = own ? orderMonths(ctx, p, unitsByBuilding(ctx, p.units)[0]) : 0;
  p.availMonth = techAvailMonth(ctx, t, p.permitM + more + p.orderM);
  // Large plant of the campus's own waits for its step-up transformers (OPEN-QUESTIONS 415); hired sets bring theirs.
  const hvM = R && !t.rental && !t.existingPlant && !t.offsite && p.mw >= (req.transformerPlantMW ?? Infinity) ? transformerMonth(ctx.inputs) : 0;
  if (own) {
    p.orderBaseM = p.availMonth - p.orderM;
    const arrive = deliverySteps(ctx, p, p.orderBaseM, hvM);
    if (arrive) p.arrive = arrive;
    if (arrive && p.role === 'prime') p.steps = arrive.map((s) => ({ ...s })); // a top-up is set out again by buyPrimeInSteps
  }
  if (hvM > p.availMonth) { p.transformerM = hvM; p.availMonth = hvM; sentences.push(`${t.name}: ready to run earlier, but its step-up transformers are in service only in month ${hvM}.`); }
  const steps = t.existingPlant
    ? `${t.plantKey === 'manual' ? 'the date entered for the existing plant' : 'an existing plant, available now'} (${t.p.planM}`
    : t.ownConsent
    ? `${t.p.planM} planning and consent + ${t.p.procM} procurement + ${t.p.buildM} construction`
    : cs && cs.months ? `${cs.months} of consent (${cs.steps.map((x) => x.text).join('; ')}) + ${t.p.procM} procurement + ${t.p.buildM} construction`
    : `${p.permitM ? `${p.permitM} permitting allowance (${p.permitRegimes.join(', ')}) + ` : 'ordered from day one: '}${t.p.procM} procurement + ${t.p.buildM} construction`;
  const early = t.p.earliestYear && p.availMonth > programmeMonths(t, p.permitM + more + (p.orderM || 0)) ? `, not before ${t.p.earliestYear}` : '';
  sentences.push(`${t.name} (${p.role === 'prime' ? (p.sizing === 'shortfall' ? 'firm top-up' : 'firm prime') : 'bridging'}) available from month ${p.availMonth}: ${steps}${more ? ` + ${more} more for a fleet of ${r1(p.mw)} MW` : ''}${p.orderM ? ` ${p.orderM < 0 ? '−' : '+'} ${Math.abs(p.orderM)} for the size of the order` : ''} months${t.existingPlant ? ')' : ''}${early}${p.fuelMonth === Infinity ? '; fuel not available at current inputs, so it does not run' : p.fuelMonth > p.availMonth ? ` (fuel from month ${p.fuelMonth})` : ''}.`);
  if (p.arrive) sentences.push(`${t.name}: ${p.units} units; they arrive in step with the buildings, the last in month ${p.arrive[p.arrive.length - 1].month} (${p.arrive.map((s) => `${s.units} in month ${s.month}`).join(', ')}).`);
}

// The hired sets of a staged bridge (work package 50, decision 23; known issue 43; study finding B-08): hire first, up to
// the hire limit (requirements.rentalUnlikelyMW, spare sets included), until the campus's own engines are ready; the
// buildings the hire cannot carry wait for the engines. The engines are sized as any bridging plant. The hire follows the
// buildings, a lead before each needs it. null when the engines cannot be ready before the grid, or nothing is short
// before them: the option is then the engines alone, and says so in its name.
function sizeStagedHire({ ctx, v, inputs, req, designByMonth, gridByMonth, T, sentences }, prime, bridge, facts) {
  const alone = v.C2 === 'rentedCap'; // hire until the grid, with no engines after it
  if (!alone && (!STAGED_C2.has(v.C2) || !bridge || !(bridge.units > 0))) return null;
  const t = TECH.rented, unit = t.p.unitMW, bs = req.blockSize;
  // The hire stays until the last of the engines is there.
  const ready = alone ? Math.min(T, ctx.nMonthsTimeline) : Math.max(Math.min(T, arriveMonth(bridge, bridge.units)), bridge.availMonth, bridge.fuelMonth);
  if (!alone && !(Math.max(bridge.availMonth, bridge.fuelMonth) < T)) return null;
  const setsFor = (mw) => hiredSets(req, mw);
  const gap = (m) => Math.max(0, designByMonth[m] - gridByMonth[m] - (prime && prime.fuelMonth !== Infinity && m >= prime.availMonth && m >= prime.fuelMonth ? primeMWAt(prime, m) : 0)
    - (!alone && bridge.arrive && m >= bridge.availMonth && m >= bridge.fuelMonth ? bridgeMWAt(v, m, T, bridge) : 0));
  // Its environmental permit: the engines' own, or, alone, from the heat the hired sets burn.
  const regimes = alone ? (facts.runningMWth >= req.iedMWth ? ['IED'] : []) : bridge.permitRegimes.filter((x) => x !== 'EIA' && x !== 'DCO');
  const fuelM = fuelAvailMonth(ctx, t.fuel);
  const lead = inputs.settings.rentalLeadMonths ?? 1;
  let out = null, from = 0;
  // The fleet, then its delivery month (a larger fleet takes longer), then the fleet for the months it can serve.
  for (let pass = 0; pass < 3; pass++) {
    let S = 0;
    for (let m = from; m < ready; m++) S = Math.max(S, gap(m));
    if (!(S > 1e-6)) return null;
    const x = setsFor(S), mw = x.units * unit;
    const cs = consentFor(ctx, { tech: t.id }, regimes, facts);
    const more = hireExtraMonths(req, t.id, mw), consentM = cs ? cs.months : 0;
    const first = Math.max(techAvailMonth(ctx, t, consentM + more), fuelM);
    out = { role: 'hire', tech: t.id, unitMW: unit, units: x.units, nUnits: x.n, mw, firmMW: x.n * unit, shortfallMW: S, capped: !!x.capped, readyMonth: first, fuelMonth: fuelM, endMonth: ready, payTo: Math.min(T, ready + lead), consent: cs, ...(more ? { hireExtraM: more } : {}) };
    if (first >= ready) return null;
    if (first <= from) break;
    from = first;
  }
  // In step with the buildings: each step covers the largest gap until the next building starts.
  const steps = [];
  const ph = ctx.phases;
  for (let k = 0; k < ph.length; k++) {
    const a = Math.max(ph[k].m, out.readyMonth), b = Math.min(ready, k + 1 < ph.length ? ph[k + 1].m : ready);
    let S = 0;
    for (let m = a; m < b; m++) S = Math.max(S, gap(m));
    if (!(S > 1e-6)) continue;
    const x = setsFor(S), last = steps[steps.length - 1];
    if (last && x.units <= last.units) continue;
    const month = Math.max(out.readyMonth, ph[k].m - lead);
    if (last && last.month === month) Object.assign(last, { units: x.units, n: x.n }); else steps.push({ month, units: x.units, n: x.n });
  }
  if (!steps.length) return null;
  const top = steps[steps.length - 1];
  Object.assign(out, { steps, availMonth: steps[0].month, units: top.units, nUnits: top.n, mw: top.units * unit, firmMW: top.n * unit });
  sentences.push(`${t.name}, before the ${alone ? 'grid arrives' : 'engines are ready'}: ${out.units} × ${unit} MW = ${r1(out.mw)} MW with N+1 per block of ${bs}${out.capped ? `, held at the hire limit of ${r1(req.rentalUnlikelyMW)} MW: the buildings it cannot carry wait for the ${alone ? 'grid' : 'engines'}` : ''}; on site from month ${out.availMonth} (it could be from month ${out.readyMonth}), hired in step with the buildings (${steps.map((s) => `${s.units} sets from month ${s.month}`).join(', ')}), until ${alone ? `the grid's full connection in month ${ready}` : `the ${lowerFirst(TECH[bridge.tech].name)} are ready in month ${ready}, with ${out.payTo - ready} month${out.payTo - ready === 1 ? '' : 's'} of overlap paid`}.`);
  return out;
}
// The first month before the grid's full connection in which the design load is above the grid's supply; null when none is.
function firstGap(designByMonth, gridByMonth, T) {
  for (let m = 0; m < T && m < designByMonth.length; m++) if (designByMonth[m] - gridByMonth[m] > 1e-6) return m;
  return null;
}
const lowerFirst = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const STAGED_C2 = new Set(['stagedHs', 'stagedMs']);
// The hired sets for `mw`, with N+1 per block, held at the hire limit (then N is what is left without the spares).
function hiredSets(req, mw) {
  const unit = TECH.rented.p.unitMW, bs = req.blockSize, max = Math.floor(req.rentalUnlikelyMW / unit + 1e-9);
  const n = Math.ceil(mw / unit - 1e-9), all = n + Math.ceil(n / bs);
  return all <= max ? { units: all, n } : { units: max, n: Math.floor((max * bs) / (bs + 1) + 1e-9), capped: true };
}
// A staged bridge is one project: an authority would not let it be split, so its hired sets and its own engines wait for
// the consent of the larger of the two (they do not run side by side). The hire is taken at the largest gap before the grid.
function stagedFacts({ v, req, designByMonth, gridByMonth, T }, bridge, facts) {
  if (v.C2 !== 'rentedCap' && (!STAGED_C2.has(v.C2) || !bridge || !(bridge.units > 0))) return facts;
  let S = 0;
  for (let m = 0; m < T && m < designByMonth.length; m++) S = Math.max(S, designByMonth[m] - gridByMonth[m]);
  if (!(S > 1e-6)) return facts;
  const mw = hiredSets(req, S).units * TECH.rented.p.unitMW;
  return { ...facts, runningMWth: Math.max(facts.runningMWth, mw / TECH.rented.p.eff), generatingMWe: Math.max(facts.generatingMWe, mw) };
}

// Existing plant stops at its closure (work package 19, OPEN-QUESTIONS 121); every reader of the plant's months
// (firm supply, dispatch, time-to-power, the ledger) reads endMonth.
function setPlantEnd({ ctx, sentences }, p) {
  const t = TECH[p.tech];
  p.endMonth = plantEndMonth(ctx, t);
  if (t.existingPlant && p.endMonth < Infinity) {
    const own = ctx.takeover && ctx.takeover.plant.id === t.plantKey;
    sentences.push(`${t.name} stops in month ${p.endMonth}${own ? `, when the campus takes over its grid connection (the plant runs on until then)` : t.bought ? ': its closure plus the life the refurbishment adds' : ': its closure'}${p.endMonth <= p.availMonth ? '; it never supplies the campus' : ''}.`);
  }
}

// A replacement backup (OPEN-QUESTIONS 129, C22 = New standby gensets): when the bought existing plant kept as the
// backup stops within the period, HVO standby gensets sized by the backup rule (critical load, required topology)
// take over from that month, with their fuel store.
function sizeReplacementBackup({ v, inputs, req, criticalMW, sentences }, bridge) {
  if (!(v.C22 === 'replace' && v.C5 === 'retained' && bridge && TECH[bridge.tech].bought && bridge.endMonth < inputs.economics.periodYears * 12)) return null;
  const t = TECH.backupHvo;
  const n = Math.ceil(criticalMW / t.p.unitMW - 1e-9);
  const red = unitsWithRedundancy(n, req.topology, req.blockSize, req.catcherN);
  const fs = TECH.fuelStorage.p;
  const fuelM3 = Math.max(0, (criticalMW * 1000 * req.autonomyH * liquidFuelUse(inputs, t.id).lPerKWh) / 1000 - fs.bellyTankM3);
  const mw = red.total * t.p.unitMW;
  sentences.push(`Backup after ${TECH[bridge.tech].name} stops (month ${bridge.endMonth}): ${r1(criticalMW)} MW critical load ÷ ${t.p.unitMW} MW = ${n} units; ${req.topology} adds ${red.extra}; ${red.total} ${t.name} (${r1(mw)} MW) from then, with ${Math.round(fuelM3).toLocaleString('en-GB')} m³ of fuel storage (OPEN-QUESTIONS 129).`);
  return { tech: t.id, units: red.total, nUnits: n, unitMW: t.p.unitMW, mw, fromMonth: bridge.endMonth, fuelM3, autonomyH: req.autonomyH };
}

// Rented plant is hired when it is needed, not when it could first arrive (known issue 15, work package 11,
// 2026-10-24): on site settings.rentalLeadMonths before the first month of shortfall (islanded: of load). Every reader
// of availMonth (dispatch, time-to-power, the rental in the ledger) then starts there.
// Leased existing plant follows the same rule (work package 12, OPEN-QUESTIONS 81), and a bought existing plant is
// bought by it, a lead before it is first needed (H1 check of package 19).
const startsWhenNeeded = (t) => t.lease || t.existingPlant;
function startWhenNeeded({ inputs, sentences }, p, need) {
  if (need == null) return;
  const lead = inputs.settings.rentalLeadMonths ?? 1;
  const leadTxt = `${lead} month${lead === 1 ? '' : 's'}`;
  const start = Math.max(p.availMonth, need - lead);
  if (start <= p.availMonth) return;
  const t = TECH[p.tech];
  sentences.push(t.rental
    ? `Rented generation could be on site from month ${p.availMonth}; it is hired from month ${start}, ${leadTxt} before it is first needed (month ${need}).`
    : `${t.name} could be available from month ${p.availMonth}; the ${t.bought ? 'purchase' : 'lease'} starts in month ${start}, ${leadTxt} before it is first needed (month ${need}).`);
  p.earliestMonth = p.availMonth;
  p.availMonth = start;
}

// When firm plant (C4) is first needed: the first month the design load exceeds the grid and any bridging plant still
// on site (baseload: no later than the first load, loadM).
function firmNeedMonth({ ctx, v, designByMonth, gridByMonth, T }, prime, bridge, loadM) {
  let need = null;
  for (let m = 0; m < ctx.nMonthsTimeline; m++) {
    const g = v.C1 === 'islanded' ? 0 : gridByMonth[m];
    const b = bridge && m >= bridge.availMonth && (v.C1 === 'islanded' || m < T || v.C3 !== 'remove') ? Math.min(bridge.mw, arrivedMW(bridge, m)) : 0;
    if (designByMonth[m] > g + b + 1e-9) { need = m; break; }
  }
  if (prime.sizing === 'average' && loadM != null) need = need == null ? loadM : Math.min(need, loadM);
  return need;
}

// Realism rebuild (OPEN-QUESTIONS 248): the month the standby plant of the first building is ready; no building
// starts before it. Gensets: their programme (with BESS-augmented UPS, the battery's too). Retained bridging plant:
// when that plant can first be on site. No backup: no wait (the option fails the resilience check instead).
function standbyReadyMonth({ ctx, v }, bridge, bridgeBess, backup) {
  const bridgeMonth = () => bridge.earliestMonth ?? bridge.availMonth;
  if (backup.tech) {
    if (backup.units > 0 || backup.bessMW > 0) return Math.max(backup.availMonth || 0, backup.bessMW > 0 ? techAvailMonth(ctx, TECH.bess) : 0);
    // Gensets chosen but none needed (retired bridging plant covers the critical load): the wait is for that plant.
    return bridge && bridge.units > 0 ? bridgeMonth() : 0;
  }
  if (v.C5 !== 'retained') return 0;
  if (v.C2 === 'bessSolar') return bridgeBess.availMonth;
  return bridge ? bridgeMonth() : 0;
}

// The same, building by building, when a large order arrives over some months; null when one date holds for all.
function standbyByBuildingOf({ ctx, v }, bridge, backup, ready) {
  let on = null;
  if (backup.tech && backup.units > 0) on = backup.readyByBuilding || null;
  else if (bridge && bridge.arrive && (backup.tech || v.C5 === 'retained')) {
    const need = bridge.retainedPhasing ? bridge.retainedPhasing.cumUnitsByPhase : unitsByBuilding(ctx, bridge.units);
    on = need.map((u) => arriveMonth(bridge, u));
  }
  return on && on.some((m) => m > ready) ? on.map((m) => Math.max(ready, m)) : null;
}

// Realism rebuild (OPEN-QUESTIONS 248): an owned top-up plant is bought in step with the need: the units the
// shortfall needs, a ramp ahead of the load, never before the plant can be ready. Before, the whole plant was bought
// at its earliest date, years before the load, while a leased plant started a month before it was needed.
function buyPrimeInSteps({ ctx, v, req, designByMonth, gridByMonth, T, sentences }, prime) {
  // One step per building: when a building starts, the units in place cover the largest shortfall up to the start
  // of the next building (the last building: to the end of the timeline). With bridging plant, from the full grid
  // date (the bridge covers before); otherwise from the start, so the plant carries what it can as soon as it is ready.
  const from = v.C1 === 'bridge' ? Math.max(0, T) : 0;
  const last = ctx.nMonthsTimeline - 1;
  const needAt = (m) => Math.max(0, designByMonth[m] - (v.C1 === 'islanded' ? 0 : gridByMonth[m]));
  const steps = [];
  // The month the first n units of the order can be there (OPEN-QUESTIONS 410).
  const there = (n) => (prime.orderBaseM == null ? prime.availMonth : Math.max(prime.availMonth, prime.orderBaseM + orderMonths(ctx, prime, n)));
  delete prime.steps; delete prime.arrive; // the delivery by share of the IT: set out by the need here
  const add = (month, units, building) => {
    const lastStep = steps[steps.length - 1];
    if (lastStep && lastStep.month === month) lastStep.units += units; else steps.push({ month, units, building });
  };
  let have = 0, run = 0, m0 = from;
  const ph = ctx.phases;
  for (let k = 0; k < ph.length && have < prime.units; k++) {
    const end = k + 1 < ph.length ? Math.min(last, ph[k + 1].m - 1) : last;
    for (let m = m0; m <= end; m++) run = Math.max(run, needAt(m));
    m0 = Math.max(m0, end + 1);
    const n = run > 1e-9 ? Math.ceil(run / prime.unitMW - 1e-9) : 0;
    const want = Math.min(prime.units, n > 0 ? n + Math.ceil(n / req.blockSize) : 0);
    if (want > have) {
      add(Math.max(ph[k].m, from, there(want)), want - have, k + 1);
      have = want;
    }
  }
  if (have < prime.units) add(Math.max(ph.length ? ph[ph.length - 1].m : 0, from, there(prime.units)), prime.units - have, ph.length);
  if (steps.length > 1 || (steps.length === 1 && steps[0].month > prime.availMonth)) {
    prime.steps = steps;
    sentences.push(`${TECH[prime.tech].name} bought in step with the need: ${steps.map((x) => `${x.units} unit${x.units === 1 ? '' : 's'} in month ${x.month}`).join(', ')}.`);
  }
}

// Rented bridging plant is hired in step with the buildings (work package 50, decision 7; findings A-12, B-06): when a
// building starts, a lead before it, the sets on site cover the full design load of the buildings started so far, less
// what the grid gives then, with the same spare units as the whole fleet. Never more than the fleet sized for the largest
// gap. Before, the whole fleet was hired for the first building.
function hireInSteps({ ctx, inputs, req, itMW, designMW, gridByMonth, T, sentences }, bridge) {
  const lead = inputs.settings.rentalLeadMonths ?? 1;
  const totIT = ctx.phases.reduce((a, p) => a + p.it, 0) || itMW;
  const steps = [];
  let have = 0, cum = 0;
  for (const p of ctx.phases) {
    cum += p.it;
    if (p.m >= T || have >= bridge.units) break;
    const need = Math.max(0, (designMW * cum) / totIT - (gridByMonth[p.m] || 0));
    const n = Math.ceil(need / bridge.unitMW - 1e-9);
    const want = Math.min(bridge.units, n > 0 ? n + Math.ceil(n / req.blockSize) : 0);
    if (want <= have) continue;
    const month = Math.max(bridge.availMonth, p.m - lead), last = steps[steps.length - 1];
    if (last && last.month === month) last.units += want - have; else steps.push({ month, units: want - have });
    have = want;
  }
  if (!steps.length || (steps.length === 1 && steps[0].month <= bridge.availMonth && have >= bridge.units)) return; // all at once
  // Fewer sets than the fleet at the end: the fleet was sized on a month these steps do not see; the rest comes first.
  if (have < bridge.units) steps[0].units += bridge.units - have;
  bridge.hireSteps = steps;
  sentences.push(`${TECH[bridge.tech].name} hired in step with the buildings: ${steps.map((x) => `${x.units} set${x.units === 1 ? '' : 's'} in month ${x.month}`).join(', ')}.`);
}

function siteAreas(ctx) {
  // Site model (§10.1): boundary polygon or area rectangle, per-edge setbacks and hard exclusions.
  if (ctx.site) return ctx.site.areas;
  const site = ctx.inputs.site;
  const grossM2 = site.areaHa * 10000;
  const a = Math.sqrt(grossM2 * site.aspect);
  const b = grossM2 / a;
  const innerM2 = Math.max(0, a - 2 * site.setbackM) * Math.max(0, b - 2 * site.setbackM);
  return { grossM2, netM2: innerM2 * (1 - site.roadsFraction) };
}

// The land each part of the option takes, and the land the bridging plant holds only until the grid arrives.
function landParts(v, { footprint, band, fullMW, backup, storage, prime, bridge, rejectedMW, windTurbines, solarGroundMWp, hire }) {
  const sp = TECH.substation.p;
  let subM2;
  if (fullMW <= 0) subM2 = 0;
  else if (band === 'mv') subM2 = sp.m2Per20MVA_mv * (fullMW / SPATIAL.substation.p.mvPowerFactor / 20);
  else if (band === 'hv') subM2 = (v.C17 === 'GIS' ? sp.haGIS_hv : sp.haAIS_hv) * 10000;
  else subM2 = (v.C17 === 'GIS' ? sp.haGIS_ehv : sp.haAIS_ehv) * 10000;
  const gensetFactor = v.C18 === 'double' ? SPATIAL.genset.p.doubleDeckFootprintFactor : v.C18 === 'inBuilding' ? 0 : 1;
  // Known issue 76 (realism review, root cause 7): a bridge that leaves when the grid arrives holds its land only for
  // those months, so it is counted on its own (area.temporaryM2), not against the permanent site. With C3 = Keep
  // shortfall share the kept units stay; with Retain as backup, as prime or for grid services, and islanded, all stay.
  const bridgeKeptMW = !bridge ? 0 : v.C1 !== 'bridge' ? bridge.mw : v.C3 === 'remove' ? 0 : v.C3 === 'split' ? Math.min(bridge.mw, bridge.primeMW || 0) : bridge.mw;
  const bridgeM2 = bridge ? bridgeKeptMW * TECH[bridge.tech].p.m2PerMW : 0;
  const bridgeAllM2 = bridge ? bridge.mw * TECH[bridge.tech].p.m2PerMW : 0;
  const hrGroundShare = v.C9 === 'ground' ? 1 : v.C9 === 'split' ? 0.5 : 0;
  return {
    temporaryM2: bridgeAllM2 - bridgeM2 + (hire ? hire.mw * TECH[hire.tech].p.m2PerMW : 0),
    parts: {
      building: footprint,
      substation: subM2,
      backup: backup.tech ? backup.units * TECH[backup.tech].p.m2PerUnit * gensetFactor : 0,
      fuel: backup.fuelM3 * TECH.fuelStorage.p.m2PerM3,
      bess: (storage.mwh + backup.bessMWh) * TECH.bess.p.m2PerMWh,
      prime: prime && TECH[prime.tech].p.m2PerMW ? prime.mw * TECH[prime.tech].p.m2PerMW : 0, // includes the hydrogen store
      bridge: bridgeM2,
      heatRejection: rejectedMW * TECH.heatRejection.p.m2PerMW * hrGroundShare,
      wind: v.C11 === 'fit' ? windTurbines * 1000 : 0, // 0.1 ha pad each
      groundSolar: solarGroundMWp * TECH.solarGround.p.haPerMWp * 10000,
    },
  };
}

// Wind (C11): the turbines the land takes, or sharePct of them (the sizing search).
function sizeWind({ v, inputs, sentences }, netM2, sharePct) {
  const wt = TECH.wind.p;
  if (v.C11 !== 'fit' && v.C11 !== 'offsite') return { windMW: 0, windTurbines: 0 };
  const offsiteHa = inputs.site.offsiteLandHa || 0;
  const all = v.C11 === 'fit' ? Math.floor(netM2 / 10000 / wt.haPerTurbine) : Math.floor(offsiteHa / wt.haPerTurbine);
  const windTurbines = sharePct < 100 && all > 0 ? Math.max(1, Math.round((all * sharePct) / 100)) : all;
  const windMW = windTurbines * wt.turbineMW;
  const shareText = sharePct < 100 && all > 0 ? `; the sizing search takes ${sharePct} % of the ${all} that fit = ${windTurbines}` : '';
  const result = `${all} turbine${all === 1 ? '' : 's'}${shareText} × ${wt.turbineMW} MW = ${r1(windMW)} MW.`;
  sentences.push(v.C11 === 'fit'
    ? `Wind (on site): ${(netM2 / 10000).toFixed(1)} ha net ÷ ${wt.haPerTurbine} ha per turbine (spacing; topple and noise buffers not checked without a layout) = ${result}`
    : `Wind (off-site land ${offsiteHa} ha): ${result}`);
  return { windMW, windTurbines };
}

// Solar (C10). Roof plant (§5.3): the roof-plant fraction of the roof, or the heat-rejection footprint on the
// roof (§6.3, 60 m² per MW rejected) where that is larger; the roof share is 1 (C9 roof) or 0.5 (split). The
// same rule sizes the roof-plant block (blocks.js), so the sizing and the plan agree.
function sizeSolar({ v, inputs, sentences }, footprint, rejectedMW, sharePct) {
  const site = inputs.site;
  const roofShare = v.C9 === 'roof' ? 1 : v.C9 === 'split' ? 0.5 : 0;
  const roofPlantByFraction = TECH.heatRejection.p.roofPlantFraction * roofShare * footprint;
  const roofPlantByFootprint = rejectedMW * roofShare * TECH.heatRejection.p.m2PerMW;
  const roofPlantM2 = roofShare > 0 ? Math.max(roofPlantByFraction, roofPlantByFootprint) : 0;
  const roofFree = roofPlantByFootprint > roofPlantByFraction ? Math.max(0, footprint - roofPlantByFootprint) : footprint * (1 - TECH.heatRejection.p.roofPlantFraction * roofShare);
  const sr = TECH.solarRoof.p;
  const roofRuleM2 = roofFree * sr.usableFraction;
  // Solar (C10, OPEN-QUESTIONS 52–54, 2026-10-22): None / Roof / Roof + ground. Roof PV is sized from the roof
  // area for PV (blank = the rule: usable fraction of the free roof after roof plant); ground PV from the ground
  // area for PV (default 0, so "Roof + ground" is generated only when an area is entered).
  const pvRoofM2 = site.pvRoofM2 == null ? null : Math.max(0, site.pvRoofM2);
  const roofPvM2 = pvRoofM2 == null ? roofRuleM2 : pvRoofM2;
  const pvGroundHa = Math.max(0, site.pvGroundHa || 0);
  let solarRoofMWp = 0;
  let solarGroundMWp = 0;
  let roofPvOverFreeM2 = 0;
  if (v.C10 === 'roof' || v.C10 === 'roofGround') {
    solarRoofMWp = roofPvM2 / sr.m2PerKWp / 1000;
    if (pvRoofM2 == null) {
      const plantText = roofShare > 0 ? ` less roof plant (${v.C9}: ${roofPlantByFootprint > roofPlantByFraction ? `heat-rejection footprint ${Math.round(roofPlantByFootprint).toLocaleString('en-GB')} m², larger than ${(TECH.heatRejection.p.roofPlantFraction * roofShare * 100).toFixed(0)} % of the roof` : `${(TECH.heatRejection.p.roofPlantFraction * roofShare * 100).toFixed(0)} % of the roof, ${Math.round(roofPlantM2).toLocaleString('en-GB')} m²`})` : '';
      sentences.push(`Rooftop PV: roof ${Math.round(footprint).toLocaleString('en-GB')} m²${plantText} = ${Math.round(roofFree).toLocaleString('en-GB')} m² free × ${sr.usableFraction * 100} % usable ÷ ${sr.m2PerKWp} m²/kWp = ${solarRoofMWp.toFixed(2)} MWp (roof area for PV not entered: default rule).`);
    } else {
      roofPvOverFreeM2 = Math.max(0, pvRoofM2 - roofFree);
      sentences.push(`Rooftop PV: roof area for PV ${Math.round(pvRoofM2).toLocaleString('en-GB')} m² (entered) ÷ ${sr.m2PerKWp} m²/kWp = ${solarRoofMWp.toFixed(2)} MWp${roofPvOverFreeM2 > 0 ? `; the entered area is ${Math.round(roofPvOverFreeM2).toLocaleString('en-GB')} m² more than the free roof of ${Math.round(roofFree).toLocaleString('en-GB')} m² after roof plant (flagged, not reduced)` : ''}.`);
    }
  }
  if (v.C10 === 'roofGround') {
    solarGroundMWp = pvGroundHa / TECH.solarGround.p.haPerMWp;
    sentences.push(`Ground PV: ground area for PV ${pvGroundHa} ha (entered) ÷ ${TECH.solarGround.p.haPerMWp} ha/MWp = ${solarGroundMWp.toFixed(2)} MWp.`);
  }
  // The sizing search's solar share (work package 44): the roof first, then the ground. "Roof only" takes the share of
  // the roof PV; "Roof + ground" keeps the whole roof and takes the share of the ground PV.
  if (sharePct < 100 && v.C10 === 'roof') {
    const all = solarRoofMWp;
    solarRoofMWp = (all * sharePct) / 100;
    sentences.push(`Solar size found by the sizing search: ${sharePct} % of the ${all.toFixed(2)} MWp the roof takes = ${solarRoofMWp.toFixed(2)} MWp.`);
  } else if (sharePct < 100 && v.C10 === 'roofGround' && solarGroundMWp > 0) {
    const all = solarGroundMWp;
    solarGroundMWp = (all * sharePct) / 100;
    sentences.push(`Solar size found by the sizing search: the whole roof, and ${sharePct} % of the ${all.toFixed(2)} MWp the ground area takes = ${solarGroundMWp.toFixed(2)} MWp on the ground.`);
  }
  return { solarRoofMWp, solarGroundMWp, roofPvOverFreeM2 };
}

// Nearby renewable plant (C23, work package 33): its MW, profile, route and the months it supplies.
function nearbyRenewablePlant({ ctx, v, sentences }) {
  const rv = parseRenewValue(v.C23);
  const c = rv ? renewPlants(ctx.inputs).find((x) => x.id === rv.id) : null;
  if (!c) return null;
  const endM = rv.mode === 'contract' ? Math.min(ctx.nMonths, Math.round(c.contract.years * 12)) : ctx.nMonths;
  sentences.push(`Nearby renewable plant: ${renewLabel(c, rv.mode)}, ${c.km.toFixed(1)} km away; output on the country's ${c.profile === 'flat' ? `flat profile at ${Math.round(c.cf * 100)} % of capacity` : `${c.profile} profile`} scaled to ${Math.round(c.mw)} MW.`);
  return { id: c.id, name: c.name, mode: rv.mode, mw: c.mw, profile: c.profile, cf: c.cf, route: c.route, availM: 0, endM, cand: c };
}

// The periods with a shortfall at design load, with the grid sentences: offered capacity, shortfall per period (§9.2).
function gridShortfalls({ ctx, v, inputs, designByMonth, gridByMonth, sentences }, firmByMonth, fullMW, band) {
  const periods = [];
  let curP = null;
  for (let m = 0; m < ctx.nMonthsTimeline; m++) {
    const g = v.C1 === 'islanded' ? 0 : gridByMonth[m];
    const sf = Math.max(0, designByMonth[m] - firmByMonth[m] - g);
    const k = `${g}|${sf > 1e-6 ? 1 : 0}`;
    if (!curP || curP.k !== k) {
      curP = { k, from: m, to: m, gridMW: gridByMonth[m], maxShort: sf, maxDemand: designByMonth[m], firm: firmByMonth[m] };
      periods.push(curP);
    } else {
      curP.to = m;
      if (sf > curP.maxShort) { curP.maxShort = sf; curP.maxDemand = designByMonth[m]; curP.firm = firmByMonth[m]; }
    }
  }
  const shortfalls = periods.filter((p) => p.maxShort > 1e-6);
  sentences.push(`Grid connection: offered import capacity per period (${[...new Set(periods.map((p) => p.gridMW))].map((x) => `${r1(x)} MW`).join(' → ')}), the same for every option and never resized${v.C1 === 'islanded' ? '; used as backup only and not dispatched in normal hours' : ''}. Connection capex on ${r1(fullMW)} MW at full connection (${band.toUpperCase()} band, ${v.C17}).`);
  for (const p of shortfalls) {
    sentences.push(`Grid shortfall at design load, months ${p.from}–${p.to}: design load ${r1(p.maxDemand)} MW less ${r1(p.firm)} MW firm on site less ${r1(v.C1 === 'islanded' ? 0 : p.gridMW)} MW grid leaves up to ${r1(p.maxShort)} MW; dispatched as unmet load under "${inputs.settings.gridHandling === 'unmet' ? 'Show unmet load' : 'Show exceedance'}".`);
  }
  return shortfalls;
}

// The grid cable and gas pipe lengths, straight lines to the buildable envelope (site model). Shown only; not costed since
// 2026-12-15 (the owner, OPEN-QUESTIONS 314: energy only).
function connectionRoutes({ ctx, sentences }, fullMW, burnsGas) {
  const routes = ctx.site && ctx.site.routes ? ctx.site.routes : null;
  // Grid cable route from the POC: the same for every option.
  const poc = ctx.site ? ctx.site.points.poc : null;
  const cableKm = fullMW > 0 && routes && routes.pocM != null ? routes.pocM / 1000 : 0;
  if (fullMW > 0) {
    sentences.push(routes && routes.pocM != null
      ? `Grid cable route: ${Math.round(routes.pocM).toLocaleString('en-GB')} m from the POC${poc && poc.isDefault ? ' (default: the access point, standing in for the road side; replace with the real POC)' : ''} to the buildable envelope, straight line. Not costed: the costs cover the energy supply only.`
      : 'Grid cable route: no buildable area to reach.');
  }
  // Gas pipe from the gas main, for options that burn gas on site. Existing plant stands outside the campus with its own
  // gas supply (work package 12).
  let gasConnection = null;
  if (burnsGas) {
    const gm = routes ? routes.gasMainM : null;
    if (gm == null) sentences.push('Gas connection: no gas main location given (default: gas off-site, location unknown).');
    else {
      gasConnection = { km: gm / 1000 };
      sentences.push(`Gas connection: ${Math.round(gm).toLocaleString('en-GB')} m from the gas main to the buildable envelope, straight line. Not costed: the costs cover the energy supply only.`);
    }
  }
  return { cableKm, gasConnection };
}

// The plant records dispatch runs.
function dispatchPlants({ ctx, v, req, designByMonth, T, sentences }, prime, bridge, backup, hire) {
  const plants = [];
  if (prime) plants.push(makePlant(ctx, prime, v, 'prime', T));
  if (bridge) plants.push(makePlant(ctx, bridge, v, 'bridge', T));
  // The hired sets of a staged bridge, before the engines are ready: a bridging plant of their own, in the MW hired.
  if (hire) {
    const h = makePlant(ctx, { ...hire, mw: hire.firmMW }, v, 'bridge', T);
    h.mwByMonth = new Float64Array(ctx.nMonths); for (let m = 0; m < ctx.nMonths; m++) h.mwByMonth[m] = hireMWAt(hire, m);
    h.stepKey = hire.steps.map((x) => `${x.month}:${x.units}`).join(','); h.lastStepM = hire.endMonth;
    plants.push(h);
  }
  // Split bridging plant: its kept share runs as a second plant record from the full grid date (the whole plant runs
  // before it), so dispatch, run hours and the per-plant figures show the two periods separately.
  if (bridge && bridge.primeMW > 0) plants.push(makePlant(ctx, { ...bridge, mw: bridge.primeMW }, v, 'bridgeKept', T));
  // Backup gensets as primary power for a set number of hours a year (§5.5, walkthrough 2026-10-21): the gensets'
  // N units (redundant units held back), in the most expensive grid-price hours of each year, from the first month
  // of load, serving the remaining load before grid import. Default 0 h: no plant record, no change.
  const primeH = req.gensetPrimaryHours || 0;
  if (primeH > 0 && backup.tech && backup.nUnits > 0) {
    const bt = TECH[backup.tech];
    let firstLoadM = 0;
    while (firstLoadM < ctx.nMonths - 1 && designByMonth[firstLoadM] <= 1e-9) firstLoadM++;
    plants.push(makePlant(ctx, { tech: bt.id, mw: backup.nUnits * bt.p.unitMW, unitMW: bt.p.unitMW, availMonth: firstLoadM, fuelMonth: fuelAvailMonth(ctx, bt.fuel) }, v, 'backupPrime', T));
    sentences.push(`Backup gensets as primary power: ${backup.nUnits} × ${bt.p.unitMW} MW (redundant units held back) run in the ${primeH.toLocaleString('en-GB')} most expensive grid-price hours of each year, serving load before grid import; fuel, carbon and run hours are costed and counted.`);
  }
  // A flexible grid connection (OPEN-QUESTIONS 416): the standby sets (redundant units held back) carry what the firm part
  // cannot while the operator cuts the connection, until its firm date.
  const f = ctx.flexGrid;
  if (f && f.hours > 0 && backup.tech && backup.nUnits > 0) {
    const bt = TECH[backup.tech];
    plants.push(makePlant(ctx, { tech: bt.id, mw: backup.nUnits * bt.p.unitMW, unitMW: bt.p.unitMW, availMonth: Math.max(f.month, backup.availMonth || 0), fuelMonth: fuelAvailMonth(ctx, bt.fuel), endMonth: f.endMonth }, v, 'backupFlex', T));
    sentences.push(`Flexible grid connection: ${r1(f.fullMW)} MW from month ${f.month}; until month ${f.endMonth} the operator may cut it to ${r1(f.firmMW)} MW for up to ${f.hours} hours a year (placed in the dearest hours), and ${backup.nUnits} × ${bt.p.unitMW} MW of standby sets carry the rest.`);
  }
  return plants;
}

// Dispatch mode per month: 0 = off/unavailable, 1 = economic + cover grid shortfall, 2 = must-run serving all residual load.
function makePlant(ctx, s, v, role, T) {
  const t = TECH[s.tech];
  const mode = new Int8Array(ctx.nMonths);
  for (let m = 0; m < ctx.nMonths; m++) {
    if (m < s.availMonth || m < s.fuelMonth || m >= (s.endMonth ?? Infinity)) continue;
    if (role === 'backupPrime') mode[m] = 2; // must-run in its chosen hours only (dispatch.js hour mask)
    else if (role === 'backupFlex') mode[m] = 1; // in the hours of a cut only (dispatch.js hour mask)
    else if (role === 'prime') mode[m] = v.C1 === 'islanded' ? 2 : 1;
    else if (v.C1 === 'islanded') mode[m] = 2;
    else if (role === 'bridgeKept') { if (m >= T) mode[m] = 1; }
    else if (bridgeActive(v, m, T)) mode[m] = 1;
  }
  const out = {
    role, tech: s.tech, mw: s.mw, unitMW: s.unitMW, msl: t.p.msl || 0, eff: t.p.eff || 1, fuel: t.fuel || null, endMonth: s.endMonth ?? Infinity,
    mode,
  };
  // Firm plant bought in step with the need (realism rebuild): the MW in place month by month.
  if (role === 'prime' && s.steps) {
    out.mwByMonth = new Float64Array(ctx.nMonths); for (let m = 0; m < ctx.nMonths; m++) out.mwByMonth[m] = primeMWAt(s, m);
    out.stepKey = s.steps.map((x) => `${x.month}:${x.units}`).join(','); out.lastStepM = s.steps[s.steps.length - 1].month;
  } else if ((role === 'bridge' || role === 'bridgeKept') && s.arrive) {
    // Bridging plant whose units arrive over some months (OPEN-QUESTIONS 410).
    out.mwByMonth = new Float64Array(ctx.nMonths); for (let m = 0; m < ctx.nMonths; m++) out.mwByMonth[m] = Math.min(s.mw, arrivedMW(s, m));
    out.stepKey = s.arrive.map((x) => `${x.month}:${x.units}`).join(','); out.lastStepM = s.arrive[s.arrive.length - 1].month;
  }
  return out;
}

