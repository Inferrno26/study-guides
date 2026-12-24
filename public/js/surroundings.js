// What you see outside: sky, the mountains across the bay, the sea and the beach. A picture of the setting, not a survey of the real plot.
import * as THREE from './three.js';

const W = 2048, H = 512, LOW = 8, HIGH = 80; // the sky picture runs from 8 degrees below the horizon to 80 above
const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
const picture = new THREE.CanvasTexture(canvas); picture.colorSpace = THREE.SRGBColorSpace; picture.wrapS = THREE.RepeatWrapping;
const top = (90 - HIGH) * Math.PI / 180, dome = new THREE.Mesh(new THREE.SphereGeometry(300, 64, 24, 0, Math.PI * 2, top, (HIGH + LOW) * Math.PI / 180), new THREE.MeshBasicMaterial({ map: picture, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }));
dome.renderOrder = 6; dome.frustumCulled = false;
const LOOKS = {
  day: { sky: ['#5fa3d3', '#9cc8e3', '#dcebf0', '#e9efec'], far: '#a9c0cd', near: '#8fa9ae', cloud: 'rgba(255,255,255,', haze: '#dde9ec' },
  evening: { sky: ['#1b2947', '#40466f', '#b0717a', '#f0a873'], far: '#5b5673', near: '#42405a', cloud: 'rgba(255,190,160,', haze: '#8f7480' }
};
const wave = (a, list) => list.reduce((s, [n, h, p]) => s + Math.sin(a * n + p) * h, 0); // n is whole, so the picture joins up
export function setSky(name) {
  const l = LOOKS[name], g = canvas.getContext('2d'), y = deg => (HIGH - deg) / (HIGH + LOW) * H, s = g.createLinearGradient(0, 0, 0, y(0)); l.sky.forEach((c, i) => s.addColorStop([0, .5, .85, 1][i], c)); g.fillStyle = s; g.fillRect(0, 0, W, H);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 13; i++) { const cx = rnd() * W, cy = y(9 + rnd() * 24), n = 10 + rnd() * 14; for (let j = 0; j < n; j++) { const x = cx + (rnd() - .5) * 230, r = 9 + rnd() * 20; for (const o of [-W, 0, W]) { const c = g.createRadialGradient(x + o, cy, 0, x + o, cy, r * 2.4); c.addColorStop(0, l.cloud + '.13)'); c.addColorStop(1, l.cloud + '0)'); g.fillStyle = c; g.save(); g.translate(0, cy * .72); g.scale(1, .28); g.fillRect(x + o - 60, cy - 60, 120, 120); g.restore(); } } }
  const ridge = (colour, height) => { g.fillStyle = colour; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 4) g.lineTo(x, y(Math.max(.2, height(x / W * Math.PI * 2)))); g.lineTo(W, H); g.fill(); };
  // the sea lies at angle 0: a long low peninsula across the bay in front, and higher hills behind the hotel
  ridge(l.far, a => 2.6 - 1.4 * Math.cos(a * 2) * .4 + 2.6 * (1 - Math.cos(a)) + wave(a, [[5, .5, 1], [9, .35, 2], [17, .18, .5], [31, .1, 3]])); ridge(l.near, a => -3 + 5.2 * (1 - Math.cos(a)) + wave(a, [[3, .6, 2], [7, .5, .3], [13, .3, 4], [27, .16, 1]]));
  const h = g.createLinearGradient(0, y(3.4), 0, y(0)); h.addColorStop(0, 'rgba(255,255,255,0)'); h.addColorStop(1, l.haze); g.globalAlpha = .75; g.fillStyle = h; g.fillRect(0, y(3.4), W, y(0) - y(3.4)); g.globalAlpha = 1; g.fillStyle = l.haze; g.fillRect(0, y(0), W, H);
  picture.needsUpdate = true; return l.haze;
}
function drawn(size, repeat, draw) { const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t; }
const dots = (n, dark, light, long = 1) => (g, s) => { g.fillStyle = '#fff'; g.fillRect(0, 0, s, s); for (let i = 0; i < n; i++) { g.fillStyle = Math.random() < .5 ? dark : light; const w = 1 + Math.random() * 3 * long, h = 1 + Math.random() * 2, x = Math.random() * s, y = Math.random() * s; g.fillRect(x, y, w, h); if (x + w > s) g.fillRect(x - s, y, w, h); } };
const flat = (color, map, o = {}) => new THREE.MeshStandardMaterial({ color, map, roughness: 1, ...o });
const SHORE = -30, shore = z => SHORE + Math.sin(z * .045) * 3 + Math.sin(z * .13 + 1) * .9;
const strip = (from, to, z = 220, step = 4) => { const p = []; for (let v = -z; v <= z; v += step) p.push(new THREE.Vector2(from(v), -v)); for (let v = z; v >= -z; v -= step) p.push(new THREE.Vector2(to(v), -v)); return new THREE.ShapeGeometry(new THREE.Shape(p)); };

const world = new THREE.Group(), lay = (geo, m, y) => { const o = new THREE.Mesh(geo, m); o.rotation.x = -Math.PI / 2; o.position.y = y; o.receiveShadow = m.userData.sun !== false; o.renderOrder = m.transparent ? 0 : 5; world.add(o); return o; };
export function setup(scene) {
  const sea = flat('#2f7f9f', drawn(512, 1 / 9, (g, s) => { g.fillStyle = '#e9f2f4'; g.fillRect(0, 0, s, s); for (let i = 0; i < 900; i++) { g.strokeStyle = Math.random() < .5 ? 'rgba(255,255,255,.5)' : 'rgba(20,70,90,.16)'; g.lineWidth = 1 + Math.random() * 1.5; const x = Math.random() * s, y = Math.random() * s, l = 14 + Math.random() * 46; for (const a of [0, -s]) { g.beginPath(); g.moveTo(x + a * 0, y + a); g.quadraticCurveTo(x + (Math.random() - .5) * 8, y + a + l / 2, x, y + a + l); g.stroke(); } } }), { roughness: .32, metalness: .05 });
  const clear = (color, opacity) => new THREE.MeshStandardMaterial({ color, transparent: true, opacity, roughness: .4, depthWrite: false });
  lay(new THREE.PlaneGeometry(400, 800), sea, -.35).position.x = -190; lay(strip(z => shore(z) - 13, z => shore(z) + 3), clear('#63b7b8', .45), -.3); lay(strip(z => shore(z) - 6, z => shore(z) + 3), clear('#9fd6cc', .5), -.27); lay(strip(z => shore(z) - .5, z => shore(z) + .35, 220, 2), clear('#ffffff', .75), .03);
  lay(strip(shore, () => 400), flat('#d8c39c', drawn(512, .22, dots(5000, 'rgba(120,90,50,.16)', 'rgba(255,255,255,.35)'))), 0); lay(strip(z => shore(z) - .4, z => shore(z) + 1.6), clear('#a58c66', .5), .015);
  const grass = drawn(512, .3, dots(9000, 'rgba(50,70,20,.22)', 'rgba(255,250,200,.25)')); lay(strip(z => 17 + Math.sin(z * .06) * 2 + Math.sin(z * .3) * .7, () => 400, 220, 2), flat('#8f9268', grass), .03);
  scene.add(world, dome);
}
export const place = low => world.position.y = low; // the ground is lower when you are on a higher floor
export const follow = eye => { dome.position.copy(eye); dome.visible = true; }; export const hideSky = () => dome.visible = false;
