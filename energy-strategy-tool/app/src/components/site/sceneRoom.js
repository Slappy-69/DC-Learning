// Finds room on the site for the compounds of plant and the drainage ponds (siteScene.js): the best free place on the
// run's raster of buildable cells.

// ---- Finding room -----------------------------------------------------------------------------------------------------

export const PERIM_M = 12; // judgement: a 7 m road and a belt of trees outside it, with the 10 m setback
export const MARGIN = 4; // half of the 8 m road round each compound

// score: { ref, k, extra }: k metres of score for each metre along and across from ref, plus extra(rect), never negative.
export function roomFinder(site, taken, buildings) {
  const g = site.grid, { nx, ny, cell, u0, v0 } = g, w1 = nx + 1, free = new Uint8Array(nx * ny);
  for (let q = 0; q < free.length; q++) free[q] = g.env[q] ? 1 : 0;
  // The summed-area table of the free land; made again from the first row that changed.
  const S = new Int32Array(w1 * (ny + 1));
  let dirty = 0;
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
  // The open land left, m².
  const open = () => {
    sum();
    return S[S.length - 1] * cell * cell;
  };
  const save = () => ({ free: free.slice(), S: S.slice(), dirty });
  const load = (f) => {
    free.set(f.free);
    S.set(f.S);
    dirty = f.dirty;
    coarse = null;
  };
  return { find, block, inset, open, save, load };
}
