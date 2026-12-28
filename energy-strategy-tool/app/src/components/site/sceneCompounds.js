// What an option needs on the ground, as compounds with their own size and drawing (siteScene.js finds room for them).

import { TECH, SPATIAL } from '../../engine/defaults.js';
import { f0, f1, plural } from './sceneKit.js';
import { bessYard, engineHall, engineYard, fuelCellYard, gasCompound, plainBlock, substation, tankFarm, turbineYard } from './scenePlant.js';

// ---- What the option needs on the ground, as compounds ----------------------------------------------------------------

const YARD_MAX = { container: 22, hall: 12, turbine: 5, fuelCells: 135, bess: 120 };
const splitEven = (n, max) => {
  const k = Math.ceil(n / max), out = [];
  let left = n;
  for (let i = 0; i < k; i++) { const here = Math.ceil(left / (k - i)); out.push(here); left -= here; }
  return out;
};

// One role of plant (top-up or bridging) as yards. steps: [{ month, units }].
function plantCompounds(plant, role, steps, to) {
  const t = TECH[plant.tech]; if (!t || t.offsite || !(plant.units > 0)) return [];
  const stackM = t.p.stackM || 0, name = t.name, hs = SPATIAL.gasEngine.p.containerHeightM;
  const kind = {
    gasRecip: 'hall', chp: 'hall', gasRecipHs: 'container', dieselPrime: 'container', rented: 'container',
    rentedHvo: 'container', gasTurbine: 'turbine', gasTurbineCc: 'turbine', fuelCell: 'fuelCells',
  }[plant.tech]
    || 'plain';
  const out = [];
  for (const st of steps) {
    const groups = kind === 'plain' ? [st.units] : splitEven(st.units, kind === 'fuelCells' ? Math.max(1, Math.round((4.99 * 9) / plant.unitMW)) : YARD_MAX[kind]);
    for (const n of groups) {
      const rented = plant.tech === 'rented' || plant.tech === 'rentedHvo';
      const shape = kind === 'container' ? engineYard(n, { rented, stackM, heightM: hs }) : kind === 'hall' ? engineHall(n, { stackM }) : kind === 'turbine' ? turbineYard(
        n, { stackM, combined: plant.tech === 'gasTurbineCc' }
      ) : kind === 'fuelCells' ? fuelCellYard(n, plant.unitMW)
        : plainBlock(Math.sqrt(n * plant.unitMW * (t.p.m2PerMW || 200) * 1.5), Math.sqrt((n * plant.unitMW * (t.p.m2PerMW || 200)) / 1.5), 10);
      out.push({
        key: role, group: role, layer: 'plant', kind: 'plant', tech: plant.tech, units: n, unitMW: plant.unitMW,
        mw: n * plant.unitMW, from: st.month, to, shape, title: name, gas: t.fuel === 'gas', anchor: 'plant',
        short: rented
          ? 'Rented'
          : kind === 'turbine'
          ? 'Turbines'
          : kind === 'fuelCells'
          ? 'Fuel cells'
          : kind === 'plain'
          ? name.split(' ')[0]
          : 'Engines',
        runM2: n * plant.unitMW * (t.p.m2PerMW || 0),
      });
    }
  }
  return out;
}

export function optionCompounds(option, nInputs) {
  const out = [], sz = option && option.sizing; if (!sz) return out;
  const v = option.v || {}, firstM = (sz.energise && sz.energise.starts && sz.energise.starts.filter((m) => m != null).reduce((a, b) => Math.min(a, b), Infinity));
  const first = Number.isFinite(firstM) ? firstM : 0;
  const fullMW = (nInputs.grid && nInputs.grid.fullMW) || 0, band = sz.grid && sz.grid.band;
  if (fullMW > 0 && band && band !== 'mv') {
    const s = TECH.substation.p, gis = v.C17 === 'GIS', ehv = band === 'ehv',
      ha = ehv ? (gis ? s.haGIS_ehv : s.haAIS_ehv) : gis ? s.haGIS_hv : s.haAIS_hv, A = ha * 1e4, lw = SPATIAL.substation.p.lw,
      w = Math.sqrt(A * lw);
    const tr = Math.max(2, Math.ceil(fullMW / 0.95 / (ehv ? 460 : 240)) + 1);
    out.push({
      key: 'gridSub', group: 'gridSub', layer: 'grid', kind: 'grid', from: null, to: null,
      shape: substation(w, A / w, { gis, ehv, transformers: Math.min(tr, 6) }), title: 'Grid substation',
      lines: [
        `${f0(fullMW)} MW at ${ehv ? '220 to 400' : '110 to 150'} kV, ${gis ? 'indoor (GIS)' : 'open-air (AIS)'}`,
        `${f1(ha)} ha (the tool's figure)`,
      ],
      anchor: 'poc', short: 'Grid substation', runM2: A,
    });
  } else if (fullMW > 0 && band === 'mv') {
    out.push({
      key: 'gridSub', group: 'gridSub', layer: 'grid', kind: 'grid', from: null, to: null,
      shape: plainBlock(16, 8, SPATIAL.substation.p.mvHeightM, 'clad2'), title: 'Grid switchroom',
      lines: [`${f0(fullMW)} MW at 11 to 33 kV`], anchor: 'poc', short: 'Switchroom',
    });
  }
  const plants = [];
  const keepBridge = v.C1 !== 'bridge' || v.C3 !== 'remove';
  if (sz.prime) {
    plants.push(...plantCompounds(
      sz.prime, 'prime',
      sz.prime.steps && sz.prime.steps.length
        ? sz.prime.steps.map((s) => ({ month: s.month, units: s.units }))
        : [{ month: sz.prime.availMonth ?? first, units: sz.prime.units }],
      null
    ));
  }
  // The month the bridging plant leaves; null when it stays. The run writes an endless month (Infinity) for plant with no
  // closure of its own, also when the option removes the bridge at the grid connection (C3 'remove'); a study file
  // writes that as null. Removed: it leaves at the grid connection (sz.T), or at its own closure if that comes first.
  // (Found 2026-12-16: the app drew the rented plant of a live option as staying, the page's saved option as leaving.)
  const own = sz.bridge && Number.isFinite(sz.bridge.endMonth) ? sz.bridge.endMonth : null;
  const end = keepBridge ? own : own != null && Number.isFinite(sz.T) ? Math.min(own, sz.T) : own ?? sz.T ?? null, bridgeTo = Number.isFinite(end) ? end : null;
  const bridge = sz.bridge ? plantCompounds(sz.bridge, 'bridge', sz.bridge.arrive || [{ month: sz.bridge.availMonth ?? first, units: sz.bridge.units }], bridgeTo) : [];
  if ([...plants, ...bridge].some((c) => c.gas)) {
    out.push({
      key: 'gas', group: 'gas', layer: 'fuel', kind: 'fuel',
      from: [...plants, ...bridge].filter((c) => c.gas).reduce((m, c) => Math.min(m, c.from), Infinity), to: null,
      shape: gasCompound(), title: 'Gas reception', lines: ['Filters, meters and pressure reduction'], anchor: 'gas',
      short: 'Gas reception',
    });
  }
  const sto = (sz.storage && sz.storage.mwh) || 0, bk = (sz.backup && sz.backup.bessMWh) || 0;
  if (sto + bk > 1e-9) {
    const u = SPATIAL.bess.p.unitMWh;
    for (const n of splitEven(Math.ceil((sto + bk) / u - 1e-9), YARD_MAX.bess)) {
      out.push({
        key: 'bess', group: 'bess', layer: 'plant', kind: 'plant', units: n, unitMW: u, from: first, to: null,
        shape: bessYard(n), title: 'Battery storage', lines: [`${plural(n, 'container')} of ${u} MWh`], anchor: 'substation',
        short: 'Batteries', clearBuildingM: SPATIAL.bess.p.sepBuildingM, runM2: n * u * TECH.bess.p.m2PerMWh,
      });
    }
  }
  out.push(...plants);
  if (sz.backup && sz.backup.fuelM3 > 0) {
    const s = tankFarm(sz.backup.fuelM3);
    out.push({
      key: 'fuel', group: 'fuel', layer: 'fuel', kind: 'fuel', from: sz.backup.availMonth ?? first, to: null, shape: s,
      title: 'Standby fuel store',
      lines: [
        `${f0(sz.backup.fuelM3)} m³ for ${f0(sz.backup.autonomyH)} h, in ${plural(s.tanks, 'tank')} of ${f0(s.tankM3)} m³`,
        `${plural(s.bunds, 'bund')}, walls ${f1(s.wallM)} m (110 % of one tank)`,
      ],
      anchor: 'campus', short: 'Fuel', runM2: sz.backup.fuelM3 * TECH.fuelStorage.p.m2PerM3,
    });
  }
  out.push(...bridge); // last: rented plant may stand on land that a later yard takes
  return out;
}
