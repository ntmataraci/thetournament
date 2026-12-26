import * as THREE from 'three';
import { CHARACTERS } from './characters.js';
import { EMOTES } from './emotes.js';
import { createMemory } from './memory.js';
import { speak } from './voice.js';
import { VOICED } from './voiceLines.js';
import './feelings.css';

export const fullName = n => { const a = CHARACTERS[n.id]?.alias; return a ? `${a} · ${n.name}` : n.name; };
// Maç sonunda karakterin tepkisi: hareket, söz, ses ve masadayken canlı portresi
export function createFeelings({ npcs, player, audio, voiceover, saves, clock, renderer, scene }) {
  const memory = createMemory(saves), line = {};
  const say = document.createElement('div'); say.id = 'say'; say.hidden = true; say.setAttribute('role', 'status');
  const pic = document.createElement('canvas'); pic.id = 'portrait'; pic.width = 352; pic.height = 416; pic.hidden = true; document.body.append(pic, say);
  const g = pic.getContext('2d'), cam = new THREE.PerspectiveCamera(30, 352 / 416, .1, 90), size = new THREE.Vector2();
  let left = 0, spokeAt = -1e9, turn = 0, model = null, hold = 0, wait = 0;
  const find = id => npcs.list.find(n => n.id === id);

  function speech(n, act, text, silent = false) { say.innerHTML = '<small></small><p></p>'; say.firstChild.textContent = fullName(n) + (act ? ' · ' + EMOTES[act].text : ''); say.lastChild.textContent = '“' + text + '”'; say.hidden = false; left = 5.5; const mine = ++turn;
    if (silent) voiceover?.stop(); else voiceover?.play(text, { volume: Math.min(1, Math.max(.35, 1.15 - near(n) / 24)) }).then(s => { if (s && mine === turn && left > 0) left = Math.max(left, s + .4); }); } // altyazı ses bitene kadar kalır
  function express(n, kind, { small = false, volume = 1, quiet = false } = {}) {
    const c = CHARACTERS[n.id]?.[kind]; if (!c) return; const [act, lines] = c, i = line[n.id + kind] = ((line[n.id + kind] ?? -1) + 1) % lines.length;
    n.emote = { act, t: 0, dur: EMOTES[act].dur * (small ? .6 : 1) }; n.pause = Math.max(n.pause, n.emote.dur);
    const spoken = !quiet && act !== 'clap' && VOICED.has(lines[i]); // kayıtlı sözün gülmesi, kızması zaten içinde
    if (!small && !spoken) speak(audio.bus, act, n.model === 'man', volume); if (quiet) return; const now = performance.now(), silent = small && now - spokeAt < 45000; if (!silent) spokeAt = now; speech(n, act, lines[i], silent); // masada her elde konuşup durmasın
  }
  const near = n => Math.hypot(n.root.position.x - player.pos.x, n.root.position.y - player.pos.y, n.root.position.z - player.pos.z);
  function draw(n) { // portre ana görüntüden önce küçük bir köşeye çizilip kopyalanır
    const p = n.root.position, a = n.root.rotation.y, h = n.height ?? 1.75, y = p.y + (n.shown === 'sit' ? h * .55 : h * .83);
    cam.position.set(p.x + Math.sin(a) * 1.75, y + .06, p.z + Math.cos(a) * 1.75); cam.lookAt(p.x, y - .06, p.z);
    const pr = renderer.getPixelRatio(), w = 352 / pr, hh = 416 / pr, seen = n.root.visible; renderer.getSize(size); if (size.x < w || size.y < hh) return;
    n.root.visible = true; renderer.setRenderTarget(null); renderer.setViewport(0, 0, w, hh); renderer.setScissor(0, 0, w, hh); renderer.setScissorTest(true); renderer.render(scene, cam);
    g.drawImage(renderer.domElement, 0, renderer.domElement.height - 416, 352, 416, 0, 0, 352, 416);
    renderer.setScissorTest(false); renderer.setViewport(0, 0, size.x, size.y); n.root.visible = seen;
  }
  return {
    memory, speech,
    voice: text => voiceover?.play(text), hush: () => voiceover?.stop(), // sohbet penceresi
    // gain > 0: misafir kazandı. small: maç içindeki tek el
    react(id, gain, small = false) {
      const n = find(id); if (!n) return; if (!small) memory.result(id, gain);
      express(n, gain > 0 ? 'win' : 'lose', { small }); model = n; hold = 7;
    },
    // Saat başı oynanan turnuva eli: oyuncunun yakınındakilerin sevinci ya da üzüntüsü duyulur
    crowd(results) {
      results.map(([id, gain]) => ({ n: find(id), gain })).filter(({ n, gain }) => n && gain && n.there && !n.asleep && !n.swim && !n.match && !n.talking && !n.emote && n.root.visible && near(n) < 16)
        .sort((a, b) => near(a.n) - near(b.n)).slice(0, 2).forEach(({ n, gain }, i) => { const d = near(n); express(n, gain > 0 ? 'win' : 'lose', { volume: Math.max(0, 1 - d / 16) ** 1.5, quiet: i > 0 || d > 9 || left > 0 }); });
    },
    // seated: masadaki rakip; dt gerçek saniye
    update(dt, seated) {
      if (left > 0 && (left -= dt) <= 0) say.hidden = true;
      if (hold > 0) hold -= dt; const n = seated ? find(seated) : hold > 0 ? model : null; pic.hidden = !n; if (!n) return;
      if ((wait -= dt) <= 0) { wait = 1 / 20; draw(n); }
    },
    // Bora'nın gün sayısı hafta ilerledikçe artar
    date(text) { const d = Math.min(6, Math.floor(clock.minutes / 1440)); return text.replace('on dokuzuncu', ['on dokuzuncu', 'yirminci', 'yirmi birinci', 'yirmi ikinci', 'yirmi üçüncü', 'yirmi dördüncü', 'yirmi beşinci'][d]).replace('On dokuz gün', ['On dokuz', 'Yirmi', 'Yirmi bir', 'Yirmi iki', 'Yirmi üç', 'Yirmi dört', 'Yirmi beş'][d] + ' gün'); },
    feel(n) { // "Nasılsın?"
      const c = CHARACTERS[n.id], m = memory.of(n.id), night = clock.hour >= 20 || clock.hour < 5, t = this.date(c.feel[night ? 1 : 0]);
      return m.last > 0 ? 'Seni yendiğimden beri keyfim yerinde. ' + t : m.last < 0 ? 'Son maçımızı hâlâ düşünüyorum. ' + t : t;
    },
  };
}
