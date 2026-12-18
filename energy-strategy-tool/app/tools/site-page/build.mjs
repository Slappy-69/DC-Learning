// Builds the "Advanced site planning" page as one self-contained HTML file (no network request). From app/:
//   node tools/site-page/build.mjs <out.html>            uses the leader kept in option.json
//   node --max-old-space-size=6000 tools/site-page/build.mjs <out.html> --run   runs the opening study again first and keeps its leader
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..', '..'), out = process.argv[2];
if (!out || out.startsWith('--')) { console.error('Give the file to write, for example: node tools/site-page/build.mjs page.html'); process.exit(1); }
if (process.argv.includes('--run')) {
  const { runModel, launchStudy, normalizeInputs, buildSiteModel, layoutForOption } = await import(pathToFileURL(join(app, 'src/engine/index.js')).href), now = new Date();
  const run = runModel(launchStudy({ today: now })), best = run.options.find((o) => o.rank === 1), { id, rank, name, v, sizing } = best, n = normalizeInputs(run.inputs);
  // A large campus is not laid out in the run: its site fit comes from the layout made on demand, as on the Site tab.
  const siteFit = best.siteFit && best.siteFit.skipped ? layoutForOption(buildSiteModel(n), n, best).siteFit : best.siteFit;
  writeFileSync(join(here, 'option.json'), `${JSON.stringify({ id, rank, name, v, siteFit, sizing, runDate: now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) }, null, 1)}\n`);
  console.log(`leader ${id}: ${name}`);
}
const r = await build({ entryPoints: [join(here, 'page.jsx')], bundle: true, minify: true, write: false, outdir: join(here, 'out'), jsx: 'automatic', target: ['es2020'], define: { 'process.env.NODE_ENV': '"production"', __HOSTED__: 'false', __INLINE_WORKER_SRC__: 'null' }, alias: { APP: join(app, 'src') }, nodePaths: [join(app, 'node_modules')], logLevel: 'warning', legalComments: 'none' });
const text = (ext) => r.outputFiles.find((f) => f.path.endsWith(ext)).text;
const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Advanced site planning</title><meta name="claude:search" content="An interactive 3D model of a concept data centre campus: data centre buildings two data halls wide, gas engines beside the halls they serve, standby sets, a grid substation, fuel tanks, roads and drainage ponds. Draw a site outline on the plan and the buildings place themselves inside it, with the most IT the site holds in megawatts. Turn and zoom the model and move a month slider to watch it being built. Site layout, capacity test, campus plan."><style>${text('.css')}</style></head><body><div id="root"></div><script>${text('.js').replace(/<\/script/gi, '<\\/script')}</script></body></html>`;
writeFileSync(out, html); console.log(`${out}: ${(html.length / 1024).toFixed(0)} KB`);
