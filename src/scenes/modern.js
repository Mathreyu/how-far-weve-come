import * as THREE from 'three';
import * as S from '../art/surfaces.js';
import { person } from '../art/people.js';
import { Px } from '../art/px.js';
import { box, cutout, figure, panel, surface } from '../engine/materials.js';
import { gableEnd, roof, window_ } from './build.js';

// ---- surfaces
const siding = S.paint(48, 48, (x, y) => S.blend('white', 'stone3', y % 8 === 7 ? 1 : y % 8 === 0 ? 0 : 0.18 + S.noise(x / 9, y) * 0.25));
const smoothWall = S.paint(48, 48, (x, y) => S.blend('white', 'stone3', S.noise(x / 13, y / 11) * 0.5));
const metal = S.paint(48, 48, (x, y) => S.blend('white', 'stone2', (S.noise(x / 20, y / 4) - 0.3) * 0.5));
/** Painted boards, plaster or metal in any colour. */
export const paint = (colour, kind = 'boards') => surface({ boards: siding, plaster: smoothWall, metal }[kind], { color: colour });
export const brick = (tones = ['earth1', 'red', 'earth2'], mortar = 'earth0') => surface(S.stone({ bw: 8, bh: 4, tones, mortar }));

function paneArt(cols, rows, cw, ch, frame) {
  const w = cols * (cw + 1) + 3; const h = rows * (ch + 1) + 3; const p = new Px(w, h); p.rect(0, 0, w, h, frame);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) p.data[((2 + r * (ch + 1) + y) * w + 2 + c * (cw + 1) + x) * 4 + 3] = 0;
  return p;
}
/** A window of many panes. lit: glows in the evening. */
export function glazing(kit, group, { x, y, z, cols, rows, cw = 8, ch = 9, frame = 'stone0', lit = true, ry = 0 }) {
  const art = paneArt(cols, rows, cw, ch, frame); const f = panel(cutout(art), { x, y, z: z + 0.05, ry }); const W = art.w / S.DENSITY; const H = art.h / S.DENSITY;
  const back = panel(lit ? kit.pane : kit.dark, { x, y, z: z + 0.02, w: W * 0.98, h: H * 0.98, ry }); back.receiveShadow = false; group.add(back, f);
}
function doorArt(c) { const p = S.paint(24, 44, (x, y) => (x < 2 || x > 21 || y < 2 ? 'white' : (x > 4 && x < 11 || x > 12 && x < 19) && (y > 6 && y < 20 || y > 24 && y < 40) ? S.blend(c, 'ink', 0.25) : c)); return p.rect(18, 22, 2, 2, 'amber'); }
export function sign(lines, { ink = 'white', back = 'sky0', w = 40, h = 14 } = {}) { const p = new Px(w, h); p.rect(0, 0, w, h, back).rect(0, 0, w, 1, ink).rect(0, h - 1, w, 1, ink); lines(p, ink); return p; }

// ---- buildings
/** A house with a pitched roof. windows: [x, y, state, scale]. */
export function house(kit, { w = 5.6, d = 3.8, h = 2.6, rise = 1.6, wall, roofing, door = 'sky0', doorAt = 0, windows = [], chimney = null, base = kit.stone }) {
  const g = new THREE.Group(); g.add(box(w, h, d, wall), box(w + 0.12, 0.25, d + 0.12, base));
  for (const s of [1, -1]) { const e = gableEnd(d, h, rise, wall); e.position.x = (s * w) / 2; e.rotation.y = (s * Math.PI) / 2; g.add(e); }
  roof(g, w, d, h, rise, roofing, { over: 0.36, thick: 0.18 });
  g.add(panel(cutout(doorArt(door)), { x: doorAt, z: d / 2 + 0.05, scale: 1.12 }), box(1.4, 0.14, 0.7, base, { x: doorAt, z: d / 2 + 0.36 }));
  for (const [x, y, state = 'lit', scale = 1] of windows) window_(kit, g, x, y, d / 2, scale, state);
  if (chimney !== null) { g.add(box(0.62, h + rise + 0.7, 0.6, kit.chimney ?? kit.rubble, { x: chimney, z: -0.4 })); g.userData.smoke = [chimney, h + rise + 0.75, -0.4]; }
  return g;
}
/** A flat-roofed block: factory halls, clinics, flats. */
export function block(w, h, d, wall, trim) { const g = new THREE.Group(); g.add(box(w, h, d, wall), box(w + 0.24, 0.26, d + 0.24, trim, { y: h }), box(w + 0.14, 0.3, d + 0.14, trim)); return g; }
export function factory(kit, wall) {
  const w = 10; const d = 5; const h = 4.3; const g = block(w, h, d, wall, kit.stone);
  const tooth = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(2.5, 0), new THREE.Vector2(0, 1.35)]);
  const geo = new THREE.ExtrudeGeometry(tooth, { depth: d, bevelEnabled: false }); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.3, uv.getY(i) * 0.33);
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(geo, kit.slate); m.position.set(-w / 2 + i * 2.5, h + 0.2, -d / 2); m.castShadow = m.receiveShadow = true; g.add(m); }
  for (let i = 0; i < 5; i++) if (i !== 2) glazing(kit, g, { x: -4 + i * 2, y: 1.5, z: d / 2, cols: 4, rows: 5, cw: 6, ch: 8 });
  g.add(panel(cutout(S.paint(52, 62, (x, y) => (x < 3 || x > 48 || y < 3 ? 'stone1' : x === 25 || x === 26 ? 'ink' : (x + y) % 13 < 2 ? 'earth2' : 'earth1'))), { z: d / 2 + 0.06 }));
  return g;
}
export function stack(material, h, r = 0.42) {
  const g = new THREE.Group(); const geo = new THREE.CylinderGeometry(r, r * 1.6, h, 12); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.1, uv.getY(i) * (h / 4));
  const m = new THREE.Mesh(geo, material); m.position.y = h / 2; m.castShadow = m.receiveShadow = true; const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.25, r * 1.1, 0.45, 12), material); rim.position.y = h; rim.castShadow = true; g.add(m, rim); return g;
}
export function coolingTower(material) { const m = new THREE.Mesh(new THREE.LatheGeometry([[5, 0], [4, 3.5], [3.2, 7.5], [3.1, 9.5], [3.5, 12]].map(([x, y]) => new THREE.Vector2(x, y)), 24), material); m.material.side = THREE.DoubleSide; m.receiveShadow = true; return m; }
export function silo(wall, cap) { const g = new THREE.Group(); const a = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 5, 14), wall); const b = new THREE.Mesh(new THREE.SphereGeometry(1.17, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), cap); a.position.y = 2.5; b.position.y = 5; for (const m of [a, b]) m.castShadow = m.receiveShadow = true; g.add(a, b); return g; }
export function solarRow(n, tilt = 0.55) { const art = surface(S.paint(36, 24, (x, y) => (x % 12 === 0 || y % 12 === 0 ? 'stone2' : (x + y) % 11 === 0 ? 'sky0' : 'night'))); const g = new THREE.Group(); for (let i = 0; i < n; i++) g.add(box(1.42, 0.06, 1, art, { x: (i - (n - 1) / 2) * 1.5, rx: tilt })); return g; }
export function turbine(white) {
  const g = new THREE.Group(); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.28, 11, 8), white); pole.position.y = 5.5; const hub = new THREE.Group(); hub.position.set(0, 11, 0.5);
  for (let i = 0; i < 3; i++) { const arm = new THREE.Group(); arm.rotation.z = (i * Math.PI * 2) / 3; const b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.2, 4.8, 4), white); b.position.y = 2.4; b.scale.z = 0.35; arm.add(b); hub.add(arm); }
  g.add(pole, box(0.45, 0.45, 1.2, white, { y: 10.8 }), hub); g.userData.hub = hub; return g;
}

// ---- street furniture
export function gasLamp(kit) { const g = new THREE.Group(); const iron = kit.iron; const glow = kit.lamp(null, '#ffc26a', 3.2); g.add(box(0.12, 2.75, 0.12, iron), box(0.3, 0.3, 0.3, iron), box(0.7, 0.06, 0.06, iron, { y: 2.35 })); const l = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.42, 0.3), glow); l.position.y = 2.98; const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.26, 4), iron); cap.rotation.y = Math.PI / 4; cap.position.y = 3.32; g.add(l, cap); return g; }
export function streetLight(kit) { const g = new THREE.Group(); g.add(box(0.11, 4, 0.11, kit.iron), box(0.09, 0.09, 1.1, kit.iron, { y: 3.95, z: 0.5 })); const l = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.1, 0.5), kit.lamp(null, '#fff0cf', 3.4)); l.position.set(0, 3.9, 0.9); g.add(l); return g; }
export function poles(kit, scene, xs, z) {
  for (const x of xs) { const g = new THREE.Group(); g.add(box(0.17, 5.4, 0.17, kit.wood), box(1.5, 0.12, 0.12, kit.wood, { y: 4.8 }), box(1.1, 0.1, 0.1, kit.wood, { y: 4.35 })); g.position.set(x, 0, z); scene.add(g); }
  const wire = new THREE.MeshBasicMaterial({ color: '#23222e' });
  for (let i = 1; i < xs.length; i++) for (const [dx, y] of [[-0.65, 4.95], [0.65, 4.95], [0.45, 4.48]]) { const a = xs[i - 1] + dx; const b = xs[i] + dx; const c = new THREE.CatmullRomCurve3([0, 0.25, 0.5, 0.75, 1].map((t) => new THREE.Vector3(a + (b - a) * t, y - 0.5 * 4 * t * (1 - t), z))); scene.add(new THREE.Mesh(new THREE.TubeGeometry(c, 16, 0.018, 4), wire)); }
}
export function bench(kit) { const g = new THREE.Group(); for (const x of [-0.8, 0.8]) g.add(box(0.1, 0.5, 0.45, kit.iron, { x })); g.add(box(2, 0.09, 0.5, kit.paleWood, { y: 0.5 }), box(2, 0.4, 0.08, kit.paleWood, { y: 0.7, z: -0.24 })); return g; }

// ---- vehicles, all facing right, drawn as an outline given depth
function hull(points, depth, material) {
  const geo = new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), { depth, bevelEnabled: false }); geo.translate(0, 0, -depth / 2); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2, uv.getY(i) / 2);
  const m = new THREE.Mesh(geo, material); m.castShadow = m.receiveShadow = true; return m;
}
function wheel(kit, r, x, z, wide = 0.24) { const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, wide, 14), kit.tyre); const h = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.52, r * 0.52, wide + 0.04, 10), kit.chrome); t.castShadow = true; g.add(t, h); g.rotation.x = Math.PI / 2; g.position.set(x, r, z); return g; }
const CARS = {
  classic: { body: [[-2.2, 0.36], [2.2, 0.36], [2.25, 0.86], [1.05, 1], [0.55, 1.55], [-0.95, 1.55], [-1.4, 1.02], [-2.25, 0.98]], glass: [[[0.85, 1.03], [0.45, 1.46], [-0.12, 1.46], [-0.12, 1.03]], [[-0.24, 1.03], [-0.24, 1.46], [-0.88, 1.46], [-1.2, 1.03]]], wheels: [-1.35, 1.35] },
  modern: { body: [[-2, 0.32], [2, 0.32], [2.05, 0.72], [1.35, 0.95], [0.45, 1.55], [-1.1, 1.58], [-1.95, 1.12]], glass: [[[1.1, 0.98], [0.38, 1.46], [-0.2, 1.48], [-0.2, 0.98]], [[-0.32, 0.98], [-0.32, 1.48], [-1.05, 1.48], [-1.6, 1.08], [-1.5, 0.98]]], wheels: [-1.25, 1.3] },
  van: { body: [[-2.5, 0.38], [2.4, 0.38], [2.45, 1.15], [1.7, 1.32], [1.15, 2.3], [-2.5, 2.3]], glass: [[[1.5, 1.36], [1.02, 2.12], [0.35, 2.12], [0.35, 1.36]]], wheels: [-1.55, 1.5] },
};
export function car(kit, style, colour, stripe = null) {
  const c = CARS[style]; const g = new THREE.Group(); g.add(hull(c.body, 1.6, paint(colour, 'metal')));
  for (const pts of c.glass) g.add(hull(pts, 1.64, kit.glassDark));
  for (const x of c.wheels) for (const z of [-0.72, 0.72]) g.add(wheel(kit, 0.36, x, z));
  const front = c.body[1][0]; for (const z of [-0.55, 0.55]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.3), kit.headlight); l.position.set(front, 0.66, z); const t = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.3), kit.tail); t.position.set(-front, 0.72, z); g.add(l, t); }
  if (stripe) g.add(box(front * 1.6, 0.2, 1.63, stripe, { x: -0.3, y: 0.95 }));
  if (style === 'classic') g.add(box(0.12, 0.13, 1.66, kit.chrome, { x: 2.24, y: 0.42 }), box(0.12, 0.13, 1.66, kit.chrome, { x: -2.24, y: 0.42 }), box(3.6, 0.05, 1.63, kit.chrome, { y: 0.74 }));
  return g;
}
/** driver: how the person at the wheel is dressed, or nothing for a parked tractor. */
export function tractor(kit, colour, driver = null) {
  const g = new THREE.Group(); const red = paint(colour, 'metal');
  g.add(box(2, 0.75, 0.8, red, { x: 0.65, y: 0.75 }), box(0.9, 0.5, 1, red, { x: -0.6, y: 0.8 }), box(0.1, 0.62, 0.7, kit.iron, { x: 1.68, y: 0.8 }), box(0.09, 0.95, 0.09, kit.iron, { x: 0.8, y: 1.5, z: 0.2 }), box(1.4, 0.1, 1.35, red, { x: -0.65, y: 2.5 }));
  for (const [x, z] of [[-1.25, 0.55], [-1.25, -0.55], [-0.05, 0.55], [-0.05, -0.55]]) g.add(box(0.08, 1.25, 0.08, kit.iron, { x, y: 1.28, z }));
  for (const z of [-0.72, 0.72]) g.add(wheel(kit, 0.8, -0.75, z, 0.36), wheel(kit, 0.42, 1.25, z * 0.85, 0.24));
  // the body of the tractor hides the driver's legs
  if (driver) { const d = figure(person({ pose: 'reach', scarf: null, ...driver }), { x: -0.68, y: 0.72 }); d.scale.setScalar(0.88); g.add(d, box(0.07, 0.62, 0.07, kit.iron, { x: -0.12, y: 1.2, z: 0.02 }), box(0.07, 0.34, 0.34, kit.iron, { x: -0.16, y: 1.66, z: 0.02 })); g.userData.driver = d; } return g;
}
/** An engine, its tender and coal wagons. x = 0 is the front. */
export function train(kit) {
  const g = new THREE.Group(); const green = paint('#3f5a48', 'metal');
  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 2.9, 12), green); boiler.rotation.z = Math.PI / 2; boiler.position.set(-1.7, 1.35, 0); boiler.castShadow = true;
  g.add(boiler, box(3.6, 0.3, 1.3, kit.iron, { x: -2, y: 0.5 }), box(1.3, 1.75, 1.45, green, { x: -3.6, y: 0.7 }), box(1.6, 0.12, 1.65, kit.iron, { x: -3.6, y: 2.45 }), box(0.34, 0.85, 0.34, kit.iron, { x: -0.75, y: 1.85 }), box(0.46, 0.36, 0.46, kit.brass, { x: -1.8, y: 1.9 }), box(0.22, 0.35, 1.45, kit.red, { x: -0.1, y: 0.45 }));
  g.add(panel(kit.pane, { x: -3.6, y: 1.55, z: 0.75, w: 0.62, h: 0.55 })); for (const x of [-0.9, -1.9, -2.9, -3.8]) for (const z of [-0.6, 0.6]) g.add(wheel(kit, 0.42, x, z, 0.12));
  for (let i = 0; i < 5; i++) { const x = -6.2 - i * 3.1; g.add(box(2.6, 0.95, 1.4, i ? kit.wood : green, { x, y: 0.62 }), box(2.7, 0.14, 1.5, kit.iron, { x, y: 0.5 }), heap(kit, 1.15, 0.45, 0.6, x, 1.5)); for (const o of [-0.85, 0.85]) for (const z of [-0.6, 0.6]) g.add(wheel(kit, 0.36, x + o, z, 0.12)); }
  return g;
}
/** A lumpy pile of coal. */
export function heap(kit, rx, h, rz, x = 0, y = 0, z = 0) { const geo = new THREE.SphereGeometry(1, 13, 7, 0, Math.PI * 2, 0, Math.PI / 2); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.82 + S.noise(p.getX(i) * 4 + 9, p.getZ(i) * 4 + p.getY(i) * 5) * 0.36; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } geo.computeVertexNormals(); const m = new THREE.Mesh(geo, kit.coal); m.scale.set(rx, h, rz); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; }

/** Materials the later eras need on top of the shared kit. */
export function modernise(kit) {
  return Object.assign(kit, {
    iron: surface(S.wood(0), { color: '#6f7488' }), chrome: paint('#c9ced6', 'metal'), tyre: new THREE.MeshLambertMaterial({ color: '#22222c' }), glassDark: new THREE.MeshLambertMaterial({ color: '#2c4258', emissive: '#6fa3c4', emissiveIntensity: 0.12 }),
    headlight: kit.lamp(null, '#fff2cc', 2.6), tail: kit.lamp(null, '#ff4a3a', 1.6), brass: paint('#d9a441', 'metal'), red: paint('#a83c36', 'metal'),
    coal: surface(S.paint(48, 48, (x, y) => { const v = S.noise(x / 3.2, y / 3); return v > 0.78 ? 'stone1' : v > 0.5 ? 'stone0' : 'ink'; })),
  });
}
/** Cars that keep driving past in front of the walker. dir 1 = to the right. */
export function traffic({ scene, onUpdate }, cars, { min, max }) {
  const span = max - min + 60; scene.userData.movers.cars = [];
  cars.forEach(({ model, z, dir, speed, start }, i) => { model.scale.x = dir; model.position.z = z; scene.add(model); onUpdate(({ time }) => { const d = (((start + time * speed) % span) + span) % span; model.position.x = scene.userData.movers.cars[i] = dir > 0 ? min - 30 + d : max + 30 - d; }); });
}

/** A coal or gas power station: a long hall and tall striped chimneys. Returns the chimney tops for smoke. */
export function powerStation(kit, stacks = 2) {
  const g = new THREE.Group(); const wall = paint('#a9a294', 'metal'); const red = paint('#a8483c', 'plaster'); const white = paint('#e6e0d2', 'plaster'); g.add(box(8, 3, 4, wall), box(4, 4.6, 4, wall, { x: -2 })); g.userData.tops = [];
  for (let i = 0; i < stacks; i++) { const x = 1.2 + i * 2.6; for (let k = 0; k < 7; k++) { const r = 0.5 - k * 0.03; const m = new THREE.Mesh(new THREE.CylinderGeometry(r - 0.03, r, 1.3, 12), k > 2 && k % 2 ? red : white); m.position.set(x, 0.65 + k * 1.3, -1); g.add(m); } g.userData.tops.push([x, 9.2, -1]); }
  return g;
}
/** A petrol station: canopy, two pumps and a price board. */
export function petrolStation(kit) {
  const g = new THREE.Group(); const red = kit.red; const white = paint('#f1ece0', 'plaster'); const glow = kit.lamp(null, '#fff0cf', 1.5);
  g.add(box(7, 0.55, 3.4, red, { y: 3.4 }), box(7.04, 0.16, 3.44, white, { y: 3.58 })); const under = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.06, 2.8), glow); under.position.y = 3.37; g.add(under);
  for (const x of [-2.2, 2.2]) { g.add(box(0.24, 3.4, 0.24, white, { x, z: -0.9 }), box(0.75, 1.5, 0.5, red, { x: x * 0.6, z: -0.3 }), box(0.79, 0.3, 0.54, white, { x: x * 0.6, y: 1.3, z: -0.3 })); const s = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.32, 0.03), glow); s.position.set(x * 0.6, 1, -0.03); g.add(s); const hose = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 5, 12, Math.PI * 1.3), kit.tyre); hose.position.set(x * 0.6 + 0.4, 0.8, -0.05); g.add(hose); }
  return g;
}
/** A fuel tanker for the road. */
export function tanker(kit) {
  const g = new THREE.Group(); const steel = paint('#c9ced6', 'metal'); const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 4.6, 14), steel); tank.rotation.z = Math.PI / 2; tank.position.set(-1.1, 1.42, 0); tank.castShadow = true;
  g.add(tank, box(6.4, 0.22, 1.3, kit.iron, { x: -0.2, y: 0.5 }), box(4.4, 0.18, 1.47, kit.red, { x: -1.1, y: 1.34 }), box(1.4, 1.5, 1.55, kit.red, { x: 2.2, y: 0.6 }), box(0.6, 0.6, 1.59, kit.glassDark, { x: 2.5, y: 1.35 }));
  for (const x of [-2.7, -1.8, 2.2]) for (const z of [-0.66, 0.66]) g.add(wheel(kit, 0.4, x, z)); return g;
}
