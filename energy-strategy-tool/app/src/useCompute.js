// Compute hook: runs the engine in a pool of Web Workers (BRIEF §4) and merges the slices.
// A new request terminates in-flight workers, so stale results never arrive.
// If workers are unavailable (for example some browsers on file://), it falls back to the
// main thread and says so in the status. That covers both a synchronous failure (the Worker
// constructor throws) and an asynchronous one (the script fails to load or a message cannot be
// deserialised: worker.onerror / worker.onmessageerror), a postMessage that throws, and a worker
// that goes silent without an error event (watchdog), in which case the pool is terminated.
//
// Worker source: the normal build loads 'worker.js'. The single-file build defines
// __INLINE_WORKER_SRC__ as the bundled worker source string and the worker is created from a
// Blob URL, so the single file loads no other file. The fallback runs the same pipeline in time slices
// (runModelSteps) so the page stays responsive and the progress panel stays live.
//
// Run log: every event from every source is collected per source; the progress panel is fed from
// those events (throttled). The final log is the merged log returned by mergeRuns (pool) or by the
// run itself (main thread). A partial log (run cancelled or failed) is merged the same way.
//
// Work package 42 (owner 2026-12-08, OPEN-QUESTIONS 290 and 300): a run starts only on a run request. The caller
// passes the inputs to run, a request key that changes with each request (pressing "Run simulation", opening the
// app, "Load T1 example", "Reset to defaults", opening a study) and a tag (the key of the inputs run). Editing an
// input changes neither, so it starts nothing. The tag of the last finished run is returned as `tag`: the caller
// compares it with the inputs on screen to say whether the results are out of date; `ranAt` is when that run
// started. A failed run keeps both, as the results still shown are the earlier run's.
import { useEffect, useRef, useState } from 'react';
import {
  runModelSteps, mergeRuns, startPooledRun, normalizeInputs, hashInputs, verifySteps, refreshAdequacyFlag,
  createProgressTracker, mergeLogs, nowAbs, lightenRun, lightTransferable, partOwners, detailAsks, applyDetail, DETAIL_KEEP,
  searchMergedSteps, appendLogEvents, viewSetting,
} from './engine/index.js';
import { makeLeaderSite } from './components/site/leaderSite.js';
import { IDLE_COMPUTE, computeOnRequest } from './runState.js';
import { releaseRunCaches } from './runCaches.js';

function poolSize() {
  const hc = (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 2;
  return Math.max(1, Math.min(8, hc - 1)); // §4 bounds 1–8: indicative — unverified (run setting)
}

/* global __INLINE_WORKER_SRC__ */
// build.mjs defines __INLINE_WORKER_SRC__ in both builds (null in the normal build), so esbuild
// folds this branch and the single file carries no 'worker.js' reference.
let inlineWorkerUrl = null;
export function createWorker() {
  if (__INLINE_WORKER_SRC__ !== null) {
    if (!inlineWorkerUrl) inlineWorkerUrl = URL.createObjectURL(new Blob([__INLINE_WORKER_SRC__], { type: 'text/javascript' }));
    return new Worker(inlineWorkerUrl);
  }
  return new Worker('worker.js');
}

const SLICE_MS = 30; // main-thread fallback: work per time slice before yielding to the browser
const UI_THROTTLE_MS = 150;
const WORKER_SILENCE_MS = 30000; // watchdog: no message from a working worker for this long = failed (run setting)
const WATCHDOG_EVERY_MS = 2000;

// The leader's site (owner, 2026-12-19: "Make the site tab support infrastructure adapt to what the best option rank is and
// automatically create it during the run"; OPEN-QUESTIONS 350): after the ranking, the run lays out its leader once and keeps
// it with the run (run.siteLeader), so the Site tab opens on it at once. Space planning only: it feeds nothing back. Only
// while the Site tab is on (Settings); a layout that fails leaves the run as it is and the Site tab lays the leader out
// itself, as before.
export const LEADER_SITE_NOTICE = 'Laying out the leader’s site for the Site tab';
function attachLeaderSite(run, inputs) {
  if (viewSetting('siteTabBeta') !== true) return;
  try { run.siteLeader = makeLeaderSite(run, inputs); } catch (err) { run.siteLeader = { error: String(err && err.message ? err.message : err) }; }
}

const IDLE = IDLE_COMPUTE;

export function useCompute(inputs, computeKey, tag = null) {
  const [state, setState] = useState(IDLE);
  const workersRef = useRef([]);
  const reqRef = useRef(0);
  const liveRef = useRef(null); // { bySource: Map(source -> events[]), meta }

  useEffect(() => {
    // No request (computeKey 0): the app opens without a run, and "Load T1 example", "Reset to defaults" and opening a
    // study clear the results and wait for "Run simulation" (owner, 2026-12-15). Any run in flight is dropped.
    if (!computeKey) {
      reqRef.current += 1;
      workersRef.current.forEach((w) => w.terminate());
      workersRef.current = [];
      liveRef.current = null;
      releaseRunCaches(); // the caches that still held parts of the cleared run (known issue 78)
      setState(computeOnRequest(null, 0));
      return undefined;
    }
    const id = ++reqRef.current;
    workersRef.current.forEach((w) => w.terminate());
    workersRef.current = [];
    const t0 = performance.now();
    const t0Abs = nowAbs();
    const startedAt = new Date();
    let inputHash = null;
    try { inputHash = hashInputs(normalizeInputs(inputs)); } catch (e) { inputHash = 'unhashed'; }
    const runMeta = { startedAt: startedAt.toISOString(), startedAtMs: startedAt.getTime(), inputHash, mode: null };
    const live = { bySource: new Map(), meta: runMeta };
    liveRef.current = live;
    let tracker = createProgressTracker({ sources: ['main'] });
    let flushTimer = null;
    const pushUi = () => {
      flushTimer = null;
      if (id !== reqRef.current) return;
      setState((s) => ({ ...s, progress: tracker.snapshot() }));
    };
    const onEvents = (events) => {
      if (id !== reqRef.current || !events.length) return;
      for (const e of events) {
        const src = e.detail.source;
        if (!live.bySource.has(src)) live.bySource.set(src, []);
        live.bySource.get(src).push(e);
      }
      tracker.ingest(events);
      if (!flushTimer) flushTimer = setTimeout(pushUi, UI_THROTTLE_MS);
    };
    const resetTracker = (sources) => {
      tracker = createProgressTracker({ sources, mainSource: 'main' });
      live.bySource = new Map();
    };
    // The last run's results are let go the moment a new run starts (the owner, 2026-12-15: "let's just do forget the
    // results after you start a new simulation"; known issue 78): otherwise the page held the old run and the new one
    // together, and a third run of the launch study in one page could run out of memory. The screen shows the run's
    // progress, as when the app opens, until the new results arrive. The caches that still held parts of the last run
    // (its context and rebuilt options, the Site tab's layouts, the tornado, breakevens and Monte Carlo) are let go
    // too (Sonnet review N-2, 2026-12-18). runId tells this run from the last one (App.jsx, opening a study).
    releaseRunCaches();
    setState((s) => computeOnRequest(s, computeKey, { runId: id, runMeta, progress: tracker.snapshot() }));

    // Main-thread fallback: same pipeline, run in time slices.
    const runOnMainThread = (mode, notice = null) => {
      runMeta.mode = mode;
      if (notice) setState((s) => ({ ...s, notice }));
      resetTracker(['main']);
      let it;
      try {
        it = runModelSteps(inputs, { source: 'main', t0Abs, onEvent: (e) => onEvents([e]) });
      } catch (err) {
        setState((s) => ({ ...s, status: 'error', error: String(err) }));
        return;
      }
      const step = () => {
        if (id !== reqRef.current) return; // superseded: abandon
        const until = performance.now() + SLICE_MS;
        try {
          let r = it.next();
          while (!r.done && performance.now() < until) r = it.next();
          if (!r.done) { setTimeout(step, 0); return; }
          // Work package 23: full detail for the best 2,000 options only (memory with every combination screened).
          const run = lightTransferable(r.value);
          // The leader's site, after the ranking (OPEN-QUESTIONS 350); the notice paints first.
          setState((s) => ({ ...s, notice: LEADER_SITE_NOTICE }));
          setTimeout(() => {
            if (id !== reqRef.current) return; // superseded: abandon
            attachLeaderSite(run, inputs);
            if (flushTimer) { clearTimeout(flushTimer); flushTimer = null; }
            setState({ status: 'done', run, error: null, mode, ms: performance.now() - t0, progress: tracker.snapshot(), runMeta: { ...runMeta, inputHash: run.inputHash }, notice, tag, ranAt: runMeta.startedAt, runId: id });
          }, 0);
        } catch (err) {
          setState((s) => ({ ...s, status: 'error', error: String(err && err.stack ? err.stack : err), progress: tracker.snapshot() }));
        }
      };
      setTimeout(step, 0);
    };

    let cleanupPool = null;
    const timer = setTimeout(() => {
      let workers = [];
      const n = poolSize();
      try {
        for (let i = 0; i < n; i++) workers.push(createWorker());
      } catch (e) {
        workers.forEach((w) => w.terminate());
        workers = [];
      }
      if (!workers.length) {
        runOnMainThread('main thread (workers unavailable)', 'Web Workers unavailable: running on the main thread instead.');
        return;
      }
      workersRef.current = workers;
      const mode = `${n} worker${n === 1 ? '' : 's'}`;
      runMeta.mode = mode;
      resetTracker(Array.from({ length: n }, (_, i) => `worker ${i}`));
      // Coordinator: input-normalisation stage on the main thread (gives the input hash).
      let coord;
      try {
        coord = startPooledRun(inputs, { t0Abs, onEvent: (e) => onEvents([e]) });
        runMeta.inputHash = coord.inputHash;
      } catch (err) {
        workers.forEach((w) => w.terminate());
        setState((s) => ({ ...s, status: 'error', error: String(err) }));
        return;
      }
      const parts = new Array(n);
      let received = 0;
      let failed = false;
      // Work package 23: the detail request after the merge (see finish below).
      const detailPhase = { onDetail: null, timer: null, done: false };
      // Watchdog: a worker that dies without an error event (for example killed by the browser
      // for memory) would otherwise leave the run with no progress and no result. Workers stream
      // events at least every few hundred ms while working, so silence for WORKER_SILENCE_MS
      // before a worker's result counts as a failure and the run falls back to the main thread.
      const lastSeen = new Array(n).fill(performance.now());
      let watchdog = null;
      const stopWatchdog = () => { if (watchdog) { clearInterval(watchdog); watchdog = null; } };
      // Any asynchronous pool failure: terminate every worker and run on the main thread instead.
      const failPool = (kind) => {
        if (id !== reqRef.current || failed) return;
        failed = true;
        stopWatchdog();
        workers.forEach((x) => x.terminate());
        workersRef.current = [];
        runOnMainThread(`main thread (worker ${kind})`, `Worker ${kind}: workers terminated, running on the main thread instead.`);
      };
      watchdog = setInterval(() => {
        if (id !== reqRef.current || failed) { stopWatchdog(); return; }
        const now = performance.now();
        if (lastSeen.some((t, i) => parts[i] === undefined && now - t > WORKER_SILENCE_MS)) failPool('stopped responding');
      }, WATCHDOG_EVERY_MS);
      cleanupPool = () => { stopWatchdog(); if (detailPhase.timer) { clearTimeout(detailPhase.timer); detailPhase.timer = null; } };
      workers.forEach((w, i) => {
        w.onmessage = (e) => {
          if (id !== reqRef.current || failed) return;
          lastSeen[i] = performance.now();
          const msg = e.data;
          if (msg.type === 'events') {
            onEvents(msg.events);
          } else if (msg.type === 'detail') {
            if (!detailPhase.done && detailPhase.onDetail) detailPhase.onDetail(i, msg.options);
          } else if (msg.type === 'result') {
            parts[i] = msg.run;
            received++;
            if (received === n) {
              stopWatchdog();
              try {
                // Scoring and ranking events reach the panel through coord.log's onEvent.
                // Work package 44: the sizing search runs after the merge, in time slices on this thread (below).
                const run = mergeRuns(parts, inputs, { log: coord.log, search: false });
                // Work package 23: each light option's worker, for the detail of the best options (none unless the parts are light).
                const owner = partOwners(parts);
                parts.length = 0; // let the slices go
                const complete = () => {
                  if (detailPhase.timer) { clearTimeout(detailPhase.timer); detailPhase.timer = null; }
                  if (detailPhase.done || id !== reqRef.current) return; // finished already, or superseded by a newer run
                  detailPhase.done = true;
                  workers.forEach((x) => x.terminate());
                  workersRef.current = [];
                  lightenRun(run); // work package 23: full detail for the best 2,000 options only
                  // The leader's site, after the ranking (OPEN-QUESTIONS 350); the notice paints first.
                  setState((s) => ({ ...s, notice: LEADER_SITE_NOTICE }));
                  setTimeout(() => {
                    if (id !== reqRef.current) return; // superseded by a newer run
                    attachLeaderSite(run, inputs);
                    if (flushTimer) { clearTimeout(flushTimer); flushTimer = null; }
                    setState({ status: 'done', run, error: null, mode, ms: performance.now() - t0, progress: tracker.snapshot(), runMeta: { ...runMeta, inputHash: run.inputHash }, tag, ranAt: runMeta.startedAt, runId: id });
                  }, 0);
                };
                // The workers sent light records (more options than keep their detail): ask each for the full detail of
                // its options among the best DETAIL_KEEP, then finish. A worker that does not answer in time leaves
                // its options light; the screens rebuild those they show.
                const finish = () => {
                  const asks = detailAsks(run, owner, n, DETAIL_KEEP);
                  const pending = new Set(asks.map((a, k) => (a.length ? k : -1)).filter((k) => k >= 0));
                  if (!pending.size) { complete(); return; }
                  detailPhase.onDetail = (k, options) => {
                    applyDetail(run, options); // the ranking of this run is kept; only the detail comes from the worker
                    pending.delete(k);
                    if (!pending.size) complete();
                  };
                  detailPhase.timer = setTimeout(complete, WORKER_SILENCE_MS);
                  for (const k of pending) {
                    try { workers[k].postMessage({ type: 'detail', id, ids: asks[k] }); } catch (err) { pending.delete(k); }
                  }
                  if (!pending.size) complete();
                };
                // Work package 44: the sizing search over the ranked menu, in time slices (the page stays live and the
                // progress panel shows each mix searched), then the screening tier or the detail request.
                const afterSearch = () => {
                  if (normalizeInputs(inputs).settings.screeningModel !== 'repDays') { finish(); return; }
                  // Screening tier (work package 8): verify the best options with the full year on this thread, in slices.
                  const vit = verifySteps(run, inputs, { slim: true });
                  const vstep = () => {
                    if (id !== reqRef.current) return;
                    try {
                      const until = performance.now() + SLICE_MS;
                      let r = vit.next();
                      while (!r.done && performance.now() < until) r = vit.next();
                      if (!r.done) { setState((s) => ({ ...s, notice: `Verifying the best options with the full-year model: ${r.value.done} of ${r.value.total}` })); setTimeout(vstep, 0); return; }
                      refreshAdequacyFlag(run);
                      setState((s) => ({ ...s, notice: null }));
                      finish();
                    } catch (err) {
                      workers.forEach((x) => x.terminate());
                      workersRef.current = [];
                      setState((s) => ({ ...s, status: 'error', error: String(err && err.stack ? err.stack : err) }));
                    }
                  };
                  setTimeout(vstep, 0);
                };
                const logged = coord.log.events.length;
                const sit = searchMergedSteps(run, inputs, coord.log);
                const sstep = () => {
                  if (id !== reqRef.current) return;
                  try {
                    const until = performance.now() + SLICE_MS;
                    let r = sit.next();
                    while (!r.done && performance.now() < until) r = sit.next();
                    if (!r.done) { setTimeout(sstep, 0); return; }
                    run.log = appendLogEvents(run.log, coord.log.events.slice(logged));
                    afterSearch();
                  } catch (err) {
                    workers.forEach((x) => x.terminate());
                    workersRef.current = [];
                    setState((s) => ({ ...s, status: 'error', error: String(err && err.stack ? err.stack : err) }));
                  }
                };
                setTimeout(sstep, 0);
              } catch (err) {
                workers.forEach((x) => x.terminate());
                workersRef.current = [];
                setState((s) => ({ ...s, status: 'error', error: String(err && err.stack ? err.stack : err) }));
              }
            }
          } else if (msg.type === 'error') {
            // The engine threw inside the worker; the main thread would throw the same way, so the
            // run ends with the error shown (not stuck, not retried).
            failed = true;
            stopWatchdog();
            workers.forEach((x) => x.terminate());
            workersRef.current = [];
            setState((s) => ({ ...s, status: 'error', error: msg.message, progress: tracker.snapshot() }));
          }
        };
        // Asynchronous failure (script failed to load, threw, or a message could not be
        // deserialised): terminate the pool and run on the main thread instead.
        const onWorkerFailure = (kind) => (ev) => {
          if (ev && ev.preventDefault) ev.preventDefault();
          // Once every result is in, a worker that fails while sending detail leaves its options light (not a re-run).
          if (received === n && !failed) { if (detailPhase.onDetail && !detailPhase.done) detailPhase.onDetail(i, []); return; }
          failPool(kind);
        };
        w.onerror = onWorkerFailure('failed');
        w.onmessageerror = onWorkerFailure('message could not be read');
      });
      // postMessage can throw synchronously (for example a DataCloneError). Without this catch the
      // exception escapes the timer callback and the run stays "running" with no result.
      for (let i = 0; i < n && !failed; i++) {
        try {
          workers[i].postMessage({ id, inputs, sliceIndex: i, sliceCount: n, t0Abs, lightAbove: DETAIL_KEEP });
        } catch (err) {
          failPool('could not be started');
        }
      }
    }, 350); // settle delay: a second request within it (the nearest weather station, found on opening) replaces the first

    return () => { clearTimeout(timer); if (flushTimer) clearTimeout(flushTimer); if (cleanupPool) cleanupPool(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [computeKey]);

  useEffect(() => () => workersRef.current.forEach((w) => w.terminate()), []);

  // Partial log of the current (or last) run, merged like the final log: main first, then workers.
  const getPartialLog = () => {
    const live = liveRef.current;
    if (!live) return [];
    const srcs = [...live.bySource.keys()].sort((a, b) => (a === 'main' ? -1 : b === 'main' ? 1 : Number(a.split(' ')[1]) - Number(b.split(' ')[1])));
    return mergeLogs(srcs.map((s) => live.bySource.get(s)));
  };
  return { ...state, getPartialLog };
}
