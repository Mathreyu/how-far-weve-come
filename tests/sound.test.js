// @vitest-environment jsdom
import { test, expect, vi, beforeEach } from 'vitest';
import { hear, moodFor, MOODS } from '../src/sound/soundscape.js';
import { createSound } from '../src/sound/index.js';
import { PLACES } from '../src/scenes/places.js';
import { play, still, switchingOff } from '../src/town/model.js';
import { PLANS, SOURCES } from '../src/town/rules.js';

const levels = (id, view) => hear(id, view).levels;
const grown = (id) => play(PLANS.find((p) => p.id === id)).at(-1);

test('every place has sounds and music, all within range', () => {
  for (const { id } of PLACES) { expect(MOODS[id], id).toBeTruthy(); for (let x = 0; x <= 84; x += 2) for (const v of Object.values(levels(id, { x, along: Math.min(1, x / 80), rain: 0.5, town: still(grown('growth')) }))) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); } }
});
test('things sound louder up close', () => {
  expect(levels('1800', { x: 19.7 }).stream).toBeGreaterThan(levels('1800', { x: 12 }).stream); expect(levels('1800', { x: 42.6 }).fire).toBe(1); expect(levels('1800', { x: 5 }).fire).toBe(0);
  expect(levels('1900', { x: 10, movers: { train: 10 } }).train).toBe(1); expect(levels('1900', { x: 10, movers: { train: 70 } }).train).toBe(0);
});
test('chapter 3 goes quiet where fuel is taken away', () => { const x = 17 + 10.7 + 3.1; expect(levels('made-of', { x }).furnace).toBe(1); expect(levels('made-of', { x, part: () => 0 }).furnace).toBe(0); });
test('the town is heard as it is built', () => {
  const start = levels('your-town', { town: still(play({ turns: [], source: null })[0]) }); expect(start.fire).toBeGreaterThan(0); for (const k of ['cars', 'works', 'hum', 'tractor', 'furnace']) expect(start[k], k).toBe(0);
  const g = grown('growth'); const now = levels('your-town', { town: still(g) }); expect(now.hum).toBeGreaterThan(0); expect(now.cars).toBeGreaterThan(0);
  const off = levels('your-town', { town: switchingOff(g, 1) }); for (const k of ['cars', 'works', 'hum', 'furnace']) expect(off[k], k).toBe(0); expect(off.birds).toBe(now.birds);
  expect(moodFor('your-town', still(g)).busy).toBeGreaterThan(moodFor('your-town', still(play({ turns: [], source: null })[0])).busy);
  for (const s of SOURCES) for (const v of Object.values(levels('your-town', { town: { ...still(g), source: s.id } }))) expect(Number.isFinite(v)).toBe(true);
});

test('the beat arrives after 1800, and in chapter 4 as the town grows', () => {
  expect(MOODS[1800].beat).toBe(0); for (const id of ['1900', '1970', 'today', 'good-news', 'made-of']) expect(MOODS[id].beat, id).toBeGreaterThan(0);
  expect(moodFor('your-town', still(play({ turns: [], source: null })[0])).beat).toBe(0); expect(moodFor('your-town', still(grown('growth'))).beat).toBeGreaterThan(0.8);
});
test('every bell note fits the chords around it', () => { for (const [id, m] of Object.entries(MOODS)) { const notes = new Set(m.chords.flat().map((n) => n % 12)); for (const n of m.scale) expect(notes.has(n % 12), `${id} ${n}`).toBe(true); } });

// a stand-in for the browser's audio: any node, any method
const node = () => new Proxy(function () {}, { get: (t, k) => (k in t ? t[k] : (t[k] = k === 'value' ? 0 : node())), set: (t, k, v) => { t[k] = v; return true; }, apply: () => undefined });
let made; class Fake { constructor() { made.push(this); this.currentTime = 0; this.sampleRate = 100; this.destination = node(); this.resume = vi.fn(); this.suspend = vi.fn(); for (const k of ['Gain', 'DynamicsCompressor', 'Convolver', 'Oscillator', 'BiquadFilter', 'BufferSource', 'StereoPanner', 'Delay']) this[`create${k}`] = node; } createBuffer(c, n) { return { getChannelData: () => new Float32Array(n) }; } }
beforeEach(() => { made = []; const kept = new Map(); vi.stubGlobal('localStorage', { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) }); vi.useFakeTimers(); });
const setup = (listen) => { const button = document.createElement('button'); document.body.replaceChildren(button); return [button, createSound({ button, Context: Fake, listen })]; };
const heard = () => ({ ...hear('1800', { x: 40, rain: 1 }), mood: MOODS[1800] });

test('nothing plays before the first press, nor on the title card', () => {
  let open = true; const [button, s] = setup(() => (open ? null : heard())); s.tick(200); document.body.click(); expect(made).toHaveLength(0); expect(button.getAttribute('aria-pressed')).toBe('false');
  open = false; document.body.click(); expect(s.playing).toBe(true); expect(button.getAttribute('aria-pressed')).toBe('true'); s.tick(200); vi.useRealTimers();
});
test('the button turns it off, and that is remembered', () => {
  const [button, s] = setup(heard); button.click(); expect(s.playing).toBe(true); button.click(); expect(s.playing).toBe(false); vi.advanceTimersByTime(1000); expect(made[0].suspend).toHaveBeenCalled();
  document.body.click(); expect(s.playing).toBe(false); expect(localStorage.getItem('sound')).toBe('off'); const [, again] = setup(heard); document.body.click(); expect(again.playing).toBe(false); vi.useRealTimers();
});
test('without audio support the button is hidden', () => { const button = document.createElement('button'); createSound({ button, listen: heard, Context: null }).tick(100); expect(button.hidden).toBe(true); });
test('people chat only in company', () => {
  const at = (...xs) => xs.map((x) => ({ x, child: false })); expect(levels('today', { x: 10, people: at(10) }).chatter).toBe(0); expect(levels('today', { x: 10, people: at(10, 40) }).chatter).toBe(0);
  const two = levels('today', { x: 10, people: at(9.5, 11) }).chatter; expect(two).toBeGreaterThan(0.5); expect(levels('today', { x: 14, people: at(9.5, 11) }).chatter).toBeLessThan(two);
  expect(hear('today', { x: 10, people: [{ x: 10, child: true }, { x: 11, child: false }] }).kids).toBe(0.5);
});
test('the scenes say where people are, without the visitor or the animals', () => {
  const place = PLACES[0].create(); const { people } = place.movers; expect(people.length).toBeGreaterThan(8); expect(people.every((p) => ['adult', 'child'].includes(p.userData.folk))).toBe(true); place.update({ x: 20, facing: 1 }, 16, { camX: 20, half: 10 }); expect(people.some((p) => p.position.x === 20)).toBe(false);
  for (const x of [1.3, 21.5, 44.4]) expect(levels('1800', { x }).sheep).toBe(1); place.dispose();
});
