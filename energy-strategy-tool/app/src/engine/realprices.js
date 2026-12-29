// Real day-ahead prices in place of the modelled hourly pattern (owner, 2026-12-28, OPEN-QUESTIONS 417): optional, off by
// default (grid.realPrices). Source: Ember's hourly record, bundled as summaries of the last complete year for each country
// (src/data/grid-prices.js): the average price of each hour of the day in each month, and the price-duration curve.
//
// A year of 8,760 prices is put together from the two. The hours are put in order by the real average of their month and
// hour, plus the modelled price's own swing around its average (its wind and weather), and the real price-duration curve is
// laid over that order. So the average, the peaks, the number of low and negative hours and the daily pattern are the real
// ones, while the windy and still days stay those of the weather the run uses. It is not the record hour by hour.
// Pure: no UI, no browser APIs.

import { GRID_PRICES, PRICE_META } from '../data/grid-prices.js';

const H = 8760, MONTH_H = [744, 672, 744, 720, 744, 720, 744, 744, 720, 744, 720, 744];
const cache = new WeakMap();

export const realPricesOf = (country) => GRID_PRICES[country] || null;
export const realPricesText = (country) => {
  const g = realPricesOf(country);
  return g ? `Real day-ahead prices of ${g.full} (average €${g.years[g.full].avg.toFixed(1)}/MWh; Ember, CC BY 4.0, accessed ${PRICE_META.accessed})` : null;
};

export function applyRealPrices(prof, country) {
  const g = realPricesOf(country);
  if (!g) return prof;
  const hit = cache.get(prof);
  if (hit) return hit;
  const month = new Uint8Array(H);
  let h = 0;
  MONTH_H.forEach((n, m) => { for (let k = 0; k < n; k++) month[h++] = m; });
  // The modelled price's average in each month and hour, so that only its swing around it is kept.
  const sum = Array.from({ length: 12 }, () => new Float64Array(24)), n = Array.from({ length: 12 }, () => new Float64Array(24));
  for (h = 0; h < H; h++) { sum[month[h]][h % 24] += prof.price[h]; n[month[h]][h % 24]++; }
  const key = new Float64Array(H);
  for (h = 0; h < H; h++) { const m = month[h], k = h % 24; key[h] = g.map[m][k] + prof.price[h] - sum[m][k] / n[m][k]; }
  const order = Array.from({ length: H }, (_, i) => i).sort((a, b) => key[b] - key[a] || a - b);
  const price = new Float64Array(H), D = g.duration, target = g.years[g.full].avg;
  // Straight lines between the curve's 101 points, but for the dearest 1 % of the hours: there a few spikes stand far above
  // the rest, so the line is bent until the year's average is the real one.
  const lay = (bend) => {
    let s = 0;
    order.forEach((i, r) => {
      const x = (r / (H - 1)) * 100, k = Math.min(99, Math.floor(x)), f = x - k;
      price[i] = k === 0 ? D[1] + (D[0] - D[1]) * (1 - f) ** bend : D[k] + f * (D[k + 1] - D[k]);
      s += price[i];
    });
    return s / H;
  };
  let lo = 0.2, hi = 60;
  for (let k = 0; k < 40; k++) { const mid = (lo + hi) / 2; if (lay(mid) > target) lo = mid; else hi = mid; }
  const left = target - lay((lo + hi) / 2);
  if (Math.abs(left) > 0.05) for (h = 0; h < H; h++) price[h] += left;
  const cheap = {}, dear = {};
  for (const c of [1, 2, 4, 12]) { cheap[c] = new Uint8Array(H); dear[c] = new Uint8Array(H); }
  for (let d = 0; d < H / 24; d++) {
    const idx = Array.from({ length: 24 }, (_, k) => d * 24 + k).sort((a, b) => price[a] - price[b] || a - b);
    for (const c of [1, 2, 4, 12]) for (let k = 0; k < c; k++) { cheap[c][idx[k]] = 1; dear[c][idx[23 - k]] = 1; }
  }
  const out = { ...prof, price, cheap, dear, stats: { ...prof.stats, priceMean: g.years[g.full].avg }, realPrices: { year: g.full, avg: g.years[g.full].avg, source: PRICE_META.url, accessed: PRICE_META.accessed } };
  cache.set(prof, out);
  return out;
}
