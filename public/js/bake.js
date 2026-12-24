// Soft shade in corners and under furniture, and the glow of lamps in the evening.
// Both are painted into one small picture of the floor seen from above, which every material reads. That costs a phone almost nothing.
//   red: things standing on the floor     green: walls     blue: light from lamps
import * as THREE from './three.js';

const N = 320, blank = new THREE.DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true;
export const glow = { bakeMap: { value: blank }, bakeBox: { value: new THREE.Vector3(0, 0, 1) }, evening: { value: 0 } };

export function shaded(m) { // teaches a material to read the picture
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, glow);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <project_vertex>', '#include <project_vertex>\nvAt = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; uniform sampler2D bakeMap; uniform vec3 bakeBox; uniform float evening;')
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
      if (vAt.y > -.01 && vAt.y < 2.95) {
        vec3 wn = inverseTransformDirection(normal, viewMatrix); vec2 q = (vAt.xz - bakeBox.xy) / bakeBox.z;
        vec3 here = texture2D(bakeMap, q).rgb, front = texture2D(bakeMap, q + wn.xz * .22 / bakeBox.z).rgb; float level = abs(wn.y), up = smoothstep(.5, .9, wn.y);
        float foot = mix(front.r, here.r, up) * (1. - smoothstep(0., .5, vAt.y)) * (1. - up * smoothstep(.03, .08, vAt.y));
        float corner = mix(smoothstep(.42, .95, front.g), here.g * step(2.7, vAt.y) * .8, level), edge = (1. - level) * smoothstep(2.35, 2.9, vAt.y) * .22;
        float turned = 1. + .08 * wn.x - .05 * wn.z; // walls facing different ways never look quite the same
        float shadeHere = turned * clamp(1. - .62 * foot - .4 * corner - edge, .25, 1.);
        reflectedLight.indirectDiffuse *= shadeHere * (1. - .6 * evening); reflectedLight.indirectSpecular *= shadeHere; reflectedLight.directDiffuse *= mix(1., shadeHere, .5);
        reflectedLight.indirectDiffuse += evening * .8 * (1. - exp(-1.7 * mix(front.b, here.b, level))) * vec3(1., .76, .5) * diffuseColor.rgb * shadeHere;
      }`);
  };
  return m;
}

function blur(a, r) { // three quick passes look like a soft round blur
  const b = new Float32Array(a.length), w = 2 * r + 1;
  for (let pass = 0; pass < 3; pass++) for (const [step, line] of [[1, N], [N, 1]]) {
    for (let j = 0; j < N; j++) { let sum = 0; const o = j * line; for (let i = -r; i <= r; i++) sum += a[o + Math.max(0, Math.min(N - 1, i)) * step]; for (let i = 0; i < N; i++) { b[o + i * step] = sum / w; sum += a[o + Math.min(N - 1, i + r + 1) * step] - a[o + Math.max(0, i - r) * step]; } }
    a.set(b);
  } return a;
}
// boxes: [x, z, turn, w, d]   walls: the same   lamps: [x, z, reach, strength, room outline]
export function bake(outline, boxes, walls, lamps) {
  const xs = outline.map(p => p[0]), zs = outline.map(p => p[1]), x0 = Math.min(...xs) - 2.5, z0 = Math.min(...zs) - 2.5, size = Math.max(Math.max(...xs) - x0, Math.max(...zs) - z0) + 2.5, k = N / size;
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true });
  const read = draw => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.setTransform(k, 0, 0, k, -x0 * k, -z0 * k); g.fillStyle = '#fff'; draw(); const d = g.getImageData(0, 0, N, N).data, a = new Float32Array(N * N); for (let i = 0; i < a.length; i++) a[i] = d[i * 4]; return a; };
  const fill = list => () => { for (const [x, z, r, w, d] of list) { g.save(); g.translate(x, z); g.rotate(r); g.fillRect(-w / 2, -d / 2, w, d); g.restore(); } };
  const R = blur(read(fill([...boxes, ...walls])), 1), G = blur(read(fill(walls)), 3), B = blur(read(() => {
    g.globalCompositeOperation = 'lighter';
    for (const [x, z, reach, power, polys] of lamps) { g.save(); if (polys) { g.beginPath(); for (const p of polys) p.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.clip(); } const s = g.createRadialGradient(x, z, 0, x, z, reach); s.addColorStop(0, `rgba(255,255,255,${power})`); s.addColorStop(.35, `rgba(255,255,255,${power * .5})`); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(x - reach, z - reach, 2 * reach, 2 * reach); g.restore(); }
  }), 1);
  const out = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) { out[i * 4] = R[i]; out[i * 4 + 1] = Math.min(255, G[i] * 1.6); out[i * 4 + 2] = B[i]; out[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(out, N, N); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return { map: t, box: new THREE.Vector3(x0, z0, size) };
}
