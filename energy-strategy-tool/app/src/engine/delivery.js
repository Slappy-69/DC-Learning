// Which options power the whole campus, and which a list leaves out (work package 50, decisions 1 and 2; owner,
// 2026-12-23: "The top options need to be options that deliver all the power. ... And then if there's a tick box or
// something for the rest, that's fine."). The ranking puts an option that leaves a building without power below every option
// that powers them all (scoring.js rankKeys, o.deliversAll); the views, the cards, the trade-off chart and the PDF leave
// it out until the box is ticked. A view setting: no score, rank or run changes with it. Pure: no UI, no browser APIs.

// How many options power the whole campus, and what a list does with the rest (work package 50, decision 2; owner,
// 2026-12-23: "The top options need to be options that deliver all the power").
export function deliveryOf(options) {
  let partial = 0;
  for (const o of options) if (o.deliversAll === false) partial++;
  const noneFull = partial > 0 && partial === options.length;
  return { full: options.length - partial, partial, noneFull, text: noneFull ? NONE_FULL_TEXT : null };
}
const NONE_FULL_TEXT = 'No option powers the whole campus, so every option is shown: read how many buildings each one powers.';
// The options a view starts from: those that power the whole campus, unless the engineer asks for the rest or there are no
// others. Pinned and hand-made options always stay.
export function campusOptions(options, showPartial = false) {
  if (showPartial || deliveryOf(options).noneFull) return options;
  return options.some((o) => o.deliversAll === false) ? options.filter((o) => o.deliversAll !== false || o.pinned || o.custom) : options;
}
