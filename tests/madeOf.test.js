// @vitest-environment jsdom
import { test, expect, vi } from 'vitest';
import facts from '../src/data/facts.json';
import { levelOf, READY, REMOVALS } from '../src/data/removals.js';
import { CHAPTERS, MADE, PLACES } from '../src/scenes/places.js';
import { swapCard, swapSummary } from '../src/ui/swapCard.js';
import { renderFallback } from '../src/ui/fallback.js';

const fact = (id) => facts.find((f) => f.id === id);
test('every chapter 3 fact has a stop, and none rests on a search excerpt', () => {
  const list = facts.filter((f) => f.chapter === 3); expect([...MADE.factIds].sort()).toEqual(list.map((f) => f.id).sort()); for (const f of list) expect(f.checkedBy, f.id).not.toBe('excerpt');
  expect(PLACES[CHAPTERS[2].at]).toBe(MADE); expect(PLACES.at(-1)).toBe(MADE);
});
test('every part names its use, its readiness and a source', () => {
  for (const r of REMOVALS) for (const p of r.parts) { expect(READY[p.ready], p.id).toBeTruthy(); expect(p.use && p.swap && p.source.name, p.id).toBeTruthy(); expect(p.source.url).toMatch(/^https:/); }
  expect(new Set(REMOVALS.flatMap((r) => r.parts.map((p) => p.ready))).size).toBe(3);
});
test('figures repeated in the parts agree with the facts', () => {
  const recycled = REMOVALS.find((r) => r.factId === 'steel-coal').parts[1]; expect(fact('steel-coal').value).toContain('29%'); expect(recycled.swap).toContain('29%');
  expect(REMOVALS[0].without).toContain('about half'); expect(fact('fertilizer').claim).toContain('about half');
});
test('levels: all there today, and a replacement is never worse than nothing', () => {
  for (const r of REMOVALS) for (const p of r.parts) { expect(levelOf(p, 'today')).toBe(1); expect(levelOf(p, 'without')).toBeLessThan(1); expect(levelOf(p, 'swap')).toBeGreaterThanOrEqual(levelOf(p, 'without')); }
  expect(levelOf({ ready: 'hard' }, 'swap')).toBe(0); expect(levelOf({ ready: 'available' }, 'swap')).toBe(1);
});
test('the card switches modes, opens parts and keeps the catch', () => {
  const r = REMOVALS[5]; const onMode = vi.fn(); const onPart = vi.fn(); const card = swapCard(r, fact('hospital'), { onMode, onPart }); const [today, without, swap] = card.querySelectorAll('.modes button');
  expect(today.getAttribute('aria-pressed')).toBe('true'); expect(card.textContent).toContain(fact('hospital').catch); expect(card.textContent).toContain(r.today);
  without.click(); expect(onMode).toHaveBeenLastCalledWith('without'); expect(card.querySelector('.story').textContent).toBe(r.without); expect(card.querySelector('.parts').textContent).toContain('Stops');
  swap.click(); expect(card.querySelectorAll('.parts .badge').length).toBe(3);
  const b = card.querySelector('.parts button'); b.click(); expect(onPart).toHaveBeenLastCalledWith('ambulance'); expect(b.getAttribute('aria-expanded')).toBe('true'); b.click(); expect(onPart).toHaveBeenLastCalledWith(null);
  card.openPart('supplies'); expect(card.querySelectorAll('.more')[2].hidden).toBe(false);
});
test('the scene takes parts away and puts them back', () => {
  const v = MADE.create(); expect(v.stops.filter((s) => s.factId).map((s) => s.factId)).toEqual(MADE.factIds); expect([...v.parts.keys()].sort()).toEqual(REMOVALS.flatMap((r) => r.parts.map((p) => `${r.factId}/${p.id}`)).sort());
  const view = { camX: 2, half: 10, still: false }; const run = () => { for (let i = 0; i < 30; i++) v.update({ x: 15, facing: 1 }, 100, view); }; const tractor = v.parts.get('ammonia-gas/tractor');
  run(); v.setMode('ammonia-gas', 'without'); run(); expect(tractor.solid.visible).toBe(false); expect(tractor.outline.visible).toBe(true); expect(v.parts.get('steel-coal/furnace').at).toBe(1);
  v.setMode('ammonia-gas', 'today'); run(); expect(tractor.solid.visible).toBe(true); expect(tractor.outline.visible).toBe(false); v.setMode('hospital', 'swap', true); expect(v.parts.get('hospital/supplies').at).toBe(0); v.dispose();
});
test('text version and summary cover every part', () => {
  const root = document.createElement('div'); renderFallback(root, facts, { made: MADE }); const end = swapSummary().textContent;
  for (const r of REMOVALS) { expect(root.textContent).toContain(fact(r.factId).catch); expect(root.textContent).toContain(r.without); for (const p of r.parts) { expect(root.textContent).toContain(p.swap); expect(end).toContain(p.name); } }
  expect(root.querySelector('#chapter-3')).toBeTruthy();
});
