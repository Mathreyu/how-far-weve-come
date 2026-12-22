import { factCard } from './factCard.js';
import { PRESETS, runTown, yearAt } from '../town/model.js';
import { RULES, SETTINGS } from '../town/rules.js';
import { endingOf, NEED_NAMES, storyOf } from '../town/story.js';

const el = (tag, className = '', text = '', props = {}) => Object.assign(document.createElement(tag), { className, textContent: text, ...props });
const link = (s) => el('a', '', s.name, { href: s.url, target: '_blank', rel: 'noopener' });
const button = (text, className, onClick) => { const b = el('button', className, text, { type: 'button' }); b.addEventListener('click', onClick); return b; };
const FUELS = [['coal', 'Coal'], ['oil', 'Oil'], ['gas', 'Gas']];
const YEARS = [[0, 'Overnight'], [10, '10 years'], [30, '30 years'], [60, '60 years']];
const PACES = [['slow', 'Slow', 'the world’s pace today'], ['steady', 'Steady', 'twice today’s pace'], ['fast', 'Fast', 'the front-runners’ pace']];
const MS_PER_YEAR = 380;
const LENGTH = SETTINGS.length;
const pct = (v) => `${Math.round(v)}%`;
/** The figures that stay on screen. bar: 0 to 1. low: true when a need runs short. */
export const METERS = [
  ...Object.entries(NEED_NAMES).map(([k, label]) => ({ key: k, label, show: (y) => pct(y[k]), bar: (y) => y[k] / 100, low: (y) => y[k] < 98 })),
  { key: 'health', label: 'Health', show: (y) => String(Math.round(y.health)), bar: (y) => y.health / 110, low: (y) => y.health < 98 },
  { key: 'pollution', label: 'Air pollution', show: (y) => pct(y.pollution), bar: (y) => y.pollution / 100 },
  { key: 'warming', label: 'Warming', show: (y) => `${y.warming.toFixed(1)}°C`, bar: (y) => y.warming / 3 },
  { key: 'cost', label: 'Switch cost', show: (y) => `${y.transitionCost.toFixed(1)}%`, bar: (y) => y.transitionCost / 8 },
];
export const METER_KEY = 'Power, heat, travel, food and materials show how much of the need is met. Materials means new things made from oil and coal, such as plastic, medical supplies and steel. Health and air pollution are compared with 100 today. Switch cost is a share of income. Warming assumes the whole world makes the same choice.';

function ruleList(kind) {
  const list = el('ul', 'rule-list');
  for (const r of RULES.filter((x) => x.kind === kind)) { const li = el('li'); li.append(el('b', '', `${r.topic}: `), `${r.text} `); r.sources.forEach((s, i) => li.append(i ? '; ' : 'Sources: ', link(s))); list.append(li); }
  return list;
}
const rulesParts = (tag) => [el('p', '', 'The town is the world in miniature. Its results are illustrations, not forecasts.'), el('p', '', METER_KEY), el(tag, '', 'Measured'), ruleList('measured'), el(tag, '', 'Our judgement'), ruleList('judgement')];

/** The five needs at their lowest and at the end. */
function needsTable(run) {
  const table = el('table', 'needs'); const head = el('tr'); for (const t of ['Need met', 'Hardest year', 'After 60 years']) head.append(el('th', '', t, { scope: 'col' })); const top = el('thead'); top.append(head); const body = el('tbody'); table.append(top, body);
  for (const [k, name] of [...Object.entries(NEED_NAMES), ['health', 'Health (100 today)']]) { const tr = el('tr'); const show = (v) => (k === 'health' ? String(Math.round(v)) : pct(v)); tr.append(el('th', '', name, { scope: 'row' }), ...[run.worst[k], run.end[k]].map((v) => el('td', `${k === 'health' ? '' : 'need'}${v < 98 ? ' low' : ''}`.trim(), show(v)))); body.append(tr); }
  return table;
}

/** Chapter 4 for the text version: the four ready-made plans and every rule. */
export function townText() {
  const out = [el('p', '', 'In the animated version you choose how much coal, oil and gas a small town gives up, over how many years, and how fast replacements arrive. Here is what the four ready-made plans do.')];
  for (const p of PRESETS) { const run = runTown(p.choices); const end = endingOf(run, p.choices); out.push(el('h3', 'place-name', p.name), el('p', '', describe(p.choices)), needsTable(run), el('p', '', end.title), ...end.lines.map((t) => el('p', '', t))); }
  const rules = el('div', 'rules-text'); rules.append(el('h3', 'place-name', 'How this works'), ...rulesParts('h4')); out.push(rules, el('h3', 'place-name', 'The facts behind it')); return out;
}
/** One sentence saying what a plan is. */
export function describe({ cut, years, pace }) {
  const values = FUELS.map(([k]) => cut[k]); if (values.every((v) => v === 0)) return 'Keep all coal, oil and gas.';
  if (values.every((v) => v === 100)) return `Stop using coal, oil and gas ${years ? `over ${years} years` : 'overnight'}. Replacements arrive at ${PACES.find(([k]) => k === pace)[2]}.`;
  const what = values.every((v) => v === values[0]) ? `coal, oil and gas by ${values[0]}%` : FUELS.filter(([k]) => cut[k]).map(([k]) => `${k} by ${cut[k]}%`).join(', ').replace(/, ([^,]*)$/, ' and $1');
  return `Cut ${what} ${years ? `over ${years} years` : 'overnight'}. Replacements arrive at ${PACES.find(([k]) => k === pace)[2]}.`;
}

/**
 * The whole of chapter 4's controls. onShow(y) gets each moment of the run, to draw it.
 * Returns the card, tick(ms) to move time on, and refresh() for when the scene is rebuilt.
 */
export function createTownPlay({ meters, dialog, facts = [], onShow = () => {}, reduced = () => false, onAgain = () => {} }) {
  let choices = structuredClone(PRESETS.find((p) => p.id === 'steady').choices); let run = runTown(choices); let story = []; let at = 0; let playing = false; let told = -1;
  const card = el('article', 'fact town-card');

  // ---- the figures
  const list = el('dl', 'meters'); const cells = METERS.map((m) => { const cell = el('div', `gauge${m.key in NEED_NAMES ? ' need' : ''}`); const value = el('dd'); const bar = el('i', 'bar'); bar.setAttribute('aria-hidden', 'true'); cell.append(el('dt', '', m.label), value, bar); list.append(cell); return { m, cell, value, bar }; });
  const clock = el('p', 'clock'); meters.replaceChildren(clock, list);
  function show(t) {
    at = t; const y = yearAt(run, t); for (const { m, cell, value, bar } of cells) { const text = m.show(y); if (value.textContent !== text) value.textContent = text; bar.style.setProperty('--fill', Math.min(1, Math.max(0, m.bar(y)))); cell.classList.toggle('low', !!m.low?.(y)); }
    const label = t === 0 && !playing && !ended ? 'Today' : `Year ${Math.floor(t)} of ${LENGTH}`; if (clock.textContent !== label) clock.textContent = label; onShow(y);
  }
  const today = () => { const before = run; run = runTown({ cut: { coal: 0, oil: 0, gas: 0 }, years: 60, pace: 'slow' }); show(0); run = before; };

  // ---- choosing
  const setup = el('div', 'setup'); const plans = el('div', 'plans'); plans.setAttribute('role', 'group'); plans.setAttribute('aria-label', 'Ready-made plans');
  const planButtons = PRESETS.map((p) => { const b = button(p.name, '', () => { choices = structuredClone(p.choices); sync(); }); plans.append(b); return [p, b]; });
  const summary = el('p', 'plan-line'); summary.setAttribute('role', 'status');
  const own = el('details', 'own'); own.append(el('summary', '', 'Change the plan'));
  const sliders = FUELS.map(([k, name]) => { const row = el('div', 'slide'); const input = el('input', '', '', { type: 'range', id: `cut-${k}`, min: 0, max: 100, step: 10 }); const out = el('output'); out.htmlFor = input.id; out.setAttribute('aria-live', 'off'); row.append(el('label', '', `Cut ${name.toLowerCase()} by`, { htmlFor: input.id }), out, input); input.addEventListener('input', () => { choices.cut[k] = Number(input.value); sync(); }); own.append(row); return { k, input, out }; });
  const pickRow = (label, options, key) => { const group = el('div', 'pick'); group.setAttribute('role', 'group'); const id = `pick-${key}`; group.setAttribute('aria-labelledby', id); const row = el('div', 'pick-row'); const list = options.map(([v, text]) => { const b = button(text, '', () => { choices[key] = v; sync(); }); row.append(b); return [v, b]; }); group.append(el('p', 'pick-label', label, { id }), row); own.append(group); return list; };
  const yearButtons = pickRow('How long the cuts take', YEARS, 'years'); const paceButtons = pickRow('How fast replacements arrive', PACES, 'pace');
  const rulesButton = () => button('How this works', '', () => { dialog.showModal(); dialog.scrollTop = 0; });
  const go = el('div', 'guess-row'); go.append(button('Play 60 years', 'main', play), rulesButton());
  const setupTitle = el('h2', 'claim', 'How should this town get its energy?', { tabIndex: -1 });
  setup.append(setupTitle, el('p', 'intro-line', 'It starts with the world’s energy mix today. Pick a plan, or make your own.'), plans, summary, go, own);
  const same = (a, b) => a.years === b.years && a.pace === b.pace && FUELS.every(([k]) => a.cut[k] === b.cut[k]);
  function sync() {
    for (const [p, b] of planButtons) b.setAttribute('aria-pressed', String(same(p.choices, choices))); summary.textContent = describe(choices);
    for (const { k, input, out } of sliders) { input.value = choices.cut[k]; out.textContent = `${choices.cut[k]}%`; input.setAttribute('aria-valuetext', `${choices.cut[k]}%`); }
    for (const [v, b] of yearButtons) b.setAttribute('aria-pressed', String(choices.years === v)); for (const [v, b] of paceButtons) b.setAttribute('aria-pressed', String(choices.pace === v));
  }

  // ---- playing
  let ended = false; const live = el('div', 'live'); const liveTitle = el('h2', 'claim', '', { tabIndex: -1 }); const lines = el('div', 'lines'); live.append(liveTitle, lines, button('Skip to the end', '', finish));
  function tell() {
    const past = story.filter((e) => e.year <= at + 0.001); if (past.length === told) return; told = past.length;
    const year = past.at(-1).year; lines.replaceChildren(...past.filter((e) => e.year === year).map((e) => el('p', '', e.text)));
  }
  function play() {
    run = runTown(choices); story = storyOf(run, choices); told = -1; ended = false;
    if (reduced()) return finish();
    playing = true; liveTitle.textContent = describe(choices); show(0); tell(); card.replaceChildren(live); liveTitle.focus({ preventScroll: true });
  }
  function finish() {
    playing = false; ended = true; show(LENGTH); const end = endingOf(run, choices); const title = el('h2', 'claim', end.title, { tabIndex: -1 }); const box = el('div', 'ending');
    const look = el('div', 'slide'); const input = el('input', '', '', { type: 'range', id: 'look-back', min: 0, max: LENGTH, step: 1, value: LENGTH }); const out = el('output', '', `Year ${LENGTH}`); out.htmlFor = 'look-back'; out.setAttribute('aria-live', 'off');
    const said = el('p', 'said'); input.addEventListener('input', () => { const y = Number(input.value); out.textContent = `Year ${y}`; input.setAttribute('aria-valuetext', `Year ${y}`); show(y); const last = story.filter((e) => e.year <= y).at(-1); said.textContent = `Year ${last.year}: ${last.text}`; });
    look.append(el('label', '', 'Look back at any year', { htmlFor: 'look-back' }), out, input);
    const more = el('details', 'own'); more.append(el('summary', '', 'The facts behind the town')); for (const f of facts) more.append(factCard(f, 'h3'));
    const row = el('div', 'guess-row'); row.append(button('Try another plan', 'main', () => { ended = false; card.replaceChildren(setup); today(); setupTitle.focus({ preventScroll: true }); }), rulesButton());
    box.append(title, el('p', 'plan-line', describe(choices)), needsTable(run), row, look, said, ...end.lines.map((t) => el('p', '', t)), el('p', 'catch', 'This is a simple model, not a forecast. Real places differ, and people keep inventing things.'), more, button('Walk again from 1800', '', onAgain));
    box.querySelector('.catch').prepend(el('b', '', 'The catch '));
    card.replaceChildren(box); if (card.parentElement) card.parentElement.scrollTop = 0; title.focus({ preventScroll: true });
  }
  const close = button('Close', 'main', () => dialog.close()); dialog.replaceChildren(el('h2', '', 'How this works', { id: 'rules-title' }), close, ...rulesParts('h3'));
  sync(); card.append(setup); today();
  return {
    card,
    tick(ms) { if (!playing) return; const t = Math.min(LENGTH, at + ms / MS_PER_YEAR); show(t); tell(); if (t >= LENGTH) finish(); },
    refresh() { if (playing || ended) show(at); else today(); },
    get state() { return { at, playing, ended, choices: structuredClone(choices) }; },
  };
}
