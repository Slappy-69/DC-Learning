import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { square, squaresFor } from './streets.js';

// Draws the street pack under the map's pin (streets.js reads the pack). The streets are drawn once on a picture a little
// larger than the map; moving the map slides that picture, and it is drawn again when the map leaves it or zooms.

const C = {
  sea: '#17303c', earth: '#222b2c', farm: '#252e2a', town: '#2b3234', green: '#26392b', wood: '#213426', works: '#322f38', water: '#1b4256', river: '#2b6280', building: '#4d5b61', buildingEdge: '#7a8a91',
  case: '#141b1e', highway: '#e0a33c', major: '#cdb77a', medium: '#a9b0a4', minor: '#7f8c92', service: '#74838a', path: '#8fa17a', rail: '#9b93ad', border: '#b0a996', text: '#e8eef0', soft: '#b9c6cb', waterText: '#8fc3dd', halo: '#10181c', refFill: '#3b3423',
};
const at = (stops) => (m) => { if (m <= stops[0][0]) return stops[0][1]; for (let i = 1; i < stops.length; i++) if (m <= stops[i][0]) { const [a, va] = stops[i - 1], [b, vb] = stops[i]; return va * (vb / va) ** ((m - a) / (b - a)); } return stops[stops.length - 1][1]; };
// Widths in pixels by zoom level.
const ROADS = [
  ['service', at([[13, 0.5], [15, 1.6], [18, 7]]), 13], ['minor', at([[11, 0.5], [13, 1.2], [15, 3.6], [18, 13]]), 11], ['medium', at([[9, 0.6], [13, 2], [15, 4.6], [18, 15]]), 9],
  ['major', at([[6, 0.7], [10, 1.4], [13, 3], [15, 6], [18, 19]]), 5], ['highway', at([[6, 1.1], [10, 2.2], [13, 4.2], [15, 7], [18, 22]]), 4],
];
const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

function draw(ctx, W, H, list, v) {
  const m = v.wz - 1; // the level in 512-pixel squares
  const mats = list.map((t) => { const f = t.frame, a = (f.deg * v.K) / v.u, d = f.deg / v.u; return new DOMMatrix([a, 0, 0, d, (f.lon * v.K - v.x) / v.u, (-f.lat - v.y) / v.u]); });
  const all = (set, k) => { let p = null; list.forEach((t, i) => { const q = t[set][k]; if (q) { p = p || new Path2D(); p.addPath(q, mats[i]); } }); return p; };
  const fill = (k, c, rule) => { const p = all('fills', k); if (p) { ctx.fillStyle = c; ctx.fill(p, rule || 'nonzero'); } return p; };
  const line = (p, c, w, dash) => { if (!p) return; ctx.strokeStyle = c; ctx.lineWidth = w; ctx.setLineDash(dash || []); ctx.stroke(p); };
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // Each square's own ground first, so where the pack ends the bundled map shows.
  ctx.fillStyle = C.sea;
  for (const t of list) { const x0 = (t.box[0] * v.K - v.x) / v.u, x1 = (t.box[2] * v.K - v.x) / v.u, y0 = (-t.box[3] - v.y) / v.u, y1 = (-t.box[1] - v.y) / v.u; ctx.fillRect(Math.floor(x0), Math.floor(y0), Math.ceil(x1) - Math.floor(x0), Math.ceil(y1) - Math.floor(y0)); }
  fill('earth', C.earth); fill('farm', C.farm); fill('town', C.town); fill('works', C.works); fill('green', C.green); fill('wood', C.wood);
  fill('water', C.water);
  line(all('lines', 'stream'), C.river, m < 13 ? 0.6 : 1.2); line(all('lines', 'river'), C.river, m < 11 ? 1 : m < 14 ? 1.8 : 3);
  if (m >= 13) line(fill('building', C.building), C.buildingEdge, m >= 15 ? 1 : 0.5);
  if (m >= 13) line(all('lines', 'path'), C.path, m >= 16 ? 1.8 : 1, m >= 16 ? [5, 4] : [3, 3]);
  const roads = ROADS.map(([k, w, from]) => (m >= from ? [k, all('lines', k), w(m)] : null)).filter((r) => r && r[1]);
  ctx.lineCap = 'butt'; if (m >= 11) for (const [, p, w] of roads) line(p, C.case, w + (w > 3 ? 2.4 : 1.4));
  ctx.lineCap = 'round'; for (const [k, p, w] of roads) line(p, C[k], w);
  if (m >= 8) { const r = all('lines', 'rail'), w = m >= 15 ? 2.6 : m >= 12 ? 1.6 : 1; ctx.lineCap = 'butt'; line(r, C.rail, w); if (m >= 12) line(r, C.halo, w * 0.5, [6, 6]); }
  line(all('lines', 'border'), C.border, 1.4, [7, 3, 2, 3]);
  ctx.setLineDash([]);

  // Names, the important ones first; a name that would cover another is left out.
  const boxes = [[v.pin[0] - 14, v.pin[1] - 14, v.pin[0] + 14, v.pin[1] + 14]];
  const free = (b) => { if (b[2] < 0 || b[0] > W || b[3] < 0 || b[1] > H) return false; for (const o of boxes) if (b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]) return false; boxes.push(b); return true; };
  const text = (s, x, y, c) => { ctx.strokeStyle = C.halo; ctx.lineWidth = 3.2; ctx.strokeText(s, x, y); ctx.fillStyle = c; ctx.fillText(s, x, y); };
  const px = (i, x, y) => [mats[i].a * x + mats[i].e, mats[i].d * y + mats[i].f];
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const places = list.flatMap((t, i) => t.places.filter((p) => p.kind === 'locality' || (m >= 12.5 && /neighbourhood|macrohood/.test(p.kind))).map((p) => ({ ...p, i }))).sort((a, b) => b.rank - a.rank);
  const seen = new Map();
  const far = (s, x, y, d) => { const l = seen.get(s) || []; if (l.some(([a, b]) => Math.hypot(a - x, b - y) < d)) return false; l.push([x, y]); seen.set(s, l); return true; };
  let named = 0;
  for (const p of places) {
    const big = p.rank >= 9, mid = p.rank >= 5, town = p.kind === 'locality', size = town ? (big ? 16 : mid ? 14 : 12) : 11;
    ctx.font = `${town && mid ? 700 : 600} ${size}px ${FONT}`;
    const [x, y] = px(p.i, p.x, p.y), w = ctx.measureText(p.name).width / 2 + 4;
    if (!free([x - w, y - size * 0.7, x + w, y + size * 0.7])) continue;
    text(p.name, x, y, town ? C.text : C.soft); named++;
  }
  // Road numbers in small boxes, then street names along the streets.
  const streets = list.flatMap((t, i) => t.streets.map((s) => ({ ...s, i, big: { highway: 4, major: 3, medium: 2, minor: 1 }[s.kind] || 0 }))).sort((a, b) => b.big - a.big || b.len - a.len);
  ctx.font = `600 10px ${FONT}`;
  for (const s of streets) {
    if (!s.ref || s.big < 3 || s.ref.length > 9) continue;
    const q = s.line[Math.floor(s.line.length / 2)], [x, y] = px(s.i, q[0], q[1]), w = ctx.measureText(s.ref).width / 2 + 4;
    if (x < 0 || y < 0 || x > W || y > H || !far(`#${s.ref}`, x, y, 260) || !free([x - w - 2, y - 9, x + w + 2, y + 9])) continue;
    ctx.fillStyle = C.refFill; ctx.strokeStyle = C.major; ctx.lineWidth = 1; ctx.beginPath(); ctx.rect(x - w, y - 7, 2 * w, 14); ctx.fill(); ctx.stroke(); ctx.fillStyle = C.text; ctx.fillText(s.ref, x, y + 0.5);
  }
  if (m >= 13) {
    ctx.font = `500 ${m >= 16 ? 12 : 11}px ${FONT}`;
    for (const s of streets) {
      if (!s.name || (s.big < 2 && m < 14.2) || (s.big < 1 && m < 15.5)) continue;
      const w = ctx.measureText(s.name).width; if (s.len * mats[s.i].a < w * 0.9) continue;
      const pts = s.line.map((q) => px(s.i, q[0], q[1])), run = [0]; for (let j = 1; j < pts.length; j++) run.push(run[j - 1] + Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]));
      const total = run[run.length - 1]; if (total < w + 8) continue;
      const point = (d) => { let j = 1; while (j < run.length - 1 && run[j] < d) j++; const k = (d - run[j - 1]) / (run[j] - run[j - 1] || 1); return [pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * k, pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * k]; };
      // The first stretch, from the middle out, straight enough for the name and clear of the others.
      for (const f of [0.5, 0.3, 0.7, 0.15, 0.85]) {
        const mid = Math.max(w / 2 + 2, Math.min(total - w / 2 - 2, total * f)), a = point(mid - w / 2), b = point(mid + w / 2), chord = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (chord < w * 0.94) continue;
        const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; let r = Math.atan2(b[1] - a[1], b[0] - a[0]); if (r > Math.PI / 2) r -= Math.PI; if (r < -Math.PI / 2) r += Math.PI;
        const bw = (Math.abs(Math.cos(r)) * w + Math.abs(Math.sin(r)) * 13) / 2, bh = (Math.abs(Math.sin(r)) * w + Math.abs(Math.cos(r)) * 13) / 2;
        if (x < 0 || y < 0 || x > W || y > H || !free([x - bw, y - bh, x + bw, y + bh])) continue;
        if (!far(s.name, x, y, 240)) break;
        ctx.save(); ctx.translate(x, y); ctx.rotate(r); text(s.name, 0, 0, C.text); ctx.restore(); named++; break;
      }
    }
  }
  if (m >= 11) { ctx.font = `italic 500 11px ${FONT}`; for (const t of list.map((q, i) => ({ q, i }))) for (const p of t.q.waters) { const [x, y] = px(t.i, p.x, p.y), w = ctx.measureText(p.name).width / 2 + 3; if (far(`~${p.name}`, x, y, 300) && free([x - w, y - 8, x + w, y + 8])) text(p.name, x, y, C.waterText); } }
  return named;
}

const PAD = 0.3; // how much larger the picture is than the map, on each side
export default function StreetMap({ packs, vb, u, K, wz, size, pin, onState }) {
  const ref = useRef(null), pic = useRef(null), timer = useRef(0), last = useRef(''), live = useRef(true);
  const now = useRef(null); now.current = { packs, vb, u, K, wz, size, pin };

  const place = () => {
    const cv = ref.current; if (!cv) return;
    const { vb: b, u: s, K: k, size: z } = now.current, dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(z.w * dpr)), h = Math.max(1, Math.round(z.h * dpr));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const ctx = cv.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, w, h);
    const p = pic.current; if (!p) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.drawImage(p.cv, (p.lon * k - b.x) / s, (-p.lat - b.y) / s, (p.degW * k) / s, p.degH / s);
  };
  const say = (o) => { const k = JSON.stringify(o); if (k !== last.current) { last.current = k; onState(o); } };
  const rebuild = () => {
    if (!live.current || !ref.current) return;
    const { packs: ps, vb: b, u: s, K: k, wz: z, size: sz, pin: q } = now.current;
    const mw = b.w * PAD, mh = b.h * PAD, x0 = b.x - mw, y0 = b.y - mh, area = [x0 / k, -(b.y + b.h + mh), (b.x + b.w + mw) / k, -y0], view = [b.x / k, -(b.y + b.h), (b.x + b.w) / k, -b.y];
    const got = []; let waiting = 0, failed = 0;
    for (const p of ps) {
      if (area[2] < p.bounds[0] || area[0] > p.bounds[2] || area[3] < p.bounds[1] || area[1] > p.bounds[3]) continue;
      for (const c of squaresFor(area, z, p.maxZoom)) { const t = square(p, c, soon); if (!t) waiting++; else if (t.state === 'ready') got.push(t.paths); else if (t.state === 'failed') failed++; }
    }
    if (waiting) return; // the picture before stays until every square has been read
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.round(sz.w * (1 + 2 * PAD)), H = Math.round(sz.h * (1 + 2 * PAD));
    const cv = document.createElement('canvas'); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const names = got.length ? draw(ctx, W, H, got, { x: x0, y: y0, u: s, K: k, wz: z, pin: q ? [(q[0] * k - x0) / s, (-q[1] - y0) / s] : [-99, -99] }) : 0;
    pic.current = { cv, lon: x0 / k, lat: -y0, degW: (W * s) / k, degH: H * s, u: s, ids: ps.map((p) => p.id).join(), pin: q ? q.join() : '' };
    place();
    const inView = got.filter((t) => t.box[0] < view[2] && t.box[2] > view[0] && t.box[1] < view[3] && t.box[3] > view[1]).length;
    ref.current.dataset.squares = String(inView); ref.current.dataset.names = String(names); ref.current.dataset.shapes = String(got.reduce((n, t) => n + t.shapes, 0));
    say({ state: inView ? 'drawn' : failed ? 'failed' : 'outside', failed });
  };
  const soon = () => { clearTimeout(timer.current); timer.current = setTimeout(rebuild, 0); };

  useLayoutEffect(() => {
    place();
    const p = pic.current, out = !p || vb.x < p.lon * K || -(vb.y) > p.lat || (vb.x + vb.w) > (p.lon + p.degW) * K || vb.y + vb.h > -p.lat + p.degH;
    const zoomed = p && Math.abs(p.u / u - 1) > 0.002;
    if (!p || out || zoomed || p.ids !== packs.map((q) => q.id).join() || p.pin !== (pin ? pin.join() : '')) { clearTimeout(timer.current); timer.current = setTimeout(rebuild, zoomed ? 90 : 0); }
  });
  useEffect(() => { live.current = true; return () => { live.current = false; clearTimeout(timer.current); }; }, []);
  return <canvas ref={ref} id="street-map" className="map-streets" aria-hidden="true" />;
}
