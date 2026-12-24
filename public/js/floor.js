// One hotel floor: reads its objects, draws them, and knows where you can walk.
import * as THREE from './three.js';
import { mat } from './materials.js';
import { Kit, merge } from './shapes.js';
import { bake, glow } from './bake.js';
import { CATALOGUE, HEIGHT, isPanel } from './objects/index.js';
import { wayOut } from './objects/building.js';
import { DECORS } from './styles.js';
import { colourFor, roomColour, roomKey, isHex } from './looks.js';

const FLAT = ['Rugs', 'Lights']; // these may lie under or hang over other things
const rad = d => d * Math.PI / 180;
export const wallPart = (room, side) => `wall@${room}${side > 0 ? '+' : '-'}`; // one face of one wall
export const isLine = o => !!CATALOGUE[o.type]?.line;
export const lineOf = o => { const dx = o.b[0] - o.a[0], dz = o.b[1] - o.a[1]; return { x: (o.a[0] + o.b[0]) / 2, z: (o.a[1] + o.b[1]) / 2, len: Math.hypot(dx, dz), ang: Math.atan2(dz, dx) }; };
const inside = (x, z, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [d, e] = poly[j]; if ((b > z) !== (e > z) && x < (d - a) * (z - b) / (e - b) + a) c = !c; } return c; };

export class Floor {
  constructor(data) {
    this.data = data; this.n = data.floor; this.rooms = data.rooms;
    this.base = new Map(data.objects.map(o => [o.id, o]));          // as in the data file
    this.objects = new Map([...this.base].map(([k, v]) => [k, structuredClone(v)])); // with your edits
    this.items = new Map(); this.root = new THREE.Group(); this.separate = new THREE.Group(); this.live = new THREE.Group(); this.batch = null; this.editing = false;
    this.root.add(this.separate, this.live, this.shell());
    for (const o of this.objects.values()) this.draw(o);
    this.paintFloors(); this.refresh();
  }

  // ---------- drawing
  ctx = { Kit, openings: o => this.openings(o), wallThickness: o => this.wallAt(o)?.wall.t || .17, paint: o => this.paint(o) };
  roomOf(o) { // the room number an object belongs to, used for its colours
    if (o.type === 'stairs') return 'Hall';
    if (o.type === 'column') { for (const [a, b] of [[0, 0], [.35, 0], [-.35, 0], [0, .35], [0, -.35]]) { const i = this.roomIn(o.x + a, o.z + b); if (i >= 0) return this.rooms[i].id; } return null; }
    return o.room ? o.room.split(' ')[0] : null;
  }
  colour(o, name) { if (name.includes('|')) return name; const hex = colourFor(o, name, this.n, this.roomOf(o)); return hex ? `${name}|${hex}` : name; }
  // The two faces of a wall can belong to different rooms, so each face is painted for the room in front of it.
  paint(o) {
    const l = lineOf(o), ux = Math.cos(l.ang), uz = Math.sin(l.ang), out = [];
    for (const side of [1, -1]) {
      let run = null; const n = Math.max(1, Math.round(l.len / .1));
      for (let i = 0; i <= n; i++) {
        const s = i * l.len / n, d = side * (o.t / 2 + .09), x = o.a[0] + ux * s - uz * d, z = o.a[1] + uz * s + ux * d, r = this.roomIn(x, z); let m = null;
        if (r >= 0) { const id = this.rooms[r].id, own = o.colours?.[wallPart(id, side)], hex = isHex(own) ? own : roomColour(this.n, id, 'wall'); m = hex ? 'wall|' + hex : ''; }
        else if (!inside(x - uz * side * .25, z + ux * side * .25, this.data.outline)) m = 'outside';
        if (m === null) continue; // inside another wall
        if (run?.material === m) run.to = s; else out.push(run = { side, from: s, to: s, material: m });
      }
    }
    return out.filter(r => r.material).map(r => ({ ...r, from: r.from - .12, to: r.to + .12 }));
  }
  draw(o) {
    this.erase(o.id); this.version = (this.version || 0) + 1;
    const def = CATALOGUE[o.type]; if (!def) return;
    const kit = new Kit(), extra = def.build(kit, o, { ...this.ctx, merge: parts => merge(parts.map(p => ({ ...p, material: this.colour(o, p.material) }))) }) || {}, m = new THREE.Matrix4();
    if (def.line) { const l = lineOf(o); m.makeRotationY(-l.ang).setPosition(l.x, 0, l.z); }
    else if (!def.fixed) m.makeRotationY(-rad(o.r || 0)).setPosition(o.x, o.y || 0, o.z);
    const it = { o, parts: kit.parts.map(p => ({ ...p, material: this.colour(o, p.material), matrix: m })), live: extra.live, turn: extra.turn, open: 0, wx: o.x, wz: o.z };
    if (extra.way !== undefined) { it.wx += Math.cos(rad(o.r)) * extra.way; it.wz += Math.sin(rad(o.r)) * extra.way; it.window = true; }
    if (extra.live) { extra.live.applyMatrix4(m); extra.live.userData.id = o.id; this.live.add(extra.live); }
    this.items.set(o.id, it); if (this.editing) this.show(it);
  }
  show(it) { it.group = merge(it.parts); it.group.userData.id = it.o.id; this.separate.add(it.group); }
  erase(id) {
    const it = this.items.get(id); if (!it) return;
    for (const g of [it.group, it.live]) if (g) { g.removeFromParent(); g.traverse(c => { c.geometry?.dispose(); if (c.userData.own) { c.material.map.dispose(); c.material.dispose(); } }); }
    this.items.delete(id); this.version++;
  }
  // When you are only looking, everything is joined into a few big meshes (fast). While editing, each object is separate.
  setEditing(on) { this.editing = on; for (const it of this.items.values()) { if (on && !it.group) this.show(it); if (!on && it.group) { it.group.removeFromParent(); it.group.traverse(c => c.geometry?.dispose()); it.group = null; } } this.refresh(); }
  refresh() {
    this.version++;
    if (this.batch) { this.batch.removeFromParent(); this.batch.traverse(c => c.geometry?.dispose()); this.batch = null; }
    if (!this.editing) { this.batch = merge([...this.items.values()].flatMap(i => i.parts)); this.root.add(this.batch); }
    this.makeWalkable();
  }
  // A colour changed for a room ("room--206") or a kind of object ("type--wardrobe"): redraw only what it touches.
  recolour(key) {
    const kind = key.startsWith('type--') ? key.slice(6) : null, room = this.rooms.find(r => roomKey(this.n, r.id) === key)?.id; if (!kind && !room) return;
    for (const o of [...this.objects.values()]) if (kind ? o.type === kind : o.type === 'wall' || this.roomOf(o) === room) this.draw(o);
    this.paintFloors(); if (!this.editing) this.refresh();
  }
  paintFloors() {
    if (this.painted) { this.painted.removeFromParent(); this.painted.traverse(c => c.geometry?.dispose()); }
    const k = new Kit(); for (const r of this.rooms) { const hex = roomColour(this.n, r.id, 'floor'); if (hex) for (const p of r.poly) k.flat('floor|' + hex, p, .005); }
    this.painted = merge(k.parts); this.root.add(this.painted);
  }
  // Decor: draws some kinds of object as another kind. decor(room) names the set, mine(id) says you changed that object yourself.
  dress(decor, mine = () => false) {
    let n = 0; for (const o of this.data.objects) {
      const room = this.roomOf(o); let type = DECORS[decor(room)].swap[o.type] || o.type; if (room === 'Hall' && type === 'reading-lamp') type = o.type; /* nothing may stick out into the corridor */ if (this.base.get(o.id).type === type) continue; const v = { ...o, type };
      if (type === 'reading-lamp') { const a = rad(o.r - 90), s = (.3 - o.d) / 2; Object.assign(v, { w: .12, d: .3, x: o.x - Math.cos(a) * s, z: o.z - Math.sin(a) * s }); } // sticks out further from the same wall
      if (type === 'wall-hanging' && this.data.objects.some(q => isPanel(q.type) && Math.hypot(q.x - o.x, q.z - o.z) < .6)) v.y = .32; // clear of the headboard below it
      this.base.set(o.id, v); if (!mine(o.id)) this.set(o.id, structuredClone(v)); n++;
    }
    if (n) this.refresh(); return n;
  }
  // Change one object. Pass null to remove it. Walls are redrawn when a wall, door or window changes.
  set(id, o) {
    const was = this.objects.get(id), type = (o || was)?.type;
    if (o) { this.objects.set(id, o); this.draw(o); } else { this.objects.delete(id); this.erase(id); }
    if (['wall', 'door', 'window'].includes(type)) for (const w of this.objects.values()) if (['wall', 'tiles'].includes(w.type) || (type === 'wall' && ['door', 'window'].includes(w.type) && [was, o].some(q => q && this.touches(q, w)))) if (w.id !== id) this.draw(w);
  }

  // ---------- walls and openings
  touches(wall, o) { const l = lineOf(wall), ux = Math.cos(l.ang), uz = Math.sin(l.ang), dx = o.x - l.x, dz = o.z - l.z; return Math.abs(dx * ux + dz * uz) < l.len / 2 + .3 && Math.abs(dz * ux - dx * uz) < .5; }
  openings(wall) {
    const l = lineOf(wall), ux = Math.cos(l.ang), uz = Math.sin(l.ang), out = [];
    for (const o of this.objects.values()) {
      if (!CATALOGUE[o.type]?.opening) continue;
      const turn = Math.abs(Math.sin(rad(o.r) - l.ang)); if (turn > .12) continue;
      const dx = o.x - wall.a[0], dz = o.z - wall.a[1], s = dx * ux + dz * uz, off = Math.abs(-dx * uz + dz * ux);
      if (off > wall.t / 2 + .12 || s < -.1 || s > l.len + .1) continue;
      const g = wayOut(o), k = Math.cos(rad(o.r) - l.ang) > 0 ? 1 : -1, pass = o.type === 'door' ? [s - o.w / 2, s + o.w / 2] : g && [s + k * g.x - g.half, s + k * g.x + g.half]; // the part you can walk through
      out.push({ o, pass, from: s - o.w / 2, to: s + o.w / 2, y0: o.type === 'door' ? 0 : o.sill, y1: o.type === 'door' ? (o.h || 2.1) : o.top });
    }
    return out;
  }
  wallAt(o, reach = .2) { // the wall nearest to a door or window
    let best = null;
    for (const wall of this.objects.values()) {
      if (wall.type !== 'wall') continue;
      const l = lineOf(wall), ux = Math.cos(l.ang), uz = Math.sin(l.ang), dx = o.x - wall.a[0], dz = o.z - wall.a[1], s = Math.max(0, Math.min(l.len, dx * ux + dz * uz)), px = wall.a[0] + ux * s, pz = wall.a[1] + uz * s, d = Math.hypot(o.x - px, o.z - pz);
      if (reach < .5 && Math.abs(Math.sin(rad(o.r) - l.ang)) > .12) continue;
      if (d < reach && (!best || d < best.d)) best = { wall, d, s, x: px, z: pz, len: l.len, r: l.ang * 180 / Math.PI };
    }
    return best;
  }

  twinOf(id) { // the same object in the mirrored room
    const o = this.objects.get(id), room = o && this.rooms.find(r => r.id === this.roomOf(o))?.mirror; if (!room || o.x === undefined) return null; let best = null, gap = .25;
    for (const q of this.objects.values()) if (q.type === o.type && q.id !== id && this.roomOf(q) === room) { const d = Math.hypot(q.x - o.x, q.z + .0973 + o.z); if (d < gap) { gap = d; best = q.id; } }
    return best;
  }

  itemAt(p) { // the smallest object around a point, used when you tap while just looking
    let best = null, size = 1e9; for (const it of this.items.values()) {
      if (!it.box) { it.box = new THREE.Box3(); for (const q of it.parts) { q.geo.computeBoundingBox(); it.box.union(q.geo.boundingBox.clone().applyMatrix4(q.matrix)); } it.box.expandByScalar(.03); }
      if (!it.box.containsPoint(p)) continue; const s = it.box.getSize(new THREE.Vector3()), v = s.x * s.y * s.z; if (v < size) { size = v; best = it.o; }
    } return best;
  }
  // What an object overlaps: other furniture, walls, or the space a door needs.
  problems(id) {
    const o = this.objects.get(id), def = o && CATALOGUE[o.type]; if (!def || o.x === undefined || def.opening || def.group === 'Building' || FLAT.includes(def.group) || isPanel(o.type) || o.type === 'parasol') return [];
    const span = q => { const it = this.items.get(q.id); if (!it) return [0, 0]; if (!it.y) { let a = 9, b = -9; for (const p of it.parts) { p.geo.computeBoundingBox(); a = Math.min(a, p.geo.boundingBox.min.y); b = Math.max(b, p.geo.boundingBox.max.y); } it.y = [a + (q.y || 0), b + (q.y || 0)]; } return it.y; };
    const rect = (x, z, r, w, d, less = .06) => { const c = Math.cos(rad(r)), s = Math.sin(rad(r)), a = Math.max(.02, w / 2 - less), b = Math.max(.01, d / 2 - less); return [[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) => [x + u * c - v * s, z + u * s + v * c]); };
    const hit = (p, q) => { for (const A of [p, q]) for (let i = 0; i < 4; i++) { const n = [A[(i + 1) % 4][1] - A[i][1], A[i][0] - A[(i + 1) % 4][0]], f = P => P.map(v => v[0] * n[0] + v[1] * n[1]), a = f(p), b = f(q); if (Math.max(...a) <= Math.min(...b) || Math.max(...b) <= Math.min(...a)) return false; } return true; };
    const me = rect(o.x, o.z, o.r, o.w, o.d), [lo, hi] = span(o), out = new Set();
    for (const q of this.objects.values()) {
      if (q.id === id) continue; const c = CATALOGUE[q.type]; if (!c) continue;
      if (q.type === 'wall') { const l = lineOf(q); if (hit(me, rect(l.x, l.z, l.ang * 180 / Math.PI, l.len, q.t, .03))) out.add('a wall'); }
      else if (q.type === 'door') { if (lo < 1.9 && hi > .1 && o.d > .12 && hit(me, rect(q.x, q.z, q.r, q.w, .9, 0))) out.add('the way through a door'); }
      else if (q.type === 'column') { if (hit(me, rect(q.x, q.z, q.r, q.w, q.d, .03))) out.add('a column'); }
      else if (q.x !== undefined && !c.opening && !FLAT.includes(c.group) && !isPanel(q.type) && q.type !== 'parasol' && Math.hypot(q.x - o.x, q.z - o.z) < 4) { const [a, b] = span(q); if (a < hi - .03 && b > lo + .03 && hit(me, rect(q.x, q.z, q.r, q.w, q.d))) out.add('the ' + c.label.toLowerCase()); }
    }
    return [...out];
  }

  // Soft shade under furniture and in corners, and where lamps shine in the evening.
  soften() {
    if (this.baked === this.version) return; this.baked = this.version; this.soft?.map.dispose(); const boxes = [], walls = [], lamps = [], b = new THREE.Box3();
    for (const it of this.items.values()) {
      const o = it.o, c = CATALOGUE[o.type]; if (o.type === 'wall') { const l = lineOf(o); if (!it.gaps) it.gaps = this.openings(o).filter(q => q.o.type === 'door'); let x = -l.len / 2; const put = (f, t) => { if (t - f > .02) { const m = (f + t) / 2; walls.push([l.x + Math.cos(l.ang) * m, l.z + Math.sin(l.ang) * m, l.ang, t - f, o.t]); } }; for (const q of [...it.gaps].sort((p, r) => p.from - r.from)) { put(x, q.from - l.len / 2); x = q.to - l.len / 2; } put(x, l.len / 2); continue; }
      if (o.type === 'column') { walls.push([o.x, o.z, rad(o.r), o.w, o.d]); continue; }
      if (o.x === undefined || c.opening) continue;
      if (!FLAT.includes(c.group)) { let low = 9; for (const p of it.parts) { p.geo.boundingBox || p.geo.computeBoundingBox(); low = Math.min(low, p.geo.boundingBox.min.y); } if (low + (o.y || 0) < .3) boxes.push([o.x, o.z, rad(o.r), o.w, o.d]); }
      const lit = it.parts.filter(p => p.material.startsWith('shade')); if (lit.length) { b.makeEmpty(); for (const p of lit) { p.geo.computeBoundingBox(); b.union(p.geo.boundingBox.clone().applyMatrix4(p.matrix)); } const x = (b.min.x + b.max.x) / 2, z = (b.min.z + b.max.z) / 2, i = this.roomIn(x, z), high = b.max.y > 2.2; lamps.push([x, z, high ? 3.4 : 2.1, high ? .75 : .6, i >= 0 ? this.rooms[i].poly : null]); }
    }
    this.soft = bake(this.data.outline, boxes, walls, lamps);
  }
  useSoft() { this.soften(); glow.bakeMap.value = this.soft.map; glow.bakeBox.value = this.soft.box; }

  // ---------- walking
  makeWalkable() {
    const B = this.blocks = []; // [x1, z1, x2, z2, half thickness]
    for (const o of this.objects.values()) {
      if (o.type === 'wall') {
        const l = lineOf(o), u = [Math.cos(l.ang), Math.sin(l.ang)], at = s => [o.a[0] + u[0] * s, o.a[1] + u[1] * s]; let x = 0;
        for (const c of this.openings(o).filter(c => c.pass).sort((a, b) => a.pass[0] - b.pass[0])) { const e = c.pass[0] - o.t / 2; if (e > x) B.push([...at(x), ...at(e), o.t / 2]); x = Math.max(x, c.pass[1] + o.t / 2); } // square ends, so doorways keep their true width
        if (x < l.len) B.push([...at(x), ...at(l.len), o.t / 2]);
      } else if (o.type === 'railing') B.push([...o.a, ...o.b, .03]);
      else if (o.type === 'column') { const a = rad(o.r), h = Math.max(0, (o.w - o.d) / 2); B.push([o.x - Math.cos(a) * h, o.z - Math.sin(a) * h, o.x + Math.cos(a) * h, o.z + Math.sin(a) * h, o.d / 2]); }
      else if (o.type === 'stairs') { const [a, b, c, d] = o.lift; for (const s of [...o.walls, ...o.edges, o.treads[0].slice(0, 4), o.treads.at(-1).slice(0, 4), [a, b, c, b], [a, d, c, d], [a, b, a, d], [c, b, c, d]]) B.push([...s, .06]); }
    }
  }
  gap(x, z) { let m = 99; for (const [a, b, c, d, h] of this.blocks) { const dx = c - a, dz = d - b, L = dx * dx + dz * dz, t = L ? Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / L)) : 0; m = Math.min(m, Math.hypot(a + t * dx - x, b + t * dz - z) - h); } return m; }
  free(x, z) { const g = this.gap(x, z); return g > .2 || (g > .13 && !!this.outside(x, z)); } // some balconies are narrow
  outside(x, z) { return this.data.balconies.find(b => inside(x, z, b.poly)); }
  roomIn(x, z) { return this.rooms.findIndex(r => r.poly.some(p => inside(x, z, p))); } // -1 when it is in no room
  roomAt(x, z) { const i = this.rooms.findIndex(r => r.id !== 'Hall' && r.poly.some(p => inside(x, z, p))); if (i < 0) { const b = this.outside(x, z), j = b ? this.rooms.findIndex(r => r.id === b.rooms[0]) : -1; if (j >= 0) return j; } return i < 0 ? this.rooms.findIndex(r => r.id === 'Hall') : i; }
  // Doors open by themselves when you come close. In the plan view they all stand open, as on a drawing.
  moveDoors(x, z, dt, mode) { let moved = false; for (const it of this.items.values()) if (it.turn) { const want = mode !== 'walk' && it.window ? 0 : mode === 'plan' ? 1 : mode === 'orbit' ? .35 : Math.hypot(it.wx - x, it.wz - z) < 1.35 ? 1 : 0; if (Math.abs(want - it.open) > .002) { it.open += (want - it.open) * Math.min(1, dt * 6); it.turn(it.open); moved = true; } } return moved; }

  // ---------- floor, ceiling, slabs, ground and sea
  shell() {
    const g = new THREE.Group(), d = this.data, down = -Math.PI / 2, shape = p => new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z)));
    const add = (geo, m, y, shadow) => { const o = new THREE.Mesh(geo, m); o.rotation.x = down; o.position.y = y; o.receiveShadow = true; o.castShadow = !!shadow; g.add(o); return o; };
    add(new THREE.ShapeGeometry(shape(d.outline)), mat.floor, 0);
    const top = this.ceiling = new THREE.Group(); g.add(top); top.add(add(new THREE.ShapeGeometry(shape(d.outline)), mat.ceiling, HEIGHT, true)); // everything above your head, hidden when you look from above
    top.add(add(new THREE.ExtrudeGeometry(shape(d.outline), { depth: .25, bevelEnabled: false }), mat.slab, HEIGHT + .01)); if (d.above) top.add(add(new THREE.ExtrudeGeometry(shape(d.above), { depth: 2.9, bevelEnabled: false }), [mat.slab, mat.outside], HEIGHT + .26));
    d.balconies.forEach((b, i) => { if (b.roof) return; add(new THREE.ShapeGeometry(shape(b.poly)), mat.stone, -.02 - i * .0004); add(new THREE.ExtrudeGeometry(shape(b.poly), { depth: .3, bevelEnabled: false }), mat.slab, -.331 - i * .0004); }); add(new THREE.ExtrudeGeometry(shape(d.outline), { depth: .3, bevelEnabled: false }), mat.slab, -.34);
    if (d.below) add(new THREE.ExtrudeGeometry(shape(d.below), { depth: 2.75, bevelEnabled: false }), [mat.stone, mat.slab], -3.12, true);
    return g;
  }
}
