import { FIGURE_SOURCES, INCOME } from '../data/between.js';
import { factCard } from './factCard.js';

const el = (tag, className, text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const dollars = (v) => `$${(Math.round(v / 10) * 10).toLocaleString('en-US')}`;

/** Income per person from 1820 to 2022, placed by year, with this stretch lit up. */
function chart([first, last]) {
  const box = el('figure', 'income'); const plot = el('div', 'bars'); const [y0, y1] = [INCOME[0][0], INCOME.at(-1)[0]]; const top = INCOME.at(-1)[1];
  plot.setAttribute('role', 'img'); plot.setAttribute('aria-label', `Bar chart of world income per person. ${INCOME.filter(([y]) => y >= first && y <= last).map(([y, v]) => `${y}: ${dollars(v)}`).join('. ')}.`);
  for (const [year, value] of INCOME) {
    const bar = el('i', year >= first && year <= last ? 'on' : ''); bar.style.setProperty('--at', (year - y0) / (y1 - y0)); bar.style.setProperty('--high', value / top); plot.append(bar);
  }
  const years = el('div', 'bar-years'); years.setAttribute('aria-hidden', 'true');
  for (const year of [1820, 1900, 1970, 2022]) { const tick = el('span', year === first || year === last ? 'on' : '', String(year)); tick.style.setProperty('--at', (year - y0) / (y1 - y0)); years.append(tick); }
  box.append(el('figcaption', '', 'World income per person, 1820 to 2022'), plot, years); return box;
}

function figures({ rows, columns, title }) {
  const table = el('table', 'then-now'); table.append(el('caption', 'sr', `World figures, ${title}`)); const head = el('tr');
  for (const text of ['World', ...columns]) { const th = el('th', '', text); th.scope = 'col'; head.append(th); }
  const top = el('thead'); top.append(head); const body = el('tbody');
  for (const { label, from, to } of rows) {
    const tr = el('tr'); const name = el('th', '', label); name.scope = 'row'; tr.append(name);
    for (const [value, year] of [from, to]) { const td = el('td', '', value); if (year) td.append(' ', el('small', '', `(${year})`)); tr.append(td); }
    body.append(tr);
  }
  table.append(top, body); return table;
}

/** Chart, figures and facts for one stretch of time. */
export function betweenParts(stretch, facts, heading = 'h3') {
  const left = el('div', 'between-figures'); const right = el('div', 'between-facts');
  const note = el('p', 'sources', 'Income is economic output per person, in 2011 dollars adjusted for prices. Figures before 1950 are estimates. Sources: ');
  FIGURE_SOURCES.forEach(([name, url], i) => { if (i) note.append(', '); note.append(Object.assign(el('a', '', name), { href: url, target: '_blank', rel: 'noopener' })); }); note.append('.');
  left.append(chart(stretch.span), figures(stretch), note);
  right.append(...stretch.factIds.map((id) => factCard(facts.find((f) => f.id === id), heading)));
  return [left, right];
}

/** Opens the page between two eras. Resolves when the visitor walks on, by button, Escape or the right arrow key. */
export function openBetween(dialog, stretch, next, facts) {
  const title = el('h2', '', stretch.title); title.id = 'between-title'; title.tabIndex = -1; title.autofocus = true;
  const row = el('div', 'guess-row'); const go = el('button', 'main', `Walk on to ${next === 'Today' ? 'today' : next}`); go.type = 'button'; go.addEventListener('click', () => dialog.close()); row.append(go);
  const parts = el('div', 'between-parts'); parts.append(...betweenParts(stretch, facts)); dialog.replaceChildren(title, parts, row);
  dialog.onkeydown = (e) => { if (e.key === 'ArrowRight' && !e.repeat) { e.preventDefault(); dialog.close(); } };
  return new Promise((done) => { dialog.addEventListener('close', done, { once: true }); dialog.showModal(); dialog.scrollTop = 0; });
}
