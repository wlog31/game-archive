import {writeFile,mkdir} from 'node:fs/promises';
import * as e from '../public/games/items/cant-stop/engine.js';
import {computerAction} from '../public/games/items/cant-stop/ai.js';

const games=Number(process.argv[2]||5000);
if(!Number.isInteger(games)||games<100||games>100000)throw new Error('Choose 100–100000 games');
const reports=[];
for(const levels of [['easy','normal'],['normal','hard'],['easy','hard']]){
 let seed=20261221;const rng=()=>((seed=seed*16807%2147483647)/2147483647);
 const wins=[0,0],points=[0,0],supplies=[0,0];let draws=0;
 for(let n=0;n<games;n++){
  let g=e.createGame({first:n%2,players:levels.map(level=>({name:level,type:level}))}),steps=0;
  while(g.winner===null&&steps++<500){
   const a=computerAction(g,g.players[g.turn].type,rng);
   g=a.type==='route'?e.selectRoute(g,a.index):a.type==='roll'?e.roll(g,e.rollDice(rng)):a.type==='choose'?e.choose(g,a.index):a.type==='stop'?e.stop(g):a.type==='rescue'?e.rescue(g,a.index,1+Math.floor(rng()*6)):e.pass(g);
  }
  if(g.winner===null)throw new Error('Blocked game');
  if(g.winner==='draw')draws++;else wins[g.winner]++;
  g.players.forEach((p,i)=>{points[i]+=p.score;supplies[i]+=p.supplies;});
 }
 const result={levels,games,wins,draws,averagePoints:points.map(n=>n/games),unusedSupplies:supplies.map(n=>n/games)};
 reports.push(result);console.log(JSON.stringify(result));
 if(wins[1]<=wins[0])throw new Error('Difficulty order regressed: '+levels.join(' / '));
}
await mkdir('test-results',{recursive:true});await writeFile('test-results/orbit-difficulty-fixed.json',JSON.stringify({seed:20261221,reports},null,2));
