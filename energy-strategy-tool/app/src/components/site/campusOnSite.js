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
    if (yN > 0) {
      pieces.push({
        kind: 'yard', building: n, source: 'diesel', type: 'genset', name: `${tag}: generator yard`,
        rect: at(-Lb / 2, D / 2 + rw, Lb / 2 - lk, D / 2 + rw + yN), heightM: null,
      });
    }
    if (yS > 0) {
      pieces.push({
        kind: 'yard', building: n, source: 'diesel', type: 'genset', name: `${tag}: generator yard`,
        rect: at(-Lb / 2, -D / 2 - rw - yS, Lb / 2 - lk, -D / 2 - rw), heightM: null,
      });
    }
    if (lk > 0 && yN > 0) links.push({ building: n, rect: at(Lb / 2 - lk, D / 2 + rw, Lb / 2, D / 2 + rw + yN) });
    if (lk > 0 && yS > 0) links.push({ building: n, rect: at(Lb / 2 - lk, -D / 2 - rw - yS, Lb / 2, -D / 2 - rw) });
    if (hr > 0) {
      pieces.push({
        kind: 'hr', building: n, source: 'cooling', type: 'heatRejection', name: `${tag}: heat rejection on the ground`,
        rect: at(Lb / 2 + rw, -D / 2, Lb / 2 + rw + hr, D / 2), heightM: null,
      });
    }
    if (ex.x0 < -Lb / 2 - rw - 1e-6) {
      pieces.push({
        kind: 'west', building: n, source: 'fuel', type: 'fuel', label: '', name: `${tag}: parking, fuel and extras`,
        rect: at(ex.x0, -D / 2, -Lb / 2 - rw, D / 2), heightM: null,
      });
    }
    // The road: the outer edge of the ring and its inner edge (the clear strip stays inside, against the building).
    if (rd.widthM > 0) {
      roads.push({
        building: n, outer: at(-Lb / 2 - rw, -D / 2 - rw, Lb / 2 + rw, D / 2 + rw),
        inner: at(-Lb / 2 - rc, -D / 2 - rc, Lb / 2 + rc, D / 2 + rc),
      });
    }
  }
  const sub = north
    ? { x0: ring, y0: Wf - ring - C.substationWidthM, x1: ring + C.gridLengthM, y1: Wf - ring }
    : { x0: ring + C.gridLengthM + gap, y0: Wf - ring - C.gridWidthM, x1: ring + C.gridLengthM + gap + C.substationLengthM, y1: Wf - ring };
  pieces.push({
    kind: 'substation', building: null, source: 'grid', type: 'substation',
    name: `Campus substation, ${Math.round(C.importMVA).toLocaleString('en-GB')} MVA`, rect: sub, heightM: null,
  });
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
// turns: which way round the plots may stand; [0] or [1] keeps them all parallel. starts: only the starting points
// from the first to before the second, and the first that places every building is kept (for counting how many a site takes).
// Space planning only, as the rest of the Site tab (OPEN-QUESTIONS 296).
export function placeEachOnSite(site, model, { gapM = null, turns = [0, 1], starts: which = [0, 5] } = {}) {
  if (!site || !site.grid || !model || !model.ok) return null;
  const B = model.block, ex = B.block.extent, C = model.campus, n = C.buildings, gap = gapM != null ? gapM : C.gapM;
  const g = site.grid, cell = g.cell, nx = g.nx, ny = g.ny;
  const Lb = B.building.lengthM, D = B.building.depthM;
  const poc = site.toUV(site.points.poc.xy);
  const Asub = Math.max(1, C.substation.ha * 1e4), subW = Math.sqrt(Asub * 2), subH = Asub / subW;
  let ext = null;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    if (g.env[i + j * nx]) {
      if (!ext) {
        ext = { i0: i, i1: i + 1, j0: j, j1: j + 1 };
      } else {
        ext.i0 = Math.min(ext.i0, i);
        ext.i1 = Math.max(ext.i1, i + 1);
        ext.j0 = Math.min(ext.j0, j);
        ext.j1 = Math.max(ext.j1, j + 1);
      }
    }
  }
  const uvOf = (i, j) => [g.u0 + i * cell, g.v0 + j * cell];
  const starts = [['the grid connection', poc]];
  if (ext) {
    for (const [i, j, w] of [
      [ext.i0, ext.j0, 'south-west'], [ext.i1, ext.j0, 'south-east'], [ext.i1, ext.j1, 'north-east'],
      [ext.i0, ext.j1, 'north-west'],
    ]) {
      starts.push([`the ${w} corner`, uvOf(i, j)]);
    }
  }
  const dist = (r, q) => Math.hypot(Math.max(r.x0 - q[0], 0, q[0] - r.x1), Math.max(r.y0 - q[1], 0, q[1] - r.y1));
  const centre = (r) => [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2];

  const attempt = (start) => {
    const free = new Uint8Array(nx * ny), w1 = nx + 1, S = new Int32Array(w1 * (ny + 1)); let dirty = 0;
    for (let q = 0; q < free.length; q++) free[q] = g.env[q] ? 1 : 0;
    const sum = () => {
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
    const take = (r, by) => { // the rectangle and the gap round it are no longer free
      const i0 = Math.max(0, Math.floor((r.x0 - by - g.u0) / cell + 1e-6)), i1 = Math.min(nx, Math.ceil((r.x1 + by - g.u0) / cell - 1e-6));
      const j0 = Math.max(0, Math.floor((r.y0 - by - g.v0) / cell + 1e-6)), j1 = Math.min(ny, Math.ceil((r.y1 + by - g.v0) / cell - 1e-6));
      for (let j = j0; j < j1; j++) if (i1 > i0) free.fill(0, i0 + j * nx, i1 + j * nx);
      dirty = Math.min(dirty, j0);
    };
    // The best free place for a w × h rectangle (either way round when turns is [0, 1]): the lowest score, the first from
    // the south-west of two as good. to: the point the score measures from (score(r) is never less than the distance from
    // it to the rectangle's middle, less slack), so the rows nearest it are looked at first and the hopeless ones not at all.
    const find = (w, h, score, to, slack = 0, turns = [0, 1]) => {
      sum(); let best = null, top = Infinity;
      for (const turn of turns) {
        const W = turn ? h : w, H = turn ? w : h, cw = Math.ceil(W / cell - 1e-6), ch = Math.ceil(H / cell - 1e-6), all = cw * ch;
        const du = (cw * cell - W) / 2, dv = (ch * cell - H) / 2, hug = 0.35 * Math.max(W, H), rows = [];
        for (let j = 0; j + ch <= ny; j++) rows.push([Math.abs(g.v0 + j * cell + dv + H / 2 - to[1]), j]);
        rows.sort((a, b) => a[0] - b[0]);
        for (const [far, j] of rows) {
          if (far - slack - hug > top + 1e-9) break;
          const a = j * w1, b = a + ch * w1;
          for (let i = 0; i + cw <= nx; i++) {
            if (S[b + i + cw] - S[a + i + cw] - S[b + i] + S[a + i] !== all) continue;
            const r = { x0: g.u0 + i * cell + du, y0: g.v0 + j * cell + dv }; r.x1 = r.x0 + W; r.y1 = r.y0 + H;
            const at = score(r); if (at - hug > top + 1e-9) continue; // cannot be better
            // Packed: the share of the cells round it that are not free (the edge, or a gap already kept).
            const ring = 2 * (cw + ch),
              open = count(i - 1, j, i, j + ch) + count(i + cw, j, i + cw + 1, j + ch) + count(i, j - 1, i + cw, j) + count(i, j + ch, i + cw, j + ch + 1);
            const s = at - hug * ((ring - open) / ring);
            if (!best || s < top - 1e-9 || (s < top + 1e-9 && turn === best.turn && (j < best.j || (j === best.j && i < best.i)))) {
              top = s;
              best = { s, r, turn, i, j };
            }
          }
        }
      }
      return best;
    };
    const sub = find(subW, subH, (r) => dist(r, start) + (start === poc ? 0 : 0.25 * dist(r, poc)), start, Math.max(subW, subH) / 2);
    if (sub) take(sub.r, gap);
    const anchor = sub ? centre(sub.r) : start;
    const w = ex.x1 - ex.x0, h = ex.y1 - ex.y0, plots = [];
    for (let k = 0; k < n; k++) {
      const hit = find(w, h, (r) => { const c = centre(r); return Math.hypot(c[0] - anchor[0], c[1] - anchor[1]); }, anchor, 0, turns);
      if (!hit) break;
      take(hit.r, gap);
      plots.push(hit);
    }
    const all = [...plots.map((p) => p.r), ...(sub ? [sub.r] : [])];
    const hull = all.reduce(
      (m, r) => ({ x0: Math.min(m.x0, r.x0), y0: Math.min(m.y0, r.y0), x1: Math.max(m.x1, r.x1), y1: Math.max(m.y1, r.y1) }),
      { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }
    );
    return { sub, plots, spreadM2: all.length ? (hull.x1 - hull.x0) * (hull.y1 - hull.y0) : 0 };
  };
  let best = null, from = null;
  for (const [name, q] of starts.slice(...which)) {
    const a = attempt(q);
    if (!best || a.plots.length > best.plots.length
      || (a.plots.length === best.plots.length && (!!a.sub > !!best.sub || (!!a.sub === !!best.sub && a.spreadM2 < best.spreadM2 - 1)))) {
      best = a;
      from = name;
    }
    if (best.plots.length === n && best.sub && (which[1] - which[0] < 5 || name === starts[0][0])) break; // all placed from the POC: keep it
  }

  return placement(
    site, model,
    {
      slots: best.plots.map((p) => ({ r: p.r, face: p.turn ? '+v' : '-u', across: 1 })), sub: best.sub ? best.sub.r : null, subW,
      subH, gap, from,
    }
  );
}

// A placement from its plots, in the shape siteScene.js draws. slots: { r: the plot, face: the way its office and parking
// end looks ('+u', '-u', '+v' or '-v'), across: 1 or -1, the way the building's own y runs }. A building with no slot is
// set beside the site. Local x runs along the building from its office end, y across it, (0, 0) at the building's centre.
function placement(site, model, { slots, sub, subW, subH, gap, from, plan = null }) {
  const B = model.block, ex = B.block.extent, n = model.campus.buildings, g = site.grid, cell = g.cell, nx = g.nx, ny = g.ny;
  const Lb = B.building.lengthM, D = B.building.depthM;
  const frameOf = ({ r, face, across }) => {
    const alongU = face[1] === 'u', way = face[0] === '-' ? 1 : -1, x0 = alongU ? r.x0 : r.y0, y0 = alongU ? r.y0 : r.x0;
    const cx = way > 0 ? x0 - ex.x0 : x0 + ex.x1, cy = across > 0 ? y0 - ex.y0 : y0 + ex.y1;
    return alongU
      ? { swap: false, pt: ([a, b]) => [cx + way * a, cy + across * b] }
      : { swap: true, pt: ([a, b]) => [cy + across * b, cx + way * a] };
  };
  const rectOf = (fr, r) => {
    const a = fr.pt([r.x0, r.y0]), b = fr.pt([r.x1, r.y1]);
    return { x0: Math.min(a[0], b[0]), y0: Math.min(a[1], b[1]), x1: Math.max(a[0], b[0]), y1: Math.max(a[1], b[1]) };
  };
  const xs = site.boundary.uv.map((q) => q[0]), ys = site.boundary.uv.map((q) => q[1]), edge = { x1: Math.max(...xs), y0: Math.min(...ys) };
  const buildings = [], w = ex.x1 - ex.x0, h = ex.y1 - ex.y0;
  for (let k = 0; k < n; k++) {
    const p = slots[k], y0 = edge.y0 + (k - slots.length) * (h + gap); // no slot: beside the site, east of it
    const fr = frameOf(p || { r: { x0: edge.x1 + 60, y0, x1: edge.x1 + 60 + w, y1: y0 + h }, face: '-u', across: 1 });
    buildings.push({
      building: k + 1, placed: !!p, turned: !!p && fr.swap, frame: fr, plot: rectOf(fr, ex),
      uv: rectOf(fr, { x0: -Lb / 2, y0: -D / 2, x1: Lb / 2, y1: D / 2 }),
    });
  }
  const offset = (r) => ({
    i0: Math.floor((r.x0 - g.u0) / cell + 1e-9), j0: Math.floor((r.y0 - g.v0) / cell + 1e-9),
    i1: Math.ceil((r.x1 - g.u0) / cell - 1e-9), j1: Math.ceil((r.y1 - g.v0) / cell - 1e-9),
  });
  const softCount = summed(nx, ny, g.soft),
    soft = buildings.filter((b) => { if (!b.placed) return false; const c = offset(b.plot); return softCount(c.i0, c.j0, c.i1, c.j1) > 0; }).map((b) => b.building);
  const hlim = (r) => {
    const c = offset(r);
    let m = Infinity;
    for (let j = Math.max(0, c.j0); j < Math.min(ny, c.j1); j++) for (let i = Math.max(0, c.i0); i < Math.min(nx, c.i1); i++) {
      const q = i + j * nx;
      if (g.env[q] && g.hlim[q] < m) m = g.hlim[q];
    }
    return m;
  };
  const tall = buildings.filter((b) => b.placed && B.building.topOfRoofPlantM > hlim(b.uv) + 1e-9).map((b) => b.building);
  const placedN = buildings.filter((b) => b.placed).length;
  return {
    mode: 'each', fits: placedN === n && !!sub, placed: placedN, unplaced: n - placedN, gapM: gap, from,
    buildings, substation: sub || { x0: edge.x1 + 60, y0: edge.y0 - subH - gap, x1: edge.x1 + 60 + subW, y1: edge.y0 - gap }, substationPlaced: !!sub,
    soft, tall, cellM: cell, plan, spreadM2: buildings.filter((b) => b.placed).reduce(
      (m, b) => [Math.min(m[0], b.plot.x0), Math.min(m[1], b.plot.y0), Math.max(m[2], b.plot.x1), Math.max(m[3], b.plot.y1)],
      [Infinity, Infinity, -Infinity, -Infinity]
    ).reduce(
      (s, v, i, m) => (i === 2 ? (m[2] - m[0]) * (m[3] - m[1]) : s), 0
    ),
  };
}

// ---- A planned campus (owner, 2026-12-21: "a well thought out campus that looks like something it would've built") -----
//
// Buildings in parallel rows on both sides of an avenue, their office and parking ends facing it, their yards side by side
// with a service street between them; the way in crosses the rows at right angles, or runs straight into the avenue when
// the entrance is at its end. Every arrangement is tried both ways round, with one avenue or more, at several offsets, each
// row cut by the site's own outline. Gives, one at a time and the best of each kind first, at most `most` arrangements that hold every
// building and the campus substation and leave needM2 of open land for the plant and the ponds, in the same shape as placeEachOnSite plus plan (the avenue, the way in and the streets,
// for roadNet.js and the landscape); siteScene.js then checks each for the plant and the ponds. Space planning only.
//
// Judgements, all for the look and for access: the space between the two office fronts (AVENUE_M: a 10 m carriageway with
// a verge and a row of trees each side; the narrower ones only when the site is tight), the space the way in takes through
// the rows (ENTRY_M), a 7 m service street, LANE_M from a plot's edge to the middle of the street round it.
const AVENUE_M = [44, 34, 25, 18], ENTRY_M = [44, 30], MAIN_M = 10, STREET_M = 7, LANE_M = 4;
const FRONT_M = [32, 13]; // from the middle of the way in to the nearest switchyard: a planted strip of 27 m; less when the site is tight
const SUB_ASPECT = [2, 2.35, 2.8, 3.4]; // the campus substation's length over its depth: the same land, a shallower strip

// The buildable land of a site seen along u and along v: its extent, how many cells and a count of any block of them. Kept
// with the site's grid, as every arrangement tried reads it.
const LAND = new WeakMap();
function turnedLand(G) {
  if (LAND.has(G)) return LAND.get(G);
  const out = [0, 1].map((o) => {
    const na = o ? G.ny : G.nx, nb = o ? G.nx : G.ny, a0 = o ? G.v0 : G.u0, b0 = o ? G.u0 : G.v0, cell = G.cell,
      env = new Uint8Array(na * nb);
    let cells = 0;
    let A0 = Infinity, A1 = -Infinity, B0 = Infinity, B1 = -Infinity;
    for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) {
      if (G.env[o ? j + i * G.nx : i + j * G.nx]) {
        cells++;
        env[i + j * na] = 1;
        A0 = Math.min(A0, a0 + i * cell);
        A1 = Math.max(A1, a0 + (i + 1) * cell);
        B0 = Math.min(B0, b0 + j * cell);
        B1 = Math.max(B1, b0 + (j + 1) * cell);
      }
    }
    return { A0, A1, B0, B1, cells, count: summed(na, nb, env) };
  });
  LAND.set(G, out); return out;
}
export const buildableM2 = (site) => turnedLand(site.grid)[0].cells * site.grid.cell * site.grid.cell;

// quick: only the narrow avenues, for counting how many buildings the site takes.
export function* plannedOnSite(site, model, { most = 48, needM2 = 0, quick = false } = {}) {
  if (!site || !site.grid || !model || !model.ok) return;
  const ex = model.block.block.extent, C = model.campus, n = C.buildings, g = C.gapM, G = site.grid, cell = G.cell;
  const pa = ex.y1 - ex.y0, pb = ex.x1 - ex.x0; // a plot across the yards, and from its office end to its far end
  const poc = site.toUV(site.points.poc.xy), acc0 = site.points.access && site.points.access[0], ring = site.boundary.uv;
  const acc = acc0 ? site.toUV(acc0.xy) : poc, slides = !acc0 || acc0.isDefault; // an entrance nobody has placed may move along its side
  const Asub = Math.max(1, C.substation.ha * 1e4), uneven = Math.abs(ex.y1 + ex.y0) > 1;
  // The side of the outline the entrance is on, and the way in from it.
  let side = null;
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i], q = ring[(i + 1) % ring.length], dx = q[0] - p[0], dy = q[1] - p[1], L2 = dx * dx + dy * dy; if (L2 < 1) continue;
    const t = Math.max(0, Math.min(1, ((acc[0] - p[0]) * dx + (acc[1] - p[1]) * dy) / L2)),
      d = Math.hypot(acc[0] - p[0] - t * dx, acc[1] - p[1] - t * dy);
    if (!side || d < side.d) side = { d, p, q };
  }
  const area = ring.reduce((s, a, i) => { const b = ring[(i + 1) % ring.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) > 0 ? 1 : -1;
  const inward = [(-(side.q[1] - side.p[1])) * area, (side.q[0] - side.p[0]) * area];
  // An entrance with a hard exclusion in the first 100 m of its way in is a poor one, when it may stand elsewhere (judgement).
  const hard = (site.exclusions || []).filter((x) => x.hard).map((x) => x.uv);
  const within = (r, x, y) => {
    let v = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      if ((r[i][1] > y) !== (r[j][1] > y) && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) v = !v;
    }
    return v;
  };
  const barred = (p, d, o) => {
    for (let t = 0; t <= 100; t += 10) {
      const a = p[0] + d[0] * t, b = p[1] + d[1] * t;
      if (hard.some((r) => (o ? within(r, b, a) : within(r, a, b)))) return 40;
    }
    return 0;
  };
  const cands = [];
  for (const o of [0, 1]) { // the avenue along u, or along v; a runs along it, b across it
    const na = o ? G.ny : G.nx, nb = o ? G.nx : G.ny, a0 = o ? G.v0 : G.u0, b0 = o ? G.u0 : G.v0,
      { A0, A1, B0, B1, cells, count } = turnedLand(G)[o];
    if (!cells || n * pa * pb + Asub + needM2 > cells * cell * cell) return; // not enough land, whatever the arrangement
    const ab = (q) => (o ? [q[1], q[0]] : q);
    const free = (x0, y0) => {
      const i0 = Math.floor((x0 - a0) / cell + 1e-6), i1 = Math.ceil((x0 + pa - a0) / cell - 1e-6),
        j0 = Math.floor((y0 - b0) / cell + 1e-6), j1 = Math.ceil((y0 + pb - b0) / cell - 1e-6);
      return i0 >= 0 && j0 >= 0 && count(i0, j0, i1, j1) === (i1 - i0) * (j1 - j0);
    };
    const e = ab(acc), P = ab(poc), into = ab(inward), across = Math.abs(into[1]) >= Math.abs(into[0]), up = into[1] > 0,
      s0 = ab(side.p), s1 = ab(side.q);
    // The entrance moved along its side to where the way in crosses it (k 0: at a; k 1: at b).
    const gate = (x, k) => {
      const t = (x - s0[k]) / (s1[k] - s0[k]);
      if (!(t > 0.02 && t < 0.98)) return null;
      return [s0[0] + t * (s1[0] - s0[0]), s0[1] + t * (s1[1] - s0[1])];
    };
    const pitch = pa + g,
      steps = (from, to, by) => { const out = []; for (let x = from; x <= to + 1e-6; x += by) out.push(x); return out; };
    const flush = (E) => {
      const out = [];
      for (let k = 1; k * pitch - g + E / 2 <= A1 - A0; k++) out.push(A1 - (k * pitch - g) - E / 2, A0 + (k * pitch - g) + E / 2);
      return out;
    };
    for (const A of quick ? AVENUE_M.slice(-1) : AVENUE_M) for (const first of [1, -1]) {
      const rowsAt = (t) => {
        const out = [];
        let b = t, f = first;
        if (f < 0) b += A;
        while (b + pb <= B1 + 1e-6) { out.push({ b, face: f, av: f > 0 ? b + pb + A / 2 : b - A / 2 }); b += pb + (f > 0 ? A : g); f = -f; }
        return out;
      };
      const full = rowsAt(B0), offsets = new Set(steps(B0, B0 + pb + Math.max(A, g), 20));
      for (let k = 0; k < full.length; k++) { const slack = B1 - (full[k].b + pb); if (slack > 0) offsets.add(B0 + slack); }
      if (!across) for (const r of full) for (let t = e[1] - r.av + B0; t < B0 + pb + A; t += 2 * pb + A + g) if (t >= B0) offsets.add(t);
      for (const t of offsets) {
        const rows = rowsAt(t); if (!rows.length) continue;
        const ways = across
          ? (quick
            ? ENTRY_M.slice(-1)
            : ENTRY_M).flatMap((E) => [...new Set([
              e[0], ...flush(E), ...steps(Math.max(A0, e[0] - 240), Math.min(A1, e[0] + 240), 60),
            ])].map((c) => ({ c, E })))
          : [{ c: A0, E: 0, dir: 1 }, { c: A1, E: 0, dir: -1 }, { c: (A0 + A1) / 2, E: g, dir: 0 }];
        for (const { c, E, dir = 0 } of ways) {
          if (c < A0 || c > A1) continue;
          const slots = [];
          rows.forEach((r, k) => {
            if (dir >= 0) {
              for (let x = c + E / 2; x + pa <= A1 + 1e-6;) if (free(x, r.b)) { slots.push({ a: x, k }); x += pitch; } else x += cell;
            }
            if (dir <= 0) {
              for (let x = c - E / 2 - pa; x >= A0 - 1e-6;) if (free(x, r.b)) { slots.push({ a: x, k }); x -= pitch; } else x -= cell;
            }
          });
          if (slots.length < n) continue;
          const near = across ? c : e[0], rowGap = (q) => Math.abs(rows[q.k].b + pb / 2 - (across ? e[1] : e[1])),
            col = (q) => Math.abs(q.a + pa / 2 - near);
          const keys = slots.length === n
            ? [col]
            : [(q) => Math.round(col(q) / 40) * 1e4 + rowGap(q), (q) => Math.round(Math.abs(rows[q.k].av - e[1]) / 40) * 1e4 + col(q)];
          for (const key of keys) {
            const use = slots.length === n ? slots : [...slots].sort((x, y) => key(x) - key(y)).slice(0, n);
            const left = Math.min(...use.map((q) => q.a)), right = Math.max(...use.map((q) => q.a)) + pa,
              bot = Math.min(...use.map((q) => rows[q.k].b)), top = Math.max(...use.map((q) => rows[q.k].b)) + pb;
            const ks = [...new Set(use.map((q) => q.k))], avs = [...new Set(ks.map((k) => rows[k].av))],
              per = avs.map((v) => [1, -1].map((f) => use.filter((q) => rows[q.k].av === v && rows[q.k].face === f).length));
            // The main avenue: the one with the most buildings on it.
            const main = avs[per.reduce((m, q, i) => (q[0] + q[1] > per[m][0] + per[m][1] ? i : m), 0)];
            let door = e, moved = 0;
            if (slides) {
              const q = across ? gate(c, 0) : gate(main, 1);
              if (q) { door = q; moved = Math.hypot(q[0] - e[0], q[1] - e[1]); }
            }
            const jog = across ? Math.abs(door[0] - c) : Math.abs(door[1] - main);
            const lines = new Set(use.map((q) => Math.round(q.a / 6))).size, cols = Math.ceil(n / ks.length);
            const bad = 0.12 * moved + (jog > 3
              ? 12 + 0.12 * jog
              : 0) + 40 * (((right - left) * (top - bot)) / (n * pa * pb) - 1) + 4 * Math.max(0, lines - cols)
              + per.reduce(
                (s, q) => s + (q[0] && q[1] ? 4 * Math.abs(q[0] - q[1]) : 10), 0
              ) + 5 * (avs.length - 1) + AVENUE_M.indexOf(A) * 5 + (across
                ? ENTRY_M.indexOf(E) * 3
                : 0);
            cands.push({
              bad: bad + (hard.length && slides ? barred(door, across ? [0, up ? 1 : -1] : [into[0] > 0 ? 1 : -1, 0], o) : 0), o,
              A, E, c, first, rows, use, main, avs, door, across, up, jog,
              group: `${o}|${A}|${first}|${E}|${Math.min(3, Math.floor(Math.hypot(Math.max(left - P[0], 0, P[0] - right), Math.max(bot - P[1], 0, P[1] - top)) / 65))}`,
            });
          }
        }
      }
    }
  }
  cands.sort((x, y) => x.bad - y.bad);
  // A spread of them: the best two of each kind (which way round, how wide, how much land is left at the grid connection), then the campus substation in the land left.
  // Those that differ most come first: the tidiest for each amount of land left at the grid connection, then the next.
  const seen = new Set(), tally = new Map(), kinds = new Map(), list = []; let given = 0;
  for (const q of cands) {
    const id = q.use.map((s) => `${Math.round(s.a / 8)},${Math.round(q.rows[s.k].b / 8)}`).sort().join(' ') + q.o;
    if (seen.has(id)) continue;
    seen.add(id);
    const g4 = tally.get(q.group) || 0; if (g4 >= 4) continue; tally.set(q.group, g4 + 1);
    const kind = `${q.o}|${q.group.split('|').pop()}`; q.turn = kinds.get(kind) || 0; kinds.set(kind, q.turn + 1); list.push(q);
  }
  list.sort((x, y) => x.turn - y.turn || x.bad - y.bad);
  for (const front of quick ? FRONT_M.slice(-1) : FRONT_M) { tally.clear(); given = 0; for (const q of list) {
    const k = tally.get(q.group) || 0; if (k >= 2) continue;
    const pl = finish(q, front); if (!pl) continue;
    tally.set(q.group, k + 1); yield pl; if (++given >= most) break;
  } }

  function finish(q, front) {
    const { o, rows, use, c, E, A } = q, uv = ([a, b]) => (o ? [b, a] : [a, b]),
      box = (x0, y0, x1, y1) => { const p = uv([x0, y0]), r = uv([x1, y1]); return { x0: Math.min(p[0], r[0]), y0: Math.min(p[1], r[1]), x1: Math.max(p[0], r[0]), y1: Math.max(p[1], r[1]) }; };
    const used = [...new Set(use.map((s) => s.k))].sort((x, y) => x - y).map((k) => ({
      ...rows[k], cols: use.filter((s) => s.k === k).map((s) => s.a).sort((x, y) => x - y),
    }));
    const streets = [], keep = [],
      put = (p, r, w) => { if (Math.hypot(p[0] - r[0], p[1] - r[1]) > 1) streets.push({ from: uv(p), to: uv(r), w }); };
    const backOf = (r) => {
      const edge = r.face > 0 ? r.b : r.b + pb,
        mate = used.find((x) => x !== r && x.face === -r.face && Math.abs((x.face > 0 ? x.b : x.b + pb) - edge) < g + 1);
      return edge - r.face * (mate ? g / 2 : LANE_M);
    };
    const span = (v) => {
      const rs = used.filter((r) => r.av === v);
      return [Math.min(...rs.map((r) => r.cols[0])) - LANE_M, Math.max(...rs.map((r) => r.cols[r.cols.length - 1])) + pa + LANE_M];
    };
    const at = q.across ? c : null, avenues = [];
    // The avenues between the rows.
    for (const v of q.avs) {
      let [x0, x1] = span(v);
      if (at != null) { x0 = Math.min(x0, at); x1 = Math.max(x1, at); }
      avenues.push({ from: uv([x0, v]), to: uv([x1, v]), width: MAIN_M });
      put([x0, v], [x1, v], MAIN_M);
      keep.push(box(x0, v - A / 2, x1, v + A / 2));
    }
    // The way in: straight from the entrance through the rows to the furthest avenue; or along the main avenue's own line.
    let way, turn = null;
    if (q.across) {
      const far = q.up ? Math.max(...q.avs) : Math.min(...q.avs), s = q.up ? 1 : -1,
        near = q.up ? Math.min(...used.map((r) => r.b)) : Math.max(...used.map((r) => r.b)) + pb;
      if (q.jog > 3) {
        const lane = near - s * LANE_M;
        turn = [q.door, [q.door[0], lane], [c, lane]];
        way = [[c, lane], [c, far]];
      } else {
        way = [[c, q.door[1]], [c, far]];
      }
      const beyond = q.up
        ? Math.max(...used.filter((r) => r.av === far).map((r) => r.b)) + pb + LANE_M
        : Math.min(...used.filter((r) => r.av === far).map((r) => r.b)) - LANE_M;
      if (s * beyond > s * far + A) put([c, far], [c, beyond], STREET_M);
    } else {
      const [x0, x1] = span(q.main), end = Math.abs(q.door[0] - x0) < Math.abs(q.door[0] - x1) ? x0 : x1;
      if (q.jog > 3) {
        turn = [q.door, [end, q.door[1]], [end, q.main]];
        way = [[end, q.main], [end === x0 ? x1 : x0, q.main]];
      } else {
        way = [[q.door[0], q.main], [end === x0 ? x1 : x0, q.main]];
      }
    }
    const legs = turn ? [[turn[0], turn[1]], [turn[1], turn[2]], way] : [way];
    for (const [p, r] of legs) {
      put(p, r, MAIN_M);
      const h = 13;
      keep.push(box(
        Math.min(p[0], r[0]) - (p[0] === r[0] ? h : 0), Math.min(p[1], r[1]) - (Math.abs(p[1] - r[1]) < 3 ? h : 0),
        Math.max(p[0], r[0]) + (Math.abs(p[0] - r[0]) < 3 ? h : 0), Math.max(p[1], r[1]) + (Math.abs(p[1] - r[1]) < 3 ? h : 0)
      ));
    }
    // The green front: from the entrance to the first row, wider, so that nobody arrives between two switchyards.
    if (q.across) {
      const s = q.up ? 1 : -1, near = q.up ? Math.min(...used.map((r) => r.b)) : Math.max(...used.map((r) => r.b)) + pb, x = q.door[0];
      keep.push(box(x - front, Math.min(q.door[1], near - s * LANE_M), x + front, Math.max(q.door[1], near - s * LANE_M)));
    } else {
      const y = q.door[1], xs = used.flatMap((r) => [r.cols[0], r.cols[r.cols.length - 1] + pa]),
        end = Math.abs(q.door[0] - Math.min(...xs)) < Math.abs(q.door[0] - Math.max(...xs)) ? Math.min(...xs) - LANE_M : Math.max(...xs) + LANE_M;
      keep.push(box(Math.min(q.door[0], end), y - front, Math.max(q.door[0], end), y + front));
    }
    // Round each row: the back lane, a street in each gap between two yards and one at each end; and at each building two
    // short roads at each end, in line with the road round it.
    const rd = model.block.block.road, reach = model.block.building.depthM / 2 + rd.clearM + rd.widthM / 2, slots = [];
    for (const r of used) {
      const back = backOf(r), last = r.cols[r.cols.length - 1] + pa;
      put([r.cols[0] - LANE_M, back], [last + LANE_M, back], STREET_M);
      put([r.cols[0] - LANE_M, back], [r.cols[0] - LANE_M, r.av], STREET_M);
      put([last + LANE_M, back], [last + LANE_M, r.av], STREET_M);
      r.cols.forEach((x, i) => {
        if (i) {
          const gapM = x - r.cols[i - 1] - pa, m = x - gapM / 2;
          if (gapM < 24) {
            put([m, back], [m, r.av], STREET_M);
          } else if (!(at != null && Math.abs(at - m) < gapM / 2)) {
            for (const y of [x - LANE_M, r.cols[i - 1] + pa + LANE_M]) put([y, back], [y, r.av], STREET_M);
          }
        }
        // Buildings with one deeper yard: mirrored in turn, so the deep yards stand in pairs.
        const face = `${r.face > 0 ? '+' : '-'}${o ? 'u' : 'v'}`, turnOnly = face === '-u' || face === '+v' ? 1 : -1, acrossWay = uneven ? (i % 2 ? -1 : 1) : turnOnly;
        slots.push({ r: box(x, r.b, x + pa, r.b + pb), face, across: acrossWay, a: x, row: r });
        const mid = acrossWay > 0 ? x - ex.y0 : x + ex.y1;
        for (const s of rd.widthM > 0
          ? [-1, 1]
          : []) for (const [p, w] of [
            [
              r.av,
              r.face > 0
                ? r.b + pb - (-ex.x0 - model.block.building.lengthM / 2 - rd.clearM)
                : r.b + (-ex.x0 - model.block.building.lengthM / 2 - rd.clearM),
            ],
            [back, r.face > 0 ? r.b + rd.widthM : r.b + pb - rd.widthM],
          ]) {
          put([mid + s * reach, p], [mid + s * reach, w], STREET_M);
        }
      });
    }
    // The campus substation: the free place nearest the grid connection, g from every plot and clear of the avenue.
    const nx = G.nx, ny = G.ny, open = Uint8Array.from(G.env),
      shut = (r, by) => {
        const i0 = Math.max(0, Math.floor((r.x0 - by - G.u0) / cell + 1e-6)),
          i1 = Math.min(nx, Math.ceil((r.x1 + by - G.u0) / cell - 1e-6)),
          j0 = Math.max(0, Math.floor((r.y0 - by - G.v0) / cell + 1e-6)),
          j1 = Math.min(ny, Math.ceil((r.y1 + by - G.v0) / cell - 1e-6));
        for (let j = j0; j < j1; j++) if (i1 > i0) open.fill(0, i0 + j * nx, i1 + j * nx);
      };
    for (const r of keep) shut(r, 0); for (const s of slots) shut(s.r, LANE_M);
    let left = 0; for (let q = 0; q < open.length; q++) left += open[q]; if (left * cell * cell < needM2 + Asub) return null;
    for (const s of slots) shut(s.r, g);
    const w1 = nx + 1, S = new Int32Array(w1 * (ny + 1)); let sub = null, top = Infinity;
    for (let j = 0, q = 0; j < ny; j++) { let row = 0, k = (j + 1) * w1; for (let i = 0; i < nx; i++) { row += open[q++]; k++; S[k] = S[k - w1] + row; } }
    SUB_ASPECT.forEach((asp, rank) => { const W0 = Math.sqrt(Asub * asp), H0 = Asub / W0; for (const [W, H, t] of [[W0, H0, 0], [H0, W0, 1]]) {
      const cw = Math.ceil(W / cell - 1e-6), ch = Math.ceil(H / cell - 1e-6), all = cw * ch, base = 14 * rank + 4 * t; if (base >= top) continue;
      for (let j = 0; j + ch <= ny; j++) {
        const y0 = G.v0 + j * cell, dy = Math.max(y0 - poc[1], 0, poc[1] - y0 - H), my = y0 + H / 2 - poc[1], a = j * w1, b = a + ch * w1; if (dy + base >= top) continue;
        for (let i = 0; i + cw <= nx; i++) {
          if (S[b + i + cw] - S[a + i + cw] - S[b + i] + S[a + i] !== all) continue;
          const x0 = G.u0 + i * cell, dx = Math.max(x0 - poc[0], 0, poc[0] - x0 - W), mx = x0 + W / 2 - poc[0], d = Math.sqrt(dx * dx + dy * dy), s = d + 0.05 * Math.sqrt(mx * mx + my * my) + base;
          if (s < top) { top = s; sub = { s, d, r: { x0, y0, x1: x0 + W, y1: y0 + H } }; }
        }
      }
    } });
    if (!sub) return null;
    // Building 1 is the one nearest the entrance, and so on: the order they are built in.
    const e = uv(q.door), dist = (r) => Math.abs((r.x0 + r.x1) / 2 - e[0]) + Math.abs((r.y0 + r.y1) / 2 - e[1]); slots.sort((x, y) => dist(x.r) - dist(y.r) || x.r.x0 - y.r.x0);
    const R = sub.r, l = LANE_M, rim = [[R.x0 - l, R.y0 - l], [R.x1 + l, R.y0 - l], [R.x1 + l, R.y1 + l], [R.x0 - l, R.y1 + l]];
    rim.forEach((p, i) => streets.push({ from: p, to: rim[(i + 1) % 4], w: STREET_M }));
    const start = uv(legs[0][0]), next = uv(legs[0][1]), len = Math.hypot(next[0] - start[0], next[1] - start[1]) || 1;
    return placement(site, model, { slots, sub: R, subW: 0, subH: 0, gap: g, from: 'the avenue', plan: {
      kind: 'planned', avenue: way.map(uv), avenues, width: MAIN_M, entrance: start, inward: [(next[0] - start[0]) / len, (next[1] - start[1]) / len], entry: legs.map((x) => x.map(uv)), streets, keep, moved: slides
        ? Math.hypot(start[0] - acc[0], start[1] - acc[1])
        : 0, tidy: q.bad, setBackM: front, bad: q.bad + 0.08 * sub.d, laneM: LANE_M,
    } });
  }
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
  if (corner) {
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      if (g.env[i + j * nx]) {
        edge.i0 = Math.min(edge.i0, i);
        edge.i1 = Math.max(edge.i1, i + 1);
        edge.j0 = Math.min(edge.j0, j);
        edge.j1 = Math.max(edge.j1, j + 1);
      }
    }
  }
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
  const cellsOf = (r) => ({
    i0: Math.floor((r.x0 - g.u0) / cell + 1e-9), j0: Math.floor((r.y0 - g.v0) / cell + 1e-9),
    i1: Math.ceil((r.x1 - g.u0) / cell - 1e-9), j1: Math.ceil((r.y1 - g.v0) / cell - 1e-9),
  });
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
    ...cp.roads.map((q) => ({
      key: `road${q.building}`, className: 'sp-road-ring', rings: [ringXY(q.outer), ringXY(q.inner)],
      title: `Building ${q.building}: road round the building, ${cp.road.widthM} m wide, ${cp.road.clearM} m clear of each face`,
    })),
    ...cp.links.map((q, i) => ({
      key: `link${i}`, className: 'sp-link-road', rings: [ringXY(q.rect)],
      title: `Building ${q.building}: link road through the generator yard, ${cp.road.linkM} m wide, from the road round the building to the campus roads`,
    })),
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
