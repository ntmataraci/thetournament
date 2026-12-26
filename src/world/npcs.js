import { dressReceptionist } from './receptionist.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { GUESTS } from './guests.js';
import { dressGuest } from './wardrobe.js';
import { F1, POOL_WATER_Y, SEA_Y, inPool } from './layout.js';
import { Nav } from './nav.js';
import { spotsFor, timeline, actAt, gatherFrom, gathering, PACE } from './schedule.js';
import { swimwear, isSwim, changingRoom } from './swimwear.js';
import { CHARACTERS } from './characters.js';
import { applyEmote, applyGait } from './emotes.js';
import { POSES, props, rig, createRally } from './poses.js';

const GAIT = Object.fromEntries(Object.entries(CHARACTERS).map(([id, c]) => [id, c.gait]));
const S = Math.PI, E = Math.PI / 2, W = -Math.PI / 2; // bakış yönü (0 = deniz / +Z, S = kuzey, E = doğu, W = batı)
// Duraklar: [x, z, yön, bekleme sn]. NPC durakları sırayla gezer, sonra geri döner.
export const NPCS = [
  { id: 'lobi', name: 'Resepsiyon görevlisi', url: new URL('../../yardimci/kadin.glb', import.meta.url).href, y: 0, stops: [[7.1, -7.8, 0, 10]] },
  { id: 'barmen', name: 'Barmen', url: new URL('../../yardimci/npc-adam.glb', import.meta.url).href, y: F1, stops: [[-37, 6.5, E, 12], [-37, 4.5, E, 8], [-37, 8.3, E, 9]] },
  { id: 'bar-misafiri', name: 'Bar misafiri', url: new URL('../../yardimci/npc-sarisin.glb', import.meta.url).href, y: F1, stops: [[-34.2, 6.1, W, 20], [-34.2, 10.9, 0, 14]] },
  { id: 'kasiyer', name: 'Kasiyer', url: new URL('../../yardimci/npc-gozluklu.glb', import.meta.url).href, y: 0, stops: [[-13.4, -7, W, 10]] },
  { id: 'karsilama', name: 'Salon görevlisi', url: new URL('../../yardimci/npc-deri-elbise.glb', import.meta.url).href, y: F1, stops: [[-13.7, -5, E, 18], [-20.6, -3.45, 0, 8]] },
  { id: 'plaj-barmeni', name: 'Plaj barmeni', url: new URL('../../yardimci/npc-adam.glb', import.meta.url).href, y: 0, stops: [[9.5, 39.55, 0, 16], [8.7, 39.55, 0, 9], [9.8, 37.6, S, 7]],
    outfit: { model: 'man', room: 1, height: 1.78, colors: ['#e8dcc2', '#2b6d78'], pattern: 'pin' } },
];
const models = {coat:'lobi',man:'barmen',blonde:'bar-misafiri',glasses:'kasiyer',leather:'karsilama'};
for (const guest of GUESTS) NPCS.push({...guest,url:NPCS.find(n=>n.id===models[guest.model]).url});
const SHARED = { lobi: 1, karsilama: 1, kasiyer: 1, 'bar-misafiri': 1, barmen: 1, 'plaj-barmeni': 1 }; // aynı odada yatanlar
const TURN = 4, NOTICE = 2.6, SEE = 45;
const angle = a => Math.atan2(Math.sin(a), Math.cos(a));

// Yürüyüşteki ileri kaymayı kalçadan çıkarır; yerinde yürüyüş + gerçek hız (m/sn) döner
export function inPlace(clip) {
  const c = clip.clone(), t = c.tracks.find(t => /Hips\.position$/.test(t.name));
  if (!t) return { clip: c, speed: 1 };
  const n = t.times.length, v = t.values, d = v[(n - 1) * 3 + 2] - v[2], end = v[(n - 1) * 3 + 2];
  for (let i = 0; i < n; i++) v[i * 3 + 2] += d * (1 - t.times[i] / t.times[n - 1]) - end;
  return { clip: c, speed: Math.abs(d) / clip.duration || 1 };
}

export function createNpcs(scene, physics, patch, doors = []) {
  const list = [], loader = new GLTFLoader();
  const g = document.createElement('canvas'); g.width = g.height = 64;
  const x = g.getContext('2d'), r = x.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,.5)'); r.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64);
  const blobMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(g), transparent: true, depthWrite: false });
  const blobGeo = new THREE.PlaneGeometry(.95, .95).rotateX(-Math.PI / 2);

  const assets=new Map();
  const ready = Promise.allSettled(NPCS.map(async def => {
    if(!assets.has(def.url)) assets.set(def.url,loader.loadAsync(def.url));
    const { scene: source, animations } = await assets.get(def.url);
    const body=clone(source);
    if (def.id === 'lobi') {
      const mesh=body.getObjectByProperty('isSkinnedMesh',true);
      mesh.geometry=mesh.geometry.clone();
      mesh.material=mesh.material.clone();
      dressReceptionist(body);
    } else if(def.room || def.outfit) dressGuest(body,def.outfit??def);
    else body.traverse(o=>{if(o.isMesh) o.material=o.material.clone();});
    const wear = swimwear(body, def);
    body.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; o.frustumCulled = false; patch?.(o.material); } });
    const root = new THREE.Group(), [px, pz, yaw, wait] = def.stops[0];
    const blob = new THREE.Mesh(blobGeo, blobMat); blob.position.y = .02; root.add(body, blob);
    root.position.set(px, def.y, pz); root.rotation.y = yaw; root.name = 'npc:' + def.id; scene.add(root);
    const mixer = new THREE.AnimationMixer(body), w = inPlace(THREE.AnimationClip.findByName(animations, 'Walk'));
    const idle = mixer.clipAction(THREE.AnimationClip.findByName(animations, 'Idle')), walk = mixer.clipAction(w.clip);
    idle.play(); walk.play(); walk.setEffectiveWeight(0); idle.time = Math.random() * 10;
    const col = { x0: 0, x1: 0, y0: def.y, y1: def.y + (def.height??1.75), z0: 0, z1: 0 }; physics.dynamic.push(col);
    const n = { ...def, def, wear, suited: false, pause: 0, root, body, blob, bones: rig(body), mixer, idle, walk, speed: w.speed, col, k: 0, w: 0, t: 0, since: 0, swing: 0, seed: list.length * 1.7,
      act: null, spots: [], at: 0, dir: 1, wait: 0, route: null, floor: def.y, held: 0, there: false, swim: false, narrow: def.id in SHARED };
    n.posed = Object.values(n.bones); for (const b of n.posed) b.userData.q = b.quaternion.clone();
    n.plan = timeline(def, n.speed); n.called = gatherFrom(def, n.plan, n.speed); list.push(n);
  })).then(all => { all.forEach((r, i) => { if (r.status === 'rejected') console.error('NPC yüklenemedi:', NPCS[i].id, r.reason); }); loaded = true; });

  const nav = new Nav(physics, doors), rally = createRally(scene);
  let loaded = false, last = null, clockT = 0;

  function place(n, player) { // yatarken, otururken, yüzerken ve oyuncunun içinden geçerken çarpışmaz
    const p = n.root.position, c = n.col, off = n.swim || (n.there && n.spots[n.at].fix) || Math.hypot(player.x - p.x, player.z - p.z) < .52;
    c.x0 = p.x - .22; c.x1 = p.x + .22; c.z0 = p.z - .22; c.z1 = p.z + .22; c.y0 = off ? -99 : n.floor; c.y1 = off ? -98 : n.floor + (n.height ?? 1.75);
    n.y = p.y; n.asleep = n.there && n.spots[n.at].pose === 'sleep';
  }
  const sink = n => { const p = n.root.position, wl = inPool(p.x, p.z) ? POOL_WATER_Y : p.z > 60 ? SEA_Y : -99; n.swim = wl - n.floor > .95; return n.swim ? wl : n.floor; };
  function dress(n, v) { n.suited = v; n.wear(v); }
  function arrive(n) { const s = n.spots[n.at]; n.there = true; n.route = null; n.since = n.t; n.pose = s.pose ?? null; n.wait = s.wait * (s.pose === 'golf' ? 1 : .8 + Math.random() * .4); }
  function snap(n, act) { // saat atlayınca doğrudan yerine geçer
    dress(n, isSwim(act)); n.pause = 0; n.act = act; n.spots = spotsFor(n.def, act); n.at = 0; n.dir = 1; const s = n.spots[0], p = n.root.position;
    n.floor = s.y; if (!s.fix) { const j = nav.nearest(s.x, s.y, s.z); if (j >= 0) n.floor = nav.y[j]; }
    p.set(s.x, n.floor, s.z); p.y = sink(n); if (s.yaw !== undefined) n.root.rotation.y = s.yaw; arrive(n); n.w = s.pose ? 1 : 0; n.k = 0;
  }
  function leave(n, at) {
    const s = n.spots[at], p = n.root.position; n.at = at;
    let path = null;
    if (isSwim(n.act) !== n.suited) { // önce WC'ye uğrayıp üstünü değiştirir
      const c = changingRoom(n.def), a = nav.path(p.x, n.floor, p.z, c.x, c.y, c.z), b = a && nav.path(c.x, c.y, c.z, s.x, s.y, s.z);
      if (b) path = [...a, [c.x, c.z, true], ...b];
    }
    path ??= nav.path(p.x, n.floor, p.z, s.x, s.y, s.z);
    if (!path) { console.warn('NPC yol bulamadı:', n.id, n.act); snap(n, n.act); return; }
    path.push([s.x, s.z]); n.route = path; n.pause = 0; n.there = false; n.pose = null; n.held = 0;
    let len = 0, a = [p.x, p.z]; for (const b of path) { len += Math.hypot(b[0] - a[0], b[1] - a[1]); a = b; } n.pace = len > 12 ? PACE : 1;
  }
  // Karşılaşanlar birbirinden uzağa, tam karşı karşıyaysa sağa kayar (yalnız gövde kayar, rota bozulmaz); aynı yöne giden arkadaki yavaşlar
  function meet(n) {
    const p = n.root.position, yaw = n.root.rotation.y; let side = 0, slow = 1;
    if (n.route && !n.swim) for (const o of list) {
      if (o === n || o.swim || !o.root.visible || Math.abs(o.floor - n.floor) > .8) continue;
      const q = o.root.position, dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d > 1.8) continue;
      const away = dz * Math.sin(yaw) - dx * Math.cos(yaw) > .05 ? -1 : 1; // + sağ, - sol
      if (!o.route) { if (dx * Math.sin(yaw) + dz * Math.cos(yaw) > -.4) side = .45 * away; continue; }
      const turn = Math.abs(angle(o.root.rotation.y - yaw)); if (turn > 2.1) { side ||= .3 * away; continue; }
      const ahead = dx * Math.sin(yaw) + dz * Math.cos(yaw), later = list.indexOf(n) > list.indexOf(o); // yol verecek olan: arkadaki; yan yana ya da çaprazda listede sonraki
      if (d < 1.1 && (turn < 1 && Math.abs(ahead) > .15 ? ahead > 0 : later)) { slow = .25; side ||= .35 * away; }
    }
    n.slow = slow; return side;
  }
  function useDoors(dt) {
    for (const d of doors) {
      let busy = false;
      for (const n of list) if (n.route && Math.abs(d.y - n.floor) < 1 && Math.hypot(d.cx - n.root.position.x, d.z - n.root.position.z) < 1.25) { busy = true; break; }
      if (busy && !d.open) { d.open = true; d.byNpc = true; }
      if (d.byNpc && !d.open) d.byNpc = false; // oyuncu kapattı
      if (busy) d.hold = 1.4; else if (d.byNpc && (d.hold -= dt) < 0) { d.byNpc = false; d.open = false; }
    }
  }
  // clock verilmezse herkes kendi köşesinde durur; playing: sahadaki oyuncu ({x,z}) varsa o sahadaki NPC'ler gizlenir
  function update(dt, player, clock, court) {
    if (!loaded || !nav.build(list.some(n => n.act) ? 6 : 14)) { for (const n of list) n.root.visible = false; return; }
    const min = clock.minutes, passed = last === null ? Infinity : min - last, jump = passed < 0 || passed > dt * clock.speed + 20;
    const sim = passed > 0 && !jump ? dt * clock.speed : dt; last = min; clockT += sim;
    let paths = 2;
    for (const n of list) {
      const p = n.root.position, dx = player.x - p.x, dz = player.z - p.z, dist = Math.hypot(dx, dz, player.y - p.y); n.t += sim;
      if (n.match) {
        const a=n.match;
        p.set(a.x,a.y,a.z);
        n.root.rotation.y=a.yaw;
        n.root.visible=true;
        n.col.y0=-99; n.col.y1=-98;
        n.body.position.set(0,0,0); n.body.rotation.set(0,0,0);
        n.blob.visible=true;
        n.swing=a.swing;
        n.walk.setEffectiveWeight(a.running ? .65 : 0);
        n.idle.setEffectiveWeight(a.running ? .35 : 1);
        n.mixer.update(dt);
        n.shown=a.pose; if(a.pose) POSES[a.pose](n,1,n.t);
        applyEmote(n,dt);
        props(scene,n,a.pose);
        continue;
      }
      const act = gathering(n.called, min) ? 'gather' : actAt(n.plan, min).act;
      if (jump || !n.act) snap(n, act);
      else if (act !== n.act && !n.talking && paths) { paths--; n.act = act; n.spots = spotsFor(n.def, act); n.dir = 1; leave(n, 0); }
      n.root.visible = dist < SEE && !(court && Math.hypot(court.x - p.x, court.z - p.z) < 25 && (n.act === 'golf' || n.act === 'tennis'));
      n.side = (n.side ?? 0) + (meet(n) - (n.side ?? 0)) * (1 - Math.exp(-sim * 5));
      let go = false, face = n.root.rotation.y, s = n.spots[n.at];
      if (n.talking) { if (!s.fix || !n.there) face = Math.atan2(dx, dz); }
      else if (n.pause > 0) n.pause -= sim;
      else if (n.route) {
        let left = n.speed * n.pace * n.slow * (n.swim ? .7 : 1) * (sim > dt || n.swim ? 1 : n.k) * sim, [tx, tz] = n.route[0], ex = tx - p.x, ez = tz - p.z;
        const stop = dist < 1.05 && dx * ex + dz * ez > 0 && n.held < 4; // önünde oyuncu varsa biraz bekler, sonra geçer
        n.held = stop ? n.held + dt : dist > 1.4 ? 0 : n.held;
        if (Math.hypot(ex, ez) > .02) face = Math.atan2(ex, ez);
        if (!stop && (sim > dt || n.swim || Math.abs(angle(face - n.root.rotation.y)) < .7)) {
          go = true;
          while (left > 0 && n.route) {
            [tx, tz] = n.route[0]; ex = tx - p.x; ez = tz - p.z; const d = Math.hypot(ex, ez), m = Math.min(d, left, .1);
            if (d > 1e-4) { p.x += ex / d * m; p.z += ez / d * m; } left -= m;
            const c = nav.cell(p.x, p.z); const j = nav.node(c, n.floor, .8); if (j >= 0) n.floor = nav.y[j];
            if (d - m < .03) { if (n.route.shift()[2]) { dress(n, !n.suited); n.pause = 5; break; } if (!n.route.length) { n.floor = s.fix ? s.y : n.floor; arrive(n); } }
            else if (m <= 1e-6) break;
          }
        }
      } else {
        const near = dist < NOTICE && !s.pose && !n.swim && n.act !== 'gather';
        if (near) face = Math.atan2(dx, dz); else if (s.yaw !== undefined) face = s.yaw;
        if (s.pose === 'golf') n.swing = Math.max(0, Math.sin((n.t - n.since - 4) * 2.4)) * (n.t - n.since > 4 && n.t - n.since < 5.31 ? 1 : 0);
        if (s.pose === 'tennis' && n.slide !== undefined) { const e = n.slide - p.z, m = Math.sign(e) * Math.min(Math.abs(e), 2.6 * sim); p.z += m; if (Math.abs(e) > .06) n.k = Math.max(n.k, .45); }
        if (!near && n.spots.length > 1 && (n.wait -= sim) < 0 && paths) {
          paths--; let at = n.at + n.dir;
          if (s.pose === 'golf') at = (n.at + 1) % n.spots.length; else if (at >= n.spots.length || at < 0) { n.dir *= -1; at = n.at + n.dir; }
          leave(n, at);
        }
      }
      const y = sink(n), e = 1 - Math.exp(-sim * 9); p.y += (y - p.y) * e;
      n.root.rotation.y += angle(face - n.root.rotation.y) * (1 - Math.exp(-sim * TURN));
      n.k += ((go && !n.swim ? 1 : 0) - n.k) * (1 - Math.exp(-sim * 7)); if (go) n.k = Math.max(n.k, .15);
      place(n, player);
      const pose = n.swim ? 'swim' : n.pose; // duruş değişirken önce eskisi söner
      if (pose !== n.shown) { n.w -= sim * 2.5; if (n.w <= 0 || !n.shown) { n.w = 0; n.shown = pose; } } else n.w = pose ? Math.min(1, n.w + sim * 2.2) : 0;
      n.blob.visible = !(n.shown === 'swim' || n.shown === 'sleep' || n.shown === 'sit');
      if (n.root.visible) {
        n.walk.timeScale = n.pace ?? 1; n.walk.setEffectiveWeight(n.k); n.idle.setEffectiveWeight(1 - n.k); for (const b of n.posed) b.quaternion.copy(b.userData.q); n.mixer.update(sim > dt ? dt * 2 : dt); for (const b of n.posed) b.userData.q.copy(b.quaternion); // mikser değişmeyen kemiği yeniden yazmaz
        n.body.position.set(0, 0, 0); n.body.rotation.set(0, 0, 0);
        if (n.shown) POSES[n.shown](n, n.w * n.w * (3 - 2 * n.w), n.t);
        if (GAIT[n.id] && !n.shown && (GAIT[n.id] !== 'sway' || clock.hour >= 19 || clock.hour < 5)) applyGait(n, GAIT[n.id]);
        applyEmote(n, dt);
        if (Math.abs(n.side) > .001) n.body.position.x -= n.side; n.blob.position.x = -n.side;
      }
      props(scene, n, n.shown);
    }
    const pair = list.filter(n => !n.match && n.there && n.pose === 'tennis' && n.root.visible); rally(pair.find(n => n.spots[0].side < 0), pair.find(n => n.spots[0].side > 0), clockT);
    if (pair.length < 2) for (const n of pair) { n.swing = 0; n.slide = 40.25; }
    useDoors(sim);
  }
  // Açılış konuşması başlarken yolda kalan varsa yerine geçer
  function gather() { for (const n of list) { n.talking = false; n.emote = null; if (!(n.act === 'gather' && n.there)) snap(n, 'gather'); } }
  const done = new Map(); for (const [url, a] of assets) a.then(v => done.set(url, v), () => {});
  return { list, ready, nav, update, gather, asset: url => done.get(url) }; // asset: yüklenmiş model (polisler aynı gövdeyi giyer)
}
