// @vitest-environment jsdom
import { test, expect, vi, beforeAll } from 'vitest';
import facts from '../src/data/facts.json';
import { PRESETS, runTown, yearAt } from '../src/town/model.js';
import { RULES } from '../src/town/rules.js';
import { CHAPTERS, PLACES, TOWN } from '../src/scenes/places.js';
import { createTownPlay, METERS } from '../src/ui/townCard.js';
import { renderFallback } from '../src/ui/fallback.js';

beforeAll(() => { HTMLDialogElement.prototype.showModal ??= function () { this.open = true; }; HTMLDialogElement.prototype.close ??= function () { this.open = false; }; });
const setup = (o = {}) => { const meters = document.createElement('div'); const dialog = document.createElement('dialog'); const panel = document.createElement('section'); const onShow = vi.fn(); const play = createTownPlay({ meters, dialog, facts: TOWN.factIds.map((id) => facts.find((f) => f.id === id)), onShow, ...o }); panel.append(play.card); document.body.replaceChildren(panel, meters, dialog); const b = (t) => [...play.card.querySelectorAll('button')].find((x) => x.textContent === t); return { play, meters, dialog, onShow, b }; };

test('chapter 4 is last and shows every chapter 4 fact', () => { expect(PLACES[CHAPTERS[3].at]).toBe(TOWN); expect(PLACES.at(-1)).toBe(TOWN); expect([...TOWN.factIds].sort()).toEqual(facts.filter((f) => f.chapter === 4).map((f) => f.id).sort()); });
test('it opens on today, whatever plan is chosen', () => { const { meters, b } = setup(); expect(meters.textContent).toContain('Today'); expect(meters.textContent).toContain('1.4°C'); b('Switch off tonight').click(); expect(meters.querySelectorAll('.low').length).toBe(0); });
test('plans, sliders and buttons agree with each other', () => {
  const { play, b } = setup(); b('Rushed').click(); expect(play.state.choices).toEqual(PRESETS[1].choices); expect(play.card.querySelector('.plan-line').textContent).toContain('90% over 10 years');
  const s = play.card.querySelector('#cut-coal'); s.value = 40; s.dispatchEvent(new Event('input')); expect(play.state.choices.cut.coal).toBe(40); expect(b('Rushed').getAttribute('aria-pressed')).toBe('false'); expect(PRESETS[1].choices.cut.coal).toBe(90);
  b('Overnight').click(); b('Slow').click(); expect(play.state.choices).toMatchObject({ years: 0, pace: 'slow' }); expect(play.card.querySelector('.plan-line').textContent).toContain('coal by 40%, oil by 90% and gas by 90% overnight');
});
test('playing moves through the years, tells the story and ends', () => {
  const { play, meters, onShow, b } = setup(); b('Switch off tonight').click(); b('Play 60 years').click(); expect(play.card.textContent).toContain('all run short'); expect(meters.querySelectorAll('.low').length).toBeGreaterThan(3);
  for (let i = 0; i < 400 && play.state.playing; i++) play.tick(100); expect(play.state).toMatchObject({ at: 60, ended: true }); expect(play.card.textContent).toContain('Still short after 60 years: materials. Short for a time, then back to normal: power'); expect(play.card.querySelector('.needs').textContent).toContain('43%'); expect(onShow.mock.lastCall[0].year).toBe(60);
  const back = play.card.querySelector('#look-back'); back.value = 0; back.dispatchEvent(new Event('input')); expect(onShow.mock.lastCall[0].power).toBeLessThan(50); expect(meters.textContent).toContain('Year 0 of 60');
  b('Try another plan').click(); expect(meters.textContent).toContain('Today'); expect(play.state.choices).toEqual(PRESETS[0].choices);
});
test('reduced motion goes straight to the result', () => { const { play, b } = setup({ reduced: () => true }); b('Play 60 years').click(); expect(play.state).toMatchObject({ playing: false, ended: true }); });
test('the rules window lists every rule and source', () => { const { dialog, b } = setup(); b('How this works').click(); expect(dialog.open).toBe(true); for (const r of RULES) { expect(dialog.textContent).toContain(r.text); for (const s of r.sources) expect(dialog.querySelector(`a[href="${s.url}"]`)).toBeTruthy(); } });
test('text version has every plan, rule and fact', () => { const root = document.createElement('div'); renderFallback(root, facts, { town: TOWN }); for (const p of PRESETS) expect(root.textContent).toContain(p.name); for (const r of RULES) expect(root.textContent).toContain(r.text); for (const id of TOWN.factIds) expect(root.textContent).toContain(facts.find((f) => f.id === id).catch); expect(root.querySelector('#chapter-4')).toBeTruthy(); });
test('the scene draws every moment of every plan, then lets go of its memory', () => {
  const v = TOWN.create(); const view = { camX: 0, half: 10, still: false };
  for (const p of PRESETS) { const run = runTown(p.choices); for (const t of [0, 0.5, 13, 60]) { v.show(yearAt(run, t)); v.update({ x: 0, facing: 1 }, 100, view); v.scene.traverse((o) => { if (!Number.isFinite(o.scale.x * o.scale.y * o.position.y)) throw new Error(o.type); }); } } expect(() => v.dispose()).not.toThrow();
});
test('no chapter 4 text uses alarm wording', () => { const { play, dialog, meters, b } = setup(); let text = dialog.textContent + meters.textContent + play.card.textContent + METERS.map((m) => m.label); for (const p of PRESETS) { b(p.name).click(); b('Play 60 years').click(); text += play.card.textContent; b('Skip to the end').click(); text += play.card.textContent; b('Try another plan').click(); } expect(text.match(/\b(fear\w*|terrif\w*|catastroph\w*|crisis|crises|apocalyp\w*|doom\w*|devastat\w*|alarm\w*|deadly|worst|collapse\w*|existential|threat\w*|destroy\w*)\b/gi)).toBeNull(); });
