import test from 'node:test';
import assert from 'node:assert/strict';
import { Room, MAX, SILENT, cleanName } from './room.js';
import { mirror, accept } from './mirror.js';
import { Blackjack, Poker } from '../games/cards.js';
import { Domino } from '../games/domino.js';
import { Tavla, legal } from '../games/tavla.js';
import { pack, revive } from '../core/saves.js';
import { createClock } from '../core/clock.js';

function wire() { // bellekte iki uçlu bağlantı
  const a = {}, b = {}; let open = true; const end = (x, y) => { x.send = m => { if (open) y.onmessage?.(JSON.parse(JSON.stringify(m))); }; x.close = () => { if (open) { open = false; a.onclose?.(); b.onclose?.(); } }; };
  end(a, b); end(b, a); return [a, b];
}
function table(n) { let t = 0; const now = () => t, host = new Room({ name: 'Ev', look: 1 }, true, now), log = [];
  const guests = Array.from({ length: n }, (_, i) => { const r = new Room({ name: 'Ali', look: i }, false, now), [a, b] = wire(); for (const k of ['chat', 'state', 'time', 'duel', 'end', 'left', 'join']) r.on[k] = (m, p) => log.push([i, k, m, p]); host.accept(a); r.attach(b); return r; });
  return { host, guests, log, pass: ms => { t += ms; } }; }

test('oda: katılma, benzersiz ad, damgalı dağıtım ve özel ileti', () => {
  const { host, guests: [a, b, c], log } = table(3), got = []; host.on.chat = m => got.push(m);
  assert.deepEqual([a.id, b.id, c.id], ['p1', 'p2', 'p3']); assert.equal(new Set([...host.names()]).size, 4); assert.equal(a.players.size, 3);
  log.length = 0; a.send({ t: 'chat', text: 'selam', from: 'h' });
  assert.deepEqual(log.map(l => [l[0], l[2].from]), [[1, 'p1'], [2, 'p1']]); assert.equal(got[0].from, 'p1');
  log.length = 0; a.send({ t: 'duel', to: 'p2', k: 'x' }); assert.deepEqual(log.map(l => l[0]), [1]);
  log.length = 0; a.send({ t: 'time', m: 9 }); assert.equal(log.length, 0, 'misafir saat gönderemez');
  host.send({ t: 'time', m: 5 }); assert.equal(log.length, 3);
});
test('oda: dolu oda, kopan ve susan oyuncu, kapanış', () => {
  const { host, guests, log, pass } = table(MAX); assert.equal(host.players.size, MAX - 1); assert.deepEqual(log.filter(l => l[1] === 'end').map(l => [l[0], l[2]]), [[MAX - 1, 'full']]);
  guests[0].end(); assert.equal(host.players.has('p1'), false); assert.equal(guests[1].players.has('p1'), false);
  pass(SILENT + 1); guests[1].tick(); host.tick(); assert.equal(host.players.size, 1);
  host.end(); assert.equal(guests[1].closed, true); assert.equal(cleanName('<b>$&"x</b>'), 'bxb'); assert.equal(cleanName('  '), 'Oyuncu');
});

// İki uç, yalnız aynalanmış durum göndererek oynar; sonuç hep zıt olmalı
function duel(type, make, move) {
  const a = make(), b = make(); revive(b, accept(type, mirror(type, pack(a)))); let k = 0;
  for (; !a.done && k < 3000; k++) {
    const [me, you] = (a.turn ?? 0) === 0 ? [a, b] : [b, a]; assert.equal(me.turn ?? 0, 0); assert.equal(you.turn, 1); move(me);
    const s = accept(type, mirror(type, pack(me))); assert.ok(s, type + ' durumu geçersiz'); revive(you, s);
    if (!a.done) assert.notEqual(a.turn ?? 0, b.turn ?? 0);
  }
  assert.ok(a.done && b.done); assert.equal(a.result + b.result, 0); return [a, b];
}
const pick = a => a[Math.floor(Math.random() * a.length)];
test('dört masa oyunu iki uçta aynı biter', () => {
  for (let i = 0; i < 60; i++) {
    duel('poker', () => new Poker(i % 2), g => g.play(pick(g.actions.filter(a => a !== 'fold' || i % 3 === 0))));
    duel('domino', () => new Domino(), g => { const m = pick(g.moves); g.play(m?.index, m?.end); });
    if (i < 15) duel('tavla', () => new Tavla(), g => g.dice.length ? g.play(pick(legal(g))) : g.roll());
    let g; do g = new Blackjack({ remote: true }); while (g.done); if (i % 2) g.turn = 1;
    const [a] = duel('blackjack', () => g.used ? new Blackjack({ remote: true }) : (g.used = true, g), h => h.play(pick(h.actions))); assert.ok(a.player.length > 1);
  }
});
test('ayna iki kez uygulanınca başa döner, bozuk durum reddedilir', () => {
  const t = new Tavla(); t.points[3] = 2; const s = pack(t), m = mirror('tavla', mirror('tavla', s)); assert.deepEqual(m.points, s.points); assert.equal(m.message, s.message);
  assert.equal(accept('tavla', { ...s, message: '<img onerror=x>' }), null); assert.equal(accept('tavla', { ...s, dice: Array(99).fill(1) }), null); assert.equal(accept('constructor', s), null); assert.equal(accept('poker', {}), null);
});
test('odadayken saat sahibini izler, kendi haftan yerinde kalır', () => {
  const mem = new Map(), store = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: k => mem.delete(k) }, c = createClock(store); c.advance(30); const mine = c.minutes;
  c.follow(3000, 1); assert.equal(c.minutes, 3000); assert.ok(c.following); c.skipTo(6); c.faster(); assert.equal(c.minutes, 3000); assert.equal(c.speed, 1); c.save(); assert.equal(Number(mem.get('zaman')), mine);
  c.follow(2999, 1); const a = c.minutes; c.advance(.05); assert.ok(c.minutes >= a, 'küçük farkta geri sarmaz'); for (let i = 0; i < 200; i++) c.advance(.05); assert.ok(Math.abs(c.minutes - 3009) < .5);
  c.follow(4000, 10); assert.equal(c.minutes, 4000); assert.equal(c.speed, 10); c.release(); assert.equal(c.minutes, mine); assert.equal(c.speed, 1);
});
