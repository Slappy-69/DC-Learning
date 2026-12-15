// 118 and 119. The Site tab's "Site in 3D" view (owner, 2026-12-15; OPEN-QUESTIONS 317): src/components/site/siteScene.js.
// 118: the app's opening study with its leader's plant (figures of the run of 2026-12-15): everything the option holds is
// drawn, inside the site, with no two compounds on the same land at the same time; what finds no room is drawn beside the
// site and flagged. 119: options of the T1 and T3 runs, one for each mix of plant, on their own sites.
// Space planning only (OPEN-QUESTIONS 296): the scene changes neither the option nor the run, and no engine file knows it.

import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchStudy, normalizeInputs } from '../src/engine/defaults.js';
import { buildSiteModel } from '../src/engine/site.js';
import { geometry as G } from '../src/engine/index.js';
import { designerModel } from '../src/components/site/designerModel.js';
import { siteScene, ARRANGEMENTS, LAYERS_3D, MAT, CAR_MAT, engineYard, tankFarm, roofGrid } from '../src/components/site/siteScene.js';

const CLOUD = { type: 'cloud', values: {} }, AI = { type: 'ai', values: {} };
// The leader of the opening study, cut down to what the picture reads (run of 2026-12-15, option OD832QL).
const LEADER = Object.freeze({
  id: 'OD832QL', v: { C1: 'bridge', C2: 'rented', C3: 'remove', C4: 'gasRecipHs', C9: 'split', C17: 'AIS' },
  siteFit: { status: 'Does not fit', reasons: ['Does not fit: 11 blocks not placed, 39,600 m² short'] },
  sizing: {
    building: { footprintM2: 916667 }, solarRoofMWp: 66.7, T: 36, grid: { band: 'ehv' }, storage: { mwh: 0 }, area: { parts: { heatRejection: 57600 } },
    energise: { starts: [32, 34, 34, 36, 60, 60, 60, 60, 66, 72] },
    backup: { tech: 'backupHvo', units: 830, unitMW: 2.5, fuelM3: 23400, autonomyH: 48, bessMWh: 0, unitsByPhase: Array(10).fill(83), availMonth: 32 },
    prime: { tech: 'gasRecipHs', units: 413, unitMW: 3, availMonth: 60, steps: [{ month: 60, units: 156 }, { month: 66, units: 141 }, { month: 72, units: 116 }] },
    bridge: { tech: 'rented', units: 74, unitMW: 1.5, availMonth: 34, endMonth: null },
  },
});

const hit = (a, b) => a.x0 < b.x1 - 1e-6 && a.x1 > b.x0 + 1e-6 && a.y0 < b.y1 - 1e-6 && a.y1 > b.y0 + 1e-6;
const together = (a, b) => (a.from ?? -Infinity) < (b.to ?? Infinity) && (b.from ?? -Infinity) < (a.to ?? Infinity);
const LAYER = new Set(LAYERS_3D.map(([k]) => k)), COLOUR = new Set([...Object.keys(MAT), ...Object.keys(CAR_MAT), 'mesh']);

// What must hold for every picture, whatever the option and the site.
function problems(c) {
  const bad = [];
  for (const p of c.parts) {
    if (![p.x, p.y, p.z, p.a].every(Number.isFinite) || ![p.dx, p.dy, p.dz].every((q) => Number.isFinite(q) && q > 0)) { bad.push(`a ${p.m} part with a bad size or place`); break; }
    if (!LAYER.has(p.l) || !COLOUR.has(p.m)) { bad.push(`unknown layer or surface ${p.l}/${p.m}`); break; }
    if (p.i >= c.items.length) { bad.push('a part that names nothing'); break; }
  }
  const on = c.compounds.filter((q) => !q.off);
  on.forEach((a, i) => {
    const r = a.rect;
    if (![[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]].every((q) => G.pointInRing(q, c.boundary))) bad.push(`${a.key} outside the site`);
    if (hit(r, c.fence)) bad.push(`${a.key} on the fenced campus`);
    for (const b of on.slice(i + 1)) if (hit(r, b.rect) && together(a, b)) bad.push(`${a.key} and ${b.key} on the same land at the same time`);
  });
  if (c.compounds.some((q) => q.off) !== c.notes.some((n) => n.level === 'flag' && /^No room on the site/.test(n.text))) bad.push('plant beside the site without its flag, or the flag without the plant');
  const words = JSON.stringify([c.rows, c.notes, c.items.map((q) => [q.name, q.lines]), c.labels.map((l) => l.text)]);
  const odd = words.match(/.{0,40}(undefined|NaN|Infinity|null).{0,20}/); if (odd) bad.push(`words: ${odd[0]}`);
  for (const k of new Set(c.compounds.map((q) => q.arr))) if (!ARRANGEMENTS[k] || !['measured', 'stated', 'judgement'].includes(ARRANGEMENTS[k].basis)) bad.push(`arrangement ${k} has no source record`);
  return bad;
}

export async function site3dTests(test, { runT1, runT3 }) {
  await test('118. The whole site in 3D (owner, 2026-12-15; OPEN-QUESTIONS 317): the opening study with its leader draws all ten buildings, 830 standby sets, 413 engines, 74 rented units and 23,400 m³ of fuel inside the site, months and all; a small site flags what finds no room; nothing feeds the run', () => {
    const out = [], n = normalizeInputs(launchStudy({ today: new Date('2026-12-15') })), site = buildSiteModel(n), model = designerModel(n, CLOUD, site.areas.grossM2 / 1e4);
    const before = JSON.stringify(LEADER), c = siteScene({ site, model, option: LEADER, nInputs: n });
    assert.deepEqual(problems(c), []);
    assert.equal(JSON.stringify(LEADER), before, 'the picture changed the option');
    assert.ok(c.fits, 'the opening study should fit');
    // Counted from the parts themselves, not from the words.
    const count = (f) => c.parts.filter(f).length, sum = (k) => c.compounds.filter((q) => q.key === k).reduce((s, q) => s + q.units, 0);
    assert.equal(count((p) => p.m === 'genset'), 830); assert.equal(count((p) => (p.m === 'engine' || p.m === 'engine2')), 413); assert.equal(count((p) => p.m === 'rented'), 74);
    assert.equal(sum('prime'), 413); assert.equal(sum('bridge'), 74); assert.equal(c.buildings.length, 10);
    assert.deepEqual(c.months, [32, 34, 36, 60, 66, 72]);
    const at = (m) => c.parts.filter((p) => (p.m === 'engine' || p.m === 'engine2') && p.from <= m && (p.to == null || m < p.to)).length;
    assert.deepEqual([at(59), at(60), at(66), at(72)], [0, 156, 297, 413], 'engines by month');
    assert.ok(c.parts.filter((p) => p.m === 'rented').every((p) => p.from === 34 && p.to === 36), 'the rented plant stands from month 34 to 36');
    const fuel = c.compounds.find((q) => q.key === 'fuel'), farm = tankFarm(23400); assert.ok(farm.tanks * farm.tankM3 >= 23400 && fuel, 'the tanks hold the fuel');
    assert.ok(c.rows.every((r) => r.ok), 'everything in the table is drawn'); assert.ok(c.notes.some((q) => /coolers on the ground/.test(q.text)));
    // Two halls across (OPEN-QUESTIONS 323): every cooler the design needs is on the roof, clear of the next one and of the
    // pipes in the middle; the roof solar is not drawn, and the view says so.
    const units = roofGrid(model.P, model.block), B = model.block.building; assert.equal(model.block.halls.across, 2);
    assert.equal(units.length, model.block.heatRejection.units); assert.equal(count((p) => p.m === 'cooler' && p.l === 'roof'), 10 * units.length);
    units.forEach((a, i) => { assert.ok(a.x0 > -B.lengthM / 2 + 2 && a.x0 + a.w < B.lengthM / 2 - 2 && Math.max(Math.abs(a.y0), Math.abs(a.y0 + a.d)) < B.depthM / 2 - 3 && a.y0 * (a.y0 + a.d) > 0, 'a cooler off the roof or on the pipes'); for (const b of units.slice(i + 1)) assert.ok(!hit({ x0: a.x0, x1: a.x0 + a.w, y0: a.y0, y1: a.y0 + a.d }, { x0: b.x0, x1: b.x0 + b.w, y0: b.y0, y1: b.y0 + b.d }), 'two coolers in one place'); });
    assert.ok(!('pv' in MAT) && !c.items.some((q) => /solar/i.test(q.name)) && c.notes.some((q) => /66\.7 MWp of solar on the roofs\. This view does not draw it/.test(q.text)));
    // Microsoft's yard at Grange Castle, as measured: 22 engines in about 70 × 114 m.
    const y = engineYard(22); assert.ok(Math.abs(y.w - 70) < 3 && Math.abs(y.h - 107) < 8, `22 engines in ${y.w.toFixed(1)} × ${y.h.toFixed(1)} m`);
    const alone = siteScene({ site, model, option: null, nInputs: n }); assert.deepEqual(problems(alone), []); assert.equal(alone.compounds.length, 0); assert.equal(alone.parts.filter((p) => p.m === 'genset').length, 10 * model.block.generators.sets);
    out.push(`opening study: ${c.parts.length.toLocaleString('en-GB')} parts, ${c.compounds.length} compounds, engines 156, 297 and 413 at months 60, 66 and 72; ${units.length} coolers on each roof of ${B.lengthM.toFixed(0)} × ${B.depthM} m`);
    // The AI building, and the same plant on a site a little larger than its campus: drawn in full, and flagged.
    const ai = siteScene({ site, model: designerModel(n, AI, 170), option: LEADER, nInputs: n }); assert.deepEqual(problems(ai), []);
    // Yards too short for the option's sets (three storeys make the building shorter): every set drawn, and flagged.
    const tight = siteScene({ site, model: designerModel(n, { type: 'ai', values: { storeys: 3 } }, 170), option: LEADER, nInputs: n }); assert.equal(tight.parts.filter((p) => p.m === 'genset').length, 830); assert.ok(tight.notes.some((q) => q.level === 'flag' && /more standby sets than/.test(q.text)) && !c.notes.some((q) => q.level === 'flag'));
    const small = launchStudy({ today: new Date('2026-12-15') }); small.site.areaHa = 125; const n2 = normalizeInputs(small), s2 = buildSiteModel(n2), c2 = siteScene({ site: s2, model: designerModel(n2, CLOUD, 125), option: LEADER, nInputs: n2 });
    assert.deepEqual(problems(c2), []); assert.ok(!c2.fits && c2.compounds.some((q) => q.off)); assert.equal(c2.parts.filter((p) => p.m === 'engine' || p.m === 'engine2').length, 413, 'nothing hidden');
    // A bridge that stays (the run writes an endless month) is never called temporary.
    const stays = siteScene({ site, model, option: { ...LEADER, v: { ...LEADER.v, C3: 'keep' }, sizing: { ...LEADER.sizing, bridge: { ...LEADER.sizing.bridge, endMonth: Infinity } } }, nInputs: n }); assert.deepEqual(problems(stays), []); assert.ok(stays.compounds.filter((q) => q.key === 'bridge').every((q) => q.to == null));
    out.push(`125 ha: ${c2.compounds.filter((q) => q.off).length} of ${c2.compounds.length} compounds beside the site, flagged`);
    // Space planning only: no engine, report or worker file may import it.
    const src = join(dirname(fileURLToPath(import.meta.url)), '..', 'src'), walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
    const files = [...walk(join(src, 'engine')), ...walk(join(src, 'report')), join(src, 'worker.js')].filter((f) => /\.jsx?$/.test(f)); assert.ok(files.length > 50);
    assert.deepEqual(files.filter((f) => /siteScene|Site3D/.test(readFileSync(f, 'utf8'))), []);
    return out.join('; ');
  });

  await test('119. The whole site in 3D for every mix of plant in the T1 and T3 runs (top-up, bridging and standby plant, batteries, cooling place, substation): nothing overlaps, nothing is left out, every arrangement has its source', () => {
    const out = [];
    for (const [name, run] of [['T1', runT1], ['T3', runT3]]) {
      const n = normalizeInputs(run.inputs), site = buildSiteModel(n), model = designerModel(n, CLOUD, site.areas.grossM2 / 1e4), kinds = new Map();
      for (const o of run.options) if (o.sizing) { const z = o.sizing, k = [z.prime && z.prime.tech, z.bridge && z.bridge.tech, z.backup && z.backup.tech, o.v.C9, o.v.C17, z.storage && z.storage.mwh > 0].join('|'); if (!kinds.has(k)) kinds.set(k, o); }
      assert.ok(kinds.size >= 10, `${name}: ${kinds.size} kinds`);
      let parts = 0;
      for (const [k, o] of kinds) {
        const c = siteScene({ site, model, option: o, nInputs: n }); assert.deepEqual(problems(c), [], `${name} ${k} ${o.id}`); parts = Math.max(parts, c.parts.length);
        for (const key of ['prime', 'bridge']) if (o.sizing[key] && c.compounds.some((q) => q.key === key)) assert.equal(c.compounds.filter((q) => q.key === key).reduce((s, q) => s + q.units, 0), o.sizing[key].units, `${name} ${o.id}: ${key} units`);
      }
      out.push(`${name}: ${kinds.size} mixes, up to ${parts.toLocaleString('en-GB')} parts`);
    }
    return out.join('; ');
  });
}
