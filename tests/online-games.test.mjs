import test from 'node:test';
import assert from 'node:assert/strict';
import {gameOptions,startGame,moveGame,gameView,pack,unpack,onlineGames} from '../server/online-games.js';
import * as ut from '../public/games/items/ultimate-ttt/engine.js';
import * as db from '../public/games/items/dots-boxes/engine.js';
import * as hs from '../public/games/items/hidden-square/engine.js';
const names=['가','나'];
const setup=id=>{const options=gameOptions(id);return {options,state:startGame(id,options,names)};};
test('all nine online games have round-trippable state and private projections',()=>{
 for(const id of onlineGames){const {options,state}=setup(id);assert.deepEqual(unpack(pack(state)),state);for(const seat of [0,1]){const view=gameView(id,state,seat,options);assert.equal(view.winner,null);assert.ok(!('data' in view));}}
});
test('black-white enforces turns and does not disclose opponent tile values',()=>{
 const {options}=setup('black-white');let state=startGame('black-white',options,names);
 assert.throws(()=>moveGame('black-white',state,options,1,{type:'play',tile:8}),/차례/);
 state=moveGame('black-white',state,options,0,{type:'play',tile:8});
 const other=gameView('black-white',state,1,options);
 assert.equal(other.lead.color,'black');assert.equal(other.lead.tile,undefined);assert.equal(other.hands,undefined);assert.deepEqual(other.hand,[0,1,2,3,4,5,6,7,8]);
 state=moveGame('black-white',state,options,1,{type:'play',tile:1});
 assert.equal(gameView('black-white',state,1,options).last.tiles,undefined);
 assert.throws(()=>moveGame('black-white',state,options,1,{type:'next'}));
 state=moveGame('black-white',state,options,0,{type:'next'});
 assert.throws(()=>moveGame('black-white',state,options,0,{type:'play',tile:8}));
});
test('public board games validate actions and finish with server engine results',()=>{
 for(const id of ['ultimate-ttt','dots-boxes','hidden-square']){
  let {options,state}=setup(id),moves=0;
  while(state.winner===null&&moves++<150){
   const g=state.data,seat=['X','A'].includes(g.turn)?0:1;
   const action=id==='ultimate-ttt'?(()=>{const [board,cell]=ut.legalMoves(g)[0];return {type:'play',board,cell};})():id==='dots-boxes'?{type:'play',edge:db.legalMoves(g)[0]}:{type:'play',point:hs.legalMoves(g)[0]};
   assert.throws(()=>moveGame(id,state,options,1-seat,action),/차례/);
   state=moveGame(id,state,options,seat,action);
  }
  assert.notEqual(state.winner,null,id);assert.throws(()=>moveGame(id,state,options,0,{type:'play'}));
 }
});
test('cant-stop dice and options are server-owned',()=>{
 const {options,state}=setup('cant-stop');const routed=moveGame('cant-stop',state,options,0,{type:'route',index:2});const next=moveGame('cant-stop',routed,options,0,{type:'roll',dice:[100,100,100,100,100]});
 assert.equal(next.data.dice.length,5);assert.ok(next.data.dice.every(d=>d>=1&&d<=6));assert.throws(()=>moveGame('cant-stop',next,options,1,{type:'stop'}));
 assert.equal(gameView('cant-stop',next,0,options).log,undefined);
});
test('graph territory rejects another unit and malformed/zero-denominator coefficients',()=>{
 const {options,state}=setup('graph-territory');
 assert.throws(()=>moveGame('graph-territory',state,options,0,{type:'draw',family:'sin',params:{}}));
 assert.throws(()=>moveGame('graph-territory',state,options,0,{type:'draw',family:'linear',params:{a:'1/0',b:'0'}}));
 const next=moveGame('graph-territory',state,options,0,{type:'draw',family:'linear',params:{a:'1',b:'0'}});assert.equal(next.data.turn,1);assert.equal(next.data.moves,1);
});
test('battleship never sends unsunk enemy ships and persists shots across devices',()=>{
 let {options,state}=setup('battleship');
 state=moveGame('battleship',state,options,0,{type:'random-fleet'});state=moveGame('battleship',state,options,1,{type:'random-fleet'});
 state=unpack(pack(state));assert.equal(state.data.phase,'attack');
 const view=gameView('battleship',state,0,options);assert.equal(view.own.ships.length,5);assert.equal(view.enemy.ships,undefined);
 assert.throws(()=>moveGame('battleship',state,options,0,{type:'fire',x:99,y:99}));
 const [x,y]=state.data.sides[1].ships[0].cells[0];state=moveGame('battleship',state,options,0,{type:'fire',x,y});
 assert.equal(state.data.turn,1);assert.equal(gameView('battleship',unpack(pack(state)),0,options).enemy.shots.find(([key])=>key===`${x},${y}`)[1],'hit');
 assert.equal(gameView('battleship',state,1,options).last,null);
});
test('code breaker players hide codes together and alternate guesses with equal chances',()=>{
 let {options,state}=setup('code-breaker');const codes=[[0,1,2,3],[3,2,1,0]];
 state=moveGame('code-breaker',state,options,1,{type:'secret',code:codes[1]});
 assert.equal(state.data.phase,'secret');
 assert.equal(gameView('code-breaker',state,0,options).secret,null);
 assert.deepEqual(gameView('code-breaker',state,1,options).secret,codes[1]);
 assert.throws(()=>moveGame('code-breaker',state,options,1,{type:'secret',code:codes[0]}),/이미/);
 assert.throws(()=>moveGame('code-breaker',state,options,0,{type:'guess',code:codes[1]}));
 state=moveGame('code-breaker',state,options,0,{type:'secret',code:codes[0]});
 assert.throws(()=>moveGame('code-breaker',state,options,1,{type:'guess',code:codes[0]}),/차례/);
 state=moveGame('code-breaker',state,options,0,{type:'guess',code:codes[1]});
 assert.equal(state.winner,null);assert.equal(state.data.last,null);
 assert.throws(()=>moveGame('code-breaker',state,options,0,{type:'guess',code:codes[1]}),/차례/);
 state=moveGame('code-breaker',state,options,1,{type:'guess',code:codes[0]});
 assert.equal(state.winner,-1);assert.deepEqual(state.scores,[0,0]);
 assert.deepEqual(state.data.last.secrets,codes);
});
test('code breaker alternates first player across rounds and totals round wins',()=>{
 const options=gameOptions('code-breaker',{rounds:2,first:1});let state=startGame('code-breaker',options,names);
 for(let round=0;round<2;round++){
  for(const seat of [0,1])state=moveGame('code-breaker',state,options,seat,{type:'secret',code:[0,1,2,3]});
  const first=state.data.first;assert.equal(first,1-round);
  for(const seat of [first,1-first])state=moveGame('code-breaker',state,options,seat,{type:'guess',code:seat===0?[0,1,2,3]:[5,5,5,5]});
  assert.deepEqual(state.scores,[round+1,0]);
  if(round===0){assert.equal(state.winner,null);assert.throws(()=>moveGame('code-breaker',state,options,0,{type:'next'}),/선공/);state=moveGame('code-breaker',state,options,first,{type:'next'});assert.deepEqual(state.data.secrets,[null,null]);assert.deepEqual(state.data.histories,[[],[]]);}
 }
 assert.equal(state.winner,0);
});
test('code breaker exhausted guesses draw and invalid codes are rejected',()=>{
 const options=gameOptions('code-breaker',{dup:false});let state=startGame('code-breaker',options,names);
 for(const code of [[0,0,1,2],[0,1,2],[0,1,2,6]])assert.throws(()=>moveGame('code-breaker',state,options,0,{type:'secret',code}));
 for(const seat of [0,1])state=moveGame('code-breaker',state,options,seat,{type:'secret',code:[0,1,2,3]});
 for(let i=0;i<options.rows;i++)for(const seat of [0,1])state=moveGame('code-breaker',state,options,seat,{type:'guess',code:[3,2,1,0]});
 assert.equal(state.winner,-1);assert.deepEqual(state.data.last.turns,[options.rows,options.rows]);
});
test('blackbox simultaneous solving hides the secret, peer observations and peer costs',()=>{
 let {options,state}=setup('function-blackbox');
 state=moveGame('function-blackbox',state,options,1,{type:'query',x:2});
 const host=gameView('function-blackbox',state,0,options);assert.deepEqual(host.own.points,[]);assert.equal(host.answer,null);assert.equal(host.scores,null);
 state=moveGame('function-blackbox',state,options,0,{type:'guess',coeffs:state.data.secret});
 assert.equal(gameView('function-blackbox',state,0,options).answer,null);
 assert.throws(()=>moveGame('function-blackbox',state,options,0,{type:'query',x:1}));
 state=moveGame('function-blackbox',state,options,1,{type:'giveup'});assert.equal(state.winner,0);
 assert.deepEqual(gameView('function-blackbox',state,1,options).answer,state.data.secret);
});

test('ultimate tic tac toe ends online play at the first small board win',()=>{
 let {options,state}=setup('ultimate-ttt');
 for(const [i,[board,cell]] of [[4,0],[0,4],[4,1],[1,4],[4,2]].entries()){
  state=moveGame('ultimate-ttt',state,options,i%2,{type:'play',board,cell});
 }
 assert.equal(state.winner,0);
 assert.deepEqual(state.scores,[1,0]);
 assert.equal(gameView('ultimate-ttt',state,1,options).winner,0);
 assert.throws(()=>moveGame('ultimate-ttt',state,options,1,{type:'play',board:2,cell:4}));
});
