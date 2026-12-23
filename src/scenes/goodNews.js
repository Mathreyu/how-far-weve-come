import * as THREE from 'three';
import * as S from '../art/surfaces.js';
import { child, person } from '../art/people.js';
import { rng } from '../art/px.js';
import { box, panel, surface } from '../engine/materials.js';
import * as B from './build.js';
import * as M from './modern.js';
import { createStage } from './stage.js';
import { addTerrain, hillAt } from './terrain.js';

const bounds = { min: 1, max: 88 };
const stops = [
  { x: 6, factId: 'warming-now' }, { x: 15.5, factId: 'crop-yields' }, { x: 25.5, factId: 'disaster-deaths' }, { x: 35.5, factId: 'clean-costs' },
  { x: 45.5, factId: 'decoupling' }, { x: 55.5, factId: 'worst-case' }, { x: 65.5, factId: 'richer-future' }, { x: 75.5, factId: 'sea-level' }, { x: 84.5, kind: 'summary' },
];
const AREA = { x: -14, z: -16, w: 120, h: 25 };
const SHIFT = 3.1; // exhibits stand to the right of their stop, clear of the panel
const SECONDS = 1.6; // how long an exhibit takes to show its answer

// Morning at the gate, lantern light by the last exhibit.
const DAY = [
  { at: 0, top: '#4a97cf', mid: '#a9d6e4', low: '#fdf0d2', glow: '#e8dfb0', disc: [-0.42, 0.2], sunAt: [-8, 11, 8], sun: '#fff0d0', power: 3.6, sky: '#bfdcf2', earth: '#8a8458', fill: 1.75, fog: '#c4dfe4', lamp: 0, lift: '#2b4a7c', shafts: 0.03, rain: 0, mist: 0, vivid: 1.24 },
  { at: 0.55, top: '#4b92c8', mid: '#b3d4d8', low: '#ffe8b8', glow: '#ffd890', disc: [0.18, 0.15], sunAt: [6, 11, 8], sun: '#ffeabc', power: 3.6, sky: '#b9d4ec', earth: '#8a8054', fill: 1.8, fog: '#d2dfcf', lamp: 0.1, lift: '#30487c', shafts: 0.03, rain: 0, mist: 0, vivid: 1.24 },
  { at: 1, top: '#4b4f92', mid: '#d0798a', low: '#ffb36a', glow: '#ff9c58', disc: [0.25, 0.05], sunAt: [10, 7, 8], sun: '#ffb478', power: 2.6, sky: '#a29fd0', earth: '#6b5450', fill: 1.65, fog: '#dc9c86', lamp: 1, lift: '#463c86', shafts: 0.12, rain: 0, mist: 0.05, vivid: 1.2 },
];
function ground({ z, px, py, base }) {
  return Math.abs(z) < 1.5 ? S.blend(S.slabs(px, py, 24, 21, ['earth4', 'cream', 'earth4'], 'thatch1'), 'cream', 0.3) : base;
}
const ease = (t) => t * t * (3 - 2 * t);
/** Grows a box or group from the ground up. */
const rise = (o, from, to) => (t) => { o.scale.y = Math.max(0.001, from + (to - from) * t); };

export function createGoodNews() {
  const exhibits = new Map(); // factId to { at, goal, show(t) }
  const stage = createStage({
    day: DAY, bounds, stops, start: 2, fog: [40, 165], shaftsAt: [4, 20, 50, 70, 82], hero: { hat: null, mop: true, coat: 'sky', legs: 'denim', carry: 'satchel' }, kitOptions: { frame: ['stone1', 'white', 'white'], glow: '#ffc77a', shine: 0.95 },
    build(tools) {
      const { scene, kit, place, cast, stroller, chimney, onUpdate } = tools; M.modernise(kit); const rand = rng(77);
      addTerrain(scene, AREA, S.paintGround(AREA, S.LUSH, ground), { middle: 45, ramp: S.LUSH });
      const flat = (c, kind = 'plaster') => M.paint(c, kind);
      const white = flat('#f4f1e8'); const red = flat('#c8503f'); const teal = flat('#3f8f95'); const gold = flat('#e0ab48', 'metal'); const smog = flat('#6b6878'); const blue = flat('#3f6ea8'); const trim = flat('#8fa0ae', 'metal');
      const bulb = kit.lamp(null, '#ffd48a', 2.6); const beam = kit.lamp(null, '#fff0cf', 2.2);
      const flags = [red, gold, teal, white].map((m) => { const c = m.clone(); c.side = THREE.DoubleSide; return c; });
      const flagShape = new THREE.ShapeGeometry(new THREE.Shape([[-0.17, 0], [0.17, 0], [0, -0.38]].map(([x, y]) => new THREE.Vector2(x, y))));
      const exhibit = (factId, build) => { const g = new THREE.Group(); place(g, stops.find((s) => s.factId === factId).x + SHIFT, -4.6); g.add(box(6.2, 0.22, 3.4, kit.paleWood), box(6.4, 0.1, 3.6, kit.darkWood)); const show = build(g); show(0); exhibits.set(factId, { at: 0, goal: 0, show }); };
      /** Two poles with flags and bulbs strung between them. */
      const bunting = (x1, x2, z, y = 4) => {
        for (const x of [x1, x2]) place(box(0.13, y + 0.2, 0.13, kit.paleWood), x, z, (y + 0.2) / 2);
        const n = Math.round((x2 - x1) / 0.5); for (let i = 1; i < n; i++) { const t = i / n; const fy = y - 4 * 0.7 * t * (1 - t); if (i % 4 === 0) scene.add(box(0.14, 0.18, 0.14, bulb, { x: x1 + (x2 - x1) * t, y: fy - 0.16, z })); else { const f = new THREE.Mesh(flagShape, flags[i % 4]); f.position.set(x1 + (x2 - x1) * t, fy, z); scene.add(f); } }
      };
      /** A market stall with a striped awning. */
      const stall = (x, z, cloth) => {
        const g = new THREE.Group(); g.add(box(3, 0.95, 1, kit.paleWood), box(3.2, 0.1, 1.2, kit.wood, { y: 0.95 })); for (const px of [-1.5, 1.5]) for (const pz of [-0.6, 0.7]) g.add(box(0.1, 2.5, 0.1, kit.wood, { x: px, z: pz }));
        for (let i = 0; i < 8; i++) g.add(box(0.42, 0.08, 1.9, i % 2 ? white : cloth, { x: -1.47 + i * 0.42, y: 2.5, z: 0.1, rx: 0.26 }), box(0.42, 0.28, 0.05, i % 2 ? white : cloth, { x: -1.47 + i * 0.42, y: 2.02, z: 1 }));
        for (let i = 0; i < 6; i++) g.add(box(0.3, 0.2 + rand() * 0.15, 0.3, [red, gold, teal][i % 3], { x: -1.2 + i * 0.48, y: 1.05, z: 0.1 })); return place(g, x, z);
      };

      // the gate
      for (const x of [3.2, 9.6]) { place(box(0.8, 4.6, 0.8, white), x, -2.4, 2.3); place(box(1, 0.25, 1, gold), x, -2.4, 4.7); }
      place(box(7.2, 0.9, 0.4, teal), 6.4, -2.4, 4.9); for (let i = 0; i < 9; i++) scene.add(box(0.2, 0.2, 0.16, bulb, { x: 3.5 + i * 0.72, y: 4.8, z: -2.12 }));

      // harvests: one haystack, then three
      exhibit('crop-yields', (g) => { const stacks = [-1.9, 0, 1.9].map((x) => { const h = B.haystack(kit); h.position.set(x, 0.2, 0); g.add(h); return h; }); const cart = M.tractor(kit, '#b8443a'); cart.position.set(-5.2, 0, -1.4); g.add(cart); return (t) => { stacks.slice(1).forEach((h, i) => { const k = Math.max(0.001, Math.min(1, t * 2 - i)); h.scale.setScalar(k); h.visible = k > 0.01; }); }; });
      // storms: a lighthouse lights up and a sea wall rises in front of the houses
      exhibit('disaster-deaths', (g) => {
        for (let i = 0; i < 6; i++) { const r = 0.85 - i * 0.07; const m = new THREE.Mesh(new THREE.CylinderGeometry(r - 0.07, r, 0.95, 14), i % 2 ? red : white); m.position.set(2, 0.7 + i * 0.95, -0.7); m.castShadow = true; g.add(m); }
        const top = kit.lamp(null, '#ffe9a8', 1); const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.7, 10), top); lantern.position.set(2, 6.3, -0.7); const cap = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.5, 10), red); cap.position.set(2, 6.9, -0.7); g.add(lantern, cap);
        for (const [x, c] of [[-2.2, '#e0b05a'], [-0.4, '#7fae9a']]) { const h = M.house(kit, { w: 1.6, d: 1.4, h: 1.3, rise: 0.8, wall: M.paint(c), roofing: kit.slate, door: 'sky0' }); h.position.set(x, 0.2, -0.6); g.add(h); }
        const wall = box(4, 1.1, 0.4, kit.stone, { x: -1 }); const w = new THREE.Group(); w.position.set(0, 0.2, 1.1); w.add(wall); g.add(w);
        const waves = [0, 1].map((i) => { const m = box(6, 0.26, 0.3, blue, { y: 0.1, z: 1.65 + i * 0.3 }); g.add(m); return m; }); onUpdate(({ time }) => waves.forEach((m, i) => { m.position.x = Math.sin(time * 1.2 + i * 2) * 0.12; m.position.y = 0.25 + Math.sin(time * 1.7 + i) * 0.05; }));
        const grow = rise(w, 0.12, 1); return (t) => { grow(t); top.emissive.set(t > 0.6 ? '#ffe9a8' : '#3a3424'); top.color.set(t > 0.6 ? '#fff3c4' : '#4a4858'); };
      });
      // batteries: a tall pile of coins shrinks to one
      exhibit('clean-costs', (g) => {
        const cells = M.solarRow(2, 0.6); cells.position.set(-1.4, 1.5, -0.6); g.add(cells, box(0.12, 1.4, 0.12, trim, { x: -1.4, z: -0.7 })); g.add(box(1.5, 1.2, 0.8, teal, { x: -1.4, y: 0.2, z: 0.6 }), box(0.3, 0.16, 0.3, trim, { x: -1.8, y: 1.4, z: 0.6 }), box(0.3, 0.16, 0.3, trim, { x: -1, y: 1.4, z: 0.6 }), box(0.9, 0.18, 0.04, beam, { x: -1.4, y: 0.7, z: 1.02 }));
        const coins = Array.from({ length: 14 }, (_, i) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.24, 16), gold); m.position.set(1.4 + (i % 3 - 1) * 0.05, 0.36 + i * 0.28, 0.2); m.castShadow = true; g.add(m); return m; });
        return (t) => coins.forEach((m, i) => { const k = i ? Math.max(0, 1 - Math.max(0, t * 14 - (13 - i))) : 1; m.visible = k > 0.02; m.scale.setScalar(Math.max(0.02, k)); });
      });
      // the economy and its emissions: two columns that start level
      exhibit('decoupling', (g) => {
        g.add(box(1.1, 2.6, 1.1, red, { x: 2.3, y: 0.2, z: -0.5 }), box(0.78, 1.7, 0.06, kit.glassDark, { x: 2.3, y: 0.7, z: 0.06 }), box(1.2, 0.2, 1.2, red, { x: 2.3, y: 2.8, z: -0.5 }));
        const cols = [[-1.7, gold], [0.2, smog]].map(([x, m]) => { const c = new THREE.Group(); c.position.set(x, 0.2, 0); c.add(box(1.15, 2, 1.15, m)); g.add(c); return c; });
        const [a, b] = [rise(cols[0], 1, 1.93), rise(cols[1], 1, 0.74)]; return (t) => { a(t); b(t); };
      });
      // the worst case: a giant thermometer
      exhibit('worst-case', (g) => {
        const H = 0.95; g.add(box(1.5, 7 * H + 0.6, 0.4, white, { y: 0.2, z: -0.5 })); for (let i = 1; i <= 7; i++) g.add(box(i % 2 ? 0.3 : 0.5, 0.07, 0.06, kit.iron, { x: 0.45, y: 0.8 + (i - 1) * H, z: -0.27 }));
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 10), red); ball.position.set(-0.2, 0.7, -0.1); g.add(ball); const mark = box(0.7, 0.1, 0.1, kit.iron, { x: -0.2, y: 0.8 + 3.7 * H, z: -0.2 }); g.add(mark);
        const tube = new THREE.Group(); tube.position.set(-0.2, 0.8, -0.15); tube.add(box(0.36, H, 0.2, red)); g.add(tube); return rise(tube, 3.7, 2.3);
      });
      // incomes: today's pile beside the one in 2100
      exhibit('richer-future', (g) => {
        const dome = new THREE.Mesh(new THREE.SphereGeometry(1.35, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2), trim); dome.position.set(-1.5, 1.9, -0.4); dome.castShadow = true; const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.4, 1.8, 18), white); drum.position.set(-1.5, 1.05, -0.4); const scope = box(0.4, 1.9, 0.4, kit.iron, { x: -0.9, y: 2.3, z: 0.2, rz: -0.7 }); g.add(drum, dome, scope);
        const now = box(0.95, 1, 0.95, gold, { x: 0.75, y: 0.2, z: 0.3 }); const then = new THREE.Group(); then.position.set(2.2, 0.2, 0.3); then.add(box(0.95, 1, 0.95, gold)); g.add(now, then); return rise(then, 1, 4.3);
      });
      // the sea: a tide gauge on a quay, and water that climbs it
      exhibit('sea-level', (g) => {
        g.add(box(1.5, 0.9, 3, white, { x: -2.2, y: 0.2 }), box(0.9, 5.2, 0.3, white, { x: -2.2, y: 1.1, z: -0.4 })); for (let i = 0; i < 9; i++) g.add(box(i % 2 ? 0.3 : 0.5, 0.07, 0.06, kit.iron, { x: -2.2, y: 1.5 + i * 0.5, z: -0.22 }));
        const sea = new THREE.Group(); sea.position.set(0.8, 0.2, 0); sea.add(box(4.4, 1, 3, blue)); g.add(sea); return rise(sea, 1.05, 2.05);
      });
      // the bandstand at the end
      const band = new THREE.Group(); band.add(box(6, 0.5, 4, kit.paleWood)); for (const x of [-2.7, 2.7]) for (const z of [-1.7, 1.7]) band.add(box(0.18, 3.4, 0.18, white, { x, y: 0.5, z })); B.roof(band, 5.6, 3.8, 3.9, 1.3, red, { over: 0.4, thick: 0.16 }); for (let i = 0; i < 9; i++) band.add(box(0.16, 0.2, 0.16, bulb, { x: -2.6 + i * 0.65, y: 3.55, z: 1.95 })); place(band, 84.5 + SHIFT, -5);
      for (const [x, coat, skin] of [[86, 'plum', 'skinDark'], [87.6, 'leaf', 'skin'], [89.2, 'coral', 'skinTan']]) { const p = cast(person({ coat, legs: 'soot', hat: null, mop: true, scarf: null, skin }), { x, z: -4.2 }); p.position.y = 0.5; }

      stall(12.2, -5.2, red); stall(32, -7.4, teal); stall(51.8, -5.2, blue); stall(71, -7.2, red); stall(81.6, -5.2, teal);
      bunting(11, 22.4, -2.3, 4.4); bunting(32.4, 42, -2.3, 4.4); bunting(52, 62, -2.3, 4.4); bunting(62, 72.4, -2.3, 4.4); bunting(72.4, 82.4, -2.3, 4.4);
      const lights = [[41, 3.6, -1], [57, 3.6, -1], [68, 3.6, -1], [78, 3.6, -1], [87, 3.6, -1.5]].map((p) => { const l = new THREE.PointLight('#ffd9a0', 0, 13, 1.6); l.position.set(...p); scene.add(l); return l; });

      // the big wheel
      const wheel = new THREE.Group(); const R = 8; wheel.add(new THREE.Mesh(new THREE.TorusGeometry(R, 0.14, 6, 48), white), new THREE.Mesh(new THREE.TorusGeometry(R * 0.6, 0.08, 6, 36), white)); const cabins = [];
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; if (i < 6) { const s = box(0.1, R * 2, 0.1, white, { rz: a }); s.position.y = 0; wheel.add(s); } const c = new THREE.Group(); c.position.set(Math.cos(a) * R, Math.sin(a) * R, 0.3); c.add(box(1.2, 1, 1, [red, gold, teal][i % 3], { y: -1.2 }), box(1.3, 0.12, 1.1, white, { y: -0.2 }), box(0.18, 0.18, 0.18, bulb, { y: 0 })); wheel.add(c); cabins.push(c); }
      const wy = hillAt(AREA, 42, -22) - 0.4; place(wheel, 42, -22, wy + R + 2); for (const s of [-1, 1]) scene.add(box(0.3, R + 3, 0.3, trim, { x: 42 + s * 2, y: wy - 0.4, z: -22.6, rz: s * 0.38 }));
      // still a fossil-powered world: a power station and one turbine on the horizon
      const plantY = hillAt(AREA, 62, -34) - 0.5; const plant = place(M.powerStation(kit, 3), 62, -34, plantY); plant.scale.setScalar(0.8); for (const [a, b, c] of plant.userData.tops) chimney(62 + a * 0.8, plantY + b * 0.8, -34 + c, 8, 1.7, { colour: '#c9c4c0', rise: 4, drift: 6, grow: 2, thick: 0.6 });
      const mill = place(M.turbine(white), 20, -32, hillAt(AREA, 20, -32) - 0.4); mill.scale.setScalar(0.66);

      // visitors
      const crowd = [[10.8, 'plum', 'skin', 1], [21, 'mint', 'skinDark', 0], [32.4, 'leaf', 'skinTan', 0], [40.6, 'amber', 'skinDark', 0], [50.2, 'sky', 'skinTan', 1], [61, 'plum', 'skinDark', 0], [70.4, 'mint', 'skin', 1], [80.6, 'amber', 'skinTan', 0]];
      for (const [x, coat, skin, flip] of crowd) { cast(person({ coat, legs: 'denim', hat: null, mop: true, scarf: null, skin }), { x, z: -2 - (x % 2) * 0.3, flip: !!flip }); cast(child({ dress: ['amber', 'sky', 'coral'][Math.round(x) % 3], skin, hair: 'hair' }), { x: x + 1.1, z: -1.9, flip: !flip }, 0.8); }
      stroller({ coat: 'coral', skirt: true, short: true, apron: false, hat: null, mop: true, hair: 'blond', scarf: null, carry: 'bag' }, { from: 8, to: 24, z: -1, secs: 17, pace: 8 }); stroller({ coat: 'denim', legs: 'soot', hat: null, mop: true, scarf: null, skin: 'skinDark' }, { from: 36, to: 52, z: -1.05, secs: 17, pace: 8, offset: 0.4 });
      for (const x of [20.6, 43, 63.4, 83]) place(M.bench(kit), x, -2.7);

      const trees = []; for (let i = 0; i < 18; i++) trees.push({ x: -8 + i * 6.3 + rand() * 2, z: -10.5 - rand() * 3, r: 1.8 + rand() * 0.4, t: 1.7 });
      for (let i = 0; i < 110; i++) { const z = -17 - rand() * 48; const x = 40 + (rand() - 0.5) * (100 - z * 1.7); if ((Math.abs(x - 42) < 11 && z > -30) || (Math.abs(x - 63) < 7 && z > -42) || (Math.abs(x - 20) < 4 && z > -36)) continue; trees.push({ x, z, y: hillAt(AREA, x, z) - 0.1, r: 1.5 + rand() * 1.1, t: 0.9 + rand() * 0.6, warm: rand() < 0.08 }); }
      for (const x of [-3, 13, 30, 48, 60, 81, 95]) trees.push({ x, z: 7.6, r: 0.8, t: 0 });
      scene.add(...B.forest(kit, trees, true));
      const spots = []; for (let i = 0; i < 1900; i++) { const back = rand() < 0.5; const x = -13 + rand() * 116; const z = back ? -2.4 - rand() * 12 : 1.9 + rand() * 6; if (back && z > -8 && stops.some((s) => Math.abs(x - s.x - SHIFT) < 3.5)) continue; spots.push({ x, z, s: 0.45 + rand() * 0.45, kind: rand() < 0.3 ? 3 + Math.floor(rand() * 3) : Math.floor(rand() * 3) }); } scene.add(...B.plants(spots, ['leaf1', 'leaf2', 'leaf3', 'leaf4']));

      let last = 0;
      onUpdate(({ time, day }) => {
        const dt = Math.max(0, time - last); last = time;
        wheel.rotation.z = time * 0.07; for (const c of cabins) c.rotation.z = -wheel.rotation.z; mill.userData.hub.rotation.z = -time * 0.7; for (const l of lights) l.intensity = Math.max(0, day.lamp - 0.2) * 12;
        for (const e of exhibits.values()) if (e.at !== e.goal) { e.at = Math.min(e.goal, e.at + dt / SECONDS); e.show(ease(e.at)); }
      });
    },
  });
  /** Moves an exhibit to its answer. now: at once, for reduced motion or a return visit. */
  const reveal = (factId, now = false) => { const e = exhibits.get(factId); if (!e) return; e.goal = 1; if (now) { e.at = 1; e.show(1); } };
  return { ...stage, reveal, exhibits };
}
