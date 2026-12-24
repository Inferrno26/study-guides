// The furniture list, with small pictures. Used by "Add" and by "Swap".
import * as THREE from './three.js';
import { $, tell, esc } from './state.js';
import { CATALOGUE, similar } from './objects/index.js';
import { Kit, merge } from './shapes.js';
import { mat } from './materials.js';
import * as editor from './editor.js';

const HIDDEN = ['column', 'railing'], ORDER = ['Bedroom', 'Kids', 'Living', 'Tables', 'Storage', 'On the wall', 'Lights', 'Rugs', 'Plants', 'Bathroom', 'Terrace', 'Lobby and hall', 'Building'];
const items = Object.entries(CATALOGUE).filter(([k, c]) => !c.fixed && !HIDDEN.includes(k)).map(([type, c]) => ({ type, ...c })), groups = [...new Set([...ORDER, ...items.map(i => i.group)])].filter(g => items.some(i => i.group === g));
let group = 'Bedroom', words = '', from = null, where = 'one', F = null; // from = the object being swapped

export function add() { from = null; words = ''; draw(); }
export function swap(floor, id) { F = floor; from = id; words = ''; where = F.twinOf(id) ? 'twin' : 'one'; draw(); }
function draw() {
  const o = from && F.objects.get(from), twin = o && F.twinOf(from), many = o ? [...F.objects.values()].filter(q => q.type === o.type).length : 0;
  $('addH').textContent = o ? `Swap the ${CATALOGUE[o.type].label.toLowerCase()}` : 'Add an object';
  let h = '';
  if (o) { const c = [['one', 'Only this one'], ...(twin ? [['twin', `This and ${F.rooms.find(r => r.id === F.roomOf(o)).mirror}`]] : []), ...(many > 1 ? [['all', `All ${many} on this floor`]] : [])]; if (c.length > 1) h += `<div class="wrap">${c.map(([k, n]) => `<button class="chip" data-where="${k}" aria-pressed="${where === k}">${esc(n)}</button>`).join('')}</div>`; }
  else h += `<input id="find" type="search" placeholder="Search, such as lamp or bed" aria-label="Search furniture" value="${esc(words)}"><div class="row" id="grp" style="margin-top:8px">${groups.map(g => `<button class="chip" data-group="${esc(g)}" aria-pressed="${!words && g === group}">${esc(g)}</button>`).join('')}</div>`;
  $('addL').innerHTML = h + '<div class="grid pics" id="pics"></div>'; list();
}
function list() {
  const q = words.trim().toLowerCase(), show = from ? similar(F.objects.get(from).type).map(t => items.find(i => i.type === t)).filter(Boolean) : q ? items.filter(i => (i.label + ' ' + i.group).toLowerCase().includes(q)) : items.filter(i => i.group === group);
  $('pics').innerHTML = show.length ? show.map(i => `<button data-type="${i.type}"><img alt="" width="120" height="90"><span>${esc(i.label)}</span><small>${i.size ? `${Math.round(i.size[0] * 100)} × ${Math.round(i.size[1] * 100)} cm` : ''}</small></button>`).join('') : '<p>Nothing found. Try another word.</p>';
  requestAnimationFrame(() => pictures(show));
}
$('addL').addEventListener('input', e => { if (e.target.id !== 'find') return; words = e.target.value; for (const b of $('grp').children) b.setAttribute('aria-pressed', !words && b.dataset.group === group); list(); });
$('addL').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.group) { group = d.group; words = ''; const x = $('grp').scrollLeft; draw(); $('grp').scrollLeft = x; } else if (d.where) { where = d.where; draw(); }
  else if (d.type) { tell('closeSheets'); if (from) editor.swapObject(from, d.type, where); else editor.addObject(d.type); }
});

// ---------- small pictures, drawn once per opening in the colours you are using
function pictures(show) {
  const R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); R.setSize(240, 180, false); R.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 4 / 3, .05, 60), sun = new THREE.DirectionalLight('#fff4e4', 2.6); sun.position.set(-3, 5, 6); scene.add(sun, new THREE.HemisphereLight('#ffffff', '#c9b8a2', 2.4));
  const ctx = { Kit, merge, openings: () => [], wallThickness: () => .15, paint: () => [] };
  const shiny = ['mirror', 'chrome', 'metal'].map(m => [mat[m], mat[m].metalness]); for (const [m] of shiny) m.metalness = 0; // there is nothing to reflect here
  for (const i of show) {
    const img = document.querySelector(`#pics [data-type="${i.type}"] img`); if (!img) continue;
    const o = { id: 'x', type: i.type, x: 0, z: 0, r: 0, w: i.size?.[0], d: i.size?.[1], a: [-1, 0], b: [1, 0], t: .12, swing: 1, hinge: 1, sill: .9, top: 2.35, inside: 1, curtain: true }, kit = new Kit(), extra = i.build(kit, o, ctx) || {}, g = merge(kit.parts); if (extra.live) g.add(extra.live);
    if (i.back === 'x') g.rotation.y = -Math.PI / 2; scene.add(g); g.updateMatrixWorld(true);
    const ball = new THREE.Box3().setFromObject(g).getBoundingSphere(new THREE.Sphere()), dir = new THREE.Vector3(.75, .55, 1).normalize(); cam.position.copy(ball.center).addScaledVector(dir, ball.radius / Math.sin(12.5 * Math.PI / 180)); cam.lookAt(ball.center);
    R.render(scene, cam); img.src = R.domElement.toDataURL('image/webp', .85); scene.remove(g); g.traverse(c => c.geometry?.dispose());
  }
  for (const [m, v] of shiny) m.metalness = v; R.dispose(); R.forceContextLoss();
}
