import test from 'node:test';
import assert from 'node:assert/strict';
import { NPCS } from './npcs.js';
import { EVENTS, rumor, ASIDES, asides, FAREWELL } from './rumorRules.js';

const at = (day, h, more = {}) => ({ day, minutes: day * 1440 + h * 60, heard: -1, police: 0, ...more });
test('olaylar doğru günde konuşulur, sonra unutulur', () => {
  assert.equal(rumor('guest-208', at(2, 9)), ''); assert.match(rumor('guest-208', at(2, 9, { heard: 2 })), /Vişne/); assert.equal(rumor('guest-208', at(3, 9, { heard: 2 })), '');
  assert.equal(rumor('barmen', at(2, 13)), ''); assert.ok(rumor('barmen', at(2, 13, { police: 1 }))); assert.ok(rumor('barmen', at(3, 11, { police: 2 }))); assert.equal(rumor('barmen', at(4, 11, { police: 1 })), '');
});
test('her günün kendiliğinden bir sözü var; söylenen tekrarlanmaz', () => {
  for (let d = 1; d < 7; d++) assert.ok(asides(at(d, 15, { police: 2 }), new Set()).length, d + '. gün boş');
  assert.equal(asides(at(2, 15, { police: 1 }), new Set()).length, 0); assert.equal(asides(at(1, 15), new Set([0])).length, 0);
});
test('sözlerin sahipleri gerçek; her misafirin finalde bir sözü var', () => {
  const ids = new Set(NPCS.map(n => n.id)); for (const e of Object.values(EVENTS)) for (const id in e.say) assert.ok(ids.has(id), id); for (const a of ASIDES) assert.ok(ids.has(a[3]), a[3]);
  assert.deepEqual(Object.keys(FAREWELL).sort(), NPCS.filter(n => n.room).map(n => n.id).sort());
});
