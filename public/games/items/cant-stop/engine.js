// 궤도 항해: five dice, three-term expressions, rising targets and eight turns each.
export const RULES_VERSION=2, ROUNDS=8;
export const ROUTES=[{name:'달빛 항로',target:3,multiplier:1},{name:'혜성 항로',target:5,multiplier:2},{name:'성운 항로',target:7,multiplier:3},{name:'심우주 항로',target:9,multiplier:5}];
export function createGame({players=[{name:'나',type:'human'},{name:'컴퓨터',type:'normal'}],first=0}={}){
  if(![2,3,4].includes(players.length)||!Number.isInteger(first)||first<0||first>=players.length)throw new Error('참가자와 선공을 확인하세요.');
  return {rulesVersion:RULES_VERSION,players:players.map(p=>({...p,score:0,turns:0,supplies:2})),first,turn:first,round:1,phase:'route',route:null,target:null,fuel:0,dice:null,options:[],winner:null,log:[]};
}
export const isComputer=(g,p=g.turn)=>g.players[p].type!=='human';
export const rollDice=(rng=Math.random)=>Array.from({length:5},()=>1+Math.floor(rng()*6));
export function optionsFor(g,dice){
  if(!Array.isArray(dice)||dice.length!==5||!dice.every(n=>Number.isInteger(n)&&n>=1&&n<=6))return [];
  const options=[],seen=new Set();
  for(let a=0;a<5;a++)for(let b=a+1;b<5;b++)for(let c=0;c<5;c++){
    if(c===a||c===b||dice[a]+dice[b]-dice[c]!==g.target)continue;
    const key=dice[a]+','+dice[b]+','+dice[c];if(seen.has(key))continue;seen.add(key);
    options.push({indices:[a,b,c],values:[dice[a],dice[b],dice[c]],target:g.target});
  }
  return options;
}
export function selectRoute(g,index){if(g.phase!=='route'||!Number.isInteger(index)||!ROUTES[index])return g;return {...g,route:index,target:ROUTES[index].target,phase:'roll'};}
export function roll(g,dice=rollDice()){
  if(g.phase!=='roll'||g.winner!==null||!Array.isArray(dice)||dice.length!==5||!dice.every(n=>Number.isInteger(n)&&n>=1&&n<=6))return g;
  const options=optionsFor(g,dice);return {...g,dice:[...dice],options,phase:options.length?'choose':'bust'};
}
export function choose(g,index){
  if(g.phase!=='choose'||!Number.isInteger(index)||!g.options[index])return g;
  const next={...g,fuel:g.fuel+1,target:g.target+1,phase:'roll',options:[]};
  return next.target>11?stop(next):next;
}
function endTurn(current,banked){
  const g=structuredClone(current),p=g.players[g.turn],points=banked?g.fuel*ROUTES[g.route].multiplier:0;
  p.score+=points;p.turns++;g.log.push({player:g.turn,kind:banked?'bank':'bust',points,fuel:g.fuel,route:g.route});g.log=g.log.slice(-32);
  g.fuel=0;g.route=null;g.target=null;g.dice=null;g.options=[];
  if(g.players.every(p=>p.turns===ROUNDS)){const top=Math.max(...g.players.map(p=>p.score)),w=g.players.flatMap((p,i)=>p.score===top?[i]:[]);g.winner=w.length===1?w[0]:'draw';g.phase='over';return g;}
  let next=g.turn;do{next=(next+1)%g.players.length;}while(g.players[next].turns>=ROUNDS);
  g.turn=next;g.round=g.players[next].turns+1;g.phase='route';return g;
}
export function stop(g){return g.phase==='roll'&&g.fuel>0?endTurn(g,true):g;}
export function pass(g){return g.phase==='bust'?endTurn(g,false):g;}
export function rescue(g,index,value){
  if(g.phase!=='bust'||g.players[g.turn].supplies<=0||!Number.isInteger(index)||index<0||index>4||!Number.isInteger(value)||value<1||value>6)return g;
  const next=structuredClone(g);next.players[next.turn].supplies--;next.dice[index]=value;next.options=optionsFor(next,next.dice);next.phase=next.options.length?'choose':'bust';return next;
}
const odds=new Map();
export function hitChance(target){
  if(odds.has(target))return odds.get(target);
  let hit=0;
  for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)for(let c=1;c<=6;c++)for(let d=1;d<=6;d++)for(let e=1;e<=6;e++)if(optionsFor({target},[a,b,c,d,e]).length)hit++;
  const chance=hit/7776;odds.set(target,chance);return chance;
}
export const bustChance=g=>1-hitChance(g.target);
export function publicView(g){
  if(g.rulesVersion!==RULES_VERSION)return {legacy:true,rulesVersion:1,phase:'over',winner:g.winner,scores:[],turn:null,reason:'이전 규칙의 경기입니다. 새 방에서 궤도 항해를 시작해 주세요.'};
  return {rulesVersion:RULES_VERSION,phase:g.phase,turn:g.winner===null?g.turn:null,first:g.first,round:g.round,route:g.route,target:g.target,fuel:g.fuel,dice:g.dice?.slice()??null,options:structuredClone(g.options),players:g.players.map(p=>({name:p.name,score:p.score,turns:p.turns,supplies:p.supplies})),scores:g.players.map(p=>p.score),winner:g.winner};
}
