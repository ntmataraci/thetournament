import test from 'node:test';
import assert from 'node:assert/strict';
import { floorOf, alone, twinSpot, night, deep, monsterAt, LONG, CORRIDOR } from './eggRules.js';
import { heightAt, SEA_Y, shoreZ, F1 } from './layout.js';

test('ikizler: gece, koridorda ve yalnızken; hep uzakta belirir', () => {
  assert.ok(night(1440) && night(1440 + 299) && !night(1439) && !night(1440 + 300));
  assert.equal(floorOf({ x: 30, y: 0, z: -1 }), 0); assert.equal(floorOf({ x: 30, y: F1, z: -1 }), 1); assert.equal(floorOf({ x: 30, y: 0, z: 3 }), -1); assert.equal(floorOf({ x: 5, y: 0, z: -1 }), -1);
  assert.equal(alone(1, [{ x: 20, y: F1, z: -1 }]), false); assert.equal(alone(1, [{ x: 20, y: 0, z: -1 }, { x: 20, y: F1, z: 4 }]), true);
  for (let x = 12.3; x < 57; x += .5) { const s = twinSpot(x); assert.ok(Math.abs(s - x) > 14, x); assert.ok(s > CORRIDOR.x0 + 1 && s < CORRIDOR.x1 - 1); }
});
test('canavar: yalnız derine dalınca; suyun içinde kalır, yaklaşır ama değmez, uzaklaşıp gider', () => {
  assert.ok(deep({ pos: { x: 0, z: 95 }, swim: true, dive: 2 })); assert.ok(!deep({ pos: { x: 0, z: 95 }, swim: true, dive: 0 })); assert.ok(!deep({ pos: { x: 0, z: shoreZ(0) + 5 }, swim: true, dive: 2 }));
  for (const o of [{ x: 0, z: 90 }, { x: 60, z: 105 }]) { let min = 99; for (let t = -5; t < LONG + 4; t += .05) { const [x, y, z] = monsterAt(t, o), d = Math.hypot(x - o.x, z - o.z); min = Math.min(min, d); assert.ok(y < SEA_Y - 1 || d > 20, `yüzeye çıktı ${t}`); assert.ok(y > heightAt(x, z) + .5); } assert.ok(min > 4 && min < 6, min); assert.ok(Math.hypot(monsterAt(LONG, o)[0] - o.x, monsterAt(LONG, o)[2] - o.z) > 30); }
});
