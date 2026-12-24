// The supply of an option stage by stage (work package 45, item 3; owner, 2026-12-15): what feeds the campus from first
// power to the end of the timeline, split where the set of supplies changes (the grid arriving or stepping up, bridging
// plant arriving or going, plant kept as standby). Read from the option's own record by the rules the cards use
// (optionParts.js supplyAt): nothing is re-run, ranked or resized. Presentation only.
import { TECH } from '../engine/defaults.js';
import { programmeMonths } from '../engine/sizing.js';
import { monthOf } from '../engine/context.js';
import { supplyAt, fullBuildSupply } from './optionParts.js';
import { hireStepAt } from '../engine/supply.js';

function timelineN(run) {
  if (run && run.ctx && run.ctx.nMonthsTimeline) return run.ctx.nMonthsTimeline;
  if (run && run.meta && run.meta.timelineMonths) return run.meta.timelineMonths;
  return 120;
}

// Months from which solar, wind and the batteries supply (the engine's own programme months: planning, procurement,
// construction), as dispatch.js counts them.
function startMonths(s) {
  const pm = (id) => (TECH[id] ? programmeMonths(TECH[id]) : 0);
  return {
    solar: s.solarMWp > 0 ? Math.min(s.solarGroundMWp > 0 ? pm('solarGround') : Infinity, s.solarRoofMWp > 0 ? pm('solarRoof') : Infinity, s.solarGroundMWp > 0 || s.solarRoofMWp > 0 ? Infinity : 0) : Infinity,
    wind: s.windMW > 0 ? pm('wind') : Infinity,
    bess: s.storage && s.storage.mw > 0 ? pm('bess') : Infinity,
  };
}

// The IT installed in month m: the buildings started by then (the energise schedule when the run has one, the planned
// dates otherwise), with their IT from the phasing.
function itAt(o, run, m) {
  const phases = (run && run.inputs && run.inputs.load && run.inputs.load.phases) || [];
  const en = o.sizing && o.sizing.energise;
  let it = 0, n = 0;
  phases.forEach((p, k) => {
    const sm = en && Array.isArray(en.starts) ? en.starts[k] : monthOf(run.inputs, p.date);
    if (sm != null && Number.isFinite(sm) && sm <= m) { it += Number(p.itMW) || 0; n++; }
  });
  return { it, n, of: phases.length };
}

// Everything shown in month m: the firm supply (supplyAt), solar and wind once built, a battery once built (counted as
// firm only when supplyAt counts it), and the standby plant.
function shownAt(o, run, m, sm) {
  const x = supplyAt(o, run, m);
  if (!x) return null;
  const s = o.sizing;
  const supply = [];
  for (const it of x.supply) {
    if (it.key === 'solar' && m < sm.solar) continue;
    if (it.key === 'wind' && m < sm.wind) continue;
    const plant = it.key === 'prime' ? s.prime : it.key === 'bridge' ? s.bridge : it.key === 'hire' ? s.hire : null;
    const unitMW = plant && plant.unitMW > 0 ? plant.unitMW : null;
    // Hired sets: all that stand on site, with the spares named (the MW they are counted for leaves the spares out), so the
    // figure is the one the hire limit and the cards give (264 MW, not 240).
    const step = it.key === 'hire' ? hireStepAt(s.hire, m) : null, spare = step ? step.units - step.n : 0;
    supply.push({ ...it, units: step ? step.units : unitMW ? Math.round(it.mw / unitMW) : null, ...(spare > 0 ? { spare } : {}), unitMW, role: it.key === 'bridge' || it.key === 'hire' ? 'bridging' : it.key === 'prime' ? 'firm' : null, tech: plant ? plant.tech : null });
  }
  if (s.storage && s.storage.mw > 0 && m >= sm.bess && !supply.some((i) => i.key === 'bess' || i.key === 'bridgeBess')) {
    supply.push({ key: 'battery', src: 'bess', label: 'Battery', mw: s.storage.mw, mwh: s.storage.mwh, unit: 'MW', firm: false });
  } else {
    for (const i of supply) if ((i.key === 'bess' || i.key === 'bridgeBess') && s.storage) i.mwh = s.storage.mwh;
  }
  // Bridging plant kept as standby counts as standby only once it is there.
  const standby = x.standby.filter((it) => !(it.key === 'bridgeRest' && s.bridge && m < Math.max(s.bridge.availMonth ?? 0, s.bridge.fuelMonth ?? 0))).map((it) => {
    const plant = it.key === 'backup' ? s.backup : it.key === 'bridgeRest' ? s.bridge : it.key === 'replacement' ? s.replacementBackup : null;
    const unitMW = plant && plant.unitMW > 0 ? plant.unitMW : null;
    return { ...it, units: unitMW ? Math.round(it.mw / unitMW) : (plant && plant.units) || null, unitMW };
  });
  return { supply, standby, islanded: x.islanded };
}

const signature = (sh) => [
  ...sh.supply.map((i) => (i.key === 'grid' ? `grid:${Math.round(i.mw)}` : i.key)),
  ...sh.standby.map((i) => `sb:${i.key}`),
].sort().join('|');

// The stages: consecutive months with the same set of supplies (the grid's MW included, as it steps up). Months before
// anything supplies the campus are left out. Each stage holds what is in place at its end, with the MW at its start
// where plant bought in steps grew during it.
export function supplyStages(o, run) {
  const s = o && o.sizing;
  if (!s || !run) return [];
  const n = timelineN(run);
  const sm = startMonths(s);
  // From first power: the months before any building is energised are the plant being built, not a supply stage.
  const fp = o.ttp && Number.isFinite(o.ttp.firstPowerM) ? o.ttp.firstPowerM : null;
  let m0 = fp != null ? Math.max(0, Math.min(n - 1, fp)) : 0;
  if (fp == null) while (m0 < n - 1 && itAt(o, run, m0).n === 0) m0++;
  const stages = [];
  let cur = null;
  for (let m = m0; m < n; m++) {
    const sh = shownAt(o, run, m, sm);
    if (!sh) return [];
    const sig = signature(sh);
    if (!sh.supply.length && !sh.standby.length) { cur = null; continue; }
    if (cur && cur.sig === sig) { cur.to = m; cur.last = sh; continue; }
    cur = { sig, from: m, to: m, first: sh, last: sh };
    stages.push(cur);
  }
  return stages.map((st, i) => {
    const grow = new Map(st.first.supply.map((x) => [x.key, x.mw]));
    const supply = st.last.supply.map((x) => ({ ...x, mwFrom: grow.has(x.key) && grow.get(x.key) < x.mw - 1e-9 ? grow.get(x.key) : null }));
    return { i, from: st.from, to: st.to, last: i === stages.length - 1, supply, standby: st.last.standby, islanded: st.last.islanded, campus: itAt(o, run, st.to) };
  });
}

const mw = (x) => {
  const a = Math.abs(x);
  return a >= 100 ? String(Math.round(x)) : a >= 10 ? String(Math.round(x * 10) / 10) : String(Math.round(x * 100) / 100);
};
export const mwText = mw;

// A label inside a sentence: lower case, unless it starts with an abbreviation (PV, HVO, SMR, CHP).
export const lower = (t) => (/^[A-Z]{2,}/.test(String(t)) ? String(t) : String(t).charAt(0).toLowerCase() + String(t).slice(1));
// The words for one supply in a stage: "grid 750 MW", "rented gas generation, 24 × 2.5 MW".
export function itemText(i) {
  if (i.key === 'grid') return `${lower(i.label)} ${mw(i.mw)} MW`;
  if (i.units && i.unitMW) return `${lower(i.label)}, ${i.units} × ${mw(i.unitMW)} MW${i.spare ? ` (${i.spare} spare)` : ''}`;
  if (i.mwh) return `${lower(i.label)} ${mw(i.mw)} MW / ${mw(i.mwh)} MWh`;
  return `${lower(i.label)} ${mw(i.mw)} ${i.unit || 'MW'}`;
}

const rented = (t) => !!(TECH[t] && TECH[t].lease);
const join = (xs) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

// What changes at the start of each stage, in words (the diagram's caption under each stage).
export function stageCaption(stages, k) {
  const st = stages[k];
  if (k === 0) {
    const firm = st.supply.filter((i) => i.key !== 'solar' && i.key !== 'wind' && i.key !== 'renew' && i.key !== 'battery');
    const bridging = st.supply.filter((i) => i.key === 'bridge');
    return `First power: ${join(st.supply.map(itemText))}${bridging.length && firm.some((i) => i.key === 'grid') ? `; the ${lower(bridging[0].label)} bridges until the grid's full connection` : ''}.`;
  }
  const prev = stages[k - 1];
  const was = new Map(prev.supply.map((i) => [i.key, i]));
  const now = new Map(st.supply.map((i) => [i.key, i]));
  const bits = [];
  for (const [key, i] of now) {
    const p = was.get(key);
    if (!p) bits.push(`${itemText(i)} added`);
    else if (key === 'grid' && Math.round(p.mw) !== Math.round(i.mw)) bits.push(`the grid goes ${i.mw > p.mw ? 'up' : 'down'} to ${mw(i.mw)} MW`);
  }
  for (const [key, p] of was) {
    if (now.has(key)) continue;
    const keptAsStandby = st.standby.some((s) => s.key === 'bridgeRest');
    if (key === 'hire') bits.push(`the ${lower(p.label)} is returned`);
    else if (key === 'bridge') bits.push(keptAsStandby ? `the ${lower(p.label)} stops supplying and is kept as standby` : rented(p.tech) ? `the ${lower(p.label)} is returned` : `the ${lower(p.label)} ${/s$/.test(p.label) ? 'are' : 'is'} retired`);
    else bits.push(`the ${lower(p.label)} stops`);
  }
  const sbWas = new Set(prev.standby.map((i) => i.key));
  for (const sb of st.standby) if (!sbWas.has(sb.key) && sb.key !== 'bridgeRest') bits.push(`${lower(sb.label)} added as standby`);
  return bits.length ? `${bits.join('; ')}.`.replace(/^./, (c) => c.toUpperCase()) : 'The same supplies.';
}

// The same machine as bridging and as firm plant is one line in the story: 331 engines, not 43 and 288.
const sameTogether = (xs) => xs.reduce((out, i) => {
  const t = out.find((x) => x.tech === i.tech && x.unitMW === i.unitMW && x.units && i.units);
  if (t) { t.units += i.units; t.mw += i.mw; } else out.push({ ...i });
  return out;
}, []);

// The plain line on what an option is (the top three cards): the supply at first power and how it ends.
export function supplyStory(o, run, monthName, start) {
  const stages = supplyStages(o, run);
  if (!stages.length) return 'Supplies nothing within the timeline.';
  const first = stages[0], last = stages[stages.length - 1];
  const head = `From ${monthName(start, first.from)}: ${join(first.supply.map(itemText))}.`;
  // Plant that arrives only after the timeline (a small reactor in year 10) was not named, though it is bought and priced.
  const coming = ((fullBuildSupply(o, run) || {}).later || []).filter((x) => !x.stopped && !x.noFuel && x.month != null);
  const then = coming.length ? ` Later: ${join(coming.map((x) => `${lower(x.label)} ${mw(x.mw)} MW from ${monthName(start, x.month)}`))}.` : '';
  if (stages.length === 1) return then ? `${head}${then}` : `${head} The same to the end of the timeline.`;
  // After a hire the campus's own engines carry it until the grid does: the story says so.
  const own = first.supply.some((i) => i.key === 'hire') ? stages.slice(1, -1).find((st) => st.supply.some((i) => i.key === 'bridge') && !st.supply.some((i) => i.key === 'hire')) : null;
  const mid = own ? ` From ${monthName(start, own.from)}: ${join(sameTogether(own.supply.filter((i) => i.key === 'bridge' || i.key === 'prime')).map(itemText))} in place of the hired sets.` : '';
  const minor = (i) => ['solar', 'wind', 'renew', 'battery'].includes(i.key);
  const fin = last.supply.filter((i) => !minor(i));
  // The date is the one from which this firm supply is in place, not the start of the last stage: wind that arrived a year
  // later moved the date of the fuel cells on the card (owner's case, 2026-12-24: September 2031 for June 2030).
  const firmOf = (st) => [...st.supply.filter((i) => !minor(i)).map((i) => (i.key === 'grid' ? `grid:${Math.round(i.mw)}` : i.key)), ...st.standby.map((i) => `sb:${i.key}`)].sort().join('|');
  let at = stages.length - 1;
  while (at > 0 && firmOf(stages[at - 1]) === firmOf(last)) at--;
  const from = stages[at].from;
  const sb = last.standby.filter((i) => i.key !== 'backup');
  if (at === 0) return `${head} The same firm supply to the end of the timeline.${then}`;
  return `${head}${mid} From ${monthName(start, from)}: ${join(fin.map(itemText)) || 'no firm supply'}${sb.length ? `, with ${join(sb.map((i) => `${lower(i.label)} ${i.note}`))}` : ''}.${then}`;
}
