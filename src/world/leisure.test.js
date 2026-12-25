import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from 'three';
import { Builder } from '../core/builder.js';
import { Player, Physics } from '../core/player.js';
import { createWallet } from '../core/wallet.js';
import { findSeat, barAt } from './leisure.js';

test('rotated dining chair faces table, respects occupants and walls, restores standing position',()=>{
  const b=new Builder();
  b.define('chair',q=>q.seat(.47));
  b.define('table',q=>q.place('chair',0,0,-1));
  b.place('table',2,4,3,Math.PI/2);
  const p=new Player(new PerspectiveCamera(),new Physics());
  p.teleport({x:0,y:4,z:3,yaw:-Math.PI/2});
  const target=findSeat(p,b.seats,{list:[]});
  assert.equal(target.x,1);
  assert.equal(findSeat(p,b.seats,{list:[{root:{visible:true,position:new Vector3(1,4,3)}}]}),undefined);
  p.sit(target);
  p.keys.add('KeyW');p.update(1);
  assert.equal(p.pos.x,1);
  assert.ok(p.cam.getWorldDirection(new Vector3()).x>.95);
  assert.ok(p.cam.position.y<5.4);
  p.stand();
  assert.deepEqual(p.pos.toArray(),[0,4,3]);
  p.ph.add({x0:.4,x1:.6,y0:4,y1:6,z0:2,z1:4});
  assert.equal(findSeat(p,b.seats,{list:[]}),undefined);
});

test('swim, dive, surface and exit in the pool and sea',()=>{
  for(const [z,water] of [[16,-.12],[74,-1]]) {
    const p=new Player(new PerspectiveCamera(),new Physics());
    p.teleport({x:0,y:water,z,yaw:Math.PI});
    const move=(key,n)=>{p.keys.clear();p.keys.add(key);for(let i=0;i<n;i++)p.update(.04);};
    move('KeyW',z===16?45:110);
    assert.ok(p.swim && p.cam.position.y>water);
    move('KeyC',30);
    assert.ok(p.cam.position.y<water);
    move('KeyS',28);
    assert.ok(p.cam.position.y>water);
    move('KeyS',110);
    assert.ok(!p.swim);
  }
});

test('both bars use cash and reject unaffordable orders',()=>{
  assert.ok(barAt({x:9.5,y:.08,z:41}));
  assert.ok(barAt({x:-34.95,y:4,z:5}));
  assert.ok(!barAt({x:-34.95,y:0,z:5}));
  const wallet=createWallet({getItem(){return null;},setItem(){}});
  wallet.buy(990);
  assert.equal(wallet.spend(12),false);
  assert.equal(wallet.spend(6),true);
  assert.deepEqual([wallet.cash,wallet.chips],[4,990]);
});
