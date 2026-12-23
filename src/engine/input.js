const KEYS = { ArrowLeft: -1, a: -1, A: -1, ArrowRight: 1, d: 1, D: 1 };
const DRAG_START = 10; // CSS pixels
const TAP = 300; // milliseconds: shorter is a tap (go to the next stop), longer is holding to walk

/** Keyboard, dragging on the scene, and hold-to-walk buttons, as one direction. */
export function createInput(element, { buttons = [], onJump = () => {} } = {}) {
  const held = new Set();
  let pointerDir = 0;
  let dragFrom = null;
  const off = new AbortController();
  const on = (target, type, fn) => target.addEventListener(type, fn, { signal: off.signal });

  on(window, 'keydown', (e) => {
    if (e.target?.matches?.('input, select, textarea') || document.querySelector('dialog[open]')) return; // arrow keys move a focused slider
    if (!KEYS[e.key] || e.ctrlKey || e.metaKey || e.altKey) return;
    held.add(KEYS[e.key]);
    if (e.key.startsWith('Arrow')) e.preventDefault();
  });
  on(window, 'keyup', (e) => held.delete(KEYS[e.key]));
  on(document, 'focusin', () => held.clear());

  on(element, 'pointerdown', (e) => { if (!e.button) dragFrom = e.clientX; });
  on(window, 'pointermove', (e) => {
    if (dragFrom === null) return;
    if (e.pointerType === 'mouse' && !e.buttons) return release(); // a right-click menu swallowed the pointerup
    const dx = e.clientX - dragFrom;
    pointerDir = Math.abs(dx) < DRAG_START ? 0 : Math.sign(dx);
  });
  const release = () => { dragFrom = null; pointerDir = 0; };
  on(window, 'pointerup', release);
  on(window, 'pointercancel', release);

  for (const button of buttons) {
    const dir = Number(button.dataset.dir);
    let since = 0;
    on(button, 'pointerdown', (e) => { pointerDir = dir; since = e.timeStamp; });
    on(button, 'contextmenu', (e) => e.preventDefault());
    // detail is 0 when a keyboard or screen reader activates the button
    on(button, 'click', (e) => { if (e.detail === 0 || e.timeStamp - since < TAP) onJump(dir); });
  }

  const stop = () => { held.clear(); release(); };
  on(window, 'blur', stop);
  on(document, 'visibilitychange', stop);

  return {
    direction: () => pointerDir || [...held].reduce((a, b) => a + b, 0),
    dispose: () => off.abort(),
  };
}
