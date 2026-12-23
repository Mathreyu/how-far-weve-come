// @vitest-environment jsdom
import { test, expect, vi } from 'vitest';
import facts from '../src/data/facts.json';
import { GUESSES, tally, verdict } from '../src/data/guesses.js';
import { FAIR, MADE, PLACES } from '../src/scenes/places.js';
import { answerCard, questionCard, summaryCard } from '../src/ui/guessCard.js';
import { REMOVALS } from '../src/data/removals.js';
import { swapSummary } from '../src/ui/swapCard.js';
import { createTally } from '../src/ui/tally.js';
import { renderFallback } from '../src/ui/fallback.js';
import { createInput } from '../src/engine/input.js';

const fact = (id) => facts.find((f) => f.id === id); const g = (id) => GUESSES.find((q) => q.factId === id);
test('every chapter 2 exhibit has a question', () => {
  expect(GUESSES.map((q) => q.factId).sort()).toEqual(facts.filter((f) => f.chapter === 2 && f.role === 'exhibit').map((f) => f.id).sort());
});
test('answers agree with the facts', () => {
  const nums = (id) => (fact(id).value.match(/\d+(\.\d+)?/g) ?? []).map(Number);
  const [y0, y1] = nums('crop-yields'); expect(g('crop-yields').answer).toBeCloseTo(y1 / y0, 1);
  expect(g('disaster-deaths').answer).toBe(Math.round(100 / nums('disaster-deaths')[0]));
  expect(fact('clean-costs').value).toContain(`-${100 - g('clean-costs').answer}%`);
  expect(fact('decoupling').value).toContain(`emissions ${g('decoupling').answer}%`); expect(g('decoupling').question).toContain(`${nums('decoupling')[0]}%`);
  expect(nums('worst-case')[0]).toBe(g('worst-case').answer);
  expect(nums('richer-future')[0] * 100).toBeCloseTo(g('richer-future').answer); expect(nums('sea-level')[1]).toBe(g('sea-level').answer); expect(nums('sea-level')[0]).toBe(g('sea-level').start);
});
test('no slider gives the answer away or blocks a gloomy or a hopeful guess', () => {
  for (const q of GUESSES) { expect(verdict(q, q.start)).not.toBe('close'); expect([verdict(q, q.min), verdict(q, q.max)].sort()).toEqual(['better', 'worse']); expect(q.question).not.toContain(q.show(q.answer)); }
});
test('verdicts work in both directions', () => {
  expect(verdict(g('crop-yields'), 1)).toBe('better'); expect(verdict(g('crop-yields'), 5)).toBe('worse');
  expect(verdict(g('disaster-deaths'), 60)).toBe('better'); expect(verdict(g('disaster-deaths'), 2)).toBe('worse'); expect(verdict(g('disaster-deaths'), 20)).toBe('close');
  expect(tally(new Map([['crop-yields', 1], ['clean-costs', null]]))).toEqual({ close: 0, better: 1, worse: 0, skipped: 1, left: 5 });
});
test('guessing hides the answer, then shows the guess, the data, the catch and the sources', () => {
  const q = g('disaster-deaths'); const done = vi.fn(); const card = questionCard(q, done); document.body.replaceChildren(card);
  expect(card.textContent).not.toContain('15 people'); expect(card.textContent).not.toContain('6.5');
  const slider = card.querySelector('input'); slider.value = 60; slider.dispatchEvent(new Event('input')); expect(slider.getAttribute('aria-valuetext')).toBe('60 people');
  card.requestSubmit(); expect(done).toHaveBeenCalledWith(60); card.querySelector('button.plain').click(); expect(done).toHaveBeenCalledWith(null);
  const a = answerCard(q, 60, fact('disaster-deaths')); for (const t of ['60 people', '15 people', 'Better news', fact('disaster-deaths').catch]) expect(a.textContent).toContain(t); expect(a.querySelectorAll('a').length).toBeGreaterThan(0);
  expect(answerCard(q, null, fact('disaster-deaths')).textContent).not.toContain('You');
});
test('the summary reports honestly', () => {
  expect(summaryCard(new Map()).textContent).toContain('You have not guessed yet');
  expect(summaryCard(new Map(GUESSES.map((q) => [q.factId, q.better > 0 ? q.max : q.min]))).textContent).toContain('more hopeful than the data');
  expect(summaryCard(new Map(GUESSES.map((q) => [q.factId, q.start]))).textContent).toContain('On these questions, the news is better than you guessed');
});
test('the warming baseline stays on screen', () => { const root = document.createElement('div'); createTally(root, fact('warming-now').claim).set(new Map([['decoupling', 0]])); expect(root.textContent).toContain('1.4°C'); expect(root.textContent).toContain('1 of 7'); });
test('the fair: stops, first frame, reveals and disposal', () => {
  const v = FAIR.create(); expect(v.stops.filter((s) => s.factId).map((s) => s.factId)).toEqual(FAIR.factIds); expect([...v.exhibits.keys()].sort()).toEqual(GUESSES.map((q) => q.factId).sort());
  const view = { camX: 2, half: 10, still: false }; expect(() => v.update({ x: v.start, facing: 1 }, -8, view)).not.toThrow();
  v.reveal('crop-yields'); for (let i = 0; i < 30; i++) v.update({ x: 15, facing: 1 }, 100, view); expect(v.exhibits.get('crop-yields').at).toBe(1); expect(v.exhibits.get('worst-case').at).toBe(0);
  v.reveal('worst-case', true); expect(v.exhibits.get('worst-case').at).toBe(1); v.dispose();
});
test('arrow keys on a slider do not move the walker', () => {
  const canvas = document.createElement('canvas'); const slider = Object.assign(document.createElement('input'), { type: 'range' }); document.body.replaceChildren(canvas, slider); const input = createInput(canvas);
  slider.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); expect(input.direction()).toBe(0);
  canvas.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); expect(input.direction()).toBe(1); input.dispose();
});
test('text version includes chapter 2 with its questions and catches', () => {
  const root = document.createElement('div'); renderFallback(root, facts, { fair: FAIR }); for (const id of FAIR.factIds) expect(root.textContent).toContain(fact(id).catch); for (const q of GUESSES) expect(root.textContent).toContain(q.question);
});
test('no visitor text uses alarm wording', async () => {
  const { readFileSync } = await import('node:fs'); const root = document.createElement('div'); renderFallback(root, facts, { eras: PLACES.filter((p) => p.chapter === 1), fair: FAIR, made: MADE });
  const text = [root.textContent, readFileSync('index.html', 'utf8'), summaryCard(new Map(GUESSES.map((q) => [q.factId, q.start]))).textContent, JSON.stringify(facts.map((f) => [f.claim, f.value, f.catch])), GUESSES.map((q) => q.name + q.question).join(' '), PLACES.map((p) => p.hint).join(' '), JSON.stringify(REMOVALS), swapSummary(() => {}).textContent].join(' ');
  expect(text.match(/\b(fear\w*|terrif\w*|catastroph\w*|crisis|crises|emergency|apocalyp\w*|doom\w*|devastat\w*|alarm\w*|deadly|worst|collapse\w*|existential|threat\w*|destroy\w*)\b/gi)).toBeNull();
});
