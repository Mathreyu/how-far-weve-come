// @vitest-environment jsdom
import { test, expect } from 'vitest';
import { mistArt } from '../src/art/surfaces.js';
import facts from '../src/data/facts.json';
import { createVillage, hill } from '../src/scenes/village1800.js';
import { createOverlay } from '../src/ui/overlay.js';

test('every 1800 stop shows a real chapter 1 fact inside the bounds', () => {
  const v = createVillage();
  expect(v.stops.length).toBeGreaterThan(0);
  for (const s of v.stops) {
    expect(facts.find((f) => f.id === s.factId)?.chapter).toBe(1);
    expect(s.x).toBeGreaterThanOrEqual(v.bounds.min);
    expect(s.x).toBeLessThanOrEqual(v.bounds.max);
  }
});
test('hills never poke through the detailed ground', () => {
  for (let x = -10; x < 58; x += 2) for (let z = -12; z < 8; z += 2) expect(hill(x, z)).toBeLessThan(-1);
});
test('claim, catch and sources appear together', () => {
  const root = document.createElement('div');
  createOverlay(root).showFact(facts[0]);
  expect(root.textContent).toContain(facts[0].claim);
  expect(root.textContent).toContain(facts[0].catch);
  expect(root.querySelector(`a[href="${facts[0].sources[0].url}"]`)).not.toBeNull();
});
test('a first frame that arrives early does not crash the scene', () => {
  const v = createVillage();
  expect(() => v.update({ x: 3, facing: 1 }, -8, { camX: 3, half: 10, still: false })).not.toThrow();
});
test('mist fades smoothly, with no holes from overflowing values', () => {
  const m = mistArt(); const at = (x, y) => m.data[(y * m.w + x) * 4 + 3];
  for (let y = 0; y < m.h; y++) for (let x = 1; x < m.w; x++) expect(Math.abs(at(x, y) - at(x - 1, y))).toBeLessThan(90);
});
