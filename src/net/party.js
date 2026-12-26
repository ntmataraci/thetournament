import { Room, cleanName, cleanLook } from './room.js';
import { createAvatars, LOOKS } from './avatars.js';
import { STAKE, money } from '../core/wallet.js';
import { PLAY_RATE } from '../core/clock.js';
import './party.css';

const LETTERS = 'ABCDEFGHJKMNPRSTUVYZ23456789', PREFIX = 'mavi-koy-turnuva-', KEY = 'oyuncu';
const GAMES = { tavla: 'Tavla', domino: 'Domino', poker: 'Texas Hold’em', blackjack: 'Blackjack' };
const makeCode = () => Array.from(crypto.getRandomValues(new Uint32Array(6)), n => LETTERS[n % LETTERS.length]).join('');
const ENDS = { host: 'Oda kapandı ya da bağlantı koptu.', full: 'Oda dolu (en çok 8 kişi).', version: 'Oyun sürümleriniz farklı. İkiniz de sayfayı yenileyin.' };
const num = (n, a = -1e7, b = 1e7) => Number.isFinite(n) && n >= a && n <= b;

// Arkadaşlarla oynama: oda kurma/katılma, birbirini görme, ortak saat ve sıralama, yazışma, masada bahisli maç
export function createParty({ scene, patch, player, clock, wallet, league, doors, salon, guests, status, onDuel, onAnnounce }) {
  const avatars = createAvatars(scene, patch), friends = new Map(), ids = new Set(guests.map(g => g.id));
  let room = null, peer = null, code = '', busy = false, note = '', sent = 0, slow = 0, beat = 0, invite = null, target = null, asked = null, lastTime = '';
  let me = { name: '', look: 1 }; try { const o = JSON.parse(localStorage.getItem(KEY)); if (o) me = { name: cleanName(o.name), look: cleanLook(o.look) }; } catch { /* ilk kez */ }

  /* ---- arayüz ---- */
  const box = document.createElement('section'); box.id = 'party'; document.getElementById('actions').after(box);
  const chat = document.createElement('div'), log = document.createElement('div'), field = document.createElement('input'); chat.id = 'chat'; field.maxLength = 160; field.hidden = true; field.placeholder = 'Yaz, Enter ile gönder'; field.setAttribute('aria-label', 'Mesaj'); chat.append(log, field);
  const offer = document.createElement('section'); offer.id = 'offer'; offer.hidden = true; document.body.append(chat, offer);
  const el = (tag, text, props = {}) => Object.assign(document.createElement(tag), { textContent: text }, props);
  const wanted = (new URLSearchParams(location.search).get('oda') ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  function menu() {
    box.replaceChildren(el('h2', 'Arkadaşlarla oyna'));
    if (room?.id) {
      const row = el('div', '', { className: 'line' }), link = el('button', 'Bağlantıyı kopyala', { onclick: async () => { const u = new URL(location.href); u.searchParams.set('oda', code); try { await navigator.clipboard.writeText(u); link.textContent = 'Kopyalandı'; } catch { link.textContent = 'Kopyalanamadı'; } } });
      row.append(el('span', code, { className: 'code' }), link); box.append(row, el('p', room.host ? 'Bu kodu arkadaşlarına ver. Saat sende: hızlandırma ve uyku herkesi etkiler.' : 'Saat ve sıralama oda sahibinin. Kendi haftan sen dönene kadar bekler, para cüzdanında kalır.'));
      const ul = el('ul'); ul.append(el('li', room.me.name + ' (sen)')); for (const p of room.players.values()) ul.append(el('li', p.name)); box.append(ul);
      const out = el('div', '', { className: 'line' }); out.append(el('button', room.host ? 'Odayı kapat' : 'Odadan ayrıl', { onclick: leave })); box.append(out);
    } else {
      const who = el('div', '', { className: 'line' }), name = el('input', '', { value: me.name === 'Oyuncu' ? '' : me.name, placeholder: 'Adın', maxLength: 16 }), look = el('select'); name.setAttribute('aria-label', 'Adın'); look.setAttribute('aria-label', 'Karakterin');
      LOOKS.forEach(([, label], i) => look.append(el('option', label, { value: i, selected: i === me.look }))); who.append(name, look);
      const keep = () => { me = { name: cleanName(name.value), look: Number(look.value) }; localStorage.setItem(KEY, JSON.stringify(me)); };
      const row = el('div', '', { className: 'line' }), key = el('input', '', { value: code || wanted, placeholder: 'Oda kodu', maxLength: 6 }), go = el('button', 'Katıl', { disabled: busy }), make = el('button', 'Oda kur', { disabled: busy }); key.setAttribute('aria-label', 'Oda kodu');
      make.onclick = () => { keep(); host(); }; go.onclick = () => { const c = key.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length !== 6) { note = 'Kod 6 karakter olmalı.'; menu(); return; } keep(); join(c); }; key.onkeydown = e => { if (e.key === 'Enter') go.click(); };
      row.append(key, go); const row2 = el('div', '', { className: 'line' }); row2.append(make); box.append(who, row2, row);
    }
    if (note) box.append(el('p', note, { role: 'status' }));
  }
  for (const type of ['keydown', 'keyup']) box.addEventListener(type, e => { if (e.target.matches('input,select')) e.stopPropagation(); });
  function print(name, text) { const d = el('div', ''); if (name) d.append(el('b', name + ': ')); d.append(text); log.append(d); while (log.children.length > 7) log.firstChild.remove(); setTimeout(() => d.remove(), 14000); }
  for (const type of ['keydown', 'keyup']) field.addEventListener(type, e => {
    e.stopPropagation(); if (type !== 'keydown') return;
    if (e.key === 'Escape') shut(); if (e.key === 'Enter') { const text = field.value.trim(); if (text && room?.id) { room.send({ t: 'chat', text }); print(room.me.name, text); } shut(); }
  });
  field.onblur = () => shut();
  function shut() { if (field.hidden) return; field.value = ''; field.hidden = true; }

  /* ---- bağlantı ---- */
  const wrap = c => { const l = { send: m => { if (c.open) c.send(m); }, close: () => c.close() }; c.on('data', m => l.onmessage?.(m)); c.on('close', () => l.onclose?.()); c.on('error', () => l.onclose?.()); return l; };
  const fail = text => { note = text; busy = false; const p = peer; peer = null; p?.destroy(); if (room) { const r = room; room = null; r.closed = true; reset(); } menu(); };
  async function open(id) { busy = true; note = 'Bağlanıyor…'; menu(); const { Peer } = await import('peerjs'); return new Peer(id, { debug: 0 }); }
  const reason = e => ({ 'peer-unavailable': 'Bu kodla açık bir oda yok.', 'browser-incompatible': 'Bu tarayıcı doğrudan bağlantıyı desteklemiyor.' })[e.type] ?? 'Bağlantı kurulamadı. İnternetini kontrol edip yeniden dene.';
  async function host(tries = 0) {
    const c = makeCode(); let p; try { p = peer = await open(PREFIX + c); } catch { fail('Bağlantı kurulamadı. İnternetini kontrol edip yeniden dene.'); return; }
    p.on('open', () => { if (room || peer !== p) return; code = c; room = new Room(me, true); listen(); busy = false; note = ''; menu(); });
    p.on('connection', conn => { const l = wrap(conn); conn.on('open', () => { if (room && peer === p) room.accept(l); else conn.close(); }); });
    p.on('disconnected', () => { if (peer === p && !p.destroyed) setTimeout(() => { if (peer === p && p.disconnected && !p.destroyed) p.reconnect(); }, 3000); }); // tanıştırma sunucusu; süren oyunu etkilemez
    p.on('error', e => { if (peer !== p) return; if (e.type === 'unavailable-id' && !room && tries < 3) { p.destroy(); host(tries + 1); } else if (!room) fail(reason(e)); });
  }
  async function join(c) {
    let p; try { p = peer = await open(undefined); } catch { fail('Bağlantı kurulamadı. İnternetini kontrol edip yeniden dene.'); return; }
    const late = setTimeout(() => { if (peer === p && !room?.id) fail('Odaya ulaşılamadı. Kodu kontrol et; bazı iş ve okul ağları doğrudan bağlantıya izin vermez.'); }, 20000);
    p.on('open', () => { const conn = p.connect(PREFIX + c, { reliable: true, serialization: 'json' }), l = wrap(conn); conn.on('open', () => { if (peer !== p) return; code = c; room = new Room(me, false); listen(); room.on.ready = () => { clearTimeout(late); busy = false; note = ''; for (const [id, f] of room.players) arrive(id, f, true); menu(); }; room.attach(l); }); });
    p.on('error', e => { if (peer === p && !room?.id) { clearTimeout(late); fail(reason(e)); } });
  }
  function reset() { avatars.clear(); friends.clear(); closeOffer(); asked = null; salon.abandon(); if (clock.following) { league.release(); clock.release(); } lastTime = ''; }
  function leave() { if (room) room.end(); }
  function arrive(id, p, quiet) { friends.set(id, { ...p, busy: false, npc: null, cash: 0, chips: 0, known: false }); avatars.add(id, p); if (!quiet) print('', p.name + ' otele geldi.'); }
  const person = m => friends.get(m.from);
  function listen() {
    const r = room;
    Object.assign(r.on, {
      join(id, p) { arrive(id, p); if (r.host) { r.send({ t: 'open', to: id, list: doors.flatMap((d, i) => d.open && !d.byNpc ? [i] : []) }); lastTime = ''; slow = 0; } menu(); },
      left(id, p) { avatars.remove(id); friends.delete(id); print('', p.name + ' ayrıldı.'); if (invite?.from === id || target === id) closeOffer(); if (asked?.id === id) asked = null; if (salon.dueling && salon.opponent.id === 'peer:' + id) { salon.abandon(); onAnnounce(p.name + ' bağlantısı koptu. Bahis iade edildi.'); } menu(); },
      end(why) { room = null; const p = peer; peer = null; setTimeout(() => p?.destroy(), 300); busy = false; note = ENDS[why] ?? ''; if (why !== 'me') onAnnounce(note); reset(); menu(); },
      chat(m) { const f = person(m); if (f && typeof m.text === 'string') print(f.name, m.text.slice(0, 160)); },
      state(m) { const f = person(m), s = m.s; if (!f || !Array.isArray(s) || !s.slice(0, 4).every(n => num(n, -500, 500)) || ![0, 1, 2, 3, 4].includes(s[4])) return; f.at = s; f.busy = !!m.busy; f.npc = ids.has(m.npc) ? m.npc : null; avatars.place(m.from, s); },
      purse(m) { const f = person(m); if (f && num(m.cash, 0) && num(m.chips, 0)) Object.assign(f, { cash: m.cash, chips: m.chips, known: true }); },
      deal(m) { if (ids.has(m.id) && Math.abs(m.gain) === STAKE) league.addDeal(m.id, m.gain); },
      door(m) { if (doors[m.i]) { doors[m.i].open = !!m.open; doors[m.i].byNpc = false; } },
      open(m) { if (m.from === 'h' && Array.isArray(m.list)) for (const i of m.list) if (doors[i]) doors[i].open = true; },
      time(m) { if (m.from === 'h' && num(m.m, 0) && num(m.r, 0, 100)) clock.follow(m.m, m.r); },
      table(m) { const list = rowsIn(m); if (list) league.follow(list, (id, gain) => room?.send({ t: 'deal', id, gain })); },
      final(m) { const list = rowsIn(m); if (list) league.finish(list); },
      invite(m) {
        const f = person(m); if (!f || !Object.hasOwn(GAMES, m.game)) return;
        if (invite || target || salon.active || status().busy || wallet.cash < STAKE) { r.send({ t: 'answer', to: m.from, yes: false, why: wallet.cash < STAKE ? 'para' : 'mesgul' }); return; }
        invite = { from: m.from, game: m.game, left: 20 }; ask(`${f.name} seni ${GAMES[m.game]} oynamaya çağırıyor · Bahis ${money(STAKE)}`, [['Y · Kabul', () => reply(true)], ['N · Şimdi değil', () => reply(false)]]);
      },
      answer(m) {
        const f = person(m); if (!f || asked?.id !== m.from) return; const { game } = asked; asked = null;
        if (m.yes !== true) { onAnnounce(f.name + ({ para: ' için bahis parası yetmiyor.', mesgul: ' şu an başka bir oyunda.' }[m.why] ?? ' şimdi oynamak istemiyor.')); return; }
        if (salon.active || status().busy || wallet.cash < STAKE) { r.send({ t: 'duel', to: m.from, k: 'quit', forfeit: false }); return; }
        play(m.from, game, true);
      },
      duel(m) { if (salon.dueling && salon.opponent.id === 'peer:' + m.from) salon.receive(m); },
    });
  }
  // Oda sahibinin listesi; kendi satırım yerel cüzdandan gelir
  function rowsIn(m) {
    if (m.from !== 'h' || !Array.isArray(m.rows) || m.rows.length > 40) return null;
    return m.rows.map((x, order) => [...(Array.isArray(x) ? x.slice(0, 4) : [null]), order]).filter(x => Array.isArray(x) && x[0] !== room.id && num(x[2], 0) && num(x[3], 0)).map(([id, name, cash, chips, order]) => ({ order, id: ids.has(id) ? id : 'peer:' + id, name: ids.has(id) ? guests.find(g => g.id === id).name : cleanName(name), cash, chips, total: cash + chips }));
  }
  const rowsOut = rows => rows.map(r => r.id === 'player' ? ['h', room.me.name, r.cash, r.chips] : [r.id.replace('peer:', ''), r.name, r.cash, r.chips]);

  /* ---- masaya davet ---- */
  function ask(title, buttons) { offer.replaceChildren(el('h2', title)); const nav = el('nav'); for (const [text, onclick] of buttons) nav.append(el('button', text, { onclick })); offer.append(nav); offer.hidden = false; }
  function closeOffer() { invite = target = null; offer.hidden = true; }
  function reply(yes) { const { from, game } = invite; closeOffer(); if (yes && wallet.cash < STAKE) yes = false; room.send({ t: 'answer', to: from, yes }); if (yes) play(from, game, false); }
  function play(id, type, dealer) {
    const f = friends.get(id), r = room; onDuel(); onAnnounce(''); clock.normal();
    salon.duel({ type, dealer, opponent: { id: 'peer:' + id, name: f.name }, send: m => r.send({ t: 'duel', to: id, ...m }), ended: onAnnounce });
  }
  function call(id) {
    const f = friends.get(id); target = id;
    ask(`${f.name} ile ne oynayalım? · Bahis ${money(STAKE)}`, [...Object.entries(GAMES).map(([g, n], i) => [`${i + 1} · ${n}`, () => send(g)]), ['O · Vazgeç', closeOffer]]);
  }
  function send(game) { const id = target; closeOffer(); if (!friends.has(id)) return; if (wallet.cash < STAKE) { onAnnounce(money(STAKE) + ' nakit gerekiyor.'); return; } asked = { id, game, left: 25 }; room.send({ t: 'invite', to: id, game }); onAnnounce(friends.get(id).name + ' davet edildi, yanıt bekleniyor.'); }
  function near() {
    if (!room || player.fly) return; let best, d = 3.2;
    for (const [id, f] of friends) { if (!f.at || f.at[4] > 1) continue; const q = Math.hypot(f.at[0] - player.pos.x, (f.at[1] - player.pos.y) * 2, f.at[2] - player.pos.z); if (q < d) { d = q; best = id; } }
    return best;
  }
  menu();
  addEventListener('pagehide', () => { salon.abandon(); room?.end(); });
  setInterval(() => room?.tick(), 3000); // sekme arkadayken de sürer
  return {
    get active() { return !!room?.id; }, get client() { return clock.following; }, get typing() { return !field.hidden; }, get asking() { return !offer.hidden; },
    get code() { return code; }, get look() { return me.look; }, get people() { return [...friends].map(([id, f]) => [id, f, avatars.list.get(id)]); }, get room() { return room; }, friends, avatars, near, host, join, leave,
    get anyBusy() { return [...friends.values()].some(f => f.busy); },
    rows: () => [...friends].filter(([, f]) => f.known).map(([id, f]) => ({ id: 'peer:' + id, name: f.name, cash: f.cash, chips: f.chips, total: f.cash + f.chips })),
    taken: npc => [...friends.values()].some(f => f.npc === npc),
    hint: id => `O · ${friends.get(id).name} ile oyna`,
    door(i, open) { room?.send({ t: 'door', i, open }); },
    final(rows) { if (room?.host) room.send({ t: 'final', rows: rowsOut(rows) }); },
    key(e) { // true: tuş burada kullanıldı
      if (!room?.id || e.repeat || e.target.matches?.('input,select')) return false;
      if (invite && (e.code === 'KeyY' || e.code === 'KeyN')) { reply(e.code === 'KeyY'); return true; }
      if (target) { const g = Object.keys(GAMES)[Number(e.code.match(/^(?:Digit|Numpad)([1-4])$/)?.[1]) - 1]; if (g) { send(g); return true; } if (e.code === 'KeyO' || e.code === 'Escape') { closeOffer(); return true; } }
      if (e.code === 'Enter' && field.hidden) { e.preventDefault(); player.keys.clear(); field.hidden = false; field.focus(); return true; }
      if (e.code === 'KeyO' && !salon.active) { const id = near(); if (id) { call(id); return true; } }
      return false;
    },
    // rate: oda sahibinde saatin şu an saniyede kaç dakika aktığı
    update(dt, rate) {
      avatars.update(dt); if (!room?.id) return; const s = status();
      if (invite && (invite.left -= dt) <= 0) reply(false); if (asked && (asked.left -= dt) <= 0) { asked = null; onAnnounce('Davete yanıt gelmedi.'); }
      if ((sent -= dt) <= 0) { sent = .1; const now = JSON.stringify([s.s, s.busy, s.npc]); if (now !== beat || Math.random() < .1) { beat = now; room.send({ t: 'state', ...s }); } }
      const hurry = room.host && Math.abs(clock.minutes - Number(lastTime || -1e9)) > 5;
      if ((slow -= dt) <= 0 || hurry) { // saat atlayınca beklemeden bildirilir
        slow = 1; if (room.host) { room.send({ t: 'time', m: clock.minutes, r: rate }); room.send({ t: 'table', rows: rowsOut(league.rows) }); } else room.send({ t: 'purse', cash: wallet.cash, chips: wallet.chips });
      }
      if (room.host) lastTime = clock.minutes;
    },
  };
}
