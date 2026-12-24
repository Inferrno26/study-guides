// Materials, by name. Objects ask for a material by name ('wood', 'bed', 'tile'), and the chosen style sets its colour.
import * as THREE from './three.js';
import { shaded } from './bake.js';

function texture(draw, repeat) {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
const grey = v => `rgb(${v},${v},${v})`;
const plank = (g, x, y, w, h, i) => { // one oak board: its own tone, long soft grain and now and then a knot
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); const v = 222 + (i * 47 % 34); g.fillStyle = `rgb(${v},${v - 3},${v - 8})`; g.fillRect(x, y, w, h);
  for (let n = 0; n < 26; n++) { const q = y + Math.random() * h, d = (Math.random() - .5) * 7; g.strokeStyle = `rgba(95,60,28,${.03 + Math.random() * .09})`; g.lineWidth = .5 + Math.random() * 1.3; g.beginPath(); g.moveTo(x, q); g.bezierCurveTo(x + w * .3, q + d, x + w * .6, q - d, x + w, q + d * .4); g.stroke(); }
  if (i % 3 === 0) { const kx = x + w * (.25 + (i * 31 % 50) / 100), ky = y + h * .5; for (let r = 7; r > 1; r -= 2) { g.strokeStyle = 'rgba(80,45,20,.13)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(kx, ky, r * 2.4, r, 0, 0, 7); g.stroke(); } }
  g.restore(); g.fillStyle = 'rgba(50,28,10,.3)'; g.fillRect(x, y, 1.5, h); g.fillRect(x, y, w, 1.5);
};
const planks = texture(g => { let i = 0; for (let r = 0; r < 8; r++) { const cut = 90 + (r * 149) % 330; plank(g, 0, r * 64, cut, 64, i++); plank(g, cut, r * 64, 512 - cut, 64, i++); } }, .6);
const grain = texture(g => {
  g.fillStyle = '#fffdfa'; g.fillRect(0, 0, 512, 512); // the grain runs up and down, and joins up at the edges
  for (let i = 0; i < 230; i++) { const x = Math.random() * 512, b = 3 + Math.random() * 9, p = Math.random() * 7; g.strokeStyle = `rgba(90,55,25,${.03 + Math.random() * .1})`; g.lineWidth = .6 + Math.random() * 2; for (const o of [-512, 0, 512]) { g.beginPath(); for (let y = 0; y <= 512; y += 32) g.lineTo(x + o + Math.sin(y / 512 * Math.PI * 2 + p) * b, y); g.stroke(); } }
}, .9);
const plaster = texture(g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 260; i++) { const x = Math.random() * 512, y = Math.random() * 512, r = 20 + Math.random() * 60, dark = Math.random() < .6; for (const a of [-512, 0, 512]) for (const b of [-512, 0, 512]) { if (x + a + r < 0 || x + a - r > 512 || y + b + r < 0 || y + b - r > 512) continue; const c = g.createRadialGradient(x + a, y + b, 0, x + a, y + b, r); c.addColorStop(0, dark ? 'rgba(120,105,85,.014)' : 'rgba(255,255,255,.1)'); c.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = c; g.fillRect(x + a - r, y + b - r, 2 * r, 2 * r); } } }, .5);
const tiles = texture(g => {
  g.fillStyle = '#b9b3a8'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = grey(238 + ((i * 5 + j * 11) % 15)); g.fillRect(i * 128 + 2, j * 128 + 2, 124, 124); }
}, .85);
const weave = texture(g => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512); g.fillStyle = 'rgba(0,0,0,.045)';
  for (let i = 0; i < 512; i += 4) { g.fillRect(i, 0, 1.5, 512); g.fillRect(0, i, 512, 1.5); }
}, 2);

const std = (o = {}) => shaded(new THREE.MeshStandardMaterial({ color: '#fff', roughness: .85, metalness: 0, ...o }));
export const mat = {
  wall: std({ map: plaster, roughness: .95 }), trim: std({ color: '#fbf8f3', roughness: .55 }), accent: std({ roughness: .9 }),
  outside: std({ map: plaster, roughness: .95 }), door: std({ map: grain, roughness: .55 }),
  floor: std({ map: planks, roughness: .6 }), stone: std({ map: tiles }), tile: std({ map: tiles, roughness: .3 }),
  wood: std({ map: grain, roughness: .55 }), bed: std({ map: weave }), throw: std({ map: weave }), sofa: std({ map: weave }),
  rug: std({ map: weave, roughness: 1 }), curtain: std({ map: weave, side: THREE.DoubleSide }),
  metal: std({ roughness: .35, metalness: .6 }), chrome: std({ color: '#d9dcde', roughness: .15, metalness: .9 }),
  porcelain: std({ color: '#fbfbf9', roughness: .18 }), mirror: new THREE.MeshBasicMaterial({ color: '#e6ecec' }) /* reflects a picture of the room, see mirrors in main.js */,
  glass: new THREE.MeshPhysicalMaterial({ color: '#cfe8f2', transparent: true, opacity: .22, roughness: .05, depthWrite: false, side: THREE.DoubleSide }),
  shade: std({ color: '#fff3dc', emissive: '#ffcf8a', emissiveIntensity: .75 }), black: std({ color: '#151515', roughness: .25 }),
  leaf: std({ color: '#6f8a4c', side: THREE.DoubleSide }), pot: std({ color: '#b5552f' }), check: std({ color: '#f57c00' }),
  slab: std({ color: '#e9e2d6' }), ceiling: std({ color: '#fdfbf7', roughness: 1, side: THREE.DoubleSide, emissive: '#fff8ec', emissiveIntensity: .16 })
};


// 'wood' gives the hotel's wood. 'wood|#7a5535' gives the same material in one fixed colour.
const mixed = new Map();
export function material(name) {
  const [base, hex] = name.split('|'); if (!hex) return mat[base];
  if (!mixed.has(name)) { const m = shaded(mat[base].clone()); m.color.set(hex); mixed.set(name, m); }
  return mixed.get(name);
}
export const applyColours = colours => { for (const [part, hex] of Object.entries(colours)) mat[part].color.set(hex); };
