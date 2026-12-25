import test from 'node:test';
import assert from 'node:assert/strict';
import { CaromMatch, GolfMatch, rival } from './matches.js';
import { Blackjack } from './cards.js';
import { GUESTS } from '../world/guests.js';

const ada=rival(GUESTS[0],'carom');
test('a miss passes play to yellow without switching the balls on screen',()=>{
  const g=new CaromMatch(ada,()=>.45);
  const white=g.ball(0),yellow=g.ball(1);
  g.shoot(0,.05);g.update(10);
  assert.equal(g.turn,1);
  assert.equal(g.canShoot,false);
  assert.equal(g.ball(0),white); assert.equal(g.ball(1),yellow);
  g.update(1.4);
  assert.equal(g.shots,2);
  assert.ok(Math.hypot(yellow.vx,yellow.vz)>0);
  g.update(12);
  assert.equal(g.turn,g.points[1]?1:0);
});
test('winning carom ends the match and reset starts a fresh white turn',()=>{
  const g=new CaromMatch(ada);
  for(const turn of [0,1]) for(const score of [3,4,5]) {
    g.reset();
    g.turn=turn;
    g.points[turn]=score-1;
    g.shoot(-114*Math.PI/180,.65);
    g.update(15);
    assert.equal(g.points[turn],score);
    assert.equal(g.winner,score===5?turn:null);
    assert.equal(g.canShoot,turn===0 && score<5);
  }
  g.reset();
  assert.deepEqual(g.points,[0,0]);
  assert.ok(g.canShoot);
});
test('guest and human complete six shared holes with independent scores',()=>{
  const m=new GolfMatch(ada,()=>.5);
  for(let i=0;i<7;i++) {
    for(let k=0;k<100&&!m.complete;k++) {
      if(!m.turn && m.active.state==='aim'){
        const g=m.active;
        m.planShot();
        g.charge=m.power;g.release();
      }
      m.update(10,()=>{});
    }
    assert.ok(m.complete);
    assert.equal(m.games[0].scores.length,i+1);
    assert.equal(m.games[1].scores.length,i+1);
    if(i>=5) {
      assert.ok(m.roundComplete);
      assert.equal(m.winner,null);
    }
    m.press();
    if(i===5) {
      assert.equal(m.playoff,1);
      assert.ok(m.games.every(g=>g.i===0 && g.total>=6 && g.total<20));
    }
  }
  assert.equal(m.playoff,2);
  assert.ok(m.games.every(g=>g.i===1));
});
test('lower total wins after both finish, in regulation or sudden death',()=>{
  for(const holes of [6,7,13]) for(const winner of [0,1]) {
    const m=new GolfMatch(ada);
    const [a,b]=m.games;
    for(const g of [a,b]) g.scores=Array(holes-1).fill(2);
    a.scores.push(winner===0?1:3);
    a.state='cup';
    assert.equal(m.winner,null);
    b.scores.push(2);
    b.state='cup';
    assert.equal(m.winner,winner);
    m.press();
    assert.ok(m.finished);
  }
});
test('invited blackjack opponent draws and stands on a separate turn',()=>{
  const g=new Blackjack(ada);
  Object.assign(g,{player:[8,7],dealer:[4,7],deck:[3],done:false});
  g.play('stand');
  assert.equal(g.turn,1);
  g.bot();
  assert.equal(g.dealer.length,3);
  g.bot();
  assert.equal(g.result,-10);
});
import { TableMatch } from './matches.js';
test('domino scores pips, counts each hand once and finishes at or above 50',()=>{
  const m=new TableMatch('domino');
  const hand={done:true,result:1,sums:[0,41]};
  m.record(hand);m.record(hand);
  m.record({done:true,result:-1,sums:[26,10]});
  m.record({done:true,result:0,sums:[10,10]});
  assert.deepEqual(m.points,[41,16]);assert.equal(m.winner,null);
  m.record({done:true,result:1,sums:[2,11]});
  assert.deepEqual(m.points,[50,16]);assert.equal(m.winner,0);
  m.record({done:true,result:-1,sums:[60,0]});
  assert.deepEqual(m.points,[50,16]);
});
test('tavla awards mars to the correct side and ends on three or more',()=>{
  const m=new TableMatch('tavla');
  for(const result of [1,-2,1]) m.record({done:true,result});
  assert.deepEqual(m.points,[2,2]);assert.equal(m.winner,null);
  m.record({done:true,result:-2});assert.equal(m.winner,1);
  assert.deepEqual(m.points,[2,4]);
  const rematch=new TableMatch('tavla');
  for(const result of [2,1]) rematch.record({done:true,result});
  assert.equal(rematch.winner,0);
});
