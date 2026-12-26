import test from 'node:test';
import assert from 'node:assert/strict';
import { NPCS } from './npcs.js';
import { CHARACTERS } from './characters.js';
import { PHOTOS, SLIPS, ASK_PHOTO, slipFor, ajar, late, inLobby, photoZ, DOOR, morning, stained } from './omenRules.js';

import { COPS, TALK, WARN, VISIT, pathOf, along } from './policeRules.js';

const at = (day, hour) => day * 1440 + hour * 60;
test('her çalışanın bir geçmişi var: duvarda yeri, ağzından kaçanı ve cevabı', () => {
  const staff = NPCS.filter(n => !n.room).map(n => n.id).sort();
  assert.deepEqual(Object.keys(SLIPS).sort(), staff); assert.deepEqual(Object.keys(ASK_PHOTO).sort(), staff); assert.deepEqual(PHOTOS.map(p => p[2]).filter(Boolean).sort(), staff);
  for (const [, name, id, img] of PHOTOS) if (img) assert.equal(CHARACTERS[id].alias, name);
  assert.equal(PHOTOS.at(-1)[1], ''); assert.ok(photoZ(0) > .3 && photoZ(PHOTOS.length - 1) < 8.7);
});
test('sözler sırayla, yalnız son günlerde ve yakınlaşınca kaçar', () => {
  assert.equal(slipFor('barmen', at(2, 20), 9, -1), -1); assert.equal(slipFor('barmen', at(3, 9), 0, -1), -1); assert.equal(slipFor('barmen', at(3, 9), 1, -1), 0);
  assert.equal(slipFor('barmen', at(4, 9), 9, 0), -1); assert.equal(slipFor('barmen', at(5, 9), 2, 0), 1); assert.equal(slipFor('barmen', at(6, 9), 9, 1), -1); assert.equal(slipFor('guest-101', at(6, 9), 9, -1), -1);
});
test('kapı 4. günden sonra gece aralık kalır, kapanınca o gece açılmaz', () => {
  assert.ok(!ajar(at(2, 1), -1)); assert.ok(ajar(at(3, 1), -1)); assert.ok(!ajar(at(3, 1), 3)); assert.ok(ajar(at(4, 1), 3)); assert.ok(!ajar(at(4, 12), 3));
  assert.ok(late(at(1, 23.5)) && late(at(1, 4)) && !late(at(1, 12))); assert.ok(inLobby({ x: DOOR.cx, y: 0, z: -1 })); assert.ok(!inLobby({ x: 0, y: 4, z: -1 }));
});
test('kan lekesi yalnız sesin duyulduğu geceyi izleyen gün görünür', () => {
  for (const night of [at(1, 23.5), at(2, 1)]) assert.equal(morning(night), 2);
  assert.ok(!stained(at(2, 3), 2)); assert.ok(stained(at(2, 8), 2) && stained(at(2, 23), 2)); assert.ok(!stained(at(3, 8), 2)); assert.ok(!stained(at(2, 8), -1));
});
test('üçüncü gün 12:00: polisler kapıdan girer, tezgâhın önünde durur', () => {
  assert.equal(VISIT.from, at(2, 12)); const ids = [...COPS.map(c => c.id), 'lobi']; for (const [id, text, len] of [...TALK, WARN]) { assert.ok(ids.includes(id)); assert.ok(text && len > 3 && len <= 5.5); }
  for (const c of COPS) { const p = pathOf(c); assert.equal(along(p, 0)[3], false); assert.deepEqual(along(p, 60), [c.x, -5.3, null, true]); for (let t = 0; t < 30; t += .1) { const [x, z] = along(p, t); if (z > -10.3 && z < -9.7) assert.ok(Math.abs(x) < 1.9, 'duvara girdi'); assert.ok(!(x > 4.3 && z < -5.7), 'tezgâha girdi'); } }
});
