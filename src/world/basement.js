import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { dressGuest } from './wardrobe.js';
import { rig, turn } from './poses.js';
import { skeleton, bowTie } from './bones.js';
import { seatAt, seatRing } from './storyRules.js';

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), PI = Math.PI;
const lam = (color, o) => new THREE.MeshLambertMaterial({ color, ...o });
function texture(draw, rx, ry) { const c = document.createElement('canvas'); c.width = c.height = 512; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const stains = (g, n, max) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${20 + Math.random() * 20},${14 + Math.random() * 14},10,${Math.random() * max})`; g.beginPath(); g.ellipse(Math.random() * 512, Math.random() * 512, 4 + Math.random() * 60, 4 + Math.random() * 40, Math.random() * 3, 0, 7); g.fill(); } };
const bricks = g => { g.fillStyle = '#2b2622'; g.fillRect(0, 0, 512, 512); for (let r = 0; r < 16; r++) for (let c = -1; c < 8; c++) { const v = 62 + Math.random() * 26; g.fillStyle = `rgb(${v + 18},${v},${v - 12})`; g.fillRect(c * 64 + (r % 2) * 32 + 2, r * 32 + 2, 60, 28); } stains(g, 40, .4); };
const slab = g => { g.fillStyle = '#6a655c'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 9000; i++) { const v = 70 + Math.random() * 60; g.fillStyle = `rgba(${v},${v - 4},${v - 12},.25)`; g.fillRect(Math.random() * 512, Math.random() * 512, 2, 2); } stains(g, 30, .45); };

function chair(wood) {
  const g = new THREE.Group(), box = (w, h, d, x, y, z, rx = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wood); m.position.set(x, y, z); m.rotation.x = rx; g.add(m); };
  box(.44, .035, .42, 0, .46, 0); for (const s of [-1, 1]) { box(.04, .46, .04, s * .19, .23, .18); box(.04, 1.0, .04, s * .19, .5, -.2, .04); box(.03, .03, .36, s * .19, .2, 0); } for (const y of [.66, .8, .93]) box(.36, .055, .02, 0, y, -.215); return g;
}
function ropes(mat, wide = .23) { const g = new THREE.Group(); for (const [y, r] of [[.78, 1], [.83, 1.02], [.96, 1.04], [1.01, 1.04]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(wide * r, .013, 6, 28).rotateX(PI / 2).scale(1, 1, .86), mat); t.position.set(0, y, -.055); t.rotation.z = (y * 37 % 1 - .5) * .12; g.add(t); } for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.TorusGeometry(.075, .012, 6, 16).rotateX(PI / 2), mat); t.position.set(s * .15, .14, .2); g.add(t); } return g; }

// people: [{ id, name, body, clip, height }], ilki oyuncu (body yok). host: konuşan. staff: duvar dibinde duranlar
export function createBasement(people, host, staff, winner, outfit) {
  const scene = new THREE.Scene(), n = people.length, R = seatRing(n), H = R + 2.7, TALL = 3.1; scene.background = new THREE.Color(0x050403); scene.fog = new THREE.FogExp2(0x050403, .045);
  const wood = lam(0x4a3322), rope = lam(0x9a8258), iron = new THREE.MeshStandardMaterial({ color: 0x4b4640, metalness: .7, roughness: .6 }), add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); scene.add(o); return o; };
  add(new THREE.PlaneGeometry(2 * H, 2 * H).rotateX(-PI / 2), lam(0xffffff, { map: texture(slab, 4, 4) }), 0, 0, 0); add(new THREE.PlaneGeometry(2 * H, 2 * H).rotateX(PI / 2), lam(0x3a352f, { map: texture(slab, 3, 3) }), 0, TALL, 0);
  const wall = lam(0xffffff, { map: texture(bricks, 5, 1.4) }); for (let i = 0; i < 4; i++) { const w = add(new THREE.PlaneGeometry(2 * H, TALL), wall, Math.sin(i * PI / 2) * H, TALL / 2, Math.cos(i * PI / 2) * H); w.rotation.y = i * PI / 2 + PI; }
  for (const s of [-1, 1]) for (const k of [.12, .3]) { const p = add(new THREE.CylinderGeometry(.055, .055, 2 * H, 10).rotateX(PI / 2), iron, s * (H - k - .1), TALL - .16 - k * .5, 0); p.name = 'boru'; }
  // demir kapı ve arkasındaki merdiven ışığı
  const door = new THREE.Group(); door.position.set(-.55, 0, -H + .04); scene.add(door); const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, .06), iron); leaf.position.set(.55, 1.1, 0); door.add(leaf); for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.04, .05, .03), iron); b.position.set(.55, .35 + i * .5, .04); door.add(b); }
  const beyond = add(new THREE.PlaneGeometry(1.1, 2.2), new THREE.MeshBasicMaterial({ color: 0xffd9a0, fog: false }), 0, 1.1, -H + .012), spill = new THREE.PointLight(0xffd29a, 0, 9, 1.4); spill.position.set(0, 1.7, -H + .7); scene.add(spill);
  // ortada sallanan çıplak ampul
  const swing = new THREE.Group(); swing.position.y = TALL; scene.add(swing); const cord = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .75), lam(0x111111)); cord.position.y = -.375; swing.add(cord);
  const glass = new THREE.MeshBasicMaterial({ color: 0xffe2a8, fog: false }), bulb = new THREE.Mesh(new THREE.SphereGeometry(.05, 14, 10), glass); bulb.position.y = -.79; swing.add(bulb); const lamp = new THREE.PointLight(0xffcf8f, 26, 19, 1.7); lamp.position.y = -.86; swing.add(lamp); const fill = new THREE.HemisphereLight(0x7d8796, 0x3b2a1e, .5); scene.add(fill);
  const front = new THREE.PointLight(0xffdfb8, 0, 7, 1.3); front.position.set(-.2, 1.9, 2.5); scene.add(front); // kazananı önden aydınlatır
  const shade = new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .45, depthWrite: false }), disc = new THREE.CircleGeometry(.42, 24).rotateX(-PI / 2), under = (x, z) => add(disc, shade, x, .008, z);

  // duvar diplerindeki sandalyelerde öncekiler
  const old = [[-.93, -.45, 1.1], [-.93, .2, 1.7], [-.93, .72, 2.1], [.93, -.6, -1.2], [.93, .02, -1.6], [.93, .6, -2], [-.5, -.93, .35], [.46, -.93, -.3], [-.35, .94, 2.9], [.3, .94, 3.4]];
  old.forEach(([x, z, yaw], i) => { const g = new THREE.Group(); g.position.set(x * (H - .25), 0, z * (H - .25)); g.rotation.y = yaw; g.add(chair(wood), skeleton('sit', i), ropes(rope, .175)); under(g.position.x, g.position.z); if (i % 3 === 0) { const b = bowTie(); b.position.set(0, 1.09, .1); g.add(b); } scene.add(g); });
  [[-1.9, -H + 1.1, .8, 21], [H - 1.7, H - 1.2, 2.4, 23]].forEach(([x, z, yaw, s]) => { const g = skeleton('lie', s); g.position.set(x, 0, z); g.rotation.y = yaw; scene.add(g); });
  const bone = lam(0xd8cba6); for (let i = 0; i < 46; i++) { const a = i * 2.4, r = R * (.35 + .95 * ((i * 7 % 11) / 11)), x = Math.sin(a) * r, z = Math.cos(a) * r; if (Math.abs(x) < 1.2 && z < 1.4) continue; const l = .1 + (i % 5) * .06, b = add(new THREE.CapsuleGeometry(.012, l, 3, 7).rotateZ(PI / 2), bone, x, .02, z); b.rotation.y = i * 1.7; for (const s of [-1, 1]) { const k = new THREE.Mesh(new THREE.SphereGeometry(.022, 7, 5), bone); k.position.x = s * l / 2; b.add(k); } }

  const actors = [];
  function actor({ id, body, clip, height = 1.74 }, seated) {
    const c = clone(body), root = new THREE.Group(), mixer = new THREE.AnimationMixer(c); c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); c.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); root.add(c); scene.add(root);
    if (clip) { mixer.clipAction(clip).play(); mixer.setTime(id.length * .7 + actors.length); } const a = { id, root, body: c, mixer, bones: rig(c), seated, seed: actors.length * 1.7, height, look: 0, wake: 0 }; a.posed = Object.values(a.bones); for (const b of a.posed) b.userData.q = b.quaternion.clone(); actors.push(a); return a;
  }
  const sitters = people.map((p, i) => { const s = seatAt(i, n), g = new THREE.Group(), tied = ropes(rope); g.position.set(s.x, 0, s.z); g.rotation.y = s.yaw; g.add(chair(wood)); scene.add(g); under(s.x, s.z); const a = p.body ? actor(p, true) : null; if (a) { a.root.position.set(s.x, 0, s.z); a.root.rotation.y = s.yaw; } g.add(tied); return { p, a, seat: s, tied }; });
  sitters[0].tied.visible = false; // birinci şahıs: gövde görünmez, kendi ipin aşağıda çizilir
  const mine = ropes(rope, .27); mine.position.set(sitters[0].seat.x, -.08, sitters[0].seat.z); mine.rotation.y = sitters[0].seat.yaw; scene.add(mine);
  const boss = actor(host, false); boss.root.position.set(0, 0, -H - 3); boss.root.visible = false;
  const crew = staff.map((s, i) => { const a = actor(s, false), k = i % 2 ? 1 : -1, d = 1.15 + (i >> 1) * .72; a.root.position.set(k * d, 0, -H + .55); a.root.visible = false; a.shade = under(k * d, -H + .55); a.shade.visible = false; return a; });
  const champ = actor({ id: 'kazanan', ...outfit }, false); champ.root.visible = false; const champShade = under(0, 0), bossShade = under(0, 0); champShade.visible = bossShade.visible = false;

  // Garson kıyafeti: papyon, yelek ve uzun önlük kemiklere bağlanır
  { const c = champ.body; c.updateMatrixWorld(true); const s = champ.height / 1.74, black = lam(0x121114, { side: THREE.DoubleSide }), linen = lam(0xf4f0e6, { side: THREE.DoubleSide }), hang = (o, b) => { c.add(o); o.updateMatrixWorld(true); champ.bones[b].attach(o); }, w = outfit.man ? .235 : .175, deep = outfit.man ? .92 : .84;
    const vest = new THREE.Mesh(new THREE.CylinderGeometry(w, w * .86, .4, 28, 1, true, .32, PI * 2 - .64).scale(1, 1, deep), black); vest.position.set(0, 1.2 * s, -.005); hang(vest, 'spine'); const tie = bowTie(); tie.scale.setScalar(1.35); tie.position.set(0, 1.42 * s, outfit.man ? .15 : .105); hang(tie, 'spine');
    const apron = new THREE.Mesh(new THREE.CylinderGeometry(w * .98, w * 1.28, .62, 24, 1, true, -1.15, 2.3).scale(1, 1, deep + .1), linen); apron.position.set(0, .72 * s, .012); hang(apron, 'hips'); const band = new THREE.Mesh(new THREE.CylinderGeometry(w * .97, w * .97, .045, 28, 1, true).scale(1, 1, deep + .02), linen); band.position.set(0, 1.03 * s, 0); hang(band, 'hips'); }

  const cam = new THREE.PerspectiveCamera(62, 1, .06, 60), eye = new THREE.Vector3(sitters[0].seat.x, 1.2, sitters[0].seat.z - .06);
  const out = { scene, cam, eye, R, H, sitters, boss, crew, champ, actors,
    crown() { const s = sitters.find(s => s.p.id === winner); if (s) { if (s.a) s.a.root.visible = false; s.tied.visible = false; } if (winner === 'player') mine.visible = false; champ.root.visible = champShade.visible = true; champ.root.position.set(-.55, 0, .35); champShade.position.set(-.55, .009, .35); },
    // s: { open: kapı 0..1, walk: konuşanın yolu 0..1, wake, turnTo: 0 kazanana, 1 oyuncuya, dim, smile }
    update(dt, t, s) {
      const sway = .05 * Math.sin(t * 1.25); swing.rotation.set(sway, 0, .04 * Math.sin(t * 1.1 + 1)); const f = s.dim * (Math.sin(t * 31) * Math.sin(t * 7.3) > .82 ? .35 : 1); lamp.intensity = 26 * f; glass.color.setRGB(1 * f, .88 * f, .66 * f); fill.intensity = .5 * s.dim; front.intensity = champ.root.visible ? 7 * f : 0;
      door.rotation.y = -1.75 * s.open; beyond.visible = s.open > .01; spill.intensity = 9 * s.open * s.dim; const stand = s.walk > 0; boss.root.visible = bossShade.visible = stand;
      const z = -H + .3 + (H - .55) * s.walk, moving = s.walk > 0 && s.walk < 1; boss.root.position.set(.5 * Math.min(1, s.walk * 1.4), 0, z); bossShade.position.set(boss.root.position.x, .009, z);
      const p = champ.root.position, e = eye, toWin = Math.atan2(p.x - boss.root.position.x, p.z - z), toMe = Math.atan2(e.x - boss.root.position.x, e.z - z), want = champ.root.visible ? toWin + (toMe - toWin) * s.turnTo : toMe * s.walk; boss.root.rotation.y = want; champ.root.rotation.y = Math.atan2(boss.root.position.x - p.x, z - p.z) * (1 - s.turnTo) * .65 + .1;
      for (const a of crew) a.root.visible = a.shade.visible = s.crew;
      for (const a of actors) {
        if (!a.root.visible) continue; for (const b of a.posed) b.quaternion.copy(b.userData.q); a.mixer.update(dt); for (const b of a.posed) b.userData.q.copy(b.quaternion); a.body.position.set(0, 0, 0);
        if (a.seated) { // bağlı: kollar arkada, önce baygın, sonra çırpınıyor
          const w = Math.max(0, Math.min(1, s.wake * 1.6 - (a.seed % 1) * .6)), fight = w * Math.max(0, Math.sin(t * .9 + a.seed * 2.1)) ** 3, j = Math.sin(t * 13 + a.seed) * fight; a.body.position.y = -(.949 * a.body.scale.y - .57);
          for (const [q, d] of [['l', 1], ['r', -1]]) { turn(a, q + 'u', X, -1.5); turn(a, q + 'l', X, 1.42); turn(a, q + 'a', X, .62 + .05 * j); turn(a, q + 'a', Z, d * .12); turn(a, q + 'f', X, .1); turn(a, q + 'f', Y, d * .5); }
          turn(a, 'spine', X, .2 * (1 - w) + .05 * j); turn(a, 'spine', Z, .07 * j); turn(a, 'head', X, .62 * (1 - w)); turn(a, 'head', Y, w * .35 * Math.sin(t * .8 + a.seed));
        } else if (a === boss) { if (moving) { const k = s.walk * 26; for (const [q, d] of [['l', 1], ['r', -1]]) { const v = Math.sin(k) * d; turn(a, q + 'u', X, -.42 * v); turn(a, q + 'l', X, .5 * Math.max(0, -Math.cos(k) * d)); } } turn(a, 'la', X, -.3); turn(a, 'lf', X, -1.05); turn(a, 'lf', Y, -1.1); turn(a, 'ra', X, -.3); turn(a, 'rf', X, -1.05); turn(a, 'rf', Y, 1.1); turn(a, 'head', Z, .16 * s.turnTo); }
        else if (a === champ) { turn(a, 'la', X, .15); turn(a, 'head', X, .3 * (1 - s.turnTo)); turn(a, 'ra', X, -.5); turn(a, 'rf', X, -1.05); turn(a, 'head', Z, -.14 * s.turnTo); }
        else { turn(a, 'head', Z, (a.seed % 2 > 1 ? .15 : -.15) * s.turnTo); }
      }
    },
    dispose() { scene.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && o.parent !== null) o.geometry.dispose(); }); },
  };
  return out;
}
const loader = new GLTFLoader();
// Kazananın modeli, beyaz gömlek ve siyah etek/pantolonla yeniden giydirilir
export async function waiter(url, model, height, room = 1) {
  const { scene, animations } = await loader.loadAsync(url); dressGuest(scene, { model, height, room, colors: ['#f6f3ea', '#17161b'] });
  return { body: scene, clip: THREE.AnimationClip.findByName(animations, 'Idle'), height, man: model === 'man' };
}
