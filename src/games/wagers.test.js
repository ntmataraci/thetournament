import test from 'node:test';
import assert from 'node:assert/strict';
import { createWallet } from '../core/wallet.js';
import { createMatchPool } from './wagers.js';

function storage() {
  const data=new Map();
  return {getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
}

test('Fixed cash stake, single payout, draw and loss leave chips untouched',()=>{
  const store=storage(), wallet=createWallet(store);
  wallet.buy(100);
  for(const [result,expected] of [[15,950],[0,950],[-20,900]]) {
    const before=wallet.cash;
    const bet=wallet.wager();
    assert.equal(createWallet(store).cash,before-50);
    bet.finish(result);
    bet.finish(1);
    assert.equal(createWallet(store).cash,expected);
    assert.equal(wallet.chips,100);
  }
});

test('Resume on last stake, separate rivals and charge for rematch',()=>{
  const wallet=createWallet(storage()), pool=createMatchPool(wallet);
  wallet.buy(950);
  const enter=(id,name='Tenis')=>pool.enter(name,{id},()=>({}));
  const first=enter('a');
  assert.equal(wallet.cash,0);
  assert.equal(enter('b'),null);
  assert.equal(enter('a','Mini golf'),null);
  assert.equal(enter('a'),first);
  first.finish(1);
  assert.equal(wallet.cash,100);
  const second=enter('a');
  assert.notEqual(second,first);
  first.finish(1);
  assert.equal(enter('a'),second);
  assert.equal(wallet.cash,50);
});
