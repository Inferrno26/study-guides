// What the visitor is doing right now, shared by all files.
export const S = { floor: 2, mode: 'walk', edit: false, unlock: false, paint: false, cmp: false, cmpRef: 'coastal/0', evening: false, x: 5.9, z: 0, yaw: Math.PI / 2, pitch: -.05 };
export const orbit = { th: -.6, ph: .95, r: innerWidth < 600 ? 44 : 26, tx: 0, tz: 0 };
export const plan = { zoom: 1 };
export const $ = id => document.getElementById(id);
const heard = {};
export const on = (name, fn) => (heard[name] ||= []).push(fn);
export const tell = (name, ...a) => { wake(); (heard[name] || []).forEach(f => f(...a)); };
// The picture is only drawn while something is happening, which saves a phone's battery. Call wake() after changing what is on screen.
export const awake = { until: 0 };
export const wake = (ms = 400) => awake.until = Math.max(awake.until, performance.now() + ms);
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
