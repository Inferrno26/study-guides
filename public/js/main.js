// Start here: loads the floors, sets up light and cameras, and draws every frame.
//   data/floor-N.json   every object on floor N, one per line (metres and degrees)
//   js/objects/         how each kind of object looks
//   js/styles.js        starting styles and swatches     js/looks.js   which colour each part has     js/colours.js  the Colours panel
//   js/look.js          tap to walk        js/shop.js   the furniture list
//   js/editor.js        Edit mode                        js/store.js   saving
import * as THREE from './three.js';
import { S, $, on, tell, orbit, plan, awake, wake } from './state.js';
import { applyColours, mat } from './materials.js';
import { looks, templates, hotelColours, coloursOf, hotel, decorOf, roomDecor } from './looks.js';
import { Floor } from './floor.js';
import * as ui from './ui.js';
import * as editor from './editor.js';
import * as controls from './controls.js';
import * as look from './look.js';
import * as store from './store.js';
import * as around from './surroundings.js';
import { glow } from './bake.js';
import * as colours from './colours.js';

const FLOORS = [2, 3]; // add 1 here once data/floor-1.json exists
const data = {}, floors = {}; let floor = null;
try { await Promise.all(FLOORS.map(async n => { const r = await fetch(`data/floor-${n}.json`); if (!r.ok) throw Error(r.status); data[n] = await r.json(); })); } catch (e) { $('lp').textContent = 'Could not load the floor plans. Try reloading.'; throw e; }
try { const h = window.claude?.hot?.data; if (h?.mode) for (const k in S) if (k in h) S[k] = h[k]; } catch { } if (!data[S.floor]) S.floor = 2;

// ---------- light and cameras
const view = $('view'), R = new THREE.WebGLRenderer({ antialias: true });
R.setPixelRatio(Math.min(devicePixelRatio, 1.75)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; view.append(R.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#dde9ec'); scene.fog = new THREE.Fog('#dde9ec', 90, 290); around.setup(scene);
const eye = new THREE.PerspectiveCamera(70, 1, .05, 400), flat = new THREE.OrthographicCamera(-10, 10, 10, -10, .1, 200);
const sky = new THREE.HemisphereLight('#f6f8ff', '#cdb79a', 1.5), sun = new THREE.DirectionalLight('#fff0d9', 3);
sun.position.set(-16, 17, 9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 70 }); sun.shadow.bias = -.0005; sun.shadow.normalBias = .025; scene.add(sky, sun);
{ // soft reflections for metal, mirrors and ceramic
  const room = new THREE.Scene(), b = (c, x, y, z, w, h, d, side) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: c, side: side ?? THREE.FrontSide })); m.position.set(x, y, z); room.add(m); };
  b('#5a544c', 0, 0, 0, 10, 6, 10, THREE.BackSide); b('#fff', -4.8, .5, 0, .1, 3, 6); b('#ffe9c8', 0, 2.9, 0, 4, .1, 4); b('#6f5a44', 0, -2.9, 0, 9, .1, 9); b('#c9dbe6', 2, .5, -4.8, 4, 2.4, .1);
  const p = new THREE.PMREMGenerator(R); scene.environment = p.fromScene(room, .04).texture; p.dispose();
}

// ---------- day and evening
function setLight() {
  const e = S.evening, walk = S.mode === 'walk', haze = around.setSky(e ? 'evening' : 'day'); scene.background.set(haze); scene.fog.color.set(haze); glow.evening.value = e ? 1 : 0;
  sun.intensity = e ? 0 : 3.2; sun.position.set(...(walk ? [-22, 13.5, 8] : [-16, 17, 9])); // lower in the afternoon, so it shines in through the sea windows
  sky.color.set(e ? '#8d95c4' : '#f6f8ff'); sky.groundColor.set(e ? '#6b5247' : '#d6c3a8'); sky.intensity = e ? .75 : walk ? 1.9 : 1.5; mat.shade.emissiveIntensity = e ? 2.2 : .75; R.shadowMap.needsUpdate = true;
}
on('evening', () => { S.evening = !S.evening; tell('ui'); }); let lit = '';

// ---------- floors
function setFloor(n) {
  if (floor) scene.remove(floor.root); S.floor = n; const first = !floors[n]; floor = floors[n] ||= new Floor(data[n]);
  if (first) { dress(floor); applyEdits([...store.edits.values()]); } scene.add(floor.root); around.place(-3.15 * (n - 1)); editor.useFloor(floor); ui.useFloor(floor); colours.useFloor(floor); look.useFloor(floor);
  if (!floor.free(S.x, S.z)) Object.assign(S, { x: 5.9, z: 0, yaw: Math.PI / 2, pitch: -.05 });
}
const dress = (f, whole) => f.dress(room => roomDecor(f.n, room, whole), id => store.edits.has(`f${f.n}--${id}`));
on('look', () => { let n = 0; for (const f of Object.values(floors)) n += dress(f); if (n) editor.refreshPanel(); });
let other = null, otherKey = ''; // Compare: a second copy of the floor, only when the other template has different decor
function rival() {
  const want = decorOf({ from: S.cmpRef }), key = !S.cmp || want === decorOf(hotel()) ? '' : [S.floor, want, floor.version, looks.size].join(); if (key === otherKey) return other; otherKey = key;
  if (other) { scene.remove(other.root); other.root.traverse(c => c.geometry?.dispose()); other.soft?.map.dispose(); other = null; } if (!key) return null;
  other = new Floor(data[S.floor]); dress(other, want); for (const e of store.edits.values()) if (e.floor === S.floor) other.set(e.id, e.object ? structuredClone(e.object) : null); other.refresh(); other.root.visible = false; scene.add(other.root); return other;
}
function applyEdits(list) { // saved edits go on top of the data files
  let touched = false; for (const e of list) { const f = floors[e.floor]; if (!f) continue; const base = f.base.get(e.id); f.set(e.id, e.reset ? (base ? structuredClone(base) : null) : e.object ? structuredClone(e.object) : null); f.stale = true; touched ||= f === floor; }
  for (const f of Object.values(floors)) if (f.stale) { f.stale = false; f.refresh(); } if (touched) editor.refreshPanel();
}
on('floor', setFloor);
let riding = false; on('lift', n => { // a short ride: the picture goes dark, and you step out on the other floor
  if (riding) return; if (n === S.floor) return tell('note', `You are on floor ${n}`); if (!data[n]) return tell('note', 'The ground floor is not drawn yet');
  riding = true; controls.goTo([]); const f = $('fade'); f.classList.add('on');
  setTimeout(() => { const s = [...floor.objects.values()].find(o => o.type === 'stairs').lift; setFloor(n); Object.assign(S, { x: s[2] + 1, z: (s[1] + s[3]) / 2, yaw: -Math.PI / 2, pitch: -.05 }); tell('ui'); wake(1500); setTimeout(() => { f.classList.remove('on'); riding = false; tell('note', `Floor ${n}`); }, 350); }, 380);
});
on('look', key => { if (key !== 'hotel') for (const f of Object.values(floors)) f.recolour(key); });
function loaded(collection, list) { wake(1000); // what was saved earlier, or on another device
  if (collection === 'edits') return applyEdits(list.map(c => c.value || { ...c.was, reset: true }));
  const map = collection === 'looks' ? looks : templates; for (const c of list) { if (c.value) map.set(c.id, c.value); else map.delete(c.id); if (collection === 'looks') tell('look', c.id); } if (collection === 'templates') tell('look', 'hotel'); tell('changed');
}

// ---------- drawing
function camera(aspect) {
  if (S.mode === 'plan') { around.hideSky(); const h = Math.max(12, 12.5 / aspect) / plan.zoom, z = orbit.tz + 2.2 / plan.zoom; Object.assign(flat, { left: -h * aspect, right: h * aspect, top: h, bottom: -h }); flat.position.set(orbit.tx, 40, z); flat.up.set(0, 0, -1); flat.lookAt(orbit.tx, 0, z); flat.updateProjectionMatrix(); flat.updateMatrixWorld(); return flat; }
  eye.aspect = aspect;
  if (S.mode === 'walk') { eye.fov = aspect < 1 ? 80 : 66; eye.position.set(S.x, 1.6, S.z); eye.rotation.set(S.pitch, S.yaw, 0, 'YXZ'); }
  else { eye.fov = aspect < 1 ? 60 : 45; eye.position.set(orbit.tx + orbit.r * Math.sin(orbit.ph) * Math.sin(orbit.th), orbit.r * Math.cos(orbit.ph), orbit.tz + orbit.r * Math.sin(orbit.ph) * Math.cos(orbit.th)); eye.lookAt(orbit.tx, 0, orbit.tz); }
  eye.near = S.mode === 'walk' ? .05 : 1;
  eye.updateProjectionMatrix(); eye.updateMatrixWorld(); around.follow(eye.position); return eye;
}
controls.useCamera(() => camera(view.clientWidth / view.clientHeight));
const size = () => R.setSize(view.clientWidth, view.clientHeight, false); addEventListener('resize', size);
for (const e of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'keydown', 'keyup', 'click', 'input', 'resize', 'focus']) addEventListener(e, () => wake(), { capture: true, passive: true });
document.addEventListener('visibilitychange', () => wake()); R.domElement.addEventListener('webglcontextrestored', () => { R.shadowMap.needsUpdate = true; wake(1000); });
R.shadowMap.autoUpdate = false; // the sun stands still, so shadows are only worked out again when something moves
let last = performance.now(), drawn = 0, seen = '', shade = '', slow = 0, sharp = R.getPixelRatio();
// Mirrors: once you stand still, the room around you is photographed in all directions, and mirrors show that.
const photo = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType }), booth = new THREE.CubeCamera(.1, 320, photo); let shot = '', at = [99, 99]; mat.mirror.envMap = photo.texture;
function reflect() {
  if (S.mode !== 'walk' || S.cmp || S.edit) return false; const key = [S.floor, floor.version, S.evening, JSON.stringify(hotelColours())].join(); if (key === shot && Math.hypot(S.x - at[0], S.z - at[1]) < .35) return false;
  shot = key; at = [S.x, S.z]; mat.mirror.visible = false; around.follow(booth.position.set(S.x, 1.6, S.z)); booth.update(R, scene); mat.mirror.visible = true; return true;
}
function frame(t) {
  requestAnimationFrame(frame);
  const gap = t - last, dt = Math.min(.05, gap / 1000), w = view.clientWidth, h = view.clientHeight; last = t;
  if (S.mode === 'walk') controls.walk(dt, floor);
  const doors = floor.moveDoors(S.x, S.z, dt, S.mode), now = [S.x, S.z, S.yaw, S.pitch, S.mode, S.floor, S.cmp, S.cmpRef, ...Object.values(orbit), plan.zoom, w, h].join(); if (now !== seen || doors) wake(300); seen = now;
  if (t > awake.until && t - drawn < 2000 && !(t > awake.until + 60 && reflect())) return; // nothing changed
  const casts = [S.mode, S.floor, S.edit, floor.version].join(); if (casts !== shade || doors || (S.edit && !S.paint && editor.dragging())) R.shadowMap.needsUpdate = true; shade = casts;
  if (gap < 200 && t - drawn < 200) { slow = slow * .95 + gap * .05; if (slow > 36 && sharp > 1) { sharp = Math.max(1, sharp - .25); R.setPixelRatio(sharp); size(); slow = 0; } } drawn = t; // a slow phone gets a slightly softer but smoother picture
  if (!editor.dragging()) floor.useSoft(); if (lit !== S.evening + S.mode) { lit = S.evening + S.mode; setLight(); }
  ui.where();
  const two = rival(); if (two) { two.ceiling.visible = S.mode === 'walk'; two.moveDoors(S.x, S.z, dt, S.mode); }
  if (S.cmp) { const half = Math.floor(w / 2); R.setScissorTest(true); for (const i of [0, 1]) { applyColours(i ? coloursOf(S.cmpRef) : hotelColours()); if (two) { floor.root.visible = !i; two.root.visible = !!i; (i ? two : floor).useSoft(); } const x = i * half, ww = i ? w - half : half; R.setViewport(x, 0, ww, h); R.setScissor(x, 0, ww, h); R.render(scene, camera(ww / h)); } R.setScissorTest(false); applyColours(hotelColours()); if (two) { floor.root.visible = true; two.root.visible = false; floor.useSoft(); } }
  else { R.setViewport(0, 0, w, h); const c = camera(w / h); R.render(scene, c); ui.placeTags(c, w, h); }
}
editor.setup(scene); look.setup(scene); size(); setFloor(S.floor); store.connect(loaded); if (S.paint) colours.open(); $('load').remove(); requestAnimationFrame(frame);
const keep = () => { try { window.claude?.hot?.snapshot?.(() => ({ ...S })); } catch { } }; try { window.claude?.hot?.ready?.(() => { }); } catch { } keep(); setInterval(keep, 3000);
