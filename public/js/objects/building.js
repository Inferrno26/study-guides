// Parts of the building. Walls are cut open automatically wherever a door or window sits in them.
import * as THREE from '../three.js';

export const HEIGHT = 2.9;
const beam = (k, m, a, b, y, h, t, more = t * .5) => { const dx = b[0] - a[0], dz = b[1] - a[1]; k.box(m, (a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, Math.hypot(dx, dz) + more, h, t, { ry: -Math.atan2(dz, dx) }); };

function sign(text) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#2b2420'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#f6efe4'; g.font = '600 78px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(.24, .12), new THREE.MeshStandardMaterial({ map: t, roughness: .5 })); m.userData.own = true; return m;
}

// The buttons beside the lift. Tapping one takes you to that floor (see look.js).
export const LIFT = { floors: [3, 2, 1], step: .11, y: 1.2, w: .15, h: .4 };
export const liftSpot = o => { const [, b, c, d] = o.lift, mz = (b + d) / 2; return { x: c + .078, z: mz + .7, mz, c }; };
function liftPanel(o) {
  const n = +o.id[1], c = document.createElement('canvas'); c.width = 192; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#a9adae'; g.fillRect(0, 0, 192, 512); g.textAlign = 'center'; g.textBaseline = 'middle';
  LIFT.floors.forEach((f, i) => { const y = 256 + (i - 1) * LIFT.step / LIFT.h * 512; g.beginPath(); g.arc(96, y, 56, 0, 7); g.fillStyle = f === n ? '#ffcf87' : f === 1 ? '#8f9495' : '#f4f2ec'; g.fill(); g.lineWidth = 6; g.strokeStyle = f === n ? '#a34a27' : '#6d7273'; g.stroke(); g.fillStyle = f === 1 ? '#6d7273' : '#1f1b18'; g.font = '600 70px Inter, Arial, sans-serif'; g.fillText(f, 96, y + 4); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(LIFT.w, LIFT.h), new THREE.MeshStandardMaterial({ map: t, roughness: .5, emissive: '#fff', emissiveMap: t, emissiveIntensity: .25 })); m.userData.own = true;
  const p = liftSpot(o); m.position.set(p.x, LIFT.y, p.z); m.rotation.y = Math.PI / 2; const live = new THREE.Group(); live.add(m); return live;
}
// Windows down to the floor are balcony doors. One part of them opens: which one is "leaf" (counted along the window).
export const wayOut = o => { if (o.type !== 'window' || (o.sill ?? .9) >= .3) return null; const n = Math.max(1, Math.round(o.w / .95)), p = o.w / n, leaf = Math.min(o.leaf ?? n >> 1, n - 1); return { n, p, leaf, x: -o.w / 2 + (leaf + .5) * p, half: p / 2 - .04 }; };

export default {
  'wall': { label: 'Wall', group: 'Building', line: true, build(k, o, ctx) {
    const len = Math.hypot(o.b[0] - o.a[0], o.b[1] - o.a[1]), t = o.t, cuts = ctx.openings(o).sort((p, q) => p.from - q.from);
    const paint = ctx.paint(o), piece = (x0, x1, y0, y1) => {
      if (x1 - x0 < .005 || y1 - y0 < .005) return;
      k.box('wall', (x0 + x1) / 2 - len / 2, (y0 + y1) / 2, 0, x1 - x0, y1 - y0, t); if (y0 === 0 && x1 - x0 > .05) k.box('trim', (x0 + x1) / 2 - len / 2, .045, 0, x1 - x0 - .004, .09, t + .022);
      for (const p of paint) { const f = Math.max(x0, p.from), e = Math.min(x1, p.to); if (e - f > .005) k.box(p.material, (f + e) / 2 - len / 2, (y0 + y1) / 2, p.side * (t / 2 + .004), e - f, y1 - y0, .008); } // each side can have its own colour
    };
    let x = 0;
    for (const c of cuts) { const f = Math.max(x, c.from), e = Math.min(len, c.to); if (e <= f) continue; piece(x, f, 0, HEIGHT); piece(f, e, 0, c.y0); piece(f, e, c.y1, HEIGHT); x = e; }
    piece(x, len, 0, HEIGHT);
  } },
  // slide: true makes a door that slides into the wall instead of swinging
  'door': { label: 'Door', group: 'Building', size: [.85, .1], opening: true, build(k, o, ctx) {
    const { w } = o, h = o.h || 2.1, t = ctx.wallThickness(o) + .03, live = new THREE.Group(), entry = !!o.sign;
    for (const s of [-1, 1]) k.box('trim', s * (w / 2 - .02), h / 2, 0, .04, h, t).box('trim', s * (w / 2 + .025), h / 2, 0, .07, h + .05, t + .015);
    k.box('trim', 0, h - .02, 0, w, .04, t).box('trim', 0, h + .03, 0, w + .12, .07, t + .015);
    const leaf = new ctx.Kit(), lw = w - .09, m = entry ? 'door' : 'trim';
    leaf.box(m, lw / 2, (h - .05) / 2 + .01, 0, lw, h - .06, .04);
    for (const s of [-1, 1]) { for (const [y, ph] of [[.55, .8], [1.45, .8]]) leaf.box(m, lw / 2, y, s * .02, lw - .22, ph, .012); leaf.box('metal', lw - .07, 1.02, s * .045, .11, .018, .018).cyl('metal', lw - .05, 1.02, s * .03, .024, .02, { rx: Math.PI / 2 }); }
    const pivot = new THREE.Group(); pivot.add(ctx.merge(leaf.parts)); pivot.position.x = -o.hinge * (w / 2 - .045); live.add(pivot);
    if (o.hinge < 0) pivot.scale.x = -1;
    if (entry) { const p = sign(o.sign); p.position.set(-o.hinge * (w / 2 + .24) * -1, 1.55, -o.swing * (t / 2 + .012)); if (o.swing > 0) p.rotation.y = Math.PI; live.add(p); }
    return { live, turn: a => { if (o.slide) pivot.position.x = -o.hinge * (w / 2 - .045 + a * (w - .12)); else pivot.rotation.y = -o.swing * o.hinge * a * 1.5; } };
  } },
  'window': { label: 'Window and curtains', group: 'Building', size: [1.4, .1], opening: true, build(k, o, ctx) {
    const { w, sill = .9, top = 2.35, inside = 1 } = o, h = top - sill, y = (top + sill) / 2, t = ctx.wallThickness(o), n = Math.max(1, Math.round(w / .95));
    for (const s of [-1, 1]) k.box('trim', s * (w / 2 - .025), y, 0, .05, h, .09); for (const q of [sill + .025, top - .025]) k.box('trim', 0, q, 0, w, .05, .09);
    const out = wayOut(o); let moving = null;
    if (!out) k.box('glass', 0, y, 0, w - .08, h - .08, .012);
    else {
      for (let i = 0; i < n; i++) if (i !== out.leaf) k.box('glass', -w / 2 + (i + .5) * w / n, y, 0, w / n - .04, h - .08, .012);
      const kit = new ctx.Kit(), p = out.p - .03, live = new THREE.Group(), pivot = new THREE.Group(), swing = n === 1, z0 = swing ? 0 : -inside * .05, side = out.leaf ? 1 : -1; // it slides over its neighbour, or swings outwards when there is only one
      const hx = swing ? p / 2 : 0; for (const s of [-1, 1]) kit.box('trim', hx + s * (p / 2 - .03), y, 0, .06, h - .06, .045).box('trim', hx, y + s * (h / 2 - .06), 0, p, .06, .045);
      kit.box('glass', hx, y, 0, p - .1, h - .16, .012).box('metal', hx + (swing ? 1 : side) * (p / 2 - .035), 1.05, inside * .035, .015, .22, .03);
      pivot.add(ctx.merge(kit.parts)); pivot.position.set(swing ? -p / 2 : out.x, 0, z0); live.add(pivot);
      moving = { live, way: out.x, turn: a => { if (swing) pivot.rotation.y = inside * a * 1.45; else pivot.position.x = out.x - side * a * (out.p - .07); } };
    }
    for (let i = 1; i < n; i++) if (!out || (i !== out.leaf && i !== out.leaf + 1)) k.box('trim', -w / 2 + i * w / n, y, 0, .06, h, .07);
    if (!out) k.box('wood', 0, sill - .005, inside * (t / 2 + .04), w + .1, .03, .14);
    if (o.curtain) {
      const z = inside * (t / 2 + .09); k.cyl('metal', 0, top + .14, z, .013, w + .5, { rz: Math.PI / 2 });
      const low = sill < .3 ? .03 : sill - .2, len = top + .13 - low, c = Math.min(.42, w * .22);
      for (const s of [-1, 1]) { k.ball('metal', s * (w / 2 + .26), top + .14, z, .028); for (let i = 0; i < 6; i++) k.cyl('curtain', s * (w / 2 + .18 - i * c / 6), low + len / 2, z + (i % 2 ? .018 : -.018), .036, len, { top: .028, sides: 8 }); }
    }
    return moving;
  } },
  'column': { label: 'Structural column', group: 'Building', size: [.3, .3], build(k, o) { k.box(o.check ? 'check' : 'wall', 0, HEIGHT / 2, 0, o.w + .01, HEIGHT, o.d + .01); } },
  'railing': { label: 'Glass railing', group: 'Building', line: true, build(k, o) {
    const len = Math.hypot(o.b[0] - o.a[0], o.b[1] - o.a[1]); k.box('glass', 0, .52, 0, len, .96, .014).box('metal', 0, 1.03, 0, len + .04, .045, .06).box('metal', 0, .03, 0, len, .06, .05);
  } },
  'tiles': { label: 'Bathroom tiles', group: 'Building', fixed: true, build(k, o, ctx) {
    k.flat('tile', o.poly, .012);
    o.poly.forEach((p, i) => { // tiled walls up to 2.1 m, leaving doors and windows free
      const q = o.poly[(i + 1) % o.poly.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]); if (len < .12) return;
      const u = [(q[0] - p[0]) / len, (q[1] - p[1]) / len], cuts = ctx.openings({ a: p, b: q, t: .3 }).sort((a, b) => a.from - b.from);
      const piece = (x0, x1, y0, y1) => { if (x1 - x0 > .02 && y1 - y0 > .02) beam(k, 'tile', [p[0] + u[0] * x0, p[1] + u[1] * x0], [p[0] + u[0] * x1, p[1] + u[1] * x1], (y0 + y1) / 2, y1 - y0, .03); };
      let x = 0; for (const c of cuts) { const g = .08, f = Math.max(x, c.from - g), e = Math.min(len, c.to + g); if (e <= f) continue; piece(x, f, 0, 2.1); piece(f, e, 0, Math.min(2.1, c.y0 - (c.y0 ? .03 : 0))); x = e; } piece(x, len, 0, 2.1);
    });
  } },
  'stairs': { label: 'Stairs and lift', group: 'Building', fixed: true, build(k, o) {
    const H = HEIGHT, [a, b, c, d] = o.lift, t = .12, dw = .95, mz = (b + d) / 2, j = (d - b - dw) / 2;
    o.walls.forEach(s => beam(k, 'wall', [s[0], s[1]], [s[2], s[3]], H / 2, H, .16));
    k.box('wall', (a + c) / 2, H / 2, b, c - a + t, H, t).box('wall', (a + c) / 2, H / 2, d, c - a + t, H, t).box('wall', a, H / 2, mz, t, H, d - b);
    k.box('wall', c, H / 2, b + j / 2, t, H, j).box('wall', c, H / 2, d - j / 2, t, H, j).box('wall', c, 2.2 + (H - 2.2) / 2, mz, t, H - 2.2, dw);
    for (const s of [-1, 1]) k.box('chrome', c + .02, 1.1, mz + s * dw / 4, .03, 2.18, dw / 2 - .006).box('metal', c + .07, 1.12, mz + s * (dw / 2 + .035), .03, 2.26, .07);
    k.box('metal', c + .07, 2.235, mz, .03, .07, dw + .14).box('black', c + .068, 2.42, mz, .015, .1, .3).box('shade', c + .078, 2.42, mz, .004, .05, .06);
    k.box('chrome', c + .068, LIFT.y, liftSpot(o).z, .015, LIFT.h + .02, LIFT.w + .02);
    o.treads.forEach(([x1, z1, x2, z2, h]) => { const tip = Math.min(x1, x2) < a - 1.4 ? -.5 : -.06, top = Math.min(H - .05, (h + 1) * .175); beam(k, 'wall', [x1, z1], [x2, z2], (top - .04) / 2, top - .04, .29, tip); beam(k, 'stone', [x1, z1], [x2, z2], top - .02, .04, .32, tip); /* steps stop inside the stair walls */ });
    o.edges.forEach(s => { beam(k, 'glass', [s[0], s[1]], [s[2], s[3]], .52, .96, .014); beam(k, 'metal', [s[0], s[1]], [s[2], s[3]], 1.03, .045, .05); });
    return { live: liftPanel(o) };
  } }
};
