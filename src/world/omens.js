import * as THREE from 'three';
import { blood } from './receptionist.js';
import { DOOR, WALL, PHOTOS, photoZ, caption, dayOf, late, inLobby, ajar, RATTLE, SLIPS, slipFor, ASK_PHOTO, ASK_NOISE, morning, stained, BOOTS, ASK_BOOTS, ASK_POLICE } from './omenRules.js';

const IMAGES = { kenan: new URL('../../yardimci/kazananlar/kenan.jpg', import.meta.url).href, nevin: new URL('../../yardimci/kazananlar/nevin.jpg', import.meta.url).href, derya: new URL('../../yardimci/kazananlar/derya.jpg', import.meta.url).href, ruya: new URL('../../yardimci/kazananlar/ruya.jpg', import.meta.url).href, tuna: new URL('../../yardimci/kazananlar/tuna.jpg', import.meta.url).href };
const lam = (color, o) => new THREE.MeshLambertMaterial({ color, ...o });
function paint(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const plate = text => paint(320, 60, (g, w, h) => { const l = g.createLinearGradient(0, 0, w, h); l.addColorStop(0, '#a88446'); l.addColorStop(.5, '#dcbd7c'); l.addColorStop(1, '#9a7639'); g.fillStyle = l; g.fillRect(0, 0, w, h); g.fillStyle = '#2b1d0c'; g.font = '600 32px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 2); });
const empty = torn => paint(256, 320, (g, w, h) => {
  g.fillStyle = torn ? '#8d8271' : '#d9d0bd'; g.fillRect(0, 0, w, h); if (!torn) return;
  g.fillStyle = '#a99d89'; g.fillRect(26, 26, w - 52, h - 52); g.fillStyle = 'rgba(70,55,35,.55)'; for (const [x, y] of [[40, 40], [216, 40], [216, 280]]) { g.beginPath(); g.ellipse(x, y, 13, 9, .5, 0, 7); g.fill(); }
  g.fillStyle = '#5a4632'; g.beginPath(); g.moveTo(26, 294); g.lineTo(26, 206); g.lineTo(44, 224); g.lineTo(52, 218); g.lineTo(70, 246); g.lineTo(88, 252); g.lineTo(96, 276); g.lineTo(118, 294); g.fill(); // sökülürken köşesi kalmış
});

// Finali sezdiren ipuçları: kazananlar duvarı, merdiven altındaki demir kapı, gece vuruşları ve çalışanların ağzından kaçanlar.
// Yalnız sen görür ve duyarsın; arkadaşının ekranında kendi ipuçları işler.
export function createOmens({ scene, patch, player, camera, clock, audio, saves, trust, announce, clerk, police, leader }) {
  const old = saves.part('sezgi', () => [heard, slammed, asked, [...seen], [...said], spotted]), ok = Array.isArray(old);
  let heard = ok && Number.isInteger(old[0]) ? old[0] : -1, spotted = ok && Number.isInteger(old[5]) ? old[5] : -1, slammed = ok && Number.isInteger(old[1]) ? old[1] : -1, asked = ok && Number.isInteger(old[2]) ? old[2] : 0; const seen = new Set(ok && Array.isArray(old[3]) ? old[3] : []), said = new Map(ok && Array.isArray(old[4]) ? old[4] : []);
  const mesh = (parent, geo, m, x, y, z) => { patch?.(m); const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };

  /* ---- kazananlar duvarı ---- */
  let last = null, engraved = '', check = 0; // boş çerçevenin plakası: son gün önde olanın adı kazınır
  const wall = new THREE.Group(); wall.name = 'kazananlar'; wall.position.set(WALL.x, WALL.y, WALL.z); wall.rotation.y = -Math.PI / 2; scene.add(wall);
  const wood = lam(0x3a2617), mount = lam(0xe9e1cf), loader = new THREE.TextureLoader(), G = { frame: new THREE.BoxGeometry(.58, .72, .035), mount: new THREE.PlaneGeometry(.51, .65), pic: new THREE.PlaneGeometry(.42, .525), plate: new THREE.PlaneGeometry(.34, .064) };
  PHOTOS.forEach(([year, name, , img], i) => {
    const x = photoZ(i) - WALL.z, m = lam(0xffffff); mesh(wall, G.frame, wood, x, 0, 0); mesh(wall, G.mount, mount, x, 0, .019); mesh(wall, G.pic, m, x, .02, .021);
    if (img) loader.load(IMAGES[img], t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; m.map = t; m.needsUpdate = true; }); else m.map = empty(!!name);
    const p = lam(0xffffff, { map: plate(name ? `${year} · ${name.toLocaleUpperCase('tr')}` : year) }); mesh(wall, G.plate, p, x, -.45, .0); if (!name) last = p;
  });
  mesh(wall, new THREE.PlaneGeometry(2.6, .3), lam(0xffffff, { transparent: true, map: paint(1040, 120, (g, w, h) => { g.fillStyle = '#6b4e2a'; g.font = '600 62px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('HAFTANIN KAZANANLARI', w / 2, h / 2); }) }), 0, .6, .0);

  /* ---- merdiven altındaki demir kapı ---- */
  const iron = new THREE.MeshStandardMaterial({ color: 0x4b4640, metalness: .55, roughness: .62 }), nook = new THREE.Group(), leaf = new THREE.Group(); nook.name = 'bodrum-kapisi'; nook.position.set(DOOR.x, 0, DOOR.z); scene.add(nook); nook.add(leaf);
  const inside = new THREE.Mesh(new THREE.BoxGeometry(DOOR.w, DOOR.h, .9), new THREE.MeshBasicMaterial({ side: THREE.BackSide, map: paint(8, 128, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#050202'); l.addColorStop(.6, '#2a0d05'); l.addColorStop(1, '#a8501c'); g.fillStyle = l; g.fillRect(0, 0, w, h); }) })); inside.position.set(DOOR.w / 2, DOOR.h / 2, .5); nook.add(inside);
  leaf.position.z = -.06; mesh(leaf, new THREE.BoxGeometry(DOOR.w - .015, DOOR.h - .035, .05), iron, DOOR.w / 2, DOOR.h / 2 + .018, 0);
  for (const y of [.35, 1.05, 1.75]) mesh(leaf, new THREE.BoxGeometry(DOOR.w - .06, .055, .025), iron, DOOR.w / 2, y, -.035);
  mesh(leaf, new THREE.BoxGeometry(.3, .035, .035), iron, DOOR.w - .17, 1.25, -.065); mesh(leaf, new THREE.TorusGeometry(.055, .011, 8, 20), iron, DOOR.w - .13, 1.0, -.075); for (const y of [.25, 1.85]) mesh(leaf, new THREE.CylinderGeometry(.022, .022, .14, 10), iron, .0, y, -.03);
  const slit = new THREE.Mesh(new THREE.BoxGeometry(DOOR.w - .02, .024, .02), new THREE.MeshBasicMaterial({ color: 0xff9a4a })); slit.position.set(DOOR.w / 2, .013, -.075); nook.add(slit);
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(DOOR.w + .5, 1.1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: paint(64, 64, g => { const r = g.createRadialGradient(32, 62, 2, 32, 62, 40); r.addColorStop(0, '#c0581c'); r.addColorStop(1, '#000'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }) })); spill.position.set(DOOR.w / 2, .014, -.62); spill.rotation.y = 0; nook.add(spill);
  const feet = [-1, 1].map(() => { const f = new THREE.Mesh(new THREE.BoxGeometry(.1, .026, .024), new THREE.MeshBasicMaterial({ color: 0x050302 })); f.position.set(0, .013, -.076); nook.add(f); return f; });

  /* ---- sesler ---- */
  const range = () => { const p = player.pos; return Math.hypot(DOOR.cx - p.x, p.y * 2, DOOR.z - p.z); };
  function hit(freq, len, gain, cut, delay = 0, type = 'sine') {
    const bus = audio.bus; if (!bus || gain < .003) return; const { ctx, master } = bus, t = ctx.currentTime + delay, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * .5, t + len); f.type = 'lowpass'; f.frequency.value = cut;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(f).connect(g).connect(master); o.start(t); o.stop(t + len + .05);
  }
  const knocks = (vol, twice, from = 0) => { for (let i = 0; i < (twice ? 6 : 3); i++) { const at = from + i * .52 + (i > 2 ? .9 : 0) + Math.random() * .03; if (vol < .003 || audio.sample('vurus', { volume: vol * (.85 + Math.random() * .15), delay: at })) continue; hit(92, .26, vol, 260, at); hit(210, .09, vol * .35, 420, at, 'triangle'); } };
  const rattle = () => { if (audio.sample('kapi-kolu', { volume: .4 })) return; for (let i = 0; i < 5; i++) { hit(340 + i % 2 * 120, .08, .16, 1800, i * .075, 'square'); hit(110, .1, .22, 500, i * .075); } };
  const slam = () => { if (audio.sample('kapi-carpma', { volume: .95 })) return; hit(74, .9, .95, 340); hit(190, .35, .4, 900, 0, 'sawtooth'); hit(520, .09, .16, 2600, .5, 'square'); hit(410, .1, .16, 2200, .62, 'square'); };

  const noise = () => { const d = morning(clock.minutes); if (heard !== d) { heard = d; saves.save(); } };
  function boots() { // çizmeler: tezgâhın arkasından ya da o dolaşırken görülür
    const n = clerk(); if (!blood.value || !n?.root.visible || n.asleep) return false; const q = n.root.position, p = player.pos; if (Math.abs(q.y - p.y) > .6 || Math.hypot(q.x - p.x, q.z - p.z) > 3.6 || (q.y < 1 && q.x > 4 && q.z < -6.6 && p.z > -6.7)) return false;
    camera.getWorldPosition(at); camera.getWorldDirection(dir); const x = q.x - at.x, y = q.y + .25 - at.y, z = q.z - at.z; return (x * dir.x + y * dir.y + z * dir.z) / Math.hypot(x, y, z) > .93;
  }
  let red = false, wait = 14, night = -1, open = 0, tries = 0, reply = 0, gaze = 0, look = -1, t = 0, shut = false;
  const at = new THREE.Vector3(), dir = new THREE.Vector3(), handy = () => !player.fly && !player.seat && Math.abs(player.pos.y) < 1 && player.pos.z < DOOR.z && range() < 1.7 && facing();
  const facing = () => { camera.getWorldDirection(dir); return dir.x * (DOOR.cx - player.pos.x) + dir.z * (DOOR.z - player.pos.z) > .4 * Math.hypot(DOOR.cx - player.pos.x, DOOR.z - player.pos.z); };
  function aimed() { // bakışın duvardaki hangi çerçeveye düştüğü
    camera.getWorldPosition(at); camera.getWorldDirection(dir); const k = (WALL.x - at.x) / dir.x; if (!(dir.x > .2) || !(k > 0 && k < 5)) return -1;
    const y = at.y + dir.y * k - WALL.y, i = Math.round((at.z + dir.z * k - photoZ(0)) / WALL.step); return Math.abs(y) < .55 && i >= 0 && i < PHOTOS.length ? i : -1;
  }
  return {
    get look() { return look; }, get open() { return open; }, get heard() { return heard; }, get slammed() { return slammed; }, get red() { return red; }, wall, nook, seen,
    hint() { return handy() ? 'E · Kapıyı yokla' : red && !player.fly ? BOOTS : look >= 0 && !player.fly ? engraved && look === PHOTOS.length - 1 ? `Bu haftanın kazananı · ${engraved} · Plaka yeni kazınmış` : caption(look) : ''; },
    key() {
      if (!handy() || open > .02) return false; rattle(); announce(RATTLE[tries++ % RATTLE.length]); if (late(clock.minutes) && reply <= 0) reply = 1.9; return true; // gece içeriden karşılık gelir
    },
    slip(id) { const i = slipFor(id, clock.minutes, trust(id), said.get(id) ?? -1); if (i < 0) return ''; said.set(id, i); saves.save(); return SLIPS[id][i]; },
    asks(id) { return [...(seen.has(id) && ASK_PHOTO[id] ? [{ kind: 'photo', label: ASK_PHOTO[id][0] }] : []), ...(id === 'lobi' && heard >= 0 ? [{ kind: 'noise', label: ASK_NOISE[0] }] : []), ...(id === 'lobi' && blood.value && spotted === heard ? [{ kind: 'boots', label: ASK_BOOTS[0] }] : []), ...(id === 'lobi' && police().state === 1 ? [{ kind: 'police', label: ASK_POLICE[0] }] : [])]; },
    answer(id, kind) { if (kind === 'photo') return ASK_PHOTO[id][1]; if (kind === 'boots') return ASK_BOOTS[1]; if (kind === 'police') return ASK_POLICE[1]; const text = ASK_NOISE[1][Math.min(asked, ASK_NOISE[1].length - 1)]; asked = Math.min(asked + 1, ASK_NOISE[1].length); saves.save(); return text; },
    update(dt) {
      const p = player.pos, m = clock.minutes, near = Math.hypot(p.x, p.z) < 45 && p.y < 3.6; wall.visible = Math.hypot(p.x, p.z) < 45; nook.visible = near; blood.value = stained(m, heard) ? 1 : 0; if (!dt) return; t += dt;
      if (dayOf(m) === 6 && near && (check -= dt) <= 0) { check = 2; const l = leader(), name = l.id === 'player' ? 'SEN' : l.name; if (name !== engraved) { engraved = name; last.map.dispose(); last.map = plate(name.toLocaleUpperCase('tr')); last.needsUpdate = true; } }
      red = boots(); if (red && spotted !== heard) { spotted = heard; saves.save(); }
      const was = look; look = inLobby(p) ? aimed() : -1; if (look !== was) gaze = 0; if (look >= 0) { if ((gaze += dt) > .7) { const id = PHOTOS[look][2]; if (id && !seen.has(id)) { seen.add(id); saves.save(); } } } else gaze = 0;
      const dark = late(m), d = range();
      // vuruşlar
      if (dark && inLobby(p) && !player.fly) { if ((wait -= dt) <= 0) { wait = 24 + Math.random() * 20; knocks(.62 * Math.max(.3, 1 - d / 26), true); if (night !== dayOf(m + 120)) { night = dayOf(m + 120); announce('Zeminin altından boğuk vuruşlar geliyor.'); } noise(); } }
      if (reply > 0 && (reply -= dt) <= 0) { knocks(.85 * Math.max(0, 1 - d / 12), false); announce('İçeriden üç kez vuruldu.'); noise(); }
      // aralık kapı
      const gap = ajar(m, slammed); if (gap && !player.fly && Math.abs(p.y) < 1 && p.z < DOOR.z && d < 3.6) { slammed = dayOf(m); shut = true; saves.save(); }
      const want = gap && !shut ? .42 : 0; if (shut) { open = Math.max(0, open - dt * 4.2); if (!open) { shut = false; slam(); announce('Kapı kendiliğinden kapandı. İçeriden kilitlendi.'); } } else open += (want - open) * Math.min(1, dt * 2); leaf.rotation.y = open;
      // kapı altından sızan ışık ve önünden geçen ayaklar
      const flick = dark ? .82 + .18 * Math.sin(t * 13) * Math.sin(t * 5.3) : .55; slit.material.color.setRGB(flick, .5 * flick, .2 * flick); spill.material.opacity = (dark ? .55 : .16) * flick + open; spill.scale.set(1, 1, 1 + open * 1.6); spill.position.z = -.07 - .55 * spill.scale.z;
      const walk = (t % 17) / 3.2, x = walk * (DOOR.w + .3) - .15; feet.forEach((f, i) => { f.position.x = x + i * .17; f.visible = dark && walk < 1 && f.position.x > .06 && f.position.x < DOOR.w - .06; });
    },
  };
}
