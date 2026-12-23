// Research of December 2026 (owner, 2026-12-22): prices and costs. The suite pins the earlier prices
// (tests/test-env.mjs, ESTOOL_LEGACY_PRICES), so this checks the app's own defaults in a child process.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

export async function pricesTests(test) {
  await test('200. Researched prices are on in the app and carry a source', () => {
    const url = new URL('../src/engine/defaults.js', import.meta.url).href;
    const out = execFileSync(process.execPath, ['--input-type=module', '-e',
      `const d = await import('${url}'); const R = d.buildDefaultInputs && d; console.log(JSON.stringify({ e: d.TECH.gasRecip.p.capexPerKW, c: d.TECH.gasTurbineCc.p.capexPerKW, chp: d.TECH.chp.p.capexPerKW, a: d.COUNTRIES.ES.adder, p: d.COUNTRIES.ES.price, w: d.PPA.strike.wind }));`],
    { env: { ...process.env, ESTOOL_LEGACY_PRICES: '0', ESTOOL_LEGACY_ADDERS: '0' } }).toString();
    assert.deepEqual(JSON.parse(out), { e: 720, c: 1200, chp: 1300, a: 24.8 /* was 22.4; work package 50: with the electricity tax and the 2025 average of the system services, one definition of the grid charge for every country */, p: 65.5, w: 82.6 });
  });
}
