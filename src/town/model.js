import { SETTINGS as S } from './rules.js';
const FUELS = ['coal', 'oil', 'gas'];
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const all = (v) => ({ coal: v, oil: v, gas: v });

export const PRESETS = [
  { id: 'tonight', name: 'Switch off tonight', choices: { cut: all(100), years: 0, pace: 'fast' } },
  { id: 'rushed', name: 'Rushed', choices: { cut: all(90), years: 10, pace: 'fast' } },
  { id: 'steady', name: 'Steady transition', choices: { cut: all(90), years: 60, pace: 'steady' } },
  { id: 'nothing', name: 'Change nothing', choices: { cut: all(0), years: 60, pace: 'slow' } },
];

/** How much of one need is met, in percent, given the fuel still allowed and the replacements built so far. */
function met(mix, left, built) {
  const missing = FUELS.reduce((sum, f) => sum + mix[f] * (1 - left[f]), 0);
  return clamp(100 - Math.max(0, missing - built), 0, 100);
}

/** choices: { cut: {coal, oil, gas} in percent, years: 0 | 10 | 30 | 60, pace: slow | steady | fast }. No drawing, no randomness. */
export function runTown({ cut, years, pace }) {
  const out = [];
  let co2 = 0; // billion tonnes, if the whole world made the same choice
  for (let t = 0; t <= S.length; t++) {
    const done = years === 0 ? 1 : Math.min(1, t / years);
    const left = Object.fromEntries(FUELS.map((f) => [f, 1 - (cut[f] / 100) * done]));
    const need = (n) => met(S.mix[n], left, S.pace[pace][n] * t);
    // clean: percent of each need met without fossil fuels
    const clean = Object.fromEntries(['power', 'heat', 'move'].map((n) => [n, S.mix[n].other + Math.min(S.pace[pace][n] * t, FUELS.reduce((sum, f) => sum + S.mix[n][f] * (1 - left[f]), 0))]));
    const power = need('power'); const heat = need('heat'); const move = need('move');
    // Food comes first: the last gas or coal goes to fertilizer, and the last fuel goes to food lorries.
    const feedstock = clamp(Math.max(left.gas, left.coal) / S.foodFirst.fertilizer, 0, 1);
    const fertilizer = clamp(feedstock + (S.pace[pace].heat * t) / 100, 0, 1);
    const food = Math.min(100 - S.fertilizerFeeds * (1 - fertilizer), clamp((move / S.foodFirst.transport) * 100, 0, 100));
    const pollution = FUELS.reduce((sum, f) => sum + S.pollution[f] * left[f], 0);
    const short = { power: 100 - power, heat: 100 - heat, move: 100 - move, food: 100 - food };
    const health = 100 + S.cleanAirGain * (1 - pollution / 100) - Object.entries(S.healthWeights).reduce((sum, [k, w]) => sum + w * short[k], 0);
    const replaced = FUELS.reduce((sum, f) => sum + S.energy[f] * (1 - left[f]), 0) / 100;
    const warming = S.warmingNow + (co2 / 1000) * S.warmingPer1000Gt;
    const extra = warming - S.warmingNow;
    out.push({ year: t, left, clean, power, heat, move, food, pollution, health, warming,
      transitionCost: S.fullSwitchCost * replaced * S.hurry[pace],
      climateCost: { low: S.damage.low * ((warming / 4) ** 2 - (S.warmingNow / 4) ** 2), high: S.damage.highPerDegree * extra } });
    co2 += FUELS.reduce((sum, f) => sum + S.co2[f] * left[f], S.co2.other);
  }
  const worst = Object.fromEntries(['power', 'heat', 'move', 'food', 'health'].map((k) => [k, Math.min(...out.map((y) => y[k]))]));
  return { years: out, worst, end: out[out.length - 1] };
}

const mixed = (a, b, f) => (typeof a === 'number' ? a + (b - a) * f : Object.fromEntries(Object.keys(a).map((k) => [k, mixed(a[k], b[k], f)])));
/** The town at any moment, between two whole years. */
export function yearAt(run, t) { const last = run.years.length - 1; const v = clamp(t, 0, last); const i = Math.min(last - 1, Math.floor(v)); return mixed(run.years[i], run.years[i + 1], v - i); }
