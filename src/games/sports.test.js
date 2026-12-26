import test from 'node:test';
import assert from 'node:assert/strict';
import { MiniGolf } from './golf.js';
import { Tennis } from './tennis.js';

function putt(g,power,angle=g.angle) {
  g.aim(angle-g.angle);
  g.press();g.update(power*1.45);g.release();
  g.update(10);
}
test('all six holes can be completed and scored in sequence',()=>{
  const g=new MiniGolf();
  for(let i=0;i<6;i++) {
    assert.equal(g.i,i);
    if(i===1) {
      putt(g,.57);
      putt(g,.46);
    } else if(i===5) {
      putt(g,.135,Math.atan2(-.32,.42));
      putt(g,.65);
    } else putt(g,.65,Math.atan2(-g.x,5.44));
    assert.equal(g.state,'cup');
    g.press();
  }
  assert.equal(g.finished,true);
  assert.deepEqual(g.scores,[1,2,1,1,1,2]);
  assert.equal(g.total,8);
  g.reset();assert.equal(g.total,0);
});
test('water penalty restores the lie and rails contain a fast shot',()=>{
  const g=new MiniGolf();
  g.scores=[1,1,1,1,1];g.start();
  putt(g,.8);
  assert.equal(g.strokes,2);
  assert.equal(g.z,2.72);
  g.reset();putt(g,1,Math.PI/2);
  assert.ok(Math.abs(g.x)<1.1);
  assert.equal(g.state,'aim');
});
test('tennis serve, bot return, timed swing and second bounce',()=>{
  const t=new Tennis(()=>.5);
  t.press();
  t.update(2.5,{right:0});
  assert.equal(t.rally,2);
  t.players[0].z=0;
  while(t.ball.x>-9 && t.phase==='play') t.update(.01);
  t.press(); t.update(.32);
  assert.equal(t.rally,3);
  t.update(5);
  assert.equal(t.score[1],1);
  assert.equal(t.server,0);
  t.press();t.update(1);
  t.hitter=1;t.ball.x=-3;t.ball.y=.04;t.ball.vy=-2;t.bounces=1;t.serving=false;
  t.update(.02);
  assert.equal(t.score[1],2);
});
test('wrong service box and double fault',()=>{
  const t=new Tennis(()=>.5);
  for(let i=0;i<2;i++) {
    t.update(1,{aim:1});t.press();t.update(1.8);
    if(!i) assert.equal(t.second,true);
  }
  assert.deepEqual(t.score,[0,1]);


  t.reset(); assert.deepEqual(t.score,[0,0]);
});
test('tennis uses advantage, changes server after each game and ends at six games',()=>{
  const t=new Tennis();
  const game=i=>{for(let n=0;n<4;n++) t.point(i,''); t.update(1.5);};
  for(const label of ['15 – 0','30 – 0','40 – 0']) {
    t.point(0,'');assert.equal(t.pointLabel,label);
    t.update(1.5);assert.equal(t.server,0);
  }
  for(let n=0;n<3;n++) t.point(1,'');
  assert.match(t.pointLabel,/40 – 40/);
  t.point(1,'');assert.equal(t.pointLabel,'40 – AV');
  t.point(0,'');t.point(0,'');assert.equal(t.pointLabel,'AV – 40');
  t.point(0,'');t.update(1.5);
  assert.deepEqual(t.games,[1,0]);assert.equal(t.server,1);
  game(1);assert.equal(t.server,0);
  for(let n=0;n<4;n++) {game(1);game(0);}
  assert.deepEqual(t.games,[5,5]);assert.equal(t.winner,null);
  game(1); assert.deepEqual(t.games,[5,6]);assert.equal(t.winner,1);
  assert.equal(t.phase,'over');
  t.reset();assert.deepEqual(t.games,[0,0]);assert.equal(t.server,0);
});

function returnShot(type,across=0,depth=0) {
  const t=new Tennis(()=>.5);
  t.phase='play';t.serving=false;t.hitter=1;t.bounces=1;t.reaction=0;
  t.landing={x:-9,z:1.7};
  t.ball={x:-11.35,y:1,z:1.7,vx:-8,vy:0,vz:0};
  t.target=0;
  t.aim(across,depth);
  t.press(type);
  t.update(1/180);
  assert.equal(t.hitter,0);
  assert.equal(t.stroke,type);
  return t;
}
test('forehand is fast, sliced backhand stays low, lob clears a net player',()=>{
  const f=returnShot('forehand'),b=returnShot('backhand'),l=returnShot('lob');
  assert.ok(f.ball.vx>b.ball.vx && b.ball.vx>l.ball.vx);
  assert.ok(l.ball.vy>b.ball.vy && l.ball.vy>f.ball.vy);
  for(const t of [f,b]) {
    t.players[1].x=13;
    t.players[1].z=-5;
    for(let k=0;k<360 && !t.bounces;k++) t.update(1/180);
    assert.equal(t.bounces,1);
  }
  assert.ok(b.ball.vy<f.ball.vy);
  l.players[1].x=2.5;
  l.update(1.55);
  assert.ok(l.ball.y>2.22);
  assert.equal(l.hitter,0);
});
test('aim sets both landing coordinates and a short ball draws the opponent in',()=>{
  const t=returnShot('backhand',-3,-5);
  assert.deepEqual(t.landing,{x:4.4,z:-3});
  t.update(1);
  assert.ok(t.players[1].x<10 && t.players[1].z<0);
  const right=returnShot('forehand',3,2);
  assert.deepEqual(right.landing,{x:11.4,z:3});
  right.aim(3);
  assert.equal(right.validAim,false);
  assert.equal(right.landing.z,3);
});

test('tennis judges the lines and net at contact',()=>{
  for(const side of [1,-1]) for(const z of [0,4.10,4.115,4.116]) {
    const t=new Tennis(()=>.5);
    t.score[0]=side<0?1:0;t.prepare();
    t.target=-side*z;
    const valid=t.validAim;
    t.press();t.update(1.71);
    assert.equal(t.second,!valid);
    assert.equal(t.bounces,valid?1:0);
  }
  for(const vy of [-2,2]) {
    const t=new Tennis(()=>.5);
    t.hit(0,true,()=>{});
    t.ball={x:-.01,y:.948-vy*.003,z:0,vx:10,vy,vz:0};
    t.update(1/180);
    assert.equal(t.second,vy>0);
  }
});

function seeded(seed) {
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
test('tennis return rates depend on placement and skill',()=>{
  for(const [skill,corner,cross] of [[.45,.35,.25],[.88,.75,.65]]) {
    for(const [serve,z,expected] of [[true,4.08,corner],[false,3.5,cross],[false,0,.97]]) {
      const random=seeded(1123),n=500;
      let returns=0;
      for(let i=0;i<n;i++) {
        const t=new Tennis(random);
        t.opponent={skill};
        if(serve) {
          t.score[0]=i%2;t.prepare();
          t.target=-t.side*z;t.press();
        } else {
          t.ball={x:-11.35,y:1,z:1.7};
          t.target=z;t.depth=4;t.hit(0,false,()=>{});
        }
        t.update(serve?2.55:2);
        if(t.hitter===1) returns++;
      }
      assert.ok(Math.abs(returns/n-expected)<.08,`skill ${skill}, z ${z}: ${returns}/${n}`);
    }
  }
});

test('skilled tennis opponents aim away from the player',()=>{
  for(const skill of [.45,.88]) {
    const t=new Tennis(seeded(42));
    t.opponent={skill};
    let away=0;
    for(let i=0;i<500;i++) {
      t.players[0].z=i%2?3:-3;
      t.ball={x:10,y:1,z:0};
      t.hit(1,false,()=>{});
      if(t.landing.z*t.players[0].z<0) away++;
    }
    assert.ok(skill===.45?Math.abs(away-250)<35:away>425);
  }
});
