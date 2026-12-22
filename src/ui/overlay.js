import { factCard } from './factCard.js';

export function createOverlay(panel) {
  panel.setAttribute('aria-live', 'polite');
  return {
    showFact(fact) { panel.hidden = false; panel.replaceChildren(factCard(fact)); panel.scrollTop = 0; },
    show(node) { panel.hidden = false; panel.replaceChildren(node); panel.scrollTop = 0; },
    hide() { panel.hidden = true; },
  };
}
