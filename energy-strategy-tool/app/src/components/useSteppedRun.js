import { useEffect, useRef, useState } from 'react';

// The run and what its scores depend on: the key of results worked out for the run on screen (breakevens, Monte Carlo).
export const scoredRunKey = (run) => [
  run.inputHash || '',
  JSON.stringify(run.scoring.weights), JSON.stringify(run.scoring.delay || null),
  run.inputs.settings.costMetric,
  run.inputs.settings.carbonMetric,
  run.inputs.settings.rankCompliantFirst ? 1 : 0,
].join('|');

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

// A calculation run on request in steps, so that the page stays responsive (the tornado, the breakevens, the Monte Carlo).
//  key       what the result belongs to: a new key stops a calculation in progress and shows the kept result, if any.
//  cache     Map(key -> { result, ms }) of the module, so results survive a change of tab; the newest `keep` stay.
//  sliceMs   steps run for about this long before the page gets a turn; 0 = one step per turn.
//  onResult  called with the finished result, after it is kept.
// `state` is { result, ms }, { busy, progress, partial } or { error } of this key (mine: false while the state is still
// the last key's, for one render). start(makeSteps, total) runs the generator makeSteps() returns.
export function useSteppedRun({ key, cache, keep, sliceMs = 0, onResult }) {
  const [state, setState] = useState(() => ({ key, ...(cache.get(key) || {}) }));
  const timer = useRef(null);
  const stop = () => { if (timer.current) { clearTimeout(timer.current); timer.current = null; } };
  useEffect(() => {
    stop();
    if (state.key !== key) setState({ key, ...(cache.get(key) || {}) });
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => stop, []); // eslint-disable-line react-hooks/exhaustive-deps
  const fail = (e) => setState({ key, error: String(e && e.message ? e.message : e) });

  const start = (makeSteps, total = 1) => {
    if (state.busy) return;
    let it;
    try { it = makeSteps(); } catch (e) { fail(e); return; }
    const t0 = now();
    setState({ key, busy: true, progress: { done: 0, total, label: 'starting' } });
    const tick = () => {
      try {
        const sliceStart = now();
        let r = it.next();
        let partial = null;
        while (!r.done && now() - sliceStart < sliceMs) { if (r.value.partial) partial = r.value.partial; r = it.next(); }
        if (r.done) {
          const v = { result: r.value, ms: now() - t0 };
          cache.set(key, v);
          while (cache.size > keep) cache.delete(cache.keys().next().value);
          onResult(r.value);
          setState({ key, ...v });
          timer.current = null;
          return;
        }
        if (r.value.partial) partial = r.value.partial;
        setState((s) => (s.key === key ? { ...s, progress: r.value, ...(partial ? { partial } : {}) } : s));
        timer.current = setTimeout(tick, 0);
      } catch (e) {
        fail(e);
        timer.current = null;
      }
    };
    timer.current = setTimeout(tick, 0);
  };
  return { state, mine: state.key === key, start, stop };
}
