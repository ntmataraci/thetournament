import test from 'node:test';
import assert from 'node:assert/strict';
import { Blackjack, BlackjackTable, Poker, PokerTable } from './cards.js';
import { blank, full, partial, step } from './dealing.js';

const run = (g, seen, open) => { const out = []; for (let s; (s = step(g, seen, open));) { out.push(s.seat + ':' + s.at + (s.flip ? '*' : '')); assert.ok(out.length < 60); } assert.deepEqual(seen, full(g, open)); return out.join(' '); };
const jack = o => Object.assign(new Blackjack(), { done: false, player: [3, 4], dealer: [8, 7] }, o);

test('blackjack kartları sırayla dağıtılır, krupiyenin ikinci kartı kapalı kalır', () => {
  const g = jack(), seen = blank(g); assert.equal(run(g, seen, false), '0:0 1:0 0:1 1:1'); assert.equal(seen.up[1], 1);
});
test('çekilen kart, sonra kapalı kart, sonra krupiyenin kartları gelir', () => {
  const g = jack(), seen = full(g, false); g.player.push(20); g.dealer.push(1, 2);
  assert.equal(run(g, seen, true), '0:2 1:1* 1:2 1:3');
});
test('ilk elde 21 olsa da kapalı kart dağıtımdan sonra açılır', () => {
  const g = jack({ player: [12, 11] }); assert.equal(run(g, blank(g), true), '0:0 1:0 0:1 1:1 1:1*');
});
test('kalabalık blackjack: önce ben, sonra diğerleri, en son krupiye', () => {
  const g = new BlackjackTable([{}, {}]); Object.assign(g, { player: [3, 4], dealer: [8, 7, 0], done: true, others: [{ hand: [1, 2, 3] }, { hand: [5, 6] }] });
  assert.equal(run(g, blank(g), true), '0:0 1:0 2:0 3:0 0:1 1:1 2:1 3:1 1:2 3:1* 3:2');
});
test('poker: dağıtanın solu önce alır, flop üç ayrı kart, showdown iki kart', () => {
  let g = new Poker(0); assert.equal(run(g, blank(g), false), '1:0 0:0 1:1 0:1');
  g = new Poker(1); const seen = blank(g); assert.equal(run(g, seen, false), '0:0 1:0 0:1 1:1');
  g.board.push(1, 2, 3); assert.equal(run(g, seen, false), 'board:0 board:1 board:2');
  g.board.push(4); assert.equal(run(g, seen, false), 'board:3');
  assert.equal(run(g, seen, true), '1:0* 1:1*');
});
test('kalabalık pokerde çekilenin kartları açılmaz', () => {
  const g = new PokerTable(1, 1, [{}, {}, {}]), seen = blank(g); assert.equal(run(g, seen, false), '2:0 3:0 0:0 1:0 2:1 3:1 0:1 1:1');
  g.out[2] = true; assert.equal(run(g, seen, true), '1:0* 1:1* 3:0* 3:1*');
});
test('kısmi görünüş asıl oyunu değiştirmez', () => {
  const g = new Poker(0); g.board.push(1, 2, 3); const p = partial(g, { hands: [1, 0], up: [1, 0], board: 2 });
  assert.deepEqual([p.hands[0].length, p.hands[1].length, p.board.length], [1, 0, 2]); assert.ok(p instanceof Poker);
  assert.deepEqual([g.hands[0].length, g.hands[1].length, g.board.length], [2, 2, 3]);
});
