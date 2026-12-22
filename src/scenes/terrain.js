import * as THREE from 'three';
import * as S from '../art/surfaces.js';
import { surface } from '../engine/materials.js';

export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Hills behind an era. They sink away under the detailed ground, whose area is { x, z, w, h }. */
export function hillAt(area, x, z) {
  if (x > area.x + 3 && x < area.x + area.w - 3 && z > area.z + 3) return -3;
  const back = smooth(-15, -75, z);
  return -0.06 + back * (3.5 + S.noise(x / 24 + 5, z / 20 + 9) * 11) + smooth(-15, -30, z) * S.noise(x / 9, z / 9) * 1.4;
}

/** The painted ground plus the hills. height(x, z) shapes the near ground. */
export function addTerrain(scene, area, art, { height = () => 0, ramp, middle = 24 } = {}) {
  const near = new THREE.PlaneGeometry(area.w, area.h, area.w * 3, 50); near.rotateX(-Math.PI / 2); near.translate(area.x + area.w / 2, 0, area.z + area.h / 2);
  const p = near.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
  near.computeVertexNormals();
  const ground = new THREE.Mesh(near, surface(art)); ground.receiveShadow = true;
  const far = new THREE.PlaneGeometry(240, 130, 120, 65); far.rotateX(-Math.PI / 2); far.translate(middle, 0, -50); const f = far.attributes.position; const uv = far.attributes.uv;
  for (let i = 0; i < f.count; i++) { f.setY(i, hillAt(area, f.getX(i), f.getZ(i))); uv.setXY(i, f.getX(i) / 10.67, -f.getZ(i) / 10.67); }
  far.computeVertexNormals();
  const hills = new THREE.Mesh(far, surface(S.grassTile(ramp))); hills.receiveShadow = true;
  scene.add(ground, hills);
}
