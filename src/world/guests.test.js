import test from 'node:test';
import assert from 'node:assert/strict';
import { GUESTS,guestByRoom } from './guests.js';
import { WING } from './layout.js';
import { NPCS } from './npcs.js';

test('15 guests have unique identities and one valid room each',()=>{
  assert.equal(GUESTS.length,15);
  assert.equal(guestByRoom.size,15);
  assert.equal(new Set(NPCS.map(n=>n.id)).size,NPCS.length);
  for(const field of ['name','style','voice','interests']) {
    assert.equal(new Set(GUESTS.map(g=>g[field])).size,15);
  }
  for(const guest of GUESTS) {
    assert.ok([1,2].includes(Math.floor(guest.room/100)));
    assert.ok(guest.room%100>=1 && guest.room%100<=WING.count);
    assert.equal(guestByRoom.get(guest.room),guest);
    assert.ok(NPCS.find(n=>n.id===guest.id)?.url.endsWith('.glb'));
    assert.ok(guest.stops.length>=2);
    assert.equal(guest.lines.length,3);
  }
  assert.equal(new Set(GUESTS.flatMap(g=>g.lines)).size,45);
  assert.equal(new Set(GUESTS.map(g=>g.favorite)).size,5);
});

test('rooms 105 and 206 are reserved for the player',()=>{
  for(const room of [105,206]) {
    assert.equal(guestByRoom.has(room),false);
    assert.equal(NPCS.some(n=>n.room===room),false);
  }
});
