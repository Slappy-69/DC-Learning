// Work package 42 (owner 2026-12-08 and 2026-12-09, OPEN-QUESTIONS 290 and 300): a run starts only when it is asked
// for, and the results say when the inputs have changed since the run that made them. The rules are kept here, apart
// from the page, so the Node suite can test them (test 102).

// The inputs as a run sees them. Left out, because changing them needs no run: the weights and the scoring settings
// (the run on screen is re-scored with them), the engineer's comments on flags (applied after the run, work
// package 27), "Hide dominated" (a view setting), the display currency (it converts the figures shown) and the Site
// tab's building design (space planning only, work package 43, OPEN-QUESTIONS 296) and the site picture (a drawing aid,
// OPEN-QUESTIONS 310).
// The value of a month of delay and what sets it (OPEN-QUESTIONS 412).
export const DELAY_KEYS = ['delayValuePerMWMonth', 'customer', 'rentPerKWMonth', 'lateRentCredit'];
export function computeKeyOf(inputs) {
  const { weights, flagNotes, siteDesign, siteImage, ...rest } = inputs;
  void weights; void flagNotes; void siteDesign; void siteImage;
  const s = { ...rest.settings };
  delete s.costMetric; delete s.carbonMetric; delete s.rankCompliantFirst; delete s.absoluteScaling; delete s.hideDominated;
  const p = { ...rest.project };
  delete p.currency;
  // The value of a month of delay (work package 50) is money in the score, like a weight: the run is re-scored with it.
  const q = { ...rest.requirements };
  for (const k of DELAY_KEYS) delete q[k];
  return JSON.stringify({ ...rest, ...(rest.requirements ? { requirements: q } : {}), project: p, settings: s });
}

// What the page shows about the run.
//   status: the compute hook's status ('idle', 'running', 'done' or 'error');
//   hasRun: whether results are on screen; shownKey: the key of the inputs of the run that made them;
//   requestKey: the key of the inputs of the last run asked for; inputsKey: the key of the inputs now.
// Out of date: results are on screen and the inputs differ from those of the run that made them, unless a run of
// the inputs as they are is in progress. A failed run leaves the earlier results on screen, so the notice stays.
// Changing the inputs back to the shown run's clears it. "Run simulation" is open except while it is already
// running the inputs as they are.
export function runState({ status, hasRun, shownKey, requestKey, inputsKey }) {
  const running = status === 'running';
  const runningCurrent = running && requestKey === inputsKey;
  const outOfDate = !!hasRun && shownKey !== inputsKey && !runningCurrent;
  return { running, runningCurrent, outOfDate, runEnabled: !runningCurrent };
}

// The compute hook's state (useCompute.js), kept here so the Node suite can check what the hook does when a run request
// arrives by calling the same function (test 102; Sonnet review N-6, 2026-12-18). runId: the request number of the run
// shown or in progress, so the page can tell a run from the one before without holding it (App.jsx, opening a study;
// Sonnet review N-1).
export const IDLE_COMPUTE = Object.freeze({ status: 'idle', run: null, error: null, mode: null, ms: 0, progress: null, runMeta: null, notice: null, tag: null, ranAt: null, runId: null });

// A run request arrives. Key 0 is no request (the app opening; "Load T1 example", "Reset to defaults" and opening a
// study since 2026-12-15): the hook goes idle, with no results. Any other key starts a run, and the last run's results
// are let go at once (the owner, 2026-12-15: "let's just do forget the results after you start a new simulation";
// known issue 78). The tag and start time of the last finished run stay, for the out-of-date notice.
export function computeOnRequest(state, computeKey, { runId = null, runMeta = null, progress = null } = {}) {
  if (!computeKey) return IDLE_COMPUTE;
  return { ...(state || IDLE_COMPUTE), status: 'running', run: null, error: null, notice: null, progress, runMeta, runId };
}

// After a study is opened (App.jsx): what the first run made after opening means for the study's message (Sonnet
// review N-1, 2026-12-18). `opened`: { hash, before }, the study's input hash and the number (runId) of the run on
// screen or in progress as it opened; `compute`: the compute hook's state. Returns null while no run has started since
// the opening; 'changed' when that run is of other inputs (it is not compared with the saved result); 'running' while
// it runs on the study's inputs; 'compare' when it has finished; 'failed' when it failed. `done`: the study stops
// waiting for its run.
export function studyRunNote(opened, compute) {
  if (!opened || !compute || compute.runId == null || compute.runId === opened.before) return null;
  const hash = compute.run ? compute.run.inputHash : compute.runMeta ? compute.runMeta.inputHash : null;
  if (hash !== opened.hash) return { kind: 'changed', done: true };
  if (compute.status === 'running') return { kind: 'running', done: false };
  if (compute.status === 'done' && compute.run) return { kind: 'compare', done: true };
  if (compute.status === 'error') return { kind: 'failed', done: true };
  return null;
}
