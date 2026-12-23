// Work package 50, part A (2026-12-23): options, pass tests and plant, from the campus studies of 2026-12-22
// (decisions 13 to 23 of the work package). The suite pins the engine before the realism rebuild, so every test here
// switches the rebuild on in its own inputs, or runs the app's own defaults in a child process.
// On its own: node tests/package50-a-tests.mjs
import './test-env.mjs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { referenceT1, normalizeInputs, buildDefaultInputs, TECH, getRegistry } from '../src/engine/defaults.js';
import { generateOptions, countCombinations, openArchetypes, ARCHETYPES } from '../src/engine/generator.js';

const START = '2027-01';
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
const on = (mod = null) => { const i = referenceT1({ analysisStart: START }); i.settings.realism = true; i.settings.generationCap = 300; for (const k of ['C3', 'C4', 'C5']) delete i.choices[k]; if (mod) mod(i); return i; };
const everyOption = (i) => { const n = normalizeInputs(i); return generateOptions({ ...n, settings: { ...n.settings, screenAllBelow: 1e7, sampleAboveCap: false, generationCap: 1e7 } }); };
// Code run with the app's own defaults (none of the suite's switches), its JSON output returned.
function inApp(code) {
  const env = { ...process.env };
  for (const k of Object.keys(env)) if (k.startsWith('ESTOOL_')) delete env[k];
  const url = (f) => new URL(`../src/engine/${f}`, import.meta.url).href;
  const head = `const D = await import('${url('defaults.js')}'), R = await import('${url('run.js')}'), G = await import('${url('generator.js')}'), X = await import('${url('dates.js')}'); const START = '${START}';\n`;
  return JSON.parse(execFileSync(process.execPath, ['--max-old-space-size=2000', '--input-type=module', '-e', head + code], { env, maxBuffer: 1 << 26 }).toString());
}
void near; void TECH;

export async function package50ATests(test) {
  await test('A1. Decision 13: a built-in option is generated only when every technology it uses is ticked; the list says what was left out and why; with the rebuild off all of them stay', () => {
    const tick = (i, x) => { i.techs = { grid: true, gensets: true, gasEngines: true, battery: true, chp: true, solar: false, wind: false, fuelCells: false, hydrogen: false, smr: false, ...x }; for (const k of Object.keys(i.choices)) delete i.choices[k]; };
    const a = normalizeInputs(on((i) => { tick(i, {}); i.utilities.ppaInclude = false; }));
    const g = generateOptions(a);
    const left = g.summary.archetypesLeftOut.map((x) => x.id);
    assert.deepEqual(left, ['A2', 'A3', 'A6', 'A7', 'A8', 'A9', 'A10a', 'A10b']);
    assert.ok(!g.options.some((o) => ['smr', 'hydrogen', 'fuelCell'].includes(o.v.C4) || o.v.C10 !== 'none' || o.v.C13 !== 'none'), 'nothing unticked is generated');
    assert.ok(/Small nuclear/.test(g.summary.archetypesLeftOut.find((x) => x.id === 'A10a').reason));
    assert.ok(g.summary.valuesNotGenerated.some((x) => x.id === 'archetypes' && x.noInclude && x.omitted.length === 8));
    // Ticked, it is there; opened by hand in Choices, it is there too.
    const b = generateOptions(normalizeInputs(on((i) => tick(i, { smr: true }))));
    assert.ok(b.options.some((o) => o.archetype === 'A10a'));
    const c = normalizeInputs(on((i) => { tick(i, {}); i.choices.C4 = { state: 'open', values: ['none', 'smr'] }; }));
    assert.ok(openArchetypes(c).open.some((x) => x.id === 'A10a'));
    // The projected count is the count generated.
    assert.equal(countCombinations(a).total, g.summary.totalCombinations);
    const off = normalizeInputs(on((i) => { tick(i, {}); i.settings.realism = false; }));
    assert.equal(openArchetypes(off).open.length, ARCHETYPES.length);
    return `left out: ${left.join(', ')}`;
  });

  await test('A2. Decision 15: a grid that is not known is the campus\'s own peak demand (IT x maximum PUE plus other load), so blank inputs never buy plant for a shortfall that two defaults made; a saved study with the old 1.4 follows; an entered ratio is kept', () => {
    const blank = (mod) => normalizeInputs((() => { const i = buildDefaultInputs({ analysisStart: START }); i.settings.realism = true; i.load.itMW = 300; if (mod) mod(i); return i; })());
    assert.equal(blank().grid.fullMW, 450);
    assert.match(blank().assumedInputs['grid.fullMW'], /peak demand.*maximum PUE 1\.5 = 450 MW/);
    assert.equal(blank((i) => { i.load.pueMax = 1.35; }).grid.fullMW, 405);
    assert.equal(blank((i) => { i.load.pueMax = 1.333; i.load.ancillaryFrac = 0.02; }).grid.fullMW, 405.9);
    assert.equal(blank((i) => { i.grid.unknownFullPerITMW = 1.4; }).grid.fullMW, 450, 'the old default is not an entered value');
    assert.equal(blank((i) => { i.grid.unknownFullPerITMW = 1.2; }).grid.fullMW, 360);
    assert.equal(blank((i) => { i.grid.fullMW = 200; }).grid.fullMW, 200);
    assert.equal(blank((i) => { i.settings.realism = false; }).grid.fullMW, 420, 'rebuild off: as before');
    // The app's own run on blank inputs: the leader has no running plant and nothing to top up.
    const x = inApp(`const i = D.buildDefaultInputs({ analysisStart: START }); i.project.lat = 48.58; i.project.lon = 2.78; i.project.country = 'FR'; i.site.areaHa = 20; i.load.itMW = 100; i.settings.generationCap = 200; i.settings.screenAllBelow = 0; i.settings.searchCount = 0;
      const r = R.runModel(i); const L = r.options.find((o) => o.rank === 1);
      console.log(JSON.stringify({ reg: D.registryValue('grid.unknownFullPerITMW'), full: r.inputs.grid.fullMW, name: L.name, prime: !!L.sizing.prime, bridge: !!L.sizing.bridge }));`);
    assert.deepEqual([x.reg, x.full, x.prime, x.bridge], [null, 150, false, false], JSON.stringify(x));
    assert.ok(getRegistry()['grid.unknownFullPerITMW'].note.startsWith('Judgement'));
    return `100 MW with blank inputs in France: grid ${x.full} MW, leader "${x.name}"`;
  });

  await test('A3. Decision 20: with gas not available no option buys or hires gas plant (rule R5), and the list of values not generated says so; an existing plant near the site keeps its own supply', () => {
    const isGas = (t) => t && TECH[t] && TECH[t].fuel === 'gas' && !TECH[t].offsite;
    const i = on((x) => { x.utilities.gasAvailable = 'No'; });
    const g = everyOption(i);
    assert.ok(g.options.length > 5);
    for (const o of g.options) for (const id of ['C2', 'C4']) assert.ok(!isGas(o.v[id]), `${o.key}: ${id} ${o.v[id]}`);
    assert.ok(g.summary.removedByRule.R5 > 0);
    const listed = g.summary.valuesNotGenerated.filter((x) => /-gas$/.test(x.id));
    assert.ok(listed.length >= 2 && listed.every((x) => x.omitted.every((o) => /gas is not available/.test(o.reason))));
    assert.ok(g.summary.archetypesLeftOut.some((x) => x.id === 'A5' && /gas is not available/.test(x.reason)));
    for (const w of ['Yes', 'Unknown']) assert.equal(everyOption(on((x) => { x.utilities.gasAvailable = w; })).summary.removedByRule.R5, 0, w);
    const old = everyOption(on((x) => { x.utilities.gasAvailable = 'No'; x.settings.realism = false; }));
    assert.equal(old.summary.removedByRule.R5, 0);
    return `T1 without gas: ${g.summary.removedByRule.R5.toLocaleString('en-GB')} combinations removed, ${g.options.length.toLocaleString('en-GB')} left`;
  });
}

// Run on its own.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let bad = 0;
  const only = process.argv[2] ? new RegExp(process.argv[2]) : null;
  await package50ATests(async (name, fn) => {
    if (only && !only.test(name)) return;
    try { const info = await fn(); console.log(`PASS  ${name}${info ? `\n      ${info}` : ''}`); } catch (e) { bad++; console.log(`FAIL  ${name}\n      ${e.stack}`); }
  });
  process.exit(bad ? 1 : 0);
}
