import '@fontsource/pixelify-sans/500.css';
import '@fontsource/atkinson-hyperlegible/400.css';
import '@fontsource/atkinson-hyperlegible/700.css';
import './style.css';
import facts from './data/facts.json';
import { safeDt, skipFrame, step } from './engine/walk.js';
import { createInput } from './engine/input.js';
import { aimCamera, createCamera, createRenderer, halfWidth } from './engine/hdRenderer.js';
import { crossing, nextTarget } from './engine/journey.js';
import { ERAS } from './scenes/eras.js';
import { CHAPTERS, FAIR, MADE, PLACES, TOWN } from './scenes/places.js';
import { REMOVALS, removalFor } from './data/removals.js';
import { guessFor } from './data/guesses.js';
import { createTimeline } from './ui/timeline.js';
import still1800 from './art/village1800.webp';
import still1900 from './art/era1900.webp';
import still1970 from './art/era1970.webp';
import stillToday from './art/eraToday.webp';
import stillFair from './art/goodNews.webp';
import stillMade from './art/madeOf.webp';
import stillTown from './art/town.webp';
import { answerCard, questionCard, summaryCard } from './ui/guessCard.js';
import { entranceCard, key as readyKey, swapCard, swapSummary } from './ui/swapCard.js';
import { createTownPlay } from './ui/townCard.js';
import { openBetween } from './ui/betweenCard.js';
import { betweenFor } from './data/between.js';
import { createSeen, createTally } from './ui/tally.js';
import { createOverlay } from './ui/overlay.js';
import { renderFallback } from './ui/fallback.js';
import { createSound } from './sound/index.js';
import { hear, moodFor } from './sound/soundscape.js';

const stills = [still1800, still1900, still1970, stillToday];
const FADE = 380; // milliseconds, matches #veil in style.css
const $ = (id) => document.getElementById(id);
const NEAR = 1.6;
const textRoot = $('text');
const toggle = $('toggle');

function showText(notice) {
  document.body.classList.add('reading');
  if (!textRoot.firstChild || notice) renderFallback(textRoot, facts, { eras: ERAS.map((e, i) => ({ ...e, still: stills[i] })), fair: { ...FAIR, still: stillFair }, made: { ...MADE, still: stillMade }, town: { ...TOWN, still: stillTown }, notice });
  toggle.textContent = 'Back to the walk'; toggle.removeAttribute('aria-label'); $('era').textContent = document.title;
}
/** On phones the label shrinks to "Text"; style.css hides .long. */
const readLabel = () => { toggle.innerHTML = '<span class="long">Read as </span><span class="short">text</span>'; toggle.setAttribute('aria-label', 'Read as text'); };
readLabel();

const canvas = $('scene');
const asText = new URLSearchParams(location.search).has('text');
const renderer = asText ? null : createRenderer(canvas);
const known = PLACES.some((e) => e.id === location.hash.slice(1));
let index = Math.max(0, PLACES.findIndex((e) => e.id === location.hash.slice(1)));
let first = null;
if (renderer) try { first = PLACES[index].create(); } catch (error) { console.error(error); }

if (!first) {
  toggle.hidden = true; $('menu').hidden = true; $('sound').hidden = true;
  showText(asText ? '' : 'This device can’t show the animated version, so here is the same walk to read.');
} else {
  let place = first; let busy = false;
  const camera = createCamera();
  const overlay = createOverlay($('panel'));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const buttons = [...document.querySelectorAll('[data-dir]')];
  let state = { x: place.start, facing: 1 };
  let target = null; let shown; let camX = place.start; let lost = false; let study = 0;

  const input = createInput(canvas, {
    buttons,
    onJump(dir) {
      if (place.overview) { if (dir < 0) travel(index - 1, -1); return; }
      const to = nextTarget(target ?? state.x, dir, place.stops, place.bounds);
      // already at the edge: go straight through to the next era
      if (Math.abs(to - state.x) < 0.1) { const go = crossing(state, dir, place.bounds, index, PLACES.length); if (go) travel(index + go, go); } else target = to;
    },
  });
  // On wide screens the walker keeps right of centre, clear of the fact panel.
  let aside = 0; let half = 10;
  let space = null; let goalSpace = null; let checked = 0; // see free()
  const resize = () => {
    space = goalSpace = null;
    renderer.resize(innerWidth, innerHeight);
    const panelRight = (innerWidth >= 1100 ? 550 : Math.min(480, innerWidth * 0.46 + 28)) / innerWidth;
    half = halfWidth(renderer.aspect);
    aside = innerWidth > 640 ? Math.max((panelRight - 0.5) * 2 * half + 1.1, 1) : 0;
  };
  addEventListener('resize', resize);
  resize();

  toggle.addEventListener('click', () => {
    if (document.body.classList.contains('reading')) { document.body.classList.remove('reading'); readLabel(); $('era').textContent = PLACES[index].title; } else { showText(); scrollTo(0, 0); }
  });
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault(); lost = true; toggle.hidden = true; $('menu').hidden = true;
    showText('The animation stopped working on this device, so here is the same walk to read.');
  });

  const hint = $('hint'); const veil = $('veil'); const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  const guesses = new Map(); const tallyBar = createTally($('tally'), facts.find((f) => f.id === 'warming-now').claim);
  const modes = new Map(); let swap = null; const seenBar = createSeen($('seen'), REMOVALS, readyKey());
  let townNow = null;
  const town = createTownPlay({ meters: $('meters'), dialog: $('rules'), facts: TOWN.factIds.map((id) => facts.find((f) => f.id === id)), onShow: (y) => { townNow = y; if (place.overview) place.show(y); }, reduced: () => reduced.matches, onAgain: () => travel(0, 1) });
  const menuButton = $('chapters'); const menuList = $('chapter-list');
  const openMenu = (open) => { menuList.hidden = !open; menuButton.setAttribute('aria-expanded', String(open)); };
  menuList.append(...CHAPTERS.map((c) => { const li = document.createElement('li'); const b = Object.assign(document.createElement('button'), { type: 'button', textContent: `${c.n}. ${c.title}` }); b.addEventListener('click', () => { openMenu(false); if (document.body.classList.contains('reading')) { const h = $(`chapter-${c.n}`); h.scrollIntoView(); h.focus({ preventScroll: true }); return; } menuButton.focus(); if (PLACES[index].chapter !== c.n) travel(c.at, 1); }); li.append(b); return li; }));
  menuButton.addEventListener('click', () => openMenu(menuList.hidden));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menuList.hidden) { openMenu(false); menuButton.focus(); } });
  addEventListener('pointerdown', (e) => { if (!e.target.closest?.('#menu')) openMenu(false); });
  const timeline = createTimeline($('years'), ERAS, (i) => { if (i !== index) travel(i, 1); });
  function arrive() {
    space = goalSpace = null;
    const era = PLACES[index]; const fair = era.chapter === 2; const made = era.chapter === 3; const inTown = !!place.overview; document.body.classList.toggle('town', inTown); $('meters').hidden = !inTown; document.body.classList.toggle('fair', fair || made || inTown); document.body.classList.toggle('made', made); $('years').hidden = fair || made || inTown; $('tally').hidden = !fair; $('seen').hidden = !made; if (!document.body.classList.contains('reading')) $('era').textContent = era.title; hint.textContent = index ? era.hint : `${era.hint} Tap the arrows to walk on.`; hint.hidden = false;
    shown = undefined; overlay.hide(); if (fair) { tallyBar.set(guesses); for (const id of guesses.keys()) place.reveal(id, true); } else if (made) { seenBar.set(modes); for (const [id, m] of modes) place.setMode(id, m, true); } else if (!inTown) timeline.set(index); $('progress').textContent = '';
    camera.clearViewOffset(); camera.aspect = 0; if (inTown) { hint.hidden = true; town.refresh(); overlay.show(town.card); }
  }
  arrive();
  addEventListener('hashchange', () => { const i = PLACES.findIndex((e) => e.id === location.hash.slice(1)); if (i >= 0 && i !== index) travel(i, 1); });
  /** Fades out, swaps the scene, fades in. way: 1 enters from the start, -1 from the end. */
  async function travel(to, way) {
    if (busy || lost) return;
    const stretch = document.body.classList.contains('reading') ? undefined : betweenFor(index, to); // the page about the years in between
    busy = true; target = null; veil.textContent = stretch ? '' : PLACES[to].title; veil.classList.add('on'); await wait(FADE);
    // if an era cannot be built, the visitor gets the text version, never a dark screen
    let next; try { next = PLACES[to].create(); } catch (error) { console.error(error); }
    if (!next) { veil.classList.remove('on'); busy = false; return showText('This part of the walk did not load, so here is the same walk to read.'); }
    place.dispose(); index = to; place = next;
    state = way > 0 ? { x: place.start, facing: 1 } : { x: place.bounds.max - 1, facing: -1 }; camX = state.x - aside;
    history.replaceState(null, '', index ? `#${PLACES[index].id}` : location.pathname + location.search);
    arrive(); draw(0);
    if (stretch) { await openBetween($('between'), stretch, PLACES[to].title, facts); veil.textContent = PLACES[to].title; }
    await wait(FADE); veil.classList.remove('on'); busy = false;
    // the card that held the focus is gone: put it on the title, not nowhere
    if (!document.activeElement || document.activeElement === document.body) $('era').focus({ preventScroll: true });
  }
  function showStop(key) {
    if (key === 'summary') return overlay.show(summaryCard(guesses, () => travel(index + 1, 1)));
    if (key === 'swaps') return overlay.show(swapSummary(() => travel(index + 1, 1)));
    const fact = facts.find((f) => f.id === key); const g = guessFor(key);
    if (key === 'fossil-share') return overlay.show(entranceCard(fact));
    const r = removalFor(key);
    if (r) {
      swap = swapCard(r, fact, { mode: modes.get(key), onMode(m) { modes.set(key, m); place.setMode(key, m, reduced.matches); seenBar.set(modes); }, onPart: (id) => place.point(key, id) });
      return overlay.show(swap);
    }
    if (!g) overlay.showFact(fact);
    else if (guesses.has(key)) overlay.show(answerCard(g, guesses.get(key), fact));
    else overlay.show(questionCard(g, (guess) => {
      guesses.set(key, guess); place.reveal(key, reduced.matches); tallyBar.set(guesses); showStop(key);
      document.querySelector('#panel [tabindex="-1"]').focus({ preventScroll: true });
    }));
  }
  // Tapping something in chapter 3 opens it on the card, or walks to it.
  let pressed = null;
  canvas.addEventListener('pointerdown', (e) => { pressed = [e.clientX, e.clientY]; });
  canvas.addEventListener('click', (e) => {
    if (busy || !place.pick || !pressed || Math.hypot(e.clientX - pressed[0], e.clientY - pressed[1]) > 8) return;
    const hit = place.pick((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2, camera); if (!hit) return;
    if (hit.factId === shown && swap) { swap.openPart(hit.id); place.point(hit.factId, hit.id); } else target = place.stops.find((s) => s.factId === hit.factId).x;
  });
  /** The first and last places have nowhere further to go: say so on the button. */
  function ends() {
    const { min, max } = place.bounds;
    buttons.forEach((b) => b.setAttribute('aria-disabled', String(b.dataset.dir < 0 ? index === 0 && !place.overview && state.x <= min + 0.05 : index === PLACES.length - 1 && (place.overview || state.x >= max - 0.05))));
  }
  function present() {
    ends(); if (place.overview) { document.body.classList.remove('has-fact'); return; }
    const near = place.stops.find((s) => Math.abs(s.x - state.x) < NEAR);
    document.body.classList.toggle('has-fact', !!near);
    const key = near && (near.factId ?? near.kind);
    if (key === shown) return;
    shown = key; swap = null; place.point?.();
    if (near) { showStop(key); hint.hidden = true; } else overlay.hide();
    const where = near ? (place.stops.length > 1 ? `Stop ${place.stops.indexOf(near) + 1} of ${place.stops.length}` : 'Stop') : '';
    // screen readers hear where they are and the headline; the card itself is there to read
    const said = Object.assign(document.createElement('span'), { className: 'sr', textContent: near ? `: ${$('panel').querySelector('h2')?.textContent ?? ''}` : '' }); $('progress').replaceChildren(where, said);
  }

  // The fact panel stops where the timeline begins, whatever their sizes.
  new ResizeObserver(([entry]) => document.documentElement.style.setProperty('--timeline', `${Math.round(entry.borderBoxSize[0].blockSize)}px`)).observe($('timeline'));
  const intro = $('intro');
  if (!known) intro.showModal?.();
  $('start').addEventListener('click', () => intro.close());
  $('start-text').addEventListener('click', () => { intro.close(); if (!document.body.classList.contains('reading')) toggle.click(); });

  const sound = createSound({ button: $('sound'), listen() {
    if (lost || intro.open || document.body.classList.contains('reading')) return null;
    const { min, max } = place.bounds; const id = PLACES[index].id;
    return { ...hear(id, { x: state.x, along: (state.x - min) / (max - min), rain: place.day.rain, movers: place.movers, people: place.movers.people.filter((p) => p.visible).map((p) => ({ x: p.position.x, child: p.userData.folk === 'child' })), part: (key) => place.parts?.get(key)?.at ?? 1, town: townNow }), mood: moodFor(id, townNow) };
  } });

  /** The part of the window the panels leave free, for the view over the town. Glides when a panel changes size. */
  function free(dt) {
    checked -= dt;
    if (!goalSpace || !space || checked <= 0) {
      checked = 200; const p = $('panel').getBoundingClientRect(); const bar = $('timeline').getBoundingClientRect(); const top = $('menu').getBoundingClientRect().bottom + 6; const phone = innerWidth <= 640;
      goalSpace = phone ? { x: 0, y: p.bottom + 8, w: innerWidth, h: Math.max(120, bar.top - p.bottom - 16) } : { x: p.right + 8, y: top, w: Math.max(160, innerWidth - p.right - 16), h: Math.max(120, bar.top - top - 8) };
    }
    const f = !space || reduced.matches ? 1 : Math.min(1, dt / 260); space = Object.fromEntries(Object.keys(goalSpace).map((k) => [k, (space?.[k] ?? goalSpace[k]) + (goalSpace[k] - (space?.[k] ?? goalSpace[k])) * f])); return space;
  }

  function draw(dt) {
    place.update(state, dt, { camX, half, still: reduced.matches });
    if (place.overview) place.aim(camera, innerWidth, innerHeight, free(dt)); else aimCamera(camera, camX, renderer.aspect, study);
    renderer.render(place.scene, camera, place.look);
  }
  const perf = { frames: 0, since: performance.now() }; if (import.meta.env.DEV) window.__perf = perf;
  let last = performance.now(); let ticked = last; let pace = 1000 / 60; // pace: the screen's own frame time, smoothed
  function frame(now) {
    if (lost) return;
    pace += (Math.min(50, now - ticked) - pace) * 0.1; ticked = now; if (skipFrame(now - last, pace)) { requestAnimationFrame(frame); return; }
    const raw = now - last; const dt = safeDt(raw); last = now; sound.tick(raw);
    if (!document.body.classList.contains('reading') && !busy) {
      let dir = place.overview ? 0 : input.direction(); if (place.overview) { target = null; town.tick(raw < 1000 ? raw : 0); }
      if (dir) target = null;
      else if (target !== null) {
        dir = Math.sign(target - state.x);
        if (reduced.matches) { state = { x: target, facing: dir || 1 }; target = null; }
      }
      const next = step(state, reduced.matches && target === null && !input.direction() ? 0 : dir, dt, place.bounds);
      if (target !== null && (target - state.x) * (target - next.x) <= 0) { next.x = target; target = null; }
      state = next;
      const go = crossing(state, dir, place.bounds, index, PLACES.length); if (go) travel(index + go, go);
      if (reduced.matches) {
        // No gliding: the view stays put and cuts to the next part of the lane, like turning a page.
        const page = Math.min(6, half); const near = place.stops.find((s) => Math.abs(s.x - state.x) < NEAR);
        camX = (near ? near.x : Math.round(state.x / page) * page) - aside;
      } else camX += (state.x - aside + state.facing * 0.5 - camX) * Math.min(1, dt / 420);
      const goal = (swap || shown === 'fossil-trend') && innerWidth <= 640 && renderer.aspect < 0.8 ? 1 : 0; study = reduced.matches ? goal : study + (goal - study) * Math.min(1, dt / 350);
      draw(dt);
      renderer.watch(raw);
      present();
      perf.frames++;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  if (import.meta.env.DEV) {
    window.__scene = {
      travel, get state() { return { ...state, era: PLACES[index].id, busy, camX, quality: renderer.quality, calls: renderer.info.render.calls }; },
      town, go(x) { state = { x, facing: 1 }; camX = x - aside + 0.5; },
      /** Average milliseconds to draw one frame, waiting for the graphics chip to finish. */
      cost(n = 40, wait = true) {
        const g = canvas.getContext('webgl2'); const px = new Uint8Array(4); const t = performance.now();
        for (let i = 0; i < n; i++) { draw(16); if (wait) g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); }
        return (performance.now() - t) / n;
      },
      picture() { draw(16); return canvas.toDataURL('image/webp', 0.9); },
      /** What one frame draws: calls and triangles over all passes, and what the graphics chip holds. */
      count() { const i = renderer.info; i.autoReset = false; i.reset(); draw(16); const r = { calls: i.render.calls, triangles: i.render.triangles, geometries: i.memory.geometries, textures: i.memory.textures, programs: i.programs.length, w: canvas.width, h: canvas.height }; i.autoReset = true; return r; },
    };
  }
}
