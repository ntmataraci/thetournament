import { createLeisure } from './world/leisure.js';
import { createOrgan, ORGAN_POS } from './games/organ.js';
import { createFeelings, fullName } from './world/feelings.js';
import { createStory } from './world/story.js';
import { sinkSkeletons } from './world/bones.js';
import { createPolice } from './world/police.js';
import { createQuests } from './world/quests.js';
import { createClues } from './world/clues.js';
import { createRumors } from './world/rumors.js';
import { createOmens } from './world/omens.js';
import { createEggs } from './world/eggs.js';
import { createParty } from './net/party.js';
import { createSleep } from './world/sleep.js';
import { buildPier, createParasail } from './world/parasail.js';
import { createInvites } from './games/invites.js';
import { createSports } from './games/sports.js';
import { createGuestbook } from './world/guestbook.js';
import { buildBilliards, createBilliards } from './world/billiards.js';
import { createAudio } from './core/audio.js';
import { createVoiceover } from './world/voiceover.js';
import { VOICED } from './world/voiceLines.js';
import { createVolume } from './core/volume.js';
import * as THREE from 'three';
import { Builder } from './core/builder.js';
import { M } from './core/materials.js';
import { createSky, sampleSky } from './core/sky.js';
import { createClock, hhmm, PLAY_RATE } from './core/clock.js';
import { defineMeals, placeMeals, createMeals } from './world/meals.js';
import { createPost } from './core/post.js';
import { Physics, Player } from './core/player.js';
import { PLACES } from './world/layout.js';
import { defineFurniture } from './world/furniture.js';
import { defineRoom } from './world/rooms.js';
import { defineCasino } from './world/casino.js';
import { createHotel } from './world/hotel.js';
import { createSalon } from './games/salon.js';
import { createNpcs } from './world/npcs.js';
import { createShow, showAt, TITLES } from './world/show.js';
import { createWallet } from './core/wallet.js';
import { createCheckpoint } from './core/checkpoint.js';
import { createSaves } from './core/saves.js';
import { createCashier } from './games/cashier.js';
import { createLeague } from './games/league.js';
import { GUESTS } from './world/guests.js';
import { createSeaLife } from './world/seaLife.js';
import { createWater } from './world/water.js';
import { definePlants, createGarden, updateGarden } from './world/garden.js';
import { defineLawn, createLawn } from './world/lawn.js';

const $ = id => document.getElementById(id);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
const underwaterFog=new THREE.FogExp2(0x147a86,.14);
scene.fog = new THREE.FogExp2(0xffffff, .001);
const camera = new THREE.PerspectiveCamera(68, 1, .12, 2600);
const sun = new THREE.DirectionalLight(); sun.castShadow = true; sun.shadow.mapSize.set(3072, 3072);
Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 260 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .05;
const hemi = new THREE.HemisphereLight(); scene.add(sun, sun.target, hemi);

// dünya
const b = new Builder();
defineFurniture(b); definePlants(b); defineRoom(b); defineCasino(b);
const { doors, areas, tables } = createHotel(b);
buildBilliards(b);
createGarden(b, scene);
defineLawn(b); areas.unshift(...createLawn(b), buildPier(b));
defineMeals(b); placeMeals(b);
const physics = new Physics(); b.colliders.forEach(c => physics.add(c));
b.build(scene);
// İç mekân ortam ışığı: bina hacimlerinin içindeki yüzeylere sıcak dolgu ışığı ekler
const indoor = { value: new THREE.Color() };
const HB = [[12.05, 57, 0, 7.6, -2.31, 7.95, 1], [-11.95, 11.95, 0, 7.6, -9.95, 8.95, 1], [-39.95, -12.05, 0, 3.6, -9.95, 11.95, .8], [-39.95, -12.05, 3.97, 7.6, -9.95, .95, 1], [-39.95, -12.05, 3.97, 7.25, .95, 12, .55]];
const inGLSL = HB.map(h => { const f = h.map(v => v.toFixed(3)); return `if(vW.x>${f[0]}&&vW.x<${f[1]}&&vW.y>${f[2]}-.05&&vW.y<${f[3]}&&vW.z>${f[4]}&&vW.z<${f[5]}) k=${f[6]};`; }).join('\n');
function addIndoor(m) {
  if (m.userData.indoor || !(m.isMeshStandardMaterial || m.isMeshLambertMaterial)) return; m.userData = { ...m.userData, indoor: true };
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = function (s, r) {
    prev.call(this, s, r); s.uniforms.uIndoor = indoor;
    s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wq = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        wq = instanceMatrix * wq;
      #endif
      vW = (modelMatrix * wq).xyz;`);
    s.fragmentShader = 'varying vec3 vW; uniform vec3 uIndoor;\n' + s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { float k = 0.; ${inGLSL} reflectedLight.indirectDiffuse += diffuseColor.rgb * uIndoor * k; }`);
  };
  m.customProgramCacheKey = () => 'in' + key;
}
// Mat yüzeyleri ucuz aydınlatma modeline çevir (parlak malzemeler PBR kalır)
const cheap = new Map();
function toLambert(m) {
  if (!m.isMeshStandardMaterial || m.roughness < .7 || m.metalness > 0) return m;
  let l = cheap.get(m);
  if (!l) {
    l = new THREE.MeshLambertMaterial({ color: m.color, map: m.map, side: m.side, transparent: m.transparent, opacity: m.opacity, alphaTest: m.alphaTest, vertexColors: m.vertexColors, emissive: m.emissive, emissiveMap: m.emissiveMap, emissiveIntensity: m.emissiveIntensity });
    l.onBeforeCompile = m.onBeforeCompile; l.customProgramCacheKey = () => 'L' + m.customProgramCacheKey(); l.userData = m.userData; cheap.set(m, l);
  }
  return l;
}
// Büyük arazi ızgarasını kareler halinde böl (görüş dışı kalanlar atlanır)
function splitTerrain(o, cell) {
  const p = o.geometry.attributes.position, ix = o.geometry.index.array, parts = new Map();
  for (let i = 0; i < ix.length; i += 3) { const k = Math.floor(p.getX(ix[i]) / cell) + ',' + Math.floor(p.getZ(ix[i]) / cell); let l = parts.get(k); if (!l) parts.set(k, l = []); l.push(ix[i], ix[i + 1], ix[i + 2]); }
  for (const l of parts.values()) {
    const g = new THREE.BufferGeometry(); for (const k in o.geometry.attributes) g.setAttribute(k, o.geometry.attributes[k]); g.setIndex(l);
    const box = new THREE.Box3(), v = new THREE.Vector3(); for (const i of l) box.expandByPoint(v.fromBufferAttribute(p, i)); g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    const m = new THREE.Mesh(g, o.material); m.name = o.name; m.receiveShadow = o.receiveShadow; m.castShadow = false; scene.add(m);
  }
  scene.remove(o);
}
for (const o of scene.children.filter(o => o.name === 'garden-terrain')) splitTerrain(o, 48);
for (const o of scene.children.filter(o => o.name === 'garden-hills')) splitTerrain(o, 400);
const SMALL = { lounger: 85, sideTable: 50, strawUmbrella: 170, banana: 90, bush: 150, hedge: 150 };
// Uzaktan görünmeyen iç mekân eşyaları: bölge -> görünme mesafesi
const culled = [];
scene.traverse(o => {
  if (!o.isMesh || Array.isArray(o.material)) return;
  o.material = toLambert(o.material); addIndoor(o.material); o.matrixAutoUpdate = false; o.updateMatrix();
  const [z, prefab] = o.name.split(':'), room = z.startsWith('oda');
  if (room) o.castShadow = false;
  if (room || SMALL[prefab] || (prefab && /^(casino|dining|wc|lobby)/.test(z))) { o.geometry.computeBoundingSphere(); if (!o.boundingSphere) o.computeBoundingSphere?.(); culled.push({ o, c: (o.boundingSphere ?? o.geometry.boundingSphere).center, d: SMALL[prefab] && !room ? SMALL[prefab] : room ? 30 : z.startsWith('wc') ? 16 : 48 }); }
});
const updateSeaLife = createSeaLife(scene), updateSunken = sinkSkeletons(scene);
const water = createWater(scene, { quality: 'high' });
const sky = createSky(scene, renderer);
const player = new Player(camera, physics);
const audio = createAudio();
const wallet = createWallet(), saves = createSaves(); let resetting = false; // yeni oyun: kapanışta eski saat yazılmaz
addEventListener('pagehide', () => { if (!resetting) { saves.save(); clock.save(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && !resetting) saves.save(); });
const sports = createSports(scene,camera,audio,wallet,saves);
function leaveSport() {
  invites.finish();
  sports.exit();
  player.keys.clear();
  player.apply(0);
}
const npcs = createNpcs(scene, physics, addIndoor, doors);
const show = createShow(scene, physics, audio);
const billiards = createBilliards(scene, camera, addIndoor, wallet, saves, audio);
function leaveTable() {
  invites.finish();
  billiards.exit();
  player.keys.clear();
  player.apply(0);
}

// kapılar
for (const d of doors) {
  const g = d.group = new THREE.Group(); g.position.set(d.x, d.y, d.z);
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(d.w - .02, d.h, .05), d.mat); leaf.position.set(d.sign * d.w / 2, d.h / 2, 0); leaf.castShadow = leaf.receiveShadow = true; g.add(leaf);
  for (const s of [-1, 1]) { const k = new THREE.Mesh(new THREE.BoxGeometry(.14, .02, .02), M.brass); k.position.set(d.sign * (d.w - .13), 1.02, s * .055); g.add(k); }
  g.children.forEach(k => { k.material = toLambert(k.material); addIndoor(k.material); }); scene.add(g); d.t = 0; d.open = false;
  const a = d.x, e = d.x + d.sign * d.w;
  d.col = physics.add({ x0: Math.min(a, e), x1: Math.max(a, e), y0: d.y, y1: d.y + d.h, z0: d.z - .04, z1: d.z + .04 });
  d.cx = (a + e) / 2;
}

// sabit sayıda ışık, oyuncuya en yakın lambalara dağıtılır
const pool = [...Array(5)].map(() => { const l = new THREE.PointLight(0xffffff, 0, 8, 1.6); scene.add(l); return { l, src: null }; });
const clock = createClock(), env = sampleSky(clock.hour, {}), meals = createMeals(scene);
function updateLamps() {
  const p = camera.position;
  for (const s of b.lamps) { const dy = (s.pos.y - p.y) * 2.5; s.d = Math.hypot(s.pos.x - p.x, dy, s.pos.z - p.z); }
  const near = [...b.lamps].sort((m, n) => m.d - n.d), best = near.slice(0, pool.length);
  // Sıradaki lambanın uzaklığında ışık tam sıfıra iner: değiş tokuş göze görünmez
  const out = near[pool.length]?.d ?? 1e9;
  for (const q of pool) if (!best.includes(q.src)) q.src = null;
  for (const s of best) if (!pool.some(q => q.src === s)) { const q = pool.find(q => !q.src); q.src = s; q.l.position.copy(s.pos); q.l.color.copy(s.color); q.l.distance = s.distance; }
  for (const { l, src } of pool) { const w = Math.min(1, Math.max(0, (out - src.d) / (out * .45))); l.intensity = src.intensity * env.lamps * eggs.light * w * w * (3 - 2 * w); }
}

// Oyun saatine göre ışık. Gökyüzü her karede, yansıma ve gölge birkaç saniyede bir yenilenir.
let bakedAt = -1e9, shown = '';
const shadowDir = new THREE.Vector3(), white = new THREE.Color('#fff');
function applyTime(force) {
  sampleSky(clock.hour, env);
  sun.color.copy(env.sunColor); sun.intensity = env.sunIntensity;
  hemi.color.copy(env.horizon).lerp(white, .4 * (1 - env.night)); hemi.groundColor.copy(env.ground); hemi.intensity = env.hemi * 2.6 * (1 + 1.2 * env.night ** 4);
  scene.fog.color.copy(env.horizon); scene.fog.density = env.fog; scene.environmentIntensity = env.env; renderer.toneMappingExposure = env.exposure; M.lampOn.emissiveIntensity = env.bulbs;
  indoor.value.set('#ffc88c').multiplyScalar(env.indoor);
  sky.set(env); water.setEnvironment({ ...env, sunIntensity: env.sunIntensity / Math.PI });
  if (force || Math.abs(clock.minutes - bakedAt) > Math.max(5, clock.speed)) { bakedAt = clock.minutes; sky.bakeEnv(); }
  if (force || shadowDir.dot(env.sunDir) < (clock.speed > 1 ? .9998 : .99996)) { shadowDir.copy(env.sunDir); moveSun(true); }
  const meal = clock.meal, dance = showAt(clock.minutes), text = clock.text + '|' + [meal && `${meal.name}, ${hhmm(meal.to)}’a kadar`, dance && `Bahçede ${TITLES[dance.kind].toLocaleLowerCase('tr')}`].filter(Boolean).join(' · ') + '|' + (clock.speed > 1 ? `Hızlı zaman ${clock.speed}×` : '');
  if (text !== shown) { shown = text; const [a, c, f] = text.split('|'); $('clock').innerHTML = `<b>${a}</b><span>${[c, f].filter(Boolean).join(' · ')}</span>`; }
}
const sunAt = new THREE.Vector3(1e9, 0, 0);
function moveSun(force) {
  const p = camera.position; if (!force && sunAt.distanceTo(p) < 12) return;
  sunAt.copy(p); const texel = 110 / sun.shadow.mapSize.x, z = env.sunDir, X = new THREE.Vector3(0, 1, 0).cross(z).normalize(), Y = z.clone().cross(X);
  const c = new THREE.Vector3(p.x, 0, p.z), sx = c.dot(X), sy = c.dot(Y);
  c.addScaledVector(X, Math.round(sx / texel) * texel - sx).addScaledVector(Y, Math.round(sy / texel) * texel - sy); // gölge kenarları titremez
  sun.target.position.copy(c); sun.position.copy(c).addScaledVector(env.sunDir, 130); renderer.shadowMap.needsUpdate = true;
}

const post = createPost(renderer, scene, camera);
let auto = 1, slow = 0, pending = false; // otomatik çözünürlük çarpanı
let high = localStorage.getItem('kalite') !== 'dusuk';
function resize() {
  const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio, high ? 1.5 : 1) * auto;
  renderer.setPixelRatio(pr); renderer.setSize(w, h); post.resize(w, h, pr); camera.aspect = w / h; camera.updateProjectionMatrix();
}
addEventListener('resize', () => { pending = true; }); resize();

// arayüz
const canvas = renderer.domElement, menu = $('menu'); let playing = false;
let started = false, hadLock = false, menuAt = 0;
const locked = () => document.pointerLockElement === canvas;
const setPlaying = v => {
  if (!v && billiards.active) leaveTable();
  if (!v && salon.dueling) salon.leave(true);
  if (!v && sports.active) leaveSport();
  if (!v && organ.active) organ.leave();
  if (!v) sleep.cancel();
  playing = v; menu.classList.toggle('hide', v); menu.inert = v; document.body.classList.toggle('playing', v);
  if (v) { $('saveGame').disabled = false; started = true; document.activeElement?.blur(); } else { volume.refresh(); player.keys.clear(); menuAt = performance.now(); if (started) $('play').textContent = 'Devam et'; }
};

const leisure = createLeisure(scene,player,b.seats,npcs,audio);
const sleep = createSleep(player, clock);
const parasail = createParasail(scene, player, clock, audio);
const organ = createOrgan(audio, () => { player.keys.clear(); lock(); });
const salon = createSalon(tables, () => { invites.finish(); player.keys.clear(); lock(); }, audio, wallet, saves, (rival, gain) => feelings.react(rival.id, gain, true),
  { company: (t, n) => invites.company(t, n), deal: (id, gain) => league.deal(id, gain) });
const voiceover = createVoiceover(audio); // kayıtlı replikler
const feelings = createFeelings({ npcs, player, audio, voiceover, saves, clock, renderer, scene });
wallet.onResult((id, gain) => feelings.react(id, gain)); // bahisli maç bitti: rakip kendi huyunca tepki verir
const cashier = createCashier(wallet, audio, () => { player.keys.clear(); lock(); });
let party = null; // sıralama açılışta çizilir, oda modülü ondan sonra kurulur
const league = createLeague({ scene, patch: addIndoor, wallet, clock, guests: GUESTS,
  onFinish() { // pazar 21:00: açık ne varsa kapanır, sonuç ekranı gelir
    clock.normal(); if (salon.active) salon.leave(true); if (cashier.active) cashier.leave(); if (guestbook.active) guestbook.key('Escape'); if (organ.active) organ.leave(); parasail.leave();
    setPlaying(false); if (locked()) document.exitPointerLock();
    for (const g of [salon, sports, billiards]) g.refund(); // süren maçların parası geri döner
  },
  onContinue() { setPlaying(true); lock(); },
  onNew: newGame, onEnding: (rows, done) => story.ending(rows, done),
  onRound: results => { if (playing && clock.speed === 1 && !salon.active && !story.active) feelings.crowd(results); },
  friends: () => party?.rows() ?? [], onFinal: rows => party.final(rows) });
const invites = createInvites(npcs,player,tables,billiards,sports,salon,clock,league.canPay,{ temper: id => feelings.memory.temper(id, clock.hour), taken: id => party.taken(id) });
const omens = createOmens({ scene, patch: addIndoor, player, camera, clock, audio, saves, trust: id => feelings.memory.of(id).trust, announce: text => announce(text), clerk: () => npcs.list.find(n => n.id === 'lobi'), police: () => police, leader: () => league.rows[0] });
const police = createPolice({ scene, patch: addIndoor, npcs, player, clock, saves, speech: feelings.speech, announce: text => announce(text), voiceover });
const rumors = createRumors({ npcs, player, clock, saves, omens, police, memory: feelings.memory, speech: feelings.speech });
const clues = createClues({ scene, patch: addIndoor, physics, player, camera, clock, audio, voiceover, saves, police, leader: () => league.rows[0], announce: text => announce(text) });
const guestbook = createGuestbook(npcs, player, physics, () => lock(), invites, feelings, clock, omens, rumors);
let news = 0; const announce = text => { const n = $('news'); n.textContent = text; n.hidden = !text; news = 5; };
party = createParty({ scene, patch: addIndoor, player, clock, wallet, league, doors, salon, guests: GUESTS, onAnnounce: announce,
  status() {
    const p = player.pos, mode = player.fly ? 4 : parasail.active ? 3 : player.swim ? 2 : player.seat ? 1 : 0, r = n => Math.round(n * 100) / 100;
    return { s: [r(p.x), r(mode === 2 ? player.waterY - player.dive : p.y), r(p.z), r(Math.atan2(Math.sin(player.yaw), Math.cos(player.yaw))), mode], busy: salon.active || sports.active || billiards.active, npc: invites.guest?.id ?? null };
  },
  onDuel() { // maç başlıyor: açık ne varsa kapanır
    if (guestbook.active) guestbook.key('Escape'); if (cashier.active) cashier.leave(); if (organ.active) organ.leave(); parasail.leave(); sleep.cancel(); if (!playing) setPlaying(true); if (locked()) document.exitPointerLock();
  } });
const volume = createVolume(audio, { speech: () => voiceover.play(VOICED.keys().next().value), onMute: m => { $('muted').hidden = !m; } }); // odadan sonra: menüde kayıtların hemen altına girer
const story = createStory({ renderer, npcs, player, clock, audio, voiceover, saves, feelings: { news: announce }, league: () => league, friends: () => party.people, look: () => party.look,
  close() { // açık ne varsa kapanır; süren maçlar masada bekler
    clock.normal(); if (salon.active) salon.leave(true); if (cashier.active) cashier.leave(); if (guestbook.active) guestbook.key('Escape'); if (organ.active) organ.leave(); parasail.leave(); sleep.cancel();
    if (billiards.active) leaveTable(); if (sports.active) leaveSport(); if (player.seat) player.stand(); player.keys.clear();
  },
  resume() { player.keys.clear(); moveSun(true); }, farewell: id => rumors.farewell(id) });
let gapAt = -1e9, gap = 0; const behind = () => { if (performance.now() - gapAt > 1000) { gapAt = performance.now(); const r = league.rows; gap = r[0].total - (r.find(x => x.id === 'player')?.total ?? 0); } return gap; }; // lidere kalan
const quests = createQuests({ player, clock, wallet, saves, audio, npcs, tables, memory: feelings.memory, state: () => ({
  over: league.done, where, sea: player.swim && player.pos.z > 60, pool: player.swim && player.pos.z < 60, dive: player.dive, seat: !!player.seat, game: salon.type, sport: sports.mode, carom: billiards.active, talk: guestbook.talk, drink: leisure.drink,
  parasail: parasail.active, sleep: sleep.active, organ: organ.active, league: league.shown, heard: omens.heard, slammed: omens.slammed, red: omens.red, photos: omens.seen.size, photo: omens.look, police: police.state, ring: clues.ring > 0, calls: clues.calls, look: clues.looking, asides: rumors.said,
  gap: behind() }) });
const eggs = createEggs({ scene, patch: addIndoor, player, clock, audio, npcs, friends: () => [...party.friends.values()].filter(f => f.at).map(f => f.at), organ: { get active() { return organ.active; }, near: organ.near, at: ORGAN_POS }, onVanish: clues.drop });
const lock = async () => { if (salon.active || cashier.active || guestbook.active || organ.active) return; try { await canvas.requestPointerLock(); } catch { /* fare kilidi yoksa sürükleyerek bakılır */ } };
// Tarayıcı Esc'ten sonra ~1,3 sn fareyi kilitlemez: oyun yine başlar, kilit az sonra tekrar denenir
const start = () => { audio.unlock(); setPlaying(true); lock(); setTimeout(() => { if (playing && !locked()) lock(); }, 1500); };
document.addEventListener('pointerlockchange', () => {
  if (locked()) { hadLock = true; if (!playing || salon.active || cashier.active || guestbook.active || organ.active) document.exitPointerLock(); }
  else if (hadLock) { hadLock = false; if (!salon.active && !cashier.active && !guestbook.active && !organ.active) setPlaying(false); }
});
canvas.onclick = () => { audio.unlock(); if (playing && !locked()) lock(); };
PLACES.forEach(p => { const x = document.createElement('button'); x.textContent = p.name; x.onclick = () => { parasail.leave(); player.teleport(p); moveSun(true); start(); }; $('places').append(x); });
// menüden ileri sarma: bir sonraki sabah / öğle / akşam / gece
[['Sabah', 7], ['Öğle', 13], ['Akşam', 19], ['Gece', 21]].forEach(([n, h]) => { const x = document.createElement('button'); x.textContent = `${n} ${hhmm(h)}`; x.onclick = () => { clock.skipTo(h); applyTime(true); }; $('times').append(x); });
addEventListener('mousemove', e => {
  if (!playing || salon.active || cashier.active || guestbook.active || organ.active) return;
  if (sports.active || billiards.active) {
    if (locked()) (sports.active ? sports : billiards).aim(e.movementX,e.movementY);
    return;
  }
  if (locked() || e.buttons & 1) player.look(e.movementX, e.movementY);
});
canvas.addEventListener('contextmenu', e => { if (sports.tennisActive) e.preventDefault(); });
canvas.addEventListener('mousedown', e => {
  if (!playing || !locked()) return;
  if (sports.tennisActive && (e.button===0 || e.button===2)) {
    e.preventDefault();
    sports.press(e.shiftKey?'lob':e.button===2?'backhand':'forehand');
  } else if (e.button===0) {
    if (sports.active) sports.press();
    else if (billiards.active) billiards.press();
  }
});
addEventListener('mouseup', e => { if (e.button === 0) { if (sports.active) sports.release(); else if (billiards.active) billiards.release(); } });
let near = null;
const atTable = () => !player.fly && billiards.near(player.pos);
addEventListener('keydown', e => {
  if (league.over) return; // sonuç ekranı
  if (story.active && (story.mode === 'end' || (playing && e.code !== 'Escape'))) { story.key(e); return; }
  if (playing && party.key(e)) { if (party.asking && locked()) player.keys.clear(); return; }
  if (guestbook.active) {
    if (!e.repeat) guestbook.key(e.code);
    return;
  }
  if (organ.active) {
    organ.keyDown(e);
    return;
  }
  if (salon.active || cashier.active) {
    if (!e.repeat && (e.code === 'KeyE' || e.code === 'Escape')) (cashier.active ? cashier : salon).leave();
    if (!e.repeat && e.code === 'KeyM') $('muted').hidden = !audio.toggleMute();
    return;
  }
  if (e.code === 'Escape' && !e.repeat) { if (playing) { if (!locked()) setPlaying(false); } else if (started && performance.now() - menuAt > 400) start(); return; }
  if (playing && sleep.active) { e.preventDefault(); if (!e.repeat) sleep.key(e.code); return; }
  if (!playing) return; if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  player.keys.add(e.code); if (e.repeat) return;
  if (parasail.active) { if (e.code === 'KeyE') parasail.leave(); if (e.code === 'KeyM') $('muted').hidden = !audio.toggleMute(); return; }
  if (e.code === 'KeyE' && !billiards.active && !sports.active && (clues.key() || omens.key())) return;
  if (e.code === 'KeyE' && !billiards.active && !sports.active && parasail.near()) { parasail.start(); return; }
  if (sports.active) {
    if (e.code === 'KeyE') leaveSport();
    if (e.code === 'Space') sports.press(e.shiftKey?'lob':'forehand');
    if (sports.tennisActive && e.code === 'KeyB') sports.press(e.shiftKey?'lob':'backhand');
    if (e.code === 'KeyR') sports.reset();
    if (e.code === 'KeyM') $('muted').hidden = !audio.toggleMute();
    return;
  }
  if (e.code === 'KeyE' && !billiards.active && !player.fly && organ.near(player.pos)) {
    player.keys.clear(); player.vel.set(0, 0, 0);
    organ.enter();
    if (locked()) document.exitPointerLock();
    return;
  }
  if (!billiards.active && (player.seat || e.code!=='KeyE') && leisure.key(e.code)) return;
  if (e.code === 'KeyE' && !billiards.active && sleep.near()) { if (party.client) announce('Odadayken gece uykusuna yalnız oda sahibi geçebilir.'); else sleep.open(); return; }
  if (e.code === 'KeyE' && !player.fly && !billiards.active) {
    const sport = sports.nearby(player.pos);
    if (sport) {
      player.keys.clear(); player.vel.set(0,0,0);
      if (sports.enter(sport)) clock.normal();
      return;
    }
  }
  if (billiards.active) {
    if (e.code === 'KeyE') leaveTable();
    if (e.code === 'Space') billiards.press();
    if (e.code === 'KeyR') billiards.reset();
    return;
  }
  if (e.code === 'KeyV') {
    const venue = invites.near();
    if (venue) guestbook.showInvites(venue);
    return;
  }
  if (e.code === 'KeyN') { guestbook.open(); return; }
  if (e.code === 'KeyQ') {
    const guest = guestbook.nearby();
    if (guest) guestbook.open(guest);
    return;
  }
  if (e.code === 'KeyE' && atTable()) {
    player.keys.clear();
    if (billiards.enter()) clock.normal();
    return;
  }
  if (e.code === 'KeyE' && !player.fly && cashier.near(player.pos)) {
    player.keys.clear(); player.vel.set(0, 0, 0);
    cashier.enter();
    if (locked()) document.exitPointerLock();
    return;
  }
  if (e.code === 'KeyE' && !player.fly) {
    const table = salon.nearby(player.pos);
    if (table) {
      player.keys.clear();
      clock.normal(); // masada zaman normal akar
      salon.enter(table);
      if (locked()) document.exitPointerLock();
      return;
    }
  }
  if (e.code === 'KeyE' && leisure.key(e.code)) return;
  if (e.code === 'KeyF') { player.fly = !player.fly; player.vel.y = 0; }
  if (e.code === 'KeyL') league.toggle();
  if (e.code === 'KeyJ') quests.key(e);
  if (e.code === 'KeyT') { if (party.client) announce('Zamanı oda sahibi yönetir.'); else clock.faster(); }
  if (e.code === 'KeyG') { high = !high; localStorage.setItem('kalite', high ? 'yuksek' : 'dusuk'); pending = true; }
  if (e.code === 'KeyM') { const m = audio.toggleMute(); $('muted').hidden = !m; }
  if (e.code === 'KeyP') $('fps').style.display = $('fps').style.display === 'block' ? 'none' : 'block';
  if (e.code === 'KeyE' && near) { near.open = !near.open; party.door(doors.indexOf(near), near.open); }
});
addEventListener('keyup', e => {
  if (organ.active) { organ.keyUp(e); return; }
  player.keys.delete(e.code);
  if (sports.active && e.code === 'Space') sports.release();
  if (billiards.active && e.code === 'Space') billiards.release();
});
addEventListener('blur', () => { player.keys.clear(); billiards.cancel(); sports.cancel(); organ.cancel(); });

function updateDoors(dt) {
  const p = player.pos; near = null; let bd = 1.9;
  for (const d of doors) {
    if (Math.abs(d.y - p.y) < 1) { const q = Math.hypot(d.cx - p.x, d.z - p.z); if (q < bd) { bd = q; near = d; } }
    const t = d.open ? 1 : 0;
    if (d.t !== t) { d.t = Math.abs(d.t - t) < .01 ? t : d.t + (t - d.t) * Math.min(1, dt * 7); d.group.rotation.y = d.t * Math.PI / 2 * -d.sign * d.swing; d.col.off = d.open; if (Math.hypot(d.cx - p.x, d.z - p.z) < 25) renderer.shadowMap.needsUpdate = true; }
  }
  const h = $('hint'); if (story.active) { h.style.display = 'none'; return; }
  if (billiards.active || sports.active || organ.active) { h.style.display = 'none'; return; }
  if (sleep.active || parasail.active) { h.style.display = 'none'; return; }
  const friend = playing && !guestbook.active && !cashier.active && party.near(); if (friend) { h.style.display = 'block'; h.textContent = party.hint(friend); return; }
  if (playing && parasail.near()) { h.style.display = 'block'; h.textContent = parasail.hint; return; }
  if (playing && !player.fly && organ.near(player.pos)) { h.style.display = 'block'; h.textContent = player.seat ? 'E · Org çal · X kalk' : 'E · Org çal'; return; }
  if (playing && sleep.near()) { h.style.display = 'block'; h.textContent = 'E · Uyu'; return; }
  const free=playing && !guestbook.active && !cashier.active;
  const target=free && leisure.seat();
  const rest=free ? leisure.hint(target) : '';
  if(rest && (player.seat || player.swim)) { h.style.display='block'; h.textContent=rest; return; }
  const sit=target?' · X otur':'';
  const clue = free && !player.seat && (clues.hint() || omens.hint()); if (clue) { h.style.display = 'block'; h.textContent = clue + sit; return; }
  const sport = playing && !player.fly && sports.nearby(p);
  if (sport) { h.style.display = 'block'; h.textContent = 'E · '+sport+' · '+sports.hint(sport)+' · V davet et'+sit; return; }
  const guest = playing && !guestbook.active && guestbook.nearby(), staff = guest && !guest.room ? ' · Q ' + fullName(guest).split(' ·')[0] + ' ile konuş' : '';
  if (guest?.room) {
    const venue=invites.near();
    const game=atTable()?'E · Bilardo · '+billiards.hint():venue?salon.hint(venue):'';
    h.style.display='block';
    h.textContent='Q · '+guest.name+' ile konuş'+(game?' · '+game+' · V davet et'+sit:rest?' · '+rest:'');
    return;
  }
  if (playing && atTable()) { h.style.display = 'block'; h.textContent = 'E · Üç top bilardo · '+billiards.hint()+' · V davet et'; return; }
  if (playing && !player.fly && cashier.near(p)) { h.style.display = cashier.active ? 'none' : 'block'; h.textContent = cashier.hint + staff; return; }
  const table = playing && !player.fly && salon.nearby(p);
  if (table) { h.style.display = 'block'; h.textContent = salon.hint(table)+' · V davet et'+sit; return; }
  if(rest) { h.style.display='block'; h.textContent=rest+staff; return; }
  if(staff) { h.style.display='block'; h.textContent=staff.slice(3); return; }
  h.style.display = playing && near && !player.fly ? 'block' : 'none'; if (near) h.textContent = `E · ${near.label} ${near.open ? 'kapat' : 'aç'}`;
}
let last = performance.now(), el = 0, fr = 0, ft = 0, where = '';
function frame(dt) {
  // Odadayken dünya menüde de durmaz; içerideki herhangi biri oyundaysa saat yavaşlar
  const live = playing || party.active, rate = story.active || salon.active || sports.active || billiards.active || party.anyBusy ? PLAY_RATE : 1;
  if (story.update(dt, playing)) return; // bodrum sahnesi kareyi kendisi çizer
  if (live && story.mode !== 'end') { clock.advance(dt, rate); league.update(); }
  party.update(dt, clock.speed * rate);
  if (news > 0 && (news -= dt) <= 0) $('news').hidden = true;
  feelings.update(dt, salon.active && !salon.dueling ? salon.opponent?.id : null);
  sleep.update(dt); quests.update(dt, playing && !story.active, salon.active || sports.active || billiards.active || cashier.active || guestbook.active || organ.active || sleep.active || player.fly);
  if (salon.active) { leisure.update(0,false); npcs.update(dt, player.pos, clock, null); return; } // masadayken de otel yaşar
  if (pending) { pending = false; resize(); } // tuval temizlenir, hemen ardından aynı karede çizilir
  el += dt; if (playing && !sports.active && !billiards.active && !cashier.active && !guestbook.active && !sleep.active && !organ.active && !parasail.active && !story.active) player.update(dt);
  if (playing && sports.active) sports.update(dt, player.keys);
  else if (playing) billiards.update(dt, player.keys);
  parasail.update(playing ? dt : 0, el);
  npcs.update(live ? dt : 0, player.pos, clock, sports.active ? player.pos : null); show.update(playing ? dt : 0, clock.minutes, player); updateDoors(dt); applyTime(); updateLamps(); moveSun(); meals.update(clock.meal, camera.position); for (const c of culled) c.o.visible = c.c.distanceToSquared(camera.position) < c.d * c.d;
  leisure.update(dt,playing && !cashier.active && !guestbook.active && !sports.active && !billiards.active && !organ.active);
  eggs.update(playing && !story.active && !sports.active && !billiards.active ? dt : 0);
  police.update(playing && !story.active && !sports.active && !billiards.active ? dt : 0, guestbook.active);
  rumors.update(playing && !story.active && !sports.active && !billiards.active && !guestbook.active && $('say').hidden ? dt : 0); clues.update(playing && !story.active && !sports.active && !billiards.active && !guestbook.active ? dt : 0);
  omens.update(playing && !story.active && !sports.active && !billiards.active && !guestbook.active ? dt : 0);
  water.update(dt, el, player); updateSeaLife(el, camera); updateSunken(camera); updateGarden(el); sky.update(el);
  $('look').style.display = playing && !billiards.active && !cashier.active && !organ.active && !locked() ? 'block' : 'none';
  const p = player.pos, a = areas.find(a => p.x >= a.x0 && p.x <= a.x1 && p.z >= a.z0 && p.z <= a.z1 && p.y >= a.y0 - .2 && p.y < a.y1 - .2)?.name ?? '';
  if (a !== where) $('where').textContent = where = a;
  audio.update(dt, player, where, playing, billiards.active || guestbook.active || sports.active || organ.active || parasail.active, clock.hour);
  const fog=scene.fog;
  if(player.swim && camera.position.y<player.waterY) scene.fog=underwaterFog;
  high ? post.render() : renderer.render(scene, camera);
  scene.fog=fog;
}
function loop(t) {
  requestAnimationFrame(loop); const dt = Math.min(.05, (t - last) / 1000); last = t; frame(Math.max(0, dt));
  fr++; ft += dt; if (ft > .5) { $('fps').textContent = `${Math.round(fr / ft)} fps`; 
    // art arda 3 yavaş ölçümde çözünürlüğü düşür; geri yükseltme yok (gidip gelme titreme yapar)
    slow = playing && document.hasFocus() && fr / ft < 34 ? slow + 1 : 0;
    if (slow >= 3 && auto > .75) { auto = Math.max(.75, auto - .125); slow = 0; pending = true; }
    fr = ft = 0; }
}
player.teleport({ x: -13, y: 5.5, z: 40, yaw: -.55, pitch: -.1, fly: true }); applyTime(true);
$('muted').hidden = !audio.muted;
$('play').disabled = false; $('play').textContent = 'Gezmeye başla';
$('play').onclick = () => { if (!started) { player.teleport(PLACES[0]); moveSun(true); } start(); };
const slots = [1, 2, 3].map(number => {
  const button = document.createElement('button');
  const summary = document.createElement('small');
  button.append('Yuva ' + number, summary);
  $('slots').append(button);
  button.onclick = () => {
    selected = number;
    sessionStorage.setItem('maviKoy.yuva', number);
    showSlot();
  };
  return { number, button, summary, checkpoint: createCheckpoint(localStorage, number) };
});
let selected = Number(sessionStorage.getItem('maviKoy.yuva'));
if (!slots[selected - 1]) selected = 1;
const status = $('saveStatus');
const pendingKey = 'maviKoy.baslat';
function showSlot(prefix = '') {
  for (const { number, button, summary, checkpoint } of slots) {
    const active = number === selected;
    button.setAttribute('aria-pressed', String(active));
    let data;
    try {
      data = checkpoint.read();
      summary.textContent = data ? data.label : 'Boş';
    } catch {
      summary.textContent = 'Okunamadı';
    }
    if (!active) continue;
    $('loadGame').disabled = !data;
    const date = data && new Date(data.date).toLocaleString('tr-TR', {dateStyle:'short', timeStyle:'short'});
    status.textContent = prefix + 'Yuva ' + number + ' · ' + (date || summary.textContent);
  }
}
addEventListener('storage', () => showSlot());
function newGame() {
  if (!confirm('Yeni oyun başlasın mı? Mevcut ilerleme sıfırlanır. Üç yuvadaki kayıtlar korunur.')) return;
  sessionStorage.setItem(pendingKey, 'new');
  resetting = true;
  wallet.reset(); clock.reset(); league.reset(); saves.reset();
  location.reload();
}
$('newgame').disabled = false;
$('newgame').onclick = newGame;
$('saveGame').onclick = () => {
  if (party.client) { status.textContent = 'Arkadaşının odasındayken kayıt yapılmaz. Odadan ayrılınca kaydedebilirsin.'; return; }
  try {
    const { checkpoint } = slots[selected - 1];
    if (checkpoint.occupied() && !confirm(selected + '. yuvadaki kaydın üzerine yazılsın mı?')) return;
    parasail.leave(); checkpoint.save(player, doors, clock, wallet, saves);
    showSlot('Kaydedildi · ');
  } catch { status.textContent = 'Oyun kaydedilemedi. Tarayıcı depolama alanını kontrol et.'; }
};
$('loadGame').onclick = () => {
  if (!confirm(selected + '. yuvadaki kayıt yüklensin mi? Kaydedilmemiş ilerleme kaybolur.')) return;
  try {
    const { checkpoint } = slots[selected - 1];
    const data = checkpoint.read();
    sessionStorage.setItem(pendingKey, JSON.stringify({ pose: data.pose, open: data.open }));
    checkpoint.restore(data);
    resetting = true;
    location.reload();
  } catch {
    sessionStorage.removeItem(pendingKey);
    status.textContent = 'Kayıt yüklenemedi.';
  }
};
showSlot();
const resume = sessionStorage.getItem(pendingKey);
if (resume) {
  sessionStorage.removeItem(pendingKey);
  const { pose, open } = resume === 'new' ? { pose: PLACES[0], open: [] } : JSON.parse(resume);
  for (const i of open) if (doors[i]) doors[i].open = true;
  player.teleport(pose);
  moveSun(true);
  setPlaying(true);
}
requestAnimationFrame(loop);
window.__game = { voiceover, billiards, quests, clues, rumors, omens, police, story, party, feelings, eggs, guestbook, invites, saves, parasail, show, sleep, league, wallet, cashier, salon, tables, audio, npcs, post, pool, sun, high: v => { high = v; resize(); }, player, clock, setTime: h => { clock.skipTo(h); applyTime(true); }, frame, renderer, scene, camera, physics, doors, areas, colliders: b.colliders, setPlaying, moveSun };
