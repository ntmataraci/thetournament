import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { heightAt } from './layout.js';

// Kemiklerden iskelet; her duruş tek parça ağa birleştirilir. pose: 'sit' (sandalyede) ya da 'lie' (sırtüstü)
const PI = Math.PI;
function limb(len, r) { // uçları boğumlu kemik, yukarıdan aşağı uzanır
  return [new THREE.CylinderGeometry(r, r, len, 7).translate(0, -len / 2, 0), new THREE.SphereGeometry(r * 1.75, 8, 6).translate(0, -.01, 0), new THREE.SphereGeometry(r * 1.6, 8, 6).translate(0, -len + .01, 0)];
}
export function skeletonGeometry(pose = 'sit', seed = 0) {
  const pale = [], dark = [], root = new THREE.Group(), rnd = k => { const s = Math.sin((seed + 1) * 37.7 + k * 91.3) * 4375.5; return (s - Math.floor(s)) * 2 - 1; };
  const joint = (parent, x, y, z, rx = 0, ry = 0, rz = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(rx, ry, rz); parent.add(g); return g; };
  const put = (g, geos, list = pale) => { for (const geo of [geos].flat()) list.push([geo, g]); };
  const sit = pose === 'sit', hip = joint(root, 0, sit ? .54 : .1, sit ? -.05 : 0, sit ? 0 : -PI / 2 + .04, 0, sit ? 0 : .06 * rnd(1));
  put(hip, [new THREE.TorusGeometry(.105, .03, 7, 18).rotateX(PI / 2.4).scale(1.25, 1, .85), new THREE.SphereGeometry(.055, 10, 7).translate(0, .02, -.06)]);
  const back = joint(hip, 0, .04, -.03, sit ? .1 + .08 * rnd(2) : 0, 0, .07 * rnd(3));
  for (let i = 0; i < 13; i++) put(back, new THREE.CylinderGeometry(.021, .025, .029, 8).translate(0, .03 + i * .04, 0));
  for (let i = 0; i < 7; i++) { const w = [.1, .125, .14, .147, .145, .135, .115][6 - i]; if (i === 1 && seed % 3 === 1) continue; put(back, new THREE.TorusGeometry(w, .0085, 5, 22, PI * 1.72).rotateZ(PI / 2 + PI * .14).rotateX(PI / 2).scale(1.05, 1, .82).rotateX(.22).translate(0, .23 + i * .045, w * .62)); }
  put(back, new THREE.BoxGeometry(.03, .2, .014).translate(0, .36, .175));
  const neck = joint(back, 0, .55, 0, sit ? .42 + .3 * rnd(4) : -.12, sit ? .3 * rnd(5) : .75 * rnd(5), sit ? .3 * rnd(6) : 0);
  for (let i = 0; i < 3; i++) put(neck, new THREE.CylinderGeometry(.017, .019, .026, 7).translate(0, .015 + i * .032, 0));
  const skull = joint(neck, 0, .19, .02);
  put(skull, [new THREE.SphereGeometry(.092, 18, 14).scale(.88, 1, 1.12), new THREE.BoxGeometry(.088, .06, .06, 3, 2, 2).translate(0, -.065, .06), new THREE.SphereGeometry(.03, 8, 6).scale(1.9, .55, .7).translate(0, -.012, .09)]);
  const jaw = joint(skull, 0, -.075, .02, .2 + .22 * Math.abs(rnd(7))); put(jaw, [new THREE.TorusGeometry(.044, .0125, 6, 12, PI).rotateX(PI / 2).scale(1, 1, 1.5).translate(0, -.03, .02), ...[-1, 1].map(s => new THREE.BoxGeometry(.012, .055, .02).translate(s * .046, -.008, .012))]);
  for (let i = -3; i <= 3; i++) { put(skull, new THREE.BoxGeometry(.0095, .017, .008).translate(i * .0118, -.099, .088)); put(jaw, new THREE.BoxGeometry(.0095, .015, .008).translate(i * .0118, -.017, .083 - Math.abs(i) * .003)); }
  put(skull, [...[-1, 1].map(s => new THREE.SphereGeometry(.0255, 12, 8).scale(1, 1.05, .55).translate(s * .035, .004, .094)), new THREE.ConeGeometry(.0125, .032, 3).translate(0, -.037, .103), new THREE.BoxGeometry(.08, .012, .01).translate(0, -.11, .078)], dark);
  for (const s of [-1, 1]) {
    put(back, limb(.17, .0095).map(g => g.rotateZ(s * (PI / 2 - .12)).translate(s * .01, .505, .045))); put(back, new THREE.ConeGeometry(.055, .13, 3).rotateX(PI).scale(1, 1, .25).translate(s * .1, .43, -.085));
    const sh = sit ? joint(back, s * .18, .49, 0, .5, 0, s * .1) : joint(back, s * .18, .49, 0, -.05, 0, s * (.35 + .5 * Math.abs(rnd(8 + s)))); put(sh, limb(.29, .0145));
    const el = joint(sh, 0, -.29, 0, sit ? -.1 : -.1, 0, sit ? -s * .55 : s * .5 * rnd(10 + s)); put(el, limb(.25, .01).map(g => g.translate(.012, 0, 0))); put(el, limb(.25, .008).map(g => g.translate(-.012, 0, 0)));
    for (let f = -2; f <= 2; f++) put(el, limb(f === -2 ? .09 : .15 - Math.abs(f) * .012, .0052).map(g => g.rotateZ(f * .16).translate(f * .008, -.25, 0)));
    const th = joint(hip, s * .1, -.02, .01, sit ? -PI / 2 + .07 : .05 * rnd(12 + s), 0, s * (sit ? .13 : .1 + .12 * Math.abs(rnd(13 + s)))); put(th, limb(.42, .019));
    const kn = joint(th, 0, -.42, 0, sit ? PI / 2 - .05 + .12 * rnd(14 + s) : .12); put(kn, new THREE.SphereGeometry(.026, 8, 6).translate(0, 0, .022)); put(kn, limb(.4, .015)); put(kn, limb(.38, .007).map(g => g.translate(s * .026, 0, -.008)));
    for (let f = -1.5; f <= 1.5; f++) put(kn, limb(.17, .008).map(g => g.rotateX(-PI / 2 + .12).rotateY(f * .1).translate(f * .014, -.41, -.01))); put(kn, new THREE.SphereGeometry(.028, 8, 6).translate(0, -.405, -.025));
  }
  root.updateMatrixWorld(true); const join = l => mergeGeometries(l.map(([g, o]) => (g.index ? g.toNonIndexed() : g).applyMatrix4(o.matrixWorld)));
  return { bone: join(pale), hole: join(dark) };
}
let mats; const materials = () => mats ??= { bone: new THREE.MeshLambertMaterial({ color: 0xd8cba6 }), hole: new THREE.MeshLambertMaterial({ color: 0x120d0a }) };
export function skeleton(pose, seed) { const g = new THREE.Group(), q = skeletonGeometry(pose, seed), m = materials(); g.add(new THREE.Mesh(q.bone, m.bone), new THREE.Mesh(q.hole, m.hole)); return g; }
export function bowTie(color = 0x14110f) { const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color }); for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.ConeGeometry(.026, .055, 4), m); c.rotation.z = s * PI / 2; c.position.x = s * .027; c.scale.z = .5; g.add(c); } g.add(new THREE.Mesh(new THREE.SphereGeometry(.011, 8, 6), m)); return g; }

// Koyun dibindeki üç iskelet: ayağına beton bağlanmış iki kişi ve hâlâ papyonunu takan bir garson
export const DROWNED = [{ x: -9, z: 86.5, yaw: .7, seed: 1, pose: 'lie' }, { x: 9.5, z: 90, yaw: 2.6, seed: 4, pose: 'sit' }, { x: 26, z: 88, yaw: -1.2, seed: 8, pose: 'lie', tie: true }];
export function sinkSkeletons(scene) {
  const stone = new THREE.MeshLambertMaterial({ color: 0x7c8079 }), rope = new THREE.MeshLambertMaterial({ color: 0x6b5a3a }), all = new THREE.Group(); all.name = 'dipteki iskeletler'; scene.add(all);
  for (const { x, z, yaw, seed, pose, tie } of DROWNED) {
    const g = new THREE.Group(), s = skeleton(pose, seed), y = heightAt(x, z), lie = pose === 'lie'; g.position.set(x, y, z); g.rotation.y = yaw; g.add(s); all.add(g);
    // kumun eğimine yatır
    const e = .5, up = new THREE.Vector3(heightAt(x - e, z) - heightAt(x + e, z), 2 * e, heightAt(x, z - e) - heightAt(x, z + e)).normalize(); g.quaternion.premultiply(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), up));
    s.position.y = lie ? -.015 : -.47; // oturan, dizleri kumda, taşa yaslı
    if (!lie) { s.position.y = -.08; const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(.42), stone); rock.scale.set(1.2, .95, .75); rock.position.set(0, .2, -.12); g.add(rock); }
    const end = lie ? [.1, .1, .87] : [.08, .06, .42], block = new THREE.Mesh(new THREE.BoxGeometry(.34, .24, .24), stone); block.position.set(end[0] + .4, .08, end[2] + .25); block.rotation.set(.1, .5, .16); g.add(block);
    const line = new THREE.CatmullRomCurve3([new THREE.Vector3(...end), new THREE.Vector3(end[0] + .17, .03, end[2] + .16), new THREE.Vector3(end[0] + .4, .2, end[2] + .25)]); g.add(new THREE.Mesh(new THREE.TubeGeometry(line, 14, .013, 6), rope));
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(.05, .014, 6, 14), rope); cuff.position.set(...end); if (!lie) cuff.rotation.x = PI / 2; g.add(cuff);
    if (tie) { const b = bowTie(0x7d1420); b.position.set(0, .2, -.57); b.rotation.x = -PI / 2; g.add(b); }
  }
  all.traverse(o => { if (o.isMesh) { o.receiveShadow = true; o.matrixAutoUpdate = true; } });
  return camera => { all.visible = camera.position.z > 60; };
}
