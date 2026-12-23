import { factCard } from './factCard.js';
import { blocked, buildOf, costOf, moment, newTown, play, sourceOf, step, still, switchingOff, switchOff } from '../town/model.js';
import { BUILDS, PLANS, RULES, SETTINGS, SOURCES } from '../town/rules.js';
import { changeOf, endingOf, money, nameOf, offOf, reportOf } from '../town/story.js';

const el = (tag, className = '', text = '', props = {}) => Object.assign(document.createElement(tag), { className, textContent: text, ...props });
const link = (s) => el('a', '', s.name, { href: s.url, target: '_blank', rel: 'noopener' });
const button = (text, className, onClick) => { const b = el('button', className, text, { type: 'button' }); b.addEventListener('click', onClick); return b; };
const DECADES = SETTINGS.decades; const YEARS = DECADES * 10;
const MS_PER_DECADE = 5200; const MS_OFF = 4200;
const coins = (n) => `${n} ${n === 1 ? 'coin' : 'coins'}`;
/** The figures that stay on screen. bar: 0 to 1. */
export const METERS = [
  { key: 'energy', label: 'Energy', name: 'Energy per person', show: (y) => `×${y.energy > 1.05 && y.energy < 9.95 ? y.energy.toFixed(1) : Math.round(y.energy)}`, bar: (y) => y.energy / 22 },
  { key: 'income', label: 'Income', name: 'Income per person', show: (y) => money(y.income), bar: (y) => y.income / 20000 },
  { key: 'life', label: 'People live to', name: 'People live to', show: (y) => String(Math.round(y.life)), bar: (y) => (y.life - 50) / 30 },
  { key: 'child', label: 'Reach age 5', name: 'Children reaching 5', show: (y) => `${(100 - y.child).toFixed(1)}%`, bar: (y) => (10 - y.child) / 10 },
  { key: 'school', label: 'School years', name: 'Years of school', show: (y) => y.school.toFixed(1), bar: (y) => y.school / 12 },
  { key: 'saved', label: 'Children saved', name: 'Children saved', show: (y) => String(Math.round(y.saved)), bar: (y) => y.saved / 60 },
];
export const METER_KEY = 'Energy is compared with the village at the start, and includes all energy used for homes, farms, roads and work. Income is per person per year, in today’s international dollars. “Reach age 5” is the share of children who live to their fifth birthday. “Children saved” counts those who would have died in the village as it was.';

function ruleList(kind) {
  const list = el('ul', 'rule-list');
  for (const r of RULES.filter((x) => x.kind === kind)) { const li = el('li'); li.append(el('b', '', `${r.topic}: `), `${r.text} `); r.sources.forEach((s, i) => li.append(i ? '; ' : 'Sources: ', link(s))); list.append(li); }
  return list;
}
function costTable() {
  const table = el('table', 'needs costs'); const head = el('tr'); for (const t of ['Build', 'Coins', 'Energy per person', 'What it does']) head.append(el('th', '', t, { scope: 'col' })); const top = el('thead'); top.append(head); const body = el('tbody'); table.append(top, body);
  for (const b of BUILDS) { const tr = el('tr'); tr.append(el('th', '', b.name, { scope: 'row' }), el('td', '', String(b.cost)), el('td', '', `${b.energy} MWh`), el('td', '', b.gives)); body.append(tr); }
  return table;
}
const rulesParts = (tag) => [el('p', '', 'You have 50 years and a few coins every 10 years. Effects listed under Measured come from studies. The rest are our own judgement. The village is an illustration, not a forecast.'), el('p', '', METER_KEY), el(tag, '', 'What you can build'), costTable(), el(tag, '', 'Measured'), ruleList('measured'), el(tag, '', 'Our judgement'), ruleList('judgement')];

/** The village at the start, after 50 years and, when given, switched off. */
function compareTable(end, off = null) {
  const table = el('table', 'needs'); const cols = [newTown(), end, ...(off ? [off] : [])]; const head = el('tr'); for (const t of ['', 'At the start', 'After 50 years', ...(off ? ['Switched off'] : [])]) head.append(el(t ? 'th' : 'td', '', t, t ? { scope: 'col' } : {})); const top = el('thead'); top.append(head); const body = el('tbody'); table.append(top, body);
  for (const m of METERS.filter((x) => !(off && ['school', 'saved'].includes(x.key)))) { const tr = el('tr'); tr.append(el('th', '', m.name, { scope: 'row' }), ...cols.map((c) => el('td', '', m.show(c)))); body.append(tr); }
  return table;
}
/** One sentence saying in what order a town was built. */
export function describe({ turns, source }) {
  const order = turns.map((t, i) => (t.length ? `years ${i * 10} to ${i * 10 + 10}: ${t.map((id) => nameOf(id).replace('the ', '')).join(', ')}` : '')).filter(Boolean).join('; ');
  return order ? `${order[0].toUpperCase()}${order.slice(1)}.${turns.flat().includes('power') ? ` Power comes from ${sourceOf(source).name.toLowerCase()}.` : ''}` : 'Nothing is built.';
}

/** Chapter 4 for the text version: three sample towns and every rule. */
export function townText() {
  const out = [el('p', '', 'In the animated version you start with a village of 1,000 people who have very little energy. Every 10 years you choose what to build, and the village grows into a town. Here are three ways it can go.')];
  for (const p of PLANS) { const end = play(p).at(-1); const off = switchOff(end); const story = endingOf(end); const stop = offOf(end, off); out.push(el('h3', 'place-name', p.name), el('p', '', describe(p)), compareTable(end), el('p', '', story.title), ...story.lines.map((t) => el('p', '', t)), el('p', '', `If all coal, oil and gas were then switched off: ${stop.lines.slice(0, -1).join(' ')}`)); }
  out.push(el('p', '', offOf(play(PLANS[0]).at(-1), switchOff(play(PLANS[0]).at(-1))).lines.at(-1)));
  const rules = el('div', 'rules-text'); rules.append(el('h3', 'place-name', 'How this works'), ...rulesParts('h4')); out.push(rules, el('h3', 'place-name', 'The facts behind it')); return out;
}

/**
 * The whole of chapter 4's controls. onShow(y) gets each moment of the town, to draw it.
 * Returns the card, tick(ms) to move time on, and refresh() for when the scene is rebuilt.
 */
export function createTownPlay({ meters, dialog, facts = [], onShow = () => {}, reduced = () => false, onAgain = () => {} }) {
  let past = [newTown()]; let turns = []; let picks = []; let source = 'gas'; let phase = 'choose'; let f = 0; let now;
  const town = () => past.at(-1); const card = el('article', 'fact town-card');
  const swap = (box, title) => { card.replaceChildren(box); if (card.parentElement) card.parentElement.scrollTop = 0; title.focus({ preventScroll: true }); };

  // ---- the figures
  const list = el('dl', 'meters six'); const cells = METERS.map((m) => { const cell = el('div', 'gauge'); const value = el('dd'); const bar = el('i', 'bar'); bar.setAttribute('aria-hidden', 'true'); cell.append(el('dt', '', m.label), value, bar); list.append(cell); return { m, value, bar }; });
  const clock = el('p', 'clock'); meters.replaceChildren(clock, list);
  function show(y, label = `Year ${Math.floor(y.year + 0.001)} of ${YEARS}`) {
    now = [y, label]; for (const { m, value, bar } of cells) { const text = m.show(y); if (value.textContent !== text) value.textContent = text; bar.style.setProperty('--fill', Math.min(1, Math.max(0, m.bar(y)))); }
    if (clock.textContent !== label) clock.textContent = label; onShow(y);
  }

  // ---- choosing
  const rulesButton = () => button('How this works', '', () => { dialog.showModal(); dialog.scrollTop = 0; });
  function choose() {
    phase = 'choose'; picks = []; const t = town(); show(still(t)); const first = t.decade === 0; const box = el('div', 'setup');
    const title = el('h2', 'claim', first ? 'What should this village build first?' : 'What should it build next?', { tabIndex: -1 }); box.append(title);
    if (first) box.append(el('p', 'intro-line', '1,000 people live here with very little energy. 6 in every 100 children die before age 5. You have 50 years.'));
    else { const news = el('div', 'news'); news.append(el('p', '', `The last 10 years: ${reportOf(past.at(-2), t).join(' ')}`), el('p', '', changeOf(past.at(-2), t))); box.append(news); }
    const purse = el('p', 'purse'); purse.setAttribute('role', 'status'); const rows = el('div', 'builds'); rows.setAttribute('role', 'group'); rows.setAttribute('aria-label', 'What to build');
    const makers = BUILDS.filter((b) => t.built[b.id] === undefined).map((b) => {
      const row = el('button', 'build', '', { type: 'button' }); const cost = el('span', 'cost'); const says = el('span', 'says'); row.append(el('b', '', b.name), cost, says); rows.append(row);
      row.addEventListener('click', () => { if (picks.includes(b.id)) picks = picks.filter((p) => p !== b.id); else if (!blocked(t, picks, b.id, source)) picks.push(b.id); else return; tidy(); sync(); }); return { b, row, cost, says };
    });
    const pick = el('div', 'pick'); pick.setAttribute('role', 'group'); pick.setAttribute('aria-labelledby', 'pick-source'); const pickRow = el('div', 'pick-row'); const note = el('p', 'note'); note.setAttribute('role', 'status');
    const kinds = SOURCES.map((s) => { const b = button(s.name, '', () => { source = s.id; if (!picks.includes('power') && !blocked(t, picks, 'power', source)) picks.push('power'); tidy(); sync(); }); pickRow.append(b); return { s, b }; });
    pick.append(el('p', 'pick-label', 'What should the power station run on?', { id: 'pick-source' }), pickRow, note); if (t.built.power === undefined) { const at = makers.find((m) => m.b.id === 'power').row; at.after(pick); }
    const go = el('div', 'tools'); const next = button('', 'main', () => run()); go.append(purse, next); box.append(go, rows);
    if (t.built.power !== undefined) box.append(el('p', 'note', `Power comes from ${sourceOf(t.source).name.toLowerCase()}.${t.power ? '' : ' The power station is still being built.'}`));
    box.append(rulesButton());
    /** Drops anything that no longer fits after a change, such as fridges without a power station. */
    function tidy() { const keep = []; for (const id of BUILDS.map((b) => b.id).filter((id) => picks.includes(id))) if (!blocked(t, keep, id, source)) keep.push(id); picks = keep; }
    function sync() {
      const left = t.coins - picks.reduce((sum, id) => sum + costOf(id, source), 0); purse.textContent = `${coins(left)} left`; purse.style.setProperty('--n', left);
      for (const { b, row, cost, says } of makers) { const on = picks.includes(b.id); const why = on ? '' : blocked(t, picks, b.id, source); row.setAttribute('aria-pressed', String(on)); row.setAttribute('aria-disabled', String(!!why)); cost.textContent = coins(costOf(b.id, source)); says.textContent = why && why !== 'Not enough coins' ? why : b.gives; }
      const canPower = picks.includes('power') || t.coins >= buildOf('power').cost; pick.hidden = !canPower; for (const { s, b } of kinds) b.setAttribute('aria-pressed', String(s.id === source && picks.includes('power')));
      const why = picks.includes('power') ? '' : blocked(t, picks, 'power', source); note.textContent = `${sourceOf(source).name}: ${sourceOf(source).note}${why && why !== 'built' ? ` ${why}.` : ''}`;
      next.classList.toggle('main', !!picks.length); next.textContent = picks.length ? 'Build, then 10 years pass' : 'Save coins for 10 years';
    }
    sync(); return { box, title };
  }

  // ---- ten years pass
  const live = el('div', 'live'); const liveTitle = el('h2', 'claim', '', { tabIndex: -1 }); const lines = el('div', 'lines'); live.append(liveTitle, lines, button('Skip ahead', '', () => settle()));
  function run() {
    const t = town(); past.push(step(t, picks, source)); turns.push([...picks]); f = 0; phase = 'playing'; if (reduced()) return settle();
    liveTitle.textContent = `Years ${t.decade * 10} to ${t.decade * 10 + 10}`; lines.replaceChildren(...reportOf(t, town()).map((text) => el('p', '', text))); show(moment(t, town(), 0)); swap(live, liveTitle);
  }
  function settle() {
    if (phase === 'switching') return finishOff();
    if (town().decade === DECADES) return finish(); const { box, title } = choose(); swap(box, title);
  }

  // ---- the ending
  const last = () => { const row = el('div', 'guess-row'); row.append(rulesButton(), button('Walk again from 1800', '', onAgain)); return row; };
  const again = () => { past = [newTown()]; turns = []; source = 'gas'; const { box, title } = choose(); swap(box, title); };
  const facts_ = () => { const more = el('details', 'own'); more.append(el('summary', '', 'The facts behind the town')); for (const x of facts) more.append(factCard(x, 'h3')); return more; };
  function lookBack() {
    const look = el('div', 'slide'); const input = el('input', '', '', { type: 'range', id: 'look-back', min: 0, max: YEARS, step: 1, value: YEARS }); const out = el('output', '', `Year ${YEARS}`); out.htmlFor = 'look-back'; out.setAttribute('aria-live', 'off');
    input.addEventListener('input', () => { const y = Number(input.value); const i = Math.min(DECADES - 1, Math.floor(y / 10)); out.textContent = `Year ${y}`; input.setAttribute('aria-valuetext', `Year ${y}`); show(moment(past[i], past[i + 1], y / 10 - i)); });
    look.append(el('label', '', 'Watch it grow again', { htmlFor: 'look-back' }), out, input); return look;
  }
  function finish() {
    phase = 'end'; const t = town(); show(still(t)); const end = endingOf(t); const box = el('div', 'ending'); const title = el('h2', 'claim', end.title, { tabIndex: -1 });
    const row = el('div', 'guess-row'); if (Object.values(switchOff(t).state).some((s) => s !== 'keeps')) row.append(button('What if we switched it all off?', 'main', turnOff)); row.append(button('Build another town', '', again));
    const trap = el('p', 'catch', 'The town has no wars, epidemics or debt. From 1972 to 2022, the fastest low-energy country in the data, Bangladesh, grew its energy use about 15 times, and the typical one about 4 times.'); trap.prepend(el('b', '', 'The catch '));
    box.append(title, compareTable(t), row, lookBack(), ...end.lines.map((text) => el('p', '', text)), trap, facts_(), last()); swap(box, title);
  }
  function turnOff() {
    phase = 'switching'; f = 0; if (reduced()) return finishOff(); liveTitle.textContent = 'Coal, oil and gas stop.'; lines.replaceChildren(el('p', '', 'Everything that runs on them winds down, and nothing is ready to replace it.')); show(switchingOff(town(), 0), 'Switching off'); swap(live, liveTitle);
  }
  function finishOff() {
    phase = 'off'; const t = town(); const off = switchOff(t); show(switchingOff(t, 1), 'Switched off'); const story = offOf(t, off); const box = el('div', 'ending'); const title = el('h2', 'claim', story.title, { tabIndex: -1 });
    const row = el('div', 'guess-row'); row.append(button('Switch it back on', 'main', finish), button('Build another town', '', again)); box.append(title, compareTable(t, off), row, ...story.lines.map((text) => el('p', '', text)), facts_(), last()); swap(box, title);
  }

  const close = button('Close', 'main', () => dialog.close()); dialog.replaceChildren(el('h2', '', 'How this works', { id: 'rules-title' }), close, ...rulesParts('h3'));
  card.append(choose().box);
  return {
    card,
    tick(ms) {
      if (phase === 'playing') { f = Math.min(1, f + ms / MS_PER_DECADE); show(moment(past.at(-2), town(), f)); if (f >= 1) settle(); }
      else if (phase === 'switching') { f = Math.min(1, f + ms / MS_OFF); show(switchingOff(town(), f), 'Switching off'); if (f >= 1) finishOff(); }
    },
    refresh() { show(...now); },
    get state() { return { phase, decade: town().decade, picks: [...picks], source, turns: structuredClone(turns), town: town() }; },
  };
}
