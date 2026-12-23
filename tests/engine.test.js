// @vitest-environment jsdom
import { test, expect, vi } from 'vitest';
import { skipFrame, step } from '../src/engine/walk.js';
import { createInput } from '../src/engine/input.js';
import { createRenderer, halfWidth } from '../src/engine/hdRenderer.js';

const b = { min: 0, max: 10 };
test('walks 3 units a second', () => expect(step({ x: 1, facing: 1 }, 1, 100, b).x).toBeCloseTo(1.3));
test('stays in bounds', () => {
  expect(step({ x: 9.95, facing: 1 }, 1, 100, b).x).toBe(10);
  expect(step({ x: 0.05, facing: 1 }, -1, 100, b).x).toBe(0);
});
test('standing still keeps facing', () => expect(step({ x: 1, facing: -1 }, 0, 100, b)).toEqual({ x: 1, facing: -1 }));
test('a long pause does not cause a leap', () => expect(step({ x: 1, facing: 1 }, 1, 60000, b).x).toBeCloseTo(1.3));

const key = (type, k, target = window) => target.dispatchEvent(new KeyboardEvent(type, { key: k, bubbles: true }));
function setup() {
  document.body.innerHTML = '<div id="s"></div><button id="r" data-dir="1">r</button><a id="a" href="#x">x</a>';
  const onJump = vi.fn();
  const input = createInput(document.getElementById('s'), { buttons: [document.getElementById('r')], onJump });
  return { input, onJump };
}
test('arrow keys set direction and cancel out', () => {
  const { input } = setup();
  key('keydown', 'ArrowRight'); expect(input.direction()).toBe(1);
  key('keydown', 'ArrowLeft'); expect(input.direction()).toBe(0);
  key('keyup', 'ArrowRight'); expect(input.direction()).toBe(-1);
  input.dispose();
});
test('losing the window or moving focus stops walking', () => {
  const { input } = setup();
  key('keydown', 'ArrowRight'); window.dispatchEvent(new Event('blur')); expect(input.direction()).toBe(0);
  key('keydown', 'ArrowRight'); document.getElementById('a').focus(); expect(input.direction()).toBe(0);
  input.dispose();
});
test('activating a button without a pointer jumps to the next stop', () => {
  const { input, onJump } = setup();
  document.getElementById('r').dispatchEvent(new MouseEvent('click', { detail: 0, bubbles: true }));
  expect(onJump).toHaveBeenCalledWith(1);
  input.dispose();
});
test('the walker always has room on both sides', () => { for (const a of [375 / 812, 1, 16 / 9]) expect(halfWidth(a)).toBeGreaterThan(3); });
test('no WebGL gives null', () => expect(createRenderer({ getContext: () => null })).toBeNull());
test('time never runs backwards', () => expect(step({ x: 5, facing: 1 }, 1, -50, b).x).toBe(5));
test('a quick tap on an arrow goes to the next stop; holding it walks', () => {
  const canvas = document.createElement('canvas'); const button = document.createElement('button'); button.dataset.dir = '1'; const jumps = [];
  const input = createInput(canvas, { buttons: [button], onJump: (d) => jumps.push(d) });
  const fire = (type, at, detail = 1) => { const e = new MouseEvent(type, { bubbles: true, detail }); Object.defineProperty(e, 'timeStamp', { value: at }); button.dispatchEvent(e); };
  fire('pointerdown', 1000); expect(input.direction()).toBe(1); fire('click', 1100); expect(jumps).toEqual([1]);
  fire('pointerdown', 2000); fire('click', 3500); expect(jumps).toEqual([1]);
  fire('click', 9000, 0); expect(jumps).toEqual([1, 1]); input.dispose();
});

test('fast screens draw about 60 times a second, and never fewer than 60', () => {
  /** Frames drawn in one second on a screen with this refresh rate. */
  const drawn = (hz) => { const tick = 1000 / hz; let since = 0; let n = 0; for (let i = 0; i < hz; i++) { since += tick; if (!skipFrame(since, tick)) { n++; since = 0; } } return n; };
  expect(drawn(60)).toBe(60); expect(drawn(120)).toBe(60); expect(drawn(240)).toBe(60);
  expect(drawn(144)).toBe(72); expect(drawn(90)).toBe(90); expect(drawn(75)).toBe(75);
  expect(skipFrame(8.2, 8.5)).toBe(true); expect(skipFrame(16.5, 8.2)).toBe(false); // uneven frame times on a 120 Hz screen
});
