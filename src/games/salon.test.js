import test from 'node:test';
import assert from 'node:assert/strict';
import { Blackjack, Poker, total, best } from './cards.js';
import { Domino } from './domino.js';
import { Tavla, BAR, OFF, legal } from './tavla.js';

test('blackjack aces, natural payout, double and dealer stand',()=>{
  assert.equal(total([12,25,8]),12);
  const g=new Blackjack();
  Object.assign(g,{player:[12,11],dealer:[8,7],bet:10});
  g.finish();
  assert.equal(g.result,15);
  Object.assign(g,{done:false,player:[3,4],deck:[8],dealer:[12,4]});
  g.play('double');
  assert.equal(g.result,20);
  assert.equal(g.dealer.length,2);
});

test('poker category order, wheel and kicker comparisons',()=>{
  const hands=[[0,2,4,6,21],[0,13,4,6,8],[0,13,4,17,8],[0,13,26,6,8],
    [12,0,1,2,16],[0,2,4,6,8],[0,13,26,6,19],[0,13,26,39,8],[8,9,10,11,12]];
  hands.forEach((h,i)=>assert.equal(best(h).category,i));
  assert.ok(best([0,1,2,3,17]).score>best(hands[4]).score);
  assert.ok(best([0,13,26,39,9]).score>best(hands[7]).score);
  assert.equal(best([...hands[8],0,13]).score,best(hands[8]).score);
});

test('poker blind, raise, fold, showdown and pot settlement',()=>{
  const g=new Poker();
  g.play('raise'); g.play('fold');
  assert.equal(g.result,2);
  const h=new Poker();
  while(!h.done) h.play(h.due?'call':'check');
  assert.equal(h.board.length,5);
  assert.equal(h.pot,4);
  assert.equal(new Set([...h.deck,...h.hands.flat(),...h.board]).size,52);
});

test('domino: eli en büyük çift açar',()=>{
  for(let j=0;j<400;j++) {
    const g=new Domino();
    const doubles=g.hands.map(h=>Math.max(-1,...h.filter(t=>t[0]===t[1]).map(t=>t[0])));
    const top=Math.max(...doubles);
    assert.ok(top>=0);
    assert.equal(doubles[g.turn],top);
    assert.equal(g.moves.length,1);
    assert.deepEqual(g.hands[g.turn][g.moves[0].index],[top,top]);
    const other=g.hands[g.turn].findIndex(t=>t[0]!==top || t[1]!==top);
    g.play(other,0);
    assert.equal(g.line.length,0);
    if(g.turn) g.bot(); else g.play(g.moves[0].index,0);
    assert.deepEqual(g.line,[[top,top]]);
  }
});

test('draw domino conserves tiles, matches ends and settles blocked games',()=>{
  for(let j=0;j<50;j++){
    const g=new Domino();
    for(let i=0;i<100&&!g.done;i++){
      const m=g.moves[0];
      g.play(m?.index,m?.end);
      assert.equal(g.hands.flat().length+g.stock.length+g.line.length,28);
      for(let k=1;k<g.line.length;k++) assert.equal(g.line[k-1][1],g.line[k][0]);
    }
    assert.ok(g.done);
  }
  const blocked=new Domino();
  Object.assign(blocked,{hands:[[[1,2]],[[3,4]]],line:[[6,6]],stock:[]});
  blocked.play();blocked.play();
  assert.equal(blocked.result,1);
});

test('tavla forced re-entry, hit, high die and bearing off',()=>{
  const g=new Tavla();
  g.turn=0; g.points.fill(0);g.points[23]=-2;g.points[22]=-1;
  g.dice=[1,2];g.bar=[1,0];
  assert.deepEqual(legal(g),[{from:BAR,to:22,die:2}]);
  g.play(legal(g)[0]);
  assert.deepEqual(g.bar,[0,1]);
  g.points.fill(0);g.points[0]=1;g.off=[14,0];g.dice=[4,6];
  assert.deepEqual(legal(g),[{from:0,to:OFF,die:6}]);
  g.play(legal(g)[0]);
  assert.equal(g.result,2);
});

test('tavla uses both dice when possible and conserves checkers through full games',()=>{
  const forced=new Tavla();
  forced.turn=0; forced.points.fill(0);forced.points[6]=1;forced.points[5]=-2;forced.dice=[1,2];
  assert.deepEqual(legal(forced),[{from:6,to:4,die:2}]);
  for(let j=0;j<5;j++){
    const g=new Tavla();
    for(let i=0;i<2000&&!g.done;i++){
      if(g.turn) g.bot();
      else if(!g.dice.length) g.roll();
      else g.play(legal(g)[0]);
      for(const c of [0,1]) assert.equal(g.points.reduce((n,p)=>n+Math.max(0,c?-p:p),0)+g.off[c]+g.bar[c],15);
    }
    assert.ok(g.done);
  }
});

test('chosen blackjack stake scales natural and double payouts',()=>{
  const g=new Blackjack(null,36);
  assert.equal(g.bet,36);
  Object.assign(g,{player:[12,11],dealer:[8,7]});
  g.finish();
  assert.equal(g.result,54);
  Object.assign(g,{done:false,player:[3,4],deck:[8]});
  g.play('double');
  assert.equal(g.result,72);
});

test('selected poker blind scales both seats, raises, folds and later streets',()=>{
  for(const button of [0,1]) {
    const g=new Poker(button,5);
    assert.equal(g.pot,15);
    assert.equal(g.paid[button],5);
    assert.equal(g.due,5);
    g.play('raise');
    assert.equal(g.pot,30);
    g.play('fold');
    assert.equal(g.result,button?-10:10);
    const h=new Poker(button,5);
    while(!h.done) {
      assert.equal(h.unit,h.street<2?10:20);
      h.play(h.raises<3?'raise':'call');
    }
    assert.equal(h.pot,380);
  }
});

test('tavla: oynanan pul sıra geçmeden geri alınır',()=>{
  const g=new Tavla();
  Object.assign(g,{turn:0,dice:[3,1],message:'Zar'});
  const before=JSON.stringify([g.points,g.bar,g.off,g.dice]);
  assert.equal(g.canUndo,false);
  g.play(legal(g).find(m=>m.die===3));
  assert.equal(g.canUndo,true);
  g.undo();
  assert.equal(JSON.stringify([g.points,g.bar,g.off,g.dice]),before);
  assert.equal(g.canUndo,false);
  while(!g.turn) g.play(legal(g)[0]);
  assert.equal(g.canUndo,false);
  // Rakibin oynadığı pullar bana geri alma hakkı vermez
  g.dice=[2,1];g.play(legal(g)[0]);assert.equal(g.canUndo,false);
  while(g.turn) g.play(legal(g)[0]);
  assert.equal(g.canUndo,false);
});
test('tavla: çift zarda her pul sırayla geri alınır, kırılan pul yerine döner',()=>{
  const g=new Tavla(), points=Array(24).fill(0);points[10]=2;points[8]=-1;points[23]=-14;
  Object.assign(g,{turn:0,points,bar:[0,0],off:[13,0],dice:[2,2,2,2]});
  g.play(legal(g)[0]);assert.equal(g.bar[1],1);
  g.play(legal(g)[0]);g.undo();g.undo();
  assert.deepEqual([g.points[10],g.points[8],g.bar[1],g.dice.length],[2,-1,0,4]);
});
