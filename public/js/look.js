// Tapping while you look around: tap the floor to walk there, a door to go through it, an object to change it.
import * as THREE from './three.js';
import { S, $, tell } from './state.js';
import { CATALOGUE } from './objects/index.js';
import { goTo } from './controls.js';
import { LIFT, liftSpot, wayOut } from './objects/building.js';

const ray = new THREE.Raycaster(), ring = new THREE.Mesh(new THREE.RingGeometry(.16, .22, 40), new THREE.MeshBasicMaterial({ color: '#ff5a1f', transparent: true, opacity: .9, depthTest: false }));
ring.rotation.x = -Math.PI / 2; ring.visible = false; ring.renderOrder = 8;
let F = null, timer; export const setup = scene => scene.add(ring); export function useFloor(f) { F = f; hide(); }
const hide = () => $('pick').classList.remove('on');
export const arrived = () => ring.visible = false;

export function tap(e, cam, onlyWalk) {
  hide(); const b = $('view').getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam);
  const flat = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
  if (S.mode !== 'walk') { if (!onlyWalk && !S.cmp && flat && (F.roomIn(flat.x, flat.z) >= 0 || F.outside(flat.x, flat.z))) { const p = nearFree(flat); if (p) { S.x = p.x; S.z = p.z; S.yaw = openView(p); S.pitch = -.1; tell('walkIn'); } } return; }
  const hits = ray.intersectObjects([F.batch || F.separate, F.live], true).filter(h => h.object.material !== undefined && !h.object.material.transparent), h = hits[0];
  // The first door or balcony door the tap goes through, so an open door counts as well.
  let door = null, near = 1e9; const o0 = ray.ray.origin, dir = ray.ray.direction;
  if (lift(o0, dir, h)) return;
  for (const d of F.objects.values()) { if (d.type !== 'door' && !wayOut(d)) continue; const a = d.r * Math.PI / 180, nx = -Math.sin(a), nz = Math.cos(a), t = ((d.x - o0.x) * nx + (d.z - o0.z) * nz) / (dir.x * nx + dir.z * nz); if (!(t > 0) || t >= near) continue; const q = o0.clone().addScaledVector(dir, t); if (Math.abs((q.x - d.x) * Math.cos(a) + (q.z - d.z) * Math.sin(a)) < d.w / 2 && q.y > 0 && q.y < 2.35) { near = t; door = d; } }
  const floorNext = flat && (!h || flat.distanceTo(o0) < h.distance + .03);
  if (floorNext) { const p = nearFree(flat); if (p && Math.hypot(p.x - S.x, p.z - S.z) < 15 && walkTo(p)) return; }
  const o = h && F.itemAt(h.point); if (o?.type === 'door') door = o; // its open leaf counts too
  if (door && (o === door || !h || near < h.distance + .15)) { const a = door.r * Math.PI / 180, n = [-Math.sin(a), Math.cos(a)], side = (S.x - door.x) * n[0] + (S.z - door.z) * n[1] > 0 ? -1 : 1; for (const d of [.8, .6, 1, .45, .35]) { const k = wayOut(door)?.x || 0, p = { x: door.x + Math.cos(a) * k + n[0] * d * side, z: door.z + Math.sin(a) * k + n[1] * d * side }; if (F.free(p.x, p.z) && walkTo(p)) return; } return; }
  if (floorNext || !h) return; if (!o) return;
  if (o.type === 'column' && o.check) return tell('note', 'Old column that is missing from the architect’s plan. Check it on site.');
  if (onlyWalk || ['wall', 'stairs', 'tiles', 'column', 'railing'].includes(o.type)) return;
  $('pick').textContent = `Change: ${CATALOGUE[o.type].label.toLowerCase()}`; $('pick').dataset.id = o.id; $('pick').dataset.lift = ''; $('pick').classList.add('on'); clearTimeout(timer); timer = setTimeout(hide, 9000);
}
function lift(from, dir, h) { // the buttons beside the lift, or its doors
  const o = [...F.objects.values()].find(q => q.type === 'stairs'); if (!o || dir.x >= 0) return false; const s = liftSpot(o), t = (s.x - from.x) / dir.x; if (t < 0 || (h && h.distance < t - .15)) return false;
  const y = from.y + dir.y * t, z = from.z + dir.z * t, up = (LIFT.y - y) / LIFT.step; // a little room around the buttons, for thumbs
  if (Math.abs(z - s.z) < .16 && Math.abs(up) < 2.3) { tell('lift', LIFT.floors[Math.max(0, Math.min(2, Math.round(up) + 1))]); return true; }
  if (Math.abs(z - s.mz) < .5 && y > 0 && y < 2.25) { const n = S.floor === 2 ? 3 : 2; $('pick').textContent = `Take the lift to floor ${n}`; $('pick').dataset.id = ''; $('pick').dataset.lift = n; $('pick').classList.add('on'); clearTimeout(timer); timer = setTimeout(hide, 9000); return true; }
  return false;
}
function walkTo(p) { const way = route(p); if (!way) return false; ring.position.set(p.x, .03, p.z); ring.visible = true; goTo(way); return true; }
// Shortest way around walls and furniture, on a 10 cm grid, then with the needless corners taken out.
function route(to) {
  const g = .1, key = (i, k) => i * 4096 + k, seen = new Map([[key(0, 0), null]]), goal = [Math.round((to.x - S.x) / g), Math.round((to.z - S.z) / g)], at = (i, k) => ({ x: S.x + i * g, z: S.z + k * g }), h = (i, k) => Math.hypot(goal[0] - i, goal[1] - k), buckets = [], cost = new Map([[key(0, 0), 0]]);
  const add = (n, f) => (buckets[Math.floor(f)] ||= []).push(n); add([0, 0], h(0, 0)); let end = null, count = 0;
  for (let b = 0; b < 400 && !end; b++) while (buckets[b]?.length) {
    const [i, k] = buckets[b].pop(); if (++count > 9000) return null; if (Math.abs(i - goal[0]) < 2 && Math.abs(k - goal[1]) < 2) { end = [i, k]; break; }
    for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const n = [i + u, k + v], c = cost.get(key(i, k)) + Math.hypot(u, v), id = key(...n); if (cost.has(id) && cost.get(id) <= c + 1e-6) continue; const p = at(...n); if (!F.free(p.x, p.z)) continue; cost.set(id, c); seen.set(id, [i, k]); add(n, Math.max(b, c + h(...n))); }
  }
  if (!end) return null; const pts = [to]; for (let n = end; n; n = seen.get(key(...n))) pts.push(at(...n)); pts.reverse();
  const clear = (a, b) => { const d = Math.hypot(b.x - a.x, b.z - a.z), m = Math.ceil(d / .05); for (let i = 1; i < m; i++) if (!F.free(a.x + (b.x - a.x) * i / m, a.z + (b.z - a.z) * i / m)) return false; return true; };
  const out = []; for (let i = 0; i < pts.length - 1;) { let j = pts.length - 1; while (j > i + 1 && !clear(pts[i], pts[j])) j--; out.push(pts[j]); i = j; } return out;
}
function openView(p) { let best = 0, far = 0; for (let i = 0; i < 24; i++) { const y = i * Math.PI / 12; let d = 0; while (d < 8 && F.gap(p.x - Math.sin(y) * d, p.z - Math.cos(y) * d) > .02) d += .1; if (d > far) { far = d; best = y; } } return best; } // look towards the open side, not at a wall
function nearFree(p) { if (F.free(p.x, p.z)) return p; for (let r = .1; r < .8; r += .1) for (let i = 0; i < 12; i++) { const x = p.x + Math.cos(i / 6 * Math.PI) * r, z = p.z + Math.sin(i / 6 * Math.PI) * r; if (F.free(x, z)) return { x, z }; } return null; }
$('pick').addEventListener('click', () => { hide(); const d = $('pick').dataset; if (d.lift) tell('lift', +d.lift); else tell('change', d.id); });
