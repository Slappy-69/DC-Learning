// Why an option ranks where it does (work package 45, item 2): the words on the Overview's top three cards. Kept out of
// Overview.jsx so the Node suite can check them (tests/look-tests.mjs). Presentation only: it reads the scores.
import { effectiveWeights } from '../engine/scoring.js';
import { topCards } from '../engine/cards.js';
import { isRealismRun } from '../engine/labels.js';
import { sig, perMWh, money } from '../format.js';

// The axis names in words, and the difference between two options on an axis, in its own units.
function axisWords(run) {
  const realism = isRealismRun(run);
  return { cost: 'cost', carbon: 'carbon', ttp: realism ? 'delay against the plan' : 'time to power', deliverability: realism ? 'buildability' : 'deliverability' };
}
function axisDiff(k, a, b, run) {
  const S = (run.inputs && run.inputs.settings) || {};
  const ma = a.metrics || {}, mb = b.metrics || {};
  const d = (ma[k] ?? NaN) - (mb[k] ?? NaN);
  if (!Number.isFinite(d)) return '';
  const more = d > 0;
  if (k === 'cost') return S.costMetric === 'npv' ? `${money(Math.abs(d), 2)} ${more ? 'more' : 'less'} in present value` : `${perMWh(Math.abs(d), 2)} ${more ? 'more' : 'less'}`;
  if (k === 'carbon') return S.carbonMetric === 'cfe' ? `${sig(Math.abs(d) * 100, 2)} points ${more ? 'less' : 'more'} carbon-free energy` : `${sig(Math.abs(d), 2)} g/kWh ${more ? 'more' : 'less'}`;
  if (k === 'ttp') return `${sig(Math.abs(d), 2)} months ${more ? 'more' : 'less'}`;
  return `${sig(Math.abs(d), 2)} points ${more ? 'more' : 'fewer'}`;
}

// Why an option ranks where it does, in one or two sentences: against the next card for the first, against the first
// for the others; the axis that weighs most in the difference (weight × axis score), and where it does better.
export function rankWhy(o, idx, cards, run) {
  if (o.rankNote) return `Ranks #${o.rank}, below the leading options, because it ${o.rankNote}.`;
  // The run's own weights: with a value of delay entered, the delay's weight is shared between the other three (scoring.js).
  const w = (run.scoring && run.scoring.weights) || effectiveWeights(run.inputs.weights).w;
  const AX = axisWords(run);
  const keys = Object.keys(AX);
  const gap = (a, b) => keys.map((k) => [k, (w[k] || 0) * ((a.axisScores || {})[k] - (b.axisScores || {})[k])]).filter(([, x]) => Number.isFinite(x)).sort((p, q) => q[1] - p[1]);
  if (idx === 0) {
    const next = cards[1] && cards[1].o;
    if (!next) return `Ranks #${o.rank}, with a score of ${o.score.toFixed(1)} out of 100 under your weights.`;
    const d = o.score - next.score;
    const g = gap(o, next);
    const main = g[0] && g[0][1] > 0.05 ? g[0][0] : null;
    return `Ranks #${o.rank}, with the highest score, ${o.score.toFixed(1)} out of 100 under your weights${d > 0.05 ? `: ${d.toFixed(1)} points ahead of the next card${main ? `, mostly on ${AX[main]} (${axisDiff(main, o, next, run)})` : ''}` : ', level with the next card'}.`;
  }
  const lead = cards[0].o;
  const d = lead.score - o.score;
  const g = gap(lead, o);
  const main = g[0] && g[0][1] > 0.05 ? g[0][0] : null;
  const better = g.length && g[g.length - 1][1] < -0.05 ? g[g.length - 1][0] : null;
  if (d <= 0.05) return `Ranks #${o.rank}, level with the first card on score (${o.score.toFixed(1)}): the order between them is set by the rank rules, not the weights.`;
  return `Ranks #${o.rank}: ${d.toFixed(1)} points behind the first card${main ? `, mostly on ${AX[main]} (${axisDiff(main, o, lead, run)})` : ''}${better ? `; it does better on ${AX[better]} (${axisDiff(better, o, lead, run)})` : ''}.`;
}


// The top three (Claude's reading, OPEN-QUESTIONS 332): the strategy cards of engine/cards.js (five strategies, each the
// best-ranked option of its strategy), leading strategies first in rank order, then any step-down card; the first three.
// Work package 50 (study finding B-05): the cheapest workable strategy always has a card among the five, and here too: it
// takes the third place when it is not one of the first two, so a strategy that is much cheaper is on the first screen.
export function topThree(run, { showPartial = false } = {}) {
  const all = topCards(run.options, 5, run.sortedFigures || new Map(), { showPartial }).cards;
  const lead = all.filter((c) => !c.step).sort((a, b) => a.o.rank - b.o.rank);
  const rest = all.filter((c) => c.step);
  const three = [...lead, ...rest].slice(0, 3);
  const cheap = all.find((c) => c.cheapest);
  if (cheap && !three.includes(cheap)) three[Math.min(2, three.length)] = cheap;
  return three;
}
