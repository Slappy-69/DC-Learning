// The landscape of the site in 3D (owner, 2026-12-21: "a well thought out campus that looks like something it would've
// built"). A finishing step on a drawn scene, after its roads are joined (roadNet.js): road markings, kerbs, footpaths and
// lamps, the security fence and the entrance, planting, reeds at the ponds, and generic land round the site.
//
// It moves nothing and counts nothing: it reads the parts already drawn and works only on the ground they leave. What it
// adds is kept apart from them: scene.land (inside the red line) and scene.around (outside it, for show only: not the real
// surroundings). Pure: no page, no three.js. Every dimension here is a judgement unless it says otherwise.

// Surface colours of the landscape's own parts. Trees carry a tint each (part.c).
export const LAND_MAT = Object.freeze({
  grass: 0x93a27a, campus: 0x9ba982, bank: 0x8b9a70, water: 0x566d70, asphalt: 0x6c7074, concrete: 0xacacaa, gravel: 0xa5a5a1, kerb: 0xb9bab5, // the scene's own ground, a little deeper than on the plan
  leaf: 0xffffff, reed: 0x93a062, shore: 0xa39a78, path: 0xb7b1a2, dash: 0xf0f0ea, dashS: 0xf0f0ea, mark: 0xecece6, pole: 0x6d757a, lamp: 0xe9ecec,
  verge: 0x9db07a, hedge: 0x64774d, road: 0x74777a, barn: 0x8f9a93, barnRoof: 0x6e7672, house: 0xcbbda4, tile: 0x8c5f4b, boom: 0xc8452f, gateM: 0x55606a, booth: 0xdde1e2, boothGlass: 0x4b6577, meadow: 0x8f9a6c, bed: 0x7b7a64, securityFence: 0x3b444a,
});
export const AROUND_NOTE = 'The fields, hedges, farms and public road outside the red line are for show. They are not the real surroundings, and nothing is worked out from them. Planting, lamps, fences and the gatehouse are drawn as an example only.';

const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const smooth = (t) => t * t * (3 - 2 * t);
// Smooth noise from 0 to 1, about one hill for each `size` metres.
const noise = (x, y, size, seed = 0) => {
  const u = x / size + seed * 17.3, v = y / size - seed * 9.1, i = Math.floor(u), j = Math.floor(v), a = smooth(u - i), b = smooth(v - j);
  return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b;
};
const inRing = (ring, x, y) => {
  let v = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[j];
    if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) v = !v;
  }
  return v;
};
const toSeg = (x, y, a, b) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy);
};
const toRing = (ring, x, y) => { let d = Infinity; for (let i = 0; i < ring.length; i++) d = Math.min(d, toSeg(x, y, ring[i], ring[(i + 1) % ring.length])); return d; };

// ---- Ponds ------------------------------------------------------------------------------------------------------------

// Natural outlines, each fitted to a square of side 1 about (0, 0): a pond is one of them, stretched to its land.
export const BLOBS = Object.freeze([[0.16, 0.4, 0.1, 2.1, 0.05, 1], [0.2, 2.9, 0.07, 0.4, 0.06, 4], [0.11, 5.1, 0.13, 3.3, 0.04, 2.2], [0.18, 1.7, 0.09, 5.2, 0.05, 0.3]].map(([a, p, b, q, c, r]) => {
  const pts = Array.from({ length: 44 }, (_, i) => {
    const t = (i / 44) * 2 * Math.PI, R = 1 + a * Math.sin(2 * t + p) + b * Math.sin(3 * t + q) + c * Math.sin(5 * t + r);
    return [R * Math.cos(t), R * Math.sin(t)];
  });
  const xs = pts.map((s) => s[0]), ys = pts.map((s) => s[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return pts.map(([x, y]) => [(x - x0) / (x1 - x0) - 0.5, (y - y0) / (y1 - y0) - 0.5]);
}));
const blobOf = (r) => Math.floor(hash(Math.round(r.x0), Math.round(r.y0)) * 4) % 4;
const BANK = 5; // m: the grass bank round the water

// The water a pond holds on its land, m².
export function pondWaterM2(r) {
  const b = BLOBS[blobOf(r)]; let a = 0; b.forEach(([x, y], i) => { const [u, v] = b[(i + 1) % b.length]; a += x * v - u * y; });
  return (Math.abs(a) / 2) * (r.x1 - r.x0 - 2 * BANK) * (r.y1 - r.y0 - 2 * BANK);
}

// One pond on its w × h land with its middle at (x, y), drawn by siteScene.js: a bank and the water, one natural outline.
export function drawPond(pen, [x, y], w, h) {
  const s = `blob${blobOf({ x0: x - w / 2, y0: y - h / 2 })}`;
  pen.add(s, 'bank', x, y, 0.01, w, h, 0.07); pen.add(s, 'water', x, y, 0.1, w - 2 * BANK, h - 2 * BANK, 0.06);
}

// ---- The ground, as cells ---------------------------------------------------------------------------------------------

const CELL = 2; // m
const OUT = 1, ROAD = 2, HARD = 4, SOLID = 8, KEEP = 16;

class Ground {
  constructor(parts, ring, noGo) {
    const xs = ring.map((q) => q[0]), ys = ring.map((q) => q[1]);
    this.ring = ring; this.x0 = Math.min(...xs) - CELL; this.y0 = Math.min(...ys) - CELL;
    this.nx = Math.ceil((Math.max(...xs) - this.x0) / CELL) + 1; this.ny = Math.ceil((Math.max(...ys) - this.y0) / CELL) + 1;
    this.use = new Uint8Array(this.nx * this.ny); this.roads = []; this.bins = new Map();
    // Outside the ring: row by row, between the crossings.
    for (let j = 0; j < this.ny; j++) {
      const y = this.y0 + (j + 0.5) * CELL, xs2 = [];
      for (let i = 0, k = ring.length - 1; i < ring.length; k = i++) { const [ax, ay] = ring[i], [bx, by] = ring[k]; if ((ay > y) !== (by > y)) xs2.push(((bx - ax) * (y - ay)) / (by - ay) + ax); }
      xs2.sort((a, b) => a - b);
      for (let i = 0, k = 0; i < this.nx; i++) { const x = this.x0 + (i + 0.5) * CELL; while (k < xs2.length && xs2[k] <= x) k++; if (k % 2 === 0) this.use[i + j * this.nx] = OUT; }
    }
    for (const r of noGo) for (let j = 0; j < this.ny; j++) for (let i = 0; i < this.nx; i++) if (inRing(r, this.x0 + (i + 0.5) * CELL, this.y0 + (j + 0.5) * CELL)) this.use[i + j * this.nx] |= KEEP;
    for (const p of parts) {
      if (p.m === 'mesh' || p.m === 'line' || p.z > 8) continue;
      if (p.l === 'roads' && p.m === 'asphalt') { this.road(p); continue; }
      if (p.m === 'campus' || p.m === 'grass') continue;
      this.mark(p, p.m === 'water' || p.m === 'bank' ? HARD : p.z + p.dz > 0.6 ? SOLID : HARD);
    }
  }

  mark(p, bit) {
    const c = Math.cos(p.a || 0), s = Math.sin(p.a || 0), hx = p.dx / 2 + 0.5, hy = p.dy / 2 + 0.5, rx = Math.abs(c) * hx + Math.abs(s) * hy, ry = Math.abs(s) * hx + Math.abs(c) * hy;
    const i0 = Math.max(0, Math.floor((p.x - rx - this.x0) / CELL)),
      i1 = Math.min(this.nx - 1, Math.floor((p.x + rx - this.x0) / CELL)),
      j0 = Math.max(0, Math.floor((p.y - ry - this.y0) / CELL)),
      j1 = Math.min(this.ny - 1, Math.floor((p.y + ry - this.y0) / CELL));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const dx = this.x0 + (i + 0.5) * CELL - p.x, dy = this.y0 + (j + 0.5) * CELL - p.y;
      if (Math.abs(dx * c + dy * s) <= hx + CELL / 2 && Math.abs(-dx * s + dy * c) <= hy + CELL / 2) this.use[i + j * this.nx] |= bit;
    }
  }

  // Roads are also kept exactly, for lines that must sit in the middle of them.
  road(p) {
    this.mark(p, ROAD); const c = Math.cos(p.a || 0), s = Math.sin(p.a || 0), q = { x: p.x, y: p.y, dx: p.dx, dy: p.dy, a: p.a || 0, c, s, hx: p.dx / 2, hy: p.dy / 2 }; this.roads.push(q);
    const rx = Math.abs(c) * q.hx + Math.abs(s) * q.hy, ry = Math.abs(s) * q.hx + Math.abs(c) * q.hy;
    for (let j = Math.floor((p.y - ry) / 40); j <= Math.floor((p.y + ry) / 40); j++) for (let i = Math.floor((p.x - rx) / 40); i <= Math.floor((p.x + rx) / 40); i++) {
      const k = `${i},${j}`, b = this.bins.get(k);
      if (b) b.push(q); else this.bins.set(k, [q]);
    }
  }

  onRoad(x, y) {
    const b = this.bins.get(`${Math.floor(x / 40)},${Math.floor(y / 40)}`);
    return !!b && b.some((q) => {
      const dx = x - q.x, dy = y - q.y;
      return Math.abs(dx * q.c + dy * q.s) <= q.hx + 1e-6 && Math.abs(-dx * q.s + dy * q.c) <= q.hy + 1e-6;
    });
  }

  at(x, y) { const i = Math.floor((x - this.x0) / CELL), j = Math.floor((y - this.y0) / CELL); return i < 0 || j < 0 || i >= this.nx || j >= this.ny ? OUT : this.use[i + j * this.nx]; }

  // Metres from each cell to the nearest cell with one of the bits (two passes, near enough for planting).
  far(bits) {
    const { nx, ny, use } = this, d = new Float32Array(nx * ny), D = CELL * Math.SQRT2;
    for (let k = 0; k < d.length; k++) d[k] = use[k] & bits ? 0 : 1e6;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = i + j * nx;
      let m = d[k];
      if (!m) continue;
      if (i) m = Math.min(m, d[k - 1] + CELL);
      if (j) {
        m = Math.min(m, d[k - nx] + CELL);
        if (i) m = Math.min(m, d[k - nx - 1] + D);
        if (i < nx - 1) m = Math.min(m, d[k - nx + 1] + D);
      }
      d[k] = m;
    }
    for (let j = ny - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) {
      const k = i + j * nx;
      let m = d[k];
      if (!m) continue;
      if (i < nx - 1) m = Math.min(m, d[k + 1] + CELL);
      if (j < ny - 1) {
        m = Math.min(m, d[k + nx] + CELL);
        if (i < nx - 1) m = Math.min(m, d[k + nx + 1] + D);
        if (i) m = Math.min(m, d[k + nx - 1] + D);
      }
      d[k] = m;
    }
    return (x, y) => { const i = Math.floor((x - this.x0) / CELL), j = Math.floor((y - this.y0) / CELL); return i < 0 || j < 0 || i >= nx || j >= ny ? 0 : d[i + j * nx]; };
  }

  // Whether a turned rectangle (middle, half sizes along and across the direction) is free ground.
  free(x, y, t, hl, hw, bits = OUT | ROAD | HARD | SOLID | KEEP) {
    for (let a = -hl; a <= hl + 1e-6; a += Math.min(1.5, hl)) for (let b = -hw; b <= hw + 1e-6; b += Math.min(1.5, hw)) {
      if (this.at(x + a * t[0] - b * t[1], y + a * t[1] + b * t[0]) & bits) return false;
    }
    return true;
  }
}

// ---- Parts --------------------------------------------------------------------------------------------------------------

const adder = (out, l) => (s, m, x, y, z, dx, dy, dz, a = 0, c = null, layer = l) => {
  const p = { s, m, x, y, z, dx, dy, dz, a, l: layer, i: -1, from: null, to: null };
  if (c != null) p.c = c;
  out.push(p);
};
// Tree tints: broad-leaved greens (a few turning yellow), and darker conifers.
const LEAF = [0x6a8450, 0x748c56, 0x5e7a4a, 0x7c915c, 0x6b8049, 0x8a955f], FIR = [0x46624a, 0x405a45, 0x4e6a52];
function tree(add, x, y, seed, { big = 1, fir = 0.12, layer } = {}) {
  const r = hash(seed, 3), t = hash(seed, 8), a = r * 6.28;
  if (t < fir) { const h = (10 + 6 * r) * big; add('fir', 'leaf', x, y, 0, h * 0.42, h * 0.42, h, a, FIR[Math.floor(r * 3) % 3], layer); return; }
  const tall = t > 0.68, h = (tall ? 10 + 5 * r : 7.5 + 4.5 * r) * big, w = h * (tall ? 0.6 : 0.88);
  add(tall ? 'ash' : 'oak', 'leaf', x, y, 0, w, w * (0.88 + 0.2 * t), h, a, LEAF[Math.floor(hash(seed, 21) * 6) % 6], layer);
}
const shrub = (add, x, y, seed, layer) => {
  const r = hash(seed, 4), w = 2.2 + 2 * r;
  add('shrub', 'leaf', x, y, 0, w, w * 0.9, 1.2 + 1.3 * r, r * 6.28, LEAF[Math.floor(hash(seed, 5) * 5) % 5], layer);
};

// ---- Roads: centre lines, edges, give-way lines, kerbs, rounded corners, footpaths, lamps -----------------------------------

const AVENUE_M = 14; // m between the avenue's trees
// lots: the car parks, whose aisles take no road markings, lamps or crossings.
function dressRoads(G, add, avenues, lots) {
  const inLot = (p) => lots.some((q) => Math.abs(p[0] - q.x) < q.dx / 2 + 0.5 && Math.abs(p[1] - q.y) < q.dy / 2 + 0.5);
  const body = G.far(SOLID);
  const done = new Map(), runs = [], fillets = [];
  // Rounded corners where two roads meet at a right angle: three sides of the point are road and the fourth is open.
  const flat = G.roads.filter((q) => Math.abs(q.s) < 1e-6 || Math.abs(q.c) < 1e-6).map((q) => {
    const t = Math.abs(q.s) > 0.5, hx = t ? q.hy : q.hx, hy = t ? q.hx : q.hy;
    return { x0: q.x - hx, x1: q.x + hx, y0: q.y - hy, y1: q.y + hy };
  });
  const seen = new Set();
  for (const a of flat) for (const b of flat) {
    if (a === b || a.x0 > b.x1 + 0.1 || b.x0 > a.x1 + 0.1 || a.y0 > b.y1 + 0.1 || b.y0 > a.y1 + 0.1) continue;
    for (const x of [a.x0, a.x1]) for (const y of [b.y0, b.y1]) {
      const key = `${Math.round(x)},${Math.round(y)}`; if (seen.has(key)) continue; seen.add(key);
      const quads = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => G.onRoad(x + i, y + j)), open = quads.indexOf(false);
      if (open < 0 || quads.filter(Boolean).length !== 3) continue;
      const i = open === 0 || open === 3 ? 1 : -1, j = open < 2 ? 1 : -1;
      for (const r of [8, 5]) {
        if (G.free(x + (i * (r + 1)) / 2, y + (j * (r + 1)) / 2, [1, 0], r / 2 - 1, r / 2 - 1)) {
          add('fillet', 'asphalt', x + (i * r) / 2, y + (j * r) / 2, 0.03, r, r, 0.09, (open * Math.PI) / 2);
          fillets.push([Math.min(x, x + i * r), Math.min(y, y + j * r), Math.max(x, x + i * r), Math.max(y, y + j * r)]);
          break;
        }
      }
    }
  }
  // Stretches of a line, sampled every metre, where the test holds.
  const stretch = (L, ok, min, fn) => {
    let s = null;
    for (let t = -L / 2 + 0.5; t <= L / 2 + 0.5; t += 1) {
      const v = t <= L / 2 && ok(t);
      if (v && s == null) s = t;
      if (!v && s != null) { if (t - 1 - s >= min) fn(s - 0.5, t - 0.5); s = null; }
    }
  };
  // A gap of up to 3 m between two roads side by side is paved: a sliver of grass there would never be built.
  for (const q of [...G.roads]) {
    const lng = q.dx >= q.dy, t = lng ? [q.c, q.s] : [-q.s, q.c], n = [-t[1], t[0]], L = lng ? q.dx : q.dy, W = lng ? q.dy : q.dx; if (L < 12) continue;
    for (const side of [1, -1]) {
      stretch(L, (d) => {
        const at = (o) => [q.x + t[0] * d + n[0] * side * (W / 2 + o), q.y + t[1] * d + n[1] * side * (W / 2 + o)];
        return !G.onRoad(...at(0.3)) && [1, 2, 3].some((o) => G.onRoad(...at(o))) && !(G.at(...at(0.5)) & (SOLID | OUT));
      }, 6, (a, b) => {
        const d = (a + b) / 2, o = W / 2 + 1.5,
          p = { x: q.x + t[0] * d + n[0] * side * o, y: q.y + t[1] * d + n[1] * side * o, dx: b - a, dy: 3.2, a: Math.atan2(t[1], t[0]) };
        add('box', 'asphalt', p.x, p.y, 0.02, p.dx, p.dy, 0.08, p.a);
        G.road(p);
      });
    }
  }
  const round = (x, y) => fillets.some((f) => x > f[0] - 0.3 && x < f[2] + 0.3 && y > f[1] - 0.3 && y < f[3] + 0.3);
  for (const q of G.roads) {
    const lng = q.dx >= q.dy, t = lng ? [q.c, q.s] : [-q.s, q.c], n = [-t[1], t[0]], L = lng ? q.dx : q.dy, W = lng ? q.dy : q.dx; if (W > 14 || W < 3.5 || L < 12) continue;
    const at = (d, o) => [q.x + t[0] * d + n[0] * o, q.y + t[1] * d + n[1] * o], ang = Math.atan2(t[1], t[0]);
    // A kerb wherever the road's edge is the edge of the hard ground.
    for (const side of [1, -1]) {
      stretch(L, (d) => {
        const p = at(d, side * (W / 2 + 0.5)), k = at(d, side * (W / 2 + 1.2));
        return !G.onRoad(...p) && !round(...p) && !(G.at(...k) & (HARD | SOLID | OUT));
      }, 3, (a, b) => { const p = at((a + b) / 2, side * (W / 2 + 0.12)); add('box', 'kerb', p[0], p[1], 0.02, b - a, 0.28, 0.16, ang); });
    }
    if (W < 5.5) continue;
    stretch(L, (d) => {
      if (G.onRoad(...at(d, W / 2 + 0.8)) || G.onRoad(...at(d, -W / 2 - 0.8)) || inLot(at(d, 0))) return false;
      // two roads drawn over each other get one line
      const p = at(d, 0), k = `${Math.round(p[0] / 2)},${Math.round(p[1] / 2)},${Math.abs(t[0]) > 0.7 ? 0 : 1}`;
      if (done.has(k) && done.get(k) !== q) return false;
      done.set(k, q);
      return true;
    }, 6, (a, b) => {
      const p = at((a + b) / 2, 0), main = W >= 9.5; runs.push({ p, t, n, L: b - a, W, main });
      if (b - a > 14) add('box', 'dash', p[0], p[1], 0.1, b - a - 5, 0.16, 0.075, ang);
      if (main) for (const o of [1, -1]) { const e = at((a + b) / 2, o * (W / 2 - 0.45)); add('box', 'mark', e[0], e[1], 0.1, b - a, 0.12, 0.072, ang); }
      // Give way where this road ends on another one that carries on both ways.
      for (const [e, o] of [[a, -1], [b, 1]]) {
        const cross = [1, -1].every((k) => G.onRoad(...at(e + o * 3.5, k * (W / 2 + 4)))); if (!cross) continue;
        const on = G.onRoad(...at(e + o * 17, 0)); if (on && (main || Math.abs(t[0]) > 0.7)) continue;
        const g = at(e - o * 0.6, 0); add('box', 'dashS', g[0], g[1], 0.1, 0.4, W - 0.8, 0.078, ang);
      }
    });
  }
  // The avenues: evenly spaced trees both sides and a footpath along one. With none named by the layout, the main roads.
  const ways = avenues.length ? avenues.map(([a, b, W]) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / (L || 1), (b[1] - a[1]) / (L || 1)];
    return { p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], t, n: [-t[1], t[0]], L, W };
  }) : runs.filter((r) => r.main && r.L > 50);
  let k = 0;
  for (const r of ways) for (const side of [1, -1]) {
    const at = (d, o) => [r.p[0] + r.t[0] * d + r.n[0] * o * side, r.p[1] + r.t[1] * d + r.n[1] * o * side], ang = Math.atan2(r.t[1], r.t[0]);
    if (side > 0) {
      stretch(r.L, (d) => [1.8, 3.2].every((o) => !(G.at(...at(d, r.W / 2 + o)) & (OUT | HARD | SOLID | KEEP))
        && !G.onRoad(...at(d, r.W / 2 + o))), 10, (a, b) => {
        const p = at((a + b) / 2, r.W / 2 + 2.3);
        add('box', 'path', p[0], p[1], 0.02, b - a, 1.8, 0.09, ang);
        G.mark({ x: p[0], y: p[1], dx: b - a, dy: 0.8, a: ang }, KEEP);
      });
    }
    for (let d = -r.L / 2 + 7; d < r.L / 2 - 6; d += AVENUE_M) for (const o of side > 0 ? [6.2, 5.2] : [5.5, 3.8]) {
      const p = at(d, r.W / 2 + o);
      if (body(...p) < 6 || !G.free(p[0], p[1], r.t, 1.5, 1.5)) continue;
      k++;
      const h = 10.5 + 1.5 * hash(k, 1);
      add('oak', 'leaf', p[0], p[1], 0, 7.6, 7.6, h, hash(k, 2) * 6, LEAF[k % 2 ? 0 : 2], 'land');
      G.mark({ x: p[0], y: p[1], dx: 7, dy: 7 }, KEEP);
      break;
    }
  }
  // Lamp columns, 8 m, about every 34 m on one side of each road.
  for (const r of runs) {
    if (r.L < 24) continue;
    const c = Math.max(1, Math.round(r.L / 34));
    for (let i = 0; i < c; i++) for (const side of [-1, 1]) {
      const d = ((i + 0.5) / c - 0.5) * r.L, o = side * (r.W / 2 + 1), x = r.p[0] + r.t[0] * d + r.n[0] * o,
        y = r.p[1] + r.t[1] * d + r.n[1] * o;
      if (G.at(x + r.n[0] * side * 0.8, y + r.n[1] * side * 0.8) & (HARD | SOLID | OUT)) continue;
      add('post', 'pole', x, y, 0, 0.18, 0.18, 8);
      add('box', 'lamp', x - r.n[0] * side * 0.8, y - r.n[1] * side * 0.8, 7.9, 0.35, 1.9, 0.16, Math.atan2(r.t[1], r.t[0]));
      break;
    }
  }
  return runs;
}

// Zebra crossings where the parking at a building's office end meets the nearest road.
function crossings(lots, runs, add) {
  for (const q of lots) {
    let best = null;
    for (const r of runs) {
      const dx = q.x - r.p[0], dy = q.y - r.p[1], d = Math.max(-r.L / 2 + 5, Math.min(r.L / 2 - 5, dx * r.t[0] + dy * r.t[1])),
        far = Math.hypot(dx - d * r.t[0], dy - d * r.t[1]);
      if (r.L > 16 && far < Math.max(q.dx, q.dy) / 2 + 16 && (!best || far < best.far)) best = { far, r, d };
    }
    if (!best) continue;
    const { r, d } = best, m = Math.floor((r.W - 1) / 1.1), a = Math.atan2(r.t[1], r.t[0]);
    for (let i = 0; i < m; i++) { const o = (i - (m - 1) / 2) * 1.1; add('box', 'mark', r.p[0] + r.t[0] * d + r.n[0] * o, r.p[1] + r.t[1] * d + r.n[1] * o, 0.1, 3.2, 0.55, 0.085, a); }
  }
}

// ---- The security fence and the way in ------------------------------------------------------------------------------------

// The fence stands inside the planting belt where the ground allows, so the trees screen it and nobody can climb them to
// get over: each side moves in by the same distance along its length, up to 11 m. Where a road or a yard is close to the
// boundary, that side stays on the boundary.
const BELT_MAX = 11, BELT_MIN = 6;
function fenceLine(G, ring, door) {
  const m = ring.length; let area = 0; ring.forEach((a, i) => { const b = ring[(i + 1) % m]; area += a[0] * b[1] - b[0] * a[1]; });
  const sides = ring.map((a, i) => {
    const b = ring[(i + 1) % m], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / (L || 1), (b[1] - a[1]) / (L || 1)], n = area > 0 ? [-t[1], t[0]] : [t[1], -t[0]];
    let room = BELT_MAX; const way = door ? (door[0] - a[0]) * t[0] + (door[1] - a[1]) * t[1] : -99; // the way in may cross
    for (let d = 14; d < L - 14; d += 2) {
      if (Math.abs(d - way) > 14) {
        for (let o = 1; o <= BELT_MAX + 2; o += 1) {
          const u = G.at(a[0] + t[0] * d + n[0] * o, a[1] + t[1] * d + n[1] * o);
          if (u & (ROAD | HARD | SOLID)) { room = Math.min(room, o - 2); break; }
        }
      }
    }
    return { a, t, n, L, off: room >= BELT_MIN ? room : 0.4 };
  });
  const pts = sides.map((s, i) => {
    const p = sides[(i + m - 1) % m], det = p.t[0] * s.t[1] - p.t[1] * s.t[0],
      P = [p.a[0] + p.n[0] * p.off, p.a[1] + p.n[1] * p.off], S = [s.a[0] + s.n[0] * s.off, s.a[1] + s.n[1] * s.off];
    if (Math.abs(det) < 0.15) return S;
    const k = ((S[0] - P[0]) * s.t[1] - (S[1] - P[1]) * s.t[0]) / det;
    return [P[0] + p.t[0] * k, P[1] + p.t[1] * k];
  });
  return { pts, sides };
}

function drawFence(G, add, line, gate) {
  const H = 2.8, m = line.pts.length;
  line.pts.forEach((a, i) => {
    const b = line.pts[(i + 1) % m], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 2) return; const t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = line.sides[i].n, ang = Math.atan2(t[1], t[0]);
    const run = (p, q) => { if (q - p > 0.5) add('box', 'securityFence', a[0] + (t[0] * (p + q)) / 2, a[1] + (t[1] * (p + q)) / 2, 0, q - p, 0.1, H, ang, null, 'roads'); };
    // Where the line crosses a road there is a sliding gate between two posts, not a fence across it.
    const way = (d) => G.onRoad(a[0] + t[0] * d, a[1] + t[1] * d) && [2.5, -2.5].every((o) => G.onRoad(a[0] + t[0] * d + n[0] * o, a[1] + t[1] * d + n[1] * o));
    const piece = (p, q) => {
      let s = p, on = false;
      for (let d = p; d <= q; d += 0.5) {
        const w = way(d);
        if (w === on) continue;
        if (w) {
          run(s, d);
        } else if (d - s > 14) {
          run(s, d);
        } /* a road along the line keeps its fence */ else {
          for (const e of [s, d]) add('box', 'gateM', a[0] + t[0] * e, a[1] + t[1] * e, 0, 0.3, 0.3, 3, ang, null, 'roads');
          add('box', 'gateM', a[0] + (t[0] * (s + d)) / 2, a[1] + (t[1] * (s + d)) / 2, 0.2, d - s, 0.12, 2.4, ang, null, 'roads');
        }
        s = d;
        on = w;
      }
      run(s, q);
    };
    let from = 0;
    if (gate) {
      const d = (gate.p[0] - a[0]) * t[0] + (gate.p[1] - a[1]) * t[1],
        off = Math.abs((gate.p[0] - a[0]) * t[1] - (gate.p[1] - a[1]) * t[0]);
      if (off < 1.5 && d > 0 && d < L) { piece(0, d - gate.half); from = d + gate.half; }
    }
    piece(from, L);
    // Cameras and lights on columns inside the fence, about every 55 m.
    const c = Math.max(1, Math.round(L / 55));
    for (let k = 0; k < c; k++) {
      const d = ((k + 0.5) / c) * L, x = a[0] + t[0] * d + n[0] * 1, y = a[1] + t[1] * d + n[1] * 1;
      if (G.at(x, y) & (ROAD | SOLID | OUT)) continue;
      add('post', 'pole', x, y, 0, 0.2, 0.2, 6, 0, null, 'roads');
      add('box', 'lamp', x, y, 5.7, 0.9, 0.35, 0.35, ang, null, 'roads');
    }
  });
}

// The way in, from the boundary inwards: a visitor lay-by, the gatehouse beside a vehicle lock with a gate at each end,
// barriers, and a turnstile for people on foot. Each piece stands only where its ground is free.
function drawEntrance(G, add0, e, W) {
  const add = (s, m, d, o, z, dx, dy, dz) => add0(s, m, e.p[0] + e.t[0] * d - e.t[1] * o, e.p[1] + e.t[1] * d + e.t[0] * o, z, dx, dy, dz, Math.atan2(e.t[1], e.t[0]), null, 'roads');
  const at = (d, o) => [e.p[0] + e.t[0] * d - e.t[1] * o, e.p[1] + e.t[1] * d + e.t[0] * o],
    open = (d, o, hl, hw) => G.free(...at(d, o), e.t, hl, hw),
    keep = (d, o, dx, dy) => { const p = at(d, o); G.mark({ x: p[0], y: p[1], dx, dy, a: Math.atan2(e.t[1], e.t[0]) }, HARD); };
  let hut = false;
  const h = W / 2, LOCK = 20; // m: the lock holds a 16.5 m articulated lorry
  const gate = (d) => {
    for (const s of [1, -1]) add('box', 'gateM', d, s * (h + 0.3), 0, 0.35, 0.35, 3);
    add('box', 'gateM', d, h * 0.5, 0.25, 0.12, h, 2.4);
    add('box', 'gateM', d, -h * 0.5 - h * 0.92, 0.25, 0.12, h, 2.4);
  };
  const boom = (d, s) => { add('box', 'gateM', d, s * (h + 0.5), 0, 0.4, 0.4, 1.1); add('box', 'boom', d, s * h * 0.52, 1, 0.12, h * 0.96, 0.12); };
  gate(e.f + 0.2);
  // Where a road runs close inside the boundary, the check point stands beyond it: the first 22 m with no side road.
  const f0 = e.f;
  for (let d = f0; d < f0 + 46; d += 1) {
    let ok = true;
    for (let q = 0; ok && q <= LOCK + 1; q += 1.5) {
      ok = G.onRoad(...at(d + q, 0)) && !G.onRoad(...at(d + q, h + 1.5)) && !G.onRoad(...at(d + q, -h - 1.5));
    }
    if (ok) { e = { ...e, f: d }; break; }
  }
  if (e.f > f0 + 1) gate(e.f + 0.2);
  const long = G.free(...at(e.f + LOCK / 2 + 1, 0), e.t, LOCK / 2 - 1.5, h - 2, OUT | HARD | SOLID);
  if (long) {
    gate(e.f + LOCK);
    for (const s of [1, -1]) {
      if (open(e.f + LOCK / 2, s * (h + 2), LOCK / 2 - 1, 0.6)) {
        if (s < 0) add('box', 'securityFence', e.f + LOCK / 2, s * (h + 0.9), 0, LOCK, 0.1, 2.8);
      }
    }
    boom(e.f + LOCK / 2 - 3, 1);
    boom(e.f + LOCK / 2 + 3, -1);
    add('box', 'mark', e.f - 1.5, h / 2, 0.1, 0.4, h - 0.6, 0.08);
  }
  for (const s of [1, -1]) {
    const d = e.f + LOCK / 2, o = s * (h + 5.2); if (!open(d, o, 6.5, 3.6)) continue;
    add('box', 'path', d, o, 0.02, 15, 8.4, 0.1);
    add('box', 'booth', d, o, 0.1, 9, 5, 0.9);
    add('box', 'boothGlass', d, o, 1, 8.9, 4.9, 1.7);
    add('box', 'booth', d + 2.4, o, 1, 4.3, 5.02, 2.2);
    add('box', 'booth', d, o - s * 0.8, 3.2, 10.6, 7.6, 0.35);
    // The turnstile, in the fence line on the footpath side.
    add('box', 'gateM', e.f + 0.2, s * (h + 3), 0.1, 1.7, 0.12, 2.5);
    add('box', 'gateM', e.f + 0.2, s * (h + 4.7), 0.1, 1.7, 0.12, 2.5);
    add('post', 'pole', e.f + 0.2, s * (h + 3.85), 0.1, 1.4, 1.4, 2.3);
    add('box', 'gateM', e.f + 0.2, s * (h + 3.85), 2.5, 1.8, 1.9, 0.15);
    keep(d, o, 16, 9); hut = true; break;
  }
  // The visitor lay-by with six bays, just inside the lock (outside it when there is room before the fence).
  let bays = false;
  for (const d of [e.f + LOCK + 14, e.f + LOCK + 24, e.f + LOCK + 36]) {
    if (bays) break;
    for (const s of [-1, 1]) {
      if (open(d, s * (h + 3.8), 9, 2.6) && G.onRoad(...at(d - 9, 0)) && G.onRoad(...at(d + 9, 0))) {
        add('box', 'road', d, s * (h + 2.9), 0.03, 19, 5.8, 0.09);
        for (let i = 0; i <= 6; i++) add('box', 'mark', d - 8.4 + i * 2.8, s * (h + 3.2), 0.1, 0.12, 4.8, 0.05);
        for (let i = 0; i < 6; i++) {
          if (hash(i, 77) < 0.6) {
            const x = d - 7 + i * 2.8, m = ['car1', 'car2', 'car3', 'car4'][Math.floor(hash(i, 5) * 4)];
            add('box', m, x, s * (h + 3.2), 0.35, 1.8, 4.3, 0.6);
            add('box', 'glass', x, s * (h + 3.1), 0.95, 1.5, 2.3, 0.55);
          }
        }
        keep(d, s * (h + 3.4), 20, 7);
        bays = true;
        break;
      }
    }
  }
  return hut;
}

// ---- Planting inside the red line -------------------------------------------------------------------------------------------

// Trees stand clear of roads and yards by their crown and 10 m from buildings, plant, tanks and pipes, 6 m along an avenue
// (judgement: fire, roots and leaves), and keep off hard exclusions. The first 11 m inside the boundary is a belt of woodland in groups;
// open land further in has a few copses in meadow, and single trees on the lawns.
function plant(G, parts, add, ring, line, entrance) {
  const near = G.far(ROAD | HARD | OUT | KEEP), body = G.far(SOLID), g = 5; let n = 0;
  const fenceNear = (x, y) => { let d = Infinity; for (let i = 0; i < line.pts.length; i++) d = Math.min(d, toSeg(x, y, line.pts[i], line.pts[(i + 1) % line.pts.length])); return d; };
  const door = (x, y) => {
    if (!entrance) return false;
    const dx = x - entrance.p[0], dy = y - entrance.p[1], d = dx * entrance.t[0] + dy * entrance.t[1],
      o = Math.abs(-dx * entrance.t[1] + dy * entrance.t[0]);
    return d < 60 && o < 24;
  };
  const X = G.x0 + G.nx * CELL, Y = G.y0 + G.ny * CELL;
  for (let y = G.y0, j = 0; y < Y; y += g, j++) for (let x = G.x0, i = 0; x < X; x += g, i++) {
    const px = x + (hash(i, j) - 0.5) * 4, py = y + (hash(j, i + 9) - 0.5) * 4, clear = near(px, py); if (clear < 2) continue;
    const solid = body(px, py); if (solid < 8 || door(px, py)) continue;
    const seed = i + j * 613, edge = clear < 34 ? toRing(ring, px, py) : 99, f = edge < 40 ? fenceNear(px, py) : 99; if (f < 2.2 || edge < 1.6 || (edge < 6 && !inRing(ring, px, py))) continue;
    if (edge < 13 + 14 * noise(px, py, 90, 2)) { // the belt
      const thick = noise(px, py, 38, 1); if (thick < 0.14) { if (hash(seed, 2) < 0.4) shrub(add, px, py, seed); continue; }
      if (clear >= 3 && solid >= 10 && hash(seed, 1) < 0.6 + 0.4 * thick) {
        tree(add, px, py, seed, { big: 0.85 + 0.45 * thick, fir: 0.2 });
        n++;
      } else if (hash(seed, 6) < 0.5) shrub(add, px, py, seed);
      continue;
    }
    if (solid < 12) continue;
    const c = noise(px, py, 70, 5); // copses
    if (clear > 5 && c > 0.66 && hash(seed, 1) < 0.62) { tree(add, px, py, seed, { big: 0.95 }); n++; } else if (clear > 3 && c > 0.6 && hash(seed, 1) < 0.25) shrub(add, px, py, seed);
    else if (clear > 4.5 && hash(seed, 11) < 0.01) { tree(add, px, py, seed, { big: 1.05, fir: 0 }); n++; }
  }
  return n;
}

// The small pieces of ground left between roads, car parks and yards each get a use, in turn: a rain garden (a shallow
// planted hollow that takes the water off the paving), a group of trees over low planting, or a bed of shrubs.
function patches(G, add, ring, entrance) {
  const near = G.far(ROAD | HARD | SOLID | OUT | KEEP), body = G.far(SOLID), spots = [];
  for (let y = G.y0 + 3; y < G.y0 + G.ny * CELL; y += 4) for (let x = G.x0 + 3; x < G.x0 + G.nx * CELL; x += 4) {
    const r = near(x, y);
    if (r >= 5.5 && r <= 26 && body(x, y) < 48 && (r > 12 || toRing(ring, x, y) > 30)
      && !(entrance && Math.hypot(x - entrance.p[0], y - entrance.p[1]) < 45)) {
      spots.push([x, y, r]);
    }
  }
  spots.sort((a, b) => b[2] - a[2] || a[0] - b[0] || a[1] - b[1]);
  const taken = [];
  for (const [x, y, r] of spots) {
    if (taken.length > 160) break; if (taken.some((q) => Math.hypot(q[0] - x, q[1] - y) < q[2] + r + 5)) continue; taken.push([x, y, r]);
    // As long as the ground allows, along the way it runs.
    let t = [1, 0], half = r;
    for (const c of [[1, 0], [0, 1]]) {
      let l = r;
      while (l < 24 && near(x + c[0] * l, y + c[1] * l) > 3.5 && near(x - c[0] * l, y - c[1] * l) > 3.5) l += 2;
      if (l > half) { half = l; t = c; }
    }
    const w = Math.min(r - 1.6, 9), l = Math.max(w, half - 2), a = Math.atan2(t[1], t[0]), k = Math.round(x * 7 + y * 13),
      kind = taken.length % 3, s = `blob${Math.floor(hash(k, 1) * 4) % 4}`,
      at = (d, o) => [x + t[0] * d - t[1] * o, y + t[1] * d + t[0] * o];
    const put = (n, fn, big = 1) => {
      for (let i = 0; i < n; i++) {
        const u = (hash(k, i + 20) * 2 - 1) * 0.86, v = (hash(k + 5, i + 40) * 2 - 1) * 0.8;
        if (u * u + v * v > 0.86) continue;
        const p = at(u * l, v * w * big);
        fn(p[0], p[1], k + i * 17, i);
      }
    };
    const wood = (px, py, sd) => { if (near(px, py) >= 3 && body(px, py) >= 10) tree(add, px, py, sd, { fir: 0, big: 0.9 }); else shrub(add, px, py, sd); };
    add(s, kind === 0 ? 'meadow' : 'bed', x, y, 0.02, l * 2, w * 2, 0.06, a);
    if (kind === 0) {
      add(s, 'bank', x, y, 0.03, l * 1.5, w * 1.2, 0.065, a);
      put(Math.round(l * w * 0.15), (px, py, sd) => {
        const h = hash(sd, 2);
        add('reed', 'reed', px, py, 0.05, 1.3 + h, 1.3 + h, 0.7 + 0.7 * h, h * 6);
      }, 0.6);
      put(4, wood, 1);
    }
    if (kind === 1) { put(Math.round(3 + (l * w) / 40), wood); put(Math.round((l * w) / 22), (px, py, sd) => shrub(add, px, py, sd)); }
    if (kind === 2) { put(Math.round((l * w) / 9), (px, py, sd) => shrub(add, px, py, sd)); put(2, wood, 0.3); }
    G.mark({ x, y, dx: 2 * l, dy: 2 * w, a }, KEEP);
  }
}

// Reeds in groups along the water's edge.
function reeds(ponds, add) {
  (ponds || []).forEach((r, k) => {
    const x = (r.x0 + r.x1) / 2, y = (r.y0 + r.y1) / 2, w = r.x1 - r.x0 - 2 * BANK, h = r.y1 - r.y0 - 2 * BANK, pts = BLOBS[blobOf(r)], m = pts.length;
    for (let i = 0; i < m; i++) {
      const a = pts[i], b = pts[(i + 1) % m], L = Math.hypot((b[0] - a[0]) * w, (b[1] - a[1]) * h), c = Math.max(1, Math.round(L / 2.4));
      for (let j = 0; j < c; j++) {
        if (hash(j, i + k) < 0.35) continue;
        const t = (j + hash(i, j + k)) / c, u = x + (a[0] + (b[0] - a[0]) * t) * w, v = y + (a[1] + (b[1] - a[1]) * t) * h;
        if (noise(u, v, 22, 3) < 0.5) continue;
        const s = hash(i * 50 + j, k);
        add('reed', 'reed', u + (s - 0.5) * 1.6, v + (hash(j, i) - 0.5) * 1.6, 0.05, 1.5 + s, 1.5 + s, 1.1 + 0.9 * s, s * 6);
      }
    }
  });
}

// ---- Outside the red line: for show only --------------------------------------------------------------------------------------

const FIELD = [0x8f9f74, 0x9aa67c, 0xaea785, 0x86976c, 0xb3aa8a, 0x9f9477, 0x939f73, 0xa2a880];
function surroundings(ring, entrance, apart) {
  const parts = [], add = adder(parts, 'around'), xs = ring.map((q) => q[0]), ys = ring.map((q) => q[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 300);
  const apartNear = (x, y, by) => apart.some((r) => x > r.x0 - by && x < r.x1 + by && y > r.y0 - by && y < r.y1 + by);
  const off = (x, y, by) => !inRing(ring, x, y) && toRing(ring, x, y) > by && !apartNear(x, y, by + 14);
  const inwards = (t) => ((entrance.t[0] * -t[1] + entrance.t[1] * t[0]) > 0 ? [-t[1], t[0]] : [t[1], -t[0]]); // across a road, towards the site
  // The public road: along the side the entrance is on, clear of every corner of the site, bending gently further off.
  const road = [];
  if (entrance) {
    const o = [-entrance.t[0], -entrance.t[1]], t = [-o[1], o[0]], p = entrance.p, reach = Math.max(...ring.map((q) => (q[0] - p[0]) * o[0] + (q[1] - p[1]) * o[1])), out = reach + 16;
    let spur = reach < 0.35 * span; for (let d = 3; d < out; d += 3) if (inRing(ring, p[0] + o[0] * d, p[1] + o[1] * d)) spur = false;
    if (spur) {
      const half = ring.reduce((m, q) => Math.max(m, Math.abs((q[0] - p[0]) * t[0] + (q[1] - p[1]) * t[1])), 0) + 80,
        far = half + 1.7 * span,
        at = (d) => { const e = Math.max(0, Math.abs(d) - half) / span, b = (d > 0 ? 0.16 : 0.1) * e * e * span; return [p[0] + o[0] * (out + b) + t[0] * d, p[1] + o[1] * (out + b) + t[1] * d]; };
      for (const s of [1, -1]) {
        const way = [];
        for (let d = 0; d <= far; d += Math.max(60, span / 24)) { const q = at(s * d); if (apartNear(q[0], q[1], 12)) break; way.push(q); }
        if (s > 0) road.push(...way.reverse()); else road.push(...way.slice(1));
      }
      for (let i = 1; i < road.length; i++) {
        const a = road[i - 1], b = road[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
        add('box', 'verge', x, y, -0.5, L + 1, 13, 0.42, ang); add('box', 'road', x, y, -0.3, L + 0.6, 7.3, 0.27, ang); const mouth = toSeg(p[0] + o[0] * out, p[1] + o[1] * out, a, b) < 1;
        if (!mouth) add('box', 'dash', x, y, -0.05, L, 0.16, 0.05, ang);
        for (const k of [1, -1]) {
          if (!(mouth && k < 0)) add('box', 'mark', x - Math.sin(ang) * k * 3.35, y + Math.cos(ang) * k * 3.35, -0.05, L, 0.12, 0.045, ang);
        }
      }
      // The junction: the site road runs out to it, splays, and gives way.
      const w = entrance.W, ang = Math.atan2(o[1], o[0]), m = out / 2 - 1;
      add('box', 'verge', p[0] + o[0] * m, p[1] + o[1] * m, -0.5, out, w + 26, 0.43, ang);
      add('box', 'road', p[0] + o[0] * m, p[1] + o[1] * m, -0.3, out + 4, w, 0.31, ang);
      for (const k of [1, -1]) {
        const r = 9, d = out - 3.6 - r / 2, s = k * (w / 2 + r / 2);
        add(
          'fillet', 'road', p[0] + o[0] * d + t[0] * s, p[1] + o[1] * d + t[1] * s, -0.3, r, r, 0.3,
          ang + (k > 0 ? Math.PI / 2 : Math.PI)
        );
      }
      add('box', 'dashS', p[0] + o[0] * (out - 4.1), p[1] + o[1] * (out - 4.1), -0.05, 0.4, w - 0.6, 0.075, ang);
      // The site's sign: a plain board, no name.
      const sg = [p[0] + o[0] * (out - 11) + t[0] * (w / 2 + 11), p[1] + o[1] * (out - 11) + t[1] * (w / 2 + 11)]; if (off(...sg, 1)) add('box', 'booth', sg[0], sg[1], 0, 0.4, 5, 1.7, ang);
    }
  }
  // One grown-out hedge between the site and the public road: bushes of all sizes, close together, with a few trees.
  const toWay = (x, y) => { let d = Infinity; for (let i = 1; i < road.length; i++) d = Math.min(d, toSeg(x, y, road[i - 1], road[i])); return d; };
  if (road.length) for (let i = 1; i < road.length; i++) {
    const a = road[i - 1], b = road[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / (L || 1), (b[1] - a[1]) / (L || 1)];
    for (let d = 1.4, z = 0; d < L; d += 3.4 + 1.6 * hash(z, i), z++) {
      const k = i * 701 + z, o = 8.6 + 1.6 * hash(k, 3), n = inwards(t), x = a[0] + t[0] * d + n[0] * o, y = a[1] + t[1] * d + n[1] * o;
      if (noise(x, y, 45, 8) < 0.24 || toRing(ring, x, y) > 60 || !off(x, y, 3.5) || toWay(x, y) < 7.5 || Math.hypot(x - entrance.p[0], y - entrance.p[1]) < 36) continue;
      if (hash(k, 9) < 0.05) {
        tree(add, x, y, k, { fir: 0, big: 0.8 });
      } else {
        const w = 3.8 + 2.2 * hash(k, 5);
        add('shrub', 'leaf', x, y, -0.4, w, w * 0.8, 1.7 + 1.3 * hash(k, 6), hash(k, 7) * 6, LEAF[Math.floor(hash(k, 8) * 5) % 5]);
      }
    }
  }
  const toRoad = (x, y) => {
    let d = Infinity;
    for (let i = 1; i < road.length; i++) d = Math.min(d, toSeg(x, y, road[i - 1], road[i]));
    if (entrance && road.length) {
      d = Math.min(d, toSeg(x, y, entrance.p, [entrance.p[0] - entrance.t[0] * 40, entrance.p[1] - entrance.t[1] * 40]) - 6);
    }
    return d;
  };
  // Fields: a loose patchwork at an angle to the site, with hedges, hedgerow trees and copses.
  const A = Math.max(170, span * 0.2), B = A * 0.68, R = 1.9 * span + 300, th = 0.21, c = Math.cos(th), s = Math.sin(th), NI = Math.ceil(R / A), NJ = Math.ceil(R / B), fields = [];
  const knot = (i, j) => { const u = (i + (hash(i, j + 40) - 0.5) * 0.42 + (j % 2 ? 0.3 : 0)) * A, v = (j + (hash(i + 31, j) - 0.5) * 0.4) * B; return [cx + u * c - v * s, cy + u * s + v * c]; };
  for (let j = -NJ; j < NJ; j++) for (let i = -NI; i < NI; i++) {
    const q = [knot(i, j), knot(i + 1, j), knot(i + 1, j + 1), knot(i, j + 1)], h1 = hash(i * 3 + 1, j * 7),
      k = Math.floor(hash(i + 5, j * 3) * FIELD.length),
      dir = Math.atan2(q[1][1] - q[0][1], q[1][0] - q[0][0]) + (h1 < 0.35 ? Math.PI / 2 : 0);
    fields.push({ q, c: FIELD[k], dir, rows: [2, 4, 5, 7, 1].includes(k) ? 1 : 0 });
    for (const [a, b, e] of [[q[0], q[1], 0], [q[0], q[3], 1]]) {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]), mx = (a[0] + b[0]) / 2,
        my = (a[1] + b[1]) / 2, far = Math.hypot(mx - cx, my - cy);
      if (hash(i + e * 50, j + 13) < 0.22 || far > 1.75 * span) continue;
      const m = Math.max(2, Math.round(L / 28)); let from = null;
      const put = (p, r) => { const x = a[0] + (b[0] - a[0]) * ((p + r) / 2 / m), y = a[1] + (b[1] - a[1]) * ((p + r) / 2 / m); add('box', 'hedge', x, y, -0.5, ((r - p) * L) / m, 3.4, 2.6, ang); };
      for (let z = 0; z <= m; z++) {
        const mid = [a[0] + ((b[0] - a[0]) * (z + 0.5)) / m, a[1] + ((b[1] - a[1]) * (z + 0.5)) / m], ok = z < m && off(mid[0], mid[1], 20) && toRoad(mid[0], mid[1]) > 24;
        if (ok && from == null) from = z; if (!ok && from != null) { put(from, z); from = null; }
        if (ok && far < 1.2 * span && hash(z + i * 9, j * 5 + e) < 0.45) tree(add, mid[0], mid[1], z + i * 97 + j * 1009 + e, { fir: 0.03, big: 1.1 });
      }
    }
    // A copse in some corners, and three farms well away from the site.
    if (hash(i + 77, j + 3) < 0.12) {
      const [x, y] = q[0], R = 30 + 40 * hash(i, j + 1), sq = 0.55 + 0.6 * hash(i + 2, j), lean = hash(j, i + 6) * 3.1,
        cl = Math.cos(lean), sl = Math.sin(lean), sd = (i + 60) * 31 + (j + 60) * 77, thin = 0.35 + 0.35 * hash(sd, 2);
      if (Math.hypot(x - cx, y - cy) < 1.6 * span) for (let u = -R; u <= R; u += 8) for (let v = -R; v <= R; v += 8) {
        const k = sd + Math.round(u) * 13 + Math.round(v) * 7, du = u + (hash(k, 1) - 0.5) * 9, dv = v + (hash(k, 2) - 0.5) * 9, px = x + du * cl - dv * sq * sl, py = y + du * sl + dv * sq * cl;
        if (Math.hypot(du, dv) / R > 0.45 + 0.75 * noise(px, py, 24, 6) || noise(px, py, 13, 7) < thin - 0.2 || !off(px, py, 22) || toRoad(px, py) < 14) continue; // a ragged edge, and gaps inside
        if (hash(k, 4) < 0.24) shrub(add, px, py, k, 'around'); else tree(add, px, py, k, { fir: hash(sd, 5) < 0.3 ? 0.6 : 0.06, big: 0.7 + 0.6 * hash(k, 5) });
      }
    }
  }
  let farms = 0;
  for (let k = 0; k < 40 && farms < 3; k++) {
    const a = k * 2.13 + 0.7, r = span * (0.72 + 0.25 * hash(k, 4)), x = cx + r * Math.cos(a), y = cy + r * Math.sin(a); if (!off(x, y, 110) || toRoad(x, y) < 60) continue; farms++;
    const put = (dx, dy, w, d, h, wall, roof) => {
      const X = x + dx * Math.cos(a) - dy * Math.sin(a), Y = y + dx * Math.sin(a) + dy * Math.cos(a);
      add('box', wall, X, Y, -0.5, w, d, h + 0.5, a);
      add('gable', roof, X, Y, h, w + 0.8, d + 1, d * 0.24, a);
    };
    add('box', 'path', x, y, -0.5, 74, 52, 0.12, a);
    put(-18, 12, 34, 16, 5.5, 'barn', 'barnRoof');
    put(18, 13, 28, 14, 5, 'barn', 'barnRoof');
    put(-22, -14, 22, 11, 4.4, 'barn', 'barnRoof');
    put(20, -15, 13, 8, 5, 'house', 'tile');
    for (let z = 0; z < 16; z++) { const b = z * 0.41 + 0.6; tree(add, x + 50 * Math.cos(a + b), y + 38 * Math.sin(a + b), k * 60 + z, { fir: 0.1 }); }
  }
  return { parts, fields };
}

// ---- The step itself -------------------------------------------------------------------------------------------------------------

// scene: from siteScene, its roads joined; ring: the boundary in the scene's frame; acc: the access point there, or null;
// noGo: the hard exclusions there.
export function landscape(scene, ring, acc = null, noGo = []) {
  if (!scene || !scene.ok || scene.land) return scene;
  const plan = scene.plan || {}, way = scene.items.findIndex((q) => q.name === 'Site entrance'),
    G = new Ground(scene.parts.filter((q) => !(q.i >= 0 && q.i === way && q.m !== 'asphalt')), ring, noGo), land = [],
    add = adder(land, 'roads'), leafy = adder(land, 'land');
  // Nothing is planted on a road, tested against the road itself and not only the 2 m squares.
  const onWay = (x, y) => [[0, 0], [0.7, 0.7], [-0.7, 0.7], [-0.7, -0.7], [0.7, -0.7]].some(([u, v]) => G.onRoad(x + u, y + v)),
    green = (s, m, x, y, ...rest) => { if (m !== 'leaf' || !onWay(x, y)) leafy(s, m, x, y, ...rest); };
  const door = plan.entrance || acc; let entrance = null;
  const line = fenceLine(G, ring, door);
  if (door) {
    // The side the way in crosses, straight in from there, and the width of the road there.
    const side = line.sides.reduce((m, q) => { const d = toSeg(door[0], door[1], q.a, [q.a[0] + q.t[0] * q.L, q.a[1] + q.t[1] * q.L]); return !m || d < m.d ? { d, q } : m; }, null).q,
      o = (door[0] - side.a[0]) * side.t[0] + (door[1] - side.a[1]) * side.t[1];
    const p = [side.a[0] + side.t[0] * o, side.a[1] + side.t[1] * o]; let w = 1; while (w < 9 && G.onRoad(p[0] + side.n[0] * 5 + side.t[0] * w, p[1] + side.n[1] * 5 + side.t[1] * w)) w += 0.25;
    const road = G.onRoad(p[0] + side.n[0] * 5, p[1] + side.n[1] * 5); entrance = { p, t: side.n, f: side.off, W: road ? Math.max(6, Math.min(12, 2 * w - 0.25)) : 8, road };
  }
  // The fence drawn on the boundary gives way to the security fence, and the plain gatehouse to the one below.
  const onEdge = (q) => q.m === 'mesh' && q.l === 'roads' && q.dy === 0.12 && toRing(ring, q.x, q.y) < 0.5,
    edge = scene.layout === 'each', hut = entrance && entrance.road,
    parts = scene.parts.filter((q) => !(edge && onEdge(q)) && !(hut && q.i === way && (q.m === 'glass' || q.m === 'clad')));
  if (edge) drawFence(G, add, line, entrance ? { p: [entrance.p[0] + entrance.t[0] * entrance.f, entrance.p[1] + entrance.t[1] * entrance.f], half: entrance.W / 2 + 0.4 } : null);
  // No free ground for the new gatehouse: the plain one stays, if its own ground is free.
  let items = scene.items;
  if (hut && !drawEntrance(G, add, entrance, entrance.W)) {
    const old = scene.parts.filter((q) => q.i === way && (q.m === 'glass' || q.m === 'clad'));
    if (old.length && old.every((q) => G.free(q.x, q.y, [1, 0], q.dx / 2, q.dy / 2))) {
      parts.push(...old);
    } else {
      items = scene.items.map((it, i) => (i !== way
        ? it
        : {
          ...it,
          lines: it.lines.map((l) => l.replace('Gatehouse, a lay-by', 'A lay-by').replace(
            'Gatehouse and the road', 'The road'
          )).concat('No clear ground for a gatehouse here: not drawn'),
        }));
    }
  }
  // The avenues the layout names: every row's own, and the way in where it is not one of them.
  const W = plan.width || 10, avenues = (plan.avenues || []).map((q) => [q.from, q.to, q.width || W]);
  (plan.avenue || []).slice(1).forEach((b, i) => {
    const a = plan.avenue[i], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (!avenues.some((q) => toSeg(m[0], m[1], q[0], q[1]) < 2)) avenues.push([a, b, W]);
  });
  const lots = scene.parts.filter((q) => q.m === 'paving' && q.l === 'roads' && q.dx * q.dy > 400), runs = dressRoads(G, add, avenues, lots);
  crossings(lots, runs, add);
  reeds(scene.ponds, green); patches(G, green, ring, entrance); plant(G, scene.parts, green, ring, line, entrance);
  // Trees the buildings' own car parks have take the same forms as the rest; one that a road was laid over goes,
  // and so do those of a building drawn beside the site.
  const own = parts.filter((q) => (q.m === 'tree' || q.m === 'tree2') && (q.s === 'cyl' || q.s === 'cone'));
  own.forEach((q, i) => { const h = q.z + q.dz; if (inRing(ring, q.x, q.y)) green('oak', 'leaf', q.x, q.y, 0, h * 0.78, h * 0.74, h, hash(i, 9) * 6, LEAF[i % 3]); });
  // What stands on the plot of a building that starts later comes with that building.
  const later = (scene.plots || []).filter((q) => q.placed && q.from != null && q.from > Math.min(...scene.plots.map((x) => x.from ?? 0)));
  const comes = (p) => {
    if (p.z + p.dz <= 0.6 || p.from != null) return null;
    const q = later.find((x) => p.x > x.rect.x0 && p.x < x.rect.x1 && p.y > x.rect.y0 && p.y < x.rect.y1);
    return q ? q.from : null;
  };
  for (const p of land) { const m = comes(p); if (m != null) p.from = m; }
  const kept = parts.map((p) => { const m = p.l === 'roads' && p.m !== 'mesh' ? comes(p) : null; return m == null ? p : { ...p, from: m }; });
  const apart = [...scene.compounds.filter((q) => q.off).map((q) => q.rect), ...(scene.outside || [])].filter(Boolean);
  const around = surroundings(ring, entrance, apart);
  // The first view looks in from the entrance's side, a little to one side of it.
  const views = entrance ? scene.views.map((v) => (v.key === 'all' ? { ...v, az: (Math.atan2(entrance.t[0], entrance.t[1]) * 180) / Math.PI - 28 } : v)) : scene.views;
  return {
    ...scene, items, parts: own.length ? kept.filter((q) => !['tree', 'tree2', 'trunk'].includes(q.m)) : kept, land, around,
    views, notes: [...scene.notes, { level: 'note', text: AROUND_NOTE, only3D: true }],
  };
}
