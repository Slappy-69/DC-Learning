// The whole site in three dimensions (owner, 2026-12-15: "build a 3d model of our site default"; draft work package 46:
// "I don't just want blobs together", "It needs to look like something that actually would get built").
//
// What it draws, and where each figure comes from:
//  - The buildings, their yards, roads, parking, fence and campus substations: the building design (designerModel.js),
//    placed where "Buildings on the site" places them (campusOnSite.js).
//  - The power plant: the option shown (its sizing record): how many units, how big, which months.
//  - How each kind of plant is arranged (pitch, aisles, bunds, stacks): real planning drawings, measured or read for
//    docs/research/site-layout-plant-2026-12-follow-up.md (every value with its page and link in ...-measured.csv). ARRANGEMENTS lists each one with its drawing.
// Space planning only (OPEN-QUESTIONS 296): nothing here feeds the run, the site fit, the ground-solar land, a cost, a
// score, a rank or the PDF. What finds no room is drawn beside the site and named, never hidden (flag, never enforce).
//
// Pure functions: no page, no three.js. Everything is in the site's layout frame (u, v in metres, z up).

import { TECH, SPATIAL } from '../../engine/defaults.js';
import { computeCampus } from '../../engine/building.js';
import { placeCampusOnSite, placeEachOnSite, plannedOnSite } from './campusOnSite.js';

// ---- Where each arrangement comes from ---------------------------------------------------------------------------
// basis: 'measured' (Claude measured the drawing), 'stated' (the document says it), 'judgement' (no drawing found).
export const ARRANGEMENTS = Object.freeze({
  engineStrip: { title: 'Engines beside the halls', basis: 'judgement', text: 'A strip 28 m deep outside the standby yard, with a group centred on each hall. No drawing opened so far shows engines at every hall. The containers and the space between them are those measured for the yards, below.', doc: '' },
  engineYard: { title: 'Gas engines in containers', basis: 'measured', text: 'Microsoft, Grange Castle, Dublin: 22 engines of about 3.3 MW in a yard of about 70 × 114 m; two rows of units either side of an aisle, 7.1 m apart, switch rooms down one side, a transformer for each pair.', doc: 'Irish EPA licence P1187-01, inspector’s report, 29 May 2023, appendix 1' },
  rentedYard: { title: 'Rented engines in containers', basis: 'measured', text: 'Hindlow, Buxton: units 15.3 × 3.4 m, 6.0 m apart on average, silencers on the ground between pairs, a transformer for each pair.', doc: 'Drawing G000182-1007-J-PPC3, 1:250' },
  engineHall: { title: 'Gas engines in a hall', basis: 'measured', text: 'Thurrock Flexible Generation: halls 24.5 m wide, engines 7.0 m apart, stacks in fours, radiators beside the hall; roof ridge 11.15 m.', doc: 'EN010092, document A2.6, sheet 2, and A2.8' },
  turbineYard: { title: 'Gas turbines', basis: 'measured', text: 'Shannonbridge temporary plant: eight 33 MW units about 30 m apart, one stack each.', doc: 'Licence LA010682, operational report, figure 3.2 (to about 15 %)' },
  fuelCellYard: { title: 'Fuel cells', basis: 'measured', text: 'Colchester, Connecticut: 4.99 MW in a compound 31.8 × 35.7 m, eight double rows with the electrical pads between.', doc: 'Connecticut Siting Council, petition 1533' },
  bessYard: { title: 'Battery containers', basis: 'measured', text: 'Old Wood Energy Park: containers 6.06 × 2.5 m at 9.0 m centres, rows 5.4 m apart, tracks 4.5 m. The yards stand 30 m from the buildings: the UK fire chiefs\' figure before mitigation (NFCC, December 2025), used everywhere for now (the owner, 2026-12-19, OPEN-QUESTIONS 322 (b)).', doc: 'Drawing WLL02A-EXG-04-00-D-K003 P07 (Rushcliffe planning appeal, document CD-86)' },
  tankFarm: { title: 'Fuel tanks', basis: 'stated', text: 'Shannonbridge: 2,060 m³ tanks, 13.5 m across and 14.4 m high, three to a concrete bund; Profile Park: tanks 15.2 m apart (1.45 times the diameter).', doc: 'Licence LA010682; drawing 11069-3002 Rev C' },
  gasCompound: { title: 'Gas reception', basis: 'measured', text: 'Profile Park, Dublin: gas network compound about 28 × 38 m. Microsoft, Grange Castle: about 29 × 34 m.', doc: 'Drawing 11069-3002 Rev C; licence P1187-01' },
  substationAis: { title: 'Open-air substation', basis: 'measured', text: 'Thurrock, 275 kV: transformers in bunds of 18.5 × 14.4 m, 29 m apart; bays 14 m apart. Open gaps between the transformers, no fire walls (the owner, 2026-12-19): at least 10 m at 110 to 150 kV and 15 m at 220 to 400 kV (IEC 61936-1; the oil volume is judgement). Bay spacing at 400 kV and the number of transformers: judgement.', doc: 'EN010092, document A2.6, sheet 2' },
  substationGis: { title: 'Indoor (gas-insulated) substation', basis: 'measured', text: 'Amazon, Drogheda, 110 kV: switchgear building 19 × 55 m, medium-voltage building 16 × 54 m. Drogheda has fire walls between transformers 12.7 m apart; the tool draws open gaps instead (the owner, 2026-12-19): 10 m at 110 to 150 kV and 15 m at 220 to 400 kV (IEC 61936-1; the oil volume is judgement).', doc: 'epawebapp.epa.ie, 090151b2808c8938, p. 47' },
  plain: { title: 'Plain block', basis: 'judgement', text: 'No drawing found yet for this kind of plant, so only its land and height are shown.', doc: '' },
});

export const LAYERS_3D = Object.freeze([
  ['buildings', 'Buildings'], ['roof', 'Roof coolers'], ['standby', 'Standby sets'], ['plant', 'Power plant'],
  ['grid', 'Substations'], ['fuel', 'Gas and fuel'], ['roads', 'Roads, parking and fences'], ['land', 'Ponds and trees'], ['labels', 'Labels'],
]);

// Surface colours (the 3D view's own; one name per material).
export const MAT = Object.freeze({
  grass: 0xa9b98c, campus: 0xb9c3a3, concrete: 0xc9c8c1, gravel: 0xbdb9ac, asphalt: 0x6f7377, paving: 0x8b8f92, line: 0xf2f2ee, pad: 0xb7a98d,
  clad: 0xe9ebec, clad2: 0xdde1e3, cladDark: 0x9aa3aa, plinth: 0x7d858b, glass: 0x3f5c73, louvre: 0x59636b, roofing: 0xc4c9cc,
  cooler: 0xf4f5f5, fan: 0x3d464d,
  genset: 0x7f9488, tank: 0x4a5157, steel: 0xa9b0b5, silencer: 0xc2c7ca, flue: 0x8d959b,
  engine: 0xd9d2bf, engine2: 0xcbbf9f, rented: 0xd8893b, turbine: 0xe4e6e7, hall: 0xb4c0c8, fuelCell: 0xe8eaec, battery: 0xf0f1f1,
  trafo: 0x5f6f66, wall: 0xa7a39a, insulator: 0x8a4f38, gis: 0xcfd6da, gasPipe: 0xe2b93b, fuelTank: 0xf1f2f0, bund: 0xb5b1a6,
  fence: 0x3b444a, water: 0x5f8ea8, bank: 0x94a577, tree: 0x5f7d4c, tree2: 0x718f58, trunk: 0x6b5a45, flag: 0xc2362b, gate: 0x2f6f9f, plain: 0xc5bda8, tower: 0xf2f4f5,
});
const CARS = Object.freeze(['car1', 'car2', 'car3', 'car4']);
export const CAR_MAT = Object.freeze({ car1: 0xdfe2e4, car2: 0x3c4248, car3: 0x7a8894, car4: 0x8e3b34 });

const f0 = (n) => Math.round(n).toLocaleString('en-GB');
const f1 = (n) => (Math.round(n * 10) / 10).toLocaleString('en-GB', { maximumFractionDigits: 1 });
const plural = (n, s, p = `${s}s`) => `${f0(n)} ${n === 1 ? s : p}`;
// A repeatable number from 0 to 1 for each place (trees, parked cars): the same site always looks the same.
const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

// The roof coolers: every unit computeBlock puts on the roof. With two halls across, a group over each hall, shared
// evenly, when the groups fit; otherwise computeBlock's own close grid (the orientation that holds more units). Also
// used by the designer's own drawings, so both show the same units in the same places.
export function roofGrid(P, b) {
  const Lb = b.building.lengthM, D = b.building.depthM, u = P.roofUse / 100, total = b.heatRejection.onRoof;
  if (b.halls.across === 2 && total > 0) {
    const s = b.building.supportStripM, per = b.halls.perRow, hl = (Lb - s) / per, px = P.hrW + P.hrSide, py = P.hrL + P.hrEnd, bays = per * 2;
    const cols = Math.floor((hl - 2) / px), most = Math.ceil(total / bays), rows = cols > 0 ? Math.ceil(most / cols) : 0;
    // Between the gallery in the middle (3 m clear for the pipes) and the edge of the roof (4 m clear).
    if (rows > 0 && rows * py <= D / 2 - 7) {
      const out = [], mid = (D / 2 - 1) / 2;
      for (let q = 0, done = 0; q < bays; q++) {
        const here = Math.round(((q + 1) * total) / bays) - done; done += here;
        const side = q % 2 ? 1 : -1, x = -Lb / 2 + s + (Math.floor(q / 2) + 0.5) * hl, wide = Math.ceil(here / rows);
        for (let i = 0; i < here; i++) {
          const c = i % wide, r = Math.floor(i / wide), cy = side * mid + (r - (rows - 1) / 2) * py;
          out.push({ x0: x + (c - (wide - 1) / 2) * px - P.hrW / 2, y0: cy - P.hrL / 2, w: P.hrW, d: P.hrL });
        }
      }
      return out;
    }
  }
  const Lr = Lb * Math.sqrt(u), Wr = D * Math.sqrt(u);
  const oA = { nx: Math.floor(Lr / (P.hrW + P.hrSide)), ny: Math.floor(Wr / (P.hrL + P.hrEnd)), w: P.hrW, d: P.hrL, px: P.hrW + P.hrSide, py: P.hrL + P.hrEnd };
  const oB = { nx: Math.floor(Lr / (P.hrL + P.hrEnd)), ny: Math.floor(Wr / (P.hrW + P.hrSide)), w: P.hrL, d: P.hrW, px: P.hrL + P.hrEnd, py: P.hrW + P.hrSide };
  const o = oB.nx * oB.ny > oA.nx * oA.ny ? oB : oA;
  const out = [];
  const x0 = -(o.nx * o.px) / 2, y0 = -(o.ny * o.py) / 2;
  for (let i = 0; i < total; i++) {
    const cx = i % o.nx, cy = Math.floor(i / o.nx);
    out.push({ x0: x0 + cx * o.px + (o.px - o.w) / 2, y0: y0 + cy * o.py + (o.py - o.d) / 2, w: o.w, d: o.d });
  }
  return out;
}

// ---- Drawing helper ------------------------------------------------------------------------------------------------
// Collects parts in the site frame. A frame is { pt([x, y]) -> [u, v], swap }: swap when the frame is turned a quarter.
class Pen {
  constructor() { this.parts = []; this.items = []; this.labels = []; this.fr = { pt: (q) => q, swap: false }; this.layer = 'roads'; this.item = -1; this.from = null; this.to = null; }

  with(o, fn) { const keep = { fr: this.fr, layer: this.layer, item: this.item, from: this.from, to: this.to }; Object.assign(this, o); fn(); Object.assign(this, keep); }

  // Something to name when pointed at.
  thing(o) { this.items.push({ ...o, from: o.from ?? this.from, to: o.to ?? this.to }); return this.items.length - 1; }

  add(s, m, x, y, z, dx, dy, dz, a = 0) { this.parts.push({ s, m, x, y, z, dx, dy, dz, a, l: this.layer, i: this.item, from: this.from, to: this.to }); }

  box(x0, x1, y0, y1, z0, z1, m) {
    const p = this.fr.pt([x0, y0]), q = this.fr.pt([x1, y1]);
    this.add('box', m, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, z0, Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1]), z1 - z0);
  }

  flat(x0, x1, y0, y1, m, z = 0.1) { this.box(x0, x1, y0, y1, z - 0.09, z, m); }

  cyl(cx, cy, d, z0, z1, m, dy = d) { const c = this.fr.pt([cx, cy]); this.add('cyl', m, c[0], c[1], z0, this.fr.swap ? dy : d, this.fr.swap ? d : dy, z1 - z0); }

  cone(cx, cy, d, z0, z1, m) { const c = this.fr.pt([cx, cy]); this.add('cone', m, c[0], c[1], z0, d, d, z1 - z0); }

  // A lying cylinder along x (ax 'x') or y, from a to b on that axis.
  tube(ax, a, b, at, d, z, m) {
    const p = this.fr.pt(ax === 'x' ? [a, at] : [at, a]), q = this.fr.pt(ax === 'x' ? [b, at] : [at, b]);
    const alongU = (ax === 'x') !== this.fr.swap;
    this.add(alongU ? 'tubeU' : 'tubeV', m, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, z - d / 2, alongU ? Math.abs(q[0] - p[0]) : d, alongU ? d : Math.abs(q[1] - p[1]), d);
  }

  // A fence round a rectangle: posts and a mesh panel on each side, with an optional gate gap on the south side.
  fence(x0, x1, y0, y1, h = 2.4, gate = null) {
    const t = 0.12;
    this.box(x0, x1, y1 - t, y1, 0, h, 'mesh'); this.box(x0, x0 + t, y0, y1, 0, h, 'mesh'); this.box(x1 - t, x1, y0, y1, 0, h, 'mesh');
    if (gate) { this.box(x0, gate[0], y0, y0 + t, 0, h, 'mesh'); this.box(gate[1], x1, y0, y0 + t, 0, h, 'mesh'); } else this.box(x0, x1, y0, y0 + t, 0, h, 'mesh');
  }

  // A road between two rectangles (outer and inner), as four strips.
  ring(o, i, m = 'asphalt', z = 0.12) {
    this.flat(o.x0, o.x1, i.y1, o.y1, m, z); this.flat(o.x0, o.x1, o.y0, i.y0, m, z);
    this.flat(o.x0, i.x0, i.y0, i.y1, m, z); this.flat(i.x1, o.x1, i.y0, i.y1, m, z);
  }

  label(text, x, y, z, kind = 'plant') { const c = this.fr.pt([x, y]); this.labels.push({ text, x: c[0], y: c[1], z, kind, layer: this.layer, from: this.from, to: this.to }); }
}

// A frame inside another one: local (0, 0) at (x, y), not turned.
const shifted = (fr, x, y) => ({ swap: fr.swap, pt: ([a, b]) => fr.pt([x + a, y + b]) });
// The frame of a rectangle placed in the site frame: local x along w, y along h, turned a quarter when turn is 1.
const placedFrame = (r, turn, w) => (turn
  ? { swap: true, pt: ([x, y]) => [r.x0 + y, r.y0 + (w - x)] }
  : { swap: false, pt: ([x, y]) => [r.x0 + x, r.y0 + y] });

// ---- The building ----------------------------------------------------------------------------------------------------

// Where the standby sets stand: a group centred on each hall of the row when they fit in the yard's rows, otherwise
// close rows. Also used by the designer's own drawings.
export function setPositions(n, block, P, close = false) {
  const g = block.generators, Lb = block.building.lengthM, s = block.building.supportStripM, k = block.halls.perRow, Lv = g.levels;
  const sides = g.twoYards ? [[1, Math.ceil(n / 2)], [-1, n - Math.ceil(n / 2)]] : [[1, n]];
  const out = [], gap = P.pitch - Math.min(P.pitch * 0.7, 3.5); // the space between two sets
  const link = (block.block.road && block.block.road.linkM) || 0; // the link road through the yard at the east end (review N-10)
  for (const [side, count] of sides) {
    if (!count) continue;
    const rows = Math.max(1, side > 0 ? g.north.rows : g.south.rows), hall = (Lb - s) / k;
    const stacks = Math.ceil(count / Lv), perHall = Math.ceil(stacks / k), across = Math.ceil(perHall / rows);
    let left = count;
    if (!close && across * P.pitch <= hall - 1 - link) {
      for (let h = 0, done = 0; h < k; h++) {
        const here = Math.round(((h + 1) * stacks) / k) - done; done += here;
        const room = h === k - 1 ? hall - link : hall; // the last hall's group keeps clear of the link road
        const wide = Math.ceil(here / rows), x0 = -Lb / 2 + s + h * hall + (room - wide * P.pitch + gap) / 2;
        for (let i = 0; i < here; i++) for (let lv = 0; lv < Lv && left > 0; lv++, left--) out.push({ side, x: x0 + ((i % wide) + (wide - Math.min(wide, here - Math.floor(i / wide) * wide)) / 2) * P.pitch, row: Math.floor(i / wide), lv, top: lv === Lv - 1 || left === 1 });
      }
    } else {
      const each = Math.min(g.positionsPerRow, Math.ceil(stacks / rows));
      for (let row = 0; left > 0 && row < 40; row++) for (let i = 0; i < each && left > 0; i++) for (let lv = 0; lv < Lv && left > 0; lv++, left--) out.push({ side, x: -Lb / 2 + (link > 0 ? 2.5 : 5) + i * P.pitch, row, lv, top: lv === Lv - 1 || left === 1 });
    }
  }
  return out;
}

function tanker(pen, x, y) { // a 16.5 m articulated tanker, along x
  pen.box(x, x + 2.4, y, y + 2.5, 0.5, 3.4, 'cladDark'); pen.box(x, x + 16, y + 0.3, y + 2.2, 0.6, 1.1, 'tank'); pen.tube('x', x + 3.2, x + 16, y + 1.25, 2.3, 2.3, 'steel');
}

function drawBuilding(pen, no, model, sets, setMW, months, plan = null) {
  const P = model.P, b = model.block, Lb = b.building.lengthM, D = b.building.depthM, Hb = b.building.heightM;
  const s = b.building.supportStripM, k = b.halls.perRow, two = b.halls.across === 2, hl = (Lb - s) / k, fl = P.f2f, ring = b.block.road.ringM, ex = b.block.extent;
  const tag = `Building ${no}`, when = months.from != null ? `starts in month ${months.from}` : null;
  const W = -Lb / 2, S = -D / 2, N = D / 2;

  // The plot, before the building starts.
  pen.with({ layer: 'buildings', from: null, to: months.from }, () => { if (months.from != null) pen.flat(W, -W, S, N, 'pad', 0.14); });
  const item = pen.thing({ name: tag, kind: 'building', from: months.from, lines: [`${f1(b.itMW)} MW of IT${when ? `, ${when}` : ''}`, `${f0(Lb)} × ${f0(D)} m, ${b.building.storeys} storeys, ${f1(b.building.topOfRoofPlantM)} m to the top of the roof plant`, `${b.halls.count} halls of ${f1(b.halls.hallMW)} MW${two ? `: on each floor, two across and ${f0(k)} along` : ''}`] });
  pen.with({ layer: 'buildings', item, from: months.from }, () => {
    pen.box(W, -W, S, N, 0, 0.9, 'plinth');
    pen.box(W, W + s, S, N, 0.9, Hb - 0.9, 'clad2'); // offices, stores and loading
    for (let h = 0; h < k; h++) pen.box(W + s + h * hl, W + s + (h + 1) * hl, S, N, 0.9, Hb - 0.9, h % 2 ? 'clad2' : 'clad'); // under the roof's edge, so the two never flicker
    for (let h = 0; h <= k; h++) { const x = W + s + h * hl; pen.box(x - 0.35, x + 0.35, S - 0.3, N + 0.3, 0.9, Hb + 0.2, 'cladDark'); }
    for (let st = 0; st < b.building.storeys; st++) {
      const z = st * fl;
      pen.box(W + 1.5, W + s - 2, S - 0.12, N + 0.12, z + 2.4, z + 5.2, 'glass'); pen.box(W - 0.12, W, S + 3, N - 3, z + 2.4 + (st ? 0 : 2.6), z + 5.6, 'glass');
      for (let h = 0; h < k; h++) { const x = W + s + h * hl; pen.box(x + 2, x + hl - 2, S - 0.15, N + 0.15, z + fl - 3.6, z + fl - 1.2, 'louvre'); }
    }
    for (let i = 0; i < 6; i++) pen.box(W - 0.3, W, S + 6 + i * 5, S + 9.6 + i * 5, 0.2, 4.4, 'cladDark'); // loading doors
    if (two) { // the far end: the mechanical gallery between the two rows of halls
      const gal = b.building.crossSection.mechanicalM / 2;
      for (const y of [-gal, gal]) pen.box(-W, -W + 0.3, y - 0.35, y + 0.35, 0.9, Hb + 0.2, 'cladDark');
      for (let st = 0; st < b.building.storeys; st++) pen.box(-W, -W + 0.15, -gal + 2, gal - 2, st * fl + fl - 3.6, st * fl + fl - 1.2, 'louvre');
    }
    const p = 0.4;
    for (const [x0, x1, y0, y1] of [[W, -W, S, S + p], [W, -W, N - p, N], [W, W + p, S, N], [-W - p, -W, S, N]]) pen.box(x0, x1, y0, y1, Hb - 0.9, Hb + 1.1, 'cladDark');
    pen.box(W + p, -W - p, S + p, N - p, Hb - 0.5, Hb + 0.03, 'roofing');
    if (two) { // one line for each hall on the roof, and the pipes to the coolers over the gallery in the middle
      for (let h = 0; h < k; h++) { const x = W + s + h * hl; pen.box(x - 0.25, x + 0.25, S + p, N - p, Hb, Hb + 0.4, 'cladDark'); }
      for (const y of [-1.1, 1.1]) pen.tube('x', W + s + 2, -W - 3, y, 0.8, Hb + 1.2, 'steel');
      for (let x = W + s + 4; x < -W - 4; x += 12) pen.box(x, x + 0.3, -1.9, 1.9, Hb, Hb + 0.8, 'steel');
      for (const q of [W + s - 8, -W - 9]) pen.box(q, q + 8, -4, 4, Hb, Hb + 3.2, 'clad'); // stair heads
    } else for (let h = 0; h <= k; h += 4) { const x = Math.min(-W - 9, W + s + h * hl - 4); pen.box(x, x + 8, S + 0.5, S + 4.5, Hb, Hb + 3.2, 'clad'); } // stair heads
    pen.label(`B${no}`, 0, 0, Hb + 9, 'building');
  });

  // On the roof: every cooler, where the designer puts them.
  const units = roofGrid(P, b);
  if (units.length) {
    const it = pen.thing({ name: `${tag}: coolers on the roof`, kind: 'cooling', from: months.from, lines: [`${plural(units.length, 'unit')} of ${f1(P.hrMW)} MW, ${f1(P.hrL)} × ${f1(P.hrW)} m`, `The roof has room for ${f0(b.heatRejection.roofCapacity)}`] });
    pen.with({ layer: 'roof', item: it, from: months.from }, () => {
      for (const u of units) {
        pen.box(u.x0, u.x0 + u.w, u.y0, u.y0 + u.d, Hb + 0.5, Hb + P.hrH, 'cooler');
        const along = u.w >= u.d, len = along ? u.w : u.d, wide = along ? u.d : u.w, nf = Math.max(1, Math.round(len / 2.4)), dia = Math.min(wide * 0.72, 2.1);
        for (let i = 0; i < nf; i++) { const c = (i + 0.5) * (len / nf); pen.cyl(along ? u.x0 + c : u.x0 + u.w / 2, along ? u.y0 + u.d / 2 : u.y0 + c, dia, Hb + P.hrH, Hb + P.hrH + 0.25, 'fan'); }
      }
    });
  }

  // The generator yards: a container on its base tank, its silencer and its own flue; a transformer for each two sets.
  const g = b.generators, px0 = ex.x0, px1 = W - ring, setW = Math.min(P.pitch * 0.7, 3.5), lk = (b.block.road && b.block.road.linkM) || 0;
  // Sprinkler tanks, the pump house and the tanker stand (17.5 × 5 m at least: Ministry of Defence guide): the first clear
  // 32 m of a yard, beside the offices when that is free; otherwise the north end of the parking; otherwise the sets
  // close up to leave the room.
  const clear = (q) => {
    if (P.yardD >= 14) for (const side of g.twoYards ? [1, -1] : [1]) for (let row = 0; row <= q.reduce((m, p) => Math.max(m, p.row), 0); row++) {
      const xs = q.filter((p) => p.side === side && p.row === row).map((p) => p.x), lo = xs.length ? Math.min(...xs) : -W, hi = xs.length ? Math.max(...xs) + setW + 2.5 : -W, y = side * (N + ring + row * P.yardD);
      if (lo - 1 - W >= 32) return { x: W + 1, y, d: side };
      if (-W - lk - hi >= 32) return { x: hi + 0.5, y, d: side };
    }
    return null;
  };
  let pos = setPositions(sets, b, P), spot = clear(pos);
  const parked = !spot && px1 - px0 > 13, turned = parked && px1 - px0 < 33, keepM = parked ? (turned ? 34 : P.tankerBay > 0 ? 21 : 13) : 0;
  if (parked) spot = { x: px0 + 1, y: N - keepM, d: 1 };
  if (!spot) { const q = setPositions(sets, b, P, true); spot = clear(q); if (spot) pos = q; }
  const rowsDrawn = pos.reduce((m, q) => Math.max(m, q.row + 1), 0);
  // The yard, and the link road through it at the east end, from the road round the building to the campus roads (review N-10).
  const yard = (side, y) => { if (y.sets || (side > 0 && sets)) { const d = Math.max(y.depthM, rowsDrawn * P.yardD), y0 = side > 0 ? N + ring : S - ring - d, y1 = side > 0 ? N + ring + d : S - ring; pen.flat(W, -W - lk, y0, y1, 'concrete', 0.13); if (lk > 0) pen.with({ layer: 'roads' }, () => pen.flat(-W - lk, -W, y0, y1, 'asphalt', 0.12)); } };
  pen.with({ layer: 'standby', from: null }, () => { yard(1, g.north); if (g.twoYards) yard(-1, g.south); });
  const git = pen.thing({ name: `${tag}: standby sets`, kind: 'standby', from: months.from, lines: [`${plural(sets, 'set')} of ${f1(setMW)} MW in the option (the building design works out ${f0(g.sets)} of ${f1(P.genMWe)} MW)`, `${f1(P.pitch)} m apart, flues ${f1(g.flueHeightM)} m high`] });
  pen.with({ layer: 'standby', item: git, from: months.from }, () => {
    const w = setW, len = Math.min(P.genL, P.yardD - 4);
    pos.forEach((q, i) => {
      const z = q.lv * P.gantryH, y0 = q.side > 0 ? N + ring + q.row * P.yardD + 2 : S - ring - q.row * P.yardD - 2 - len, y1 = y0 + len;
      if (z > 0) pen.box(q.x - 0.4, q.x + w + 0.4, y0 - 0.5, y1 + 0.5, z - 0.35, z, 'steel');
      pen.box(q.x, q.x + w, y0, y1, z + 0.1, z + 0.9, 'tank'); pen.box(q.x + 0.1, q.x + w - 0.1, y0 + 0.1, y1 - 0.1, z + 0.9, z + P.genH, 'genset');
      const out = q.side > 0 ? y1 : y0, inn = q.side > 0 ? y0 : y1, d = q.side;
      pen.box(q.x + 0.3, q.x + w - 0.3, Math.min(out, out + d * 0.5), Math.max(out, out + d * 0.5), z + 1.2, z + P.genH - 0.3, 'louvre');
      if (q.top) { pen.tube('y', inn + d * 1.6, inn + d * 7, q.x + w / 2, 1.1, z + P.genH + 0.75, 'silencer'); pen.cyl(q.x + w / 2, inn + d * 1.2, 0.7, z + P.genH, g.flueHeightM, 'flue'); }
      if (P.trafo === 'yard' && q.lv === 0 && i % 2 === 0) { const ty = out + d * 1.6; pen.box(q.x + w - 0.4, q.x + w + 2, Math.min(ty, ty + d * 2.2), Math.max(ty, ty + d * 2.2), 0.1, 2.4, 'trafo'); }
    });
  });
  const it2 = pen.thing({ name: `${tag}: sprinkler tanks and tanker stand`, kind: 'fuel', from: months.from, lines: [`${f0(P.sprinkler)} m² for tanks and pump house, ${f0(P.tankerBay)} m² for the tanker stand`] });
  if (spot) pen.with({ layer: 'fuel', item: it2, from: months.from }, () => {
    const { x, y, d } = spot, put = (a, b, m, e, z, mat) => (turned ? pen.box(x + b, x + e, y + a, y + m, 0, z, mat) : pen.box(x + a, x + m, Math.min(y + d * b, y + d * e), Math.max(y + d * b, y + d * e), 0, z, mat));
    for (const a of [6, 16.5]) if (turned) pen.cyl(x + 6, y + a, 9.5, 0, 8, 'fuelTank'); else pen.cyl(x + a, y + d * 6.5, 9.5, 0, 8, 'fuelTank');
    put(23, 3, 30, 9, 4, 'clad2');
    if (P.tankerBay > 0 && !turned && (parked || P.yardD >= 20)) { const t0 = y + d * 13, a = Math.min(t0, t0 + d * 5.5); pen.flat(x + 2, x + 21, a, a + 5.5, 'paving', 0.16); tanker(pen, x + 3, a + 1.4); }
  });

  // The road round the building and the parking at the office end.
  const rd = b.block.road;
  pen.with({ layer: 'roads', from: null }, () => {
    if (rd.widthM > 0) pen.ring({ x0: W - ring, x1: -W + ring, y0: S - ring, y1: N + ring }, { x0: W - rd.clearM, x1: -W + rd.clearM, y0: S - rd.clearM, y1: N + rd.clearM });
    if (px1 - px0 > 12) {
      pen.flat(px0, px1, S, N, 'paving', 0.11);
      const perRow = Math.floor((px1 - px0 - 4) / 2.5); let left = b.parking.spaces;
      for (let r = 0; left > 0 && S + (Math.floor(r / 2) + 1) * 16 <= N - keepM + 0.5; r++) {
        const y = S + Math.floor(r / 2) * 16 + (r % 2 ? 11 : 0), n = Math.min(perRow, left); left -= n;
        for (let i = 0; i <= n; i++) pen.box(px0 + 2 + i * 2.5 - 0.06, px0 + 2 + i * 2.5 + 0.06, y, y + 4.8, 0.11, 0.14, 'line');
        pen.with({ from: months.from }, () => { for (let i = 0; i < n; i++) if (hash(i + r * 37, no) < 0.5) { const x = px0 + 2.35 + i * 2.5, m = CARS[Math.floor(hash(i, r + no) * 4)]; pen.box(x, x + 1.8, y + 0.3, y + 4.6, 0.35, 0.95, m); pen.box(x + 0.15, x + 1.65, y + 1.2, y + 3.6, 0.95, 1.5, 'glass'); } });
      }
    }
  });
  if (b.heatRejection.onGround > 0) {
    const hr = b.heatRejection, perCol = Math.max(1, Math.floor((D - 2) / (P.hrL + P.hrEnd))), it = pen.thing({ name: `${tag}: coolers on the ground`, kind: 'cooling', from: months.from, lines: [`${plural(hr.onGround, 'unit')} of ${f1(P.hrMW)} MW`] });
    pen.with({ layer: 'roof', item: it, from: months.from }, () => {
      pen.flat(-W + ring, -W + ring + hr.groundDepthM, S, N, 'concrete', 0.13);
      for (let i = 0; i < hr.onGround; i++) { const x = -W + ring + 3 + Math.floor(i / perCol) * (P.hrW + P.hrSide), y = S + 1 + (i % perCol) * (P.hrL + P.hrEnd); pen.box(x, x + P.hrW, y, y + P.hrL, 0.4, P.hrH, 'cooler'); for (let f = 0; f < 6; f++) pen.cyl(x + P.hrW / 2, y + ((f + 0.5) * P.hrL) / 6, Math.min(2.1, P.hrW * 0.72), P.hrH, P.hrH + 0.25, 'fan'); }
    });
  }
  return { setsDrawn: pos.length, over: rowsDrawn > Math.max(g.north.rows, g.south.rows), tanks: !!spot, engines: plan ? drawEngines(pen, tag, b, plan, no - 1) : [] };
}

// ---- Plant compounds: each gives its size (w along x, h along y) and draws itself in its own frame -------------------

function trafo(pen, x, y, w = 2.6, d = 2.6, h = 2.6) { pen.box(x, x + w, y, y + d, 0.1, h, 'trafo'); pen.box(x + w, x + w + 0.5, y + 0.3, y + d - 0.3, 0.4, h - 0.3, 'steel'); }

// Containerised engines either side of an aisle (Microsoft, Grange Castle; Hindlow for the rented units).
// One engine in its container, along the local x axis: ox its outer end (the stack's), d the way inwards (1 or -1), y its
// near side. Gas engines: Microsoft, Grange Castle; rented ones: Hindlow.
const ENGINE = Object.freeze({ L: 20.6, W: 4.5, pitch: 7.1, eh: 6.9, ehL: 19.4, aux: 21, tail: 8, aisle: 10.4 });
const RENTED = Object.freeze({ L: 15.3, W: 3.4, pitch: 6, eh: 3.4, ehL: 12, aux: 12, tail: 4, aisle: 10 });
function engineUnit(pen, ox, y, d, odd, { rented, stackM, heightM }) {
  const u = rented ? RENTED : ENGINE, bodyH = rented ? 3.0 : Math.min(4.6, heightM - 1.8), cool = rented ? 3.5 : 7;
  const at = (a, c) => [Math.min(ox + d * a, ox + d * c), Math.max(ox + d * a, ox + d * c)]; // from the outer end inwards
  { const [a, c] = at(rented ? cool : 0, u.L - cool); pen.box(a, c, y, y + u.W, 0.3, bodyH, rented ? 'rented' : odd ? 'engine' : 'engine2'); }
  for (const [s0, s1] of rented ? [[0, cool], [u.L - cool, u.L]] : [[u.L - cool, u.L]]) {
    const [a, c] = at(s0 + 0.15, s1 - 0.15); pen.box(a, c, y + 0.1, y + u.W - 0.1, rented ? 0.4 : 1.6, rented ? 2.9 : 3.6, 'cooler');
    const nf = rented ? 2 : 3; for (let f = 0; f < nf; f++) for (let k = 0; k < (rented ? 1 : 2); k++) pen.cyl(a + ((f + 0.5) * (c - a)) / nf, rented ? y + u.W / 2 : y + u.W * (k ? 0.74 : 0.26), rented ? 1.5 : 1.8, rented ? 2.9 : 3.6, rented ? 3.1 : 3.85, 'fan');
  }
  if (rented) { const sy = odd ? y - 0.75 : y + u.W + 0.75, [a, c] = at(6.2, 11); pen.tube('x', a, c, sy, 1.2, 1.2, 'silencer'); pen.cyl(d > 0 ? c - 0.5 : a + 0.5, sy, 0.6, 1.2, stackM, 'flue'); } else {
    const [a, c] = at(2.2, 8.4); pen.tube('x', a, c, y + u.W / 2, 1.7, bodyH + 1.1, 'silencer'); const [p, q] = at(9, 12.2); pen.box(p, q, y + 0.7, y + u.W - 0.7, bodyH, heightM - 0.6, 'louvre');
    pen.cyl(at(1.2, 1.2)[0], y + u.W / 2, 0.85, bodyH, stackM, 'flue');
  }
}

export function engineYard(units, { rented = false, stackM = 12, heightM = 7 } = {}) {
  const u = rented ? RENTED : ENGINE;
  const rows = Math.ceil(units / 2), xA = 1.2 + u.eh + 2 + 2.6 + 1.6, xB = xA + u.L + u.aisle, w = xB + u.L + 1.4 + 2.6 + 1.2, h = u.aux + rows * u.pitch + u.tail;
  const draw = (pen) => {
    pen.flat(0, w, 0, h, 'gravel', 0.12); pen.flat(xA + u.L, xB, 0, h - 1, 'asphalt', 0.14); pen.flat(1, w - 1, u.aux - 6.5, u.aux - 1.5, 'asphalt', 0.14);
    pen.fence(0, w, 0, h, 2.4, [xA + u.L + 1.5, xB - 1.5]);
    for (let i = 0; i < units; i++) {
      const left = i % 2 === 0, r = Math.floor(i / 2), y = u.aux + r * u.pitch + (u.pitch - u.W) / 2;
      engineUnit(pen, left ? xA : xB + u.L, y, left ? 1 : -1, r % 2, { rented, stackM, heightM });
      if (r % 2 === 0) trafo(pen, left ? xA - 1.4 - 2.6 : xB + u.L + 1.2, y + u.pitch / 2 + 0.6);
    }
    const nE = Math.max(1, Math.min(Math.ceil(units / 6), Math.floor((h - u.aux) / (u.ehL + 2)) || 1));
    for (let i = 0; i < nE; i++) { const y = u.aux + i * (u.ehL + 2.3); if (y + u.ehL <= h - 0.5 || i === 0) pen.box(1.2, 1.2 + u.eh, y, Math.min(y + u.ehL, h - 1), 0.6, rented ? 3.4 : 4.4, 'clad2'); }
    if (!rented) { pen.box(xA + 6, xA + 13.6, 2, 13, 0, 4.2, 'clad2'); pen.box(xB + 8, xB + 20, 3, 10.6, 0, 4.2, 'hall'); for (let i = 0; i < 4; i++) pen.cyl(3.4 + (i % 2) * 3.2, 4 + Math.floor(i / 2) * 3.2, 2.6, 0, 4, 'fuelTank'); pen.tube('y', u.aux - 2, h - 4, xA + u.L - 0.6, 0.5, 5.2, 'gasPipe'); pen.tube('y', u.aux - 2, h - 4, xB + 0.6, 0.5, 5.2, 'gasPipe'); } else pen.box(xB + 1, xB + 13, 2, 5, 0.3, 3, 'clad2');
  };
  return { w, h, draw, topM: stackM, arr: rented ? 'rentedYard' : 'engineYard', rented, stackM, heightM };
}

// ---- Engines beside the halls they serve (owner, 2026-12-15; OPEN-QUESTIONS 324) --------------------------------------
// A strip along each long side of the building, outside its standby yard and reached from that yard's service road: the
// container, its transformer at the outer end and 1.3 m clear. The units are the measured ones (ENGINE, RENTED).
const STRIP_M = 28;
const evenly = (total, n) => Array.from({ length: n }, (_, i) => Math.round(((i + 1) * total) / n) - Math.round((i * total) / n));

// Which engine stands at which building: shared evenly between the buildings, each group opposite a hall. Month by month
// the engines go first to the buildings that started last, so a building and its engines come together where they can.
// Rented engines that leave before the first of them arrives stand on the same strips, at the buildings already running.
// Returns null (no such engines), { why } (they do not fit opposite the halls) or the plan for each building.
function enginesByHall(all, model, starts, setsOf) {
  const own = all.filter((c) => c.shape.arr === 'engineYard'), rent = all.filter((c) => c.shape.arr === 'rentedYard');
  if (!own.length) return null;
  const P = model.P, b = model.block, g = b.generators, n = model.campus.buildings, per = b.halls.perRow, hall = (b.building.lengthM - b.building.supportStripM) / per;
  const sides = g.twoYards || b.halls.across === 2 ? [1, -1] : [1], bays = per * sides.length, most = (u) => Math.floor((hall - 1.5 + u.pitch - u.W) / u.pitch);
  const on = (i, m) => !starts || starts[i] == null || starts[i] <= m, started = (i) => (starts && starts[i] != null ? starts[i] : 0), units = (cs) => cs.reduce((s, c) => s + c.units, 0);
  const fill = (cs, quota) => {
    const out = quota.map(() => []);
    for (const c of [...cs].sort((x, y) => x.from - y.from)) {
      let left = c.units;
      for (const i of quota.map((_, k) => k).sort((x, y) => on(y, c.from) - on(x, c.from) || (on(x, c.from) ? started(y) - started(x) : started(x) - started(y)) || x - y)) { const k = Math.min(left, quota[i] - out[i].length); for (let j = 0; j < k; j++) out[i].push(c); left -= k; }
    }
    return out;
  };
  const share = evenly(units(own), n);
  if (Math.ceil(Math.max(...share) / bays) > most(ENGINE)) return { why: `${f0(Math.max(...share))} engines at each building are more than fit opposite its halls` };
  const by = fill(own, share), first = own.reduce((m, c) => Math.min(m, c.from), Infinity);
  let hired = null;
  if (rent.length && rent.every((c) => c.to != null && c.to <= first)) {
    const from = rent.reduce((m, c) => Math.min(m, c.from), Infinity), running = Array.from({ length: n }, (_, i) => i).filter((i) => on(i, from)), at = running.length ? running : Array.from({ length: n }, (_, i) => i), q = evenly(units(rent), at.length);
    if (Math.ceil(Math.max(...q) / bays) <= most(RENTED)) hired = fill(rent, Array.from({ length: n }, (_, i) => (at.includes(i) ? q[at.indexOf(i)] : 0)));
  }
  // The strip starts outside the yard as drawn: deeper than the design's when the option has more sets.
  const rows = Math.max(0, ...Array.from({ length: n }, (_, i) => setPositions(setsOf(i), b, P).reduce((m, q) => Math.max(m, q.row + 1), 0)));
  const yard = (side) => { const y = side > 0 ? g.north : g.south; return y.sets ? Math.max(y.depthM, rows * P.yardD) : 0; };
  return { sides, yardM: { 1: yard(1), '-1': yard(-1) }, own: by, rented: hired, moved: new Set([...own, ...(hired ? rent : [])]) };
}

// The same campus with each block wider by its engine strips: every arrangement of the buildings that the buildable area
// could hold, the one needing the least land first.
function stripBlock(model, plan) {
  const b = model.block, B = b.block, add = (side) => (plan.sides.includes(side) ? STRIP_M : 0) + plan.yardM[side] - (side > 0 ? b.generators.north : b.generators.south).depthM;
  const n = add(1), s = add(-1), widthM = B.widthM + n + s;
  return { ...b, block: { ...B, widthM, areaM2: B.lengthM * widthM, cornersM2: B.cornersM2 + B.lengthM * (n + s), extent: { ...B.extent, y0: B.extent.y0 - s, y1: B.extent.y1 + n } } };
}
// Each building placed on its own (OPEN-QUESTIONS 325): only the wider block matters, not the campus arrangement.
const stripModel = (model, plan) => { const block = stripBlock(model, plan); return { ...model, block, campus: computeCampus(model.P, block, model.campus.buildings) }; };
function withStrips(model, plan, site) {
  const block = stripBlock(model, plan);
  const g = site.grid; let i0 = g.nx, i1 = -1, j0 = g.ny, j1 = -1;
  for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) if (g.env[i + j * g.nx]) { i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j); }
  const U = (i1 - i0 + 1) * g.cell, V = (j1 - j0 + 1) * g.cell, out = [], count = model.campus.buildings;
  for (let columns = 1; columns <= count; columns++) for (const side of ['east', 'north']) {
    const campus = computeCampus(model.P, block, count, { columns, side }), L = campus.fenceLengthM, H = campus.fenceWidthM;
    if ((L <= U && H <= V) || (H <= U && L <= V)) out.push({ ...model, block, campus });
  }
  return out.sort((x, y) => x.campus.score - y.campus.score);
}

// One building's engines, in the building's own frame. Returns what stands on each strip.
function drawEngines(pen, tag, b, plan, i) {
  const Lb = b.building.lengthM, D = b.building.depthM, s = b.building.supportStripM, per = b.halls.perRow, hall = (Lb - s) / per, W = -Lb / 2, out = [];
  const own = plan.own[i], hired = plan.rented ? plan.rented[i] : [], first = own.reduce((m, c) => Math.min(m, c.from), Infinity), items = new Map();
  const itemOf = (c) => { const k = `${c.key}|${c.from}|${c.to}`; if (!items.has(k)) { const n = [...own, ...hired].filter((q) => q.key === c.key && q.from === c.from && q.to === c.to).length; items.set(k, pen.thing({ name: `${tag}: ${c.shape.rented ? 'rented engines' : 'engines'} beside the halls`, kind: 'plant', from: c.from, to: c.to, lines: [c.title, `${plural(n, 'unit')} of ${f1(c.unitMW)} MW: ${f0(n * c.unitMW)} MW`, 'Each group is centred on the halls it serves', `Month ${c.from}${c.to != null ? ` to month ${c.to}, then removed` : ' onwards'}`], arr: c.shape.arr })); } return items.get(k); };
  for (const side of plan.sides) {
    const y0 = side * (D / 2 + b.block.road.ringM + plan.yardM[side]), host = pen.fr, fr = { swap: !host.swap, pt: ([a, x]) => host.pt([x, y0 + side * a]) }, tally = new Map();
    const group = (cs, u) => evenly(cs.length, per * plan.sides.length).reduce((done, here, q) => {
      if (plan.sides[q % plan.sides.length] === side && here) {
        const mid = W + s + (Math.floor(q / plan.sides.length) + 0.5) * hall;
        for (let j = 0; j < here; j++) {
          const c = cs[done + j], x = mid + (j - (here - 1) / 2) * u.pitch - u.W / 2, ox = 1.5 + u.L;
          pen.with({ fr, layer: 'plant', item: itemOf(c), from: c.from, to: c.to }, () => { engineUnit(pen, ox, x, -1, j % 2, c.shape); if (j % 2 === 0) trafo(pen, ox + 1.2, j + 1 < here ? x + (u.pitch + u.W) / 2 - 1.3 : x + u.W / 2 - 1.3); });
          const k = `${c.key}|${c.to}`, e = tally.get(k) || { key: c.key, units: 0, unitMW: c.unitMW, from: c.from, to: c.to, arr: c.shape.arr }; e.units++; e.from = Math.min(e.from, c.from); tally.set(k, e);
        }
      }
      return done + here;
    }, 0);
    if (own.length) {
      pen.with({ fr, layer: 'plant', to: first }, () => pen.flat(0.4, STRIP_M - 0.4, W, -W, 'pad', 0.11));
      pen.with({ fr, layer: 'plant', from: first }, () => {
        pen.flat(0.4, STRIP_M - 0.4, W, -W, 'gravel', 0.12);
        pen.tube('y', W + s, -W - 2, 0.8, 0.5, 5.2, 'gasPipe'); for (let h = 0; h <= per; h++) pen.cyl(0.8, Math.min(-W - 2.5, W + s + h * hall + 0.4), 0.3, 0, 5, 'steel');
        if (s >= 24) { pen.box(3, 3 + ENGINE.eh, W + 3, W + 3 + ENGINE.ehL, 0.6, 4.4, 'clad2'); pen.box(13, 20.6, W + 3, W + 15, 0, 4.2, 'hall'); for (let j = 0; j < 4; j++) pen.cyl(15 + (j % 2) * 3.2, W + 18 + Math.floor(j / 2) * 3.2, 2.6, 0, 4, 'fuelTank'); } else if (s >= 9) pen.box(2, 2 + ENGINE.ehL, W + 1, W + 1 + ENGINE.eh, 0.6, 4.4, 'clad2');
      });
    }
    group(own, ENGINE); group(hired, RENTED);
    const p = host.pt([W, y0]), q = host.pt([-W, y0 + side * STRIP_M]), rect = { x0: Math.min(p[0], q[0]), y0: Math.min(p[1], q[1]), x1: Math.max(p[0], q[0]), y1: Math.max(p[1], q[1]) };
    for (const e of tally.values()) out.push({ ...e, mw: e.units * e.unitMW, rect, side });
  }
  if (own.length) pen.with({ layer: 'plant', from: first }, () => pen.label(plural(own.length, 'engine'), W + s + hall * Math.ceil(per / 4), D / 2 + b.block.road.ringM + plan.yardM[1] + STRIP_M / 2, 18, 'plant'));
  return out;
}

export function engineHall(units, { stackM = 25 } = {}) {
  const pitch = 7, hallW = 24.5, ann = 4.3, L = units * pitch + 2 * ann, ex = 16.2, rad = 13.8, w = L + 10, h = 5 + rad + 4 + hallW + ex + 5;
  const draw = (pen) => {
    pen.flat(0, w, 0, h, 'gravel', 0.12); pen.ring({ x0: 0, x1: w, y0: 0, y1: h }, { x0: 5, x1: w - 5, y0: 5, y1: h - 5 }, 'asphalt', 0.14);
    const y0 = 5 + rad + 4, y1 = y0 + hallW, x0 = 5;
    pen.box(x0, x0 + ann, y0, y1, 0, 8, 'clad2'); pen.box(x0 + L - ann, x0 + L, y0, y1, 0, 8, 'clad2');
    pen.box(x0 + ann, x0 + L - ann, y0, y1, 0, 9.6, 'hall'); pen.box(x0 + ann, x0 + L - ann, y0 + 5, y1 - 5, 9.6, 11.15, 'hall');
    for (let i = 0; i < units; i++) {
      const x = x0 + ann + (i + 0.5) * pitch;
      pen.box(x - 2.6, x + 2.6, y0 + 6, y0 + 10, 11.15, 13, 'louvre'); pen.tube('y', y1 + 0.5, y1 + 11.5, x, 2.4, 4, 'silencer'); pen.box(x - 1.6, x + 1.6, y1 + 2, y1 + 6, 0, 2.4, 'steel');
      const gx = x0 + ann + (Math.floor(i / 4) * 4 + Math.min(4, units - Math.floor(i / 4) * 4) / 2) * pitch; pen.cyl(gx + (i % 2 ? 0.95 : -0.95), y1 + 13 + (i % 4 > 1 ? 0.95 : -0.95), 1.5, 0, stackM, 'flue');
      for (let r = 0; r < 2; r++) { pen.box(x - 3.2, x + 3.2, 5 + r * 7, 5 + r * 7 + 6.4, 2.4, 3.6, 'cooler'); for (let f = 0; f < 2; f++) pen.cyl(x - 1.6 + f * 3.2, 8.2 + r * 7, 2.6, 3.6, 3.9, 'fan'); }
    }
  };
  return { w, h, draw, topM: stackM, arr: 'engineHall' };
}

// Aero-derivative gas turbines side by side (Shannonbridge); a combined cycle adds a boiler behind each.
export function turbineYard(units, { stackM = 30, combined = false } = {}) {
  const pitch = 30, deep = combined ? 70 : 48, w = units * pitch + 10, h = deep + 12;
  const draw = (pen) => {
    pen.flat(0, w, 0, h, 'gravel', 0.12); pen.flat(0, w, 0, 6, 'asphalt', 0.14); pen.flat(0, w, h - 5, h, 'asphalt', 0.14); pen.fence(0, w, 0, h, 2.4, [w / 2 - 4, w / 2 + 4]);
    for (let i = 0; i < units; i++) {
      const x = 5 + i * pitch + 9;
      pen.box(x, x + 4.2, 9, 19, 0.5, 4.8, 'turbine'); pen.box(x, x + 4.2, 19, 33, 0.5, 5.2, 'turbine'); pen.box(x - 2.2, x + 6.4, 21, 29, 5.6, 12, 'louvre'); pen.box(x + 0.4, x + 3.8, 33, 38, 0.5, 6, 'steel');
      if (combined) { pen.box(x - 2, x + 6.2, 38, 56, 0.5, 20, 'hall'); pen.cyl(x + 2.1, 59, 3.3, 0, stackM, 'flue'); } else pen.cyl(x + 2.1, 41, 3.3, 0, stackM, 'flue');
      trafo(pen, x + 9, 9, 7, 5, 5); pen.box(x + 9, x + 15, 24, 27, 0.3, 3, 'clad2');
    }
  };
  return { w, h, draw, topM: stackM, arr: 'turbineYard' };
}

// Fuel cells: compounds of eight double rows with the electrical pads between (Colchester).
export function fuelCellYard(units, unitMW) {
  const perC = Math.max(1, Math.round(4.99 / unitMW)), nC = Math.ceil(units / perC), cols = Math.min(3, nC), rows = Math.ceil(nC / cols), cw = 31.8, ch = 35.7, w = cols * (cw + 5) + 3, h = rows * (ch + 5) + 3;
  const draw = (pen) => {
    pen.flat(0, w, 0, h, 'asphalt', 0.12); let left = units;
    for (let c = 0; c < nC; c++) {
      const x = 4 + (c % cols) * (cw + 5), y = 4 + Math.floor(c / cols) * (ch + 5), here = Math.min(perC, left); left -= here;
      pen.flat(x, x + cw, y, y + ch, 'concrete', 0.15); pen.fence(x, x + cw, y, y + ch, 2.4);
      const bars = Math.ceil((8 * here) / perC);
      for (let r = 0; r < bars; r++) { const bx = x + 1.5 + (r % 2) * 17.6, by = y + 2 + Math.floor(r / 2) * 8.4; for (let m = 0; m < 4; m++) { pen.box(bx + m * 2.75, bx + m * 2.75 + 2.6, by, by + 1.3, 0.3, 2.3, 'fuelCell'); pen.box(bx + m * 2.75, bx + m * 2.75 + 2.6, by + 1.5, by + 2.8, 0.3, 2.3, 'fuelCell'); } }
      for (let t = 0; t < 4; t++) trafo(pen, x + 13.7, y + 3 + t * 8.4, 2.6, 2.4, 2.2);
    }
  };
  return { w, h, draw, topM: 3, arr: 'fuelCellYard' };
}

// Battery containers: two rows, then their inverters, then a track (Old Wood Energy Park).
export function bessYard(units) {
  const cols = Math.min(12, Math.max(4, Math.ceil(Math.sqrt(units * 0.9)))), rows = Math.ceil(units / cols), blocks = Math.ceil(rows / 2), bh = 3 * 5.4 + 4.5, w = cols * 9 + 8, h = blocks * bh + 9;
  const draw = (pen) => {
    pen.flat(0, w, 0, h, 'gravel', 0.12); pen.fence(0, w, 0, h, 2.4, [1, 5.5]); pen.flat(0.5, 5, 0, h, 'asphalt', 0.14);
    for (let b = 0; b < blocks; b++) pen.flat(0.5, w - 1, 1 + b * bh, 5.5 + b * bh, 'asphalt', 0.14);
    for (let i = 0; i < units; i++) {
      const r = Math.floor(i / cols), b = Math.floor(r / 2), x = 6.5 + (i % cols) * 9, y = 5.9 + b * bh + (r % 2) * 10.8;
      pen.box(x, x + 6.06, y, y + 2.5, 0.3, 3.2, 'battery'); pen.box(x + 0.4, x + 5.6, y - 0.12, y + 2.62, 0.8, 2.6, 'louvre');
      if (r % 2 === 0) pen.box(x, x + 6.06, y + 5.4, y + 7.8, 0.3, 2.6, 'trafo');
    }
    pen.cyl(w - 5, h - 4.5, 5, 0, 5, 'fuelTank');
  };
  return { w, h, draw, topM: 5, arr: 'bessYard' };
}

// Liquid fuel: upright tanks, three to a bund, the pump house and two tanker stands.
export function tankFarm(m3) {
  const big = m3 > 6000, vol = big ? 2060 : m3 > 900 ? 966 : 250, d = big ? 13.5 : vol > 500 ? 10.5 : 6.2, th = big ? 14.4 : vol > 500 ? 11.2 : 8.3, n = Math.max(1, Math.ceil(m3 / vol - 1e-9));
  const cc = 1.45 * d, per = 3, bunds = Math.ceil(n / per), bw = Math.min(n, per) * cc + 4, bd = cc + 6, cols = Math.min(2, bunds), rows = Math.ceil(bunds / cols), w = cols * (bw + 6) + 4, h = rows * (bd + 6) + 26;
  const free = bw * bd - (Math.min(n, per) - 1) * (Math.PI / 4) * d * d, wall = Math.max(1, Math.ceil(((1.1 * vol) / free) * 10) / 10);
  const draw = (pen) => {
    pen.flat(0, w, 0, h, 'gravel', 0.12); pen.fence(0, w, 0, h, 2.4, [w / 2 - 4, w / 2 + 4]); pen.flat(0, w, 1, 21, 'asphalt', 0.14);
    for (let b = 0; b < bunds; b++) {
      const x = 5 + (b % cols) * (bw + 6), y = 24 + Math.floor(b / cols) * (bd + 6);
      pen.flat(x, x + bw, y, y + bd, 'concrete', 0.15); pen.box(x, x + bw, y, y + 0.4, 0, wall, 'bund'); pen.box(x, x + bw, y + bd - 0.4, y + bd, 0, wall, 'bund'); pen.box(x, x + 0.4, y, y + bd, 0, wall, 'bund'); pen.box(x + bw - 0.4, x + bw, y, y + bd, 0, wall, 'bund');
      for (let i = 0; i < per && b * per + i < n; i++) { const cx = x + 2 + cc * (i + 0.5), cy = y + bd / 2; pen.cyl(cx, cy, d, 0.2, th, 'fuelTank'); pen.cyl(cx, cy, d * 0.6, th, th + 0.5, 'silencer'); pen.box(cx - 0.5, cx + 0.5, cy - d / 2 - 0.9, cy - d / 2, 0.2, th + 0.6, 'steel'); }
    }
    pen.box(w - 14, w - 3.3, 3, 13.7, 0, 4.5, 'clad2'); for (let i = 0; i < 2; i++) { pen.flat(4, 23, 4 + i * 8, 9.6 + i * 8, 'paving', 0.17); if (w > 45) tanker(pen, 5, 5.3 + i * 8); }
  };
  return { w, h, draw, topM: th, arr: 'tankFarm', tanks: n, tankM3: vol, bunds, wallM: wall };
}

// Where the gas arrives: filters, meters and pressure reduction in a fenced compound.
export function gasCompound() {
  const w = 38, h = 28;
  const draw = (pen) => {
    pen.flat(0, w, 0, h, 'gravel', 0.12); pen.fence(0, w, 0, h, 2.4, [2, 8]); pen.flat(2, 8, 0, h - 2, 'asphalt', 0.14);
    pen.box(11, 18, 20, 25, 0, 3.2, 'clad2'); pen.box(20, 27, 20, 25, 0, 3.2, 'clad2'); pen.box(29, 35, 20, 25, 0, 3.2, 'clad2');
    for (let i = 0; i < 3; i++) { pen.tube('x', 11, 35, 5 + i * 4, 0.7, 1.4, 'gasPipe'); pen.tube('x', 14, 18, 5 + i * 4, 1.5, 1.6, 'steel'); pen.cyl(22 + i * 2, 5 + i * 4, 0.9, 0.2, 2.6, 'gasPipe'); for (let k = 0; k < 4; k++) pen.box(12 + k * 7, 12.4 + k * 7, 4.8 + i * 4, 5.2 + i * 4, 0.1, 1.1, 'steel'); }
    pen.tube('y', 5, 13, 11, 0.7, 1.4, 'gasPipe'); pen.tube('y', 5, 13, 35, 0.7, 1.4, 'gasPipe');
  };
  return { w, h, draw, topM: 3.2, arr: 'gasCompound' };
}

// A substation compound of w × h metres: open-air (AIS) or indoor switchgear (GIS).
// Transformers stand with open gaps between them, not fire walls (the owner, 2026-12-19, OPEN-QUESTIONS 322 (c)): IEC
// 61936-1 asks for 10 m between oil transformers of 20,000 to 45,000 L and 15 m above; the oil volume is a judgement
// (110 to 150 kV grid transformers in the first band, 220 to 400 kV in the second).
const TRAFO_GAP_M = (ehv) => (ehv ? 15 : 10);
export function substation(w, h, { gis = false, transformers = 3, ehv = false } = {}) {
  const draw = (pen) => {
    pen.flat(0, w, 0, h, 'gravel', 0.12); pen.fence(0.5, w - 0.5, 0.5, h - 0.5, 2.8, [w * 0.12, w * 0.12 + 6]); pen.ring({ x0: 2, x1: w - 2, y0: 2, y1: h - 2 }, { x0: 6.5, x1: w - 6.5, y0: 6.5, y1: h - 6.5 }, 'asphalt', 0.14);
    if (gis) {
      const bl = Math.min(ehv ? 113 : 55, w - 18), bd = ehv ? 28 : 19, bh = ehv ? 14.5 : 12, cx = w / 2, step = Math.min(5.2 + TRAFO_GAP_M(ehv), (w - 18) / transformers), x0 = cx - (transformers * step) / 2;
      pen.box(cx - bl / 2, cx + bl / 2, h - 8 - bd, h - 8, 0, bh, 'gis'); pen.box(cx - bl / 2, cx + bl / 2, h - 8 - bd - 0.1, h - 7.9, bh - 3.4, bh - 1.4, 'louvre');
      const ml = Math.min(54, w - 18), my = 8; pen.box(cx - ml / 2, cx + ml / 2, my, my + 16, 0, 6, 'clad2');
      const ty = my + 16 + Math.max(2, (h - 16 - bd - my - 16 - 11) / 2);
      for (let t = 0; t < transformers; t++) { const x = x0 + t * step + step / 2; pen.box(x - 2.6, x + 2.6, ty + 2.2, ty + 8.8, 0.4, 4.6, 'trafo'); for (let k = 0; k < 3; k++) pen.cyl(x - 1.6 + k * 1.6, ty + 5.5, 0.4, 4.6, 6.4, 'insulator'); pen.box(x - 3.6, x - 2.8, ty + 2.6, ty + 8.4, 0.6, 4, 'steel'); pen.box(x + 2.8, x + 3.6, ty + 2.6, ty + 8.4, 0.6, 4, 'steel'); }
      return;
    }
    const cb = ehv ? [48, 24, 7] : [22, 10, 5], pitch = ehv ? 20 : 14, bays = Math.max(2, Math.min(14, Math.floor((w - 30) / pitch))), bx0 = (w - bays * pitch) / 2, yT = 9, ph = ehv ? 5 : 3.2, hz = ehv ? 8 : 5.6;
    const y1 = yT + (ehv ? 30 : 22), dep = h - 10 - y1, at = (f) => y1 + dep * f, yA = at(0.36), yB = at(0.52), phase = [-1, 0, 1].map((p) => p * ph * 0.85), busY = (y, p) => y + phase[p] * 0.8;
    const step = Math.min(Math.max(29, 9 + TRAFO_GAP_M(ehv)), (w - cb[0] - 26) / transformers);
    for (let t = 0; t < transformers; t++) {
      const x = cb[0] + 18 + t * step; pen.flat(x, x + 18.5, yT, yT + 14.4, 'concrete', 0.16); pen.box(x, x + 18.5, yT, yT + 0.3, 0, 0.8, 'bund'); pen.box(x, x + 18.5, yT + 14.1, yT + 14.4, 0, 0.8, 'bund'); pen.box(x, x + 0.3, yT, yT + 14.4, 0, 0.8, 'bund'); pen.box(x + 18.2, x + 18.5, yT, yT + 14.4, 0, 0.8, 'bund');
      pen.box(x + 4.5, x + 13.5, yT + 4, yT + 10, 0.5, 6, 'trafo'); pen.tube('x', x + 5.5, x + 12.5, yT + 7, 1.5, 7.2, 'steel'); pen.box(x + 1.4, x + 3.8, yT + 3, yT + 11, 0.5, 5, 'steel'); pen.box(x + 14.2, x + 16.6, yT + 3, yT + 11, 0.5, 5, 'steel');
      for (let k = 0; k < 3; k++) pen.cyl(x + 6 + k * 3, yT + 9.4, 0.5, 6, 8.6, 'insulator');
    }
    // Two sets of busbars the length of the yard; in each bay the isolators, breakers and instrument transformers in
    // line for each phase, the conductors above them, and the line gantry at the far side.
    for (const y of [yA, yB]) for (let p = 0; p < 3; p++) {
      pen.tube('x', bx0, bx0 + bays * pitch, busY(y, p), 0.4, hz, 'steel');
      for (let b = 0; b <= bays; b++) { pen.cyl(bx0 + b * pitch, busY(y, p), 0.4, 0, hz - 2.4, 'steel'); pen.cyl(bx0 + b * pitch, busY(y, p), 0.7, hz - 2.4, hz, 'insulator'); }
    }
    for (let b = 0; b < bays; b++) {
      const x = bx0 + (b + 0.5) * pitch;
      for (let p = 0; p < 3; p++) {
        const px = x + phase[p];
        for (const [f, kind] of [[0.05, 'i'], [0.13, 'c'], [0.21, 'b'], [0.66, 'b'], [0.74, 'c'], [0.82, 'i']]) {
          const y = at(f);
          if (kind === 'b') { pen.box(px - 0.5, px + 0.5, y - 1.6, y + 1.6, 0, 1.6, 'steel'); pen.cyl(px, y - 1, 0.6, 1.6, hz - 1, 'insulator'); pen.cyl(px, y + 1, 0.6, 1.6, hz - 1, 'insulator'); } else { pen.cyl(px, y, 0.45, 0, kind === 'c' ? 2.2 : 2.8, 'steel'); pen.cyl(px, y, kind === 'c' ? 0.9 : 0.6, kind === 'c' ? 2.2 : 2.8, hz - 0.6, 'insulator'); }
        }
        pen.tube('y', at(0.05), at(0.92), px, 0.22, hz + 1.6, 'steel');
      }
      const gy = at(0.92), gh = ehv ? 13 : 9, half = pitch * 0.44;
      pen.box(x - half, x - half + 0.7, gy, gy + 0.7, 0, gh, 'steel'); pen.box(x + half - 0.7, x + half, gy, gy + 0.7, 0, gh, 'steel'); pen.box(x - half, x + half, gy, gy + 0.7, gh - 0.8, gh, 'steel');
      if (b % 2 === 0) pen.box(x + half + 0.4, x + half + 3, at(0.28), at(0.28) + 4, 0, 2.8, 'clad2'); // relay kiosk
    }
    pen.flat(6.5, w - 6.5, at(0.275), at(0.275) + 4, 'asphalt', 0.15); pen.flat(6.5, w - 6.5, at(0.59), at(0.59) + 4, 'asphalt', 0.15);
    pen.box(9, 9 + cb[0], yT, yT + cb[1], 0, cb[2], 'clad2'); pen.box(8.9, 9.1 + cb[0], yT - 0.1, yT + cb[1] + 0.1, cb[2] - 2.2, cb[2] - 0.9, 'louvre');
  };
  return { w, h, draw, topM: gis ? 14.5 : ehv ? 13 : 9, arr: gis ? 'substationGis' : 'substationAis' };
}

function plainBlock(w, h, heightM, mat = 'plain') {
  return { w: w + 4, h: h + 4, topM: heightM, arr: 'plain', draw: (pen) => { pen.flat(0, w + 4, 0, h + 4, 'gravel', 0.12); pen.fence(0, w + 4, 0, h + 4, 2.4); pen.box(2, w + 2, 2, h + 2, 0, heightM, mat); } };
}

// ---- What the option needs on the ground, as compounds ----------------------------------------------------------------

const YARD_MAX = { container: 22, hall: 12, turbine: 5, fuelCells: 135, bess: 120 };
const splitEven = (n, max) => { const k = Math.ceil(n / max), out = []; let left = n; for (let i = 0; i < k; i++) { const here = Math.ceil(left / (k - i)); out.push(here); left -= here; } return out; };

// One role of plant (top-up or bridging) as yards. steps: [{ month, units }].
function plantCompounds(plant, role, steps, to) {
  const t = TECH[plant.tech]; if (!t || t.offsite || !(plant.units > 0)) return [];
  const stackM = t.p.stackM || 0, name = t.name, hs = SPATIAL.gasEngine.p.containerHeightM;
  const kind = { gasRecip: 'hall', chp: 'hall', gasRecipHs: 'container', dieselPrime: 'container', rented: 'container', rentedHvo: 'container', gasTurbine: 'turbine', gasTurbineCc: 'turbine', fuelCell: 'fuelCells' }[plant.tech] || 'plain';
  const out = [];
  for (const st of steps) {
    const groups = kind === 'plain' ? [st.units] : splitEven(st.units, kind === 'fuelCells' ? Math.max(1, Math.round((4.99 * 9) / plant.unitMW)) : YARD_MAX[kind]);
    for (const n of groups) {
      const rented = plant.tech === 'rented' || plant.tech === 'rentedHvo';
      const shape = kind === 'container' ? engineYard(n, { rented, stackM, heightM: hs }) : kind === 'hall' ? engineHall(n, { stackM }) : kind === 'turbine' ? turbineYard(n, { stackM, combined: plant.tech === 'gasTurbineCc' }) : kind === 'fuelCells' ? fuelCellYard(n, plant.unitMW)
        : plainBlock(Math.sqrt(n * plant.unitMW * (t.p.m2PerMW || 200) * 1.5), Math.sqrt((n * plant.unitMW * (t.p.m2PerMW || 200)) / 1.5), 10);
      out.push({ key: role, group: role, layer: 'plant', kind: 'plant', tech: plant.tech, units: n, unitMW: plant.unitMW, mw: n * plant.unitMW, from: st.month, to, shape, title: name, gas: t.fuel === 'gas', anchor: 'plant', short: rented ? 'Rented' : kind === 'turbine' ? 'Turbines' : kind === 'fuelCells' ? 'Fuel cells' : kind === 'plain' ? name.split(' ')[0] : 'Engines', runM2: n * plant.unitMW * (t.p.m2PerMW || 0) });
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
    const s = TECH.substation.p, gis = v.C17 === 'GIS', ehv = band === 'ehv', ha = ehv ? (gis ? s.haGIS_ehv : s.haAIS_ehv) : gis ? s.haGIS_hv : s.haAIS_hv, A = ha * 1e4, lw = SPATIAL.substation.p.lw, w = Math.sqrt(A * lw);
    const tr = Math.max(2, Math.ceil(fullMW / 0.95 / (ehv ? 460 : 240)) + 1);
    out.push({ key: 'gridSub', group: 'gridSub', layer: 'grid', kind: 'grid', from: null, to: null, shape: substation(w, A / w, { gis, ehv, transformers: Math.min(tr, 6) }), title: 'Grid substation', lines: [`${f0(fullMW)} MW at ${ehv ? '220 to 400' : '110 to 150'} kV, ${gis ? 'indoor (GIS)' : 'open-air (AIS)'}`, `${f1(ha)} ha (the tool's figure)`], anchor: 'poc', short: 'Grid substation', runM2: A });
  } else if (fullMW > 0 && band === 'mv') out.push({ key: 'gridSub', group: 'gridSub', layer: 'grid', kind: 'grid', from: null, to: null, shape: plainBlock(16, 8, SPATIAL.substation.p.mvHeightM, 'clad2'), title: 'Grid switchroom', lines: [`${f0(fullMW)} MW at 11 to 33 kV`], anchor: 'poc', short: 'Switchroom' });
  const plants = [];
  const keepBridge = v.C1 !== 'bridge' || v.C3 !== 'remove';
  if (sz.prime) plants.push(...plantCompounds(sz.prime, 'prime', sz.prime.steps && sz.prime.steps.length ? sz.prime.steps.map((s) => ({ month: s.month, units: s.units })) : [{ month: sz.prime.availMonth ?? first, units: sz.prime.units }], null));
  // The month the bridging plant leaves; null when it stays. The run writes an endless month (Infinity) for plant with no
  // closure of its own, also when the option removes the bridge at the grid connection (C3 'remove'); a study file
  // writes that as null. Removed: it leaves at the grid connection (sz.T), or at its own closure if that comes first.
  // (Found 2026-12-16: the app drew the rented plant of a live option as staying, the page's saved option as leaving.)
  const own = sz.bridge && Number.isFinite(sz.bridge.endMonth) ? sz.bridge.endMonth : null;
  const end = keepBridge ? own : own != null && Number.isFinite(sz.T) ? Math.min(own, sz.T) : own ?? sz.T ?? null, bridgeTo = Number.isFinite(end) ? end : null;
  const bridge = sz.bridge ? plantCompounds(sz.bridge, 'bridge', [{ month: sz.bridge.availMonth ?? first, units: sz.bridge.units }], bridgeTo) : [];
  if ([...plants, ...bridge].some((c) => c.gas)) out.push({ key: 'gas', group: 'gas', layer: 'fuel', kind: 'fuel', from: [...plants, ...bridge].filter((c) => c.gas).reduce((m, c) => Math.min(m, c.from), Infinity), to: null, shape: gasCompound(), title: 'Gas reception', lines: ['Filters, meters and pressure reduction'], anchor: 'gas', short: 'Gas reception' });
  const sto = (sz.storage && sz.storage.mwh) || 0, bk = (sz.backup && sz.backup.bessMWh) || 0;
  if (sto + bk > 1e-9) { const u = SPATIAL.bess.p.unitMWh; for (const n of splitEven(Math.ceil((sto + bk) / u - 1e-9), YARD_MAX.bess)) out.push({ key: 'bess', group: 'bess', layer: 'plant', kind: 'plant', units: n, unitMW: u, from: first, to: null, shape: bessYard(n), title: 'Battery storage', lines: [`${plural(n, 'container')} of ${u} MWh`], anchor: 'substation', short: 'Batteries', clearBuildingM: SPATIAL.bess.p.sepBuildingM, runM2: n * u * TECH.bess.p.m2PerMWh }); }
  out.push(...plants);
  if (sz.backup && sz.backup.fuelM3 > 0) { const s = tankFarm(sz.backup.fuelM3); out.push({ key: 'fuel', group: 'fuel', layer: 'fuel', kind: 'fuel', from: sz.backup.availMonth ?? first, to: null, shape: s, title: 'Standby fuel store', lines: [`${f0(sz.backup.fuelM3)} m³ for ${f0(sz.backup.autonomyH)} h, in ${plural(s.tanks, 'tank')} of ${f0(s.tankM3)} m³`, `${plural(s.bunds, 'bund')}, walls ${f1(s.wallM)} m (110 % of one tank)`], anchor: 'campus', short: 'Fuel', runM2: sz.backup.fuelM3 * TECH.fuelStorage.p.m2PerM3 }); }
  out.push(...bridge); // last: rented plant may stand on land that a later yard takes
  return out;
}

// ---- Finding room -----------------------------------------------------------------------------------------------------

const PERIM_M = 12; // judgement: a 7 m road and a belt of trees outside it, with the 10 m setback
const MARGIN = 4; // half of the 8 m road round each compound

function roomFinder(site, taken, buildings) {
  const g = site.grid, { nx, ny, cell, u0, v0 } = g, free = new Uint8Array(nx * ny);
  for (let q = 0; q < free.length; q++) free[q] = g.env[q] ? 1 : 0;
  const block = (r) => { const i0 = Math.max(0, Math.floor((r.x0 - u0) / cell + 1e-6)), i1 = Math.min(nx, Math.ceil((r.x1 - u0) / cell - 1e-6)), j0 = Math.max(0, Math.floor((r.y0 - v0) / cell + 1e-6)), j1 = Math.min(ny, Math.ceil((r.y1 - v0) / cell - 1e-6)); for (let j = j0; j < j1; j++) free.fill(0, i0 + j * nx, Math.max(i0, i1) + j * nx); };
  taken.forEach(block);
  let S = null, stale = true; // the sums are made again only when some land has been taken
  const sum = () => { if (!stale) return; stale = false; S = new Int32Array((nx + 1) * (ny + 1)); const w = nx + 1; for (let j = 0, q = 0; j < ny; j++) { let row = 0, k = (j + 1) * w; for (let i = 0; i < nx; i++) { row += free[q++]; k++; S[k] = S[k - w] + row; } } };
  const whole = (i, j, cw, ch) => { const a = i + j * (nx + 1), b = a + ch * (nx + 1); return S[b + cw] - S[a + cw] - S[b] + S[a] === cw * ch; };
  const count = (i0, j0, i1, j1) => { i0 = Math.max(0, i0); j0 = Math.max(0, j0); i1 = Math.min(nx, i1); j1 = Math.min(ny, j1); return i1 <= i0 || j1 <= j0 ? 0 : S[i1 + j1 * (nx + 1)] - S[i0 + j1 * (nx + 1)] - S[i1 + j0 * (nx + 1)] + S[i0 + j0 * (nx + 1)]; };
  const gapTo = (r, b) => Math.hypot(Math.max(b.x0 - r.x1, 0, r.x0 - b.x1), Math.max(b.y0 - r.y1, 0, r.y0 - b.y1));
  // The best free place for a w × h compound: the lowest score; tidy corners (touching what is already there) win.
  const find = (w, h, score, { turns = [0, 1], clear = 0, hug = 60, step = 1 } = {}) => {
    sum(); let best = null;
    for (const turn of turns) {
      const W = (turn ? h : w) + 2 * MARGIN, H = (turn ? w : h) + 2 * MARGIN, cw = Math.ceil(W / cell - 1e-6), ch = Math.ceil(H / cell - 1e-6);
      for (let j = 0; j + ch <= ny; j += step) for (let i = 0; i + cw <= nx; i += step) {
        if (!free[i + j * nx] || !whole(i, j, cw, ch)) continue;
        const r = { x0: u0 + i * cell + MARGIN, y0: v0 + j * cell + MARGIN }; r.x1 = r.x0 + (turn ? h : w); r.y1 = r.y0 + (turn ? w : h);
        if (clear > 0 && buildings.some((b) => gapTo(r, b) < clear)) continue;
        const at = score([(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2], r); if (best && at - hug >= best.s - 1e-9) continue; // cannot be better
        const touch = (2 * (cw + ch) - (count(i - 1, j, i, j + ch) + count(i + cw, j, i + cw + 1, j + ch) + count(i, j - 1, i + cw, j) + count(i, j + ch, i + cw, j + ch + 1))) / (2 * (cw + ch));
        const s = at - hug * touch;
        if (!best || s < best.s - 1e-9) best = { s, r, turn, out: { x0: u0 + i * cell, y0: v0 + j * cell, x1: u0 + (i + cw) * cell, y1: v0 + (j + ch) * cell } };
      }
    }
    if (best) { block(best.out); stale = true; }
    return best;
  };
  // Takes the land within d of the edge of the buildable area.
  const inset = (d) => {
    const c = Math.ceil(d / cell - 1e-6), edge = free.slice(), off = (i, j) => i < 0 || j < 0 || i >= nx || j >= ny || !g.env[i + j * nx];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (edge[i + j * nx] && (off(i - c, j) || off(i + c, j) || off(i, j - c) || off(i, j + c))) free[i + j * nx] = 0;
    stale = true;
  };
  return { free, find, block, inset, take: (r) => { block(r); stale = true; }, g, save: () => free.slice(), load: (f) => { free.set(f); stale = true; } };
}

// ---- The whole scene ---------------------------------------------------------------------------------------------------

// site: buildSiteModel(inputs); model: designerModel(...); option: one option of the run, or null; nInputs: normalised.
// engines: 'halls' (gas engines in containers stand beside the halls they serve when the site takes it) or 'yards'.
// layout: 'campus' (the building design's campus, placed whole) or 'each' (each building placed on its own, OPEN-QUESTIONS 325).
// beyond (each building on its own): buildings of the study left out of this campus, drawn beside the site.
export function siteScene({ site, model, option = null, nInputs, engines = 'halls', layout = 'campus', beyond = 0 }) {
  if (layout === 'each') return drawSite({ ...eachOn({ site, model, option, nInputs, engines }), layout, beyond });
  if (engines !== 'halls') return drawSite({ site, model, option, nInputs, plan: null, layout, beyond });
  const all = optionCompounds(option, nInputs), sz = (option && option.sizing) || null, plan = enginesByHall(all, model, sz && sz.energise && sz.energise.starts ? sz.energise.starts : null, setsAt(model, sz));
  if (!plan) return drawSite({ site, model, option, nInputs, plan: null, layout, beyond });
  if (plan.why) return drawSite({ site, model, option, nInputs, plan: null, why: plan.why, layout, beyond });
  const off = (q) => q.compounds.filter((k) => k.off).length;
  // The first arrangement of the buildings that leaves room for everything else; at most four are drawn.
  let best = null, tries = 0;
  for (const wide of withStrips(model, plan, site)) {
    const where = placeCampusOnSite(site, wide, { corner: true }); if (!where || !where.fits) continue;
    const c = drawSite({ site, model: wide, option, nInputs, plan }); if (!off(c)) return c;
    if (!best || off(c) < off(best)) best = c;
    if (++tries >= 4) break;
  }
  // Otherwise the yards, unless they leave more without room.
  const y = drawSite({ site, model, option, nInputs, plan: null, why: best ? 'beside the halls they would leave no room on the site for the rest of the plant' : 'the site has no room for the wider plots' });
  return best && (!y.enclosed || off(best) < off(y)) ? best : y;
}

// Each building on its own: where everything goes, worked out before anything is drawn. A planned campus first (parallel
// rows on an avenue, campusOnSite.js), when one holds every building with all the plant and the ponds; then the plots
// packed the same way round; then packed any way round, so that a site never holds fewer than it did. The engines beside
// the halls are tried before the yards. quick: any complete arrangement will do (campusForSite counting buildings).
// Returns what drawSite draws, with complete (OPEN-QUESTIONS 326).
const ENOUGH = 12; // complete arrangements compared before the best of them is drawn
function eachOn({ site, model, option, nInputs, engines = 'halls', quick = false }) {
  const all = optionCompounds(option, nInputs), sz = (option && option.sizing) || null;
  const plan = engines === 'halls' ? enginesByHall(all, model, sz && sz.energise && sz.energise.starts ? sz.energise.starts : null, setsAt(model, sz)) : null;
  const best = (m, by) => {
    const args = { site, model: m, option, nInputs, plan: by }, off = (q) => q.at.none.length;
    const tryOne = (pl) => { if (!pl) return null; const at = whereAll({ ...args, pl, each: true }); return { ...args, pl, at, complete: pl.fits && !at.none.length && at.pondsDone }; };
    const packed = () => tryOne(placeEachOnSite(site, m));
    if (quick) { const p = packed(); if (p && p.complete) return p; }
    let pick = null, whole = 0;
    // The open land it needs at least: every compound with its road, and the ponds.
    const needM2 = all.filter((c) => !(by && by.moved.has(c)) && c.to == null).reduce((t, c) => t + (c.shape.w + 2 * MARGIN) * (c.shape.h + 2 * MARGIN), 0) + (m.P.suds / 100) * m.campus.siteM2 - POND_SLACK_M2;
    for (const pl of plannedOnSite(site, m, { needM2, quick, most: quick ? 16 : 48 })) {
      if (pick && pl.plan.setBackM < pick.pl.plan.setBackM) break; // one with a wide green front has been found
      if (pick && pick.bad <= pl.plan.tidy) continue; // no plant could make it the better one
      const c = tryOne(pl); if (!c.complete) continue; if (quick) return c; whole++;
      // The tidiest arrangement, with the grid substation near the grid connection and little land taken by odd corners.
      c.bad = pl.plan.bad + 0.06 * c.at.gridM; if (!pick || c.bad < pick.bad) pick = c;
      if (whole >= ENOUGH) break;
    }
    if (pick) return pick;
    const mixed = quick ? null : packed(); if (quick || (mixed && !mixed.complete)) return mixed;
    for (const turns of [[0], [1]]) { const c = tryOne(placeEachOnSite(site, m, { turns })); if (c && c.complete && (!pick || c.pl.spreadM2 < pick.pl.spreadM2)) pick = c; }
    return pick || mixed;
  };
  if (!plan || plan.why) return { ...best(model, null), why: plan ? plan.why : null };
  const c = best(stripModel(model, plan), plan); if (c && c.complete) return c;
  const y = best(model, null); if (!c || !y) return y || c || { site, model, option, nInputs, plan: null, pl: null, complete: false };
  const off = (q) => q.at.none.length;
  if (c.pl.fits && !off(c)) return y.complete ? { ...y, why: 'beside the halls they would leave no room on the site for the drainage ponds' } : c;
  return c.pl.placed > y.pl.placed || (c.pl.placed === y.pl.placed && off(c) < off(y)) ? c : { ...y, why: c.pl.fits ? 'beside the halls they would leave no room on the site for the rest of the plant' : 'with the wider plots not every building finds room on the site' };
}

// ---- The most IT a site holds with everything it needs to run --------------------------------------------------------
// The smallest drainage pond drawn is 60 × 40 m: the ponds are complete when they come within one of the land wanted.
const POND_SLACK_M2 = 60 * 40;
// The owner, 2026-12-16: "The final suggested campus for the specific shape area should have all the required
// infrastructure to operate"; "A clear MW IT limit should be returned" (OPEN-QUESTIONS 326). Claude's readings:
//  - Complete means every building on the site with its own plot (standby yard, road, parking, engine strips), the campus
//    substation, every compound of the plant (grid substation, gas reception, engines, fuel store, batteries, rented
//    plant), and the drainage ponds the building design holds land for (the owner, 2026-12-16: "Yes", OPEN-QUESTIONS 327;
//    to within the smallest pond, 60 × 40 m) on the site. Trees are drawn on what is left.
//  - The study's buildings are tried first; then fewer, each the same size, until the campus is complete. When the
//    study's all fit, more are tried (up to twice as many) to find the site's own limit; only the study's are drawn.
//    The limit is the most buildings that are complete, times their IT.
//  - With fewer buildings the option's plant is scaled to them (judgement; the run is not repeated): the engines, the
//    rented plant and the batteries in proportion, the standby sets of the buildings kept, with their fuel. The grid
//    substation stays at the study's grid connection.
//  - The study's other buildings are drawn beside the site, on red ground, and flagged (flag, never enforce).
// Returns the scene of the suggested campus with limit: { buildings (drawn), most (the site's limit), atLeast (the limit is
// at least that: the search stopped at twice the study), mwEach, mwIT (the limit in MW of IT), wanted, wantedMW, complete, option }.
export function campusOf(model, N) {
  if (N === model.campus.buildings) return model;
  const P = { ...model.P, campusMW: N * model.campus.mwEach };
  return { ...model, P, campus: computeCampus(P, model.block, N), main: { ...model.main, campusMW: P.campusMW, buildings: (model.main.buildings || []).slice(0, N) } };
}
export function optionFor(option, N, want) {
  if (!option || !option.sizing || N === want) return option;
  const z = option.sizing, k = N / want, r = (x) => Math.round((x || 0) * k);
  const steps = (list, total) => { const out = list.map((q) => ({ ...q, units: Math.round(q.units * k) })); let d = total - out.reduce((a, q) => a + q.units, 0); for (let i = out.length - 1; d !== 0 && i >= 0; i--) { const t = Math.max(-out[i].units, d); out[i].units += t; d -= t; } return out.filter((q) => q.units > 0); };
  const bk = z.backup, byPhase = bk && bk.unitsByPhase && bk.unitsByPhase.length === want ? bk.unitsByPhase.slice(0, N) : null;
  const sets = bk ? (byPhase ? byPhase.reduce((a, b) => a + b, 0) : r(bk.units)) : 0;
  const en = z.energise;
  return { ...option, scaledTo: N, sizing: { ...z,
    energise: en ? { ...en, ...(en.starts ? { starts: en.starts.slice(0, N) } : {}), ...(en.planned ? { planned: en.planned.slice(0, N) } : {}) } : en,
    backup: bk ? { ...bk, units: sets, ...(byPhase ? { unitsByPhase: byPhase } : {}), fuelM3: bk.units > 0 ? (bk.fuelM3 || 0) * (sets / bk.units) : (bk.fuelM3 || 0) * k, bessMWh: (bk.bessMWh || 0) * k } : bk,
    prime: z.prime ? { ...z.prime, units: r(z.prime.units), ...(z.prime.steps ? { steps: steps(z.prime.steps, r(z.prime.units)) } : {}) } : z.prime,
    bridge: z.bridge ? { ...z.bridge, units: z.bridge.units > 0 ? Math.max(1, r(z.bridge.units)) : 0 } : z.bridge,
    storage: z.storage ? { ...z.storage, mwh: (z.storage.mwh || 0) * k } : z.storage,
  } };
}
export function campusForSite({ site, model, option = null, nInputs, engines = 'halls' }) {
  const want = model.campus.buildings, mwEach = model.campus.mwEach;
  // Where everything goes for N buildings; only the campus that is kept is drawn.
  const at = (N, quick = false) => eachOn({ site, model: campusOf(model, N), option: optionFor(option, N, want), nInputs, engines, quick });
  let N = want, c = at(N), last = c;
  if (!c.complete) {
    const top = c.pl ? c.pl.placed : 0; c = null; let shown = want;
    for (N = Math.min(want - 1, top); N >= 1; N--) { const t = at(N); last = t; shown = N; if (t.complete) { c = t; break; } }
    if (!c) { N = 0; c = last; }
    c = drawSite({ ...c, layout: 'each', beyond: want - shown });
  } else c = drawSite({ ...c, layout: 'each', beyond: 0 });
  // The site's own limit, when the study's buildings all fit: more of the same buildings, the plant scaled to them.
  let most = N, atLeast = false;
  if (N === want) { for (let M = want + 1; M <= 2 * want; M++) { if (!at(M, true).complete) break; most = M; } atLeast = most === 2 * want; }
  const limit = { buildings: N, most, atLeast, wanted: want, mwEach, mwIT: most * mwEach, wantedMW: want * mwEach, complete: N === want, option: N > 0 ? optionFor(option, N, want) : option };
  const say = N === want
    ? { level: 'note', text: `This site holds all ${want} buildings of the study with all the infrastructure they need on it (plant and drainage ponds). ${most > want ? `It would hold ${atLeast ? 'at least ' : ''}${most} such buildings, ${f0(limit.mwIT)} MW of IT, with the plant scaled to them. That is land only: the run has not checked the power for more than the study's ${f0(limit.wantedMW)} MW.` : `It would not hold one more: ${f0(limit.mwIT)} MW of IT is its limit.`}` }
    : N > 0
      ? { level: 'flag', text: `This site holds ${N} of the study's ${want} buildings with all the infrastructure they need on it (plant and drainage ponds): ${f0(limit.mwIT)} MW of IT, of the ${f0(limit.wantedMW)} MW the study asks for. ${want - N === 1 ? 'The other building is' : `The other ${want - N} buildings are`} drawn beside the site, on red ground. The plant shown is the option's, scaled to ${plural(N, 'building')}.` }
      : { level: 'flag', text: `This site holds no building of the study with all the infrastructure it needs on it: 0 MW of IT, of the ${f0(limit.wantedMW)} MW the study asks for.` };
  return { ...c, limit, notes: [say, ...c.notes] };
}

// The option's standby sets, as the plans draw them (OPEN-QUESTIONS 350): how many at each building, their size and kind;
// null with no option.
export function standbyOf(model, option) {
  const sz = option && option.sizing; if (!sz) return null;
  const bk = sz.backup || null;
  return { setsAt: setsAt(model, sz), unitMW: bk && bk.unitMW ? bk.unitMW : model.P.genMWe, name: bk && bk.tech && TECH[bk.tech] ? TECH[bk.tech].name : 'standby sets' };
}

// How many standby sets stand at each building: the option's, or the building design's own with no option.
function setsAt(model, sz) {
  const n = model.campus.buildings, bk = sz && sz.backup, byPhase = bk && bk.unitsByPhase && bk.unitsByPhase.length === n ? bk.unitsByPhase : null;
  return (i) => (byPhase ? byPhase[i] : bk && bk.tech ? Math.round(((i + 1) * bk.units) / n) - Math.round((i * bk.units) / n) : bk ? 0 : model.block.generators.sets);
}

// The land the buildings and the campus substation take: their plots, or the fenced campus.
function groundOf(site, pl, each) {
  const boundary = site.boundary.uv, cp = each ? null : pl.frame;
  const hullOf = (rs) => rs.reduce((m, r) => ({ x0: Math.min(m.x0, r.x0), y0: Math.min(m.y0, r.y0), x1: Math.max(m.x1, r.x1), y1: Math.max(m.y1, r.y1) }), { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity });
  const gapL1 = (r, f) => Math.max(f.x0 - r.x1, 0, r.x0 - f.x1) + Math.max(f.y0 - r.y1, 0, r.y0 - f.y1);
  const plots = each ? pl.buildings.filter((b) => b.placed).map((b) => b.plot) : null, inSite = each ? [...plots, ...(pl.substationPlaced ? [pl.substation] : [])] : null;
  const fenceUV = each
    ? (inSite.length ? hullOf(inSite) : hullOf([{ x0: Math.min(...boundary.map((q) => q[0])), y0: Math.min(...boundary.map((q) => q[1])), x1: Math.max(...boundary.map((q) => q[0])), y1: Math.max(...boundary.map((q) => q[1])) }]))
    : (() => { const a = pl.toUV([0, 0]), b = pl.toUV([cp.lengthM, cp.widthM]); return { x0: Math.min(a[0], b[0]), y0: Math.min(a[1], b[1]), x1: Math.max(a[0], b[0]), y1: Math.max(a[1], b[1]) }; })();
  return { plots, inSite, fenceUV, gapL1 };
}

// Where the power plant and the drainage ponds go, for one arrangement of the buildings. Nothing is drawn.
function whereAll({ site, model, option, nInputs, plan, pl, each }) {
  const { inSite, fenceUV, gapL1 } = groundOf(site, pl, each), P = model.P, acc = site.points.access && site.points.access[0] ? site.toUV(site.points.access[0].xy) : null;
  const poc = site.toUV(site.points.poc.xy), gasAt = site.points.gasMain ? site.toUV(site.points.gasMain.xy || site.points.gasMain) : null, tidy = each && pl.plan ? pl.plan : null;
  // The power plant, on the land the campus leaves.
  const bUV = each ? pl.buildings.map((b) => ({ ...b.uv, building: b.building })) : pl.pieces.filter((p) => p.kind === 'building').map((p) => ({ ...p.uv, building: p.building })), spine = tidy ? tidy.laneM : 10; // half of an 8 m road where the lanes are planned, as round each compound
  const grow = (r) => ({ x0: r.x0 - spine, y0: r.y0 - spine, x1: r.x1 + spine, y1: r.y1 + spine });
  const room = roomFinder(site, each ? [...inSite.map(grow), ...(tidy ? tidy.keep : [])] : [grow(fenceUV)], bUV);
  const all = optionCompounds(option, nInputs), list = plan ? all.filter((c) => !(c.shape.arr === 'engineYard' || (plan.rented && c.shape.arr === 'rentedYard'))) : all, placed = [], none = [];
  const centre = (r) => [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2], l1 = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
  const toCampus = each ? (r) => (inSite.length ? Math.min(...inSite.map((f) => gapL1(r, f))) : 0) : (r) => gapL1(r, fenceUV);
  const spot = (key) => { const c = placed.find((p) => p.key === key); return c ? centre(c.rect) : null; };
  // Yards of one kind all face the same way: both ways are tried, and the one that keeps them closest is used.
  const facing = new Map();
  for (const c of list) {
    const { w, h } = c.shape;
    let hit = null;
    if (c.to != null) { // temporary plant: first the land of a yard that comes after it has gone
      const later = placed.filter((p) => p.from != null && p.from >= c.to && !p.shared).sort((a, b) => b.from - a.from);
      for (const p of later) { const W = p.rect.x1 - p.rect.x0, H = p.rect.y1 - p.rect.y0; const turn = w <= W && h <= H ? 0 : h <= W && w <= H ? 1 : null; if (turn != null) { const ww = turn ? h : w, hh = turn ? w : h; hit = { r: { x0: p.rect.x0, y0: p.rect.y0, x1: p.rect.x0 + ww, y1: p.rect.y0 + hh }, turn, out: null }; p.shared = true; c.sharesWith = p; break; } }
    }
    if (!hit) {
      const ref = c.anchor === 'poc' ? poc : c.anchor === 'gas' ? gasAt || spot('gridSub') || poc : c.anchor === 'plant' || c.anchor === 'substation' ? spot(c.gas ? 'gas' : 'gridSub') || spot('gridSub') || poc : acc || poc;
      const by = spot('gridSub') || poc, score = tidy && c.anchor === 'campus' ? (q) => l1(q, by) : c.anchor === 'campus' ? (q, r) => toCampus(r) + 0.2 * l1(q, ref) : (q) => l1(q, ref);
      const same = list.filter((x) => x.key === c.key && x.to == null), opt = { clear: c.clearBuildingM || 0 };
      if (same.length > 2 && !facing.has(c.key)) {
        const keep = room.save(), tries = [0, 1].map((turn) => { let far = 0, n2 = 0; for (const x of same) { const t = room.find(x.shape.w, x.shape.h, score, { ...opt, turns: [turn], step: tidy ? 2 : 1 }); if (!t) break; far = Math.max(far, l1(centre(t.r), ref)); n2++; } room.load(keep); return { turn, far, n2 }; });
        tries.sort((a, b) => b.n2 - a.n2 || a.far - b.far); facing.set(c.key, tries[0].turn);
      }
      hit = (facing.has(c.key) && room.find(w, h, score, { ...opt, turns: [facing.get(c.key)] })) || room.find(w, h, score, opt);
    }
    if (hit) { c.rect = hit.r; c.turn = hit.turn; c.outer = hit.out; placed.push(c); } else { none.push(c); if (tidy) return { none, pondsDone: false }; } // a planned campus is only used whole
  }
  // Drainage ponds on what is left, up to the land the building design holds for drainage.
  // A planned campus: first with PERIM_M more between the ponds and the edge, for the perimeter road and the trees; if that
  // leaves too little, anywhere.
  const pondWant = (P.suds / 100) * model.campus.siteM2, ref = spot('gridSub') || poc; let pondRects = [], pondM2 = 0;
  for (const back of tidy ? [PERIM_M, 0] : [0]) {
    const keep = back ? room.save() : null; if (back) room.inset(back);
    pondRects = []; pondM2 = 0;
    for (const [w, h] of [[300, 120], [220, 100], [220, 70], [140, 70], [90, 50], [60, 40]]) for (let k = 0; k < 12 && pondM2 + w * h <= pondWant * 1.05; k++) {
      const at = (q) => -0.4 * l1(q, ref), hit = (tidy && room.find(w, h, at, { hug: 120, step: 2 })) || room.find(w, h, at, { hug: 120 }); if (!hit) break;
      pondM2 += w * h; pondRects.push(hit.r);
    }
    if (back) { room.load(keep); if (pondM2 >= pondWant - POND_SLACK_M2) { pondRects.forEach((r) => room.take({ x0: r.x0 - MARGIN, y0: r.y0 - MARGIN, x1: r.x1 + MARGIN, y1: r.y1 + MARGIN })); break; } }
  }
  const gs = spot('gridSub');
  // Each building on its own: the ponds count as required (OPEN-QUESTIONS 327), to within the smallest pond drawn.
  return { bUV, room, all, list, placed, none, pondRects, pondM2, pondWant, pondsDone: pondM2 >= pondWant - POND_SLACK_M2, gridM: gs ? Math.hypot(gs[0] - poc[0], gs[1] - poc[1]) : 0 };
}

function drawSite({ site, model, option, nInputs, plan, why = null, layout = 'campus', beyond = 0, pl = null, at: where = null }) {
  const each = layout === 'each'; // each building placed on its own (OPEN-QUESTIONS 325)
  if (!pl) pl = each ? null : placeCampusOnSite(site, model, { corner: !!plan });
  if (!pl) return { ok: false };
  if (!where) where = whereAll({ site, model, option, nInputs, plan, pl, each });
  const pen = new Pen(), notes = [], rows = [], P = model.P, cf = each ? { pt: (q) => q, swap: false } : { pt: pl.toUV, swap: pl.turned }, cp = each ? null : pl.frame, sz = (option && option.sizing) || null;
  const starts = sz && sz.energise && sz.energise.starts ? sz.energise.starts : null;
  const boundary = site.boundary.uv;
  const { plots, inSite, fenceUV, gapL1 } = groundOf(site, pl, each);
  const outside = each ? [...pl.buildings.filter((b) => !b.placed).map((b) => b.plot), ...(pl.substationPlaced ? [] : [pl.substation])] : [];

  if (each) {
    // Each plot's ground (red when it finds no room on the site), and a fence along the site boundary.
    const ex = model.block.block.extent;
    pl.buildings.forEach((b) => pen.with({ fr: b.frame, layer: 'roads' }, () => pen.flat(ex.x0, ex.x1, ex.y0, ex.y1, b.placed ? 'campus' : 'flag', 0.06)));
    pen.with({ layer: 'roads' }, () => { const m = boundary.length; for (let i = 0; i < m; i++) { const a = boundary[i], b = boundary[(i + 1) % m], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L <= 1) continue;
      // A gate 14 m wide where the avenue of a planned campus comes in.
      const g = pl.plan ? pl.plan.entrance : null, ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, t = g ? (g[0] - a[0]) * ux + (g[1] - a[1]) * uy : -1, gate = g && t > 7 && t < L - 7 && Math.abs((g[0] - a[0]) * uy - (g[1] - a[1]) * ux) < 2;
      for (const [s0, s1] of gate ? [[0, t - 7], [t + 7, L]] : [[0, L]]) pen.add('box', 'mesh', a[0] + (ux * (s0 + s1)) / 2, a[1] + (uy * (s0 + s1)) / 2, 0, s1 - s0, 0.12, 2.4, Math.atan2(uy, ux)); } });
  } else {
    // The fenced campus: ground, fence, loop road, gatehouse.
    pen.with({ fr: cf, layer: 'roads' }, () => {
      pen.flat(0, cp.lengthM, 0, cp.widthM, 'campus', 0.06); pen.fence(0.3, cp.lengthM - 0.3, 0.3, cp.widthM - 0.3, 3);
      pen.ring(cp.roadOuter, cp.roadInner);
    });
  }

  // The buildings.
  const n = model.campus.buildings, bk = sz && sz.backup, setsOf = setsAt(model, sz), beside = [];
  const bList = each
    ? pl.buildings.map((b) => ({ no: b.building, fr: b.frame, placed: b.placed }))
    : cp.pieces.filter((p) => p.kind === 'building').map((p) => ({ no: p.building, fr: shifted(cf, (p.rect.x0 + p.rect.x1) / 2, (p.rect.y0 + p.rect.y1) / 2), placed: true }));
  let setsDrawn = 0, setsWant = 0, over = 0, dry = 0;
  bList.forEach((q, i) => {
    pen.with({ fr: q.fr }, () => { const r = drawBuilding(pen, q.no, model, setsOf(i), bk && bk.unitMW ? bk.unitMW : P.genMWe, { from: starts ? starts[i] ?? null : null }, plan); for (const e of r.engines) beside.push({ ...e, building: q.no }); setsDrawn += r.setsDrawn; over += r.over ? 1 : 0; dry += r.tanks ? 0 : 1; setsWant += setsOf(i); });
  });

  // The study's buildings left out of this campus (campusForSite): beside the site, east of it, on red ground, without plant.
  const extra = [];
  if (each && beyond > 0) {
    const ex = model.block.block.extent, hh = ex.y1 - ex.y0, bx = Math.max(...boundary.map((q) => q[0]), ...outside.map((r) => r.x1)) + 60, by = Math.min(...boundary.map((q) => q[1]));
    for (let k = 0; k < beyond; k++) {
      const u = bx - ex.x0, v = by + k * (hh + model.campus.gapM) - ex.y0, fr = { swap: false, pt: ([a, b]) => [u + a, v + b] }, no = n + k + 1;
      pen.with({ fr, layer: 'roads' }, () => pen.flat(ex.x0, ex.x1, ex.y0, ex.y1, 'flag', 0.06));
      pen.with({ fr }, () => drawBuilding(pen, no, model, 0, bk && bk.unitMW ? bk.unitMW : P.genMWe, { from: null }, null));
      pen.with({ fr, layer: 'labels' }, () => pen.label(`Building ${no}: no room`, 0, 0, 30, 'flag'));
      const r = { x0: u + ex.x0, y0: v + ex.y0, x1: u + ex.x1, y1: v + ex.y1 };
      extra.push({ building: no, rect: r }); outside.push(r);
    }
  }

  // The campus substations, in the strip the building design gives them (or, each building on its own, in a compound nearest the grid connection).
  const sub = each ? pl.substation : cp.pieces.find((p) => p.kind === 'substation').rect, st = model.campus.substation.stations || 1, sw = sub.x1 - sub.x0, sh = sub.y1 - sub.y0, along = sw >= sh;
  for (let i = 0; i < st; i++) {
    const long = (along ? sw : sh) / st, deep = along ? sh : sw, tr = /3 to 4/.test(model.campus.substation.text) ? 4 : 2, gis = P.subType !== 'AIS', shape = substation(long - 4, deep - 2, { gis, transformers: tr, ehv: String(P.subKV) === '400' });
    const fr = along ? shifted(cf, sub.x0 + i * long + 2, sub.y0 + 1) : { swap: !cf.swap, pt: ([x, y]) => cf.pt([sub.x0 + 1 + y, sub.y0 + i * long + 2 + (long - 4 - x)]) };
    const item = pen.thing({ name: `Campus substation ${i + 1} of ${st}`, kind: 'grid', from: null, lines: [`${f0(model.campus.importMVA / st)} MVA, ${tr} transformers, ${gis ? 'indoor (GIS)' : 'open-air (AIS)'}`, 'From the building design'], arr: shape.arr });
    pen.with({ fr, layer: 'grid', item }, () => { shape.draw(pen); if (i === Math.floor(st / 2)) pen.label(st > 1 ? `${st} campus substations` : 'Campus substation', (long - 4) / 2, deep / 2, 24, 'grid'); });
  }

  // The way in: from the access point straight to the campus fence, with a gatehouse.
  const acc = site.points.access && site.points.access[0] ? site.toUV(site.points.access[0].xy) : null;
  const poc = site.toUV(site.points.poc.xy), gasAt = site.points.gasMain ? site.toUV(site.points.gasMain.xy || site.points.gasMain) : null;
  const tidy = each && pl.plan ? pl.plan : null, at = acc ? { x0: acc[0], x1: acc[0], y0: acc[1], y1: acc[1] } : null;
  const entry = each && acc && plots.length ? plots.reduce((m, r) => (gapL1(at, r) < gapL1(at, m) ? r : m)) : fenceUV; // each on its own: the nearest plot
  if (tidy) { // a planned campus: the way in is one of its streets (roadNet.js); here only the gatehouse beside it
    const [ex, ey] = tidy.entrance, [ix, iy] = tidy.inward, at = (s, d) => [ex + ix * s - iy * d, ey + iy * s + ix * d], [gx, gy] = at(52, 9.5), [lx, ly] = at(25, 7);
    // The gatehouse 52 m in, and before it a lay-by 40 × 4 m where lorries wait off the public road (judgement).
    const item = pen.thing({ name: 'Site entrance', kind: 'roads', lines: ['Gatehouse, a lay-by for waiting lorries and the main avenue'] });
    pen.with({ layer: 'roads', item }, () => { pen.add('box', 'asphalt', lx, ly, 0.05, ix ? 40 : 4, ix ? 4 : 40, 0.1); pen.box(gx - 3, gx + 3, gy - 2, gy + 2, 0, 3.4, 'glass'); pen.box(gx - 3.4, gx + 3.4, gy - 2.4, gy + 2.4, 3.4, 3.8, 'clad'); if (Math.hypot(ex - poc[0], ey - poc[1]) > 60) pen.label('Entrance', ex, ey, 9, 'point'); });
  } else if (acc) {
    const q = [Math.min(entry.x1 - 20, Math.max(entry.x0 + 20, acc[0])), Math.min(entry.y1 - 8, Math.max(entry.y0 + 8, acc[1]))], dx = q[0] - acc[0], dy = q[1] - acc[1], L = Math.hypot(dx, dy);
    const item = pen.thing({ name: 'Site entrance', kind: 'roads', lines: ['Gatehouse and the road to the campus loop road'] });
    pen.with({ layer: 'roads', item }, () => { pen.add('box', 'asphalt', (acc[0] + q[0]) / 2, (acc[1] + q[1]) / 2, 0.06, L + 4, 8, 0.1, Math.atan2(dy, dx)); const nx = -dy / (L || 1), ny = dx / (L || 1), gx = acc[0] + (dx / (L || 1)) * 6 + nx * 8, gy = acc[1] + (dy / (L || 1)) * 6 + ny * 8; pen.box(gx - 3, gx + 3, gy - 2, gy + 2, 0, 3.4, 'glass'); pen.box(gx - 3.4, gx + 3.4, gy - 2.4, gy + 2.4, 3.4, 3.8, 'clad'); if (Math.hypot(acc[0] - poc[0], acc[1] - poc[1]) > 60) pen.label('Entrance', acc[0], acc[1], 9, 'point'); });
  }

  // The power plant, on the land the campus leaves, and the drainage ponds on what is left after that (whereAll).
  const { bUV, room, all, list, placed, none, pondRects, pondM2, pondWant, pondsDone } = where, centre = (r) => [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2];
  // No room: drawn beside the site, flagged.
  const xs = boundary.map((q) => q[0]), ys = boundary.map((q) => q[1]), ext = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  let ou = Math.max(ext.x1, ...outside.map((r) => r.x1)) + 40, ov = ext.y0, colW = 0;
  for (const c of none) { const { w, h } = c.shape; if (ov + h > ext.y1 && ov > ext.y0) { ou += colW + 14; ov = ext.y0; colW = 0; } c.rect = { x0: ou, y0: ov, x1: ou + w, y1: ov + h }; c.turn = 0; c.off = true; ov += h + 14; colW = Math.max(colW, w); }

  const groups = new Map();
  for (const c of [...placed, ...none]) { const g = groups.get(c.group) || []; g.push(c); groups.set(c.group, g); }
  for (const [, g] of groups) g.forEach((c, i) => {
    const many = g.length > 1, name = `${c.title}${many ? `, yard ${i + 1} of ${g.length}` : ''}`, W = c.rect.x1 - c.rect.x0, H = c.rect.y1 - c.rect.y0;
    const lines = [...(c.lines || [`${plural(c.units, 'unit')} of ${f1(c.unitMW)} MW: ${f0(c.mw)} MW`]), `Compound ${f0(W)} × ${f0(H)} m`];
    if (c.from != null) lines.push(`Month ${c.from}${c.to != null ? ` to month ${c.to}, then removed` : ' onwards'}`);
    if (c.sharesWith) lines.push(`On land an engine yard takes in month ${c.sharesWith.from}`);
    if (c.off) lines.push('No room on the site: drawn beside it');
    const item = pen.thing({ name, kind: c.kind, from: c.from, to: c.to, lines, arr: c.shape.arr, off: !!c.off });
    const fr = placedFrame(c.rect, c.turn, c.shape.w);
    pen.with({ fr, layer: 'roads' }, () => { if (!c.sharesWith) { const m = MARGIN, o = { x0: -m, x1: c.shape.w + m, y0: -m, y1: c.shape.h + m }; pen.ring(o, { x0: 0, x1: c.shape.w, y0: 0, y1: c.shape.h }, c.off ? 'flag' : 'asphalt', 0.1); } });
    pen.with({ fr, layer: c.layer, item, from: c.from, to: c.to }, () => { c.shape.draw(pen); if (!many || i === Math.floor((g.length - 1) / 2) || g.length <= 4) pen.label(many && g.length > 4 ? `${f0(g.reduce((s, x) => s + (x.units || 0), 0))} ${c.short.toLowerCase()}` : c.short, c.shape.w / 2, c.shape.h / 2, Math.max(16, c.shape.topM + 8), c.off ? 'flag' : 'plant'); });
    // Before it is built, the land is a bare plot (a temporary yard may stand on it).
    if (c.from != null && !c.sharesWith) pen.with({ fr, layer: c.layer, to: c.from }, () => pen.flat(0, c.shape.w, 0, c.shape.h, 'pad', 0.11));
  });
  // A road along the campus fence on each side that has plant beside it.
  if (!each) pen.with({ layer: 'roads' }, () => {
    const sideHas = { e: placed.some((c) => c.rect.x0 >= fenceUV.x1), w: placed.some((c) => c.rect.x1 <= fenceUV.x0), n: placed.some((c) => c.rect.y0 >= fenceUV.y1), s: placed.some((c) => c.rect.y1 <= fenceUV.y0) }, F = fenceUV, g = site.grid;
    const onSite = (r) => { const c = g.cell; for (let v = r.y0 + 1; v < r.y1; v += c) for (let u = r.x0 + 1; u < r.x1; u += c) { const i = Math.floor((u - g.u0) / c), j = Math.floor((v - g.v0) / c); if (i < 0 || j < 0 || i >= g.nx || j >= g.ny || !g.env[i + j * g.nx]) return false; } return true; };
    const strips = [['e', { x0: F.x1 + 1, x1: F.x1 + 9, y0: F.y0, y1: F.y1 + (sideHas.n ? 9 : 0) }], ['w', { x0: F.x0 - 9, x1: F.x0 - 1, y0: F.y0, y1: F.y1 + (sideHas.n ? 9 : 0) }], ['n', { x0: F.x0, x1: F.x1, y0: F.y1 + 1, y1: F.y1 + 9 }], ['s', { x0: F.x0, x1: F.x1, y0: F.y0 - 9, y1: F.y0 - 1 }]];
    for (const [k, r] of strips) if (sideHas[k] && onSite(r)) pen.flat(r.x0, r.x1, r.y0, r.y1, 'asphalt', 0.12);
  });

  // Drainage ponds, where whereAll found room for them.
  let ponds = 0;
  for (const r of pondRects) {
    const W = r.x1 - r.x0, H = r.y1 - r.y0, c = centre(r); ponds++;
    const item = pen.thing({ name: `Drainage pond ${ponds}`, kind: 'land', lines: [`About ${f0(W)} × ${f0(H)} m`] });
    pen.with({ layer: 'land', item }, () => { // three overlapping basins, so the edge is not a plain oval
      const lng = W >= H, L2 = lng ? W : H, D2 = lng ? H : W, s = hash(ponds, 5) < 0.5 ? 1 : -1;
      for (const [a, b, l, d] of [[-0.21, 0.07, 0.56, 0.84], [0.06, -0.06, 0.6, 0.88], [0.27, 0.1, 0.45, 0.72]]) { const x = a * L2, y = s * b * D2, px = lng ? x : y, py = lng ? y : x, lx = lng ? l * L2 : d * D2, ly = lng ? d * D2 : l * L2; pen.cyl(c[0] + px, c[1] + py, lx, 0.02, 0.09, 'bank', ly); pen.cyl(c[0] + px, c[1] + py, lx - 7, 0.09, 0.16, 'water', ly - 7); }
    });
  }

  // Trees: a double row inside the boundary and a scatter on land nothing else uses.
  pen.with({ layer: 'land', item: -1 }, () => {
    const tree = (u, v, s) => { const h = 6 + 5 * s; pen.cyl(u, v, 0.5, 0, h * 0.35, 'trunk'); pen.cone(u, v, 3.6 + 2.2 * s, h * 0.22, h, s > 0.5 ? 'tree' : 'tree2'); };
    const m = boundary.length; let area = 0; for (let i = 0; i < m; i++) { const a = boundary[i], b = boundary[(i + 1) % m]; area += a[0] * b[1] - b[0] * a[1]; }
    const cw = area < 0; const step = Math.max(8, Math.hypot(ext.x1 - ext.x0, ext.y1 - ext.y0) / 220);
    for (let i = 0; i < m; i++) { const a = boundary[i], b = boundary[(i + 1) % m], L = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / L, ty = (b[1] - a[1]) / L, nx = cw ? ty : -ty, ny = cw ? -tx : tx; for (let d = step / 2, k = 0; d < L; d += step, k++) { const off = 2.4 + 3.2 * (k % 2), u = a[0] + tx * d + nx * off, v = a[1] + ty * d + ny * off; if (acc && Math.hypot(u - acc[0], v - acc[1]) < 18) continue; if (hash(k, i) < 0.93) tree(u, v, hash(k + 7, i)); } }
    const g = site.grid; let t = 0; for (let j = 1; j < g.ny - 1 && t < 900; j++) for (let i = 1; i < g.nx - 1; i++) { const q = i + j * g.nx; if (room.free[q] && room.free[q - 1] && room.free[q + 1] && room.free[q - g.nx] && room.free[q + g.nx] && hash(i, j) < 0.075) { tree(g.u0 + (i + hash(j, i)) * g.cell, g.v0 + (j + hash(i + 3, j)) * g.cell, hash(i, j + 9)); if (++t >= 900) break; } }
  });
  pen.with({ layer: 'grid' }, () => pen.label(`${acc && Math.hypot((tidy ? tidy.entrance : acc)[0] - poc[0], (tidy ? tidy.entrance : acc)[1] - poc[1]) <= 60 ? 'Entrance and grid connection' : 'Grid connection'}${site.points.poc.isDefault ? ' (default place)' : ''}`, poc[0], poc[1], 16, 'point'));

  // ---- What was drawn, against the option, and what to know about it ----
  const sumBy = (key, f) => list.filter((c) => c.key === key).reduce((s, c) => s + f(c), 0), drawnBy = (key) => list.filter((c) => c.key === key && !c.off).reduce((s, c) => s + (c.units || 1), 0);
  const area = (key) => list.filter((c) => c.key === key).reduce((s, c) => s + c.shape.w * c.shape.h, 0);
  rows.push({ what: 'Buildings', drawn: `${n} × ${f1(model.campus.mwEach)} MW IT${each && pl.unplaced ? `, ${f0(pl.placed)} on the site` : ''}`, option: `${f0(model.main.campusMW)} MW IT`, basis: each ? `The building design; each placed on its own, ${f0(pl.gapM)} m apart` : 'The building design', ok: !each || !pl.unplaced });
  if (sz) {
    if (bk && bk.tech) rows.push({ what: TECH[bk.tech].name, drawn: plural(setsDrawn, 'set'), option: `${plural(setsWant, 'set')} of ${f1(bk.unitMW)} MW`, basis: `The building design's yard, ${f1(P.pitch)} m apart`, ok: setsDrawn === setsWant });
    for (const [key, plant, what] of [['prime', sz.prime, 'Top-up plant'], ['bridge', sz.bridge, 'Bridging plant']]) if (plant && plant.units > 0 && beside.some((c) => c.key === key)) { const at = beside.filter((c) => c.key === key), got = at.reduce((s, c) => s + c.units, 0), where = new Set(at.map((c) => c.building)); rows.push({ what: `${what}: ${TECH[plant.tech].name}`, drawn: `${plural(got, 'unit')} beside the halls of ${plural(where.size, 'building')}`, option: `${plural(plant.units, 'unit')} of ${f1(plant.unitMW)} MW`, basis: `${ARRANGEMENTS[at[0].arr].title}; the strip of ${STRIP_M} m is a judgement`, arr: at[0].arr, ok: got === plant.units }); } else if (plant && plant.units > 0 && list.some((c) => c.key === key)) { const ha = area(key) / 1e4; rows.push({ what: `${what}: ${TECH[plant.tech].name}`, drawn: `${plural(drawnBy(key), 'unit')} in ${plural(list.filter((c) => c.key === key && !c.off).length, 'yard')}, ${f1(ha)} ha`, option: `${plural(plant.units, 'unit')} of ${f1(plant.unitMW)} MW; the run allows ${f1(sumBy(key, (c) => c.runM2 || 0) / 1e4)} ha`, basis: ARRANGEMENTS[list.find((c) => c.key === key).shape.arr].title, arr: list.find((c) => c.key === key).shape.arr, ok: drawnBy(key) === plant.units }); }
    const b = list.filter((c) => c.key === 'bess'); if (b.length) rows.push({ what: 'Battery storage', drawn: `${plural(drawnBy('bess'), 'container')}, ${f1(area('bess') / 1e4)} ha`, option: `${f0(((sz.storage && sz.storage.mwh) || 0) + ((sz.backup && sz.backup.bessMWh) || 0))} MWh`, basis: ARRANGEMENTS.bessYard.title, arr: 'bessYard', ok: !b.some((c) => c.off) });
    const gsub = list.find((c) => c.key === 'gridSub'); if (gsub) rows.push({ what: gsub.title, drawn: gsub.off ? 'no room on the site' : `${f0(gsub.shape.w)} × ${f0(gsub.shape.h)} m`, option: `${f0(nInputs.grid.fullMW)} MW`, basis: ARRANGEMENTS[gsub.shape.arr].title, arr: gsub.shape.arr, ok: !gsub.off });
    const fu = list.find((c) => c.key === 'fuel'); if (fu) rows.push({ what: fu.title, drawn: fu.off ? 'no room on the site' : `${plural(fu.shape.tanks, 'tank')} in ${plural(fu.shape.bunds, 'bund')}, ${f1((fu.shape.w * fu.shape.h) / 1e4)} ha`, option: `${f0(sz.backup.fuelM3)} m³; the run allows ${f1(fu.runM2 / 1e4)} ha`, basis: ARRANGEMENTS.tankFarm.title, arr: 'tankFarm', ok: !fu.off });
  }
  rows.push({ what: 'Drainage ponds', drawn: `${f1(pondM2 / 1e4)} ha`, option: `${f1(pondWant / 1e4)} ha held by the building design`, basis: `${f1(P.suds)} % of the site needed`, ok: each ? pondsDone : pondM2 >= pondWant * 0.9 });

  if (each) {
    if (tidy) notes.push({ level: 'note', text: `The campus is laid out as a plan: each building is placed on its own plot, in parallel rows on both sides of an avenue, with its offices and parking facing it${plan ? ' and the strips of engines beside it' : ''}, at least ${f0(pl.gapM)} m from the next (the building design's gap between blocks, a judgement). The campus substation stands as near the grid connection as the rows allow. Service streets run between the yards, and a perimeter road and a fence follow the site boundary. The spacing of the avenue, the streets and the entrance is a judgement.${tidy.moved > 5 ? ` No entrance has been placed, so it is drawn at the end of the avenue, ${f0(tidy.moved)} m along the side from its default place.` : ''}` });
    else notes.push({ level: 'note', text: `Each building is placed on its own inside the site's buildable area, its plot (the building, the road round it, its yards and its parking end${plan ? ', and the strips of engines beside it' : ''}) at least ${f0(pl.gapM)} m from the next (the building design's gap between blocks, a judgement). The campus substation goes first, nearest the grid connection, and the buildings take the free places nearest it. Each plot is along or across the site's long side. A main loop road from the entrance and link roads off it join every building and compound; the fence runs along the site boundary.` });
    if (pl.unplaced) notes.push({ level: 'flag', text: `${pl.unplaced === n ? 'No building finds room' : `${f0(pl.unplaced)} of the ${n} buildings ${pl.unplaced === 1 ? 'finds' : 'find'} no room`} on the site with ${f0(pl.gapM)} m between the plots: drawn beside it, on red ground.` });
    if (!pl.substationPlaced) notes.push({ level: 'flag', text: 'The campus substation finds no room on the site: drawn beside it.' });
    if (pl.soft.length) notes.push({ level: 'flag', text: `${pl.soft.length === 1 ? `Building ${pl.soft[0]} stands` : `Buildings ${pl.soft.join(', ')} stand`} partly on a soft exclusion.` });
    if (pl.tall.length) notes.push({ level: 'flag', text: `${pl.tall.length === 1 ? `Building ${pl.tall[0]} is` : `Buildings ${pl.tall.join(', ')} are`} above a height limit.` });
  } else if (!pl.fits) notes.push({ level: 'flag', text: `The fenced campus does not fit inside the buildable area: about ${f1(pl.outsideHa)} ha of it lies outside. Every building is still drawn.` });
  if (none.length) notes.push({ level: 'flag', text: `No room on the site for ${none.length === 1 ? none[0].title.toLowerCase() : `${none.length} compounds (${[...new Set(none.map((c) => c.title.toLowerCase()))].join(', ')})`}: drawn beside it, with a red edge.` });
  if (beside.length) {
    const own = beside.filter((c) => c.arr === 'engineYard'), each = [...new Set(plan.own.map((q) => q.length))].sort((a, b) => a - b), bays = model.block.halls.perRow * plan.sides.length, per = [...new Set(plan.own.flatMap((q) => evenly(q.length, bays)))].sort((a, b) => a - b), range = (a) => (a.length > 1 ? `${a[0]} ${a.length === 2 && a[1] === a[0] + 1 ? 'or' : 'to'} ${a[a.length - 1]}` : `${a[0]}`), roofM = model.block.building.heightM, stackM = Math.min(...all.filter((c) => c.shape.arr === 'engineYard').map((c) => c.shape.stackM));
    notes.push({ level: 'note', text: `The ${f0(own.reduce((s, c) => s + c.units, 0))} engines stand beside the halls they serve, shared evenly: ${range(each)} at each building, in groups of ${range(per)} centred on the halls.${plan.rented ? ' The rented engines stand on the same strips first, at the buildings already running.' : ''} The run treats them as one plant. Engines this close to the halls need their own noise, exhaust and gas-safety checks, which this view does not make.${stackM < roofM ? ` Their stacks are drawn ${f0(stackM)} m high, below the ${f0(roofM)} m roof with its coolers, so taller stacks may be needed.` : ''}` });
  }
  if (why) notes.push({ level: 'note', text: `The engines are drawn in yards, not beside the halls they serve: ${why}.` });
  if (dry) notes.push({ level: 'note', text: 'The yards and the parking have no clear space for the sprinkler tanks, pump house and tanker stand, so they are not drawn.' });
  if (over) notes.push({ level: 'flag', text: `The option has more standby sets than the building design's yards hold at ${over === n ? 'every building' : plural(over, 'building')}. The sets are all drawn, in a deeper yard that runs into the gap between the buildings.` });
  if (sz && option.v && (option.v.C9 === 'split' || option.v.C9 === 'ground') && model.block.heatRejection.onGround === 0) notes.push({ level: 'note', text: `The run puts ${option.v.C9 === 'split' ? 'half' : 'all'} of this option's coolers on the ground (${f1((sz.area && sz.area.parts ? sz.area.parts.heatRejection : 0) / 1e4)} ha). The building design finds room for all of them on the roofs (${f0(model.block.heatRejection.onRoof)} of ${f0(model.block.heatRejection.roofCapacity)} places each), so they are drawn there.` });
  const pv = sz ? [[sz.solarRoofMWp, 'on the roofs'], [sz.solarGroundMWp, 'on the ground']].filter(([m]) => m > 0).map(([m, w]) => `${f1(m)} MWp of solar ${w}`) : [];
  if (pv.length) notes.push({ level: 'note', text: `The option also counts ${pv.join(' and ')}. This view does not draw it.` });
  if (model.block.building.lengthM > 300) notes.push({ level: 'note', text: `Each building holds ${f1(model.block.itMW)} MW of IT and is ${f0(model.block.building.lengthM)} × ${f0(model.block.building.depthM)} m${model.block.halls.across === 2 ? ', with two data halls across' : ''}. The real buildings measured are about 180 to 290 m long; a 482 MW campus at Nierstein, Germany, uses nine buildings of about 54 MW, each 200 × 62 m.` });
  if (list.some((c) => c.sharesWith)) notes.push({ level: 'note', text: 'The rented plant stands on land that engine yards take later, so it needs no land of its own. Move the month slider to see it.' });
  if (site.points.poc.isDefault || !site.points.gasMain) notes.push({ level: 'note', text: `${site.points.poc.isDefault ? 'The grid connection is at its default place' : ''}${site.points.poc.isDefault && !site.points.gasMain ? ', and ' : ''}${!site.points.gasMain ? `${site.points.poc.isDefault ? 'no' : 'No'} gas main has been placed, so the gas reception sits by the substation` : ''}. Place them under "Site details".` });

  const months = [...new Set([...(starts || []), ...all.flatMap((c) => [c.from, c.to])].filter((m) => m != null && Number.isFinite(m)))].sort((a, b) => a - b);
  const yards = placed.filter((c) => c.key === 'prime'), hull = (rs) => rs.reduce((m, r) => ({ x0: Math.min(m.x0, r.x0), y0: Math.min(m.y0, r.y0), x1: Math.max(m.x1, r.x1), y1: Math.max(m.y1, r.y1) }), { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity });
  const away = [...none.map((c) => c.rect), ...outside], whole = away.length ? hull([ext, ...away]) : ext;
  const views = [{ key: 'all', label: 'Whole site', rect: whole, el: 33, az: -28 }, { key: 'above', label: 'From above', rect: whole, el: 89, az: 0 }];
  // One building: its office end and the first halls, seen from the generator yard's side.
  // In the building's own frame: (0, 0) at its centre, x along it.
  const b0 = bList.find((q) => q.placed) || bList[0], Lb0 = model.block.building.lengthM, D0 = model.block.building.depthM, R = { x0: -Lb0 / 2, y0: -D0 / 2, x1: Lb0 / 2, y1: D0 / 2 }, T0 = b0 ? b0.fr.pt : null;
  if (b0) {
    const p = T0([R.x0 - 45, R.y0 - 8]), q = T0([Math.min(R.x1, R.x0 + 150), R.y1 + 34]), o = T0([0, 0]), from = T0([-0.75, 1]);
    views.push({ key: 'building', label: 'One building', rect: { x0: Math.min(p[0], q[0]), y0: Math.min(p[1], q[1]), x1: Math.max(p[0], q[0]), y1: Math.max(p[1], q[1]) }, el: 24, az: (Math.atan2(o[0] - from[0], o[1] - from[1]) * 180) / Math.PI });
  }
  if (yards.length) views.push({ key: 'plant', label: /^engine/.test(yards[0].shape.arr) ? 'Engine yards' : 'Power plant', rect: hull(yards.slice(0, 4).map((c) => c.rect)), el: 27, az: -35 });
  // Engines beside the halls: three groups at the first building, seen from outside the strip.
  const near = beside.length && b0 ? beside.find((c) => c.building === b0.no && c.side > 0) || beside[0] : null;
  if (near) {
    const s = model.block.building.supportStripM, p = T0([R.x0 + s * 0.6, R.y1 - 6]), q = T0([Math.min(R.x1, R.x0 + s + 110), R.y1 + model.block.block.road.ringM + plan.yardM[1] + STRIP_M + 4]), o = T0([0, 0]), from = T0([-0.5, 1]);
    views.push({ key: 'plant', label: 'Engines', rect: { x0: Math.min(p[0], q[0]), y0: Math.min(p[1], q[1]), x1: Math.max(p[0], q[0]), y1: Math.max(p[1], q[1]) }, el: 30, az: (Math.atan2(o[0] - from[0], o[1] - from[1]) * 180) / Math.PI });
  }
  const gs = placed.find((c) => c.key === 'gridSub'); if (gs) views.push({ key: 'sub', label: 'Grid substation', rect: gs.rect, el: 24, az: -38 });
  const fu = placed.find((c) => c.key === 'fuel'); if (fu) views.push({ key: 'fuel', label: 'Fuel store', rect: fu.rect, el: 26, az: -32 });
  const tmp = placed.find((c) => c.to != null); if (tmp) views.push({ key: 'temp', label: 'Rented plant', rect: tmp.rect, el: 27, az: -35, month: tmp.from });
  const hired = !tmp && beside.filter((c) => c.arr === 'rentedYard'); if (hired && hired.length) views.push({ key: 'temp', label: 'Rented plant', rect: hull(hired.filter((c) => c.building === hired[0].building).map((c) => c.rect)), el: 40, az: -35, month: hired[0].from });
  return {
    ok: true, layout: each ? 'each' : 'campus', placedBuildings: each ? pl.placed : n, substationOnSite: each ? pl.substationPlaced : true, outside, campusSub: each ? sub : null, plots: each ? pl.buildings.map((b) => ({ building: b.building, rect: b.plot, placed: b.placed })) : null, beyond: extra, enclosed: pl.fits, plant: all.filter((c) => c.key === 'prime' || c.key === 'bridge').map(({ from, to, mw }) => ({ from, to, mw })), enginesBeside: !!beside.length, enginesChoice: all.some((c) => c.shape.arr === 'engineYard'), parts: pen.parts, items: pen.items, labels: pen.labels, compounds: [...placed, ...none].map(({ shape, sharesWith, ...c }) => ({ ...c, w: shape.w, h: shape.h, arr: shape.arr, shares: !!sharesWith })).concat(beside.map((c) => ({ ...c, group: c.key, kind: 'plant', beside: c.building, w: STRIP_M, h: model.block.building.lengthM, shares: false }))), notes, rows, months, views,
    boundary, extent: ext, fence: fenceUV, buildings: bUV, frameAngle: site.frameAngle || 0, fits: pl.fits && !none.length, optionId: option ? option.id : null, pondM2, pondWantM2: pondWant, pondsDone, ponds: pondRects,
    // For the roads (roadNet.js) and the landscape: the avenue's middle line, the entrance and the way in, all in (u, v).
    plan: !each ? null : tidy || { kind: pl.buildings.every((b) => !b.placed || b.turned === pl.buildings[0].turned) ? 'parallel' : 'packed', avenue: null, avenues: [], width: 8, entrance: acc, inward: null, streets: null },
  };
}
