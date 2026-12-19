// The building design's campus placed on the real site plan (owner, 2026-12-14: "The designed building drawn on the
// site plan"; OPEN-QUESTIONS 303 (1) and 307). Space planning only, as the rest of the building designer (row 296):
// nothing here feeds the run, the site fit, the ground-solar land, a cost, a score, a rank or the PDF.
//
// The campus is the designer's own arrangement (computeCampus: equal blocks on a grid, the substation at the east end
// or the north side, the loop road and fence round them). Each block shows its parts: the building, the road round it
// (the owner's rule, 2026-12-14, OPEN-QUESTIONS 308: a clear strip, then the road, on all four faces), and outside the
// road the generator yards beside its long faces, the heat rejection yard at one end when some units sit on the
// ground, and the zone for parking, fuel and extras at the other end. The fenced campus is placed whole inside the site's buildable area (the
// site's own setbacks and hard exclusions: the run's raster, site.grid.env), turned along or across the site's long
// side and mirrored as needed; of the places where it fits, the one with the substation nearest the grid POC is used
// (the shortest straight line from the POC to the substation's edge; a tie goes to the nearer substation centre).
// When it fits nowhere, it is drawn where most of it is on buildable land, and the part outside is reported (flag,
// never enforce: every building is drawn).
//
// Pure functions: no imports, no drawing. The model is the designer's (designerModel.js); the site is the run's site
// model (engine/site.js buildSiteModel).

// The campus in its own frame: metres, origin at the fence's south-west corner, x along the campus length, y up.
export function campusPieces(model) {
  const C = model.campus, B = C.block, P = model.P;
  const ring = P.loopRoad + P.fenceZone, gap = C.gapM;
  const Lc = B.block.lengthM, Wc = B.block.widthM, Lf = C.fenceLengthM, Wf = C.fenceWidthM;
  const Lb = B.building.lengthM, D = B.building.depthM, ex = B.block.extent;
  const north = C.substationSide !== 'east';
  const top = north ? C.substationWidthM + gap : 0; // the substation row above the blocks
  const yN = B.generators.north.depthM, yS = B.generators.south.depthM, hr = B.heatRejection.groundDepthM;
  const rd = B.block.road || { ringM: 0, clearM: 0, widthM: 0 }, rw = rd.ringM, rc = rd.clearM; // rw: the clear strip and the road
  const lk = rd.linkM || 0; // the link road through each yard, at the east end (review N-10)
  const pieces = [], roads = [], links = [];
  const phases = (model.main && model.main.buildings) || [];
  for (let i = 0; i < C.buildings; i++) {
    const c = i % C.columns, r = Math.floor(i / C.columns);
    // As the designer's campus plan draws it: row 0 next to a north substation, columns from the west.
    const bx = ring + c * (Lc + gap);
    const by = Wf - (ring + top + r * (Wc + gap)) - Wc;
    const at = (x0, y0, x1, y1) => ({ x0: bx + x0 - ex.x0, y0: by + y0 - ex.y0, x1: bx + x1 - ex.x0, y1: by + y1 - ex.y0 });
    const n = i + 1, ph = phases[i] || null;
    const tag = `Building ${n}`;
    pieces.push({ kind: 'building', building: n, label: `B${n}`, source: 'building', type: 'building', name: `${tag}: data halls, ${C.mwEach.toFixed(1)} MW IT${ph && ph.date ? `, phase ${n} (${ph.date})` : ''}`,
      rect: at(-Lb / 2, -D / 2, Lb / 2, D / 2), heightM: B.building.topOfRoofPlantM });
    if (yN > 0) pieces.push({ kind: 'yard', building: n, source: 'diesel', type: 'genset', name: `${tag}: generator yard`, rect: at(-Lb / 2, D / 2 + rw, Lb / 2 - lk, D / 2 + rw + yN), heightM: null });
    if (yS > 0) pieces.push({ kind: 'yard', building: n, source: 'diesel', type: 'genset', name: `${tag}: generator yard`, rect: at(-Lb / 2, -D / 2 - rw - yS, Lb / 2 - lk, -D / 2 - rw), heightM: null });
    if (lk > 0 && yN > 0) links.push({ building: n, rect: at(Lb / 2 - lk, D / 2 + rw, Lb / 2, D / 2 + rw + yN) });
    if (lk > 0 && yS > 0) links.push({ building: n, rect: at(Lb / 2 - lk, -D / 2 - rw - yS, Lb / 2, -D / 2 - rw) });
    if (hr > 0) pieces.push({ kind: 'hr', building: n, source: 'cooling', type: 'heatRejection', name: `${tag}: heat rejection on the ground`, rect: at(Lb / 2 + rw, -D / 2, Lb / 2 + rw + hr, D / 2), heightM: null });
    if (ex.x0 < -Lb / 2 - rw - 1e-6) pieces.push({ kind: 'west', building: n, source: 'fuel', type: 'fuel', label: '', name: `${tag}: parking, fuel and extras`, rect: at(ex.x0, -D / 2, -Lb / 2 - rw, D / 2), heightM: null });
    // The road: the outer edge of the ring and its inner edge (the clear strip stays inside, against the building).
    if (rd.widthM > 0) roads.push({ building: n, outer: at(-Lb / 2 - rw, -D / 2 - rw, Lb / 2 + rw, D / 2 + rw), inner: at(-Lb / 2 - rc, -D / 2 - rc, Lb / 2 + rc, D / 2 + rc) });
  }
  const sub = north
    ? { x0: ring, y0: Wf - ring - C.substationWidthM, x1: ring + C.gridLengthM, y1: Wf - ring }
    : { x0: ring + C.gridLengthM + gap, y0: Wf - ring - C.gridWidthM, x1: ring + C.gridLengthM + gap + C.substationLengthM, y1: Wf - ring };
  pieces.push({ kind: 'substation', building: null, source: 'grid', type: 'substation', name: `Campus substation, ${Math.round(C.importMVA).toLocaleString('en-GB')} MVA`, rect: sub, heightM: null });
  return {
    lengthM: Lf, widthM: Wf, ringM: ring, pieces, roads, links, road: rd,
    fence: { x0: 0, y0: 0, x1: Lf, y1: Wf },
    roadOuter: { x0: P.fenceZone, y0: P.fenceZone, x1: Lf - P.fenceZone, y1: Wf - P.fenceZone },
    roadInner: { x0: ring, y0: ring, x1: Lf - ring, y1: Wf - ring },
  };
}

// Summed-area table of a 0/1 raster (nx × ny), for counts over any block of cells.
function summed(nx, ny, a) {
  const S = new Float64Array((nx + 1) * (ny + 1));
  for (let j = 0; j < ny; j++) {
    let row = 0;
    for (let i = 0; i < nx; i++) {
      row += a[i + j * nx] ? 1 : 0;
      S[(i + 1) + (j + 1) * (nx + 1)] = S[(i + 1) + j * (nx + 1)] + row;
    }
  }
  // Cells i0..i1-1, j0..j1-1, clamped to the raster (cells outside count as 0).
  return (i0, j0, i1, j1) => {
    const a0 = Math.max(0, Math.min(nx, i0)), a1 = Math.max(0, Math.min(nx, i1));
    const b0 = Math.max(0, Math.min(ny, j0)), b1 = Math.max(0, Math.min(ny, j1));
    if (a1 <= a0 || b1 <= b0) return 0;
    return S[a1 + b1 * (nx + 1)] - S[a0 + b1 * (nx + 1)] - S[a1 + b0 * (nx + 1)] + S[a0 + b0 * (nx + 1)];
  };
}

// ---- Each building placed on its own (owner, 2026-12-16: "a feature where an irregular area is drawn and the artifact
// automatically repositions the buildings in the campus to fit"; draft work package 46, item 6) ----------------------------
//
// In place of one fixed block, the campus substation and then each building's plot (the building, the road round it, its
// yards, its parking end and, when the engines stand beside the halls, their strips) take their own place inside the
// buildable area, so that an odd-shaped site is used. Claude's readings, for the owner to confirm (OPEN-QUESTIONS 325):
//  - The campus substation goes first, nearest the grid POC; each building then takes the free place nearest it, packed
//    against what is already there (the edge of the buildable area, or the gap kept round a plot placed before it).
//  - The plots keep the building design's gap between blocks (15 m, judgement) from each other and from the substation.
//    They may stand against the edge of the buildable area: the site's setback is already outside it.
//  - Each plot is along or across the layout frame (the site's own long side). No other angle is tried.
//  - Several starting points are tried (the POC, then each corner of the buildable area); the one that places the most
//    buildings, then keeps them closest together, is used.
//  - A building that finds no room is drawn beside the site and flagged (flag, never enforce).
// Space planning only, as the rest of the Site tab (OPEN-QUESTIONS 296).
export function placeEachOnSite(site, model, { gapM = null } = {}) {
  if (!site || !site.grid || !model || !model.ok) return null;
  const B = model.block, ex = B.block.extent, C = model.campus, n = C.buildings, gap = gapM != null ? gapM : C.gapM;
  const g = site.grid, cell = g.cell, nx = g.nx, ny = g.ny;
  const Lb = B.building.lengthM, D = B.building.depthM;
  const poc = site.toUV(site.points.poc.xy);
  const Asub = Math.max(1, C.substation.ha * 1e4), subW = Math.sqrt(Asub * 2), subH = Asub / subW;
  let ext = null;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (g.env[i + j * nx]) { if (!ext) ext = { i0: i, i1: i + 1, j0: j, j1: j + 1 }; else { ext.i0 = Math.min(ext.i0, i); ext.i1 = Math.max(ext.i1, i + 1); ext.j0 = Math.min(ext.j0, j); ext.j1 = Math.max(ext.j1, j + 1); } }
  const uvOf = (i, j) => [g.u0 + i * cell, g.v0 + j * cell];
  const starts = [['the grid connection', poc]];
  if (ext) for (const [i, j, w] of [[ext.i0, ext.j0, 'south-west'], [ext.i1, ext.j0, 'south-east'], [ext.i1, ext.j1, 'north-east'], [ext.i0, ext.j1, 'north-west']]) starts.push([`the ${w} corner`, uvOf(i, j)]);
  const dist = (r, q) => Math.hypot(Math.max(r.x0 - q[0], 0, q[0] - r.x1), Math.max(r.y0 - q[1], 0, q[1] - r.y1));
  const centre = (r) => [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2];

  const attempt = (start) => {
    const free = new Uint8Array(nx * ny);
    for (let q = 0; q < free.length; q++) free[q] = g.env[q] ? 1 : 0;
    let count = null;
    const sum = () => { count = summed(nx, ny, free); };
    const take = (r, by) => { // the rectangle and the gap round it are no longer free
      const i0 = Math.max(0, Math.floor((r.x0 - by - g.u0) / cell + 1e-6)), i1 = Math.min(nx, Math.ceil((r.x1 + by - g.u0) / cell - 1e-6));
      const j0 = Math.max(0, Math.floor((r.y0 - by - g.v0) / cell + 1e-6)), j1 = Math.min(ny, Math.ceil((r.y1 + by - g.v0) / cell - 1e-6));
      for (let j = j0; j < j1; j++) if (i1 > i0) free.fill(0, i0 + j * nx, i1 + j * nx);
    };
    // The best free place for a w × h rectangle (either way round when turns is [0, 1]): the lowest score.
    const find = (w, h, score, turns = [0, 1]) => {
      sum(); let best = null;
      for (const turn of turns) {
        const W = turn ? h : w, H = turn ? w : h, cw = Math.ceil(W / cell - 1e-6), ch = Math.ceil(H / cell - 1e-6);
        const du = (cw * cell - W) / 2, dv = (ch * cell - H) / 2;
        for (let j = 0; j + ch <= ny; j++) for (let i = 0; i + cw <= nx; i++) {
          if (!free[i + j * nx] || count(i, j, i + cw, j + ch) !== cw * ch) continue;
          const r = { x0: g.u0 + i * cell + du, y0: g.v0 + j * cell + dv }; r.x1 = r.x0 + W; r.y1 = r.y0 + H;
          // Packed: the share of the cells round it that are not free (the edge, or a gap already kept).
          const ring = 2 * (cw + ch), open = count(i - 1, j, i, j + ch) + count(i + cw, j, i + cw + 1, j + ch) + count(i, j - 1, i + cw, j) + count(i, j + ch, i + cw, j + ch + 1);
          const s = score(r) - 0.35 * Math.max(W, H) * ((ring - open) / ring);
          if (!best || s < best.s - 1e-9) best = { s, r, turn };
        }
      }
      return best;
    };
    const sub = find(subW, subH, (r) => dist(r, start) + (start === poc ? 0 : 0.25 * dist(r, poc)));
    if (sub) take(sub.r, gap);
    const anchor = sub ? centre(sub.r) : start;
    const w = ex.x1 - ex.x0, h = ex.y1 - ex.y0, plots = [];
    for (let k = 0; k < n; k++) {
      const hit = find(w, h, (r) => { const c = centre(r); return Math.hypot(c[0] - anchor[0], c[1] - anchor[1]); });
      if (!hit) break;
      take(hit.r, gap);
      plots.push(hit);
    }
    const all = [...plots.map((p) => p.r), ...(sub ? [sub.r] : [])];
    const hull = all.reduce((m, r) => ({ x0: Math.min(m.x0, r.x0), y0: Math.min(m.y0, r.y0), x1: Math.max(m.x1, r.x1), y1: Math.max(m.y1, r.y1) }), { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity });
    return { sub, plots, spreadM2: all.length ? (hull.x1 - hull.x0) * (hull.y1 - hull.y0) : 0 };
  };
  let best = null, from = null;
  for (const [name, q] of starts) {
    const a = attempt(q);
    if (!best || a.plots.length > best.plots.length || (a.plots.length === best.plots.length && (!!a.sub > !!best.sub || (!!a.sub === !!best.sub && a.spreadM2 < best.spreadM2 - 1)))) { best = a; from = name; }
    if (best.plots.length === n && best.sub && name === starts[0][0]) break; // all placed from the POC: keep it
  }

  // Each building's frame: local x along the building, y across it, (0, 0) at the building's centre. Turned: x runs
  // down v (as placedFrame turns a compound), so the frame is a turn, never a mirror.
  const frameAt = (cx, cy, turn) => (turn ? { swap: true, pt: ([a, b]) => [cx + b, cy - a] } : { swap: false, pt: ([a, b]) => [cx + a, cy + b] });
  const rectOf = (fr, r) => { const a = fr.pt([r.x0, r.y0]), b = fr.pt([r.x1, r.y1]); return { x0: Math.min(a[0], b[0]), y0: Math.min(a[1], b[1]), x1: Math.max(a[0], b[0]), y1: Math.max(a[1], b[1]) }; };
  const xs = site.boundary.uv.map((q) => q[0]), ys = site.boundary.uv.map((q) => q[1]), edge = { x1: Math.max(...xs), y0: Math.min(...ys) };
  const buildings = [], hh = ex.y1 - ex.y0;
  for (let k = 0; k < n; k++) {
    const p = best.plots[k];
    let fr;
    if (p) fr = p.turn ? frameAt(p.r.x0 - ex.y0, p.r.y0 + ex.x1, 1) : frameAt(p.r.x0 - ex.x0, p.r.y0 - ex.y0, 0);
    else { const m = k - best.plots.length; fr = frameAt(edge.x1 + 60 - ex.x0, edge.y0 + m * (hh + gap) - ex.y0, 0); } // beside the site, east of it
    const plot = rectOf(fr, ex), uv = rectOf(fr, { x0: -Lb / 2, y0: -D / 2, x1: Lb / 2, y1: D / 2 });
    buildings.push({ building: k + 1, placed: !!p, turned: !!(p && p.turn), frame: fr, plot, uv });
  }
  const offset = (r) => ({ i0: Math.floor((r.x0 - g.u0) / cell + 1e-9), j0: Math.floor((r.y0 - g.v0) / cell + 1e-9), i1: Math.ceil((r.x1 - g.u0) / cell - 1e-9), j1: Math.ceil((r.y1 - g.v0) / cell - 1e-9) });
  const softCount = summed(nx, ny, g.soft), soft = buildings.filter((b) => { if (!b.placed) return false; const c = offset(b.plot); return softCount(c.i0, c.j0, c.i1, c.j1) > 0; }).map((b) => b.building);
  const hlim = (r) => { const c = offset(r); let m = Infinity; for (let j = Math.max(0, c.j0); j < Math.min(ny, c.j1); j++) for (let i = Math.max(0, c.i0); i < Math.min(nx, c.i1); i++) { const q = i + j * nx; if (g.env[q] && g.hlim[q] < m) m = g.hlim[q]; } return m; };
  const tall = buildings.filter((b) => b.placed && B.building.topOfRoofPlantM > hlim(b.uv) + 1e-9).map((b) => b.building);
  const placedN = buildings.filter((b) => b.placed).length;
  return {
    mode: 'each', fits: placedN === n && !!best.sub, placed: placedN, unplaced: n - placedN, gapM: gap, from,
    buildings, substation: best.sub ? best.sub.r : { x0: edge.x1 + 60, y0: edge.y0 - subH - gap, x1: edge.x1 + 60 + subW, y1: edge.y0 - gap }, substationPlaced: !!best.sub,
    soft, tall, cellM: cell,
  };
}

// The campus frame to the layout frame (uv) for one placement: turned (rot 1: the campus length along v) and mirrored.
function mapper(L, W, rot, fx, fy, U0, V0) {
  return ([x, y]) => (rot
    ? [U0 + (fx ? W - y : y), V0 + (fy ? L - x : x)]
    : [U0 + (fx ? L - x : x), V0 + (fy ? W - y : y)]);
}
function mapRect(T, r) {
  const a = T([r.x0, r.y0]), b = T([r.x1, r.y1]);
  return { x0: Math.min(a[0], b[0]), y0: Math.min(a[1], b[1]), x1: Math.max(a[0], b[0]), y1: Math.max(a[1], b[1]) };
}

// Places the campus. Returns null when the model is not usable; otherwise the placement, the per-piece checks and a
// layout result in the shape the site plan draws (res.layout.placed, res.bs.ground).
// corner (the 3D view with engines beside the halls, OPEN-QUESTIONS 324): of the places where it fits, the one nearest a
// corner of the buildable area comes first, so that the land left over stays in one piece.
export function placeCampusOnSite(site, model, { corner = false } = {}) {
  if (!site || !site.grid || !model || !model.ok) return null;
  const cp = campusPieces(model);
  const g = site.grid, cell = g.cell, nx = g.nx, ny = g.ny;
  const envCount = summed(nx, ny, g.env);
  const softCount = summed(nx, ny, g.soft);
  const poc = site.toUV(site.points.poc.xy);
  const L = cp.lengthM, W = cp.widthM;
  const subRect = cp.pieces.find((p) => p.kind === 'substation').rect;
  const subC = [(subRect.x0 + subRect.x1) / 2, (subRect.y0 + subRect.y1) / 2];
  const toRect = (r, q) => Math.hypot(Math.max(r.x0 - q[0], 0, q[0] - r.x1), Math.max(r.y0 - q[1], 0, q[1] - r.y1));
  const edge = { i0: nx, i1: 0, j0: ny, j1: 0 };
  if (corner) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (g.env[i + j * nx]) { edge.i0 = Math.min(edge.i0, i); edge.i1 = Math.max(edge.i1, i + 1); edge.j0 = Math.min(edge.j0, j); edge.j1 = Math.max(edge.j1, j + 1); }
  const offCorner = (c) => (corner ? Math.min(c.i - edge.i0, edge.i1 - c.i - c.cw) + Math.min(c.j - edge.j0, edge.j1 - c.j - c.ch) : 0);
  const better = (c, b) => (offCorner(c) !== offCorner(b) ? offCorner(c) < offCorner(b) : nearer(c, b));
  const nearer = (c, b) => c.subPocM < b.subPocM - 0.5 || (Math.abs(c.subPocM - b.subPocM) <= 0.5 && c.centreM < b.centreM - 1e-9);
  let best = null; // fits whole: the substation nearest the POC
  let most = null; // fits nowhere: the most buildable land, then the substation nearest the POC
  for (const rot of [0, 1]) {
    const Wu = rot ? W : L, Wv = rot ? L : W;
    const cw = Math.max(1, Math.ceil(Wu / cell - 1e-9)), ch = Math.max(1, Math.ceil(Wv / cell - 1e-9));
    const i0 = Math.min(0, nx - cw), i1 = Math.max(0, nx - cw), j0 = Math.min(0, ny - ch), j1 = Math.max(0, ny - ch);
    // Slack in the last cell: centre the campus in the cells it takes.
    const du = (cw * cell - Wu) / 2, dv = (ch * cell - Wv) / 2;
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const k = envCount(i, j, i + cw, j + ch);
        const whole = k === cw * ch;
        if (!whole && best) continue;
        const U0 = g.u0 + i * cell + du, V0 = g.v0 + j * cell + dv;
        for (const fx of [0, 1]) {
          for (const fy of [0, 1]) {
            const T = mapper(L, W, rot, fx, fy, U0, V0);
            const s = T(subC);
            const cand = { rot, fx, fy, i, j, cw, ch, U0, V0, env: k, cells: cw * ch, subPocM: toRect(mapRect(T, subRect), poc), centreM: Math.hypot(s[0] - poc[0], s[1] - poc[1]) };
            if (whole) { if (!best || better(cand, best)) best = cand; } else if (!most || k > most.env || (k === most.env && better(cand, most))) most = cand;
          }
        }
      }
    }
  }
  const pick = best || most;
  const T = mapper(L, W, pick.rot, pick.fx, pick.fy, pick.U0, pick.V0);
  const cellsOf = (r) => ({ i0: Math.floor((r.x0 - g.u0) / cell + 1e-9), j0: Math.floor((r.y0 - g.v0) / cell + 1e-9), i1: Math.ceil((r.x1 - g.u0) / cell - 1e-9), j1: Math.ceil((r.y1 - g.v0) / cell - 1e-9) });
  const minHeight = (c) => {
    let m = Infinity;
    for (let j = Math.max(0, c.j0); j < Math.min(ny, c.j1); j++) for (let i = Math.max(0, c.i0); i < Math.min(nx, c.i1); i++) {
      const q = i + j * nx;
      if (g.env[q] && g.hlim[q] < m) m = g.hlim[q];
    }
    return m;
  };
  const placed = [], ground = [], pieces = [];
  cp.pieces.forEach((p, index) => {
    const r = mapRect(T, p.rect);
    const c = cellsOf(r), n = Math.max(1, (c.i1 - c.i0) * (c.j1 - c.j0));
    const onEnv = envCount(c.i0, c.j0, c.i1, c.j1), onSoft = softCount(c.i0, c.j0, c.i1, c.j1);
    const broken = [];
    if (onEnv < n) broken.push({ rule: 'partly outside the buildable area' });
    if (onSoft > 0) broken.push({ rule: 'on a soft exclusion' });
    const lim = p.heightM != null ? minHeight(c) : Infinity;
    if (p.heightM != null && Number.isFinite(lim) && p.heightM > lim + 1e-9) broken.push({ rule: `above the ${lim} m height limit` });
    placed.push({ index, x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, broken });
    const areaM2 = (p.rect.x1 - p.rect.x0) * (p.rect.y1 - p.rect.y0);
    ground.push({ name: p.name, label: p.label, source: p.source, type: p.type, areaM2, heightM: p.heightM, stackM: null, clearanceM: 0 });
    pieces.push({ ...p, uv: r, outsideShare: 1 - onEnv / n, soft: onSoft > 0, overHeight: broken.some((b) => /height/.test(b.rule)), heightLimitM: Number.isFinite(lim) ? lim : null });
  });
  const ringXY = (r) => [[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]].map((q) => site.toXYfromUV(T(q)));
  const outsideM2 = (pick.cells - pick.env) * cell * cell;
  // The roads, drawn under the blocks: the loop road inside the fence zone, and the road round each building.
  const roadShapes = [
    ...(cp.roadOuter.x1 > cp.roadInner.x1 + 1e-6 ? [{ key: 'loop', className: 'sp-loop-road', rings: [ringXY(cp.roadOuter), ringXY(cp.roadInner)], title: 'Loop road' }] : []),
    ...cp.roads.map((q) => ({ key: `road${q.building}`, className: 'sp-road-ring', rings: [ringXY(q.outer), ringXY(q.inner)], title: `Building ${q.building}: road round the building, ${cp.road.widthM} m wide, ${cp.road.clearM} m clear of each face` })),
    ...cp.links.map((q, i) => ({ key: `link${i}`, className: 'sp-link-road', rings: [ringXY(q.rect)], title: `Building ${q.building}: link road through the generator yard, ${cp.road.linkM} m wide, from the road round the building to the campus roads` })),
  ];
  return {
    fits: !!best,
    outsideM2, outsideHa: outsideM2 / 1e4,
    lengthM: L, widthM: W,
    alongLongSide: pick.rot === 0, // the campus length along the site's long side (the layout frame's u)
    mirrored: { x: !!pick.fx, y: !!pick.fy },
    subPocM: pick.subPocM, pocIsDefault: !!site.points.poc.isDefault,
    cellM: cell,
    // The campus frame and its place, for the 3D site (siteScene.js): a campus point [x, y] to the layout frame.
    frame: cp, toUV: T, turned: !!pick.rot,
    pieces,
    buildings: pieces.filter((p) => p.kind === 'building'),
    flagged: pieces.filter((p) => placed[pieces.indexOf(p)].broken.length > 0),
    roadShapes,
    road: cp.road,
    outlines: [
      { key: 'fence', className: 'sp-fence', xy: ringXY(cp.fence), title: `Fence, ${Math.round(L).toLocaleString('en-GB')} × ${Math.round(W).toLocaleString('en-GB')} m` },
    ],
    res: { layout: { placed, unplaced: [], fill: null, cell }, bs: { ground } },
  };
}
