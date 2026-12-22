import { GUESSES, verdict } from '../data/guesses.js';
const el = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });

/** Stays on screen in chapter 2: the warming baseline, and one stamp for each exhibit. */
export function createTally(root, baseline) {
  const stamps = el('ul', 'stamps'); const count = el('p', 'count'); const row = el('div', 'stamp-row'); row.append(count, stamps);
  root.replaceChildren(el('p', 'baseline', baseline), row);
  return {
    set(guesses) {
      count.textContent = `${guesses.size} of ${GUESSES.length} seen`;
      stamps.replaceChildren(...GUESSES.map((g) => { const v = guesses.get(g.factId); const kind = v === undefined ? 'todo' : v === null ? 'seen' : verdict(g, v); const li = el('li', kind); li.title = g.name; li.setAttribute('aria-label', `${g.name}: ${{ todo: 'not yet', seen: 'seen', close: 'close guess', better: 'better than guessed', worse: 'guess too hopeful' }[kind]}`); return li; }));
    },
  };
}

/** Stays on screen in chapter 3: what the labels mean, and which places have been tried. */
export function createSeen(root, places, key) {
  const stamps = el('ul', 'stamps'); const count = el('p', 'count'); const row = el('div', 'stamp-row'); row.append(count, stamps); root.replaceChildren(key, row);
  return { set(seen) {
    count.textContent = `${seen.size} of ${places.length} tried`;
    stamps.replaceChildren(...places.map((p) => { const li = el('li', seen.has(p.factId) ? 'close' : 'todo'); li.title = p.name; li.setAttribute('aria-label', `${p.name}: ${seen.has(p.factId) ? 'tried' : 'not yet'}`); return li; }));
  } };
}
