import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { dressGuest } from './wardrobe.js';
import { inPlace } from './npcs.js';
import { VISIT, COPS, EAR, TALK, WARN, SPEED, pathOf, along } from './policeRules.js';

function officer(asset, def) {
  const body = clone(asset.scene); dressGuest(body, { ...def, hat: 'cap', colors: ['#22386b', '#141b2b'], pattern: 'plain', trousers: true }); body.updateMatrixWorld(true);
  const gold = new THREE.MeshStandardMaterial({ color: 0xe6bf56, metalness: .5, roughness: .35 }), hat = body.getObjectByName('headwear'), star = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .008, 6).rotateX(Math.PI / 2), gold); star.position.set(0, .045, .092); hat.add(star);
  const c = document.createElement('canvas'); c.width = 256; c.height = 80; const g = c.getContext('2d'); g.fillStyle = '#16233f'; g.fillRect(0, 0, 256, 80); g.fillStyle = '#fff'; g.font = 'bold 60px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('POLİS', 128, 43); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const chest = body.getObjectByName('mixamorigSpine2'), y = def.height * .74; for (const [w, x, z, turn] of [[.24, 0, -.155, Math.PI], [.1, -.09, .15, 0]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * .31), new THREE.MeshLambertMaterial({ map })); m.position.set(x, y, z); m.rotation.y = turn; chest.attach(m); }
  return body;
}
// Üçüncü gün 12:00: iki polis gelir, resepsiyona kayıpları sorar, eli boş döner
export function createPolice({ scene, patch, npcs, player, clock, saves, speech, announce, voiceover }) {
  const old = saves.part('polis', () => [state]); let state = Array.isArray(old) && [1, 2].includes(old[0]) ? old[0] : 0,  list = null, t = 0, phase = null, line = -1, left = 0, warned = false;
  const paths = COPS.map(pathOf), back = paths.map(p => [...p].reverse()), find = id => npcs.list.find(n => n.id === id), who = id => list.find(o => o.id === id) ?? find(id);
  function build() {
    list = COPS.map(def => {
      const asset = npcs.asset(find(def.from).def.url), body = officer(asset, def), root = new THREE.Group(); root.name = def.id; root.add(body); body.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; o.frustumCulled = false; patch?.(o.material); } });
      const mixer = new THREE.AnimationMixer(body), w = inPlace(THREE.AnimationClip.findByName(asset.animations, 'Walk')), idle = mixer.clipAction(THREE.AnimationClip.findByName(asset.animations, 'Idle')), walk = mixer.clipAction(w.clip); idle.play(); walk.play(); walk.timeScale = SPEED / w.speed; idle.time = def.lag; scene.add(root); return { ...def, root, mixer, idle, walk, k: 1 };
    });
  }
  function end() { state = line >= TALK.length ? 1 : 2; phase = null; for (const o of list ?? []) scene.remove(o.root); list = null; saves.save(); }
  function move(dt, routes) { let all = true; list.forEach((o, i) => { const [x, z, yaw, there] = along(routes[i], t - o.lag), stay = there || t < o.lag; all &&= there; o.root.position.set(x, 0, z); const face = there ? Math.PI : yaw, a = face - o.root.rotation.y; o.root.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * (1 - Math.exp(-dt * 6)); o.k += ((stay ? 0 : 1) - o.k) * (1 - Math.exp(-dt * 7)); }); return all; }
  function say([id, text, len]) { const n = who(id); if (n) speech(n, null, text); left = len; }
  return {
    get phase() { return phase; }, get state() { return state; }, get done() { return state > 0; }, get line() { return line; }, get list() { return list; },
    // hush: rehber ya da sohbet açık; yürüyüş sürer, konuşma bekler
    update(dt, hush) {
      if (state || !dt) return; const m = clock.minutes, p = player.pos;
      if (!phase) { if (m < VISIT.from || !npcs.nav.ready || !npcs.list.length) return; if (m > VISIT.to) { state = 2; saves.save(); return; } build(); voiceover?.preload([...TALK, WARN].map(l => l[1])); phase = 'come'; t = 0; line = -1; left = 0; announce('Otelin önünde bir polis arabası durdu. İki polis lobiye giriyor.'); }
      if (m > VISIT.to + 180) { end(); return; } // gün atlandı
      t += dt; const near = Math.hypot(p.x - 7.2, p.y * 2, p.z + 5.3);
      if (phase === 'come' && move(dt, paths)) { phase = 'wait'; }
      else if (phase === 'wait' || phase === 'talk') {
        move(dt, paths); if (phase === 'wait') { if (m > VISIT.to) { phase = 'go'; t = 0; } else if (near < EAR && !hush) { phase = 'talk'; left = .6; } }
        else if (!hush && (left -= dt) <= 0) { if (++line < TALK.length) say(TALK[line]); else { phase = 'go'; t = 0; } }
      } else if (phase === 'go') {
        const gone = move(dt, back), s = list[1]; if (!warned && !hush && line >= TALK.length && t > 1.6 && Math.hypot(p.x - s.root.position.x, p.z - s.root.position.z) < 6 && Math.abs(p.y) < 1) { warned = true; say(WARN); } if (gone) { end(); return; }
      }
      for (const o of list) { o.root.visible = o.root.position.distanceTo(p) < 60; o.walk.setEffectiveWeight(o.k); o.idle.setEffectiveWeight(1 - o.k); o.mixer.update(dt); }
    },
  };
}
