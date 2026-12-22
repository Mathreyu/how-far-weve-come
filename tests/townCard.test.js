// @vitest-environment jsdom
import { test, expect, vi, beforeAll } from 'vitest';
import facts from '../src/data/facts.json';
import { moment, play as playTown, switchingOff } from '../src/town/model.js';
import { BUILDS, PLANS, RULES, SOURCES } from '../src/town/rules.js';
import { CHAPTERS, PLACES, TOWN } from '../src/scenes/places.js';
import { createTownPlay } from '../src/ui/townCard.js';
import { renderFallback } from '../src/ui/fallback.js';

beforeAll(() => { HTMLDialogElement.prototype.showModal ??= function () { this.open = true; }; HTMLDialogElement.prototype.close ??= function () { this.open = false; }; });
const setup = (o = {}) => {
  const meters = document.createElement('div'); const dialog = document.createElement('dialog'); const panel = document.createElement('section'); const onShow = vi.fn(); const play = createTownPlay({ meters, dialog, facts: TOWN.factIds.map((id) => facts.find((f) => f.id === id)), onShow, ...o }); panel.append(play.card); document.body.replaceChildren(panel, meters, dialog);
  const b = (t) => [...play.card.querySelectorAll('button')].find((x) => x.textContent === t || x.querySelector('b')?.textContent === t); const click = (...names) => names.forEach((t) => b(t).click()); const run = (ms = 9000) => { for (let i = 0; i < ms / 100; i++) play.tick(100); };
  /** Plays a whole game: names of what to build each decade. */
  const game = (turns, source = 'Gas') => { for (const t of turns) { for (const id of t) { click(BUILDS.find((x) => x.id === id).name); if (id === 'power') click(source); } b('Build, then 10 years pass')?.click() ?? b('Save coins for 10 years')?.click(); if (play.state.phase === 'playing') run(5400); } };
  return { play, meters, dialog, onShow, b, click, run, game };
};
const ALARM = /\b(fear\w*|terrif\w*|catastroph\w*|crisis|crises|apocalyp\w*|doom\w*|devastat\w*|alarm\w*|deadly|worst|collapse\w*|existential|threat\w*|destroy\w*)\b/gi;

test('chapter 4 is last and shows every chapter 4 fact', () => { expect(PLACES[CHAPTERS[3].at]).toBe(TOWN); expect(PLACES.at(-1)).toBe(TOWN); expect([...TOWN.factIds].sort()).toEqual(facts.filter((f) => f.chapter === 4).map((f) => f.id).sort()); });
test('it opens on the village, with two coins and nine things to build', () => { const { play, meters } = setup(); expect(meters.textContent).toContain('Year 0 of 50'); expect(meters.textContent).toContain('$2,800'); expect(meters.textContent).toContain('94.0%'); expect(play.card.querySelectorAll('.build').length).toBe(9); expect(play.card.querySelector('.purse').textContent).toBe('2 coins left'); });
test('choices respect coins and what must come first', () => {
  const { play, click, b } = setup(); click('Clinic with vaccines'); expect(play.card.querySelector('.purse').textContent).toBe('0 coins left'); click('Clean water'); expect(play.state.picks).toEqual(['clinic']); expect(b('Clean water').getAttribute('aria-disabled')).toBe('true'); expect(b('Factory').textContent).toContain('Needs working power and a paved road first'); click('Clinic with vaccines', 'Clean water', 'School'); expect(play.state.picks).toEqual(['water', 'school']); expect(play.card.querySelector('.pick').hidden).toBe(true);
});
test('choosing a dearer power source drops what no longer fits, and dropping power drops what needs it', () => {
  const { play, click, game } = setup(); game([[], ['road'], []]); expect(play.state.town.coins).toBeGreaterThanOrEqual(5); click('Power station', 'Fridges and fans'); expect(play.state.picks).toEqual(['power', 'homes']); click('Power station'); expect(play.state.picks).toEqual([]); click('Nuclear'); expect(play.state.picks).toEqual(['power']); click('Fridges and fans'); expect(play.state.picks).toEqual(['power']);
});
test('a decade plays, reports what changed, and keeps its result', () => {
  const { play, meters, click, run, onShow } = setup(); click('Clean water', 'Fertilizer and seeds', 'Build, then 10 years pass'); expect(play.state.phase).toBe('playing'); expect(play.card.textContent).toContain('Clean water reaches every street'); run(2600); expect(onShow.mock.lastCall[0].grown.water).toBe(1); run(3000); expect(play.state).toMatchObject({ phase: 'choose', decade: 1 }); expect(meters.textContent).toContain('Year 10 of 50'); expect(play.card.textContent).toContain('more children reached age 5'); expect(play.card.querySelectorAll('.build').length).toBe(7);
});
test('a full game ends with a then-and-now comparison, and can be switched off and on', () => {
  const { play, meters, b, click, run, game, onShow } = setup(); game(PLANS[0].turns); expect(play.state).toMatchObject({ phase: 'end', decade: 5 }); expect(play.state.turns.map((t) => [...t].sort())).toEqual(PLANS[0].turns.map((t) => [...t].sort())); expect(play.card.textContent).toContain('Your village became a town.'); expect(play.card.querySelector('.needs').textContent).toContain('$19,000'); expect(play.card.textContent).toContain('Order matters');
  const back = play.card.querySelector('#look-back'); back.value = 0; back.dispatchEvent(new Event('input')); expect(onShow.mock.lastCall[0].income).toBe(2800); expect(meters.textContent).toContain('Year 0 of 50');
  click('What if we switched it all off?'); run(4400); expect(play.state.phase).toBe('off'); expect(play.card.textContent).toContain('The lights go out'); expect(play.card.textContent).toContain('Stops: clean stoves, traffic on the road, the power station, fridges and fans and the factory.'); expect(play.card.querySelectorAll('.needs thead th').length).toBe(3); click('Switch it back on'); expect(play.state.phase).toBe('end'); expect(onShow.mock.lastCall[0].off).toBe(0);
  click('Build another town'); expect(play.state).toMatchObject({ phase: 'choose', decade: 0, picks: [] }); expect(b('Clean water')).toBeTruthy();
});
test('with clean power the lights stay on when fuels stop', () => { const { play, click, run, game } = setup(); game([[], ['road'], [], ['power', 'clinic'], []], 'Hydro'); click('What if we switched it all off?'); run(4400); expect(play.card.textContent).toContain('The lights stay on'); expect(play.card.textContent).toContain('20%'); });
test('a village that saves every coin has no switch-off to show', () => { const { play, b, game } = setup(); game([[], [], [], [], []]); expect(play.card.textContent).toContain('little changed'); expect(b('What if we switched it all off?')).toBeUndefined(); });
test('reduced motion goes straight to each result', () => { const { play, click, game } = setup({ reduced: () => true }); click('Clean water', 'Build, then 10 years pass'); expect(play.state).toMatchObject({ phase: 'choose', decade: 1 }); game([['road'], [], [], []]); expect(play.state.phase).toBe('end'); click('What if we switched it all off?'); expect(play.state.phase).toBe('off'); });
test('the rules window lists every rule and source', () => { const { dialog, click } = setup(); click('How this works'); expect(dialog.open).toBe(true); for (const r of RULES) { expect(dialog.textContent).toContain(r.text); for (const s of r.sources) expect(dialog.querySelector(`a[href="${s.url}"]`)).toBeTruthy(); } });
test('text version has every sample town, rule and fact', () => { const root = document.createElement('div'); renderFallback(root, facts, { town: TOWN }); for (const p of PLANS) expect(root.textContent).toContain(p.name); for (const r of RULES) expect(root.textContent).toContain(r.text); for (const id of TOWN.factIds) expect(root.textContent).toContain(facts.find((f) => f.id === id).catch); expect(root.querySelector('#chapter-4')).toBeTruthy(); expect(root.textContent.match(ALARM)).toBeNull(); });
test('the scene draws every moment with every power source, then lets go of its memory', () => {
  const v = TOWN.create(); const view = { camX: 0, half: 10, still: false }; const draw = (m) => { v.show(m); v.update({ x: 0, facing: 1 }, 100, view); v.scene.traverse((o) => { if (!Number.isFinite(o.scale.x * o.scale.y * o.position.y)) throw new Error(o.type); }); };
  for (const s of SOURCES) { const g = playTown({ turns: [['road'], [], ['power'], ['clinic', 'water'], ['farm', 'school', 'stoves']], source: s.id }); for (let i = 1; i < g.length; i++) for (const f of [0, 0.4, 1]) draw(moment(g[i - 1], g[i], f)); draw(switchingOff(g.at(-1), 0.5)); draw(switchingOff(g.at(-1), 1)); } expect(() => v.dispose()).not.toThrow();
});
test('no chapter 4 text uses alarm wording', () => { let text = ''; for (const s of SOURCES) for (const p of PLANS) { const t = setup(); try { t.game(p.turns, s.name); } catch { continue; } text += t.dialog.textContent + t.meters.textContent + t.play.card.textContent; t.b('What if we switched it all off?')?.click(); t.run(4400); text += t.play.card.textContent; } expect(text.length).toBeGreaterThan(5000); expect(text.match(ALARM)).toBeNull(); });
