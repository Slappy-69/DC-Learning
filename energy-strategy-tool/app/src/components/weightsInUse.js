// The weights the score uses, as the Requirements page shows them: with a value of delay entered, the delay is money in the
// cost and its weight is shared between the other three in proportion (engine/scoring.js scoreOptions; test 247 holds the
// two together).
import { effectiveWeights, delayValueOf } from '../engine/scoring.js';
import { realismOn } from '../engine/defaults.js';

export function weightsInUse(inputs) {
  const { w } = effectiveWeights(inputs.weights);
  if (!realismOn(inputs) || delayValueOf(inputs) === null) return w;
  const rest = 1 - w.ttp;
  return rest > 1e-9 ? { cost: w.cost / rest, carbon: w.carbon / rest, ttp: 0, deliverability: w.deliverability / rest } : { cost: 1, carbon: 0, ttp: 0, deliverability: 0 };
}
