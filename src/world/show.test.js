import test from 'node:test';
import assert from 'node:assert/strict';
import { showAt, WAY, FLOOR } from './show.js';
import { createShowMusic } from './showMusic.js';
import { NPCS } from './npcs.js';
import { spotsFor } from './schedule.js';

test('gösteri her akşam 21:00-24:00, dansöz ve dansçı dönüşümlü', () => {
  const at = (day, h) => showAt(day * 1440 + h * 60)?.kind;
  assert.equal(at(0, 20.99), undefined); assert.equal(at(1, 0), undefined);
  assert.deepEqual([0, 1, 2, 3].map(d => at(d, 21)), ['dansoz', 'dansci', 'dansoz', 'dansci']);
  assert.equal(at(0, 23.99), 'dansoz'); assert.equal(showAt(23 * 60).left, 60);
});
test('dans eden misafirler gösterinin alanına girmez', () => {
  for (const id of ['guest-109', 'guest-201', 'guest-207']) for (const s of spotsFor(NPCS.find(n => n.id === id), 'dance'))
    assert.ok(Math.max(0, Math.abs(s.x - FLOOR.x) - .55) ** 2 + Math.max(0, Math.abs(s.z - FLOOR.z) - .95) ** 2 > .7 ** 2, id);
  assert.deepEqual(WAY.at(-1), [FLOOR.x, FLOOR.z]);
});
test('ses açılmamışken müzik sessizce atlanır', () => assert.equal(createShowMusic({ bus: null }).update('dansoz', 1), null));
