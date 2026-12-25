import test from 'node:test';
import assert from 'node:assert/strict';
import { Carom, A, B, R } from './carom.js';

test('two distinct contacts score once at rest, independent of frame rate', () => {
  const results = [30,60,144].map(fps => {
    const game = new Carom();
    game.shoot(-114*Math.PI/180,.65);
    game.shoot(0,1);
    for (let i=0;i<20*fps;i++) game.update(1/fps);
    assert.equal(game.shots,1);
    assert.equal(game.score,1);
    assert.equal(game.moving,false);
    return game.balls;
  });
  assert.deepEqual(results[0],results[1]);
  assert.deepEqual(results[1],results[2]);
});
test('a single contact gives no point and reset restores the opening', () => {
  const game = new Carom();
  game.shoot(-Math.PI/2,.05);
  game.update(5);
  assert.equal(game.hits,1);
  assert.equal(game.score,0);
  game.reset();
  assert.deepEqual(game,new Carom());
});
test('full power shots stay inside the rails and come to rest', () => {
  for(let i=0;i<72;i++) {
    const game = new Carom();
    game.shoot(i*Math.PI/36,1);
    for(let j=0;j<900 && game.moving;j++) {
      game.update(1/60);
      for(const p of game.balls) assert.ok(Math.abs(p.x)<=A-R && Math.abs(p.z)<=B-R);
    }
    assert.equal(game.moving,false);
  }
});

test('follow and draw change the cue ball direction after impact', () => {
  for (const spin of [-1,1]) {
    const game = new Carom();
    game.shoot(-Math.PI/2,.4,0,spin);
    game.update(.1);
    assert.ok(game.balls[0].vz*spin < 0);
  }
});
test('side spin changes the rebound off a cushion', () => {
  for (const spin of [-1,1]) {
    const game = new Carom();
    game.shoot(Math.PI/2,.5,spin,0);
    game.update(.24);
    assert.ok(game.balls[0].vx*spin < 0);
  }
});
