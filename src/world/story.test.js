import test from 'node:test';
import assert from 'node:assert/strict';
import { GATHER, DISPERSE, CROWD, HOST, LISTEN, gate, gatherSpot, seatAt, seatRing, SPEECH } from './storyRules.js';
import { PLANS, spotsFor, timeline, gatherFrom, gathering } from './schedule.js';
import { NPCS } from './npcs.js';
import { createClock } from '../core/clock.js';
import { END } from '../core/standings.js';
import { DROWNED } from './bones.js';
import { heightAt, SEA_Y } from './layout.js';

test('ilk gün 10:00: herkesin lobide ayrı bir yeri var, ortası açık', () => {
  assert.deepEqual(gatherSpot(0), { ...HOST, wait: 1e9 }); assert.equal(Object.keys(PLANS)[0], 'lobi'); assert.ok(CROWD.length >= NPCS.length - 1);
  const at = NPCS.map(n => spotsFor(n, 'gather')[0]);
  at.forEach((a, i) => { for (const b of at.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > .75); assert.ok(Math.hypot(a.x - LISTEN.x, a.z - LISTEN.z) > .9); if (i) assert.ok(Math.abs(a.x) > .7); assert.ok(a.x > -4.9 && a.x < 4.9 && (a.x > -3.8 || a.z > -5)); });
  for (const n of NPCS) { const from = gatherFrom(n, timeline(n, 1.2), 1.2); assert.ok(from < GATHER - 4 && from > 8 * 60, n.id + ' ' + from); assert.ok(gathering(from, GATHER) && !gathering(from, DISPERSE) && !gathering(from, GATHER + 1440)); }
  assert.ok(SPEECH.some(s => /aşağıda olacaktır/.test(s[1])));
});
test('uyku ve saat atlama açılışı da finali de geçemez', () => {
  const mem = new Map(), c = createClock({ getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: k => mem.delete(k) }); let seen = false, over = false; c.gate = m => gate(m, seen, over);
  c.skipTo(6); assert.equal(c.minutes, GATHER); c.skipTo(6); assert.equal(c.text, 'Salı 06:00'); c.reset(); c.skipTo(13); assert.equal(c.minutes, GATHER); seen = true; c.skipTo(13); assert.equal(c.text, 'Pazartesi 13:00');
  for (let i = 0; i < 9; i++) c.skipTo(6); assert.ok(c.minutes >= END); c.reset(); c.skip(6 * 1440); c.skipTo(6); assert.equal(c.minutes, END); assert.equal(c.text, 'Pazar 21:00');
});
test('bodrum: sandalyeler çakışmaz, kapı yolu açık; dipteki iskeletler dalınca görülecek derinlikte', () => {
  for (const n of [16, 23]) for (let i = 0; i < n; i++) { const a = seatAt(i, n); assert.ok(a.z > -seatRing(n) * .98 && !(a.z < 0 && Math.abs(a.x) < .8)); for (let j = 0; j < i; j++) { const b = seatAt(j, n); assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 1.05, `${n} ${i} ${j}`); } }
  assert.ok(Math.abs(seatAt(0, 16).x) < 1e-9); assert.equal(DROWNED.length, 3); for (const d of DROWNED) { const y = heightAt(d.x, d.z); assert.ok(y < SEA_Y - 2 && y > SEA_Y - 4, y); }
});
