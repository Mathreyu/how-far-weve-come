import * as THREE from 'three';
import * as S from '../art/surfaces.js';
import { child, person } from '../art/people.js';
import { rng } from '../art/px.js';
import { box, cutout, panel } from '../engine/materials.js';
import { levelOf, REMOVALS, removalFor } from '../data/removals.js';
import * as B from './build.js';
import * as M from './modern.js';
import { createStage } from './stage.js';
import { addTerrain, hillAt } from './terrain.js';

const bounds = { min: 1, max: 84 };
const stops = [{ x: 6, factId: 'fossil-share' }, { x: 11.3, factId: 'fossil-trend' }, ...REMOVALS.map((r, i) => ({ x: 17 + i * 10.7, factId: r.factId })), { x: 80.5, kind: 'swaps' }];
const xOf = (factId) => stops.find((s) => s.factId === factId).x;
const AREA = { x: -14, z: -16, w: 116, h: 25 };
const SHIFT = 3.1; // each place stands to the right of its stop, clear of the panel
const SECONDS = 1.1; // how long a part takes to fade out or come back

// A bright working day that ends in evening light, so the hospital windows show.
const DAY = [
  { at: 0, top: '#4a97cf', mid: '#a9d6e4', low: '#fdf0d2', glow: '#e8dfb0', disc: [-0.42, 0.2], sunAt: [-8, 11, 8], sun: '#fff0d0', power: 3.6, sky: '#bfdcf2', earth: '#8a8458', fill: 1.75, fog: '#c4dfe4', lamp: 0, lift: '#2b4a7c', shafts: 0.03, rain: 0, mist: 0, vivid: 1.24 },
  { at: 0.6, top: '#4b92c8', mid: '#b3d4d8', low: '#ffe8b8', glow: '#ffd890', disc: [0.18, 0.15], sunAt: [6, 11, 8], sun: '#ffeabc', power: 3.5, sky: '#b9d4ec', earth: '#8a8054', fill: 1.8, fog: '#d2dfcf', lamp: 0.25, lift: '#30487c', shafts: 0.03, rain: 0, mist: 0, vivid: 1.24 },
  { at: 1, top: '#4b4f92', mid: '#d0798a', low: '#ffb36a', glow: '#ff9c58', disc: [0.25, 0.05], sunAt: [10, 7, 8], sun: '#ffb478', power: 2.7, sky: '#a29fd0', earth: '#6b5450', fill: 1.7, fog: '#dc9c86', lamp: 1, lift: '#463c86', shafts: 0.1, rain: 0, mist: 0.05, vivid: 1.2 },
];
function ground({ x, z, px, py, base, grain }) {
  if (Math.abs(z) < 1.5) return S.blend(S.slabs(px, py, 24, 21, ['stone3', 'cream', 'stone3'], 'stone2'), 'cream', 0.3);
  if (z < -1.7 && z > -8.6) { // each place has its own floor
    if (x > 16.4 && x < 24.4) return S.blend(z % 0.8 > -0.35 ? 'earth1' : 'earth2', 'earth0', grain * 0.4);
    if (x > 27 && x < 46) return S.blend(S.slabs(px, py, 40, 30, ['stone2', 'stone3'], 'stone1'), 'earth3', 0.3);
    if (x > 70 && x < 79.5) return S.blend(S.slabs(px, py, 36, 24, ['stone3', 'cream'], 'stone2'), 'stone3', 0.4);
  }
  return base;
}
const ease = (t) => t * t * (3 - 2 * t);
const letterH = (p, ink) => { for (const x of [16, 22]) p.rect(x, 3, 3, 9, ink); p.rect(18, 6, 5, 3, ink); };

const SHAPES = { 0: ['111', '101', '101', '101', '111'], 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'], 5: ['111', '100', '111', '001', '111'] };
const yearSign = (year) => M.sign((p, ink) => [...year].forEach((d, i) => SHAPES[d].forEach((row, y) => [...row].forEach((on, x) => { if (on === '1') p.rect(3 + i * 5 + x, 3 + y, 1, 1, ink); }))), { w: 24, h: 11 });

export function createMadeOf() {
  const parts = new Map(); // `${factId}/${partId}` to { at, goal, show, solid, outline, x, top }
  let pointer = null; let pointed = null;
  const stage = createStage({
    day: DAY, bounds, stops, start: 2, fog: [40, 165], shaftsAt: [4, 24, 48, 72], hero: { hat: null, mop: true, coat: 'sky', legs: 'denim', carry: 'satchel' }, kitOptions: { frame: ['stone1', 'white', 'white'], glow: '#ffc77a', shine: 0.95 },
    build(tools) {
      const { scene, kit, place, cast, stroller, chimney, onUpdate } = tools; M.modernise(kit); const rand = rng(91);
      addTerrain(scene, AREA, S.paintGround(AREA, S.LUSH, ground), { middle: 42, ramp: S.LUSH });
      const flat = (c, kind = 'plaster') => M.paint(c, kind);
      const white = flat('#f4f1e8'); const red = flat('#c8503f'); const teal = flat('#3f8f95'); const gold = flat('#e0ab48', 'metal'); const trim = flat('#8fa0ae', 'metal'); const steel = flat('#aab3c2', 'metal'); const rust = flat('#8a5648', 'metal'); const grey = flat('#c3beb4'); const dark = flat('#575a6c', 'metal'); const blue = flat('#3f74b0', 'metal'); const mint = flat('#a9d0bd');
      const hot = kit.lamp(null, '#ff8a3a', 3); const bulb = kit.lamp(null, '#ffd48a', 2.6);
      const fire = new THREE.MeshBasicMaterial({ color: '#ff9a3c' }); const flame = new THREE.MeshBasicMaterial({ color: '#58b4ff' });
      const cyl = (r0, r1, h, m, x = 0, y = 0, z = 0, n = 14) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, n), m); c.position.set(x, y + h / 2, z); c.castShadow = c.receiveShadow = true; return c; };

      /**
       * A part that can be taken away. It shrinks to a blueprint outline and comes back.
       * extra(level): anything else that changes with it, such as smoke or lamps.
       */
      const part = (g, factId, id, [x, y, z], meshes, extra = () => {}) => {
        const solid = new THREE.Group(); solid.add(...meshes); const outline = new THREE.Group(); const key = `${factId}/${id}`; g.add(solid, outline); solid.position.set(x, y, z); outline.position.copy(solid.position);
        const line = new THREE.LineBasicMaterial({ color: '#e8f6ff', transparent: true }); const film = new THREE.MeshBasicMaterial({ color: '#7fc4f5', transparent: true, opacity: 0.12, depthWrite: false });
        solid.updateMatrixWorld(true); const base = solid.matrixWorld.clone().invert();
        solid.traverse((o) => { if (!o.isMesh || o.geometry.type === 'PlaneGeometry') return; const m = new THREE.Matrix4().multiplyMatrices(base, o.matrixWorld); const e = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 32), line); const f = new THREE.Mesh(o.geometry, film); for (const c of [e, f]) { c.applyMatrix4(m); outline.add(c); } });
        const show = (level) => { solid.visible = level > 0.02; solid.scale.setScalar(Math.max(0.02, level)); outline.visible = level < 0.98; line.opacity = Math.min(1, (1 - level) * 2.4); film.opacity = 0.16 * line.opacity; extra(level); };
        const area = new THREE.Box3().setFromObject(solid); solid.userData.part = outline.userData.part = { factId, id };
        show(1); parts.set(key, { at: 1, from: 1, goal: 1, t: 1, show, solid, outline, x: (area.min.x + area.max.x) / 2, top: area.max.y, z: area.max.z });
      };
      const at = (factId) => { const g = new THREE.Group(); place(g, xOf(factId) + SHIFT, -4.6); g.updateMatrixWorld(true); return g; };
      const puffing = (list) => (level) => list.forEach((m, i) => { m.visible = i / list.length < level; });

      // the entrance: a hundred tiles of world energy, four fifths of them coal, oil and gas
      {
        const g = at('fossil-share'); const soot = flat('#6a6578'); const green = flat('#7fbf6a'); const N = 100; const fossil = 81;
        g.add(box(6.6, 5.3, 0.3, kit.darkWood, { y: 0.7, z: -0.3 }), box(0.3, 1.2, 0.3, kit.darkWood, { x: -2.8, z: -0.3 }), box(0.3, 1.2, 0.3, kit.darkWood, { x: 2.8, z: -0.3 }));
        for (let i = 0; i < N; i++) g.add(box(0.54, 0.4, 0.16, i < fossil ? soot : i < 97 ? gold : green, { x: -2.79 + (i % 10) * 0.62, y: 0.95 + Math.floor(i / 10) * 0.48, z: -0.07 }));
        g.add(M.heap(kit, 0.9, 0.7, 0.6, -2.3, 0, 1.2)); for (const [x, c] of [[0, blue], [0.75, red], [0.38, dark]]) g.add(cyl(0.34, 0.34, 0.9, c, x, 0, x === 0.38 ? 1.7 : 1.1)); g.add(cyl(0.3, 0.3, 1.1, white, 2.4, 0, 1.2), cyl(0.12, 0.12, 0.2, trim, 2.4, 1.1, 1.2));
      }

      // the trend: energy in 2015 and in 2025. The dark part grows, but the green part grows faster.
      {
        const g = at('fossil-trend'); const soot = flat('#6a6578'); const green = flat('#7fbf6a'); g.add(box(3.4, 0.22, 1.7, kit.paleWood));
        for (const [x, fossil, low, year] of [[-0.8, 2.5, 0.305, '2015'], [0.8, 2.77, 0.442, '2025']]) { g.add(box(1.15, fossil, 1, soot, { x, y: 0.22 }), box(1.15, low, 1, green, { x, y: 0.22 + fossil })); g.add(panel(cutout(yearSign(year)), { x, y: 0.55, z: 0.52, scale: 0.9 })); }
      }

      // the farm
      {
        const id = 'ammonia-gas'; const g = at(id); const stack = (x, z) => { const h = B.haystack(kit); h.position.set(x, 0, z); h.scale.setScalar(0.8); return h; };
        g.add(stack(-2.4, -1.6), stack(-0.7, -1.9));
        const bag = (x, y, z, r = 0) => { const b = box(0.78, 0.34, 0.5, white, { x, y, z, ry: r }); return [b, box(0.8, 0.12, 0.52, teal, { x, y: y + 0.11, z, ry: r })]; };
        part(g, id, 'fertilizer', [-1.4, 0, 1], [...bag(-0.85, 0, 0), ...bag(0, 0, 0.05), ...bag(-0.45, 0.35, 0, 0.1), stack(2.5, -2.9), stack(4.2, -2.6)]);
        // the driver sits at the wheel while the tractor runs, and stands beside it when it does not
        const farmer = { coat: 'denim', legs: 'blue', hat: 'straw', scarf: null, skin: 'skinTan' }; const t = M.tractor(kit, '#b8443a', farmer); const waiting = cast(person(farmer), { x: xOf(id) + SHIFT + 0.6, z: -2.5, flip: true });
        part(g, id, 'tractor', [2.2, 0, 0.7], [t], (level) => { t.userData.driver.visible = level > 0.9; waiting.visible = level <= 0.9; });
        const barn = place(M.house(kit, { w: 4.6, d: 3.4, h: 2.8, rise: 1.9, wall: M.paint('#a8483c'), roofing: kit.slate, door: 'white', windows: [[1.6, 1.2, 'dark']] }), 24.9, -10.4); barn.rotation.y = -0.12;
        place(B.fence(kit, 7), 16.5, -8.6);
      }

      // the steelworks: a tall coal furnace, and an electric one that melts scrap
      {
        const id = 'steel-coal'; const g = at(id); const furnace = [box(3, 0.5, 2.4, kit.stone), cyl(0.95, 1.15, 1.5, rust, 0, 0.5), cyl(1.15, 0.95, 0.9, rust, 0, 2), cyl(0.6, 1.15, 2.6, rust, 0, 2.9), cyl(0.42, 0.42, 0.7, dark, 0, 5.5), box(0.7, 0.55, 0.3, fire, { y: 0.75, z: 1.02 }), box(0.5, 0.06, 1.1, fire, { y: 0.48, z: 1.6 }), box(0.3, 5.6, 0.3, dark, { x: -1.35, z: -0.4 }), box(1.2, 0.2, 0.3, dark, { x: -0.8, y: 5.4, z: -0.4 }), M.heap(kit, 0.75, 0.6, 0.55, 1.9, 0, 0.7)];
        for (const y of [1.6, 2.9, 4]) furnace.push(cyl(1.22 - (y > 3 ? 0.25 : 0), 1.22 - (y > 3 ? 0.25 : 0), 0.12, dark, 0, y));
        const smoke = chimney(xOf('steel-coal') + SHIFT - 1.5, 6.2, -5, 8, 1, { colour: '#b9b2b0', rise: 3.4, drift: 2.4, grow: 1.7, thick: 0.6 }); part(g, id, 'furnace', [-1.5, 0, -0.4], furnace, puffing(smoke));
        const arc = [box(2, 0.3, 1.7, kit.stone), cyl(0.85, 0.7, 0.95, steel, 0, 0.3), cyl(0.9, 0.9, 0.14, dark, 0, 1.25), box(1.1, 0.5, 0.2, fire, { y: 0.55, z: 0.72 })]; for (const x of [-0.3, 0, 0.3]) arc.push(cyl(0.08, 0.08, 1.5, dark, x, 1.3)); arc.push(box(1, 0.12, 0.2, gold, { y: 2.8 }), box(0.14, 3, 0.14, trim, { x: 0.95, z: -0.6 }));
        for (let i = 0; i < 9; i++) arc.push(box(0.3 + rand() * 0.35, 0.16 + rand() * 0.2, 0.3, [steel, rust, trim][i % 3], { x: 1.45 + rand() * 0.6, y: Math.floor(i / 4) * 0.24, z: rand() * 0.9 - 0.2, ry: rand() * 3 })); part(g, id, 'recycled', [1.8, 0, 0.4], arc);
        const hall = place(M.block(9.4, 4.4, 3, flat('#8d93a3', 'metal'), trim), 31.6, -10.2); for (let i = 0; i < 4; i++) M.glazing(kit, hall, { x: -3.4 + i * 2.25, y: 2.4, z: 1.5, cols: 4, rows: 1, cw: 8, ch: 20 });
      }

      // the building site: a kiln, and the concrete it makes
      {
        const id = 'cement'; const g = at(id); const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 3.2, 16), steel); drum.rotation.z = Math.PI / 2 - 0.09; drum.position.set(0, 1.35, 0); drum.castShadow = true; const bands = [-0.9, 0.9].map((x) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.18, 16), dark); b.rotation.z = drum.rotation.z; b.position.set(x, 1.35 + x * -0.09, 0); return b; });
        const smoke = chimney(xOf('cement') + SHIFT - 3.1, 4.8, -5.2, 6, 0.8, { colour: '#d8d2cb', rise: 2.8, drift: 2, grow: 1.4, thick: 0.5 });
        part(g, id, 'kiln', [-1.6, 0, 0.5], [drum, ...bands, box(0.4, 0.75, 1, kit.stone, { x: -0.9 }), box(0.4, 0.65, 1, kit.stone, { x: 0.9 }), box(0.8, 2.3, 1.2, grey, { x: -1.7 }), cyl(0.2, 0.26, 2.6, white, -1.7, 2.3, -0.2), box(0.12, 0.7, 0.7, fire, { x: 1.62, y: 0.85 })], puffing(smoke));
        const frame = []; for (let f = 0; f < 3; f++) { frame.push(box(3.3, 0.22, 2.3, grey, { y: 1.45 + f * 1.67 })); for (const x of [-1.45, 0, 1.45]) for (const z of [-0.95, 0.95]) frame.push(box(0.24, 1.45, 0.24, grey, { x, y: f * 1.67, z })); } part(g, id, 'concrete', [2.1, 0, -0.9], frame);
        const crane = new THREE.Group(); crane.add(box(0.34, 9.5, 0.34, gold), box(8, 0.3, 0.3, gold, { x: 1.6, y: 9.2 }), box(0.9, 0.8, 0.6, grey, { x: -2, y: 8.6 }), box(0.7, 0.8, 0.6, kit.glassDark, { x: 0.45, y: 8.5 }), box(0.04, 2.6, 0.04, kit.iron, { x: 3.6, y: 6.6 }), box(0.9, 0.2, 0.3, rust, { x: 3.6, y: 6.4 })); place(crane, 42.4, -8.4);
      }

      /** A room with its front taken off. */
      const room = (g, wall, tiles) => { g.add(box(6.8, 0.18, 4, tiles, { y: 0 }), box(6.8, 3.4, 0.2, wall, { y: 0.18, z: -1.9 }), box(0.2, 3.4, 3.2, wall, { x: 3.3, y: 0.18, z: -0.3 }), box(7.2, 0.28, 4, kit.slate, { y: 3.58, z: -0.4 })); g.add(box(0.05, 0.7, 0.05, kit.iron, { y: 2.88, z: 0 }), cyl(0.12, 0.34, 0.26, bulb, 0, 2.66, 0)); };
      const tile = M.brick(['cream', 'stone3', 'cream'], 'stone2');
      const pot = (x, y, z, m = steel) => [cyl(0.26, 0.24, 0.3, m, x, y, z), box(0.72, 0.05, 0.1, dark, { x, y: y + 0.2, z })];
      // the kitchen, and a table outside with a gas bottle
      {
        const id = 'clean-cooking'; const g = at(id); room(g, flat('#e6cf9f'), tile); M.glazing(kit, g, { x: 1.5, y: 1.5, z: -1.78, cols: 2, rows: 1, cw: 16, ch: 26, frame: 'white' });
        g.add(box(1.5, 1, 0.9, teal, { x: 0.9, y: 0.18, z: -1.3 }), box(1.6, 0.1, 1, kit.paleWood, { x: 0.9, y: 1.18, z: -1.3 }), box(1.4, 1, 0.9, teal, { x: -2.5, y: 0.18, z: -1.3 }), box(1.5, 0.1, 1, kit.paleWood, { x: -2.5, y: 1.18, z: -1.3 }), box(1.4, 0.9, 0.5, teal, { x: -2.5, y: 2.3, z: -1.55 }));
        const rings = [-0.33, 0.33].flatMap((x) => [cyl(0.22, 0.22, 0.06, flame, x, 1.12, 0.05), ...pot(x, 1.19, 0.05, x < 0 ? red : steel)]); part(g, id, 'stove', [-0.9, 0.18, -1.2], [box(1.5, 1.12, 0.95, white), box(1.1, 0.5, 0.06, kit.glassDark, { y: 0.25, z: 0.48 }), box(1.1, 0.06, 0.1, trim, { y: 0.84, z: 0.5 }), ...rings]);
        g.add(box(1.7, 0.1, 0.9, kit.paleWood, { x: 1.5, y: 0.95, z: 1.1 })); for (const x of [0.8, 2.2]) for (const z of [0.8, 1.4]) g.add(box(0.1, 0.8, 0.1, kit.wood, { x, y: 0.18, z }));
        part(g, id, 'bottle', [1.5, 1.05, 1.1], [cyl(0.24, 0.24, 0.42, blue, -0.35), cyl(0.09, 0.09, 0.12, trim, -0.35, 0.42), box(0.55, 0.12, 0.5, dark, { x: 0.32 }), cyl(0.18, 0.18, 0.05, flame, 0.32, 0.12), ...pot(0.32, 0.18, 0, gold)]);
      }
      // the pantry
      {
        const id = 'plastics-oil'; const g = at(id); room(g, mint, tile); for (const y of [1, 1.75, 2.5]) g.add(box(3.7, 0.09, 0.7, kit.paleWood, { x: 1.1, y, z: -1.4 })); for (const x of [-0.7, 2.9]) g.add(box(0.1, 2.6, 0.7, kit.wood, { x, y: 0.18, z: -1.4 }));
        part(g, id, 'fridge', [-2.2, 0.18, -1.1], [box(1.35, 2.5, 1.1, white), box(1.37, 0.05, 1.12, trim, { y: 1.6 }), box(0.07, 0.6, 0.08, trim, { x: 0.48, y: 0.85, z: 0.57 }), box(0.07, 0.4, 0.08, trim, { x: 0.48, y: 1.85, z: 0.57 })]);
        const tubs = []; [0.09, 0.84, 1.59].forEach((y, r) => { for (let i = 0; i < 6; i++) { const m = [red, blue, gold, white, teal][(i + r * 2) % 5]; const x = -1.45 + i * 0.58; if ((i + r) % 3 === 0) tubs.push(cyl(0.15, 0.17, 0.4, m, x, y), cyl(0.07, 0.07, 0.1, white, x, y + 0.4)); else tubs.push(box(0.44, 0.28, 0.44, m, { x, y }), box(0.48, 0.06, 0.48, white, { x, y: y + 0.28 })); } }); part(g, id, 'plastic', [1.1, 1, -1.4], tubs);
        for (const x of [0.2, 1.6]) g.add(box(1, 0.55, 0.6, kit.wood, { x, y: 0.18, z: -1.3 })); g.add(cyl(0.16, 0.16, 0.4, kit.glassDark, 2.6, 0.18, -1.2));
      }

      // the hospital
      {
        const id = 'hospital'; const g = at(id); const clinic = M.block(7, 5.2, 3.6, white, trim); clinic.position.set(0.4, 0, -4); g.add(clinic); const glow = kit.lamp(null, '#ffd488', 1.5);
        for (let f = 0; f < 2; f++) for (let i = 0; i < 4; i++) M.glazing({ ...kit, pane: glow }, clinic, { x: -2.5 + i * 1.67, y: 0.8 + f * 2.3, z: 1.8, cols: 2, rows: 1, cw: 13, ch: 28, frame: 'stone1' });
        clinic.add(panel(cutout(M.sign(letterH)), { x: 0, y: 4.42, z: 1.98, scale: 0.9 }));
        part(g, id, 'power', [3.1, 0, -0.6], [box(1.5, 1.2, 0.9, dark), box(1.1, 0.5, 0.06, trim, { y: 0.4, z: 0.46 }), cyl(0.09, 0.09, 0.7, trim, 0.5, 1.2), box(0.24, 0.16, 0.06, bulb, { x: -0.45, y: 0.95, z: 0.46 })], (level) => { glow.userData.strength = 1.5 * Math.max(0, level * 1.4 - 0.4); });
        const van = M.car(kit, 'van', '#fbfaf4', kit.red); van.add(box(0.3, 0.16, 1.1, kit.lamp(null, '#5aa8ff', 3), { x: 0.6, y: 2.3 })); van.scale.setScalar(0.82); const holder = new THREE.Group(); holder.add(van); part(g, id, 'ambulance', [-1.7, 0, 0], [holder]);
        g.add(box(1.9, 0.08, 0.8, steel, { x: 1.7, y: 0.9, z: 1.4 }), box(1.9, 0.06, 0.8, steel, { x: 1.7, y: 0.35, z: 1.4 })); for (const x of [0.85, 2.55]) for (const z of [1.1, 1.7]) g.add(box(0.07, 0.9, 0.07, trim, { x, z }));
        const syringe = cyl(0.07, 0.07, 0.55, white); syringe.rotation.z = Math.PI / 2; syringe.position.set(0.55, 0.1, 0.22); const plunger = cyl(0.035, 0.035, 0.3, blue); plunger.rotation.z = Math.PI / 2; plunger.position.set(0.2, 0.1, 0.22);
        part(g, id, 'supplies', [1.7, 0.98, 1.4], [box(0.5, 0.3, 0.4, blue, { x: -0.6 }), box(0.24, 0.12, 0.1, white, { x: -0.6, y: 0.3 }), cyl(0.11, 0.11, 0.3, gold, -0.12, 0, 0.1), cyl(0.12, 0.12, 0.08, white, -0.12, 0.3, 0.1), cyl(0.11, 0.11, 0.3, red, 0.16, 0, -0.12), cyl(0.12, 0.12, 0.08, white, 0.16, 0.3, -0.12), syringe, plunger, box(0.04, 0.95, 0.04, trim, { x: 0.8, z: -0.2 }), box(0.3, 0.42, 0.12, mint, { x: 0.8, y: 0.9, z: -0.2 })]);
      }

      // the end: a signpost with three arms, one for each answer
      const post = new THREE.Group(); post.add(box(0.26, 4.4, 0.26, kit.wood)); [[flat('#7fbf6a'), 0.7, 3.5], [gold, -0.6, 2.8], [flat('#a3a0b8'), 0.6, 2.1]].forEach(([m, x, y]) => post.add(box(2.5, 0.55, 0.14, m, { x, y, z: 0.18 }))); place(post, 80.5 + SHIFT - 0.6, -3.6); place(M.bench(kit), 86.4, -2.8);

      // people at work
      const crew = [[23.6, 'leaf', 'skinTan', 1], [33.2, 'amber', 'skinDark', 1], [44.8, 'coral', 'skin', 1], [55.2, 'plum', 'skinDark', 1], [65.4, 'mint', 'skinTan', 1], [77.6, 'mint', 'skinDark', 1], [82, 'sky', 'skin', 0]];
      for (const [x, coat, skin, flip] of crew) cast(person({ coat, legs: 'denim', hat: null, mop: true, scarf: null, skin }), { x, z: -1.95, flip: !!flip }); cast(child({ dress: 'amber', hair: 'hair' }), { x: 9.6, z: -1.8, flip: true }, 0.8); cast(person({ coat: 'plum', skirt: true, short: true, apron: false, hat: null, mop: true, scarf: null, skin: 'skinTan' }), { x: 16.3, z: -1.95, flip: true });
      stroller({ coat: 'coral', legs: 'soot', hat: null, mop: true, scarf: null }, { from: 8, to: 26, z: -1, secs: 18, pace: 8 }); stroller({ coat: 'denim', skirt: true, short: true, apron: false, hat: null, mop: true, hair: 'blond', scarf: null, carry: 'bag' }, { from: 46, to: 64, z: -1, secs: 18, pace: 8, offset: 0.4 });
      for (const x of [3.4, 36.2, 57.4, 68.2]) place(M.streetLight(kit), x, -1.8);
      const lights = [[52.6, 2.4, -3.4], [63.3, 2.4, -3.4], [74, 3.4, -2], [83, 3, -1.6]].map((p) => { const l = new THREE.PointLight('#ffd9a0', 0, 11, 1.6); l.position.set(...p); scene.add(l); return l; });

      const plantY = hillAt(AREA, 20, -34) - 0.5; const plant = place(M.powerStation(kit, 3), 20, -34, plantY); plant.scale.setScalar(0.8); for (const [a, b, c] of plant.userData.tops) chimney(20 + a * 0.8, plantY + b * 0.8, -34 + c, 8, 1.7, { colour: '#c9c4c0', rise: 4, drift: 6, grow: 2, thick: 0.6 });
      const mill = place(M.turbine(white), 66, -32, hillAt(AREA, 66, -32) - 0.4); mill.scale.setScalar(0.66);
      const trees = []; for (let i = 0; i < 17; i++) { const x = -8 + i * 6.3 + rand() * 2; if (x > 21 && x < 47) continue; trees.push({ x, z: -11.4 - rand() * 2.6, r: 1.8 + rand() * 0.4, t: 1.7 }); }
      for (let i = 0; i < 110; i++) { const z = -17 - rand() * 48; const x = 42 + (rand() - 0.5) * (100 - z * 1.7); if ((Math.abs(x - 21) < 7 && z > -42) || (Math.abs(x - 66) < 4 && z > -36)) continue; trees.push({ x, z, y: hillAt(AREA, x, z) - 0.1, r: 1.5 + rand() * 1.1, t: 0.9 + rand() * 0.6, warm: rand() < 0.08 }); }
      for (const x of [-3, 13, 34, 47, 66, 88]) trees.push({ x, z: 7.6, r: 0.8, t: 0 });
      scene.add(...B.forest(kit, trees, true));
      const spots = []; for (let i = 0; i < 1900; i++) { const back = rand() < 0.45; const x = -13 + rand() * 112; const z = back ? -2.4 - rand() * 12 : 1.9 + rand() * 6; if (back && z > -9 && (x > 15.6 && x < 80 || Math.abs(x - 9.1) < 4)) continue; spots.push({ x, z, s: 0.45 + rand() * 0.45, kind: rand() < 0.3 ? 3 + Math.floor(rand() * 3) : Math.floor(rand() * 3) }); } scene.add(...B.plants(spots, ['leaf1', 'leaf2', 'leaf3', 'leaf4']));

      pointer = panel(cutout(S.markerArt(), { emissive: '#7fd0ff', emissiveIntensity: 1 }), { scale: 0.7 }); pointer.visible = false; pointer.receiveShadow = false; scene.add(pointer);
      let last = 0;
      scene.background = new THREE.Color(); // above the painted sky, when the phone view tilts up
      onUpdate(({ time, day }) => {
        scene.background.copy(day.top); const dt = Math.max(0, time - last); last = time; mill.userData.hub.rotation.z = -time * 0.7; for (const l of lights) l.intensity = Math.max(0, day.lamp - 0.15) * 10;
        for (const p of parts.values()) if (p.t < 1) { p.t = Math.min(1, p.t + dt / SECONDS); p.at = p.from + (p.goal - p.from) * ease(p.t); p.show(p.at); }
        const p = parts.get(pointed); pointer.visible = !!p; if (p) pointer.position.set(p.x, p.top + 0.55 + Math.sin(time * 2.6) * 0.07, p.z);
      });
    },
  });
  /** Takes fuel away or puts it back. now: at once, for reduced motion or a return visit. */
  const setMode = (factId, mode, now = false) => { for (const part of removalFor(factId).parts) { const p = parts.get(`${factId}/${part.id}`); Object.assign(p, { from: p.at, goal: levelOf(part, mode), t: now ? 1 : 0 }); if (now) { p.at = p.goal; p.show(p.at); } } };
  /** Marks one part, or none. */
  const point = (factId, id) => { pointed = id ? `${factId}/${id}` : null; };
  const ray = new THREE.Raycaster();
  /** The part under a point of the picture (-1 to 1 each way), or null. */
  const pick = (x, y, camera) => {
    ray.setFromCamera(new THREE.Vector2(x, y), camera);
    const hits = ray.intersectObjects([...parts.values()].flatMap((p) => [p.solid, p.outline]).filter((o) => o.visible), true).filter((h) => h.object.isMesh);
    for (let o = hits[0]?.object; o; o = o.parent) if (o.userData.part) return o.userData.part;
    return null;
  };
  return { ...stage, setMode, point, pick, parts };
}
