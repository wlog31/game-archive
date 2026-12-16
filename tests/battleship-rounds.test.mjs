import test from 'node:test';
import assert from 'node:assert/strict';
import {gameOptions,startGame,moveGame,gameView,broadcastView,pack,unpack} from '../server/online-games.js';
import {TURN_LIMIT,matchWinner} from '../public/games/items/battleship/engine.js';

const id='battleship';
function setup(first=0) {
 const options=gameOptions(id,{first});
 let state=startGame(id,options,['가','나']);
 const ships=[5,4,3,3,2].map((_,y)=>({x:0,y,dir:'h'}));
 for(const seat of [0,1])state=moveGame(id,state,options,seat,{type:'fleet',ships});
 return {options,state};
}
const fire=(x,y)=>({type:'fire',x,y});

test('battleship gives either first player ten actions and compares hits, including draws',()=>{
 for(const first of [0,1])for(const scores of [[2,1],[1,2],[0,0]]) {
  let {options,state}=setup(first);
  const hits=[0,0],misses=[0,0];
  for(let n=0;n<TURN_LIMIT*2;n++) {
   const seat=state.data.turn;
   const action=hits[seat]<scores[seat]?fire(hits[seat]++,0):fire(misses[seat]++,9);
   state=unpack(pack(moveGame(id,state,options,seat,action)));
   assert.equal(state.winner,n===19?(scores[0]===scores[1]?-1:scores[0]>scores[1]?0:1):null);
  }
  assert.deepEqual(state.data.turns,[10,10]);
  assert.deepEqual(state.scores,scores);
  const view=gameView(id,state,0,options),broadcast=broadcastView(id,state,options);
  assert.deepEqual(view.turns,[10,10]);assert.equal(view.turnLimit,10);
  assert.deepEqual(broadcast.turns,[10,10]);assert.deepEqual(broadcast.scores,scores);
  assert.throws(()=>moveGame(id,state,options,0,fire(0,8)),/끝난/);
 }
});

test('laser scores each new ship cell once and sinking the fleet preserves the final reply',()=>{
 let {options,state}=setup();
 state=moveGame(id,state,options,0,{type:'laser',equation:'y*(y-1)*(y-2)*(y-3)*(y-4) = 0'});
 assert.deepEqual(state.scores,[17,0]);assert.equal(state.winner,null);
 state=moveGame(id,state,options,1,{type:'sonar',equations:['y >= 0']});
 assert.deepEqual(state.scores,[17,0]);assert.deepEqual(state.data.turns,[1,1]);
 assert.throws(()=>moveGame(id,state,options,0,{type:'laser',equation:'y = 0'}),/이미 포격/);
 assert.deepEqual(state.data.turns,[1,1]);
 for(let n=1;n<10;n++)for(const seat of [0,1]) {
  state=moveGame(id,state,options,seat,fire(n-1,9));
  assert.equal(state.winner,n===9&&seat===1?0:null);
 }
 assert.deepEqual(state.scores,[17,0]);
});

test('shared match result waits for both players and resolves equal scores as a draw',()=>{
 assert.equal(matchWinner([10,9],[17,0]),null);
 assert.equal(matchWinner([9,10],[0,17]),null);
 assert.equal(matchWinner([10,10],[4,4]),-1);
 assert.equal(matchWinner([10,10],[5,4]),0);
 assert.equal(matchWinner([10,10],[4,5]),1);
});
