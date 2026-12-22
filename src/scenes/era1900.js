import * as THREE from 'three';
import * as S from '../art/surfaces.js';
import { child, person } from '../art/people.js';
import { rng } from '../art/px.js';
import { box, panel, surface } from '../engine/materials.js';
import * as B from './build.js';
import * as M from './modern.js';
import { createStage } from './stage.js';
import { addTerrain, hillAt } from './terrain.js';

const bounds = { min: 1, max: 31 };
const stops = [{ x: 15, factId: 'coal-1900' }];
const AREA = { x: -14, z: -16, w: 60, h: 25 };

// Warmer and busier than 1800, under a yellow-brown haze of coal smoke.
const DAY = [
  { at: 0, top: '#7c8a94', mid: '#b3aa94', low: '#e0bd85', glow: '#b98a52', disc: [-0.28, 0.08], sunAt: [-10, 8, 7], sun: '#f0cb94', power: 2.8, sky: '#a3aab0', earth: '#5f5140', fill: 1.8, fog: '#b9a585', lamp: 0.6, lift: '#3c4460', shafts: 0.14, rain: 0, mist: 0.4, vivid: 1 },
  { at: 0.5, top: '#758391', mid: '#b5ab96', low: '#d8c095', glow: '#8a7450', disc: [0, 0.2], sunAt: [-3, 12, 8], sun: '#f2dcb0', power: 3, sky: '#a9aeb2', earth: '#64563f', fill: 1.9, fog: '#b8a98c', lamp: 0.35, lift: '#38435e', shafts: 0.08, rain: 0, mist: 0.3, vivid: 1 },
  { at: 1, top: '#3a3c60', mid: '#9a5f5c', low: '#e8954f', glow: '#c9713a', disc: [0.24, 0.05], sunAt: [11, 6, 7], sun: '#f0975a', power: 2.3, sky: '#7f7c9c', earth: '#54423c', fill: 1.5, fog: '#a0705a', lamp: 1.1, lift: '#40386e', shafts: 0.18, rain: 0, mist: 0.35, vivid: 1.04 },
];

function ground({ x, z, px, py, grain, soft, base }) {
  if (z < -11.2 && z > -13.6) return grain < 0.3 ? 'stone1' : grain > 0.9 ? 'stone2' : 'stone0';
  if (Math.abs(z) < 1.9) { const rut = Math.abs(Math.abs(z) - 0.8) < 0.1; const c = S.slabs(px, py, 8, 6, ['stone0', 'stone1', 'stone1', 'stone2'], 'earth0'); return S.blend(c, 'earth1', (rut ? 0.55 : 0.22) + soft * 0.15); }
  if (Math.abs(z) < 2.15) return px % 30 === 0 ? 'stone0' : 'stone2';
  if (z < 0 && z > -3.6) return S.blend(S.slabs(px, py, 24, 14, ['stone1', 'stone2', 'stone2'], 'stone0'), 'earth2', 0.2);
  const cinder = S.blend('stone0', 'earth1', 0.35 + soft * 0.4);
  if (z < 0 && z > -11.2) return grain < 0.08 ? 'ink' : S.blend(base, cinder, x > 12 ? 1 : 0.55);
  return z > 0 && soft > 0.62 ? cinder : base;
}

export const createEra1900 = () => createStage({
  day: DAY, bounds, stops, start: 2, fog: [22, 80], shaftsAt: [1, 8, 13, 24, 30], hero: { cap: true, hat: 'soot', coat: 'plum', carry: 'satchel' }, kitOptions: { glow: '#ffb659', shine: 1.9 },
  build(stage) {
    const { scene, kit, place, chimney, cast, stroller, onUpdate } = stage; M.modernise(kit);
    addTerrain(scene, AREA, S.paintGround(AREA, undefined, ground), { middle: 16 });
    const red = M.brick(); const brown = M.brick(['earth0', 'earth1', 'earth2'], 'ink'); kit.chimney = brown;

    // a terrace of small brick houses, each with a coal fire and a lit window
    const doors = ['leaf1', 'red', 'sky0', 'earth1'];
    doors.forEach((door, i) => {
      const x = 2.2 + i * 2.95; const h = place(M.house(kit, { w: 2.95, d: 3.4, h: 3.9, rise: 1.3, wall: i % 2 ? brown : red, roofing: kit.slate, door, doorAt: -0.72, chimney: 0.9, windows: [[0.72, 0.75, 'lit', 0.85], [-0.72, 2.55, i === 1 ? 'dark' : 'lit', 0.72], [0.72, 2.55, i === 3 ? 'dark' : 'lit', 0.72]] }), x, -5.5);
      const [a, b, c] = h.userData.smoke; chimney(x + a, b, -5.5 + c, 8, 0.8, { colour: '#6b6462', rise: 3 });
    });

    // the works
    place(M.factory(kit, red), 21.4, -7.6);
    for (const [x, h] of [[15.6, 6.9], [27.6, 7.3]]) { place(M.stack(brown, h), x, -8.6); chimney(x, h + 0.3, -8.6, 13, 1.7, { colour: '#4e494c', rise: 4.4, drift: 5, grow: 2, thick: 0.8 }); }
    place(M.heap(kit, 1.7, 1.2, 1), 13.8, -4.2); place(M.heap(kit, 1.1, 0.7, 0.7), 16, -4);
    const cart = new THREE.Group(); cart.add(box(1.7, 0.62, 0.95, kit.wood, { y: 0.55 }), box(1.1, 0.08, 0.08, kit.wood, { x: 1.35, y: 0.75, z: 0.35 }), M.heap(kit, 0.75, 0.35, 0.42, 0, 1.12)); for (const z of [-0.55, 0.55]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.07, 5, 14), kit.wood); w.position.set(-0.1, 0.5, z); w.castShadow = true; cart.add(w); } place(cart, 17.7, -2.85);
    const shop = place(M.house(kit, { w: 3.4, d: 3.2, h: 3.2, rise: 1.3, wall: M.paint('#c8b48c', 'plaster'), roofing: kit.slate, door: 'leaf1', doorAt: 1.05, windows: [[-0.6, 2.05, 'lit', 0.7], [0.9, 2.05, 'lit', 0.7]] }), 29.6, -4.7);
    M.glazing(kit, shop, { x: -0.55, y: 0.6, z: 1.6, cols: 4, rows: 2, cw: 10, ch: 14, frame: 'leaf0' });
    shop.add(box(2.4, 0.08, 1, surface(S.paint(48, 24, (x) => ((x >> 3) & 1 ? 'white' : 'red'))), { x: -0.55, y: 1.92, z: 2.02, rx: 0.35 }));

    for (const x of [0.4, 7.6, 12.6, 19.4, 26.6]) place(M.gasLamp(kit), x, -2.35);
    const lights = [7.6, 26.6].map((x) => { const l = new THREE.PointLight('#ffb45c', 0, 10, 1.7); l.position.set(x, 3, -1.6); scene.add(l); return l; });

    // the railway that carries the coal
    place(box(60, 0.5, 2.4, kit.rubble), 16, -12.4); for (const z of [-0.45, 0.45]) place(box(60, 0.08, 0.08, kit.chrome), 16, -12.4 + z, 0.52);
    const loco = place(M.train(kit), 0, -12.4, 0.55); const trainAt = (t) => ((((t * 2.6 + 67) % 110) + 110) % 110) - 32;
    chimney(0, 3.3, -12.4, 14, 1.3, { colour: '#d5cfc6', rise: 3, drift: -0.6, grow: 1.8, thick: 0.75, at: (t) => trainAt(t) - 0.75 });

    cast(person({ coat: 'plum', skirt: true, hat: 'plum', scarf: 'linen', apron: false, carry: 'bag' }), { x: 5.6, z: -1.5 }); cast(child({ dress: 'denim' }), { x: 6.6, z: -1.45 }, 0.8); cast(child({ dress: 'coral', hair: 'hair' }), { x: 9.7, z: -2.4, flip: true }, 0.8);
    cast(person({ coat: 'soot', hat: 'hide', cap: true, scarf: 'grey', pose: 'reach', skin: 'skinTan' }), { x: 15.9, z: -2.7 }); cast(person({ coat: 'linen', legs: 'soot', hat: 'soot', cap: true, scarf: null }), { x: 28.2, z: -2.4 });
    stroller({ coat: 'brown', legs: 'soot', hat: 'soot', cap: true, scarf: 'grey' }, { from: 19, to: 27, z: -1.2, secs: 15, pace: 8 }); stroller({ coat: 'grey', legs: 'soot', hat: 'hide', cap: true, scarf: 'red' }, { from: 20.5, to: 30, z: -1.7, secs: 18, pace: 8, offset: 0.6 });

    const rand = rng(19); const trees = [[-4, -4, 1.9, 1.8], [-9, -8, 2, 2], [33.6, -6, 1.7, 1.6], [37, -4, 2, 1.8], [42, -8, 2, 2]].map(([x, z, r, t], i) => ({ x, z, r, t, warm: i % 2 === 0 }));
    for (let i = 0; i < 60; i++) { const z = -19 - rand() * 46; const x = 16 + (rand() - 0.5) * (60 - z * 1.7); trees.push({ x, z, y: hillAt(AREA, x, z) - 0.1, r: 1.5 + rand(), t: 0.9 + rand() * 0.5, warm: rand() < 0.3, bare: rand() < 0.3 }); }
    for (const x of [-3, 9, 21, 36]) trees.push({ x, z: 7.4, r: 0.85, t: 0 }); scene.add(...B.forest(kit, trees));
    // more mills on the horizon
    for (const [x, z, h] of [[-8, -26, 6], [4, -30, 7.5], [8, -28, 5.5], [33, -28, 7], [40, -31, 8], [47, -26, 6]]) { const y = hillAt(AREA, x, z) - 0.3; place(M.stack(brown, h, 0.5), x, z, y); place(box(5, 2.2, 3, brown), x + 3, z, y); chimney(x, y + h, z, 6, 2.6, { colour: '#6d6664', rise: 6, drift: 7, grow: 2, thick: 0.6 }); }
    const spots = []; for (let i = 0; i < 700; i++) { const x = -13 + rand() * 58; const z = 2.6 + rand() * 5.4; if (S.noise(x / 2.4 + 40, z / 2.4 + 40) > 0.45) spots.push({ x, z, s: 0.5 + rand() * 0.5, kind: Math.floor(rand() * 3) }); } scene.add(...B.plants(spots));

    onUpdate(({ time, day }) => { loco.position.x = scene.userData.movers.train = trainAt(time); for (const l of lights) l.intensity = day.lamp * 13; });
  },
});
