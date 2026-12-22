// Makes a street pack: one file of streets, buildings, water and place names for a country (or a box), which the map on
// the Project page opens from the computer, with no internet (owner, 2026-12-22; OPEN-QUESTIONS 372).
//
//   node tools/make-street-pack.mjs --country PT --out packs/portugal.pmtiles
//   node tools/make-street-pack.mjs --bbox -8.22,39.40,-8.00,39.54 --name "Pego sample" --out packs/pego-sample.pmtiles
//   ... --measure                 adds up the size from the index and downloads no squares
//   ... --build 20261222          the daily build to read (left out: the newest)
//   ... --maxzoom 14              buildings joined into blocks, about half the size (15 is the most there is, and the default)
//   ... --minzoom 10              leaves out the wide views (the small pack the browser checks use)
//
// Source: the Protomaps daily world build (build.protomaps.com), made from OpenStreetMap. Free, no key, no account. Only
// the parts of the 140 GB file that are needed are read (HTTP range requests). The data is © OpenStreetMap contributors
// under the Open Database Licence (ODbL 1.0): the credit is written into the pack and the map shows it.
// The file is a standard PMTiles v3 archive, the squares copied as they are. (Leaving out shops and bus stops was tried:
// it saves about 4 %, so it is not done.)
import { closeSync, mkdirSync, openSync, statSync, writeSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { readDir, readHeader, tileId } from '../src/components/packfile.js';
import { MAP_COUNTRIES } from '../src/data/europe-map.js';

const BUILDS = 'https://build-metadata.protomaps.dev/builds.json';
const CREDIT = '© OpenStreetMap contributors';
const HEADER = 127, ROOT_MAX = 16384 - HEADER;

const arg = (k) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? null : process.argv[i + 1]; };
const die = (m) => { console.error(m); process.exit(1); };
const mb = (n) => `${(n / 1e6).toFixed(1)} MB`;

async function range(url, from, length, tries = 5) {
  for (let t = 1; ; t++) {
    try {
      const r = await fetch(url, { headers: { Range: `bytes=${from}-${from + length - 1}` }, signal: AbortSignal.timeout(120000) });
      if (r.status !== 206) throw new Error(`HTTP ${r.status}`);
      const b = new Uint8Array(await r.arrayBuffer());
      if (b.length !== length) throw new Error(`${b.length} of ${length} bytes`);
      return b;
    } catch (e) { if (t >= tries) throw new Error(`${url} at ${from}: ${e.message}`); await new Promise((ok) => setTimeout(ok, 1000 * 2 ** t)); }
  }
}
async function pool(items, n, fn) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; await fn(items[k], k); } })); }

// ---- the area: a box, or a country's outline (Natural Earth 1:50m, bundled) with a margin of 0.03 degree ----
const lonOf = (x, z) => (x / 2 ** z) * 360 - 180;
const latOf = (y, z) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / 2 ** z))) * 180) / Math.PI;
function crosses(ax, ay, bx, by, b) { // a segment against a box (Liang and Barsky)
  let t0 = 0, t1 = 1; const dx = bx - ax, dy = by - ay;
  for (const [p, q] of [[-dx, ax - b[0]], [dx, b[2] - ax], [-dy, ay - b[1]], [dy, b[3] - ay]]) {
    if (p === 0) { if (q < 0) return false; continue; }
    const r = q / p; if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
  }
  return true;
}
function areaTest(polys) {
  const rings = polys.flat();
  const inside = (x, y) => { let c = false; for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
  // 'all': the square lies wholly inside, so its children need no test.
  return (b) => { for (const r of rings) for (let i = 1; i < r.length; i++) if (crosses(r[i - 1][0], r[i - 1][1], r[i][0], r[i][1], b)) return 'part'; return inside((b[0] + b[2]) / 2, (b[1] + b[3]) / 2) ? 'all' : null; };
}
function wantedTiles(test, minZoom, maxZoom) {
  const ids = [], M = 0.03;
  const go = (z, x, y, all) => {
    let a = all;
    if (!a) { const t = test([lonOf(x, z) - M, latOf(y + 1, z) - M, lonOf(x + 1, z) + M, latOf(y, z) + M]); if (!t) return; a = t === 'all'; }
    if (z >= minZoom) ids.push(tileId(z, x, y));
    if (z < maxZoom) for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) go(z + 1, 2 * x + i, 2 * y + j, a);
  };
  go(0, 0, 0, false);
  return Float64Array.from(ids).sort();
}

// ---- PMTiles directories ----
function writeDir(e) {
  const o = [], v = (x) => { while (x >= 128) { o.push((x % 128) | 128); x = Math.floor(x / 128); } o.push(x); };
  v(e.length);
  let last = 0; for (const x of e) { v(x.id - last); last = x.id; }
  for (const x of e) v(x.run);
  for (const x of e) v(x.len);
  for (let i = 0; i < e.length; i++) v(i && e[i].off === e[i - 1].off + e[i - 1].len ? 0 : e[i].off + 1);
  return gzipSync(Uint8Array.from(o));
}
const lowerBound = (a, v) => { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] < v) lo = m + 1; else hi = m; } return lo; };

async function main() {
  const maxZoom = Number(arg('maxzoom') || 15), minZoom = Number(arg('minzoom') || 0), measure = process.argv.includes('--measure'), out = arg('out');
  if (!(maxZoom >= 10 && maxZoom <= 15)) die('--maxzoom is 10 to 15');
  if (!(minZoom >= 0 && minZoom <= maxZoom)) die('--minzoom is 0 to the most detailed level');
  if (!out && !measure) die('Give --out <file.pmtiles>, or --measure.');
  let polys, name = arg('name');
  if (arg('bbox')) {
    const [w, s, e, n] = arg('bbox').split(',').map(Number);
    if (![w, s, e, n].every(Number.isFinite) || w >= e || s >= n) die('--bbox is west,south,east,north');
    polys = [[[[w, s], [e, s], [e, n], [w, n], [w, s]]]]; name = name || 'Chosen area';
  } else {
    const c = MAP_COUNTRIES.find((x) => x.iso2 === String(arg('country') || '').toUpperCase());
    if (!c) die(`Give --bbox, or --country with one of: ${MAP_COUNTRIES.map((x) => x.iso2).filter(Boolean).join(' ')}`);
    polys = [c.rings]; name = name || c.name;
  }
  const all = polys.flat(2), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]), box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  const build = arg('build') || (await (await fetch(BUILDS)).json()).map((b) => b.key.replace('.pmtiles', '')).sort().pop();
  if (!/^\d{8}$/.test(build)) die(`Not a build date: ${build}`);
  const url = `https://build.protomaps.com/${build}.pmtiles`;

  const first = await range(url, 0, 16384);
  const h = readHeader(first.buffer.slice(0, HEADER));
  if (h.indexZip !== 2 || h.squareZip !== 2) die('This build is not packed with gzip: the script needs a change.');
  const root = readDir(gunzipSync(first.subarray(h.rootAt, h.rootAt + h.rootLen)));
  const meta = JSON.parse(gunzipSync(await range(url, h.metaAt, h.metaLen)));
  const zMax = Math.min(maxZoom, h.maxZoom), want = wantedTiles(areaTest(polys), minZoom, zMax);
  console.log(`${name}: ${want.length.toLocaleString('en-GB')} map squares to zoom ${zMax}, build ${build}`);

  // The index: the leaf directories that hold a wanted square.
  const picked = [];
  const take = (e) => { for (const x of e) for (let i = lowerBound(want, x.id); i < want.length && want[i] < x.id + x.run; i++) picked.push({ id: want[i], off: x.off, len: x.len }); };
  take(root.filter((x) => x.run > 0));
  const leaves = root.filter((x, i) => { if (x.run !== 0) return false; const k = lowerBound(want, x.id); return k < want.length && want[k] < (root[i + 1] ? root[i + 1].id : Infinity); });
  await pool(leaves, 8, async (x) => take(readDir(gunzipSync(await range(url, h.leafAt + x.off, x.len)))));
  picked.sort((a, b) => a.id - b.id);
  // Equal squares (open sea) are kept once.
  const blobs = [...new Map(picked.map((x) => [x.off, { from: x.off, len: x.len }])).values()].sort((a, b) => a.from - b.from);
  let total = 0; for (const b of blobs) { b.to = total; total += b.len; }
  console.log(`Tiles: ${picked.length.toLocaleString('en-GB')} (${blobs.length.toLocaleString('en-GB')} different), ${mb(total)} of map data`);
  if (measure) return;

  // The index of the new file, runs of equal squares joined; split into leaves when the root would be too large.
  const at = new Map(blobs.map((b) => [b.from, b.to])), entries = [];
  for (const x of picked) { const o = at.get(x.off), l = entries[entries.length - 1]; if (l && l.off === o && l.id + l.run === x.id) l.run++; else entries.push({ id: x.id, off: o, len: x.len, run: 1 }); }
  let rootBytes = writeDir(entries), leafBytes = Buffer.alloc(0);
  for (let size = 4096; rootBytes.length > ROOT_MAX; size *= 2) {
    const parts = [], top = []; let o = 0;
    for (let i = 0; i < entries.length; i += size) { const b = writeDir(entries.slice(i, i + size)); top.push({ id: entries[i].id, off: o, len: b.length, run: 0 }); parts.push(b); o += b.length; }
    rootBytes = writeDir(top); leafBytes = Buffer.concat(parts);
  }
  const metaBytes = gzipSync(JSON.stringify({ name: `Streets: ${name}`, description: `Street pack for the concept energy tool, from the Protomaps build of ${build}`, attribution: CREDIT, licence: 'Open Database Licence (ODbL) 1.0, https://opendatacommons.org/licenses/odbl/1-0/', source: url, area: name, date: `${build.slice(0, 4)}-${build.slice(4, 6)}-${build.slice(6)}`, type: 'baselayer', version: meta.version, vector_layers: meta.vector_layers }));
  const head = Buffer.alloc(HEADER), u64 = (v, o) => head.writeBigUInt64LE(BigInt(v), o);
  head.write('PMTiles', 0, 'latin1'); head[7] = 3;
  const mAt = HEADER + rootBytes.length, lAt = mAt + metaBytes.length, tAt = lAt + leafBytes.length;
  [HEADER, rootBytes.length, mAt, metaBytes.length, lAt, leafBytes.length, tAt, total, picked.length, entries.length, blobs.length].forEach((v, i) => u64(v, 8 + 8 * i));
  head[96] = 1; head[97] = 2; head[98] = 2; head[99] = 1; head[100] = minZoom; head[101] = zMax;
  box.forEach((v, i) => head.writeInt32LE(Math.round(v * 1e7), 102 + 4 * i));
  // The middle: of the largest outline, so a country with far islands does not open on the sea.
  const span = (r) => { const x = r.map((p) => p[0]), y = r.map((p) => p[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };
  const main = polys.flat().map(span).sort((a, b) => (b[2] - b[0]) * (b[3] - b[1]) - (a[2] - a[0]) * (a[3] - a[1]))[0];
  head[118] = 10; head.writeInt32LE(Math.round(((main[0] + main[2]) / 2) * 1e7), 119); head.writeInt32LE(Math.round(((main[1] + main[3]) / 2) * 1e7), 123);

  // The squares: neighbours in the source are read in one request (gaps up to 256 kB, 16 MB at most).
  mkdirSync(dirname(resolve(out)), { recursive: true });
  const groups = [];
  for (const b of blobs) { const g = groups[groups.length - 1]; if (g && b.from - g.end <= 262144 && b.from + b.len - g.start <= 16e6) { g.end = b.from + b.len; g.list.push(b); } else groups.push({ start: b.from, end: b.from + b.len, list: [b] }); }
  const fd = openSync(out, 'w');
  try {
    writeSync(fd, Buffer.concat([head, rootBytes, metaBytes, leafBytes]), 0, tAt, 0);
    let done = 0, said = 0;
    await pool(groups, 6, async (g) => {
      const d = await range(url, h.dataAt + g.start, g.end - g.start);
      for (const b of g.list) { writeSync(fd, d, b.from - g.start, b.len, tAt + b.to); done += b.len; }
      if (done / total >= said + 0.1) { said = Math.floor((done / total) * 10) / 10; console.log(`  ${Math.round((done / total) * 100)} %`); }
    });
  } finally { closeSync(fd); }
  const size = statSync(out).size;
  if (size !== tAt + total) die(`The file is ${size} bytes, not ${tAt + total}.`);
  console.log(`${out}: ${mb(size)} (${size} bytes). ${CREDIT}, ODbL.`);
  if (size >= 2 ** 31) die('The pack is 2 GiB or more: use --maxzoom 14, or split the area.');
}
await main();
