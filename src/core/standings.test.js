import test from 'node:test';
import assert from 'node:assert/strict';
import { createField, rank, left, END, settleTies } from './standings.js';
import { START } from './clock.js';
import { GUESTS } from '../world/guests.js';

const sum = rows => rows.reduce((a, r) => a + r.total, 0);
test('herkes 1000 $ ile başlar, yedinci gün pazar 21:00 da biter', () => {
  assert.equal(END % 1440, 21 * 60); assert.equal(Math.floor(END / 1440), 6);
  assert.ok(createField(GUESTS, 5)(START).every(r => r.total === 1000 && r.cash + r.chips === 1000));
});
test('sonuç saate bağlıdır: adım adım, tek seferde ya da geri sarınca aynı', () => {
  const a = createField(GUESTS, 9), b = createField(GUESTS, 9);
  for (let t = START; t < END; t += 7) a(t);
  assert.deepEqual(a(END), b(END)); assert.deepEqual(b(END + 5000), b(END));
  assert.deepEqual(b(START + 3000), createField(GUESTS, 9)(START + 3000));
});
test('lider zor ama yakalanabilir bir servete ulaşır, kimse eksiye düşmez', () => {
  const tops = [], ids = new Set();
  for (let s = 1; s <= 300; s++) { const r = rank(createField(GUESTS, s * 7919)(END), { cash: 0, chips: 0 }); tops.push(r[0].total); ids.add(r[0].id); assert.ok(r.every(x => x.cash >= 0 && x.chips >= 0)); }
  tops.sort((a, b) => a - b); console.log('lider: en az', tops[0], 'orta', tops[150], 'en çok', tops[299], 'farklı kazanan', ids.size);
  assert.ok(tops[150] > 2000 && tops[150] < 4500); assert.ok(ids.size >= 12);
});
test('sıralama para + çip toplamına göre, eşitlikte oyuncu önde', () => {
  const r = rank([{ id: 'a', name: 'A', cash: 500, chips: 500, total: 1000 }, { id: 'b', name: 'B', cash: 0, chips: 1200, total: 1200 }], { cash: 100, chips: 900 });
  assert.deepEqual(r.map(x => x.id), ['b', 'player', 'a']); assert.deepEqual(r.map(x => x.place), [1, 2, 3]);
});
test('kalan süre', () => { assert.equal(left(START), '6 gün 14 saat'); assert.equal(left(END - 90), '1 saat'); assert.equal(left(END - 5), '5 dakika'); });
test('odada eşit bitenlerden yalnız biri kazanır: iki ekran aynı kişiyi gösterir', () => {
  const host = [{ id: 'player', total: 500 }, { id: 'peer:a', total: 500 }, { id: 'g', total: 100 }]; // ev sahibinin listesi
  const guest = settleTies([{ id: 'player', total: 500 }, { id: 'peer:h', total: 500, order: 0 }, { id: 'g', total: 100, order: 2 }]);
  assert.equal(host[0].id, 'player'); assert.deepEqual(guest.map(r => [r.id, r.place]), [['peer:h', 1], ['player', 2], ['g', 3]]);
});
