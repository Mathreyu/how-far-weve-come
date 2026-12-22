const el = (tag, className, text) => Object.assign(document.createElement(tag), { className, textContent: text ?? '' });

/** Claim, figure, catch and sources always travel together. */
export function factCard(fact, heading = 'h2') {
  const card = el('article', 'fact');
  card.append(el(heading, 'claim', fact.claim));
  const figure = el('p', 'figure');
  figure.append(el('strong', '', fact.value), el('span', '', `${fact.year}, ${fact.region}`));
  const caveat = el('p', 'catch');
  caveat.append(el('b', '', 'The catch'), document.createTextNode(` ${fact.catch}`));
  const sources = el('p', 'sources', fact.sources.length > 1 ? 'Sources: ' : 'Source: ');
  fact.sources.forEach((s, i) => {
    if (i) sources.append('; ');
    sources.append(Object.assign(el('a', '', s.name), { href: s.url, target: '_blank', rel: 'noopener' }));
  });
  card.append(figure, caveat, sources);
  return card;
}
