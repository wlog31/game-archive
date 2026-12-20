import test from 'node:test';
import assert from 'node:assert/strict';
import * as e from './engine.js';
import {computerAction,bestRescue,expectedTurnValue} from './ai.js';
test('expressions use exactly three distinct dice positions and reject invalid choices',()=>{
 let g=e.selectRoute(e.createGame(),2);assert.equal(g.target,7);assert.equal(e.roll(g,[1,2,3,5]).phase,'roll');
 g=e.roll(g,[1,2,3,5,6]);assert.equal(g.phase,'choose');
 assert.ok(g.options.some(o=>o.values.join(',')==='3,6,2'));
 for(const o of g.options){assert.equal(new Set(o.indices).size,3);assert.equal(o.values[0]+o.values[1]-o.values[2],7);}
 assert.equal(e.choose(g,-1),g);const next=e.choose(g,0);assert.equal(next.fuel,1);assert.equal(next.target,8);
 const bank=e.stop(next);assert.equal(bank.players[0].score,3);assert.equal(bank.turn,1);assert.equal(bank.players[0].turns,1);
});
test('bust and rescue consume only current fuel and a finite shared supply budget',()=>{
 let g=e.selectRoute(e.createGame(),3);g.fuel=2;g.players[0].score=10;g=e.roll(g,[1,1,1,1,1]);assert.equal(g.phase,'bust');
 assert.equal(e.rescue(g,9,6),g);g=e.rescue(g,0,6);assert.equal(g.players[0].supplies,1);assert.equal(g.phase,'bust');
 g=e.rescue(g,1,4);assert.equal(g.phase,'choose');assert.equal(g.players[0].supplies,0);
 g=e.choose(g,0);g=e.roll(g,[1,1,1,1,1]);assert.equal(e.rescue(g,0,6),g);g=e.pass(g);
 assert.equal(g.players[0].score,10);assert.equal(g.fuel,0);
});
test('exact odds cover all 7776 ordered rolls, including impossible targets',()=>{
 assert.equal(e.hitChance(12),0);assert.ok(e.hitChance(3)>e.hitChance(9));assert.ok(e.hitChance(9)>0);
});
test('all computer difficulties finish fair eight-turn games with valid actions',()=>{
 let seed=19;const rng=()=>((seed=seed*16807%2147483647)/2147483647);
 for(const level of ['easy','normal','hard']){
  let g=e.createGame({first:1,players:[{name:'A',type:level},{name:'B',type:level}]}),steps=0;
  while(g.winner===null&&steps++<500){
   const a=computerAction(g,level,rng),next=a.type==='route'?e.selectRoute(g,a.index):a.type==='roll'?e.roll(g,e.rollDice(rng)):a.type==='choose'?e.choose(g,a.index):a.type==='rescue'?e.rescue(g,a.index,1+Math.floor(rng()*6)):a.type==='stop'?e.stop(g):e.pass(g);
   assert.notEqual(next,g);g=next;
  }
  assert.equal(g.phase,'over');assert.deepEqual(g.players.map(p=>p.turns),[8,8]);assert.equal(e.publicView(g).log,undefined);
 }
});

test('hard difficulty compares routes and chooses a useful rescue even at zero fuel',()=>{
 const start=e.createGame(),route=computerAction(start,'hard').index;
 assert.ok(expectedTurnValue(route)>expectedTurnValue(3));assert.notEqual(route,3);
 let g=e.selectRoute(start,route);g=e.roll(g,[1,1,2,2,2]);assert.equal(g.phase,'bust');
 const rescue=bestRescue(g),a=computerAction(g,'hard');assert.equal(a.type,'rescue');assert.equal(a.index,rescue.index);assert.ok(rescue.chance>0);
 g.players[0].supplies=0;assert.equal(computerAction(g,'hard').type,'pass');
});
