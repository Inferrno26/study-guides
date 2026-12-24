// Edit mode: pick an object, then move, turn, resize, copy, delete or add one.
import * as THREE from './three.js';
import { S, $, tell, on, esc, plan, orbit } from './state.js';
import { CATALOGUE, isBuilding, isPanel, similar, wantsWall } from './objects/index.js';
import { isLine, lineOf } from './floor.js';
import { record, edits, asText, status } from './store.js';
import { setLook } from './looks.js';

const SNAP = .05, MIRROR = -.0973; // mirrored rooms: z becomes MIRROR - z
const snap = v => Math.round(v / SNAP) * SNAP, tidy = v => Math.round(v * 1000) / 1000, clone = o => structuredClone(o);
const active = () => S.edit && !S.paint; // moving things; the Colours panel sits on top of Edit
const same = (a, b) => { const s = v => Array.isArray(v) ? v.map(s) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, s(v[k])])) : v; return JSON.stringify(s(a)) === JSON.stringify(s(b)); }; // the database may reorder fields
const fixed = o => o.locked || (!S.unlock && ['wall', 'door', 'window', 'railing'].includes(o.type)); // walls stay put until you unlock them
let open = false; // is "Size and more" open
let F, scene, chosen = null, before = null, drag = null, past = [], future = [];
const frame = new THREE.Group(), box = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: '#ff5a1f', depthTest: false }));
const pad = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#ff5a1f', transparent: true, opacity: .16, depthTest: false }));
const ends = [0, 1].map(i => { const m = new THREE.Mesh(new THREE.SphereGeometry(.16, 16, 12), new THREE.MeshBasicMaterial({ color: '#ff5a1f', depthTest: false })); m.userData.end = i; return m; });
frame.add(box, pad, ...ends); frame.renderOrder = 9; [box, pad, ...ends].forEach(o => o.renderOrder = 9); frame.visible = false;
const ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();

export function setup(sceneRef) { scene = sceneRef; scene.add(frame); }
export function useFloor(f) { if (F && F !== f) F.setEditing(false); F = f; F.setEditing(S.edit || S.paint); past = []; future = []; choose(null); }
export function setEdit(v) { S.edit = v; if (!v) S.unlock = false; F.setEditing(v || S.paint); choose(null); tell('ui'); drawButtons(); }
export const chosenId = () => chosen;
export const dragging = () => !!drag;

// ---------- choosing
export function choose(id) {
  chosen = id && F.objects.has(id) ? id : null; outline(); panel();
  if (chosen && S.mode === 'plan' && innerWidth <= 600) { // on a phone, keep the object above the panel
    const h = Math.max(12, 12.5 * innerHeight / innerWidth) / plan.zoom, y = (frame.position.z - orbit.tz - 2.2 / plan.zoom) / h; if (y > -.15) orbit.tz = frame.position.z + .42 * h - 2.2 / plan.zoom;
  }
}
function outline() {
  const o = chosen && F.objects.get(chosen); frame.visible = !!o; if (!o) return;
  let w, h = 2.9, d, x = o.x, z = o.z, r = (o.r || 0) * Math.PI / 180; const line = isLine(o);
  if (line) { const l = lineOf(o); w = l.len; d = (o.t || .06) + .06; x = l.x; z = l.z; r = l.ang; h = o.type === 'railing' ? 1.1 : 2.95; }
  else if (CATALOGUE[o.type].fixed) { const b = new THREE.Box3().setFromObject(F.items.get(o.id).group); w = b.max.x - b.min.x; d = b.max.z - b.min.z; h = b.max.y; x = (b.max.x + b.min.x) / 2; z = (b.max.z + b.min.z) / 2; r = 0; }
  else { w = o.w + .06; d = (o.type === 'door' || o.type === 'window' ? .3 : o.d) + .06; const g = F.items.get(o.id).group; if (g?.children.length) { const b = new THREE.Box3().setFromObject(g); h = b.max.y + .03; } }
  frame.position.set(x, 0, z); frame.rotation.y = -r; for (const m of [box, pad]) { m.scale.set(w, h, d); m.position.y = h / 2; }
  pad.visible = active(); const bad = !line && F.problems(o.id).length; box.material.color.set(bad ? '#e02020' : '#ff5a1f'); pad.material.color.set(bad ? '#e02020' : '#ff5a1f'); // no tint over the colours you are choosing
  ends.forEach((e, i) => { e.visible = active() && line && !fixed(o); e.position.set((i ? 1 : -1) * w / 2, S.mode === 'plan' ? h + .1 : .2, 0); });
}
const aim = (e, cam) => { const r = $('view').getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); };
function under(e, cam) {
  aim(e, cam); if (frame.visible) { const h = ray.intersectObjects(ends.filter(m => m.visible))[0]; if (h) return { end: h.object.userData.end }; }
  const hits = ray.intersectObjects([F.separate, F.live], true).map(h => { let o = h.object; while (o && !o.userData.id) o = o.parent; return o?.userData.id; }).filter(Boolean);
  const list = [...new Set(hits)].filter(id => { const t = F.objects.get(id)?.type; return t && !['tiles', 'spot'].includes(t) && !(S.mode === 'plan' && t === 'lamp'); });
  // on the plan, prefer furniture over the rug below it, and keep what is already chosen
  if (chosen && list.includes(chosen)) return { id: chosen, list };
  const id = (S.mode === 'plan' ? list.find(i => F.objects.get(i).type !== 'rug') : null) || list[0]; return id ? { id, list } : null;
}
const floorPoint = (e, cam) => { aim(e, cam); return ray.ray.intersectPlane(ground, hit) ? { x: hit.x, z: hit.z } : null; };

// ---------- dragging. down() says whether the editor takes this finger or mouse.
let press = null;
export function down(e, cam) {
  if (!active()) return false; const u = under(e, cam); press = { x: e.clientX, y: e.clientY, u, moved: false };
  const o = chosen && F.objects.get(chosen); if (!o || fixed(o) || !u || (u.end === undefined && u.id !== chosen)) return false;
  const p = floorPoint(e, cam); if (!p || Math.hypot(p.x - S.x, p.z - S.z) > 60) return false;
  drag = { p, o: clone(o), end: u.end }; before = clone(o); return true;
}
export function move(e, cam) {
  if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 6) press.moved = true;
  if (!drag || !press.moved) return; const p = floorPoint(e, cam); if (!p) return;
  const dx = p.x - drag.p.x, dz = p.z - drag.p.z, o = clone(drag.o), s = e.altKey ? v => v : snap;
  if (drag.end !== undefined) { const k = drag.end ? 'b' : 'a', other = drag.end ? 'a' : 'b'; let q = [s(o[k][0] + dx), s(o[k][1] + dz)]; for (const i of [0, 1]) if (Math.abs(q[i] - o[other][i]) < .12) q[i] = o[other][i]; if (Math.hypot(q[0] - o[other][0], q[1] - o[other][1]) > .2) o[k] = q.map(tidy); }
  else if (isLine(o)) { const mx = s(dx), mz = s(dz); for (const k of ['a', 'b']) o[k] = [tidy(o[k][0] + mx), tidy(o[k][1] + mz)]; }
  else place(o, o.x + dx, o.z + dz, s);
  F.set(o.id, o); outline(); panel(true);
}
function place(o, x, z, s = snap) { // doors and windows slide along walls; everything else moves freely
  if (!CATALOGUE[o.type].opening) { o.x = tidy(s(x)); o.z = tidy(s(z)); const i = F.roomIn(o.x, o.z), id = i >= 0 && F.rooms[i].id; if (id && o.room && id !== o.room.split(' ')[0]) o.room = id; return; } // moved to another room
  const w = F.wallAt({ x, z, r: o.r }, 1.5); if (!w || w.len < o.w) return;
  const t = Math.max(o.w / 2, Math.min(w.len - o.w / 2, s(w.s))) / w.len, turned = Math.cos((w.r - o.r) * Math.PI / 180) < 0;
  o.x = tidy(w.wall.a[0] + (w.wall.b[0] - w.wall.a[0]) * t); o.z = tidy(w.wall.a[1] + (w.wall.b[1] - w.wall.a[1]) * t); o.r = tidy(turned ? w.r + 180 : w.r);
}
export function up() {
  if (drag) { const o = F.objects.get(chosen); drag = null; if (press.moved && o) commit([[before.id, before, clone(o)]], true); press = null; return; }
  if (press && !press.moved && active()) { const l = press.u?.list; let id = press.u?.id; if (l && id === chosen && l.length > 1) id = l[(l.indexOf(id) + 1) % l.length]; choose(id); }
  press = null;
}

// ---------- changes, undo and redo. A change is a list of [id, before, after].
// A colour change is in the same list, with "looks/<key>" as its id, so Undo covers both.
export const preview = list => { for (const [id, , o] of list) if (id.startsWith('looks/')) setLook(id.slice(6), o || undefined, true); else F.set(id, clone(o)); outline(); };
export function commit(list, drawn) { past.push(list); if (past.length > 200) past.shift(); future = []; run(list, 2, drawn); }
function run(list, side, drawn) { // Undo also works just after Done, when objects are joined
  for (const c of list) { const [id] = c, o = c[side]; if (id.startsWith('looks/')) { setLook(id.slice(6), o ? clone(o) : undefined); continue; } if (!drawn) F.set(id, o ? clone(o) : null); const base = F.base.get(id); record(F.n, id, o ? (base && same(base, o) ? undefined : clone(o)) : base ? null : undefined); }
  if (F.editing) F.makeWalkable(); else F.refresh(); tell('changed'); if (chosen && !F.objects.has(chosen)) chosen = null; outline(); panel(); drawButtons();
}
export function undo() { const l = past.pop(); if (l) { future.push(l); run([...l].reverse(), 1); } }
export function redo() { const l = future.pop(); if (l) { past.push(l); run(l, 2); } }
export function change(fn) { const o = F.objects.get(chosen); if (!o || fixed(o)) return; const n = clone(o); fn(n); commit([[o.id, clone(o), n]]); }
const newId = (room, type) => { const p = (room || 'extra').toLowerCase().replace(/[^a-z0-9]+/g, ''); let i = 1, id; do id = `${/^\d/.test(p) ? 'r' : ''}${p}-${type}-n${i++}`; while (F.objects.has(id) || F.base.has(id)); return id; };
const roomName = (x, z) => F.rooms[F.roomAt(x, z)].id;

const actions = {
  left: () => nudge(-1, 0), right: () => nudge(1, 0), up: () => nudge(0, -1), down: () => nudge(0, 1),
  turnL: () => change(o => turn(o, -15)), turnR: () => change(o => turn(o, 15)), turn90: () => change(o => turn(o, 90)),
  flip: () => change(o => { if (o.type === 'door') { if (o.slide) o.hinge *= -1; else if (o.hinge > 0) o.hinge = -1; else { o.hinge = 1; o.swing *= -1; } } else o.inside *= -1; }),
  slide: () => change(o => { if (o.slide) delete o.slide; else o.slide = true; }),
  unlock() { S.unlock = true; tell('note', 'Walls, doors and windows can move now'); outline(); panel(); },
  swap: () => tell('swap', chosen),
  toWall: () => change(o => { if (!toWall(o)) tell('note', 'No wall close by'); }),
  colours: () => tell('colours', chosen),
  copy() { const o = clone(F.objects.get(chosen)); o.id = newId(o.room || o.type, o.type); if (isLine(o)) for (const k of ['a', 'b']) o[k] = [tidy(o[k][0] + .4), tidy(o[k][1] + .4)]; else { o.x = tidy(o.x + .4); o.z = tidy(o.z + .4); } delete o.locked; commit([[o.id, null, o]]); choose(o.id); },
  del() { const o = F.objects.get(chosen); if (o && !fixed(o)) { commit([[o.id, clone(o), null]]); tell('note', `${CATALOGUE[o.type].label} deleted`, true); } },
  flipSide: () => change(o => turn(o, 180)),
  restore() { const b = F.base.get(chosen), o = F.objects.get(chosen); if (b) commit([[chosen, clone(o), clone(b)]]); }
};
function turn(o, a) { if (isLine(o)) { const l = lineOf(o), n = l.ang + a * Math.PI / 180, x = Math.cos(n) * l.len / 2, z = Math.sin(n) * l.len / 2; o.a = [tidy(l.x - x), tidy(l.z - z)]; o.b = [tidy(l.x + x), tidy(l.z + z)]; } else if (!CATALOGUE[o.type].opening) o.r = tidy(((o.r + a + 540) % 360) - 180); }
function nudge(dx, dz) { change(o => { if (isLine(o)) for (const k of ['a', 'b']) o[k] = [tidy(o[k][0] + dx * SNAP), tidy(o[k][1] + dz * SNAP)]; else if (CATALOGUE[o.type].opening) place(o, o.x + dx * SNAP * 1.2, o.z + dz * SNAP * 1.2, v => v); else place(o, o.x + dx * SNAP, o.z + dz * SNAP, v => v); }); }

// The way an object's back points, and how deep it is from back to front.
const backOf = o => { const x = CATALOGUE[o.type].back === 'x', a = (o.r + (x ? 180 : -90)) * Math.PI / 180; return { a, deep: x ? o.w : o.d }; };
const setBack = (o, a) => { const deg = a * 180 / Math.PI + (CATALOGUE[o.type].back === 'x' ? -180 : 90); o.r = tidy(((deg + 540) % 360 + 360) % 360 - 180); };
function toWall(o, reach = 2.5) { // turns the back to the nearest wall and pushes it against it
  const near = [], home = F.roomIn(o.x, o.z), was = [o.r, o.x, o.z];
  for (const w of F.objects.values()) if (w.type === 'wall') { const l = lineOf(w), u = [Math.cos(l.ang), Math.sin(l.ang)], dx = o.x - w.a[0], dz = o.z - w.a[1], s = dx * u[0] + dz * u[1], off = dz * u[0] - dx * u[1]; if (s > 0 && s < l.len && Math.abs(off) < reach) near.push({ w, u, s, off }); } // only walls you face squarely, not their ends
  for (const { w, u, s, off } of near.sort((a, b) => Math.abs(a.off) - Math.abs(b.off))) {
    const side = off >= 0 ? 1 : -1, n = [-u[1] * side, u[0] * side]; setBack(o, Math.atan2(-n[1], -n[0])); const d = w.t / 2 + .015 + backOf(o).deep / 2; o.x = tidy(w.a[0] + u[0] * s + n[0] * d); o.z = tidy(w.a[1] + u[1] * s + n[1] * d);
    if (home < 0 || F.roomIn(o.x, o.z) === home) return true; [o.r, o.x, o.z] = was; // it would end up in the next room: try another wall
  } return false;
}
// Puts another kind of object in the same spot, keeping its back where it was. where: 'one', 'twin' (also the mirrored room) or 'all' (this floor)
export function swapObject(id, type, where) {
  const o = F.objects.get(id); if (!o || fixed(o)) return; const list = [...new Set([id, ...(where === 'twin' ? [F.twinOf(id)] : where === 'all' ? [...F.objects.values()].filter(q => q.type === o.type).map(q => q.id) : [])])].filter(Boolean);
  commit(list.map(i => { const was = F.objects.get(i), n = clone(was), b = backOf(was), c = CATALOGUE[type]; n.type = type; if (!isPanel(type)) { [n.w, n.d] = c.size; delete n.h; } setBack(n, b.a); const s = (b.deep - backOf(n).deep) / 2; n.x = tidy(was.x + Math.cos(b.a) * s); n.z = tidy(was.z + Math.sin(b.a) * s); return [i, clone(was), n]; })); choose(id); tell('note', list.length > 1 ? `${list.length} swapped` : 'Swapped', true);
}
export function addObject(type) {
  if (['wall', 'door', 'window'].includes(type)) S.unlock = true; const c = CATALOGUE[type], ahead = d => ({ x: S.x - Math.sin(S.yaw) * d, z: S.z - Math.cos(S.yaw) * d }), here = F.roomIn(S.x, S.z); let far = 1.6; while (far > .3 && [far, far * .75, far * .5].some(d => { const p = ahead(d); return !F.free(p.x, p.z) || F.roomIn(p.x, p.z) !== here; })) far -= .1; // in front of you, never behind a wall
  const where = S.mode === 'walk' ? ahead(far) : { x: orbit.tx, z: orbit.tz }, room = roomName(where.x, where.z), id = newId(room, type);
  const o = { id, type, room }; if (type === 'wall') Object.assign(o, { a: [tidy(snap(where.x - 1)), tidy(snap(where.z))], b: [tidy(snap(where.x + 1)), tidy(snap(where.z))], t: .12 });
  else { Object.assign(o, { x: tidy(snap(where.x)), z: tidy(snap(where.z)), r: 0, w: c.size[0], d: c.size[1] }); if (type === 'door') Object.assign(o, { swing: 1, hinge: 1 }); if (type === 'window') Object.assign(o, { sill: .9, top: 2.35, inside: 1, curtain: true }); if (c.opening) { delete o.d; const w = F.wallAt(o, 9); if (w) place(o, w.x, w.z); } else if (wantsWall(type)) toWall(o); }
  commit([[id, null, o]]); choose(id);
}
// Makes the mirrored room identical to this one (furniture only; walls, doors and windows stay).
export function mirrorRoom(id) {
  const r = F.rooms.find(q => q.id === id); if (!r?.mirror) return; const mine = o => (o.room || '').split(' ')[0], loose = o => o.room && !isBuilding(o.type), list = [];
  for (const o of F.objects.values()) if (loose(o) && mine(o) === r.mirror) list.push([o.id, clone(o), null]);
  const used = new Set(); for (const o of [...F.objects.values()]) if (loose(o) && mine(o) === id) {
    const n = clone(o); n.room = o.room.replace(id, r.mirror); n.z = tidy(MIRROR - o.z); n.r = tidy(CATALOGUE[o.type].back === 'x' ? -o.r : 180 - o.r); if (n.r > 180) n.r -= 360;
    const p = 'r' + n.room.toLowerCase().replace('.', '').replace(' ', '-'); let i = 1; do n.id = `${p}-${o.type}-${i++}`; while (used.has(n.id)); used.add(n.id);
    const old = list.find(l => l[0] === n.id); if (old) old[2] = n; else list.push([n.id, null, n]);
  }
  commit(list); tell('note', `Room ${r.mirror} now matches ${id}`);
}
export function resetFloor() { const l = []; for (const e of edits.values()) if (e.floor === F.n) { const now = F.objects.get(e.id), b = F.base.get(e.id); l.push([e.id, now ? clone(now) : null, b ? clone(b) : null]); } if (l.length) commit(l); }

// ---------- the panel for the chosen object
const field = (k, label, cm, step = 5) => `<label>${label}<span class="num"><button data-step="${k},-${step}" aria-label="${label} smaller">−</button><input id="ed-${k}" data-k="${k}" type="number" inputmode="decimal" step="${step}" value="${Math.round(cm)}"><button data-step="${k},${step}" aria-label="${label} bigger">+</button><i>${k === 'r' ? '°' : 'cm'}</i></span></label>`;
function panel(quick) {
  const el = $('ed'), o = chosen && F.objects.get(chosen); el.classList.toggle('on', active() && !!o); document.body.classList.toggle('chosen', active() && !!o); tell('layout'); if (!o || !active()) return; const w = $('edW'), bad = isLine(o) ? [] : F.problems(o.id), warn = bad.length ? `In the way: ${bad.slice(0, 2).join(' and ')}` : ''; if (quick && w) { w.textContent = warn; w.hidden = !warn; }
  if (quick) { for (const i of el.querySelectorAll('input[data-k]')) if (i !== document.activeElement) i.value = Math.round(read(o, i.dataset.k)); return; }
  const c = CATALOGUE[o.type], op = c.opening, line = isLine(o), room = o.room ? (o.room === 'Hall' ? 'Corridor' : o.room === 'Terrace' ? 'Terrace' : 'Room ' + o.room) : `Floor ${F.n}`, r = F.rooms.find(q => q.id === (o.room || '').split(' ')[0]);
  let h = `<div class="edh"><div><b>${esc(c.label)}</b><small>${esc(room)}</small></div><button class="x2" data-act="close" aria-label="Close">×</button></div>`;
  if (o.locked) h += `<p>${o.type === 'column' ? (o.check ? 'Old column missing from the architect’s plan. Check on site. It can’t be moved here.' : 'Structural column. It can’t be moved.') : 'The stairs and lift are fixed. Their sizes come from the building.'}</p>`;
  else if (fixed(o)) h += `<div class="big">${o.type === 'railing' ? '' : '<button data-act="colours" class="main">Colours</button>'}<button data-act="unlock">Unlock walls and doors</button></div><p>Walls, doors and windows are locked, so they can’t move by accident. They lock again when you press Done.</p>`;
  else if (o.poly) h += '<div class="big"><button data-act="colours" class="main">Colours</button></div><p>The tiles follow the shape of the bathroom.</p>';
  else {
    h += `<p class="warn" id="edW" role="status"${warn ? '' : ' hidden'}>${esc(warn)}</p>`;
    const b = (act, name, cls = '') => `<button data-act="${act}" class="${cls}">${name}</button>`, door = o.type === 'door', put = F.base.has(o.id) && edits.has(`f${F.n}--${o.id}`);
    h += `<div class="big">${similar(o.type).length ? b('swap', 'Swap', 'main') : ''}${b('colours', 'Colours', 'main')}${op ? b('flip', door ? 'Change opening' : 'Flip side') : b('turn90', 'Turn')}${b('del', 'Delete', 'bad')}</div>`;
    h += `<details${line || open ? ' open' : ''}><summary>Size and more</summary><div class="fields">` + (line ? field('len', 'Length', lineOf(o).len * 100) + (o.t ? field('t', 'Thickness', o.t * 100, 1) : '') : field('w', op ? 'Width' : c.back === 'x' ? 'Length' : 'Width', o.w * 100) + (o.d > .1 ? field('d', c.back === 'x' ? 'Width' : 'Depth', o.d * 100) : '')) + (o.type === 'window' ? field('sill', 'From floor', o.sill * 100) + field('top', 'Top', o.top * 100) : '') + (op ? '' : field('r', 'Angle', read(o, 'r'), 15)) + (op || line ? '' : field('y', 'Raise', (o.y || 0) * 100)) + '</div>';
    h += `<div class="acts">${b('copy', 'Make a copy')}${op || line ? '' : b('toWall', 'Push to wall')}${door ? b('slide', o.slide ? 'Make it swing' : 'Make it slide') : ''}${put ? b('restore', 'Put back as it was') : ''}${r?.mirror && !isBuilding(o.type) ? `<button data-mirror="${esc(r.id)}">Copy all furniture of ${esc(r.id)} to ${esc(r.mirror)}</button>` : ''}</div></details>`;
  }
  el.innerHTML = h;
}
const read = (o, k) => k === 'len' ? lineOf(o).len * 100 : k === 'r' ? (isLine(o) ? lineOf(o).ang * 180 / Math.PI : o.r) : (o[k] || 0) * 100;
function write(o, k, v) {
  if (!isFinite(v)) return; if (k === 'r') return turn(o, v - read(o, 'r')); if (k === 'y') { o.y = tidy(Math.max(-1.5, Math.min(2, v / 100))); if (!o.y) delete o.y; return; } const m = Math.max(k === 'sill' ? 0 : .03, v / 100);
  if (k === 'len') { const l = lineOf(o), n = Math.max(.1, m); o.b = [tidy(o.a[0] + Math.cos(l.ang) * n), tidy(o.a[1] + Math.sin(l.ang) * n)]; } else o[k] = tidy(Math.min(k === 'top' ? 2.8 : 20, m));
}
function drawButtons() { $('undoB').disabled = !past.length; $('redoB').disabled = !future.length; tell('history', !!past.length, !!future.length); const n = [...edits.values()].filter(e => e.floor === F?.n).length; $('saveS').textContent = `${n ? n + (n === 1 ? ' change' : ' changes') + ' · ' : ''}${status}`; $('resetB').disabled = !n; }
on('status', drawButtons);
$('ed').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.act === 'close') choose(null); else if (b.dataset.act) actions[b.dataset.act](); else if (b.dataset.mirror) mirrorRoom(b.dataset.mirror); else if (b.dataset.step) { const [k, s] = b.dataset.step.split(','); change(o => write(o, k, Math.round(read(o, k)) + +s)); } });
$('ed').addEventListener('change', e => { const k = e.target.dataset.k; if (k && e.target.value !== '') change(o => write(o, k, +e.target.value)); });
$('ed').addEventListener('toggle', e => { const o = F?.objects.get(chosen); if (o && !isLine(o)) open = e.target.open; }, true);
export function keyDown(e) {
  if (!S.edit && !S.paint) return false; const z = (e.ctrlKey || e.metaKey) && e.code === 'KeyZ'; if (z) { e.shiftKey ? redo() : undo(); e.preventDefault(); return true; }
  if (!active()) return false;
  const a = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyR: 'turn90', Delete: 'del', Backspace: 'del' }[e.code]; if (e.code === 'Escape' && chosen) { choose(null); return true; }
  if (a && chosen) { actions[a](); e.preventDefault(); return true; } return false;
}
export const copyText = asText;
export const refreshPanel = () => { if (chosen && !F.objects.has(chosen)) chosen = null; outline(); panel(); drawButtons(); };
