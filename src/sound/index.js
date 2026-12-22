import { createSynth } from './synth.js';

const KEY = 'sound'; const AHEAD = 1.2; // seconds planned in advance
const remember = (v) => { try { localStorage.setItem(KEY, v); } catch { /* private window: forget it */ } };
const recall = () => { try { return localStorage.getItem(KEY); } catch { return null; } };

/**
 * Music and scene sounds, with a button to turn them off. Browsers only allow sound after a press, so it begins with the visitor's first one.
 * listen() returns what to play now, { levels, chops, mood }, or null for silence (the title card, or the text version).
 */
export function createSound({ button, listen, Context = window.AudioContext ?? window.webkitAudioContext }) {
  if (!Context) { button.hidden = true; return { tick() {} }; }
  let wanted = recall() !== 'off'; let ctx = null; let synth = null; let playing = false; let chops; let since = 1000; let resting = null;
  const show = () => { button.setAttribute('aria-pressed', String(playing)); };
  function start() {
    try { if (!ctx) { ctx = new Context(); synth = createSynth(ctx, Date.now() % 1e6); } } catch { button.hidden = true; return; }
    clearTimeout(resting); ctx.resume?.(); playing = true; since = 1000; show(); tick(0);
  }
  function stop() { playing = false; show(); if (!ctx) return; synth.volume(0, 0.5); clearTimeout(resting); resting = setTimeout(() => ctx.suspend(), 700); }
  button.addEventListener('click', () => { wanted = !playing; remember(wanted ? 'on' : 'off'); if (wanted) start(); else stop(); });
  const press = (e) => { if (wanted && !playing && !document.hidden && !button.contains(e.target) && listen()) start(); };
  addEventListener('click', press); addEventListener('pointerup', press); addEventListener('keydown', press);
  document.addEventListener('visibilitychange', () => { if (!playing) return; if (document.hidden) ctx.suspend(); else ctx.resume(); });
  /** Call every frame: follows the scene ten times a second. */
  function tick(ms) {
    if (!playing || document.hidden) return; since += ms; if (since < 100) return; since = 0;
    const now = listen(); if (!now) { synth.volume(0, 0.5); chops = undefined; return; }
    synth.volume(1, 2.5); synth.set(now.levels); synth.mood(now.mood); synth.kids(now.kids ?? 0); synth.plan(ctx.currentTime + AHEAD);
    if (chops !== undefined && now.chops !== undefined && now.chops !== chops) synth.chop(now.levels.axe ?? 0); chops = now.chops;
  }
  show(); return { tick, get playing() { return playing; } };
}
