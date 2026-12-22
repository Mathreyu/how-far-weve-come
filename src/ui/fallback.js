import { factCard } from './factCard.js';
import { guessFor } from '../data/guesses.js';
import { GAUGES, labelFor, mixParts, mixTitle } from './timeline.js';

const el = (tag, className, text = '') => Object.assign(document.createElement(tag), { className, textContent: text });

/** The whole chapter as an ordinary page: for screen readers, old devices, or by choice. */
export function renderFallback(root, facts, { eras = [], fair = null, notice = '' } = {}) {
  const page = el('div', 'text-version');
  const first = el('h2', 'chapter', 'How we got here'); first.id = 'chapter-1'; first.tabIndex = -1;
  page.append(el('p', '', notice || 'The whole walk as a page you can read.'), first);
  for (const era of eras) {
    const section = el('section', 'era-text');
    section.append(el('h3', '', era.title), el('p', '', era.hint));
    if (era.still) section.append(Object.assign(el('img', 'still'), { src: era.still, alt: era.alt, loading: 'lazy' }));
    const list = el('ul', 'figures');
    for (const g of GAUGES) list.append(el('li', '', `${labelFor(g, era.figures[g.key])}: ${g.show(era.figures[g.key].value)}`));
    list.append(el('li', '', `${mixTitle(era)}: ${mixParts(era).map(([, label, share]) => `${label.toLowerCase()} ${share}%`).join('; ')}`));
    section.append(list);
    for (const id of era.factIds) section.append(factCard(facts.find((f) => f.id === id), 'h4'));
    page.append(section);
  }
  if (fair) {
    const section = el('section', 'era-text');
    const title = el('h2', 'chapter', 'The good news'); title.id = 'chapter-2'; title.tabIndex = -1;
    section.append(title, el('p', '', 'Try to guess each answer before you read on.'));
    if (fair.still) section.append(Object.assign(el('img', 'still'), { src: fair.still, alt: fair.alt, loading: 'lazy' }));
    for (const id of fair.factIds) { const g = guessFor(id); if (g) section.append(el('p', 'question', g.question)); section.append(factCard(facts.find((f) => f.id === id), 'h3')); }
    page.append(section);
  }
  const about = el('p', 'about', 'All facts, sources and code are on '); about.append(Object.assign(el('a', '', 'GitHub'), { href: 'https://github.com/Mathreyu/how-far-weve-come' }), '.'); page.append(about);
  root.replaceChildren(page);
}
