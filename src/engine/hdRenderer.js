import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

const FOV = 30;
const PITCH_HEIGHT = 5.9; // camera height above the lane
const LOOK_HEIGHT = 3.15;

/** How far the camera stands back. Tall screens stand back further so more of the lane fits. */
export const cameraDistance = (aspect) => (aspect < 0.8 ? 25 : 20.5);
/** World units visible to each side of the camera at the walker's depth. */
export const halfWidth = (aspect) => Math.tan((FOV * Math.PI) / 360) * cameraDistance(aspect) * aspect;

export function createCamera() {
  return new THREE.PerspectiveCamera(FOV, 1, 1, 220);
}
/** study (0 to 1): on tall phones, steps back and shows the place beside the walker below the card. */
export function aimCamera(camera, x, aspect, study = 0) {
  if (camera.aspect !== aspect) { camera.aspect = aspect; camera.updateProjectionMatrix(); }
  x += 2.5 * study; camera.position.set(x, PITCH_HEIGHT + study, cameraDistance(aspect) + 9 * study);
  camera.lookAt(x, LOOK_HEIGHT - (aspect < 0.75 ? 0.95 : 0) + 3.1 * study, 0); // tall phones: lift the street above the display
}

const vertexShader = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

// Miniature-style blur: sharp at the walker's depth, soft in front and far behind.
const blurFrag = `
  varying vec2 vUv; uniform sampler2D map, depthMap; uniform vec2 dir; uniform float near, far, focus, radius, depth;
  float dist(vec2 uv){ float d = texture2D(depthMap, uv).x; return near * far / (far - d * (far - near)); }
  float coc(vec2 uv){ float z = dist(uv); return clamp(max((z - focus - 7. * depth) / (34. * depth), (focus - 4. * depth - z) / (6. * depth)), 0., 1.); }
  void main(){
    float c = coc(vUv); vec3 sum = texture2D(map, vUv).rgb; float total = 1.;
    if (c > .02) for (int i = -6; i <= 6; i++) {
      if (i == 0) continue;
      vec2 uv = vUv + dir * float(i) / 6. * radius * c;
      float w = exp(-float(i * i) / 16.) * smoothstep(0., .12, coc(uv));
      sum += texture2D(map, uv).rgb * w; total += w;
    }
    gl_FragColor = vec4(sum / total, 1.);
  }`;

const finalFrag = `
  varying vec2 vUv; uniform sampler2D map; uniform vec3 lift; uniform float colour;
  vec3 film(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
  void main(){
    vec3 c = film(texture2D(map, vUv).rgb * .82);
    c = mix(12.92 * c, 1.055 * pow(max(c, vec3(.0001)), vec3(1. / 2.4)) - .055, step(.0031308, c));
    float l = dot(c, vec3(.3, .59, .11));
    c = mix(vec3(l), c, colour) + lift * (1. - l) * .055;
    vec2 v = vUv - .5; c *= 1. - dot(v, v) * .52;
    gl_FragColor = vec4(c, 1.);
  }`;

const pass = (fragmentShader, uniforms) => new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false }));

/** Returns null when the device has no WebGL, so the caller can show the text version. */
export function createRenderer(canvas) {
  let gl;
  try {
    const context = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!context) return null;
    // the picture is drawn into half-float buffers; without them the screen would stay black
    if (!context.getExtension('EXT_color_buffer_float') && !context.getExtension('EXT_color_buffer_half_float')) return null;
    gl = new THREE.WebGLRenderer({ canvas, context });
  } catch {
    return null;
  }
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = THREE.PCFShadowMap;
  gl.outputColorSpace = THREE.LinearSRGBColorSpace; // the final pass converts

  const half = { type: THREE.HalfFloatType };
  const world = new THREE.WebGLRenderTarget(1, 1, { ...half, samples: 4, depthTexture: new THREE.DepthTexture(1, 1) });
  const a = new THREE.WebGLRenderTarget(1, 1, { ...half, depthBuffer: false });
  const b = new THREE.WebGLRenderTarget(1, 1, { ...half, depthBuffer: false });
  const blur = pass(blurFrag, {
    map: { value: null }, depthMap: { value: world.depthTexture }, dir: { value: new THREE.Vector2() },
    near: { value: 1 }, far: { value: 220 }, focus: { value: 20 }, radius: { value: 1 }, depth: { value: 1 },
  });
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.42, 0.7, 0.92);
  const finish = pass(finalFrag, { map: { value: b.texture }, lift: { value: new THREE.Color() }, colour: { value: 1.14 } });

  let css = { w: 1, h: 1 }; let quality = 1; let slow = 0;
  function apply() {
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5) * quality;
    const w = Math.max(1, Math.round(css.w * ratio)); const h = Math.max(1, Math.round(css.h * ratio));
    gl.setSize(w, h, false);
    for (const t of [world, a, b]) t.setSize(w, h);
    bloom.setSize(w >> 1, h >> 1);
  }

  return {
    get aspect() { return css.w / css.h; },
    get quality() { return quality; },
    resize(w, h) { css = { w: Math.max(1, w), h: Math.max(1, h) }; apply(); },
    /** Drops resolution on devices that cannot keep up. */
    watch(dtMs) {
      slow = dtMs > 42 && dtMs < 400 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 45 && quality > 0.5) { quality -= 0.25; slow = 0; apply(); }
    },
    /** look: { lift: colour of the shadows, colour: how vivid the picture is, depth: how deep the sharp part is (1 = the lane) } */
    render(scene, camera, look) {
      gl.setRenderTarget(world); gl.render(scene, camera);
      const u = blur.material.uniforms;
      u.focus.value = Math.hypot(camera.position.z, camera.position.y - 1);
      u.radius.value = world.height * 0.0105;
      u.depth.value = look.depth ?? 1; u.map.value = world.texture; u.dir.value.set(1 / world.width, 0);
      gl.setRenderTarget(a); blur.render(gl);
      u.map.value = a.texture; u.dir.value.set(0, 1 / world.height);
      gl.setRenderTarget(b); blur.render(gl);
      bloom.render(gl, null, b, 0, false);
      finish.material.uniforms.lift.value.copy(look.lift); finish.material.uniforms.colour.value = look.colour;
      gl.setRenderTarget(null); finish.render(gl);
    },
    get info() { return gl.info; },
  };
}
