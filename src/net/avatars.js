import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { NPCS, inPlace } from '../world/npcs.js';
import { dressGuest } from '../world/wardrobe.js';
import { POSES, rig } from '../world/poses.js';

// Odadaki arkadaşların görünümü. look: karakter seçimi
export const LOOKS = [['coat', 'Palto', 'lobi', 1.7], ['man', 'Tişört', 'barmen', 1.8], ['blonde', 'Atlet', 'bar-misafiri', 1.7], ['glasses', 'Gözlük', 'kasiyer', 1.72], ['leather', 'Deri ceket', 'karsilama', 1.74]];
const TINT = [['#c8352c', '#26303c'], ['#2f7fd0', '#2b2b33'], ['#2f9a5a', '#3a2f28'], ['#d8a21f', '#2a2f45'], ['#8a49c4', '#22303a'], ['#e06a9a', '#30324a'], ['#17a2a2', '#3b2b2b'], ['#e2762b', '#1f3040']];
const loader = new GLTFLoader(), files = new Map(), turn = a => Math.atan2(Math.sin(a), Math.cos(a));

function tag(name) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d'); g.font = '600 50px Segoe UI'; const w = Math.min(500, g.measureText(name).width + 44);
  g.fillStyle = 'rgba(19,43,42,.85)'; g.beginPath(); g.roundRect(256 - w / 2, 8, w, 80, 22); g.fill(); g.fillStyle = '#ffe6ab'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, 256, 50, 470);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false })); s.scale.set(1.25, .235, 1); return s;
}
function chute(color) { // parasailing yaparken başının üstündeki paraşüt
  const g = new THREE.Group(), dome = new THREE.Mesh(new THREE.SphereGeometry(3.4, 24, 8, 0, Math.PI * 2, 0, 1.15), new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide })); dome.position.y = 5.2; g.add(dome);
  const pts = []; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; pts.push(new THREE.Vector3(0, 1.2, 0), new THREE.Vector3(Math.cos(a) * 3.1, 6.6, Math.sin(a) * 3.1)); }
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xf4efe2 }))); g.visible = false; return g;
}

export function createAvatars(scene, patch) {
  const list = new Map();
  async function add(id, { name, look }) {
    const [model, , npc, height] = LOOKS[look] ?? LOOKS[0], url = NPCS.find(n => n.id === npc).url, a = { name, root: new THREE.Group(), goal: null, k: 0, w: 0, t: 0, seed: id.length + look, shown: null }; list.set(id, a);
    if (!files.has(url)) files.set(url, loader.loadAsync(url)); let file; try { file = await files.get(url); } catch (e) { files.delete(url); console.error('Arkadaş modeli yüklenemedi', e); return; } if (list.get(id) !== a) return;
    const body = clone(file.scene), num = id === 'h' ? 0 : Number(id.slice(1)) || 1, colors = TINT[num % TINT.length];
    dressGuest(body, { model, height, colors, room: num }); body.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; o.frustumCulled = false; patch?.(o.material); } });
    const mixer = new THREE.AnimationMixer(body), w = inPlace(THREE.AnimationClip.findByName(file.animations, 'Walk'));
    Object.assign(a, { body, mixer, idle: mixer.clipAction(THREE.AnimationClip.findByName(file.animations, 'Idle')), walk: mixer.clipAction(w.clip), pace: w.speed, bones: rig(body), tag: tag(name), chute: chute(colors[0]) });
    a.idle.play(); a.walk.play(); a.walk.setEffectiveWeight(0); a.posed = Object.values(a.bones); for (const b of a.posed) b.userData.q = b.quaternion.clone();
    a.tag.position.y = height + .3; a.root.add(body, a.tag, a.chute); a.root.name = 'arkadas:' + id; a.root.visible = false; scene.add(a.root);
  }
  function remove(id) { const a = list.get(id); list.delete(id); if (!a?.body) return; scene.remove(a.root); a.tag.material.map.dispose(); a.tag.material.dispose(); a.body.traverse(o => { if (o.isMesh) o.material.dispose(); }); }
  // s: [x, y, z, yaw, duruş]; duruş: 0 ayakta, 1 oturuyor, 2 yüzüyor, 3 paraşütte, 4 görünmez (uçuş kamerası)
  function place(id, s) { const a = list.get(id); if (a) a.goal = s; }
  function update(dt) {
    for (const a of list.values()) {
      if (!a.body || !a.goal) continue; const [x, y, z, yaw, mode] = a.goal, p = a.root.position; a.root.visible = mode !== 4; if (mode === 4) continue;
      const d = Math.hypot(x - p.x, y - p.y, z - p.z), e = d > 6 ? 1 : 1 - Math.exp(-dt * 9), px = p.x, pz = p.z; p.set(p.x + (x - p.x) * e, p.y + (y - p.y) * e, p.z + (z - p.z) * e); a.root.rotation.y += turn(yaw + Math.PI - a.root.rotation.y) * (1 - Math.exp(-dt * 10));
      const v = d > 6 || !dt ? 0 : Math.hypot(p.x - px, p.z - pz) / dt; a.k += (Math.min(1, v / 1.2) * (mode === 0 ? 1 : 0) - a.k) * (1 - Math.exp(-dt * 8)); a.t += dt;
      a.walk.timeScale = Math.max(.6, Math.min(2.6, v / a.pace)); a.walk.setEffectiveWeight(a.k); a.idle.setEffectiveWeight(1 - a.k);
      for (const b of a.posed) b.quaternion.copy(b.userData.q); a.mixer.update(dt); for (const b of a.posed) b.userData.q.copy(b.quaternion);
      a.body.position.set(0, 0, 0); a.body.rotation.set(0, 0, 0); const pose = [null, 'sit', 'swim', 'sit'][mode];
      if (pose !== a.shown) { a.w = 0; a.shown = pose; } a.w = Math.min(1, a.w + dt * 3); if (pose) POSES[pose](a, a.w, a.t);
      a.chute.visible = mode === 3;
    }
  }
  return { list, add, remove, place, update, clear() { for (const id of [...list.keys()]) remove(id); } };
}
