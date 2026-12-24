// Small kit for drawing objects out of simple shapes. All sizes are in metres; y is up.
import * as THREE from './three.js';
import { material } from './materials.js';

const E = new THREE.Euler(), Q = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1);
const matrix = (x, y, z, o = {}) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(o.rx || 0, o.ry || 0, o.rz || 0)), ONE);

function boxGeo(w, h, d, r) {
  if (r) { // rounded edges, for cushions and mattresses
    r = Math.min(r, w / 2, h / 2, d / 2);
    const g = new THREE.BoxGeometry(1, 1, 1, 5, 5, 5), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); const s = [Math.sign(v.x), Math.sign(v.y), Math.sign(v.z)]; v.normalize();
      n.setXYZ(i, v.x, v.y, v.z);
      p.setXYZ(i, s[0] * (w / 2 - r) + v.x * r, s[1] * (h / 2 - r) + v.y * r, s[2] * (d / 2 - r) + v.z * r);
      uv.setXY(i, uv.getX(i) * Math.max(w, d), uv.getY(i) * Math.max(h, Math.min(w, d)));
    }
    return g;
  }
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, size = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let i = 0; i < 24; i++) { const [a, b] = size[i >> 2]; uv.setXY(i, uv.getX(i) * a, uv.getY(i) * b); }
  return g;
}

export class Kit {
  constructor() { this.parts = []; }
  add(material, geo, x = 0, y = 0, z = 0, o) { geo.applyMatrix4(matrix(x, y, z, o)); this.parts.push({ material, geo }); return this; }
  // box: centre x,y,z and size w,h,d. Options: round (edge radius), rx, ry, rz (turn, in radians)
  box(material, x, y, z, w, h, d, o = {}) { return this.add(material, boxGeo(w, h, d, o.round), x, y, z, o); }
  // cyl: centre, radius, height. Options: top (radius at the top), sides, rx, rz
  cyl(material, x, y, z, r, h, o = {}) { return this.add(material, new THREE.CylinderGeometry(o.top ?? r, r, h, o.sides || 18), x, y, z, o); }
  ball(material, x, y, z, r, o = {}) { const g = new THREE.SphereGeometry(r, 16, 10); g.scale(o.sx || 1, o.sy || 1, o.sz || 1); return this.add(material, g, x, y, z, o); }
  ring(material, x, y, z, r, thick, o = {}) { return this.add(material, new THREE.TorusGeometry(r, thick, 8, 28), x, y, z, o); }
  // flat polygon on the floor, from [x, z] points
  flat(material, points, y) { const g = new THREE.ShapeGeometry(new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, -z)))); return this.add(material, g, 0, y, 0, { rx: -Math.PI / 2 }); }
}

// Joins many shapes into one mesh per material, so phones can draw a whole floor quickly.
export function merge(parts) {
  const by = {};
  for (const p of parts) (by[p.material] ||= []).push(p);
  const group = new THREE.Group();
  for (const [name, list] of Object.entries(by)) {
    let nv = 0, ni = 0;
    for (const { geo } of list) { nv += geo.attributes.position.count; ni += geo.index ? geo.index.count : geo.attributes.position.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint32Array(ni);
    let v = 0, i = 0;
    for (const { geo, matrix: m } of list) {
      const g = m ? geo.clone().applyMatrix4(m) : geo, c = g.attributes.position.count;
      pos.set(g.attributes.position.array, v * 3); nor.set(g.attributes.normal.array, v * 3); uv.set(g.attributes.uv.array, v * 2);
      if (g.index) for (let k = 0; k < g.index.count; k++) idx[i++] = g.index.array[k] + v; else for (let k = 0; k < c; k++) idx[i++] = v + k;
      v += c;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    const mesh = new THREE.Mesh(g, material(name)), base = name.split('|')[0];
    mesh.castShadow = !['glass', 'rug', 'tile', 'floor', 'shade', 'outside'].includes(base); mesh.receiveShadow = true;
    mesh.renderOrder = base === 'glass' ? 2 : base === 'wall' ? -2 : ['outside', 'accent', 'tile'].includes(base) ? -1 : 0; // walls first: what they hide then costs nothing
    mesh.userData.part = base;
    group.add(mesh);
  }
  return group;
}
