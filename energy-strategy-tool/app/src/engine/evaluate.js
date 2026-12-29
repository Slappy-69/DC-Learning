// Per-option evaluation: time-to-power (§9.8), economics ledger (§9.5), carbon and water (§9.6),
// resilience check (§9.7), flags (§15) and deliverability (§9.9).

import { lateLineOf, lateLineText, ppaYearsPrice, TECH, PPA, COUNTRIES, choiceLabel, GAS_PRICE_WB, realismOn, plantCandidates, PLANT_DEFAULTS, ppaStrike, orderSize, orderSized } from './defaults.js';
import { decarbFactor, contractedCap, contractLimit, ctxFor } from './context.js';
import { assumedFlags } from './assumed.js';
import { fuelPrice, fuelEF, contractPrice, ppaMarketValue, avgWholesale, plantMarginalCost } from './dispatch.js';
import { techAvailMonth } from './sizing.js';
import { primeMWAt, supplyByMonth, burnsGasOnSite, arriveMonth } from './supply.js';
import { buildabilityTests, TIER_TEXT } from './buildability.js';
import { lateBits, notBuiltText } from './energise.js';
import { permittingTriggers } from './permitting.js';
import { NA } from './generator.js';
import { adequacyOf, adequacyText } from './adequacy.js';
import { addMonths } from './dates.js';
import { PLANT_SOURCE } from './plants.js';
import { utilitiesText } from './utilities.js';
import { realPricesText } from './realprices.js';
import { DC_TAX, CONDITIONAL_RATE, DE_DISCOUNT, deDiscountFactor, GB_RESIDUAL, GAS_PATH_SOURCE, gasPathFactor, carbonPathFactor, takeoverRule, TAKEOVER_GENERAL, IE_POLICY, ieGasFactor, ieStorageFactor, GB_FEE } from './countryrules.js';
import { equipmentFlags, noxCleanUp } from './equipment.js';
import { supplyLoss, supplySources, lossMonths, SUPPLY_NAMES } from './supplyloss.js';
import { priceBias } from './pricebias.js';

const PERMIT_NOTE = 'Screening flag, not a permitting determination.';
const PROXY_NOTE = 'EU threshold used as a proxy; national equivalent not checked by this tool.';

export function flag(id, severity, category, message, extra = {}) {
  return { id, severity, category, message, ...extra };
}

// ---------------------------------------------------------------------------
// Time-to-power (§9.8)
// ---------------------------------------------------------------------------
export function timeToPower(ctx, v, sz) {
  ctx = ctxFor(ctx, v, sz); // the option's own context: a taken-over grid connection (work package 19), its own building dates (realism rebuild)
  const n = ctx.nMonthsTimeline;
  const supply = supplyByMonth(ctx, v, sz);
  const ph1 = ctx.phases[0];
  const ph1Initial = ph1 ? ph1.it * ctx.inputs.load.rampStart * sz.peakPUE + ctx.inputs.load.ancillaryFrac * ph1.it * ctx.inputs.load.rampStart : 0;
  let firstPowerM = null;
  let fullLoadM = null;
  for (let m = 0; m < n; m++) {
    if (firstPowerM === null && supply[m] >= ph1Initial - 1e-9 && supply[m] > 0) firstPowerM = m;
    if (fullLoadM === null && supply[m] >= sz.designMW - 1e-9) fullLoadM = m;
  }
  let gapMWm = 0;
  let gapMonths = 0;
  for (let m = 0; m < n; m++) {
    const g = sz.designByMonth[m] - supply[m];
    if (g > 1e-9) { gapMWm += g; gapMonths++; }
  }
  const reachedFull = fullLoadM !== null;
  const monthsToFull = reachedFull ? fullLoadM : n;
  const firstTarget = ctx.firstPhaseM;
  const fullTarget = ctx.lastPhaseM;
  const delayFirst = firstPowerM === null ? n - firstTarget : Math.max(0, firstPowerM - firstTarget);
  // First power is when phase 1 is energised: the later of its planned date and the month the supply could carry it
  // (known issue 9, work package 11, 2026-10-24); supplyReadyM keeps the month the supply was ready.
  const supplyReadyM = firstPowerM;
  if (firstPowerM !== null) firstPowerM = Math.max(firstPowerM, firstTarget);
  const delayFull = Math.max(0, monthsToFull - fullTarget);
  // Axis metric (§11): months late against the phasing plan, first power and full load, plus half the power gap in
  // months of design load (OPEN-QUESTIONS 68, work package 11, 2026-10-24; known issue 14). Supply that is ready before a
  // building needs it earns nothing: before, the metric counted the months until the supply could carry the whole
  // campus, so plant bought years early ranked better on a phased campus.
  const metric = delayFirst + delayFull + (0.5 * gapMWm) / Math.max(1e-9, sz.designMW);
  // Known issue 49 (OPEN-QUESTIONS 285, decided 2026-12-09: both): fullLoadM is the month the supply could first carry
  // the full design load ("supply ready for the full design load"), not the month the campus reaches it. lastFullM is the
  // month the last building reaches full load: its start plus the load ramp, and not before the supply carries the full
  // design load; null when a building is never powered (realism) or the supply never carries the load (before it).
  const rampM = Math.max(0, ctx.inputs.load.rampMonths || 0);
  // Realism rebuild (OPEN-QUESTIONS 248, 251): buildings start when they can be powered (sz.energise), so the measure
  // is the delay against the plan: months late, averaged over the planned IT (a building that is never built counts
  // as late to the end of the timeline). The power gap term stays for a supply that still falls short.
  const en = sz.energise;
  if (en) {
    const lateFirst = en.late[0] == null ? n - en.planned[0] : en.late[0];
    const lastK = en.buildings - 1;
    const lateLast = en.late[lastK] == null ? n - en.planned[lastK] : en.late[lastK];
    const lastFullM = en.powered === en.buildings && en.starts[lastK] != null ? en.starts[lastK] + rampM : null;
    return {
      firstPowerM: en.starts[0], supplyReadyM, fullLoadM, lastFullM, reachedFull: en.powered === en.buildings, monthsToFull, gapMWm, gapMonths,
      metric: en.avgLate + (0.5 * gapMWm) / Math.max(1e-9, sz.designMW), delayFirst: lateFirst, delayFull: lateLast, supplyByMonth: supply,
      avgLate: en.avgLate, maxLate: en.maxLate, buildings: en.buildings, powered: en.powered,
    };
  }
  const lastFullM = fullLoadM === null ? null : Math.max(fullLoadM, ctx.lastPhaseM + rampM);
  return { firstPowerM, supplyReadyM, fullLoadM, lastFullM, reachedFull, monthsToFull, gapMWm, gapMonths, metric, delayFirst, delayFull, supplyByMonth: supply };
}

// ---------------------------------------------------------------------------
// Economics ledger (§9.5) — single source of truth for LCOE, NPV, capex/opex split.
// Real terms, price base year = analysis start year. Capex at start of year y, opex at end.
// ---------------------------------------------------------------------------
function yearOfMonth(m) { return Math.max(0, Math.floor(m / 12)); }

export function economics(ctx, v, sz, disp) {
  ctx = ctxFor(ctx, v, sz); // the option's own context: a taken-over grid connection (work package 19), its own building dates (realism rebuild)
  const eco = economicsFor(ctx, v, sz, disp);
  // Further evaluation periods shown beside the scoring period (work package 2, OPEN-QUESTIONS 21): the same ledger
  // rule over each period; the scoring period alone sets the cost axis.
  const E = ctx.inputs.economics;
  const extra = (Array.isArray(E.displayPeriods) ? E.displayPeriods : []).map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= 60 && n !== E.periodYears);
  eco.byPeriod = [...new Set([...extra, E.periodYears])].sort((a, b) => a - b).map((n) => {
    if (n === E.periodYears) return { years: n, lcoe: eco.lcoe, npvCost: eco.npvCost, scoring: true };
    const e = economicsFor({ ...ctx, inputs: { ...ctx.inputs, economics: { ...E, periodYears: n } } }, v, sz, disp);
    return { years: n, lcoe: e.lcoe, npvCost: e.npvCost, scoring: false };
  });
  return eco;
}

function economicsFor(ctx, v, sz, disp) {
  const books = openBooks(ctx, v, sz, disp);
  // The order of these steps is the order the sums are made in: keep it, or the last digits of the figures move.
  bookGridConnection(books);
  bookRenewablesAndStorage(books);
  bookPrime(books);
  const bridge = bridgePlan(v, sz);
  if (bridge) bookBridge(books, bridge);
  bookNoxCleanUp(books, bridge);
  bookBackup(books);
  // Cooling capex delta between cooling types: dropped in work package 20 (OPEN-QUESTIONS 134): the cooling plant is the
  // same in every option, so it does not change the comparison.
  // Heat reuse not costed in this slice (C15 locked None by default)
  const { residualEnd, unscored } = bookReplacementsAndResiduals(books);
  bookFixedCosts(books, bridge);
  bookStagedHire(books);
  const ppaHedge = bookEnergy(books);
  bookYearlyGridCharges(books);
  const renewInfo = bookNearbyRenewablePlant(books);
  const plantIncome = bookPlantIncome(books);
  const gbFee = bookGbFee(books);

  // Totals and discounting
  const { ledger, capexLines, E, N, r } = books;
  let pvEnergy = 0, pvCapex = 0, pvOpex = 0, capexTotal = 0, contTotal = 0, pvPpaLoss = 0, pvHire = 0, hire = 0;
  for (let y = 0; y <= N; y++) {
    const L = ledger[y];
    L.capexTotal = L.capex + L.contingency + L.replacement + L.residual + L.deposit;
    L.opex = L.fom + L.vom + L.fuel + L.grid + L.gridFixed + L.contract + L.ppa + L.ppaLoss + L.carbon + L.rental + L.testRun + L.flex - L.revenue;
    const dfC = Math.pow(1 + r, -y);
    const dfO = Math.pow(1 + r, -(y + 1));
    L.pvCapex = L.capexTotal * dfC;
    L.pvOpex = L.opex * dfO;
    pvCapex += L.pvCapex;
    pvOpex += L.pvOpex;
    pvEnergy += L.deliveredMWh * dfO;
    pvPpaLoss += L.ppaLoss * dfO; pvHire += L.rental * dfO; hire += L.rental;
    capexTotal += L.capex;
    contTotal += L.contingency;
  }
  const pvCost = pvCapex + pvOpex;
  const lcoe = pvEnergy > 0 ? pvCost / pvEnergy : Infinity;
  // "Opex, first year with load" (known issue 8, work package 11): the first ledger year with facility energy.
  const y1 = Math.max(0, ledger.findIndex((row) => row.netDemandMWh > 0));
  const steady = ledger[Math.max(0, Math.min(N - 1, disp.years.length - 1))];
  const capexInitial = capexTotal + contTotal;
  return {
    ledger, capexLines,
    npvCost: pvCost, pvCapex, pvOpex, lcoe,
    // Work package 50, decision 6: the loss on PPA energy that is not delivered counts (it is in the ledger, column ppaLoss);
    // the same figures without it, and its present value.
    lcoeExPpaLoss: pvEnergy > 0 ? (pvCost - pvPpaLoss) / pvEnergy : Infinity, npvExPpaLoss: pvCost - pvPpaLoss, ppaLossPV: pvPpaLoss,
    // Decision 7: what is paid to hire or lease plant over the period, not discounted and as a present value (in the opex).
    hireTotal: hire, hirePV: pvHire,
    capex: capexInitial, capexExContingency: capexTotal, contingency: contTotal,
    capexLow: capexInitial * (1 + E.capexLow), capexHigh: capexInitial * (1 + E.capexHigh),
    capexPerMWIT: capexInitial / Math.max(1e-9, sz.itMW),
    opexYear1: ledger[y1].opex, opexYear1Index: y1, opexSteady: steady.opex,
    capexShare: pvCost !== 0 ? pvCapex / pvCost : 0,
    // The present value of the end-of-period residual credit (a positive figure; already in npvCost and LCOE as a credit).
    pvResidual: residualEnd * Math.pow(1 + r, -N),
    // The part of that credit the score leaves out (work package 50, decision 14): nuclear plant's.
    ...(unscored > 0 ? { pvResidualUnscored: unscored * Math.pow(1 + r, -N) } : {}),
    // The discounted energy delivered (the LCOE's denominator), kept beside the reconciliation because a light record
    // drops the reconciliation (detail.js) and the cost without the residual credit needs it (scoring.js).
    pvEnergy,
    reconciliation: { lcoeTimesEnergy: lcoe * pvEnergy, npv: pvCost, pvEnergy },
    ppaHedge, // outside the ledger (see bookEnergy); null without a PPA
    plantIncome, // work package 29: uses C and D of a nearby plant
    renewInfo, // work package 33: a nearby renewable plant (C23)
    gbFee, // work package 26: Great Britain's commitment fee (null when not ticked or outside Great Britain)
  };
}

// The books of one option while its ledger is filled: the option (ctx, v, sz, disp), the settings, the empty ledger, and
// the helpers the booking steps below share. Each step adds to the ledger in place.
function openBooks(ctx, v, sz, disp) {
  const inputs = ctx.inputs;
  const E = inputs.economics;
  const N = E.periodYears;
  const cont = E.contingency;
  const capexLines = []; // { item, year, amount }
  const assets = []; // for replacement and residual value
  const ledger = [];
  for (let y = 0; y <= N; y++) {
    ledger.push({
      year: y, capex: 0, contingency: 0, replacement: 0, residual: 0, fom: 0, vom: 0, fuel: 0, grid: 0, gridFixed: 0, deposit: 0, contract: 0, ppa: 0,
      carbon: 0, rental: 0, ppaLoss: 0, testRun: 0, flex: 0, revenue: 0, deliveredMWh: 0, scope1T: 0, scope2LocT: 0, scope2MktT: 0, cfeMWh: 0, netDemandMWh: 0, unmetMWh: 0,
    });
  }

  // Sensitivity multipliers (work package 9; 1 = as entered).
  const capF = E.capexFactor ?? 1, bessF = E.bessCapexFactor ?? 1, gridF = E.gridCapexFactor ?? 1;
  const addCapex = (item, year, amount, life, removeYear = null, tech = null) => {
    amount *= capF * (/^BESS|battery/i.test(item) ? bessF : 1) * (/^Grid (connection charge|cable route)/.test(item) ? gridF : 1);
    if (!(amount > 0) || year > N - 1) return;
    capexLines.push({ item, year, amount });
    ledger[year].capex += amount;
    ledger[year].contingency += amount * cont;
    if (life) assets.push({ item, year, amount, life, removeYear, tech });
  };
  // Stacks (fuel cells) replaced within the plant's life: a replacement cost only, no capex line.
  const addStackReplacement = (t, year, mw) => {
    if (t.p.stackLife) assets.push({ year, amount: mw * 1000 * t.p.capexPerKW * t.p.stackFraction * capF, life: t.p.stackLife, removeYear: null, stackOnly: true });
  };

  // Phase shares for per-phase plant (C19 = per phase)
  const phaseShares = ctx.phases.map((p) => ({ year: yearOfMonth(p.m), share: p.it / Math.max(1e-9, sz.itMW) }));
  const perPhase = v.C19 !== 'phase1';
  const bookPhased = (item, total, life, shares = null) => {
    // shares: per-phase fractions of `total` (backup gensets per building, OPEN-QUESTIONS 47); otherwise IT shares.
    if (perPhase) phaseShares.forEach((ps, i) => addCapex(item, ps.year, total * (shares ? shares[i] : ps.share), life));
    else addCapex(item, phaseShares.length ? phaseShares[0].year : 0, total, life);
  };

  const bessP = TECH.bess.p;
  return {
    ctx, v, sz, disp, inputs, E, N, r: E.wacc, cont, ledger, capexLines, assets, phaseShares, addCapex, addStackReplacement, bookPhased,
    bessCapex: (mw, mwh) => mwh * 1000 * bessP.capexPerKWh + mw * 1000 * bessP.capexPerKW,
    availYear: (id) => yearOfMonth(techAvailMonth(ctx, TECH[id])), // the year a technology can first supply
    // Installed share of the full IT load in the middle of year y.
    itShareYear: (y) => {
      const mid = y * 12 + 6;
      return Math.min(1, (ctx.itInst[Math.min(mid, ctx.itInst.length - 1)] || 0) / Math.max(1e-9, sz.itMW));
    },
    // The dispatched year behind ledger year y: the last explicit year repeats.
    dispYear: (y) => disp.years[Math.min(y, disp.years.length - 1)],
    elecEscAt: (y) => Math.pow(1 + E.elecEscalation, y),
  };
}

// Months of ledger year y inside [from, to).
function monthsInYear(y, from, to) {
  let months = 0;
  for (let m = y * 12; m < y * 12 + 12; m++) if (m >= from && m < to) months++;
  return months;
}

// The substation is built in step with the grid (work package 50; finding A-18): each year's share is the part of the full
// connection that arrives in it. Before, a site with 30 MW today paid for the whole 405 MW substation in year 0.
function gridShareByYear(ctx) {
  const out = new Map(), full = Math.max(...ctx.gridCap);
  let have = 0;
  for (let m = 0; m < ctx.gridCap.length && have < full - 1e-9; m++) {
    const c = ctx.gridCap[m];
    if (c > have + 1e-9) { const y = yearOfMonth(m); out.set(y, (out.get(y) || 0) + (c - have) / full); have = c; }
  }
  return out.size ? out : new Map([[yearOfMonth(ctx.fullGridM), 1]]);
}

// The unit price for the size of the order (work package 50, decision 11): standby sets and owned engines only.
const unitPrice = (inputs, tech, mw) => TECH[tech].p.capexPerKW * (orderSized(tech) ? orderSize(inputs, mw).price : 1);

// Grid connection and substation (offered capacity at full connection; same for every option)
function bookGridConnection({ ctx, v, sz, inputs, addCapex }) {
  const sp = TECH.substation.p;
  const band = sz.grid.band;
  // A takeover in place of part of the new connection (OPEN-QUESTIONS 126) reduces the new connection: its substation
  // by the MW taken over, and its charge and cable route pro rata (none at all when nothing new is left).
  const fullMW0 = inputs.grid.fullMW;
  const fullMW = ctx.takeover && !ctx.takeover.add ? ctx.takeover.newMW : fullMW0;
  const newShare = fullMW0 > 0 ? fullMW / fullMW0 : 1;
  if (fullMW > 0) {
    // The campus's own new connection is booked by the run's grid, not the option's (a taken-over connection, work
    // package 19, does not move it: Opus review finding 7).
    const g0 = ctx.baseCtx || ctx;
    let firstGridM = 0;
    while (firstGridM < g0.gridCap.length && g0.gridCap[firstGridM] <= 0) firstGridM++;
    const gridYear = yearOfMonth(Math.min(firstGridM, g0.fullGridM));
    // Work package 3 (OPEN-QUESTIONS 20, 2026-10-23): the grid connection charge is one lump sum entered by the
    // engineer (default 0), the same for every grid-connected option; islanded options contract 0 MW and pay neither
    // it nor the cable route. Before: every option paid the offered MW × the standard rate per MW (KNOWN-ISSUES 7).
    // A strategy contracted at 0 MW has no connection to pay for (Haiku check H2, L7).
    if (v.C1 !== 'islanded' && contractLimit(inputs, v.C1) > 0) {
      addCapex('Grid connection charge', gridYear, (Number(inputs.grid.connectionCharge) || 0) * newShare, 40);
      // No cable route cost from the POC to the site (the owner, 2026-12-15, OPEN-QUESTIONS 314: the money side covers
      // the energy supply only; the layout is not joined to the costs). The route length is still shown (sizing.js).
    }
    const sub = fullMW * sp[`subCapexPerMW_${band}`] * (v.C17 === 'GIS' ? sp.gisMultiplier : 1);
    if (!realismOn(inputs)) addCapex(`Substation (${band.toUpperCase()}, ${v.C17})`, gridYear, sub, 40);
    else for (const [year, share] of gridShareByYear(g0)) addCapex(`Substation (${band.toUpperCase()}, ${v.C17})`, year, sub * share, 40);
  }
  // A nearby plant's grid connection taken over (work package 19, OPEN-QUESTIONS 120): the transfer and works, in the year
  // the campus can use it.
  if (ctx.takeover && ctx.takeover.mw > 0) addCapex(`Grid connection charge (taken over from ${ctx.takeover.plant.name})`, yearOfMonth(ctx.takeover.month), ctx.takeover.cost, 40);
}

function bookRenewablesAndStorage({ sz, addCapex, bookPhased, availYear, bessCapex }) {
  addCapex('Solar PV rooftop', availYear('solarRoof'), sz.solarRoofMWp * 1000 * TECH.solarRoof.p.capexPerKW, TECH.solarRoof.p.life);
  addCapex('Solar PV ground-mount', availYear('solarGround'), sz.solarGroundMWp * 1000 * TECH.solarGround.p.capexPerKW, TECH.solarGround.p.life);
  addCapex('Wind onshore', availYear('wind'), sz.windMW * 1000 * TECH.wind.p.capexPerKW, TECH.wind.p.life);
  // BESS (C12 + bridging BESS): booked in the year the battery can first supply, the month time-to-power and
  // dispatch use (sizing.js techAvailMonth, §9.8), as every other plant is booked at its availability. Before the
  // port a bridging battery was booked in year 0 because it was counted from month 0. (The BESS-augmented UPS
  // battery is backup plant, booked per phase in bookBackup.)
  addCapex('BESS', availYear('bess'), bessCapex(sz.storage.mw, sz.storage.mwh), TECH.bess.p.life);
  // Resilience reserve battery (UPS ride-through, §5.5): battery energy only, per building, replaced at its life.
  const ups = TECH.upsReserve.p;
  if (sz.reserve && sz.reserve.mwh > 0) bookPhased('Resilience reserve battery (UPS)', sz.reserve.mwh * 1000 * ups.capexPerKWh, ups.life);
}

// Firm prime (C4)
function bookPrime({ sz, inputs, addCapex, addStackReplacement }) {
  const prime = sz.prime;
  if (!prime) return;
  const t = TECH[prime.tech];
  const primeYear = yearOfMonth(prime.availMonth);
  // A bought existing plant (work package 19) is used until it stops (endMonth): no replacement, no value left.
  const primeEnd = t.existingPlant && prime.endMonth < Infinity ? yearOfMonth(prime.endMonth) : null;
  if (prime.steps) {
    // Bought in step with the need (realism rebuild, OPEN-QUESTIONS 248): each step in the year its units are in place.
    const byYear = new Map();
    for (const st of prime.steps) byYear.set(yearOfMonth(st.month), (byYear.get(yearOfMonth(st.month)) || 0) + st.units * prime.unitMW);
    for (const [yr, mw] of byYear) {
      addCapex(`${t.name} (prime)`, yr, mw * 1000 * unitPrice(inputs, prime.tech, prime.mw), t.p.life, primeEnd, prime.tech);
      addStackReplacement(t, yr, mw);
    }
  } else addCapex(`${t.name} (prime)`, primeYear, prime.mw * 1000 * unitPrice(inputs, prime.tech, prime.mw), t.p.life, primeEnd, prime.tech);
  // Existing plant (work package 12): the one-off connection to the campus, when the lease starts.
  if (t.p.linkCapex) addCapex(`${t.name}: connection to the campus`, primeYear, t.p.linkCapex, t.p.life, primeEnd); // ends with the plant (finding 11)
  if (!prime.steps) addStackReplacement(t, primeYear, prime.mw);
}

// How the bridging plant is bought (or hired) and when it leaves; null without bridging plant.
function bridgePlan(v, sz) {
  const br = sz.bridge;
  if (!br) return null;
  const endYear = TECH[br.tech].existingPlant && br.endMonth < Infinity ? yearOfMonth(br.endMonth) : null;
  const gridYear = v.C1 === 'bridge' && v.C3 === 'remove' ? yearOfMonth(sz.T) : null;
  // An existing plant stops at its end month if that comes first (work package 19).
  const removeYear = endYear !== null && (gridYear === null || endYear < gridYear) ? endYear : gridYear;
  // Retained bridging plant bought (or, when rented, hired) in step with the buildings (known issue 16): the bridging
  // units at the bridging date, then the units each later building's critical load needs at that building's date.
  const phasing = br.retainedPhasing;
  const steps = []; // { month, year, units, label }
  const buy = (month, units, label) => steps.push({ month, year: yearOfMonth(month), units, label });
  const hired = br.hireSteps || null; // hired in step with the buildings (sizing.js hireInSteps)
  if (phasing) {
    if (phasing.bridgingUnits > 0) buy(br.availMonth, phasing.bridgingUnits, 'bridging');
    let owned = phasing.bridgingUnits;
    phasing.cumUnitsByPhase.forEach((needed, k) => {
      const add = Math.max(0, needed - owned);
      if (add > 0) { buy(Math.max(arriveMonth(br, needed), phasing.phaseMonths[k]), add, 'retained as backup'); owned += add; }
    });
    if (owned < br.units) buy(br.availMonth, br.units - owned, 'retained as backup');
  } else if (hired || br.arrive) (hired || br.arrive).forEach((x) => buy(x.month, x.units, 'bridging'));
  else buy(br.availMonth, br.units, 'bridging');
  return {
    removeYear, steps, inSteps: !!phasing || !!hired || !!br.arrive,
    ownedMW: (y) => steps.reduce((a, b) => a + (b.year <= y ? b.units : 0), 0) * br.unitMW,
    mwAtMonth: (m) => steps.reduce((a, b) => a + (b.month <= m ? b.units : 0), 0) * br.unitMW,
  };
}

function bookBridge({ sz, inputs, addCapex, addStackReplacement }, { removeYear, steps, inSteps }) {
  const br = sz.bridge;
  const t = TECH[br.tech];
  const bridgeYear = yearOfMonth(br.availMonth);
  // Existing plant as bridging plant (work package 12): its connection to the campus, no resale value if the lease ends.
  if (t.p.linkCapex) addCapex(`${t.name}: connection to the campus`, bridgeYear, t.p.linkCapex, removeYear === null ? t.p.life : 0);
  // No gas connection pipe cost from the gas main (the owner, 2026-12-15, OPEN-QUESTIONS 314: energy only, the layout
  // is not joined to the costs). The pipe length is still shown (sizing.js, sz.gasConnection.km).
  if (t.lease) return; // rented or leased plant is paid by the month (bookFixedCosts)
  if (inSteps) steps.forEach((b) => addCapex(`${t.name} (${b.label})`, b.year, b.units * br.unitMW * 1000 * unitPrice(inputs, br.tech, br.mw), t.p.life, removeYear));
  else addCapex(`${t.name} (bridging)`, bridgeYear, br.mw * 1000 * unitPrice(inputs, br.tech, br.mw), t.p.life, removeYear);
  if (removeYear === null) addStackReplacement(t, bridgeYear, br.mw);
}

// NOx clean-up (SCR) of plant that runs long hours (work package 50, decision 21; equipment.js noxCleanUp): the equipment
// with its plant, urea and catalyst (or the hire of it) by the MWh. Not in the dispatch's running cost: a small limit.
function bookNoxCleanUp({ ctx, v, sz, disp, N, ledger, addCapex, dispYear }, bridge) {
  for (const s of noxCleanUp(ctx, v, sz, disp)) {
    const t = TECH[s.tech], p = s.plant, item = `NOx clean-up (SCR), ${t.name}`;
    const gone = p === sz.bridge && bridge ? bridge.removeYear : null;
    if (p === sz.prime && p.steps) {
      const byYear = new Map();
      for (const st of p.steps) byYear.set(yearOfMonth(st.month), (byYear.get(yearOfMonth(st.month)) || 0) + st.units * p.unitMW);
      for (const [y, mw] of byYear) addCapex(item, y, mw * 1000 * s.capexPerKW, t.p.life);
    } else addCapex(item, yearOfMonth(p.availMonth ?? ctx.firstPhaseM), s.capex, t.p.life, gone);
    for (let y = 0; y < N; y++) for (const q of dispYear(y).plants) if (q.tech === s.tech && s.roles.includes(q.role)) ledger[y].vom += q.mwh * s.perMWh;
  }
}

// Backup gensets, BESS-augmented UPS BESS, fuel storage (per phase)
function bookBackup({ v, sz, inputs, addCapex, bookPhased, phaseShares, bessCapex }) {
  const { backup, replacementBackup } = sz;
  if (backup.tech) {
    const t = TECH[backup.tech];
    const units = backup.unitsByPhase;
    const unitsTotal = units ? units.reduce((a, b) => a + b, 0) : 0;
    const unitShares = units && unitsTotal > 0 && units.length === phaseShares.length ? units.map((u) => u / unitsTotal) : null;
    bookPhased(`${choiceLabel('C5', v.C5)} (${v.C6}${v.C5a === 'pooled' ? ', pooled' : ''})`, backup.mw * 1000 * unitPrice(inputs, backup.tech, backup.mw), t.p.life, unitShares);
    if (backup.bessMW > 0) bookPhased('BESS for UPS augmentation', bessCapex(backup.bessMW, backup.bessMWh), TECH.bess.p.life);
  }
  if (backup.fuelM3 > 0) bookPhased('Bulk fuel storage', backup.fuelM3 * TECH.fuelStorage.p.capexPerM3, 30);
  // Replacement backup after a bought existing plant stops (OPEN-QUESTIONS 129).
  if (replacementBackup) {
    const t = TECH[replacementBackup.tech];
    const year = yearOfMonth(replacementBackup.fromMonth);
    addCapex(`${t.name} (replacing ${TECH[sz.bridge.tech].name} as backup)`, year, replacementBackup.mw * 1000 * t.p.capexPerKW, t.p.life);
    if (replacementBackup.fuelM3 > 0) addCapex('Bulk fuel storage (replacement backup)', year, replacementBackup.fuelM3 * TECH.fuelStorage.p.capexPerM3, 30);
  }
}

// Replacements and residual value. Returns the credit at the end of the evaluation period for plant life not yet used
// (known issue 53, OPEN-QUESTIONS 288: a step-down card must be cheaper with and without it); a plant removed earlier is
// sold, which is a cash flow, not this credit.
// `unscored`: the nuclear part of it, which the score leaves out (work package 50, decision 14): a reactor with 40 of its
// 60 years left is worth that only to someone who can run a licensed nuclear site.
function bookReplacementsAndResiduals({ inputs, E, N, cont, ledger, assets }) {
  let residualEnd = 0, unscored = 0;
  for (const a of assets) {
    // An existing plant can stop after the evaluation period (work package 19): the period ends first.
    const endYear = a.removeYear !== null ? Math.min(a.removeYear, N) : N;
    if (a.stackOnly) {
      for (let y = a.year + a.life; y < endYear; y += a.life) ledger[y].replacement += a.amount;
      continue;
    }
    let last = a.year;
    for (let y = a.year + a.life; y < endYear; y += a.life) {
      ledger[y].replacement += a.amount * (1 + cont);
      last = y;
    }
    const remainingFrac = Math.max(0, 1 - (endYear - last) / a.life);
    if (a.removeYear !== null && a.removeYear <= N) {
      // Only what can be driven away has a buyer (review of work package 50, R-03): the machine, not its foundations, building,
      // pipework, connection work or NOx clean-up, and no buyer pays the contingency. Before, one year of use of a bought
      // engine cost less than hiring it, so campuses bought hundreds of engines for twelve months.
      const sold = realismOn(inputs) ? (/^NOx clean-up/.test(a.item) ? 0 : a.amount * E.resaleShare) : a.amount * (1 + cont);
      ledger[a.removeYear].residual -= sold * remainingFrac * E.salvageFraction;
    } else {
      ledger[N].residual -= a.amount * (1 + cont) * remainingFrac;
      residualEnd += a.amount * (1 + cont) * remainingFrac;
      if (a.tech && TECH[a.tech].fuel === 'nuclear' && realismOn(inputs)) unscored += a.amount * (1 + cont) * remainingFrac;
    }
  }
  return { residualEnd, unscored };
}

// Fixed O&M, and the rent of leased or rented plant. `bridge`: bridgePlan's result.
function bookFixedCosts({ v, sz, N, ledger, availYear, itShareYear, bessCapex }, bridge) {
  const { prime, backup, storage, reserve, replacementBackup } = sz;
  const br = sz.bridge;
  const bessP = TECH.bess.p, ups = TECH.upsReserve.p;
  for (let y = 0; y < N; y++) {
    const L = ledger[y];
    if (y >= availYear('solarRoof')) L.fom += sz.solarRoofMWp * 1000 * TECH.solarRoof.p.fomPerKW;
    if (y >= availYear('solarGround')) L.fom += sz.solarGroundMWp * 1000 * TECH.solarGround.p.fomPerKW;
    if (y >= availYear('wind')) L.fom += sz.windMW * 1000 * TECH.wind.p.fomPerKW;
    if (y >= availYear('bess')) L.fom += bessCapex(storage.mw, storage.mwh) * bessP.fomPct;
    if (reserve && reserve.mwh > 0) L.fom += itShareYear(y) * reserve.mwh * 1000 * ups.capexPerKWh * ups.fomPct;
    if (prime && y >= yearOfMonth(prime.availMonth) && y * 12 < (prime.endMonth ?? Infinity)) L.fom += (prime.steps ? primeMWAt(prime, y * 12 + 11) : prime.mw) * 1000 * TECH[prime.tech].p.fomPerKW;
    if (replacementBackup && y >= yearOfMonth(replacementBackup.fromMonth)) L.fom += replacementBackup.mw * 1000 * TECH[replacementBackup.tech].p.fomPerKW;
    if (br && !TECH[br.tech].lease && y >= yearOfMonth(br.availMonth) && (bridge.removeYear === null || y < bridge.removeYear)) L.fom += bridge.ownedMW(y) * 1000 * TECH[br.tech].p.fomPerKW;
    if (backup.tech) {
      L.fom += itShareYear(y) * backup.mw * 1000 * TECH[backup.tech].p.fomPerKW;
      if (backup.bessMW > 0) L.fom += itShareYear(y) * bessCapex(backup.bessMW, backup.bessMWh) * bessP.fomPct;
    }
    // Rented or leased bridging plant: paid for each month it is on site (from its hire month while active or retained)
    if (br && TECH[br.tech].lease) {
      let rentedMWMonths = 0;
      for (let m = y * 12; m < y * 12 + 12; m++) {
        if (m < br.availMonth || m >= (br.endMonth ?? Infinity)) continue; // a leased existing plant ends at its closure (work package 19)
        const onSite = v.C1 === 'islanded' || m < sz.T || v.C3 !== 'remove';
        if (onSite) rentedMWMonths += bridge.inSteps ? bridge.mwAtMonth(m) : br.mw; // hired in step with the buildings (known issue 16; work package 50)
      }
      L.rental += rentedMWMonths * 1000 * TECH[br.tech].p.rentalPerKWMonth;
    }
    // Leased existing plant as firm plant (work package 12): the lease for each month from its start.
    if (prime && TECH[prime.tech].lease) L.rental += monthsInYear(y, prime.availMonth, prime.endMonth ?? Infinity) * prime.mw * 1000 * TECH[prime.tech].p.rentalPerKWMonth;
  }
}

// The hired sets of a staged bridge (work package 50, decision 23): each set for the months it is on site, to the end of the
// overlap with the engines.
function bookStagedHire({ sz, N, ledger }) {
  const h = sz.hire;
  if (!h) return;
  for (let m = h.availMonth; m < Math.min(h.payTo, N * 12); m++) {
    let sets = 0;
    for (const s of h.steps) if (s.month <= m) sets = s.units;
    ledger[yearOfMonth(m)].rental += sets * h.unitMW * 1000 * TECH[h.tech].p.rentalPerKWMonth;
  }
}

// Energy, fuel and carbon by year (explicit dispatch years, then the last year repeats). Returns the PPA hedge.
function bookEnergy({ ctx, v, sz, inputs, E, N, r, ledger, itShareYear, dispYear, elecEscAt }) {
  // The PPA price: entered, or the country's figure, but never below what the same farm would earn at the tool's own hourly
  // prices (work package 50, decision 9): no seller takes less than the market pays, and a gain that comes only from two
  // sources that disagree is not a saving.
  const strike = sz.ppa ? { ...ppaStrike(inputs, ctx.country, sz.ppa.type) } : null;
  if (strike && realismOn(inputs) && strike.basis !== 'entered') {
    strike.sourceValue = strike.value; strike.marketValue = ppaMarketValue(ctx, sz.ppa.type);
    // Both for the same years (owner, 2026-12-28, OPEN-QUESTIONS 418): the farm's value at the tool's prices of 2025 is brought
    // to the 2027 to 2036 average behind the published price. The grid price the campus pays stays at 2025.
    const yp = strike.basis === 'country' ? ppaYearsPrice(ctx.country) : null, now = ctx.prof.stats.priceMean;
    if (yp && now > 0) { strike.marketNow = strike.marketValue; strike.yearsFactor = yp.value / now; strike.yearsPrice = yp.value; strike.marketValue *= strike.yearsFactor; }
    strike.value = Math.max(strike.sourceValue, strike.marketValue);
  }
  const ppaPrice = sz.ppa ? strike.value + PPA.shapingAdder : 0;
  // PPA settlement (owner decision 2026-10-18: no PPA income without physical delivery). The ledger books the PPA
  // price (strike + shaping) only on PPA energy physically delivered over the grid connection to the load. The
  // settlement on contracted volume that is not delivered (its wholesale value less the PPA price, + = net income)
  // is the "PPA hedge (not counted)": reported here, never added to the ledger, so it is outside LCOE, NPV, the
  // capex/opex split and the score. Before the decision the ledger booked the PPA price on the whole contract and
  // netted the undelivered volume at the hourly grid price (incl. the non-commodity adder) as income.
  // Work package 50, decision 6 (technical director, 2026-12-23): under a pay-as-produced contract the campus pays for the
  // energy it cannot take, so a year's net loss on it is a real cost and counts in the ledger (column ppaLoss); a year's
  // net gain still does not (the owner's decision above). Realism runs only.
  const lossCounts = realismOn(inputs);
  const hedge = sz.ppa ? { ...(lossCounts ? { lossCounted: 0, lossCountedPV: 0 } : {}), byYear: [], total: 0, pv: 0, contractMWh: 0, deliveredMWh: 0, undeliveredMWh: 0, limitedMWh: 0, mslBackMWh: 0, price: ppaPrice, ...(lossCounts ? { strike } : {}) } : null;
  // A year of the standby gensets' test running, at full build.
  let testRun = null;
  if (sz.backup.tech) {
    const t = TECH[sz.backup.tech];
    const units = v.C5 === 'bessUps' ? sz.backup.nUnits : sz.backup.units;
    const mwhE = units * t.p.unitMW * inputs.requirements.testRunHours * inputs.requirements.testRunLoad;
    testRun = { fuelMWhTh: mwhE / t.p.eff, fuel: t.fuel };
  }
  for (let y = 0; y < N; y++) {
    const d = dispYear(y);
    const L = ledger[y];
    const calYear = ctx.baseYear + y;
    const df = decarbFactor(ctx.country, calYear, ctx.baseYear);
    const elecEsc = elecEscAt(y);
    // Work package 25 (OPEN-QUESTIONS 232): a number is a constant real rate; otherwise the published forecast path.
    const gasEsc = Number.isFinite(E.gasEscalation) ? Math.pow(1 + E.gasEscalation, y) : gasPathFactor(calYear);
    const cEsc = Number.isFinite(E.carbonEscalation) ? Math.pow(1 + E.carbonEscalation, y) : carbonPathFactor(calYear, ctx.carbonPrice);
    const cPrice = ctx.carbonPrice * cEsc;
    // The power price link (context.js powerLinkOf): the change of the grid energy price this year, € per MWh; 0 when off.
    const link = ctx.powerLink ? ctx.powerLink.deltaAt(gasEsc, cEsc) * (ctx.priceMult ?? 1) : 0;
    let scope1 = 0;
    for (const pr of d.plants) {
      const t = TECH[pr.tech];
      // A supply contract (work package 29): the contract price on the energy taken; its emissions are the plant's,
      // counted with the grid's (scope 2), and its carbon cost is in the price.
      if (t && t.contract) {
        L.contract += pr.mwh * contractPrice(ctx, t) * (t.p.contractMethod === 'market' ? elecEsc : t.p.contractMethod === 'costPlus' ? gasEsc : 1);
        if (link && t.p.contractMethod === 'market') L.contract += pr.mwh * link;
        const tco2 = pr.fuelMWhTh * fuelEF(t.fuel);
        L.scope2LocT += tco2; L.scope2MktT += tco2;
        continue;
      }
      L.vom += pr.mwh * (t.p.vomPerMWh || 0);
      if (pr.tech === 'smr') L.fuel += pr.mwh * t.p.fuelPerMWhE;
      else L.fuel += pr.fuelMWhTh * fuelPrice(ctx, t.fuel) * (t.fuel === 'gas' ? gasEsc : 1);
      scope1 += pr.fuelMWhTh * fuelEF(t.fuel);
    }
    // Cost of curtailing customer IT (demand flexibility, §5.3), on all curtailed energy.
    L.flex += (d.flexMWh || 0) * (inputs.load.flexCostPerMWh || 0);
    const itShare = itShareYear(y);
    if (testRun && itShare > 0) {
      L.testRun += itShare * testRun.fuelMWhTh * fuelPrice(ctx, testRun.fuel);
      scope1 += itShare * testRun.fuelMWhTh * fuelEF(testRun.fuel);
    }
    L.grid += (d.gridCost + d.ppaNetworkCost) * elecEsc; // network/non-commodity adder also applies to PPA energy over the grid, escalated the same way (known issue 2, work package 11)
    if (link) L.grid += (d.gridMWh || 0) * link;
    if (hedge) {
      L.ppa += d.ppaDeliveredMWh * ppaPrice;
      const settlement = d.ppaUndeliveredSpotValue * elecEsc + d.ppaUndeliveredMWh * link - d.ppaUndeliveredMWh * ppaPrice;
      hedge.byYear.push(settlement);
      if (lossCounts && settlement < 0) { L.ppaLoss -= settlement; hedge.lossCounted -= settlement; hedge.lossCountedPV -= settlement * Math.pow(1 + r, -(y + 1)); }
      hedge.total += settlement;
      hedge.pv += settlement * Math.pow(1 + r, -(y + 1)); // discounted as opex (end of year)
      hedge.contractMWh += d.ppaContractMWh;
      hedge.deliveredMWh += d.ppaDeliveredMWh;
      hedge.undeliveredMWh += d.ppaUndeliveredMWh;
      hedge.limitedMWh += d.ppaLimitedMWh;
      hedge.mslBackMWh += d.ppaMslBackMWh || 0;
    }
    L.carbon += scope1 * cPrice;
    L.revenue += d.exportRevenue * elecEsc + (link ? (d.exportMWh || 0) * link * inputs.grid.exportFactor : 0);
    // Delivered energy: demand less unmet load and less IT load shed by flexibility (owner 2026-10-30, OPEN-QUESTIONS 113):
    // shed load is not supplied, as it is not for adequacy (OPEN-QUESTIONS 61).
    L.deliveredMWh += d.grossDemandMWh - d.unmetMWh - (d.flexMWh || 0);
    L.netDemandMWh += d.netDemandMWh;
    L.unmetMWh += d.unmetMWh;
    L.scope1T += scope1;
    const s2loc = (d.gridCarbonT + d.ppaCarbonT) * df;
    L.scope2LocT += s2loc;
    const imported = d.gridMWh + d.ppaDeliveredMWh;
    L.scope2MktT += imported > 0 ? s2loc * Math.max(0, 1 - d.ppaContractMWh / imported) : 0;
    L.cfeMWh += d.cfeMWh;
  }
  return hedge;
}

// Yearly grid charges per MW and per site, and Germany's flat-load discount (work package 24, OPEN-QUESTIONS 160–165,
// 203, 216, 217): charged on the option's own contracted grid MW, month by month, while it has a connection;
// escalated like the grid price. The discount is a credit on Germany's network part only.
function bookYearlyGridCharges({ ctx, v, inputs, N, ledger, dispYear, elecEscAt }) {
  const gf = ctx.gridFixed || (ctx.baseCtx && ctx.baseCtx.gridFixed);
  if (!gf || !(gf.on || gf.discount) || v.C1 === 'islanded' || !(contractLimit(inputs, v.C1) > 0)) return;
  const contracted = contractedCap(ctx, v.C1);
  for (let y = 0; y < N; y++) {
    let mwMonths = 0, connMonths = 0;
    for (let m = y * 12; m < y * 12 + 12 && m < contracted.length; m++) if (contracted[m] > 0) { mwMonths += contracted[m]; connMonths++; }
    let amount = 0;
    const perMWYear = gf.on ? (gf.perMW || 0) * mwMonths / 12 : 0;
    if (gf.on) amount += perMWYear + (gf.lumpSum || 0) * connMonths / 12;
    if (gf.discount && !ctx.adderEntered) {
      const d = dispYear(y);
      const f = deDiscountFactor(d.gridPeakMW > 0 ? d.gridMWh / d.gridPeakMW : 0, d.gridMWh);
      if (f < 1) amount -= (1 - f) * (gf.on ? d.gridMWh * DE_DISCOUNT.networkEnergyPerMWh + perMWYear : d.gridMWh * DE_DISCOUNT.networkPerMWhFlat);
    }
    ledger[y].gridFixed += amount * elecEscAt(y);
  }
}

// A nearby renewable plant (C23, work package 33, OPEN-QUESTIONS 195, 243): bought (purchase price in year 0, its own
// fixed O&M), leased (rent per MW a month) or a supply contract (price per MWh taken); through the grid the per-MWh
// grid adder is paid on what the campus takes; the campus keeps the share entered of the surplus the plant sells.
function bookNearbyRenewablePlant({ ctx, sz, N, ledger, addCapex, dispYear, elecEscAt }) {
  const plant = sz.renewPlant;
  if (!plant) return null;
  const c = plant.cand;
  const fomTech = plant.profile === 'solar' ? TECH.solarGround : TECH.wind;
  const share = Math.max(0, Math.min(100, c.share[plant.mode] || 0)) / 100;
  const info = { name: c.name, mode: plant.mode, mw: plant.mw, route: plant.route, outMWh: 0, usedMWh: 0, surMWh: 0, cost: 0, revenue: 0, capex: 0, price: null };
  if (plant.mode === 'buy') {
    info.capex = c.buy.pricePerMW * plant.mw;
    addCapex(`Nearby renewable plant bought (${c.name})`, 0, info.capex, 0);
  }
  for (let y = 0; y < N; y++) {
    const months = monthsInYear(y, plant.availM, plant.endM);
    if (!months) continue;
    const d = dispYear(y);
    const elecEsc = elecEscAt(y);
    const L = ledger[y];
    let cost;
    if (plant.mode === 'contract') {
      const price = c.contract.method === 'market' ? avgWholesale(ctx) * elecEsc + (c.contract.adder || 0) : c.contract.price || 0;
      if (y === 0) info.price = price;
      cost = (d.nrUsedMWh || 0) * price;
      L.contract += cost;
    } else if (plant.mode === 'lease') {
      cost = (c.lease.perMWMonth || 0) * plant.mw * months;
      L.rental += cost;
    } else {
      cost = (fomTech.p.fomPerKW || 0) * 1000 * plant.mw * (months / 12);
      L.fom += cost;
    }
    if (plant.route === 'grid') {
      const adder = (d.nrUsedMWh || 0) * ctx.priceAdder * elecEsc;
      L.grid += adder;
      cost += adder;
    }
    const surplusValue = c.surplusPrice != null ? (d.nrSurMWh || 0) * c.surplusPrice * elecEsc : (d.nrSurValue || 0) * elecEsc;
    const revenue = share * surplusValue;
    L.revenue += revenue;
    info.outMWh += d.nrOutMWh || 0; info.usedMWh += d.nrUsedMWh || 0; info.surMWh += d.nrSurMWh || 0; info.cost += cost; info.revenue += revenue;
  }
  return info;
}

// Uses C and D of a nearby plant (work package 29, OPEN-QUESTIONS 177–178, 180, 188–191): the plant keeps selling the
// capacity the campus holds and does not use, at one flat price (the year's average grid wholesale price unless
// entered, no export factor), whenever that price beats its running cost; the campus keeps the share the engineer set
// for the use (blank = 0 %). Standby income: €/MW a year on the MW the campus holds (the €/MWh when called is not
// modelled: the hours the plant is called are not known; OPEN-QUESTIONS 239).
function bookPlantIncome({ ctx, sz, inputs, N, ledger, dispYear, elecEscAt }) {
  const plantIncome = [];
  for (const role of [sz.prime, sz.bridge]) {
    if (!role || !role.tech) continue;
    const t = TECH[role.tech];
    if (!t || !t.existingPlant || t.plantKey === 'manual') continue;
    const cand = plantCandidates(inputs).all.find((c) => c.id === t.plantKey);
    if (!cand || !cand.uses) continue;
    const { surplus, standby } = cand.uses;
    const mode = t.contract ? 'contract' : t.bought ? 'buy' : 'lease';
    const share = Math.max(0, Math.min(100, surplus.share[mode] || 0)) / 100;
    const standbyPerMWYear = standby.perMWYear || 0;
    if (!(share > 0) && !(standbyPerMWYear > 0)) continue;
    const capMW = Math.min(role.mw, surplus.exportMW != null ? surplus.exportMW : role.mw);
    const cost = t.contract ? contractPrice(ctx, t) : plantMarginalCost(ctx, { tech: role.tech, fuel: t.fuel, eff: t.p.eff });
    const info = { name: t.name, mode, share, capMW, cost, standbyPerMWYear, surplusMWh: 0, revenue: 0, standby: 0 };
    for (let y = 0; y < N; y++) {
      const months = monthsInYear(y, role.availMonth, role.endMonth ?? t.p.endM ?? Infinity);
      if (!months) continue;
      const usedMWh = dispYear(y).plants.filter((x) => x.tech === role.tech).reduce((a, x) => a + x.mwh, 0);
      const price = (surplus.price != null ? surplus.price : avgWholesale(ctx)) * elecEscAt(y);
      const surplusMWh = Math.max(0, capMW * 8760 * (months / 12) - usedMWh);
      const margin = price > cost ? (price - cost) * surplusMWh * share : 0;
      const standbyIncome = standbyPerMWYear * role.mw * (months / 12);
      ledger[y].revenue += margin + standbyIncome;
      info.surplusMWh += price > cost ? surplusMWh : 0;
      info.revenue += margin;
      info.standby += standbyIncome;
    }
    plantIncome.push(info);
  }
  return plantIncome;
}

// Great Britain's proposed Data Centre Commitment Fee (OPEN-QUESTIONS 199, 206–209): a deposit paid on day 1 and
// returned as the contracted grid capacity it was paid for becomes available; booked in its own ledger column, at the
// start of each year like capex, so its only cost is the money tied up. Null when not ticked or outside Great Britain.
function bookGbFee({ ctx, v, inputs, N, r, ledger }) {
  if (ctx.country !== 'GB' || !inputs.grid.gbFeeInclude) return null;
  const perMW = Number(inputs.grid.gbFeePerMW);
  if (!(perMW > 0)) return { applies: false, reason: `Data Centre Commitment Fee ticked but no fee entered: nothing is charged (the field starts blank; Ofgem proposed £${GB_FEE.rangeGBP[0].toLocaleString('en-GB')} to £${GB_FEE.rangeGBP[1].toLocaleString('en-GB')} per MW, OPEN-QUESTIONS 206)` };
  const contracted = v.C1 === 'islanded' ? [0] : contractedCap(ctx, v.C1);
  let mw = 0;
  for (const x of contracted) if (x > mw) mw = x;
  if (mw < GB_FEE.thresholdMW) return { applies: false, reason: `Data Centre Commitment Fee ticked: not charged, because this option contracts ${Math.round(mw)} MW, below Ofgem's proposed threshold of ${GB_FEE.thresholdMW} MW (OPEN-QUESTIONS 238)` };
  const deposit = perMW * mw;
  ledger[0].deposit += deposit;
  let returnedMW = 0;
  for (let m = 0; m < contracted.length; m++) {
    const step = Math.max(0, Math.min(contracted[m], mw) - returnedMW);
    if (step > 1e-9) { ledger[Math.min(N, yearOfMonth(m))].deposit -= perMW * step; returnedMW += step; }
  }
  let pvCost = 0;
  for (let y = 0; y <= N; y++) pvCost += ledger[y].deposit * Math.pow(1 + r, -y);
  return { applies: true, perMW, mw, deposit, pvCost };
}

// ---------------------------------------------------------------------------
// Carbon and water (§9.6)
// ---------------------------------------------------------------------------
export function carbon(ctx, sz, eco, disp) {
  const L = eco.ledger;
  let s1 = 0, s2l = 0, s2m = 0, del = 0, cfe = 0, net = 0;
  for (let y = 0; y < ctx.inputs.economics.periodYears; y++) {
    s1 += L[y].scope1T; s2l += L[y].scope2LocT; s2m += L[y].scope2MktT; del += L[y].deliveredMWh; cfe += L[y].cfeMWh; net += L[y].netDemandMWh;
  }
  const loc = del > 0 ? ((s1 + s2l) / del) * 1000 : 0; // t/MWh -> g/kWh
  const mkt = del > 0 ? ((s1 + s2m) / del) * 1000 : 0;
  const cfePct = net > 0 ? cfe / net : 0;
  // Water on steady-state year IT energy (work package 20, OPEN-QUESTIONS 134): from the entered WUE (litres per kWh of
  // IT); left blank, water is not reported (null).
  const ssd = disp.years[disp.years.length - 1];
  const wueIn = ctx.inputs.load.wue;
  const wue = wueIn == null || wueIn === '' || !Number.isFinite(Number(wueIn)) ? null : Number(wueIn);
  const waterM3 = wue == null ? null : (wue * ssd.itMWh * 1000) / 1000;
  return {
    locationG: loc, marketG: mkt, cfePct, scope1T: s1, scope2LocT: s2l, scope2MktT: s2m,
    scope1Annual: s1 / ctx.inputs.economics.periodYears, scope2LocAnnual: s2l / ctx.inputs.economics.periodYears,
    trajectory: L.slice(0, ctx.inputs.economics.periodYears).map((x) => x.scope1T + x.scope2LocT),
    wue, waterM3,
  };
}

// ---------------------------------------------------------------------------
// Resilience check (§9.7): requirement, not score.
// ---------------------------------------------------------------------------
const TOPO_RANK = { N: 0, 'N+1': 1, catcher: 1, '2N': 2 };
export function resilience(ctx, v, sz) {
  ctx = ctxFor(ctx, v, sz); // the option's own context: a taken-over grid connection (work package 19), its own building dates (realism rebuild)
  const req = ctx.inputs.requirements;
  const items = [];
  const flags = [];
  const crit = sz.criticalMW;
  let firmMW = 0;
  const parts = [];
  let gasDependent = false;
  let nonGasFirm = 0; // firm capacity that does not burn gas (known issue 10)
  const bs = ctx.inputs.requirements.blockSize;
  // Backup gensets at topology after removing redundant units
  if (sz.backup.tech) {
    const t = TECH[sz.backup.tech];
    const nCap = sz.backup.nUnits * t.p.unitMW;
    firmMW += nCap;
    parts.push(`${sz.backup.nUnits} × ${t.p.unitMW} MW ${choiceLabel('C5', v.C5)} = ${nCap.toFixed(1)} MW (redundant units removed)`);
    if (t.fuel === 'gas') gasDependent = true; else nonGasFirm += nCap;
  }
  // Retained bridging plant (on site after grid arrives)
  // A leased existing plant is never the campus's standby (rule (m), OPEN-QUESTIONS 79): kept as prime it does not count
  // as backed load (known issue 33, Opus review of package 19, finding 22).
  const bridgeRetained = sz.bridge && (v.C1 === 'islanded' || (v.C1 === 'bridge' && v.C3 !== 'remove')) && !(TECH[sz.bridge.tech].existingPlant && TECH[sz.bridge.tech].lease);
  if (bridgeRetained && sz.bridge.fuelMonth !== Infinity) {
    const cap = sz.bridge.nUnits * sz.bridge.unitMW;
    firmMW += cap;
    parts.push(`retained bridging ${TECH[sz.bridge.tech].name} ${cap.toFixed(1)} MW (redundant units removed)`);
    if (TECH[sz.bridge.tech].fuel === 'gas') gasDependent = true; else nonGasFirm += cap;
  }
  // Firm prime. A leased or contracted existing plant is never the campus's standby in this role either (known issue
  // 39, fixed with the realism rebuild of 2026-11-11; rule (m), OPEN-QUESTIONS 79).
  const primeLeasedExisting = sz.prime && TECH[sz.prime.tech].existingPlant && TECH[sz.prime.tech].lease && realismOn(ctx.inputs);
  if (sz.prime && sz.prime.fuelMonth !== Infinity && !primeLeasedExisting) {
    const n = TOPO_RANK[req.topology] >= 1 ? Math.max(0, sz.prime.units - Math.ceil(sz.prime.units / bs)) : sz.prime.units;
    const cap = n * sz.prime.unitMW;
    firmMW += cap;
    parts.push(`firm prime ${TECH[sz.prime.tech].name} ${cap.toFixed(1)} MW (redundant units removed)`);
    if (TECH[sz.prime.tech].fuel === 'gas') gasDependent = true; else nonGasFirm += cap;
  }
  // BESS energy for its duration (counted only against ride-through, see autonomy)
  const bessMW = sz.storage.mw + sz.backup.bessMW;
  if (bessMW > 0) {
    parts.push(`BESS ${bessMW.toFixed(1)} MW for ${(((sz.storage.mwh + sz.backup.bessMWh) / bessMW) || 0).toFixed(1)} h`);
    firmMW += bessMW;
  }

  const backedOK = firmMW + 1e-9 >= crit;
  items.push({ item: 'Backed load', ok: backedOK, text: `${parts.join(' + ') || 'no on-site firm capacity'} → ${firmMW.toFixed(1)} MW firm vs ${crit.toFixed(1)} MW critical load` });
  if (!backedOK) flags.push(flag('res-backed', 'major', 'Resilience', `Requirement not met: backed load ${firmMW.toFixed(1)} MW < ${crit.toFixed(1)} MW critical load`));

  // Topology
  let topoOK;
  if (v.C5 !== 'none' && v.C5 !== 'retained' && v.C6 !== NA) {
    topoOK = TOPO_RANK[v.C6] >= TOPO_RANK[req.topology];
    items.push({ item: 'Topology', ok: topoOK, text: `${v.C6} vs ${req.topology} required` });
    if (!topoOK) flags.push(flag('res-topology', 'major', 'Resilience', `Requirement not met: backup topology ${v.C6} < ${req.topology} required`));
  } else if (v.C5 === 'retained' && sz.bridge && TECH[sz.bridge.tech].existingPlant) {
    // A bought existing plant kept as the backup (work package 19, OPEN-QUESTIONS 122) has only the plant's units: its
    // units against those the required topology needs (Opus review of package 19, finding 2).
    const nCrit = Math.ceil(crit / sz.bridge.unitMW - 1e-9);
    const B = Math.ceil(nCrit / bs);
    const need = req.topology === 'N' ? nCrit : req.topology === '2N' ? 2 * nCrit : req.topology === 'catcher' ? nCrit + Math.ceil(B / (req.catcherN || 1)) : nCrit + B;
    topoOK = sz.bridge.units >= need;
    items.push({ item: 'Topology', ok: topoOK, text: `retained ${TECH[sz.bridge.tech].name}: ${sz.bridge.units} unit${sz.bridge.units === 1 ? '' : 's'} vs ${need} for ${req.topology}` });
    if (!topoOK) flags.push(flag('res-topology', 'major', 'Resilience', `Requirement not met: the retained existing plant has ${sz.bridge.units} unit${sz.bridge.units === 1 ? '' : 's'} of ${Math.round(sz.bridge.unitMW)} MW; ${req.topology} needs ${need}`));
  } else if (v.C5 === 'retained') {
    items.push({ item: 'Topology', ok: true, text: 'Retained bridging plant sized N+1 per block of ' + bs });
  }
  // An existing plant counted here stops within the evaluation period: from then on it backs up nothing
  // (work package 19, Opus review finding 2).
  {
    const period = ctx.inputs.economics.periodYears * 12;
    const ending = [bridgeRetained ? sz.bridge : null, sz.prime].filter((p) => p && TECH[p.tech].existingPlant && p.endMonth < period);
    for (const p of ending) {
      // Only when the rest of the backed load falls short without it.
      const part = p === sz.prime ? (TOPO_RANK[req.topology] >= 1 ? Math.max(0, p.units - Math.ceil(p.units / bs)) : p.units) * p.unitMW : p.nUnits * p.unitMW;
      if (firmMW - part + 1e-9 >= crit) continue;
      if (p === sz.bridge && sz.replacementBackup) {
        const rb = sz.replacementBackup;
        items.push({ item: 'Backup after the plant stops', ok: rb.nUnits * rb.unitMW + 1e-9 >= crit, text: `${rb.units} × ${rb.unitMW} MW ${TECH[rb.tech].name} from month ${rb.fromMonth} (OPEN-QUESTIONS 129)` });
        continue;
      }
      items.push({ item: 'Backup after the plant stops', ok: false, text: `${TECH[p.tech].name} stops in month ${p.endMonth}` });
      flags.push(flag('res-plant-ends', 'major', 'Resilience', `Requirement not met from month ${p.endMonth} (${addMonths(ctx.inputs.project.analysisStart, p.endMonth)}): ${TECH[p.tech].name}, counted in the backed load, stops then, and no other plant takes its place (none is costed)`));
    }
  }

  // Autonomy
  // Autonomy: fuel-based firm capacity (excluding BESS) that alone covers the critical load sets autonomy;
  // otherwise stored BESS energy at critical load.
  const fuelFirm = firmMW - bessMW;
  let autonomyH;
  if (fuelFirm + 1e-9 >= crit && sz.backup.tech && TECH[sz.backup.tech].fuel !== 'gas') autonomyH = sz.backup.autonomyH;
  else if (fuelFirm + 1e-9 >= crit && v.C5 === 'retained' && bridgeRetained && ['diesel', 'hvo'].includes(TECH[sz.bridge.tech].fuel)) autonomyH = sz.backup.autonomyH;
  else if (fuelFirm + 1e-9 >= crit && gasDependent) autonomyH = Infinity;
  else autonomyH = bessMW > 0 && crit > 0 ? (sz.storage.mwh + sz.backup.bessMWh) / crit : 0;
  const autOK = autonomyH + 1e-9 >= req.autonomyH;
  items.push({ item: 'Autonomy', ok: autOK, text: autonomyH === Infinity ? `gas network (unlimited if the network stays available) vs ${req.autonomyH} h required` : `${autonomyH.toFixed(0)} h vs ${req.autonomyH} h required` });
  if (!autOK) flags.push(flag('res-autonomy', 'major', 'Resilience', `Requirement not met: autonomy ${autonomyH.toFixed(0)} h < ${req.autonomyH} h required`));

  // Work package 50 (decision 16): losing any one supply, in every month from the first building (supplyloss.js). No
  // test where the engineer asks for no backed load.
  let bySupply = null;
  if (realismOn(ctx.inputs) && req.backedPct > 0 && crit > 0) {
    bySupply = supplyLoss(supplySources(ctx, v, sz));
    for (const L of bySupply.losses) {
      const name = SUPPLY_NAMES[L.supply];
      const when = L.ok ? '' : lossMonths(L, ctx.nMonthsTimeline);
      items.push({ item: `Loss of ${name}`, ok: L.ok, text: L.ok
        ? `other plant covers the critical load in every month (tightest month ${L.month}: ${L.coveredMW.toFixed(1)} MW for ${L.criticalMW.toFixed(1)} MW)`
        : `${L.shortMW.toFixed(1)} of ${L.criticalMW.toFixed(1)} MW critical load not covered, ${when}` });
      if (!L.ok) flags.push(flag('res-supply', 'major', 'Resilience', `Requirement not met: losing ${name} leaves ${Math.round(L.shortMW).toLocaleString('en-GB')} of ${Math.round(L.criticalMW).toLocaleString('en-GB')} MW of critical load with no power, ${when}. Plant that runs on ${L.supply === 'grid' ? 'the grid' : L.supply} cannot be its own standby`, { supply: L.supply, value: L.shortMW, threshold: L.criticalMW }));
    }
  }

  // Islanding
  if (req.islanding === 'Yes') {
    let onsite = 0;
    if (sz.prime && sz.prime.fuelMonth !== Infinity) onsite += sz.prime.mw;
    if (bridgeRetained && sz.bridge.fuelMonth !== Infinity) onsite += sz.bridge.mw;
    const ok = onsite >= crit;
    items.push({ item: 'Islanding', ok, text: `on-site firm supply ${onsite.toFixed(1)} MW vs ${crit.toFixed(1)} MW critical load` });
    if (!ok) flags.push(flag('res-island', 'major', 'Resilience', 'Requirement not met: islanding'));
  }

  // Raised only when the critical load cannot be met without gas-fired plant (known issue 10, work package 11,
  // 2026-10-24); before, any gas plant counted in the backed load raised it, even when liquid-fuel gensets alone covered it.
  const gasFlag = gasDependent && nonGasFirm + 1e-9 < crit;
  if (gasFlag) flags.push(flag('res-gas', 'minor', 'Resilience', `Backup depends on gas network availability during a grid outage: plant that does not burn gas covers ${nonGasFirm.toFixed(1)} of ${crit.toFixed(1)} MW critical load`));
  if (v.C5 === 'bessUps') flags.push(flag('res-bessups', 'minor', 'Resilience', 'BESS-augmented UPS is an emerging approach; redundancy covered by BESS for its duration only'));
  if (v.C5 === 'none') flags.push(flag('res-none', 'major', 'Resilience', 'No backup power technology selected'));
  if (v.C5 === 'dieselPrime') void 0;
  // C5 = None always fails (unchanged behaviour), and the failing item is now named (§9.7). Before
  // this fix, an islanded option with C5 = None whose retained plant covered the critical load was
  // "Does not meet" with no failing item. See BUILD-NOTES "Resilience check fix".
  if (v.C5 === 'none') items.push({ item: 'Backup technology', ok: false, text: 'none selected (C5 = None); on-site plant counted above is not a designated backup' });

  const fail = items.some((i) => !i.ok);
  const status = fail ? 'Does not meet' : (gasFlag || v.C5 === 'bessUps') ? 'Meets with flags' : 'Meets';
  const failing = items.filter((i) => !i.ok).map((i) => i.item);
  return { status, items, flags, firmMW, nonGasFirmMW: nonGasFirm, gasDependent, autonomyH, failing, ...(bySupply ? { bySupply } : {}) };
}

// ---------------------------------------------------------------------------
// Flags (§15) and deliverability (§9.9)
// ---------------------------------------------------------------------------
// Expected grid connection charge (OPEN-QUESTIONS 50): the standard rate per MW for the voltage band × the contracted
// capacity at full connection. Shown next to the input for reference; never used unless the engineer enters it.
export function expectedConnectionCharge(inputs, C1 = 'wait', band = null) {
  const g = inputs.grid;
  const mw = Math.min(Number(g.fullMW) || 0, contractLimit(inputs, C1));
  const sp = TECH.substation.p;
  const b = band || (mw < sp.bandMvMaxMW ? 'mv' : mw <= sp.bandHvMaxMW ? 'hv' : 'ehv');
  const rate = sp[`connCapexPerMW_${b}`];
  return { mw, band: b, rate, amount: mw * rate };
}

function optionFlags(ctx, v, sz, disp, ttp, eco, carb, res) {
  ctx = ctxFor(ctx, v, sz); // the option's own context: a taken-over grid connection (work package 19), its own building dates (realism rebuild)
  const inputs = ctx.inputs;
  const flags = [...res.flags];
  // Roof area for PV larger than the free roof (OPEN-QUESTIONS 53): flagged, never reduced (principle 5).
  if (sz.roofPvOverFreeM2 > 0) flags.push(flag('solar-roof-area', 'minor', 'Technology', `Roof area for PV (${Math.round(inputs.site.pvRoofM2).toLocaleString('en-GB')} m²) is ${Math.round(sz.roofPvOverFreeM2).toLocaleString('en-GB')} m² more than the free roof after roof plant; rooftop PV is sized on the entered area`, { value: sz.roofPvOverFreeM2 }));

  // Power adequacy first (OPEN-QUESTIONS 38–40): one flag that says why an option is not adequate. It ranks the
  // option below every adequate one (scoring.js); the grid flags below give the detail.
  const adq = adequacyOf(disp, ttp, unmetSummary(disp));
  if (!adq.adequate) flags.push(flag('adequacy-short', 'major', 'Adequacy', adequacyText(adq), { value: adq.unmetMWh }));

  flags.push(...gridFlags(ctx, v, sz, disp, eco));
  flags.push(...permittingFlags(ctx, v, sz, disp));
  flags.push(...fuelFlags(ctx, v, sz, disp, carb));
  flags.push(...targetFlags(ctx, ttp, eco, carb));
  flags.push(...technologyFlags(ctx, sz));
  flags.push(...existingPlantFlags(ctx, sz));
  flags.push(...plantContractFlags(ctx, sz));
  flags.push(...plantIncomeFlags(ctx, sz, eco));
  flags.push(...takeoverFlags(ctx));

  // Utilities near the site (work package 32, OPEN-QUESTIONS 222–225, 234–235): warnings only, in the agreed order.
  flags.push(flag('utilities-near', 'info', 'Site and utilities', `Utilities near the site (warnings only; no mapped distance changes a cost; check each with the local operators): ${utilitiesText(Number(ctx.inputs.project.lat), Number(ctx.inputs.project.lon))}`));
  // Ireland's large energy user policy (OPEN-QUESTIONS 198, 210–213): a minor flag on every Irish option, with the
  // de-rated plant test. Never hides, demotes or resizes an option.
  if (ctx.country === 'IE') flags.push(irelandFlag(ctx, v, sz));
  // Great Britain's proposed commitment fee (OPEN-QUESTIONS 199, 206–209).
  const fee = eco && eco.gbFee;
  if (fee) flags.push(flag('grid-gb-fee', 'minor', 'Grid', fee.applies
    ? `Data Centre Commitment Fee: €${Math.round(fee.perMW).toLocaleString('en-GB')} per MW × ${Math.round(fee.mw)} MW = €${(fee.deposit / 1e6).toFixed(1)} m paid on day 1, returned stage by stage as the grid capacity comes (cost: the money tied up, €${(fee.pvCost / 1e6).toFixed(1)} m at the discount rate). ${GB_FEE.source}. Ofgem's text returns the deposit at energisation in one sum; stage-by-stage return is not confirmed (OPEN-QUESTIONS 208)`
    : fee.reason, { value: fee.pvCost || 0 }));
  // Equipment (work package 36, OPEN-QUESTIONS 264, 265, 267, 268): needs SCR, step loads, fuel cells in Europe, the
  // engineer's equipment figures. Flags only.
  flags.push(...equipmentFlags(ctx, v, sz, disp, flag));
  // Site fit flags come from the layout (sitefit.js) and are added in the flags stage of the run.
  return flags;
}

function gridFlags(ctx, v, sz, disp, eco) {
  const inputs = ctx.inputs;
  const out = [];
  const unmetMWh = disp.years.reduce((s, y) => s + y.unmetMWh, 0);
  const unmetH = disp.years.reduce((s, y) => s + y.unmetHours, 0);
  const unmetPeak = disp.years.reduce((s, y) => Math.max(s, y.unmetPeakMW), 0);
  if (inputs.settings.gridHandling === 'unmet' && unmetMWh > 1e-6) {
    out.push(flag('grid-binding', 'major', 'Grid', `Grid capacity binding: ${unmetH.toLocaleString('en-GB')} h, ${Math.round(unmetMWh).toLocaleString('en-GB')} MWh unmet (peak ${unmetPeak.toFixed(1)} MW) over the ${disp.years.length} dispatched years`, { value: unmetMWh }));
  }
  const exMWh = disp.years.reduce((s, y) => s + y.exceedMWh, 0);
  if (exMWh > 1e-6) {
    const exH = disp.years.reduce((s, y) => s + y.exceedHours, 0);
    const exPk = disp.years.reduce((s, y) => Math.max(s, y.exceedPeakMW), 0);
    out.push(flag('grid-exceed', 'major', 'Grid', `Import exceeds grid capacity: peak ${exPk.toFixed(1)} MW, ${exH.toLocaleString('en-GB')} h, ${Math.round(exMWh).toLocaleString('en-GB')} MWh`, { value: exMWh }));
  }
  if (realismOn(inputs) && v.C1 !== 'islanded' && ctx.gridCharge) {
    const g = ctx.gridCharge, e1 = (x) => `€${x.toFixed(1)}`;
    out.push(flag('grid-charge-parts', 'info', 'Grid', g.separated
      ? `Charge on each MWh from the grid: ${e1(g.total)} = ${g.parts.map((p) => `${p.label.toLowerCase()} ${e1(p.value)}`).join(' + ')}.${g.text ? ` ${g.text}` : ''}`
      : `Charge on each MWh from the grid: ${e1(g.total)}. ${g.text}`, { value: g.total }));
    if (ctx.powerLink) out.push(flag('grid-price-link', 'minor', 'Grid', `Power price link on: the grid energy price moves with the gas and carbon paths by ${Math.round(ctx.powerLink.share * 100)} % of a gas-fired power station's running cost (${ctx.powerLink.entered ? 'entered' : 'judgement'}). Plant is still dispatched at the base prices.`));
  }
  if (inputs.grid.realPrices === true && realismOn(inputs) && v.C1 !== 'islanded') out.push(ctx.prof.realPrices
    ? flag('grid-real-prices', 'info', 'Grid', `${realPricesText(ctx.country)} set the hourly grid price; the windy and still days are those of the weather used`)
    : flag('grid-real-prices', 'minor', 'Grid', 'Real day-ahead prices are ticked, but there is no record for this country: the modelled pattern is used'));
  const st = eco.ppaHedge && eco.ppaHedge.strike;
  if (st) {
    const e1 = (x) => `€${x.toFixed(1)}/MWh`;
    out.push(flag('ppa-price', 'info', 'Grid', st.basis === 'entered' ? `PPA price: ${e1(st.value)} (entered), plus ${e1(PPA.shapingAdder)} to shape it`
      : `PPA price: ${e1(st.value)}, plus ${e1(PPA.shapingAdder)} to shape it. ${st.basis === 'country' ? `The figure for this country is ${e1(st.sourceValue)}` : `There is no figure for this country; the European index is ${e1(st.sourceValue)}`} (${st.source})${st.marketValue > st.sourceValue ? `; the same farm would earn ${e1(st.marketValue)} at the tool's own hourly prices${st.yearsFactor ? `, brought to the average power price of 2027 to 2036 in the same report (${e1(st.yearsPrice)})` : ''}, so that is used: no seller takes less than the market pays. Enter a quote to replace it` : ''}`, { value: st.value }));
  }
  if (sz.bridgeDropped) out.push(bridgeDroppedFlag(v, sz, inputs.project.analysisStart));
  if (sz.backup && sz.backup.orderAtRisk) out.push(flag('standby-at-risk', 'minor', 'Programme', `Standby gensets are ordered before their permit (${sz.backup.permitM} months): if the permit is refused or changed, the order is at risk`));
  out.push(...ppaHedgeFlags(eco.ppaHedge, inputs.economics.periodYears));
  if (sz.shortfallBess && !sz.shortfallBess.rechargeOK) out.push(flag('bess-recharge', 'minor', 'Grid', `Battery for the shortfall cannot recharge from the grid headroom on the design day from month ${sz.shortfallBess.failMonth}: it does not count as firm supply against the design load`));
  if (sz.storage.role === 'peakShave' && sz.storage.mw > 0 && disp.years.some((y) => y.designDayShortfall)) {
    out.push(flag('grid-bess-peakshave', 'minor', 'Grid', 'BESS peak-shave cannot hold import within grid capacity on the design day'));
  }
  // Grid connection charge left at its default 0 (work package 3, AC 18): flagged "assumed" on every grid-connected option.
  if (v.C1 !== 'islanded' && inputs.grid.fullMW > 0 && contractLimit(inputs, v.C1) > 0 && !(Number(inputs.grid.connectionCharge) > 0)) {
    const ex = expectedConnectionCharge(inputs, v.C1);
    out.push(flag('grid-charge-assumed', 'info', 'Grid', `Grid connection charge assumed €0 (the default, indicative — unverified); at the standard rate of €${Math.round(ex.rate / 1000)}k per MW (${ex.band.toUpperCase()}) the ${Math.round(ex.mw)} MW contracted would cost about €${(ex.amount / 1e6).toFixed(1)} m`, { value: ex.amount }));
  }
  if (v.C1 !== 'islanded') out.push(...gridChargeFlags(ctx, v, eco));
  for (const s of sz.grid.shortfalls) out.push(flag('grid-shortfall', 'info', 'Grid', `Grid shortfall at design load: up to ${s.mw.toFixed(1)} MW in months ${s.from}–${s.to}`));
  if (v.C1 === 'export' && inputs.grid.exportMW > 0) {
    const exp = disp.years.reduce((s, y) => s + y.curtailMWh, 0);
    if (exp > 1e-6) out.push(flag('grid-export', 'info', 'Grid', 'Surplus above export capacity is curtailed'));
  }
  return out;
}

// Why an option that chose a bridging plant buys none of it for the bridge (sizing.js bridgeDropped): its name is then the
// plain grid's (generator.js optionName), so the reason stands here.
function bridgeDroppedFlag(v, sz, start) {
  const d = sz.bridgeDropped, what = choiceLabel('C2', v.C2);
  const at = (m) => `${addMonths(start, m)} (month ${m})`;
  const kept = sz.bridge && sz.bridge.units > 0;
  const same = kept ? 'It is bought only for the shortfall that is left' : 'It is not bought, so this option gives the same result as the one that waits for the grid';
  const why = d.reason === 'late' ? `${d.readyMonth != null ? `could be ready in ${at(d.readyMonth)}, not before` : 'could not be ready before'} the grid's full connection in ${at(d.gridMonth)}, so there is nothing left for it to bridge`
    : d.reason === 'covered' ? 'has nothing to bridge: the campus\'s firm plant already carries the load before the grid'
      : 'is not needed: the grid carries every building from its start, so there is nothing for it to bridge';
  return flag('bridge-not-bought', 'info', 'Programme', `No bridge is bought. "${what}" ${why}. ${same}.`, { value: d.readyMonth ?? null });
}

// PPA volume not delivered physically (owner decision 2026-10-18): the flag explains the "PPA hedge (not counted)".
// Minor when part of it is limited by import capacity (§15 "PPA limited by import capacity"), info when it is only
// contracted volume above the residual load in the hour.
function ppaHedgeFlags(hd, periodYears) {
  const out = [];
  if (hd && hd.undeliveredMWh > 1e-6) {
    const lim = hd.limitedMWh;
    const above = Math.max(0, hd.undeliveredMWh - lim);
    const mwh = (x) => `${Math.round(x).toLocaleString('en-GB')} MWh`;
    const eur = (x) => `€${Number((Math.abs(x) / 1e6).toPrecision(3)).toLocaleString('en-GB')} m`;
    // The total and its present value can have opposite signs (early income, later small costs): the present value
    // then names its own sign (Opus review 2026-10-18; it was printed as an absolute value after the total's word).
    const word = (x) => (x >= 0 ? 'income' : 'cost');
    const pvText = word(hd.pv) === word(hd.total) ? `present value ${eur(hd.pv)}` : `present value a net ${word(hd.pv)} of ${eur(hd.pv)}`;
    // O3 (walkthrough 2026-10-21): two flags, each with its share of the undelivered volume (the shares add to 100 %).
    const share = (x) => (hd.undeliveredMWh > 0 ? (x / hd.undeliveredMWh) * 100 : 0);
    const pctTxt = (x) => `${share(x) < 0.01 && x > 0 ? share(x).toFixed(3) : share(x) < 1 ? share(x).toFixed(2) : share(x).toFixed(1)} %`;
    const counted = hd.lossCounted !== undefined;
    // The settlement is one figure for both parts of the undelivered volume: it is given once (finding B-17).
    const hedgeTxt = counted ? (hd.lossCounted > 0
      ? `The campus still pays for all the energy it cannot take: a loss of ${eur(hd.lossCounted)} over the period (present value ${eur(hd.lossCountedPV)}), counted in the LCOE, the NPV and the score. A year with a gain is not counted.`
      : 'Selling it on would bring no loss in any year. A gain is not counted in the LCOE, the NPV or the score.')
      : `Its settlement, a net ${word(hd.total)} of ${eur(hd.total)} (${pvText}), is reported as "PPA hedge (not counted)": it is not in the cost ledger, LCOE, NPV or score, because PPA settlement counts only on energy delivered over the grid connection.`;
    if (lim > 1e-6) out.push(flag('ppa-import-limited', 'minor', 'Grid',
      `PPA limited by import capacity: ${mwh(lim)} (${pctTxt(lim)} of the ${mwh(hd.undeliveredMWh)} undelivered) of contracted PPA volume over the ${periodYears}-year evaluation period could not be delivered because the grid connection was full. ${hedgeTxt}`,
      { value: lim, share: share(lim), hedge: hd.total }));
    if (above > 1e-6) out.push(flag('ppa-above-load', 'info', 'Grid',
      `PPA volume above the load: ${mwh(above)} (${pctTxt(above)} of the ${mwh(hd.undeliveredMWh)} undelivered) of contracted PPA volume over the ${periodYears}-year evaluation period exceeded the load still to serve in its hour${hd.mslBackMWh > 1e-6 ? ` (${mwh(hd.mslBackMWh)} of it because firm plant needed at its minimum stable load served that load instead)` : ''}. ${counted && lim > 1e-6 ? 'Its cost is part of the loss given with the energy the connection could not carry.' : hedgeTxt}`,
      { value: above, share: share(above), hedge: hd.total }));
  }
  return out;
}

function permittingFlags(ctx, v, sz, disp) {
  const inputs = ctx.inputs;
  const req = inputs.requirements;
  const permitSuffix = COUNTRIES[ctx.country].eu ? ` ${PERMIT_NOTE}` : ` ${PROXY_NOTE} ${PERMIT_NOTE}`;
  const out = [];
  // The same triggers set the permitting allowance in the programme (permitting.js, OPEN-QUESTIONS 45).
  const { combustion, thermal, fuelT, h2t } = permittingTriggers(sz, v, req);
  // Realism rebuild (OPEN-QUESTIONS 250): with standby gensets only, the 50 MW line is a standard consent of any large
  // campus (minor); with plant that runs it stays major. The fuel store line is a standard consent too.
  const routine = realismOn(inputs) && !(sz.consentFacts && sz.consentFacts.runningMWth > 0);
  if (thermal >= req.iedMWth) out.push(flag('permit-ied', routine ? 'minor' : 'major', 'Permitting', `Aggregated combustion thermal input ${Math.round(thermal)} MWth ≥ ${req.iedMWth} MWth (IED threshold).${permitSuffix}`, { permitting: true, value: thermal, threshold: req.iedMWth }));
  const mcp = combustion.filter((c) => c.unitMW / c.eff >= req.mcpMinMWth && c.unitMW / c.eff < req.mcpMaxMWth);
  if (mcp.length) out.push(flag('permit-mcp', 'minor', 'Permitting', `Individual combustion units of ${mcp.map((c) => `${(c.unitMW / c.eff).toFixed(1)} MWth (${c.name})`).join(', ')} are within ${req.mcpMinMWth}–${req.mcpMaxMWth} MWth (medium combustion plant rules).${permitSuffix}`, { permitting: true }));
  if (fuelT >= req.sevesoFuelT) out.push(flag('permit-seveso-fuel', realismOn(inputs) ? 'minor' : 'major', 'Permitting', `Hazardous substance storage above threshold: ${Math.round(fuelT).toLocaleString('en-GB')} t diesel/HVO ≥ ${req.sevesoFuelT.toLocaleString('en-GB')} t.${permitSuffix}`, { permitting: true }));
  if (sz.prime && sz.prime.tech === 'hydrogen') {
    out.push(flag('permit-h2', h2t >= req.sevesoH2t ? 'major' : 'minor', 'Permitting', `Hydrogen storage ${h2t.toFixed(0)} t on site${h2t >= req.sevesoH2t ? ` ≥ ${req.sevesoH2t} t (hazardous substance storage above threshold)` : ''}; large separation distances, hazardous-substance flag always raised.${permitSuffix}`, { permitting: true }));
  }
  // Permitting outlook (OPEN-QUESTIONS 46): one flag listing every held item, its outlook and its float. Minor when an
  // item is "unlikely" or not ready when first needed; info otherwise. Not a permitting flag for deliverability (it
  // restates the IED/Seveso flags above with timing), so it changes no score.
  if (sz.permitOutlook && sz.permitOutlook.length) {
    const worry = sz.permitOutlook.some((x) => x.outlook === 'unlikely' || (x.floatMonths != null && x.floatMonths < 0));
    const txt = sz.permitOutlook.map((x) => `${x.name} (${x.role === 'bridge' ? 'bridging' : x.role}; ${x.regimes.join(', ')}): ${x.outlook}; ready month ${x.readyMonth}${x.neededMonth == null ? '' : `, needed month ${x.neededMonth}, ${x.floatMonths >= 0 ? `${x.floatMonths} months' float` : `${-x.floatMonths} months late`}`}`).join('; ');
    out.push(flag('permit-outlook', worry ? 'minor' : 'info', 'Permitting', `Permitting outlook: ${txt}.${permitSuffix}`, { items: sz.permitOutlook.length }));
  }
  if (sz.windMW > 0 && v.C11 === 'fit') out.push(flag('permit-wind', 'major', 'Permitting', `Wind turbines on site (${sz.windTurbines} × tip height ${TECH.wind.p.tipHeightM} m): planning and aviation.${permitSuffix}`, { permitting: true }));
  const stacks = [];
  if (sz.prime && TECH[sz.prime.tech].p.stackM) stacks.push(TECH[sz.prime.tech].p.stackM);
  if (sz.bridge && TECH[sz.bridge.tech].p.stackM && (v.C1 === 'islanded' || v.C3 !== 'remove')) stacks.push(TECH[sz.bridge.tech].p.stackM);
  if (sz.backup.tech) stacks.push(TECH[sz.backup.tech].p.stackM);
  const maxStack = stacks.length ? Math.max(...stacks) : 0;
  if (maxStack > inputs.site.heightLimitM) out.push(flag('permit-stack', 'minor', 'Permitting', `Stack height ${maxStack} m above the ${inputs.site.heightLimitM} m height limit.${permitSuffix}`, { permitting: true }));
  const runOver = disp.years.some((y) => y.plants.some((p) => p.runHoursAboveLimit));
  if (runOver) out.push(flag('permit-runhours', 'minor', 'Permitting', `Run-hours above limit (${req.maxRunHours} h/yr).${permitSuffix}`, { permitting: true }));
  return out;
}

// Fuel and utilities
function fuelFlags(ctx, v, sz, disp, carb) {
  const inputs = ctx.inputs;
  const out = [];
  const usesGas = burnsGasOnSite(sz);
  // Work package 25 (OPEN-QUESTIONS 229, 232): the gas price's date and the published forecast it follows.
  if (usesGas && !Number.isFinite(inputs.economics.gasEscalation)) out.push(flag('fuel-gas-path', 'info', 'Fuel and utilities', `Gas price follows the published forecast (${GAS_PATH_SOURCE}): from €${ctx.gasCommodity.toFixed(1)}/MWh_th it falls to about €${(ctx.gasCommodity * gasPathFactor(ctx.baseYear)).toFixed(0)} in ${ctx.baseYear} and €${(ctx.gasCommodity * gasPathFactor(2030)).toFixed(0)} in 2030, far below the TTF price of November 2026 (€85.6/MWh), so gas gets cheaper over time in this model (OPEN-QUESTIONS 232)`));
  if (usesGas && !Number.isFinite(inputs.utilities.gasPrice) && typeof GAS_PRICE_WB === 'object' && ctx.gasCommodity === GAS_PRICE_WB.value) out.push(flag('fuel-gas-month', 'info', 'Fuel and utilities', `Gas commodity price €${GAS_PRICE_WB.value}/MWh_th: the World Bank "Natural gas, Europe" price for July 2026, the latest month read (later months exist and were not read); 2025 average €${GAS_PRICE_WB.avg2025} for comparison. Enter a current quote to replace it (OPEN-QUESTIONS 229)`));
  if (usesGas && inputs.utilities.gasAvailable === 'Unknown') out.push(flag('fuel-gas-unknown', 'minor', 'Fuel and utilities', 'Gas connection unconfirmed (gas availability "Unknown")'));
  if (usesGas && inputs.utilities.gasAvailable !== 'No') out.push(flag('fuel-gas-assumed', 'info', 'Fuel and utilities', 'Gas capacity and date assumed, not confirmed'));
  if (usesGas && inputs.utilities.gasAvailable === 'No') out.push(flag('fuel-gas-none', 'major', 'Fuel and utilities', 'Gas-using plant with gas availability "No": the plant does not run'));
  out.push(...basePriceFlags(ctx, sz, disp));
  const usesH2 = sz.prime && sz.prime.tech === 'hydrogen';
  if (usesH2 && inputs.utilities.hydrogenAvailable !== 'Yes') out.push(flag('fuel-h2-unavailable', 'major', 'Fuel and utilities', 'Hydrogen supply unavailable at current inputs'));
  if (usesH2 && inputs.utilities.hydrogenAvailable === 'Yes') out.push(flag('fuel-h2-assumed', 'minor', 'Fuel and utilities', 'Hydrogen supply assumed (date and price unconfirmed)'));
  if (typeof inputs.utilities.waterAvailable === 'number' && carb.waterM3 != null && carb.waterM3 / 365 > inputs.utilities.waterAvailable) out.push(flag('fuel-water', 'minor', 'Fuel and utilities', `Water use ${Math.round(carb.waterM3 / 365)} m³/day above availability`));
  if (v.C2 === 'dieselPrime') out.push(flag('fuel-diesel-prime', 'minor', 'Fuel and utilities', 'HVO-diesel prime bridging (flagged in §8 C2)'));
  // Work package 20 (OPEN-QUESTIONS 136): with the PUE entered directly, the split between cooling and other loads is not
  // known, so the CHP's recovered heat is not credited against mechanical cooling.
  if (sz.prime && sz.prime.tech === 'chp') out.push(flag('tech-chp-no-credit', 'info', 'Technology', 'Absorption-chiller credit not modelled: the PUE is entered directly, so the CHP\'s recovered heat is not credited against the cooling load'));
  return out;
}

// Known issue 52 (OPEN-QUESTIONS 287 (c), 2026-12-09): gas plant is dispatched at the base year's gas and carbon
// prices in every year while the ledger bills each year's own prices. The dispatch stays; the option says which way
// its plant's run hours, fuel and carbon would move with each year's prices (pricebias.js). A note: it changes no figure.
function basePriceFlags(ctx, sz, disp) {
  const out = [];
  for (const p of [sz.bridge, sz.hire, sz.prime]) {
    if (!p || !(p.mw > 0)) continue;
    let hours = 0;
    const roles = p !== sz.prime ? ['bridge', 'bridgeKept'] : ['prime'];
    for (const y of disp.years) for (const q of y.plants) if (q.tech === p.tech && roles.includes(q.role) && q.mwh > 0) hours = Math.max(hours, q.hours || 0);
    const b = hours > 0 ? priceBias(ctx, p.tech) : null;
    if (!b) continue;
    const t = TECH[p.tech];
    const eur = (x) => `€${Number(x.toPrecision(3)).toLocaleString('en-GB')}/MWh`;
    const last = disp.years[disp.years.length - 1];
    const gridG = last && last.gridMWh > 0 ? (last.gridCarbonT / last.gridMWh) * 1000 * decarbFactor(ctx.country, b.fromYear, ctx.baseYear) : null;
    const plantG = (fuelEF('gas') / t.p.eff) * 1000;
    const hoursDir = b.dir === 'upper' ? 'fewer' : 'more';
    // Fewer plant hours mean more grid energy: carbon falls when the grid emits less than the plant, and the other way.
    const carbonDir = b.dir === 'mixed' || gridG == null ? null : (b.dir === 'upper') === (gridG < plantG) ? 'upper' : 'lower';
    const est = (d) => (d === 'upper' ? 'an upper estimate' : d === 'lower' ? 'a lower estimate' : 'an estimate');
    const moveText = b.dir === 'mixed'
      ? `Against the grid it costs ${b.upFrom != null && b.downFrom != null ? `more than it was dispatched at in some years (from ${b.upFrom}) and less in others (from ${b.downFrom})` : b.upFrom != null ? `more than it was dispatched at in some years (from ${b.upFrom})` : `less than it was dispatched at in some years (from ${b.downFrom})`}, so its run hours (up to ${Math.round(hours).toLocaleString('en-GB')} h a year), its fuel and its carbon are estimates that could move either way`
      : `From ${b.fromYear} it costs ${b.dir === 'upper' ? 'more' : 'less'} against the grid than it was dispatched at${(b.dir === 'upper' ? b.downFrom : b.upFrom) != null ? ` (in some years ${b.dir === 'upper' ? 'less' : 'more'})` : ''}, so over the period it would run ${hoursDir} hours: its run hours (up to ${Math.round(hours).toLocaleString('en-GB')} h a year) and its fuel are ${est(b.dir)}, and its carbon is ${est(carbonDir)}${carbonDir ? ` (the grid it would ${b.dir === 'upper' ? 'use instead' : 'displace'} emits ${gridG < plantG ? 'less' : 'more'} than the plant, about ${Math.round(gridG)} against ${Math.round(plantG)} g/kWh in ${b.fromYear})` : ''}`;
    out.push(flag('dispatch-base-prices', 'info', 'Model', `${t.name} (${p === sz.prime ? 'firm' : 'bridging'}) is dispatched at the base year's gas and carbon prices in every year (running cost ${eur(b.mcDispatch)}), while the cost ledger bills each year's own prices (${eur(b.mcFirst)} in ${b.firstYear} to ${eur(b.mcLast)} in ${b.lastYear}). ${moveText}. Costs are billed at each year's prices (known issue 52)`, { tech: p.tech, dir: b.dir, carbonDir, hours }));
  }
  return out;
}

// Targets and ceilings
function targetFlags(ctx, ttp, eco, carb) {
  const req = ctx.inputs.requirements;
  const out = [];
  if (req.carbonTarget != null && carb.locationG > req.carbonTarget) out.push(flag('target-carbon', 'minor', 'Targets and ceilings', `Carbon target not met: ${carb.locationG.toFixed(0)} > ${req.carbonTarget} gCO₂e/kWh`));
  // Known issue 49: every building counts (the most delayed one, ttp.maxLate), not only the first and the last.
  const delay = Math.max(ttp.delayFirst, ttp.delayFull, ttp.maxLate || 0);
  if (delay > 0) out.push(flag('target-ttp', 'minor', 'Targets and ceilings', `Time-to-power target missed by ${delay} months${ttp.reachedFull ? '' : ttp.buildings ? ` (${ttp.buildings - ttp.powered} of ${ttp.buildings} buildings not built within ${ctx.nMonthsTimeline} months)` : ` (the supply does not carry the full design load within ${ctx.nMonthsTimeline} months)`}`));
  if (req.capexCeiling != null) {
    if (eco.capex > req.capexCeiling) out.push(flag('target-capex', 'minor', 'Targets and ceilings', 'Capex P50 above ceiling'));
    else if (eco.capexHigh > req.capexCeiling) out.push(flag('target-capex-p90', 'info', 'Targets and ceilings', 'Only capex high (P90 proxy) above ceiling'));
  }
  return out;
}

function technologyFlags(ctx, sz) {
  const out = [];
  const techs = [sz.prime, sz.bridge].filter(Boolean).map((p) => TECH[p.tech]);
  if (techs.some((t) => t.maturity === 'Nascent')) out.push(flag('tech-nascent', 'info', 'Technology', `Nascent technology in the option (${techs.filter((t) => t.maturity === 'Nascent').map((t) => t.name).join(', ')})`));
  if (sz.prime && sz.prime.availMonth > ctx.lastPhaseM) out.push(flag('tech-late', 'minor', 'Technology', `${TECH[sz.prime.tech].name}: earliest availability (month ${sz.prime.availMonth}) after the full-load target date (month ${ctx.lastPhaseM})`));
  return out;
}

// Euros in millions, for the flag texts of existing plant.
const eurM = (x) => `€${(x / 1e6).toFixed(x >= 1e8 ? 0 : 1)} m`;

// Existing gas plant near the site (work package 19, OPEN-QUESTIONS 116–122): where its values came from, when it
// stops, the takeover of its grid connection (an assumption until the country rules are researched), and common
// ownership when bought. Flags only: nothing is hidden, demoted or resized (principle 5).
function existingPlantFlags(ctx, sz) {
  const inputs = ctx.inputs;
  const ym = (m) => addMonths(inputs.project.analysisStart, m);
  const out = [];
  const cands = plantCandidates(inputs).all;
  const BASIS = { list: 'the bundled list', default: 'default', type: 'by type', entered: 'entered', none: 'not known' };
  for (const p of [sz.prime, sz.bridge]) {
    if (!p) continue;
    const t = TECH[p.tech];
    if (!t || !t.existingPlant) continue;
    const c = cands.find((x) => x.id === t.plantKey);
    if (c && !c.manual) {
      const b = c.basis;
      out.push(flag('plant-values', 'info', 'Existing plant', `${c.name} (${c.km.toFixed(1)} km): values from ${PLANT_SOURCE.credit} and defaults, to check with the plant's owner: ${Math.round(c.mw)} MW (${BASIS[b.mw]}) in ${c.units} units of ${Math.round(c.unitMW)} MW (${BASIS[b.units]}), first year ${c.firstYear ?? 'not known'} (${BASIS[b.firstYear]}), closure ${c.closeYear ?? 'not known'} (${b.closeYear === 'default' ? `default: ${PLANT_DEFAULTS.lifeYears} years after the first year${c.defaultPassed ? ', already passed, so treated as running with its closure unknown' : ''}` : BASIS[b.closeYear]}), efficiency ${Math.round(c.eff * 100)} % (${BASIS[b.eff]}); ${t.lease ? `lease €${c.leasePerKWMonth}/kW a month` : `bought${t.wholePlant ? ' whole' : c.manual ? '' : ' in part (assumes the owner sells only the units used)'} at €${c.buyPerKW}/kW plus €${c.refurbPerKW}/kW refurbishment, fixed O&M €${c.fomPerKW}/kW a year`}, connection to the campus ${eurM(c.linkCapex)} (${b.linkCapex === 'default' ? 'default: straight line × the cable rate' : BASIS[b.linkCapex]}).`, { plant: c.id }));
    }
    if (p.endMonth < inputs.economics.periodYears * 12) {
      const own = ctx.takeover && ctx.takeover.plant.id === t.plantKey;
      out.push(flag('plant-closes', 'minor', 'Existing plant', `${t.name} stops in month ${p.endMonth} (${ym(p.endMonth)})${own ? `, when the campus takes over its grid connection${t.lease ? '; assumed the owner keeps it running until then' : ''}` : ''}${p.endMonth <= p.availMonth ? ': it never supplies the campus' : '; from then on it supplies nothing, and nothing new is sized to replace it (see the adequacy and resilience flags)'}.`, { plant: t.plantKey, value: p.endMonth }));
    }
    if (t.bought) out.push(flag('plant-ownership', 'minor', 'Existing plant', `${t.name}: bought, it keeps its own permit and is not added to the campus's combustion total; one owner of neighbouring sites may be treated as one installation (a point for the permitting adviser). Screening flag, not a permitting determination.`, { plant: t.plantKey }));
  }
  return out;
}

// Work package 29 (OPEN-QUESTIONS 167, 169, 177–191): a plant's output may be committed elsewhere; the supply contract
// and the plant's other income, with their bases.
function plantContractFlags(ctx, sz) {
  const out = [];
  for (const role of [sz.prime, sz.bridge]) {
    const t = role && TECH[role.tech];
    if (!t || !t.existingPlant) continue;
    out.push(flag('plant-committed', 'minor', 'Existing plant', `${t.name}: its output may already be committed to another buyer (for example a long-term contract with the plant's other owner); confirm with the owner before relying on it (OPEN-QUESTIONS 169)`, { plant: t.plantKey }));
    if (t.contract) {
      const how = t.p.contractMethod === 'costPlus' ? `the plant's fuel, carbon and running cost plus a margin of €${t.p.contractMargin}/MWh` : t.p.contractMethod === 'market' ? `the grid's average wholesale price (one flat figure a year, not hourly: OPEN-QUESTIONS 239) ${t.p.contractAdder >= 0 ? 'plus' : 'less'} €${Math.abs(t.p.contractAdder)}/MWh` : `a fixed €${t.p.contractPrice}/MWh`;
      out.push(flag('plant-contract', 'info', 'Existing plant', `${t.name}: priced at ${how}, about €${contractPrice(ctx, t).toFixed(1)}/MWh in the first year; ${t.p.contractRoute === 'grid' ? `delivered through the public grid, so the grid's per-MWh adder (€${ctx.priceAdder.toFixed(1)}) is added; the contract's MW are not checked against the contracted grid capacity (OPEN-QUESTIONS 239), and the rule of 2026-10-18 applies (no benefit without physical delivery)` : 'delivered by private wire, outside the grid connection, so no grid charges apply; the wire is costed as the connection to the campus'} (OPEN-QUESTIONS 166–168)`, { plant: t.plantKey }));
    }
  }
  return out;
}

// Work package 33 (OPEN-QUESTIONS 195, 243): a nearby renewable plant on the country's profile, not its own output.
function plantIncomeFlags(ctx, sz, eco) {
  const out = [];
  const ri = eco && eco.renewInfo;
  if (ri) {
    const yrs = Math.max(1, ctx.inputs.economics.periodYears);
    const how = ri.mode === 'contract' ? `a supply contract at about €${(ri.price ?? 0).toFixed(1)}/MWh in the first year` : ri.mode === 'buy' ? `bought for €${(ri.capex / 1e6).toFixed(1)} m (${sz.renewPlant.cand.buy.basis}), with its own fixed O&M` : `leased at €${Math.round(sz.renewPlant.cand.lease.perMWMonth).toLocaleString('en-GB')} per MW a month`;
    out.push(flag('renew-plant', 'minor', 'Existing plant', `${ri.name}: ${how}, ${ri.route === 'grid' ? `through the public grid (the per-MWh grid adder, €${ctx.priceAdder.toFixed(1)}, is paid on what the campus takes; it uses import capacity)` : 'by private wire, outside the grid connection (no grid charges; the wire itself is not costed: OPEN-QUESTIONS 243)'}. Its output follows the country's typical ${sz.renewPlant.profile === 'flat' ? `flat profile at ${Math.round(sz.renewPlant.cf * 100)} % of capacity (hydro, judgement)` : `${sz.renewPlant.profile} profile`} scaled to ${Math.round(ri.mw)} MW, not this plant's own output: about ${(ri.outMWh / yrs / 1000).toFixed(0)} GWh a year, of which the campus takes ${(ri.usedMWh / yrs / 1000).toFixed(0)} GWh; the plant keeps selling the rest (the campus keeps ${Math.round((sz.renewPlant.cand.share[ri.mode] || 0))} %: €${(ri.revenue / 1e6).toFixed(1)} m over the period). Its output may already be committed to another buyer (OPEN-QUESTIONS 169, 195, 243)`));
  }
  for (const pi of (eco && eco.plantIncome) || []) {
    if (pi.share > 0) out.push(flag('plant-surplus', 'info', 'Existing plant', `${pi.name}: the plant keeps selling the ${Math.round(pi.capMW)} MW the campus holds and does not use, at one flat price a year (no export factor), when it beats its running cost (€${pi.cost.toFixed(1)}/MWh); the campus keeps ${Math.round(pi.share * 100)} % (entered): €${(pi.revenue / 1e6).toFixed(1)} m over the evaluation period (OPEN-QUESTIONS 177–190)`));
    if (pi.standbyPerMWYear > 0) out.push(flag('plant-standby', 'info', 'Existing plant', `${pi.name}: standby and flexibility income €${Math.round(pi.standbyPerMWYear).toLocaleString('en-GB')} per MW a year (entered): €${(pi.standby / 1e6).toFixed(1)} m over the evaluation period. Income per MWh when called is not modelled, since the hours called are not known (OPEN-QUESTIONS 191, 239)`));
  }
  return out;
}

// The takeover of a nearby plant's grid connection.
function takeoverFlags(ctx) {
  const k = ctx.takeover;
  if (!k) return [];
  const inputs = ctx.inputs;
  const ym = (m) => addMonths(inputs.project.analysisStart, m);
  const out = [];
  out.push(flag('plant-takeover-mode', 'info', 'Existing plant', k.add
    ? `The taken-over connection comes as well as the campus's new ${Math.round(inputs.grid.fullMW)} MW connection, which is paid for in full (OPEN-QUESTIONS 126)`
    : `The taken-over connection replaces ${Math.round(Math.min(k.mw, inputs.grid.fullMW))} MW of the campus's new connection from month ${k.month}: the new connection is ${Math.round(k.newMW)} MW, with its substation, charge and cable route reduced to match; the contracted capacity caps the new connection only (OPEN-QUESTIONS 126)`, { plant: k.plant.id }));
  out.push(flag('plant-takeover', 'major', 'Existing plant', `${k.plant.defaultPassed ? `${k.plant.name} has no closure date and its ${PLANT_DEFAULTS.lifeYears}-year default has passed: the date its connection comes free is a guess (OPEN-QUESTIONS 125). ` : ''}Grid connection taken over from ${k.plant.name}: ${Math.round(k.mw)} MW${k.mw + 1e-6 < k.offeredMW ? ` (of its ${Math.round(k.offeredMW)} MW, capped at the campus's design load)` : ''} from month ${k.month} (${ym(k.month)}), ${eurM(k.cost)} at €${Math.round(k.costPerMW / 1000)}k/MW. ${takeoverRule(ctx.country)} ${TAKEOVER_GENERAL} Size, date (${k.plant.takeoverLagMonths} months after the plant stops) and cost are judgement defaults (OPEN-QUESTIONS 120).`, { plant: k.plant.id, value: k.mw }));
  return out;
}

// The de-rated plant test of Ireland's policy (OPEN-QUESTIONS 198, 210–213). Import: the option's largest contracted
// grid MW over the study, in MVA at power factor 0.975 (212). Counted: plant the option runs as market plant (prime and
// retained bridging plant), its economic battery and its on-site solar and wind; standby gensets do not count (211).
function irelandFlag(ctx, v, sz) {
  const over = (ctx.inputs.ireland && ctx.inputs.ireland.derating) || {};
  const cc = v.C1 === 'islanded' ? [0] : contractedCap(ctx, v.C1);
  let impMW = 0; for (const x of cc) if (x > impMW) impMW = x;
  const imp = impMW / IE_POLICY.powerFactor;
  const parts = [];
  let derated = 0;
  const thermal = (p, label) => {
    if (!p || !(p.mw > 0)) return;
    const t = TECH[p.tech];
    if (!t || t.role === 'backup') return;
    const unit = p.unitMW || (t.p && t.p.unitMW) || p.mw;
    const f = ieGasFactor(unit, over);
    derated += p.mw * f; parts.push(`${label} ${Math.round(p.mw)} MW × ${f}`);
  };
  thermal(sz.prime, 'firm plant');
  if (sz.bridge && ['prime', 'split', 'gridServices'].includes(v.C3)) thermal(sz.bridge, 'retained bridging plant');
  if (sz.storage && sz.storage.mw > 0) { const h = sz.storage.mwh / sz.storage.mw; const f = ieStorageFactor(h, over); derated += sz.storage.mw * f; parts.push(`battery ${Math.round(sz.storage.mw)} MW (${h.toFixed(0)} h) × ${f}`); }
  const pv = (sz.solarRoofMWp || 0) + (sz.solarGroundMWp || 0);
  const fs = Number.isFinite(over.solar) ? over.solar : IE_POLICY.table.solar, fw = Number.isFinite(over.wind) ? over.wind : IE_POLICY.table.wind;
  if (pv > 0) { derated += pv * fs; parts.push(`solar ${pv.toFixed(1)} MWp × ${fs}`); }
  if (sz.windMW > 0) { derated += sz.windMW * fw; parts.push(`wind ${Math.round(sz.windMW)} MW × ${fw}`); }
  const applies = imp >= IE_POLICY.thresholdMVA;
  const ok = !applies || derated >= imp - 1e-6;
  const test = !applies ? `This option imports ${imp.toFixed(1)} MVA, below the 10 MVA threshold.`
    : `This option: import ${Math.round(impMW)} MW = ${imp.toFixed(1)} MVA at power factor ${IE_POLICY.powerFactor} (judgement, OPEN-QUESTIONS 212); de-rated plant ${derated.toFixed(1)} MW${parts.length ? ` (${parts.join('; ')})` : ' (none)'}: ${ok ? 'covers the import' : `short by ${(imp - derated).toFixed(1)} MW`}. Standby gensets do not count (OPEN-QUESTIONS 211). Factors: ${IE_POLICY.table.source}${Object.keys(over).length ? ', with the engineer\'s overrides' : ''}; ${IE_POLICY.table.note} Checked at full build, not year by year.`;
  return flag('ireland-leu', 'minor', 'Grid', `${IE_POLICY.text} ${test}`, { value: ok ? 0 : imp - derated, pass: ok });
}

// Every flag of an option as the run assembles it (run.js flags stage): the §15 flags above, the site-fit flags
// (sitefit.js; none carries permitting: true, so they never enter deliverability) and the data flag on every option
// (all defaults are C-tagged). Shared by the run and by evaluateOption (option.js), so both give the same list.
export function allOptionFlags(ctx, v, sz, disp, ttp, eco, carb, res, siteFit) {
  ctx = ctxFor(ctx, v, sz); // the option's own context: a taken-over grid connection (work package 19), its own building dates (realism rebuild)
  const flags = optionFlags(ctx, v, sz, disp, ttp, eco, carb, res);
  // Realism rebuild (OPEN-QUESTIONS 248; owner: "Building starts late, this will need to be highlighted though"): the
  // option's own building dates against the plan.
  if (sz.energise) {
    const en = sz.energise, allow = lateLineOf(ctx.inputs);
    const ym = (m) => addMonths(ctx.inputs.project.analysisStart, m);
    if (en.powered < en.buildings) flags.push(flag('not-built', 'major', 'Programme', `Powers ${en.powered} of ${en.buildings} buildings (${Math.round(en.poweredIT)} of ${Math.round(en.plannedIT)} MW IT): ${notBuiltText(en)}`, { value: en.poweredIT, threshold: en.plannedIT }));
    if (en.maxLate > 0) flags.push(flag('late-start', en.maxLate > allow ? 'major' : 'minor', 'Programme', `Late against the plan: ${lateBits(en, ym).join('; ')}${en.maxLate > allow ? `. Later than ${lateLineText(ctx.inputs)}: the months past it count for more in the score` : ''}`, { value: en.maxLate, threshold: allow }));
  }
  // Known issue 76: a bridge that leaves when the grid arrives is not counted against the permanent site. Say so when,
  // while it stands, it and the permanent plant together need more than the net site (land beside it, or a later
  // building plot, until it leaves). Information only: no condition, no tier change.
  const ar = sz.area;
  if (ar && ar.temporaryM2 > 0 && ar.netM2 > 0 && ar.landTakeM2 + ar.temporaryM2 > ar.netM2) {
    flags.push(flag('land-temporary', 'info', 'Site and utilities', `Temporary land: the bridging plant needs ${(ar.temporaryM2 / 1e4).toFixed(1)} ha while it stands; with the permanent buildings and plant (${(ar.landTakeM2 / 1e4).toFixed(1)} ha) that is ${((ar.landTakeM2 + ar.temporaryM2) / 1e4).toFixed(1)} ha against a net site of ${(ar.netM2 / 1e4).toFixed(1)} ha, so until it leaves it needs land beside the site or a building plot not yet in use. It is not counted against the permanent site.`));
  }
  if (siteFit) flags.push(...siteFit.flags);
  flags.push(flag('data-unverified', 'info', 'Data', 'Result depends on C-tagged (indicative — unverified) parameters and synthetic profiles'));
  // Assumed defaults (work package 2, AC 16): one info flag per key input not entered that the option uses.
  flags.push(...assumedFlags(ctx, v, sz, flag));
  return flags;
}

// Unmet load over the dispatched years (option summary and ranking-table column), shared by the run and option.js.
export function unmetSummary(disp) {
  return {
    mwh: disp.years.reduce((a, y) => a + y.unmetMWh, 0),
    hours: disp.years.reduce((a, y) => a + y.unmetHours, 0),
    peakMW: disp.years.reduce((a, y) => Math.max(a, y.unmetPeakMW), 0),
    longestH: disp.years.reduce((a, y) => Math.max(a, y.unmetLongestH || 0), 0),
    byYear: disp.years.map((y) => y.unmetMWh),
  };
}

const MATURITY = (id) => (TECH[id] ? TECH[id].maturity : 'Commercial');

export function deliverability(ctx, v, sz, disp, flags, siteFit = null) {
  const R = realismOn(ctx.inputs);
  if (R) ctx = ctxFor(ctx, v, sz);
  const P = ctx.inputs.deliverability;
  // Capacity shares
  const cap = [];
  if (sz.solarMWp > 0) cap.push(['solarGround', sz.solarMWp]);
  if (sz.windMW > 0) cap.push(['wind', sz.windMW]);
  if (sz.storage.mw > 0) cap.push(['bess', sz.storage.mw]);
  if (sz.prime) cap.push([sz.prime.tech, sz.prime.mw]);
  if (sz.bridge) cap.push([sz.bridge.tech, sz.bridge.mw]);
  if (sz.backup.tech) cap.push([v.C5 === 'bessUps' ? 'bessUps' : sz.backup.tech, sz.backup.mw + sz.backup.bessMW]);
  if (ctx.inputs.grid.fullMW > 0) cap.push(['substation', ctx.inputs.grid.fullMW]);
  const capTot = cap.reduce((s, c) => s + c[1], 0) || 1;
  const capShare = (mat) => cap.filter((c) => MATURITY(c[0]) === mat).reduce((s, c) => s + c[1], 0) / capTot;
  // Energy shares (steady-state year)
  const ss = disp.years[disp.years.length - 1];
  const en = [['substation', ss.gridMWh + ss.ppaDeliveredMWh], ['solarGround', ss.reUsedMWh]];
  for (const p of ss.plants) en.push([p.tech, p.mwh]);
  const enTot = en.reduce((s, e) => s + e[1], 0) || 1;
  const enShare = (mat) => en.filter((e) => MATURITY(e[0]) === mat).reduce((s, e) => s + e[1], 0) / enTot;
  const emerging = (capShare('Emerging') + enShare('Emerging')) / 2;
  const nascent = (capShare('Nascent') + enShare('Nascent')) / 2;
  const items = [];
  items.push({ item: 'Emerging technology share', value: emerging, points: -P.emergingPenalty * emerging });
  items.push({ item: 'Nascent technology share', value: nascent, points: -P.nascentPenalty * nascent });
  const majors = flags.filter((f) => f.permitting && f.severity === 'major').length;
  const minors = flags.filter((f) => f.permitting && f.severity === 'minor').length;
  if (!R) items.push({ item: `Permitting flags: ${majors} major, ${minors} minor`, value: majors + minors, points: -P.majorFlagPenalty * majors - P.minorFlagPenalty * minors });
  // Owner's decision, 2026-11-08 (OPEN-QUESTIONS 244): a held plant whose permit outlook is "unlikely" is penalised here,
  // so the score tells likely permits from unlikely ones. The outlook is still shown as its own flag.
  const unlikelyPermits = (sz.permitOutlook || []).filter((x) => x.outlook === 'unlikely' && x.regimes && x.regimes.length);
  if (unlikelyPermits.length && !R) items.push({ item: `Permit unlikely: ${unlikelyPermits.map((x) => x.name).join(', ')}`, value: unlikelyPermits.length, points: -P.unlikelyPermitPenalty * unlikelyPermits.length });
  const usesGas = burnsGasOnSite(sz);
  if (usesGas && ctx.inputs.utilities.gasAvailable === 'Unknown' && !R) items.push({ item: 'Gas used with availability "Unknown"', value: 1, points: -P.gasUnknownPenalty });
  if (sz.prime && sz.prime.tech === 'hydrogen') items.push({ item: 'Hydrogen fuel dependency', value: 1, points: -P.hydrogenPenalty });
  const techIds = new Set(cap.map((c) => c[0]).filter((id) => TECH[id] && TECH[id].p.procM !== undefined));
  const longLead = [...techIds].filter((id) => TECH[id].p.procM > P.leadTimeThresholdM);
  if (longLead.length) items.push({ item: `Procurement lead time > ${P.leadTimeThresholdM} months: ${longLead.map((id) => TECH[id].name).join(', ')}`, value: longLead.length, points: -P.leadTimePenalty * longLead.length });
  // Optional site-fit penalty (§9.9), off by default: only then does site fit enter the score, and the axis is
  // labelled "Deliverability (incl. site fit)". Site-fit flags never count as permitting flags above.
  // Backup pooled across the campus (OPEN-QUESTIONS 48): a client-perceived risk item, by default the penalty of a
  // minor permitting flag; the engineer can raise it to major (deliverability.pooledBackupRisk).
  if (v.C5a === 'pooled') {
    const major = P.pooledBackupRisk === 'major';
    items.push({ item: `Client-perceived risk: backup pooled across the campus (${major ? 'major' : 'minor'})`, value: 1, points: -(major ? P.majorFlagPenalty : P.minorFlagPenalty) });
  }
  const penaltyOn = !!P.siteFitPenalty;
  if (penaltyOn && siteFit && siteFit.status !== 'Fits') {
    const pts = siteFit.status === 'Does not fit' ? P.siteFitNoFitPenalty : P.siteFitFlagsPenalty;
    items.push({ item: `Site fit: ${siteFit.status} (optional site-fit penalty on)`, value: 1, points: -pts });
  }
  // Realism rebuild (OPEN-QUESTIONS 250): the buildability tests take the place of the count of permitting flags.
  if (R) {
    const b = buildabilityTests(ctx, v, sz, disp, flags);
    for (const u of b.unlikely) items.push({ item: `Unlikely: ${u.text}`, value: 1, points: -(u.points ?? P.unlikelyPenalty), kind: 'unlikely' });
    for (const c of b.conditions) items.push({ item: `Condition: ${c.text}`, value: 1, points: -(c.points ?? P.conditionPenalty), kind: 'condition' });
    const score = Math.max(0, Math.min(100, 100 + items.reduce((s, i) => s + i.points, 0)));
    // The tier as a flag of its own, so it is seen wherever flags are (once: the flags array is the option's).
    if (!flags.some((f) => f.id === 'tier-unlikely' || f.id === 'tier-conditions')) {
      if (b.tier === 'C') flags.push(flag('tier-unlikely', 'major', 'Buildability', `Unlikely to be built as it stands: ${b.unlikely.map((u) => u.text).join('; ')}`, { items: b.unlikely.length }));
      if (b.conditions.length) flags.push(flag('tier-conditions', 'minor', 'Buildability', `Depends on ${b.conditions.length} condition${b.conditions.length === 1 ? '' : 's'}: ${b.conditions.map((c) => c.text).join('; ')}`, { items: b.conditions.length }));
    }
    return { score, items, emergingShare: emerging, nascentShare: nascent, includesSiteFit: penaltyOn, buildability: true, tier: b.tier, tierText: TIER_TEXT[b.tier], unlikely: b.unlikely, conditions: b.conditions, standard: b.standard, nearLimits: b.nearLimits };
  }
  const score = Math.max(0, Math.min(100, 100 + items.reduce((s, i) => s + i.points, 0)));
  return { score, items, emergingShare: emerging, nascentShare: nascent, includesSiteFit: penaltyOn };
}

// Grid charge and tax flags (work package 24, OPEN-QUESTIONS 160–165, 202–205, 216–218, 233). Info unless a figure is
// missing or a saving depends on conditions. None of them is a permitting flag, so none moves the score.
function gridChargeFlags(ctx, v, eco) {
  const out = [];
  const cc = ctx.country;
  const gf = ctx.gridFixed || (ctx.baseCtx && ctx.baseCtx.gridFixed);
  const inputs = ctx.inputs;
  const eur = (x) => `€${x >= 1e6 ? `${(x / 1e6).toFixed(1)} m` : Math.round(x).toLocaleString('en-GB')}`;
  const fixedTotal = eco && eco.ledger ? eco.ledger.reduce((a, r) => a + (r.gridFixed || 0), 0) : 0;
  if (gf && gf.on) {
    if (gf.perMWBasis === 'none') out.push(flag('grid-permw-none', 'minor', 'Grid', `Grid charge per MW: no published value found for ${cc}${gf.data ? ` (${gf.data.perMWHow})` : ''}. Nothing is charged per MW until a figure is entered in section 4 (OPEN-QUESTIONS 165)`));
    else out.push(flag('grid-permw', 'info', 'Grid', `Grid charge per MW: ${eur(gf.perMW)} per MW of contracted capacity a year (${gf.perMWBasis === 'entered' ? 'entered' : `${gf.data.perMWHow}; ${gf.data.perMWSource}, ${gf.data.perMWUrl}, accessed ${gf.data.accessed}, sourced — not independently checked`}), charged on this option's contracted grid MW${gf.adderRemoved > 0 ? `; €${gf.adderRemoved.toFixed(1)}/MWh taken out of the per-MWh adder so it is not counted twice` : ''}. Over the evaluation period: ${eur(fixedTotal)}`));
    if (gf.lumpSum > 0) out.push(flag('grid-lumpsum', 'info', 'Grid', `Grid charge per site: ${eur(gf.lumpSum)} a year (${gf.lumpEntered ? 'entered' : `${GB_RESIDUAL.source}, ${GB_RESIDUAL.url}`}), the same for every option that uses the grid (OPEN-QUESTIONS 217)`));
    if (ctx.adderEntered) out.push(flag('grid-permw-adder-entered', 'info', 'Grid', 'Grid charge per MW with an entered per-MWh adder: the entered adder is used as entered; check that it leaves out the per-MW charges, or they are counted twice (OPEN-QUESTIONS 236)'));
    if (cc === 'LV') out.push(flag('grid-lv-transformer', 'minor', 'Grid', 'Latvia charges its capacity fee on transformer capacity, usually larger than the contracted MW; the tool charges the contracted MW, so the charge is understated (for example 150 MVA of transformers against 100 MW contracted: about €1.01 m against €0.68 m a year at 330 kV) (OPEN-QUESTIONS 218)'));
  }
  if (inputs.grid.flatLoadDiscount) {
    if (gf && gf.discount && !ctx.adderEntered) out.push(flag('grid-de-discount', 'minor', 'Grid', `Discount for a large flat load ticked (Germany, ${DE_DISCOUNT.source}): the network part falls to 20 / 15 / 10 % at 7,000 / 7,500 / 8,000 use hours a year, from this option's own grid use. Needs the regulator's approval; uncertain for a new campus (OPEN-QUESTIONS 216)`));
    else if (gf && gf.discount) out.push(flag('grid-de-discount', 'info', 'Grid', 'Discount for a large flat load ticked, but the per-MWh adder is entered: the tool cannot tell its network part, so no discount is applied'));
    else out.push(flag('grid-discount-none', 'info', 'Grid', `Discount for a large flat load ticked: no rule researched for ${cc} yet (only Germany; the others are on the further research list), so nothing is applied`));
  }
  const tax = DC_TAX[cc];
  if (tax && !ctx.adderEntered) {
    const reduced = !!inputs.grid.dcReducedRate && !!CONDITIONAL_RATE[cc];
    out.push(flag('grid-dc-tax', reduced ? 'minor' : 'info', 'Grid', `${reduced && tax.reduced ? tax.reduced : tax.normal} Local website: ${tax.site} (OPEN-QUESTIONS 204)`));
  }
  if (cc === 'IE' && !ctx.adderEntered) out.push(flag('grid-ie-check', 'info', 'Grid', "Ireland's adder counts EirGrid's system services charge (about €27/MWh, network part) and SEMO's imperfections charge (€18.81/MWh, market charges) as two separate bills; the two documents have not been read side by side. Network charges are the 2025/26 rates (EirGrid, approved by CRU; the 2026/27 rates were not read)"));
  if ((cc === 'GB' || cc === 'IE') && v.C1 !== 'islanded') out.push(flag('grid-price-calibration', 'info', 'Grid', `The hourly wholesale price for ${cc} is a synthetic profile calibrated to an indicative yearly average (${cc === 'GB' ? '€95' : '€110'}/MWh, indicative — unverified); its calibration to published wholesale prices is not confirmed`));
  return out;
}
