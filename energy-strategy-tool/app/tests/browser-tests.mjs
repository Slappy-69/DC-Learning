// Browser checks for the built single file (dist/energy-tool-single-file.html). Run `npm run build`
// first, then `npm run test:browser` (node tests/browser-tests.mjs).
//
// Uses Playwright with Chromium and axe-core (devDependency). If Playwright or a Chromium binary is not
// available, the script prints SKIP with the reason and exits 0; it never installs browsers.
// Covers what the Node suite cannot: the Canvas drawing path (> view.pareto.canvasAbove points) and its
// pointer hit-testing, keyboard navigation on the chart, table paging, skip links and tab order,
// removable filter chips, the off-canvas inputs panel at tablet width, phone overflow, an axe audit
// (WCAG 2.0/2.1/2.2 A and AA rules) in light and dark themes, and the Site tab (phone width with touch
// drawing, keyboard reach of the plan and its table, keyboard drawing, axe light and dark). Port slice (B22–B29):
// Dispatch and Sensitivity tabs (phone width, keyboard readouts, axe light and dark), the five-tab bar, skip links,
// the hosted page in a host-like document, the loading message without scripts and the startup-error display.
//
// Exit code 1 if any check fails.
//
// The checks are in tests/browser/*.mjs and run one after the other in the order below; they share harness.mjs.

import { browser, failures, report, results } from './browser/harness.mjs';

const { B9_BOUND_MS } = await import('./browser/main-page.mjs');
await import('./browser/widths-and-site.mjs');
await import('./browser/dispatch-and-sensitivity.mjs');
await import('./browser/hosted-and-data.mjs');
await import('./browser/visual-rework.mjs');
await import('./browser/search-and-site-3d.mjs');

await browser.close();
const passed = results.filter((r) => r.status === 'PASS').length;
const skipped = results.filter((r) => r.status === 'SKIP').length;
console.log(`\n${passed}/${results.length} browser checks passed${skipped ? `, ${skipped} skipped` : ''}.`);
if (report.tabOnly) console.log(`Keyboard: chart in 2 Tab + Enter via the skip link (results: 1 Tab + Enter${report.skipPlan ? `; site plan: ${report.skipPlan}` : ''}); Tab only from the top: ${report.tabOnly.toChart} presses (${report.tabOnly.panelStops} in the inputs panel).`);
if (report.weightMs != null) console.log(`Weight-change repaint: median ${report.weightMs.toFixed(0)} ms (asserted ≤ ${B9_BOUND_MS} ms here; §17 target ≤ 100 ms on the 4-core reference machine).`);
if (report.phone) console.log(`Phone (375 px): tab bar ends at ${report.phone.tabsBottom} px; active tab content starts at ${report.phone.firstTop} px (bound 1,000 px).`);
process.exit(failures ? 1 : 0);
