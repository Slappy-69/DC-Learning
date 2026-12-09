// The phasing chart's month rules, shared by the Dispatch tab (PhasingChart.jsx) and the PDF report (report.js).

// The month with the least spare (supply − design load) among the months with load; negative spare is a gap.
export function tightestMonth(tl) {
  let best = null;
  for (let m = 0; m < tl.months; m++) {
    if (!(tl.design[m] > 1e-9)) continue;
    const s = tl.supply[m] - tl.design[m];
    if (!best || s < best.spare - 1e-9) best = { m, spare: s };
  }
  return best;
}

// The build period: from three months before the first building is planned (or first power, or the first change of
// supply or load) to a year after the last change. The whole study is the other view.
export function buildPeriod(tl, blocks, en = null, T = null) {
  const n = tl.months;
  const series = [tl.design, ...blocks.map((b) => b.values)];
  let first = n, last = 0;
  for (let m = 1; m < n; m++) {
    for (const s of series) if (Math.abs((s[m] || 0) - (s[m - 1] || 0)) > 1e-9) { if (m < first) first = m; if (m > last) last = m; }
  }
  for (let m = 0; m < n; m++) if (tl.design[m] > 1e-9) { first = Math.min(first, m); break; }
  if (en) {
    for (const p of en.planned || []) if (p != null) { first = Math.min(first, p); last = Math.max(last, p); }
    for (const s of en.starts || []) if (s != null) last = Math.max(last, s);
  }
  if (T && T.firstPowerM != null) first = Math.min(first, T.firstPowerM);
  if (first >= n) return [0, n];
  const lo = Math.max(0, first - 3);
  const hi = Math.min(n, Math.max(last + 13, lo + 24));
  return [lo, hi];
}
