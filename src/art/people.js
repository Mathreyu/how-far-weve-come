import { Px, rng } from './px.js';
import { PALETTE, rgb } from './palette.js';

// Colour ramps: dark, middle, light.
const R = {
  skin: ['earth2', 'earth4', 'cream'], hair: ['earth0', 'earth1', 'earth2'], blond: ['thatch1', 'thatch2', 'thatch3'],
  blue: ['night', 'blue', 'sky1'], red: ['earth1', 'red', 'coral'], brown: ['earth0', 'earth1', 'earth2'], tan: ['earth2', 'earth3', 'earth4'],
  plum: ['dusk', 'plum', 'rose'], straw: ['thatch0', 'thatch2', 'thatch3'], linen: ['stone2', 'cream', 'white'], olive: ['leaf0', 'leaf1', 'leaf2'], soot: ['ink', 'stone0', 'stone1'], grey: ['stone0', 'stone1', 'stone2'], sack: ['earth1', 'thatch0', 'earth3'], hide: ['earth0', 'earth1', 'thatch0'], rag: ['stone1', 'stone2', 'stone3'],
  denim: ['night', 'sky0', 'sky1'], amber: ['earth3', 'amber', 'cream'], coral: ['red', 'coral', 'amber'], leaf: ['leaf1', 'leaf2', 'leaf3'], mint: ['sky1', 'sky3', 'white'], sky: ['sky0', 'sky1', 'sky2'], skinTan: ['earth1', 'earth3', 'earth4'], skinDark: ['earth0', 'earth1', 'earth2'], boot: ['ink', 'earth0', 'earth1'],
};

function ell(p, cx, cy, rx, ry, ramp) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const nx = (x - cx) / rx; const ny = (y - cy) / ry;
    if (nx * nx + ny * ny > 1) continue;
    const l = -nx * 0.6 - ny * 0.75;
    p.set(x, y, ramp[l > 0.42 ? 2 : l < -0.38 ? 0 : 1]);
  }
}
/** A limb: a thick line shaded across its width. */
function limb(p, x0, y0, x1, y1, w, ramp) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) * 2;
  for (let i = 0; i <= n; i++) {
    const x = Math.round(x0 + ((x1 - x0) * i) / n); const y = Math.round(y0 + ((y1 - y0) * i) / n);
    for (let j = 0; j < w; j++) p.set(x + j, y, ramp[j === 0 ? 2 : j < w - 1 ? 1 : 0]);
  }
}

/** Patches, holes and a frayed hem on worn-out clothes. Leaves faces and hands alone. */
function wear(p, ramp, seed, top, hem) {
  const rand = rng(seed); const cloth = ramp.map((n) => rgb(PALETTE[n]).join());
  const isCloth = (x, y) => { if (!p.alpha(x, y)) return false; const i = (y * p.w + x) * 4; return cloth.includes([p.data[i], p.data[i + 1], p.data[i + 2]].join()); };
  for (let k = 0; k < 4; k++) {
    const x0 = Math.floor(p.w * 0.28 + rand() * p.w * 0.32); const y0 = Math.floor(top + rand() * (hem - top - 5)); const c = ['earth3', 'stone1', 'thatch0', 'earth1'][k];
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if (isCloth(x0 + x, y0 + y)) p.set(x0 + x, y0 + y, (x === 0 || y === 3) && (x + y) % 2 ? 'ink' : c);
  }
  for (let x = 0; x < p.w; x++) { const cut = Math.floor(rand() * 4); for (let y = hem - cut; y <= hem; y++) if (isCloth(x, y)) p.data[(y * p.w + x) * 4 + 3] = 0; }
}
/** Bends a figure forward from the hips under a load. */
function bend(p, amount, hip = 34) {
  const q = new Px(p.w + 26, p.h);
  for (let y = 0; y < p.h; y++) { const up = Math.max(0, hip - y); const dy = Math.round(up * amount * 0.42); const dx = Math.round(up * amount) + 13; for (let x = 0; x < p.w; x++) { const i = (y * p.w + x) * 4; if (p.data[i + 3]) q.set(x + dx, y + dy, [p.data[i], p.data[i + 1], p.data[i + 2]]); } }
  return q;
}
function sticks(p, cx, cy, seed = 4) {
  const rand = rng(seed);
  for (let i = 0; i < 34; i++) { const o = (rand() - 0.5) * 11; const l = 13 + rand() * 8; const k = (rand() - 0.5) * 5; p.line(cx - l, cy + o + 5 + k, cx + l, cy + o - 5 - k, ['earth0', 'earth1', 'earth2', 'thatch0', 'earth3'][i % 5]); }
  for (const d of [-6, 6]) p.line(cx + d - 1, cy - 7 - d * 0.4, cx + d + 1, cy + 7 - d * 0.4, 'thatch2');
}

export const WALK_FRAMES = 8;

/** frame 0 stands; 1-8 is the walk cycle. Faces right. */
export function person({ coat = 'blue', legs = 'brown', hat = 'brown', hair = 'hair', scarf = 'red', skirt = false, bonnet = false, carry = null, pose = null, frame = 0, ragged = 0, stoop = 0, skin = 'skin', cap = false, mop = false, apron = true, short = false } = {}) {
  let p = new Px(44, 50);
  const t = ((frame - 1) / WALK_FRAMES) * Math.PI * 2;
  const stride = frame ? Math.sin(t) : 0;
  const up = frame ? Math.round(Math.abs(Math.cos(t)) * 1.4) : 0;
  const y = 4 - up; const cx = 21;
  const C = R[coat];

  // far arm
  if (!pose) limb(p, cx + 1, y + 21, cx + 3 + stride * 4, y + 30, 3, [C[0], C[0], C[0]]);
  if (!skirt) {
    const leg = (s, ramp, hip) => {
      const lift = frame ? Math.max(0, Math.cos(t + (s < 0 ? Math.PI : 0))) * 3 : 0;
      const fx = cx + hip + (frame ? s * stride * 6 : 0); const fy = 45 - lift;
      limb(p, cx + hip, y + 32, fx, fy - 4, 4, ramp);
      limb(p, fx, fy - 5, fx, fy, 4, R.boot); p.rect(fx, fy, 6, 2, 'ink').rect(fx + 1, fy - 1, 4, 1, 'earth1');
    };
    leg(-1, [R[legs][0], R[legs][0], R[legs][0]], 1); leg(1, R[legs], -2);
  } else {
    p.rect(cx - 3, 44, 5, 3, 'ink').rect(cx + 2, 44, 5, 3, 'ink');
    if (short) for (const x of [-3, 2]) p.rect(cx + x, y + 36, 4, 9, R[skin][x < 0 ? 0 : 1]);
    for (let j = 0; j < (short ? 9 : 16); j++) {
      const h = 6 + j * 0.42; const yy = y + 29 + j;
      for (let i = Math.round(-h); i <= h; i++) { const f = Math.sin(i * 1.25 + j * 0.12); p.set(cx + i, yy, C[i < -h * 0.35 && f > -0.2 ? 2 : f < -0.55 || i > h * 0.5 ? 0 : 1]); }
    }
    for (let i = -10; i <= 10; i++) if (p.alpha(cx + i, y + 43)) p.set(cx + i, y + 43, C[0]);
    if (carry !== 'baby' && apron) for (let j = 0; j < 13; j++) p.rect(cx - 1, y + 30 + j, 6, 1, ragged ? (j % 5 === 4 ? 'stone1' : 'stone2') : j > 10 ? 'stone2' : 'cream').set(cx + 4, y + 30 + j, ragged ? 'stone1' : 'stone3');
  }
  // torso and coat tails
  for (let j = 0; j < (skirt ? 12 : 18); j++) {
    const h = (skirt ? 5.5 : 6) + (j > 11 ? (j - 11) * 0.35 : 0) - (j < 2 ? 1.5 - j * 0.7 : 0);
    for (let i = Math.round(-h); i <= h; i++) p.set(cx + i, y + 19 + j, C[i < -h * 0.45 ? 2 : i > h * 0.42 ? 0 : 1]);
  }
  if (!skirt) {
    p.rect(cx + 2, y + 21, 1, 15, C[0]);
    for (const j of [23, 27, 31]) p.set(cx + 3, y + j, 'amber');
    for (let i = -6; i <= 6; i++) p.set(cx + i, y + 30, 'earth0');
    p.rect(cx + 1, y + 30, 2, 1, 'amber');
  }
  // head
  ell(p, cx + 1, y + 11, 7, 7.2, R[skin]);
  p.rect(cx + 5, y + 11, 1, 3, 'ink').set(cx + 5, y + 11, 'earth1').rect(cx + 8, y + 12, 1, 2, R[skin][1]).rect(cx + 3, y + 15, 2, 1, 'coral').rect(cx + 6, y + 16, 2, 1, 'earth2');
  const H = R[hair];
  for (let j = 0; j < 12; j++) p.rect(cx - 6, y + 5 + j, j < 5 ? 5 : 4 - (j > 9 ? 1 : 0), 1, H[1]).set(cx - 6 + (j % 3), y + 5 + j, H[2]).set(cx - 3, y + 5 + j, H[0]);
  p.rect(cx - 1, y + 5, 7, 2, H[1]).set(cx + 5, y + 7, H[1]);
  if (mop) { ell(p, cx, y + 6, 7.4, 4, H); p.rect(cx + 5, y + 7, 3, 1, H[1]); }
  // neckcloth
  if (scarf) { ell(p, cx + 1, y + 19, 6, 2.4, R[scarf]); if (!skirt) limb(p, cx - 5, y + 19, cx - 8 - stride * 1.5, y + 25, 3, R[scarf]); }
  if (bonnet) {
    ell(p, cx - 1, y + 8, 7.6, 7, ragged ? R.rag : R.linen);
    ell(p, cx + 3, y + 12, 5, 5.2, R.skin);
    p.rect(cx + 5, y + 11, 1, 3, 'ink').rect(cx + 3, y + 15, 2, 1, 'coral').rect(cx + 6, y + 16, 1, 1, 'earth2').rect(cx + 1, y + 6, 6, 1, ragged ? 'stone3' : 'white').rect(cx, y + 7, 7, 1, 'stone3');
  } else if (cap) {
    const B = R[hat]; ell(p, cx, y + 5, 7.6, 3.4, B); p.rect(cx + 5, y + 7, 6, 1, 'ink').rect(cx + 5, y + 6, 5, 1, B[1]);
  } else if (hat) {
    const B = R[hat];
    ell(p, cx + 1, y + 2, 5.6, 4.4, B);
    ell(p, cx + 1, y + 6, 11, 2.2, B); p.rect(cx - 4, y + 4, 11, 1, 'earth0').rect(cx - 4, y + 3, 11, 1, scarf ? R[scarf][1] : 'earth0');
  }
  // near arm
  if (pose === 'axe-up') { limb(p, cx - 2, y + 21, cx + 6, y + 13, 4, C); limb(p, cx + 7, y + 13, cx + 12, y - 1, 2, ['earth1', 'earth3', 'earth4']); p.rect(cx + 9, y - 3, 8, 6, 'stone1').rect(cx + 15, y - 3, 2, 6, 'white').rect(cx + 6, y + 11, 4, 3, 'earth4'); }
  else if (pose === 'axe-down') { limb(p, cx - 2, y + 21, cx + 6, y + 27, 4, C); limb(p, cx + 7, y + 28, cx + 16, y + 35, 2, ['earth1', 'earth3', 'earth4']); p.rect(cx + 14, y + 33, 6, 6, 'stone1').rect(cx + 14, y + 38, 6, 1, 'white').rect(cx + 6, y + 27, 4, 3, 'earth4'); }
  else if (pose === 'reach') { limb(p, cx - 1, y + 21, cx + 8, y + 26, 4, C); p.rect(cx + 10, y + 26, 4, 3, 'earth4'); }
  else if (carry === 'baby') { ell(p, cx + 6, y + 25, 7, 3.6, R.linen); ell(p, cx + 11, y + 22, 3, 3, R.skin); limb(p, cx - 2, y + 21, cx + 3, y + 27, 4, C); p.rect(cx + 4, y + 27, 4, 2, 'earth4'); }
  else { limb(p, cx - 2, y + 21, cx - 2 - stride * 5, y + 30, 4, C); p.rect(cx - 2 - stride * 5, y + 31, 4, 3, R[skin][1]); }
  if (carry === 'cane') { limb(p, cx + 2, y + 22, cx + 9, y + 28, 3, C); p.rect(cx + 11, y + 28, 3, 3, R[skin][1]).line(cx + 12, y + 28, cx + 13, 46, 'earth1'); }
  if (carry === 'bag') p.rect(cx - 5 - stride * 5, y + 34, 9, 8, 'red').rect(cx - 5 - stride * 5, y + 34, 9, 1, 'coral').rect(cx - 2 - stride * 5, y + 33, 3, 1, 'earth1');
  if (carry === 'satchel') { p.line(cx - 4, y + 19, cx + 5, y + 31, 'earth1'); p.rect(cx - 10, y + 27, 7, 7, 'earth2').rect(cx - 10, y + 27, 7, 3, 'earth3').set(cx - 7, y + 30, 'amber').rect(cx - 10, y + 33, 7, 1, 'earth1'); }
  if (ragged) wear(p, C, ragged, y + 20, skirt ? 44 : y + 36);
  if (carry === 'yoke') { p.rect(1, y + 20, 42, 2, 'earth2').rect(1, y + 21, 42, 1, 'earth0'); for (const x of [2, 37]) { p.rect(x + 2, y + 22, 1, 9, 'thatch1').rect(x, y + 31, 6, 7, 'earth2').rect(x, y + 31, 6, 1, 'sky2').rect(x, y + 34, 6, 1, 'stone0').rect(x + 5, y + 32, 1, 6, 'earth0'); } }
  if (stoop) p = bend(p, stoop);
  if (carry === 'sticks') sticks(p, 24, 20);
  return Object.assign(p.outline('ink'), { folk: 'adult' });
}

/** Someone sitting or kneeling on the ground, wrapped against the cold. */
export function huddle({ wrap = 'soot', hood = 'grey', bowl = false, reach = false, seed = 1 } = {}) {
  const p = new Px(38, 34); const W = R[wrap];
  ell(p, 16, 25, 12, 8, W); ell(p, 17, 18, 8, 9, W); for (let i = 0; i < 4; i++) p.line(10 + i * 4, 18, 7 + i * 6, 31, W[0]);
  wear(p, W, seed, 16, 32);
  ell(p, 20, 9, 7, 7.4, R[hood]); ell(p, 23, 11, 4, 4.6, R.skin); p.rect(25, 11, 1, 2, 'ink').rect(24, 14, 2, 1, 'earth2').rect(17, 15, 8, 3, R[hood][0]);
  if (reach) { limb(p, 20, 19, 28, 20, 3, W); p.rect(30, 19, 4, 3, 'earth4'); } else p.rect(22, 21, 5, 3, 'earth4');
  if (bowl) p.rect(29, 28, 8, 3, 'earth2').rect(30, 31, 6, 1, 'earth0').rect(30, 28, 6, 1, 'earth0');
  return Object.assign(p.outline('ink'), { folk: 'adult' });
}
export function crow(peck = false) {
  const p = new Px(17, 13); const y = peck ? 3 : 0; ell(p, 7, 7, 5, 3.2, ['ink', 'night', 'stone0']); p.line(1, 8, 4, 6, 'ink').line(0, 9, 4, 7, 'ink').disc(12, 3 + y * 1.6, 2.2, 'ink').rect(14, 3 + y * 1.6, 2, 1, 'stone1').set(12, 2 + y * 1.6, 'stone2').rect(6, 10, 1, 2, 'stone0').rect(9, 10, 1, 2, 'stone0'); return p;
}

export function child({ dress = 'tan', hair = 'blond', ragged = 0, sticksOn = false, skin = 'skin' } = {}) {
  const p = new Px(26, 34); const cx = 12; const C = R[dress];
  p.rect(cx - 3, 27, 3, 5, 'earth4').rect(cx + 2, 27, 3, 5, 'earth3').rect(cx - 3, 31, 4, 2, 'earth1').rect(cx + 2, 31, 4, 2, 'earth1');
  for (let j = 0; j < 13; j++) { const h = 3.6 + j * 0.26; for (let i = Math.round(-h); i <= h; i++) p.set(cx + i, 16 + j, C[i < -h * 0.4 ? 2 : i > h * 0.45 ? 0 : 1]); }
  p.rect(cx + 2, 23, 3, 3, 'rose').rect(cx + 2, 23, 3, 1, 'coral');
  ell(p, cx + 1, 10, 6, 6, R[skin]);
  ell(p, cx - 1, 7, 6, 4.6, R[hair]); for (let j = 0; j < 7; j++) p.rect(cx - 6, 7 + j, 3, 1, R[hair][j % 2]);
  p.rect(cx + 4, 10, 1, 2, 'ink').rect(cx + 2, 13, 2, 1, 'coral');
  limb(p, cx - 2, 18, cx - 3, 23, 3, C); p.rect(cx - 3, 24, 3, 2, 'earth4');
  if (ragged) { wear(p, C, ragged, 16, 28); p.rect(cx - 3, 31, 4, 2, 'earth4').rect(cx + 2, 31, 4, 2, 'earth3').set(cx + 4, 12, 'earth3').set(cx + 5, 13, 'earth2'); }
  if (sticksOn) for (let i = 0; i < 9; i++) p.line(cx - 6, 21 + (i % 4), cx + 11, 18 + (i % 5), ['earth0', 'earth2', 'thatch0'][i % 3]);
  return Object.assign(p.outline('ink'), { folk: 'child' });
}

export function ox() {
  const p = new Px(84, 52); const O = ['earth0', 'earth1', 'earth2'];
  for (const [x, c] of [[17, 0], [50, 0]]) limb(p, x, 28, x + 1, 48, 5, [O[c], O[c], 'earth0']);
  ell(p, 34, 19, 26, 10, O); ell(p, 50, 17, 11, 11, O); ell(p, 12, 16, 6, 6, O);
  for (let i = 0; i < 6; i++) { const x = 25 + i * 4; p.line(x, 14, x - 2, 26, 'earth0').line(x + 1, 14, x - 1, 25, 'earth3'); } // an underfed animal: ribs show
  for (const x of [11, 44]) { limb(p, x, 28, x, 48, 6, O); p.rect(x, 48, 7, 2, 'ink'); }
  ell(p, 66, 17, 9, 8, O); ell(p, 73, 21, 5, 5, ['earth3', 'earth4', 'cream']); p.rect(76, 20, 1, 2, 'earth0').rect(67, 14, 2, 2, 'ink');
  p.line(62, 10, 58, 3, 'cream').line(63, 10, 59, 3, 'stone3').line(68, 9, 73, 3, 'white').line(69, 9, 74, 3, 'cream').rect(57, 11, 5, 3, 'earth1');
  p.rect(53, 6, 5, 22, 'thatch0').rect(53, 6, 2, 22, 'thatch2'); p.line(9, 18, 5, 34, 'earth1').line(10, 18, 6, 34, 'earth1').rect(4, 34, 4, 5, 'earth0');
  for (let i = 0; i < 40; i++) p.line(54, 20, 4, 30, 'thatch0');
  return p.outline('ink');
}

export function sheep() {
  const p = new Px(32, 24); const W = ['stone1', 'stone2', 'stone3'];
  for (const x of [8, 12, 19, 22]) p.rect(x, 16, 2, 6, 'ink');
  ell(p, 15, 11, 11, 7, W); for (const [x, y] of [[7, 8], [12, 5], [18, 5], [22, 9], [9, 13], [18, 14]]) ell(p, x, y, 4, 3.4, W);
  ell(p, 26, 9, 4, 4.4, ['ink', 'stone0', 'stone1']); p.rect(27, 8, 1, 1, 'white').rect(22, 6, 3, 2, 'stone0');
  return p.outline('stone0');
}
