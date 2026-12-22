// The plant of the drawn site (siteScene.js): engines, turbines, fuel cells, batteries, tanks, the gas reception and the
// substations. sceneData.js (ARRANGEMENTS) says which drawing each arrangement comes from.

import { f0, f1, plural } from './sceneKit.js';
import { rectOf } from './siteGeometry.js';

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
export function tanker(pen, x, y) { // a 16.5 m articulated tanker, along x
  pen.box(x, x + 2.4, y, y + 2.5, 0.5, 3.4, 'cladMid');
  pen.box(x, x + 16, y + 0.3, y + 2.2, 0.5, 1.1, 'tank');
  pen.tube('x', x + 3.2, x + 16, y + 1.25, 2.3, 2.3, 'pipe');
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
export const ENGINE = Object.freeze({ L: 20.6, W: 4.5, pitch: 7.1, eh: 6.9, ehL: 19.4, aux: 21, tail: 8, aisle: 10.4 });
export const RENTED = Object.freeze({ L: 15.3, W: 3.4, pitch: 6, eh: 3.4, ehL: 12, aux: 12, tail: 4, aisle: 10 });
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
export const STRIP_M = 28;
export const evenly = (total, n) => Array.from({ length: n }, (_, i) => Math.round(((i + 1) * total) / n) - Math.round((i * total) / n));

// One building's engines, in the building's own frame. Returns what stands on each strip.
export function drawEngines(pen, tag, b, plan, i) {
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
    const p = host.pt([W, y0]), q = host.pt([-W, y0 + side * STRIP_M]), rect = rectOf(p, q);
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

// The front of a campus substation: the trench for the medium-voltage cables to the halls, with its draw pits, and the
// ground kept clear for one more transformer bay, fenced and marked out but empty, so it is never taken for plant the
// option has. halfW: half the width of a transformer's bund; mvY: the near side of the medium-voltage building.
function groundForLaterBay(pen, x0, x1, y0, y1, halfW, mvY) {
  const cx = x1 - 3.5;
  pen.box(cx - 0.9, cx + 0.9, y0 - 8.4, mvY - 0.2, 0, 0.18, 'kerb');
  for (let y = y0 + 2; y < mvY - 3; y += 18) pen.box(cx - 1.5, cx + 1.5, y, y + 3, 0, 0.4, 'bund');
  const a = x0 + 2, c = cx - 4, b = Math.max(y0 + 2, y1 - 26), d = y1 - 2;
  if (c - a < 12 || d - b < 14) return;
  const item = pen.thing({ name: 'Ground kept for a later transformer bay', kind: 'grid', lines: ['Empty: not part of the option or the building design', 'Judgement'] });
  pen.with({ item }, () => {
    const posts = Math.ceil((c - a) / 4);
    for (let i = 0; i <= posts; i++) {
      const x = a + ((c - a) * i) / posts;
      for (const y of [b, d]) pen.box(x - 0.06, x + 0.06, y - 0.06, y + 0.06, 0, 1.2, 'steel');
    }
    for (const [p, q, e, f] of [
      [a, c, b - 0.03, b + 0.03], [a, c, d - 0.03, d + 0.03], [a - 0.03, a + 0.03, b, d], [c - 0.03, c + 0.03, b, d],
    ]) for (const z of [0.55, 1.1]) {
      pen.box(p, q, e, f, z, z + 0.08, 'bollard');
    }
    const n = c - a >= 2 * (2 * halfW + 5) ? 2 : 1, ym = (b + d) / 2;
    for (let i = 0; i < n; i++) {
      const x = a + ((c - a) * (i + 0.5)) / n;
      for (const [p, q, e, f] of [[-halfW, halfW, -6, -5.8], [-halfW, halfW, 5.8, 6], [-halfW, -halfW + 0.2, -6, 6], [halfW - 0.2, halfW, -6, 6]]) {
        pen.flat(x + p, x + q, ym + e, ym + f, 'line', 0.16);
      }
    }
  });
}

// A substation compound of w × h metres: open-air (AIS) or indoor switchgear (GIS). ehv: 220 to 400 kV.
// Transformers stand with open gaps between them, not fire walls (the owner, 2026-12-19, OPEN-QUESTIONS 322 (c)): IEC
// 61936-1 asks for 10 m between oil transformers of 20,000 to 45,000 L and 15 m above; the oil volume is a judgement
// (110 to 150 kV grid transformers in the first band, 220 to 400 kV in the second).
const TRAFO_GAP_M = (ehv) => (ehv ? 15 : 10);
export function substation(w, h, { gis = false, transformers = 3, ehv = false } = {}) {
  const draw = (pen) => {
    drawSubstationFence(pen, w, h);
    (gis ? drawIndoorSubstation : drawOpenAirSubstation)(pen, w, h, transformers, ehv);
  };
  return { w, h, draw, topM: gis ? 14.5 : ehv ? 13 : 11, arr: gis ? 'substationGis' : 'substationAis' };
}

// The ground, the fence with its shut gate, the lighting and the road inside the fence.
function drawSubstationFence(pen, w, h) {
  const gate = w * 0.12;
  pen.flat(0, w, 0, h, 'gravel', 0.12);
  pen.fence(0.5, w - 0.5, 0.5, h - 0.5, 2.8, [gate, gate + 6]);
  for (const [a, c, d, e] of [
    [0.5, gate, 0.5, 0.6], [gate + 6, w - 0.5, 0.5, 0.6], [0.5, w - 0.5, h - 0.6, h - 0.5], [0.5, 0.6, 0.5, h - 0.5],
    [w - 0.6, w - 0.5, 0.5, h - 0.5],
  ]) for (const z of [0.4, 2.7]) {
    pen.box(a, c, d, e, z, z + 0.12, 'screen');
  }
  for (const x of [gate, gate + 6]) pen.box(x - 0.2, x + 0.2, 0.35, 0.75, 0, 3, 'steel');
  for (const z of [0.3, 1.4, 2.5]) pen.box(gate + 0.2, gate + 5.8, 0.5, 0.6, z, z + 0.12, 'steel');
  for (let i = 1; i < 8; i++) pen.box(gate + i * 0.75 - 0.04, gate + i * 0.75 + 0.04, 0.5, 0.6, 0.3, 2.6, 'steel');
  pen.flat(gate, gate + 6, 0, 2.2, 'asphalt', 0.15);
  for (let y = 20; y < h - 12; y += 28) for (const x of [1.4, w - 1.4]) {
    pen.cyl(x, y, 0.2, 0, 8, 'steel');
    pen.box(x - 0.5, x + 0.5, y - 0.2, y + 0.2, 8, 8.2, 'steel');
  }
  pen.ring({ x0: 2, x1: w - 2, y0: 2, y1: h - 2 }, { x0: 6.5, x1: w - 6.5, y0: 6.5, y1: h - 6.5 }, 'asphalt', 0.14);
}

// Indoor switchgear: the switchgear hall at the back, the transformers in front of it, then the medium-voltage building.
function drawIndoorSubstation(pen, w, h, transformers, ehv) {
  const hallL = Math.min(ehv ? 113 : 55, w - 18), hallD = ehv ? 28 : 19, hallH = ehv ? 14.5 : 12, cx = w / 2;
  const hall0 = h - 8 - hallD; // the hall's near side
  // Transformers (9.2 m wide with their radiators) in as many rows as keep the gap; where the compound is too shallow, one row, closer.
  const gap = TRAFO_GAP_M(ehv), unit = 9.2, rowP = Math.max(17, 6.6 + gap), front = h - 8 - hallD - 23.5;
  const fit = Math.max(1, Math.floor((w - 16 + gap) / (unit + gap))), deep = Math.ceil(transformers / fit),
    rows = front - (deep - 1) * rowP >= 34.5 ? deep : 1, per = Math.ceil(transformers / rows),
    step = Math.min(unit + gap, (w - 18) / per), x0 = cx - (per * step) / 2;
  drawSwitchgearHall(pen, cx - hallL / 2, hall0, h, hallL, hallD, hallH);
  // The transformers stand 12 m from the switchgear hall and the medium-voltage building 8 m from them; what the compound
  // has beyond that takes the cables out and is marked out for a later transformer bay (judgement: the drawings give the
  // buildings, not the space between).
  const halfW = Math.min(5.6, step / 2 - 0.6), ty = Math.max(24 + 2, hall0 - 12 - 11.5),
    mvY = Math.max(8, ty - (rows - 1) * rowP - 0.5 - 8 - 16), mvL = Math.min(54, w - 18);
  if (mvY > 26) {
    pen.flat(6.5, w - 6.5, mvY - 9, mvY - 4, 'asphalt', 0.15);
    groundForLaterBay(pen, 9, w - 9, 9, mvY - 11.5, halfW, mvY);
  }
  kiosk(pen, cx - mvL / 2, cx + mvL / 2, mvY, mvY + 16, 6, 'clad2', 1);
  pen.box(cx - mvL / 2 - 0.05, cx + mvL / 2 + 0.05, mvY - 0.05, mvY + 16.05, 0, 0.7, 'plinth');
  for (let t = 0; t < transformers; t++) {
    const row = Math.floor(t / per), x = x0 + (t % per) * step + step / 2, y = ty - row * rowP, last = row === rows - 1;
    pen.flat(x - halfW, x + halfW, y - 0.5, y + 11.5, 'concrete', 0.16);
    walls(pen, x - halfW, x + halfW, y - 0.5, y + 11.5, 0.3, 0.8);
    gridTrafo(pen, x, y + 5.5, 5.2, 6.6, 4.6);
    // cable trenches, past the other row
    for (const [a, c, e] of [[mvY + 16.2, y - 0.5, last ? 0 : -halfW - 0.9], [y + 11.5, hall0 - 0.2, row ? halfW + 0.9 : 0]]) {
      if (c - a > 1) pen.box(x + e - 0.6, x + e + 0.6, a, c, 0, 0.18, 'kerb');
    }
    for (let k = -1; k <= 1; k++) pen.cyl(x + (row ? halfW + 0.9 : 0) + k * 1.5, hall0 - 1.6, 0.35, 0, 3.6, 'insulator'); // cable ends
  }
  if (hall0 - ty > 20) pen.flat(6.5, w - 6.5, ty + 13, ty + 17, 'asphalt', 0.15);
  for (const [a, c] of [[7.5, 7.5], [w - 7.5, 7.5], [7.5, h - 7.5], [w - 7.5, h - 7.5]]) pen.cyl(a, c, 0.3, 0, hallH + 6, 'steel');
  pen.cyl(w - 9.5, ty + 5, 4, 0, 0.9, 'bund'); // oil separator
}

// The switchgear hall, 8 m inside the back of a compound h deep: base, pale walls with dark joints, high louvres, a goods
// door, vents on the roof.
function drawSwitchgearHall(pen, x0, y0, h, L, D, H) {
  pen.box(x0, x0 + L, y0, h - 8, 0, H, 'gis');
  pen.box(x0 - 0.1, x0 + L + 0.1, y0 - 0.1, h - 7.9, 0, 1.2, 'plinth');
  pen.box(x0 - 0.15, x0 + L + 0.15, y0 - 0.15, h - 7.85, H - 0.6, H + 0.5, 'cladAnth');
  pen.box(x0 + 0.4, x0 + L - 0.4, y0 + 0.4, h - 8.4, H + 0.5, H + 0.55, 'roofing');
  const bays = Math.max(3, Math.round(L / 6));
  for (let i = 0; i < bays; i++) {
    const x = x0 + ((i + 0.5) * L) / bays;
    pen.box(x - 1.6, x + 1.6, y0 - 0.12, h - 7.88, H - 3.6, H - 1.6, 'louvre');
    if (i) pen.box(x0 + (i * L) / bays - 0.15, x0 + (i * L) / bays + 0.15, y0 - 0.12, h - 7.88, 1.2, H - 0.6, 'cladMid');
    if (i % 2) pen.cyl(x, h - 8 - D / 2, 1.4, H + 0.55, H + 1.5, 'screen');
  }
  pen.box(x0 + L - 0.1, x0 + L + 0.15, y0 + 3, y0 + 8, 0.1, 5.5, 'door');
}

// Open-air switchgear: the control building and the transformers at the front, then the bays under two sets of busbars.
function drawOpenAirSubstation(pen, w, h, transformers, ehv) {
  const cb = ehv ? [48, 24, 7] : [22, 10, 5], pitch = ehv ? 20 : 14; // the control building's length, depth and height; the bays' pitch
  const bays = Math.max(2, Math.min(14, Math.floor((w - 30) / pitch))), bx0 = (w - bays * pitch) / 2, yT = 9;
  const hz = ehv ? 8 : 5.6, gantryH = ehv ? 13 : 11; // the height of the busbars, and of the line gantries
  const y1 = yT + (ehv ? 30 : 22), dep = h - 10 - y1, at = (f) => y1 + dep * f; // at: a share of the way from the front of the bays to the back
  const phase = [-1, 0, 1].map((p) => p * (ehv ? 5 : 3.2) * 0.85), busY = (y, p) => y + phase[p] * 0.8;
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
  for (const y of [at(0.36), at(0.52)]) for (let p = 0; p < 3; p++) {
    pen.tube('x', bx0, bx0 + bays * pitch, busY(y, p), 0.4, hz, 'steel');
    for (let b = 0; b <= bays; b++) {
      pen.cyl(bx0 + b * pitch, busY(y, p), 0.4, 0, hz - 2.4, 'steel');
      pen.cyl(bx0 + b * pitch, busY(y, p), 0.7, hz - 2.4, hz, 'insulator');
    }
  }
  for (let b = 0; b < bays; b++) {
    const x = bx0 + (b + 0.5) * pitch, half = pitch * 0.44;
    for (let p = 0; p < 3; p++) {
      for (const [f, kind] of [[0.05, 'isolator'], [0.13, 'instrument'], [0.21, 'breaker'], [0.66, 'breaker'], [0.74, 'instrument'], [0.82, 'isolator']]) {
        drawSwitchgear(pen, kind, x + phase[p], at(f), hz);
      }
      pen.tube('y', at(0.05), at(0.92), x + phase[p], 0.22, hz + 1.6, 'steel');
    }
    for (const y of [at(0.92), at(0) - 1.5]) drawLineGantry(pen, x, y, half, gantryH, phase, hz);
    if (b % 2 === 0) pen.box(x + half + 0.4, x + half + 3, at(0.275) + 4.6, at(0.275) + 8.6, 0, 2.8, 'clad2'); // relay kiosk
  }
  for (const f of [0.275, 0.59]) pen.flat(6.5, w - 6.5, at(f), at(f) + 4, 'asphalt', 0.15);
  for (const f of [0.17, 0.44, 0.7]) pen.box(bx0 - 4, bx0 + bays * pitch, at(f) - 0.5, at(f) + 0.5, 0, 0.18, 'kerb'); // cable trenches
  pen.box(bx0 - 4.6, bx0 - 3.6, yT + cb[1], at(0.7), 0, 0.18, 'kerb');
  for (const [a, c] of [[7.6, 7.6], [w - 7.6, 7.6], [7.6, h - 7.6], [w - 7.6, h - 7.6]]) pen.cyl(a, c, 0.35, 0, gantryH + 9, 'steel'); // lightning masts
  kiosk(pen, 9, 9 + cb[0], yT, yT + cb[1], cb[2], 'clad2', 1);
  pen.box(8.9, 9.1 + cb[0], yT - 0.1, yT + cb[1] + 0.1, 0, 0.8, 'plinth');
}

// One phase of a bay's equipment at (x, y), under busbars hz high. An isolator: two posts and its blade.
function drawSwitchgear(pen, kind, x, y, hz) {
  if (kind === 'breaker') {
    pen.box(x - 0.5, x + 0.5, y - 1.6, y + 1.6, 0, 1.6, 'steel');
    pen.cyl(x, y - 1, 0.6, 1.6, hz - 1, 'insulator');
    pen.cyl(x, y + 1, 0.6, 1.6, hz - 1, 'insulator');
    return;
  }
  const foot = kind === 'instrument' ? 2.2 : 2.8;
  pen.cyl(x, y, 0.45, 0, foot, 'steel');
  pen.cyl(x, y, kind === 'instrument' ? 0.9 : 0.6, foot, hz - 0.6, 'insulator');
  if (kind === 'isolator') {
    pen.cyl(x, y + 2.6, 0.45, 0, 2.8, 'steel');
    pen.cyl(x, y + 2.6, 0.6, 2.8, hz - 0.6, 'insulator');
    pen.tube('y', y, y + 2.6, x, 0.25, hz - 0.45, 'steel');
  }
}

// A line gantry: lattice legs drawn as pairs of posts, a beam of two chords, the lines coming down.
function drawLineGantry(pen, x, y, half, H, phase, hz) {
  for (const e of [-half, half]) {
    for (const c of [0, 1.1]) pen.box(x + e - 0.15, x + e + 0.15, y + c, y + c + 0.3, 0, H, 'steel');
    for (const z of [H * 0.33, H * 0.66]) pen.box(x + e - 0.1, x + e + 0.1, y, y + 1.4, z, z + 0.2, 'steel');
  }
  for (const [c, z] of [[0, H - 1.2], [1.1, H - 1.2], [0, H - 0.3], [1.1, H - 0.3]]) {
    pen.box(x - half, x + half, y + c, y + c + 0.3, z, z + 0.25, 'steel');
  }
  for (const p of phase) {
    pen.cyl(x + p, y + 0.7, 0.4, H - 2.8, H - 1.2, 'insulator');
    pen.cyl(x + p, y + 0.7, 0.16, hz + 1.5, H - 2.8, 'steel');
  }
}

export function plainBlock(w, h, heightM, mat = 'plain') {
  return { w: w + 4, h: h + 4, topM: heightM, arr: 'plain', draw: (pen) => {
    pen.flat(0, w + 4, 0, h + 4, 'gravel', 0.12);
    pen.fence(0, w + 4, 0, h + 4, 2.4);
    pen.box(2, w + 2, 2, h + 2, 0, heightM, mat);
  } };
}
