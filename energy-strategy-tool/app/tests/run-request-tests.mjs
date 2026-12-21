// 102. Work package 42 (owner 2026-12-08 and 2026-12-09, OPEN-QUESTIONS 290 and 300): a run starts only when it is
// asked for, and the results say when the inputs have changed since the run that made them. The rules are in
// src/runState.js; the places that ask for a run are in App.jsx. The browser checks B33, B36, B42, B43, B51, B53 and
// B54 drive the page itself.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { referenceT1 } from '../src/engine/defaults.js';
import { computeKeyOf, runState, computeOnRequest, IDLE_COMPUTE } from '../src/runState.js';
import { buildReport } from '../src/report/report.js';
import { pdfPageTexts } from '../src/report/pdf.js';

export async function runRequestTests(test, ctxRuns) {
  await test('102. Run only when asked (work package 42, OPEN-QUESTIONS 290 and 300): the weights, the scoring settings, the flag comments, "Hide dominated" and the display currency need no run, every other input does; the results are out of date when the inputs differ from those of the run on screen, not while that run is the one in progress, still after a failed run, and no longer once the inputs are changed back; the page asks for a run on opening, on "Run simulation", "Load T1 example", "Reset to defaults", opening a study and the weather station the Windows program finds, and nowhere else', () => {
    const a = referenceT1();
    const k = computeKeyOf(a);
    const variant = (f) => { const i = structuredClone(a); f(i); return computeKeyOf(i); };
    const same = {
      weights: (i) => { i.weights = { ...i.weights, cost: 0.9 }; },
      'flag comments': (i) => { i.flagNotes = { byOption: { x: { f: { comment: 'checked' } } }, byType: {} }; },
      'scoring settings': (i) => { i.settings = { ...i.settings, costMetric: 'npv', carbonMetric: 'market', rankCompliantFirst: true, absoluteScaling: true, hideDominated: true }; },
      'display currency': (i) => { i.project = { ...i.project, currency: 'EUR' }; },
    };
    for (const [what, f] of Object.entries(same)) assert.equal(variant(f), k, `${what} would need a run`);
    const differ = {
      'IT load': (i) => { i.load.itMW = Number(i.load.itMW) + 1; },
      latitude: (i) => { i.project.lat = Number(i.project.lat) + 0.1; },
      'project name (printed from the run)': (i) => { i.project.name = 'Renamed'; },
      'a run setting': (i) => { i.settings.generationCap = 123; },
      'an equipment figure': (i) => { i.equipment = { ...(i.equipment || {}), backupHvo: { capexPerKW: 1234 } }; },
    };
    for (const [what, f] of Object.entries(differ)) assert.notEqual(variant(f), k, `${what} needs no run`);
    assert.equal(variant((i) => { i.project.lat = Number(i.project.lat) + 0.1; i.project.lat = a.project.lat; }), k, 'changed back, the key differs');

    const st = (status, hasRun, shownKey, requestKey, inputsKey) => runState({ status, hasRun, shownKey, requestKey, inputsKey });
    const A = 'A', B = 'B', C = 'C';
    const cases = [
      ['up to date after a run', st('done', true, A, A, A), { running: false, runningCurrent: false, outOfDate: false, runEnabled: true }],
      ['an input changed: out of date, nothing running', st('done', true, A, A, B), { running: false, runningCurrent: false, outOfDate: true, runEnabled: true }],
      ['Run pressed: the run of the inputs as they are is in progress', st('running', true, A, B, B), { running: true, runningCurrent: true, outOfDate: false, runEnabled: false }],
      ['an input changed during that run: Run starts again with it', st('running', true, A, B, C), { running: true, runningCurrent: false, outOfDate: true, runEnabled: true }],
      ['the run failed: the earlier results and the notice stay', st('error', true, A, B, B), { running: false, runningCurrent: false, outOfDate: true, runEnabled: true }],
      ['the new run finished', st('done', true, B, B, B), { running: false, runningCurrent: false, outOfDate: false, runEnabled: true }],
      ['no results yet (first run in progress)', st('running', false, null, A, A), { running: true, runningCurrent: true, outOfDate: false, runEnabled: false }],
      ['no results yet (first run failed)', st('error', false, null, A, A), { running: false, runningCurrent: false, outOfDate: false, runEnabled: true }],
    ];
    for (const [what, got, want] of cases) assert.deepEqual(got, want, what);
    assert.equal(st('done', true, A, A, A).outOfDate, false, 'inputs changed back to the run\'s: the notice stays');

    // The page: the compute hook follows the run request, not the inputs, and only these places ask for a run.
    const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
    assert.match(app, /useCompute\(runReq\.inputs, runReq\.n, runReq\.key\)/, 'the compute hook is not driven by the run request');
    // Since 2026-12-15 the app opens without a run (the owner: "I want to be able to press a button"): request 0, which
    // the compute hook leaves idle; the first run is "Run simulation".
    assert.match(app, /useState\(\(\) => \(\{ n: 0, inputs: first, key: null \}\)\)/, 'a run is requested on opening');
    // The compute hook's behaviour on a request (Sonnet review N-6, 2026-12-18: this read the hook's source text): the
    // hook sets its state with computeOnRequest, checked here by calling it. Request 0 (opening; "Load T1 example",
    // "Reset to defaults" and opening a study) is idle with no results, whatever was there; any other request starts a
    // run with the last run's results let go (known issue 78) and keeps the last finished run's tag and start time for
    // the out-of-date notice; requests 1, 0, 1 start, clear and start again.
    const computeHook = readFileSync(new URL('../src/useCompute.js', import.meta.url), 'utf8');
    const shown = { ...IDLE_COMPUTE, status: 'done', run: { options: [1] }, tag: 'A', ranAt: '2026-12-15T09:00:00Z', runId: 3, mode: '1 worker' };
    assert.deepEqual(computeOnRequest(IDLE_COMPUTE, 0), IDLE_COMPUTE, 'the hook does not stay idle before the first request');
    assert.deepEqual(computeOnRequest(shown, 0), IDLE_COMPUTE, 'a cleared request leaves results on screen');
    const started = computeOnRequest(shown, 1, { runId: 4, runMeta: { inputHash: 'h' }, progress: { stages: [] } });
    assert.ok(started.status === 'running' && started.run === null && started.error === null, 'the last run\'s results are not let go when a new run starts (known issue 78)');
    assert.ok(started.tag === 'A' && started.ranAt === shown.ranAt && started.runId === 4 && started.runMeta.inputHash === 'h', 'the started run lost the last run\'s tag or its own number');
    const seq = [1, 0, 1].reduce((acc, k, i) => [...acc, computeOnRequest(acc[acc.length - 1], k, { runId: i + 10 })], [shown]).slice(1).map((x) => x.status);
    assert.deepEqual(seq, ['running', 'idle', 'running'], 'requests 1, 0, 1');
    // The wiring, still read from the source (the hook needs a page to run; browser checks B2 and B37 drive it).
    assert.match(computeHook, /if \(!computeKey\) \{[^}]*setState\(computeOnRequest\(null, 0\)\)/, 'the hook does not go idle on request 0 with computeOnRequest');
    assert.match(computeHook, /setState\(\(s\) => computeOnRequest\(s, computeKey, \{ runId: id, runMeta, progress: tracker\.snapshot\(\) \}\)\)/, 'the hook does not start a run with computeOnRequest');
    const calls = [...app.matchAll(/requestRun\(([^)]*)\)/g)].map((m) => m[1]).sort();
    // Since 2026-12-15 only "Run simulation" (and the weather station's quiet update of up-to-date results) runs.
    assert.deepEqual(calls, ['next', 'runInputs'], `requestRun called with ${calls.join(', ')}`);
    assert.match(app, /onLoadT1=\{\(\) => \{ const t = referenceT1\(\);[^}]*clearRun\(t, /, '"Load T1 example" does not clear the results and wait for a run');
    assert.match(app, /onReset=\{\(\) => \{ const d = buildDefaultInputs\(\);[^}]*clearRun\(d, /, '"Reset to defaults" does not clear the results and wait for a run');
    assert.match(app, /setInputs\(ins\);\s*\/\/[^\n]*\n\s*clearRun\(ins, /, 'opening a study does not clear the results and wait for a run');
    // Work package 45: "Run simulation" also goes to the Results tab of the ribbon.
    assert.match(app, /const runNow = \(\) => \{ if \(fitWait\) setRunAsked\(true\); else startRun\(\); setPage\('results'\); \};/, '"Run simulation" does not start the run, or wait for what fits');
    // runInputs is the inputs as they are, or a copy with the fitted load when that box is ticked (OPEN-QUESTIONS 356).
    assert.match(app, /const runInputs = useMemo\(\(\) => withFittedLoad\(inputs, fit\), \[inputs, fit\]\);/, 'a run is not given the inputs as they are (or with the fitted load)');
    assert.match(app, /if \(runReqRef\.current\.key === computeKeyOf\(inputs\)\) requestRun\(next\);/, 'the weather station re-runs after an engineer\'s change');
    assert.match(app, /const update = useCallback\(\(path, val\) => setInputs\(\(cur\) => setIn\(cur, path, val\)\), \[\]\);/, 'the input setter changed');
    assert.equal((app.match(/id="run-now"[^>]*onClick=\{runNow\}/g) || []).length, 1, 'the header button does not call runNow');
    assert.match(app, /Run simulation/, 'no "Run simulation" label');
    const hook = readFileSync(new URL('../src/useCompute.js', import.meta.url), 'utf8');
    assert.match(hook, /export function useCompute\(inputs, computeKey, tag = null\)/);
    assert.match(hook, /\}, \[computeKey\]\);/, 'the compute hook runs on something other than the run request');

    // The PDF of out-of-date results says so on its first page and at the start of every footer; an up-to-date one never.
    const created = new Date('2026-12-09T12:00:00Z');
    const flat = (rep) => pdfPageTexts(rep.bytes).map((p) => p.replace(/\s+/g, ' '));
    const fresh = flat(buildReport(ctxRuns.runT1, { created }));
    assert.ok(!fresh.some((p) => /out of date/i.test(p)), 'an up-to-date report says "out of date"');
    const old = flat(buildReport(ctxRuns.runT1, { created, outOfDate: { ranAt: '2026-12-09T10:05:00Z' } }));
    assert.match(old[0], /Results out of date\. ?The inputs were changed after the run this report shows \(the run of 9 December 2026 at 10:05 UTC\)/, 'first page');
    const footed = old.filter((p) => /Results out of date · /.test(p)).length;
    assert.equal(footed, old.length, `${footed} of ${old.length} pages carry the footer`);
    assert.equal(old.length, fresh.length, 'the notice changed the page count');
    return `${Object.keys(same).length} changes need no run, ${Object.keys(differ).length} do; ${cases.length} run states; requestRun on opening and in ${calls.length} places (Load T1, Reset, open study, Run simulation, weather station); the out-of-date PDF says so on page 1 and in all ${old.length} footers`;
  });
}
