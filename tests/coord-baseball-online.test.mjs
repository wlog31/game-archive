import test from 'node:test';
import assert from 'node:assert/strict';
import {gameOptions,startGame,moveGame,gameView,broadcastView,whoseTurn,pack,unpack} from '../server/online-games.js';

const id='coord-baseball',names=['가','나'];
const begin=(input={},secrets=[[1,2],[3,4]])=>{
 const options=gameOptions(id,{first:0,...input});let state=startGame(id,options,names);
 for(const seat of [0,1])state=moveGame(id,state,options,seat,{type:'secret',point:secrets[seat]});
 return {options,state};
};
const guess=(state,options,seat,point)=>moveGame(id,state,options,seat,{type:'guess',point});

test('options fall back to safe defaults and resolve recommended rows',()=>{
 assert.deepEqual(gameOptions(id,{dim:4,range:'x',rows:99}),{first:0,dim:2,range:'0-9',rows:'auto'});
 const {state}=begin({dim:3,range:'-5-5'},[[1,-2,3],[0,4,-5]]);
 assert.equal(gameView(id,state,0,gameOptions(id,{dim:3,range:'-5-5'})).rows,9);
});

test('secrets are set simultaneously and never shown to the opponent or broadcast',()=>{
 const options=gameOptions(id,{first:1});let state=startGame(id,options,names);
 assert.equal(whoseTurn(id,state),null);
 for(const bad of [[3,3],[1,10],[1.5,2],[1,2,3],'1,2'])assert.throws(()=>moveGame(id,state,options,0,{type:'secret',point:bad}),/좌표/);
 state=moveGame(id,state,options,0,{type:'secret',point:[7,2]});
 assert.throws(()=>moveGame(id,state,options,0,{type:'secret',point:[1,2]}),/이미/);
 assert.equal(gameView(id,state,1,options).secret,null);
 assert.deepEqual(gameView(id,state,1,options).placed,[true,false]);
 assert.ok(!JSON.stringify(broadcastView(id,state,options)).includes('7,2'));
 state=moveGame(id,state,options,1,{type:'random-secret'});
 assert.equal(state.data.phase,'guess');assert.equal(whoseTurn(id,state),1);
 const mine=state.data.secrets[1];
 assert.deepEqual(gameView(id,state,1,options).secret,mine);
 assert.deepEqual(gameView(id,state,0,options).secret,[7,2]);
 assert.equal(gameView(id,state,0,options).answers,null);
 const cast=broadcastView(id,state,options);assert.equal(cast.secret,undefined);assert.equal(cast.answers,null);
 assert.deepEqual(unpack(pack(state)),state);
});

test('turns alternate and verdicts are judged against the opponent secret',()=>{
 let {options,state}=begin();
 assert.throws(()=>guess(state,options,1,[3,4]),/차례/);
 state=guess(state,options,0,[4,3]);
 assert.deepEqual(state.data.histories[0][0].fb,{s:0,b:2});
 assert.throws(()=>guess(state,options,1,[3,3]),/좌표/);
 state=guess(state,options,1,[1,9]);
 assert.deepEqual(state.data.histories[1][0].fb,{s:1,b:0});
 assert.throws(()=>guess(state,options,0,[4,3]),/이미/);
 assert.deepEqual(state.scores,[1,1]);
});

test('the second player always gets the same number of guesses',()=>{
 // First player solves on guess 1, second also solves on guess 1: draw.
 let {options,state}=begin();
 state=guess(state,options,0,[3,4]);assert.equal(state.winner,null);assert.equal(whoseTurn(id,state),1);
 assert.equal(gameView(id,state,1,options).answers,null);
 state=guess(state,options,1,[1,2]);assert.equal(state.winner,-1);
 assert.deepEqual(gameView(id,state,1,options).answers,[[1,2],[3,4]]);
 // First player solves, second misses its last chance: first wins.
 ({options,state}=begin());
 state=guess(state,options,0,[3,4]);state=guess(state,options,1,[5,6]);assert.equal(state.winner,0);
 // Second player solves first in the same round: second wins.
 ({options,state}=begin({first:1}));
 state=guess(state,options,1,[0,9]);state=guess(state,options,0,[3,4]);assert.equal(state.winner,0);
 ({options,state}=begin({first:1}));
 state=guess(state,options,1,[1,2]);state=guess(state,options,0,[5,6]);assert.equal(state.winner,1);
 assert.throws(()=>guess(state,options,0,[3,4]),/끝난/);
});

test('both players running out of guesses is a draw',()=>{
 let {options,state}=begin({rows:6},[[0,1],[0,1]]);
 const misses=[[2,3],[4,5],[6,7],[8,9],[3,2],[5,4]];
 for(const p of misses){state=guess(state,options,0,p);state=guess(state,options,1,p);}
 assert.equal(state.winner,-1);assert.match(state.reason,/맞히지/);
 assert.deepEqual(broadcastView(id,state,options).answers,[[0,1],[0,1]]);
});
