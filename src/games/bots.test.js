import test from 'node:test';
import assert from 'node:assert/strict';
import { Blackjack, Poker, best } from './cards.js';
import { Tavla } from './tavla.js';

function seeded(t) {
  let seed=76543;
  const random=Math.random;
  t.after(()=>{Math.random=random;});
  Math.random=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
}

test('seven cards keep the higher triple, flush kickers and low ace',()=>{
  assert.equal(best([0,13,26,1,14,27,12]).score,best([1,14,27,0,13]).score);
  assert.equal(best([0,2,4,6,8,10,12]).score,best([4,6,8,10,12]).score);
  assert.equal(best([12,0,1,2,3,19,20]).category,8);
});

test('poker uses only visible cards and never folds a fixed stake',t=>{
  seeded(t);
  const g=new Poker();
  g.play('raise');
  const hidden=()=>assert.fail('hidden cards');
  Object.defineProperty(g.hands,0,{get:hidden});
  Object.defineProperty(g,'deck',{get:hidden});
  g.board=[8,9,10,11,18];
  g.hands[1]=[12,0];
  assert.equal(g.bot(),'raise');
  g.hands[1]=[13,27];
  assert.equal(g.bot(),'fold');
  g.opponent={};
  g.raises=3;
  assert.equal(g.bot(),'call');
});

test('blind raises lose chips over both seats',t=>{
  seeded(t);
  let net=0;
  for(let i=0;i<400;i++) {
    const g=new Poker(i%2);
    while(!g.done) {
      const action=g.turn?g.bot():g.raises<3?'raise':'call';
      assert.ok(g.actions.includes(action));
      g.play(action);
    }
    net+=g.result;
  }
  assert.ok(net<0);
});

test('tavla enters, hits and bears off one die per call',()=>{
  const g=new Tavla();
  g.turn=1;g.points.fill(0);g.points[0]=2;g.points[1]=1;
  g.bar=[0,1];g.off=[12,14];g.dice=[1,2];
  g.bot();
  assert.deepEqual(g.bar,[1,0]);
  assert.deepEqual(g.dice,[1]);
  g.bot();
  assert.equal(g.points[2],-1);
  assert.equal(g.turn,0);
  g.turn=1;g.points[2]=0;g.points[23]=-1;g.dice=[1,6];
  g.bot();
  assert.equal(g.result,-1);
  assert.deepEqual(g.dice,[1]);
});

test('strong tavla bot wins more often on alternating sides',t=>{
  seeded(t);
  let wins=0;
  for(let i=0;i<40;i++) {
    const g=new Tavla();
    for(let j=0;j<2000 && !g.done;j++) {
      g.opponent={skill:g.turn===i%2?.88:.45};
      g.bot();
    }
    assert.ok(g.done);
    if(g.turn===i%2) wins++;
  }
  assert.ok(wins>=26);
});

test('blackjack chases the exposed hand, stops ahead and weighs ties',()=>{
  const g=new Blackjack({skill:1,risk:.5});
  function play(player,dealer) {
    Object.assign(g,{player,dealer,turn:1,deck:[0],done:false});
    g.bot();
    return g.dealer.length;
  }
  assert.equal(play([8,9],[10,7]),3);
  assert.equal(play([2,3],[4,5]),2);
  assert.equal(play([8,9],[10,11]),2);
  assert.equal(play([4,5],[6,3]),3);
});
