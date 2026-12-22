import * as THREE from 'three';
import * as S from '../art/surfaces.js';
import { child, person } from '../art/people.js';
import { rng } from '../art/px.js';
import { box, cutout, panel } from '../engine/materials.js';
import * as B from './build.js';
import * as M from './modern.js';
import { createStage } from './stage.js';
import { addTerrain, hillAt } from './terrain.js';

const AREA = { x: -34, z: -18, w: 68, h: 46 };
const LIGHTS = 8; // groups of windows that go dark one after another
const CARS = 8;
const LOOK_Z = -1.4; const PITCH = 0.47; const HALF_WIDTH = 13; const HALF_HEIGHT = 8.6;
// One long golden afternoon, dim enough to see which windows are lit.
const LIGHT = { top: '#5f7fb8', mid: '#d9b8a0', low: '#ffd9a0', glow: '#ffcf8a', disc: [0.2, 0.1], sunAt: [9, 9, 9], sun: '#ffd9a0', power: 3.1, sky: '#b9c4e6', earth: '#7d7050', fill: 1.75, fog: '#d9c4ae', lamp: 1, lift: '#3b3f80', shafts: 0, rain: 0, mist: 0, vivid: 1.22 };
const clamp01 = (v) => Math.min(1, Math.max(0, v));

function ground({ x, z, px, py, base, grain }) {
  if (Math.abs(z) < 0.95) return S.blend(S.slabs(px, py, 24, 21, ['stone3', 'cream', 'stone3'], 'stone2'), 'cream', 0.3);
  if (z > 1.15 && z < 4.45) return Math.abs(z - 2.8) < 0.07 && Math.floor(x / 0.9) % 2 === 0 ? 'cream' : S.blend('stone0', 'stone1', 0.25 + grain * 0.35);
  if (z > 0.9 && z < 4.7) return S.blend('stone3', 'stone2', grain);
  if (x > 3 && x < 11 && z > 5.6 && z < 10.6) return S.blend(z % 0.9 > 0.45 ? 'earth1' : 'earth2', 'earth0', grain * 0.4);
  if (x > -11.4 && x < -3.4 && z < -6.8 && z > -12.6) return S.blend(S.slabs(px, py, 40, 30, ['stone2', 'stone3'], 'stone1'), 'earth3', 0.35);
  return base;
}

export function createTown() {
  const sets = []; // functions that show one year of the town
  let look; let current = null; let grass = [];
  const day = { ...LIGHT };
  const stage = createStage({
    day: [{ at: 0, ...day }, { at: 1, ...day }], bounds: { min: -1, max: 1 }, stops: [], start: -0.4, fog: [70, 210], hero: { hat: null, mop: true, coat: 'sky', legs: 'denim', carry: 'satchel' }, kitOptions: { frame: ['stone1', 'white', 'white'], glow: '#ffc77a', shine: 1.3 },
    build({ scene, kit, place, cast, stroller, chimney, onUpdate }) {
      M.modernise(kit); const rand = rng(417);
      addTerrain(scene, AREA, S.paintGround(AREA, S.LUSH, ground), { middle: 0, ramp: S.LUSH }); grass = scene.children.slice(-2).map((m) => m.material);
      const front = new THREE.PlaneGeometry(260, 90); front.rotateX(-Math.PI / 2); front.translate(0, -0.07, 70); const fp = front.attributes.position; for (let i = 0; i < fp.count; i++) front.attributes.uv.setXY(i, fp.getX(i) / 10.67, -fp.getZ(i) / 10.67); const lawn = new THREE.Mesh(front, grass[1]); lawn.receiveShadow = true; scene.add(lawn); // seen below the town in tall windows
      const flat = (c, kind = 'plaster') => M.paint(c, kind);
      const white = flat('#f4f1e8'); const trim = flat('#8fa0ae', 'metal'); const steel = flat('#aab3c2', 'metal'); const dark = flat('#575a6c', 'metal'); const mint = flat('#8fd0b0', 'metal');
      const panes = Array.from({ length: LIGHTS }, () => kit.lamp(null, '#ffc77a', 1.5)); let nextPane = 0;
      const lit = () => ({ ...kit, pane: panes[nextPane++ % LIGHTS] });
      const street = kit.lamp(null, '#fff0cf', 3.2);
      sets.push((y) => { panes.forEach((m, i) => { m.userData.strength = 1.5 * clamp01((y.power / 100) * LIGHTS - i); }); street.userData.strength = 3.2 * clamp01((y.power - 40) / 40); });
      /** Shows an object at 0 to 1 of its size, standing on the ground. */
      const grow = (o, v) => { const k = clamp01(v); o.visible = k > 0.03; o.scale.setScalar(Math.max(0.03, k) * (o.userData.size ?? 1)); return o; };
      const sized = (o, size) => { o.userData.size = size; o.scale.setScalar(size); return o; };
      /** Smoke whose number of puffs follows a level from 0 to 1. */
      const smoke = (level, ...args) => { const puffs = chimney(...args); sets.push((y) => { const v = level(y); puffs.forEach((m, i) => { m.visible = i / puffs.length < v; }); }); };

      // the power station, with its coal heap
      const plant = place(sized(M.powerStation(kit, 2), 0.62), -7.6, -9.6);
      plant.userData.tops.forEach(([a, b, c], i) => smoke((y) => (i ? y.left.coal : (y.left.gas + y.left.oil) / 2), -7.6 + a * 0.62, b * 0.62, -9.6 + c * 0.62, 9, 0.9, { colour: i ? '#a7a19e' : '#d2cdc8', rise: 2.6, drift: 3, grow: 1.6, thick: 0.6 }));
      const coal = place(M.heap(kit, 1.5, 0.95, 0.9), -9.4, -7.2); const coalSize = coal.scale.clone(); sets.push((y) => { coal.visible = y.left.coal > 0.02; coal.scale.copy(coalSize).multiplyScalar(Math.max(0.03, Math.sqrt(y.left.coal))); });
      for (const x of [-5.7, -4.6]) { const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 1, 14), steel); tank.position.set(x, 0.5, -7.3); tank.castShadow = tank.receiveShadow = true; scene.add(tank); const at = x; sets.push((y) => { const v = at < -5 ? y.left.oil : y.left.gas; tank.visible = v > 0.02; tank.scale.y = Math.max(0.03, v); tank.position.y = 0.5 * tank.scale.y; }); }

      // low-carbon power. Today's share stands already; the rest grows with the replacements.
      const share = (y) => clamp01((y.clean.power - 42.6) / 57.4); // 0 today, 1 when all power is low-carbon
      const tower = (x, z) => { const g = new THREE.Group(); const t = M.coolingTower(flat('#d6d2c6')); t.castShadow = true; g.add(t); return place(sized(g, 0.34), x, z); };
      tower(-1.6, -10.4); smoke(() => 1, -1.6, 4.1, -10.4, 6, 1.1, { colour: '#f2f0ec', rise: 1.8, drift: 1.6, grow: 1.3, thick: 0.45 });
      const second = tower(1.4, -11.6); sets.push((y) => grow(second, share(y) * 2)); smoke((y) => (share(y) > 0.45 ? 1 : 0), 1.4, 4.1, -11.6, 6, 1.1, { colour: '#f2f0ec', rise: 1.8, drift: 1.6, grow: 1.3, thick: 0.45 });
      const mills = [[4.4, -12, 0], [8, -12.4, 0.15], [11.6, -11.6, 0.55]].map(([x, z, from]) => { const m = place(sized(M.turbine(white), 0.5), x, z); if (from) sets.push((y) => grow(m, (share(y) - from) * 4)); return m; });
      [[11.4, -2.6, 0], [11.4, -4.1, 0.3], [11.4, -5.6, 0.5], [11.4, -7.1, 0.7]].forEach(([x, z, from]) => { const r = place(sized(M.solarRow(3), 0.72), x, z, 0.35); if (from) sets.push((y) => grow(r, (share(y) - from) * 5)); });
      const store = new THREE.Group(); for (const x of [-0.8, 0, 0.8]) store.add(box(0.62, 0.9, 0.8, white, { x }), box(0.5, 0.1, 0.06, mint, { x, y: 0.62, z: 0.41 })); place(store, 2, -7.9); sets.push((y) => grow(store, (share(y) - 0.2) * 3));

      // homes: gas flames or heat pumps, and frost on the roof when heat is short
      const roofs = []; const HOMES = [[-9.6, -4.1, '#e8d3a4', 0], [-6.2, -4.3, '#c98a72', 1], [-10, 7.4, '#a9c3cf', 2], [-6.6, 7.7, '#eadfca', 0], [-3.2, 7.3, '#d7a874', 1], [-4.9, 11.8, '#b9cda8', 2], [-8.5, 12, '#d99a88', 0]];
      HOMES.forEach(([x, z, wall, r], i) => {
        const roofing = M.brick([['earth1', 'red', 'earth2'], ['night', 'dusk', 'stone1'], ['earth2', 'earth1', 'earth1']][r], 'ink'); roofing.emissive = new THREE.Color('#cfe0ff'); roofing.emissiveIntensity = 0; roofs.push(roofing);
        const h = place(M.house(lit(), { w: 4.4, d: 3.2, h: 2.3, rise: 1.5, wall: flat(wall), roofing, door: ['teal', 'white', 'amber'].includes(wall) ? wall : 'white', windows: [[-1.4, 0.9, 'lit'], [1.4, 0.9, 'lit']], chimney: 1.4 }), x, z); h.scale.setScalar(0.62);
        const [a, b, c] = h.userData.smoke; smoke((y) => ((y.left.coal * 28 + y.left.oil * 12 + y.left.gas * 35) / 75), x + a * 0.62, b * 0.62, z + c * 0.62, 4, 0.42, { colour: '#dcd8d4', rise: 1.3, drift: 0.8, grow: 0.9, thick: 0.5 });
        const pump = new THREE.Group(); pump.add(box(0.62, 0.55, 0.3, white), box(0.3, 0.34, 0.04, dark, { x: -0.1, y: 0.1, z: 0.16 }), box(0.62, 0.08, 0.32, mint, { y: 0.5 })); place(pump, x + 1.72, z + 0.95); const from = i / HOMES.length; sets.push((y) => grow(pump, (y.clean.heat / 100 - 0.25) / 0.75 >= from + 0.08 ? 1 : 0));
      });
      sets.push((y) => { const cold = clamp01((98 - y.heat) / 60); for (const m of roofs) m.emissiveIntensity = cold * 0.5; }); // frost

      // the hospital
      const clinic = M.block(5.6, 3.6, 3, white, trim); const glow = kit.lamp(null, '#ffd488', 1.6); for (let f = 0; f < 2; f++) for (let i = 0; i < 4; i++) M.glazing({ ...kit, pane: glow }, clinic, { x: -2 + i * 1.33, y: 0.6 + f * 1.45, z: 1.5, cols: 2, rows: 1, cw: 10, ch: 18, frame: 'stone1' });
      clinic.add(panel(cutout(M.sign((p, ink) => { for (const x of [16, 22]) p.rect(x, 3, 3, 9, ink); p.rect(18, 6, 5, 3, ink); })), { y: 3.95, z: 1.45, scale: 1.1 })); place(clinic, -0.6, -4.3); clinic.scale.setScalar(0.82);
      sets.push((y) => { glow.userData.strength = 1.6 * clamp01(y.power / 70); }); // the hospital keeps its lights longest

      // the factory
      const works = place(M.factory(lit(), M.brick()), 5.2, -4.4); works.scale.setScalar(0.58);
      const pipe = place(M.stack(M.brick(), 6.4, 0.42), 8.5, -5.6); pipe.scale.setScalar(0.8); smoke((y) => (y.left.coal * 28 + y.left.gas * 35) / 63 , 8.5, 5.3, -5.6, 8, 0.8, { colour: '#b3aca8', rise: 2.2, drift: 2.2, grow: 1.4, thick: 0.6 });

      // the yard: crates of plastic goods and steel beams, as many as the town can still make
      const yard = place(new THREE.Group(), 5.4, -1.75); const goods = (list, level) => { yard.add(...list); sets.push((y) => list.forEach((m, i) => { m.visible = y[level] / 100 > (i + 0.3) / list.length; })); };
      const tubs = ['#3f8f95', '#d8a848', '#c8503f', '#4a78a8', '#f4f1e8', '#8fbf6a'].map((c) => flat(c)); goods(tubs.map((m, i) => box(0.52, 0.46, 0.5, m, { x: -2.2 + (i % 3) * 0.56, y: Math.floor(i / 3) * 0.47 })), 'plastics');
      goods(Array.from({ length: 6 }, (_, i) => box(1.7, 0.2, 0.2, i % 2 ? steel : trim, { x: 1.7, y: Math.floor(i / 3) * 0.23, z: -0.28 + (i % 3) * 0.28 })), 'steel');

      // the farm: rows of wheat as high as the harvest, and a tractor
      const wheat = flat('#e3b648'); const leaf = flat('#8cbf52'); const stalks = []; for (let r = 0; r < 9; r++) for (let i = 0; i < 44; i++) stalks.push({ x: 3.4 + i * 0.165 + rand() * 0.06, z: 6 + r * 0.51 + rand() * 0.12, h: 0.55 + rand() * 0.3, k: rand(), young: i % 11 === 5 });
      const stem = new THREE.BoxGeometry(0.11, 1, 0.11); stem.translate(0, 0.5, 0); const o = new THREE.Object3D(); const crops = [false, true].map((young) => { const list = stalks.filter((s) => s.young === young); const m = new THREE.InstancedMesh(stem, young ? leaf : wheat, list.length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return [m, list]; }); let grown = -1;
      sets.push((y) => { const food = y.food / 100; if (Math.abs(food - grown) < 0.004) return; grown = food; for (const [m, list] of crops) { list.forEach((s, i) => { o.position.set(s.x, 0, s.z); o.scale.set(1, s.h * (food > s.k * 0.98 ? 0.55 + 0.45 * food : 0.16), 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; } });
      const tractor = place(sized(M.tractor(kit, '#b8443a'), 0.62), 12.4, 8.4); const barn = place(M.house(kit, { w: 4.4, d: 3.2, h: 2.6, rise: 1.8, wall: flat('#a8483c', 'boards'), roofing: kit.slate, door: 'white', windows: [] }), 12.4, 12); barn.scale.setScalar(0.72);
      for (const [x, z] of [[8.6, 12.2], [6.8, 12.6]]) { const h = place(B.haystack(kit), x, z); h.scale.setScalar(0.62); }

      // petrol pumps give way to charging points
      const petrol = place(sized(M.petrolStation(kit), 0.5), -0.1, 6.6); sets.push((y) => grow(petrol, 0.35 + y.left.oil * 0.65 > 0.4 ? 0.35 + y.left.oil * 0.65 : 0));
      const chargers = [-1.6, -0.6, 0.4, 1.4].map((x) => { const g = new THREE.Group(); g.add(box(0.3, 0.95, 0.26, white), box(0.2, 0.2, 0.04, kit.lamp(null, '#7ff0b0', 2), { y: 0.62, z: 0.14 }), box(0.32, 0.1, 0.28, mint, { y: 0.95 })); return place(g, x, 5.1); }); sets.push((y) => chargers.forEach((g, i) => grow(g, y.clean.move / 100 > 0.12 + i * 0.2 ? 1 : 0)));

      // traffic: as many cars as there is energy to move them; electric ones are white and green
      const fleet = Array.from({ length: CARS }, (_, i) => {
        const old = M.car(kit, ['classic', 'modern', 'van'][i % 3], ['#b8504a', '#4a78a8', '#d8a848', '#6b7f5a'][i % 4]); const fresh = M.car(kit, i % 3 === 2 ? 'van' : 'modern', '#f2f5ee', mint); const dir = i % 2 ? 1 : -1;
        for (const m of [old, fresh]) { m.scale.set(dir * 0.52, 0.52, 0.52); m.position.z = dir > 0 ? 3.6 : 2; scene.add(m); } return { old, fresh, dir, speed: 2.2 + (i % 3) * 0.12, start: i * 7.3 };
      });
      const order = [0, 5, 2, 7, 4, 1, 6, 3]; // which car stops first
      let flow = { moving: 1, clean: 0.05 }; sets.push((y) => { flow = { moving: y.move / 100, clean: y.move ? y.clean.move / y.move : 1 }; });
      tractor.userData.home = 12.4;

      // people
      const pose = (coat, skin = 'skin') => person({ coat, legs: 'denim', hat: null, mop: true, scarf: null, skin });
      cast(pose('mint', 'skinDark'), { x: 1.2, z: -1.7 }); cast(pose('amber', 'skinTan'), { x: -3.6, z: 5.6 }); cast(pose('leaf'), { x: 11.4, z: 6.4, flip: true }); cast(child({ dress: 'coral', hair: 'hair' }), { x: -4.4, z: 5.7 }, 0.8);
      stroller({ coat: 'coral', legs: 'soot', hat: null, mop: true, scarf: null }, { from: -11, to: 1, z: -0.5, secs: 22, pace: 6 }); stroller({ coat: 'plum', skirt: true, short: true, apron: false, hat: null, mop: true, hair: 'blond', scarf: null, carry: 'bag' }, { from: 1, to: 12, z: 0.3, secs: 20, pace: 6, offset: 0.4 });
      for (const x of [-9, -3, 3, 9]) { const g = new THREE.Group(); g.add(box(0.1, 3, 0.1, kit.iron), box(0.08, 0.08, 0.9, kit.iron, { y: 2.95, z: 0.4 })); const l = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.44), street); l.position.set(0, 2.9, 0.7); g.add(l); place(g, x, 0.95); }

      const trees = []; for (const [x, z] of [[-12.8, -5], [-13, 0.2 - 2.4], [-3.5, -5], [3.2, -5.2], [14.6, -5], [14.4, -9], [-12.6, 6.4], [-1.2, 10], [2, 9.4], [-13, 10.6], [14.8, 6.6], [2.2, 13.6], [-1.6, 13.8], [-12, 14.8]]) trees.push({ x, z, r: 0.85 + rand() * 0.3, t: 0.8 });
      for (let i = 0; i < 46; i++) { const side = rand() < 0.5 ? -1 : 1; trees.push({ x: side * (16 + rand() * 16), z: -14 + rand() * 34, r: 1 + rand() * 0.5, t: 0.8, warm: rand() < 0.06 }); }
      for (let i = trees.length - 1; i >= 0; i--) if (trees[i].z > 0.2 && trees[i].z < 5.8) trees.splice(i, 1);
      for (let i = 0; i < 130; i++) { const z = -17 - rand() * 50; const x = (rand() - 0.5) * (76 - z * 1.7); trees.push({ x, z, y: hillAt(AREA, x, z) - 0.1, r: 1.4 + rand(), t: 0.8 + rand() * 0.5, warm: rand() < 0.08 }); }
      scene.add(...B.forest(kit, trees, true));
      const spots = []; for (let i = 0; i < 1500; i++) { const x = -24 + rand() * 48; const z = rand() < 0.4 ? -14 + rand() * 12.6 : 4.9 + rand() * 14; if ((x > 2.6 && x < 11.4 && z > 5.3 && z < 11) || (x > -11.6 && x < -3.2 && z < -6.6) || HOMES.some(([hx, hz]) => Math.abs(x - hx) < 1.6 && Math.abs(z - hz) < 1.2)) continue; spots.push({ x, z, s: 0.4 + rand() * 0.4, kind: rand() < 0.22 ? 3 + Math.floor(rand() * 3) : Math.floor(rand() * 3) }); } scene.add(...B.plants(spots, ['leaf1', 'leaf2', 'leaf3', 'leaf4']));

      // haze from burning fuel hangs low over the town and clears as the air does
      const hazeMap = new THREE.MeshBasicMaterial({ color: '#b39a86', transparent: true, opacity: 0, depthWrite: false, fog: false }); const haze = [-6, -11, -15].map((z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(120, 40), hazeMap); m.position.set(0, 12, z); scene.add(m); return m; });
      sets.push((y) => { hazeMap.opacity = 0.085 * (y.pollution / 100); for (const m of haze) m.visible = y.pollution > 1; });
      const dry = new THREE.Color('#ffe2a4'); const plain = new THREE.Color('#ffffff'); sets.push((y) => { const v = clamp01((y.warming - 1.43) / 1.6); for (const m of grass) m.color.copy(plain).lerp(dry, v * 0.5); });
      // hard years are greyer and dimmer
      const lights = scene.children.filter((o) => o.isLight); let gloom = 0; sets.push((y) => { gloom = clamp01((500 - y.power - y.heat - y.move - y.food - y.materials) / 380); look = 1.24 - 0.16 * (y.pollution / 100) - 0.5 * gloom; });

      scene.background = new THREE.Color(); let last = 0;
      onUpdate(({ time, day: now }) => {
        scene.background.copy(now.low); for (const l of lights) l.intensity *= 1 - 0.42 * gloom; const dt = Math.max(0, time - last); last = time;
        for (const m of kit.lamps) m.emissiveIntensity = now.lamp * m.userData.strength;
        mills.forEach((m, i) => { m.userData.hub.rotation.z = -time * (0.8 + i * 0.07); });
        fleet.forEach((c, i) => { const on = order[i] < flow.moving * CARS - 0.4; const electric = (i * 3) % CARS < flow.clean * CARS - 0.5; const x = ((c.start + time * c.speed) % 60) - 30; c.old.visible = on && !electric; c.fresh.visible = on && electric; c.old.position.x = c.fresh.position.x = c.dir * x; });
        if (current && current.food > 60 && current.move > 30) tractor.userData.run = (tractor.userData.run ?? 0) + dt; tractor.position.z = 7.6 + Math.sin((tractor.userData.run ?? 0) * 0.3) * 1.2;
      });
    },
  });
  /** Shows one moment of a run, from yearAt() in town/model.js. */
  const show = (y) => { current = y; for (const fn of sets) fn(y); };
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
