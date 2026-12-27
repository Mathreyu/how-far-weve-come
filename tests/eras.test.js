// @vitest-environment jsdom
import { test, expect, vi } from 'vitest';
import facts from '../src/data/facts.json';
import { ERAS } from '../src/scenes/eras.js';
import { crossing, nextTarget } from '../src/engine/journey.js';
import { createTimeline } from '../src/ui/timeline.js';
import { BETWEEN, INCOME, betweenFor } from '../src/data/between.js';
import { openBetween } from '../src/ui/betweenCard.js';
import { renderFallback } from '../src/ui/fallback.js';

const b = { min: 1, max: 30 };
test('every chapter 1 fact appears in exactly one era, or between two', () => {
  const SHARED = ['air-pollution']; // also shown in chapter 4, where the town model uses it
  expect([...ERAS, ...BETWEEN].flatMap((e) => e.factIds).filter((id) => !SHARED.includes(id)).sort()).toEqual(facts.filter((f) => f.chapter === 1).map((f) => f.id).sort());
});
for (const era of ERAS) test(`${era.title}: stops match the era, and an early first frame is safe`, () => {
  const v = era.create();
  expect(v.stops.map((s) => s.factId)).toEqual(era.factIds);
  for (const s of [v.start, ...v.stops.map((q) => q.x)]) { expect(s).toBeGreaterThanOrEqual(v.bounds.min); expect(s).toBeLessThanOrEqual(v.bounds.max); }
  for (const x of [v.bounds.min, v.start, v.bounds.max]) expect(() => v.update({ x, facing: 1 }, -8, { camX: x, half: 10, still: false })).not.toThrow();
  expect(() => v.dispose()).not.toThrow();
});
test('figures agree with the facts', () => {
  const [first, , , last] = ERAS.map((e) => e.figures); const value = (id) => facts.find((f) => f.id === id).value;
  expect(value('life-expectancy')).toBe(`${first.life.value} to ${last.life.value} years`);
  expect(value('extreme-poverty')).toBe(`${first.poverty.value}% to ${last.poverty.value}%`);
  expect(value('energy-growth')).toContain(String(last.energy.value));
});
test('the energy mix of every era adds up and matches the facts', () => {
  for (const e of ERAS) expect(Object.values(e.mix).reduce((a, b) => a + b, 0)).toBeCloseTo(100, 0);
  expect(ERAS[0].mix.fossil).toBe(1.7); expect(facts.find((f) => f.id === 'coal-1900').value).toMatch(/^1\.7% to 47%/);
  const root = document.createElement('div'); createTimeline(root, ERAS, () => {}).set(3);
  expect(root.textContent).toContain('Coal, oil, gas 81%'); expect(root.textContent).toContain('Wind, solar 3%');
});
test('walking off an edge changes era, but not past the first or last', () => {
  expect(crossing({ x: 30 }, 1, b, 0, 4)).toBe(1);
  expect(crossing({ x: 1 }, -1, b, 1, 4)).toBe(-1);
  expect(crossing({ x: 1 }, -1, b, 0, 4)).toBe(0);
  expect(crossing({ x: 30 }, 1, b, 3, 4)).toBe(0);
  expect(crossing({ x: 30 }, 0, b, 0, 4)).toBe(0);
});
test('the buttons lead to the next stop, then to the edge', () => {
  expect(nextTarget(2, 1, [{ x: 15 }], b)).toBe(15);
  expect(nextTarget(15, 1, [{ x: 15 }], b)).toBe(30);
  expect(nextTarget(15, -1, [{ x: 15 }], b)).toBe(1);
});
test('timeline shows the figures and marks the current era', () => {
  const root = document.createElement('div'); const pick = vi.fn(); const t = createTimeline(root, ERAS, pick);
  t.set(2); expect(root.querySelector('[aria-current]').textContent).toBe('1970'); expect(root.textContent).toContain('11×');
  t.set(0); expect(root.textContent).toContain('Extreme poverty (1820)');
  root.querySelectorAll('button')[3].click(); expect(pick).toHaveBeenCalledWith(3);
});
test('text version has every era, picture, fact and catch', () => {
  const root = document.createElement('div'); renderFallback(root, facts, { eras: ERAS.map((e) => ({ ...e, still: 'x.webp' })) });
  expect(root.querySelectorAll('img[alt]:not([alt=""])').length).toBe(ERAS.length);
  for (const f of facts.filter((x) => x.chapter === 1)) { expect(root.textContent).toContain(f.claim); expect(root.textContent).toContain(f.catch); }
});
const num = (text) => Number(text.replace(/[^\d.]/g, ''));
test('only a single step forward between eras has a page in between', () => {
  expect(BETWEEN).toHaveLength(ERAS.length - 1);
  expect(betweenFor(0, 1)).toBe(BETWEEN[0]); expect(betweenFor(2, 3)).toBe(BETWEEN[2]);
  for (const [from, to] of [[1, 0], [0, 2], [3, 4], [3, 0]]) expect(betweenFor(from, to)).toBeUndefined();
});
test('the figures in between agree with the eras, the chart and each other', () => {
  const near = (a, b, by) => expect(Math.abs(a - b), `${a} and ${b}`).toBeLessThanOrEqual(by);
  BETWEEN.forEach((s, i) => {
    const [income, life, , poverty] = s.rows; const ends = [ERAS[i].figures, ERAS[i + 1].figures];
    ['from', 'to'].forEach((k, n) => {
      expect(num(life[k][0])).toBe(ends[n].life.value); expect(num(poverty[k][0])).toBe(ends[n].poverty.value);
      expect(poverty[k][1]).toBe(ends[n].poverty.at); near(num(income[k][0]), INCOME.find(([y]) => y === s.span[n])[1], 5);
    });
    if (i) s.rows.forEach((r, n) => expect(r.from[0]).toBe(BETWEEN[i - 1].rows[n].to[0]));
  });
});
test('the page in between shows every fact with its catch, and closes on walking on', async () => {
  for (const [i, s] of BETWEEN.entries()) {
    const dialog = document.createElement('dialog'); dialog.showModal = vi.fn(); dialog.close = () => dialog.dispatchEvent(new Event('close'));
    const done = openBetween(dialog, s, ERAS[i + 1].title, facts); expect(dialog.showModal).toHaveBeenCalledOnce(); expect(dialog.querySelector('h2').textContent).toBe(s.title);
    for (const id of s.factIds) { const f = facts.find((x) => x.id === id); expect(dialog.textContent).toContain(f.claim); expect(dialog.textContent).toContain(f.catch); }
    expect(dialog.querySelector('.bars').getAttribute('aria-label')).toContain(`${s.span[0]}: $`);
    if (i) dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' })); else dialog.querySelector('button').click();
    await done;
  }
});
test('text version has the years in between, in order', () => {
  const root = document.createElement('div'); renderFallback(root, facts, { eras: ERAS });
  expect([...root.querySelectorAll('.era-text > h3')].map((h) => h.textContent)).toEqual(['1800', '1800 to 1900', '1900', '1900 to 1970', '1970', '1970 to today', 'Today']);
});
