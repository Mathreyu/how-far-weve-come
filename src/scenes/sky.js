import * as THREE from 'three';
import * as S from '../art/surfaces.js';
import { texture } from '../engine/materials.js';

export function createSky() {
  const uniforms = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, sun: { value: new THREE.Vector2() } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(200, 24, 24), new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 p; uniform vec3 top, mid, low, glow; uniform vec2 sun;
      void main(){ vec3 d = normalize(p); float h = d.y / .19;
        vec3 c = mix(low, mid, smoothstep(-.05, .45, h)); c = mix(c, top, smoothstep(.35, 1.15, h));
        vec2 q = vec2(d.x / max(.1, -d.z), d.y) - sun; float r = length(q);
        c += glow * (smoothstep(.034, .031, r) * 2.2 + exp(-r * 9.) * .75 + exp(-r * 3.) * .28);
        gl_FragColor = vec4(c, 1.); }`,
  }));
  dome.renderOrder = -2; dome.frustumCulled = false;
  const group = new THREE.Group(); group.add(dome);
  const clouds = Array.from({ length: 7 }, (_, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(30, 10.4), new THREE.MeshBasicMaterial({ map: texture(S.cloudArt(40 + i)), transparent: true, opacity: 0.8, depthWrite: false, fog: false }));
    m.position.set(0, 17 + ((i * 37) % 5) * 3, -150 + i); m.scale.setScalar(0.8 + (i % 3) * 0.3); m.renderOrder = -1; group.add(m); return m;
  });
  return { group, uniforms, clouds };
}

/** Thin, cold rain that follows the camera. */
export function createRain(count = 460) {
  const seeds = Array.from({ length: count }, (_, i) => [((i * 97.13) % 40), ((i * 31.7) % 13), -13 + ((i * 53.9) % 24)]);
  const at = new Float32Array(count * 6); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 3));
  const material = new THREE.LineBasicMaterial({ color: '#c3ced6', transparent: true, opacity: 0, depthWrite: false }); const mesh = new THREE.LineSegments(g, material); mesh.frustumCulled = false;
  return { mesh, update(time, camX, amount) {
    mesh.visible = amount > 0.02; if (!mesh.visible) return; material.opacity = amount * 0.42;
    seeds.forEach(([x, y, z], i) => { const fall = (y + 400 - ((time * 15) % 400)) % 13; const px = ((((x - camX) % 40) + 40) % 40) - 20 + camX; at.set([px, fall, z, px + 0.05, fall + 0.42, z], i * 6); }); g.attributes.position.needsUpdate = true;
  } };
}

/** Slanted beams of light. */
export function createShafts(xs) {
  const uniforms = { colour: { value: new THREE.Color() }, power: { value: 0 }, time: { value: 0 } };
  const material = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 u; varying float s; void main(){ u = uv; s = modelMatrix[3][0]; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 u; varying float s; uniform vec3 colour; uniform float power, time;
      void main(){ float across = smoothstep(0., .35, u.x) * smoothstep(1., .65, u.x); across *= .6 + .4 * sin(u.x * 17. + s + time * .3);
        gl_FragColor = vec4(colour * across * smoothstep(0., .3, u.y) * smoothstep(1., .55, u.y) * power, 1.); }`,
  });
  const group = new THREE.Group();
  for (const [i, x] of xs.entries()) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7 + (i % 3) * 0.8, 15), material); m.position.set(x, 4.6, -1.7 - (i % 3) * 1.7); m.userData.x = x; group.add(m); }
  return { group, uniforms };
}
