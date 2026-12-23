import { Px, rng } from './px.js';
import { PALETTE, rgb } from './palette.js';

export const DENSITY = 24; // texture pixels per world unit
const RGB = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, rgb(v)]));
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; // written out: this runs for every pixel of every ground

const hash = (x, y) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y) {
  const xi = Math.floor(x); const yi = Math.floor(y); let u = x - xi; let v = y - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  return (hash(xi, yi) * (1 - u) + hash(xi + 1, yi) * u) * (1 - v) + (hash(xi, yi + 1) * (1 - u) + hash(xi + 1, yi + 1) * u) * v;
}

/** Fill every pixel from a function returning a palette name or an rgb triple. */
export function paint(w, h, fn) {
  const p = new Px(w, h); const d = p.data; let i = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
    const c = fn(x, y); if (!c) continue;
    const q = typeof c === 'string' ? RGB[c] : c; d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; d[i + 3] = 255;
  }
  return p;
}

// Late-autumn grass: tired greens going brown.
const GRASS = [mix(RGB.leaf0, RGB.earth0, 0.35), mix(RGB.leaf1, RGB.earth1, 0.35), mix(RGB.leaf2, RGB.thatch0, 0.55), mix(RGB.thatch1, RGB.stone2, 0.2)];
/** Healthy grass, for the later eras. */
export const LUSH = [mix(RGB.leaf1, RGB.leaf2, 0.2), RGB.leaf2, mix(RGB.leaf2, RGB.leaf3, 0.8), RGB.leaf4];
const MIDS = new Map(); // the middle green of each ramp, worked out once
/** Grass colour at a pixel: soft patches, broken by short upright blades. */
function grass(x, y, ramp = GRASS) {
  const GRASS = ramp; let grassMid = MIDS.get(ramp); if (!grassMid) MIDS.set(ramp, grassMid = mix(GRASS[1], GRASS[2], 0.45));
  const patch = noise(x / 74, y / 50) * 0.65 + noise(x / 21, y / 17) * 0.35;
  const base = patch < 0.4 ? mix(GRASS[1], grassMid, patch / 0.4) : mix(grassMid, GRASS[2], (patch - 0.4) / 0.6);
  const blade = hash(x, y >> 2); const tip = (y & 3) === 0;
  if (blade < 0.1) return mix(base, GRASS[0], 0.55);
  if (blade > 0.9) return mix(base, GRASS[3], tip ? 0.7 : 0.35);
  return hash(x, y) < 0.25 ? mix(base, GRASS[1], 0.3) : base;
}
export const grassTile = (ramp) => paint(256, 256, (x, y) => grass(x, y, ramp));
/** Ground for the later eras. fn gets the spot and the grass colour, and returns the colour to use. */
export const paintGround = (area, ramp, fn) => paint(area.w * DENSITY, area.h * DENSITY, (px, py) => fn({ x: area.x + px / DENSITY, z: area.z + py / DENSITY, px, py, grain: hash(px, py), soft: noise(px / 9, py / 7), base: grass(px, py, ramp) }));
/** Laid stones or slabs, for use inside paintGround. */
export function slabs(px, py, bw, bh, tones, gap) {
  const row = Math.floor(py / bh); const off = row & 1 ? bw >> 1 : 0; const lx = (px + off) % bw; const ly = py % bh;
  if (!lx || !ly) return tone(gap); const r = hash(Math.floor((px + off) / bw), row); const c = tone(tones[Math.floor(r * tones.length)]);
  return ly === 1 ? mix(c, [255, 246, 220], 0.12) : hash(px, py) < 0.12 ? mix(c, tone(gap), 0.3) : c;
}
export const tone = (c) => (typeof c === 'string' ? RGB[c] : c);
export const blend = (a, b, t) => mix(tone(a), tone(b), Math.min(1, Math.max(0, t)));

export const PATH = { near: 1.35, far: -1.35 };
export const streamX = (z) => 19.7 + Math.sin(z * 0.33 + 0.4) * 0.75;

/** The painted lane, field, stream banks and worn ground around each building. */
export function groundMap(x0, z0, w, h, worn) {
  const D = DENSITY; const dirt = [RGB.earth0, mix(RGB.earth1, RGB.stone0, 0.25), mix(RGB.earth2, RGB.stone1, 0.25), mix(RGB.earth3, RGB.stone2, 0.4)]; // wet mud
  return paint(w * D, h * D, (px, py) => {
    const x = x0 + px / D; const z = z0 + py / D;
    let c = grass(px, py); const n = hash(px, py); const soft = noise(px / 9, py / 7);
    // ploughed field
    if (x > 28.2 && x < 37.4 && z < -2.6 && z > -8.6) {
      const e = Math.min(x - 28.2, 37.4 - x, -2.6 - z, z + 8.6) + (soft - 0.5) * 0.5;
      if (e > 0) { const f = (((z + soft * 0.06) * 2.2) % 1 + 1) % 1; c = mix(RGB.earth1, f < 0.35 ? RGB.earth0 : f < 0.7 ? RGB.earth2 : RGB.earth3, 0.75); if (n < 0.08) c = RGB.earth0; if (e < 0.12) c = mix(c, GRASS[1], 0.5); }
    }
    // worn earth by doors and walls
    for (const o of worn) {
      const dx = Math.max(0, Math.abs(x - o.x) - o.w / 2); const dz = Math.max(0, Math.abs(z - o.z) - o.d / 2);
      const e = Math.hypot(dx, dz) + (soft - 0.5) * 0.5;
      if (e < 0.55) c = mix(c, n < 0.2 ? dirt[0] : dirt[1], e < 0.3 ? 0.8 : 0.4);
    }
    // the lane
    const wob = (noise(px / 26, 3) - 0.5) * 0.5 + (soft - 0.5) * 0.36; const half = 1.35 + wob;
    if (Math.abs(z) < half) {
      const e = half - Math.abs(z);
      const rut = Math.abs(Math.abs(z + (noise(px / 60, 9) - 0.5) * 0.3) - 0.62);
      let t = 0.62 + (noise(px / 13, py / 6) - 0.5) * 0.55 - (rut < 0.17 ? 0.5 : rut < 0.26 ? -0.2 : 0);
      t = Math.min(1, Math.max(0, t));
      c = t < 0.5 ? mix(dirt[0], dirt[1], t * 2) : mix(dirt[1], dirt[2], (t - 0.5) * 2);
      if (n < 0.06) c = mix(c, dirt[0], 0.6); else if (n > 0.955) c = mix(c, dirt[3], 0.6);
      const sx = px >> 2; const sy = Math.floor(py / 3);
      if (hash(sx, sy + 900) > 0.965) c = (py % 3 === 2 ? RGB.earth1 : (px & 3) === 3 ? RGB.stone1 : py % 3 === 0 ? RGB.stone3 : RGB.stone2);
      if (e < 0.16) c = mix(c, GRASS[0], 0.32); if (e < 0.4 && hash(px, py >> 2) > 0.86) c = GRASS[1];
      if (z > 0 && Math.abs(Math.abs(x % 1.4) - 0.7) < 0.02) c = mix(c, dirt[0], 0.12);
    }
    // stream banks and bed
    const s = Math.abs(x - streamX(z)) + (soft - 0.5) * 0.24;
    if (s < 1.42) c = s > 1.2 ? mix(c, RGB.earth1, 0.45) : s > 0.98 ? (n < 0.3 ? RGB.stone1 : RGB.earth1) : n < 0.35 ? RGB.stone0 : RGB.earth0;
    return c;
  });
}

const plankLine = (y, k) => y % k === k - 1;
/** Where water stands in the ruts. Painted separately so it can mirror the sky. */
export const puddleMap = (x0, w, h) => paint(w * DENSITY, h * DENSITY, (px, py) => {
  const x = x0 + px / DENSITY; const z = py / DENSITY - h / 2; if (Math.abs(x - streamX(0)) < 2.6) return null;
  const rut = Math.abs(Math.abs(z + (noise(px / 60, 9) - 0.5) * 0.3) - 0.62); const v = noise(px / 30 + 11, py / 15) * 0.75 + noise(px / 8, py / 5) * 0.25 - rut * 0.75;
  return v < 0.52 ? null : v < 0.545 ? 'stone0' : hash(px >> 2, py) > 0.93 ? 'white' : 'stone3';
});
/** Drifting ground mist: soft, see-through patches. */
export function mistArt() {
  const w = 128; const h = 24; const p = paint(w, h, () => 'white');
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const edge = Math.min(1, Math.min(x, w - x) / 26) * Math.sin((y / h) * Math.PI); p.data[(y * w + x) * 4 + 3] = 255 * edge * Math.min(1, Math.max(0, noise(x / 17, y / 9) * 1.3 - 0.2)); }
  return p;
}

export const wood = (tone = 0) => paint(48, 48, (x, y) => {
  const t = [['earth0', 'earth1', 'earth2'], ['earth1', 'earth2', 'earth3'], ['earth2', 'earth3', 'earth4']][tone].map((n) => RGB[n]);
  const g = noise(x / 14, y * 1.3); if (plankLine(y, 12)) return t[0];
  return g < 0.32 ? mix(t[0], t[1], 0.6) : g > 0.72 ? mix(t[1], t[2], 0.7) : t[1];
});
export const barkTex = () => paint(24, 48, (x, y) => { const g = noise(x / 2.2, y / 9); return g < 0.35 ? 'earth0' : g > 0.7 ? 'earth2' : 'earth1'; });

/** Rubble or squared stone with mortar and lit upper edges. */
export function stone({ w = 96, h = 96, bw = 14, bh = 8, tones = ['stone1', 'stone2', 'stone3'], mortar = 'stone0' } = {}) {
  const T = tones.map((n) => RGB[n]); const M = RGB[mortar];
  return paint(w, h, (x, y) => {
    const row = Math.floor(y / bh); const off = row & 1 ? bw >> 1 : 0; const cx = Math.floor((x + off) / bw) % Math.ceil(w / bw);
    const lx = (x + off) % bw; const ly = y % bh; const r = hash(cx, row);
    if (lx === 0 || ly === bh - 1) return mix(M, T[0], 0.25);
    let c = r < 0.25 ? mix(T[0], T[1], 0.45) : r > 0.8 ? mix(T[1], T[2], 0.6) : T[1];
    if (ly === 0) c = mix(c, T[2], 0.45); if (ly === bh - 2 || lx === bw - 1) c = mix(c, T[0], 0.55);
    return hash(x, y) < 0.1 ? mix(c, T[0], 0.4) : c;
  });
}

/** Thatch: layered straw with darker courses. */
export const thatch = () => paint(192, 96, (x, y) => {
  const T = [RGB.earth0, mix(RGB.thatch0, RGB.stone0, 0.3), mix(RGB.thatch1, RGB.stone1, 0.4), mix(RGB.thatch2, RGB.stone2, 0.35)]; // old, weathered straw
  const course = (y + Math.floor(noise(x / 7, 2) * 5)) % 24; const s = hash(x, Math.floor(y / 7) + (x % 3)); const g = noise(x / 2, y / 11);
  let c = mix(T[1], T[2], g); if (s < 0.17) c = mix(c, T[0], 0.65); else if (s > 0.86) c = mix(c, T[3], 0.75);
  if (course < 3) c = mix(c, T[0], 0.62); else if (course < 6) c = mix(c, T[3], 0.25);
  const rot = noise(x / 13 + 3, y / 9 + 8); if (rot > 0.83) c = x % 4 === 0 ? RGB.earth1 : RGB.ink; else if (rot > 0.75) c = mix(c, RGB.earth0, 0.6); // rotted through
  return c;
});
export const slate = () => stone({ w: 80, h: 72, bw: 10, bh: 6, tones: ['night', 'dusk', 'stone1'], mortar: 'ink' });
export const strawBall = () => paint(96, 96, (x, y) => { const s = hash(x, y >> 3); return s < 0.2 ? 'thatch0' : s < 0.45 ? 'thatch1' : s > 0.85 ? 'thatch3' : 'thatch2'; });
export const logEnd = () => { const p = new Px(16, 16); return p.disc(7.5, 7.5, 8, 'earth1').disc(7.5, 7.5, 6, 'earth4').disc(7.5, 7.5, 4.2, 'earth3').disc(7.5, 7.5, 3, 'earth4').disc(7.5, 7.5, 1.2, 'earth3'); };

const plaster = (x, y, dark) => {
  const g = noise(x / 11, y / 8) * 0.7 + hash(x, y) * 0.3; const T = dark ? [RGB.earth1, mix(RGB.earth2, RGB.stone1, 0.25), RGB.earth3] : [mix(RGB.earth3, RGB.stone1, 0.4), mix(RGB.earth4, RGB.stone2, 0.45), mix(RGB.cream, RGB.stone3, 0.55)];
  return g < 0.36 ? mix(T[0], T[1], 0.5) : g > 0.72 ? mix(T[1], T[2], 0.6) : T[1];
};
/** A plastered wall with a timber frame. Windows and doors are separate 3D pieces. */
export function wall(wu, hu, { poor = false, braces = true, gable = false } = {}) {
  const w = Math.round(wu * DENSITY); const h = Math.round(hu * DENSITY); const B = ['earth0', 'earth1', 'earth2'].map((n) => RGB[n]);
  return paint(w, h, (x, y) => {
    let c = plaster(x, y, poor);
    if (y < 7) c = mix(c, RGB.earth1, 0.5 * (1 - y / 9)); // shade under the eaves
    if (h - y < 24) c = mix(c, RGB.earth0, 0.6 * (1 - (h - y) / 24) + (hash(x, y) < 0.15 ? 0.2 : 0)); // splashed mud and damp
    if (noise(x / 5, y / 40 + 3) > 0.74) c = mix(c, RGB.earth1, 0.35); // water stains
    const gone = noise(x / 9 + 7, y / 7); if (gone > (poor ? 0.72 : 0.8)) return y % 4 === 0 ? B[1] : x % 5 === 0 ? B[2] : RGB.earth0; if (gone > (poor ? 0.68 : 0.77)) c = mix(c, RGB.earth0, 0.45);
    if (poor) return c;
    const step = w / Math.max(2, Math.round(wu / 1.25)); const m = x % step; const post = m < 4 || w - x <= 4;
    const mid = Math.abs(y - h * 0.5) < 2.5; const top = y < 4;
    let brace = false;
    if (braces && !gable) { const i = Math.floor(x / step); if (i % 3 === 0 && y > h * 0.5) brace = Math.abs(m - ((y - h * 0.5) / (h * 0.5)) * step) < 2.4; }
    if (post || mid || top || brace) { const e = post ? m : y % 5; return mix(e < 1 ? B[2] : e > 3 ? B[0] : B[1], B[0], hash(x >> 1, y >> 2) < 0.2 ? 0.4 : 0); }
    return c;
  });
}
export function door(poor = false) {
  return paint(24, 44, (x, y) => {
    if (x < 2 || x > 21 || y < 2) return 'earth0'; if (y === 10 || y === 11 || y === 34 || y === 35) return x < 15 ? 'stone0' : 'earth1';
    if ((x === 17 || x === 18) && (y === 22 || y === 23)) return 'amber'; if (x % 5 === 1) return 'earth0';
    const g = noise(x * 1.1, y / 8); return poor ? (g < 0.5 ? 'earth1' : 'earth2') : g < 0.35 ? 'earth1' : g > 0.72 ? 'earth3' : 'earth2';
  });
}
export const windowFrame = ([edge, face, light] = ['earth0', 'earth2', 'earth3']) => { const p = new Px(26, 24); p.rect(0, 0, 26, 24, edge).rect(1, 1, 24, 22, face).rect(1, 1, 24, 1, light).rect(3, 3, 20, 18, edge); for (const x of [4, 14]) for (const y of [4, 13]) p.rect(x, y, 8, 7, [0, 0, 0], 0); return clear(p, [[4, 4, 8, 7], [14, 4, 8, 7], [4, 13, 8, 7], [14, 13, 8, 7]]); };
export const boards = () => { const p = new Px(28, 26); for (const [y, t] of [[1, 1], [7, -1], [13, 1], [19, 0]]) for (let x = 0; x < 28; x++) { const o = y + Math.round((x / 28) * t * 2); p.rect(x, o, 1, 5, noise(x / 6, y) > 0.5 ? 'earth1' : 'thatch0').set(x, o + 4, 'ink').set(x, o, 'earth3'); if (x === 2 || x === 25) p.set(x, o + 2, 'stone2'); } return p; };
export function archWindow() {
  const p = new Px(22, 46); const inside = (x, y, m) => (y >= 11 ? Math.abs(x - 10.5) < 10.5 - m : Math.hypot(x - 10.5, y - 11) < 10.5 - m);
  for (let y = 0; y < 46; y++) for (let x = 0; x < 22; x++) if (inside(x, y, 0)) p.set(x, y, y < 11 ? 'stone3' : x < 11 ? 'stone2' : 'stone1');
  const holes = []; for (let y = 0; y < 43; y++) for (let x = 0; x < 22; x++) if (inside(x, y, 4)) { if (x === 10 || x === 11 || y % 11 === 10 || (x + y) % 9 === 0) p.set(x, y, 'ink'); else holes.push([x, y, 1, 1]); }
  return clear(p, holes);
}
export const stainedGlass = () => paint(22, 46, (x, y) => ['plum', 'blue', 'rose', 'amber', 'sky1'][(hash(Math.floor((x + y) / 5), Math.floor((x - y + 60) / 6)) * 5) | 0]);
function clear(p, rects) { for (const [x, y, w, h] of rects) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) p.data[((y + j) * p.w + x + i) * 4 + 3] = 0; return p; }

/** One clump of leaves. Several, facing outward, make a tree crown. */
export function leaves(seed, warm = false, lush = false) {
  const rand = rng(seed); const p = new Px(52, 46);
  const T = lush ? (warm ? ['earth2', 'thatch1', 'thatch2', 'amber', 'thatch3'] : ['leaf1', 'leaf2', 'leaf2', 'leaf3', 'leaf4']) : warm ? ['earth0', 'earth1', 'earth2', 'thatch0', 'thatch1'] : ['ink', 'leaf0', 'leaf1', 'leaf1', 'leaf2'];
  const spots = Array.from({ length: 230 }, () => { const a = rand() * 6.3; const r = Math.sqrt(rand()); return [26 + Math.cos(a) * r * 21, 23 + Math.sin(a) * r * 18, r]; }).sort((q, r) => (q[1] - r[1]) * 0.4 + (r[2] - q[2]) * 14);
  spots.forEach(([x, y], i) => {
    const l = i / spots.length + (rand() - 0.5) * 0.4 + (23 - y) / 60; const c = T[Math.max(0, Math.min(4, Math.round(l * 4)))];
    const [dx, dy] = rand() < 0.5 ? [1, 1] : [-1, 1];
    p.rect(x | 0, y | 0, 3, 2, c).set((x | 0) + (dx > 0 ? 3 : -1), (y | 0) + dy, c).set((x | 0) + 1, (y | 0) - 1, c);
  });
  return p;
}
export function blades(seed, [root, low, mid, tip] = ['leaf0', 'thatch0', 'thatch1', 'thatch2']) {
  const rand = rng(seed); const p = new Px(24, 18);
  for (let i = 0; i < 15; i++) { const x = 3 + rand() * 18; const h = 6 + rand() * 10; const lean = (rand() - 0.5) * 7; for (let t = 0; t <= 1; t += 0.04) { const c = t > 0.85 ? tip : t > 0.4 ? mid : low; p.set(x + lean * t * t, 17 - h * t, c); if (t < 0.4) p.set(x + 1 + lean * t * t, 17 - h * t, root); } }
  return p;
}
export function flower(c) { const p = new Px(9, 15); p.line(4, 5, 4, 14, 'leaf2').set(3, 10, 'leaf3').set(5, 9, 'leaf3').rect(3, 1, 3, 5, c).rect(2, 2, 5, 3, c).rect(4, 3, 1, 1, c === 'amber' ? 'earth2' : 'amber'); return p; }
export function cloudArt(seed) {
  const rand = rng(seed); const w = 150; const p = new Px(w, 52); const bumps = Array.from({ length: 16 }, () => { const x = 18 + rand() * (w - 36); return [x, 36, 6 + (1 - Math.abs(x / w - 0.5) * 2) * (9 + rand() * 13)]; });
  for (const [x, y, r] of bumps) p.disc(x | 0, y, r, 'sky3', r * 0.8); for (const [x, y, r] of bumps) p.disc((x - 1) | 0, y - 2, r * 0.9, 'white', r * 0.72);
  for (let y = 41; y < 52; y++) for (let x = 0; x < w; x++) p.data[(y * w + x) * 4 + 3] = 0;
  return p;
}
export const softPuff = () => { const p = new Px(16, 16); return p.disc(8, 8, 7, 'stone2').disc(7, 7, 5, 'stone3').disc(6, 6, 3, 'white'); };
export const sailCloth = () => { const p = new Px(26, 92); for (let y = 0; y < 92; y += 1) for (let x = 0; x < 26; x++) { if (y % 10 < 2 || x < 3 || x > 23 || x === 12) p.set(x, y, 'earth2'); else if (x > 3) p.set(x, y, hash(x, y) < 0.15 ? 'earth4' : 'cream'); } return p; };
export function markerArt() { const p = new Px(15, 15); for (let y = 0; y < 15; y++) { const h = 7 - Math.abs(y - 7); p.rect(7 - h, y, h * 2 + 1, 1, y < 7 ? 'white' : 'amber'); if (h > 2) p.rect(7, y, h - 1, 1, y < 7 ? 'amber' : 'coral'); } return p; }
