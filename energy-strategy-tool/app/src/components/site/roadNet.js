// One connected road network (owner, 2026-12-21: "the road should form an actually connected infrastructure").
// A finishing step on a drawn scene: the roads already drawn (round each building, round each compound, the links through
// the yards, the way in) are read back from its parts, and link roads are added until every one of them can be driven to
// from the entrance. Links go round buildings, plant and ponds, and prefer straight runs over open ground. Drawing only.

const CELL = 2.5; // m
const LINK = 7; // m, the width of a link road
const MAIN = 10; // m, the width of the main loop road
const TURN = 30; // what a turn costs, in cells of open ground: long straight runs
const TREES = new Set(['tree', 'tree2', 'trunk']);
const WATER = new Set(['water', 'bank']);

// Calls fn(k) for every cell whose centre lies in the part's footprint, grown by `by` metres.
function cellsOf(g, p, by, fn) {
  const c = Math.cos(p.a || 0), s = Math.sin(p.a || 0), hx = p.dx / 2 + by, hy = p.dy / 2 + by;
  const rx = Math.abs(c) * hx + Math.abs(s) * hy, ry = Math.abs(s) * hx + Math.abs(c) * hy;
  const i0 = Math.max(0, Math.ceil((p.x - rx - g.x0) / CELL - 0.5)), i1 = Math.min(g.nx - 1, Math.floor((p.x + rx - g.x0) / CELL - 0.5));
  const j0 = Math.max(0, Math.ceil((p.y - ry - g.y0) / CELL - 0.5)), j1 = Math.min(g.ny - 1, Math.floor((p.y + ry - g.y0) / CELL - 0.5));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const dx = g.x0 + (i + 0.5) * CELL - p.x, dy = g.y0 + (j + 0.5) * CELL - p.y;
    if (Math.abs(dx * c + dy * s) <= hx + 1e-6 && Math.abs(-dx * s + dy * c) <= hy + 1e-6) fn(i + j * g.nx);
  }
}

const inside = (ring, x, y) => {
  let v = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [ax, ay] = ring[i], [bx, by] = ring[j]; if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) v = !v; }
  return v;
};

// Fills the cells of a row whose middle, at height y, is inside the ring (x0: the row's west end).
function across(ring, y, x0, row, v) {
  const xs = [];
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [ax, ay] = ring[i], [bx, by] = ring[j]; if ((ay > y) !== (by > y)) xs.push(((bx - ax) * (y - ay)) / (by - ay) + ax); }
  xs.sort((p, q) => p - q);
  for (let k = 0; k + 1 < xs.length; k += 2) {
    const i0 = Math.max(0, Math.ceil((xs[k] - x0) / CELL - 0.5)), i1 = Math.min(row.length, Math.ceil((xs[k + 1] - x0) / CELL - 0.5));
    if (i1 > i0) row.fill(v, i0, i1);
  }
}

// closed: compounds no road may run through (their own road runs round them).
function gridOf(parts, ring, noGo, closed = []) {
  const xs = ring.map((q) => q[0]), ys = ring.map((q) => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys);
  const g = { x0, y0, nx: Math.ceil((Math.max(...xs) - x0) / CELL), ny: Math.ceil((Math.max(...ys) - y0) / CELL) };
  const n = g.nx * g.ny;
  g.road = new Uint8Array(n); g.shut = new Uint8Array(n); g.cost = new Float32Array(n).fill(1);
  g.wide = new Uint8Array(n); // as shut, with the main road's greater width
  // A road's whole width stays inside the boundary and off hard exclusions: tested at half its width each way from the
  // middle of the cell, a row of cells at a time.
  const row = new Uint8Array(g.nx);
  const mark = (y, dx, out, at) => { // shuts the cells of a row whose point (x + dx, y) is outside, or in an exclusion
    row.fill(0); across(ring, y, x0 - dx, row, 1); for (let i = 0; i < g.nx; i++) if (!row[i]) out[at + i] = 1;
    for (const r of noGo) { row.fill(0); across(r, y, x0 - dx, row, 1); for (let i = 0; i < g.nx; i++) if (row[i]) out[at + i] = 1; }
  };
  for (let j = 0; j < g.ny; j++) for (const [h, out] of [[LINK / 2, g.shut], [MAIN / 2, g.wide]]) {
    const y = y0 + (j + 0.5) * CELL, at = j * g.nx;
    mark(y, -h, out, at);
    mark(y, h, out, at);
    mark(y - h, 0, out, at);
    mark(y + h, 0, out, at);
  }
  for (const r of closed) {
    cellsOf(g, { x: (r.x0 + r.x1) / 2, y: (r.y0 + r.y1) / 2, dx: r.x1 - r.x0, dy: r.y1 - r.y0 }, 0, (k) => {
      g.shut[k] = 1;
      g.wide[k] = 1;
    });
  }
  for (const p of parts) {
    if (p.l === 'roads' && p.m === 'asphalt') cellsOf(g, p, 0, (k) => { g.road[k] = 1; });
    else if (TREES.has(p.m) || p.m === 'line' || p.l === 'labels') continue;
    else if (p.m === 'mesh') cellsOf(g, p, 1, (k) => { g.cost[k] = Math.max(g.cost[k], 6); }); // a fence: a gate if it must be crossed
    else if (WATER.has(p.m) || p.z + p.dz > 0.6) {
      cellsOf(g, p, LINK / 2 - 0.5, (k) => { g.shut[k] = 1; });
      cellsOf(g, p, MAIN / 2 - 0.5, (k) => { g.wide[k] = 1; });
    } else if (p.m === 'gravel' || p.m === 'pad') cellsOf(g, p, 0, (k) => { g.cost[k] = Math.max(g.cost[k], 5); });
    else if (p.m === 'concrete') cellsOf(g, p, 0, (k) => { g.cost[k] = Math.max(g.cost[k], 3); });
  }
  return g;
}

// The road cells in pieces that touch: label per cell (0 none) and the size of each piece.
export function roadPieces(g) {
  const at = new Int32Array(g.road.length), size = [0];
  for (let k = 0; k < g.road.length; k++) {
    if (!g.road[k] || at[k] || g.shutEdge?.[k]) continue;
    const id = size.length, stack = [k]; at[k] = id; let n = 0;
    while (stack.length) {
      const q = stack.pop(), i = q % g.nx; n++;
      for (const r of [i > 0 ? q - 1 : -1, i < g.nx - 1 ? q + 1 : -1, q - g.nx, q + g.nx]) if (r >= 0 && r < g.road.length && g.road[r] && !at[r]) { at[r] = id; stack.push(r); }
    }
    size.push(n);
  }
  return { at, size };
}

class Heap {
  constructor() { this.k = []; this.v = []; }
  push(v, k) { let i = this.k.length; while (i > 0) { const p = (i - 1) >> 1; if (this.v[p] <= v) break; this.v[i] = this.v[p]; this.k[i] = this.k[p]; i = p; } this.v[i] = v; this.k[i] = k; }
  pop() {
    const top = this.k[0], v = this.v.pop(), k = this.k.pop(), n = this.k.length;
    if (n) {
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= n) break;
        if (c + 1 < n && this.v[c + 1] < this.v[c]) c++;
        if (this.v[c] >= v) break;
        this.v[i] = this.v[c];
        this.k[i] = this.k[c];
        i = c;
      }
      this.v[i] = v;
      this.k[i] = k;
    }
    return top;
  }
}

// The costs are held in full precision: rounded ones let two ways of the same cost beat each other over and over (a star-
// shaped site took 30 s, 2026-12-22). Each cell and direction is then settled once, so the work is bounded by the grid.
// Cheapest way from any cell of piece `root` to any other piece; a turn costs extra, so links run straight.
function nearest(g, at, root, goal = null, price = null) {
  const n = g.road.length, step = [1, -1, g.nx, -g.nx], best = new Float64Array(n * 4).fill(Infinity), from = new Int32Array(n * 4).fill(-1), done = new Uint8Array(n * 4), heap = new Heap();
  for (let k = 0; k < n; k++) if (at ? at[k] === root : k === root) for (let d = 0; d < 4; d++) { best[k * 4 + d] = 0; heap.push(0, k * 4 + d); }
  while (heap.k.length) {
    const v = heap.v[0], s = heap.pop(); if (v > best[s] || done[s]) continue; done[s] = 1;
    const k = s >> 2, dir = s & 3;
    if (goal != null ? k === goal : at[k] && at[k] !== root) { const path = []; for (let q = s; q >= 0; q = from[q]) path.push(q >> 2); return path; }
    for (let d = 0; d < 4; d++) {
      const r = k + step[d];
      if (r < 0 || r >= n || (d < 2 && ((r / g.nx) | 0) !== ((k / g.nx) | 0)) || (g.shut[r] && !g.road[r])) continue;
      const w = v + (price ? price(r) : g.road[r] ? 0.2 : g.cost[r]) + (d === dir ? 0 : TURN), t = r * 4 + d;
      if (w < best[t]) { best[t] = w; from[t] = s; heap.push(w, t); }
    }
  }
  return null;
}

// Straight runs of a path become strips of road. Where the path uses a road that is there already, with no room beside it
// for this one's width, nothing is laid: that road serves.
function lay(g, path, width, out) {
  const xy = (k) => [g.x0 + ((k % g.nx) + 0.5) * CELL, g.y0 + (((k / g.nx) | 0) + 0.5) * CELL];
  const strip = (a, b) => {
    const p = xy(path[a]), q = xy(path[b]);
    const part = {
      s: 'box', m: 'asphalt', x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2, z: 0.05, dx: Math.abs(q[0] - p[0]) + width,
      dy: Math.abs(q[1] - p[1]) + width, dz: width === MAIN ? 0.11 : 0.09, a: 0, l: 'roads', i: -1, from: null, to: null,
    };
    out.push(part); cellsOf(g, part, 0, (k) => { g.road[k] = 1; });
  };
  const kept = path.map((k) => g.shut[k] && g.road[k]);
  let a = 0;
  for (let b = 1; b < path.length; b++) {
    if (kept[b - 1] || kept[b]) { if (a < b - 1 && !kept[b - 1]) strip(a, b - 1); a = b; continue; }
    if (b + 1 < path.length && !kept[b + 1] && path[b + 1] - path[b] === path[b] - path[b - 1]) continue;
    strip(a, b);
    a = b;
  }
  for (const k of path) g.road[k] = 1;
}

// The main loop road: from the road nearest the entrance, round by the roads nearest the four corners of the campus and
// back. It runs on open ground where it can, and does not come back the way it went, so there are two ways round.
function mainLoop(g, entry, out) {
  const cells = [];
  for (let k = 0; k < g.road.length; k++) if (g.road[k] && !g.shut[k]) cells.push([k, g.x0 + ((k % g.nx) + 0.5) * CELL, g.y0 + (((k / g.nx) | 0) + 0.5) * CELL]);
  if (cells.length < 8) return;
  const near = (x, y) => cells.reduce((m, c) => (Math.hypot(c[1] - x, c[2] - y) < Math.hypot(m[1] - x, m[2] - y) ? c : m));
  const xs = cells.map((c) => c[1]), ys = cells.map((c) => c[2]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const stops = [near(x0, y0), near(x1, y0), near(x1, y1), near(x0, y1)];
  if (entry) stops.push(near(entry[0], entry[1]));
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  stops.sort((a, b) => Math.atan2(a[2] - cy, a[1] - cx) - Math.atan2(b[2] - cy, b[1] - cx));
  const used = new Uint8Array(g.road.length);
  for (let i = 0; i < stops.length; i++) {
    const a = stops[i][0], b = stops[(i + 1) % stops.length][0]; if (a === b) continue;
    const path = nearest(g, null, a, b, (k) => (used[k] ? 6 : g.road[k] ? 0.8 : g.cost[k]));
    if (!path) continue;
    for (const k of path) used[k] = 1;
    lay(g, path, MAIN, out);
  }
}

// The streets of a planned campus (campusOnSite.js, plannedOnSite): each a straight line in the site's own directions.
// Every one is laid as planned, except where something solid, the boundary or an exclusion is in its way; the stretches
// left over there are dropped when they are short, and joined up like any other road when they are not.
function layStreets(g, plan, out) {
  const at = (x, y) => { const i = Math.floor((x - g.x0) / CELL), j = Math.floor((y - g.y0) / CELL); return i < 0 || j < 0 || i >= g.nx || j >= g.ny ? -1 : i + j * g.nx; };
  const E = plan.entrance, MIN = 12; // m
  for (const { from: p, to: q, w } of plan.streets) {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L, shut = w > LINK ? g.wide : g.shut, n = Math.max(1, Math.ceil(L / CELL));
    const ok = (s) => { const x = p[0] + ux * s, y = p[1] + uy * s, k = at(x, y); return (k >= 0 && !shut[k]) || (E && Math.hypot(x - E[0], y - E[1]) < w + 4); };
    let a = null;
    for (let i = 0; i <= n + 1; i++) {
      const s = Math.min(L, (i * L) / n), good = i <= n && ok(s);
      if (good && a == null) a = s;
      if (good || a == null) continue;
      const b = Math.min(L, ((i - 1) * L) / n), start = a; a = null; if (b - start < Math.min(MIN, L * 0.9)) continue;
      // A whole end runs on by half the width, so that corners are square; the entrance's end stops at the boundary.
      const gate = E && Math.hypot(p[0] - E[0], p[1] - E[1]) < 1, s0 = start < 1e-6 && !gate ? -w / 2 : start,
        s1 = b > L - 1e-6 ? b + w / 2 : b, m = (s0 + s1) / 2, len = s1 - s0, alongU = Math.abs(ux) > Math.abs(uy);
      const part = {
        s: 'box', m: 'asphalt', x: p[0] + ux * m, y: p[1] + uy * m, z: 0.05, dx: alongU ? len : w, dy: alongU ? w : len,
        dz: w > LINK ? 0.11 : 0.09, a: 0, l: 'roads', i: -1, from: null, to: null,
      };
      out.push(part); cellsOf(g, part, 0, (k) => { g.road[k] = 1; });
    }
  }
}

// The perimeter road inside the fence (owner's campus brief, 2026-12-21): along each side of the outline, as far in as the
// belt of trees allows (18 m) or, where something stands there, in the setback (6 m in; judgement). Where a planned street
// or the road round a compound already runs along that side, that one serves.
function layPerimeter(g, ring, out) {
  const n = ring.length, area = ring.reduce((s, a, i) => { const b = ring[(i + 1) % n]; return s + a[0] * b[1] - b[0] * a[1]; }, 0), turn = area > 0 ? 1 : -1;
  const at = (x, y) => { const i = Math.floor((x - g.x0) / CELL), j = Math.floor((y - g.y0) / CELL); return i < 0 || j < 0 || i >= g.nx || j >= g.ny ? -1 : i + j * g.nx; };
  const sides = ring.map((a, i) => {
    const b = ring[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9, ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
    return { a, L, ux, uy, nx: -uy * turn, ny: ux * turn };
  });
  const own = Uint8Array.from(g.road), runs = [];
  for (const s of sides) {
    s.in = 6;
    for (const d of [18, 14, 10]) {
      let ok = 0, all = 0;
      for (let t = d; t <= s.L - d; t += 5) {
        const k = at(s.a[0] + s.ux * t + s.nx * d, s.a[1] + s.uy * t + s.ny * d);
        all++;
        if (k >= 0 && !g.shut[k]) ok++;
      }
      if (all && ok / all > 0.97) { s.in = d; break; }
    }
  }
  // Where two sides' lines meet: the corner of the road.
  const meet = (p, q) => {
    const c = p.ux * q.uy - p.uy * q.ux;
    if (Math.abs(c) < 0.05) return null;
    const px = p.a[0] + p.nx * p.in, py = p.a[1] + p.ny * p.in, qx = q.a[0] + q.nx * q.in, qy = q.a[1] + q.ny * q.in,
      t = ((qx - px) * q.uy - (qy - py) * q.ux) / c;
    return [px + p.ux * t, py + p.uy * t];
  };
  sides.forEach((s, i) => {
    const before = sides[(i + n - 1) % n], after = sides[(i + 1) % n],
      end = (q, t) => q || [s.a[0] + s.nx * s.in + s.ux * t, s.a[1] + s.ny * s.in + s.uy * t], p = end(meet(before, s), 0),
      q = end(meet(s, after), s.L);
    const L = (q[0] - p[0]) * s.ux + (q[1] - p[1]) * s.uy; if (L < 20) return;
    const need = (t) => {
      const x = p[0] + s.ux * t, y = p[1] + s.uy * t, k = at(x, y);
      if (k < 0 || g.shut[k]) return false;
      for (let d = -5; d <= 20; d += CELL) { const r = at(x + s.nx * d, y + s.ny * d); if (r >= 0 && own[r]) return false; }
      return true;
    };
    const straight = Math.min(Math.abs(s.ux), Math.abs(s.uy)) < 1e-3, step = CELL, m = Math.floor(L / step);
    for (let k = 0, a = null; k <= m + 1; k++) {
      const good = k <= m && need(k * step); if (good && a == null) a = k * step; if (good || a == null) continue;
      const t0 = a - LINK / 2, t1 = (k - 1) * step + LINK / 2; a = null; if (t1 - t0 < 40) continue;
      // A side at an angle is laid in short lengths.
      const parts = straight ? 1 : Math.ceil((t1 - t0) / 14), len = (t1 - t0) / parts, alongU = Math.abs(s.ux) > 0.5,
        run = { parts: [], cells: new Set(), ends: [t0, t1].map((t) => [p[0] + s.ux * t, p[1] + s.uy * t]) };
      for (let c = 0; c < parts; c++) {
        const t = t0 + (c + 0.5) * len,
          part = {
            s: 'box', m: 'asphalt', x: p[0] + s.ux * t, y: p[1] + s.uy * t, z: 0.05,
            dx: straight && !alongU ? LINK : len + (straight ? 0 : 0.5), dy: straight && !alongU ? len : LINK, dz: 0.09,
            a: straight ? 0 : Math.atan2(s.uy, s.ux), l: 'roads', i: -1, from: null, to: null,
          };
        run.parts.push(part); cellsOf(g, part, 0, (r) => run.cells.add(r));
      }
      runs.push(run);
    }
  });
  // Only what leads somewhere at both ends is laid: no dead ends. A short gap at an end is closed.
  const met = ([x, y], run) => {
    let best = null;
    for (let v = y - 20; v <= y + 20; v += CELL) for (let u = x - 20; u <= x + 20; u += CELL) {
      const k = at(u, v), d = Math.hypot(u - x, v - y);
      if (k >= 0 && d <= 20 && (!best || d < best.d) && (own[k] || runs.some((r) => r !== run && r.cells.has(k)))) best = { k, d };
    }
    return best;
  };
  for (let again = true; again;) { again = false; for (let i = runs.length - 1; i >= 0; i--) if (!runs[i].ends.every((e) => met(e, runs[i]))) { runs.splice(i, 1); again = true; } }
  for (const r of runs) { out.push(...r.parts); for (const k of r.cells) g.road[k] = 1; }
  for (const r of runs) for (const e of r.ends) {
    const m = met(e, r), k = at(e[0], e[1]);
    if (m && m.d > 5 && k >= 0 && !g.shut[m.k]) {
      const path = nearest(g, null, k, m.k);
      if (path && path.length < 40) lay(g, path, LINK, out);
    }
  }
}

// Whether a straight road (one part) crosses no building, plant, water or exclusion and stays inside the boundary.
function clearWay(parts, way, entry, ring, noGo) {
  const c = Math.cos(way.a), s = Math.sin(way.a), hx = way.dx / 2 - 0.5, hy = way.dy / 2 - 0.5, at = [];
  const n = Math.ceil(way.dx / 2);
  for (let k = 0; k <= n; k++) for (const v of [-hy, 0, hy]) {
    const u = -hx + (2 * hx * k) / n, q = [way.x + u * c - v * s, way.y + u * s + v * c];
    if (Math.hypot(q[0] - entry[0], q[1] - entry[1]) > 9) at.push(q);
  }
  if (at.some(([x, y]) => !inside(ring, x, y) || noGo.some((r) => inside(r, x, y)))) return false;
  return !parts.some((p) => p !== way && p.i !== way.i && p.m !== 'mesh' && p.l !== 'labels' && !TREES.has(p.m) && (WATER.has(p.m)
    || (p.z < 4 && p.z + p.dz > 0.6)) && at.some(([x, y]) => {
    const co = Math.cos(p.a || 0), si = Math.sin(p.a || 0), dx = x - p.x, dy = y - p.y;
    return Math.abs(dx * co + dy * si) < p.dx / 2 && Math.abs(-dx * si + dy * co) < p.dy / 2;
  }));
}

// The way in round what stands in front of the entrance: from the first open ground inside it to the nearest road, as wide
// as the main road where that goes through. False when there is none.
function wayIn(g, entry, out) {
  const xy = (k) => [g.x0 + ((k % g.nx) + 0.5) * CELL, g.y0 + (((k / g.nx) | 0) + 0.5) * CELL], narrow = g.shut;
  for (const [shut, w] of [[g.wide, MAIN], [narrow, LINK]]) {
    let start = -1, d0 = 25; for (let k = 0; k < shut.length; k++) if (!shut[k]) { const q = xy(k), d = Math.hypot(q[0] - entry[0], q[1] - entry[1]); if (d < d0) { d0 = d; start = k; } }
    if (start < 0) continue;
    const { at } = roadPieces(g); let path = [start];
    if (!at[start]) { at.forEach((v, k) => { if (v) at[k] = 2; }); at[start] = 1; g.shut = shut; path = nearest(g, at, 1); g.shut = narrow; if (!path) continue; }
    const q = xy(start), L = Math.hypot(q[0] - entry[0], q[1] - entry[1]);
    if (path.length > 1) lay(g, path, w, out);
    if (L > 1) {
      const part = {
        s: 'box', m: 'asphalt', x: (q[0] + entry[0]) / 2, y: (q[1] + entry[1]) / 2, z: 0.05, dx: L + w / 2, dy: w,
        dz: w === MAIN ? 0.11 : 0.09, a: Math.atan2(q[1] - entry[1], q[0] - entry[0]), l: 'roads', i: -1, from: null, to: null,
      };
      out.push(part);
      cellsOf(g, part, 0, (k) => { g.road[k] = 1; });
    }
    return true;
  }
  return false;
}

// scene: from siteScene; ring: the site boundary in the scene's frame; entry: the access point there, or null; noGo: the
// hard exclusions there.
export function connectRoads(scene, ring, entry = null, noGo = []) {
  if (!scene || !scene.ok || scene.roads) return scene;
  const plan = scene.plan && scene.plan.streets ? scene.plan : null; if (plan) entry = plan.entrance;
  // The straight way in of a campus with no plan is drawn only where nothing stands on it; otherwise it is found below.
  const door = plan || !entry ? -1 : scene.items.findIndex((i) => i.name === 'Site entrance'),
    way = door < 0 ? null : scene.parts.find((p) => p.i === door && p.m === 'asphalt' && p.l === 'roads' && Math.hypot(p.x - entry[0], p.y - entry[1]) < p.dx / 2 + 1);
  const blocked = way && !clearWay(scene.parts, way, entry, ring, noGo); if (blocked) scene = { ...scene, parts: scene.parts.filter((p) => p !== way) };
  const g = gridOf(
    scene.parts, ring, noGo,
    plan
      ? [
        ...scene.compounds.filter((c) => !c.off && !c.beside).map((c) => c.rect),
        ...(scene.substationOnSite && scene.campusSub ? [scene.campusSub] : []),
      ]
      : []
  ),
    links = [], done = new Uint8Array(g.road.length);
  let left = 0;
  const narrow = g.shut;
  if (plan) { layStreets(g, plan, links); layPerimeter(g, ring, links); } else { g.shut = g.wide; mainLoop(g, entry, links); g.shut = narrow; }
  const shutOut = blocked && !wayIn(g, entry, links);
  for (;;) {
    const { at, size } = roadPieces(g);
    // The network starts at the entrance's piece, else the largest one.
    let root = 0;
    for (let k = 1; k < size.length; k++) if (!root || size[k] > size[root]) root = k;
    if (entry) {
      let best = Infinity;
      for (let k = 0; k < at.length; k++) {
        if (at[k] && size[at[k]] > 40) {
          const d = Math.hypot(g.x0 + ((k % g.nx) + 0.5) * CELL - entry[0], g.y0 + (((k / g.nx) | 0) + 0.5) * CELL - entry[1]);
          if (d < best) { best = d; root = at[k]; }
        }
      }
    }
    if (size.length <= 2) break;
    const path = nearest(g, at, root);
    if (!path) { // what cannot be reached is set aside and counted
      let other = 0; for (let k = 1; k < size.length; k++) if (k !== root && size[k] > size[other]) other = k;
      if (!other) break;
      if (size[other] > 40) left++;
      for (let k = 0; k < at.length; k++) if (at[k] === other) { g.road[k] = 0; done[k] = 1; g.shut[k] = 1; }
      continue;
    }
    lay(g, path, LINK, links);
  }
  const onLink = new Uint8Array(g.road.length);
  for (const p of links) cellsOf(g, p, 2, (k) => { onLink[k] = 1; });
  const clear = (p) => {
    const i = Math.floor((p.x - g.x0) / CELL), j = Math.floor((p.y - g.y0) / CELL);
    return !(TREES.has(p.m) && i >= 0 && j >= 0 && i < g.nx && j < g.ny && onLink[i + j * g.nx]);
  };
  const said = shutOut ? [...scene.notes, { level: 'flag', text: 'No way in for a road was found from the entrance: something stands in front of it.' }] : scene.notes;
  const notes = left ? [...said, { level: 'flag', text: `${left === 1 ? 'One stretch of road has' : `${left} stretches of road have`} no way through to the entrance on this site.` }] : said;
  return { ...scene, parts: [...scene.parts.filter(clear), ...links], notes, roads: { links: links.length, unconnected: left } };
}
