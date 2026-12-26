import { QUESTS, pick, keyOf, bearing, visited } from './questRules.js';
import { BEDS } from './sleep.js';
import './quests.css';

// Ekranın üstündeki görev kartı: ne yapmalı, nerede, ne kadar vakit var
export function createQuests({ player, clock, wallet, saves, audio, npcs, tables, memory, state }) {
  const old = saves.part('gorev', () => [[...done], [...places], hidden ? 1 : 0]), list = i => Array.isArray(old) && Array.isArray(old[i]) ? old[i] : [];
  const done = new Set(list(0)), places = new Set(list(1)); let hidden = Array.isArray(old) && old[2] === 1, quest = null, day = -1, held = 0, flash = 0, wins = 0, winsAt = 0, storiesAt = 0, where = null, scan = 0, shown = '';
  wallet.onResult((id, gain) => { if (gain < 0) wins++; });
  const card = document.createElement('aside'); card.id = 'quest'; card.hidden = true; card.innerHTML = '<b class="mark" aria-hidden="true">!</b><div role="status"><strong></strong><p></p></div><span class="count"></span><footer><span class="way"><i aria-hidden="true">↑</i><em></em></span><span class="left"></span><kbd>J · geç</kbd></footer>'; document.body.append(card);
  const $ = s => card.querySelector(s), title = $('strong'), tip = $('p'), count = $('.count'), way = $('.way'), arrow = $('i'), far = $('em'), left = $('.left'), mark = $('.mark'), put = (el, text) => { if (el.textContent !== text) el.textContent = text; };
  const stories = () => npcs.list.reduce((n, x) => n + memory.of(x.id).heard, 0), hour = () => clock.minutes % 1440 / 60;
  function chime() { const bus = audio.bus; if (!bus) return; const { ctx, master } = bus; [659, 988].forEach((f, i) => { const t = ctx.currentTime + i * .11, o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.09, t + .015); g.gain.exponentialRampToValueAtTime(.0008, t + .5); o.connect(g).connect(master); o.start(t); o.stop(t + .55); }); }
  function target(at) {
    const p = player.pos, near = l => l.reduce((a, b) => { const d = q => Math.hypot(q[0] - p.x, q[2] - p.z) + Math.abs(q[1] - p.y) * 3; return !a || d(b) < d(a) ? b : a; }, null), spot = n => [n.root.position.x, n.root.position.y, n.root.position.z];
    if (!at || Array.isArray(at)) return at; if (at === 'bed') return near(BEDS.map(b => [b.x1, b.y, b.z1])); if (at === 'guest') return near(npcs.list.filter(n => n.room && !n.asleep && !n.swim && !n.match).map(spot));
    if (at.startsWith('npc:')) { const n = npcs.list.find(n => n.id === at.slice(4)); return n && !n.asleep ? spot(n) : null; } return near(tables.filter(t => t.type === at).map(t => [t.x, t.y, t.z]));
  }
  function start(x, d) { quest = x; day = d; held = 0; winsAt = wins; storiesAt = stories(); where = null; scan = 0; card.classList.remove('done'); }
  function draw(c) {
    put(title, quest.title); put(tip, quest.tip); put(count, quest.count ? quest.count(c) : ''); put(mark, '!');
    if (where) { const b = bearing(player.pos, player.yaw, where); arrow.style.transform = `rotate(${b.angle.toFixed(0)}deg)`; put(far, b.far < 3.5 && !b.floor ? 'Buradasın' : `${Math.round(b.far)} m${b.floor ? b.floor > 0 ? ' · üst kat' : ' · alt kat' : ''}`); } way.hidden = !where;
    const min = Math.ceil((quest.to - c.hour) * 60); put(left, !quest.endless && min <= 90 ? `${min} dakika kaldı` : '');
  }
  return {
    card, done, get quest() { return quest; }, get flash() { return flash; },
    // J: görevi geç; Shift+J: kartı gizle ya da göster
    key(e) { if (e.shiftKey) hidden = !hidden; else if (hidden) hidden = false; else if (quest && !quest.endless && flash <= 0) { done.add(keyOf(quest, day)); quest = null; } saves.save(); },
    // busy: masa, kort ya da sohbet açık; görev izlenir ama kart görünmez
    update(dt, playing, busy) {
      const show = playing && !busy && !hidden && !!quest; if (card.hidden === show) { card.hidden = !show; document.body.classList.toggle('quest', show); } if (!playing || !dt) return;
      const s = state(); if (s.over) { quest = null; return; }
      if (flash > 0) { if (!busy) flash -= dt; if (flash > 0) return; quest = null; }
      const c = { ...s, day: Math.floor(clock.minutes / 1440), hour: hour(), places, chips: wallet.chips, wins, winsAt, stories: stories(), storiesAt }; if (visited(c.where) && !places.has(c.where)) { places.add(c.where); saves.save(); }
      if (quest && !busy) { const next = pick(c, done, quest); if (next !== quest) quest = null; } if (!quest) { if (busy) return; start(pick(c, done), c.day); c.winsAt = winsAt; c.storiesAt = storiesAt; }
      if (quest.done(c)) held += dt; else held = 0;
      if (held > (c.game || c.sport || c.carom ? 5 : .4)) { // masaya oturup hemen kalkmak sayılmaz
        done.add(keyOf(quest, day)); if (quest.gift) wallet.change(quest.gift); flash = 3; card.classList.add('done'); put(mark, '✓'); put(title, quest.title); put(tip, quest.gift ? `Tamamlandı · Otelin ikramı ${quest.gift} çip` : 'Tamamlandı'); put(count, ''); put(left, ''); way.hidden = true; chime(); saves.save(); return;
      }
      if ((scan -= dt) <= 0) { scan = .5; where = target(quest.at); } if (!busy) draw(c);
    },
    total: QUESTS.length,
  };
}
