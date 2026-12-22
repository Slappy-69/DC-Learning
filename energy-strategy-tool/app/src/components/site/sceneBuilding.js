// One building of the drawn site (siteScene.js): its walls, roof, parking, standby yards and tanks. Pure: it draws with the
// pen it is given, in the building's own frame, (0, 0) at the middle of the building and x along it.

import { f0, f1, plural } from './sceneKit.js';
import { drawEngines, tanker } from './scenePlant.js';
import { hash } from './siteGeometry.js';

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
  let left = spaces; const disabled = new Set(dis.map(([q, i]) => id(q, i)));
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
      else if (nearRows.includes(q) && i < per - 6 && evN < 8) evN++;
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

// One building with everything on its plot. sets: its standby sets in the option, of setMW each; months: { from }; plan: the
// engines beside the halls (enginesByHall), or null. The parts keep this order. Returns what was drawn.
export function drawBuilding(pen, no, model, sets, setMW, months, plan = null) {
  const P = model.P, b = model.block, from = months.from;
  const Lb = b.building.lengthM, D = b.building.depthM, Hb = b.building.heightM, ring = b.block.road.ringM;
  // The building's own size and edges, for each part below: W the west (office) end, S and N the long faces.
  const at = {
    P, b, tag: `Building ${no}`, from, Lb, D, Hb, ring, W: -Lb / 2, S: -D / 2, N: D / 2,
    link: (b.block.road && b.block.road.linkM) || 0, // the link road through the yard at the east end (review N-10)
    setW: Math.min(P.pitch * 0.7, 3.5), // the width of a standby set
    park0: b.block.extent.x0, park1: -Lb / 2 - ring, // the parking at the office end, from and to
  };
  const { W, S, N, tag } = at;

  // The plot, before the building starts.
  pen.with({ layer: 'buildings', from: null, to: from }, () => { if (from != null) pen.flat(W, -W, S, N, 'pad', 0.14); });
  const item = pen.thing({
    name: tag, kind: 'building', from,
    lines: [
      `${f1(b.itMW)} MW of IT${from != null ? `, starts in month ${from}` : ''}`,
      `${f0(Lb)} × ${f0(D)} m, ${b.building.storeys} storeys, ${f1(b.building.topOfRoofPlantM)} m to the top of the roof plant`,
      `${b.halls.count} halls of ${f1(b.halls.hallMW)} MW${b.halls.across === 2 ? `: on each floor, two across and ${f0(b.halls.perRow)} along` : ''}`,
    ],
  });
  const coolers = roofGrid(P, b);
  pen.with({ layer: 'buildings', item, from }, () => {
    drawWalls(pen, b, P);
    drawRoof(pen, b, P, coolers);
    pen.label(`B${no}`, 0, 0, Hb + 9, 'building');
  });
  if (coolers.length) drawRoofCoolers(pen, at, coolers);

  const yard = standbyYard(at, sets);
  drawStandby(pen, at, yard, sets, setMW);
  drawTanks(pen, at, yard);
  drawPlotRoads(pen, at, yard, no);
  if (b.heatRejection.onGround > 0) drawGroundCoolers(pen, at);
  return {
    setsDrawn: yard.pos.length, over: yard.rowsDrawn > Math.max(b.generators.north.rows, b.generators.south.rows), tanks: !!yard.spot,
    engines: plan ? drawEngines(pen, tag, b, plan, no - 1) : [],
  };
}

// On the roof: every cooler, where the designer puts them.
function drawRoofCoolers(pen, { P, b, tag, from, Hb }, units) {
  const item = pen.thing({
    name: `${tag}: coolers on the roof`, kind: 'cooling', from,
    lines: [
      `${plural(units.length, 'unit')} of ${f1(P.hrMW)} MW, ${f1(P.hrL)} × ${f1(P.hrW)} m`,
      `The roof has room for ${f0(b.heatRejection.roofCapacity)}`,
    ],
  });
  pen.with({ layer: 'roof', item, from }, () => {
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

// Where the standby sets stand (pos), and where the sprinkler tanks, the pump house and the tanker stand go (spot, 17.5 × 5 m
// at least for the tanker: Ministry of Defence guide): the first clear 32 m of a yard, beside the offices when that is free;
// otherwise the north end of the parking (parked; turned when the parking is narrow; keepM of it kept); otherwise the sets
// close up to leave the room. spot is null when there is none.
function standbyYard({ P, b, W, N, ring, link, setW, park0, park1 }, sets) {
  const g = b.generators;
  const clear = (q) => {
    if (P.yardD >= 14) {
      for (const side of g.twoYards ? [1, -1] : [1]) for (let row = 0; row <= q.reduce((m, p) => Math.max(m, p.row), 0); row++) {
        const xs = q.filter((p) => p.side === side && p.row === row).map((p) => p.x), lo = xs.length ? Math.min(...xs) : -W,
          hi = xs.length ? Math.max(...xs) + setW + 2.5 : -W, y = side * (N + ring + row * P.yardD);
        if (lo - 1 - W >= 32) return { x: W + 1, y, d: side };
        if (-W - link - hi >= 32) return { x: hi + 0.5, y, d: side };
      }
    }
    return null;
  };
  let pos = setPositions(sets, b, P), spot = clear(pos);
  const parked = !spot && park1 - park0 > 13, turned = parked && park1 - park0 < 33,
    keepM = parked ? (turned ? 34 : P.tankerBay > 0 ? 21 : 13) : 0;
  if (parked) spot = { x: park0 + 1, y: N - keepM, d: 1 };
  if (!spot) {
    const closer = setPositions(sets, b, P, true);
    spot = clear(closer);
    if (spot) pos = closer;
  }
  return { pos, spot, parked, turned, keepM, rowsDrawn: pos.reduce((m, q) => Math.max(m, q.row + 1), 0) };
}

// The generator yards: an acoustic enclosure on its base tank, with its outlet hood, silencer and own flue; a transformer
// for each two sets.
function drawStandby(pen, { P, b, tag, from, W, S, N, ring, link, setW }, { pos, rowsDrawn }, sets, setMW) {
  const g = b.generators, len = Math.min(P.genL, P.yardD - 4),
    lane = Math.min(5, P.yardD - 4 - len - (P.trafo === 'yard' ? 2.4 : 0));
  // The yard, and the link road through it at the east end, from the road round the building to the campus roads (review
  // N-10); a kerb on the building's side, and the service lane along the outer edge of each row where the yard is deep enough.
  const ground = (side, y) => {
    if (!(y.sets || (side > 0 && sets))) return;
    const d = Math.max(y.depthM, rowsDrawn * P.yardD), y0 = side > 0 ? N + ring : S - ring - d,
      y1 = side > 0 ? N + ring + d : S - ring, near = side > 0 ? y0 : y1;
    pen.flat(W, -W - link, y0, y1, 'concrete', 0.13);
    pen.box(W, -W - link, Math.min(near, near + side * 0.3), Math.max(near, near + side * 0.3), 0, 0.28, 'kerb');
    // the yard's own, not a road of the campus
    if (lane >= 3) {
      for (let r = 0; r < Math.max(1, rowsDrawn); r++) {
        const a = near + side * ((r + 1) * P.yardD - lane), c = near + side * (r + 1) * P.yardD;
        pen.flat(W, -W - link, Math.min(a, c), Math.max(a, c), 'asphalt', 0.15);
      }
    }
    if (link > 0) pen.with({ layer: 'roads' }, () => pen.flat(-W - link, -W, y0, y1, 'asphalt', 0.12));
  };
  pen.with({ layer: 'standby', from: null }, () => { ground(1, g.north); if (g.twoYards) ground(-1, g.south); });
  const item = pen.thing({
    name: `${tag}: standby sets`, kind: 'standby', from,
    lines: [
      `${plural(sets, 'set')} of ${f1(setMW)} MW ${sets === g.sets && setMW === P.genMWe
        ? '' : ` in the option (the building design works out ${f0(g.sets)} of ${f1(P.genMWe)} MW)`}`,
      `${f1(P.pitch)} m apart, flues ${f1(g.flueHeightM)} m high`,
    ],
  });
  pen.with({ layer: 'standby', item, from }, () => {
    pos.forEach((q, i) => {
      const y0 = q.side > 0 ? N + ring + q.row * P.yardD + 2 : S - ring - q.row * P.yardD - 2 - len;
      drawSet(pen, P, g.flueHeightM, q, y0, y0 + len, setW, i % 2 === 0);
    });
  });
  // The flues of each group tied together by two beams, as a stack that tall needs (judgement).
  pen.with({ layer: 'standby', item, from }, () => {
    const tops = pos.filter((q) => q.top).sort((a, c) => a.side - c.side || a.row - c.row || a.x - c.x),
      z0 = P.genH + (g.levels - 1) * P.gantryH;
    let a = 0;
    tops.forEach((q, i) => {
      const next = tops[i + 1];
      if (next && next.side === q.side && next.row === q.row && next.x - q.x < P.pitch * 1.6) return;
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
}

// One standby set, q its place (setPositions), from y0 to y1, w wide. first: the first of two, with the transformer.
function drawSet(pen, P, flueM, q, y0, y1, w, first) {
  const z = q.lv * P.gantryH, zt = z + P.genH, d = q.side; // d: the way outwards, from the building
  const out = d > 0 ? y1 : y0, inn = d > 0 ? y0 : y1; // its outer and inner ends
  const across = (x0, x1, a, c, za, zb, m) => pen.box(x0, x1, Math.min(a, c), Math.max(a, c), za, zb, m);
  if (z > 0) pen.box(q.x - 0.4, q.x + w + 0.4, y0 - 0.5, y1 + 0.5, z - 0.35, z, 'steel');
  pen.box(q.x - 0.15, q.x + w + 0.15, y0, y1, z + 0.1, z + 0.95, 'tank');
  pen.box(q.x, q.x + w, y0 + 0.1, y1 - 0.1, z + 0.95, zt, 'genset');
  across(q.x + 0.15, q.x + w - 0.15, out - d * 2.2, out, zt, zt + 0.7, 'louvre'); // outlet hood
  across(q.x + 0.3, q.x + w - 0.3, inn + d * 0.1, inn - d * 0.35, z + 1.4, zt - 0.4, 'louvre'); // inlet
  across(q.x - 0.06, q.x + w + 0.06, inn + d * 5, inn + d * 7.4, z + 1.1, z + 3.3, 'door');
  if (q.top) {
    const a = inn + d * 1.6, c = inn + d * 7.4;
    pen.tube('y', Math.min(a, c), Math.max(a, c), q.x + w / 2, 1.1, zt + 0.75, 'silencer');
    pen.cyl(q.x + w / 2, inn + d * 1.2, 0.6, zt, flueM, 'flue');
  }
  if (q.lv === 0 && first) pen.cyl(q.x + w + (P.pitch - w) / 2, inn - d * 1.2, 0.22, 0, 1.1, 'bollard');
  if (P.trafo === 'yard' && q.lv === 0 && first) {
    const a = Math.min(out + d * 1.3, out + d * 3.3), c = Math.max(out + d * 1.3, out + d * 3.3);
    pen.box(q.x + w - 0.6, q.x + w + 1.6, a, c, 0.1, 2.3, 'trafo');
    pen.box(q.x + w + 1.6, q.x + w + 2.3, a + 0.2, c - 0.2, 0.3, 2, 'steel');
  }
}

// The two sprinkler tanks, the pump house and the tanker stand, where standbyYard found room for them.
function drawTanks(pen, { P, tag, from }, { spot, parked, turned }) {
  const item = pen.thing({
    name: `${tag}: sprinkler tanks and tanker stand`, kind: 'fuel', from,
    lines: [`${f0(P.sprinkler)} m² for tanks and pump house, ${f0(P.tankerBay)} m² for the tanker stand`],
  });
  if (!spot) return;
  pen.with({ layer: 'fuel', item, from }, () => {
    const { x, y, d } = spot;
    // A box from a to m along the yard and b to e away from the building.
    const put = (a, b, m, e, z, mat) => {
      if (turned) pen.box(x + b, x + e, y + a, y + m, 0, z, mat);
      else pen.box(x + a, x + m, Math.min(y + d * b, y + d * e), Math.max(y + d * b, y + d * e), 0, z, mat);
    };
    for (const a of [6, 16.5]) {
      const [cx, cy] = turned ? [x + 6, y + a] : [x + a, y + d * 6.5];
      pen.cyl(cx, cy, 9.5, 0, 8, 'fuelTank');
      pen.cyl(cx, cy, 8.4, 8, 8.35, 'silencer');
    }
    put(23, 3, 30, 9, 4, 'clad2');
    put(24, 2.85, 27, 3, 3, 'door');
    if (P.tankerBay > 0 && !turned && (parked || P.yardD >= 20)) {
      const t0 = y + d * 13, a = Math.min(t0, t0 + d * 5.5);
      pen.flat(x + 2, x + 21, a, a + 5.5, 'paving', 0.16);
      tanker(pen, x + 3, a + 1.4);
    }
  });
}

// The road round the building and the parking at the office end.
function drawPlotRoads(pen, { b, from, Lb, D, Hb, ring, W, S, N, park0, park1 }, { parked, keepM }, no) {
  const road = b.block.road, front = frontOf(b.building.supportStripM, D, Hb), east = Lb / 2;
  pen.with({ layer: 'roads', from: null }, () => {
    if (road.widthM > 0) {
      pen.ring(
        { x0: W - ring, x1: east + ring, y0: S - ring, y1: N + ring },
        { x0: W - road.clearM, x1: east + road.clearM, y0: S - road.clearM, y1: N + road.clearM }
      );
    }
    if (park1 - park0 > 12) {
      drawParking(
        pen, { x0: park0, x1: park1, y0: S, y1: N - keepM }, b.parking.spaces, no, from,
        { doorY: 0, apron: front.dock ? S + front.dock : null }
      );
    }
    if (parked) pen.flat(park0, park1, N - keepM, N, 'paving', 0.11);
  });
}

// The coolers the roof has no room for, in a yard at the far end.
function drawGroundCoolers(pen, { P, b, tag, from, D, ring, W, S, N }) {
  const hr = b.heatRejection, perCol = Math.max(1, Math.floor((D - 2) / (P.hrL + P.hrEnd)));
  const item = pen.thing({ name: `${tag}: coolers on the ground`, kind: 'cooling', from, lines: [`${plural(hr.onGround, 'unit')} of ${f1(P.hrMW)} MW`] });
  pen.with({ layer: 'roof', item, from }, () => {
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
