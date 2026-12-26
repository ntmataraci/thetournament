import test from 'node:test';
import assert from 'node:assert/strict';
import { createWallet } from './wallet.js';
import { createSaves } from './saves.js';
import { createField, END } from './standings.js';
import { START } from './clock.js';
import { createMatchPool } from '../games/wagers.js';
import { CaromMatch, GolfMatch } from '../games/matches.js';
import { Tennis } from '../games/tennis.js';
import { GUESTS } from '../world/guests.js';

const storage = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) }; };
const ada = { id: 'guest-101', skill: .88, risk: .3 };
function boot(store) { const wallet = createWallet(store), saves = createSaves(store); return { wallet, saves, pool: createMatchPool(wallet, saves, 'x') }; }

test('sayfa yenilenince maç kaldığı yerden, yeniden para almadan sürer', () => {
  const store = storage(), a = boot(store);
  const golf = a.pool.enter('golf', ada, () => new GolfMatch(ada)).game;
  golf.active.charge = .4; golf.active.release(); golf.update(10, () => {});
  const carom = a.pool.enter('carom', ada, () => new CaromMatch(ada)).game; carom.points = [2, 4];
  const tennis = a.pool.enter('tennis', null, () => new Tennis()).game; tennis.games = [3, 5];
  a.saves.save();
  const b = boot(store); assert.equal(b.wallet.cash, 850); assert.equal(b.pool.hint('golf', ada), 'Maça devam et');
  const g = b.pool.enter('golf', ada, () => new GolfMatch(ada)).game;
  assert.equal(g.games[0].strokes, golf.games[0].strokes); assert.equal(typeof g.games[1].press, 'function'); assert.equal(g.opponent, ada);
  const c = b.pool.enter('carom', ada, () => new CaromMatch(ada)); assert.deepEqual(c.game.points, [2, 4]);
  assert.deepEqual(b.pool.enter('tennis', null, () => new Tennis()).game.games, [3, 5]);
  assert.equal(b.wallet.cash, 850); c.finish(1); assert.equal(b.wallet.cash, 950);
  const d = boot(store); assert.equal(d.pool.hint('carom', ada).includes('iddia'), true); // biten maç geri gelmez
  d.pool.refund(); assert.equal(d.wallet.cash, 1050); d.pool.refund(); assert.equal(d.wallet.cash, 1050);
  assert.equal(boot(store).pool.hint('golf', ada).includes('iddia'), true);
});
test('yeni oyun kaydı siler ve kapanışta geri yazmaz', () => {
  const store = storage(), a = boot(store); a.pool.enter('carom', ada, () => new CaromMatch(ada));
  a.saves.reset(); a.saves.save(); assert.equal(store.getItem('maclar'), null);
});
test('misafirle oynanan para onun bakiyesinden gelir; kayıttan aynı sonuç çıkar', () => {
  const deals = [], live = createField(GUESTS, 7, deals), wallet = createWallet(storage()); let now = START + 200;
  wallet.onResult((id, gain) => deals.push([id, now, gain]));
  const total = t => live(t).find(g => g.id === 'guest-101').total;
  const before = total(now); wallet.wager('guest-101').finish(1); assert.equal(total(now), before - 50);
  wallet.wager('guest-101').finish(0); wallet.wager().finish(1); assert.equal(deals.length, 1);
  now = START + 4000; live(now); wallet.wager('guest-101').finish(-1);
  assert.deepEqual(live(END), createField(GUESTS, 7, deals)(END));
});
