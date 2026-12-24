import * as THREE from '../three.js';
// Bedroom objects. The head of a bed is at -x. Everything else has its back at -z.
export default {
  'bed': { label: 'Double bed', group: 'Bedroom', size: [2.05, 1.65], back: 'x', build(k, { w, d }) {
    k.box('wood', 0, .17, 0, w, .2, d).box('wood', -w / 2 - .02, .55, 0, .06, 1.1, d + .1);
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.box('wood', a * (w / 2 - .06), .04, b * (d / 2 - .06), .07, .08, .07);
    k.box('bed', .01, .38, 0, w - .06, .24, d - .04, { round: .06 });
    k.box('bed', .2, .5, 0, w - .5, .1, d + .05, { round: .05 }).box('throw', w / 2 - .36, .53, 0, .56, .09, d + .08, { round: .04 });
    for (const s of [-1, 1]) k.box('bed', -w / 2 + .27, .59, s * d / 4, .42, .17, d / 2 - .1, { round: .08, rz: .35 }).box('accent', -w / 2 + .48, .6, s * d / 4, .16, .3, .42, { round: .07, rz: .5 });
  } },
  'single-bed': { label: 'Single bed', group: 'Bedroom', size: [2.0, .95], back: 'x', build(k, { w, d }) {
    k.box('wood', 0, .17, 0, w, .2, d).box('wood', -w / 2 - .02, .48, 0, .05, .95, d);
    k.box('bed', .01, .37, 0, w - .06, .22, d - .04, { round: .06 }).box('throw', .3, .49, 0, w - .75, .07, d + .02, { round: .03 }).box('bed', -w / 2 + .27, .56, 0, .4, .15, d - .25, { round: .07, rz: .3 });
  } },
  'bunk-bed': { label: 'Bunk bed', group: 'Kids', size: [2.0, .9], back: 'z', build(k, { w, d }) {
    for (const y of [.3, 1.45]) {
      k.box('wood', 0, y, 0, w, .12, d).box('bed', 0, y + .13, 0, w - .1, .15, d - .1, { round: .05 }).box('throw', .3, y + .2, 0, w * .6, .07, d - .06, { round: .03 }).box('bed', -w / 2 + .27, y + .25, 0, .36, .12, d - .25, { round: .05 });
    }
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.box('wood', a * (w / 2 - .04), .92, b * (d / 2 - .04), .07, 1.84, .07);
    for (const y of [1.66, 1.8]) k.box('wood', -.28, y, d / 2 - .03, w - .62, .05, .035).box('wood', 0, y, -d / 2 + .03, w, .05, .035);
    for (let i = 0; i < 5; i++) k.box('wood', w / 2 - .3, .35 + i * .27, d / 2 + .03, .4, .04, .05);
    for (const x of [-.5, -.1]) k.box('wood', w / 2 + x, .87, d / 2 + .03, .045, 1.74, .045);
    k.box('shade', -w / 2 + .12, 1.02, -d / 2 + .07, .1, .1, .05);
  } },
  'daybed': { label: 'Daybed (pull-out)', group: 'Bedroom', size: [2.0, .85], back: 'z', build(k, { w, d }) {
    k.box('wood', 0, .17, 0, w, .24, d).box('trim', 0, .17, d / 2 + .002, w - .1, .19, .006).box('metal', 0, .22, d / 2 + .012, .3, .012, .016).box('bed', 0, .37, 0, w - .06, .18, d - .05, { round: .06 });
    k.box('wood', 0, .5, -d / 2 + .02, w, .5, .04); for (const s of [-1, 1]) k.box('wood', s * (w / 2 - .02), .42, 0, .04, .36, d);
    for (let i = 0; i < 3; i++) k.box(i === 1 ? 'accent' : 'throw', (i - 1) * w * .3, .62, -d / 2 + .16, w * .27, .36, .16, { round: .07, rx: -.18 });
  } },
  'nightstand': { label: 'Nightstand', group: 'Bedroom', size: [.42, .42], back: 'x', build(k, { w, d }) {
    k.box('wood', 0, .27, 0, w, .4, d).box('metal', w / 2 + .01, .33, 0, .015, .015, .12).box('trim', w / 2 + .002, .27, 0, .004, .008, d - .03);
    k.cyl('metal', -.04, .48, 0, .07, .02).cyl('metal', -.04, .58, 0, .012, .2).cyl('shade', -.04, .76, 0, .13, .18, { top: .09 });
    k.box('accent', .1, .485, .1, .13, .025, .09);
  } },
  'wardrobe': { label: 'Wardrobe', group: 'Storage', size: [1.4, .6], back: 'z', build(k, { w, d }) {
    const n = Math.max(1, Math.round(w / .5)), p = w / n;
    k.box('wood', 0, 1.1, -.01, w, 2.2, d - .02).box('metal', 0, .04, .01, w - .04, .08, d - .04);
    for (let i = 0; i < n; i++) { const x = -w / 2 + (i + .5) * p; k.box('wood', x, 1.14, d / 2 - .008, p - .012, 2.08, .022); k.box('metal', x + (i % 2 ? -1 : 1) * (p / 2 - .05), 1.1, d / 2 + .018, .015, .32, .02); }
  } },
  'wall-wardrobe': { label: 'Minimal wall wardrobe', group: 'Storage', size: [1.2, .5], back: 'z', build(k, { w, d }) { // hangs on the wall, open, with the floor free below it
    const b = -d / 2; k.box('wood', 0, 1.18, b + .01, w, 1.72, .02).box('wood', 0, 2.03, 0, w, .025, d);
    k.box('wood', 0, .42, 0, w, .2, d - .02).box('metal', 0, .5265, d / 2 - .012, w - .02, .006, .004); if (w > .9) k.box('metal', 0, .42, d / 2 - .009, .004, .2, .004);
    for (const s of [-1, 1]) k.box('metal', s * (w / 2 - .03), 1.86, .02, .012, .33, .012); k.cyl('metal', 0, 1.7, .02, .011, w - .05, { rz: Math.PI / 2 });
    const n = Math.max(3, Math.round(w / .24)), tone = ['bed', 'throw', 'sofa', 'accent', 'bed']; for (let i = 0; i < n; i++) { const x = -w * .32 + i * w * .3 / n, h = [.78, .62, .7, .84, .6][i % 5]; k.cyl('metal', x, 1.66, .02, .004, .1, { sides: 6 }).box(tone[i % 5], x, 1.62 - h / 2, .02, .035, h, d * .74, { round: .015 }); }
    k.box('throw', w * .28, .57, 0, .28, .08, d * .6, { round: .03 }).box('bed', -w * .25, 2.09, 0, .36, .09, d * .6, { round: .035 });
  } },
  'closed-wardrobe': { label: 'Minimal wall wardrobe, closed', group: 'Storage', size: [1.2, .55], back: 'z', build(k, { w, d }) { // no handles, floor free below it
    const n = Math.max(1, Math.round(w / .5)), p = w / n; k.box('wood', 0, 1.2, -.012, w, 1.9, d - .024); for (let i = 0; i < n; i++) k.box('wood', -w / 2 + (i + .5) * p, 1.2, d / 2 - .01, p - .006, 1.896, .02);
  } },
  'fold-rack': { label: 'Fold-down luggage rack', group: 'Bedroom', size: [.6, .06], back: 'z', build(k, { w, d }, ctx) { // folds down by itself when you come near
    k.box('wood', 0, .5, -d / 2 + .01, w, .08, .02).box('metal', 0, .47, -d / 2 + .025, w - .04, .012, .012);
    const leaf = new ctx.Kit(); for (let i = 0; i < 5; i++) leaf.box('wood', 0, .045 + i * .078, .012, w - .02, .062, .018); for (const s of [-1, 1]) leaf.box('metal', s * (w / 2 - .06), .2, 0, .02, .38, .01);
    const live = new THREE.Group(), pivot = new THREE.Group(); pivot.add(ctx.merge(leaf.parts)); pivot.position.set(0, .47, -d / 2 + .035); live.add(pivot); return { live, turn: a => pivot.rotation.x = a * Math.PI / 2 };
  } },
  'column-shelf': { label: 'Slim column shelf', group: 'Storage', size: [.4, .14], back: 'z', build(k, { w, d }) {
    for (const y of [.62, .95]) k.box('wood', 0, y, 0, w, .025, d); for (const s of [-1, 1]) k.box('metal', s * (w / 2 - .02), .785, -d / 2 + .008, .012, .42, .012);
    k.box('accent', -w * .25, .985, 0, .16, .03, .1).cyl('porcelain', w * .25, 1.005, 0, .035, .085, { top: .04 }).box('throw', w * .1, .7, 0, .03, .13, .1).box('sofa', w * .19, .69, 0, .035, .11, .1);
  } },
  'luggage-rack': { label: 'Luggage bench', group: 'Bedroom', size: [.8, .42], back: 'z', build(k, { w, d }) {
    k.box('wood', 0, .42, 0, w, .04, d).box('sofa', 0, .47, 0, w - .06, .07, d - .04, { round: .03 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.box('metal', a * (w / 2 - .04), .2, b * (d / 2 - .04), .025, .4, .025);
  } },
  'rug': { label: 'Rug', group: 'Rugs', size: [1.6, 2.3], back: 'x', build(k, { w, d }) {
    k.box('rug', 0, .008, 0, w, .012, d).box('throw', 0, .009, 0, w - .16, .0125, d - .16).box('rug', 0, .01, 0, w - .22, .0125, d - .22);
  } },
  'accent-panel': { label: 'Coloured wall panel', group: 'Bedroom', size: [.03, 2.4], back: 'x', build(k, { w, d, h = 2.7 }) {
    k.box('accent', 0, h / 2, 0, w, h, d);
    const n = Math.max(2, Math.round(d / .3)); for (let i = 1; i < n; i++) k.box('accent', w / 2 + .006, h / 2, -d / 2 + i * d / n, .014, h, .02);
  } },
  'slat-panel': { label: 'Wooden slat panel', group: 'Bedroom', size: [.03, 2.4], back: 'x', build(k, { w, d, h = 2.7 }) {
    k.box('accent', -w / 4, h / 2, 0, w / 2, h, d); const n = Math.max(6, Math.round(d / .09)); for (let i = 0; i < n; i++) k.box('wood', w / 4 + .006, h / 2, -d / 2 + (i + .5) * d / n, w / 2 + .012, h, d / n * .55);
  } },
  'arch-panel': { label: 'Painted arch', group: 'Bedroom', size: [.03, 1.8], back: 'x', build(k, { w, d, h = 2.7 }) { // paint on the wall, so it is almost flat
    const r = d / 2, up = Math.max(.2, Math.min(h, 2.45) - r), x = -w / 2 + .008; k.box('accent', x, up / 2, 0, .012, up, d).cyl('accent', x, up, 0, r, .012, { rz: Math.PI / 2, sides: 48 });
  } },
  'cane-panel': { label: 'Woven cane headboard', group: 'Bedroom', size: [.03, 1.8], back: 'x', build(k, { w, d }) {
    const lo = .3, hi = 1.45, m = (lo + hi) / 2, n = Math.max(2, Math.round(d / .6)); k.box('rug', -w / 4, m, 0, w / 2, hi - lo, d - .04);
    for (const y of [lo, hi]) k.box('wood', .004, y, 0, w + .01, .05, d); for (let i = 0; i <= n; i++) k.box('wood', .004, m, -d / 2 + .02 + i * (d - .04) / n, w + .01, hi - lo, .04);
    for (let i = 1; i < d / .07; i++) k.box('wood', .002, m, -d / 2 + i * .07, .005, hi - lo, .006); for (let y = lo + .07; y < hi; y += .07) k.box('wood', .002, y, 0, .005, .006, d - .04);
  } },

  // ---------- more beds
  'padded-bed': { label: 'Bed, padded headboard', group: 'Bedroom', size: [2.1, 1.7], back: 'x', build(k, { w, d }) {
    k.box('sofa', 0, .2, 0, w, .26, d, { round: .05 }).box('sofa', -w / 2 + .03, .62, 0, .12, 1.2, d + .12, { round: .05 });
    const n = Math.round(d / .28); for (let i = 1; i < n; i++) k.box('sofa', -w / 2 + .095, .85, -d / 2 + i * d / n, .015, .62, .012);
    k.box('bed', .04, .41, 0, w - .12, .22, d - .04, { round: .06 }).box('bed', .22, .52, 0, w - .56, .1, d + .04, { round: .05 }).box('throw', w / 2 - .38, .55, 0, .5, .09, d + .07, { round: .04 });
    for (const s of [-1, 1]) k.box('bed', -w / 2 + .32, .62, s * d / 4, .4, .17, d / 2 - .1, { round: .08, rz: .4 }).box('accent', -w / 2 + .52, .63, s * d / 5, .15, .3, .4, { round: .07, rz: .5 });
  } },
  'canopy-bed': { label: 'Four-poster bed', group: 'Bedroom', size: [2.1, 1.7], back: 'x', build(k, { w, d }) {
    k.box('wood', 0, .2, 0, w, .16, d).box('wood', -w / 2 + .03, .65, 0, .05, .8, d - .1);
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.box('wood', a * (w / 2 - .03), 1.08, b * (d / 2 - .03), .06, 2.16, .06);
    for (const b of [-1, 1]) k.box('wood', 0, 2.16, b * (d / 2 - .03), w, .05, .05); for (const a of [-1, 1]) k.box('wood', a * (w / 2 - .03), 2.16, 0, .05, .05, d);
    k.box('bed', .02, .39, 0, w - .14, .22, d - .1, { round: .06 }).box('bed', .2, .5, 0, w - .6, .09, d - .04, { round: .04 }).box('throw', w / 2 - .42, .53, 0, .5, .08, d - .02, { round: .04 });
    for (const s of [-1, 1]) { k.box('bed', -w / 2 + .3, .6, s * d / 4, .4, .16, d / 2 - .14, { round: .07, rz: .35 }); for (let i = 0; i < 3; i++) k.cyl('curtain', -w / 2 + .06 + i * .06, 1.15, s * (d / 2 - .02), .035, 2, { top: .025, sides: 8 }); }
  } },
  'king-bed': { label: 'Low king bed', group: 'Bedroom', size: [2.15, 1.9], back: 'x', build(k, { w, d }) {
    k.box('wood', 0, .1, 0, w - .3, .1, d - .3).box('wood', 0, .2, 0, w, .1, d); for (let i = 0; i < 5; i++) k.box('wood', -w / 2, .42 + i * .13, 0, .04, .11, d);
    k.box('bed', .03, .36, 0, w - .16, .22, d - .12, { round: .06 }).box('bed', .22, .47, 0, w - .6, .09, d - .06, { round: .04 }).box('throw', w / 2 - .45, .5, .1, .55, .08, d * .8, { round: .04 });
    for (const s of [-1, 1]) k.box('bed', -w / 2 + .3, .57, s * d / 4, .42, .17, d / 2 - .14, { round: .08, rz: .35 }).box('throw', -w / 2 + .5, .58, s * d / 5, .14, .28, .42, { round: .06, rz: .5 });
  } },
  'twin-beds': { label: 'Two single beds', group: 'Bedroom', size: [2.0, 2.1], back: 'x', build(k, { w, d }) {
    const b = Math.min(.95, (d - .2) / 2); for (const s of [-1, 1]) { const z = s * (d - b) / 2; k.box('wood', 0, .17, z, w, .2, b).box('wood', -w / 2, .48, z, .05, .95, b).box('bed', .02, .37, z, w - .06, .22, b - .04, { round: .06 }).box('throw', .35, .49, z, w - .85, .07, b + .02, { round: .03 }).box('bed', -w / 2 + .27, .56, z, .4, .15, b - .22, { round: .07, rz: .3 }); }
  } },
  'bedside-shelf': { label: 'Floating bedside shelf', group: 'Bedroom', size: [.3, .4], back: 'x', build(k, { w, d }) { k.box('wood', 0, .55, 0, w, .14, d).box('metal', w / 2 + .006, .55, 0, .01, .012, d * .4).cyl('shade', 0, .73, 0, .06, .16, { top: .05 }).cyl('metal', 0, .635, 0, .045, .02); } },
  'round-nightstand': { label: 'Round nightstand', group: 'Bedroom', size: [.42, .42], back: 'x', build(k, { w }) { k.cyl('wood', 0, .52, 0, w / 2, .03, { sides: 30 }).cyl('wood', 0, .2, 0, w / 2 - .02, .03, { sides: 30 }); for (let i = 0; i < 3; i++) { const a = i * 2.094; k.cyl('metal', Math.cos(a) * w * .4, .26, Math.sin(a) * w * .4, .01, .52); } k.cyl('porcelain', 0, .6, 0, .07, .14, { top: .05 }).cyl('shade', 0, .78, 0, .13, .2, { top: .1 }); } },
  // ---------- storage
  'mirror-wardrobe': { label: 'Sliding mirror wardrobe', group: 'Storage', size: [1.6, .6], back: 'z', build(k, { w, d }) {
    k.box('wood', 0, 1.12, -.02, w, 2.24, d - .04); for (const s of [-1, 1]) { const z = d / 2 - (s > 0 ? .012 : .028); k.box(s > 0 ? 'mirror' : 'wood', s * w / 4, 1.12, z, w / 2 - .02, 2.1, .02); for (const q of [-1, 1]) k.box('metal', s * w / 4 + q * (w / 4 - .015), 1.12, z + .008, .025, 2.12, .02); }
    for (const y of [.05, 2.19]) k.box('metal', 0, y, d / 2 - .01, w, .04, .05);
  } },
  'open-wardrobe': { label: 'Open wardrobe with rail', group: 'Storage', size: [1.0, .5], back: 'z', build(k, { w, d }) {
    for (const s of [-1, 1]) k.box('wood', s * (w / 2 - .015), .95, 0, .03, 1.9, d); k.box('wood', 0, 1.88, 0, w, .03, d).box('wood', 0, .3, 0, w - .06, .24, d - .02).box('wood', 0, .02, 0, w, .04, d).box('metal', 0, .32, d / 2, w * .3, .014, .02).cyl('metal', 0, 1.72, 0, .012, w - .06, { rz: Math.PI / 2 });
    for (let i = 0; i < 6; i++) { const x = -w * .36 + i * w * .14, m = ['bed', 'throw', 'bed', 'accent', 'sofa', 'bed'][i], h = .7 + (i % 3) * .1; k.box(m, x, 1.66 - h / 2, 0, .035, h, d * .7, { round: .015 }).cyl('metal', x, 1.69, 0, .004, .06); }
    k.box('throw', -w * .22, 1.95, 0, .3, .1, d * .6, { round: .03 });
  } },
  'dresser': { label: 'Chest of drawers', group: 'Storage', size: [1.0, .45], back: 'z', build(k, { w, d }) {
    k.box('wood', 0, .47, 0, w, .76, d); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box('metal', a * (w / 2 - .06), .05, b * (d / 2 - .06), .03, .1, .03);
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) k.box('wood', s * w / 4, .22 + i * .25, d / 2 + .004, w / 2 - .02, .23, .018).box('metal', s * w / 4, .22 + i * .25, d / 2 + .024, .12, .014, .02);
    k.cyl('porcelain', w * .3, .93, 0, .07, .16, { top: .04 }).box('accent', -w * .25, .865, 0, .24, .03, .17);
  } },
  'minibar': { label: 'Minibar cabinet', group: 'Storage', size: [.55, .5], back: 'z', build(k, { w, d }) { k.box('wood', 0, .45, 0, w, .86, d).box('black', 0, .43, d / 2 + .004, w - .06, .74, .012).box('metal', w / 2 - .07, .6, d / 2 + .025, .014, .24, .02).box('stone', 0, .895, 0, w + .02, .03, d + .01); for (let i = 0; i < 2; i++) k.cyl('glass', -.12 + i * .1, .96, 0, .03, .1); k.cyl('throw', .14, 1.02, -.05, .035, .22, { top: .015 }); } },
  'bookshelf': { label: 'Bookshelf', group: 'Storage', size: [.8, .3], back: 'z', build(k, { w, d }) {
    for (const s of [-1, 1]) k.box('wood', s * (w / 2 - .015), .95, 0, .03, 1.9, d); k.box('wood', 0, .95, -d / 2 + .008, w, 1.9, .015); for (let i = 0; i < 6; i++) k.box('wood', 0, .02 + i * .372, 0, w - .04, .03, d);
    for (let r = 0; r < 5; r++) for (let i = 0; i < 6 - r % 2 * 2; i++) k.box(['accent', 'throw', 'bed', 'sofa', 'rug'][(i * 2 + r) % 5], -w * .38 + i * .055, .16 + r * .372, 0, .045, .2 + (i % 3) * .03, d * .65);
  } },
  'coat-hooks': { label: 'Coat hooks with shelf', group: 'Storage', size: [.9, .24], back: 'z', build(k, { w, d }) { k.box('wood', 0, 1.62, -d / 2 + .012, w, .16, .024).box('wood', 0, 1.78, 0, w, .025, d); const n = Math.max(3, Math.round(w / .2)); for (let i = 0; i < n; i++) k.cyl('metal', -w / 2 + (i + .5) * w / n, 1.6, -d / 2 + .06, .01, .08, { rx: Math.PI / 2 }).ball('metal', -w / 2 + (i + .5) * w / n, 1.6, -d / 2 + .1, .018); k.box('sofa', -w * .25, 1.35, -d / 2 + .08, .2, .5, .07, { round: .03 }).box('rug', w * .2, 1.85, 0, .3, .12, d * .7, { round: .05 }); } },
  'wall-shelf': { label: 'Wall shelves', group: 'Storage', size: [.8, .22], back: 'z', build(k, { w, d }) { for (const y of [1.35, 1.7]) k.box('wood', 0, y, 0, w, .03, d); k.cyl('pot', -w * .32, 1.42, 0, .05, .1, { top: .06 }).ball('leaf', -w * .32, 1.53, 0, .09).box('accent', w * .1, 1.44, 0, .035, .16, .12).box('throw', w * .16, 1.45, 0, .04, .18, .12).cyl('porcelain', w * .3, 1.79, 0, .05, .15, { top: .03 }).box('trim', -w * .12, 1.8, -.02, .16, .18, .02); } },
  'basket': { label: 'Woven basket', group: 'Storage', size: [.4, .4], back: 'z', build(k, { w }) { for (let i = 0; i < 6; i++) k.ring('rug', 0, .04 + i * .06, 0, w * (.36 + i * .018), .032, { rx: Math.PI / 2 }); k.cyl('rug', 0, .02, 0, w * .36, .03).box('throw', 0, .36, 0, w * .55, .14, w * .5, { round: .06 }); } },
  'end-bench': { label: 'Bench for the bed end', group: 'Bedroom', size: [1.3, .42], back: 'z', build(k, { w, d }) { k.box('sofa', 0, .42, 0, w, .12, d, { round: .045 }).box('wood', 0, .34, 0, w - .06, .05, d - .05); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box('wood', a * (w / 2 - .08), .16, b * (d / 2 - .06), .045, .32, .045); k.box('throw', w * .28, .49, 0, .34, .04, d + .03, { round: .02 }); } },
  // ---------- rugs
  'round-rug': { label: 'Round rug', group: 'Rugs', size: [1.6, 1.6], back: 'x', build(k, { w }) { k.cyl('rug', 0, .008, 0, w / 2, .012, { sides: 48 }).cyl('throw', 0, .0085, 0, w * .4, .013, { sides: 48 }).cyl('rug', 0, .009, 0, w * .36, .014, { sides: 48 }); } },
  'striped-rug': { label: 'Striped rug', group: 'Rugs', size: [1.4, 2.0], back: 'x', build(k, { w, d }) { k.box('rug', 0, .008, 0, w, .012, d); const n = Math.max(3, Math.round(d / .25)); for (let i = 0; i < n; i++) k.box(i % 2 ? 'throw' : 'accent', 0, .0095, -d / 2 + (i + .5) * d / n, w - .06, .0125, d / n * .35); for (const s of [-1, 1]) for (let i = 0; i < 12; i++) k.box('rug', -w / 2 + (i + .5) * w / 12, .006, s * (d / 2 + .03), .012, .006, .06); } },
  'runner': { label: 'Hall runner', group: 'Rugs', size: [3.0, .8], back: 'x', build(k, { w, d }) { k.box('accent', 0, .008, 0, w, .012, d).box('rug', 0, .009, 0, w - .1, .0125, d - .16).box('accent', 0, .01, 0, w - .14, .0125, d - .22); } }
};
