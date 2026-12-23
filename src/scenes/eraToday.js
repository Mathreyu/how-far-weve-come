import * as THREE from 'three';
import * as S from '../art/surfaces.js';
import { child, person } from '../art/people.js';
import { rng } from '../art/px.js';
import { box, cutout, panel, surface } from '../engine/materials.js';
import * as B from './build.js';
import * as M from './modern.js';
import { createStage } from './stage.js';
import { addTerrain, hillAt } from './terrain.js';

const bounds = { min: 1, max: 40 };
const stops = [{ x: 5.4, factId: 'warm-homes' }, { x: 15, factId: 'life-expectancy' }, { x: 28.5, factId: 'energy-and-wealth' }, { x: 35, factId: 'air-pollution' }];
const AREA = { x: -14, z: -16, w: 70, h: 25 };
// World energy in 2025: coal, oil and gas 81%, wind and solar 3%. The scenery follows that:
// two fuel-burning power stations, petrol cars, a tanker and a petrol station; one turbine, one solar roof.
const STATIONS = [[9, -30, 2], [35, -30, 3]]; const TURBINE = [23.4, -30]; const PUMPS = 37.6;

// A clear morning, then an evening that mirrors the end of 1800: the same dark, but with light everywhere.
const DAY = [
  { at: 0, top: '#4a97cf', mid: '#a9d6e4', low: '#fdf0d2', glow: '#e8dfb0', disc: [-0.42, 0.2], sunAt: [-8, 11, 8], sun: '#fff0d0', power: 3.6, sky: '#bfdcf2', earth: '#8a8458', fill: 1.75, fog: '#c4dfe4', lamp: 0, lift: '#2b4a7c', shafts: 0.03, rain: 0, mist: 0, vivid: 1.24 },
  { at: 0.5, top: '#4b92c8', mid: '#b3d4d8', low: '#ffe8b8', glow: '#ffd890', disc: [0.18, 0.15], sunAt: [7, 11, 8], sun: '#ffeabc', power: 3.6, sky: '#b9d4ec', earth: '#8a8054', fill: 1.8, fog: '#d2dfcf', lamp: 0.15, lift: '#30487c', shafts: 0.03, rain: 0, mist: 0, vivid: 1.24 },
  { at: 0.8, top: '#4b4f92', mid: '#d0798a', low: '#ffb36a', glow: '#ff9c58', disc: [0.25, 0.05], sunAt: [11, 7, 7], sun: '#ffae74', power: 2.7, sky: '#9a97cc', earth: '#6b5450', fill: 1.55, fog: '#dc9c86', lamp: 1, lift: '#463c86', shafts: 0.16, rain: 0, mist: 0.1, vivid: 1.2 },
  { at: 1, top: '#1b2250', mid: '#3d3f7c', low: '#a8627e', glow: '#5a3040', disc: [0.2, -0.05], sunAt: [9, 9, 7], sun: '#8f9ad8', power: 1.1, sky: '#666fae', earth: '#40384c', fill: 1.6, fog: '#4c4674', lamp: 1.2, lift: '#343a88', shafts: 0, rain: 0, mist: 0.1, vivid: 1.18 },
];

function ground({ x, z, px, py, grain, soft, base }) {
  if (Math.abs(z) < 1.3) return S.blend(S.slabs(px, py, 24, 21, ['stone3', 'white', 'stone3'], 'stone2'), 'cream', 0.25);
  if (z >= 1.3 && z < 1.5) return 'white';
  if (z >= 1.5 && z < 6) { if (Math.abs(z - 3.8) < 0.06 && px % 60 < 34) return 'white'; return S.blend('stone0', 'night', 0.35 + (grain - 0.5) * 0.25 + soft * 0.15); }
  if (z < 0 && z > -4.2 && (x > 9.6 && x < 21.4 || x > 33.4 && x < 42)) return S.blend(S.slabs(px, py, 36, 24, ['stone3', 'cream'], 'stone2'), 'stone3', 0.4);
  return base;
}
const letterH = (p, ink) => { for (const x of [16, 22]) p.rect(x, 3, 3, 9, ink); p.rect(18, 6, 5, 3, ink); };

export const createEraToday = () => createStage({
  day: DAY, bounds, stops, start: 2, fog: [36, 160], shaftsAt: [2, 9, 22, 30], hero: { hat: null, mop: true, coat: 'sky', legs: 'denim', carry: 'satchel' }, kitOptions: { frame: ['stone1', 'white', 'white'], glow: '#ffc77a', shine: 0.95 },
  build(stage) {
    const { scene, kit, place, chimney, cast, stroller, onUpdate } = stage; M.modernise(kit);
    addTerrain(scene, AREA, S.paintGround(AREA, S.LUSH, ground), { middle: 16, ramp: S.LUSH });
    const white = M.paint('#f4f1e8', 'plaster'); const trim = M.paint('#8fa0ae', 'metal'); const pale = M.paint('#dfe8ea', 'plaster');

    // a home with a few solar panels and a petrol car
    const home = place(M.house(kit, { w: 6, d: 3.9, h: 2.8, rise: 1.8, wall: M.paint('#eadfca'), roofing: kit.slate, door: 'sky0', doorAt: 1.1, windows: [[2.3, 1.05, 'lit']] }), 4.4, -5.6);
    M.glazing(kit, home, { x: -1.4, y: 0.6, z: 1.95, cols: 3, rows: 1, cw: 16, ch: 34, frame: 'stone1' });
    const slope = Math.atan(1.8 / 1.95); const cells = M.solarRow(3, slope); cells.position.set(-0.2, 3.72, 1.27); home.add(cells);
    place(M.car(kit, 'modern', '#5aa2c8'), 9.3, -3.6);

    // the hospital
    const clinic = place(M.block(10, 5.4, 4.6, white, trim), 16, -7.6);
    for (let i = 0; i < 5; i++) { if (i !== 2) M.glazing(kit, clinic, { x: -4 + i * 2, y: 0.8, z: 2.3, cols: 2, rows: 1, cw: 16, ch: 28, frame: 'stone1' }); M.glazing(kit, clinic, { x: -4 + i * 2, y: 3.2, z: 2.3, cols: 2, rows: 1, cw: 16, ch: 28, frame: 'stone1' }); }
    M.glazing(kit, clinic, { x: 0, y: 0.05, z: 2.35, cols: 2, rows: 1, cw: 21, ch: 50, frame: 'sky0' }); clinic.add(box(3.2, 0.18, 1.5, trim, { y: 2.4, z: 3 })); for (const x of [-1.4, 1.4]) clinic.add(box(0.12, 2.4, 0.12, trim, { x, z: 3.6 }));
    clinic.add(panel(cutout(M.sign(letterH)), { x: 0, y: 2.62, z: 3.78, scale: 1.1 }), box(1.95, 0.72, 0.1, kit.iron, { y: 2.6, z: 3.7 })); for (const x of [-3, 1.5]) clinic.add(box(1.6, 0.8, 1.2, trim, { x, y: 5.6, z: 0.4 }));
    const ambulance = place(M.car(kit, 'van', '#fbfaf4', kit.red), 22.6, -3.5); ambulance.add(box(0.3, 0.16, 1.1, kit.lamp(null, '#5aa8ff', 3), { x: 0.6, y: 2.3 }));

    // flats, nearly every window lit
    const flats = place(M.block(7, 8.2, 4.4, M.brick(['earth2', 'earth3', 'coral'], 'earth1'), trim), 29.2, -7.4); const rand = rng(25);
    for (let f = 0; f < 3; f++) for (let i = 0; i < 4; i++) { M.glazing(kit, flats, { x: -2.6 + i * 1.73, y: 0.9 + f * 2.5, z: 2.2, cols: 2, rows: 1, cw: 12, ch: 30, frame: 'white', lit: rand() > 0.12 }); if (f && i % 2 === 0) flats.add(box(1.5, 0.1, 0.8, trim, { x: -2.6 + i * 1.73, y: 0.7 + f * 2.5, z: 2.55 }), box(1.5, 0.55, 0.06, kit.glassDark, { x: -2.6 + i * 1.73, y: 0.8 + f * 2.5, z: 2.93 })); }

    for (const x of [-4, 7.6, 19.2, 26, 33.2]) place(M.streetLight(kit), x, -1.75);
    const lights = [[19.2, 3.6, -0.6], [26, 3.6, -0.6], [37.6, 3, -1.6]].map((p) => { const l = new THREE.PointLight('#ffe0ae', 0, 12, 1.6); l.position.set(...p); scene.add(l); return l; });
    for (const [x, z, n] of STATIONS) { const y = hillAt(AREA, x, z) - 0.5; const p = place(M.powerStation(kit, n), x, z, y); p.scale.setScalar(0.8); for (const [a, b, c] of p.userData.tops) chimney(x + a * 0.8, y + b * 0.8, z + c, 8, 1.7, { colour: '#c9c4c0', rise: 4, drift: 6, grow: 2, thick: 0.6 }); }
    place(M.petrolStation(kit), PUMPS, -4.2); place(M.car(kit, 'modern', '#c9b458'), PUMPS - 0.2, -2.7);
    const blades = [TURBINE].map(([x, z], i) => { const t = place(M.turbine(white), x, z, hillAt(AREA, x, z) - 0.4); t.scale.setScalar(0.66); t.userData.hub.rotation.z = i; return t.userData.hub; });
    place(M.bench(kit), 12, -2.35);

    // three generations out together
    cast(person({ coat: 'leaf', legs: 'grey', hat: null, mop: true, hair: 'rag', scarf: null, carry: 'cane' }), { x: 16.6, z: -1.75, flip: true }); cast(person({ coat: 'plum', skirt: true, short: true, apron: false, hat: null, mop: true, hair: 'rag', scarf: 'mint' }), { x: 17.9, z: -1.85, flip: true });
    cast(child({ dress: 'amber', hair: 'hair' }), { x: 13.7, z: -1.6 }, 0.8); cast(person({ coat: 'coral', legs: 'denim', hat: null, mop: true, scarf: null, skin: 'skinTan' }), { x: 12.5, z: -1.75 });
    cast(person({ coat: 'mint', legs: 'mint', hat: null, mop: true, scarf: null, skin: 'skinDark', carry: 'bag' }), { x: 20.3, z: -2.5, flip: true }); cast(child({ dress: 'sky', skin: 'skinDark', hair: 'hair' }), { x: 25, z: -1.8 }, 0.8); cast(child({ dress: 'leaf' }), { x: 26.1, z: -1.6, flip: true }, 0.8);
    stroller({ coat: 'denim', legs: 'soot', hat: null, mop: true, scarf: null, skin: 'skinDark' }, { from: 20, to: 32, z: -0.95, secs: 13, pace: 9 }); stroller({ coat: 'amber', skirt: true, short: true, apron: false, hat: null, mop: true, hair: 'blond', scarf: null, carry: 'bag' }, { from: 1, to: 11, z: -0.9, secs: 12, pace: 8, offset: 0.5 });
    M.traffic(stage, [{ model: M.car(kit, 'modern', '#d8dde0'), z: 5.1, dir: 1, speed: 5.5, start: 48 }, { model: M.car(kit, 'modern', '#c85a4a'), z: 5.1, dir: 1, speed: 5.5, start: 26 }, { model: M.tanker(kit), z: 5.1, dir: 1, speed: 5.5, start: 72 }, { model: M.car(kit, 'modern', '#4a6a58'), z: 5.1, dir: 1, speed: 5.5, start: 4 }], bounds);

    const trees = [[-3, -5, 1.9, 1.7], [9.6, -10, 2, 2], [22.6, -8.6, 1.9, 1.9], [0.4, -10, 2, 2], [34.4, -9, 1.9, 1.8], [41.6, -9, 2.1, 2], [46, -4.6, 2, 1.8], [24.4, -3.6, 1.2, 1.5], [10.6, -3.6, 1.1, 1.5]].map(([x, z, r, t]) => ({ x, z, r, t }));
    for (let i = 0; i < 95; i++) { const z = -17 - rand() * 48; const x = 16 + (rand() - 0.5) * (60 - z * 1.7); if (z > -42 && [...STATIONS, TURBINE].some(([a, b]) => Math.abs(x - a - 1) < (z > b ? 6 : 4))) continue; trees.push({ x, z, y: hillAt(AREA, x, z) - 0.1, r: 1.5 + rand() * 1.1, t: 0.9 + rand() * 0.6, warm: rand() < 0.05 }); }
    for (const [x, z, r] of [[1.2, -3.2, 0.5], [6.4, -3.6, 0.45], [26.4, -4, 0.5], [32, -4, 0.5], [-4, 7.7, 0.8], [14, 7.8, 0.8], [31, 7.8, 0.85]]) trees.push({ x, z, r, t: 0 });
    scene.add(...B.forest(kit, trees, true));
    const spots = []; for (let i = 0; i < 1500; i++) { const back = rand() < 0.5; const x = -13 + rand() * 66; const z = back ? -2.6 - rand() * 11 : 6.3 + rand() * 2.2; if (back && ((x > 0.8 && x < 11 && z > -8) || (x > 9.2 && x < 25.4) || (x > 25.2 && x < 42 && z > -10))) continue; spots.push({ x, z, s: 0.45 + rand() * 0.45, kind: rand() < 0.22 ? 3 + Math.floor(rand() * 3) : Math.floor(rand() * 3) }); } scene.add(...B.plants(spots, ['leaf1', 'leaf2', 'leaf3', 'leaf4']));
    onUpdate(({ time, day }) => { blades.forEach((h, i) => { h.rotation.z = i - time * (0.7 + (i % 3) * 0.08); }); for (const l of lights) l.intensity = Math.max(0, day.lamp - 0.3) * 11; });
  },
});
