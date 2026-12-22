// Reads a street pack: a PMTiles v3 file (an open format: one file, a header, an index, then map squares), piece by
// piece from the disk with File.slice. Our own short reader, so the app carries no code that could fetch a pack from
// the internet; test 162 checks it against the format's own library. Used by streets.js and tools/make-street-pack.mjs.

export function readVarint(p) { let v = 0, f = 1, b; do { b = p.buf[p.pos++]; v += (b & 127) * f; f *= 128; } while (b > 127); return v; }

// The number of a square: every zoom level in turn, along a Hilbert curve.
export function tileId(z, x, y) {
  let id = (4 ** z - 1) / 3, a = x, b = y;
  for (let s = 2 ** (z - 1); s >= 1; s /= 2) {
    const rx = a & s ? 1 : 0, ry = b & s ? 1 : 0;
    id += s * s * ((3 * rx) ^ ry);
    if (!ry) { if (rx) { a = s - 1 - (a & (s - 1)); b = s - 1 - (b & (s - 1)); } else { a &= s - 1; b &= s - 1; } [a, b] = [b, a]; } else { a &= s - 1; b &= s - 1; }
  }
  return id;
}

export function readHeader(buffer) {
  const v = new DataView(buffer), n = (o) => v.getUint32(o + 4, true) * 2 ** 32 + v.getUint32(o, true), deg = (o) => v.getInt32(o, true) / 1e7;
  if (buffer.byteLength < 127 || String.fromCharCode(...new Uint8Array(buffer, 0, 7)) !== 'PMTiles' || v.getUint8(7) !== 3) throw new Error('not a PMTiles v3 file');
  return { rootAt: n(8), rootLen: n(16), metaAt: n(24), metaLen: n(32), leafAt: n(40), leafLen: n(48), dataAt: n(56), dataLen: n(64), indexZip: v.getUint8(97), squareZip: v.getUint8(98), type: v.getUint8(99), minZoom: v.getUint8(100), maxZoom: v.getUint8(101), bounds: [deg(102), deg(106), deg(110), deg(114)], middle: [deg(119), deg(123)] };
}

// An index: { id, run, len, off } in order; run 0 = the entry points at a further index.
export function readDir(bytes) {
  const p = { buf: bytes, pos: 0 }, n = readVarint(p), e = Array.from({ length: n }, () => ({}));
  let id = 0;
  for (const x of e) { id += readVarint(p); x.id = id; }
  for (const x of e) x.run = readVarint(p);
  for (const x of e) x.len = readVarint(p);
  for (let i = 0; i < n; i++) { const v = readVarint(p); e[i].off = v === 0 && i ? e[i - 1].off + e[i - 1].len : v - 1; }
  return e;
}
function find(dir, id) {
  let lo = 0, hi = dir.length - 1;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (dir[m].id <= id) lo = m + 1; else hi = m - 1; }
  const e = dir[hi];
  return e && (e.run === 0 || id < e.id + e.run) ? e : null;
}

const unzip = async (buffer, how) => {
  if (how !== 1 && how !== 2) throw new Error('packed in a way this app cannot read');
  return new Uint8Array(how === 1 ? buffer : await new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
};
export async function openPackFile(file) {
  const bytes = async (from, len) => { const b = await file.slice(from, from + len).arrayBuffer(); if (b.byteLength !== len) throw new Error('the file ends too soon'); return b; };
  const h = readHeader(await bytes(0, 127));
  const root = readDir(await unzip(await bytes(h.rootAt, h.rootLen), h.indexZip));
  const meta = JSON.parse(new TextDecoder().decode(await unzip(await bytes(h.metaAt, h.metaLen), h.indexZip)));
  const leaves = new Map();
  const leaf = (e) => {
    let d = leaves.get(e.off);
    if (!d) { d = bytes(h.leafAt + e.off, e.len).then((b) => unzip(b, h.indexZip)).then(readDir); leaves.set(e.off, d); d.catch(() => leaves.delete(e.off)); if (leaves.size > 64) leaves.delete(leaves.keys().next().value); }
    return d;
  };
  return {
    header: h, meta,
    // A square's bytes, or null when the pack does not hold it.
    async square(z, x, y) {
      const id = tileId(z, x, y); let e = find(root, id);
      for (let i = 0; e && e.run === 0 && i < 4; i++) e = find(await leaf(e), id);
      return e && e.run ? unzip(await bytes(h.dataAt + e.off, e.len), h.squareZip) : null;
    },
  };
}
