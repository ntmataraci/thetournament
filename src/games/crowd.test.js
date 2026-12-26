import test from 'node:test';
import assert from 'node:assert/strict';
import { BlackjackTable, PokerTable, total } from './cards.js';
import { Domino } from './domino.js';
import { TableMatch } from './matches.js';
import { createWallet } from '../core/wallet.js';
import { pack, revive } from '../core/saves.js';

const crew = n => Array.from({ length: n }, (_, i) => ({ id: 'g' + i, name: 'M' + i, skill: .45 + i * .1, risk: .2 * i }));

test('poker 2-6 kişi: çipler korunur, kart çoğalmaz, kimse 38 körden fazla yatırmaz', () => {
  for (let n = 2; n <= 6; n++) for (let k = 0; k < 40; k++) {
    let g = new PokerTable(k % n, 5, crew(n - 1)), moves = 0;
    while (!g.done) {
      assert.ok(++moves < 200); assert.ok(!g.out[g.turn]); assert.ok(g.due >= 0);
      const a = g.turn ? g.bot() : k % 3 ? (g.due ? 'call' : 'check') : g.actions.at(-1); assert.ok(g.actions.includes(a)); g.play(a);
      assert.equal(g.put.reduce((a, b) => a + b), g.pot); assert.equal(new Set([...g.deck, ...g.hands.flat(), ...g.board]).size, 52);
      if (moves === 3) g = revive(new PokerTable(), pack(g)); // kayıttan dönüş
    }
    assert.equal(g.gains.reduce((a, b) => a + b), 0); assert.ok(Math.max(...g.put) <= 38 * 5); assert.equal(g.result, g.gains[0]); assert.ok(Number.isInteger(g.result));
  }
});
test('poker: hepsi en yükseğe artırırsa el 38 kör tutar, büyük kör son sözü söyler', () => {
  const g = new PokerTable(0, 1, crew(3)); assert.deepEqual(g.paid, [0, 1, 2, 0]); assert.equal(g.turn, 3);
  for (const t of [3, 0, 1]) { assert.equal(g.turn, t); g.play('call'); }
  assert.equal(g.turn, 2); assert.equal(g.due, 0); g.play('check'); assert.equal(g.street, 1); assert.equal(g.turn, 1);
  const h = new PokerTable(0, 1, crew(3)); while (!h.done) h.play(h.raises < 3 ? 'raise' : 'call'); assert.deepEqual(h.put, [38, 38, 38, 38]);
});
test('poker: herkes çekilirse pot benim, ben çekilirsem yatırdığım gider', () => {
  const g = new PokerTable(0, 1, crew(2)); g.play('raise'); g.play('fold'); g.play('fold'); assert.equal(g.result, 3); assert.deepEqual(g.winners, [0]);
  const h = new PokerTable(2, 1, crew(2)); h.turn = 0; h.play('fold'); assert.equal(h.result, -1); assert.ok(h.done); assert.equal(h.gains.reduce((a, b) => a + b), 0);
});
test('poker botları kalabalıkta kötü eli atar, iyi eli oynar', () => {
  let bad = 0, good = 0;
  for (let i = 0; i < 60; i++) for (const [hand, add] of [[[0, 18], () => bad++], [[12, 25], () => good++]]) { const g = new PokerTable(0, 1, crew(5)); g.hands[g.turn] = hand; if (g.bot() === 'fold') add(); }
  assert.ok(bad > 35, 'kötü el ' + bad); assert.ok(good < 3, 'as çifti ' + good);
});
test('kalabalık blackjack: herkes kendi sonucunu alır, krupiye 17de durur', () => {
  for (let i = 0; i < 300; i++) {
    const g = new BlackjackTable(crew(1 + i % 3), 10); while (!g.done) g.play(total(g.player) < 15 ? 'hit' : 'stand');
    const d = total(g.dealer), p = total(g.player);
    if (g.dealer.length > 2) assert.ok(d >= 17);
    if (p > 21) assert.equal(g.result, -10);
    for (const o of g.others) { const v = total(o.hand); if (v > 21) assert.equal(o.result, -1); else if (d > 21) assert.equal(o.result, 1); }
    assert.equal(new Set([...g.deck, ...g.player, ...g.dealer, ...g.others.flatMap(o => o.hand)]).size, 52);
  }
});
test('üç kişilik domino: sıra döner, taşlar korunur, kazanan ötekilerin puanını alır', () => {
  const seen = new Set();
  for (let j = 0; j < 80; j++) {
    const g = new Domino(crew(2)), m = new TableMatch('domino', 3); assert.equal(g.stock.length, 7);
    for (let i = 0; i < 200 && !g.done; i++) { const t = g.turn, stock = g.stock.length; if (t) g.bot(); else { const a = g.moves[0]; g.play(a?.index, a?.end); } if (!g.done) assert.equal(g.turn, g.stock.length < stock ? t : (t + 1) % 3); assert.equal(g.hands.flat().length + g.stock.length + g.line.length, 28); }
    assert.ok(g.done); m.record(g); if (g.winner === null) { assert.equal(g.result, 0); assert.deepEqual(m.points, [0, 0, 0]); continue; }
    seen.add(g.winner); assert.equal(g.result, g.winner ? -1 : 1); const s = g.sums, w = g.winner; assert.equal(m.points[w], s.reduce((a, b) => a + b) - 2 * s[w]); assert.ok(m.points[w] >= 0);
  }
  assert.equal(seen.size, 3);
});
test('üç kişilik iddia: kazanan ortadaki parayı alır', () => {
  const box = {}, w = createWallet({ getItem: k => box[k] ?? null, setItem: (k, v) => { box[k] = v; } }), log = []; w.onResult((id, n) => log.push([id, n]));
  let b = w.wager(['a', 'b']); assert.equal(w.cash, 950); b.finish(1); b.finish(1); assert.equal(w.cash, 1100); assert.deepEqual(log.splice(0), [['a', -50], ['b', -50]]);
  b = w.wager(['a', 'b']); b.finish(-1, 'b'); assert.equal(w.cash, 1050); assert.deepEqual(log.splice(0), [['a', -50], ['b', 100]]);
  b = w.wager(['a', 'b']); b.finish(0); assert.equal(w.cash, 1050); assert.equal(log.length, 0);
});
