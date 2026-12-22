import React from 'react';

// The colour class and the mark of a resilience status ("Meets", "Meets with flags", "Does not meet").
export const resCls = (s) => (s === 'Meets' ? 'ok' : s === 'Meets with flags' ? 'warn' : 'bad');
export const resMk = (s) => (s === 'Meets' ? '✓' : s === 'Meets with flags' ? '▲' : '✕');

// A site-fit status as a badge.
export function SiteFitBadge({ s }) {
  if (!s) return <span className="badge badge-arch"><span aria-hidden="true">i</span> not assessed</span>;
  const cls = s === 'Fits' ? 'ok' : s === 'Fits with flags' ? 'warn' : s === 'Not laid out' ? 'arch' : 'bad';
  const icon = s === 'Fits' ? '✓' : s === 'Fits with flags' ? '▲' : s === 'Not laid out' ? '–' : '✕';
  return <span className={`badge badge-${cls}`}><span aria-hidden="true">{icon}</span> {s}</span>;
}
