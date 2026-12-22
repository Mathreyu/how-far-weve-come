import * as THREE from 'three';
import { DENSITY } from '../art/surfaces.js';

/** Shared clock for everything that sways or flows. */
export const clock = { value: 0 };

export function texture(px, repeat = false) {
  const row = px.w * 4; const flipped = new Uint8Array(px.data.length);
  for (let y = 0; y < px.h; y++) flipped.set(px.data.subarray(y * row, (y + 1) * row), (px.h - 1 - y) * row);
  const t = new THREE.DataTexture(flipped, px.w, px.h, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.needsUpdate = true; t.userData = { w: px.w, h: px.h };
  return t;
}
export const surface = (px, o = {}) => new THREE.MeshLambertMaterial({ map: texture(px, true), ...o });
export const cutout = (px, o = {}) => new THREE.MeshLambertMaterial({ map: texture(px), alphaTest: 0.45, side: THREE.DoubleSide, ...o });

/** Bends the top of a plant in the wind, in the picture and in its shadow. */
export function sway(material, amount, base = 0) {
  material.onBeforeCompile = (s) => {
    s.uniforms.uTime = clock;
    s.vertexShader = `uniform float uTime;\n${s.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float seed = instanceMatrix[3][0] * 1.7 + instanceMatrix[3][2];
      #else
        float seed = 0.;
      #endif
      float bend = max(0., position.y - ${base.toFixed(2)}) * ${amount.toFixed(3)};
      transformed.x += (sin(uTime * 1.3 + seed) + sin(uTime * 2.9 + seed * 2.3 + position.x) * .4) * bend;`);
  };
  return material;
}

/** A box whose texture keeps the same pixel size on every face. */
export function box(w, h, d, material, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, density = DENSITY } = {}) {
  const g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv; const { w: tw, h: th } = material.map?.userData ?? { w: 1, h: 1 };
  for (let i = 0; i < 24; i++) { const f = i >> 2; const u = f < 2 ? d : w; const v = f === 2 || f === 3 ? d : h; uv.setXY(i, (uv.getX(i) * u * density) / tw, (uv.getY(i) * v * density) / th); }
  const m = new THREE.Mesh(g, material); m.position.set(x, y + h / 2, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true;
  return m;
}
/** A flat picture at its natural pixel size, standing on y. */
export function panel(material, { x = 0, y = 0, z = 0, ry = 0, rx = 0, scale = 1, w, h, cast = false } = {}) {
  const { w: tw, h: th } = material.map?.userData ?? { w: 1, h: 1 }; const W = w ?? (tw / DENSITY) * scale; const H = h ?? (th / DENSITY) * scale;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), material); m.position.set(x, y + H / 2, z); m.rotation.set(rx, ry, 0); m.castShadow = cast; m.receiveShadow = true;
  return m;
}
/** Characters: always upright, lit partly from above so they sit in the scene. */
export function figure(frames, { x = 0, y = 0, z = 0, flip = false, sink = 2 } = {}) {
  const list = [].concat(frames); const maps = list.map((p) => texture(p)); const { w, h } = maps[0].userData;
  const g = new THREE.PlaneGeometry(w / DENSITY, h / DENSITY); g.translate(0, h / DENSITY / 2 - sink / DENSITY, 0);
  for (let i = 0; i < 4; i++) g.attributes.normal.setXYZ(i, 0, 0.55, 0.835);
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: maps[0], alphaTest: 0.5, side: THREE.DoubleSide }));
  m.position.set(x, y, z); m.scale.x = flip ? -1 : 1; m.castShadow = true;
  m.userData = { maps, live: true, show(i) { m.material.map = maps[i]; } };
  return m;
}
