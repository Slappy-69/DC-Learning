import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
// The app beside this folder: build it first (cd ../app && npm run build). Outputs go to the current folder.
const APP = fileURLToPath(new URL('../app/', import.meta.url));
const require = createRequire(APP + 'package.json');
const pw = require('playwright');
const FILE = pathToFileURL(APP + 'dist/energy-tool-single-file.html').href;
export async function open({ width = 1920, height = 1080, dsf = 1 } = {}) {
  const browser = await pw.chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dsf, colorScheme: 'light' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(120000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(FILE, { waitUntil: 'load' });
  return { browser, ctx, page, errors };
}
export const ran = (page, t = 600000) => page.waitForFunction(() => { const t = (document.querySelector('.status') || {}).textContent || ''; return /Run failed/.test(t) || (/Last run/.test(t) && !/Screening options/.test(t)); }, null, { timeout: t, polling: 300 });
export async function fill(page, label, v) { const f = page.getByLabel(label).first(); await f.fill(String(v)); await f.press('Tab'); }
export async function sel(page, label, v) { const f = page.getByLabel(label).first(); await f.selectOption(v); }
export async function closeRunDetails(page) {
  await page.evaluate(() => { for (const q of ['details.run-progress', 'details.run-summary']) { const d = document.querySelector(q); if (d) d.open = false; } });
}
export async function fillIn(scope, label, v) { const f = scope.getByLabel(label).first(); await f.fill(String(v)); await f.press('Tab'); }
