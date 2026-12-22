// Street packs (OPEN-QUESTIONS 372) and the pictures on the input pages (373): the parts that need no browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { openPack, readSquare, squaresFor, square, CREDIT } from '../src/components/streets.js';
import { openPackFile, tileId } from '../src/components/packfile.js';
import { PMTiles, FileSource, zxyToTileId } from 'pmtiles'; // the format's own library, here only
import { launchStudy, referenceT1, normalizeInputs } from '../src/engine/index.js';

export async function streetTests(test) {
  await test('162. A street pack is read from the computer: the small test pack (Pego, Portugal) opens with its area, date, credit and licence; the square at the Pego power station holds roads, buildings and land; its points fall inside the square; the squares asked for are never more than 30; a file that is no pack is refused; our reader gives the same squares as the format\'s own library', async () => {
    const bytes = readFileSync(new URL('./fixtures/pego-streets.pmtiles', import.meta.url));
    const file = new File([bytes], 'pego-streets.pmtiles'), p = await openPack(file), own = await openPackFile(file), lib = new PMTiles(new FileSource(file));
    assert.equal(p.area, 'Pego test area, Portugal'); assert.equal(p.date, '2026-12-22'); assert.equal(p.maxZoom, 14);
    const meta = own.meta; assert.deepEqual(meta, await lib.getMetadata());
    assert.equal(meta.attribution, CREDIT); assert.match(meta.licence, /Open Database Licence/);
    const at = squaresFor([-8.1114, 39.4688, -8.1112, 39.4690], 15.2, p.maxZoom);
    assert.ok(at.length === 1 && at[0].z === 14, JSON.stringify(at));
    const raw = await own.square(at[0].z, at[0].x, at[0].y);
    let same = 0;
    for (const z of [11, 12, 13, 14]) for (const c of squaresFor([-8.16, 39.43, -8.06, 39.51], z + 0.8, 14)) {
      assert.equal(tileId(c.z, c.x, c.y), zxyToTileId(c.z, c.x, c.y));
      const a = await own.square(c.z, c.x, c.y), b = await lib.getZxy(c.z, c.x, c.y);
      assert.ok(b ? Buffer.compare(Buffer.from(a), Buffer.from(b.data)) === 0 : a === null, JSON.stringify(c)); if (b) same++;
    }
    assert.ok(same >= 8, `${same} squares compared`);
    const points = [];
    const s = readSquare(raw, at[0].z, at[0].x, at[0].y, () => ({ moveTo: (x, y) => points.push([x, y]), lineTo: (x, y) => points.push([x, y]), closePath() {} }));
    for (const k of ['earth', 'building', 'works']) assert.ok(s.fills[k], `no ${k}`);
    for (const k of ['minor', 'service']) assert.ok(s.lines[k], `no ${k}`);
    assert.ok(points.length > 500 && points.every(([x, y]) => x > -500 && x < 4600 && y > -500 && y < 4600), 'a point far outside its square');
    assert.ok(s.box[0] < -8.1113 && s.box[2] > -8.1113 && s.box[1] < 39.4689 && s.box[3] > 39.4689, `box ${s.box}`);
    for (const wz of [6.5, 9, 12, 15, 19]) assert.ok(squaresFor([-9.6, 36.9, -6.1, 42.2], wz, 15).length <= 30, `too many squares at ${wz}`);
    // Read once, then kept in memory; a square the pack does not hold says so.
    const read = (c) => new Promise((ok) => { const go = () => { const t = square(p, c, go); if (t) ok(t); }; go(); });
    assert.equal((await read({ z: 14, x: 0, y: 0 })).state, 'none');
    await assert.rejects(openPack(new File([Buffer.from('nothing '.repeat(4000))], 'x.pmtiles')), /x\.pmtiles is not a street pack/);
    return `${points.length} points, ${same} squares as the library reads them, ${s.streets.length} named streets in the square; ${(bytes.length / 1e3).toFixed(0)} kB test pack.`;
  });

  await test('163. The input pages\' pictures use the engine\'s own sums: the gap between the grid and the load of the launch study is 1,125 MW at full build (1,875 less 750); with a grid as large as the load there is none', async () => {
    const { gapOf, leadTimes } = await guide();
    const g = gapOf(normalizeInputs(launchStudy()));
    assert.ok(Math.abs(g.worst - 1125) < 0.01 && Math.abs(g.full - 1875) < 0.01 && g.fullGrid === 750, JSON.stringify([g.worst, g.full, g.fullGrid]));
    const big = launchStudy(); big.grid.nowMW = 2000; big.grid.fullMW = 2000;
    assert.equal(gapOf(normalizeInputs(big)).worst, 0);
    assert.ok(gapOf(normalizeInputs(referenceT1())).n >= 24);
    const own = launchStudy(); own.equipment = { rented: { procM: 200 } };
    const l = leadTimes(own); assert.ok(l.length === 15 && l[l.length - 1].id === 'rented' && l[l.length - 1].months === 202, 'an entered lead time is not used');
    return `largest gap ${g.worst} MW in month ${g.at}.`;
  });
}

// The picture code is JSX: bundled for Node, as the look tests do.
async function guide() {
  const { build } = await import('esbuild');
  const { tmpdir } = await import('node:os'); const { join } = await import('node:path'); const { pathToFileURL, fileURLToPath } = await import('node:url'); const { mkdtempSync, rmSync } = await import('node:fs');
  const dir = mkdtempSync(join(tmpdir(), 'guide-')), outfile = join(dir, 'guide.mjs');
  await build({ entryPoints: [fileURLToPath(new URL('../src/components/guide/PageGuide.jsx', import.meta.url))], bundle: true, format: 'esm', platform: 'node', outfile, jsx: 'automatic', loader: { '.js': 'jsx' }, logLevel: 'error', banner: { js: "import { createRequire as _cr } from 'node:module'; const require = _cr(import.meta.url);" }, define: { __HOSTED__: 'false', 'process.env.NODE_ENV': '"production"' } });
  try { return await import(pathToFileURL(outfile).href); } finally { rmSync(dir, { recursive: true, force: true }); }
}
