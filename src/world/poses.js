import * as THREE from 'three';
import { holes, cup, slope } from '../games/golf.js';

// Modellerde yalnız durma ve yürüme var; öbür duruşlar kemikler döndürülerek yapılır.
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const names = { // bacaklar Spine'a bağlı; bel bükmek için Spine1 kullanılır
   hips: 'Hips', spine: 'Spine1', head: 'Head', lu: 'LeftUpLeg', ll: 'LeftLeg', ru: 'RightUpLeg', rl: 'RightLeg', la: 'LeftArm', lf: 'LeftForeArm', ra: 'RightArm', rf: 'RightForeArm', rh: 'RightHand' };
const q = new THREE.Quaternion(), p = new THREE.Quaternion();

export function rig(body) {
  const bones = {};
  body.traverse(o => { if (o.isBone) for (const k in names) if (o.name.replace(/^mixamorig:?/, '') === names[k]) bones[k] ??= o; });
  return bones;
}
// Kemiği gövdenin eksenine göre döndürür (kemiğin kendi eksenlerinden bağımsız)
export function turn(n, key, axis, a) {
  const b = n.bones[key]; if (!b || !a) return;
  p.identity(); for (let o = b.parent; o && o !== n.body; o = o.parent) p.premultiply(o.quaternion);
  q.setFromAxisAngle(axis, a); b.quaternion.premultiply(p.clone().invert().multiply(q).multiply(p));
}
const sin = Math.sin, max = Math.max;

// w: duruşun ağırlığı (0..1), t: saniye
export const POSES = {
  sit(n, w, t) {
    const eat = max(0, sin(t * 1.1 + n.seed)) ** 2;
    for (const s of ['l', 'r']) { turn(n, s + 'u', X, -1.5 * w); turn(n, s + 'l', X, 1.5 * w); }
    turn(n, 'la', X, -.55 * w); turn(n, 'lf', X, -.95 * w);
    turn(n, 'ra', X, (-.5 - .35 * eat) * w); turn(n, 'rf', X, (-1 - .95 * eat) * w); turn(n, 'rf', Y, .35 * eat * w);
    turn(n, 'spine', X, (.06 + .08 * eat) * w);
    n.body.position.y = -(.949 * n.body.scale.y - .57) * w;
  },
  sleep(n, w, t) { n.body.rotation.x = -Math.PI / 2 * w; n.body.position.y = (.74 + .006 * sin(t * 1.4 + n.seed)) * w; },
  swim(n, w, t) {
    const a = t * 3.1 + n.seed;
    n.body.rotation.x = 1.5 * w; n.body.position.set(0, (-.13 + .03 * sin(a * 2)) * w, -.85 * w);
    n.body.rotation.y = .16 * sin(a) * w;
    turn(n, 'la', X, (-Math.PI / 2 - (a % (2 * Math.PI))) * w); turn(n, 'ra', X, (-Math.PI / 2 - ((a + Math.PI) % (2 * Math.PI))) * w);
    turn(n, 'lu', X, .24 * sin(a * 3) * w); turn(n, 'ru', X, -.24 * sin(a * 3) * w); turn(n, 'head', X, -.55 * w);
  },
  tennis(n, w) {
    const s = n.swing ?? 0;
    for (const k of ['l', 'r']) { turn(n, k + 'u', X, -.32 * w); turn(n, k + 'l', X, .5 * w); }
    turn(n, 'spine', X, .16 * w); turn(n, 'spine', Y, (-.55 * s) * w);
    turn(n, 'la', X, -.5 * w); turn(n, 'lf', X, -.8 * w); turn(n, 'ra', X, (-.55 - .9 * s) * w); turn(n, 'ra', Y, .5 * s * w); turn(n, 'rf', X, -.75 * (1 - s) * w);
    n.body.position.y = -.04 * w;
  },
  golf(n, w) {
    const s = n.swing ?? 0;
    turn(n, 'spine', X, .42 * w); for (const k of ['la', 'ra']) { turn(n, k, X, -.62 * w); turn(n, k, Y, (k === 'la' ? -.32 : .32) * w + s * .3 * w); }
  },
  dance(n, w, t) {
    const a = t * 4.6 + n.seed, u = .5 + .5 * sin(a / 4);
    turn(n, 'hips', Y, .28 * sin(a) * w); turn(n, 'spine', Z, .13 * sin(a) * w);
    for (const [k, s] of [['l', 1], ['r', -1]]) { const m = max(0, s * sin(a)); turn(n, k + 'u', X, -.5 * m * w); turn(n, k + 'l', X, .8 * m * w); turn(n, k + 'a', X, (-.7 - 1.3 * (s > 0 ? u : 1 - u)) * w); turn(n, k + 'f', X, (-1 - .35 * s * sin(a)) * w); }
    n.body.position.y = -.035 * Math.abs(sin(a)) * w;
  },
  sing(n, w, t) {
    const a = t * 1.7 + n.seed;
    turn(n, 'hips', Y, .1 * sin(a) * w); turn(n, 'spine', Z, .05 * sin(a) * w); turn(n, 'head', X, -.12 * w);
    turn(n, 'ra', X, -.75 * w); turn(n, 'rf', X, -1.5 * w); turn(n, 'la', X, (-.35 - .5 * max(0, sin(a / 2))) * w); turn(n, 'la', Z, .4 * max(0, sin(a / 2)) * w); turn(n, 'lf', X, -.5 * w);
  },
};

const mat = (color, o) => new THREE.MeshLambertMaterial({ color, ...o });
// Gövdenin üstüne serilmiş yorgan: ortası kabarık, kenarları yatağa iner
function cover(width) {
  const g = new THREE.PlaneGeometry(1.5, width, 30, 40).rotateX(-Math.PI / 2), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i), z = a.getZ(i), side = Math.max(0, Math.abs(z) - width / 2 + .07) / .07, foot = Math.max(0, x - .7) / .05;
    const hump = Math.exp(-((z / (.35 - .04 * x)) ** 4)) * (.29 + .05 * Math.max(0, x)) * (1 - .8 * Math.min(1, foot * foot));
    a.setY(i, .035 + hump + .008 * sin(x * 9 + z * 6) * (1 - Math.min(1, side)) - .03 * side * side);
  }
  g.computeVertexNormals(); return g;
}
let gear;
function kit() {
  if (gear) return gear;
  const racket = new THREE.Group(), putter = new THREE.Group(), dark = mat(0x26323d), steel = mat(0xcdd4d8);
  const face = new THREE.Group(); face.rotation.y = Math.PI / 2; racket.add(face);
  const add = (g, geo, m, y, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(0, y, z); g.add(o); return o; };
  add(face, new THREE.CylinderGeometry(.016, .016, .3, 8), dark, -.1);
  add(face, new THREE.TorusGeometry(.14, .012, 6, 24), mat(0xd8573b), -.4).scale.y = 1.25;
  add(face, new THREE.CircleGeometry(.14, 20), mat(0xf4f1e6, { transparent: true, opacity: .4, side: THREE.DoubleSide }), -.4).scale.y = 1.25;
  add(putter, new THREE.CylinderGeometry(.009, .009, .8, 6), steel, -.36); add(putter, new THREE.BoxGeometry(.13, .04, .035), steel, -.76);
  const plate = new THREE.Group(); add(plate, new THREE.CylinderGeometry(.12, .08, .018, 24), mat(0xf7f4ec), .009);
  [[-.03, .02, .045, 0xb5653a], [.04, .03, .032, 0x6f9a45], [.01, -.045, .034, 0xe2b04a]].forEach(([x, z, r, c]) => add(plate, new THREE.SphereGeometry(r, 10, 8).scale(1, .55, 1), mat(c), .025, z).position.x = x);
  return gear = { racket, plate, putter, blanket: cover(1.62), narrow: cover(.84), cloth: mat(0xe6dccb, { side: THREE.DoubleSide }),
    ball: new THREE.SphereGeometry(.045, 12, 8), yellow: new THREE.MeshBasicMaterial({ color: 0xdcf04a }), white: new THREE.MeshBasicMaterial({ color: 0xffffff }) };
}
// Eşyalar: raket, sopa, top, yorgan. Yalnız gerektiğinde oluşturulur.
export function props(scene, n, pose) {
  const k = kit(), show = pose === 'tennis' || pose === 'golf' || pose === 'sleep' ? pose : pose === 'sit' && n.spots[n.at].plate ? 'plate' : null;
  if (n.gear?.pose !== show) { if (n.gear) for (const o of n.gear.all) scene.remove(o); n.gear = null; }
  if (!show) return;
  if (!n.gear) {
    const main = show === 'plate' ? k.plate.clone() : show === 'sleep' ? new THREE.Mesh(n.narrow ? k.narrow : k.blanket, k.cloth) : (show === 'tennis' ? k.racket : k.putter).clone();
    const all = [main]; let ball = null;
    if (show === 'golf') all.push(ball = new THREE.Mesh(k.ball, k.white));
    for (const o of all) scene.add(o); n.gear = { pose: show, main, ball, all };
  }
  const { main, ball } = n.gear, r = n.root; for (const o of n.gear.all) o.visible = r.visible && (!!n.match || n.w > .6);
  if (show === 'sleep') { main.position.set(r.position.x - .66, r.position.y + .63, r.position.z); return; }
  if (show === 'plate') { const a = r.rotation.y; main.position.set(r.position.x + sin(a) * .47, r.position.y + (n.spots[n.at].plate ?? .76), r.position.z + Math.cos(a) * .47); return; }
  r.updateMatrixWorld(true); (n.bones.rh ?? r).getWorldPosition(main.position);
  const s = n.swing ?? 0;
  if (show === 'tennis') main.rotation.set(-1.9 + 1.1 * s, r.rotation.y, 0, 'YXZ');
  else {
    main.rotation.set(-.32, r.rotation.y, s * .5, 'YXZ');
    if (!n.there || n.spots[n.at].pose !== 'golf') { ball.visible = false; return; }
    if (n.match) { ball.visible=false; return; }
    const sp = n.spots[n.at], e = n.t - n.since, i = sp.hole, [hx, hz] = cup(i), pts = i === 1 ? [[0, 2.72], [0, hz], [hx, hz]] : [[0, 2.72], [hx, hz]];
    let d = max(0, e - 5.2); const go = 1 - Math.exp(-d * .75), len = pts.slice(1).map((a, j) => Math.hypot(a[0] - pts[j][0], a[1] - pts[j][1]));
    d = Math.min(1, go * 1.04) * len.reduce((a, b) => a + b, 0); let j = 0; while (j < len.length - 1 && d > len[j]) d -= len[j++];
    const f = d / len[j], x = pts[j][0] + (pts[j + 1][0] - pts[j][0]) * f, z = pts[j][1] + (pts[j + 1][1] - pts[j][1]) * f, [cx, cz] = holes[i];
    ball.position.set(cx + sp.s * x, .085 + slope(i, x, z), cz + sp.s * z); ball.visible &&= go * 1.04 < 1;
  }
}
// İki oyuncu arasındaki top; vuruş anlarında oyuncuların kolu sallanır
export function createRally(scene) {
  let ball; const T = 1.35, hash = i => { const s = sin(i * 91.7) * 4375.5; return (s - Math.floor(s)) * 2 - 1; };
  return (a, b, t) => {
    const on = a && b; if (!on) { if (ball) ball.visible = false; return; }
    if (!ball) { const k = kit(); ball = new THREE.Mesh(k.ball, k.yellow); scene.add(ball); }
    const i = Math.floor(t / T), f = t / T - i, [from, to] = i % 2 ? [b, a] : [a, b];
    const z0 = 40.25 + hash(i) * 1.7, z1 = 40.25 + hash(i + 1) * 1.7, x0 = from.spots[0].x - from.spots[0].side * .55, x1 = to.spots[0].x - to.spots[0].side * .55;
    const y = f < .74 ? .95 + (.07 - .95) * f / .74 + 7.2 * (f / .74) * (1 - f / .74) * .9 : .07 + .88 * (f - .74) / .26 + 1.1 * ((f - .74) / .26) * (1 - (f - .74) / .26);
    ball.position.set(x0 + (x1 - x0) * f, y, z0 + (z1 - z0) * f); ball.visible = a.root.visible || b.root.visible;
    from.swing = max(0, 1 - f * 3.2); to.swing = max(0, (f - .8) * 5) * .4;
    to.slide = z1; from.slide = f > .35 ? 40.25 : z0;
  };
}
