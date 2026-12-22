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

import { drawPond, pondWaterM2 } from './siteLandscape.js';
import { TECH, SPATIAL } from '../../engine/defaults.js';
import { computeCampus } from '../../engine/building.js';
import { placeCampusOnSite, placeEachOnSite, plannedOnSite, buildableM2 } from './campusOnSite.js';

// ---- Where each arrangement comes from ---------------------------------------------------------------------------
// basis: 'measured' (Claude measured the drawing), 'stated' (the document says it), 'judgement' (no drawing found).
export const ARRANGEMENTS = Object.freeze({
  engineStrip: {
    title: 'Engines beside the halls', basis: 'judgement',
    text: 'A strip 28 m deep outside the standby yard, with a group centred on each hall. No drawing opened so far shows engines at every hall. The containers and the space between them are those measured for the yards, below.',
    doc: '',
  },
  engineYard: {
    title: 'Gas engines in containers', basis: 'measured',
    text: 'Microsoft, Grange Castle, Dublin: 22 engines of about 3.3 MW in a yard of about 70 × 114 m; two rows of units either side of an aisle, 7.1 m apart, switch rooms down one side, a transformer for each pair.',
    doc: 'Irish EPA licence P1187-01, inspector’s report, 29 May 2023, appendix 1',
  },
  rentedYard: {
    title: 'Rented engines in containers', basis: 'measured',
    text: 'Hindlow, Buxton: units 15.3 × 3.4 m, 6.0 m apart on average, silencers on the ground between pairs, a transformer for each pair.',
    doc: 'Drawing G000182-1007-J-PPC3, 1:250',
  },
  engineHall: {
    title: 'Gas engines in a hall', basis: 'measured',
    text: 'Thurrock Flexible Generation: halls 24.5 m wide, engines 7.0 m apart, stacks in fours, radiators beside the hall; roof ridge 11.15 m.',
    doc: 'EN010092, document A2.6, sheet 2, and A2.8',
  },
  turbineYard: {
    title: 'Gas turbines', basis: 'measured',
    text: 'Shannonbridge temporary plant: eight 33 MW units about 30 m apart, one stack each.',
    doc: 'Licence LA010682, operational report, figure 3.2 (to about 15 %)',
  },
  fuelCellYard: {
    title: 'Fuel cells', basis: 'measured',
    text: 'Colchester, Connecticut: 4.99 MW in a compound 31.8 × 35.7 m, eight double rows with the electrical pads between.',
    doc: 'Connecticut Siting Council, petition 1533',
  },
  bessYard: {
    title: 'Battery containers', basis: 'measured',
    text: 'Old Wood Energy Park: containers 6.06 × 2.5 m at 9.0 m centres, rows 5.4 m apart, tracks 4.5 m. The yards stand 30 m from the buildings: the UK fire chiefs\' figure before mitigation (NFCC, December 2025), used everywhere for now (the owner, 2026-12-19, OPEN-QUESTIONS 322 (b)).',
    doc: 'Drawing WLL02A-EXG-04-00-D-K003 P07 (Rushcliffe planning appeal, document CD-86)',
  },
  tankFarm: {
    title: 'Fuel tanks', basis: 'stated',
    text: 'Shannonbridge: 2,060 m³ tanks, 13.5 m across and 14.4 m high, three to a concrete bund; Profile Park: tanks 15.2 m apart (1.45 times the diameter).',
    doc: 'Licence LA010682; drawing 11069-3002 Rev C',
  },
  gasCompound: {
    title: 'Gas reception', basis: 'measured',
    text: 'Profile Park, Dublin: gas network compound about 28 × 38 m. Microsoft, Grange Castle: about 29 × 34 m.',
    doc: 'Drawing 11069-3002 Rev C; licence P1187-01',
  },
  substationAis: {
    title: 'Open-air substation', basis: 'measured',
    text: 'Thurrock, 275 kV: transformers in bunds of 18.5 × 14.4 m, 29 m apart; bays 14 m apart. Open gaps between the transformers, no fire walls (the owner, 2026-12-19): at least 10 m at 110 to 150 kV and 15 m at 220 to 400 kV (IEC 61936-1; the oil volume is judgement). Bay spacing at 400 kV and the number of transformers: judgement.',
    doc: 'EN010092, document A2.6, sheet 2',
  },
  substationGis: {
    title: 'Indoor (gas-insulated) substation', basis: 'measured',
    text: 'Amazon, Drogheda, 110 kV: switchgear building 19 × 55 m, medium-voltage building 16 × 54 m. Drogheda has fire walls between transformers 12.7 m apart; the tool draws open gaps instead (the owner, 2026-12-19): 10 m at 110 to 150 kV and 15 m at 220 to 400 kV (IEC 61936-1; the oil volume is judgement).',
    doc: 'epawebapp.epa.ie, 090151b2808c8938, p. 47',
  },
  plain: {
    title: 'Plain block', basis: 'judgement',
    text: 'No drawing found yet for this kind of plant, so only its land and height are shown.', doc: '',
  },
});

export const LAYERS_3D = Object.freeze([
  ['buildings', 'Buildings'], ['roof', 'Roof coolers'], ['standby', 'Standby sets'], ['plant', 'Power plant'],
  ['grid', 'Substations'], ['fuel', 'Gas and fuel'], ['roads', 'Roads, parking and fences'], ['land', 'Ponds and trees'], ['labels', 'Labels'],
]);

// Surface colours (the 3D view's own; one name per material).
export const MAT = Object.freeze({
  grass: 0xa9b98c, campus: 0xb9c3a3, concrete: 0xafaea8, gravel: 0xaaa9a1, asphalt: 0x6f7377, paving: 0x8b8f92, line: 0xf2f2ee, pad: 0xb7a98d,
  clad: 0xc8caca, clad2: 0xb8bcbe, cladMid: 0xa8b0b3, cladAnth: 0x687278, cladDark: 0x9aa3aa, plinth: 0x7d858b, glass: 0x566067, louvre: 0x66717a, door: 0x7b868d, roofing: 0xafb2b3,
  screen: 0x8d969b, walk: 0x949999, pipe: 0xc0c4c5, sedum: 0x93a578, kerb: 0xbab8b1, bollard: 0xd8b545, bayBlue: 0x5c85ae, bayGreen: 0x86ac8d,
  cooler: 0xd4d5d5, fan: 0x3d464d,
  genset: 0xaaafab, tank: 0x4a5157, steel: 0x9ba2a7, silencer: 0xa9adb0, flue: 0xa3abb0,
  engine: 0xbdbfb9, engine2: 0xafb2ae, rented: 0xc4a274, turbine: 0xc6c8c9, hall: 0x9da7ae, fuelCell: 0xcacccd, battery: 0xd1d2d2,
  trafo: 0x6d7c75, wall: 0xa7a39a, insulator: 0x8a4f38, gis: 0xb4babe, gasPipe: 0xe2b93b, fuelTank: 0xd2d3d1, bund: 0x9d9a90,
  fence: 0x3b444a, water: 0x5f8ea8, bank: 0x94a577, tree: 0x5f7d4c, tree2: 0x718f58, trunk: 0x6b5a45, flag: 0xc2362b, gate: 0x2f6f9f, plain: 0xc5bda8, tower: 0xf2f4f5,
});
export const CAR_MAT = Object.freeze({ car1: 0xe4e6e7, car2: 0x3a4046, car3: 0x8a949c, car4: 0x3f5f86 });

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
    const s = b.building.supportStripM, per = b.halls.perRow, hl = (Lb - s) / per, px = P.hrW + P.hrSide, py = P.hrL + P.hrEnd,
      bays = per * 2;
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
  const oA = {
    nx: Math.floor(Lr / (P.hrW + P.hrSide)), ny: Math.floor(Wr / (P.hrL + P.hrEnd)), w: P.hrW, d: P.hrL, px: P.hrW + P.hrSide,
    py: P.hrL + P.hrEnd,
  };
  const oB = {
    nx: Math.floor(Lr / (P.hrL + P.hrEnd)), ny: Math.floor(Wr / (P.hrW + P.hrSide)), w: P.hrL, d: P.hrW, px: P.hrL + P.hrEnd,
    py: P.hrW + P.hrSide,
  };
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
const inRing = (ring, [x, y]) => {
  let v = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[j];
    if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) v = !v;
  }
  return v;
};

class Pen {
  constructor() {
    this.parts = [];
    this.items = [];
    this.labels = [];
    this.fr = { pt: (q) => q, swap: false };
    this.layer = 'roads';
    this.item = -1;
    this.from = null;
    this.to = null;
  }

  with(o, fn) {
    const keep = { fr: this.fr, layer: this.layer, item: this.item, from: this.from, to: this.to };
    Object.assign(this, o);
    fn();
    Object.assign(this, keep);
  }

  // Something to name when pointed at.
  thing(o) { this.items.push({ ...o, from: o.from ?? this.from, to: o.to ?? this.to }); return this.items.length - 1; }

  add(s, m, x, y, z, dx, dy, dz, a = 0) {
    this.parts.push({ s, m, x, y, z, dx, dy, dz, a, l: this.layer, i: this.item, from: this.from, to: this.to });
  }

  box(x0, x1, y0, y1, z0, z1, m) {
    const p = this.fr.pt([x0, y0]), q = this.fr.pt([x1, y1]);
    this.add('box', m, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, z0, Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1]), z1 - z0);
  }

  flat(x0, x1, y0, y1, m, z = 0.1) { this.box(x0, x1, y0, y1, z - 0.09, z, m); }

  cyl(cx, cy, d, z0, z1, m, dy = d) {
    const c = this.fr.pt([cx, cy]);
    this.add('cyl', m, c[0], c[1], z0, this.fr.swap ? dy : d, this.fr.swap ? d : dy, z1 - z0);
  }

  cone(cx, cy, d, z0, z1, m) { const c = this.fr.pt([cx, cy]); this.add('cone', m, c[0], c[1], z0, d, d, z1 - z0); }

  // A lying cylinder along x (ax 'x') or y, from a to b on that axis.
  tube(ax, a, b, at, d, z, m) {
    const p = this.fr.pt(ax === 'x' ? [a, at] : [at, a]), q = this.fr.pt(ax === 'x' ? [b, at] : [at, b]);
    const alongU = (ax === 'x') !== this.fr.swap;
    this.add(
      alongU ? 'tubeU' : 'tubeV', m, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, z - d / 2, alongU ? Math.abs(q[0] - p[0]) : d,
      alongU ? d : Math.abs(q[1] - p[1]), d
    );
  }

  // A fence round a rectangle: posts and a mesh panel on each side, with an optional gate gap on the south side.
  fence(x0, x1, y0, y1, h = 2.4, gate = null) {
    const t = 0.12;
    this.box(x0, x1, y1 - t, y1, 0, h, 'mesh'); this.box(x0, x0 + t, y0, y1, 0, h, 'mesh'); this.box(x1 - t, x1, y0, y1, 0, h, 'mesh');
    if (gate) {
      this.box(x0, gate[0], y0, y0 + t, 0, h, 'mesh');
      this.box(gate[1], x1, y0, y0 + t, 0, h, 'mesh');
    } else {
      this.box(x0, x1, y0, y0 + t, 0, h, 'mesh');
    }
  }

  // A road between two rectangles (outer and inner), as four strips.
  ring(o, i, m = 'asphalt', z = 0.12) {
    this.flat(o.x0, o.x1, i.y1, o.y1, m, z); this.flat(o.x0, o.x1, o.y0, i.y0, m, z);
    this.flat(o.x0, i.x0, i.y0, i.y1, m, z); this.flat(i.x1, o.x1, i.y0, i.y1, m, z);
  }

  label(text, x, y, z, kind = 'plant') {
    const c = this.fr.pt([x, y]);
    this.labels.push({ text, x: c[0], y: c[1], z, kind, layer: this.layer, from: this.from, to: this.to });
  }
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
        for (let i = 0; i < here; i++) for (let lv = 0; lv < Lv && left > 0; lv++, left--) {
          out.push({
            side, x: x0 + ((i % wide) + (wide - Math.min(wide, here - Math.floor(i / wide) * wide)) / 2) * P.pitch,
            row: Math.floor(i / wide), lv, top: lv === Lv - 1 || left === 1,
          });
        }
      }
    } else {
      const each = Math.min(g.positionsPerRow, Math.ceil(stacks / rows));
      for (let row = 0; left > 0 && row < 40; row++) for (let i = 0; i < each && left > 0; i++) for (let lv = 0; lv < Lv && left > 0; lv++, left--) {
        out.push({ side, x: -Lb / 2 + (link > 0 ? 2.5 : 5) + i * P.pitch, row, lv, top: lv === Lv - 1 || left === 1 });
      }
    }
  }
  return out;
}

function tanker(pen, x, y) { // a 16.5 m articulated tanker, along x
  pen.box(x, x + 2.4, y, y + 2.5, 0.5, 3.4, 'cladMid');
  pen.box(x, x + 16, y + 0.3, y + 2.2, 0.5, 1.1, 'tank');
  pen.tube('x', x + 3.2, x + 16, y + 1.25, 2.3, 2.3, 'pipe');
}

// The outside of a building. Which rooms stand where is the building design's; how the walls and the roof look is judgement:
//  - The front half of the support strip (16 m) is a lower office block of three floors at 4.2 m, with the loading dock in
//    a notch beside it, so a 13.6 m trailer stands clear of the road round the building.
//  - Behind it a dark core the height of the halls (stairs, stores), then the halls in panels of three greys, about 5 m
//    wide, with a dark joint at each hall, bands of louvres to the electrical rooms, a goods door and a way out at each hall; no windows.
const FRONT_M = 16, DOCK_M = 30, OFFICE = Object.freeze({ fl: 4.2, floors: 3 });
const PANELS = Object.freeze(['cladMid', null, 'clad2', null, null, 'cladMid', null, 'clad2']); // null: the wall behind

// How the front is shared: the notch for the dock only where the strip and the building are large enough for it.
const frontOf = (s, D, Hb) => {
  const big = s >= 26 && D >= 90 && Hb >= 14;
  return { f: big ? FRONT_M : 0, dock: big ? DOCK_M : 0, h: OFFICE.fl * OFFICE.floors };
};

function drawWalls(pen, b, P) {
  const Lb = b.building.lengthM, D = b.building.depthM, Hb = b.building.heightM, s = b.building.supportStripM,
    k = b.halls.perRow, hl = (Lb - s) / k, fl = P.f2f, W = -Lb / 2, S = -D / 2, N = D / 2, floors = b.building.storeys;
  const F = frontOf(s, D, Hb), X = W + F.f, H0 = W + s, top = Hb - 0.9;
  pen.box(X, -W, S, N, 0, 0.9, 'plinth');
  pen.box(X, H0, S, N, 0.9, top, 'cladAnth');
  pen.box(H0, -W, S, N, 0.9, top, 'clad');
  // The long walls, the same for every hall.
  for (const [y, d] of [[S, -1], [N, 1]]) {
    const face = (x0, x1, z0, z1, m, t) => pen.box(x0, x1, Math.min(y, y + d * t), Math.max(y, y + d * t), z0, z1, m);
    for (let h = 0; h < k; h++) {
      const x = H0 + h * hl, w = hl / PANELS.length;
      PANELS.forEach((m, i) => { if (m) face(x + i * w, x + (i + 1) * w, 0.9, top, m, 0.1); });
      face(x - 0.5, x + 0.5, 0.9, top, 'cladAnth', 0.2);
      for (let st = 0; st < floors; st++) {
        const z = st * fl + fl * 0.4, z1 = Math.min(st * fl + fl * 0.84, top - 0.5);
        for (const [i, n] of st ? [[0.5, 7]] : [[3.5, 4]]) {
          face(x + i * w, x + (i + n) * w, z, z1, 'screen', 0.22);
          for (let q = 1; q < 4; q++) {
            face(x + i * w, x + (i + n) * w, z + ((z1 - z) * q) / 4 - 0.1, z + ((z1 - z) * q) / 4 + 0.1, 'louvre', 0.26);
          }
        }
      }
      face(x + w + 0.4, x + w + 4.4, 0.1, 4.8, 'door', 0.2); face(x + 2.5 * w, x + 2.5 * w + 1.1, 0.1, 2.3, 'cladAnth', 0.24);
    }
    for (let st = 1; st < floors; st++) face(H0, -W, st * fl - 0.15, st * fl + 0.15, 'cladAnth', 0.15);
    face(-W - 0.6, -W, 0.9, top, 'cladAnth', 0.2);
  }
  // The far end: panels, the plant gallery's louvres, and two outside escape stairs on the strip kept clear.
  const nE = Math.max(4, Math.round(D / 8)), wE = D / nE, gal = b.halls.across === 2 ? b.building.crossSection.mechanicalM / 2 : 0;
  for (let i = 0; i < nE; i++) {
    const m = PANELS[i % PANELS.length];
    if (m) pen.box(-W, -W + 0.1, S + i * wE, S + (i + 1) * wE, 0.9, top, m);
  }
  for (let st = 0; st < floors; st++) {
    if (gal) for (const y of [-gal + 1, 1]) pen.box(-W, -W + 0.22, y, y + gal - 2, st * fl + fl * 0.35, st * fl + fl * 0.85, 'screen');
  }
  for (const y of [S + D * 0.2, N - D * 0.2 - 5.6]) {
    for (let st = 0; st <= floors; st++) {
      const z = Math.min(st * fl, Hb - 0.3);
      if (st) pen.box(-W, -W + 2.4, y, y + 5.6, z - 0.2, z, 'steel');
      if (st < floors) pen.box(-W + 0.5, -W + 1.9, y + 1.4, y + 4.2, st * fl, st * fl + fl * 0.5, 'steel');
    }
    for (const [x, q] of [[-W + 2.3, y + 0.1], [-W + 2.3, y + 5.5]]) pen.cyl(x, q, 0.2, 0, Hb + 0.9, 'steel');
  }
  // Parapet and roof.
  const p = 0.5;
  for (const [x0, x1, y0, y1] of [
    [X, -W, S - 0.15, S + p], [X, -W, N - p, N + 0.15], [X - (F.f ? 0.1 : 0.3), X + p, S, N], [-W - p, -W + 0.15, S, N],
  ]) {
    pen.box(x0, x1, y0, y1, top, Hb + 1.1, 'cladAnth');
  }
  pen.box(X + p, -W - p, S + p, N - p, Hb - 0.5, Hb + 0.03, 'roofing');

  if (!F.f) { // a strip too small for the block and the notch: windows and doors in the end wall
    for (let st = 0; st < floors; st++) pen.box(W - 0.12, W, S + D * 0.35, N - 3, st * fl + 2.4, st * fl + 5.2, 'glass');
    for (let i = 0; i < 4; i++) pen.box(W - 0.3, W, S + 6 + i * 6, S + 10 + i * 6, 0.2, 4.6, 'door');
    pen.box(W - 2.4, W, -5, 5, 3.6, 4, 'clad');
    return;
  }
  // The loading dock: four doors at trailer height under a canopy, one goods door at the ground, two trailers standing.
  const dk = S + F.dock;
  pen.flat(W - 3, X, S, dk, 'concrete', 0.16);
  for (let i = 0; i < 4; i++) {
    const y = S + 2.4 + i * 5;
    pen.box(X - 0.6, X, y, y + 3.6, 1.1, 5, 'tank');
    pen.box(X - 0.7, X - 0.6, y + 0.4, y + 3.2, 1.2, 4.4, 'door');
    if (i === 1 || i === 2) {
      pen.box(X - 14.2, X - 0.7, y + 0.55, y + 3.05, 1.1, 3.9, 'clad');
      pen.box(X - 13.6, X - 1.4, y + 0.9, y + 2.7, 0.3, 1.1, 'tank');
    }
  }
  pen.box(X - 0.25, X, dk - 7, dk - 2, 0.1, 5, 'door'); pen.box(X - 4, X, S + 1, dk, 5.5, 5.8, 'cladMid');
  // The offices: bands of glass between pale bands, fins, a glazed way in two floors high under a canopy.
  const oh = F.h, y0 = dk, y1 = N, lobby = 11;
  pen.box(W, X, y0, y1, 0, 0.5, 'plinth'); pen.box(W + 0.35, X, y0 + 0.35, y1 - 0.35, 0.5, oh, 'glass');
  for (let st = 0; st <= OFFICE.floors; st++) {
    const z0 = st ? st * OFFICE.fl - 0.75 : 0.5, z1 = st === OFFICE.floors ? oh + 0.15 : st * OFFICE.fl + 0.75;
    for (const [a, c] of st === 1 || st === 0 ? [[y0, -lobby / 2], [lobby / 2, y1]] : [[y0, y1]]) pen.box(W, X, a, c, z0, z1, 'clad');
  }
  const nF = Math.round((y1 - y0) / 3.6);
  for (let i = 0; i <= nF; i++) {
    const y = y0 + (i * (y1 - y0 - 0.25)) / nF;
    if (Math.abs(y) > lobby / 2) pen.box(W - 0.2, W + 0.4, y, y + 0.25, 0.5, oh + 0.8, i % 4 ? 'cladMid' : 'cladAnth');
  }
  for (let i = 1; i < 4; i++) for (const y of [y0 - 0.12, y1 - 0.2]) {
    pen.box(W + i * 4, W + i * 4 + 0.25, y, y + 0.32, 0.5, oh + 0.8, 'cladMid');
  }
  pen.box(W - 2.6, W, -lobby / 2 - 1.6, lobby / 2 + 1.6, 3.8, 4.1, 'cladAnth');
  for (const y of [-lobby / 2 - 1, lobby / 2 + 1]) pen.cyl(W - 2.3, y, 0.3, 0, 3.7, 'steel');
  pen.box(W + 0.5, X - 0.4, y0 + 0.5, y1 - 0.5, oh + 0.15, oh + 0.3, 'sedum'); // a planted roof
  for (const [a, c, d, e] of [[W, W + 0.4, y0, y1], [W, X, y0, y0 + 0.4], [W, X, y1 - 0.4, y1]]) {
    pen.box(a, c, d, e, oh + 0.15, oh + 0.8, 'clad');
  }
  for (const y of [y0 + 14, y1 - 26]) {
    pen.box(W + 5, W + 12, y, y + 11, oh + 0.3, oh + 2.4, 'screen');
    pen.box(W + 5.4, W + 11.6, y + 0.4, y + 10.6, oh + 2.4, oh + 2.46, 'louvre');
  }
}

// The roof: the coolers on steel rails inside a screen, the pipes that join them, walkways, air handling units, stair heads.
// Everything but the coolers is for show (judgement); none of it stands where a cooler stands.
function drawRoof(pen, b, P, units) {
  const Lb = b.building.lengthM, D = b.building.depthM, Hb = b.building.heightM, s = b.building.supportStripM,
    k = b.halls.perRow, hl = (Lb - s) / k, W = -Lb / 2, S = -D / 2, N = D / 2, H0 = W + s, X = W + frontOf(s, D, Hb).f,
    two = b.halls.across === 2;
  const rows = new Map(); let sc = null;
  for (const u of units) {
    const r = rows.get(u.y0) || { x0: Infinity, x1: -Infinity, y0: u.y0, y1: u.y0 + u.d };
    r.x0 = Math.min(r.x0, u.x0);
    r.x1 = Math.max(r.x1, u.x0 + u.w);
    rows.set(u.y0, r);
  }
  for (const r of rows.values()) {
    for (const y of [r.y0 + 1.2, r.y1 - 1.5]) pen.box(r.x0 - 0.6, r.x1 + 0.6, y, y + 0.3, Hb, Hb + 0.5, 'steel');
    sc = sc ? { x0: Math.min(sc.x0, r.x0), x1: Math.max(sc.x1, r.x1), y0: Math.min(sc.y0, r.y0), y1: Math.max(sc.y1, r.y1) } : { ...r };
  }
  if (!two || !sc) { // one hall across: stair heads along the south edge
    for (let h = 0; h <= k; h += 4) {
      const x = Math.min(-W - 9, Math.max(X + 1, H0 + h * hl - 4));
      pen.box(x, x + 8, S + 0.8, S + 4.8, Hb, Hb + 3.2, 'cladMid');
    }
    return;
  }
  // The main pipes over the gallery in the middle, a pair to each group of coolers, and the pair along each row.
  for (const y of [-1.5, -0.5, 0.5, 1.5]) pen.tube('x', H0 - 6, sc.x1, y, 0.7, Hb + 1.5, 'pipe');
  for (let x = H0 - 4; x < sc.x1; x += 8) pen.box(x, x + 0.3, -2.1, 2.1, Hb, Hb + 1.15, 'steel');
  for (const side of [-1, 1]) {
    const own = [...rows.values()].filter((r) => r.y0 * side > 0 || r.y1 * side > 0).map((r) => (side > 0
      ? [r.y0, r]
      : [-r.y1, r])).sort((a, c) => a[0] - c[0]);
    if (!own.length) continue; const inner = own[0][0], r = own[0][1];
    if (inner > 5) {
      for (const [j, y] of [[0, inner - 1], [1, inner - 1.9]]) pen.tube('x', r.x0, r.x1, side * y, 0.45, Hb + 1 + j * 0.05, 'pipe');
      for (let h = 0; h < k; h++) for (const e of [-0.6, 0.6]) {
        const x = H0 + (h + 0.5) * hl + e;
        pen.tube('y', side > 0 ? 2 : -(inner - 1), side > 0 ? inner - 1 : -2, x, 0.45, Hb + 1.5, 'pipe');
      }
      pen.flat(H0 - 2, sc.x1, Math.min(side * 3.4, side * 4.6), Math.max(side * 3.4, side * 4.6), 'walk', Hb + 0.14);
    }
  }
  // The screen, 0.4 m above the coolers, a little outside them, and a walkway round it.
  const q = { x0: Math.max(X + 2, sc.x0 - 2.6), x1: Math.min(-W - 2, sc.x1 + 2.6), y0: Math.max(S + 2.4, sc.y0 - 2.6), y1: Math.min(N - 2.4, sc.y1 + 2.6) },
    zs = Hb + P.hrH + 0.4;
  for (const [a, c, d, e] of [
    [q.x0, q.x1, q.y0, q.y0 + 0.2], [q.x0, q.x1, q.y1 - 0.2, q.y1], [q.x1 - 0.2, q.x1, q.y0, q.y1], [q.x0, q.x0 + 0.2, q.y0, -4],
    [q.x0, q.x0 + 0.2, 4, q.y1],
  ]) {
    pen.box(a, c, d, e, Hb + 0.4, zs, 'screen');
  }
  if (N - q.y1 > 5) {
    for (const [a, c] of [[q.y0 - 1.8, q.y0 - 0.6], [q.y1 + 0.6, q.y1 + 1.8]]) pen.flat(q.x0, q.x1, a, c, 'walk', Hb + 0.14);
    // the joints between the halls
    for (let h = 0; h <= k; h++) {
      const x = Math.min(-W - 1.4, H0 + h * hl);
      pen.box(x - 0.15, x + 0.15, S + 0.6, q.y0 - 2, Hb, Hb + 0.12, 'walk');
      pen.box(x - 0.15, x + 0.15, q.y1 + 2, N - 0.6, Hb, Hb + 0.12, 'walk');
    }
  }
  // Air handling units for the electrical rooms, between the screen and the edge.
  if (N - q.y1 > 11) for (const side of [-1, 1]) for (let h = 0; h < k; h += 2) {
    const x = H0 + (h + 0.62) * hl, y = side > 0 ? q.y1 + 4.5 : q.y0 - 7.3;
    pen.box(x, x + 8.5, y, y + 2.8, Hb + 0.4, Hb + 3, 'clad2');
    pen.box(x - 0.3, x, y + 0.3, y + 2.5, Hb + 0.7, Hb + 2.7, 'louvre');
    pen.box(x + 8.5, x + 10.6, y + 0.5, y + 2.3, Hb, Hb + 2, 'pipe');
  }
  // Stair heads over the core and at the far end.
  for (const y of [S + 6, N - 13]) pen.box(H0 - 10, H0 - 2.5, y, y + 7, Hb, Hb + 3.4, 'cladMid');
  if (-W - q.x1 > 1.9) pen.flat(q.x1 + 0.3, q.x1 + 1.5, q.y0, q.y1, 'walk', Hb + 0.14);
}

// The parking at the office end: bays of 2.5 × 4.8 m either side of 6 m aisles that open on the road round the building; a
// footpath to the door; bays left out, while there are more than the design asks for, for the dock's apron, the hatched
// strips beside the disabled bays and the tree islands. Sizes: judgement (the usual UK bay and aisle).
function drawParking(pen, r, spaces, no, from, { doorY = 0, apron = null }) {
  const bw = 2.5, bl = 4.8, ai = 6, mod = 2 * bl + ai, per = Math.floor((r.x1 - r.x0 - 2.2) / bw), H = r.y1 - r.y0,
    nMod = Math.floor((H + 0.01) / mod);
  if (per < 1 || nMod < 1) return;
  const bx = r.x1 - 1.7 - per * bw, gap = H - nMod * mod, path = gap >= 2.4 && nMod > 1 ? Math.min(gap, 5.2) : 0;
  const before = path ? Math.max(1, Math.min(nMod - 1, Math.round((doorY - path / 2 - r.y0) / mod))) : nMod,
    yOf = (m) => r.y0 + m * mod + (m >= before ? path : 0);
  const bays = new Map(), rowsN = nMod * 2, rowY = (q) => yOf(q >> 1) + (q % 2 ? bl + ai : 0), id = (q, i) => q * 100 + i;
  for (let q = 0; q < rowsN; q++) for (let i = 0; i < per; i++) bays.set(id(q, i), 'bay');
  let spare = bays.size - spaces;
  const drop = (list, as) => {
    const l = list.filter(([q, i]) => bays.get(id(q, i)) === 'bay');
    if (l.length > spare) return false;
    spare -= l.length;
    l.forEach(([q, i]) => bays.set(id(q, i), as));
    return true;
  };
  if (apron) {
    const l = [];
    for (let q = 0; q < rowsN; q++) if (rowY(q) < apron) for (let i = Math.max(0, per - 3); i < per; i++) l.push([q, i]);
    if (drop(l, 'apron')) pen.flat(r.x1 - 9.4, r.x1, r.y0, Math.min(r.y1, apron + 1), 'concrete', 0.17);
  }
  // Rows either side of the footpath: disabled bays nearest the door, then charging.
  const nearRows = path ? [2 * before - 1, 2 * before] : [0], dis = [];
  for (const q of nearRows) for (const i of [per - 2, per - 5]) if (i > 0 && drop([[q, i]], 'hatch')) dis.push([q, i - 1], [q, i + 1]);
  for (let q = 1; q + 1 < rowsN; q += 2) if (q !== nearRows[0] || !path) drop([[q, per >> 1], [q + 1, per >> 1]], 'island');
  pen.flat(r.x0, r.x1, r.y0, r.y1, 'paving', 0.11);
  for (let m = 0; m < nMod; m++) pen.flat(r.x0 + 1.2, r.x1, yOf(m) + bl, yOf(m) + bl + ai, 'asphalt', 0.13);
  if (path) {
    const y = yOf(before) - path / 2;
    pen.flat(r.x0, r.x1, y - 1.3, y + 1.3, 'kerb', 0.18);
    for (let i = 0; i < 6; i++) pen.flat(r.x1 + 0.7 + i * 1.2, r.x1 + 1.3 + i * 1.2, y - 1.3, y + 1.3, 'line', 0.15);
  }
  const crown = (x, y, k) => pen.with({ layer: 'land', item: -1 }, () => {
    const h = 5 + 2 * hash(k, no), w = 3 + hash(k + 3, no), m = k % 2 ? 'tree' : 'tree2';
    pen.cyl(x, y, 0.3, 0, h * 0.4, 'trunk');
    pen.cyl(x, y, w * 0.72, h * 0.34, h * 0.5, m);
    pen.cyl(x, y, w, h * 0.46, h * 0.7, m);
    pen.cone(x, y, w * 0.92, h * 0.68, h, m);
  });
  for (let y = r.y0 + 4, j = 0; y < r.y1 - 2; y += 10, j++) crown(r.x0 + 0.4, y, j);
  let left = spaces; const disabled = new Set(dis.map(([q, i]) => id(q, i))), ev = new Set();
  for (let q = 0; q < rowsN && left > 0; q++) {
    const y = rowY(q); let evN = 0;
    for (let i = 0; i < per; i++) {
      const x = bx + i * bw, kind = bays.get(id(q, i));
      if (kind === 'island') {
        if (q % 2) { pen.flat(x + 0.2, x + bw - 0.2, y + 0.3, y + 2 * bl - 0.3, 'sedum', 0.22); crown(x + bw / 2, y + bl, q); }
        continue;
      }
      if (kind === 'hatch') {
        for (let j = 0; j < 4; j++) pen.box(x + 0.4, x + bw - 0.4, y + 0.6 + j * 1.1, y + 0.8 + j * 1.1, 0.11, 0.14, 'line');
        continue;
      }
      if (kind !== 'bay' || left <= 0) continue;
      left--; pen.box(x - 0.05, x + 0.05, y, y + bl, 0.11, 0.14, 'line');
      if (disabled.has(id(q, i))) pen.flat(x + 0.1, x + bw - 0.1, y + 0.1, y + bl - 0.1, 'bayBlue', 0.13);
      else if (nearRows.includes(q) && i < per - 6 && evN < 8) { evN++; ev.add(id(q, i)); }
      const near = 1 - Math.min(1, Math.abs(y - doorY) / H), full = disabled.has(id(q, i)) ? 0.25 : 0.3 + 0.55 * near * near; // fuller by the door, about half in all
      if (hash(i + q * 37, no) < full) pen.with({ from }, () => {
        const c = hash(i + 11, q + no), m = c < 0.38 ? 'car1' : c < 0.66 ? 'car2' : c < 0.92 ? 'car3' : 'car4', a = x + 0.36,
          y2 = y + 0.25 + 0.2 * hash(q, i), nose = hash(q + 5, i) < 0.5 ? 0 : 0.5;
        pen.box(a, a + 1.8, y2, y2 + 4.35, 0.3, 0.92, m);
        pen.box(a + 0.12, a + 1.68, y2 + 0.7 + nose, y2 + 3.2 + nose, 0.92, 1.36, 'glass');
        pen.box(a + 0.18, a + 1.62, y2 + 1.1 + nose, y2 + 2.9 + nose, 1.36, 1.44, m);
      });
    }
    if (evN) {
      const x0 = bx, y1 = q % 2 ? y + bl - 0.25 : y;
      pen.flat(x0 + 0.1, x0 + evN * bw - 0.1, y + 0.1, y + bl - 0.1, 'bayGreen', 0.125);
      for (let i = 0; i < evN; i += 2) {
        pen.box(x0 + (i + 1) * bw - 0.2, x0 + (i + 1) * bw + 0.2, y1 - (q % 2 ? -0.3 : 0.4), y1 + (q % 2 ? 0.6 : -0.1), 0, 1.6, 'clad');
      }
    }
  }
  for (let m = 0; m < nMod; m += 2) for (const x of [bx + per * bw * 0.25, bx + per * bw * 0.75]) {
    pen.cyl(x, yOf(m) + mod - 0.1, 0.18, 0, 7, 'steel');
  }
}

function drawBuilding(pen, no, model, sets, setMW, months, plan = null) {
  const P = model.P, b = model.block, Lb = b.building.lengthM, D = b.building.depthM, Hb = b.building.heightM;
  const s = b.building.supportStripM, k = b.halls.perRow, two = b.halls.across === 2, ring = b.block.road.ringM, ex = b.block.extent;
  const tag = `Building ${no}`, when = months.from != null ? `starts in month ${months.from}` : null;
  const W = -Lb / 2, S = -D / 2, N = D / 2, front = frontOf(s, D, Hb);

  // The plot, before the building starts.
  pen.with({ layer: 'buildings', from: null, to: months.from }, () => { if (months.from != null) pen.flat(W, -W, S, N, 'pad', 0.14); });
  const item = pen.thing({
    name: tag, kind: 'building', from: months.from,
    lines: [
      `${f1(b.itMW)} MW of IT${when ? `, ${when}` : ''}`,
      `${f0(Lb)} × ${f0(D)} m, ${b.building.storeys} storeys, ${f1(b.building.topOfRoofPlantM)} m to the top of the roof plant`,
      `${b.halls.count} halls of ${f1(b.halls.hallMW)} MW${two ? `: on each floor, two across and ${f0(k)} along` : ''}`,
    ],
  });
  const units = roofGrid(P, b);
  pen.with({ layer: 'buildings', item, from: months.from }, () => {
    drawWalls(pen, b, P);
    drawRoof(pen, b, P, units);
    pen.label(`B${no}`, 0, 0, Hb + 9, 'building');
  });

  // On the roof: every cooler, where the designer puts them.
  if (units.length) {
    const it = pen.thing({
      name: `${tag}: coolers on the roof`, kind: 'cooling', from: months.from,
      lines: [
        `${plural(units.length, 'unit')} of ${f1(P.hrMW)} MW, ${f1(P.hrL)} × ${f1(P.hrW)} m`,
        `The roof has room for ${f0(b.heatRejection.roofCapacity)}`,
      ],
    });
    pen.with({ layer: 'roof', item: it, from: months.from }, () => {
      for (const u of units) {
        pen.box(u.x0, u.x0 + u.w, u.y0, u.y0 + u.d, Hb + 0.5, Hb + P.hrH, 'cooler');
        const along = u.w >= u.d, len = along ? u.w : u.d, wide = along ? u.d : u.w, nf = Math.max(1, Math.round(len / 2.4)),
          dia = Math.min(wide * 0.72, 2.1);
        for (let i = 0; i < nf; i++) {
          const c = (i + 0.5) * (len / nf);
          pen.cyl(along ? u.x0 + c : u.x0 + u.w / 2, along ? u.y0 + u.d / 2 : u.y0 + c, dia, Hb + P.hrH, Hb + P.hrH + 0.25, 'fan');
        }
      }
    });
  }

  // The generator yards: an acoustic enclosure on its base tank, with its outlet hood, silencer and own flue; a
  // transformer for each two sets.
  const g = b.generators, px0 = ex.x0, px1 = W - ring, setW = Math.min(P.pitch * 0.7, 3.5), lk = (b.block.road && b.block.road.linkM) || 0;
  // Sprinkler tanks, the pump house and the tanker stand (17.5 × 5 m at least: Ministry of Defence guide): the first clear
  // 32 m of a yard, beside the offices when that is free; otherwise the north end of the parking; otherwise the sets
  // close up to leave the room.
  const clear = (q) => {
    if (P.yardD >= 14) {
      for (const side of g.twoYards ? [1, -1] : [1]) for (let row = 0; row <= q.reduce((m, p) => Math.max(m, p.row), 0); row++) {
        const xs = q.filter((p) => p.side === side && p.row === row).map((p) => p.x), lo = xs.length ? Math.min(...xs) : -W,
          hi = xs.length ? Math.max(...xs) + setW + 2.5 : -W, y = side * (N + ring + row * P.yardD);
        if (lo - 1 - W >= 32) return { x: W + 1, y, d: side };
        if (-W - lk - hi >= 32) return { x: hi + 0.5, y, d: side };
      }
    }
    return null;
  };
  let pos = setPositions(sets, b, P), spot = clear(pos);
  const parked = !spot && px1 - px0 > 13, turned = parked && px1 - px0 < 33, keepM = parked ? (turned ? 34 : P.tankerBay > 0 ? 21 : 13) : 0;
  if (parked) spot = { x: px0 + 1, y: N - keepM, d: 1 };
  if (!spot) { const q = setPositions(sets, b, P, true); spot = clear(q); if (spot) pos = q; }
  const rowsDrawn = pos.reduce((m, q) => Math.max(m, q.row + 1), 0), len = Math.min(P.genL, P.yardD - 4),
    lane = Math.min(5, P.yardD - 4 - len - (P.trafo === 'yard' ? 2.4 : 0));
  // The yard, and the link road through it at the east end, from the road round the building to the campus roads (review
  // N-10); a kerb on the building's side, and the service lane along the outer edge of each row where the yard is deep enough.
  const yard = (side, y) => {
    if (!(y.sets || (side > 0 && sets))) return;
    const d = Math.max(y.depthM, rowsDrawn * P.yardD), y0 = side > 0 ? N + ring : S - ring - d,
      y1 = side > 0 ? N + ring + d : S - ring, near = side > 0 ? y0 : y1;
    pen.flat(W, -W - lk, y0, y1, 'concrete', 0.13);
    pen.box(W, -W - lk, Math.min(near, near + side * 0.3), Math.max(near, near + side * 0.3), 0, 0.28, 'kerb');
    // the yard's own, not a road of the campus
    if (lane >= 3) {
      for (let r = 0; r < Math.max(1, rowsDrawn); r++) {
        const a = near + side * ((r + 1) * P.yardD - lane), c = near + side * (r + 1) * P.yardD;
        pen.flat(W, -W - lk, Math.min(a, c), Math.max(a, c), 'asphalt', 0.15);
      }
    }
    if (lk > 0) pen.with({ layer: 'roads' }, () => pen.flat(-W - lk, -W, y0, y1, 'asphalt', 0.12));
  };
  pen.with({ layer: 'standby', from: null }, () => { yard(1, g.north); if (g.twoYards) yard(-1, g.south); });
  const git = pen.thing({
    name: `${tag}: standby sets`, kind: 'standby', from: months.from,
    lines: [
      `${plural(sets, 'set')} of ${f1(setMW)} MW in the option (the building design works out ${f0(g.sets)} of ${f1(P.genMWe)} MW)`,
      `${f1(P.pitch)} m apart, flues ${f1(g.flueHeightM)} m high`,
    ],
  });
  pen.with({ layer: 'standby', item: git, from: months.from }, () => {
    const w = setW;
    pos.forEach((q, i) => {
      const z = q.lv * P.gantryH, y0 = q.side > 0 ? N + ring + q.row * P.yardD + 2 : S - ring - q.row * P.yardD - 2 - len, y1 = y0 + len;
      const out = q.side > 0 ? y1 : y0, inn = q.side > 0 ? y0 : y1, d = q.side, by = (a, c) => [Math.min(a, c), Math.max(a, c)],
        zt = z + P.genH;
      if (z > 0) pen.box(q.x - 0.4, q.x + w + 0.4, y0 - 0.5, y1 + 0.5, z - 0.35, z, 'steel');
      pen.box(q.x - 0.15, q.x + w + 0.15, y0, y1, z + 0.1, z + 0.95, 'tank');
      pen.box(q.x, q.x + w, y0 + 0.1, y1 - 0.1, z + 0.95, zt, 'genset');
      { const [a, c] = by(out - d * 2.2, out); pen.box(q.x + 0.15, q.x + w - 0.15, a, c, zt, zt + 0.7, 'louvre'); } // outlet hood
      { const [a, c] = by(inn + d * 0.1, inn - d * 0.35); pen.box(q.x + 0.3, q.x + w - 0.3, a, c, z + 1.4, zt - 0.4, 'louvre'); } // inlet
      { const [a, c] = by(inn + d * 5, inn + d * 7.4); pen.box(q.x - 0.06, q.x + w + 0.06, a, c, z + 1.1, z + 3.3, 'door'); }
      if (q.top) {
        pen.tube('y', ...by(inn + d * 1.6, inn + d * 7.4), q.x + w / 2, 1.1, zt + 0.75, 'silencer');
        pen.cyl(q.x + w / 2, inn + d * 1.2, 0.6, zt, g.flueHeightM, 'flue');
      }
      if (q.lv === 0 && i % 2 === 0) pen.cyl(q.x + w + (P.pitch - w) / 2, inn - d * 1.2, 0.22, 0, 1.1, 'bollard');
      if (P.trafo === 'yard' && q.lv === 0 && i % 2 === 0) {
        const [a, c] = by(out + d * 1.3, out + d * 3.3);
        pen.box(q.x + w - 0.6, q.x + w + 1.6, a, c, 0.1, 2.3, 'trafo');
        pen.box(q.x + w + 1.6, q.x + w + 2.3, a + 0.2, c - 0.2, 0.3, 2, 'steel');
      }
    });
  });
  // The flues of each group tied together by two beams, as a stack that tall needs (judgement).
  pen.with({ layer: 'standby', item: git, from: months.from }, () => {
    const tops = pos.filter((q) => q.top).sort((a, c) => a.side - c.side || a.row - c.row || a.x - c.x),
      z0 = P.genH + (g.levels - 1) * P.gantryH;
    let a = 0;
    tops.forEach((q, i) => {
      const nx = tops[i + 1]; if (nx && nx.side === q.side && nx.row === q.row && nx.x - q.x < P.pitch * 1.6) return;
      const y = q.side * (N + ring + q.row * P.yardD + 2 + 1.2);
      if (i > a) {
        for (const f of [0.5, 0.88]) {
          pen.box(
            tops[a].x + setW / 2, q.x + setW / 2, y - 0.12, y + 0.12, z0 + (g.flueHeightM - z0) * f,
            z0 + (g.flueHeightM - z0) * f + 0.24, 'steel'
          );
        }
      }
      a = i + 1;
    });
  });
  const it2 = pen.thing({
    name: `${tag}: sprinkler tanks and tanker stand`, kind: 'fuel', from: months.from,
    lines: [`${f0(P.sprinkler)} m² for tanks and pump house, ${f0(P.tankerBay)} m² for the tanker stand`],
  });
  if (spot) pen.with({ layer: 'fuel', item: it2, from: months.from }, () => {
    const { x, y, d } = spot,
      put = (a, b, m, e, z, mat) => (turned ? pen.box(x + b, x + e, y + a, y + m, 0, z, mat) : pen.box(x + a, x + m, Math.min(y + d * b, y + d * e), Math.max(y + d * b, y + d * e), 0, z, mat));
    for (const a of [6, 16.5]) {
      const [cx, cy] = turned ? [x + 6, y + a] : [x + a, y + d * 6.5];
      pen.cyl(cx, cy, 9.5, 0, 8, 'fuelTank');
      pen.cyl(cx, cy, 8.4, 8, 8.35, 'silencer');
    }
    put(23, 3, 30, 9, 4, 'clad2'); put(24, 2.85, 27, 3, 3, 'door');
    if (P.tankerBay > 0 && !turned && (parked || P.yardD >= 20)) {
      const t0 = y + d * 13, a = Math.min(t0, t0 + d * 5.5);
      pen.flat(x + 2, x + 21, a, a + 5.5, 'paving', 0.16);
      tanker(pen, x + 3, a + 1.4);
    }
  });

  // The road round the building and the parking at the office end.
  const rd = b.block.road;
  pen.with({ layer: 'roads', from: null }, () => {
    if (rd.widthM > 0) {
      pen.ring(
        { x0: W - ring, x1: -W + ring, y0: S - ring, y1: N + ring },
        { x0: W - rd.clearM, x1: -W + rd.clearM, y0: S - rd.clearM, y1: N + rd.clearM }
      );
    }
    if (px1 - px0 > 12) {
      drawParking(
        pen, { x0: px0, x1: px1, y0: S, y1: N - keepM }, b.parking.spaces, no, months.from,
        { doorY: 0, apron: front.dock ? S + front.dock : null }
      );
    }
    if (parked) pen.flat(px0, px1, N - keepM, N, 'paving', 0.11);
  });
  if (b.heatRejection.onGround > 0) {
    const hr = b.heatRejection, perCol = Math.max(1, Math.floor((D - 2) / (P.hrL + P.hrEnd))),
      it = pen.thing({ name: `${tag}: coolers on the ground`, kind: 'cooling', from: months.from, lines: [`${plural(hr.onGround, 'unit')} of ${f1(P.hrMW)} MW`] });
    pen.with({ layer: 'roof', item: it, from: months.from }, () => {
      pen.flat(-W + ring, -W + ring + hr.groundDepthM, S, N, 'concrete', 0.13);
      for (let i = 0; i < hr.onGround; i++) {
        const x = -W + ring + 3 + Math.floor(i / perCol) * (P.hrW + P.hrSide), y = S + 1 + (i % perCol) * (P.hrL + P.hrEnd);
        pen.box(x, x + P.hrW, y, y + P.hrL, 0.4, P.hrH, 'cooler');
        for (let f = 0; f < 6; f++) {
          pen.cyl(x + P.hrW / 2, y + ((f + 0.5) * P.hrL) / 6, Math.min(2.1, P.hrW * 0.72), P.hrH, P.hrH + 0.25, 'fan');
        }
      }
    });
  }
  return {
    setsDrawn: pos.length, over: rowsDrawn > Math.max(g.north.rows, g.south.rows), tanks: !!spot,
    engines: plan ? drawEngines(pen, tag, b, plan, no - 1) : [],
  };
}

// ---- Plant compounds: each gives its size (w along x, h along y) and draws itself in its own frame -------------------

function trafo(pen, x, y, w = 2.6, d = 2.6, h = 2.6) {
  pen.box(x, x + w, y, y + d, 0.1, h, 'trafo');
  pen.box(x + w, x + w + 0.5, y + 0.3, y + d - 0.3, 0.4, h - 0.3, 'steel');
  pen.box(x + 0.3, x + w * 0.45, y + 0.3, y + d - 0.3, h, h + 0.5, 'trafo');
}
// Four walls round a rectangle (a bund).
function walls(pen, x0, x1, y0, y1, t, h, m = 'bund') {
  pen.box(x0, x1, y0, y0 + t, 0, h, m);
  pen.box(x0, x1, y1 - t, y1, 0, h, m);
  pen.box(x0, x0 + t, y0, y1, 0, h, m);
  pen.box(x1 - t, x1, y0, y1, 0, h, m);
}
// A grid transformer of w × d m, centred: tank, radiators either side, oil vessel, three bushings each side.
function gridTrafo(pen, cx, cy, w, d, h, ends = false) { // ends: radiators at the two ends, not at the sides, where the next one is close
  pen.box(cx - w / 2, cx + w / 2, cy - d / 2, cy + d / 2, 0.5, h, 'trafo');
  pen.tube('x', cx - w * 0.4, cx + w * 0.4, cy - d * 0.2, 1.1, h + 1.3, 'steel');
  pen.box(cx - 0.2, cx + 0.2, cy - d * 0.2 - 0.2, cy - d * 0.2 + 0.2, h, h + 0.9, 'steel');
  if (ends) {
    for (const q of [-1, 1]) {
      const a = cy + q * (d / 2 + 0.5), c = cy + q * (d / 2 + 2);
      pen.box(cx - w * 0.45, cx + w * 0.45, Math.min(a, c), Math.max(a, c), 0.8, h - 0.4, 'screen');
      for (const e of [-0.22, 0.22]) pen.cyl(cx + e * w, (a + c) / 2, 1.2, h - 0.4, h - 0.15, 'fan');
    }
  } else {
    for (const q of [-1, 1]) {
      const a = cx + q * (w / 2 + 0.5), c = cx + q * (w / 2 + 2);
      pen.box(Math.min(a, c), Math.max(a, c), cy - d * 0.45, cy + d * 0.45, 0.8, h - 0.4, 'screen');
      for (const e of [-0.22, 0.22]) pen.cyl((a + c) / 2, cy + e * d, 1.2, h - 0.4, h - 0.15, 'fan');
    }
  }
  for (let k = -1; k <= 1; k++) { pen.cyl(cx + k * w * 0.3, cy + d * 0.34, 0.5, h, h + 2.4, 'insulator'); pen.cyl(cx + k * w * 0.14, cy - d * 0.42, 0.3, h, h + 1, 'insulator'); }
}
// A plain service building: base, walls, roof edge, doors on the low side and cooling units on the roof.
function kiosk(pen, x0, x1, y0, y1, h, m = 'clad2', side = -1) {
  pen.box(x0, x1, y0, y1, 0, h, m);
  pen.box(x0 - 0.15, x1 + 0.15, y0 - 0.15, y1 + 0.15, h, h + 0.35, 'cladAnth');
  const long = x1 - x0 >= y1 - y0, L = long ? x1 - x0 : y1 - y0, n = Math.max(1, Math.floor(L / 9)), dh = Math.min(3, h - 0.6);
  for (let i = 0; i < n; i++) {
    const c = ((i + 0.5) * L) / n;
    if (long) {
      const y = side < 0 ? y0 : y1;
      pen.box(x0 + c - 1.1, x0 + c + 1.1, y - 0.12, y + 0.12, 0.1, dh, 'door');
      pen.box(x0 + c + 1.6, x0 + c + 3.4, y - 0.1, y + 0.1, dh * 0.5, dh, 'louvre');
    } else {
      const x = side < 0 ? x0 : x1;
      pen.box(x - 0.12, x + 0.12, y0 + c - 1.1, y0 + c + 1.1, 0.1, dh, 'door');
      pen.box(x - 0.1, x + 0.1, y0 + c + 1.6, y0 + c + 3.4, dh * 0.5, dh, 'louvre');
    }
  }
  if (L > 14) {
    for (let i = 0; i < 2; i++) {
      const c = L * (0.3 + 0.4 * i), a = long ? x0 + c : (x0 + x1) / 2, q = long ? (y0 + y1) / 2 : y0 + c;
      pen.box(a - 1.2, a + 1.2, q - 0.8, q + 0.8, h + 0.35, h + 1.6, 'screen');
    }
  }
}
// A pipe rack along y at x: gas (yellow) and two insulated water pipes, 5.4 m clear for a lorry, a frame every 12 m or so.
function pipeRack(pen, x, y0, y1) {
  pen.tube('y', y0, y1, x - 0.3, 0.4, 5.75, 'gasPipe'); for (const e of [0.12, 0.45]) pen.tube('y', y0, y1, x + e, 0.28, 5.7, 'pipe');
  const n = Math.max(1, Math.round((y1 - y0) / 12));
  for (let i = 0; i <= n; i++) {
    const y = y0 + 0.2 + ((y1 - y0 - 0.4) * i) / n;
    pen.box(x - 0.1, x + 0.1, y - 0.12, y + 0.12, 0, 5.4, 'steel');
    pen.box(x - 0.55, x + 0.65, y - 0.12, y + 0.12, 5.4, 5.55, 'steel');
  }
}

// Containerised engines either side of an aisle (Microsoft, Grange Castle; Hindlow for the rented units).
// One engine in its container, along the local x axis: ox its outer end (the stack's), d the way inwards (1 or -1), y its
// near side. Gas engines: Microsoft, Grange Castle; rented ones: Hindlow.
const ENGINE = Object.freeze({ L: 20.6, W: 4.5, pitch: 7.1, eh: 6.9, ehL: 19.4, aux: 21, tail: 8, aisle: 10.4 });
const RENTED = Object.freeze({ L: 15.3, W: 3.4, pitch: 6, eh: 3.4, ehL: 12, aux: 12, tail: 4, aisle: 10 });
function engineUnit(pen, ox, y, d, odd, { rented, stackM, heightM }) {
  const u = rented ? RENTED : ENGINE, bodyH = rented ? 3.0 : Math.min(4.6, heightM - 1.8), cool = rented ? 3.5 : 7;
  const at = (a, c) => [Math.min(ox + d * a, ox + d * c), Math.max(ox + d * a, ox + d * c)]; // from the outer end inwards
  {
    const [a, c] = at(rented ? cool : 0, u.L - cool);
    pen.box(a, c, y, y + u.W, 0.3, bodyH, rented ? 'rented' : odd ? 'engine' : 'engine2');
    pen.box(a - 0.1, c + 0.1, y - 0.12, y + u.W + 0.12, 0.05, 0.5, 'tank');
  }
  for (const [s0, s1] of rented ? [[0, cool], [u.L - cool, u.L]] : [[u.L - cool, u.L]]) {
    const [a, c] = at(s0 + 0.15, s1 - 0.15); pen.box(a, c, y + 0.1, y + u.W - 0.1, rented ? 0.4 : 1.6, rented ? 2.9 : 3.6, 'cooler');
    const nf = rented ? 2 : 3;
    for (let f = 0; f < nf; f++) for (let k = 0; k < (rented ? 1 : 2); k++) {
      pen.cyl(
        a + ((f + 0.5) * (c - a)) / nf, rented ? y + u.W / 2 : y + u.W * (k ? 0.74 : 0.26), rented ? 1.5 : 1.8,
        rented ? 2.9 : 3.6, rented ? 3.1 : 3.85, 'fan'
      );
    }
  }
  if (rented) {
    const sy = odd ? y - 0.75 : y + u.W + 0.75, [a, c] = at(6.2, 11);
    pen.tube('x', a, c, sy, 1.2, 1.2, 'silencer');
    pen.cyl(d > 0 ? c - 0.5 : a + 0.5, sy, 0.6, 1.2, stackM, 'flue');
  } else {
    // the air intake, with its louvres
    const [a, c] = at(2.2, 8.4);
    pen.tube('x', a, c, y + u.W / 2, 1.7, bodyH + 1.1, 'silencer');
    const [p, q] = at(9, 12.2);
    pen.box(p, q, y + 0.5, y + u.W - 0.5, bodyH, heightM - 0.6, 'screen');
    { const [e, g] = at(9.3, 11.9); pen.box(e, g, y + 0.4, y + u.W - 0.4, bodyH + 0.4, heightM - 0.9, 'louvre'); }
    { const [e, g] = at(3.4, 5.8); pen.box(e, g, y - 0.06, y + u.W + 0.06, 0.6, 3.2, 'door'); }
    { const [e, g] = at(7.8, 21.2); pen.tube('x', e, g, y + u.W * 0.5, 0.28, 5, 'gasPipe'); } // gas, from the rack over the cooler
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
    for (let i = 0; i < nE; i++) {
      const y = u.aux + i * (u.ehL + 2.3);
      if (y + u.ehL <= h - 0.5 || i === 0) pen.box(1.2, 1.2 + u.eh, y, Math.min(y + u.ehL, h - 1), 0.6, rented ? 3.4 : 4.4, 'clad2');
    }
    if (!rented) {
      kiosk(pen, xA + 6, xA + 13.6, 2, 13, 4.2);
      kiosk(pen, xB + 8, xB + 20, 3, 10.6, 4.2, 'hall', 1);
      for (let i = 0; i < 4; i++) pen.cyl(3.4 + (i % 2) * 3.2, 4 + Math.floor(i / 2) * 3.2, 2.6, 0, 4, 'fuelTank');
      pipeRack(pen, xA + u.L + 0.7, u.aux - 1, h - 4);
      pipeRack(pen, xB - 0.8, u.aux - 1, h - 4);
    } else {
      pen.box(xB + 1, xB + 13, 2, 5, 0.3, 3, 'clad2');
    }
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
      for (const i of quota.map((_, k) => k).sort((x, y) => on(y, c.from) - on(x, c.from)
        || (on(x, c.from) ? started(y) - started(x) : started(x) - started(y)) || x - y)) {
        const k = Math.min(left, quota[i] - out[i].length);
        for (let j = 0; j < k; j++) out[i].push(c);
        left -= k;
      }
    }
    return out;
  };
  const share = evenly(units(own), n);
  if (Math.ceil(Math.max(...share) / bays) > most(ENGINE)) return { why: `${f0(Math.max(...share))} engines at each building are more than fit opposite its halls` };
  const by = fill(own, share), first = own.reduce((m, c) => Math.min(m, c.from), Infinity);
  let hired = null;
  if (rent.length && rent.every((c) => c.to != null && c.to <= first)) {
    const from = rent.reduce((m, c) => Math.min(m, c.from), Infinity),
      running = Array.from({ length: n }, (_, i) => i).filter((i) => on(i, from)),
      at = running.length ? running : Array.from({ length: n }, (_, i) => i), q = evenly(units(rent), at.length);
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
  const itemOf = (c) => {
    const k = `${c.key}|${c.from}|${c.to}`;
    if (!items.has(k)) {
      const n = [...own, ...hired].filter((q) => q.key === c.key && q.from === c.from && q.to === c.to).length;
      items.set(
        k,
        pen.thing({
          name: `${tag}: ${c.shape.rented ? 'rented engines' : 'engines'} beside the halls`, kind: 'plant', from: c.from,
          to: c.to,
          lines: [
            c.title, `${plural(n, 'unit')} of ${f1(c.unitMW)} MW: ${f0(n * c.unitMW)} MW`,
            'Each group is centred on the halls it serves',
            `Month ${c.from}${c.to != null ? ` to month ${c.to}, then removed` : ' onwards'}`,
          ],
          arr: c.shape.arr,
        })
      );
    }
    return items.get(k);
  };
  for (const side of plan.sides) {
    const y0 = side * (D / 2 + b.block.road.ringM + plan.yardM[side]), host = pen.fr, fr = { swap: !host.swap, pt: ([a, x]) => host.pt([x, y0 + side * a]) }, tally = new Map();
    const group = (cs, u) => evenly(cs.length, per * plan.sides.length).reduce((done, here, q) => {
      if (plan.sides[q % plan.sides.length] === side && here) {
        const mid = W + s + (Math.floor(q / plan.sides.length) + 0.5) * hall;
        for (let j = 0; j < here; j++) {
          const c = cs[done + j], x = mid + (j - (here - 1) / 2) * u.pitch - u.W / 2, ox = 1.5 + u.L;
          pen.with({ fr, layer: 'plant', item: itemOf(c), from: c.from, to: c.to }, () => {
            engineUnit(pen, ox, x, -1, j % 2, c.shape);
            if (j % 2 === 0) trafo(pen, ox + 1.2, j + 1 < here ? x + (u.pitch + u.W) / 2 - 1.3 : x + u.W / 2 - 1.3);
          });
          const k = `${c.key}|${c.to}`,
            e = tally.get(k) || { key: c.key, units: 0, unitMW: c.unitMW, from: c.from, to: c.to, arr: c.shape.arr };
          e.units++;
          e.from = Math.min(e.from, c.from);
          tally.set(k, e);
        }
      }
      return done + here;
    }, 0);
    if (own.length) {
      pen.with({ fr, layer: 'plant', to: first }, () => pen.flat(0.4, STRIP_M - 0.4, W, -W, 'pad', 0.11));
      pen.with({ fr, layer: 'plant', from: first }, () => {
        pen.flat(0.4, STRIP_M - 0.4, W, -W, 'gravel', 0.12);
        pipeRack(pen, 0.75, W + s, -W - 2);
        if (s >= 24) {
          kiosk(pen, 3, 3 + ENGINE.eh, W + 3, W + 3 + ENGINE.ehL, 4.4, 'clad2', 1);
          kiosk(pen, 13, 20.6, W + 3, W + 15, 4.2, 'hall', 1);
          walls(pen, 13, 20.2, W + 16, W + 23, 0.25, 1);
          for (let j = 0; j < 4; j++) pen.cyl(15 + (j % 2) * 3.2, W + 18 + Math.floor(j / 2) * 3.2, 2.6, 0, 4, 'fuelTank');
        } else if (s >= 9) kiosk(pen, 2, 2 + ENGINE.ehL, W + 1, W + 1 + ENGINE.eh, 4.4, 'clad2', 1);
      });
    }
    group(own, ENGINE); group(hired, RENTED);
    const p = host.pt([W, y0]), q = host.pt([-W, y0 + side * STRIP_M]), rect = { x0: Math.min(p[0], q[0]), y0: Math.min(p[1], q[1]), x1: Math.max(p[0], q[0]), y1: Math.max(p[1], q[1]) };
    for (const e of tally.values()) out.push({ ...e, mw: e.units * e.unitMW, rect, side });
  }
  if (own.length) {
    pen.with(
      { layer: 'plant', from: first },
      () => pen.label(
        plural(own.length, 'engine'), W + s + hall * Math.ceil(per / 4),
        D / 2 + b.block.road.ringM + plan.yardM[1] + STRIP_M / 2, 18, 'plant'
      )
    );
  }
  return out;
}

export function engineHall(units, { stackM = 25 } = {}) {
  const pitch = 7, hallW = 24.5, ann = 4.3, L = units * pitch + 2 * ann, ex = 16.2, rad = 13.8, w = L + 10, h = 5 + rad + 4 + hallW + ex + 5;
  const draw = (pen) => {
    pen.flat(0, w, 0, h, 'gravel', 0.12); pen.ring({ x0: 0, x1: w, y0: 0, y1: h }, { x0: 5, x1: w - 5, y0: 5, y1: h - 5 }, 'asphalt', 0.14);
    const y0 = 5 + rad + 4, y1 = y0 + hallW, x0 = 5;
    pen.box(x0, x0 + ann, y0, y1, 0, 8, 'clad2'); pen.box(x0 + L - ann, x0 + L, y0, y1, 0, 8, 'clad2');
    pen.box(x0 + ann, x0 + L - ann, y0, y1, 0, 9.6, 'hall'); pen.box(x0 + ann, x0 + L - ann, y0 + 5, y1 - 5, 9.6, 11.15, 'hall'); pen.box(x0 - 0.1, x0 + L + 0.1, y0 - 0.1, y1 + 0.1, 0, 1, 'plinth');
    for (const x of [x0, x0 + L]) pen.box(x - 0.15, x + 0.15, y0 + 9.5, y0 + 15, 0.1, 5.2, 'door');
    for (let i = 0; i < units; i++) {
      const x = x0 + ann + (i + 0.5) * pitch;
      pen.box(x - 2.2, x + 2.2, y0 - 0.12, y1 + 0.12, 5.4, 8.4, 'louvre'); pen.box(x + pitch / 2 - 0.2, x + pitch / 2 + 0.2, y0 - 0.2, y1 + 0.2, 1, 9.6, 'cladAnth');
      pen.box(x - 2.6, x + 2.6, y0 + 6, y0 + 10, 11.15, 13, 'louvre'); pen.tube('y', y1 + 0.5, y1 + 11.5, x, 2.4, 4, 'silencer'); pen.box(x - 1.6, x + 1.6, y1 + 2, y1 + 6, 0, 2.4, 'steel');
      const gx = x0 + ann + (Math.floor(i / 4) * 4 + Math.min(4, units - Math.floor(i / 4) * 4) / 2) * pitch;
      pen.cyl(gx + (i % 2 ? 0.95 : -0.95), y1 + 13 + (i % 4 > 1 ? 0.95 : -0.95), 1.5, 0, stackM, 'flue');
      for (let r = 0; r < 2; r++) {
        pen.box(x - 3.2, x + 3.2, 5 + r * 7, 5 + r * 7 + 6.4, 2.4, 3.6, 'cooler');
        for (let f = 0; f < 2; f++) pen.cyl(x - 1.6 + f * 3.2, 8.2 + r * 7, 2.6, 3.6, 3.9, 'fan');
      }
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
      pen.box(x, x + 4.2, 9, 19, 0.5, 4.8, 'turbine');
      pen.box(x, x + 4.2, 19, 33, 0.5, 5.2, 'turbine');
      pen.box(x - 2.2, x + 6.4, 21, 29, 5.6, 12, 'louvre');
      pen.box(x + 0.4, x + 3.8, 33, 38, 0.5, 6, 'steel');
      if (combined) { pen.box(x - 2, x + 6.2, 38, 56, 0.5, 20, 'hall'); pen.cyl(x + 2.1, 59, 3.3, 0, stackM, 'flue'); } else pen.cyl(x + 2.1, 41, 3.3, 0, stackM, 'flue');
      trafo(pen, x + 9, 9, 7, 5, 5);
      kiosk(pen, x + 9, x + 15, 24, 27, 3);
      pen.box(x + 1, x + 3.2, 24, 26.5, 5.2, 5.6, 'steel');
      pen.tube('y', 7, 34, x - 3.4, 0.4, 0.8, 'gasPipe');
      pen.box(x - 2.3, x + 6.5, 22, 28, 7, 11, 'screen');
      pen.box(x + 9, x + 14, 30, 38, 0.3, 3.4, 'cooler');
      for (let f = 0; f < 2; f++) pen.cyl(x + 11.5, 32 + f * 4, 3, 3.4, 3.7, 'fan');
    }
  };
  return { w, h, draw, topM: stackM, arr: 'turbineYard' };
}

// Fuel cells: compounds of eight double rows with the electrical pads between (Colchester).
export function fuelCellYard(units, unitMW) {
  const perC = Math.max(1, Math.round(4.99 / unitMW)), nC = Math.ceil(units / perC), cols = Math.min(3, nC),
    rows = Math.ceil(nC / cols), cw = 31.8, ch = 35.7, w = cols * (cw + 5) + 3, h = rows * (ch + 5) + 3;
  const draw = (pen) => {
    pen.flat(0, w, 0, h, 'asphalt', 0.12); let left = units;
    for (let c = 0; c < nC; c++) {
      const x = 4 + (c % cols) * (cw + 5), y = 4 + Math.floor(c / cols) * (ch + 5), here = Math.min(perC, left); left -= here;
      pen.flat(x, x + cw, y, y + ch, 'concrete', 0.15); pen.fence(x, x + cw, y, y + ch, 2.4);
      const bars = Math.ceil((8 * here) / perC);
      for (let r = 0; r < bars; r++) {
        const bx = x + 1.5 + (r % 2) * 17.6, by = y + 2 + Math.floor(r / 2) * 8.4;
        for (let m = 0; m < 4; m++) {
          pen.box(bx + m * 2.75, bx + m * 2.75 + 2.6, by, by + 1.3, 0.3, 2.3, 'fuelCell');
          pen.box(bx + m * 2.75, bx + m * 2.75 + 2.6, by + 1.5, by + 2.8, 0.3, 2.3, 'fuelCell');
        }
      }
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
      pen.box(x, x + 6.06, y, y + 2.5, 0.3, 3.2, 'battery');
      pen.box(x + 0.25, x + 1.5, y - 0.08, y + 2.58, 0.7, 2.8, 'louvre');
      pen.box(x + 3.7, x + 3.8, y - 0.06, y + 2.56, 0.5, 3, 'screen');
      pen.box(x - 0.2, x + 6.26, y - 0.2, y + 2.7, 0.1, 0.3, 'kerb');
      // the skid: inverter, then transformer
      if (r % 2 === 0) {
        pen.box(x, x + 6.06, y + 5.3, y + 7.9, 0.1, 0.35, 'kerb');
        pen.box(x + 0.1, x + 3.2, y + 5.5, y + 7.7, 0.35, 2.6, 'clad2');
        pen.box(x + 3.7, x + 5.9, y + 5.6, y + 7.6, 0.35, 2.3, 'trafo');
      }
    }
    pen.cyl(w - 5, h - 4.5, 5, 0, 5, 'fuelTank');
  };
  return { w, h, draw, topM: 5, arr: 'bessYard' };
}

// Liquid fuel: upright tanks, three to a bund, the pump house and two tanker stands.
export function tankFarm(m3) {
  const big = m3 > 6000, vol = big ? 2060 : m3 > 900 ? 966 : 250, d = big ? 13.5 : vol > 500 ? 10.5 : 6.2, th = big ? 14.4 : vol > 500 ? 11.2 : 8.3, n = Math.max(1, Math.ceil(m3 / vol - 1e-9));
  const cc = 1.45 * d, per = 3, bunds = Math.ceil(n / per), bw = Math.min(n, per) * cc + 4, bd = cc + 6,
    cols = Math.min(2, bunds), rows = Math.ceil(bunds / cols), w = cols * (bw + 6) + 4, h = rows * (bd + 6) + 26;
  const free = bw * bd - (Math.min(n, per) - 1) * (Math.PI / 4) * d * d, wall = Math.max(1, Math.ceil(((1.1 * vol) / free) * 10) / 10);
  const draw = (pen) => {
    pen.flat(0, w, 0, h, 'gravel', 0.12); pen.fence(0, w, 0, h, 2.4, [w / 2 - 4, w / 2 + 4]); pen.flat(0, w, 1, 21, 'asphalt', 0.14);
    for (let b = 0; b < bunds; b++) {
      const x = 5 + (b % cols) * (bw + 6), y = 24 + Math.floor(b / cols) * (bd + 6);
      pen.flat(x, x + bw, y, y + bd, 'concrete', 0.15); walls(pen, x, x + bw, y, y + bd, 0.4, wall);
      // In the bund: the fill and draw-off pipes along the front, a low wall between the tanks, a sump; outside it, the pump skid.
      const here = Math.min(per, n - b * per);
      for (const [e, z] of [[1.2, 0.6], [1.8, 0.6], [2.4, 0.9]]) pen.tube('x', x + 1, x + bw - 1, y + e, 0.3, z, e > 2 ? 'steel' : 'pipe');
      pen.box(x + bw - 2.4, x + bw - 0.9, y + bd - 2.4, y + bd - 0.9, 0.1, 0.3, 'tank');
      for (let i = 1; i < here; i++) pen.box(x + 2 + cc * i - 0.15, x + 2 + cc * i + 0.15, y + 3, y + bd - 0.4, 0, Math.min(0.5, wall), 'bund');
      pen.flat(x + bw / 2 - 5, x + bw / 2 + 5, y - 2.8, y - 0.3, 'kerb', 0.2);
      for (const e of [-3, 0, 3]) {
        pen.box(x + bw / 2 + e - 0.9, x + bw / 2 + e + 0.3, y - 2, y - 1.2, 0.2, 1.1, 'gate');
        pen.tube('y', y - 1.6, y + 1.5, x + bw / 2 + e + 0.7, 0.25, wall + 0.25, 'pipe');
      }
      for (const e of [1.5, bw - 1.5]) { pen.cyl(x + e, y - 1.6, 0.3, 0, 1.1, 'flag'); pen.cyl(x + e + 1, y - 2.4, 0.18, 0, 8, 'steel'); } // hydrants and lights
      if (here > 1) pen.box(x + 2 + cc * 0.5, x + 2 + cc * (here - 0.5), y + bd / 2 - 0.5, y + bd / 2 + 0.5, th + 0.62, th + 0.75, 'walk'); // the walkway from roof to roof
      for (let i = 0; i < per && b * per + i < n; i++) {
        const cx = x + 2 + cc * (i + 0.5), cy = y + bd / 2;
        pen.cyl(cx, cy, d, 0.2, th, 'fuelTank');
        pen.cyl(cx, cy, d + 0.3, th - 1.2, th - 0.95, 'steel');
        pen.cyl(cx, cy, d * 0.86, th, th + 0.3, 'fuelTank');
        pen.cyl(cx, cy, d * 0.4, th + 0.3, th + 0.6, 'silencer');
        pen.cyl(cx, cy, d + 0.12, 0.2, 0.9, 'steel');
        pen.cyl(cx, cy, d - 0.3, th + 0.3, th + 1.3, 'mesh');
        // the stair round the shell
        const sn = Math.round(th * 1.3);
        for (let k = 0; k < sn; k++) {
          const g = -2.4 + (k * 2.6) / (sn - 1), px = cx + (d / 2 + 0.45) * Math.cos(g), py = cy + (d / 2 + 0.45) * Math.sin(g);
          pen.box(px - 0.5, px + 0.5, py - 0.5, py + 0.5, 0.2 + ((k + 0.6) * th) / sn, 0.4 + ((k + 0.6) * th) / sn, 'steel');
        }
        pen.cyl(cx + d * 0.25, cy + d * 0.2, 0.5, th + 0.3, th + 1.5, 'pipe');
      } // the vent
    }
    kiosk(pen, w - 14, w - 3.3, 3, 13.7, 4.5, 'clad2', 1);
    // a canopy over the stands, and the filling points
    if (w > 45) {
      pen.box(7, 20, 3, 18, 5.2, 5.7, 'clad');
      for (const a of [8, 19]) for (const c of [3.6, 11, 17.4]) pen.cyl(a, c, 0.35, 0, 5.2, 'steel');
      for (const c of [10.4, 18.4]) pen.box(12, 15, c, c + 0.8, 0.1, 2, 'screen');
    }
    for (let i = 0; i < 2; i++) {
      pen.flat(4, 23, 4 + i * 8, 9.6 + i * 8, 'concrete', 0.17);
      for (const e of [4, 9.4]) pen.flat(4, 23, e + i * 8, e + 0.2 + i * 8, 'bollard', 0.19);
      for (const a of [3.4, 23.6]) pen.cyl(a, 9.8 + i * 8, 0.25, 0, 1.1, 'bollard');
      if (w > 45) tanker(pen, 5, 5.3 + i * 8);
    }
  };
  return { w, h, draw, topM: th, arr: 'tankFarm', tanks: n, tankM3: vol, bunds, wallM: wall };
}

// Where the gas arrives: filters, meters and pressure reduction in a fenced compound.
export function gasCompound() {
  const w = 38, h = 28;
  const draw = (pen) => {
    pen.flat(0, w, 0, h, 'gravel', 0.12); pen.fence(0, w, 0, h, 2.4, [2, 8]); pen.flat(2, 8, 0, h - 2, 'asphalt', 0.14);
    for (const [a, c] of [[11, 18], [20, 27], [29, 35]]) kiosk(pen, a, c, 20, 25, 3.2);
    pen.cyl(28, 23, 0.4, 0, 5, 'flue');
    pen.cyl(36, 16, 0.3, 0, 5, 'gasPipe');
    pen.flat(10, 36.5, 3, 15, 'concrete', 0.15);
    for (let i = 0; i < 3; i++) {
      pen.tube('x', 11, 35, 5 + i * 4, 0.7, 1.4, 'gasPipe');
      pen.tube('x', 14, 18, 5 + i * 4, 1.5, 1.6, 'steel');
      pen.cyl(22 + i * 2, 5 + i * 4, 0.9, 0.2, 2.6, 'gasPipe');
      for (let k = 0; k < 4; k++) pen.box(12 + k * 7, 12.4 + k * 7, 4.8 + i * 4, 5.2 + i * 4, 0.1, 1.1, 'steel');
    }
    pen.tube('y', 5, 13, 11, 0.7, 1.4, 'gasPipe'); pen.tube('y', 5, 13, 35, 0.7, 1.4, 'gasPipe');
  };
  return { w, h, draw, topM: 3.2, arr: 'gasCompound' };
}

// The front of a campus substation: the trench for the medium-voltage cables to the halls, with its draw pits, and the ground kept clear for one more
// transformer bay, fenced and marked out but empty, so it is never taken for plant the option has.
function later(pen, x0, x1, y0, y1, hb, my) {
  const cx = x1 - 3.5; pen.box(cx - 0.9, cx + 0.9, y0 - 8.4, my - 0.2, 0, 0.18, 'kerb'); for (let y = y0 + 2; y < my - 3; y += 18) pen.box(cx - 1.5, cx + 1.5, y, y + 3, 0, 0.4, 'bund');
  const a = x0 + 2, c = cx - 4, b = Math.max(y0 + 2, y1 - 26), d = y1 - 2; if (c - a < 12 || d - b < 14) return;
  const item = pen.thing({ name: 'Ground kept for a later transformer bay', kind: 'grid', lines: ['Empty: not part of the option or the building design', 'Judgement'] });
  pen.with({ item }, () => {
  for (let x = a, n = Math.ceil((c - a) / 4), i = 0; i <= n; i++, x = a + ((c - a) * i) / n) for (const y of [b, d]) pen.box(x - 0.06, x + 0.06, y - 0.06, y + 0.06, 0, 1.2, 'steel');
  for (const [p, q, e, f] of [
    [a, c, b - 0.03, b + 0.03], [a, c, d - 0.03, d + 0.03], [a - 0.03, a + 0.03, b, d], [c - 0.03, c + 0.03, b, d],
  ]) for (const z of [0.55, 1.1]) {
    pen.box(p, q, e, f, z, z + 0.08, 'bollard');
  }
  const n = c - a >= 2 * (2 * hb + 5) ? 2 : 1, ym = (b + d) / 2;
  for (let i = 0; i < n; i++) {
    const x = a + ((c - a) * (i + 0.5)) / n;
    for (const [p, q, e, f] of [[-hb, hb, -6, -5.8], [-hb, hb, 5.8, 6], [-hb, -hb + 0.2, -6, 6], [hb - 0.2, hb, -6, 6]]) {
      pen.flat(x + p, x + q, ym + e, ym + f, 'line', 0.16);
    }
  }
  });
}

// A substation compound of w × h metres: open-air (AIS) or indoor switchgear (GIS).
// Transformers stand with open gaps between them, not fire walls (the owner, 2026-12-19, OPEN-QUESTIONS 322 (c)): IEC
// 61936-1 asks for 10 m between oil transformers of 20,000 to 45,000 L and 15 m above; the oil volume is a judgement
// (110 to 150 kV grid transformers in the first band, 220 to 400 kV in the second).
const TRAFO_GAP_M = (ehv) => (ehv ? 15 : 10);
export function substation(w, h, { gis = false, transformers = 3, ehv = false } = {}) {
  const draw = (pen) => {
    pen.flat(0, w, 0, h, 'gravel', 0.12);
    pen.fence(0.5, w - 0.5, 0.5, h - 0.5, 2.8, [w * 0.12, w * 0.12 + 6]);
    for (const [a, c, d, e] of [
      [0.5, w * 0.12, 0.5, 0.6], [w * 0.12 + 6, w - 0.5, 0.5, 0.6], [0.5, w - 0.5, h - 0.6, h - 0.5], [0.5, 0.6, 0.5, h - 0.5],
      [w - 0.6, w - 0.5, 0.5, h - 0.5],
    ]) for (const z of [0.4, 2.7]) {
      pen.box(a, c, d, e, z, z + 0.12, 'screen');
    }
    // the gate, shut
    {
      const a = w * 0.12;
      for (const x of [a, a + 6]) pen.box(x - 0.2, x + 0.2, 0.35, 0.75, 0, 3, 'steel');
      for (const z of [0.3, 1.4, 2.5]) pen.box(a + 0.2, a + 5.8, 0.5, 0.6, z, z + 0.12, 'steel');
      for (let i = 1; i < 8; i++) pen.box(a + i * 0.75 - 0.04, a + i * 0.75 + 0.04, 0.5, 0.6, 0.3, 2.6, 'steel');
      pen.flat(a, a + 6, 0, 2.2, 'asphalt', 0.15);
    }
    for (let y = 20; y < h - 12; y += 28) for (const x of [1.4, w - 1.4]) { pen.cyl(x, y, 0.2, 0, 8, 'steel'); pen.box(x - 0.5, x + 0.5, y - 0.2, y + 0.2, 8, 8.2, 'steel'); } // lighting
    pen.ring({ x0: 2, x1: w - 2, y0: 2, y1: h - 2 }, { x0: 6.5, x1: w - 6.5, y0: 6.5, y1: h - 6.5 }, 'asphalt', 0.14);
    if (gis) {
      const bl = Math.min(ehv ? 113 : 55, w - 18), bd = ehv ? 28 : 19, bh = ehv ? 14.5 : 12, cx = w / 2, gap = TRAFO_GAP_M(ehv), unit = 9.2, rowP = Math.max(17, 6.6 + gap), gyB = h - 8 - bd - 23.5;
      // Transformers (9.2 m wide with their radiators) in as many rows as keep the gap; where the compound is too shallow, one row, closer.
      const fit = Math.max(1, Math.floor((w - 16 + gap) / (unit + gap))), deep = Math.ceil(transformers / fit),
        rows = gyB - (deep - 1) * rowP >= 34.5 ? deep : 1, per = Math.ceil(transformers / rows),
        step = Math.min(unit + gap, (w - 18) / per), x0 = cx - (per * step) / 2;
      // The switchgear hall: base, pale walls with dark joints, high louvres, a goods door, vents on the roof.
      const gx0 = cx - bl / 2, gy0 = h - 8 - bd;
      pen.box(gx0, gx0 + bl, gy0, h - 8, 0, bh, 'gis');
      pen.box(gx0 - 0.1, gx0 + bl + 0.1, gy0 - 0.1, h - 7.9, 0, 1.2, 'plinth');
      pen.box(gx0 - 0.15, gx0 + bl + 0.15, gy0 - 0.15, h - 7.85, bh - 0.6, bh + 0.5, 'cladAnth');
      pen.box(gx0 + 0.4, gx0 + bl - 0.4, gy0 + 0.4, h - 8.4, bh + 0.5, bh + 0.55, 'roofing');
      const nb = Math.max(3, Math.round(bl / 6));
      for (let i = 0; i < nb; i++) {
        const x = gx0 + ((i + 0.5) * bl) / nb;
        pen.box(x - 1.6, x + 1.6, gy0 - 0.12, h - 7.88, bh - 3.6, bh - 1.6, 'louvre');
        if (i) pen.box(gx0 + (i * bl) / nb - 0.15, gx0 + (i * bl) / nb + 0.15, gy0 - 0.12, h - 7.88, 1.2, bh - 0.6, 'cladMid');
        if (i % 2) pen.cyl(x, h - 8 - bd / 2, 1.4, bh + 0.55, bh + 1.5, 'screen');
      }
      pen.box(gx0 + bl - 0.1, gx0 + bl + 0.15, gy0 + 3, gy0 + 8, 0.1, 5.5, 'door');
      // The transformers stand 12 m from the switchgear hall and the medium-voltage building 8 m from them; what the compound
      // has beyond that takes the cables out and is marked out for a later transformer bay (judgement: the drawings give the
      // buildings, not the space between).
      const hb = Math.min(5.6, step / 2 - 0.6), ty = Math.max(24 + 2, gy0 - 12 - 11.5),
        my = Math.max(8, ty - (rows - 1) * rowP - 0.5 - 8 - 16), ml = Math.min(54, w - 18);
      if (my > 26) { pen.flat(6.5, w - 6.5, my - 9, my - 4, 'asphalt', 0.15); later(pen, 9, w - 9, 9, my - 11.5, hb, my); }
      kiosk(pen, cx - ml / 2, cx + ml / 2, my, my + 16, 6, 'clad2', 1); pen.box(cx - ml / 2 - 0.05, cx + ml / 2 + 0.05, my - 0.05, my + 16.05, 0, 0.7, 'plinth');
      for (let t = 0; t < transformers; t++) {
        const q = Math.floor(t / per), x = x0 + (t % per) * step + step / 2, y = ty - q * rowP, last = q === rows - 1;
        pen.flat(x - hb, x + hb, y - 0.5, y + 11.5, 'concrete', 0.16);
        walls(pen, x - hb, x + hb, y - 0.5, y + 11.5, 0.3, 0.8);
        gridTrafo(pen, x, y + 5.5, 5.2, 6.6, 4.6);
        // cable trenches, past the other row
        for (const [a, c, e] of [[my + 16.2, y - 0.5, last ? 0 : -hb - 0.9], [y + 11.5, gy0 - 0.2, q ? hb + 0.9 : 0]]) {
          if (c - a > 1) pen.box(x + e - 0.6, x + e + 0.6, a, c, 0, 0.18, 'kerb');
        }
        for (let k = -1; k <= 1; k++) pen.cyl(x + (q ? hb + 0.9 : 0) + k * 1.5, gy0 - 1.6, 0.35, 0, 3.6, 'insulator'); // cable ends
      }
      if (gy0 - ty > 20) pen.flat(6.5, w - 6.5, ty + 13, ty + 17, 'asphalt', 0.15);
      for (const [a, c] of [[7.5, 7.5], [w - 7.5, 7.5], [7.5, h - 7.5], [w - 7.5, h - 7.5]]) { pen.cyl(a, c, 0.3, 0, bh + 6, 'steel'); }
      pen.cyl(w - 9.5, ty + 5, 4, 0, 0.9, 'bund'); // oil separator
      return;
    }
    const cb = ehv ? [48, 24, 7] : [22, 10, 5], pitch = ehv ? 20 : 14,
      bays = Math.max(2, Math.min(14, Math.floor((w - 30) / pitch))), bx0 = (w - bays * pitch) / 2, yT = 9, ph = ehv ? 5 : 3.2,
      hz = ehv ? 8 : 5.6, gh0 = ehv ? 13 : 11;
    const y1 = yT + (ehv ? 30 : 22), dep = h - 10 - y1, at = (f) => y1 + dep * f, yA = at(0.36), yB = at(0.52), phase = [-1, 0, 1].map((p) => p * ph * 0.85), busY = (y, p) => y + phase[p] * 0.8;
    const step = Math.min(Math.max(29, 9 + TRAFO_GAP_M(ehv)), (w - cb[0] - 26) / transformers);
    for (let t = 0; t < transformers; t++) {
      const x = cb[0] + 18 + t * step;
      pen.flat(x, x + 18.5, yT, yT + 14.4, 'concrete', 0.16);
      walls(pen, x, x + 18.5, yT, yT + 14.4, 0.3, 0.8);
      gridTrafo(pen, x + 9.25, yT + 7.2, ehv ? 9 : 7, 6, ehv ? 6 : 5, true);
      for (let k = -1; k <= 1; k++) pen.tube('y', yT + 9.2, at(0.05), x + 9.25 + k * (ehv ? 2.7 : 2.1), 0.2, ehv ? 8.5 : 7.5, 'steel');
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
          // an isolator: two posts and its blade
          if (kind === 'b') {
            pen.box(px - 0.5, px + 0.5, y - 1.6, y + 1.6, 0, 1.6, 'steel');
            pen.cyl(px, y - 1, 0.6, 1.6, hz - 1, 'insulator');
            pen.cyl(px, y + 1, 0.6, 1.6, hz - 1, 'insulator');
          } else {
            pen.cyl(px, y, 0.45, 0, kind === 'c' ? 2.2 : 2.8, 'steel');
            pen.cyl(px, y, kind === 'c' ? 0.9 : 0.6, kind === 'c' ? 2.2 : 2.8, hz - 0.6, 'insulator');
            if (kind === 'i') {
              pen.cyl(px, y + 2.6, 0.45, 0, 2.8, 'steel');
              pen.cyl(px, y + 2.6, 0.6, 2.8, hz - 0.6, 'insulator');
              pen.tube('y', y, y + 2.6, px, 0.25, hz - 0.45, 'steel');
            }
          }
        }
        pen.tube('y', at(0.05), at(0.92), px, 0.22, hz + 1.6, 'steel');
      }
      // Line gantries at both ends: lattice legs drawn as pairs of posts, a beam of two chords, the lines coming down.
      const gh = gh0, half = pitch * 0.44;
      for (const gy of [at(0.92), at(0) - 1.5]) {
        for (const e of [-half, half]) {
          for (const c of [0, 1.1]) pen.box(x + e - 0.15, x + e + 0.15, gy + c, gy + c + 0.3, 0, gh, 'steel');
          for (const z of [gh * 0.33, gh * 0.66]) pen.box(x + e - 0.1, x + e + 0.1, gy, gy + 1.4, z, z + 0.2, 'steel');
        }
        for (const [c, z] of [[0, gh - 1.2], [1.1, gh - 1.2], [0, gh - 0.3], [1.1, gh - 0.3]]) pen.box(x - half, x + half, gy + c, gy + c + 0.3, z, z + 0.25, 'steel');
        for (let p = 0; p < 3; p++) { pen.cyl(x + phase[p], gy + 0.7, 0.4, gh - 2.8, gh - 1.2, 'insulator'); pen.cyl(x + phase[p], gy + 0.7, 0.16, hz + 1.5, gh - 2.8, 'steel'); }
      }
      if (b % 2 === 0) pen.box(x + half + 0.4, x + half + 3, at(0.275) + 4.6, at(0.275) + 8.6, 0, 2.8, 'clad2'); // relay kiosk
    }
    pen.flat(6.5, w - 6.5, at(0.275), at(0.275) + 4, 'asphalt', 0.15); pen.flat(6.5, w - 6.5, at(0.59), at(0.59) + 4, 'asphalt', 0.15);
    for (const f of [0.17, 0.44, 0.7]) pen.box(bx0 - 4, bx0 + bays * pitch, at(f) - 0.5, at(f) + 0.5, 0, 0.18, 'kerb'); // cable trenches
    // lightning masts
    pen.box(bx0 - 4.6, bx0 - 3.6, yT + cb[1], at(0.7), 0, 0.18, 'kerb');
    for (const [a, c] of [[7.6, 7.6], [w - 7.6, 7.6], [7.6, h - 7.6], [w - 7.6, h - 7.6]]) pen.cyl(a, c, 0.35, 0, gh0 + 9, 'steel');
    kiosk(pen, 9, 9 + cb[0], yT, yT + cb[1], cb[2], 'clad2', 1); pen.box(8.9, 9.1 + cb[0], yT - 0.1, yT + cb[1] + 0.1, 0, 0.8, 'plinth');
  };
  return { w, h, draw, topM: gis ? 14.5 : ehv ? 13 : 11, arr: gis ? 'substationGis' : 'substationAis' };
}

function plainBlock(w, h, heightM, mat = 'plain') {
  return { w: w + 4, h: h + 4, topM: heightM, arr: 'plain', draw: (pen) => {
    pen.flat(0, w + 4, 0, h + 4, 'gravel', 0.12);
    pen.fence(0, w + 4, 0, h + 4, 2.4);
    pen.box(2, w + 2, 2, h + 2, 0, heightM, mat);
  } };
}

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
  const bridge = sz.bridge ? plantCompounds(sz.bridge, 'bridge', [{ month: sz.bridge.availMonth ?? first, units: sz.bridge.units }], bridgeTo) : [];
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

// ---- Finding room -----------------------------------------------------------------------------------------------------

const PERIM_M = 12; // judgement: a 7 m road and a belt of trees outside it, with the 10 m setback
const MARGIN = 4; // half of the 8 m road round each compound

// score: { ref, k, extra }: k metres of score for each metre along and across from ref, plus extra(rect), never negative.
function roomFinder(site, taken, buildings) {
  const g = site.grid, { nx, ny, cell, u0, v0 } = g, w1 = nx + 1, free = new Uint8Array(nx * ny);
  for (let q = 0; q < free.length; q++) free[q] = g.env[q] ? 1 : 0;
  // The summed-area table of the free land; made again from the first row that changed.
  let S = new Int32Array(w1 * (ny + 1)), dirty = 0;
  const block = (r) => {
    const i0 = Math.max(0, Math.floor((r.x0 - u0) / cell + 1e-6)), i1 = Math.min(nx, Math.ceil((r.x1 - u0) / cell - 1e-6)),
      j0 = Math.max(0, Math.floor((r.y0 - v0) / cell + 1e-6)), j1 = Math.min(ny, Math.ceil((r.y1 - v0) / cell - 1e-6));
    for (let j = j0; j < j1; j++) free.fill(0, i0 + j * nx, Math.max(i0, i1) + j * nx);
    dirty = Math.min(dirty, j0);
  };
  taken.forEach(block);
  const sum = () => {
    if (dirty < ny) coarse = null;
    for (let j = dirty, q = dirty * nx; j < ny; j++) {
      let row = 0, k = (j + 1) * w1;
      for (let i = 0; i < nx; i++) { row += free[q++]; k++; S[k] = S[k - w1] + row; }
    }
    dirty = ny;
  };
  const count = (i0, j0, i1, j1) => {
    i0 = Math.max(0, i0);
    j0 = Math.max(0, j0);
    i1 = Math.min(nx, i1);
    j1 = Math.min(ny, j1);
    return i1 <= i0 || j1 <= j0 ? 0 : S[i1 + j1 * w1] - S[i0 + j1 * w1] - S[i1 + j0 * w1] + S[i0 + j0 * w1];
  };
  const gapTo = (r, b) => Math.hypot(Math.max(b.x0 - r.x1, 0, r.x0 - b.x1), Math.max(b.y0 - r.y1, 0, r.y0 - b.y1));
  // The places along one side, the lowest score first: k metres of score for each metre from where the distance is nought.
  const ranked = (n, step, from, k) => {
    const m = Math.ceil(n / step), at = new Int32Array(m), f = new Float64Array(m); let lo = 0, hi = m - 1;
    for (let q = 0; q < m; q++) {
      const a = Math.abs(from + lo * step * cell), b = Math.abs(from + hi * step * cell), far = a >= b, to = k < 0 ? q : m - 1 - q;
      at[to] = (far ? lo++ : hi--) * step;
      f[to] = k * (far ? a : b);
    }
    return { at, f };
  };
  // A quick no: whether a cw × ch place could exist, on blocks of four cells that are all free. Never wrong when it says no.
  let coarse = null; const cx = nx >> 2, cy = ny >> 2, c1 = cx + 1;
  const mayHold = (cw, ch) => {
    const a = Math.floor((cw - 3) / 4), b = Math.floor((ch - 3) / 4); if (a < 1 || b < 1) return true;
    if (!coarse) {
      coarse = new Int32Array(c1 * (cy + 1));
      for (let j = 0; j < cy; j++) {
        let row = 0;
        for (let i = 0; i < cx; i++) {
          const p = i * 4 + j * 4 * w1, q = p + 4 * w1;
          if (S[q + 4] - S[p + 4] - S[q] + S[p] === 16) row++;
          coarse[i + 1 + (j + 1) * c1] = coarse[i + 1 + j * c1] + row;
        }
      }
    }
    for (let j = 0; j + b <= cy; j++) for (let i = 0, p = j * c1, q = p + b * c1; i + a <= cx; i++) if (coarse[q + i + a] - coarse[p + i + a] - coarse[q + i] + coarse[p + i] === a * b) return true;
    return false;
  };
  // The best free place for a w × h compound: the lowest score; tidy corners (touching what is already there) win; of two
  // as good, the first from the south-west. Rows are taken from the most promising, and the rest left when none can win.
  const find = (w, h, { ref, k, extra = null }, { turns = [0, 1], clear = 0, hug = 60, step = 1 } = {}) => {
    sum(); let best = null, top = Infinity;
    for (const turn of turns) {
      const wr = turn ? h : w, hr = turn ? w : h, W = wr + 2 * MARGIN, H = hr + 2 * MARGIN, cw = Math.ceil(W / cell - 1e-6), ch = Math.ceil(H / cell - 1e-6), all = cw * ch, around = 2 * (cw + ch);
      if (cw > nx || ch > ny) continue;
      if (!mayHold(cw, ch)) continue;
      const X = ranked(nx - cw + 1, step, u0 + MARGIN + wr / 2 - ref[0], k), Y = ranked(ny - ch + 1, step, v0 + MARGIN + hr / 2 - ref[1], k);
      for (let y = 0; y < Y.at.length; y++) {
        const j = Y.at[y], fy = Y.f[y], a = j * w1, b = a + ch * w1;
        if (fy + X.f[0] - hug > top + 1e-9) break;
        for (let x = 0; x < X.at.length; x++) {
          const i = X.at[x], at0 = X.f[x] + fy; if (at0 - hug > top + 1e-9) break;
          if (S[b + i + cw] - S[a + i + cw] - S[b + i] + S[a + i] !== all) continue;
          const x0 = u0 + i * cell + MARGIN, y0 = v0 + j * cell + MARGIN, r = extra || clear > 0 ? { x0, y0, x1: x0 + wr, y1: y0 + hr } : null;
          const at = extra ? at0 + extra(r) : at0; if (at - hug > top + 1e-9) continue; // cannot be better
          const s = at - (hug * (around - (count(i - 1, j, i, j + ch) + count(i + cw, j, i + cw + 1, j + ch) + count(i, j - 1, i + cw, j) + count(i, j + ch, i + cw, j + ch + 1)))) / around;
          if (best && !(s < top - 1e-9 || (s < top + 1e-9 && turn === best.turn && (j < best.j || (j === best.j && i < best.i))))) continue;
          if (clear > 0 && buildings.some((q) => gapTo(r, q) < clear)) continue;
          top = s; best = { s, turn, i, j, r: { x0, y0, x1: x0 + wr, y1: y0 + hr }, out: { x0: u0 + i * cell, y0: v0 + j * cell, x1: u0 + (i + cw) * cell, y1: v0 + (j + ch) * cell } };
        }
      }
    }
    if (best) block(best.out);
    return best;
  };
  // Takes the land within d of the edge of the buildable area.
  const inset = (d) => {
    const c = Math.ceil(d / cell - 1e-6), edge = free.slice(), off = (i, j) => i < 0 || j < 0 || i >= nx || j >= ny || !g.env[i + j * nx];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (edge[i + j * nx] && (off(i - c, j) || off(i + c, j) || off(i, j - c) || off(i, j + c))) free[i + j * nx] = 0;
    dirty = 0;
  };
  return { free, find, block, inset, open: () => {
    sum();
    return S[S.length - 1] * cell * cell;
  }, g, save: () => ({ free: free.slice(), S: S.slice(), dirty }), load: (f) => {
    free.set(f.free);
    S.set(f.S);
    dirty = f.dirty;
    coarse = null;
  } };
}

// ---- The whole scene ---------------------------------------------------------------------------------------------------

// site: buildSiteModel(inputs); model: designerModel(...); option: one option of the run, or null; nInputs: normalised.
// engines: 'halls' (gas engines in containers stand beside the halls they serve when the site takes it) or 'yards'.
// layout: 'campus' (the building design's campus, placed whole) or 'each' (each building placed on its own, OPEN-QUESTIONS 325).
// beyond (each building on its own): buildings of the study left out of this campus, drawn beside the site.
export function siteScene({ site, model, option = null, nInputs, engines = 'halls', layout = 'campus', beyond = 0 }) {
  if (layout === 'each') return drawSite({ ...eachOn({ site, model, option, nInputs, engines }), layout, beyond });
  if (engines !== 'halls') return drawSite({ site, model, option, nInputs, plan: null, layout, beyond });
  const all = optionCompounds(option, nInputs), sz = (option && option.sizing) || null,
    plan = enginesByHall(all, model, sz && sz.energise && sz.energise.starts ? sz.energise.starts : null, setsAt(model, sz));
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
  const y = drawSite({
    site, model, option, nInputs, plan: null,
    why: best
      ? 'beside the halls they would leave no room on the site for the rest of the plant'
      : 'the site has no room for the wider plots',
  });
  return best && (!y.enclosed || off(best) < off(y)) ? best : y;
}

// Each building on its own: where everything goes, worked out before anything is drawn. A planned campus first (parallel
// rows on an avenue, campusOnSite.js), when one holds every building with all the plant and the ponds; then the plots
// packed the same way round; then packed any way round, so that a site never holds fewer than it did. The engines beside
// the halls are tried before the yards. quick: any complete arrangement will do (campusForSite counting buildings).
// Returns what drawSite draws, with complete (OPEN-QUESTIONS 326).
const TRIES = 56, TRIES_FEWER = 24; // planned arrangements checked for the study's buildings, and for fewer: a fixed bound on the work, not a clock
const ENOUGH = 9, PATIENCE = 8; // complete arrangements compared before the best is drawn; tries after the best so far
function eachOn({ site, model, option, nInputs, engines = 'halls', quick = false, tries: most = TRIES }) {
  const all = optionCompounds(option, nInputs), sz = (option && option.sizing) || null;
  const plan = engines === 'halls' ? enginesByHall(all, model, sz && sz.energise && sz.energise.starts ? sz.energise.starts : null, setsAt(model, sz)) : null;
  const none = (args, pl) => ({ ...args, pl, at: { none: [] }, complete: false });
  // One way of placing the engines (by: beside the halls, or null: in yards). The plant is worked out once and copied for
  // each arrangement tried.
  const wayOf = (m, by) => {
    const args = { site, model: m, option, nInputs, plan: by };
    const tryOne = (pl) => {
      if (!pl) return null;
      if (quick && !pl.fits) return none(args, pl);
      const at = whereAll({ ...args, pl, each: true, quick, all: all.map((c) => ({ ...c })) });
      return { ...args, pl, at, complete: pl.fits && !at.none.length && at.pondsDone };
    };
    // The open land it needs at least: every compound with its road, and the ponds.
    const needM2 = all.filter((c) => !(by && by.moved.has(c)) && c.to == null).reduce(
      (t, c) => t + (c.shape.w + 2 * MARGIN) * (c.shape.h + 2 * MARGIN), 0
    ) + (m.P.suds / 100) * m.campus.siteM2 - POND_SLACK_M2;
    const e = m.block.block.extent, land = m.campus.buildings * (e.x1 - e.x0) * (e.y1 - e.y0) + m.campus.substation.ha * 1e4 + needM2;
    return { args, tryOne, needM2, m, enough: land <= buildableM2(site) };
  };
  if (quick) { // the arrangements most likely to be complete come first; the first that is will do
    const ways = [...(plan && !plan.why ? [wayOf(stripModel(model, plan), plan)] : []), wayOf(model, null)].filter((w) => w.enough);
    for (const w of ways) { const c = w.tryOne(placeEachOnSite(site, w.m, { starts: [0, 1] })); if (c && c.complete) return c; }
    for (const w of ways) for (const pl of plannedOnSite(site, w.m, { needM2: w.needM2, quick, most: 6 })) { const c = w.tryOne(pl); if (c.complete) return c; }
    // The packing from every starting point, as the site was counted before there was a plan: never fewer than that.
    for (const w of ways) { const c = w.tryOne(placeEachOnSite(site, w.m)); if (c && c.complete) return c; }
    return none({ site, model, option, nInputs, plan: null }, null);
  }
  const best = (m, by) => {
    const { tryOne, needM2, enough } = wayOf(m, by); let tries = 0, pick = null, whole = 0, since = 0;
    if (enough) for (const pl of plannedOnSite(site, m, { needM2, most: 48 })) {
      if (pick && pl.plan.setBackM < pick.pl.plan.setBackM) break; // one with a wide green front has been found
      if (pick && pick.bad <= pl.plan.tidy) continue; // no plant could make it the better one
      if ((pick && ++since > PATIENCE) || ++tries > most) break;
      const c = tryOne(pl); if (!c.complete) continue; whole++;
      // The tidiest arrangement, with the grid substation near the grid connection and little land taken by odd corners.
      c.bad = pl.plan.bad + 0.06 * c.at.gridM; if (!pick || c.bad < pick.bad) { pick = c; since = 0; }
      if (whole >= ENOUGH) break;
    }
    if (pick) return pick;
    const mixed = tryOne(placeEachOnSite(site, m)); if (mixed && !mixed.complete) return mixed;
    for (const turns of [[0], [1]]) { const c = tryOne(placeEachOnSite(site, m, { turns })); if (c && c.complete && (!pick || c.pl.spreadM2 < pick.pl.spreadM2)) pick = c; }
    return pick || mixed;
  };
  if (!plan || plan.why) return { ...best(model, null), why: plan ? plan.why : null };
  const c = best(stripModel(model, plan), plan); if (c && c.complete) return c;
  const y = best(model, null); if (!c || !y) return y || c || { site, model, option, nInputs, plan: null, pl: null, complete: false };
  const off = (q) => q.at.none.length;
  if (c.pl.fits && !off(c)) return y.complete ? { ...y, why: 'beside the halls they would leave no room on the site for the drainage ponds' } : c;
  return c.pl.placed > y.pl.placed || (c.pl.placed === y.pl.placed && off(c) < off(y))
    ? c
    : {
      ...y,
      why: c.pl.fits
        ? 'beside the halls they would leave no room on the site for the rest of the plant'
        : 'with the wider plots not every building finds room on the site',
    };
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
  const steps = (list, total) => {
    const out = list.map((q) => ({ ...q, units: Math.round(q.units * k) }));
    let d = total - out.reduce((a, q) => a + q.units, 0);
    for (let i = out.length - 1; d !== 0 && i >= 0; i--) { const t = Math.max(-out[i].units, d); out[i].units += t; d -= t; }
    return out.filter((q) => q.units > 0);
  };
  const bk = z.backup, byPhase = bk && bk.unitsByPhase && bk.unitsByPhase.length === want ? bk.unitsByPhase.slice(0, N) : null;
  const sets = bk ? (byPhase ? byPhase.reduce((a, b) => a + b, 0) : r(bk.units)) : 0;
  const en = z.energise;
  return { ...option, scaledTo: N, sizing: { ...z,
    energise: en ? { ...en, ...(en.starts ? { starts: en.starts.slice(0, N) } : {}), ...(en.planned ? { planned: en.planned.slice(0, N) } : {}) } : en,
    backup: bk
      ? {
        ...bk, units: sets, ...(byPhase ? { unitsByPhase: byPhase } : {}),
        fuelM3: bk.units > 0 ? (bk.fuelM3 || 0) * (sets / bk.units) : (bk.fuelM3 || 0) * k, bessMWh: (bk.bessMWh || 0) * k,
      }
      : bk,
    prime: z.prime ? { ...z.prime, units: r(z.prime.units), ...(z.prime.steps ? { steps: steps(z.prime.steps, r(z.prime.units)) } : {}) } : z.prime,
    bridge: z.bridge ? { ...z.bridge, units: z.bridge.units > 0 ? Math.max(1, r(z.bridge.units)) : 0 } : z.bridge,
    storage: z.storage ? { ...z.storage, mwh: (z.storage.mwh || 0) * k } : z.storage,
  } };
}
// The last few campuses are kept, so that going back to an option or a setting needs no new search. The key holds all the
// campus is made from: the site, the building design, the campus and its phases, the option and the grid connection.
const MADE = [];
export const releaseCampuses = () => { const n = MADE.length; MADE.length = 0; return n; };
export function campusForSite(q) {
  const { site, model, option = null, nInputs, engines = 'halls' } = q, m = model.main || {};
  const key = JSON.stringify([site.key, model.P, model.type, model.campus, m.campusMW, m.buildings, nInputs.grid, engines, option && [option.id, option.v]]);
  const had = MADE.findIndex((x) => x.key === key && x.sizing === (option && option.sizing));
  const it = had >= 0 ? MADE.splice(had, 1)[0] : { key, sizing: option && option.sizing, scene: searchCampus({ site, model, option, nInputs, engines }) };
  MADE.unshift(it); MADE.length = Math.min(MADE.length, 3);
  return it.scene;
}
function searchCampus({ site, model, option, nInputs, engines }) {
  const want = model.campus.buildings, mwEach = model.campus.mwEach;
  // Where everything goes for N buildings; only the campus that is kept is drawn.
  const at = (N, quick = false) => eachOn({ site, model: campusOf(model, N), option: optionFor(option, N, want), nInputs, engines, quick, tries: N === want ? TRIES : TRIES_FEWER });
  let N = want, c = at(N), last = c;
  if (!c.complete) {
    const top = Math.min(want - 1, c.pl ? c.pl.placed : 0); c = null; let shown = want, t = null;
    // The quick count first, from the most down; then the full search once for one more than that, and else for that number.
    for (N = top; N >= 1; N--) { t = at(N, true); if (t.complete) break; }
    for (const M of [N + 1, N]) {
      if (M < 1 || M > top) continue;
      const u = at(M); last = u; shown = M;
      if (u.complete || M === N) { c = u.complete ? u : { ...t, why: t.plan ? null : u.why || null }; N = M; break; }
    }
    if (!c) { N = 0; c = last; }
    c = drawSite({ ...c, layout: 'each', beyond: want - shown });
  } else c = drawSite({ ...c, layout: 'each', beyond: 0 });
  // The site's own limit, when the study's buildings all fit: more of the same buildings, the plant scaled to them.
  let most = N, atLeast = false;
  if (N === want && at(2 * want, true).complete) { most = 2 * want; atLeast = true; } else if (N === want) { for (let M = want + 1; M < 2 * want; M++) { if (!at(M, true).complete) break; most = M; } }
  const limit = { buildings: N, most, atLeast, wanted: want, mwEach, mwIT: most * mwEach, wantedMW: want * mwEach, complete: N === want, option: N > 0 ? optionFor(option, N, want) : option };
  const say = N === want
    ? {
      level: 'note',
      text: `This site holds all ${want} buildings of the study with all the infrastructure they need on it (plant and drainage ponds). ${most > want ? `It would hold ${atLeast ? 'at least ' : ''}${most} such buildings, ${f0(limit.mwIT)} MW of IT, with the plant scaled to them. That is land only: the run has not checked the power for more than the study's ${f0(limit.wantedMW)} MW.` : `It would not hold one more: ${f0(limit.mwIT)} MW of IT is its limit.`}`,
    }
    : N > 0
      ? {
        level: 'flag',
        text: `This site holds ${N} of the study's ${want} buildings with all the infrastructure they need on it (plant and drainage ponds): ${f0(limit.mwIT)} MW of IT, of the ${f0(limit.wantedMW)} MW the study asks for. ${want - N === 1 ? 'The other building is' : `The other ${want - N} buildings are`} drawn beside the site, on red ground. The plant shown is the option's, scaled to ${plural(N, 'building')}.`,
      }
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
  const hullOf = (rs) => rs.reduce(
    (m, r) => ({ x0: Math.min(m.x0, r.x0), y0: Math.min(m.y0, r.y0), x1: Math.max(m.x1, r.x1), y1: Math.max(m.y1, r.y1) }),
    { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }
  );
  const gapL1 = (r, f) => Math.max(f.x0 - r.x1, 0, r.x0 - f.x1) + Math.max(f.y0 - r.y1, 0, r.y0 - f.y1);
  const plots = each ? pl.buildings.filter((b) => b.placed).map((b) => b.plot) : null, inSite = each ? [...plots, ...(pl.substationPlaced ? [pl.substation] : [])] : null;
  const fenceUV = each
    ? (inSite.length ? hullOf(inSite) : hullOf([{
      x0: Math.min(...boundary.map((q) => q[0])), y0: Math.min(...boundary.map((q) => q[1])),
      x1: Math.max(...boundary.map((q) => q[0])), y1: Math.max(...boundary.map((q) => q[1])),
    }]))
    : (() => { const a = pl.toUV([0, 0]), b = pl.toUV([cp.lengthM, cp.widthM]); return { x0: Math.min(a[0], b[0]), y0: Math.min(a[1], b[1]), x1: Math.max(a[0], b[0]), y1: Math.max(a[1], b[1]) }; })();
  return { plots, inSite, fenceUV, gapL1 };
}

// Where the power plant and the drainage ponds go, for one arrangement of the buildings. Nothing is drawn.
function whereAll({ site, model, option, nInputs, plan, pl, each, quick = false, all = optionCompounds(option, nInputs) }) {
  const { inSite, fenceUV, gapL1 } = groundOf(site, pl, each), P = model.P, acc = site.points.access && site.points.access[0] ? site.toUV(site.points.access[0].xy) : null;
  const poc = site.toUV(site.points.poc.xy), gasAt = site.points.gasMain ? site.toUV(site.points.gasMain.xy || site.points.gasMain) : null, tidy = each && pl.plan ? pl.plan : null;
  // The power plant, on the land the campus leaves.
  // half of an 8 m road where the lanes are planned, as round each compound
  const bUV = each ? pl.buildings.map((b) => ({ ...b.uv, building: b.building })) : pl.pieces.filter((p) => p.kind === 'building').map((p) => ({ ...p.uv, building: p.building })),
    spine = tidy ? tidy.laneM : 10;
  const grow = (r) => ({ x0: r.x0 - spine, y0: r.y0 - spine, x1: r.x1 + spine, y1: r.y1 + spine });
  const room = roomFinder(site, each ? [...inSite.map(grow), ...(tidy ? tidy.keep : [])] : [grow(fenceUV)], bUV);
  const list = plan ? all.filter((c) => !(c.shape.arr === 'engineYard' || (plan.rented && c.shape.arr === 'rentedYard'))) : all, placed = [], none = [];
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
      for (const p of later) {
        const W = p.rect.x1 - p.rect.x0, H = p.rect.y1 - p.rect.y0;
        const turn = w <= W && h <= H ? 0 : h <= W && w <= H ? 1 : null;
        if (turn != null) {
          const ww = turn ? h : w, hh = turn ? w : h;
          hit = { r: { x0: p.rect.x0, y0: p.rect.y0, x1: p.rect.x0 + ww, y1: p.rect.y0 + hh }, turn, out: null };
          p.shared = true;
          c.sharesWith = p;
          break;
        }
      }
    }
    if (!hit) {
      const ref = c.anchor === 'poc'
        ? poc
        : c.anchor === 'gas'
        ? gasAt || spot('gridSub') || poc
        : c.anchor === 'plant' || c.anchor === 'substation'
        ? spot(c.gas ? 'gas' : 'gridSub') || spot('gridSub') || poc
        : acc || poc;
      const by = spot('gridSub') || poc, score = tidy && c.anchor === 'campus' ? { ref: by, k: 1 } : c.anchor === 'campus' ? { ref, k: 0.2, extra: toCampus } : { ref, k: 1 };
      const same = list.filter((x) => x.key === c.key && x.to == null), opt = { clear: c.clearBuildingM || 0 };
      if (same.length > 2 && !facing.has(c.key)) {
        // the first way keeps them closer
        const keep = room.save(), tries = [];
        for (const turn of [0, 1]) {
          let far = 0, n2 = 0;
          for (const x of same) { if (tries.length && tries[0].n2 === same.length && far >= tries[0].far) break;
            const t = room.find(x.shape.w, x.shape.h, score, { ...opt, turns: [turn], step: tidy ? 2 : 1 });
            if (!t) break;
            far = Math.max(far, l1(centre(t.r), ref));
            n2++;
          }
          room.load(keep);
          tries.push({ turn, far, n2 });
        }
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
  const enough = pondWant - POND_SLACK_M2;
  if (tidy && room.open() < enough) return { none, pondsDone: false }; // not enough land left for them
  for (const back of tidy && !quick ? [PERIM_M, 0] : [0]) {
    const keep = back ? room.save() : null; if (back) room.inset(back);
    pondRects = []; pondM2 = 0;
    for (const [w, h] of [[300, 120], [220, 100], [220, 70], [140, 70], [90, 50], [60, 40]]) for (let k = 0; k < 12 && pondM2 + w * h <= pondWant * 1.05; k++) {
      const at = { ref, k: -0.4 }, hit = (tidy && room.find(w, h, at, { hug: 120, step: 2 })) || room.find(w, h, at, { hug: 120 }); if (!hit) break;
      pondM2 += w * h; pondRects.push(hit.r);
    }
    if (back) {
      room.load(keep);
      if (pondM2 >= pondWant - POND_SLACK_M2) {
        pondRects.forEach((r) => room.block({ x0: r.x0 - MARGIN, y0: r.y0 - MARGIN, x1: r.x1 + MARGIN, y1: r.y1 + MARGIN }));
        break;
      }
    }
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
  const pen = new Pen(), notes = [], rows = [], P = model.P,
    cf = each ? { pt: (q) => q, swap: false } : { pt: pl.toUV, swap: pl.turned }, cp = each ? null : pl.frame,
    sz = (option && option.sizing) || null;
  const starts = sz && sz.energise && sz.energise.starts ? sz.energise.starts : null;
  const boundary = site.boundary.uv;
  const { plots, inSite, fenceUV, gapL1 } = groundOf(site, pl, each);
  const outside = each ? [...pl.buildings.filter((b) => !b.placed).map((b) => b.plot), ...(pl.substationPlaced ? [] : [pl.substation])] : [];

  if (each) {
    // Each plot's ground (red when it finds no room on the site), and a fence along the site boundary.
    const ex = model.block.block.extent;
    pl.buildings.forEach((b) => pen.with({ fr: b.frame, layer: 'roads' }, () => pen.flat(ex.x0, ex.x1, ex.y0, ex.y1, b.placed ? 'campus' : 'flag', 0.06)));
    pen.with({ layer: 'roads' }, () => {
      const m = boundary.length;
      for (let i = 0; i < m; i++) {
        const a = boundary[i], b = boundary[(i + 1) % m], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (L <= 1) continue;
        // A gate 14 m wide where the avenue of a planned campus comes in.
        const g = pl.plan ? pl.plan.entrance : null, ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L,
          t = g ? (g[0] - a[0]) * ux + (g[1] - a[1]) * uy : -1,
          gate = g && t > 7 && t < L - 7 && Math.abs((g[0] - a[0]) * uy - (g[1] - a[1]) * ux) < 2;
        for (const [s0, s1] of gate ? [[0, t - 7], [t + 7, L]] : [[0, L]]) {
          pen.add('box', 'mesh', a[0] + (ux * (s0 + s1)) / 2, a[1] + (uy * (s0 + s1)) / 2, 0, s1 - s0, 0.12, 2.4, Math.atan2(uy, ux));
        }
      }
    });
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
    pen.with({ fr: q.fr }, () => {
      const r = drawBuilding(
        pen, q.no, model, setsOf(i), bk && bk.unitMW ? bk.unitMW : P.genMWe, { from: starts ? starts[i] ?? null : null }, plan
      );
      for (const e of r.engines) beside.push({ ...e, building: q.no });
      setsDrawn += r.setsDrawn;
      over += r.over ? 1 : 0;
      dry += r.tanks ? 0 : 1;
      setsWant += setsOf(i);
    });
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
    const long = (along ? sw : sh) / st, deep = along ? sh : sw, tr = /3 to 4/.test(model.campus.substation.text) ? 4 : 2,
      gis = P.subType !== 'AIS',
      shape = substation(long - 4, deep - 2, { gis, transformers: tr, ehv: String(P.subKV) === '400' });
    const fr = along ? shifted(cf, sub.x0 + i * long + 2, sub.y0 + 1) : { swap: !cf.swap, pt: ([x, y]) => cf.pt([sub.x0 + 1 + y, sub.y0 + i * long + 2 + (long - 4 - x)]) };
    const item = pen.thing({
      name: `Campus substation ${i + 1} of ${st}`, kind: 'grid', from: null,
      lines: [
        `${f0(model.campus.importMVA / st)} MVA, ${tr} transformers, ${gis ? 'indoor (GIS)' : 'open-air (AIS)'}`,
        'From the building design',
      ],
      arr: shape.arr,
    });
    pen.with({ fr, layer: 'grid', item }, () => {
      shape.draw(pen);
      if (i === Math.floor(st / 2)) {
        pen.label(st > 1 ? `${st} campus substations` : 'Campus substation', (long - 4) / 2, deep / 2, 24, 'grid');
      }
    });
  }

  // The way in: from the access point straight to the campus fence, with a gatehouse.
  const acc = site.points.access && site.points.access[0] ? site.toUV(site.points.access[0].xy) : null;
  const poc = site.toUV(site.points.poc.xy), gasAt = site.points.gasMain ? site.toUV(site.points.gasMain.xy || site.points.gasMain) : null;
  const tidy = each && pl.plan ? pl.plan : null, at = acc ? { x0: acc[0], x1: acc[0], y0: acc[1], y1: acc[1] } : null;
  const entry = each && acc && plots.length ? plots.reduce((m, r) => (gapL1(at, r) < gapL1(at, m) ? r : m)) : fenceUV; // each on its own: the nearest plot
  let layby = false;
  if (tidy) { // a planned campus: the way in is one of its streets (roadNet.js); here only the gatehouse beside it
    const [ex, ey] = tidy.entrance, [ix, iy] = tidy.inward, at = (s, d) => [ex + ix * s - iy * d, ey + iy * s + ix * d], [gx, gy] = at(52, 9.5);
    // The lay-by goes on whichever side of the road is clear of plots, plant, ponds and hard exclusions; on neither, there is none.
    const taken = [...plots, ...(pl.substationPlaced ? [sub] : []), ...where.placed.map((c) => c.rect), ...where.pondRects], noGo = (site.exclusions || []).filter((x) => x.hard).map((x) => x.uv);
    const clear = (s) => {
      const r = [at(5, s * 5), at(45, s * 9)],
        q = { x0: Math.min(r[0][0], r[1][0]), x1: Math.max(r[0][0], r[1][0]), y0: Math.min(r[0][1], r[1][1]), y1: Math.max(r[0][1], r[1][1]) };
      if (taken.some((t) => t.x0 < q.x1 && q.x0 < t.x1 && t.y0 < q.y1 && q.y0 < t.y1)) return false;
      for (let d = 5; d <= 45; d += 2) for (const o of [5, 7, 9]) {
        const p = at(d, s * o);
        if (!inRing(boundary, p) || noGo.some((g) => inRing(g, p))) return false;
      }
      return true;
    };
    const side = [1, -1].find(clear), [lx, ly] = at(25, 7 * (side || 1)); layby = !!side;
    // The gatehouse 52 m in, and before it a lay-by 40 × 4 m where lorries wait off the public road (judgement).
    const item = pen.thing({
      name: 'Site entrance', kind: 'roads',
      lines: [layby
        ? 'Gatehouse, a lay-by for waiting lorries and the main avenue'
        : 'The main avenue; no clear ground for a lorry lay-by'],
    });
    pen.with({ layer: 'roads', item }, () => {
      if (layby) pen.add('box', 'asphalt', lx, ly, 0.05, ix ? 40 : 4, ix ? 4 : 40, 0.1);
      pen.box(gx - 3, gx + 3, gy - 2, gy + 2, 0, 3.4, 'glass');
      pen.box(gx - 3.4, gx + 3.4, gy - 2.4, gy + 2.4, 3.4, 3.8, 'clad');
      if (Math.hypot(ex - poc[0], ey - poc[1]) > 60) pen.label('Entrance', ex, ey, 9, 'point');
    });
  } else if (acc) {
    const q = [Math.min(entry.x1 - 20, Math.max(entry.x0 + 20, acc[0])), Math.min(entry.y1 - 8, Math.max(entry.y0 + 8, acc[1]))], dx = q[0] - acc[0], dy = q[1] - acc[1], L = Math.hypot(dx, dy);
    const item = pen.thing({ name: 'Site entrance', kind: 'roads', lines: ['Gatehouse and the road to the campus loop road'] });
    pen.with({ layer: 'roads', item }, () => {
      pen.add('box', 'asphalt', (acc[0] + q[0]) / 2, (acc[1] + q[1]) / 2, 0.06, L + 4, 8, 0.1, Math.atan2(dy, dx));
      const nx = -dy / (L || 1), ny = dx / (L || 1), gx = acc[0] + (dx / (L || 1)) * 6 + nx * 8, gy = acc[1] + (dy / (L || 1)) * 6 + ny * 8;
      pen.box(gx - 3, gx + 3, gy - 2, gy + 2, 0, 3.4, 'glass');
      pen.box(gx - 3.4, gx + 3.4, gy - 2.4, gy + 2.4, 3.4, 3.8, 'clad');
      if (Math.hypot(acc[0] - poc[0], acc[1] - poc[1]) > 60) pen.label('Entrance', acc[0], acc[1], 9, 'point');
    });
  }

  // The power plant, on the land the campus leaves, and the drainage ponds on what is left after that (whereAll).
  const { bUV, room, all, list, placed, none, pondRects, pondM2, pondWant, pondsDone } = where, centre = (r) => [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2];
  // No room: drawn beside the site, flagged.
  const xs = boundary.map((q) => q[0]), ys = boundary.map((q) => q[1]), ext = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  let ou = Math.max(ext.x1, ...outside.map((r) => r.x1)) + 40, ov = ext.y0, colW = 0;
  for (const c of none) {
    const { w, h } = c.shape;
    if (ov + h > ext.y1 && ov > ext.y0) { ou += colW + 14; ov = ext.y0; colW = 0; }
    c.rect = { x0: ou, y0: ov, x1: ou + w, y1: ov + h };
    c.turn = 0;
    c.off = true;
    ov += h + 14;
    colW = Math.max(colW, w);
  }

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
    pen.with({ fr, layer: 'roads' }, () => {
      if (!c.sharesWith) {
        const m = MARGIN, o = { x0: -m, x1: c.shape.w + m, y0: -m, y1: c.shape.h + m };
        pen.ring(o, { x0: 0, x1: c.shape.w, y0: 0, y1: c.shape.h }, c.off ? 'flag' : 'asphalt', 0.1);
      }
    });
    pen.with({ fr, layer: c.layer, item, from: c.from, to: c.to }, () => {
      c.shape.draw(pen);
      if (!many || i === Math.floor((g.length - 1) / 2) || g.length <= 4) {
        pen.label(
          many && g.length > 4 ? `${f0(g.reduce((s, x) => s + (x.units || 0), 0))} ${c.short.toLowerCase()}` : c.short,
          c.shape.w / 2, c.shape.h / 2, Math.max(16, c.shape.topM + 8), c.off ? 'flag' : 'plant'
        );
      }
    });
    // Before it is built, the land is a bare plot (a temporary yard may stand on it).
    if (c.from != null && !c.sharesWith) pen.with({ fr, layer: c.layer, to: c.from }, () => pen.flat(0, c.shape.w, 0, c.shape.h, 'pad', 0.11));
  });
  // A road along the campus fence on each side that has plant beside it.
  if (!each) pen.with({ layer: 'roads' }, () => {
    const sideHas = {
      e: placed.some((c) => c.rect.x0 >= fenceUV.x1), w: placed.some((c) => c.rect.x1 <= fenceUV.x0),
      n: placed.some((c) => c.rect.y0 >= fenceUV.y1), s: placed.some((c) => c.rect.y1 <= fenceUV.y0),
    },
      F = fenceUV, g = site.grid;
    const onSite = (r) => {
      const c = g.cell;
      for (let v = r.y0 + 1; v < r.y1; v += c) for (let u = r.x0 + 1; u < r.x1; u += c) {
        const i = Math.floor((u - g.u0) / c), j = Math.floor((v - g.v0) / c);
        if (i < 0 || j < 0 || i >= g.nx || j >= g.ny || !g.env[i + j * g.nx]) return false;
      }
      return true;
    };
    const strips = [
      ['e', { x0: F.x1 + 1, x1: F.x1 + 9, y0: F.y0, y1: F.y1 + (sideHas.n ? 9 : 0) }],
      ['w', { x0: F.x0 - 9, x1: F.x0 - 1, y0: F.y0, y1: F.y1 + (sideHas.n ? 9 : 0) }],
      ['n', { x0: F.x0, x1: F.x1, y0: F.y1 + 1, y1: F.y1 + 9 }], ['s', { x0: F.x0, x1: F.x1, y0: F.y0 - 9, y1: F.y0 - 1 }],
    ];
    for (const [k, r] of strips) if (sideHas[k] && onSite(r)) pen.flat(r.x0, r.x1, r.y0, r.y1, 'asphalt', 0.12);
  });

  // Drainage ponds, where whereAll found room for them.
  let ponds = 0;
  for (const r of pondRects) {
    const W = r.x1 - r.x0, H = r.y1 - r.y0, c = centre(r); ponds++;
    const item = pen.thing({ name: `Drainage pond ${ponds}`, kind: 'land', lines: [`About ${f0(W)} × ${f0(H)} m`] });
    pen.with({ layer: 'land', item }, () => drawPond(pen, c, W, H));
  }

  // Trees, reeds, fences, road markings and the gatehouse: siteLandscape.js, after the roads are joined.
  pen.with(
    { layer: 'grid' },
    () => pen.label(
      `${acc && Math.hypot((tidy ? tidy.entrance : acc)[0] - poc[0], (tidy ? tidy.entrance : acc)[1] - poc[1]) <= 60 ? 'Entrance and grid connection' : 'Grid connection'}${site.points.poc.isDefault ? ' (default place)' : ''}`,
      poc[0], poc[1], 16, 'point'
    )
  );

  // ---- What was drawn, against the option, and what to know about it ----
  const sumBy = (key, f) => list.filter((c) => c.key === key).reduce((s, c) => s + f(c), 0), drawnBy = (key) => list.filter((c) => c.key === key && !c.off).reduce((s, c) => s + (c.units || 1), 0);
  const area = (key) => list.filter((c) => c.key === key).reduce((s, c) => s + c.shape.w * c.shape.h, 0);
  rows.push({
    what: 'Buildings',
    drawn: `${n} × ${f1(model.campus.mwEach)} MW IT${each && pl.unplaced ? `, ${f0(pl.placed)} on the site` : ''}`,
    option: `${f0(model.main.campusMW)} MW IT`,
    basis: each ? `The building design; each placed on its own, ${f0(pl.gapM)} m apart` : 'The building design',
    ok: !each || !pl.unplaced,
  });
  if (sz) {
    if (bk && bk.tech) {
      rows.push({
        what: TECH[bk.tech].name, drawn: plural(setsDrawn, 'set'), option: `${plural(setsWant, 'set')} of ${f1(bk.unitMW)} MW`,
        basis: `The building design's yard, ${f1(P.pitch)} m apart`, ok: setsDrawn === setsWant,
      });
    }
    for (const [key, plant, what] of [['prime', sz.prime, 'Top-up plant'], ['bridge', sz.bridge, 'Bridging plant']]) {
      if (plant && plant.units > 0 && beside.some((c) => c.key === key)) {
        const at = beside.filter((c) => c.key === key), got = at.reduce((s, c) => s + c.units, 0),
          where = new Set(at.map((c) => c.building));
        rows.push({
          what: `${what}: ${TECH[plant.tech].name}`,
          drawn: `${plural(got, 'unit')} beside the halls of ${plural(where.size, 'building')}`,
          option: `${plural(plant.units, 'unit')} of ${f1(plant.unitMW)} MW`,
          basis: `${ARRANGEMENTS[at[0].arr].title}; the strip of ${STRIP_M} m is a judgement`, arr: at[0].arr,
          ok: got === plant.units,
        });
      } else if (plant && plant.units > 0 && list.some((c) => c.key === key)) {
        const ha = area(key) / 1e4;
        rows.push({
          what: `${what}: ${TECH[plant.tech].name}`,
          drawn: `${plural(drawnBy(key), 'unit')} in ${plural(list.filter((c) => c.key === key && !c.off).length, 'yard')}, ${f1(ha)} ha`,
          option: `${plural(plant.units, 'unit')} of ${f1(plant.unitMW)} MW; the run allows ${f1(sumBy(key, (c) => c.runM2 || 0) / 1e4)} ha`,
          basis: ARRANGEMENTS[list.find((c) => c.key === key).shape.arr].title, arr: list.find((c) => c.key === key).shape.arr,
          ok: drawnBy(key) === plant.units,
        });
      }
    }
    const b = list.filter((c) => c.key === 'bess');
    if (b.length) {
      rows.push({
        what: 'Battery storage', drawn: `${plural(drawnBy('bess'), 'container')}, ${f1(area('bess') / 1e4)} ha`,
        option: `${f0(((sz.storage && sz.storage.mwh) || 0) + ((sz.backup && sz.backup.bessMWh) || 0))} MWh`,
        basis: ARRANGEMENTS.bessYard.title, arr: 'bessYard', ok: !b.some((c) => c.off),
      });
    }
    const gsub = list.find((c) => c.key === 'gridSub');
    if (gsub) {
      rows.push({
        what: gsub.title, drawn: gsub.off ? 'no room on the site' : `${f0(gsub.shape.w)} × ${f0(gsub.shape.h)} m`,
        option: `${f0(nInputs.grid.fullMW)} MW`, basis: ARRANGEMENTS[gsub.shape.arr].title, arr: gsub.shape.arr, ok: !gsub.off,
      });
    }
    const fu = list.find((c) => c.key === 'fuel');
    if (fu) {
      rows.push({
        what: fu.title,
        drawn: fu.off
          ? 'no room on the site'
          : `${plural(fu.shape.tanks, 'tank')} in ${plural(fu.shape.bunds, 'bund')}, ${f1((fu.shape.w * fu.shape.h) / 1e4)} ha`,
        option: `${f0(sz.backup.fuelM3)} m³; the run allows ${f1(fu.runM2 / 1e4)} ha`, basis: ARRANGEMENTS.tankFarm.title,
        arr: 'tankFarm', ok: !fu.off,
      });
    }
  }
  rows.push({
    what: 'Drainage ponds',
    drawn: `${f1(pondM2 / 1e4)} ha of land, ${f1(pondRects.reduce((s, r) => s + pondWaterM2(r), 0) / 1e4)} ha of it water`,
    option: `${f1(pondWant / 1e4)} ha held by the building design`, basis: `${f1(P.suds)} % of the site needed`,
    ok: each ? pondsDone : pondM2 >= pondWant * 0.9,
  });

  if (each) {
    if (tidy) {
      notes.push({
        level: 'note',
        text: `The campus is laid out as a plan: each building is placed on its own plot, ${n > 2 ? 'in parallel rows along an avenue, with its offices and parking facing it' : 'along the road in from the entrance'}${plan ? ' and the strips of engines beside it' : ''}, at least ${f0(pl.gapM)} m from the next (the building design's gap between blocks, a judgement). The campus substation stands as near the grid connection as the rows allow. Service streets run between the yards, and a perimeter road and a fence follow the site boundary. The spacing of the avenue, the streets and the entrance is a judgement.${tidy.moved > 5 ? ` No entrance has been placed, so it is drawn at the end of the avenue, ${f0(tidy.moved)} m along the side from its default place.` : ''}`,
      });
    } else {
      notes.push({
        level: 'note',
        text: `Each building is placed on its own inside the site's buildable area, its plot (the building, the road round it, its yards and its parking end${plan ? ', and the strips of engines beside it' : ''}) at least ${f0(pl.gapM)} m from the next (the building design's gap between blocks, a judgement). The campus substation goes first, nearest the grid connection, and the buildings take the free places nearest it. Each plot is along or across the site's long side. A main loop road from the entrance and link roads off it join every building and compound; the fence runs along the site boundary.`,
      });
    }
    if (pl.unplaced) {
      notes.push({
        level: 'flag',
        text: `${pl.unplaced === n ? 'No building finds room' : `${f0(pl.unplaced)} of the ${n} buildings ${pl.unplaced === 1 ? 'finds' : 'find'} no room`} on the site with ${f0(pl.gapM)} m between the plots: drawn beside it, on red ground.`,
      });
    }
    if (!pl.substationPlaced) notes.push({ level: 'flag', text: 'The campus substation finds no room on the site: drawn beside it.' });
    if (pl.soft.length) notes.push({ level: 'flag', text: `${pl.soft.length === 1 ? `Building ${pl.soft[0]} stands` : `Buildings ${pl.soft.join(', ')} stand`} partly on a soft exclusion.` });
    if (pl.tall.length) notes.push({ level: 'flag', text: `${pl.tall.length === 1 ? `Building ${pl.tall[0]} is` : `Buildings ${pl.tall.join(', ')} are`} above a height limit.` });
  } else if (!pl.fits) notes.push({ level: 'flag', text: `The fenced campus does not fit inside the buildable area: about ${f1(pl.outsideHa)} ha of it lies outside. Every building is still drawn.` });
  if (none.length) {
    notes.push({
      level: 'flag',
      text: `No room on the site for ${none.length === 1 ? none[0].title.toLowerCase() : `${none.length} compounds (${[...new Set(none.map((c) => c.title.toLowerCase()))].join(', ')})`}: drawn beside it, with a red edge.`,
    });
  }
  if (beside.length) {
    const own = beside.filter((c) => c.arr === 'engineYard'),
      each = [...new Set(plan.own.map((q) => q.length))].sort((a, b) => a - b),
      bays = model.block.halls.perRow * plan.sides.length,
      per = [...new Set(plan.own.flatMap((q) => evenly(q.length, bays)))].sort((a, b) => a - b),
      range = (a) => (a.length > 1 ? `${a[0]} ${a.length === 2 && a[1] === a[0] + 1 ? 'or' : 'to'} ${a[a.length - 1]}` : `${a[0]}`),
      roofM = model.block.building.heightM,
      stackM = Math.min(...all.filter((c) => c.shape.arr === 'engineYard').map((c) => c.shape.stackM));
    notes.push({
      level: 'note',
      text: `The ${f0(own.reduce((s, c) => s + c.units, 0))} engines stand beside the halls they serve, shared evenly: ${range(each)} at each building, in groups of ${range(per)} centred on the halls.${plan.rented ? ' The rented engines stand on the same strips first, at the buildings already running.' : ''} The run treats them as one plant. Engines this close to the halls need their own noise, exhaust and gas-safety checks, which this view does not make.${stackM < roofM ? ` Their stacks are drawn ${f0(stackM)} m high, below the ${f0(roofM)} m roof with its coolers, so taller stacks may be needed.` : ''}`,
    });
  }
  if (why) notes.push({ level: 'note', text: `The engines are drawn in yards, not beside the halls they serve: ${why}.` });
  if (dry) notes.push({ level: 'note', text: 'The yards and the parking have no clear space for the sprinkler tanks, pump house and tanker stand, so they are not drawn.' });
  if (over) {
    notes.push({
      level: 'flag',
      text: `The option has more standby sets than the building design's yards hold at ${over === n ? 'every building' : plural(over, 'building')}. The sets are all drawn, in a deeper yard that runs into the gap between the buildings.`,
    });
  }
  if (sz && option.v && (option.v.C9 === 'split' || option.v.C9 === 'ground') && model.block.heatRejection.onGround === 0) {
    notes.push({
      level: 'note',
      text: `The run puts ${option.v.C9 === 'split' ? 'half' : 'all'} of this option's coolers on the ground (${f1((sz.area && sz.area.parts ? sz.area.parts.heatRejection : 0) / 1e4)} ha). The building design finds room for all of them on the roofs (${f0(model.block.heatRejection.onRoof)} of ${f0(model.block.heatRejection.roofCapacity)} places each), so they are drawn there.`,
    });
  }
  const pv = sz ? [[sz.solarRoofMWp, 'on the roofs'], [sz.solarGroundMWp, 'on the ground']].filter(([m]) => m > 0).map(([m, w]) => `${f1(m)} MWp of solar ${w}`) : [];
  if (pv.length) notes.push({ level: 'note', text: `The option also counts ${pv.join(' and ')}. This view does not draw it.` });
  if (model.block.building.lengthM > 300) {
    notes.push({
      level: 'note',
      text: `Each building holds ${f1(model.block.itMW)} MW of IT and is ${f0(model.block.building.lengthM)} × ${f0(model.block.building.depthM)} m${model.block.halls.across === 2 ? ', with two data halls across' : ''}. The real buildings measured are about 180 to 290 m long; a 482 MW campus at Nierstein, Germany, uses nine buildings of about 54 MW, each 200 × 62 m.`,
    });
  }
  if (list.some((c) => c.sharesWith)) {
    notes.push({
      level: 'note',
      text: 'The rented plant stands on land that engine yards take later, so it needs no land of its own. Move the month slider to see it.',
    });
  }
  if (site.points.poc.isDefault || !site.points.gasMain) {
    notes.push({
      level: 'note',
      text: `${site.points.poc.isDefault ? 'The grid connection is at its default place' : ''}${site.points.poc.isDefault && !site.points.gasMain ? ', and ' : ''}${!site.points.gasMain ? `${site.points.poc.isDefault ? 'no' : 'No'} gas main has been placed, so the gas reception sits by the substation` : ''}. Place them under "Site details".`,
    });
  }

  const months = [...new Set([...(starts || []), ...all.flatMap((c) => [c.from, c.to])].filter((m) => m != null && Number.isFinite(m)))].sort((a, b) => a - b);
  const yards = placed.filter((c) => c.key === 'prime'),
    hull = (rs) => rs.reduce(
      (m, r) => ({ x0: Math.min(m.x0, r.x0), y0: Math.min(m.y0, r.y0), x1: Math.max(m.x1, r.x1), y1: Math.max(m.y1, r.y1) }),
      { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }
    );
  const away = [...none.map((c) => c.rect), ...outside], whole = away.length ? hull([ext, ...away]) : ext;
  const views = [{ key: 'all', label: 'Whole site', rect: whole, el: 33, az: -28 }, { key: 'above', label: 'From above', rect: whole, el: 89, az: 0 }];
  // One building: its office end and the first halls, seen from the generator yard's side.
  // In the building's own frame: (0, 0) at its centre, x along it.
  const b0 = bList.find((q) => q.placed) || bList[0], Lb0 = model.block.building.lengthM, D0 = model.block.building.depthM,
    R = { x0: -Lb0 / 2, y0: -D0 / 2, x1: Lb0 / 2, y1: D0 / 2 }, T0 = b0 ? b0.fr.pt : null;
  if (b0) {
    const p = T0([R.x0 - 45, R.y0 - 8]), q = T0([Math.min(R.x1, R.x0 + 150), R.y1 + 34]), o = T0([0, 0]), from = T0([-0.75, 1]);
    views.push({
      key: 'building', label: 'One building',
      rect: { x0: Math.min(p[0], q[0]), y0: Math.min(p[1], q[1]), x1: Math.max(p[0], q[0]), y1: Math.max(p[1], q[1]) }, el: 24,
      az: (Math.atan2(o[0] - from[0], o[1] - from[1]) * 180) / Math.PI,
    });
  }
  if (yards.length) views.push({ key: 'plant', label: /^engine/.test(yards[0].shape.arr) ? 'Engine yards' : 'Power plant', rect: hull(yards.slice(0, 4).map((c) => c.rect)), el: 27, az: -35 });
  // Engines beside the halls: three groups at the first building, seen from outside the strip.
  const near = beside.length && b0 ? beside.find((c) => c.building === b0.no && c.side > 0) || beside[0] : null;
  if (near) {
    const s = model.block.building.supportStripM, p = T0([R.x0 + s * 0.6, R.y1 - 6]),
      q = T0([Math.min(R.x1, R.x0 + s + 110), R.y1 + model.block.block.road.ringM + plan.yardM[1] + STRIP_M + 4]),
      o = T0([0, 0]), from = T0([-0.5, 1]);
    views.push({
      key: 'plant', label: 'Engines',
      rect: { x0: Math.min(p[0], q[0]), y0: Math.min(p[1], q[1]), x1: Math.max(p[0], q[0]), y1: Math.max(p[1], q[1]) }, el: 30,
      az: (Math.atan2(o[0] - from[0], o[1] - from[1]) * 180) / Math.PI,
    });
  }
  const gs = placed.find((c) => c.key === 'gridSub'); if (gs) views.push({ key: 'sub', label: 'Grid substation', rect: gs.rect, el: 24, az: -38 });
  const fu = placed.find((c) => c.key === 'fuel'); if (fu) views.push({ key: 'fuel', label: 'Fuel store', rect: fu.rect, el: 26, az: -32 });
  const tmp = placed.find((c) => c.to != null); if (tmp) views.push({ key: 'temp', label: 'Rented plant', rect: tmp.rect, el: 27, az: -35, month: tmp.from });
  const hired = !tmp && beside.filter((c) => c.arr === 'rentedYard');
  if (hired && hired.length) {
    views.push({
      key: 'temp', label: 'Rented plant', rect: hull(hired.filter((c) => c.building === hired[0].building).map((c) => c.rect)),
      el: 40, az: -35, month: hired[0].from,
    });
  }
  return {
    ok: true, layout: each
      ? 'each'
      : 'campus', placedBuildings: each
        ? pl.placed
        : n, substationOnSite: each
          ? pl.substationPlaced
          : true, outside, campusSub: each
            ? sub
            : null, plots: each
              ? pl.buildings.map((b) => ({
                building: b.building, rect: b.plot, placed: b.placed,
                from: starts ? starts[pl.buildings.indexOf(b)] ?? null : null,
              }))
              : null, beyond: extra, enclosed: pl.fits, plant: all.filter((c) => c.key === 'prime' || c.key === 'bridge').map(({ from, to, mw }) => ({ from, to, mw })), enginesBeside: !!beside.length, enginesChoice: all.some((c) => c.shape.arr === 'engineYard'), parts: pen.parts, items: pen.items, labels: pen.labels, compounds: [...placed, ...none].map(({ shape, sharesWith, ...c }) => ({ ...c, w: shape.w, h: shape.h, arr: shape.arr, shares: !!sharesWith })).concat(beside.map((c) => ({
                ...c, group: c.key, kind: 'plant', beside: c.building, w: STRIP_M, h: model.block.building.lengthM,
                shares: false,
              }))), notes, rows, months, views,
    boundary, extent: ext, fence: fenceUV, buildings: bUV, frameAngle: site.frameAngle || 0, fits: pl.fits && !none.length, optionId: option ? option.id : null, pondM2, pondWantM2: pondWant, pondsDone, ponds: pondRects,
    // For the roads (roadNet.js) and the landscape: the avenue's middle line, the entrance and the way in, all in (u, v).
    plan: !each
      ? null
      : tidy
        || {
          kind: pl.buildings.every((b) => !b.placed || b.turned === pl.buildings[0].turned) ? 'parallel' : 'packed',
          avenue: null, avenues: [], width: 8, entrance: acc, inward: null, streets: null,
        },
  };
}
