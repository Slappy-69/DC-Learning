// "Run site plan" on the Site page (owner, 2026-12-22; OPEN-QUESTIONS 365): made in a worker of its own, so the page stays
// free while it works. It is kept here, above the pages, so the plan is still there after a look at another page. It has
// nothing to do with "Run simulation": neither starts, stops or clears the other.
import { useCallback, useEffect, useRef, useState } from 'react';
import { createWorker } from './useCompute.js';
import { makeSitePlan } from './components/site/sitePlan.js';

const NONE = Object.freeze({ status: 'idle', plan: null, step: '', error: null });

export function useSitePlan() {
  const [state, setState] = useState(NONE);
  const live = useRef(null); // { stop } of the plan being made
  const stop = useCallback(() => { if (live.current) { live.current.stop(); live.current = null; } }, []);
  useEffect(() => stop, [stop]);
  const clear = useCallback(() => { stop(); setState(NONE); }, [stop]);
  // inputs: the study's inputs as they are; from: { option, optionIT, optionId } for the power plant of an option.
  const run = useCallback((inputs, from = {}) => {
    stop();
    let on = true, worker = null, timer = null;
    const t0 = performance.now(), ms = () => Math.round(performance.now() - t0);
    const job = { stop: () => { on = false; clearTimeout(timer); if (worker) worker.terminate(); } };
    live.current = job;
    const step = (text) => { if (on) setState((s) => ({ ...s, step: text })); };
    const part = (plan) => { if (on) setState((s) => ({ ...s, plan: { ...plan, ms: ms() } })); }; // the drawing, before the load that fits is known
    const done = (plan) => { if (!on) return; job.stop(); live.current = null; setState({ status: 'done', plan: { ...plan, ms: ms() }, step: '', error: null }); };
    const fail = (error) => { if (!on) return; job.stop(); live.current = null; setState({ status: 'error', plan: null, step: '', error: String(error) }); };
    setState((s) => ({ ...s, status: 'running', step: 'Starting', error: null }));
    // Without a worker (some browsers on file://) the same work is done here, and the page waits for it.
    const here = () => { if (worker) { worker.terminate(); worker = null; } timer = setTimeout(() => { try { done(makeSitePlan(inputs, from)); } catch (e) { fail(e && e.message ? e.message : e); } }, 30); };
    try {
      worker = createWorker();
      worker.onmessage = (e) => {
        const m = e.data || {};
        if (m.type !== 'sitePlan') return;
        if (m.error) fail(m.error); else if (m.step) step(m.step); else if (m.done) done(m.plan); else part(m.plan);
      };
      worker.onerror = (e) => { if (e && e.preventDefault) e.preventDefault(); if (on) here(); };
      const { siteImage, ...lean } = inputs; void siteImage; // the picture is not read, and can be large
      worker.postMessage({ type: 'sitePlan', inputs: lean, from });
    } catch (e) { here(); }
  }, [stop]);
  return { ...state, run, clear };
}
