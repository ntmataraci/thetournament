import test from 'node:test';
import assert from 'node:assert/strict';
import { QUESTS, pick, keyOf, bearing } from './questRules.js';
import { NPCS } from './npcs.js';

const ctx = (day, hour, more) => ({ day, hour, places: new Set(), where: '', heard: -1, police: 0, ring: false, asides: new Set(), wins: 0, winsAt: 0, stories: 0, storiesAt: 0, chips: 0, calls: 0, photos: 0, photo: -1, slammed: -1, gap: 100, dive: 0, ...more });
test('oyunun ilk görevi gezmek; 10:00’a doğru lobiye çağırır', () => {
  assert.equal(pick(ctx(0, 7), new Set()).id, 'gez'); assert.equal(pick(ctx(0, 9.8), new Set()).id, 'toplan'); assert.equal(pick(ctx(0, 10.2), new Set(['toplan'])).id, 'cip');
});
test('hiçbir an boş kalmaz ve her gündüz saatinde gerçek bir görev var', () => {
  const kinds = new Set(QUESTS.map(q => q.id)); assert.equal(kinds.size, QUESTS.length);
  for (let d = 0; d < 7; d++) for (let h = d ? 0 : 7; h < (d === 6 ? 21 : 24); h += .25) { const x = pick(ctx(d, h), new Set()); assert.ok(x.title && x.tip); assert.ok(!x.endless, `${d}. gün ${h} boş`); }
  assert.equal(pick(ctx(3, 12), new Set(QUESTS.map(q => q.id))).id, 'para');
});
test('elindeki görev değişmez; kaçırılmayacak olan öne geçer; şartı olmayan görünmez', () => {
  const golf = QUESTS.find(q => q.id === 'golf'); assert.equal(pick(ctx(2, 11), new Set(), golf), golf); assert.equal(pick(ctx(2, 12.1), new Set(), golf).id, 'polis'); assert.equal(pick(ctx(2, 12.1, { police: 2 }), new Set(), golf), golf);
  const ids = c => { const seen = new Set(), done = new Set(); for (let i = 0; i < 40; i++) { const x = pick(c, done); if (x.endless) break; seen.add(x.id); done.add(keyOf(x, c.day)); } return seen; };
  assert.ok(!ids(ctx(3, 12)).has('cizme')); assert.ok(ids(ctx(3, 12, { heard: 3 })).has('cizme')); assert.ok(!ids(ctx(2, 1)).has('telefon')); assert.equal(pick(ctx(2, 1, { ring: true }), new Set()).id, 'telefon');
});
test('hiçbir görev baştan bitmiş sayılmaz; hedefteki kişiler gerçek', () => {
  for (const x of QUESTS) { assert.ok(!x.done(ctx(x.day, x.from)), x.id); if (typeof x.at === 'string' && x.at.startsWith('npc:')) assert.ok(NPCS.some(n => 'npc:' + n.id === x.at)); }
});
test('ok, baktığın yöne göre döner', () => {
  const p = { x: 0, y: 0, z: 0 }; assert.equal(Math.round(bearing(p, 0, [0, 0, -5]).angle), 0); assert.equal(Math.round(bearing(p, 0, [5, 0, 0]).angle), 90); assert.equal(Math.round(bearing(p, Math.PI, [5, 0, 0]).angle), -90); assert.equal(bearing(p, 0, [0, 4, -5]).floor, 1);
});
