// Puts the photo together: the empty room first, then each piece with its own light, shadow and colours. Runs on the graphics chip.
import { SLOTS, ORDER, ALTS, METALS, colour } from './options.js';
const V = 'v1/', cv = document.getElementById('photo'), gl = cv.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true });
export const ok = !!gl && !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
export let data = null, alts = null; const W = 1440, H = 900, lin = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
export const rgb = h => [1, 3, 5].map(i => lin(parseInt(h.slice(i, i + 2), 16) / 255));
const file = n => n.replace('/', '_');
export async function start() { const g = async n => { const r = await fetch(n); if (!r.ok) throw Error(n); return r.json(); };[data, alts] = await Promise.all([g('meta.json'), g('alt.json')]); }

const VS = `#version 300 es
in vec2 p; uniform vec4 crop; out vec2 uv; void main(){ uv=p; vec2 q=mix(crop.xy,crop.zw,p)/vec2(${W}.,${H}.); gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,0.,1.); }`;
const LAYER = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D gray,pat,dl,dg,el,eg,fx; uniform vec4 scale; uniform float n,pn,ph,t,base,hasF,eve; uniform vec3 c0,c1,c2,slot; uniform float usePat,ms,ws; uniform vec3 metal,wall;
float tile(sampler2D s,float i,float n,float h){ float e=.6/h; return texture(s,vec2(uv.x,(i+clamp(uv.y,e,1.-e))/n)).r; }
vec3 dec(sampler2D s,float m){ return pow(texture(s,uv).rgb,vec3(2.2))*m; }
void main(){
  float a=tile(gray,0.,n,ph); vec3 L=mix(dec(dl,scale.x),dec(el,scale.z),t)*step(.0,1.), G=mix(dec(dg,scale.y),dec(eg,scale.w),t);
  vec3 alb=hasF>.5?pow(texture(fx,uv).rgb,vec3(2.2)):vec3(0.);
  vec3 cs[3]=vec3[3](c0,c1,c2);
  for(int i=0;i<3;i++) if(slot[i]>=0.) alb+=cs[i]*3.226*(usePat>.5?tile(pat,slot[i],pn,ph):tile(gray,slot[i],n,ph));
  if(ms>=0.) G*=mix(vec3(1.),metal,usePat>.5?tile(pat,ms,pn,ph):tile(gray,ms,n,ph));
  if(ws>=0.) G*=mix(vec3(1.),wall/.72,tile(gray,ws,n,ph));
  if(base>.5){ o=vec4(L*alb+G,1.); return; }
  float r=mix(tile(gray,1.,n,ph),tile(gray,2.,n,ph),t)*2.; o=vec4(L*alb+G*smoothstep(.01,.05,a),r*(1.-a)); }`;
const SHOW = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D s; uniform vec4 view; uniform vec3 gain; uniform float t; uniform vec2 px;
vec3 tone(vec3 x){ x=max(x,0.); float l=dot(x,vec3(.2126,.7152,.0722)); vec3 y=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14); float k=(l*(2.51*l+.03))/(l*(2.43*l+.59)+.14); return clamp(mix(x*(k/max(l,1e-4)),y,.8),0.,1.); }
vec3 at(vec2 u){ return tone(texture(s,vec2(u.x,1.-u.y)).rgb*gain); }
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){ vec2 u=mix(view.xy,view.zw,uv); vec3 c=at(u); vec3 b=(at(u+vec2(px.x,0.))+at(u-vec2(px.x,0.))+at(u+vec2(0.,px.y))+at(u-vec2(0.,px.y)))*.25; c=clamp(c+(c-b)*.45,0.,1.);
  vec2 q=u-.5; c*=1.-dot(q,q)*.16; c=pow(c,vec3(1./2.2)); o=vec4(c+(h(gl_FragCoord.xy)-.5)/200.,1.); }`;
function prog(f, v = VS) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(q)); gl.attachShader(p, q); } gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k); } return { p, u }; }
let A, B, fbo, target;
function setup() {
  A = prog(LAYER); B = prog(SHOW, `#version 300 es\nin vec2 p; out vec2 uv; void main(){ uv=vec2(p.x,1.-p.y); gl_Position=vec4(p*2.-1.,0.,1.); }`);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  target = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, target); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, W, H); para(); fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target, 0);
}
const para = () => { for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };
if (ok) setup();
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); }); cv.addEventListener('webglcontextrestored', () => { cache.clear(); setup(); setup.again?.(); }); export const whenBack = f => { setup.again = f; };

// the pictures come in bundles: one per kind of piece, and a small one that holds just the first look
const packs = new Map(), pack = n => { let p = packs.get(n); if (!p) { p = fetch(V + n + '.json').then(r => { if (!r.ok) throw Error(n); return r.json(); }); p.catch(() => packs.delete(n)); packs.set(n, p); } return p; };
async function bytes(name) { const slot = name.startsWith('room_') ? 'room' : name.split('_')[0], b = (await pack(!packs.has(slot) && data.start.includes(name) ? 'start' : slot))[name]; if (!b) throw Error(name); const s = atob(b), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Blob([a], { type: 'image/webp' }); }
const cache = new Map(); let turn = 0; // name -> { promise, tex, used }
function get(name, one) {
  let c = cache.get(name); if (c) { c.used = ++turn; return c; } c = { used: ++turn }; cache.set(name, c);
  c.promise = (async () => { const im = await createImageBitmap(await bytes(name), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); if (one) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, im); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, im); para(); if (one && /_m$/.test(name)) c.alpha = alpha(im, data[key(name)]); im.close(); c.tex = t; return c; })().catch(e => { cache.delete(name); throw e; }); return c;
}
const key = n => n.replace(/_m$/, '').replace('_', '/');
function alpha(im, m) { const w = Math.ceil(im.width / 4), h = Math.ceil(im.height / m.n / 4), c = new OffscreenCanvas(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, im.width, im.height / m.n, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data, a = new Uint8Array(w * h); for (let i = 0; i < a.length; i++) a[i] = d[i * 4]; return { w, h, a }; }
function tidy(mine) { if (cache.size > 190) for (const [k, c] of [...cache].filter(e => !mine.has(e[0])).sort((a, b) => a[1].used - b[1].used).slice(0, cache.size - 150)) if (c.tex) { gl.deleteTexture(c.tex); cache.delete(k); } }

// what the picture needs, from back to front
function layers(st) {
  const list = [{ v: 'room/base', f: alts['room/base:' + st.floor] ? 'room_base__' + st.floor : '', pat: alts['room/base:' + st.paper] ? 'room_base__' + st.paper : '', patM: alts['room/base:' + st.paper]?.m, c: [st.walls, st.walls, st.walls] }];
  for (const s of ORDER) {
    const k = st.use[s], v = s + '/' + k; if (!k || !data[v]) continue; const parts = SLOTS[s].of[k][1], al = ALTS[s]?.on.includes(k) && st.alt[s], q = al && alts[v + ':' + al]; let c = [0, 1].map(i => parts[i] ? colour(st, s, parts[i][1], parts[i][2]) : SWATCH0); while (c.length < 3) c.push(c[0] || SWATCH0);
    list.push({ slot: s, v, f: q?.k === 'f' ? file(v) + '__' + al : '', pat: q?.k === 'm' ? file(v) + '__' + al : '', patM: q?.k === 'm' && q.m, c });
  }
  return list;
}
const SWATCH0 = '#d6c2a1';
const files = l => { const f = file(l.v), m = data[l.v]; return { gray: f + '_m', dl: f + '_dl', dg: f + '_dg', el: f + '_el', eg: f + '_eg', fx: l.f || (m.f ? f + '_f' : ''), pat: l.pat }; };
export async function load(st) { const need = layers(st).flatMap(l => Object.entries(files(l)).filter(e => e[1]).map(([k, n]) => get(n, k === 'gray' || k === 'pat').promise)); await Promise.all(need); const mine = new Set(layers(st).flatMap(l => Object.values(files(l)))); tidy(mine); }
export const warm = st => load(st).catch(() => { });
export let view = [0, 0, 1, 1]; export const setView = v => { view = v; };
const lum = c => c[0] * .2126 + c[1] * .7152 + c[2] * .0722;
export function draw(st, t) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, W, H); gl.useProgram(A.p); gl.disable(gl.BLEND); const u = A.u; gl.uniform1f(u.t, t); const metal = (METALS.find(x => x[0] === st.metal) || METALS[0])[3];
  for (const l of layers(st)) {
    const m = data[l.v], f = files(l), T = Object.fromEntries(Object.entries(f).map(([k, n]) => [k, n && cache.get(n)])); if (Object.entries(f).some(([k, n]) => n && !T[k]?.tex)) continue;
    ['gray', 'pat', 'dl', 'dg', 'el', 'eg', 'fx'].forEach((k, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, (T[k] || T.gray).tex); gl.uniform1i(u[k], i); if (T[k]) T[k].used = ++turn; });
    const base = l.v === 'room/base', use = l.pat ? l.patM : m.m; let i = l.pat ? 0 : base ? 1 : 3; const slot = use.map(x => x ? i++ : -1), pn = l.pat ? use.filter(Boolean).length : 1; let ms = -1, ws = -1; if (m.k) { ms = slot[2]; slot[2] = -1; } if (m.w) { ws = slot[1]; slot[1] = -1; } gl.uniform1f(u.ms, ms); gl.uniform1f(u.ws, ws); gl.uniform3f(u.metal, ...metal); gl.uniform3f(u.wall, ...rgb(st.walls));
    gl.uniform4f(u.crop, ...m.crop); gl.uniform4f(u.scale, m.d[0], m.d[1], m.e[0], m.e[1]); gl.uniform1f(u.n, m.n); gl.uniform1f(u.pn, pn); gl.uniform1f(u.ph, m.crop[3] - m.crop[1]); gl.uniform1f(u.base, base ? 1 : 0); gl.uniform1f(u.hasF, f.fx ? 1 : 0); gl.uniform1f(u.usePat, l.pat ? 1 : 0); gl.uniform3f(u.slot, ...slot); l.c.slice(0, 3).forEach((c, j) => gl.uniform3f(u['c' + j], ...rgb(c)));
    if (base) gl.disable(gl.BLEND); else { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.SRC_ALPHA); } gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  // walls throw a little of their colour and brightness back into the room
  const w = rgb(st.walls), b = rgb(colour(st, 'tile', SLOTS.tile.of[st.use.tile]?.[1][0][1] || 'tile', 'tile')), k = [0, 1, 2].map(i => 1 + .30 * ((w[i] * .7 + b[i] * .3) / .78 - 1)), e = .93 * (1 - t) + 1.75 * t, wb = [1.0 * (1 - t) + .93 * t, 1, .99 * (1 - t) + 1.1 * t];
  gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(B.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, target); gl.uniform1i(B.u.s, 0); gl.uniform4f(B.u.view, ...view); gl.uniform3f(B.u.gain, ...k.map((x, i) => x * e * wb[i])); gl.uniform1f(B.u.t, t); gl.uniform2f(B.u.px, 1 / W, 1 / H); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
// which piece is at this place (0..1)?
export function pick(st, x, y) { x *= W; y *= H; for (const l of layers(st).reverse()) { if (!l.slot) break; const m = data[l.v].crop, a = cache.get(file(l.v) + '_m')?.alpha; if (!a || x < m[0] || y < m[1] || x >= m[2] || y >= m[3]) continue; const i = Math.floor((x - m[0]) / 4), j = Math.floor((y - m[1]) / 4); if (a.a[Math.min(j, a.h - 1) * a.w + Math.min(i, a.w - 1)] > 90) return l.slot; } return y > 695 ? 'floor' : x > 1195 && y > 40 && y < 410 ? 'window' : 'walls'; }
export function resize(w, h) { if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }
