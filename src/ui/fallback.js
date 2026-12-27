import { factCard } from './factCard.js';
import { removalFor } from '../data/removals.js';
import { key, swapList } from './swapCard.js';
import { BETWEEN } from '../data/between.js';
import { betweenParts } from './betweenCard.js';
import { guessFor } from '../data/guesses.js';
import { townText } from './townCard.js';
import { GAUGES, labelFor, mixParts, mixTitle } from './timeline.js';

const el = (tag, className, text = '') => Object.assign(document.createElement(tag), { className, textContent: text });

/** The whole chapter as an ordinary page: for screen readers, old devices, or by choice. */
export function renderFallback(root, facts, { eras = [], fair = null, made = null, town = null, notice = '' } = {}) {
  const page = el('div', 'text-version');
  const first = el('h2', 'chapter', 'How we got here'); first.id = 'chapter-1'; first.tabIndex = -1;
  page.append(el('p', '', notice || 'The whole walk as a page you can read.'), first);
  for (const [i, era] of eras.entries()) {
    const section = el('section', 'era-text');
    section.append(el('h3', '', era.title), el('p', '', era.hint));
    if (era.still) section.append(Object.assign(el('img', 'still'), { src: era.still, alt: era.alt, loading: 'lazy' }));
    const list = el('ul', 'figures');
    for (const g of GAUGES) list.append(el('li', '', `${labelFor(g, era.figures[g.key])}: ${g.show(era.figures[g.key].value)}`));
    list.append(el('li', '', `${mixTitle(era)}: ${mixParts(era).map(([, label, share]) => `${label.toLowerCase()} ${share}%`).join('; ')}`));
    section.append(list);
    for (const id of era.factIds) section.append(factCard(facts.find((f) => f.id === id), 'h4'));
    page.append(section);
    if (BETWEEN[i] && i < eras.length - 1) { const gap = el('section', 'era-text between-text'); gap.append(el('h3', '', BETWEEN[i].title), ...betweenParts(BETWEEN[i], facts, 'h4')); page.append(gap); }
  }
  if (fair) {
    const section = el('section', 'era-text');
    const title = el('h2', 'chapter', 'The good news'); title.id = 'chapter-2'; title.tabIndex = -1;
    section.append(title, el('p', '', 'Try to guess each answer before you read on.'));
    if (fair.still) section.append(Object.assign(el('img', 'still'), { src: fair.still, alt: fair.alt, loading: 'lazy' }));
    for (const id of fair.factIds) { const g = guessFor(id); if (g) section.append(el('p', 'question', g.question)); section.append(factCard(facts.find((f) => f.id === id), 'h3')); }
    page.append(section);
  }
  if (made) {
    const section = el('section', 'era-text'); const title = el('h2', 'chapter', made.title); title.id = 'chapter-3'; title.tabIndex = -1;
    section.append(title, el('p', '', 'Where fossil fuels are at work in everyday places, and how ready the replacements are:'), key());
    if (made.still) section.append(Object.assign(el('img', 'still'), { src: made.still, alt: made.alt, loading: 'lazy' }));
    for (const id of made.factIds) { const r = removalFor(id); const card = factCard(facts.find((f) => f.id === id), r ? 'h4' : 'h3'); if (r) { section.append(el('h3', 'place-name', r.name)); card.insertBefore(el('p', '', `Without fossil fuels: ${r.without}`), card.querySelector('.catch')); card.insertBefore(swapList(r), card.querySelector('.catch')); } section.append(card); }
    page.append(section);
  }
  if (town) {
    const section = el('section', 'era-text'); const title = el('h2', 'chapter', town.title); title.id = 'chapter-4'; title.tabIndex = -1; section.append(title);
    if (town.still) section.append(Object.assign(el('img', 'still'), { src: town.still, alt: town.alt, loading: 'lazy' }));
    section.append(...townText()); for (const id of town.factIds) section.append(factCard(facts.find((f) => f.id === id), 'h3'));
    page.append(section);
  }
  const checked = facts.map((f) => f.checked).sort().at(-1); const when = checked ? new Date(`${checked}T12:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }) : '';
  const about = el('p', 'about', 'All facts, sources and code are on '); about.append(Object.assign(el('a', '', 'GitHub'), { href: 'https://github.com/Mathreyu/how-far-weve-come' }), `.${when ? ` Facts were last checked in ${when}.` : ''} Found a mistake? `, Object.assign(el('a', '', 'Tell us'), { href: 'https://github.com/Mathreyu/how-far-weve-come/issues' }), '.'); page.append(about);
  root.replaceChildren(page);
}
