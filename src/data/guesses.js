const money = (v) => `$${v}`;
/**
 * One guess for each exhibit, in walking order. start: "no change". better: the direction that is good news.
 * near: how far off still counts as close. Answers come from the facts' values; tests/goodNews.test.js checks them.
 */
export const GUESSES = [
  { factId: 'crop-yields', name: 'Harvests', question: 'Say a field gave 1 cartload of grain in 1961. How many does the same field give today?',
    min: 0, max: 6, step: 0.1, start: 1, answer: 3.1, near: 0.4, better: 1, show: (v) => `${v.toFixed(1)} cartloads`, startsAt: '1961: 1 cartload' },
  { factId: 'disaster-deaths', name: 'Safety', question: 'Say 100 people lost their lives to climate hazards such as storms and floods in the 1980s. With just as many people in their path, how many did in 2007 to 2016?',
    min: 0, max: 200, step: 1, start: 100, answer: 15, near: 10, better: -1, show: (v) => `${v} people`, startsAt: '1980s: 100 people' },
  { factId: 'clean-costs', name: 'Batteries', question: 'Say a grid battery cost $100 in 2010. What did the same storage cost in 2024?',
    min: 0, max: 200, step: 1, start: 100, answer: 7, near: 6, better: -1, show: money, startsAt: '2010: $100' },
  { factId: 'decoupling', name: 'Emissions', question: 'The UK economy grew 93% from 1990 to 2024. What happened to its CO2 emissions, counting imported goods?',
    min: -100, max: 100, step: 1, start: 0, answer: -26, near: 8, better: -1, show: (v) => (v ? `${v > 0 ? '+' : '−'}${Math.abs(v)}%` : '0%'), startsAt: '0: no change' },
  { factId: 'worst-case', source: 'Estimate', name: 'Warming', question: 'Scientists’ old high scenarios had the world about 4.7°C warmer by 2100. What does the new high scenario say?',
    min: 2, max: 7, step: 0.1, start: 4.7, answer: 3.3, near: 0.3, better: -1, show: (v) => `${v.toFixed(1)}°C`, startsAt: 'Before: about 4.7°C' },
  { factId: 'richer-future', source: 'Estimate', name: 'Incomes', question: 'Say the average person earns $100 today. In a middle-of-the-road future, what do they earn in 2100, after climate damage?',
    min: 0, max: 1000, step: 10, start: 100, answer: 430, near: 60, better: 1, show: money, startsAt: 'Today: $100' },
];
export const guessFor = (factId) => GUESSES.find((g) => g.factId === factId);

/** 'close', 'better' (the data is better news than the guess) or 'worse'. */
export function verdict(g, guess) {
  const off = guess - g.answer;
  if (Math.abs(off) <= g.near + 1e-9) return 'close';
  return off * g.better < 0 ? 'better' : 'worse';
}
export const VERDICTS = { close: 'Good guess: you were close.', better: 'Better news than you guessed.', worse: 'You were more hopeful than the data.' };

/** guesses: Map of factId to a number, or null when skipped. */
export function tally(guesses) {
  const n = { close: 0, better: 0, worse: 0, skipped: 0, left: 0 };
  for (const g of GUESSES) { const v = guesses.get(g.factId); n[v === undefined ? 'left' : v === null ? 'skipped' : verdict(g, v)]++; }
  return n;
}
