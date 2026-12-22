// Run event log, tests 6a to 6e (stages, worker pool, main-thread fallback, export), and test 7, the single-file build
// (run `npm run build` first). Called from tests/run-tests.mjs, which lists what each test checks.

import assert from 'node:assert/strict';
import {
  referenceT1, normalizeInputs, runModelSteps, mergeRuns, startPooledRun, toTransferable, STAGES, validateRunLog,
  stripTimestamps, logToCSV, logToJSON, logFileName, hashInputs, PROGRESS_EVERY, slimOption, lightenRun, partOwners,
  detailAsks, applyDetail,
} from '../src/engine/index.js';
import { createProgressTracker } from '../src/engine/runlog.js';
import { Worker } from 'node:worker_threads';
import { readFileSync, existsSync } from 'node:fs';

export async function runLogTests(test, { runT1, runT3, runFail, runT1Again, t1Inputs, START }) {
  // ---------------------------------------------------------------------------
  // 6. Run event log
  // ---------------------------------------------------------------------------
  const STAGE_IDS = STAGES.map((x) => x.id);
  const strip = (log) => JSON.stringify(stripTimestamps(log));

  // Shared structural checks on a single-source log; returns a summary string.
  function checkSingleSourceLog(run, label) {
    const log = run.log;
    const v = validateRunLog(log);
    assert.ok(v.ok, `${label}: ${v.problems.join('; ')}`);
    // Contiguous sequence numbers
    log.forEach((e, i) => assert.equal(e.seq, i, `${label}: seq ${e.seq} at index ${i}`));
    // Stage order exactly as STAGES, each with one start (first) and one end (last)
    const starts = log.filter((e) => e.event === 'start').map((e) => e.stage);
    const ends = log.filter((e) => e.event === 'end').map((e) => e.stage);
    assert.deepEqual(starts, STAGE_IDS, `${label}: start order`);
    assert.deepEqual(ends, STAGE_IDS, `${label}: end order`);
    for (const id of STAGE_IDS) {
      const evs = log.filter((e) => e.stage === id);
      assert.equal(evs[0].event, 'start', `${label}: ${id} does not begin with start`);
      assert.equal(evs[evs.length - 1].event, 'end', `${label}: ${id} does not finish with end`);
      const end = evs[evs.length - 1];
      // End records items processed, cache hits/misses field and the warnings raised in the stage
      assert.ok('items' in end.detail && 'cacheHits' in end.detail && 'cacheMisses' in end.detail && 'warnings' in end.detail, `${label}: ${id} end detail incomplete`);
      assert.equal(end.detail.warnings, evs.filter((e) => e.event === 'warning').length, `${label}: ${id} warning count`);
      assert.ok(end.t_ms >= evs[0].t_ms, `${label}: ${id} ends before it starts`);
    }
    // Every event has exactly the schema fields
    for (const e of log) assert.deepEqual(Object.keys(e), ['seq', 'stage', 'event', 't_ms', 'count', 'total', 'detail']);
    // Option generation: every compatibility rule count and the cap/sampling decision
    const gen = log.filter((e) => e.stage === 'option-generation' && e.event === 'progress');
    for (const r of run.rules) {
      const ev = gen.find((e) => e.detail.step === 'compatibility-rule' && e.detail.rule === r.id);
      assert.ok(ev, `${label}: rule ${r.id} not logged`);
      assert.equal(ev.detail.removed, r.removed, `${label}: rule ${r.id} count`);
    }
    const cap = gen.find((e) => e.detail.step === 'cap');
    assert.ok(cap && cap.detail.sampled === run.generation.sampled && cap.detail.screened === run.generation.screened && cap.detail.totalCombinations === run.generation.totalCombinations, `${label}: cap decision`);
    // Dispatch: one progress event per option, options dispatched out of total, configuration key, hit or miss
    const n = run.options.length;
    const dp = log.filter((e) => e.stage === 'dispatch' && e.event === 'progress');
    assert.equal(dp.length, n, `${label}: dispatch progress events`);
    dp.forEach((e, i) => {
      assert.equal(e.count, i + 1); assert.equal(e.total, n);
      assert.match(e.detail.cfg, /^K[0-9a-f]{12}$/);
      assert.ok(e.detail.cache === 'hit' || e.detail.cache === 'miss');
    });
    const misses = dp.filter((e) => e.detail.cache === 'miss');
    const hits = dp.length - misses.length;
    const dEnd = log.find((e) => e.stage === 'dispatch' && e.event === 'end');
    assert.equal(dEnd.detail.cacheHits, hits); assert.equal(dEnd.detail.cacheMisses, misses.length);
    assert.equal(misses.length, run.timing.dispatchRuns, `${label}: misses vs distinct dispatch runs`);
    assert.equal(new Set(misses.map((e) => e.detail.cfg)).size, misses.length, `${label}: short configuration ids collide`);
    assert.equal(new Set(misses.map((e) => e.detail.key)).size, misses.length, `${label}: a configuration was simulated twice`);
    // A hit always refers to a configuration simulated earlier in the same source
    const seen = new Set();
    for (const e of dp) { if (e.detail.cache === 'miss') seen.add(e.detail.cfg); else assert.ok(seen.has(e.detail.cfg), `${label}: hit before miss for ${e.detail.cfg}`); }
    // Per-option stages report items = options
    for (const id of ['sizing', 'layout', 'dispatch', 'time-to-power', 'economics', 'carbon', 'resilience', 'flags', 'deliverability', 'scoring-ranking']) {
      const end = log.find((e) => e.stage === id && e.event === 'end');
      assert.equal(end.count, n, `${label}: ${id} items`);
    }
    // Non-dispatch per-option progress is count based (every PROGRESS_EVERY items)
    const sp = log.filter((e) => e.stage === 'sizing' && e.event === 'progress').map((e) => e.count);
    assert.deepEqual(sp, Array.from({ length: Math.ceil(n / PROGRESS_EVERY) - 1 }, (_, i) => (i + 1) * PROGRESS_EVERY));
    const res = log.find((e) => e.stage === 'resilience' && e.event === 'end').detail.statuses;
    const warns = log.filter((e) => e.event === 'warning');
    return `${log.length} events, seq 0–${log.length - 1} contiguous, ${STAGE_IDS.length}/${STAGE_IDS.length} stages start→end in order; dispatch ${dp.length} progress events (${misses.length} miss / ${hits} hit), resilience ${JSON.stringify(res)}, ${warns.length} warnings (${[...new Set(warns.map((e) => e.detail.code))].join(', ')})`;
  }

  await test('6a. Event log completeness: every stage has a start and an end, sequence numbers contiguous, stage order as specified (T1, T3 and the test-3 sample)', () => {
    const a = checkSingleSourceLog(runT1, 'T1');
    const b = checkSingleSourceLog(runT3, 'T3');
    const c = checkSingleSourceLog(runFail, 'T1 + C5 None');
    // The test-3 sample: the resilience stage must report its failing options and raise a warning
    const rEnd = runFail.log.find((e) => e.stage === 'resilience' && e.event === 'end');
    assert.equal(rEnd.detail.statuses['Does not meet'], runFail.options.filter((o) => o.resilience.status === 'Does not meet').length);
    assert.ok(runFail.log.some((e) => e.stage === 'resilience' && e.event === 'warning' && e.detail.code === 'requirement-not-met'));
    return `T1: ${a}.\n      T3: ${b}.\n      T1 + C5 None: ${c}.`;
  });

  await test('6b. Log content (timestamps excluded) is identical across two runs with the same inputs', () => {
    assert.ok(runT1Again, 'second T1 run from test 5a missing');
    const A = stripTimestamps(runT1.log);
    const B = stripTimestamps(runT1Again.log);
    assert.equal(A.length, B.length);
    assert.deepEqual(A, B);
    const tsDiffer = runT1.log.filter((e, i) => e.t_ms !== runT1Again.log[i].t_ms).length;
    // Content must not depend on input key order either (input hash on sorted keys)
    const shuffled = JSON.parse(JSON.stringify(referenceT1({ analysisStart: START }), (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).reverse()) : v)));
    assert.equal(hashInputs(normalizeInputs(shuffled)), runT1.inputHash, 'input hash depends on key order');
    const changed = referenceT1({ analysisStart: START }); changed.load.utilisation = 0.81;
    assert.notEqual(hashInputs(normalizeInputs(changed)), runT1.inputHash, 'input hash ignores an input change');
    return `${A.length} events identical on two T1 runs excluding t_ms (${tsDiffer} of ${A.length} timestamps differ); input hash ${runT1.inputHash} is independent of key order and changes when an input changes.`;
  });

  // Real worker pool: src/worker.js in Node worker_threads, merged exactly as useCompute does.
  async function poolRun(inputs, n) {
    const t0Abs = performance.timeOrigin + performance.now();
    const coord = startPooledRun(inputs, { t0Abs });
    const streamed = Array.from({ length: n }, () => []);
    const parts = await Promise.all(Array.from({ length: n }, (_, i) => new Promise((resolve, reject) => {
      const w = new Worker(new URL('./worker-shim.mjs', import.meta.url));
      w.on('message', (msg) => {
        if (msg.type === 'events') streamed[i].push(...msg.events);
        else if (msg.type === 'result') { w.terminate(); resolve(msg.run); }
        else if (msg.type === 'error') { w.terminate(); reject(new Error(msg.message)); }
      });
      w.on('error', reject);
      w.postMessage({ id: 1, inputs, sliceIndex: i, sliceCount: n, t0Abs });
    })));
    const run = mergeRuns(parts, inputs, { log: coord.log });
    return { run, parts, streamed };
  }

  await test('6c. Worker pool: each worker returns its own events; merged log complete, ordered and deterministic; results equal the single-thread run', async () => {
    const N = 3;
    const p1 = await poolRun(t1Inputs, N);
    const p2 = await poolRun(t1Inputs, N);
    const log = p1.run.log;
    const v = validateRunLog(log);
    assert.ok(v.ok, v.problems.join('; '));
    log.forEach((e, i) => assert.equal(e.seq, i));
    assert.deepEqual(v.sources, ['main', 'worker 0', 'worker 1', 'worker 2']);
    // Stage order across the merged log never goes backwards; every source starts and ends each stage it runs
    for (let i = 1; i < log.length; i++) assert.ok(STAGE_IDS.indexOf(log[i].stage) >= STAGE_IDS.indexOf(log[i - 1].stage), `merged log stage order broken at seq ${i}`);
    for (let w = 0; w < N; w++) {
      const src = `worker ${w}`;
      const own = p1.parts[w].log;
      assert.ok(own.every((e) => e.detail.source === src));
      own.forEach((e, i) => assert.equal(e.seq, i, `${src} own seq`));
      // Streamed copies (live panel) equal the returned log
      assert.deepEqual(p1.streamed[w], own, `${src}: streamed events differ from returned log`);
      // Every stage except scoring and ranking runs in each worker, in order, each start→end. (The site slice
      // added the "layout" stage after sizing, so workers now run 12 stages; this was slice(0, 11) before.)
      const ws = own.filter((e) => e.event === 'start').map((e) => e.stage);
      // The sizing search (work package 44) runs on the main thread after the merge, like scoring and ranking.
      assert.deepEqual(ws, STAGE_IDS.filter((x) => x !== 'scoring-ranking' && x !== 'sizing-search'), `${src} stage order`);
      // Merged log keeps every worker event, in the worker's own order (wseq)
      const inMerged = log.filter((e) => e.detail.source === src).map((e) => e.detail.wseq);
      assert.deepEqual(inMerged, own.map((e) => e.seq));
      const dp = own.filter((e) => e.stage === 'dispatch' && e.event === 'progress');
      assert.equal(dp.length, p1.parts[w].options.length);
    }
    // Scoring and ranking once, on main, after all worker stages
    const sc = log.filter((e) => e.stage === 'scoring-ranking');
    assert.ok(sc.every((e) => e.detail.source === 'main'));
    assert.equal(sc[0].event, 'start'); assert.equal(sc[sc.length - 1].event, 'end');
    const merge = sc.find((e) => e.detail.step === 'merge');
    // Deterministic across two pool runs (timestamps excluded)
    assert.equal(strip(p1.run.log), strip(p2.run.log), 'pool log content differs between identical runs');
    // Results identical to the single-thread run
    const snap = (r) => r.options.map((o) => `${o.id}:${o.score}:${o.rank}:${o.resilience.status}:${o.adequacy.status}`).join('|');
    assert.equal(snap(p1.run), snap(runT1), 'pool results differ from single-thread results');
    // Adequacy run flag and shortfall analysis cover the whole set, not one worker's slice
    assert.deepEqual(p1.run.runFlags.find((f) => f.category === 'Adequacy'), runT1.runFlags.find((f) => f.category === 'Adequacy'), 'pool adequacy run flag');
    assert.deepEqual(p1.run.shortfall, runT1.shortfall, 'pool shortfall analysis');
    const perWorker = p1.parts.map((p) => { const d = p.log.find((e) => e.stage === 'dispatch' && e.event === 'end').detail; return `${p.options.length} options ${d.cacheMisses} miss/${d.cacheHits} hit`; });
    return `${N} workers (real src/worker.js in worker_threads): merged ${log.length} events, seq contiguous, sources ${v.sources.join(', ')}; per worker ${perWorker.join('; ')}; ${merge.detail.distinctConfigurations} distinct configurations, ${merge.detail.duplicatedAcrossWorkers} simulated in more than one worker; streamed events = returned events; second pool run identical excluding timestamps; ${runT1.options.length} scores and ranks equal the single-thread run.`;
  });

  await test('6c2. Worker pool with light parts (work package 23, OPEN-QUESTIONS 154): above the keep limit each worker sends light records and holds its run; after the merge it sends the full detail of its options among the best only; the result equals the single-thread run lightened at the same limit', async () => {
    const N = 2, KEEP = 150;
    const t0Abs = performance.timeOrigin + performance.now();
    const coord = startPooledRun(t1Inputs, { t0Abs });
    const workers = Array.from({ length: N }, () => new Worker(new URL('./worker-shim.mjs', import.meta.url)));
    const ask = (w, msg, type) => new Promise((resolve, reject) => {
      const on = (m) => { if (m.type === type) { w.off('message', on); resolve(m); } else if (m.type === 'error') { w.off('message', on); reject(new Error(m.message)); } };
      w.on('message', on); w.on('error', reject); w.postMessage(msg);
    });
    try {
      const parts = (await Promise.all(workers.map((w, i) => ask(w, { id: 7, inputs: t1Inputs, sliceIndex: i, sliceCount: N, t0Abs, lightAbove: KEEP }, 'result')))).map((m) => m.run);
      assert.ok(parts.every((p) => p.options.every((o) => o.light)), 'a part sent full records above the limit');
      const run = mergeRuns(parts, t1Inputs, { log: coord.log });
      const asks = detailAsks(run, partOwners(parts), N, KEEP);
      assert.equal(asks.flat().length, KEEP);
      const replies = await Promise.all(workers.map((w, k) => ask(w, { type: 'detail', id: 7, ids: asks[k] }, 'detail')));
      replies.forEach((m, k) => assert.equal(applyDetail(run, m.options), asks[k].length));
      // A second request finds nothing: the worker let its run go.
      const again = await ask(workers[0], { type: 'detail', id: 7, ids: asks[0] }, 'detail');
      assert.equal(again.options.length, 0);
      lightenRun(run, KEEP);
      // Against the single-thread run, lightened at the same limit.
      const ref = lightenRun({ ...runT1, options: runT1.options.map(slimOption) }, KEEP);
      const byId = new Map(ref.options.map((o) => [o.id, o]));
      assert.equal(run.options.length, ref.options.length);
      let full = 0;
      for (const o of run.options) {
        const r = byId.get(o.id);
        assert.ok(o.rank === r.rank && o.score === r.score && !!o.light === !!r.light, `#${o.rank} rank, score or light`);
        if (o.light) { assert.deepEqual(o.flags, r.flags); assert.deepEqual(o.eco, r.eco); continue; }
        full++;
        for (const k of ['name', 'eco', 'dispatch', 'flags', 'ttp', 'carbon', 'resilience', 'deliv', 'unmet', 'adequacy', 'sizing', 'metrics', 'axisScores']) assert.deepEqual(o[k], r[k], `#${o.rank} ${k}`);
      }
      assert.equal(full, KEEP);
      // At or below the limit the parts are full records, as before.
      const below = await ask(workers[1], { id: 8, inputs: t1Inputs, sliceIndex: 1, sliceCount: 50, t0Abs, lightAbove: 5000 }, 'result');
      assert.ok(below.run.options.every((o) => !o.light));
      return `${N} workers, ${run.options.length} options: light parts, ${KEEP} sent in full after the merge, equal to the single-thread run lightened at ${KEEP}; a worker lets its run go after the detail; full parts at or below the limit.`;
    } finally {
      workers.forEach((w) => w.terminate());
    }
  });

  await test('6d. Main-thread fallback: time-sliced runModelSteps gives the same log content and results, and the progress tracker reaches 100 % on every stage', async () => {
    const tracker = createProgressTracker({ sources: ['main'] });
    const live = [];
    const it = runModelSteps(t1Inputs, { onEvent: (e) => { live.push(e); tracker.ingest([e]); } });
    let r = it.next();
    let slices = 0;
    const midStages = new Set();
    while (!r.done) {
      const until = performance.now() + 30;
      while (!r.done && performance.now() < until) r = it.next();
      slices++;
      const snap = tracker.snapshot();
      if (snap.current) midStages.add(snap.current.id);
      if (!r.done) await new Promise((res) => setTimeout(res, 0));
    }
    const run = r.value;
    assert.equal(strip(run.log), strip(runT1.log), 'fallback log content differs from the synchronous run');
    assert.deepEqual(live, run.log, 'onEvent stream differs from the returned log');
    const t = toTransferable(run);
    assert.equal(strip(t.log), strip(runT1.log), 'toTransferable drops or changes the log');
    const snap = tracker.snapshot();
    assert.ok(snap.stages.every((st) => st.status === 'done' && st.pct === 1), 'tracker does not reach 100 % on every stage');
    assert.equal(snap.current, null);
    const d = snap.stages.find((st) => st.id === 'dispatch');
    assert.equal(d.cacheHits + d.cacheMisses, runT1.options.length);
    assert.equal(snap.recent.length, 200, 'tracker should keep the last 200 events');
    assert.deepEqual(snap.recent, run.log.slice(-200));
    return `${slices} time slices of ≤ 30 ms of work each (plus one item overrun); current stage observed in ${midStages.size} of ${STAGE_IDS.length} stages between slices; log content identical to the synchronous run; tracker: ${snap.stages.length}/${STAGE_IDS.length} stages 100 %, dispatch cache ${d.cacheMisses} miss / ${d.cacheHits} hit, last ${snap.recent.length} events kept.`;
  });

  await test('6e. Log export: JSON round-trips, CSV has one row per event, file names carry the input hash and a timestamp', () => {
    const log = runT1.log;
    const json = logToJSON({ inputHash: runT1.inputHash, engineVersion: runT1.engineVersion }, log);
    const parsed = JSON.parse(json);
    assert.deepEqual(parsed.events, log);
    assert.equal(parsed.eventCount, log.length);
    assert.equal(parsed.inputHash, runT1.inputHash);
    assert.deepEqual(parsed.stages, STAGE_IDS);
    const csv = logToCSV(log);
    const lines = csv.trimEnd().split('\r\n');
    assert.equal(lines[0], 'seq,stage,event,t_ms,count,total,detail');
    assert.equal(lines.length, log.length + 1);
    // Minimal RFC 4180 parse of one row with a quoted JSON detail
    const row = lines[1 + log.findIndex((e) => e.stage === 'dispatch' && e.event === 'end')];
    const m = row.match(/^(\d+),([^,]+),([^,]+),([^,]*),([^,]*),([^,]*),"(.*)"$/);
    assert.ok(m, `CSV row not parseable: ${row.slice(0, 120)}`);
    assert.deepEqual(JSON.parse(m[7].replace(/""/g, '"')), log.find((e) => e.stage === 'dispatch' && e.event === 'end').detail);
    const d = new Date(Date.UTC(2026, 9, 15, 13, 5, 9));
    assert.equal(logFileName(runT1.inputHash, d, 'json'), `run-log_${runT1.inputHash}_20261015-130509Z.json`);
    assert.equal(logFileName(runT1.inputHash, d, 'csv', true), `run-log_${runT1.inputHash}_20261015-130509Z_partial.csv`);
    return `JSON ${(json.length / 1024).toFixed(0)} KB, ${parsed.events.length} events round-trip; CSV ${(csv.length / 1024).toFixed(0)} KB, ${lines.length - 1} rows + header; e.g. ${logFileName(runT1.inputHash, d, 'json')}.`;
  });
}

export async function singleFileTests(test, { t1Inputs }) {
  // Reads the JS string literal that starts at src[i] (quote char) and returns its value.
  function readStringLiteral(src, i) {
    const q = src[i];
    assert.ok(q === '"' || q === "'" || q === '`', `expected a string literal at ${i}, got ${src.slice(i, i + 20)}`);
    let j = i + 1;
    while (j < src.length && src[j] !== q) j += src[j] === '\\' ? 2 : 1;
    assert.ok(j < src.length, 'unterminated string literal');
    return new Function(`return ${src.slice(i, j + 1)};`)();
  }

  await test('7. Single-file build: worker inlined as a Blob-URL source string, no relative "worker.js" or other file reference, inlined source parses and runs', async () => {
    const htmlPath = new URL('../dist/energy-tool-single-file.html', import.meta.url);
    assert.ok(existsSync(htmlPath), 'dist/energy-tool-single-file.html missing: run npm run build first');
    const html = readFileSync(htmlPath, 'utf8');
    const workerJs = readFileSync(new URL('../dist/worker.js', import.meta.url), 'utf8');
    // No relative worker.js reference, no external script/stylesheet, no relative src/href.
    assert.equal(/worker\.js/.test(html), false, 'single file still mentions worker.js');
    assert.equal(/<script[^>]*\ssrc\s*=/i.test(html), false, '<script src=> present');
    assert.equal(/<link[^>]*\shref\s*=/i.test(html), false, '<link href=> present');
    const attrRefs = [...html.matchAll(/\s(?:src|href)\s*=\s*["']([^"']*)["']/gi)].map((m) => m[1]).filter((u) => !/^(data:|blob:|#|https?:|mailto:|javascript:)/i.test(u));
    assert.deepEqual(attrRefs, [], `relative src/href attributes: ${attrRefs.join(', ')}`);
    const importRefs = [...html.matchAll(/(?:importScripts\s*\(|import\s*\(|new\s+Worker\s*\(\s*["'])/g)].map((m) => html.slice(m.index, m.index + 40));
    assert.ok(importRefs.every((r) => !/["']\.{0,2}\/?[\w-]+\.(?:js|mjs|css|json)["']/.test(r)), `file loads: ${importRefs.join(' | ')}`);
    // Extract the inlined worker source from new Blob([<literal>], ...).
    const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    // Two inline scripts since the port slice: the startup-error handler from index.html and the app bundle (the larger).
    assert.equal(scripts.length, 2, `expected two inline scripts (startup handler + app), found ${scripts.length}`);
    const app = scripts.reduce((a, b) => (b.length > a.length ? b : a));
    // The worker Blob is the one built from a string literal and passed straight to URL.createObjectURL.
    const blobMatches = [...app.matchAll(/URL\.createObjectURL\(new Blob\(\[(?=["'`])/g)];
    assert.equal(blobMatches.length, 1, `expected one URL.createObjectURL(new Blob([<string literal>]) in the app, found ${blobMatches.length}`);
    const src = readStringLiteral(app, blobMatches[0].index + blobMatches[0][0].length);
    assert.ok(src.length > 10000, `inlined worker source too short (${src.length} chars)`);
    assert.equal(src, workerJs, 'inlined worker source differs from dist/worker.js');
    new Function(src); // throws SyntaxError if it does not parse
    assert.ok(/self\.onmessage\s*=/.test(src) || /onmessage/.test(src), 'inlined source sets no onmessage handler');
    // Run the inlined source in a Node worker_thread (self shim) on one small slice of T1.
    const shim = `const { parentPort } = require('node:worker_threads'); globalThis.self = globalThis; self.postMessage = (m) => parentPort.postMessage(m);\n${src}\nparentPort.on('message', (data) => self.onmessage({ data }));`;
    const SLICES = 50;
    const part = await new Promise((resolve, reject) => {
      const w = new Worker(shim, { eval: true });
      w.on('message', (msg) => {
        if (msg.type === 'result') { w.terminate(); resolve(msg.run); }
        else if (msg.type === 'error') { w.terminate(); reject(new Error(msg.message)); }
      });
      w.on('error', reject);
      w.postMessage({ id: 1, inputs: t1Inputs, sliceIndex: 0, sliceCount: SLICES, t0Abs: performance.timeOrigin + performance.now() });
    });
    assert.ok(part.options.length > 0, 'inlined worker returned no options');
    // Is the build newer than the source it should contain (review, H1)? Reported, not asserted: file times are not a
    // reliable signal across checkouts and copies; run `npm run build` before `npm test`.
    const { statSync, readdirSync } = await import('node:fs');
    const newest = (dir) => readdirSync(dir, { withFileTypes: true }).reduce((m, d) => Math.max(m, d.isDirectory() ? newest(new URL(`${d.name}/`, dir)) : statSync(new URL(d.name, dir)).mtimeMs), 0);
    const srcMs = newest(new URL('../src/', import.meta.url));
    const distMs = statSync(htmlPath).mtimeMs;
    return `single file ${(html.length / 1024).toFixed(1)} KB, 2 inline scripts (startup handler + app), 0 "worker.js" mentions, 0 <script src>, 0 <link href>, 0 relative src/href; inlined worker source ${src.length.toLocaleString('en-GB')} chars, identical to dist/worker.js, parses; run in a worker_thread on slice 1/${SLICES} of T1: ${part.options.length} options, ${part.log.length} log events; build ${distMs >= srcMs ? 'newer than' : 'OLDER than'} the newest source file (${new Date(distMs).toISOString()} vs ${new Date(srcMs).toISOString()}).`;
  });
}
