// Street packs (owner, 2026-12-22: "a bigger level of detail on roads, streets"; then "why cannot this be built in a
// repository ... and just download something?"; OPEN-QUESTIONS 372). A pack is one file per country that the engineer
// keeps on the computer and opens in the app: streets, paths, railways, water, buildings and names from OpenStreetMap,
// made by tools/make-street-pack.mjs. It is read piece by piece from the disk; nothing is loaded from the internet.
// This file opens packs and turns their map squares into paths; StreetMap.jsx draws them.
import { openPackFile } from './packfile.js';
import { VectorTile } from '@mapbox/vector-tile';
import Pbf from 'pbf';

export const CREDIT = '© OpenStreetMap contributors';
export const STREETS_FROM = 6.5; // the web-map zoom level from which streets are drawn; the bundled map before it
const MAX_SQUARES = 30, KEEP = 160;

let packId = 0;
export async function openPack(file) {
  let f;
  try { f = await openPackFile(file); } catch { throw new Error(`${file.name} is not a street pack. A pack is one file whose name ends in .pmtiles.`); }
  const { header: h, meta } = f, layers = (meta && Array.isArray(meta.vector_layers) ? meta.vector_layers : []).map((l) => l.id);
  if (h.type !== 1 || !layers.includes('roads')) throw new Error(`${file.name} is a map file, but it holds no streets this app can read.`);
  packId += 1;
  return { id: packId, read: f.square, file: file.name, bytes: file.size, area: String(meta.area || meta.name || file.name), date: /^\d{4}-\d{2}-\d{2}$/.test(meta.date) ? meta.date : null, bounds: h.bounds, middle: h.middle, minZoom: h.minZoom, maxZoom: h.maxZoom };
}
export const covers = (p, lon, lat) => lon >= p.bounds[0] && lon <= p.bounds[2] && lat >= p.bounds[1] && lat <= p.bounds[3];

// ---- squares ----
const latOf = (y, n) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))) * 180) / Math.PI;
const xOf = (lon, n) => ((lon + 180) / 360) * n;
const yOf = (lat, n) => { const r = (lat * Math.PI) / 180; return ((1 - Math.asinh(Math.tan(r)) / Math.PI) / 2) * n; };
// The squares that cover an area [w, s, e, n] at the zoom level that suits the view (one square is about 512 pixels).
export function squaresFor(area, wz, maxZoom) {
  for (let z = Math.max(0, Math.min(maxZoom, Math.floor(wz - 0.75))); ; z--) {
    const n = 2 ** z, x0 = Math.floor(xOf(area[0], n)), x1 = Math.floor(xOf(area[2], n)), y0 = Math.floor(yOf(area[3], n)), y1 = Math.floor(yOf(area[1], n));
    if (z > 0 && (x1 - x0 + 1) * (y1 - y0 + 1) > MAX_SQUARES) continue;
    const out = [];
    for (let y = Math.max(0, y0); y <= Math.min(n - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(n - 1, x1); x++) out.push({ z, x, y });
    return out;
  }
}

const cache = new Map();
export function forgetPack(id) { for (const k of cache.keys()) if (k.startsWith(`${id}/`)) cache.delete(k); }
// A square's drawing, at once if it is in memory; else null, and `done` is called when it has been read.
export function square(pack, { z, x, y }, done) {
  const key = `${pack.id}/${z}/${x}/${y}`;
  const have = cache.get(key);
  if (have) { cache.delete(key); cache.set(key, have); if (have.state === 'reading') { have.wait.push(done); return null; } return have; }
  const t = { state: 'reading', wait: [done] };
  cache.set(key, t);
  for (const k of cache.keys()) { if (cache.size <= KEEP) break; if (cache.get(k).state !== 'reading') cache.delete(k); }
  pack.read(z, x, y).then((r) => { if (r) { t.paths = readSquare(r, z, x, y); t.state = 'ready'; } else t.state = 'none'; })
    .catch(() => { t.state = 'failed'; })
    .then(() => { const w = t.wait; t.wait = []; w.forEach((f) => f()); });
  return null;
}

// ---- one square: its shapes gathered into one path per kind ----
const GREEN = new Set(['park', 'garden', 'grass', 'grassland', 'meadow', 'recreation_ground', 'golf_course', 'pitch', 'playground', 'village_green', 'cemetery', 'scrub', 'allotments', 'nature_reserve', 'national_park', 'wetland', 'zoo', 'protected_area']);
const WOOD = new Set(['wood', 'forest', 'orchard']);
const WORKS = new Set(['industrial', 'railway', 'commercial', 'military', 'airfield', 'aerodrome', 'runway', 'taxiway']);
const TOWN = new Set(['residential', 'urban_area', 'school', 'university', 'college', 'hospital', 'kindergarten', 'pedestrian', 'platform']);
function areaKind(kind) { return GREEN.has(kind) ? 'green' : WOOD.has(kind) ? 'wood' : WORKS.has(kind) ? 'works' : TOWN.has(kind) ? 'town' : kind === 'farmland' ? 'farm' : null; }
export function roadKind(p) {
  if (p.kind === 'highway') return p.is_link || /_link$/.test(p.kind_detail || '') ? 'major' : 'highway';
  if (p.kind === 'major_road') return p.kind_detail === 'tertiary' || /_link$/.test(p.kind_detail || '') ? 'medium' : 'major';
  if (p.kind === 'minor_road') return p.kind_detail === 'service' || p.kind_detail === 'parking_aisle' || p.kind_detail === 'driveway' || p.kind_detail === 'alley' ? 'service' : 'minor';
  if (p.kind === 'other' && p.kind_detail === 'living_street') return 'minor';
  if (p.kind === 'path') return 'path';
  if (p.kind === 'rail') return p.kind_detail === 'subway' || p.is_tunnel ? null : p.kind_detail === 'disused' || p.kind_detail === 'abandoned' ? null : 'rail';
  return null;
}
const nameOf = (p) => (p.script && p['name:en'] ? p['name:en'] : p.name) || '';

// Each square has its own units: 4,096 across, the same number of degrees up as along, from its top left corner.
export const UNITS = 4096;
export function squareFrame(z, x, y) { const n = 2 ** z; return { lon: (x / n) * 360 - 180, lat: latOf(y, n), deg: 360 / n / UNITS }; }

export function readSquare(bytes, z, x, y, newPath = () => new Path2D()) {
  const t = new VectorTile(new Pbf(bytes)), n = 2 ** z, f = squareFrame(z, x, y);
  const out = { frame: f, box: [f.lon, latOf(y + 1, n), f.lon + 360 / n, f.lat], fills: {}, lines: {}, streets: [], places: [], waters: [], shapes: 0 };
  const path = (set, k) => set[k] || (set[k] = newPath());
  for (const [name, L] of Object.entries(t.layers)) {
    if (!['earth', 'landcover', 'landuse', 'water', 'buildings', 'roads', 'boundaries', 'places'].includes(name)) continue;
    const s = UNITS / L.extent, py = new Map();
    const Y = (v) => { let r = py.get(v); if (r === undefined) { r = (f.lat - latOf(y + v / L.extent, n)) / f.deg; py.set(v, r); } return r; };
    const add = (p, geom, close) => { for (const part of geom) { if (part.length < 2) continue; p.moveTo(part[0].x * s, Y(part[0].y)); for (let i = 1; i < part.length; i++) p.lineTo(part[i].x * s, Y(part[i].y)); if (close) p.closePath(); } out.shapes++; };
    for (let i = 0; i < L.length; i++) {
      const g = L.feature(i), p = g.properties;
      if (name === 'places') { if (g.type === 1 && p.name) { const q = g.loadGeometry()[0][0]; out.places.push({ name: nameOf(p), kind: p.kind, detail: p.kind_detail || '', rank: Number(p.population_rank) || 0, x: q.x * s, y: Y(q.y) }); } continue; }
      if (name === 'earth') { if (g.type === 3) add(path(out.fills, 'earth'), g.loadGeometry(), true); continue; }
      if (name === 'landcover' || name === 'landuse') { const k = g.type === 3 ? areaKind(p.kind) : null; if (k) add(path(out.fills, k), g.loadGeometry(), true); continue; }
      if (name === 'buildings') { if (g.type === 3 && p.kind === 'building') add(path(out.fills, 'building'), g.loadGeometry(), true); continue; }
      if (name === 'water') {
        if (g.type === 3) add(path(out.fills, 'water'), g.loadGeometry(), true);
        else if (g.type === 2) add(path(out.lines, p.kind === 'river' || p.kind === 'canal' ? 'river' : 'stream'), g.loadGeometry(), false);
        else if (p.name && p.kind !== 'fountain' && p.kind !== 'swimming_pool') { const q = g.loadGeometry()[0][0]; out.waters.push({ name: nameOf(p), x: q.x * s, y: Y(q.y) }); }
        continue;
      }
      if (g.type !== 2) continue;
      if (name === 'boundaries') { if (p.kind === 'country' || p.kind === 'region') add(path(out.lines, 'border'), g.loadGeometry(), false); continue; }
      const k = roadKind(p); if (!k) continue;
      const geom = g.loadGeometry();
      add(path(out.lines, k), geom, false);
      if (k !== 'rail' && (p.name || p.shield_text)) {
        // The longest piece carries the name.
        let best = null, len = 0;
        for (const part of geom) { let l = 0; for (let j = 1; j < part.length; j++) l += Math.hypot(part[j].x - part[j - 1].x, part[j].y - part[j - 1].y); if (l > len) { len = l; best = part; } }
        if (best) out.streets.push({ name: nameOf(p), ref: p.shield_text ? String(p.shield_text) : '', kind: k, len: len * s, line: best.map((q) => [q.x * s, Y(q.y)]) });
      }
    }
  }
  return out;
}
