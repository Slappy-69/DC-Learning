// The real view components bundled once with esbuild and rendered to static markup with react-dom/server (tests 8d,
// 8f, 8g, 8h, 9i, 12e, 13). Moved here from run-tests.mjs in the port slice so tests/port-tests.mjs can use it too.
// Bundle the real view components once with esbuild and render them to static markup with
// react-dom/server. The bundle has its own module instances, so it also exports its own registry:
// tests that change a view record to check the behaviour follows (8f) change the bundle's copy.
let viewBundle = null;
export async function getViewBundle() {
  if (viewBundle) return viewBundle;
  const esbuild = await import('esbuild');
  const { mkdtempSync, writeFileSync: wf, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { pathToFileURL, fileURLToPath } = await import('node:url');
  const root = fileURLToPath(new URL('..', import.meta.url));
  const dir = mkdtempSync(join(tmpdir(), 'pareto-test-'));
  try {
    const entry = join(dir, 'entry.jsx');
    const src = (f) => JSON.stringify(join(root, f));
    wf(entry, `import React from 'react'; import { renderToStaticMarkup } from 'react-dom/server.browser';
      import ParetoChart from ${src('src/components/ParetoChart.jsx')};
      import ParetoTable from ${src('src/components/ParetoTable.jsx')};
      import ParetoView from ${src('src/components/ParetoView.jsx')};
      export { getRegistry } from ${src('src/engine/defaults.js')};
      export function renderChart(model, width, forceSvg = true) {
        return renderToStaticMarkup(React.createElement(ParetoChart, { model, onSelect: () => {}, forceSvg, initialWidth: width }));
      }
      export function renderTable(model, pageSize = Infinity) {
        return renderToStaticMarkup(React.createElement(ParetoTable, { model, pageSize }));
      }
      export function renderView(run, view, siteBeta = false) {
        return renderToStaticMarkup(React.createElement(ParetoView, { run, view, setView: () => {}, start: '2027-01', siteBeta }));
      }
      import SiteView from ${src('src/components/SiteView.jsx')};
      import RunSummary from ${src('src/components/RunSummary.jsx')};
      import OptionDetail from ${src('src/components/OptionDetail.jsx')};
      export function renderSite(run, inputs, optionId = null) {
        return renderToStaticMarkup(React.createElement(SiteView, { run, inputs, update: () => {}, optionId, setOptionId: () => {}, planner: { status: 'idle', plan: null, step: '', error: null } }));
      }
      export function renderSummary(run, siteBeta = false) {
        return renderToStaticMarkup(React.createElement(RunSummary, { run, open: true, onToggle: () => {}, onInclude: () => {}, onSamplingOff: () => {}, siteBeta }));
      }
      export function renderOptionDetail(o, siteBeta = false) {
        return renderToStaticMarkup(React.createElement(OptionDetail, { o, start: '2027-01', onClose: () => {}, siteBeta }));
      }
      import { DispatchPanel } from ${src('src/components/DispatchView.jsx')};
      import { SensitivityResult } from ${src('src/components/SensitivityView.jsx')};
      export function renderSensitivity(result) {
        return renderToStaticMarkup(React.createElement(SensitivityResult, { result, ms: 0, chartWidth: 900 }));
      }
      // Work package 41 (known issues 45 to 48, 54): the options table, the cards, Compare and the tornado, with the
      // bundle's own display currency.
      import RankedList from ${src('src/components/RankedList.jsx')};
      import CompareView from ${src('src/components/CompareView.jsx')};
      import { InstantEquipment } from ${src('src/components/SettingsPanel.jsx')};
      export function renderInstant(inputs) {
        return renderToStaticMarkup(React.createElement(InstantEquipment, { inputs, update: () => {} }));
      }
      import TopFive from ${src('src/components/TopFive.jsx')};
      import { TornadoChart } from ${src('src/components/SensitivityView.jsx')};
      import { defaultView as dv } from ${src('src/engine/view.js')};
      export { setDisplayCurrency, inDisplayCurrency } from ${src('src/format.js')};
      export { activeFilterChips } from ${src('src/engine/view.js')};
      export function renderRankedList(run, siteBeta = false, tableMode = null) {
        return renderToStaticMarkup(React.createElement(RankedList, { run, view: dv(), setView: () => {}, start: run.inputs.project.analysisStart, onShowSite: () => {}, siteBeta, tableMode }));
      }
      export function renderCompare(run, ids, siteBeta = false) {
        return renderToStaticMarkup(React.createElement(CompareView, { run, ids, onRemove: () => {}, onClear: () => {}, start: run.inputs.project.analysisStart, siteBeta }));
      }
      export function renderTopFive(run, siteBeta = false) {
        return renderToStaticMarkup(React.createElement(TopFive, { run, onOpen: () => {}, onCompare: null, siteBeta }));
      }
      import Overview from ${src('src/components/Overview.jsx')};
      import Verdict from ${src('src/components/Verdict.jsx')};
      export function renderOverview(run, view = {}) {
        return renderToStaticMarkup(React.createElement(Overview, { run, start: run.inputs.project.analysisStart, view, setView: () => {} }));
      }
      export function renderVerdict(run) {
        return renderToStaticMarkup(React.createElement(Verdict, { run, leader: run.options.find((o) => o.rank === 1), start: run.inputs.project.analysisStart }));
      }
      import InputsPanel from ${src('src/components/InputsPanel.jsx')};
      import { buildDefaultInputs } from ${src('src/engine/defaults.js')};
      export function renderInputs(inputs, page) {
        buildDefaultInputs({}); // fills the bundle's own registry, as the app does on opening
        return renderToStaticMarkup(React.createElement(InputsPanel, { inputs, update: () => {}, setWeights: () => {}, page }));
      }
      export function renderTornado(result, measure) {
        return renderToStaticMarkup(React.createElement(TornadoChart, { result, measure, initialWidth: 900 }));
      }
      // Known issue 78 (Sonnet review N-2): the caches the bundle's own views registered, let go when a run starts.
      export { releaseRunCaches, runCacheNames } from ${src('src/runCaches.js')};
      export function renderDispatch(run, option, I, initialYear = null) {
        return renderToStaticMarkup(React.createElement(DispatchPanel, { run, option, I, ms: 0, chartWidth: 900, initialYear }));
      }`);
    const out = join(dir, 'bundle.mjs');
    await esbuild.build({ entryPoints: [entry], bundle: true, format: 'esm', platform: 'node', outfile: out, jsx: 'automatic', loader: { '.js': 'jsx' }, logLevel: 'silent', nodePaths: [join(root, 'node_modules')], define: { 'process.env.NODE_ENV': '"production"' } });
    viewBundle = await import(pathToFileURL(out).href);
    return viewBundle;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
