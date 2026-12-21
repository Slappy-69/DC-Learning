// What fits on the drawn site (owner, 2026-12-21; OPEN-QUESTIONS 356): worked out in a worker of its own, because it can
// take some seconds on a large site. `fit` is for the inputs as they are now; while it is being worked out, `pending`.
import { useEffect, useRef, useState } from 'react';
import { createWorker } from './useCompute.js';
import { fitForSite } from './components/site/fitLoad.js';
import { buildSiteModel, normalizeInputs } from './engine/index.js';

// Everything the fit reads; null when there is no outline to test.
export function fitKeyOf(inputs) {
  const s = inputs && inputs.site;
  if (!s || !s.boundary) return null;
  const { fitLoad, fitted, ...site } = s;
  void fitLoad; void fitted;
  const G = inputs.grid || {}, P = inputs.project || {};
  return JSON.stringify([site, inputs.load, inputs.siteDesign || null, G.fullDate, P.lat, P.lon]);
}

export function useFit(inputs, on) {
  const key = on ? fitKeyOf(inputs) : null;
  const done = useRef(new Map());
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!key || done.current.has(key)) return undefined;
    let worker = null, live = true;
    const finish = (fit) => {
      if (!live) return;
      done.current.set(key, fit);
      while (done.current.size > 8) done.current.delete(done.current.keys().next().value);
      setTick((n) => n + 1);
    };
    // Without a worker (some browsers on file://) the same work is done here, and the page waits for it.
    const here = () => { try { finish(fitForSite(inputs, buildSiteModel(normalizeInputs(inputs)))); } catch (e) { finish(null); } };
    const timer = setTimeout(() => {
      try {
        worker = createWorker();
        worker.onmessage = (e) => { if (e.data && e.data.type === 'fit') finish(e.data.fit); };
        worker.onerror = (e) => { if (e && e.preventDefault) e.preventDefault(); here(); };
        const { siteImage, ...lean } = inputs; // the picture is not read, and can be large
        void siteImage;
        worker.postMessage({ type: 'fit', inputs: lean });
      } catch (e) { here(); }
    }, 400);
    return () => { live = false; clearTimeout(timer); if (worker) worker.terminate(); };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const known = !!key && done.current.has(key);
  return { fit: known ? done.current.get(key) : null, pending: !!key && !known };
}
