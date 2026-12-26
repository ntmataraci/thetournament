import test from 'node:test';
import assert from 'node:assert/strict';
import { Flight, COURSE, LAP, PIER, isOpen, nearPier } from './parasailFlight.js';
import { shoreZ, SEA_Y, landHeight } from './layout.js';

const fly = (input = () => ({}), dt = 1 / 60) => { const f = new Flight(), log = []; let n = 0; while (!f.done && n++ < 20000) { const y = f.pos.clone(); f.update(dt, input(f)); log.push({ t: f.t, p: f.pos.clone(), step: y.distanceTo(f.pos), left: f.left }); } return { f, log }; };
test('tekne hep derin suda kalır', () => { for (let i = 0; i <= 300; i++) { const p = COURSE.getPointAt(i / 300); assert.ok(p.z > shoreZ(p.x) + 6 && landHeight(p.x, p.z) < SEA_Y - 1.2, `${p.x},${p.z}`); } });
test('tur iskelede başlar ve biter, yükselir, sıçrama yapmaz', () => {
  const { f, log } = fly(), top = Math.max(...log.map(l => l.p.y)); console.log('tur', f.t.toFixed(0), 'sn', LAP.toFixed(0), 'm, en yüksek', top.toFixed(0), 'en büyük adım', Math.max(...log.map(l => l.step)).toFixed(2));
  assert.ok(f.done && f.t > 45 && f.t < 110); assert.ok(top > 25 && top < 50); assert.ok(Math.max(...log.map(l => l.step)) < .6);
  assert.ok(Math.hypot(f.pos.x - PIER.x, f.pos.z - PIER.z1) < 1.5);
});
test('tuşlar yükseltir, suya değdirir, yana kaydırır; kimse karaya çarpmaz', () => {
  const up = fly(() => ({ up: 1 })), down = fly(() => ({ up: -1 }));
  assert.ok(Math.max(...up.log.map(l => l.p.y)) > 38); assert.ok(down.log.some(l => l.t > 25 && l.p.y < SEA_Y + .55));
  for (const right of [-1, 1]) for (const l of fly(() => ({ right, up: -1 })).log) if (l.t > 15 && l.left > 60) assert.ok(landHeight(l.p.x, l.p.z) < SEA_Y, `${l.p.x},${l.p.z}`);
  for (const l of [...up.log, ...down.log]) assert.ok(l.p.y >= SEA_Y - .05 && Number.isFinite(l.p.x));
});
test('saatler ve iskele ucu', () => {
  assert.deepEqual([7.9, 8, 18.9, 19].map(isOpen), [false, true, true, false]);
  const at = (z, o) => nearPier({ pos: { x: PIER.x, y: PIER.y, z }, ...o }); assert.ok(at(89)); assert.ok(!at(75)); assert.ok(!at(89, { swim: true }));
});
