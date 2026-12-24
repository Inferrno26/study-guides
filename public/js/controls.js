// Mouse, touch and keyboard: walking, turning the dollhouse, moving the plan.
import { S, $, orbit, plan, tell } from './state.js';
import * as editor from './editor.js';
import { tap } from './colours.js';
import * as look from './look.js';

const keys = {}, fingers = new Map(), start = { x: 0, y: 0, still: false }, view = $('view'); let path = [], stuck = 0, pinch = 0, joyId = null, jx = 0, jz = 0, camera = () => null, held = null;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const useCamera = f => camera = f;
export const goTo = points => { path = points; stuck = 0; }; // walk there by itself

addEventListener('keydown', e => { if (e.target.closest('input,textarea')) return; if (editor.keyDown(e)) return; keys[e.code] = true; if (e.code === 'Escape') tell('closeSheets'); });
addEventListener('keyup', e => keys[e.code] = false); addEventListener('blur', () => Object.keys(keys).forEach(k => keys[k] = false));
view.addEventListener('pointerdown', e => {
  document.activeElement?.blur?.(); view.setPointerCapture(e.pointerId); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); Object.assign(start, { x: e.clientX, y: e.clientY, still: fingers.size === 1 });
  if (fingers.size === 2) { const [a, b] = [...fingers.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); if (held !== null) { editor.up(); held = null; } } else if (editor.down(e, camera())) held = e.pointerId;
});
view.addEventListener('pointermove', e => {
  const p = fingers.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) start.still = false;
  if (fingers.size === 2) { const [a, b] = [...fingers.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) zoom(pinch / d); pinch = d; return; }
  editor.move(e, camera()); if (held !== null) return;
  if (S.mode === 'walk') { S.yaw -= dx * .005; S.pitch = clamp(S.pitch - dy * .005, -1.2, 1.2); }
  else if (S.mode === 'orbit') { orbit.th -= dx * .006; orbit.ph = clamp(orbit.ph - dy * .005, .15, 1.45); }
  else { const s = 24 / plan.zoom / innerHeight; orbit.tx -= dx * s; orbit.tz -= dy * s; }
});
const up = e => { if (!fingers.delete(e.pointerId)) return; if (fingers.size < 2) pinch = 0; if (fingers.size) return; const had = editor.chosenId(); editor.up(); held = null; if (!start.still || e.type !== 'pointerup') return;
  if (S.paint) tap(e, camera()); else if (!S.edit) look.tap(e, camera()); else if (!had && !editor.chosenId()) look.tap(e, camera(), true); };
view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
view.addEventListener('wheel', e => { e.preventDefault(); zoom(1 + e.deltaY * .001); }, { passive: false });
export function zoom(k) { if (S.mode === 'orbit') orbit.r = clamp(orbit.r * k, 6, 60); if (S.mode === 'plan') plan.zoom = clamp(plan.zoom / k, .6, 6); }

const joy = $('joy'), knob = $('knob');
const steer = e => { const r = joy.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } jx = x; jz = y; knob.style.transform = `translate(${x * 34}px,${y * 34}px)`; };
joy.addEventListener('pointerdown', e => { joyId = e.pointerId; joy.setPointerCapture(e.pointerId); steer(e); }); joy.addEventListener('pointermove', e => { if (e.pointerId === joyId) steer(e); });
const letGo = e => { if (e.pointerId === joyId) { joyId = null; jx = jz = 0; knob.style.transform = ''; } }; joy.addEventListener('pointerup', letGo); joy.addEventListener('pointercancel', letGo);

export function walk(dt, floor) {
  let f = -jz, s = jx; if (keys.KeyW || keys.ArrowUp) f++; if (keys.KeyS || keys.ArrowDown) f--; if (keys.KeyD) s++; if (keys.KeyA) s--; if (keys.ArrowLeft) S.yaw += 1.8 * dt; if (keys.ArrowRight) S.yaw -= 1.8 * dt;
  if (f || s) path = []; else if (path.length) return follow(dt, floor); else { look.arrived(); return; }
  look.arrived(); const v = (keys.ShiftLeft ? 3 : 1.7) * dt / Math.max(1, Math.hypot(f, s)), sin = Math.sin(S.yaw), cos = Math.cos(S.yaw), mx = (-sin * f + cos * s) * v, mz = (-cos * f - sin * s) * v;
  const ok = (x, z) => floor.free(x, z) || floor.gap(x, z) > floor.gap(S.x, S.z); // never stuck, even if a wall was moved onto you
  if (ok(S.x + mx, S.z + mz)) { S.x += mx; S.z += mz; } else if (ok(S.x + mx, S.z)) S.x += mx; else if (ok(S.x, S.z + mz)) S.z += mz;
}
function follow(dt, floor) {
  const p = path[0], dx = p.x - S.x, dz = p.z - S.z, d = Math.hypot(dx, dz); if (d < .06) { path.shift(); stuck = 0; return; }
  const v = Math.min(d, Math.min(3.2, .8 + d * 1.6) * dt), x0 = S.x, z0 = S.z, mx = dx / d * v, mz = dz / d * v, ok = (x, z) => floor.gap(x, z) > .12 || floor.gap(x, z) > floor.gap(S.x, S.z);
  if (ok(S.x + mx, S.z + mz)) { S.x += mx; S.z += mz; } else if (ok(S.x + mx, S.z)) S.x += mx; else if (ok(S.x, S.z + mz)) S.z += mz;
  stuck = Math.hypot(S.x - x0, S.z - z0) < v * .4 ? stuck + dt : 0; if (stuck > .5) path = [];
}
