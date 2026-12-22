import { rng } from '../art/px.js';

/**
 * Every sound is made here from noise and simple tones: no recordings, nothing to download.
 * Works on a live AudioContext or an OfflineAudioContext, which the sound check uses.
 */
export const LOUD = 0.85; // the volume of everything together
const MUSIC = 0.6;
// Steady sounds. noise or tones, then filters [type, hertz, sharpness], then wobbles [times a second, how much].
const BEDS = {
  wind: { noise: 'brown', filters: [['bandpass', 340, 0.6]], gain: 0.34, wobble: [[0.07, 0.5], [0.19, 0.25]] },
  leaves: { noise: 'pink', filters: [['bandpass', 2600, 0.5]], gain: 0.085, wobble: [[0.11, 0.5], [0.31, 0.3]] },
  rain: { noise: 'pink', filters: [['highpass', 900, 0.4], ['lowpass', 6500, 0.4]], gain: 0.13, wobble: [[0.13, 0.15]] },
  stream: { noise: 'pink', filters: [['bandpass', 1050, 0.8]], gain: 0.2, wobble: [[2.3, 0.18], [3.7, 0.14], [0.4, 0.15]] },
  gush: { noise: 'pink', filters: [['lowpass', 1300, 0.4]], gain: 0.13, wobble: [[0.5, 0.12]] },
  fire: { noise: 'brown', filters: [['bandpass', 300, 0.5]], gain: 0.32, wobble: [[1.7, 0.2], [4.1, 0.15]] },
  furnace: { noise: 'brown', filters: [['lowpass', 300, 0.5]], gain: 0.17, wobble: [[0.9, 0.15]] },
  gas: { noise: 'pink', filters: [['bandpass', 3400, 0.6]], gain: 0.055, wobble: [[0.6, 0.1]] },
  cars: { noise: 'brown', filters: [['bandpass', 420, 0.5]], gain: 0.27, wobble: [[0.23, 0.15]] },
  crowd: { noise: 'pink', filters: [['bandpass', 480, 1.6]], gain: 0.3, wobble: [[2.9, 0.25], [4.3, 0.2], [0.35, 0.25]] },
  blades: { noise: 'pink', filters: [['bandpass', 520, 0.8]], gain: 0.18, wobble: [[0.75, 0.75]] },
  train: { noise: 'pink', filters: [['bandpass', 640, 0.7]], gain: 0.34, wobble: [[3.2, 0.75]] },
  works: { noise: 'brown', filters: [['bandpass', 300, 0.8]], gain: 0.4, wobble: [[1.5, 0.7]] },
  hum: { tones: [['sine', 120, 0.6], ['sine', 240, 0.4], ['sine', 360, 0.12]], filters: [['lowpass', 500, 0.3]], gain: 0.022, wobble: [[0.17, 0.12]] },
  tractor: { tones: [['sawtooth', 58, 0.7], ['sawtooth', 87.5, 0.4]], filters: [['lowpass', 380, 0.7]], gain: 0.06, wobble: [[9.5, 0.55]] },
};
// Now and then. every: seconds between them, on average, at full level.
const CALLS = { birds: { every: 2.6 }, crows: { every: 9 }, sheep: { every: 5.5 }, crickets: { every: 1.1 }, bell: { every: 11 }, fire: { every: 0.16, play: 'crackle' }, chatter: { every: 1.35 } };
const hertz = (midi) => 440 * 2 ** ((midi - 69) / 12);

export function createSynth(ctx, seed = 1) {
  const rand = rng(seed); const between = (a, b) => a + rand() * (b - a);
  const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
  const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -16; limit.ratio.value = 6; limit.connect(ctx.destination);
  const master = gain(0, limit); const world = gain(1, master); const music = gain(MUSIC, master);
  const wave = (hz, depth, param) => { const o = ctx.createOscillator(); o.frequency.value = hz; o.connect(gain(depth, param)); o.start(); };
  const buffer = (seconds, channels, fill) => { const b = ctx.createBuffer(channels, Math.ceil(seconds * ctx.sampleRate), ctx.sampleRate); for (let c = 0; c < channels; c++) fill(b.getChannelData(c)); return b; };
  // a soft, large room, for the music and for distant calls
  const room = ctx.createConvolver(); room.buffer = buffer(2.8, 2, (d) => { let low = 0; for (let i = 0; i < d.length; i++) { low += ((rand() * 2 - 1) - low) * 0.35; d[i] = low * (1 - i / d.length) ** 3; } }); room.connect(gain(0.5, master));
  // an old tape: each side of the synths is delayed by a slightly wandering time, which bends the pitch a little
  const tape = gain(1, music); [[-0.7, 0.31], [0.7, 0.43]].forEach(([side, hz]) => { const d = ctx.createDelay(0.1); d.delayTime.value = 0.022; wave(hz, 0.0022, d.delayTime); wave(hz * 11, 0.00006, d.delayTime); const pan = ctx.createStereoPanner?.(); tape.connect(d); if (pan) { pan.pan.value = side; d.connect(pan); pan.connect(music); } else d.connect(music); });
  const echo = ctx.createDelay(2); echo.delayTime.value = 0.6; const again = gain(0.42, echo); const dull = ctx.createBiquadFilter(); dull.type = 'lowpass'; dull.frequency.value = 2200; echo.connect(dull); dull.connect(again); dull.connect(gain(0.6, tape));
  const colours = {};
  /** A few seconds of noise whose end runs smoothly into its start. */
  const noise = (colour) => (colours[colour] ??= buffer(6, 1, (d) => {
    let a = 0; let b = 0; let c = 0; const raw = new Float32Array(d.length + 4096);
    for (let i = 0; i < raw.length; i++) { const w = rand() * 2 - 1; if (colour === 'brown') { a = (a + 0.02 * w) / 1.02; raw[i] = a * 3.5; } else { a = 0.99765 * a + w * 0.099; b = 0.963 * b + w * 0.2965; c = 0.57 * c + w * 1.0527; raw[i] = (a + b + c + w * 0.1848) * 0.16; } }
    for (let i = 0; i < d.length; i++) { const k = Math.min(1, i / 4096); d[i] = raw[i] * Math.sqrt(k) + (k < 1 ? raw[d.length + i] * Math.sqrt(1 - k) : 0); }
  }));

  const beds = {}; const levels = {}; const rates = {}; const next = {}; let mood = null; let bar = 0; let barAt = null; let lastNote = 2;
  function bed(id) {
    const s = BEDS[id]; const level = gain(0, world); let to = gain(1 / (1 + s.wobble.reduce((n, [, d]) => n + d, 0)), level); const amp = to;
    for (const [hz, depth] of s.wobble) { const o = ctx.createOscillator(); o.frequency.value = hz; o.connect(gain(depth * amp.gain.value, amp.gain)); o.start(); }
    for (const [type, hz, q] of [...s.filters].reverse()) { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = hz; f.Q.value = q; f.connect(to); to = f; }
    if (s.noise) { const n = ctx.createBufferSource(); n.buffer = noise(s.noise); n.loop = true; n.connect(to); n.start(0, rand() * 5); }
    for (const [type, hz, v] of s.tones ?? []) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = hz; o.connect(gain(v, to)); o.start(); }
    return level;
  }
  /** A tone that rises and fades, freed when it ends. */
  function tone(at, { type = 'sine', from, to = from, secs, loud, attack = 0.01, out, wet = 0, wide = 0.6 }) {
    const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(from, at); if (to !== from) o.frequency.exponentialRampToValueAtTime(to, at + secs);
    g.gain.value = 0; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + attack); // silent until it starts, or it clicks
    g.gain.exponentialRampToValueAtTime(0.0001, at + secs); g.gain.setValueAtTime(0, at + secs);
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null; let end = g; if (pan) { pan.pan.value = between(-wide, wide); g.connect(pan); end = pan; }
    o.connect(g); end.connect(out); if (wet) end.connect(gain(wet, room)); o.start(at); o.stop(at + secs + 0.02); return o;
  }
  function burst(at, { colour = 'pink', type = 'bandpass', hz, q = 1, secs, loud, out = world, wet = 0 }) {
    const n = ctx.createBufferSource(); const f = ctx.createBiquadFilter(); const g = ctx.createGain(); n.buffer = noise(colour); f.type = type; f.frequency.value = hz; f.Q.value = q;
    g.gain.value = 0; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.003 + secs); n.connect(f); f.connect(g); g.connect(out); if (wet) g.connect(gain(wet, room)); n.start(at, rand() * 5, secs + 0.03);
  }
  /** A throat: a buzz shaped by two resonances, as in a voice or a bleat. */
  function voice(at, { hz, to = hz, secs, shapes, loud, attack = 0.03, shake = 0, pan: side = 0, wet = 0.3 }) {
    const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(hz, at); o.frequency.linearRampToValueAtTime(to, at + secs);
    g.gain.value = 0; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + attack); g.gain.setValueAtTime(loud, at + secs * 0.55); g.gain.linearRampToValueAtTime(0, at + secs);
    for (const [f, q, v] of shapes) { const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; o.connect(b); b.connect(gain(v, g)); }
    if (shake) { const w = ctx.createOscillator(); w.frequency.value = 7.5; w.connect(gain(shake, o.frequency)); w.start(at); w.stop(at + secs + 0.02); }
    let end = g; if (ctx.createStereoPanner) { end = ctx.createStereoPanner(); end.pan.value = side; g.connect(end); } end.connect(world); end.connect(gain(wet, room)); o.start(at); o.stop(at + secs + 0.02);
  }
  let kids = 0; let turn = 0;
  const VOWELS = [[700, 1150], [420, 1900], [320, 2150], [500, 950], [360, 800], [560, 1650]];
  const PLAY = {
    // one person says something, in no language; the next one answers from the other side
    chatter(at, v) {
      const child = rand() < kids; const base = child ? between(290, 350) : turn++ % 2 ? between(185, 225) : between(105, 135); const side = (turn % 2 ? 1 : -1) * between(0.15, 0.5); const n = 3 + Math.floor(rand() * 6); const asks = rand() < 0.3; let t = at;
      for (let i = 0; i < n; i++) {
        const [a, b] = VOWELS[Math.floor(rand() * VOWELS.length)]; const k = child ? 1.2 : 1; const secs = between(0.11, 0.2) * (i === n - 1 ? 1.5 : 1); const fall = 1.12 - (0.24 * i) / n + (asks && i === n - 1 ? 0.3 : 0); const hz = base * fall * between(0.95, 1.05);
        voice(t, { hz, to: hz * (asks && i === n - 1 ? 1.2 : 0.94), secs, shapes: [[a * k, 5, 1], [b * k, 7, 0.5]], loud: 0.36 * v * between(0.7, 1), pan: side }); if (rand() < 0.25) burst(t - 0.03 > at ? t - 0.03 : at, { type: 'highpass', hz: 4200, secs: 0.05, loud: 0.012 * v });
        t += secs + (rand() < 0.15 ? 0.14 : 0.015);
      }
    },
    birds(at, v) { const base = between(2300, 3900); const n = 2 + Math.floor(rand() * 4); const up = rand() < 0.5 ? 1.25 : 0.8; for (let i = 0; i < n; i++) tone(at + i * between(0.11, 0.17), { from: base * between(0.94, 1.06), to: base * up, secs: between(0.06, 0.12), loud: 0.06 * v, out: world, wet: 0.35 }); },
    crows(at, v) { const n = 2 + Math.floor(rand() * 2); for (let i = 0; i < n; i++) { tone(at + i * 0.42, { type: 'sawtooth', from: 620, to: 430, secs: 0.26, loud: 0.028 * v, attack: 0.03, out: world, wet: 0.5 }); burst(at + i * 0.42, { hz: 1300, q: 1.5, secs: 0.24, loud: 0.1 * v }); } },
    sheep(at, v) { const hz = between(260, 380); for (let i = 0; i < (rand() < 0.35 ? 2 : 1); i++) voice(at + i * 1.15, { hz: hz * 1.08, to: hz * 0.9, secs: between(0.65, 0.95), shapes: [[820, 4, 1], [1900, 6, 0.6]], loud: 0.22 * v, attack: 0.06, shake: 22, pan: between(-0.4, 0.4), wet: 0.5 }); },
    crickets(at, v) { const hz = between(3900, 4500); for (let i = 0; i < 3; i++) tone(at + i * 0.055, { from: hz, secs: 0.045, loud: 0.018 * v, attack: 0.012, out: world }); },
    bell(at, v) { for (const [k, l, s] of [[1, 1, 4.5], [2, 0.5, 3.2], [2.4, 0.35, 2.4], [3, 0.2, 1.8]]) tone(at, { from: 262 * k, secs: s, loud: 0.034 * l * v, out: world, wet: 0.5 }); },
    crackle(at, v) { burst(at, { hz: between(1400, 4200), q: 2, secs: between(0.012, 0.05), loud: between(0.12, 0.6) * v, wet: 0.15 }); if (rand() < 0.14) burst(at + 0.01, { hz: between(500, 900), q: 1.5, secs: 0.09, loud: 0.5 * v, wet: 0.2 }); },
  };
  /** One bar of music, in eight steps. */
  function musicBar(at) {
    const { pace, bright, beat, busy, scale } = mood; const chord = mood.chords[bar % mood.chords.length]; const [root, ...upper] = chord; const eighth = pace / 8; const lazy = 0.12 * eighth; const step = (i) => at + i * eighth + (i % 2 ? lazy : 0); bar++; echo.delayTime.setTargetAtTime(eighth * 3, at, 0.3);
    // warm synth chords that open and close like a slow breath
    const f = ctx.createBiquadFilter(); const g = ctx.createGain(); f.type = 'lowpass'; f.Q.value = 0.8; f.frequency.setValueAtTime(bright * 0.55, at); f.frequency.linearRampToValueAtTime(bright, at + pace * 0.5); f.frequency.linearRampToValueAtTime(bright * 0.5, at + pace * 1.2);
    g.gain.value = 0; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.011, at + pace * 0.22); g.gain.setValueAtTime(0.011, at + pace * 0.85); g.gain.linearRampToValueAtTime(0, at + pace * 1.25); f.connect(g); g.connect(tape); g.connect(gain(0.5, room));
    for (const note of upper) for (const off of [-9, 8]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hertz(note); o.detune.value = off; o.connect(f); o.start(at); o.stop(at + pace * 1.25 + 0.05); }
    // electric piano: the chord, gently rolled, then a lighter answer
    const keys = (when, loud) => upper.forEach((note, i) => { const hz = hertz(note); const t = when + i * 0.022; tone(t, { from: hz, secs: 2.2, loud, attack: 0.006, out: tape, wet: 0.35, wide: 0.3 }); tone(t, { from: hz * 2, secs: 1, loud: loud * 0.3, attack: 0.004, out: tape, wide: 0.3 }); tone(t, { from: hz * 7, secs: 0.16, loud: loud * 0.07, attack: 0.002, out: tape, wide: 0.3 }); });
    keys(step(0), 0.024); if (busy > 0.25) keys(step(rand() < 0.5 ? 3 : 5), 0.013);
    // round bass, with an octave above so small speakers carry it
    for (const [i, up, long, v] of [[0, 0, 2.6, 1], [3, 0, 1.6, 0.6 * Math.min(1, beat * 2)], [6, 12, 1.4, 0.5 * beat]]) if (v > 0.05) { const hz = hertz(root + up); const secs = long * eighth * 1.6; tone(step(i), { from: hz, secs, loud: 0.06 * v, attack: 0.03, out: music, wide: 0 }); tone(step(i), { type: 'triangle', from: hz * 2, secs: secs * 0.8, loud: 0.02 * v, attack: 0.03, out: music, wide: 0 }); }
    // bells that wander up and down the scale and echo away
    for (let i = 0; i < 8; i++) { if (rand() > busy * (i % 2 ? 1.1 : 0.8)) continue;
      lastNote = Math.min(scale.length - 1, Math.max(0, lastNote + Math.round(between(-2.4, 2.4)))); const hz = hertz(scale[lastNote]); const loud = between(0.016, 0.03);
      for (const out of [tape, echo]) { tone(step(i), { from: hz, secs: 1.1, loud, attack: 0.004, out, wet: 0.4 }); tone(step(i), { from: hz * 3, secs: 0.35, loud: loud * 0.16, attack: 0.003, out }); }
    }
    // a soft, slow beat, as if heard from the next room
    if (beat > 0.05) {
      for (const [i, v] of [[0, 1], [5, 0.55]]) tone(step(i), { from: 125, to: 48, secs: 0.24, loud: 0.12 * v * beat, attack: 0.003, out: music, wide: 0 });
      for (const i of [2, 6]) { burst(step(i), { hz: 1500, q: 0.6, secs: 0.17, loud: 0.09 * beat, out: music, wet: 0.7 }); tone(step(i), { type: 'triangle', from: 215, to: 170, secs: 0.11, loud: 0.03 * beat, attack: 0.002, out: music, wet: 0.5, wide: 0 }); }
      for (let i = 0; i < 8; i++) burst(step(i), { type: 'highpass', hz: 6500, q: 0.5, secs: i % 4 === 3 ? 0.11 : 0.045, loud: (i % 2 ? 0.035 : 0.022) * beat, out: music });
    }
  }
  return {
    /** Sets how loud each sound should be, 0 to 1. They glide there over about a second. */
    set(to, at = ctx.currentTime) {
      for (const id of Object.keys(BEDS)) { const v = to[id] ?? 0; const was = levels[id] ?? 0; if (v === was || (v && Math.abs(v - was) < 0.004)) continue; beds[id] ??= bed(id); beds[id].gain.setTargetAtTime(v * BEDS[id].gain, at, 0.4); levels[id] = v; }
      for (const id of Object.keys(CALLS)) rates[id] = to[id] ?? 0;
    },
    mood(to) { mood = to; },
    /** The share of children among those talking, 0 to 1. */
    kids(share) { kids = share; },
    /** Plans the calls and the music that start before a moment. Call it often, a little ahead. */
    plan(until, from = ctx.currentTime) {
      for (const [id, c] of Object.entries(CALLS)) {
        const v = rates[id] ?? 0; if (v < 0.03) { next[id] = null; continue; }
        next[id] ??= from + rand() * c.every * 0.4; if (next[id] < from) next[id] = from + rand() * 0.5;
        while (next[id] < until) { PLAY[c.play ?? id](next[id], v); next[id] += (c.every * between(0.4, 1.6)) / Math.max(0.25, v); }
      }
      if (!mood) return; if (barAt === null || barAt < from) barAt = from + 0.1;
      while (barAt < until) { musicBar(barAt); barAt += mood.pace; }
    },
    chop(v, at = ctx.currentTime) { if (v < 0.03) return; burst(at, { hz: 1500, q: 0.8, secs: 0.05, loud: 0.3 * v }); tone(at, { type: 'triangle', from: 210, to: 95, secs: 0.12, loud: 0.1 * v, attack: 0.002, out: world, wet: 0.5 }); },
    volume(v, secs = 1, at = ctx.currentTime) { master.gain.cancelScheduledValues(at); master.gain.setTargetAtTime(v * LOUD, at, secs / 3); },
  };
}
