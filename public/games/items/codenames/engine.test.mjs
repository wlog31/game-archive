import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,giveClue,submitGuess,nextRound} from './engine.js';
const clues=g=>giveClue(giveClue(g,'어둠 속 길잡이'),'느릿느릿 어렴풋한 울림');
test('each round deals twelve unique words and independent three-target team sets',()=>{
 const g=createGame();assert.equal(g.cards.length,12);assert.equal(new Set(g.cards).size,12);
 for(const a of g.targets)assert.equal(new Set(a).size,3);
 assert.throws(()=>submitGuess(g,[0,1,2]));assert.throws(()=>giveClue(g,g.cards[0]));assert.throws(()=>giveClue(g,'하나 둘 셋 넷 다섯'));
});
test('both clues must be committed before guessing, and neither score nor answer is revealed early',()=>{
 let g=createGame();g=giveClue(g,'어둠 속 길잡이');assert.equal(g.turn,'blue');assert.equal(g.phase,'clue');
 g=giveClue(g,'느릿느릿 어렴풋한 울림');assert.equal(g.phase,'guess');assert.equal(g.turn,'red');
 assert.throws(()=>giveClue(g,'추가'));assert.throws(()=>submitGuess(g,[0,0,1]));
 g=submitGuess(g,g.targets[0]);assert.deepEqual(g.scores,[0,0]);assert.equal(g.history.length,0);assert.equal(g.turn,'blue');
 g=submitGuess(g,g.targets[1]);assert.deepEqual(g.scores,[5,5]);assert.equal(g.phase,'result');assert.equal(g.history.length,1);
});
test('five rounds accumulate exact and partial hits, then finish without another round',()=>{
 let g=createGame();
 for(let r=1;r<=5;r++){
  g=clues(g);g=submitGuess(g,g.targets[0]);const wrong=g.cards.map((_,i)=>i).filter(i=>!g.targets[1].includes(i)).slice(0,3);
  g=submitGuess(g,wrong);assert.deepEqual(g.scores,[r*5,0]);
  if(r<5){g=nextRound(g);assert.equal(g.round,r+1);assert.deepEqual(g.clues,[null,null]);assert.deepEqual(g.guesses,[null,null]);}
 }
 assert.equal(g.phase,'over');assert.equal(g.winner,'red');assert.throws(()=>nextRound(g));assert.throws(()=>submitGuess(g,[0,1,2]));
});
