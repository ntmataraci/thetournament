import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { M, printMat } from '../core/materials.js';
import { SEA_Y } from './layout.js';
import { Flight, COURSE, LAP, PIER, END, OPEN, CLOSE, CRUISE, STERN, isOpen, nearPier, seaAt, soft, mix } from './parasailFlight.js';
import { NPCS } from './npcs.js';
import { dressGuest } from './wardrobe.js';
import { rig, turn } from './poses.js';
import './parasail.css';

const { PI, sin, cos, min, max } = Math;
export function buildPier(b) {
  const { x, z0, z1, y } = PIER, sign = printMat(640, 300, (g, w, h) => {
    g.fillStyle = '#f6efe0'; g.fillRect(0, 0, w, h); g.fillStyle = '#17607a'; g.fillRect(0, h - 62, w, 62);
    ['#e4483a', '#f5b93a', '#f6efe0', '#2a86b8', '#e4483a'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.moveTo(96, 92); g.arc(96, 92, 62, PI + i * PI / 5, PI + (i + 1) * PI / 5); g.fill(); });
    g.strokeStyle = '#33302c'; g.lineWidth = 3; g.beginPath(); g.moveTo(36, 94); g.lineTo(96, 168); g.lineTo(156, 94); g.stroke();
    g.fillStyle = '#17607a'; g.textAlign = 'left'; g.font = '600 66px Georgia'; g.fillText('Parasailing', 188, 122); g.font = '400 32px Segoe UI'; g.fillText('Koy turu · Otel misafirlerine ücretsiz', 60, 212, 540);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(`Her gün 0${OPEN}:00 – ${CLOSE}:00`, w / 2, h - 20);
  });
  b.zone('beach-pier');
  b.box(M.deck, 2.4, .1, z1 - z0, x, y - .1, (z0 + z1) / 2); b.collide(x - 1.2, x + 1.2, y - .25, y, z0, z1);
  for (const s of [-1, 1]) {
    b.box(M.oak, .1, .2, z1 - z0, x + s * 1.12, y - .3, (z0 + z1) / 2);
    let old; for (let z = z0 + 1.6; z <= z1; z += 3.45) {
      b.cyl(M.oak, .085, .1, 5.2, x + s * 1.16, y - 4.35, z, 10); b.cyl(M.white, .09, .09, .05, x + s * 1.16, y + .85, z, 10); b.collide(x + s * 1.16 - .08, x + s * 1.16 + .08, y, y + .9, z - .08, z + .08);
      if (old) { const a = [x + s * 1.16, y + .72, old], c = [x + s * 1.16, y + .72, z], m = [a[0], y + .56, (old + z) / 2]; b.rod(M.rope, a, m, .018, 6); b.rod(M.rope, m, c, .018, 6); } old = z;
    }
  }
  for (const s of [-1, 1]) { b.cyl(M.oak, .05, .05, 2.5, x + 2.4 + s * .95, -.95, z0 - .6, 8); b.collide(x + 2.4 + s * .95 - .06, x + 2.4 + s * .95 + .06, -1, 1.6, z0 - .66, z0 - .54); }
  b.box(M.oak, 2.1, 1.04, .05, x + 2.4, .52, z0 - .6); b.quad(sign, 2, .94, x + 2.4, 1.04, z0 - .632, PI);
  b.lamp(x, 1.7, z1 - 5, 0xffdcac, 7, 9); b.zone('main');
  return { name: 'Parasailing iskelesi', x0: x - 3, x1: x + 5, z0: z0 - 2, z1: z1 + 1, y0: -1.2, y1: 4 };
}

const paint = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: .45, ...o });
function boatModel() {
  const root = new THREE.Group(), white = paint(0xf7f7f3), teal = paint(0x147a90), dark = paint(0x20282e), wood = paint(0xb98a5c, { roughness: .7 }), steel = paint(0xd0d6da, { metalness: .7, roughness: .3 });
  const add = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); root.add(o); return o; };
  // gövde: kıçtan (z=-3.4) burna (z=3.8) kesitler
  const K = 16, prof = [[1, .78], [.97, .45], [.86, .05], [.45, -.32], [0, -.45]], at = i => { const u = i / K, w = 1.22 * (1 - max(0, (u - .45) / .55) ** 2.3), rise = .42 * max(0, u - .4) ** 1.6; return prof.map(([a, y]) => [a * w, y + rise + (y < 0 ? -y * max(0, u - .6) * 1.6 : 0), -3.4 + 7.2 * u + (y > .3 ? .25 * u * u : 0)]); };
  const loft = (from, to, m) => { const p = []; for (let i = 0; i < K; i++) { const a = at(i), c = at(i + 1); for (let j = from; j < to; j++) for (const s of [1, -1]) { const q = [a[j], c[j], c[j + 1], a[j + 1]].map(([x, y, z]) => [s * x, y, z]), o = s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]; for (const e of o) p.push(...q[e]); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); m.side = THREE.DoubleSide; add(g, m); };
  loft(0, 1, white); loft(1, 2, teal); loft(2, 4, white);
  add(new THREE.BoxGeometry(2.36, .78, .08), white, 0, .39, -3.38); // ayna kıç
  const deck = new THREE.Shape(); for (let i = 0; i <= K; i++) { const [x, , z] = at(i)[1]; i ? deck.lineTo(x * .93, -z) : deck.moveTo(x * .93, -z); } for (let i = K; i >= 0; i--) { const [x, , z] = at(i)[1]; deck.lineTo(-x * .93, -z); }
  add(new THREE.ShapeGeometry(deck).rotateX(-PI / 2), wood, 0, .3); const bow = new THREE.Shape(); for (let i = 9; i <= K; i++) { const [x, , z] = at(i)[0]; i > 9 ? bow.lineTo(x, -z) : bow.moveTo(x, -z); } for (let i = K; i >= 9; i--) { const [x, , z] = at(i)[0]; bow.lineTo(-x, -z); }
  const lid = paint(0xf7f7f3, { side: THREE.DoubleSide }); add(new THREE.ShapeGeometry(bow).rotateX(-PI / 2), lid, 0, .86);
  add(new THREE.BoxGeometry(1.0, .62, .4), white, 0, .61, .62); const glass = add(new THREE.PlaneGeometry(1.9, .5), new THREE.MeshStandardMaterial({ color: 0x9fd4e2, transparent: true, opacity: .42, side: THREE.DoubleSide, roughness: .1 }), 0, 1.12, .86); glass.rotation.x = -.45;
  add(new THREE.TorusGeometry(.17, .018, 8, 24), dark, 0, 1.0, .36).rotation.x = -.5;
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(.42, .34, 1.7), teal, s * .82, .47, -1.5);
  // çeki direği ve makara
  for (const s of [-1, 1]) { const leg = add(new THREE.CylinderGeometry(.035, .035, 2.1, 10), steel, s * .52, 1.3, -2.5); leg.rotation.z = s * .24; } add(new THREE.CylinderGeometry(.035, .035, .62, 10).rotateZ(PI / 2), steel, 0, 2.31, -2.5);
  add(new THREE.CylinderGeometry(.2, .2, .5, 20).rotateZ(PI / 2), dark, 0, .55, -2.6); add(new THREE.BoxGeometry(.5, .8, .42), dark, 0, .62, -3.65);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; }); return root;
}
function chuteModel() {
  const N = 24, g = new THREE.SphereGeometry(4.9, N * 2, 9, 0, PI * 2, .09, 1.2).toNonIndexed(), p = g.attributes.position, c = new Float32Array(p.count * 3), col = ['#e4483a', '#f5b93a', '#f8f4ea', '#2a86b8'].map(h => new THREE.Color(h));
  for (let i = 0; i < p.count; i += 3) { let x = 0, z = 0; for (let j = 0; j < 3; j++) { x += p.getX(i + j); z += p.getZ(i + j); } const k = Math.floor((Math.atan2(z, x) / (PI * 2) + 1) * N) % N; for (let j = 0; j < 3; j++) col[k % 4].toArray(c, (i + j) * 3); }
  g.scale(1, .82, 1); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals();
  const root = new THREE.Group(), cap = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .8, emissive: 0xffffff, emissiveIntensity: .07 })); cap.position.y = 5.2; cap.castShadow = true;
  const l = []; for (let i = 0; i < N; i++) { const a = i / N * PI * 2, r = 4.9 * sin(1.29), y = 5.2 + 4.9 * .82 * cos(1.29); l.push(cos(a) * r, y, sin(a) * r, cos(a) > 0 ? .42 : -.42, 0, 0); }
  const lines = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(l, 3)), new THREE.LineBasicMaterial({ color: 0xf2efe6 }));
  root.add(cap, lines); return root;
}
// Uçarken görünen kendi bedenimiz: bar, askılar, oturak ve bacaklar. Köken: göz hizası, ileri -Z.
function harnessModel() {
  const root = new THREE.Group(), web = paint(0xd8412f, { roughness: .9 }), bar = paint(0xc9ced2, { metalness: .7, roughness: .3 }), skin = paint(0xcf9a74, { roughness: .8 }), short = paint(0x1c5672, { roughness: .9 });
  const rod = (a, b, r, m) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), o = new THREE.Mesh(new THREE.CapsuleGeometry(r, d.length(), 4, 10), m); o.position.copy(A).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); root.add(o); };
  rod([-.45, .62, -.12], [.45, .62, -.12], .018, bar);
  for (const s of [-1, 1]) { rod([s * .4, .6, -.12], [s * .25, -.72, .02], .016, web); rod([s * .11, -.8, -.1], [s * .14, -.76, -.36], .088, short); rod([s * .14, -.76, -.4], [s * .15, -.78, -.52], .062, skin); rod([s * .15, -.8, -.54], [s * .16, -1.2, -.6], .05, skin); rod([s * .16, -1.26, -.62], [s * .17, -1.29, -.76], .045, skin); }
  rod([-.2, -.9, 0], [.2, -.9, 0], .06, web); return root;
}

function createSound(audio) {
  let n = null;
  return (wind, motor, v) => {
    const { ctx, master } = audio.bus ?? {}; if (!ctx || (!n && !wind && !motor)) return;
    if (!n) {
      const buf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); src.buffer = buf; src.loop = true; f.type = 'bandpass'; f.Q.value = .6; g.gain.value = 0; src.connect(f).connect(g).connect(master); src.start();
      const o = ctx.createOscillator(), lf = ctx.createBiquadFilter(), m = ctx.createGain(); o.type = 'sawtooth'; lf.type = 'lowpass'; lf.frequency.value = 260; m.gain.value = 0; o.connect(lf).connect(m).connect(master); o.start(); n = { f, g, o, m };
    }
    const t = ctx.currentTime; n.g.gain.setTargetAtTime(wind * .16, t, .25); n.f.frequency.setTargetAtTime(320 + v * 45, t, .3); n.m.gain.setTargetAtTime(motor * .13, t, .2); n.o.frequency.setTargetAtTime(42 + v * 6, t, .2);
  };
}

export function createParasail(scene, player, clock, audio) {
  const boat = boatModel(), chute = chuteModel(), harness = harnessModel(), sound = createSound(audio); boat.rotation.order = 'YXZ'; boat.name = 'parasail-boat';
  const line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(21 * 3), 3)), new THREE.LineBasicMaterial({ color: 0xf3ead2 })); line.frustumCulled = false;
  // köpük izi
  const W = 70, trail = [], wg = new THREE.BufferGeometry(), wp = new Float32Array(W * 6), wc = new Float32Array(W * 8), ix = []; for (let i = 0; i < W - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  wg.setAttribute('position', new THREE.BufferAttribute(wp, 3)); wg.setAttribute('color', new THREE.BufferAttribute(wc, 4)); wg.setIndex(ix);
  const wake = new THREE.Mesh(wg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })); wake.renderOrder = 2; wake.frustumCulled = false;
  scene.add(boat, chute, harness, line, wake); chute.visible = harness.visible = line.visible = wake.visible = false;
  const hud = document.createElement('section'); hud.id = 'parasail'; hud.hidden = true; hud.innerHTML = '<strong></strong><span>W / S yüksel, alçal · A / D süzül · Fare ile bak · E iskeleye dön</span>'; document.body.append(hud); const info = hud.firstChild;
  let captain = null, flight = null, text = '', rest = new Flight(), away = 0;
  const ready = (async () => {
    const { scene: source, animations } = await new GLTFLoader().loadAsync(NPCS.find(n => n.id === 'barmen').url), body = clone(source);
    dressGuest(body, { model: 'man', room: 2, height: 1.78, colors: ['#f4f1e8', '#1f3f5c'], hat: 'cap' }); body.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
    body.position.set(0, .3, -.08); boat.add(body); const mixer = new THREE.AnimationMixer(body); mixer.clipAction(THREE.AnimationClip.findByName(animations, 'Idle')).play();
    const bones = rig(body), n = { body, bones, mixer, posed: Object.values(bones) }; for (const b of n.posed) b.userData.q = b.quaternion.clone(); captain = n;
  })().catch(e => console.error('Kaptan yüklenemedi:', e));

  function leave() { // iskelenin ucuna döner
    if (!flight) return; flight = null; rest = new Flight(); trail.length = 0; hud.hidden = true; document.body.classList.remove('parasailing'); chute.visible = harness.visible = line.visible = false;
    player.teleport({ x: END.x, y: END.y, z: END.z, yaw: PI, pitch: 0 });
  }
  const up = new THREE.Vector3(), eye = new THREE.Vector3(), a = new THREE.Vector3();
  return {
    ready, leave, get active() { return !!flight; }, get flight() { return flight; },
    near: () => !flight && nearPier(player),
    get hint() { return isOpen(clock.hour) ? 'E · Parasailing · Ücretsiz' : `Parasailing 0${OPEN}:00 – ${CLOSE}:00 arası açık`; },
    start() {
      if (flight || !isOpen(clock.hour)) return false; flight = new Flight(); clock.normal(); trail.length = 0; text = ''; hud.hidden = false; document.body.classList.add('parasailing');
      player.keys.clear(); player.vel.set(0, 0, 0); player.yaw = PI; player.pitch = .05; return true;
    },
    update(dt, t) {
      const k = c => Number(player.keys.has(c));
      if (flight) { flight.update(dt, { up: max(k('KeyW'), k('ArrowUp')) - max(k('KeyS'), k('ArrowDown')), right: max(k('KeyD'), k('ArrowRight')) - max(k('KeyA'), k('ArrowLeft')) }); if (flight.done) leave(); }
      const f = flight ?? rest, { boat: B, dir: D, v } = f, far = Math.hypot(player.pos.x - B.x, player.pos.z - B.z);
      boat.visible = wake.visible = far < 420; if (!boat.visible) { sound(0, 0, 0); return; }
      const yaw = Math.atan2(D.x, D.z), next = COURSE.getTangentAt(min(1, (f.s + 6) / LAP)), bend = D.z * next.x - D.x * next.z, plane = v / CRUISE;
      boat.position.set(B.x, mix(seaAt(B.x, B.z, t), SEA_Y, plane * .5) + .16 * plane, B.z); boat.rotation.set(-.075 * plane + .012 * sin(t * 1.1) + .012 * plane * sin(t * 7), yaw, -bend * 1.1 * plane + .022 * sin(t * .9));
      if (captain && far < 130) { const n = captain; for (const b of n.posed) b.quaternion.copy(b.userData.q); n.mixer.update(dt); for (const b of n.posed) b.userData.q.copy(b.quaternion); turn(n, 'la', X, -.85); turn(n, 'ra', X, -.85); turn(n, 'lf', X, -.35); turn(n, 'rf', X, -.35); if (flight) turn(n, 'head', Y, .35 * sin(t * .5)); }
      // iz: kıçtan geçtiği noktalar
      const sx = B.x - D.x * STERN, sz = B.z - D.z * STERN; if (v > .5 && (!trail.length || Math.hypot(sx - trail[0].x, sz - trail[0].z) > 1.3)) { trail.unshift({ x: sx, z: sz, dx: D.x, dz: D.z, a: plane }); if (trail.length > W - 1) trail.pop(); }
      for (let i = 0; i < W; i++) {
        const q = i ? trail[min(i - 1, trail.length - 1)] : { x: sx, z: sz, dx: D.x, dz: D.z, a: plane }, e = q ?? { x: sx, z: sz, dx: 0, dz: 0, a: 0 }, w = .75 + i * .055, y = seaAt(e.x, e.z, t) + .035, al = i > trail.length ? 0 : .62 * e.a * (1 - i / W) ** 1.4;
        wp.set([e.x - e.dz * w, y, e.z + e.dx * w, e.x + e.dz * w, y, e.z - e.dx * w], i * 6); wc.set([.93, .98, 1, al, .93, .98, 1, al * .85], i * 8);
      }
      wg.attributes.position.needsUpdate = wg.attributes.color.needsUpdate = true;
      sound(flight ? min(1, .12 + plane * .6 + max(0, f.pos.y) / 90) : 0, (flight ? .25 + .75 * plane : 0) * (1 - soft(4, 95, far)), v);
      if (!flight) return;
      const p = f.pos, sway = .05 * sin(t * .8) + f.drift * .035; player.pos.copy(p); player.vel.set(0, 0, 0); player.swim = false; player.eyeY = p.y; player.apply(0); player.cam.rotation.z = -sway * .5; eye.copy(player.cam.position);
      up.set(-D.x * .3 * plane, 1, -D.z * .3 * plane).addScaledVector(a.set(-D.z, 0, D.x), sway).normalize();
      const fill = soft(0, 2.4, f.t); chute.visible = harness.visible = line.visible = true;
      harness.position.copy(eye); harness.rotation.set(0, yaw + PI, 0); chute.position.copy(eye).addScaledVector(up, .62); chute.quaternion.setFromUnitVectors(Y, up).multiply(q0.setFromAxisAngle(Y, yaw + PI)); chute.scale.set(fill, mix(.4, 1, fill), fill);
      boat.updateMatrixWorld(); const from = a.set(0, 2.31, -2.5).applyMatrix4(boat.matrixWorld), to = eye.clone().add(new THREE.Vector3(D.x * .12, .6, D.z * .12)), L = line.geometry.attributes.position, sag = mix(1.2, .35, plane) * from.distanceTo(to) / 40;
      for (let i = 0; i <= 20; i++) { const u = i / 20; L.setXYZ(i, mix(from.x, to.x, u), mix(from.y, to.y, u) - sag * 4 * u * (1 - u), mix(from.z, to.z, u)); } L.needsUpdate = true;
      away = f.t < 1.5 ? 'Hazır ol, tekne kalkıyor' : f.left < 150 ? 'İskeleye iniliyor' : f.wet ? 'Ayakların suda!' : `${Math.round(v * 3.6)} km/sa`;
      const now = `Yükseklik ${max(0, Math.round(p.y - SEA_Y))} m · ${away}`; if (now !== text) info.textContent = text = now;
    },
  };
}
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), q0 = new THREE.Quaternion();
