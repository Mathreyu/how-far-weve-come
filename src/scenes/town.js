import * as THREE from 'three';
import * as S from '../art/surfaces.js';
import { child, ox, person } from '../art/people.js';
import { rng } from '../art/px.js';
import { box, cutout, panel, texture } from '../engine/materials.js';
import * as B from './build.js';
import * as M from './modern.js';
import { createStage } from './stage.js';
import { addTerrain, hillAt } from './terrain.js';

const AREA = { x: -34, z: -18, w: 68, h: 46 };
const CARS = 8;
const LOOK_Z = -1.4; const PITCH = 0.47; const HALF_WIDTH = 13; const HALF_HEIGHT = 8.6;
// One long golden evening, dim enough to see which windows are lit.
const LIGHT = { top: '#5f7fb8', mid: '#d9b8a0', low: '#ffd9a0', glow: '#ffcf8a', disc: [0.2, 0.1], sunAt: [9, 9, 9], sun: '#ffd9a0', power: 3.1, sky: '#b9c4e6', earth: '#7d7050', fill: 1.75, fog: '#d9c4ae', lamp: 1, lift: '#3b3f80', shafts: 0, rain: 0, mist: 0, vivid: 1.22 };
const clamp01 = (v) => Math.min(1, Math.max(0, v));

function ground({ x, z, px, py, base, grain }) {
  if (Math.abs(z) < 0.95) return S.blend(S.slabs(px, py, 24, 21, ['stone3', 'cream', 'stone3'], 'stone2'), 'cream', 0.3);
  if (z > 1.15 && z < 4.45) return Math.abs(z - 2.8) < 0.07 && Math.floor(x / 0.9) % 2 === 0 ? 'cream' : S.blend('stone0', 'stone1', 0.25 + grain * 0.35);
  if (z > 0.9 && z < 4.7) return S.blend('stone3', 'stone2', grain);
  if (x > 3 && x < 11 && z > 5.6 && z < 10.6) return S.blend(z % 0.9 > 0.45 ? 'earth1' : 'earth2', 'earth0', grain * 0.4);
  return base;
}

/** The lane before it is paved: trodden earth with two ruts and grass in the middle. */
const lane = ({ x, z, base, grain }) => { const edge = Math.abs(z - 1.9 - Math.sin(x * 0.35) * 0.25); if (edge > 1.5 + grain * 0.25) return base; const rut = Math.min(Math.abs(edge - 0.75), 1); return S.blend(rut < 0.22 ? 'earth0' : 'earth2', edge < 0.3 ? 'leaf2' : 'earth1', 0.25 + grain * 0.45); };

export function createTown() {
  const sets = []; // functions that show one moment of the town
  let look; let current = null; let grass = [];
  const day = { ...LIGHT };
  const stage = createStage({
    day: [{ at: 0, ...day }, { at: 1, ...day }], bounds: { min: -1, max: 1 }, stops: [], start: -0.4, fog: [70, 210], hero: { hat: null, mop: true, coat: 'sky', legs: 'denim', carry: 'satchel' }, kitOptions: { frame: ['stone1', 'white', 'white'], glow: '#ffc77a', shine: 1.3 },
    build({ scene, kit, place, cast, stroller, chimney, onUpdate }) {
      const rand = rng(417);
      // the village's huts use the old thatch and rubble, so they are made before the kit is modernised
      const HOMES = [[-9.6, -4.1, '#e8d3a4', 0], [-6.2, -4.3, '#c98a72', 1], [-10, 7.4, '#a9c3cf', 2], [-6.6, 7.7, '#eadfca', 0], [-3.2, 7.3, '#d7a874', 1], [-4.9, 11.8, '#b9cda8', 2], [-8.5, 12, '#d99a88', 0]];
      const huts = HOMES.map(([x, z], i) => { const h = place(B.cottage(kit, { poor: i % 2 === 0, w: 4.2, d: 3.1, h: 1.95, rise: 1.75, doorAt: i % 3 ? 0.5 : -0.4, windows: [[i % 3 ? -1.2 : 1.3, i % 3 === 1 ? 'lit' : 'boarded']], chimney: i % 3 ? 1.3 : -1.3 }), x, z, 0); h.scale.setScalar(0.62); return h; });
      const well = place(B.well(kit), 1.4, -2.6); well.scale.setScalar(0.72); const pen = place(B.fence(kit, 5), 8.6, 4.95); pen.scale.setScalar(0.7);
      M.modernise(kit);

      addTerrain(scene, AREA, S.paintGround(AREA, S.LUSH, ground), { middle: 0, ramp: S.LUSH }); grass = scene.children.slice(-2).map((m) => m.material);
      const front = new THREE.PlaneGeometry(260, 90); front.rotateX(-Math.PI / 2); front.translate(0, -0.07, 70); const fp = front.attributes.position; for (let i = 0; i < fp.count; i++) front.attributes.uv.setXY(i, fp.getX(i) / 10.67, -fp.getZ(i) / 10.67); const lawn = new THREE.Mesh(front, grass[1]); lawn.receiveShadow = true; scene.add(lawn); // seen below the town in tall windows
      // the earth lane lies over the paved road and is rolled back from the left as the road is built
      const LANE = { x: -34, z: -1.05, w: 68, h: 5.875 }; const laneMap = S.paintGround(LANE, S.LUSH, lane); const laneSkin = cutout(laneMap); const earth = panel(laneSkin, { w: LANE.w, h: LANE.h }); earth.geometry.translate(-LANE.w / 2, -LANE.h / 2, 0); earth.rotation.x = -Math.PI / 2; earth.position.set(34, 0.03, LANE.z); earth.receiveShadow = true; scene.add(earth);
      const laneUv = earth.geometry.attributes.uv; const lanePos = earth.geometry.attributes.position; const LU = Array.from({ length: laneUv.count }, (_, i) => laneUv.getX(i)); const LX = Array.from({ length: lanePos.count }, (_, i) => lanePos.getX(i));
      sets.push((y) => { const k = 1 - y.grown.road; earth.visible = k > 0.005; for (let i = 0; i < LU.length; i++) { lanePos.setX(i, LX[i] * k); laneUv.setX(i, 1 - (1 - LU[i]) * k); } lanePos.needsUpdate = laneUv.needsUpdate = true; });

      const flat = (c, kind = 'plaster') => M.paint(c, kind);
      const white = flat('#f4f1e8'); const trim = flat('#8fa0ae', 'metal'); const steel = flat('#aab3c2', 'metal'); const dark = flat('#575a6c', 'metal'); const mint = flat('#8fd0b0', 'metal');
      const glowing = (strength, level, colour = '#ffc77a') => { const m = kit.lamp(null, colour, strength); sets.push((y) => { m.userData.strength = strength * clamp01(level(y)); }); return m; };
      const runs = (y, id) => y.runs?.[id] ?? 1;
      /** Shows an object at 0 to 1 of its size, standing on the ground. */
      const grow = (o, v) => { const k = clamp01(v); o.visible = k > 0.03; o.scale.setScalar(Math.max(0.03, k) * (o.userData.size ?? 1)); return o; };
      const sized = (o, size) => { o.userData.size = size; o.scale.setScalar(size); return o; };
      const rises = (o, id, only = () => true) => { sets.push((y) => grow(o, only(y) ? y.grown[id] : 0)); return o; };
      /** Smoke whose number of puffs follows a level from 0 to 1. */
      const smoke = (level, ...args) => { const puffs = chimney(...args); sets.push((y) => { const v = level(y); puffs.forEach((m, i) => { m.visible = i / puffs.length < v; }); }); };
      const from = (id) => (y) => y.source === id;

      // the power station: which one depends on the choice
      const burning = (id) => (y) => (y.source === id ? y.light : 0);
      const coalPlant = rises(place(sized(M.powerStation(kit, 2), 0.62), -7.6, -9.6), 'power', from('coal')); coalPlant.userData.tops.forEach(([a, b, c]) => smoke(burning('coal'), -7.6 + a * 0.62, b * 0.62, -9.6 + c * 0.62, 10, 1.1, { colour: '#8f8886', rise: 2.8, drift: 3.4, grow: 1.9, thick: 0.75 }));
      const heap = M.heap(kit, 1.5, 0.95, 0.9); const pile = new THREE.Group(); pile.add(heap); rises(place(pile, -9.4, -7.2), 'power', from('coal'));
      const gasPlant = rises(place(sized(M.powerStation(kit, 1), 0.62), -7.6, -9.6), 'power', from('gas')); gasPlant.userData.tops.forEach(([a, b, c]) => smoke((y) => burning('gas')(y) * 0.7, -7.6 + a * 0.62, b * 0.62, -9.6 + c * 0.62, 7, 0.7, { colour: '#dedad6', rise: 2.2, drift: 2.4, grow: 1.2, thick: 0.4 }));
      const tanks = new THREE.Group(); for (const x of [0, 1.15]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.1, 14), steel); t.position.set(x, 0.55, 0); t.castShadow = t.receiveShadow = true; tanks.add(t); } rises(place(tanks, -10, -7.2), 'power', from('gas'));
      const reactor = new THREE.Group(); const tower = M.coolingTower(flat('#d6d2c6')); tower.castShadow = true; const dome = M.silo(white, white); dome.scale.set(1.9, 1.05, 1.9); dome.position.set(8.4, 0, 1); reactor.add(tower, dome, box(7, 3, 4, white, { x: 11.5, z: 3.5 })); rises(place(sized(reactor, 0.34), -9.4, -9.8), 'power', from('nuclear')); smoke(burning('nuclear'), -9.4, 4.1, -9.8, 6, 1.1, { colour: '#f2f0ec', rise: 1.8, drift: 1.6, grow: 1.3, thick: 0.45 });
      const mills = [[-11.4, -13], [-7.6, -14], [-3.8, -13]].map(([x, z]) => rises(place(sized(M.turbine(white), 0.5), x, z), 'power', from('wind')));
      for (const [x, z] of [[-9.4, -11.6], [-5.9, -11.6]]) { const r = place(sized(M.solarRow(3), 0.95), x, z, 0.35); rises(r, 'power', from('wind')); }
      const store = new THREE.Group(); for (const x of [-0.5, 0.35]) store.add(box(0.62, 0.9, 0.8, white, { x }), box(0.5, 0.1, 0.06, mint, { x, y: 0.62, z: 0.41 })); rises(place(store, -3.4, -10.6), 'power', from('wind'));
      const dam = new THREE.Group(); const pool = new THREE.Mesh(new THREE.PlaneGeometry(9, 4), new THREE.MeshLambertMaterial({ color: '#5b93b8', emissive: '#3f7fa8', emissiveIntensity: 0.35 })); pool.rotation.x = -Math.PI / 2; pool.position.set(0, 2.5, -2.3); const concrete = flat('#cfcabc'); dam.add(pool, box(9.6, 2.9, 0.8, concrete), box(0.8, 3.1, 4.6, concrete, { x: -4.7, z: -2.2 }), box(0.8, 3.1, 4.6, concrete, { x: 4.7, z: -2.2 }), box(2.2, 1.2, 1.2, white, { x: 2.6, z: 1 }));
      const spray = new THREE.MeshLambertMaterial({ color: '#d8ecf4', emissive: '#9ac8de', emissiveIntensity: 0.4 }); for (const x of [-2.4, -1, 0.4]) dam.add(box(0.7, 2.1, 0.12, spray, { x, z: 0.46 })); rises(place(sized(dam, 0.85), -7.4, -8.8), 'power', from('hydro'));

      // street lamps and power lines arrive with the power station
      const lines = new THREE.Group(); scene.add(lines); M.poles(kit, lines, [-13, -7.8, -2.6, 2.6, 7.8, 13], -6.9); lines.scale.y = 0.75; sets.push((y) => { lines.visible = y.grown.power > 0.6; });
      const street = glowing(3.2, (y) => y.light, '#fff0cf'); for (const x of [-9, -3, 3, 9]) { const g = new THREE.Group(); g.add(box(0.1, 3, 0.1, kit.iron), box(0.08, 0.08, 0.9, kit.iron, { y: 2.95, z: 0.4 })); const l = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.44), street); l.position.set(0, 2.9, 0.7); g.add(l); rises(place(g, x, 0.95 - 2), 'power'); }

      // homes: huts become houses, one after another, as people earn more
      const smoky = (y) => 1 - y.grown.stoves * runs(y, 'stoves');
      HOMES.forEach(([x, z, wall, r], i) => {
        const pane = glowing(1.5, (y) => (y.light > 0.02 ? y.light : 0.12)); const roofing = M.brick([['earth1', 'red', 'earth2'], ['night', 'dusk', 'stone1'], ['earth2', 'earth1', 'earth1']][r], 'ink');
        const h = place(M.house({ ...kit, pane }, { w: 4.4, d: 3.2, h: 2.3, rise: 1.5, wall: flat(wall), roofing, door: 'white', windows: [[-1.4, 0.9, 'lit'], [1.4, 0.9, 'lit']], chimney: 1.4 }), x, z); sized(h, 0.62); const at = 3600 + ((i * 3) % HOMES.length) * 1100; // income at which this family rebuilds
        sets.push((y) => { const k = clamp01((y.built_income - at) / 500); huts[i].visible = k < 0.5; grow(h, k < 0.5 ? 0 : 0.55 + 0.45 * k); });
        const top = [x + (i % 3 ? 0.8 : -0.8), 2.85, z - 0.3]; smoke(smoky, ...top, 7, 0.62, { colour: '#7d7672', rise: 1.7, drift: 1.2, grow: 1.5, thick: 0.75 });
        const bottle = new THREE.Group(); for (const dx of [0, 0.26]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.5, 10), flat(dx ? '#d8a848' : '#c8503f', 'metal')); b.position.set(dx, 0.25, 0); b.castShadow = true; bottle.add(b); } rises(place(bottle, x - 1.7, z + 0.95), 'stoves');
        const cooler = new THREE.Group(); cooler.add(box(0.62, 0.45, 0.3, white), box(0.3, 0.3, 0.04, dark, { x: -0.1, y: 0.08, z: 0.16 })); cooler.position.set(x + 1.72, 0, z + 0.95); const aerial = new THREE.Group(); aerial.add(box(0.05, 0.9, 0.05, kit.iron), box(0.7, 0.05, 0.05, kit.iron, { y: 0.7 }), box(0.5, 0.05, 0.05, kit.iron, { y: 0.5 })); aerial.position.set(x - 0.5, 2.3, z); scene.add(cooler, aerial); rises(cooler, 'homes'); rises(aerial, 'homes');
      });

      // clean water: a water tower, and the old well stays
      const tank = new THREE.Group(); for (const [x, z] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) tank.add(box(0.14, 3.4, 0.14, trim, { x, z })); const barrel = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 1.6, 16), flat('#6fb0cc', 'metal')); barrel.position.y = 4.2; const cap = new THREE.Mesh(new THREE.ConeGeometry(1.35, 0.7, 16), white); cap.position.y = 5.35; barrel.castShadow = cap.castShadow = true; tank.add(barrel, cap); rises(place(sized(tank, 0.95), 2, -8), 'water');
      const tap = new THREE.Group(); tap.add(box(0.5, 0.2, 0.5, kit.stone), box(0.12, 0.8, 0.12, steel), box(0.12, 0.1, 0.34, steel, { y: 0.72, z: 0.16 })); rises(place(tap, 2.4, 5.1), 'water');

      // the clinic, which keeps its lights longest once it has power
      const clinic = M.block(5.6, 3.6, 3, white, trim); const glow = glowing(1.6, (y) => 0.12 + y.light, '#ffd488'); for (let f = 0; f < 2; f++) for (let i = 0; i < 4; i++) M.glazing({ ...kit, pane: glow }, clinic, { x: -2 + i * 1.33, y: 0.6 + f * 1.45, z: 1.5, cols: 2, rows: 1, cw: 10, ch: 18, frame: 'stone1' });
      clinic.add(panel(cutout(M.sign((p, ink) => { for (const x of [16, 22]) p.rect(x, 3, 3, 9, ink); p.rect(18, 6, 5, 3, ink); })), { y: 3.95, z: 1.45, scale: 1.1 })); rises(place(sized(clinic, 0.82), -0.9, -4.3), 'clinic');

      // the school: a red roof, a bell and a flag
      const school = M.house({ ...kit, pane: glowing(1.5, (y) => 0.12 + y.light) }, { w: 6, d: 3.4, h: 2.5, rise: 1.7, wall: flat('#f0dcae'), roofing: M.brick(['red', 'rose', 'red'], 'earth0'), door: 'sky0', windows: [[-2.2, 0.9, 'lit'], [-1.1, 0.9, 'lit'], [1.1, 0.9, 'lit'], [2.2, 0.9, 'lit']] }); school.add(box(0.9, 1.1, 0.9, white, { y: 4 }), box(1.1, 0.16, 1.1, flat('#b8443a'), { y: 5.1 }), box(0.34, 0.34, 0.34, flat('#e0ab48', 'metal'), { y: 4.3, z: 0.36 }), box(0.08, 3.8, 0.08, steel, { x: 3.9, z: 1.2 }), box(1, 0.6, 0.04, flat('#4a90c8'), { x: 4.42, y: 3.1, z: 1.2 })); rises(place(sized(school, 0.72), 11.2, -4.6), 'school');

      // the factory, with what it makes standing outside
      const works = rises(place(sized(M.factory({ ...kit, pane: glowing(1.5, (y) => y.light * runs(y, 'factory')) }, M.brick()), 0.58), 5.2, -4.4), 'factory'); rises(place(sized(M.stack(M.brick(), 6.4, 0.42), 0.8), 8.4, -5.8), 'factory'); smoke((y) => (y.grown.factory > 0.95 ? runs(y, 'factory') : 0), 8.4, 5.3, -5.8, 8, 0.8, { colour: '#b3aca8', rise: 2.2, drift: 2.2, grow: 1.4, thick: 0.6 });
      const yard = place(new THREE.Group(), 5.4, -1.75); const tubs = ['#3f8f95', '#d8a848', '#c8503f', '#4a78a8', '#f4f1e8', '#8fbf6a'].map((c) => flat(c)); const goods = [...tubs.map((m, i) => box(0.52, 0.46, 0.5, m, { x: -2.2 + (i % 3) * 0.56, y: Math.floor(i / 3) * 0.47 })), ...Array.from({ length: 6 }, (_, i) => box(1.7, 0.2, 0.2, i % 2 ? steel : trim, { x: 1.7, y: Math.floor(i / 3) * 0.23, z: -0.28 + (i % 3) * 0.28 }))]; yard.add(...goods); sets.push((y) => goods.forEach((m, i) => { m.visible = y.grown.factory > 0.95 && runs(y, 'factory') > (((i * 5) % 12) + 0.3) / 12; }));

      // the farm: thin rows become tall wheat, and the ox makes way for a tractor
      const wheat = flat('#e3b648'); const leaf = flat('#8cbf52'); const stalks = []; for (let r = 0; r < 9; r++) for (let i = 0; i < 44; i++) stalks.push({ x: 3.4 + i * 0.165 + rand() * 0.06, z: 6 + r * 0.51 + rand() * 0.12, h: 0.55 + rand() * 0.3, k: rand(), young: i % 11 === 5 });
      const stem = new THREE.BoxGeometry(0.11, 1, 0.11); stem.translate(0, 0.5, 0); const o = new THREE.Object3D(); const crops = [false, true].map((young) => { const list = stalks.filter((s) => s.young === young); const m = new THREE.InstancedMesh(stem, young ? leaf : wheat, list.length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return [m, list]; }); let grown = -1;
      sets.push((y) => { const food = 0.38 + 0.62 * y.grown.farm * runs(y, 'farm'); if (Math.abs(food - grown) < 0.004) return; grown = food; for (const [m, list] of crops) { list.forEach((s, i) => { o.position.set(s.x, 0, s.z); o.scale.set(1, s.h * (food > s.k * 0.98 ? 0.45 + 0.6 * food : 0.14), 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; } });
      const tractor = rises(place(sized(M.tractor(kit, '#b8443a', { coat: 'leaf', legs: 'denim', hat: 'straw', skin: 'skinDark' }), 0.62), 12.4, 8.4), 'farm'); const beast = cast(ox(), { x: 12.3, z: 7.4, flip: true }, 1.9); beast.userData.size = 0.75; sets.push((y) => grow(beast, 1 - y.grown.farm));
      const barn = place(M.house(kit, { w: 4.4, d: 3.2, h: 2.6, rise: 1.8, wall: flat('#a8483c', 'boards'), roofing: kit.slate, door: 'white', windows: [] }), 12.4, 12); barn.scale.setScalar(0.72); const stacks = [[8.6, 12.2], [6.8, 12.6], [5, 12.3]].map(([x, z]) => sized(place(B.haystack(kit), x, z), 0.62)); sets.push((y) => stacks.forEach((h, i) => grow(h, i ? y.grown.farm : 1)));

      // the paved road brings a petrol station and traffic, more of it as people earn more
      rises(place(sized(M.petrolStation(kit), 0.5), -0.1, 6.6), 'road');
      const fleet = Array.from({ length: CARS }, (_, i) => { const m = M.car(kit, ['van', 'classic', 'modern'][i % 3], ['#d8a848', '#b8504a', '#4a78a8', '#6b7f5a'][i % 4]); const dir = i % 2 ? 1 : -1; m.scale.set(dir * 0.52, 0.52, 0.52); m.position.z = dir > 0 ? 3.6 : 2; scene.add(m); return { m, dir, speed: 2.2 + (i % 3) * 0.12, start: i * 7.3 }; });
      const order = [0, 5, 2, 7, 4, 1, 6, 3]; let flow = 0; sets.push((y) => { flow = y.grown.road > 0.98 ? runs(y, 'road') * clamp01(0.3 + (y.built_income - 3500) / 12000) : 0; });

      // people: more children play in the street as more of them grow up
      const pose = (coat, skin = 'skin') => person({ coat, legs: 'denim', hat: null, mop: true, scarf: null, skin });
      cast(pose('mint', 'skinDark'), { x: 2.6, z: -1.7 }); cast(pose('amber', 'skinTan'), { x: -3.6, z: 5.6 }); cast(pose('leaf'), { x: 11.4, z: 6.4, flip: true });
      const kids = [['coral', -4.4, 5.7], ['sky', 9.4, -1.9], ['amber', 10.3, -1.6], ['leaf', -5.3, 5.4], ['plum', 11.2, -2], ['mint', -7.9, -1.7], ['coral', -8.6, -1.5]].map(([dress, x, z], i) => cast(child({ dress, hair: i % 2 ? 'hair' : 'blond', skin: ['skin', 'skinTan', 'skinDark'][i % 3] }), { x, z, flip: i % 2 > 0 }, 0.8)); sets.push((y) => kids.forEach((k, i) => { k.visible = i < 2 + (6 - y.child) * 1.2; }));
      stroller({ coat: 'coral', legs: 'soot', hat: null, mop: true, scarf: null }, { from: -11, to: 1, z: -0.5, secs: 22, pace: 6 }); stroller({ coat: 'plum', skirt: true, short: true, apron: false, hat: null, mop: true, hair: 'blond', scarf: null, carry: 'bag' }, { from: 1, to: 12, z: 0.3, secs: 20, pace: 6, offset: 0.4 });

      const trees = []; for (const [x, z] of [[-12.8, -5], [-13, -2.2], [-3.7, -5], [14.9, -5.4], [14.4, -9], [-12.6, 6.4], [-1.2, 10], [2, 9.4], [-13, 10.6], [14.8, 6.6], [2.2, 13.6], [-1.6, 13.8], [-12, 14.8]]) trees.push({ x, z, r: 0.85 + rand() * 0.3, t: 0.8 });
      for (let i = 0; i < 46; i++) { const side = rand() < 0.5 ? -1 : 1; trees.push({ x: side * (16 + rand() * 16), z: -14 + rand() * 34, r: 1 + rand() * 0.5, t: 0.8, warm: rand() < 0.06 }); }
      for (let i = trees.length - 1; i >= 0; i--) if (trees[i].z > 0.2 && trees[i].z < 5.8) trees.splice(i, 1);
      for (let i = 0; i < 130; i++) { const z = -17 - rand() * 50; const x = (rand() - 0.5) * (76 - z * 1.7); trees.push({ x, z, y: hillAt(AREA, x, z) - 0.1, r: 1.4 + rand(), t: 0.8 + rand() * 0.5, warm: rand() < 0.08 }); }
      scene.add(...B.forest(kit, trees, true));
      const spots = []; for (let i = 0; i < 1500; i++) { const x = -24 + rand() * 48; const z = rand() < 0.4 ? -14 + rand() * 12.6 : 4.9 + rand() * 14; if ((x > 2.6 && x < 11.4 && z > 5.3 && z < 11) || HOMES.some(([hx, hz]) => Math.abs(x - hx) < 1.6 && Math.abs(z - hz) < 1.2)) continue; spots.push({ x, z, s: 0.4 + rand() * 0.4, kind: rand() < 0.22 ? 3 + Math.floor(rand() * 3) : Math.floor(rand() * 3) }); } scene.add(...B.plants(spots, ['leaf1', 'leaf2', 'leaf3', 'leaf4']));

      // haze: from kitchen fires at first, and from a coal power station
      const mist = S.paint(4, 80, () => 'white'); for (let y = 0; y < 80; y++) for (let x = 0; x < 4; x++) mist.data[(y * 4 + x) * 4 + 3] = 255 * clamp01((62 - y) / 26); // clear at the ground, so it leaves no line there
      const hazeMap = new THREE.MeshBasicMaterial({ map: texture(mist), color: '#b39a86', transparent: true, opacity: 0, depthWrite: false, fog: false }); const haze = [-6, -11, -15].map((z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(120, 40), hazeMap); m.position.set(0, 12, z); scene.add(m); return m; });
      sets.push((y) => { const v = Math.min(1, smoky(y) * 0.75 + burning('coal')(y) * 0.3); hazeMap.opacity = 0.09 * v; for (const m of haze) m.visible = v > 0.02; });
      // a poor or switched-off town is dimmer and greyer
      const lights = scene.children.filter((l) => l.isLight); let gloom = 0; const fresh = new THREE.Color('#ffffff'); const dry = new THREE.Color('#d8b27c'); sets.push((y) => { gloom = Math.max(0.45 * clamp01((7000 - y.income) / 4200), 0.75 * (y.off ?? 0) * (y.grown.power ? 1 : 0.6)); look = 1.26 - 0.5 * gloom; for (const m of [...grass, laneSkin]) m.color.copy(fresh).lerp(dry, clamp01((7000 - y.built_income) / 4200)); });

      scene.background = new THREE.Color(); let last = 0; works.userData.base = true;
      onUpdate(({ time, day: now }) => {
        scene.background.copy(now.low); for (const l of lights) l.intensity *= 1 - 0.42 * gloom; const dt = Math.max(0, time - last); last = time;
        for (const m of kit.lamps) m.emissiveIntensity = now.lamp * m.userData.strength;
        mills.forEach((m, i) => { m.userData.hub.rotation.z = -time * (0.8 + i * 0.07); });
        fleet.forEach((c, i) => { c.m.visible = order[i] < flow * CARS - 0.4; c.m.position.x = c.dir * (((c.start + time * c.speed) % 60) - 30); });
        if (current && current.grown.farm > 0.9 && (current.runs?.farm ?? 1) > 0.7) tractor.userData.run = (tractor.userData.run ?? 0) + dt; tractor.position.z = 7.6 + Math.sin((tractor.userData.run ?? 0) * 0.3) * 1.2;
      });
    },
  });
  /** Shows one moment, from moment() or switchingOff() in town/model.js. */
  const show = (m) => { const y = { ...m, built_income: m.off ? m.wealth ?? m.income : m.income }; current = y; for (const fn of sets) fn(y); };
  const update = (state, dt, view) => { stage.update(state, dt, view); stage.look.colour = look ?? 1.2; stage.look.depth = 2.3; };
  /**
   * An angled view of the whole town, fitted into the part of the window that the panels leave free.
   * free: { x, y, w, h } in pixels.
   */
  const aim = (camera, w, h, free) => {
    const tan = Math.tan((camera.fov * Math.PI) / 360); camera.aspect = w / h;
    const d = Math.min(74, Math.max(28, HALF_WIDTH / (tan * camera.aspect * (free.w / w)), HALF_HEIGHT / (tan * (free.h / h))));
    camera.position.set(0, d * Math.sin(PITCH), LOOK_Z + 1.6 + d * Math.cos(PITCH)); camera.lookAt(0, 0.8, LOOK_Z + 1.6);
    camera.setViewOffset(w, h, w / 2 - (free.x + free.w / 2), h / 2 - (free.y + free.h / 2), w, h);
  };
  return { ...stage, update, show, aim, overview: true };
}
