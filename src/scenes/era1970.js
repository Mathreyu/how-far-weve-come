import * as THREE from 'three';
import * as S from '../art/surfaces.js';
import { child, person } from '../art/people.js';
import { rng } from '../art/px.js';
import { box, surface } from '../engine/materials.js';
import * as B from './build.js';
import * as M from './modern.js';
import { createStage } from './stage.js';
import { addTerrain, hillAt } from './terrain.js';

const bounds = { min: 1, max: 33 };
const stops = [{ x: 6, factId: 'price-of-light' }, { x: 14, factId: 'famine-forecast' }, { x: 22, factId: 'fertilizer' }];
const AREA = { x: -14, z: -16, w: 62, h: 25 };
const FIELD = { x0: 17.4, x1: 40, z0: -9.2, z1: -2.7 };
const DRIVE = 9.2;

const DAY = [
  { at: 0, top: '#4f9ac9', mid: '#a5d3dd', low: '#f2ecc9', glow: '#ffe2a0', disc: [-0.25, 0.16], sunAt: [-8, 11, 8], sun: '#ffeec4', power: 3.7, sky: '#b9d8ee', earth: '#87804f', fill: 1.75, fog: '#cfe2dc', lamp: 0, lift: '#2b4a78', shafts: 0.05, rain: 0, mist: 0, vivid: 1.2 },
  { at: 0.6, top: '#4a93c6', mid: '#a9d2d6', low: '#fbe8b8', glow: '#ffe0a0', disc: [0.15, 0.2], sunAt: [5, 12, 8], sun: '#fff0c8', power: 3.8, sky: '#b6d5ec', earth: '#8a8050', fill: 1.7, fog: '#d8e2cc', lamp: 0, lift: '#2f4a78', shafts: 0.04, rain: 0, mist: 0, vivid: 1.22 },
  { at: 1, top: '#5d86b4', mid: '#dcbfa0', low: '#ffc66e', glow: '#ffb050', disc: [0.26, 0.07], sunAt: [11, 7, 7], sun: '#ffc678', power: 3.5, sky: '#a8b2d2', earth: '#7d6844', fill: 1.5, fog: '#efca94', lamp: 0.7, lift: '#41407c', shafts: 0.2, rain: 0, mist: 0.1, vivid: 1.2 },
];

function ground({ x, z, px, py, grain, soft, base }) {
  if (Math.abs(z) < 1.3) return S.blend(S.slabs(px, py, 36, 63, ['stone3', 'stone3', 'stone2'], 'stone1'), 'cream', 0.3);
  if (z >= 1.3 && z < 1.5) return 'stone2';
  if (z >= 1.5 && z < 6) { if (Math.abs(z - 3.45) < 0.07 && px % 60 < 34) return 'cream'; return S.blend('stone0', 'stone1', 0.35 + (grain - 0.5) * 0.3 + soft * 0.2); }
  if (z < 0 && Math.abs(x - DRIVE) < 1.25 && z > -5) return S.blend('stone2', 'stone3', soft);
  if (x > FIELD.x0 && x < FIELD.x1 && z > FIELD.z0 && z < FIELD.z1) return ((z * 1.55) % 1 + 1) % 1 < 0.45 ? 'earth1' : S.blend('earth2', 'earth1', soft);
  return base;
}

export const createEra1970 = () => createStage({
  day: DAY, bounds, stops, start: 2, fog: [34, 150], shaftsAt: [2, 16, 30], hero: { hat: null, mop: true, coat: 'coral', scarf: null, carry: 'satchel' }, kitOptions: { frame: ['stone2', 'white', 'white'], glow: '#ffd08a', shine: 1.7 },
  build(stage) {
    const { scene, kit, place, chimney, cast, stroller, onUpdate } = stage; M.modernise(kit);
    addTerrain(scene, AREA, S.paintGround(AREA, S.LUSH, ground), { middle: 16, ramp: S.LUSH });
    const tiles = surface(S.stone({ w: 80, h: 72, bw: 10, bh: 6, tones: ['earth1', 'earth2', 'red'], mortar: 'earth0' })); kit.chimney = M.brick();

    const home = (x, wall, door, extra = {}) => { const g = place(M.house(kit, { w: 6, d: 3.8, h: 2.55, rise: 1.45, wall: M.paint(wall), roofing: tiles, door, doorAt: 0.5, chimney: 2, windows: [[-0.95, 1, 'lit'], [2, 1, 'lit']], ...extra }), x, -5.4); M.glazing(kit, g, { x: -2, y: 0.75, z: 1.9, cols: 2, rows: 1, cw: 14, ch: 24, frame: 'white' });
      // a television aerial on every roof
      g.add(box(0.06, 1.5, 0.06, kit.iron, { x: -1.4, y: 3.9 })); for (const [i, y] of [4.9, 5.1, 5.3].entries()) g.add(box(1 - i * 0.2, 0.05, 0.05, kit.iron, { x: -1.4, y })); return g; };
    home(4.2, '#f0cf7a', 'red', { windows: [[2, 1, 'lit']] }); home(14, '#a9d6c4', 'coral', { windows: [[2, 1, 'lit']] });
    place(M.car(kit, 'classic', '#4f9aa8'), DRIVE, -3.4).rotation.y = -0.06;
    M.poles(kit, scene, [-12, -2.6, 7.2, 17, 26.8, 36.6, 46], -2.1);
    place(B.fence(kit, 2, 1.2), 0.2, -2.6);

    // the farm: rows of wheat, a tractor, and sacks of fertilizer
    const rand = rng(70); const wheat = []; for (let r = 0; r < 10; r++) for (let i = 0; i < 118; i++) { const x = FIELD.x0 + 0.2 + i * 0.19 + rand() * 0.07; wheat.push({ x, z: FIELD.z0 + 0.35 + r * 0.645, s: 1.05 + rand() * 0.3, kind: Math.floor(rand() * 3) }); }
    const clear = (s) => !(s.z > -5.9 && s.z < -4.1); scene.add(...B.plants(wheat.filter(clear), ['leaf2', 'leaf3', 'thatch2', 'thatch3']));
    const rig = place(M.tractor(kit, '#c8452f', { coat: 'leaf', legs: 'brown', hat: 'soot', cap: true }), 28, -5); const rigAt = (t) => { const u = ((t / 26 + 0.55) % 2 + 2) % 2; return u < 1 ? 19.5 + u * 18 : 37.5 - (u - 1) * 18; };
    chimney(0, 2.5, -4.8, 5, 0.5, { colour: '#8d8a88', rise: 1.8, drift: 0.2, at: (t) => rigAt(t) + (((t / 26 + 0.55) % 2 + 2) % 2 < 1 ? 0.8 : -0.8) });
    const sack = surface(S.paint(24, 8, (x, y) => (y === 0 ? 'earth4' : y === 7 ? 'cream' : x > 8 && x < 14 ? 'coral' : S.blend('earth4', 'cream', S.noise(x / 5, y / 3)))));
    for (const [x, y] of [[0, 0], [1, 0], [2, 0], [0.5, 0.36], [1.5, 0.36], [1, 0.72]]) place(box(0.95, 0.35, 0.7, sack, { rz: (x % 1 - 0.25) * 0.05 }), 19 + x, -2.3, y + 0.17);
    place(M.house(kit, { w: 5.4, d: 4.4, h: 3.2, rise: 2.2, wall: M.paint('#b5443a'), roofing: kit.slate, door: 'red', windows: [[-1.7, 1.2, 'dark'], [1.7, 1.2, 'dark']] }), 33, -12.4); place(M.silo(M.paint('#d5d8d6', 'plaster'), kit.chrome), 37.4, -12.2);

    // power for all of it, from the plant on the horizon
    for (const [x, z] of [[1, -33], [8, -35]]) { const y = hillAt(AREA, x, z) - 0.6; place(M.coolingTower(M.paint('#cfcac0', 'plaster')), x, z, y).scale.setScalar(0.62); chimney(x, y + 7.4, z, 8, 3.6, { colour: '#ffffff', rise: 6, drift: 5, grow: 1.2, thick: 0.75 }); }
    const y0 = hillAt(AREA, 14.5, -34); place(M.stack(M.brick(), 8.6, 0.42), 14.5, -34, y0 - 0.6); chimney(14.5, y0 + 8.2, -34, 7, 2, { colour: '#8a8684', rise: 6, drift: 9, grow: 2, thick: 0.6 });

    cast(person({ coat: 'coral', skirt: true, short: true, apron: false, hat: null, mop: true, scarf: null, carry: 'bag' }), { x: 11.4, z: -1.7 }); cast(child({ dress: 'leaf' }), { x: 6.4, z: -2.5 }, 0.8); cast(child({ dress: 'coral', hair: 'hair', skin: 'skinDark' }), { x: 7.3, z: -2.2, flip: true }, 0.8);
    cast(person({ coat: 'denim', legs: 'blue', hat: 'straw', scarf: 'red', skin: 'skinTan' }), { x: 23.6, z: -1.9, flip: true });
    stroller({ coat: 'amber', legs: 'brown', hat: null, mop: true, scarf: null, skin: 'skinDark' }, { from: 3, to: 16, z: -0.95, secs: 14, pace: 9 });
    M.traffic(stage, [{ model: M.car(kit, 'classic', '#d9604a'), z: 5.1, dir: 1, speed: 5.5, start: 52 }, { model: M.car(kit, 'classic', '#e8dcc0'), z: 5.1, dir: 1, speed: 5.5, start: 28 }, { model: M.car(kit, 'classic', '#6a9a5c'), z: 5.1, dir: 1, speed: 5.5, start: 5 }], bounds);

    const trees = [[-3.4, -5, 1.9, 1.7], [9.2, -9, 2, 2], [0, -9.4, 2, 1.8], [18, -11, 1.8, 1.8], [23, -12.6, 2, 1.8, 1], [42, -4, 2, 1.8], [27, -13, 1.8, 1.6]].map(([x, z, r, t, warm]) => ({ x, z, r, t, warm: !!warm }));
    for (let i = 0; i < 70; i++) { const z = -18 - rand() * 46; const x = 16 + (rand() - 0.5) * (60 - z * 1.7); if (x > -6 && x < 19 && z > -36) continue; trees.push({ x, z, y: hillAt(AREA, x, z) - 0.1, r: 1.5 + rand(), t: 0.9 + rand() * 0.5, warm: rand() < 0.08 }); }
    for (const [x, z, r] of [[1.6, -3.1, 0.5], [6.9, -3.4, 0.5], [11.4, -3.3, 0.55], [16.5, -3.4, 0.5], [-4, 7.6, 0.8], [12, 7.7, 0.8], [30, 7.7, 0.85]]) trees.push({ x, z, r, t: 0 });
    scene.add(...B.forest(kit, trees, true));
    const spots = []; for (let i = 0; i < 1100; i++) { const back = rand() < 0.4; const x = -13 + rand() * 60; const z = back ? -10 - rand() * 4 : 6.3 + rand() * 2.2; if (x > 29 && back) continue; spots.push({ x, z, s: 0.5 + rand() * 0.45, kind: rand() < 0.12 ? 3 + Math.floor(rand() * 3) : Math.floor(rand() * 3) }); } scene.add(...B.plants(spots, ['leaf1', 'leaf2', 'leaf3', 'leaf4']));
    onUpdate(({ time }) => { const x = rigAt(time); rig.position.x = scene.userData.movers.tractor = x; rig.scale.x = ((time / 26 + 0.55) % 2 + 2) % 2 < 1 ? 1 : -1; });
  },
});
