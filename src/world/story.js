import { GATHER, LISTEN, SPEECH, CONGRATS, REST, WAKE, winnerLine, gate } from './storyRules.js';
import { createBasement, waiter } from './basement.js';
import { NPCS } from './npcs.js';
import { LOOKS } from '../net/avatars.js';
import './story.css';

const { min, max, sin, PI } = Math, soft = (a, b, v) => { const t = min(1, max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// Oyunun hikâyesi: ilk gün 10:00 açılış konuşması, yedinci gün 21:00 bodrum
export function createStory({ renderer, npcs, player, clock, audio, voiceover, saves, feelings, league, friends, look, close, resume, farewell }) {
  const old = saves.part('hikaye', () => seen ? ['acilis'] : []); let seen = Array.isArray(old) && old.includes('acilis') || clock.minutes > GATHER + 1; // eski kayıtlar açılışı kaçırmış sayılır
  clock.gate = m => gate(m, seen, league().done);
  const root = document.createElement('section'); root.id = 'story'; root.hidden = true; root.innerHTML = '<div class="bar"></div><div class="bar low"></div><div class="dark"></div><div class="line" role="status"><small></small><p></p></div><div class="end">The End</div><div class="skip">Boşluk · geç</div>'; document.body.append(root);
  const q = s => root.querySelector(s), dark = q('.dark'), who = q('small'), words = q('p'), end = q('.end'), skip = q('.skip');
  let mode = null, t = 0, before = clock.minutes, called = seen, finish = null, set = null, cues = [], heard = new Set(), mx = 0, my = 0, voice = null;
  const line = (name, text) => { who.textContent = name; words.textContent = text; };
  function show(m) { mode = m; t = 0; heard = new Set(); root.hidden = false; end.style.opacity = 0; line('', ''); document.body.classList.add('story'); }
  function hide() { mode = null; root.hidden = true; document.body.classList.remove('story'); }
  addEventListener('mousemove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; });

  /* ---- sesler: bodrumda otelin sesi kesilir, yalnız bunlar duyulur ---- */
  function sound() {
    const bus = audio.bus; if (!bus) return null; const { ctx, main: master } = bus, loud = () => .8 * audio.gain('all'), out = ctx.createGain(); out.gain.value = loud(); out.connect(ctx.destination); const hush = () => { master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setTargetAtTime(0, ctx.currentTime, .4); };
    const tone = (type, a, b, len, g, cut = 800, wait = 0) => { const s = ctx.currentTime + wait, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), v = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(a, s); o.frequency.exponentialRampToValueAtTime(b, s + len); f.type = 'lowpass'; f.frequency.value = cut; v.gain.setValueAtTime(0, s); v.gain.linearRampToValueAtTime(g * audio.gain('effects'), s + min(.3, len * .2)); v.gain.linearRampToValueAtTime(0, s + len); o.connect(f).connect(v).connect(out); o.start(s); o.stop(s + len + .05); };
    return { out, tone, hush, mute: v => { out.gain.value = v ? 0 : loud(); }, stop() { out.gain.setTargetAtTime(0, ctx.currentTime, .3); setTimeout(() => out.disconnect(), 2000); }, heart: () => { if (audio.sample('kalp', { out, volume: .9 })) { audio.sample('kalp', { out, volume: .6, delay: .24 }); return; } tone('sine', 62, 38, .16, .8, 200); tone('sine', 54, 34, .2, .6, 200, .24); }, step: () => tone('triangle', 130, 50, .09, .35, 700), creak: () => { if (audio.sample('kapi-gicirti', { out, volume: .55 })) return; tone('sawtooth', 95, 190, 1.5, .1, 900); tone('sawtooth', 143, 88, 1.3, .08, 1100, .5); }, drone: len => { if (audio.sample('bodrum-ugultu', { out, volume: .4, len })) return; tone('sawtooth', 41, 39, len, .12, 150); tone('sine', 58, 61, len, .1, 200); } };
  }
  const once = (key, at, f) => { if (t >= at && !heard.has(key)) { heard.add(key); f(); } };

  /* ---- açılış ---- */
  function open() { close(); npcs.gather(); player.teleport(LISTEN); show('intro'); voiceover.preload(SPEECH.map(s => s[1])); cues = []; let at = 1.6; for (const [name, text, len] of SPEECH) { cues.push({ at, name, text }); at += len; } cues.push({ at, stop: true }); }
  function intro(dt) {
    t += dt; dark.style.opacity = 1 - soft(0, 1.4, t);
    let c = null; for (const k of cues) if (t >= k.at) c = k; if (c?.stop) { voiceover.stop(); hide(); before = clock.minutes; if (!clock.following) { seen = true; saves.save(); } resume(); return; } if (c && words.textContent !== c.text) { line(c.name, c.text); voiceover.play(c.text); }
  }

  /* ---- final ---- */
  const npcActor = n => ({ id: n.id, name: n.name, body: n.body, clip: n.idle.getClip(), height: n.height ?? 1.74 });
  async function ending(rows, done) {
    close(); show('end'); finish = done; set = null; dark.style.opacity = 0; voice = sound(); voice?.hush(); voice?.mute(audio.muted); audio.prepareScenes(); clock.normal();
    const win = rows[0], mates = [...friends()], name = id => rows.find(r => r.id === id)?.name; let def = NPCS.find(n => n.id === win.id), l = win.id === 'player' ? look() : mates.find(([id]) => 'peer:' + id === win.id)?.[1].look ?? 1, suit;
    try { // sahne, gözler kararırken hazırlanır
      if (def) suit = await waiter(def.url, def.model, def.height); else { const [model, , id, height] = LOOKS[l] ?? LOOKS[1]; suit = await waiter(NPCS.find(n => n.id === id).url, model, height); }
      const people = [{ id: 'player', name: 'Sen' }, ...npcs.list.filter(n => n.room).map(npcActor), ...mates.filter(([, , a]) => a?.body).map(([id, f, a]) => ({ id: 'peer:' + id, name: f.name, body: a.body, clip: a.idle.getClip(), height: 1.74 }))];
      for (const n of npcs.list) n.wear(false);
      set = createBasement(people, npcActor(npcs.list.find(n => n.id === 'lobi')), npcs.list.filter(n => !n.room && n.id !== 'lobi').map(npcActor), win.id, suit);
      for (const n of npcs.list) n.wear(n.suited);
    } catch (e) { console.error('Final sahnesi hazırlanamadı:', e); over(); return; }
    set.dear = farewell?.(win.id); set.winner = win.id === 'player' ? 'Sen' : name(win.id); set.me = win.id === 'player'; voiceover.preload([...WAKE, CONGRATS, REST, winnerLine(set.winner, set.me), set.dear?.[1]]);
  }
  function over() { const f = finish; finish = null; voiceover.stop(); voice?.stop(); voice = null; set?.dispose(); set = null; hide(); f?.(); }
  const LINES = [[12.7, 'Mert Aras', WAKE[0]], [16.4, 'Nil Aydın', WAKE[1]], [19.7], [21.6, '*'], [26.95], [27, 'Derya', null], [31.2], [33.4, '', '(Kazanana bir garson kıyafeti giydirilir.)'], [37, 'Derya', CONGRATS], [42], [43.2, 'Derya', REST], [48]], FIN = 55;
  function final(dt) {
    t += dt; if (!set && t > 6.2) t = 6.2; // yükleme sürüyorsa karanlıkta bekler
    for (let i = 0; i < 6; i++) once('h' + i, .4 + i * (1.1 - i * .06), () => voice?.heart());
    if (t < 6) { dark.style.opacity = min(1, soft(0, 6, t) * 1.05 + .28 * max(0, sin(t * 2.6)) * soft(0, 1, t)); return false; } // önce otelde gözler kararır
    if (!set) { dark.style.opacity = 1; return true; }
    once('drone', 6.3, () => voice?.drone(46)); once('door', 20, () => voice?.creak()); for (let i = 0; i < 9; i++) once('s' + i, 21.6 + i * .52, () => voice?.step()); once('hit', 43.1, () => voice?.tone('sawtooth', 70, 33, 4, .4, 260)); once('gerilim', 17.1, () => { if (voice) voice.score = audio.sample('final-muzik', { out: voice.out, volume: .32, channel: 'music' }); }); once('son', 50.3, () => voice && audio.sample('son-muzik', { out: voice.out, volume: .5, channel: 'music' })); once('off', 49.2, () => { voice?.score?.stop(); voice?.tone('square', 900, 120, .06, .2, 3000); });
    const blink = t < 12 ? 1 - .75 * soft(7.5, 8.2, t) * (1 - soft(8.6, 9.1, t)) - soft(9.6, 11.4, t) : 0, dress = soft(32, 33, t) * (1 - soft(35.6, 36.6, t)); dark.style.opacity = t > 49.2 ? 1 : max(blink, dress); once('crown', 33.5, () => set.crown());
    let c = [0]; for (const k of LINES) if (t >= k[0]) c = k; if (c[1] === '*') c = [0, ...(set.dear ?? [])]; const text = c[2] === null ? winnerLine(set.winner, set.me) : c[2] ?? ''; if (words.textContent !== text) { line(c[1] ?? '', text); if (voice) voiceover.play(text, { out: voice.out }); } end.style.opacity = soft(50.4, 52, t) * (1 - soft(FIN - .7, FIN, t)); skip.hidden = t > 49;
    set.update(dt, t, { open: soft(20, 21.6, t), walk: soft(0, 1, (t - 21.4) / 5.2), wake: soft(11, 15, t), turnTo: soft(42, 44.4, t), dim: 1, crew: t > 33.5 });
    const { cam, eye } = set, w = innerWidth / innerHeight; if (cam.aspect !== w) { cam.aspect = w; cam.updateProjectionMatrix(); } const free = 1 - soft(26, 28, t); cam.rotation.order = 'YXZ'; cam.position.set(eye.x + .012 * sin(t * 1.7), eye.y - .14 * (1 - soft(9, 12, t)) + .01 * sin(t * 1.2), eye.z);
    cam.rotation.set(-.62 * (1 - soft(9.4, 12, t)) - .02 - my * .45 * (.35 + .65 * free), -mx * (.35 + 1.05 * free) + .012 * sin(t * 14) * soft(12, 13, t) * free, .1 * (1 - soft(9.4, 12.4, t))); const zoom = 1 + .55 * soft(36, 47, t) + .25 * soft(26, 30, t); if (Math.abs(cam.zoom - zoom) > .001) { cam.zoom = zoom; cam.updateProjectionMatrix(); }
    renderer.toneMappingExposure = 1.15; renderer.render(set.scene, cam); if (t >= FIN) over(); return true;
  }
  return {
    get active() { return !!mode; }, get mode() { return mode; }, get time() { return t; }, set time(v) { t = v; }, get set() { return set; }, ending, get seen() { return seen; },
    // Menüye dönülünce açılış konuşması bekler; final kaldığı yerden sürer
    key(e) {
      if (e.code === 'KeyM') { audio.toggleMute(); voice?.mute(audio.muted); voice?.hush(); return; } if (e.repeat || !['Space', 'Enter'].includes(e.code)) return; e.preventDefault?.();
      if (mode === 'intro') { const k = cues.find(c => c.at > t); if (k) t = k.at; } else if (set && t > 12) { const k = [...LINES.map(l => l[0]), 49.2, FIN].find(v => v > t + .05); if (k) t = k; }
    },
    // true dönerse kareyi hikâye çizdi
    update(dt, playing) {
      if (mode === 'end') return final(dt); if (mode === 'intro') { if (playing) intro(dt); return false; }
      const m = clock.minutes, cross = before < GATHER && m >= GATHER && m < GATHER + 30; before = m; if (!playing) return false;
      if (!called && m >= GATHER - 25 && m < GATHER) { called = true; feelings.news?.('Tüm oyuncular saat 10:00’da lobiye bekleniyor.'); }
      if (clock.following ? cross : !seen && m >= GATHER) open(); return false;
    },
  };
}
