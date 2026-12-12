// 111. The program's version 1.0 (owner, 2026-12-10, through the coordinating session: "just build everything you can and
// get it on your version of 1.0"): one number in app/src/version.js and in the page's <meta name="program-version">, the
// label in the top bar, saved studies and the PDF report, and the version the Windows packaging reads from the built page.

import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { APP_VERSION, APP_VERSION_LABEL } from '../src/version.js';
import { programVersionFromHtml, engineVersionFromHtml } from '../../packaging/lib/common.mjs';
import { ENGINE_VERSION } from '../src/engine/run.js';

export async function versionTests(test) {
  await test('111. The program version 1.0: version.js and the page’s meta tag agree; the top bar shows "version 1.0" with the engine version beside it; saved studies and the PDF carry it; the Windows packaging reads 1.0.0 from the built page and keeps the engine version apart', () => {
    assert.equal(APP_VERSION, '1.0.0');
    assert.equal(APP_VERSION_LABEL, '1.0');
    const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
    assert.equal(programVersionFromHtml(page), APP_VERSION, 'index.html meta tag');
    const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
    assert.match(app, /className="app-version"[^>]*>\s*· version \{APP_VERSION_LABEL\}/, 'top bar label');
    assert.match(app, /studyFile\([^)]*appVersion: APP_VERSION_LABEL/, 'saved study');
    assert.match(app, /buildReport\(run, \{[^}]*appVersion: APP_VERSION_LABEL/, 'PDF report');
    const dist = new URL('../dist/energy-tool-single-file.html', import.meta.url);
    if (existsSync(dist)) {
      const html = readFileSync(dist, 'utf8');
      assert.equal(programVersionFromHtml(html), APP_VERSION, 'the built single file carries the program version');
      assert.equal(engineVersionFromHtml(html), ENGINE_VERSION, 'and the engine version, read apart');
    }
    assert.equal(programVersionFromHtml('<title>x</title>'), null, 'a page without the tag (an earlier build): null, so the packaging falls back to the engine version');
    return `program ${APP_VERSION} (label ${APP_VERSION_LABEL}); engine ${ENGINE_VERSION}`;
  });
}
