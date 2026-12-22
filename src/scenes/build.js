import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as S from '../art/surfaces.js';
import { rng } from '../art/px.js';
import { box, clock, cutout, panel, surface, sway, texture } from '../engine/materials.js';

const D = S.DENSITY;
const once = (fn) => { let v; return (...a) => (v ??= fn(...a)); };

/** Materials shared by every building. Made fresh per village so a rebuilt scene owns its textures. */
export function createKit({ frame, glow = '#ff9d42', shine = 1.5 } = {}) {
  const lamps = []; // materials that light up in the evening
  const lamp = (map, colour, strength) => { const m = new THREE.MeshLambertMaterial({ color: '#23263c', map, emissive: colour, emissiveMap: map ?? null, emissiveIntensity: 0 }); m.userData.strength = strength; lamps.push(m); return m; };
  const kit = {
    lamps, lamp,
    wood: surface(S.wood(1)), darkWood: surface(S.wood(0)), paleWood: surface(S.wood(2)), bark: surface(S.barkTex()),
    stone: surface(S.stone()), rubble: surface(S.stone({ bw: 10, bh: 7, tones: ['stone0', 'stone1', 'stone2'] })), church: surface(S.stone({ bw: 18, bh: 10, tones: ['stone0', 'stone1', 'stone2'] })),
    thatch: surface(S.thatch()), slate: surface(S.slate()), straw: surface(S.strawBall(), { color: '#b9ab98' }), cross: surface(S.wood(2), { color: '#ffffff', emissive: '#8f8a80', emissiveIntensity: 0.12 }), soil: surface(S.barkTex()), turf: surface(S.grassTile()), logEnd: surface(S.logEnd()),
    frame: cutout(S.windowFrame(frame)), arch: cutout(S.archWindow()), pane: lamp(null, glow, shine), dark: new THREE.MeshLambertMaterial({ color: '#15151f' }), boards: cutout(S.boards()),
    glass: once(() => { const t = texture(S.stainedGlass()); const m = lamp(t, '#ffffff', 0.35); m.color.set('#8d88a8'); return m; }),
  };
  return kit;
}

export function gableEnd(d, h, rise, material) {
  const g = new THREE.BufferGeometry(); const { w: tw, h: th } = material.map.userData;
  g.setAttribute('position', new THREE.Float32BufferAttribute([-d / 2, 0, 0, d / 2, 0, 0, 0, rise, 0], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, (d * D) / tw, 0, (d * D) / 2 / tw, (rise * D) / th], 2));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, material); m.position.y = h; m.castShadow = m.receiveShadow = true; return m;
}
export function roof(group, w, d, h, rise, material, { over = 0.42, thick = 0.26, z = 0, x = 0 } = {}) {
  const slope = rise / (d / 2); const angle = Math.atan(slope); const len = (d / 2 + over) / Math.cos(angle);
  for (const s of [1, -1]) {
    const slab = box(w + over * 1.5, thick, len, material);
    const midZ = (d / 2 + over) / 2; slab.position.set(x, h + rise - midZ * slope + Math.cos(angle) * thick * 0.5, z + s * (midZ + Math.sin(angle) * thick * 0.5)); slab.rotation.x = s * angle;
    group.add(slab);
  }
  const ridge = box(w + over * 1.6, 0.2, 0.42, material); ridge.position.set(x, h + rise + thick * 1.05, z); group.add(ridge);
}
/** state: 'lit' (a candle or hearth behind it), 'dark' or 'boarded'. */
export function window_(kit, group, x, y, z, scale = 1, state = 'dark') {
  const pane = panel(state === 'lit' ? kit.pane : kit.dark, { x, y: y + 0.08, z: z + 0.02, w: 0.92 * scale, h: 0.84 * scale }); pane.receiveShadow = false;
  group.add(pane, panel(kit.frame, { x, y, z: z + 0.05, scale }), box(1.2 * scale, 0.09, 0.2, kit.darkWood, { x, y: y - 0.07, z: z + 0.09 }));
  if (state === 'boarded') group.add(panel(kit.boards, { x, y, z: z + 0.09, scale, cast: true }));
}

export function cottage(kit, { w = 5.2, d = 3.6, h = 2.35, rise = 1.95, poor = false, doorAt = 0, windows = [[-1.7, 'dark'], [1.7, 'dark']], chimney = 1.6 } = {}) {
  const g = new THREE.Group(); const front = surface(S.wall(w, h, { poor })); const side = surface(S.wall(d, h, { poor, braces: false }));
  const body = box(w, h, d, front); body.material = [side, side, side, side, front, front]; g.add(body);
  const uv = body.geometry.attributes.uv; for (let i = 0; i < 8; i++) uv.setX(i, uv.getX(i) * (front.map.userData.w / side.map.userData.w));
  const tri = surface(S.wall(d, rise, { poor, gable: true }));
  for (const s of [1, -1]) { const e = gableEnd(d, h, rise, tri); e.position.x = (s * w) / 2; e.rotation.y = (s * Math.PI) / 2; g.add(e); }
  roof(g, w, d, h, rise, kit.thatch, { thick: poor ? 0.22 : 0.32 });
  g.add(box(w + 0.14, 0.34, d + 0.14, kit.rubble));
  g.add(panel(cutout(S.door(poor)), { x: doorAt, z: d / 2 + 0.09, scale: 1.12 }), box(1.5, 0.12, 0.55, kit.stone, { x: doorAt, z: d / 2 + 0.3 }));
  for (const [x, state] of windows) window_(kit, g, x, 0.95, d / 2, poor ? 0.78 : 1, state);
  g.add(box(0.8, h + rise + 0.75, 0.75, kit.rubble, { x: chimney, z: -0.5 }), box(0.98, 0.16, 0.92, kit.stone, { x: chimney, y: h + rise + 0.66, z: -0.5 }));
  g.userData.smoke = [chimney, h + rise + 0.95, -0.5];
  return g;
}

export function church(kit) {
  const g = new THREE.Group(); const w = 5.8; const d = 3.8; const h = 2.9; const x = 1.7;
  g.add(box(w, h, d, kit.church, { x })); roof(g, w, d, h, 2.1, kit.slate, { over: 0.24, thick: 0.18, x });
  const end = gableEnd(d, h, 2.1, kit.church); end.position.x = x + w / 2; end.rotation.y = Math.PI / 2; g.add(end);
  const tz = 0.35; const th = 4.5; g.add(box(2.7, th, 2.9, kit.church, { x: -2.2, z: tz }), box(3, 0.2, 3.2, kit.stone, { x: -2.2, y: th, z: tz }), box(2.95, 0.42, 3.15, kit.rubble, { x: -2.2, z: tz }), box(w + 0.2, 0.42, d + 0.2, kit.rubble, { x }));
  const spire = new THREE.Mesh(new THREE.ConeGeometry(2.02, 2.9, 4, 1), kit.slate); const uv = spire.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3.2, uv.getY(i) * 1.2);
  spire.rotation.y = Math.PI / 4; spire.position.set(-2.2, th + 1.65, tz); spire.castShadow = spire.receiveShadow = true; g.add(spire);
  const gold = new THREE.MeshLambertMaterial({ color: '#e0a552' }); for (const [a, b, y] of [[0.08, 0.7, th + 3], [0.44, 0.08, th + 3.38]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(a, b, 0.08), gold); m.position.set(-2.2, y + b / 2, tz); m.castShadow = true; g.add(m); }
  const arch = (ax, ay, az, scale) => g.add(panel(kit.glass(), { x: ax, y: ay + 0.08, z: az + 0.02, scale: scale * 0.86 }), panel(kit.arch, { x: ax, y: ay, z: az + 0.05, scale }));
  for (const i of [0, 1, 2]) { arch(0.4 + i * 1.6, 0.85, d / 2, 0.95); if (i < 2) g.add(box(0.26, 2.3, 0.4, kit.stone, { x: 1.2 + i * 1.6, z: d / 2 + 0.16 })); }
  arch(-2.2, 2.6, tz + 1.45, 0.85);
  g.add(panel(cutout(S.door()), { x: -2.2, z: tz + 1.47 + 0.05, scale: 1.25 }), box(1.8, 0.16, 0.75, kit.stone, { x: -2.2, z: tz + 1.85 }), box(1.6, 0.2, 0.3, kit.stone, { x: -2.2, y: 2.28, z: tz + 1.55 }));
  return g;
}

export function windmill(kit) {
  const g = new THREE.Group(); const plaster = surface(S.wall(8, 5.4, { braces: false }));
  const plain = surface(S.stone({ bw: 16, bh: 9, tones: ['stone1', 'stone2', 'stone3'], mortar: 'earth1' }));
  plaster.dispose();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 2.15, 5.6, 8, 1), plain); const uv = body.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2.6, uv.getY(i) * 1.4);
  body.position.y = 2.8; body.castShadow = body.receiveShadow = true;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(1.75, 1.6, 8), kit.wood); cap.position.y = 6.35; cap.castShadow = true;
  g.add(body, cap, box(0.24, 0.24, 1.5, kit.darkWood, { y: 5.45, z: 1.4 }), panel(cutout(S.door()), { z: 2.12, scale: 1.05, rx: -0.14 }));
  window_(kit, g, 0, 3.1, 1.66, 0.7);
  const sails = new THREE.Group(); const cloth = cutout(S.sailCloth());
  for (let i = 0; i < 4; i++) { const arm = new THREE.Group(); arm.rotation.z = (i * Math.PI) / 2; arm.add(panel(cloth, { x: 0.35, y: 0.5, cast: true }), box(0.13, 4.6, 0.1, kit.darkWood, { z: -0.05 })); sails.add(arm); }
  sails.position.set(0, 5.57, 2.2); g.add(sails); g.userData.sails = sails;
  return g;
}

export function well(kit) {
  const g = new THREE.Group(); const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.88, 0.95, 12, 1, true), surface(S.stone({ w: 120, h: 24, bw: 10, bh: 6 }))); ring.material.side = THREE.DoubleSide; ring.position.y = 0.47; ring.castShadow = ring.receiveShadow = true;
  const uv = ring.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 1.1);
  const water = new THREE.Mesh(new THREE.CircleGeometry(0.8, 12), new THREE.MeshLambertMaterial({ color: '#1f3047' })); water.rotation.x = -Math.PI / 2; water.position.y = 0.5;
  g.add(ring, water); for (const x of [-0.8, 0.8]) g.add(box(0.14, 2.15, 0.14, kit.wood, { x }));
  g.add(box(1.7, 0.12, 0.12, kit.wood, { y: 1.75 })); roof(g, 1.8, 1.2, 2.05, 0.55, kit.thatch, { over: 0.2, thick: 0.13 });
  const rope = box(0.04, 0.6, 0.04, kit.paleWood, { y: 1.15 }); g.add(rope, box(0.32, 0.32, 0.32, kit.wood, { y: 0.88 }));
  return g;
}
/** An old fence: leaning posts and missing rails. */
export function fence(kit, n, step = 1.3) {
  const g = new THREE.Group(); for (let i = 0; i <= n; i++) g.add(box(0.15, 1.02 + (i % 2) * 0.07, 0.15, kit.wood, { x: i * step, rz: ((i * 7) % 5 - 2) * 0.055 }));
  for (let i = 0; i < n; i++) for (const [k, y] of [0.36, 0.74].entries()) { const h = (i * 5 + k * 3) % 7; if (h === 2) continue; g.add(box(step * 1.02, 0.1, 0.07, kit.wood, { x: (i + 0.5) * step, y: h === 5 ? y - 0.2 : y, rz: h === 5 ? 0.3 : (h - 3) * 0.02 })); } return g;
}
export function gravestone(kit, tilt = 0) { const g = new THREE.Group(); g.add(box(0.62, 0.72, 0.18, kit.stone)); const top = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.18, 12), kit.stone); top.rotation.x = Math.PI / 2; top.position.y = 0.72; top.castShadow = true; g.add(top); g.rotation.z = tilt; return g; }
/** A wooden cross over a low mound of earth. small: a child's grave. */
export function grave(kit, { small = false, fresh = false, tilt = 0 } = {}) {
  const g = new THREE.Group(); const k = small ? 0.72 : 1;
  const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), fresh ? kit.soil : kit.turf); mound.scale.set(0.42 * k, 0.24, 0.85 * k); mound.position.set(0, -0.02, 0.75 * k); mound.castShadow = mound.receiveShadow = true;
  g.add(mound, box(0.12, 1.15 * k, 0.09, kit.cross, { rz: tilt }), box(0.62 * k, 0.12, 0.08, kit.cross, { x: -tilt * 0.7 * k, y: 0.7 * k, z: 0.02, rz: tilt })); return g;
}
export function stump(kit, r = 0.34) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.25, 0.42, 9), [kit.bark, kit.logEnd, kit.logEnd]); m.position.y = 0.2; m.castShadow = m.receiveShadow = true; const g = new THREE.Group(); g.add(m); return g; }
export function logs(kit, rows = 4) {
  const g = new THREE.Group(); const geo = new THREE.CylinderGeometry(0.23, 0.23, 1.5, 9); const mats = [kit.bark, kit.logEnd, kit.logEnd];
  for (let r = 0; r < rows; r++) for (let i = 0; i < 6 - r; i++) { const m = new THREE.Mesh(geo, mats); m.rotation.x = Math.PI / 2; m.rotation.y = i * 1.9 + r; m.position.set((i - (5 - r) / 2) * 0.47, 0.23 + r * 0.4, ((i * 3 + r) % 4) * 0.05); m.castShadow = m.receiveShadow = true; g.add(m); }
  return g;
}
export function haystack(kit) {
  const g = new THREE.LatheGeometry([[0, 2.2], [0.35, 2.05], [0.85, 1.5], [1.2, 0.8], [1.3, 0.25], [1.2, 0]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 14); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * 0.7);
  const m = new THREE.Mesh(g, kit.straw); m.castShadow = m.receiveShadow = true; const out = new THREE.Group(); out.add(m, box(0.09, 2.7, 0.09, kit.wood)); return out;
}
export function bridge(kit) {
  const g = new THREE.Group(); const rise = (x) => bridgeRise(x);
  for (let i = 0; i < 13; i++) { const x = (i - 6) * 0.29; const b = box(0.26, 0.11, 3, i % 3 ? kit.wood : kit.paleWood, { x, y: rise(x) - 0.1 }); g.add(b); }
  for (const z of [-1.42, 1.42]) {
    for (const x of [-1.8, -0.6, 0.6, 1.8]) g.add(box(0.15, 1, 0.15, kit.darkWood, { x, y: rise(x) - 0.15, z }));
    g.add(box(3.9, 0.11, 0.12, kit.wood, { y: 0.92, z }), box(3.8, 0.2, 0.16, kit.darkWood, { y: -0.16, z }));
  }
  return g;
}
export const bridgeRise = (x) => 0.2 * Math.max(0, Math.cos((Math.min(2.2, Math.abs(x)) / 2.2) * (Math.PI / 2)));

/** One tree crown: leaf clumps on a ball, lit as if the ball were solid. */
function crownGeometry(seed, clumps) {
  const rand = rng(seed); const pos = []; const nor = []; const uvs = []; const col = []; const idx = [];
  // several overlapping boughs, so the outline is uneven like a real tree
  const boughs = [[0, 0.42, 0, 0.62], [-0.55, 0.02, 0.1, 0.52], [0.52, -0.06, 0.16, 0.55], [-0.2, -0.24, 0.42, 0.5], [0.3, 0.3, 0.3, 0.46], [0.05, -0.1, -0.4, 0.55]].map(([x, y, z, r]) => [x + (rand() - 0.5) * 0.24, y + (rand() - 0.5) * 0.2, z, r * (0.88 + rand() * 0.26)]);
  const list = Array.from({ length: clumps }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / clumps; const a = i * 2.4 + rand(); const r = Math.sqrt(1 - y * y); const n = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r); const [bx, by, bz, br] = boughs[i % boughs.length]; const at = n.clone().multiplyScalar(br * 0.72); at.x += bx; at.y += by; at.z += bz; return { n, at }; }).sort((a, b) => a.at.z - b.at.z);
  const e = new THREE.Euler(); const v = new THREE.Vector3();
  for (const { n, at: c } of list) {
    const s = 0.36 + rand() * 0.16; e.set(-n.y * 0.55, n.x * 0.7, (rand() - 0.5) * 1.1);
    const b = pos.length / 3; const shade = 0.5 + 0.34 * (n.y * 0.5 + 0.5) + 0.22 * Math.min(1, Math.max(0, c.y + 0.5)) + (rand() - 0.5) * 0.12;
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { v.set(x * s, y * s * 0.86, 0).applyEuler(e).add(c); pos.push(v.x, v.y, v.z); const m = v.clone().multiplyScalar(0.6).add(n).normalize(); nor.push(m.x, m.y + 0.15, Math.max(0.12, m.z)); uvs.push((x + 1) / 2, (y + 1) / 2); col.push(shade, shade, shade); }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  return g;
}
/** A tree in winter: forked branches and no leaves. About 3 units tall. */
function bareGeometry(seed) {
  const rand = rng(seed); const parts = []; const up = new THREE.Vector3(0, 1, 0);
  const grow = (at, dir, len, rad, depth) => {
    const end = at.clone().addScaledVector(dir, len); const g = new THREE.CylinderGeometry(rad * 0.62, rad, len, depth > 2 ? 6 : 4, 1, true);
    g.applyMatrix4(new THREE.Matrix4().compose(at.clone().add(end).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(up, dir), new THREE.Vector3(1, 1, 1))); parts.push(g);
    if (!depth) return; const n = depth > 3 ? 3 : 2 + (rand() < 0.45 ? 1 : 0); const turn = rand() * 6.3;
    for (let i = 0; i < n; i++) { const a = turn + (i / n) * 6.3 + rand() * 0.7; const s = 0.5 + rand() * 0.45; grow(end, dir.clone().add(new THREE.Vector3(Math.cos(a) * s, 0.12 + rand() * 0.2, Math.sin(a) * s * 0.7)).normalize(), len * (0.62 + rand() * 0.2), rad * 0.6, depth - 1); }
  };
  grow(new THREE.Vector3(), new THREE.Vector3(0.06, 1, 0).normalize(), 0.95, 0.15, 5); return mergeGeometries(parts);
}
export function instances(geometry, material, list, set, cast = true) {
  const m = new THREE.InstancedMesh(geometry, material, list.length); const o = new THREE.Object3D();
  list.forEach((t, i) => { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); set(o, t, i); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = cast; m.receiveShadow = true; return m;
}
/** trees: { x, y, z, r (crown radius), t (trunk height), warm, bare } */
export function forest(kit, all, lush = false) {
  const trees = all.filter((t) => !t.bare); const bare = all.filter((t) => t.bare);
  const out = []; const kinds = [[11, false], [23, false], [37, true]];
  const trunk = new THREE.CylinderGeometry(0.17, 0.3, 1, 7); trunk.translate(0, 0.5, 0);
  out.push(instances(trunk, kit.bark, trees.filter((t) => t.t > 0), (o, t) => { o.position.set(t.x, t.y ?? 0, t.z); o.scale.set(t.r * 0.62, t.t + t.r * 0.5, t.r * 0.62); }));
  [5, 17, 41].forEach((seed, k) => { const list = bare.filter((_, i) => i % 3 === k); if (list.length) out.push(instances(bareGeometry(seed), kit.bark, list, (o, t) => { o.position.set(t.x, (t.y ?? 0) - 0.05, t.z); o.scale.setScalar(t.r * 0.95); o.rotation.y = t.x * 2.3; })); });
  kinds.forEach(([seed, warm], k) => {
    const list = trees.filter((t, i) => (warm ? t.warm : !t.warm && i % 2 === k)); if (!list.length) return;
    out.push(instances(crownGeometry(seed, 84), sway(cutout(S.leaves(seed, warm, lush), { vertexColors: true }), 0.018, -0.6), list, (o, t) => { o.position.set(t.x, (t.y ?? 0) + t.t + t.r * 0.62, t.z); o.scale.setScalar(t.r); }));
  });
  return out;
}
/** Grass and flowers, lit like the ground they grow from. */
export function plants(spots, colours) {
  const plane = (art) => { const g = new THREE.PlaneGeometry(art.w / D, art.h / D); g.translate(0, art.h / D / 2 - 0.03, 0); for (let i = 0; i < 4; i++) g.attributes.normal.setXYZ(i, 0, 0.94, 0.34); return g; };
  const kinds = [S.blades(1, colours), S.blades(2, colours), S.blades(3, colours), S.flower('white'), S.flower('coral'), S.flower('amber')];
  return kinds.map((art, k) => instances(plane(art), sway(cutout(art), k < 3 ? 0.09 : 0.05), spots.filter((s) => s.kind === k), (o, s) => { o.position.set(s.x, 0, s.z); o.scale.setScalar(s.s); }, false));
}

export { clock };
