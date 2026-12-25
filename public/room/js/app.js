import { SLOTS, ORDER, FLOORS, PAPERS, ALTS, LOOKS, SWATCHES, colour } from './options.js';
import * as pic from './picture.js';
const $ = id => document.getElementById(id), copy = o => structuredClone(o), same = (a, b) => JSON.stringify(a) === JSON.stringify(b), esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let st = copy(LOOKS[0].state), shown = null, eve = 0, goal = 0, past = [], tab = 'looks', mixes = new Map(), db = null, before = false, dragging = null, naming = false, status = '';
const TABS = [['looks', 'Looks'], ['walls', 'Walls'], ['floor', 'Floor'], ['panel', 'Bed wall'], ['art', 'Pictures'], ['curtain', 'Curtains'], ['rug', 'Rug'], ['bed', 'Bed'], ['bedding', 'Bedding'], ['bedside', 'Bedside'], ['lamp', 'Bed lamps'], ['ceiling', 'Ceiling lamp'], ['wardrobe', 'Wardrobe'], ['chair', 'Chair'], ['plant', 'Plants']];

// ---------- picture
let queued = false; const paint = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
function frame() { queued = false; if (!shown) return; if (Math.abs(goal - eve) > .004) { eve += (goal - eve) * .16; paint(); } else eve = goal; size(); pic.draw(before && past.length ? past.at(-1) : shown, eve); }
let zoom = 1, cx = .5, cy = .5;
function size() {
  const b = $('stage').getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), k = Math.min(1, 2200 / (b.width * d)); pic.resize(Math.round(b.width * d * k), Math.round(b.height * d * k));
  const a = b.width / b.height, p = 1.6; let w = 1, h = 1; if (a > p) h = p / a; else w = a / p; w /= zoom; h /= zoom; cx = Math.min(1 - w / 2, Math.max(w / 2, cx)); cy = Math.min(1 - h / 2, Math.max(h / 2, cy)); pic.setView([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2]);
}
let job = 0; async function refresh() { // load what is missing, then show it all at once
  const n = ++job, want = copy(st), slow = setTimeout(() => $('busy').hidden = false, 150);
  try { await pic.load(want); if (n === job) { shown = want; paint(); say(''); } } catch { if (n === job) say('A picture could not be loaded. Try again.'); } clearTimeout(slow); if (n === job) $('busy').hidden = true;
}
const say = s => { status = s; const e = document.querySelector('.status'); if (e) e.textContent = s; };

// ---------- changes
function change(fn, quiet) { const was = copy(st); fn(st); if (same(was, st)) return; if (!quiet) { past.push(was); if (past.length > 60) past.shift(); } $('undo').disabled = !past.length; refresh(); keep(); body(); }
let timer; const keep = () => { clearTimeout(timer); timer = setTimeout(() => { db?.doc('room/current').set({ state: st }).catch(() => say('Could not save.')); }, 700); };
$('undo').onclick = () => { if (!past.length) return; st = past.pop(); $('undo').disabled = !past.length; refresh(); keep(); body(); };
$('light').onclick = e => { goal = goal ? 0 : 1; $('light').setAttribute('aria-pressed', !!goal); paint(); };
{ const b = $('cmp'), on = v => { if (v && past.length) pic.load(past.at(-1)).then(() => { before = v; paint(); }); else { before = false; paint(); } }; let down = false; b.onpointerdown = () => { down = true; on(true); }; for (const e of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(e, () => { if (down) { down = false; setTimeout(() => on(false), 0); } }); b.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') on(true); }; b.onkeyup = () => on(false); b.oncontextmenu = e => e.preventDefault(); }

// ---------- choices
let small = {}; fetch('small.json').then(r => r.json()).then(s => { small = s; body(); }).catch(() => { });
const pics = n => { n = n.replace(/^t\/|\.webp$/g, ''); return n.startsWith('data:') ? n : small[n] ? 'data:image/webp;base64,' + small[n] : ''; };
const card = (img, name, on, attr, cls = '') => `<button class="card ${cls}" ${attr} aria-pressed="${!!on}">${img ? pics(img) ? `<img src="${pics(img)}" alt="">` : '<i></i>' : '<i class="no">–</i>'}<span>${esc(name)}</span></button>`;
const sw = (title, set, now, attr) => { const l = SWATCHES[set], hit = l.find(c => c[1] === now); return `<h3>${title} <span class="swn">${hit ? hit[0] : 'Own colour'}</span></h3><div class="sw">${l.map(c => `<button style="background:${c[1]}" title="${c[0]}" aria-label="${c[0]}" ${attr}="${c[1]}" aria-pressed="${c[1] === now}"></button>`).join('')}<label class="${hit ? '' : 'on'}" title="Your own colour"><input type="color" value="${now}" aria-label="Your own colour for ${title}" ${attr}-own></label></div>`; };
function body() {
  const el = $('body'), top = el.scrollTop, rows = [...el.querySelectorAll('.cards')].map(c => c.scrollLeft), was = el.dataset.tab; let h = '';
  if (tab === 'looks') {
    h = `<h2>Looks</h2><div class="row"><button class="btn" data-do="surprise">Surprise me</button><button class="btn alt" data-do="name">Save this mix</button></div>`;
    if (naming) h += `<form class="name"><input id="mixname" maxlength="40" placeholder="Name of this mix" aria-label="Name of this mix"><button class="btn">Save</button></form>`;
    if (mixes.size) h += `<h3>Your mixes</h3><div class="cards">${[...mixes].map(([id, m]) => `<div class="mix">${card(m.thumb || '', m.name, same(m.state, st), `data-mix="${esc(id)}"`, 'wide')}<button class="x" data-del="${esc(id)}" aria-label="Delete ${esc(m.name)}">×</button></div>`).join('')}</div><h3>Ready-made</h3>`;
    h += `<div class="cards">${LOOKS.map(l => card(`t/look_${l.id}.webp`, l.name, same(l.state, st), `data-look="${l.id}"`, 'wide')).join('')}</div>`;
    h += `<p class="small">Start from a look, then change anything. You can also tap something in the picture. Pinch or scroll to zoom in.</p>`;
  } else if (tab === 'walls') {
    h = `<h2>Walls</h2>${sw('All walls', 'paint', st.walls, 'data-walls')}${sw('Wall behind the bed', 'paint', st.bedwall, 'data-bedwall')}<h3>Finish behind the bed</h3><div class="cards">${PAPERS.map(p => card(`t/paper_${p[0] || 'plain'}.webp`, p[1], st.paper === p[0], `data-paper="${p[0]}"`)).join('')}</div>`;
    if (st.paper && !['w_lime', 'w_grass'].includes(st.paper)) h += sw('Pattern', 'paint', st.pattern, 'data-pattern');
  } else if (tab === 'floor') h = `<h2>Floor</h2><div class="cards">${FLOORS.map(f => card(`t/${f[0]}.webp`, f[1], st.floor === f[0], `data-floor="${f[0]}"`)).join('')}</div>`;
  else {
    const s = SLOTS[tab], k = st.use[tab]; h = `<h2>${s.name}</h2><div class="cards">${Object.entries(s.of).filter(([v]) => pic.data[tab + '/' + v]).map(([v, o]) => card(`t/${tab}_${v}.webp`, o[0], k === v, `data-use="${v}"`)).join('')}${s.none ? card('', s.none, !k, 'data-use=""') : ''}</div>`;
    const al = ALTS[tab]; if (al?.on.includes(k)) h += `<h3>${al.name}</h3><div class="cards">${al.list.map(a => card(`t/${a[0] || tab + '_plain'}.webp`, a[1], (st.alt[tab] || '') === a[0], `data-alt="${a[0]}"`)).join('')}</div>`;
    if (k) for (const [n, role, set] of s.of[k][1]) { if (role === 'pattern' && !st.alt[tab]) continue; h += sw(n, set, colour(st, tab, role, set), `data-col="${role}" data-hex`); }
    if (k && !s.of[k][1].length) h += '<p>This one comes in one colour.</p>';
    if (k && s.of[k][1].some(p => p[1] === 'wood')) h += '<div class="row" style="margin-top:16px"><button class="btn alt" data-do="allwood">Use this wood everywhere</button></div>';
  }
  el.innerHTML = h + `<p class="status small" role="status">${esc(status)}</p>`; el.dataset.tab = tab;
  if (was === tab) { el.scrollTop = top; el.querySelectorAll('.cards').forEach((c, i) => c.scrollLeft = rows[i] || 0); } else { el.scrollTop = 0; el.querySelectorAll('.cards').forEach(c => { const o = c.querySelector('[aria-pressed=true]'); if (o && c.scrollWidth > c.clientWidth) c.scrollLeft = o.offsetLeft - 60; }); }
  if (naming) $('mixname')?.focus();
}
function open(t) { tab = t; naming = false; $('tag').hidden = true; tabs(); body(); }
function tabs() { $('tabs').innerHTML = TABS.map(([k, n]) => `<button role="tab" data-tab="${k}" aria-selected="${k === tab}">${n}</button>`).join(''); const o = $('tabs').querySelector('[aria-selected=true]'), t = $('tabs'); if (t.scrollWidth > t.clientWidth) t.scrollLeft = o.offsetLeft - t.clientWidth / 2 + o.offsetWidth / 2; }
$('tabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (b) open(b.dataset.tab); };
$('body').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.look) change(s => Object.assign(s, copy(LOOKS.find(l => l.id === d.look).state))); else if (d.mix) change(s => Object.assign(s, copy(mixes.get(d.mix).state)));
  else if (d.del) { const m = mixes.get(d.del); if (b.dataset.sure) { mixes.delete(d.del); db?.doc('mixes/' + d.del).delete().catch(() => { }); body(); } else { b.dataset.sure = 1; b.textContent = 'Delete'; b.style.cssText = 'width:auto;padding:0 12px;border-radius:99px;font-size:14px;font-weight:600'; } }
  else if ('walls' in d) change(s => { if (s.bedwall === s.walls) s.bedwall = d.walls; s.walls = d.walls; }); else if ('bedwall' in d) change(s => { s.bedwall = d.bedwall; }); else if ('pattern' in d) change(s => { s.pattern = d.pattern; }); else if ('paper' in d) change(s => { s.paper = d.paper; });
  else if (d.floor) change(s => { s.floor = d.floor; }); else if ('use' in d) change(s => { s.use[tab] = d.use; }); else if ('alt' in d) change(s => { s.alt[tab] = d.alt; }); else if (d.hex) change(s => { s.col[tab + '.' + d.col] = d.hex; });
  else if (d.do === 'allwood') change(s => { const w = colour(s, tab, 'wood', 'wood'); for (const k of ORDER) s.col[k + '.wood'] = w; }); else if (d.do === 'surprise') surprise(); else if (d.do === 'name') { naming = !naming; body(); }
};
let held = null; $('body').addEventListener('input', e => { const i = e.target; if (i.type !== 'color') return; held ||= copy(st); const a = i.dataset, v = i.value; if ('wallsOwn' in a) st.walls = v; else if ('bedwallOwn' in a) st.bedwall = v; else if ('patternOwn' in a) st.pattern = v; else st.col[tab + '.' + a.col] = v; shown = copy(st); paint(); });
$('body').addEventListener('change', e => { if (e.target.type !== 'color' || !held) return; past.push(held); held = null; $('undo').disabled = false; refresh(); keep(); body(); });
$('body').addEventListener('submit', async e => { e.preventDefault(); const name = $('mixname').value.trim(); if (!name) return; const id = 'm' + Date.now().toString(36), m = { name, state: copy(st), thumb: thumb(), at: Date.now() }; mixes.set(id, m); naming = false; body(); if (!db) return say('Kept until you close this page.'); try { await db.doc('mixes/' + id).set(m); say('Saved.'); } catch { say('Could not save this mix.'); } });
function thumb() { const c = document.createElement('canvas'), z = [zoom, cx, cy]; c.width = 320; c.height = 168; pic.setView([.03, .08, .97, .87]); pic.draw(shown, eve); c.getContext('2d').drawImage($('photo'), 0, 0, 320, 168);[zoom, cx, cy] = z; paint(); return c.toDataURL('image/webp', .8); }
// a random mix that still fits together: shapes at random, colours from one of the ready-made looks
function surprise() {
  const r = a => a[Math.floor(Math.random() * a.length)], base = r(LOOKS).state, other = r(LOOKS).state;
  change(s => { Object.assign(s, copy(base)); s.floor = r([base.floor, other.floor, r(FLOORS)[0]]); const wood = base.col['bed.wood'] || base.col['wardrobe.wood'], acc = [base.col['bedding.throw'], base.col['bedding.cushion'], base.col['chair.cloth']], light = ['#f5f3ee', '#ece1cd', '#d6c2a1'];
    for (const k of ORDER) { const o = Object.keys(SLOTS[k].of).filter(v => pic.data[k + '/' + v]); s.use[k] = SLOTS[k].none && Math.random() < (k === 'panel' ? .3 : .06) ? '' : r(o); for (const [, role, set] of SLOTS[k].of[s.use[k]]?.[1] || []) { const n = k + '.' + role; s.col[n] = base.col[n] || (role === 'wood' ? wood : set === 'natural' ? r(['#c49a66', '#dcc09a', '#b27c44']) : set === 'cloth' ? (k === 'chair' || role === 'pattern' ? r(acc) : r(light)) : set === 'clay' ? r(['#f4f2ed', '#d9a988', acc[0]]) : k === 'panel' ? r([base.pattern, acc[0], acc[1]]) : '#4a4845'); } }
    for (const k in ALTS) s.alt[k] = r(ALTS[k].list)[0]; if (Math.random() < .5) s.paper = ''; });
}

// ---------- looking around and tapping
const pts = new Map(); let moved = 0, pinch = 0; const stage = $('stage'), at = e => { const b = stage.getBoundingClientRect(), v = pic.view; return [v[0] + (e.clientX - b.left) / b.width * (v[2] - v[0]), v[1] + (e.clientY - b.top) / b.height * (v[3] - v[1])]; };
stage.addEventListener('pointerdown', e => { if (e.target.id !== 'photo') return; stage.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) moved = 0; pinch = 0; });
stage.addEventListener('pointermove', e => {
  const p = pts.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse' && shown) stage.style.cursor = pic.pick(shown, ...at(e)) ? 'pointer' : 'grab'; return; } const b = stage.getBoundingClientRect(), v = pic.view, dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
  if (pts.size === 2) { const [a, c] = [...pts.values()], d = Math.hypot(a[0] - c[0], a[1] - c[1]); if (pinch) zoom = Math.min(4, Math.max(1, zoom * d / pinch)); pinch = d; moved = 99; } if (moved > 6) $('tag').hidden = true; cx -= dx / b.width * (v[2] - v[0]) / pts.size; cy -= dy / b.height * (v[3] - v[1]) / pts.size; paint();
});
const up = e => { const had = pts.delete(e.pointerId); pinch = 0; if (!had || e.type === 'pointercancel' || moved > 6 || pts.size || !shown) return; const s = pic.pick(shown, ...at(e)), t = $('tag'), b = stage.getBoundingClientRect(); if (!s) return; open(s); t.textContent = TABS.find(x => x[0] === s)[1]; t.hidden = false; t.style.left = Math.min(b.width - 70, Math.max(70, e.clientX - b.left)) + 'px'; t.style.top = Math.max(60, e.clientY - b.top) + 'px'; clearTimeout(t.t); t.t = setTimeout(() => t.hidden = true, 1400); };
stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
stage.addEventListener('wheel', e => { e.preventDefault(); const a = at(e), z = zoom; zoom = Math.min(4, Math.max(1, zoom * Math.exp(-e.deltaY * .0016))); const k = 1 - z / zoom; cx += (a[0] - cx) * k; cy += (a[1] - cy) * k; paint(); }, { passive: false });
new ResizeObserver(paint).observe(stage);

// ---------- start
async function saved() {
  try {
    db = await window.claude?.use?.('db') || null; if (!db) return outside(); let first = true;
    db.collection('mixes').onSnapshot(s => { mixes = new Map(s.docs.map(d => [d.id, d.data()]).filter(([, m]) => m?.state && m.name).sort((a, b) => (b[1].at || 0) - (a[1].at || 0))); if (tab === 'looks' && !naming) body(); });
    await new Promise(done => { db.collection('room').onSnapshot(s => { const c = s.docs.find(d => d.id === 'current')?.data()?.state; if (first && c?.use && c.col) st = { ...copy(LOOKS[0].state), ...copy(c) }; first = false; done(); }, done); setTimeout(done, 2500); });
  } catch { db = null; }
}
// Outside Claude (the public site): start with the room as last sent from Claude, and keep a visitor's own changes on their device
async function outside() {
  const read = k => { try { return JSON.parse(localStorage.getItem('room-' + k)); } catch { return null; } }, write = (k, v) => localStorage.setItem('room-' + k, JSON.stringify(v));
  const r = await fetch('saved.json').catch(() => null), sent = r?.ok ? await r.json() : null; if (!sent) return; const mine = read('mixes') || {}, now = read('current'), use = now?.from === sent.stamp ? now.state : sent.state;
  if (use?.use && use.col) st = { ...copy(LOOKS[0].state), ...copy(use) }; mixes = new Map([...Object.entries(mine), ...Object.entries(sent.mixes || {})]);
  db = { doc: p => { const [c, id] = p.split('/'); return { set: async v => { if (c === 'room') write('current', { from: sent.stamp, state: v.state }); else { mine[id] = v; write('mixes', mine); } }, delete: async () => { delete mine[id]; write('mixes', mine); } }; } };
}
(async () => {
  const note = t => $('load').querySelector('span').textContent = t; if (!pic.ok) return note('This browser can’t show the picture. Try a newer browser or another device.');
  try { await Promise.all([pic.start(), saved()]); tabs(); body(); await pic.load(st); shown = copy(st); pic.whenBack(refresh); frame(); $('load').classList.add('off'); setTimeout(() => $('load').remove(), 900); } catch (e) { console.error(e); note('The room could not be loaded. Try reloading the page.'); }
})();
window.ROOM = { get st() { return st; }, set st(v) { st = v; refresh(); }, pic, LOOKS, change, open, eve: v => { goal = eve = v; paint(); }, get shown() { return shown; } };
