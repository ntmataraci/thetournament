import * as THREE from 'three';
import { F1, SEA_Y } from './layout.js';
import { CORRIDOR, night, floorOf, alone, twinSpot, VANISH, CREEP, deep, LONG, monsterAt } from './eggRules.js';

const lam = (color, o) => new THREE.MeshLambertMaterial({ color, ...o });
// Soluk mavi elbiseli, el ele iki küçük kız
function twins(patch) {
  const root = new THREE.Group(), dress = lam(0x9fb8cc), skin = lam(0xd9c4b6), hair = lam(0x2a1c16), white = lam(0xf0ece4), black = lam(0x15120f), pink = lam(0xb98a94); for (const m of [dress, skin, hair, white, black, pink]) patch?.(m);
  const add = (g, geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; }, heads = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.x = s * .235; root.add(g);
    for (const k of [-1, 1]) { add(g, new THREE.CylinderGeometry(.036, .032, .3, 10), white, k * .06, .22, 0); add(g, new THREE.CylinderGeometry(.04, .036, .16, 10), skin, k * .06, .43, 0); add(g, new THREE.SphereGeometry(.052, 12, 8).scale(.85, .6, 1.5), black, k * .06, .04, .025); }
    add(g, new THREE.LatheGeometry([[.205, .46], [.19, .5], [.13, .72], [.105, .8], [.118, .95], [.06, 1.0]].map(p => new THREE.Vector2(...p)), 24), dress, 0, 0, 0).scale.z = .82;
    add(g, new THREE.TorusGeometry(.107, .012, 8, 24).rotateX(Math.PI / 2), pink, 0, .8, 0).scale.z = .85; add(g, new THREE.CylinderGeometry(.034, .038, .07, 10), skin, 0, 1.01, 0);
    const head = new THREE.Group(); head.position.y = 1.13; g.add(head); heads.push(head);
    add(head, new THREE.SphereGeometry(.1, 20, 16).scale(.9, 1.08, .95), skin, 0, 0, 0); add(head, new THREE.SphereGeometry(.112, 20, 14, 0, Math.PI * 2, 0, 1.75).rotateX(-.55).scale(.96, 1.08, 1), hair, 0, .012, -.008); add(head, new THREE.CapsuleGeometry(.082, .15, 6, 14).scale(1.12, 1, .55), hair, 0, -.1, -.062);
    for (const k of [-1, 1]) { add(head, new THREE.SphereGeometry(.0165, 10, 8), black, k * .034, .012, .083); add(head, new THREE.CapsuleGeometry(.024, .17, 4, 8), hair, k * .088, -.08, .0); }
    add(head, new THREE.BoxGeometry(.03, .004, .004), pink, 0, -.05, .09); add(head, new THREE.SphereGeometry(.02, 8, 6).scale(2, 1, .7), pink, s * .07, .1, .03);
    const arm = (dir, tilt) => { const a = new THREE.Group(); a.position.set(dir * .112, .93, 0); a.rotation.z = dir * tilt; g.add(a); add(a, new THREE.SphereGeometry(.045, 10, 8), dress, 0, -.01, 0); add(a, new THREE.CapsuleGeometry(.024, .3, 4, 8), skin, 0, -.2, 0); add(a, new THREE.SphereGeometry(.029, 8, 6), skin, 0, -.39, 0); };
    arm(-s, .3); arm(s, .1); // iç kollar ortada birleşir
  }
  const shade = new THREE.Mesh(new THREE.CircleGeometry(.42, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .4, depthWrite: false })); shade.position.y = .012; root.add(shade);
  root.visible = false; root.name = 'ikizler'; return { root, heads };
}
// Derinden gelen dev yılan balığı: kemikli sırt, açılan çene, parlayan gözler
function leviathan() {
  const N = 46, root = new THREE.Group(), skin = lam(0x16302f, { emissive: 0x04100f }), pale = lam(0x4d6b5f), o = new THREE.Object3D(); root.name = 'canavar'; root.visible = false;
  const body = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), skin, N), belly = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), pale, N), fin = new THREE.InstancedMesh(new THREE.ConeGeometry(.5, 1, 4), skin, N), glow = new THREE.InstancedMesh(new THREE.SphereGeometry(.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0x54ffd8, fog: false }), N * 2);
  for (const m of [body, belly, fin, glow]) { m.frustumCulled = false; root.add(m); }
  const head = new THREE.Group(), jaw = new THREE.Group(), add = (g, geo, m, x, y, z) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.frustumCulled = false; g.add(q); return q; }; root.add(head); head.add(jaw);
  add(head, new THREE.SphereGeometry(1, 20, 14).scale(.86, .56, 1.5), skin, 0, .2, .5); add(head, new THREE.SphereGeometry(.7, 14, 8).scale(.86, .2, 1.7), lam(0x4a1219, { emissive: 0x2a0508 }), 0, -.13, .62); jaw.position.set(0, -.12, -.2); add(jaw, new THREE.SphereGeometry(1, 18, 10).scale(.74, .24, 1.35), skin, 0, -.16, .85);
  const tooth = new THREE.ConeGeometry(.05, .34, 7), bone = lam(0xe9e2c6, { emissive: 0x3a382c });
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const z = 1.95 - i * .19, x = s * .74 * Math.sqrt(Math.max(.02, 1 - ((z - .5) / 1.5) ** 2)); add(head, tooth, bone, x, -.16, z).rotation.x = Math.PI; add(jaw, tooth, bone, x * .86, .08, z + .12).scale.y = .8; }
  for (const s of [-1, 1]) { add(head, new THREE.SphereGeometry(.15, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffd23a, fog: false }), s * .62, .44, 1.0); add(head, new THREE.SphereGeometry(.07, 8, 8).scale(.5, 1.7, 1), new THREE.MeshBasicMaterial({ color: 0x120500, fog: false }), s * .72, .45, 1.08); }
  const at = new THREE.Vector3(), to = new THREE.Vector3();
  return { root, update(t, origin) {
    at.set(...monsterAt(t, origin)); to.set(...monsterAt(t + .12, origin)); head.position.copy(at); head.lookAt(to);
    const close = Math.max(0, 1 - Math.abs(t - 7.6) / 2.2); if (close) { const q = head.quaternion.clone(); head.lookAt(origin.x, origin.y + 1.2, origin.z); head.quaternion.slerpQuaternions(q, head.quaternion.clone(), Math.min(1, close * 1.6)); } // tam yaklaştığında sana döner
    jaw.rotation.x = .12 + .62 * close + .05 * Math.sin(t * 3);
    for (let i = 0; i < N; i++) {
      const s = t - .11 * (i + 1), r = .74 * Math.min(1, .72 + i * .06) * (1 - (i / N) ** 2.2) + .05; at.set(...monsterAt(s, origin)); to.set(...monsterAt(s + .1, origin)); at.y += .22 * Math.sin(s * 3.2); o.position.copy(at); o.lookAt(to); o.scale.set(r, r * .95, .85); o.updateMatrix(); body.setMatrixAt(i, o.matrix);
      const q = o.quaternion.clone(); o.position.y -= r * .28; o.scale.set(r * .8, r * .8, .8); o.updateMatrix(); belly.setMatrixAt(i, o.matrix); o.position.y += r * 1.35; o.scale.set(.12, .75 * r + .1, .7); o.updateMatrix(); fin.setMatrixAt(i, o.matrix);
      for (const k of [0, 1]) { o.position.set(k ? r * .97 : -r * .97, .08, 0).applyQuaternion(q).add(at); o.scale.setScalar(i % 3 ? .55 : 1.1); o.updateMatrix(); glow.setMatrixAt(i * 2 + k, o.matrix); }
    }
    for (const m of [body, belly, fin, glow]) m.instanceMatrix.needsUpdate = true;
  } };
}

// Gizli sürprizler. Yalnız sen görürsün: arkadaşının ekranında olmaz.
export function createEggs({ scene, patch, player, clock, audio, npcs, friends, organ, onVanish }) {
  const kids = twins(patch), beast = leviathan(), seen = { kids: new Set(), beast: -1, organ: -1 }; scene.add(kids.root, beast.root);
  let wait = 0, state = null, unseen = 0, dark = 0, looked = false, dive = 0, trip = -1, origin = null, tune = -1, step = -1; const today = () => Math.floor(clock.minutes / 1440);
  function tone(freq, to, len, gain, type = 'sine', cut = 900, delay = 0) {
    const bus = audio.bus; if (!bus) return; const { ctx, master } = bus, t = ctx.currentTime + delay, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + len); f.type = 'lowpass'; f.frequency.value = cut;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + len * .25); g.gain.linearRampToValueAtTime(0, t + len); o.connect(f).connect(g).connect(master); o.start(t); o.stop(t + len + .05);
  }
  const giggle = () => { for (let i = 0; i < 7; i++) tone(620 - i * 22 + (i % 2) * 90, 540 - i * 20, .11, .07, 'triangle', 1800, i * .13); };
  const facing = x => { const dx = x - player.pos.x, dz = CORRIDOR.z - player.pos.z; return -(dx * Math.sin(player.yaw) + dz * Math.cos(player.yaw)) / Math.hypot(dx, dz) > .62; };
  function others() { return [...npcs.list.filter(n => !n.asleep && n.root.visible).map(n => n.root.position), ...friends().map(([x, y, z]) => ({ x, y, z }))]; }
  function ghosts(dt) {
    dark = Math.max(0, dark - dt); const f = night(clock.minutes) && !player.fly ? floorOf(player.pos) : -1;
    if (!state) {
      if (f < 0 || seen.kids.has(today() * 2 + f) || !alone(f, others())) { wait = 0; return; } if ((wait += dt) < 5) return;
      state = { f, x: twinSpot(player.pos.x) }; unseen = 0; looked = false; dark = .5; tone(58, 46, 5, .16, 'sawtooth', 160); // ışıklar bir an titrer
    }
    const p = player.pos, r = kids.root, d = Math.abs(state.x - p.x); r.visible = dark < .3; r.position.set(state.x, state.f * F1, CORRIDOR.z); r.rotation.y = Math.atan2(p.x - state.x, p.z - CORRIDOR.z);
    kids.heads.forEach((h, i) => { h.rotation.z = (i ? -1 : 1) * (looked ? .16 : 0); }); // baktıktan sonra başları yana yatar
    const on = facing(state.x); if (on) { if (unseen > .9 && looked) { giggle(); } looked = true; unseen = 0; } else if (looked) { const was = unseen; unseen += dt; if (was < .9 && unseen >= .9 && d - CREEP > VANISH) state.x += Math.sign(p.x - state.x) * CREEP; }
    if (f !== state.f || d < VANISH || !alone(state.f, others())) { seen.kids.add(today() * 2 + state.f); if (r.visible) onVanish?.(state.x, state.f, CORRIDOR.z, r.rotation.y); state = null; wait = 0; r.visible = false; dark = f < 0 ? 0 : 1.1; if (f >= 0) { giggle(); tone(300, 60, 1.2, .2, 'sawtooth', 500); } }
  }
  function monster(dt) {
    if (trip < 0) {
      dive = seen.beast !== today() && !player.fly && deep(player) ? dive + dt : 0; if (dive < 3.5) return;
      trip = 0; seen.beast = today(); origin = player.pos.clone(); tone(44, 30, 7, .6, 'sawtooth', 130); tone(70, 38, 6, .25, 'triangle', 220, 1.5);
    }
    const was = trip; trip += dt; origin.lerp(player.pos, 1 - Math.exp(-dt * .8)); if (was < 7 && trip >= 7) { tone(95, 34, 2.4, .9, 'sawtooth', 420); tone(160, 52, 1.8, .4, 'square', 600, .1); }
    if (trip > LONG + 4 || !player.swim) { trip = -1; dive = 0; beast.root.visible = false; return; } beast.root.visible = true; beast.update(trip, origin);
  }
  const NOTES = [57, 60, 64, 63, 60, 57, 56, 57, 52, 52]; // gece 03:00'te lobideki org kendi kendine çalar
  function haunt(dt) {
    const m = clock.minutes % 1440;
    if (tune < 0) { if (m < 180 || m > 240 || seen.organ === today() || organ.active || !audio.bus || player.fly || Math.hypot(organ.at.x - player.pos.x, organ.at.z - player.pos.z) > 13 || Math.abs(player.pos.y - organ.at.y) > 5 || organ.near(player.pos)) return; tune = 0; step = -1; seen.organ = today(); }
    tune += dt; const i = Math.floor(tune / .62); if (i !== step) { if (step >= 0) audio.organNoteOff('hayalet'); step = i; if (i >= NOTES.length || organ.near(player.pos) || organ.active) { tune = -1; return; } audio.organNoteOn('hayalet', NOTES[i], 'org'); }
  }
  return {
    get light() { return dark > 0 ? (Math.sin(dark * 70) > .2 ? .7 : .04) : 1; }, get twins() { return state; }, get monster() { return trip; }, kids, beast,
    update(dt) { if (!dt) return; ghosts(dt); monster(dt); haunt(dt); },
  };
}
