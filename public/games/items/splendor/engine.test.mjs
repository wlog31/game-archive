import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,moveGame,resignGame,gameView,EQUIPMENT,PROJECTS} from './engine.js';
const collect={type:'collect',resources:[1,1,0]};
test('research production starts on next own turn; spending and equipment replacement are bounded',()=>{
 let g=createGame(2);g.market[0]='lab-0-0';g=moveGame(g,0,{type:'install',card:'lab-0-0'});
 assert.deepEqual(g.players[0].resources,[2,0,0]);g=moveGame(g,1,collect);assert.deepEqual(g.players[0].resources,[3,0,0]);
 assert.equal(g.players[0].turns,1);assert.throws(()=>moveGame(g,1,collect));
 g.players[0].resources=[6,6,6];g.players[0].equipment=EQUIPMENT.slice(0,4).map(c=>c.id);g.market[0]='converter-0-0';
 assert.throws(()=>moveGame(g,0,{type:'install',card:'converter-0-0'}));g=moveGame(g,0,{type:'install',card:'converter-0-0',slot:1});
 assert.equal(g.players[0].equipment.length,4);assert.equal(g.players[0].equipment[1],'converter-0-0');
});
test('conversion uses one action, research synergy adds two points, hidden decks never leave server',()=>{
 let g=createGame(2);g.players[0].equipment=['converter-0-0'];g.players[0].resources=[2,1,1];
 g=moveGame(g,0,{type:'convert',slot:0});assert.deepEqual(g.players[0].resources,[0,4,1]);
 g=moveGame(g,1,collect);g.players[0].equipment=['lab-0-0','lab-1-0'];g.players[0].resources=[6,6,6];g.projects[0]='research-0';
 g=moveGame(g,0,{type:'research',project:'research-0'});assert.equal(g.players[0].points,PROJECTS[0].points+2);
 const view=gameView(g);assert.equal(view.deck,undefined);assert.equal(view.projectDeck,undefined);view.players[0].resources[0]=999;assert.notEqual(g.players[0].resources[0],999);
 assert.throws(()=>moveGame(g,g.turn,{type:'collect',resources:[-1,3,0]}));
});
test('every seat receives exactly eight turns regardless of first seat, and ties share first place',()=>{
 for(const count of [2,3,4])for(let first=0;first<count;first++){
  let g=createGame(count,{first});for(let n=0;n<count*8;n++)g=moveGame(g,g.turn,collect);
  assert.equal(g.phase,'ended');assert.deepEqual(g.players.map(p=>p.turns),Array(count).fill(8));assert.equal(g.winners.length,count);
  assert.throws(()=>moveGame(g,g.turn,collect));
 }
});
test('forfeits skip inactive seats and cannot beat an active survivor',()=>{
 let g=createGame(4,{first:2});g.players[2].points=999;g=resignGame(g,2);assert.equal(g.turn,3);g=resignGame(g,0);g=resignGame(g,3);assert.deepEqual(g.winners,[1]);assert.equal(g.ranks[1],1);
});
