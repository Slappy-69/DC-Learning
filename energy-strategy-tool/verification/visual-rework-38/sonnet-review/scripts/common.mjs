// Shared helpers for the review scripts: launches Chrome on the built single file and waits for T1's run.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const APP = '/home/claude/review-wt/energy-strategy-tool/app';
const require = createRequire(APP + '/package.json');
export const pw = require('playwright');
export const axeSrc = require.resolve('axe-core/axe.min.js');
export const FILE = APP + '/dist/energy-tool-single-file.html';
export async function launch() {
  const opts = { headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] };
  try { return await pw.chromium.launch(opts); } catch (e) { return await pw.chromium.launch({ ...opts, channel: 'chrome' }); }
}
export async function openPage(browser, { width = 1440, height = 900, colorScheme = 'light', log = null } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.setDefaultTimeout(120000);
  const requests = [];
  page.on('request', (r) => requests.push(r.url().slice(0, 80)));
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(pathToFileURL(FILE).href, { waitUntil: 'load' });
  await waitRun(page);
  return { ctx, page, requests, errors };
}
export async function waitRun(page) {
  await page.waitForFunction(() => {
    const st = document.querySelector('.status'); const t = st ? st.textContent : '';
    return /Run failed/.test(t) || (/Last run/.test(t) && !/Screening options/.test(t));
  }, null, { timeout: 300000, polling: 250 });
}
export async function axe(page, label) {
  await page.addScriptTag({ path: axeSrc });
  const r = await page.evaluate(async () => await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } }));
  return r.violations.map((v) => `${label}: ${v.impact} ${v.id} x${v.nodes.length} ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`);
}
