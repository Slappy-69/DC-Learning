// Caches that hold a run's data, let go when a new run starts (known issue 78; Sonnet review N-2, 2026-12-18).
// Since 2026-12-15 the compute hook drops the last run as a new one starts (the owner: "let's just do forget the
// results after you start a new simulation"). These caches still held parts of it: the context and the rebuilt
// options in engine/detail.js, the Site tab's layouts and the results of the tornado, the breakevens and the Monte
// Carlo. Each module that keeps one registers a function that empties it; useCompute calls releaseRunCaches when a run
// starts and when a run request is cleared. The site models (SiteView.jsx siteFor) are kept: they are built from the
// site inputs, not from a run, and the next run of the same site uses them.
// Pure: no browser APIs, so the Node suite can test it (test 140).
import { releaseDetailCache } from './engine/detail.js';

const releasers = new Map();

// `name`: what the cache holds (for the test and the count); `fn`: empties it and returns how many entries it held.
export function onRunRelease(name, fn) { releasers.set(name, fn); }

// Empties every registered cache; returns { name: entries let go }.
export function releaseRunCaches() {
  const out = {};
  for (const [name, fn] of releasers) {
    try { out[name] = Number(fn()) || 0; } catch { out[name] = 0; }
  }
  return out;
}

export const runCacheNames = () => [...releasers.keys()];

onRunRelease('detail', releaseDetailCache);
