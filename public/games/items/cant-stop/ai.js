import {ROUTES,hitChance,optionsFor,ROUNDS} from './engine.js';

// Expected banked points with optimal stopping, using fair dice and no future rescues.
// This small, memoized look-ahead evaluates every later target rather than just one roll.
const values=new Map();
export function expectedTurnValue(routeIndex,fuel=0){
  const key=routeIndex+':'+fuel;if(values.has(key))return values.get(key);
  const route=ROUTES[routeIndex],target=route.target+fuel,bank=fuel*route.multiplier;
  const value=target>11?bank:Math.max(bank,hitChance(target)*expectedTurnValue(routeIndex,fuel+1));
  values.set(key,value);return value;
}
export function bestRescue(g){
  const seen=new Set();let best={index:0,chance:0};
  for(let index=0;index<g.dice.length;index++){
    if(seen.has(g.dice[index]))continue;seen.add(g.dice[index]);let successes=0;
    for(let value=1;value<=6;value++){const dice=g.dice.slice();dice[index]=value;if(optionsFor(g,dice).length)successes++;}
    if(successes/6>best.chance)best={index,chance:successes/6};
  }
  return best;
}
export function computerAction(g,level='normal',rng=Math.random){
  if(g.phase==='route'){
    const index=level==='easy'?Math.floor(rng()*4):level==='hard'?ROUTES.reduce((best,_,i)=>expectedTurnValue(i)>expectedTurnValue(best)?i:best,0):2;
    return {type:'route',index};
  }
  if(g.phase==='choose')return {type:'choose',index:0};
  if(g.phase==='bust'){
    if(g.players[g.turn].supplies<=0)return {type:'pass'};
    if(level!=='hard')return g.fuel>0?{type:'rescue',index:g.dice.indexOf(Math.min(...g.dice))}:{type:'pass'};
    const rescue=bestRescue(g),remaining=ROUNDS-g.players[g.turn].turns;
    // Keep supplies for valuable later turns, but spend them on a useful recovery
    // even when the first roll failed with zero fuel. No benefit means no rescue.
    const reserveValue=1.5*(remaining-1)/(ROUNDS-1);
    return rescue.chance*expectedTurnValue(g.route,g.fuel+1)>reserveValue?{type:'rescue',index:rescue.index}:{type:'pass'};
  }
  if(g.phase==='roll'){
    const chance=hitChance(g.target),gain=ROUTES[g.route].multiplier;
    const shouldStop=g.fuel>0&&(level==='easy'?g.fuel>=2:level==='hard'?g.fuel*gain>=chance*expectedTurnValue(g.route,g.fuel+1):g.fuel>=3||chance<0.55);
    return {type:shouldStop?'stop':'roll'};
  }
  return null;
}
