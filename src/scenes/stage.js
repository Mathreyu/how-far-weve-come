import * as THREE from 'three';
import * as S from '../art/surfaces.js';
import { person, WALK_FRAMES } from '../art/people.js';
import { rng } from '../art/px.js';
import { safeDt } from '../engine/walk.js';
import { clock, cutout, figure, panel, texture } from '../engine/materials.js';
import { createKit } from './build.js';
import { createRain, createShafts, createSky } from './sky.js';

const PUFF_SPEED = 0.11; // share of its life a puff of smoke uses each second
/** Colours become THREE.Color and positions THREE.Vector3, so times of day can be blended. */
const readDay = (list) => list.map((d) => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, typeof v === 'string' ? new THREE.Color(v) : Array.isArray(v) ? new THREE.Vector3(...v, ...(v.length < 3 ? [0] : [])) : v])));

/**
 * Everything the eras share: sky, sunlight, weather, smoke, people, markers and the walker.
 * day: times of day along the walk. floor(x): height of the path. hero: how the walker is dressed.
 * build(tools): adds what is special to one era.
 */
export function createStage({ day: dayList, bounds, stops, start, shaftsAt = [], floor = () => 0, fog = [24, 92], hero = {}, kitOptions, build }) {
  const DAY = readDay(dayList); const updates = [];
  const scene = new THREE.Scene(); scene.userData.movers = { people: [] }; scene.fog = new THREE.Fog('#ffffff', ...fog);
  const kit = createKit(kitOptions); const sky = createSky(); const shafts = createShafts(shaftsAt); const rain = createRain(); scene.add(sky.group, shafts.group, rain.mesh);
  const mistMap = texture(S.mistArt()); const mists = [[-8, 0], [-11, 13], [-13.5, 27], [-9.5, 36], [3.6, 8], [4.2, 30]].map(([z, x], i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(22, z > 0 ? 1.1 : 2.8), new THREE.MeshBasicMaterial({ map: mistMap, transparent: true, depthWrite: false, fog: false })); m.position.set(x, z > 0 ? 0.35 : 1, z); m.userData = { x, thin: z > 0 ? 0.35 : 1, pace: 0.16 + (i % 3) * 0.07 }; scene.add(m); return m; });

  const hemi = new THREE.HemisphereLight(); const sun = new THREE.DirectionalLight(); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 16, bottom: -14, near: 1, far: 80 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.045;
  scene.add(hemi, sun, sun.target);

  const place = (o, x, z, y = 0) => { o.position.set(x, y, z); scene.add(o); return o; };
  const smoke = []; const puff = texture(S.softPuff());
  /** Smoke from a point. at(time): where a moving chimney was, for trains. */
  const chimney = (x, y, z, n = 9, size = 0.8, { colour = '#8d8883', rise = 3.6, drift = 1.7, grow = 1.25, thick = 0.62, at = null } = {}) => { const puffs = []; for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshLambertMaterial({ map: puff, color: colour, transparent: true, depthWrite: false })); m.userData = { x, y, z, phase: i / n, rise, drift, grow, thick, at }; smoke.push(m); puffs.push(m); scene.add(m); } return puffs; };
  // people and animals, each with a soft patch of shade underfoot
  const blobArt = S.paint(32, 32, () => 'ink'); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) blobArt.data[(y * 32 + x) * 4 + 3] = 190 * Math.max(0, 1 - Math.hypot(x - 15.5, y - 15.5) / 16);
  const blob = new THREE.MeshBasicMaterial({ map: texture(blobArt), transparent: true, depthWrite: false });
  const cast = (frames, o, size = 1.1) => { const f = figure(frames, o); const b = panel(blob, { w: size, h: size * 0.45 }); b.rotation.x = -Math.PI / 2; b.position.set(0, 0.035, 0.03); b.receiveShadow = false; const g = new THREE.Group(); g.position.copy(f.position); f.position.set(0, 0, 0); g.add(f, b); g.userData.f = f; g.userData.folk = [].concat(frames)[0].folk; if (g.userData.folk) scene.userData.movers.people.push(g); scene.add(g); return g; };
  const walking = (o) => [person(o), ...Array.from({ length: WALK_FRAMES }, (_, i) => person({ ...o, frame: i + 1 }))];
  /** Someone who walks back and forth, resting at each end. */
  const stroller = (o, { from, to, z, size = 1.1, secs = 34, pace = 5, offset = 0 }) => {
    const g = cast(walking(o), {}, size); const f = g.userData.f;
    updates.push(({ time, still }) => { const lap = (time / secs + offset) % 2; const along = Math.min(1, (lap % 1) / 0.86); const back = lap >= 1; g.position.set(back ? to - along * (to - from) : from + along * (to - from), 0, z); f.scale.x = back ? -1 : 1; f.userData.show(along < 1 && !still ? 1 + (Math.floor(time * pace) % WALK_FRAMES) : 0); });
    return g;
  };
  // movers: where moving things are now, so their sound can follow them
  build({ scene, kit, place, chimney, cast, stroller, onUpdate: (fn) => updates.push(fn) });
  const walker = cast(walking({ carry: 'satchel', ...hero }), {}); scene.userData.movers.people.pop(); // the visitor is not company

  const markArt = cutout(S.markerArt(), { emissive: '#ffb35c', emissiveIntensity: 0.9 });
  const markers = stops.map((s) => { const m = panel(markArt.clone(), { x: s.x, scale: 0.8 }); m.userData.stop = s; m.receiveShadow = false; scene.add(m); return m; });

  const N = 150; const dust = new Float32Array(N * 3); const seeds = Array.from({ length: N }, (_, i) => { const r = rng(i + 500); return [r() * 34, 0.3 + r() * 5.5, -7 + r() * 11, r() * 6.3]; });
  const moteGeo = new THREE.BufferGeometry(); moteGeo.setAttribute('position', new THREE.BufferAttribute(dust, 3)); const moteMat = new THREE.PointsMaterial({ size: 0.07, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const motes = new THREE.Points(moteGeo, moteMat); motes.frustumCulled = false; scene.add(motes);

  let time = 0; let walked = 0; let lastX = null; const look = { lift: new THREE.Color(), colour: 1 }; const day = {}; 
  function setDay(t) {
    const i = Math.max(1, DAY.findIndex((d) => d.at >= t)); const [p, q] = [DAY[i - 1], DAY[i]]; const f = (t - p.at) / (q.at - p.at);
    for (const k of Object.keys(p)) day[k] = typeof p[k] === 'number' ? p[k] + (q[k] - p[k]) * f : (day[k]?.copy ? day[k].copy(p[k]) : p[k].clone()).lerp(q[k], f);
    const u = sky.uniforms; for (const k of ['top', 'mid', 'low', 'glow']) u[k].value.copy(day[k]); u.sun.value.set(day.disc.x, day.disc.y);
    hemi.color.copy(day.sky); hemi.groundColor.copy(day.earth); hemi.intensity = day.fill; sun.color.copy(day.sun); sun.intensity = day.power;
    scene.fog.color.copy(day.fog); look.lift.copy(day.lift); look.colour = day.vivid;
    for (const m of kit.lamps) m.emissiveIntensity = day.lamp * m.userData.strength;
    for (const c of sky.clouds) c.material.color.copy(day.low).lerp(day.mid, Math.min(0.55, day.lamp * 0.6)).lerp(day.sky, 0.75).multiplyScalar(0.9);
    shafts.uniforms.colour.value.copy(day.glow); shafts.uniforms.power.value = day.shafts;
    const lean = Math.atan2(day.sunAt.x, day.sunAt.y) * 0.8; for (const s of shafts.group.children) s.rotation.z = -lean;
    moteMat.color.copy(day.glow).multiplyScalar(0.5 + day.lamp * 0.5);
  }

  /** view: { camX, half, still }. half = world units visible to each side of the camera. */
  function update(state, dtMs, view) {
    const { still, camX } = view; if (!still) time += safeDt(dtMs) / 1000;
    clock.value = time; shafts.uniforms.time.value = time;
    setDay((state.x - bounds.min) / (bounds.max - bounds.min));
    const anchor = Math.round(camX); sun.target.position.set(anchor, 0, -5); sun.position.copy(sun.target.position).addScaledVector(day.sunAt, 2.4);
    sky.group.position.x = camX; rain.update(time, camX, still ? 0 : day.rain);
    for (const m of mists) { const u = m.userData; m.position.x = ((((u.x + time * u.pace - camX) % 60) + 60) % 60) - 30 + camX; m.material.opacity = day.mist * u.thin; m.material.color.copy(day.fog).lerp(day.low, 0.3); }

    const moved = lastX === null ? 0 : Math.abs(state.x - lastX); lastX = state.x; walked = moved ? walked + moved : 0;
    walker.position.set(state.x, floor(state.x), 0); const wf = walker.userData.f; wf.scale.x = state.facing < 0 ? -1 : 1;
    wf.userData.show(moved && !still ? 1 + (Math.floor(walked * 4.2) % WALK_FRAMES) : 0);

    for (const fn of updates) fn({ time, day, still, camX, state });
    for (const m of smoke) { const s = m.userData; const t = (time * PUFF_SPEED + s.phase) % 1; const x = s.at ? s.at(time - t / PUFF_SPEED) : s.x; m.position.set(x + t * s.drift + Math.sin(t * 7 + s.phase * 6) * 0.16, s.y + t * s.rise, s.z); m.scale.setScalar(0.35 + t * s.grow); m.material.opacity = s.thick * Math.min(1, t * 7) * (1 - t); }
    sky.clouds.forEach((c, i) => { c.position.x = ((i * 31 + time * 0.55) % 217) - 108; });
    for (const m of markers) { m.position.y = 3.05 + Math.sin(time * 2.6) * 0.09; m.visible = Math.abs(m.userData.stop.x - state.x) > 1.6; }
    seeds.forEach(([x, y, z, a], i) => { const px = (((x + time * 0.22 - camX) % 34) + 34) % 34 - 17 + camX; dust[i * 3] = px; dust[i * 3 + 1] = y + Math.sin(time * 0.6 + a) * 0.35; dust[i * 3 + 2] = z; }); moteGeo.attributes.position.needsUpdate = true;
  }
  /** Frees graphics memory when leaving an era. */
  function dispose() {
    scene.traverse((o) => { o.geometry?.dispose(); for (const m of [].concat(o.material ?? [])) { m.map?.dispose(); m.emissiveMap?.dispose(); m.dispose(); } for (const t of o.userData?.maps ?? []) t.dispose?.(); if (o.isInstancedMesh || o.isLight) o.dispose?.(); });
  }
  return { scene, update, dispose, bounds, stops, start, look, day, movers: scene.userData.movers };
}
