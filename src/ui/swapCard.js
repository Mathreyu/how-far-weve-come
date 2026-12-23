import { factCard } from './factCard.js';
import { MODES, READY, REMOVALS } from '../data/removals.js';

const el = (tag, className = '', text = '', props = {}) => Object.assign(document.createElement(tag), { className, textContent: text, ...props });
const link = (s) => el('a', '', s.name, { href: s.url, target: '_blank', rel: 'noopener' });
export const badge = (ready) => el('span', `badge ${ready}`, READY[ready].label);
/** What the three labels mean. */
export function key() { const list = el('dl', 'key'); for (const [id, r] of Object.entries(READY)) { const dd = el('dd', '', r.means); const dt = el('dt'); dt.append(badge(id)); list.append(dt, dd); } return list; }

/** The entrance: how much energy is fossil, and how the chapter works. */
export function entranceCard(fact) {
  const card = factCard(fact); const p = el('p', '', 'Each tile on the board is 1% of the world’s energy. Dark tiles are coal, oil and gas. Ahead, take them away to see what they do today. Nobody plans to switch them off overnight: the middle button is a test, not a plan. Then see how ready the replacements are:');
  card.insertBefore(p, card.querySelector('.catch')); card.insertBefore(key(), card.querySelector('.catch')); return card;
}

/** A place where fossil fuels can be taken away. open: the part to show first. Returns the card; card.openPart(id) opens a part. */
export function swapCard(r, fact, { mode = 'today', open = null, onMode = () => {}, onPart = () => {} } = {}) {
  const card = factCard(fact); card.classList.add('swap'); const before = card.querySelector('.catch');
  const group = el('div', 'modes'); group.setAttribute('role', 'group'); group.setAttribute('aria-label', 'Fossil fuels');
  const story = el('p', 'story'); const list = el('ul', 'parts'); let opened = open;
  const rows = r.parts.map((p, i) => {
    const li = el('li'); const b = el('button', '', '', { type: 'button' }); const tag = el('span', 'use'); const more = el('div', 'more'); more.id = `part-${i}`; b.setAttribute('aria-controls', more.id); b.append(el('b', '', p.name), tag);
    const line = el('p', '', `${p.swap} `); line.append('(', link(p.source), ')'); more.append(el('p', 'use-line', `${p.use}.`), line); li.append(b, more); list.append(li);
    b.addEventListener('click', () => { opened = opened === p.id ? null : p.id; sync(); onPart(opened); }); return { p, b, tag, more };
  });
  const buttons = MODES.map(([id, label]) => { const b = el('button', '', label, { type: 'button' }); b.addEventListener('click', () => { mode = id; sync(); onMode(id); }); group.append(b); return [id, b]; });
  function sync() {
    for (const [id, b] of buttons) b.setAttribute('aria-pressed', String(id === mode));
    story.textContent = r[mode];
    for (const { p, b, tag, more } of rows) {
      b.setAttribute('aria-expanded', String(opened === p.id)); more.hidden = opened !== p.id;
      tag.replaceChildren(mode === 'swap' ? badge(p.ready) : mode === 'without' ? el('span', '', p.without ? 'Runs on less' : 'Stops') : el('span', '', p.use));
    }
  }
  sync(); card.insertBefore(group, before); card.insertBefore(story, before); card.insertBefore(list, before);
  card.openPart = (id) => { opened = id; sync(); const row = rows.find((x) => x.p.id === id); row?.b.scrollIntoView?.({ block: 'nearest' }); };
  return card;
}

/** Every part as text, for the text version. */
export function swapList(r) {
  const list = el('ul', 'swap-list');
  for (const p of r.parts) { const li = el('li'); li.append(el('b', '', p.name), ' ', badge(p.ready), el('p', '', `${p.use}. ${p.swap} `)); li.lastChild.append('(', link(p.source), ')'); list.append(li); }
  return list;
}

/** The end of the chapter: every part, sorted by how ready its replacement is. */
export function swapSummary(onNext) {
  const card = el('article', 'fact summary'); card.append(el('h2', 'claim', 'Some swaps work today. Others need time.'));
  for (const id of Object.keys(READY)) { const names = REMOVALS.flatMap((r) => r.parts.filter((p) => p.ready === id).map((p) => `${p.name} (${r.name.toLowerCase()})`)); const p = el('p', 'sorted'); p.append(badge(id), ` ${names.join(', ')}`); card.append(p); }
  const easier = el('p', '', 'These six places were picked because they are hard. Electricity and cars are further along: about 43% of the world’s electricity is low-carbon, and one new car in four sold in 2025 was electric ('); easier.append(link({ name: 'electricity', url: 'https://ourworldindata.org/grapher/share-electricity-low-carbon' }), ', ', link({ name: 'cars', url: 'https://ourworldindata.org/grapher/electric-car-sales-share' }), ').');
  card.append(el('p', '', 'Fossil fuels do useful work in all these places. Replacing them well means having the next thing ready first.'), easier, el('p', 'catch', 'These labels are our own reading of the sources, and they will change as technology improves.'));
  if (onNext) { const b = el('button', 'main', 'Next: your town', { type: 'button' }); b.addEventListener('click', onNext); card.append(el('p', '', 'Now try it yourself: turn a village into a town.'), b); }
  return card;
}
