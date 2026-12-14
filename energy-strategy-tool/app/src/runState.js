// Work package 42 (owner 2026-12-08 and 2026-12-09, OPEN-QUESTIONS 290 and 300): a run starts only when it is asked
// for, and the results say when the inputs have changed since the run that made them. The rules are kept here, apart
// from the page, so the Node suite can test them (test 102).

// The inputs as a run sees them. Left out, because changing them needs no run: the weights and the scoring settings
// (the run on screen is re-scored with them), the engineer's comments on flags (applied after the run, work
// package 27), "Hide dominated" (a view setting), the display currency (it converts the figures shown) and the Site
// tab's building design (space planning only, work package 43, OPEN-QUESTIONS 296) and the site picture (a drawing aid,
// OPEN-QUESTIONS 310).
export function computeKeyOf(inputs) {
  const { weights, flagNotes, siteDesign, siteImage, ...rest } = inputs;
  void weights; void flagNotes; void siteDesign; void siteImage;
  const s = { ...rest.settings };
  delete s.costMetric; delete s.carbonMetric; delete s.rankCompliantFirst; delete s.absoluteScaling; delete s.hideDominated;
  const p = { ...rest.project };
  delete p.currency;
  return JSON.stringify({ ...rest, project: p, settings: s });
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
