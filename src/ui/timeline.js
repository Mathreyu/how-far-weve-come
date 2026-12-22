const el = (tag, className, text = '') => Object.assign(document.createElement(tag), { className, textContent: text });

/** The three figures that change along the walk. full: the value that fills the bar. */
export const GAUGES = [
  { key: 'energy', label: 'Energy use vs 1800', full: 31, show: (v) => `${v < 10 ? v : Math.round(v)}×` },
  { key: 'life', label: 'Life expectancy', full: 80, show: (v) => `${Math.round(v)} years` },
  { key: 'poverty', label: 'Extreme poverty', full: 100, show: (v) => `${v}%` },
];
/** Where the energy comes from. Order is the order in the bar. */
export const MIX = [['fossil', 'Coal, oil, gas'], ['wood', 'Wood, crop waste'], ['steady', 'Nuclear, hydro'], ['windsun', 'Wind, solar'], ['other', 'Other']];
export const mixTitle = (era) => `World energy by source${era.mixAt ? ` (${era.mixAt})` : ''}`;
/** [key, label, share] for every source with at least half a percent. */
export const mixParts = (era) => MIX.filter(([k]) => era.mix[k] >= 0.5).map(([k, label]) => [k, label, Math.round(era.mix[k])]);
export const labelFor = (gauge, figure) => gauge.label + (figure.at ? ` (${figure.at})` : '');

/** Buttons for each era, and the figures for the one you are in. */
export function createTimeline(root, eras, onPick) {
  const row = el('div', 'years'); row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'Jump to a time');
  const buttons = eras.map((era, i) => { const b = el('button', '', era.title); b.type = 'button'; b.addEventListener('click', () => onPick(i)); row.append(b); return b; });
  const list = el('dl', 'gauges');
  const cells = GAUGES.map((g) => { const cell = el('div', 'gauge'); const name = el('dt'); const value = el('dd'); const bar = el('i', 'bar'); bar.setAttribute('aria-hidden', 'true'); cell.append(name, value, bar); list.append(cell); return { g, name, value, bar }; });
  const mix = el('section', 'mix'); const mixName = el('h2'); const strip = el('div', 'strip'); strip.setAttribute('aria-hidden', 'true'); const key = el('ul'); mix.append(mixName, strip, key);
  const segments = MIX.map(([k]) => { const s = el('i', `src-${k}`); strip.append(s); return [k, s]; });
  root.replaceChildren(mix, list, row);
  return {
    set(index) {
      buttons.forEach((b, i) => { if (i === index) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
      mixName.textContent = mixTitle(eras[index]); for (const [k, s] of segments) s.style.flexGrow = eras[index].mix[k] ?? 0;
      key.replaceChildren(...mixParts(eras[index]).map(([k, label, share]) => { const li = el('li', `src-${k}`); li.append(el('span', '', `${label} `), el('b', '', `${share}%`)); return li; }));
      for (const { g, name, value, bar } of cells) { const f = eras[index].figures[g.key]; name.textContent = labelFor(g, f); value.textContent = g.show(f.value); bar.style.setProperty('--fill', Math.min(1, f.value / g.full)); }
    },
  };
}
