import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/*
  Builder: geometrileri malzemeye ve bölgeye göre birleştirir, prefab'ları instance'lar,
  çarpışma kutularını ve lamba konumlarını toplar.
  Kutularda (x, y, z) = TABAN merkezi. Kutu UV'leri metre cinsindendir.
*/
const V = new THREE.Vector3();

function clean(g) {
  g = g.clone();
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
  g.morphAttributes = {};
  const n = g.attributes.position.count;
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  if (!g.index) g.setIndex([...Array(n).keys()]);
  g.clearGroups();
  return g;
}

function metricUV(g, ox = 0, oy = 0, oz = 0) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + ox, y = p.getY(i) + oy, z = p.getZ(i) + oz;
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    if (ay >= ax && ay >= az) uv.setXY(i, x, z);
    else if (ax >= az) uv.setXY(i, z, y);
    else uv.setXY(i, x, y);
  }
  return g;
}

export class Builder {
  constructor(defs = new Map()) {
    this.defs = defs;             // ad -> kurucu fonksiyon
    this.m = new THREE.Matrix4();
    this.zoneName = 'main';
    this.buckets = new Map();     // bölge -> malzeme -> [geometri]
    this.seats = [];
    this.colliders = [];          // {x0,x1,y0,y1,z0,z1}
    this.lamps = [];              // {pos,color,intensity,distance}
    this.instances = new Map();
    this.nested = false;
  }
  zone(name) { this.zoneName = name; return this; }

  // yerel koordinat sistemi
  at(x, y, z, ry, fn, s = 1) {
    const old = this.m;
    this.m = old.clone().multiply(new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry || 0), new THREE.Vector3(s, s, s)));
    fn(this);
    this.m = old;
    return this;
  }

  _push(mat, g) {
    if (!mat) throw new Error('Builder: malzeme tanımsız');
    let z = this.buckets.get(this.zoneName);
    if (!z) this.buckets.set(this.zoneName, z = new Map());
    let l = z.get(mat);
    if (!l) z.set(mat, l = []);
    l.push(g);
  }

  // herhangi bir geometri; (x,y,z) geometrinin orijini
  geo(mat, geometry, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
    const g = clean(geometry);
    const sc = Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), sc));
    g.applyMatrix4(this.m);
    this._push(mat, g);
    return this;
  }

  // kutu: taban merkezi x,y,z. opts: {solid, rx, ry, rz}
  box(mat, w, h, d, x, y, z, o = {}) {
    const g = metricUV(new THREE.BoxGeometry(w, h, d), x, y + h / 2, z);
    this.geo(mat, g, x, y + h / 2, z, o.rx, o.ry, o.rz);
    if (o.solid) this.collide(x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2);
    return this;
  }
  // yuvarlatılmış kutu (minder, koltuk)
  soft(mat, w, h, d, x, y, z, r = 0.05, o = {}) {
    const g = metricUV(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)));
    this.geo(mat, g, x, y + h / 2, z, o.rx, o.ry, o.rz);
    if (o.solid) this.collide(x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2);
    return this;
  }
  // aralıkla kutu (mimari): varsayılan katı
  slab(mat, x0, x1, y0, y1, z0, z1, solid = true) {
    return this.box(mat, x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2, { solid });
  }
  // silindir: taban merkezi
  cyl(mat, rTop, rBot, h, x, y, z, seg = 16, o = {}) {
    const g = new THREE.CylinderGeometry(rTop, rBot, h, seg, 1, !!o.open);
    const uv = g.attributes.uv, c = Math.PI * 2 * Math.max(rTop, rBot);
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * c, uv.getY(i) * h);
    this.geo(mat, g, x, y + h / 2, z, o.rx, o.ry, o.rz);
    if (o.solid) { const r = Math.max(rTop, rBot) * 0.85; this.collide(x - r, x + r, y, y + h, z - r, z + r); }
    return this;
  }
  // iki nokta arasında çubuk
  rod(mat, a, b, r = 0.02, seg = 8) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
    const g = new THREE.CylinderGeometry(r, r, len, seg);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    const c = A.add(B).multiplyScalar(0.5);
    return this.geo(mat, g, c.x, c.y, c.z);
  }
  // 0..1 UV'li düzlem (tabela, tablo); MERKEZ x,y,z, ön yüz +Z
  quad(mat, w, h, x, y, z, ry = 0, rx = 0) { return this.geo(mat, new THREE.PlaneGeometry(w, h), x, y, z, rx, ry, 0); }
  // yuvarlak profil: [[yarıçap, y], ...]
  lathe(mat, pts, x, y, z, seg = 24) {
    return this.geo(mat, new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg), x, y, z);
  }

  collide(x0, x1, y0, y1, z0, z1) {
    const b = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity, z0: Infinity, z1: -Infinity };
    for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) {
      V.set(x, y, z).applyMatrix4(this.m);
      b.x0 = Math.min(b.x0, V.x); b.x1 = Math.max(b.x1, V.x);
      b.y0 = Math.min(b.y0, V.y); b.y1 = Math.max(b.y1, V.y);
      b.z0 = Math.min(b.z0, V.z); b.z1 = Math.max(b.z1, V.z);
    }
    this.colliders.push(b);
    return b;
  }
  lamp(x, y, z, color = 0xffd9a0, intensity = 8, distance = 9) {
    this.lamps.push({ pos: new THREE.Vector3(x, y, z).applyMatrix4(this.m), color: new THREE.Color(color), intensity, distance });
    return this;
  }

  // prefab tanımı ve yerleştirme (GPU instancing)
  seat(height, x=0, z=0) {
    const pos = new THREE.Vector3(x,0,z).applyMatrix4(this.m);
    const e = this.m.elements;
    this.seats.push({x:pos.x,y:pos.y,z:pos.z,height:height*e[5],yaw:Math.atan2(e[8],e[10])});
  }
  define(name, fn) { this.defs.set(name, fn); return this; }
  place(name, x, y, z, ry = 0, s = 1) {
    const fn = this.defs.get(name);
    if (!fn) throw new Error('Prefab yok: ' + name);
    if (this.nested) return this.at(x, y, z, ry, fn, s);
    this.at(x, y, z, ry, () => {
      // bahçe 40 m'lik parçalara bölünür: görüş dışındakiler çizilmez
      const chunk = this.zoneName.startsWith('garden') ? '|' + Math.floor(this.m.elements[12] / 40) + ',' + Math.floor(this.m.elements[14] / 40) : '';
      const key = name + '|' + this.zoneName + chunk;
      let e = this.instances.get(key);
      if (!e) this.instances.set(key, e = { name, zone: this.zoneName, mats: [] });
      e.mats.push(this.m.clone());
      const t = this._template(name);
      for (const seat of t.seats) this.at(seat.x,seat.y,seat.z,seat.yaw,()=>this.seat(seat.height));
      for (const c of t.colliders) this.collide(c.x0, c.x1, c.y0, c.y1, c.z0, c.z1);
      for (const l of t.lamps) this.lamp(l.pos.x, l.pos.y, l.pos.z, l.color, l.intensity, l.distance);
    }, s);
    return this;
  }
  _template(name) {
    this._t ??= new Map();
    let t = this._t.get(name);
    if (!t) {
      const b = new Builder(this.defs);
      b.nested = true;
      this.defs.get(name)(b);
      t = { seats:b.seats, colliders: b.colliders, lamps: b.lamps, parts: [...(b.buckets.get('main') || [])].map(([mat, gs]) => ({ mat, geo: mergeGeometries(gs) })) };
      this._t.set(name, t);
    }
    return t;
  }

  // her şeyi sahneye yaz
  build(scene) {
    const setup = (mesh, mat) => {
      mesh.castShadow = mat.userData.cast !== false && !mat.transparent;
      mesh.receiveShadow = true;
      scene.add(mesh);
    };
    for (const [zone, mats] of this.buckets) for (const [mat, gs] of mats) {
      const mesh = new THREE.Mesh(mergeGeometries(gs), mat);
      mesh.name = zone;
      setup(mesh, mat);
    }
    for (const { name, zone, mats } of this.instances.values()) for (const p of this._template(name).parts) {
      const im = new THREE.InstancedMesh(p.geo, p.mat, mats.length);
      mats.forEach((m, i) => im.setMatrixAt(i, m));
      im.name = zone + ':' + name;
      im.computeBoundingSphere();
      setup(im, p.mat);
    }
    this.buckets.clear(); this.instances.clear();
  }
}
