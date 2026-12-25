import test from 'node:test';
import assert from 'node:assert/strict';
import { NPCS } from './npcs.js';
import { PLANS, spotsFor, timeline, actAt } from './schedule.js';
import { SUITS, isSwim } from './swimwear.js';
import { MEALS } from '../core/clock.js';

const plans = NPCS.map(n => ({ n, rows: timeline(n, 1.07) }));
const span = (rows, act) => { const i = rows.findIndex(r => r.act === act), r = rows[i], next = rows[(i + 1) % rows.length]; return { from: r.arrive, to: next.from + (next.from < r.from ? 1440 : 0) }; };

test('herkesin programı var ve hepsi farklı', () => {
  assert.deepEqual(Object.keys(PLANS).sort(), NPCS.map(n => n.id).sort());
  assert.equal(new Set(Object.values(PLANS).map(p => JSON.stringify(p.day))).size, NPCS.length);
});
test('herkes günde iki kez yemek yer ve uyur', () => {
  const bad = [];
  for (const { n, rows } of plans) {
    for (const act of ['breakfast', 'dinner', 'sleep']) assert.equal(rows.filter(r => r.act === act).length, 1, n.id + ' ' + act);
    for (const [act, a, b] of [['breakfast', 7, 10.5], ['dinner', 19, 22]]) {
      const s = span(rows, act); if (s.from < a * 60 || s.to > b * 60 + 12 || s.to - s.from < 40) bad.push([n.id, act, s.from / 60, s.to / 60]);
    }
    const s = span(rows, 'sleep'); if (s.to - s.from < 300) bad.push([n.id, 'sleep', s.from / 60, s.to / 60]);
    for (const r of rows) if (r.act === 'breakfast' || r.act === 'dinner') { const e = r.arrive - r.at; if (e > 35) bad.push([n.id, r.act, 'geç', e | 0]); }
  }
  assert.deepEqual(bad.map(b => b.join(' ')), []);
});
test('sandalyeler ve uyku saatleri çakışmaz', () => {
  for (const act of ['breakfast', 'dinner']) assert.equal(new Set(NPCS.map(n => { const s = spotsFor(n, act)[0]; return s.x.toFixed(2) + ',' + s.z.toFixed(2); })).size, NPCS.length);
  assert.equal(new Set(plans.map(({ rows }) => rows.find(r => r.act === 'sleep').at)).size, NPCS.length);
});
test('gündüz yüzen ve oynayan var; gece yarısından sonra da saat doğru', () => {
  for (const act of ['pool', 'sea', 'tennis', 'golf']) assert.ok(plans.filter(({ rows }) => rows.some(r => r.act === act && r.at >= 540 && r.at < 1140)).length >= 2, act);
  assert.equal(actAt(timeline(NPCS.find(n => n.id === 'barmen'), 1.2), 1440 + 240).act, 'sleep');
  assert.ok(MEALS);
});
test('plaj barmeni gece yarısına kadar barda, yalnız yemek molası verir', () => {
  const { rows } = plans.find(p => p.n.id === 'plaj-barmeni');
  for (const h of [9.6, 13, 18.5, 21, 23.95]) assert.equal(actAt(rows, h * 60).act, 'home', String(h));
  assert.equal(actAt(rows, 24.02 * 60).act, 'sleep');
  const s = span(rows, 'dinner'); assert.ok(s.to - s.from < 75);
});
test('yüzen herkesin mayosu var', () => {
  for (const [id, p] of Object.entries(PLANS)) assert.equal(Object.values(p.day).some(isSwim), id in SUITS, id);
});
