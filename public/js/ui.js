// Buttons, room list, tags and messages.
import * as THREE from './three.js';
import { S, $, on, tell, esc } from './state.js';
import { STYLES, ROOM_COLOURS } from './styles.js';
import { applyColours } from './materials.js';
import { hotel, hotelColours, nameOf, templates } from './looks.js';
import * as colours from './colours.js';
import * as shop from './shop.js';
import * as editor from './editor.js';
import { zoom } from './controls.js';

let floor, tags = [], shown = null; const colour = t => ROOM_COLOURS[t] || '#666';
const all = q => document.querySelectorAll(q), closeSheets = () => all('.sheet').forEach(s => s.classList.remove('on')), open = id => { closeSheets(); $(id).classList.add('on'); };
on('closeSheets', closeSheets);
const size = r => r.area ? `${r.area} m²${r.parts ? Object.entries(r.parts).map(([k, v]) => ` + ${k === 'kids' ? 'kids room' : 'bathroom'} ${v}`).join('') : ''}` : '';

export function useFloor(f) {
  floor = f; shown = null; tags.forEach(t => t?.remove()); tags = [];
  $('rH').textContent = f.data.name; $('rl').innerHTML = f.rooms.map((r, i) => `<button data-r="${i}"><span class="d" style="background:${colour(r.type)}"></span><span><b>${esc(r.id)}</b> · ${esc(r.type)}<small>${esc(size(r) || r.note)}</small></span></button>`).join('');
  f.rooms.forEach((r, i) => { if (r.id === 'Hall') return tags.push(null); const t = document.createElement('button'); t.className = 'tag'; t.style.background = colour(r.type); t.textContent = innerWidth < 600 ? r.id : `${r.id} · ${r.type}`; t.dataset.r = i; document.body.append(t); tags.push(t); });
  all('#flr button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.f === f.n)); draw();
}
export function draw() {
  $('cmpRow').innerHTML = '<button class="chip" id="cmpX">Stop comparing</button><span class="lab">Right side:</span>' + [...STYLES.map(s => s.id + '/0'), ...[...templates.keys()].map(k => 't:' + k)].map(r => `<button class="chip" data-c="${esc(r)}" aria-pressed="${r === S.cmpRef}">${esc(nameOf(r))}</button>`).join('');
  $('cmpRow').classList.toggle('on', S.cmp); $('cmpL').textContent = nameOf(hotel().from) + (Object.keys(hotel().colours || {}).length ? ' (changed)' : ''); $('cmpR').textContent = nameOf(S.cmpRef);
  for (const id of ['cmpL', 'cmpR', 'div']) $(id).style.display = S.cmp ? 'block' : 'none';
  all('[data-m]').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === S.mode)); document.body.classList.toggle('editing', S.edit); document.body.classList.toggle('painting', S.paint); document.body.classList.toggle('comparing', S.cmp); document.body.classList.toggle('walking', S.mode === 'walk'); $('sunB').setAttribute('aria-pressed', S.evening); $('sunB').textContent = S.evening ? '☾' : '☀'; $('colB').setAttribute('aria-pressed', S.paint); $('editB').textContent = S.edit ? 'Done' : 'Edit'; $('editB').setAttribute('aria-pressed', S.edit);
  if (floor) floor.ceiling.visible = S.mode === 'walk'; applyColours(hotelColours()); layout();
}
function layout() { const h = $('bar').offsetHeight + 24; document.body.style.setProperty('--bar', h + 'px'); $('joy').style.display = S.mode === 'walk' && matchMedia('(pointer:coarse)').matches ? 'block' : 'none'; }
on('ui', draw); on('layout', layout); addEventListener('resize', layout);
export function setMode(m) { S.mode = m; draw(); editor.refreshPanel(); }
on('look', key => { if (key === 'hotel') draw(); }); on('goRoom', i => goRoom(i));
export function goRoom(i) { const r = floor.rooms[i]; [S.x, S.z] = r.stand; S.yaw = Math.atan2(-(r.look[0] - S.x), -(r.look[1] - S.z)); S.pitch = -.22; setMode('walk'); closeSheets(); }
let noteT; on('note', (t, canUndo) => { const n = $('note'); n.textContent = t; if (canUndo) { const b = document.createElement('button'); b.textContent = 'Undo'; b.onclick = () => { n.classList.remove('on'); editor.undo(); }; n.append(b); } n.classList.toggle('act', !!canUndo); n.classList.add('on'); clearTimeout(noteT); noteT = setTimeout(() => n.classList.remove('on'), canUndo ? 5000 : 2600); });
on('walkIn', () => setMode('walk')); on('change', id => { editor.setEdit(true); editor.choose(id); });
on('compare', () => { colours.close(); editor.setEdit(false); S.cmp = true; if (S.cmpRef === hotel().from) S.cmpRef = STYLES.find(s => s.id + '/0' !== hotel().from).id + '/0'; draw(); });

document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.r) goRoom(+d.r); else if (d.f) { if (+d.f !== S.floor) { closeSheets(); tell('floor', +d.f); } } else if (d.m) setMode(d.m);
  else if (d.c) { S.cmpRef = d.c; draw(); } else if (b.id === 'cmpX') { S.cmp = false; draw(); } else if (d.zoom) zoom(+d.zoom);
  else if ('close' in d) closeSheets(); });
$('colB').onclick = () => { closeSheets(); S.paint ? colours.close() : colours.open(); };
$('sunB').onclick = () => tell('evening'); $('here').onclick = () => open('roomsS'); $('helpB').onclick = () => open('helpS'); $('addB').onclick = () => { shop.add(); open('addS'); }; on('swap', id => { shop.swap(floor, id); open('addS'); }); $('moreB').onclick = () => { $('sure').hidden = true; open('moreS'); };
$('editB').onclick = () => { const on = !S.edit; S.cmp = false; closeSheets(); colours.close(); editor.setEdit(on); if (on) tell('note', 'Tap an object to change it, or drag it to move it'); };
try { if (!localStorage.getItem('tip2')) $('tip').classList.add('on'); } catch { } $('tipB').onclick = () => { $('tip').classList.remove('on'); try { localStorage.setItem('tip2', '1'); } catch { } };
$('undoB').onclick = editor.undo; $('redoB').onclick = editor.redo; $('resetB').onclick = () => $('sure').hidden = false; $('sureB').onclick = () => { editor.resetFloor(); closeSheets(); };
$('copyB').onclick = async () => { const t = editor.copyText(); try { await navigator.clipboard.writeText(t); tell('note', 'Changes copied'); closeSheets(); } catch { $('txt').hidden = false; $('txt').value = t; $('txt').select(); } };

export function where() {
  let k, t, sub, bg;
  const out = S.mode === 'walk' && floor.roomIn(S.x, S.z) < 0 && floor.outside(S.x, S.z);
  if (out) { k = out.name; t = out.rooms.length > 1 ? 'Shared' : 'Private'; bg = '#3d7f8f'; sub = `${out.rooms.length > 1 ? 'Rooms' : 'Room'} ${out.rooms.join(', ')}`; }
  else if (S.mode === 'walk') { const r = floor.rooms[floor.roomAt(S.x, S.z)]; k = r.id === 'Hall' ? 'Corridor' : 'Room ' + r.id; t = r.type; bg = colour(r.type); sub = [size(r), r.note].filter(Boolean).join('. '); }
  else { k = floor.data.name; t = `${floor.rooms.length - 1} rooms`; bg = '#a34a27'; sub = S.paint ? 'Tap anything to change its colour' : S.edit ? 'Tap an object to change it' : 'Tap a room to walk in'; }
  if (shown === k + sub) return; shown = k + sub; $('hId').textContent = k; $('hT').textContent = t; $('hT').style.background = bg; $('hN').textContent = sub;
}
const v = new THREE.Vector3();
export function placeTags(cam, w, h) { const show = S.mode !== 'walk' && !S.cmp && !S.edit && !S.paint; tags.forEach((t, i) => { if (!t) return; if (!show) { t.style.display = 'none'; return; } const r = floor.rooms[i]; v.set(r.x, S.mode === 'plan' ? 0 : 1.2, r.z).project(cam); const ok = v.z < 1; t.style.display = ok ? 'block' : 'none'; if (ok) { t.style.left = (v.x + 1) / 2 * w + 'px'; t.style.top = (1 - v.y) / 2 * h + 'px'; } }); }
