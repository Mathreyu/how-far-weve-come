import * as THREE from 'three';
import * as S from '../art/surfaces.js';
import { child, crow, huddle, ox, person, sheep } from '../art/people.js';
import { rng } from '../art/px.js';
import { box, panel, texture } from '../engine/materials.js';
import * as B from './build.js';
import { createStage } from './stage.js';
import { addTerrain, hillAt, smooth } from './terrain.js';

const bounds = { min: 1, max: 47 };
const START = 3;
const stops = [
  { x: 13, factId: 'child-mortality' },
  { x: 25, factId: 'extreme-poverty' },
  { x: 39, factId: 'energy-growth' },
];
const BRIDGE = S.streamX(0);

// Late autumn, 1800. A cold dawn, a wet grey noon, and a dusk with almost no light to live by.
// sunAt: where light comes from; disc: where the sun is drawn; vivid: strength of colour, kept low in this era.
const DAY = [
  { at: 0, top: '#66788c', mid: '#a3a8a6', low: '#d9c3a0', glow: '#a08560', disc: [-0.3, 0.07], sunAt: [-11, 7, 7], sun: '#e8c9a0', power: 2.6, sky: '#93a5b8', earth: '#544c42', fill: 1.9, fog: '#aaa89f', lamp: 0.5, lift: '#35486a', shafts: 0.1, rain: 0, mist: 0.6, vivid: 0.9 },
  { at: 0.26, top: '#5c6873', mid: '#87918f', low: '#a9aca5', glow: '#1c1c1a', disc: [-0.1, 0.24], sunAt: [-6, 12, 8], sun: '#c9d0d2', power: 2.2, sky: '#9caab6', earth: '#565047', fill: 2.3, fog: '#939a98', lamp: 0.3, lift: '#2f4058', shafts: 0, rain: 0.65, mist: 0.45, vivid: 0.78 },
  { at: 0.56, top: '#525d69', mid: '#7c8584', low: '#a3a398', glow: '#1c1c18', disc: [0.1, 0.24], sunAt: [4, 12, 8], sun: '#ccccc2', power: 2.1, sky: '#96a3ae', earth: '#565047', fill: 2.25, fog: '#8b908c', lamp: 0.35, lift: '#30405a', shafts: 0, rain: 1, mist: 0.4, vivid: 0.76 },
  { at: 0.82, top: '#3b3c58', mid: '#755662', low: '#c27a52', glow: '#a55a30', disc: [0.27, 0.045], sunAt: [12, 6, 7], sun: '#d98a5c', power: 1.75, sky: '#6e7094', earth: '#4a3a38', fill: 1.35, fog: '#84625c', lamp: 0.9, lift: '#3a3468', shafts: 0.1, rain: 0, mist: 0.45, vivid: 0.94 },
  { at: 1, top: '#12162a', mid: '#262a46', low: '#4f3f52', glow: '#2a1a1c', disc: [0.2, -0.05], sunAt: [9, 9, 7], sun: '#6e80b4', power: 0.8, sky: '#46527c', earth: '#262430', fill: 1.15, fog: '#2c2d42', lamp: 1.1, lift: '#2a3268', shafts: 0, rain: 0, mist: 0.5, vivid: 0.9 },
];

const HOMES = [
  { x: 5.4, z: -3.6, o: { doorAt: 0.2, windows: [[-1.65, 'boarded'], [1.85, 'lit']], chimney: 1.5 } },
  { x: 24.4, z: -4.6, lean: 0.035, o: { poor: true, w: 4.4, d: 3.2, h: 1.95, rise: 1.7, doorAt: 0.7, windows: [[-1, 'boarded']], chimney: -1.2 } },
  { x: 47.6, z: -4, o: { w: 5.6, doorAt: -0.3, windows: [[-2, 'boarded'], [1.7, 'lit']], chimney: 1.9 } },
];
const CHURCH = { x: 13.4, z: -6 };
const MILL = { x: 41.8, z: -11.5 };
const FIRE = { x: 42.6, z: -2 };

const GROUND = { x: -14, z: -16, w: 76, h: 25 };
export const hill = (x, z) => hillAt(GROUND, x, z);

function terrain(scene) {
  const worn = [...HOMES.map((h) => ({ x: h.x, z: h.z, w: h.o.w ?? 5.2, d: h.o.d ?? 3.6 })), { x: CHURCH.x, z: CHURCH.z, w: 8, d: 4.4 }, { x: 41, z: -2.2, w: 4.6, d: 1.6 }];
  const height = (x, z) => -0.75 * (1 - smooth(0.7, 1.5, Math.abs(x - S.streamX(z)))) + (Math.abs(z) > 2 ? (S.noise(x / 2, z / 2) - 0.5) * 0.1 : 0);
  addTerrain(scene, GROUND, S.groundMap(GROUND.x, GROUND.z, GROUND.w, GROUND.h, worn), { height });

  const water = new THREE.PlaneGeometry(2.7, GROUND.h, 1, 50); water.rotateX(-Math.PI / 2); water.translate(0, -0.3, GROUND.z + GROUND.h / 2);
  const w = water.attributes.position; const wuv = water.attributes.uv;
  for (let i = 0; i < w.count; i++) { wuv.setXY(i, w.getX(i) / 2.67, -w.getZ(i) / 2.67); w.setX(i, w.getX(i) + S.streamX(w.getZ(i))); }
  const wave = (cut) => (x, y) => S.noise(((x % 64) + 0.5) / 7, y / 2.6) > cut; const hi = wave(0.83); const lo = wave(0.6);
  const map = texture(S.paint(64, 64, (x, y) => (hi(x, y) ? 'sky3' : lo(x, y) ? 'sky1' : 'sky0')), true);
  const glint = texture(S.paint(64, 64, (x, y) => (hi(x, y) ? 'white' : [0, 0, 0])), true);
  const river = new THREE.Mesh(water, new THREE.MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: glint, emissiveIntensity: 0.18, color: '#a9a79c', transparent: true, opacity: 0.9 })); river.receiveShadow = true;
  const mud = panel(new THREE.MeshBasicMaterial({ map: texture(S.puddleMap(GROUND.x, GROUND.w, 2.5)), alphaTest: 0.5, transparent: true, opacity: 0.8, depthWrite: false }), { w: GROUND.w, h: 2.5 });
  mud.rotation.x = -Math.PI / 2; mud.position.set(GROUND.x + GROUND.w / 2, 0.02, 0);
  scene.add(river, mud);
  return { map, glint, river, mud };
}

function planting(kit, scene) {
  const rand = rng(88);
  const trees = [
    [-2.4, -2.9, 1.7, 1.7], [0.4, -8, 2, 2], [9, -8.6, 2.1, 1.9, 1], [18, -9.5, 1.9, 1.9], [21.8, -8.5, 1.8, 1.6], [27.6, -10.6, 2.1, 2], [33.4, -11.8, 1.9, 1.8, 1], [37.6, -9.6, 1.8, 1.7], [46.8, -9.4, 2.1, 1.9], [52.6, -3.4, 1.9, 1.9, 1], [56, -7, 2.2, 2], [-7, -6, 2.2, 2],
  ].map(([x, z, r, t, warm], i) => ({ x, z, r, t, warm: !!warm, bare: i % 3 !== 1 }));
  for (let i = 0; i < 26; i++) { const x = -16 + i * 3.1 + rand() * 1.6; const z = -14 - rand() * 4; if (Math.abs(x - MILL.x) > 3) trees.push({ x, z, y: Math.max(-0.1, z < -13 ? hill(x, z) : 0), r: 1.4 + rand() * 0.8, t: 1.1 + rand() * 0.7, warm: rand() < 0.4, bare: rand() < 0.6 }); }
  for (let i = 0; i < 90; i++) { const z = -20 - rand() * 46; const x = 24 + (rand() - 0.5) * (70 - z * 1.7); trees.push({ x, z, y: hill(x, z) - 0.1, r: 1.5 + rand() * 1.2, t: 0.8 + rand() * 0.6, warm: rand() < 0.35, bare: rand() < 0.5 }); }
  // bushes: low crowns with no trunk, some close to the camera so they blur
  for (const [x, z, r] of [[1.9, -1.9, 0.5], [8.4, -3.2, 0.6], [17.2, 2.5, 0.42], [22.3, 2.7, 0.45], [21.6, -3, 0.6], [27.2, -5, 0.6], [44.2, -5, 0.6], [51, -1.9, 0.6], [-4, 7, 0.9], [7.2, 7.6, 0.8], [18, 7.4, 0.9], [31, 7.5, 0.95], [44, 7.5, 0.85], [55, 7, 1]]) trees.push({ x, z, r, t: 0, warm: false });
  scene.add(...B.forest(kit, trees));

  const spots = []; const solid = [...HOMES.map((h) => [h.x, h.z, (h.o.w ?? 5.2) / 2 + 0.3, (h.o.d ?? 3.6) / 2 + 0.3]), [CHURCH.x, CHURCH.z, 4.6, 2.5], [32.8, -5.6, 4.8, 3.2], [16.5, -2.8, 2.2, 1.1], [41.4, -2.4, 2.6, 0.9]];
  for (let i = 0; i < 2300; i++) {
    const x = -13 + rand() * 74; const z = -13 + rand() * 21; const clump = S.noise(x / 2.4 + 40, z / 2.4 + 40);
    if (Math.abs(z) < 1.75 || Math.abs(x - S.streamX(z)) < 1.35 || clump < 0.42 || solid.some(([a, b, w, d]) => Math.abs(x - a) < w && Math.abs(z - b) < d)) continue;
    spots.push({ x, z, s: 0.55 + rand() * 0.5, kind: Math.floor(rand() * 3) });
  }
  scene.add(...B.plants(spots));
}

export const createVillage = () => createStage({
  day: DAY, bounds, stops, start: START, shaftsAt: [-2, 4, 8.5, 17, 22, 29, 35, 40, 45, 51], floor: (x) => B.bridgeRise(x - BRIDGE),
  build({ scene, kit, place, chimney, cast, stroller, onUpdate }) {
  const water = terrain(scene); planting(kit, scene);
  const fireLight = new THREE.PointLight('#ff9a48', 0, 11, 1.7); fireLight.position.set(FIRE.x, 1.5, FIRE.z + 1.7);
  const doorLight = new THREE.PointLight('#ffb35c', 0, 9, 1.7); doorLight.position.set(46.4, 2.6, 1.9);
  scene.add(fireLight, doorLight);
  for (const h of HOMES) { const g = place(B.cottage(kit, h.o), h.x, h.z); g.rotation.z = h.lean ?? 0; const [a, b, c] = g.userData.smoke; chimney(h.x + a, b, h.z + c); }
  place(B.church(kit), CHURCH.x, CHURCH.z); const mill = place(B.windmill(kit), MILL.x, MILL.z);
  place(B.well(kit), 9.4, -2.6); place(B.bridge(kit), BRIDGE, 0);
  // the churchyard: many of the graves are small
  for (const [x, z, o] of [[16.15, -3, { small: true, fresh: true, tilt: 0.04 }], [16.95, -3.1, { small: true, tilt: -0.12 }], [15.4, -3.6, { small: true, tilt: 0.1 }], [17.75, -3, { small: true, tilt: 0.08 }], [17.3, -3.7, { tilt: -0.06 }], [14.5, -3.6, { tilt: -0.05 }]]) place(B.grave(kit, o), x, z);
  place(B.gravestone(kit, -0.13), 18.3, -5.2);
  // a prop holding up the leaning hovel, and a yard of felled trees
  place(box(0.16, 2.3, 0.16, kit.wood, { rz: 0.5 }), 27, -3.6, 0); for (const [x, z, k] of [[0.6, -2.3, 0.36], [2, -5, 0.3], [21.7, -5.5, 0.32], [34.8, -2.0, 0.3], [35.4, -8.6, 0.4], [39.4, -5.2, 0.34], [51.6, -5, 0.4], [9.6, 3.3, 0.34], [33, 3.6, 0.36]]) place(B.stump(kit, k), x, z);
  place(B.fence(kit, 7), 28.3, -2.35); place(B.fence(kit, 3), -1.4, 2.5); place(B.fence(kit, 3), 50.4, -2.6);
  place(B.haystack(kit), 38.2, -6.4).scale.setScalar(0.72); place(B.logs(kit, 2), 40, -2.9);
  place(B.stump(kit, 0.36), 37.75, -2.05);

  // people and animals
  cast(person({ coat: 'rag', skirt: true, bonnet: true, scarf: 'grey', carry: 'yoke', ragged: 3 }), { x: 8, z: -1.55 });
  cast(huddle({ wrap: 'soot', hood: 'soot', seed: 2 }), { x: 15.1, z: -2.1 }, 1.3); cast(person({ coat: 'soot', hat: null, scarf: 'grey', ragged: 5, stoop: 0.12 }), { x: 17.85, z: -1.75, flip: true }); cast(child({ dress: 'grey', ragged: 4 }), { x: 14.2, z: -1.85 }, 0.8);
  cast(huddle({ wrap: 'hide', hood: 'sack', bowl: true, reach: true, seed: 7 }), { x: 22.9, z: -2 }, 1.3);
  cast(person({ coat: 'sack', skirt: true, bonnet: true, scarf: 'hide', carry: 'baby', ragged: 8 }), { x: 26.8, z: -1.9, flip: true }); cast(child({ dress: 'hide', hair: 'hair', ragged: 6 }), { x: 27.8, z: -1.7, flip: true }, 0.8);
  cast(person({ coat: 'hide', hat: 'straw', scarf: 'sack', pose: 'reach', ragged: 9, stoop: 0.24 }), { x: 29.6, z: -4.6 }); cast(ox(), { x: 32.6, z: -4.5 }, 3.4);
  place(box(1.5, 0.1, 0.1, kit.wood), 30.8, -4.45, 0.62); place(box(0.9, 0.12, 0.12, kit.darkWood, { rz: -0.7 }), 30.4, -4.45, 0.1);
  for (const [i, [x, z]] of [[1.3, -5.6], [21.5, -6.4], [44.4, -7.4]].entries()) cast(sheep(), { x, z, flip: i % 2 === 0 }, 1.3);
  // one fire, shared
  cast(huddle({ wrap: 'grey', hood: 'hide', reach: true, seed: 11 }), { x: 41.35, z: -1.75 }, 1.3); cast(huddle({ wrap: 'hide', hood: 'grey', reach: true, seed: 12 }), { x: 43.85, z: -1.85, flip: true }, 1.3); cast(child({ dress: 'sack', ragged: 13 }), { x: 44.7, z: -1.6, flip: true }, 0.8);
  const crows = [[17.3, -3.68, 1.12], [30.9, -2.35, 1], [34.6, -5.6, 0], [35.4, -5, 0], [12.2, 2.1, 0]].map(([x, z, y], i) => { const c = cast([crow(), crow(true)], { x, y, z, flip: i % 2 === 1 }, 0.5); c.userData.phase = i * 1.7; c.userData.perched = y > 0; return c; });
  // bringing fuel home on foot, back and forth all day
  stroller({ carry: 'sticks', coat: 'hide', hat: 'hide', scarf: 'sack', ragged: 15, stoop: 0.42 }, { from: 28.6, to: 35.6, z: -1.05, size: 1.5 });
  const cutter = cast([person({ coat: 'rag', hat: 'hide', scarf: 'sack', ragged: 17, pose: 'axe-up' }), person({ coat: 'rag', hat: 'hide', scarf: 'sack', ragged: 17, pose: 'axe-down' })], { x: 36.9, z: -2.3 });

  // the fire: one of the few sources of heat in 1800
  const flameArt = [0, 1, 2].map((k) => { const p = S.paint(20, 26, (x, y) => { const h = 1 - y / 26; const c = 10 + Math.sin(h * 5 + k * 2.1) * 2.4 * h; const e = Math.abs(x - c) / (8.5 * (1 - h) ** 0.75 * (0.75 + h) + 0.01); return e > 1 ? null : e > 0.72 ? 'coral' : e > 0.42 ? 'amber' : 'white'; }); return texture(p); });
  const flame = new THREE.Mesh(new THREE.PlaneGeometry(0.83, 1.08), new THREE.MeshBasicMaterial({ map: flameArt[0], alphaTest: 0.5, color: new THREE.Color(1.9, 1.15, 0.7) })); place(flame, FIRE.x, FIRE.z, 0.62);
  for (const a of [0, 1.05, 2.1]) { const l = box(1.1, 0.14, 0.14, kit.bark); l.rotation.y = a; place(l, FIRE.x, FIRE.z, 0.1); } chimney(FIRE.x, 1.2, FIRE.z, 7, 0.7); chimney(25.1, 1.5, -2.85, 7, 0.9); // the hovel's hearth smokes into the room and out of the door

  onUpdate(({ time, day }) => {
    mill.userData.sails.rotation.z = -time * 0.55; cutter.userData.f.userData.show(time % 1.7 < 1.1 ? 0 : 1); scene.userData.movers.chops = Math.floor((time + 0.6) / 1.7);
    for (const c of crows) c.userData.f.userData.show(!c.userData.perched && Math.sin(time * 1.4 + c.userData.phase) > 0.55 ? 1 : 0);
    water.map.offset.y = water.glint.offset.y = Math.round(time * 0.16 * 64) / 64; water.mud.material.color.copy(day.mid).multiplyScalar(0.95);
    flame.material.map = flameArt[Math.floor(time * 8) % 3];
    const flick = 0.86 + Math.sin(time * 11) * 0.07 + Math.sin(time * 17.3) * 0.07; fireLight.intensity = (5 + day.lamp * 17) * flick; doorLight.intensity = day.lamp * 5;
  });
  },
});
