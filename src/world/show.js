import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { NPCS } from './npcs.js';
import { dressGuest } from './wardrobe.js';
import { rig, turn } from './poses.js';
import { createShowMusic, BEAT } from './showMusic.js';

// Her akşam bahçedeki dans pistinde gösteri: bir akşam dansöz, ertesi akşam zeybek oynayan dansçı.
export const FROM = 21, TO = 24, FLOOR = { x: -14.5, z: 40 };
export const TITLES = { dansoz: 'Dansöz gösterisi', dansci: 'Zeybek gösterisi' };
export function showAt(minutes) { // null ya da { kind, t: başlangıçtan beri dakika, left: bitişe kalan }
  const m = minutes % 1440 - FROM * 60; if (m < 0 || m >= (TO - FROM) * 60) return null;
  return { kind: Math.floor(minutes / 1440) % 2 ? 'dansci' : 'dansoz', t: m, left: (TO - FROM) * 60 - m };
}
// Sahnenin arkasından piste giriş yolu; çıkışta tersinden yürünür
export const WAY = [[-24.6, 34.2], [-17.6, 34.2], [-14.9, 35.1], [FLOOR.x, FLOOR.z]];
const LENS = WAY.slice(1).map((p, i) => Math.hypot(p[0] - WAY[i][0], p[1] - WAY[i][1])), LONG = LENS.reduce((a, b) => a + b), WALK = 1.25;
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), GROUND = .03;
const { sin, cos, max, min, PI, abs } = Math, soft = (a, b, v) => { const t = min(1, max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

const CAST = {
  dansoz: { from: 'bar-misafiri', outfit: { model: 'blonde', room: 0, height: 1.7, colors: ['#a3123f', '#7d0f35'] } },
  dansci: { from: 'barmen', outfit: { model: 'man', room: 1, height: 1.82, colors: ['#efe6d2', '#1b1d29'] } },
};

// Uzun, dönünce açılan etek; belinde pullu kemer
function skirt() {
  const N = 48, R = 12, g = new THREE.CylinderGeometry(1, 1, 1, N, R, true), p = g.attributes.position, color = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const v = .5 - p.getY(i); c.set(v > .93 || v < .05 ? '#e0b04a' : '#8e1038'); if (v < .93) c.multiplyScalar(1.1 - .35 * v); c.toArray(color, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(color, 3)); const base = p.array.slice();
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .55 }));
  const gold = new THREE.MeshStandardMaterial({ color: 0xf0c050, metalness: .75, roughness: .3, emissive: 0x6a4608 });
  const coins = new THREE.InstancedMesh(new THREE.CylinderGeometry(.013, .013, .003, 10).rotateX(PI / 2), gold, 72), o = new THREE.Object3D(), root = new THREE.Group();
  coins.frustumCulled = mesh.frustumCulled = false; root.add(mesh, coins);
  return { root, update(beat, flare, sway) {
    for (let i = 0; i < p.count; i++) {
      const v = .5 - base[i * 3 + 1], a = Math.atan2(base[i * 3 + 2], base[i * 3]), r = .168 + .05 * soft(0, .16, v) + (.13 + .34 * flare) * v ** 1.3, w = 1 + v * .085 * sin(a * 9 + beat * .8) + v * .04 * sin(a * 4 - beat * 1.3);
      p.setXYZ(i, r * w * cos(a) - sway * .22 * v * v, 1.0 - v * (.9 - .16 * flare), r * w * sin(a) * (.8 + .2 * v));
    }
    p.needsUpdate = true; g.computeVertexNormals();
    for (let i = 0; i < 72; i++) { const row = i % 2, a = i / 72 * PI * 2; o.position.set(cos(a) * (.196 + .012 * row), .955 - row * .032 - .006 * abs(sin(beat * PI * 4 + i)), sin(a) * (.166 + .012 * row)); o.rotation.set(.25 * sin(beat * PI * 4 + i * 1.7), PI / 2 - a, 0); o.updateMatrix(); coins.setMatrixAt(i, o.matrix); }
    coins.instanceMatrix.needsUpdate = true;
  } };
}
// Bele sarılı kuşak ve sarkan ucu
function sash() {
  const root = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0xb3202a, roughness: .8, side: THREE.DoubleSide });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(.226, .222, .13, 36, 1, true), m); band.scale.z = 1.02; band.position.y = 1.0;
  const tail = new THREE.Mesh(new THREE.BoxGeometry(.09, .42, .012), m); tail.geometry.translate(0, -.21, 0); tail.position.set(.17, .99, .175);
  root.add(band, tail); return { root, update(beat, flare, sway) { tail.rotation.set(-.12 - .3 * flare, .5, sway * .5); } };
}

// Dans figürleri: b = vuruş sayacı, w = ağırlık. Dönen değer: { spin, flare, sway }
const DANCE = {
  dansoz(n, b, w) {
    const part = Math.floor(b / 16) % 4, k = soft(0, 2, b % 16) * soft(16, 14, b % 16), s = sin(b * PI), shake = part === 1 ? k * .045 * sin(b * PI * 6) : 0; // 16 vuruşluk bölümler
    const sway = (.13 * s + shake) * w, arms = sin(b * PI / 4), up = part === 2 ? k : 0;
    turn(n, 'hips', Z, sway); turn(n, 'hips', Y, .16 * sin(b * PI / 2) * w); turn(n, 'spine', Z, -sway * 1.25); turn(n, 'spine', Y, -.2 * sin(b * PI / 2) * w);
    for (const [q, d] of [['l', 1], ['r', -1]]) {
      turn(n, q + 'u', Z, -sway); const step = max(0, d * s); turn(n, q + 'u', X, -.24 * step * w); turn(n, q + 'l', X, .4 * step * w);
      const lift = 1.35 + .22 * d * arms + 1.05 * up; turn(n, q + 'a', Z, d * lift * w); turn(n, q + 'a', X, -.22 * w); turn(n, q + 'f', Z, d * (.42 + .3 * sin(b * PI / 4 + d)) * w); turn(n, q + 'f', X, -.25 * w);
    }
    turn(n, 'head', Y, .22 * arms * w); n.body.position.set(.045 * s * w, -.02 * abs(s) * w, 0);
    const spin = part === 3 ? soft(1, 15, b % 16) * PI * 6 : 0; return { spin, flare: part === 3 ? k : .12 + .1 * abs(s), sway: s };
  },
  dansci(n, b, w) {
    const c = b % 18, k = soft(9, 11, c) * soft(16.5, 14.5, c), s = sin(b * PI / 2), l = max(0, s) * (1 - k), r = max(0, -s) * (1 - k); // 9'luk ölçü: gezinme, sonra diz vurma
    for (const [q, d] of [['l', 1], ['r', -1]]) {
      turn(n, q + 'a', Z, d * (1.5 + .13 * sin(b * PI / 4.5) * d + .12 * k) * w); turn(n, q + 'a', X, -.15 * w); turn(n, q + 'f', Z, d * .35 * w);
    }
    turn(n, 'lu', X, (-.95 * l - 1.35 * k) * w); turn(n, 'll', X, (1.05 * l + 1.45 * k) * w);
    turn(n, 'ru', X, (-.95 * r - .12 * k) * w); turn(n, 'rl', X, (1.05 * r + 1.6 * k) * w);
    turn(n, 'spine', X, (.05 + .1 * k) * w); turn(n, 'spine', Z, .07 * s * (1 - k) * w); turn(n, 'head', Y, .3 * sin(b * PI / 9) * w);
    n.body.position.set(0, -.41 * k * w, 0); return { spin: Math.floor(b / 18) * PI * 2 + soft(1, 9, c) * PI * 2, flare: .5 * (1 - k), sway: s };
  },
};

export function createShow(scene, physics, audio) {
  const loader = new GLTFLoader(), cast = {}, col = { x0: 0, x1: 0, y0: -99, y1: -98, z0: 0, z1: 0 }, music = createShowMusic(audio); physics.dynamic.push(col);
  const glow = new THREE.MeshBasicMaterial({ color: 0xffdca0, transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const pool = new THREE.Mesh(new THREE.CircleGeometry(1.5, 40).rotateX(-PI / 2), glow); pool.renderOrder = 1; pool.visible = false; scene.add(pool);
  const shade = new THREE.Mesh(new THREE.CircleGeometry(.36, 28).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0x120a06, transparent: true, opacity: .42, depthWrite: false })); shade.visible = false; scene.add(shade);
  let beat = 0, now = null;
  async function load(kind) {
    const { from, outfit } = CAST[kind], { scene: source, animations } = await loader.loadAsync(NPCS.find(n => n.id === from).url), body = clone(source);
    dressGuest(body, outfit); body.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
    const root = new THREE.Group(), wear = kind === 'dansoz' ? skirt() : sash(); root.add(body); body.add(wear.root); root.name = 'show:' + kind; root.visible = false; scene.add(root);
    const mixer = new THREE.AnimationMixer(body), clip = THREE.AnimationClip.findByName(animations, 'Walk').clone(), hips = clip.tracks.find(t => /Hips\.position$/.test(t.name));
    if (hips) for (let i = 0; i < hips.times.length; i++) hips.values[i * 3 + 2] = hips.values[2]; // yerinde yürüyüş
    const idle = mixer.clipAction(THREE.AnimationClip.findByName(animations, 'Idle')), walk = mixer.clipAction(clip); idle.play(); walk.play();
    const n = { root, body, wear, mixer, idle, walk, bones: rig(body) }; n.posed = Object.values(n.bones); for (const b of n.posed) b.userData.q = b.quaternion.clone();
    return n;
  }
  const ready = Promise.all(Object.keys(CAST).map(async k => { try { cast[k] = await load(k); } catch (e) { console.error('Gösteri yüklenemedi:', k, e); } }));

  function update(dt, minutes, player) {
    now = showAt(minutes); const p = player.pos, far = Math.hypot(p.x - FLOOR.x, p.z - FLOOR.z);
    for (const k in cast) cast[k].root.visible = false; pool.visible = shade.visible = false; col.y0 = -99; col.y1 = -98;
    const n = now && cast[now.kind]; if (!n) { music.update(null, 0); return; }
    const need = LONG / WALK, d = min(LONG, WALK * min(now.t, now.left)), dancing = d >= LONG, out = !dancing && now.left < need;
    const heard = music.update(dancing ? now.kind : null, dt ? 1 - soft(7, 45, far) : 0); // dt = 0: menü açık
    beat = heard ?? beat + dt / BEAT[now.kind];
    if (far > 75) return;
    let i = 0, e = d; while (i < LENS.length - 1 && e > LENS[i]) e -= LENS[i++];
    const f = e / LENS[i], [ax, az] = WAY[i], [bx, bz] = WAY[i + 1], w = dancing ? soft(0, 2.5, min(now.t - need, now.left - need)) : 0;
    n.w = w; n.idle.setEffectiveWeight(dancing ? 1 : 0); n.walk.setEffectiveWeight(dancing ? 0 : 1);
    for (const b of n.posed) b.quaternion.copy(b.userData.q); n.mixer.update(dt); for (const b of n.posed) b.userData.q.copy(b.quaternion);
    n.body.position.set(0, 0, 0);
    const pose = dancing ? DANCE[now.kind](n, beat, w) : { spin: 0, flare: .1, sway: sin(minutes * 6) }, a = beat * PI / 16;
    n.root.position.set(ax + (bx - ax) * f + .55 * sin(a) * w, GROUND, az + (bz - az) * f + .95 * sin(a * .5) * w);
    n.root.rotation.y = dancing ? PI / 2 + (pose.spin + .35 * sin(a)) * w : Math.atan2(bx - ax, bz - az) + (out ? PI : 0);
    n.wear.update(beat, pose.flare, pose.sway); n.root.visible = true;
    const r = n.root.position; pool.visible = dancing; pool.position.set(r.x, .045, r.z); glow.opacity = .17 * w; shade.visible = true; shade.position.set(r.x, .05, r.z);
    if (Math.hypot(p.x - r.x, p.z - r.z) > .52) Object.assign(col, { x0: r.x - .24, x1: r.x + .24, z0: r.z - .24, z1: r.z + .24, y0: 0, y1: 1.8 });
  }
  return { ready, update, cast, get now() { return now; } };
}
