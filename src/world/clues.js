import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { late, inLobby } from './omenRules.js';
import { VISIT } from './policeRules.js';
import { PHONE } from './rumorRules.js';
import { F1 } from './layout.js';

// Güne göre ortaya çıkan eşyalar (Tripo modelleri): [resim, en büyük ölçüsü, yer, yön, ne zaman, bakınca yazan]
const FILES = { bavul: new URL('../../yardimci/esyalar/bavul.glb', import.meta.url).href, araba: new URL('../../yardimci/esyalar/polis-arabasi.glb', import.meta.url).href, bebek: new URL('../../yardimci/esyalar/bebek.glb', import.meta.url).href, telefon: new URL('../../yardimci/esyalar/telefon.glb', import.meta.url).href, uniforma: new URL('../../yardimci/esyalar/uniforma.glb', import.meta.url).href };
export const DESK = { x: 10.3, y: 1.14, z: -6.36 };
export function createClues({ scene, patch, physics, player, camera, clock, audio, voiceover, saves, police, leader, announce }) {
  const old = saves.part('esya', () => [calls, answered]); let calls = Array.isArray(old) && Number.isInteger(old[0]) ? old[0] : 0, answered = Array.isArray(old) && Number.isInteger(old[1]) ? old[1] : -1, doll = null, look = null, ring = 0, quiet = 16, step = -1;
  const day = () => Math.floor(clock.minutes / 1440), night = () => Math.floor((clock.minutes + 60) / 1440), hour = () => clock.minutes % 1440 / 60, loader = new GLTFLoader(), dir = new THREE.Vector3(), eye = new THREE.Vector3(); loader.setMeshoptDecoder(MeshoptDecoder);
  const items = [
    { file: 'bavul', size: .68, at: () => day() === 4 ? [-2.1, 0, 7.4, .5] : [-9.75, 0, -.05, -.4], on: () => day() === 4 && hour() >= 9 || day() === 5, text: () => day() === 4 ? 'Bora’nın bavulu. Etiketinde yalnızca “Mavi Koy” yazıyor, geliş de dönüş de.' : 'Bora’nın bavulu. Kapının önünde ne işi var?' },
    { file: 'araba', size: 4.7, at: () => [2.7, 0, -22.5, 0], on: () => clock.minutes >= VISIT.from && !!police.phase, text: () => '', solid: [2.35, 1.05, 1.4] },
    { file: 'telefon', size: .27, at: () => [DESK.x, DESK.y, DESK.z, Math.PI], on: () => true, text: () => ring > 0 ? 'E · Telefonu aç' : '' },
    { file: 'uniforma', size: .44, at: () => [5.5, 1.14, -6.36, 0], on: () => day() === 5 && hour() >= 8 || day() === 6, text: () => { const l = leader(); return `Katlanmış bir garson üniforması. Yakasında iğneli kâğıt: “${l.id === 'player' ? 'Senin bedenin' : l.name}”`; } },
    { file: 'bebek', size: .46, at: () => doll ? [doll.x, doll.f * F1, doll.z, doll.yaw] : [0, -50, 0, 0], on: () => !!doll && night() === doll.night && late(clock.minutes), text: () => 'Porselen bir bebek. Elbisesi ıslak.' },
  ];
  const ready = Promise.allSettled(items.map(async i => {
    const { scene: s } = await loader.loadAsync(FILES[i.file]), box = new THREE.Box3().setFromObject(s), size = box.getSize(new THREE.Vector3()), k = i.size / Math.max(size.x, size.y, size.z), c = box.getCenter(new THREE.Vector3()), g = new THREE.Group();
    s.position.set(-c.x, -box.min.y, -c.z); g.add(s); g.scale.setScalar(k); g.name = 'ipucu:' + i.file; s.traverse(o => { if (!o.isMesh) return; const m = o.material; o.material = new THREE.MeshLambertMaterial({ map: m.map, color: m.color }); patch?.(o.material); o.castShadow = i.file === 'araba'; o.receiveShadow = true; }); g.visible = false; scene.add(g); i.group = g; i.high = size.y * k;
    if (i.solid) { const [w, l, h] = i.solid, [x, y, z] = i.at(); i.col = physics.add({ x0: x - l, x1: x + l, y0: y, y1: y + h, z0: z - w, z1: z + w }); i.col.off = true; }
  }));
  // ıslak ayak izleri: kızların durduğu yerden bebeğe kadar
  const prints = new THREE.Group(), wet = new THREE.MeshBasicMaterial({ color: 0x0a1014, transparent: true, opacity: .42, depthWrite: false }); prints.visible = false; scene.add(prints); for (let i = 0; i < 12; i++) { const f = new THREE.Mesh(new THREE.CircleGeometry(.05, 12).rotateX(-Math.PI / 2).scale(1.7, 1, .8), wet); f.position.set(.32 + (i >> 2) * .42 + (i % 2) * .16, .013, (i & 2 ? .24 : -.24) + (i % 2 ? .06 : -.06)); prints.add(f); }
  function bell() { const bus = audio.bus; if (!bus) return; const { ctx, master } = bus, d = Math.hypot(player.pos.x - DESK.x, player.pos.z - DESK.z), v = .16 * Math.max(.12, 1 - d / 24); for (let k = 0; k < 2; k++) if (!audio.sample('telefon-zili', { volume: v * 2.4, delay: k * .62 })) for (const f of [1180, 1490]) { const t = ctx.currentTime + k * .62, o = ctx.createOscillator(), l = ctx.createOscillator(), a = ctx.createGain(), g = ctx.createGain(); o.frequency.value = f; o.type = 'triangle'; l.frequency.value = 22; l.type = 'square'; a.gain.value = .5; l.connect(a.gain); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .02); g.gain.setValueAtTime(v, t + .4); g.gain.linearRampToValueAtTime(0, t + .5); o.connect(a).connect(g).connect(master); o.start(t); l.start(t); o.stop(t + .55); l.stop(t + .55); } }
  const reach = () => !player.fly && !player.seat && ring > 0 && Math.abs(player.pos.y) < 1 && Math.hypot(player.pos.x - DESK.x, player.pos.z - DESK.z) < 1.9;
  return {
    items, ready, get ring() { return ring; }, set ring(v) { ring = v; }, get doll() { return doll; }, get calls() { return calls; }, get looking() { return look?.file ?? null; },
    drop(x, f, z, yaw) { doll = { x, f, z, yaw, night: night() }; }, // ikizler kaybolunca geride kalan
    hint: () => reach() ? 'E · Telefonu aç' : player.fly || !look ? '' : look.text(),
    key() { if (!reach()) return false; ring = 0; step = -1; answered = night(); announce(PHONE[calls % PHONE.length]); voiceover?.play(PHONE[calls % PHONE.length], { phone: true }); calls++; saves.save(); return true; },
    update(dt) {
      const p = player.pos; look = null; camera.getWorldPosition(eye); camera.getWorldDirection(dir); let best = .955;
      for (const i of items) {
        if (!i.group) continue; const on = i.on(), g = i.group; if (i.col) i.col.off = !on; if (!on) { g.visible = false; continue; } const [x, y, z, yaw] = i.at(); g.position.set(x, y, z); g.rotation.y = yaw; const d = Math.hypot(x - eye.x, y - eye.y, z - eye.z); g.visible = d < (i.solid ? 90 : 26);
        if (i.solid || d > 3.4) continue; const dx = x - eye.x, dy = y + i.high / 2 - eye.y, dz = z - eye.z, c = (dx * dir.x + dy * dir.y + dz * dir.z) / Math.hypot(dx, dy, dz); if (c > best) { best = c; look = i; }
      }
      prints.visible = items[4].group?.visible ?? false; if (prints.visible) { prints.position.set(doll.x, doll.f * F1, doll.z); prints.rotation.y = doll.yaw - Math.PI / 2; }
      if (!dt) return;
      if (ring > 0) { ring -= dt; const s = Math.floor(ring / 3); if (s !== step) { step = s; bell(); } if (ring <= 0) { answered = night(); step = -1; } }
      else if (late(clock.minutes) && night() >= 2 && answered !== night() && inLobby(p) && !player.fly) { if ((quiet -= dt) <= 0) { quiet = 16; ring = 27; step = -1; voiceover?.preload([PHONE[calls % PHONE.length]]); announce('Resepsiyondaki telefon çalıyor.'); } } else quiet = Math.max(quiet, 8);
    },
  };
}
