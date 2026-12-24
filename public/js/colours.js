// The Colours panel: mix colours for the whole hotel, a room or a single object, and save mixes as templates.
import * as THREE from './three.js';
import { S, $, on, tell, esc } from './state.js';
import { STYLES, PARTS, HOTEL_ONLY, SWATCHES, DECORS } from './styles.js';
import { CATALOGUE } from './objects/index.js';
import { lineOf, wallPart } from './floor.js';
import { looks, templates, coloursOf, nameOf, hotel, hotelColours, decorOf, roomDecor, roomKey, typeKey, setTemplate, isHex } from './looks.js';
import * as editor from './editor.js';
import { status } from './store.js';

const MIRROR = -.0973, ray = new THREE.Raycaster(), clone = o => structuredClone(o);
let F, scope = 'hotel', room = null, target = null, reach = 'one', both = true, openPart = null, moreParts = false, naming = false, sureDelete = false, history = [false, false], trying = null;

export function useFloor(f) { F = f; target = null; room = null; if (S.paint) draw(); }
export function open(id) { S.edit = true; S.cmp = false; S.paint = true; if (!id && !target) scope = 'hotel'; F.setEditing(true); if (id) choose(id); tell('ui'); draw(); }
export function close() { if (!S.paint) return; S.paint = false; F.setEditing(S.edit); const id = scope === 'object' && target?.id; target = null; tell('ui'); editor.choose(id || null); } // back to the object you came from
on('colours', open); on('changed', () => S.paint && draw()); on('look', () => S.paint && !trying && draw()); on('history', (u, r) => { history = [u, r]; if (S.paint) buttons(); }); on('status', () => S.paint && buttons());

// ---------- choosing by tapping
export function tap(e, cam) {
  const b = $('view').getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam);
  const h = ray.intersectObjects([F.separate, F.live], true)[0], floorHit = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
  let o = h?.object; while (o && !o.userData.id) o = o.parent; const obj = o && F.objects.get(o.userData.id);
  if (obj && !(floorHit && floorHit.distanceTo(ray.ray.origin) < h.distance - .02)) return choose(obj.id, h.point);
  const i = floorHit ? F.roomIn(floorHit.x, floorHit.z) : -1; if (i < 0) return;
  scope = 'object'; target = { floor: F.rooms[i].id }; openPart = 'floor'; reach = twinRoom(target.floor) ? 'twin' : 'one'; editor.choose(null); draw();
}
function choose(id, point) {
  const o = F.objects.get(id); if (!o) return; scope = 'object'; target = { id }; openPart = null;
  if (o.type === 'wall') { // which face, and which room is in front of it
    const l = lineOf(o), n = [-Math.sin(l.ang), Math.cos(l.ang)], you = (S.x - l.x) * n[0] + (S.z - l.z) * n[1] > 0 ? 1 : -1, p = point || { x: l.x, z: l.z }; let side = point ? (p.x - l.x) * n[0] + (p.z - l.z) * n[1] > 0 ? 1 : -1 : you, r = -1;
    for (const s of point ? [side] : [side, -side]) for (const t of point ? [0] : [0, .3, -.3]) for (const d of [.1, .2, .3]) if (r < 0) { const k = t * l.len; r = F.roomIn(p.x + Math.cos(l.ang) * k + n[0] * s * d, p.z + Math.sin(l.ang) * k + n[1] * s * d); side = s; } // the side you are on, otherwise the other one
    if (r < 0) { scope = 'hotel'; target = null; openPart = 'outside'; editor.choose(null); return draw(); }
    target = { id, side, room: F.rooms[r].id }; openPart = 'wall';
  }
  reach = twin(id) ? 'twin' : 'one'; editor.choose(id); const list = partsOf(o); if (list.length === 1) openPart = list[0]; draw();
}
const twinRoom = id => F.rooms.find(r => r.id === id)?.mirror;
function twin(id) { // the same object in the mirrored room
  const o = F.objects.get(id); if (!o) return null; const at = q => q.a ? lineOf(q) : q, p = at(o), r = o.type === 'wall' ? target?.room : F.roomOf(o); if (!r || !twinRoom(r) || o.poly) return o?.poly && twinRoom(r) ? [...F.objects.values()].find(q => q.type === o.type && F.roomOf(q) === twinRoom(r))?.id : null;
  let best = null, gap = .2; for (const q of F.objects.values()) if (q.type === o.type && q.id !== id) { const w = at(q), d = Math.hypot(w.x - p.x, w.z - (MIRROR - p.z)) + (o.a ? Math.abs(Math.sin(w.ang + p.ang)) : 0); if (d < gap) { gap = d; best = q.id; } } // the closest match, walls also by angle
  return best;
}
function partsOf(o) { if (o.type === 'wall') return ['wall']; const it = F.items.get(o.id), names = new Set(it?.parts.map(p => p.material.split('|')[0]) || []); it?.live?.traverse(c => { if (c.isMesh && !c.userData.own) names.add(c.userData.part); }); return Object.keys(PARTS).filter(p => names.has(p)); }

// ---------- reading and changing
const roomLook = id => looks.get(roomKey(F.n, id)) || { colours: {} };
function now(part) { // the colour this part has in the chosen scope, and whether it was set there
  const h = hotelColours();
  if (scope === 'hotel') return [h[part], isHex(hotel().colours?.[part])];
  if (scope === 'room') { const c = roomLook(room).colours?.[part]; return [c || h[part], !!c]; }
  if (target.floor) { const c = roomLook(target.floor).colours?.floor; return [c || h.floor, !!c]; }
  const o = F.objects.get(target.id), r = o.type === 'wall' ? target.room : F.roomOf(o), own = o.colours?.[o.type === 'wall' ? wallPart(r, target.side) : part], kind = looks.get(typeKey(o.type))?.colours?.[part];
  return [own || (o.type !== 'wall' && kind) || (r && roomLook(r).colours?.[part]) || h[part], reach === 'all' ? !!kind : !!own];
}
const withColour = (look, part, hex) => { const n = clone(look || { colours: {} }); n.colours = { ...n.colours }; if (hex) n.colours[part] = hex; else delete n.colours[part]; return n; };
const lookChange = (key, next) => ['looks/' + key, looks.has(key) ? clone(looks.get(key)) : null, next && (key === 'hotel' || next.decor || Object.keys(next.colours).length) ? next : null];
function changes(part, hex) {
  if (scope === 'hotel') return [lookChange('hotel', withColour(hotel(), part, hex))];
  if (scope === 'room' || target.floor) { const id = target?.floor && scope === 'object' ? target.floor : room, m = twinRoom(id), too = scope === 'room' ? both : reach === 'twin'; return [id, ...(m && too ? [m] : [])].map(r => lookChange(roomKey(F.n, r), withColour(roomLook(r), part, hex))); }
  const o = F.objects.get(target.id); const list = [], add = (id, key) => { const q = F.objects.get(id), n = clone(q); n.colours = { ...n.colours }; if (hex) n.colours[key] = hex; else delete n.colours[key]; if (!Object.keys(n.colours).length) delete n.colours; list.push([id, clone(q), n]); };
  if (reach === 'all') { const own = [...F.objects.values()].filter(q => q.type === o.type && q.colours?.[part]); for (const q of own) { const n = clone(q); delete n.colours[part]; if (!Object.keys(n.colours).length) delete n.colours; list.push([q.id, clone(q), n]); } return [lookChange(typeKey(o.type), withColour(looks.get(typeKey(o.type)), part, hex)), ...list]; } // single ones follow again
  if (o.type !== 'wall') { add(o.id, part); const t = reach === 'twin' && twin(o.id); if (t) add(t, part); }
  else { add(o.id, wallPart(target.room, target.side)); const t = reach === 'twin' && twin(o.id); if (t) { const a = lineOf(o), b = lineOf(F.objects.get(t)), same = target.side * (Math.sin(a.ang) * Math.sin(b.ang) - Math.cos(a.ang) * Math.cos(b.ang)); add(t, wallPart(twinRoom(target.room), same > 0 ? 1 : -1)); } }
  return list;
}
function set(part, hex, live) {
  const list = changes(part, hex);
  if (live) { trying ||= new Map(list.map(c => [c[0], c[1]])); editor.preview(list); return; }
  if (trying) { for (const c of list) if (trying.has(c[0])) c[1] = trying.get(c[0]); trying = null; }
  editor.commit(list); draw();
}
function useTemplate(ref) {
  if (scope === 'hotel') return editor.commit([lookChange('hotel', { from: ref, colours: {} })]);
  const c = coloursOf(ref); for (const p of HOTEL_ONLY) delete c[p]; const m = twinRoom(room);
  editor.commit([room, ...(m && both ? [m] : [])].map(r => lookChange(roomKey(F.n, r), { from: ref, colours: { ...c } })));
}
function setDecor(decor) { // only the decor; the colours stay
  if (scope === 'hotel') return editor.commit([lookChange('hotel', { ...clone(hotel()), decor })]); const m = twinRoom(room);
  editor.commit([room, ...(m && both ? [m] : [])].map(r => lookChange(roomKey(F.n, r), { ...clone(roomLook(r)), decor })));
}
const decorHtml = on => `<h4>Decor</h4><div class="wrap">${Object.entries(DECORS).map(([k, d]) => `<button class="chip" data-decor="${k}" aria-pressed="${k === on}">${d.name}</button>`).join('')}</div><p>Changes lamps, pictures, rugs, bedside tables and the wall behind the bed. Things you changed yourself stay.</p>`;
const resetRooms = () => editor.commit([...looks.keys()].filter(k => k !== 'hotel').map(k => lookChange(k, null)).concat([...F.objects.values()].filter(o => o.colours).map(o => { const n = clone(o); delete n.colours; return [o.id, clone(o), n]; })));

// ---------- the panel
const nameHex = (part, hex, own) => Object.entries(SWATCHES[PARTS[part][1]]).find(([, v]) => v.toLowerCase() === hex?.toLowerCase())?.[0] || (own ? 'Own colour' : 'Standard');
const chip = (ref, on) => { const c = coloursOf(ref); return `<button class="tpl" data-tpl="${esc(ref)}" aria-pressed="${on}"><span>${['wall', 'accent', 'floor', 'throw'].map(p => `<i style="background:${c[p]}"></i>`).join('')}</span>${esc(nameOf(ref))}</button>`; };
function partRow(part) {
  const [hex, own] = now(part), [label, set] = PARTS[part], isOpen = openPart === part, title = part === 'wall' && scope === 'object' ? 'This wall' : part === 'floor' && target?.floor && scope === 'object' ? 'Floor' : label;
  return `<div class="part"><button class="ph" data-part="${part}" aria-expanded="${isOpen}"><span id="sw-${part}" style="background:${hex}"></span><b>${title}</b><small>${nameHex(part, hex, own)}${own || scope === 'hotel' ? '' : '<br>from hotel or room'}</small></button>${isOpen ? `<div class="pal">${Object.entries(SWATCHES[set]).map(([n, v]) => `<button class="c" data-hex="${v}" style="background:${v}" aria-label="${n}" title="${n}" aria-pressed="${v.toLowerCase() === hex.toLowerCase()}"></button>`).join('')}<div class="own"><label><input type="color" id="own-${part}" value="${hex}">Own colour</label>${own ? '<button data-clear>Reset</button>' : ''}</div></div>` : ''}</div>`;
}
const MAIN = ['wall', 'floor', 'curtain', 'wood', 'bed', 'throw', 'sofa', 'accent']; // shown first; the rest are behind one button
function partList(list) { const rest = list.filter(p => !MAIN.includes(p)), all = moreParts || rest.includes(openPart); return MAIN.map(partRow).join('') + (all ? rest.map(partRow).join('') : `<button class="ph more" data-do="more"><b>More parts</b><small>${rest.length} more, such as tiles and doors</small></button>`); }
function templatesHtml(from) {
  const h = scope === 'hotel', base = STYLES.find(s => s.id === from?.split('/')[0]), mine = from?.startsWith('t:') && templates.has(from.slice(2)) ? from.slice(2) : null, changed = h && (Object.keys(hotel().colours || {}).length || hotel().decor);
  let s = `<h4>${h ? 'Start from a template' : 'Use a template for this room'}</h4><div class="wrap tpls">${STYLES.map(q => chip(from?.startsWith(q.id + '/') ? from : q.id + '/0', from?.startsWith(q.id + '/'))).join('')}${[...templates.keys()].map(k => chip('t:' + k, from === 't:' + k)).join('')}</div>`;
  if (base) s += `<div class="wrap" style="margin-top:8px"><span class="lab" style="align-self:center">Accent</span>${base.pals.map((p, i) => `<button class="sw" data-tpl="${base.id}/${i}" aria-pressed="${from === base.id + '/' + i}" aria-label="${p.n}" title="${p.n}" style="background:linear-gradient(135deg,${p.acc} 50%,${p.thr} 50%)"></button>`).join('')}</div>`;
  if (naming) s += '<div style="margin-top:10px"><input id="tname" maxlength="30" placeholder="Name, such as Sea room" aria-label="Template name"><div class="acts"><button data-do="save">Save template</button><button data-do="cancel">Cancel</button></div></div>';
  else if (sureDelete && mine) s += `<div class="acts"><button data-do="delete" class="bad">Yes, delete “${esc(nameOf(from))}”</button><button data-do="cancel">Keep it</button></div>`;
  else s += `<div class="acts"><button data-do="name">Save as new template</button>${mine && changed ? `<button data-do="update">Update “${esc(nameOf(from))}”</button>` : ''}${mine && h ? '<button data-do="ask" class="bad">Delete template</button>' : ''}</div>`;
  return s;
}
export function draw() {
  if (!F || !S.paint) return; const el = $('col'), top = el.scrollTop, along = el.querySelector('.tpls')?.scrollLeft, typed = $('tname')?.value;
  if (scope === 'object' && target?.id && !F.objects.has(target.id)) target = null;
  if (!room) room = F.rooms[F.roomAt(S.x, S.z)].id;
  let h = `<div class="edh"><div><b>Colours</b><small id="colS"></small></div><button class="x2" data-do="close" aria-label="Close">×</button></div><div class="seg" role="group" aria-label="What to colour">${[['hotel', 'Hotel'], ['room', 'One room'], ['object', 'One object']].map(([k, n]) => `<button data-scope="${k}" aria-pressed="${scope === k}">${n}</button>`).join('')}</div>`;
  if (scope === 'hotel') {
    h += templatesHtml(hotel().from) + decorHtml(decorOf(hotel())) + '<h4>Mix your own</h4>' + partList(Object.keys(PARTS)) + '<div class="acts"><button data-do="compare">Compare with another template</button></div>';
    const n = [...looks.keys()].filter(k => k !== 'hotel').length + [...F.objects.values()].filter(o => o.colours).length;
    if (n) h += `<p>Some rooms or objects have their own colours, so hotel colours don’t change them.</p><div class="acts"><button data-do="clearAll">Make them follow the hotel again</button></div>`;
  } else if (scope === 'room') {
    const m = twinRoom(room), l = roomLook(room);
    h += `<select id="roomSel" aria-label="Room">${F.rooms.map(r => `<option value="${esc(r.id)}"${r.id === room ? ' selected' : ''}>${r.id === 'Hall' ? 'Corridor' : 'Room ' + esc(r.id) + ' · ' + esc(r.type)}</option>`).join('')}</select>${m ? `<label class="tick"><input type="checkbox" id="bothC"${both ? ' checked' : ''}>Keep ${esc(m)} the same</label>` : ''}`;
    h += templatesHtml(l.from) + decorHtml(roomDecor(F.n, room)) + '<h4>Mix your own</h4>' + partList(Object.keys(PARTS).filter(p => !HOTEL_ONLY.includes(p))) + (Object.keys(l.colours).length || l.decor ? '<div class="acts"><button data-do="clearRoom">Same as the hotel again</button></div>' : '');
  } else if (!target) h += '<p>Tap a wall, the floor, curtains or any object in the 3D view.</p>';
  else {
    const o = target.id && F.objects.get(target.id), r = target.floor || target.room || (o && F.roomOf(o)), where = r === 'Hall' ? 'Corridor' : r ? 'Room ' + r : `Floor ${F.n}`, m = target.floor ? twinRoom(target.floor) : twin(target.id) && twinRoom(r), kind = o && o.type !== 'wall' ? CATALOGUE[o.type].label : null;
    h += `<h4 style="margin-top:4px">${target.floor ? 'Floor' : esc(CATALOGUE[o.type].label)} · ${esc(where)}</h4>`;
    const opts = [['one', target.floor ? 'This room' : 'Only this one'], ...(m ? [['twin', `This and ${m}`]] : []), ...(kind ? [['all', 'All, on both floors']] : [])];
    if (opts.length > 1) h += `<div class="wrap">${opts.map(([k, n]) => `<button class="chip" data-reach="${k}" aria-pressed="${reach === k}">${esc(n)}</button>`).join('')}</div>`;
    const list = target.floor ? ['floor'] : partsOf(o); h += `<div style="margin-top:8px">${list.length ? list.map(partRow).join('') : '<p>This object has no colours to change.</p>'}</div>`;
  }
  h += `<div class="acts"><button data-do="undo">Undo</button><button data-do="redo">Redo</button></div>`;
  el.innerHTML = h; el.scrollTop = top; { const t = el.querySelector('.tpls'), b = t?.querySelector('[aria-pressed=true]'); if (t) t.scrollLeft = along ?? (b ? b.offsetLeft - t.offsetLeft - 20 : 0); } if ($('tname')) { if (typed) $('tname').value = typed; } buttons();
}
function buttons() { const s = $('colS'); if (!s) return; s.textContent = status; $('col').querySelector('[data-do=undo]').disabled = !history[0]; $('col').querySelector('[data-do=redo]').disabled = !history[1]; }

const act = {
  close, more() { moreParts = true; draw(); }, compare: () => tell('compare'), undo: () => editor.undo(), redo: () => editor.redo(), clearAll: resetRooms, name() { naming = true; draw(); $('tname').focus(); }, cancel() { naming = sureDelete = false; draw(); }, ask() { sureDelete = true; draw(); },
  clearRoom() { const m = twinRoom(room); editor.commit([room, ...(m && both ? [m] : [])].map(r => lookChange(roomKey(F.n, r), null))); },
  save() {
    const name = $('tname').value.trim(); if (!name) return $('tname').focus(); const id = 't' + Date.now().toString(36), all = scope === 'room' ? { ...hotelColours(), ...roomLook(room).colours } : hotelColours(); naming = false; setTemplate(id, { name, colours: all, decor: scope === 'room' ? roomDecor(F.n, room) : decorOf(hotel()) });
    if (scope === 'hotel') editor.commit([lookChange('hotel', { from: 't:' + id, colours: {} })]); else useTemplate('t:' + id); tell('note', `Saved “${name}”`);
  },
  update() { const ref = hotel().from, id = ref.slice(2); setTemplate(id, { ...clone(templates.get(id)), colours: hotelColours(), decor: decorOf(hotel()) }); editor.commit([lookChange('hotel', { from: ref, colours: {} })]); tell('note', 'Template updated'); },
  delete() { const id = hotel().from.slice(2), c = hotelColours(), decor = decorOf(hotel()); sureDelete = false; editor.commit([lookChange('hotel', { from: 'ionian/0', colours: c, decor })]); setTemplate(id, undefined); draw(); }
};
$('col').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.do) act[d.do](); else if (d.scope) { scope = d.scope; naming = sureDelete = false; if (scope !== 'object') { target = null; editor.choose(null); } if (scope === 'room') room = F.rooms[F.roomAt(S.x, S.z)].id; draw(); }
  else if (d.tpl) useTemplate(d.tpl); else if (d.decor) setDecor(d.decor); else if (d.reach) { reach = d.reach; draw(); } else if (d.part) { openPart = openPart === d.part ? null : d.part; draw(); }
  else if (d.hex) set(openPart, d.hex); else if ('clear' in d) set(openPart, null);
});
let wait = 0;
$('col').addEventListener('input', e => { if (e.target.type !== 'color') return; const part = e.target.id.slice(4), hex = e.target.value; $('sw-' + part).style.background = hex; clearTimeout(wait); wait = setTimeout(() => set(part, hex, true), 80); });
$('col').addEventListener('change', e => {
  if (e.target.type === 'color') { clearTimeout(wait); set(e.target.id.slice(4), e.target.value); }
  else if (e.target.id === 'bothC') { both = e.target.checked; draw(); }
  else if (e.target.id === 'roomSel') { room = e.target.value; if (S.mode === 'walk') tell('goRoom', F.rooms.findIndex(r => r.id === room)); draw(); }
});
$('col').addEventListener('keydown', e => { if (e.target.id === 'tname' && e.key === 'Enter') act.save(); });
