import {EQUIPMENT,PROJECTS} from './data.js';
export {EQUIPMENT,PROJECTS};
export const RULES_VERSION=2;
export const COLORS=['power','data','material'];
export const COLOR_NAMES=['전력','데이터','소재'];
export const ROUNDS=8, SLOTS=4, CAPACITY=6;
const equipment=new Map(EQUIPMENT.map(c=>[c.id,c]));
const projects=new Map(PROJECTS.map(c=>[c.id,c]));
const expect=(ok,message='지금은 할 수 없는 행동입니다.')=>{if(!ok)throw Object.assign(new Error(message),{status:400});};
const shuffle=(items,rng)=>{const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
export const score=p=>p.points;
export const affordable=(p,c)=>c.cost.every((n,i)=>p.resources[i]>=n);
function pay(p,c){expect(affordable(p,c),'자원이 부족합니다.');c.cost.forEach((n,i)=>p.resources[i]-=n);}
function supply(p,amount){amount.forEach((n,i)=>p.resources[i]=Math.min(CAPACITY,p.resources[i]+n));}
function produce(p){for(const id of p.equipment){const c=equipment.get(id);if(c.production)supply(p,c.production);}}
function log(g,seat,text){g.log.push({seat,text});g.log=g.log.slice(-32);}
export function createGame(count,{rng=Math.random,first=0}={}){
  expect([2,3,4].includes(count)&&Number.isInteger(first)&&first>=0&&first<count);
  const deck=shuffle(EQUIPMENT.map(c=>c.id),rng),projectDeck=shuffle(PROJECTS.map(c=>c.id),rng);
  return {rulesVersion:RULES_VERSION,players:Array.from({length:count},()=>({resources:[2,1,1],equipment:[],completed:[],points:0,turns:0,active:true})),deck,projectDeck,market:deck.splice(0,5),projects:projectDeck.splice(0,3),first,turn:first,round:1,phase:'action',winners:[],ranks:[],log:[],reason:null};
}
function finish(g,reason){
  g.ranks=g.players.map(p=>1+g.players.filter(q=>Number(q.active)>Number(p.active)||q.active===p.active&&q.points>p.points).length);
  g.winners=g.players.flatMap((p,i)=>p.active&&g.ranks[i]===1?[i]:[]);g.phase='ended';g.reason=reason;
}
function advance(g){
  if(g.players.filter(p=>p.active).every(p=>p.turns>=ROUNDS)){finish(g,'8라운드의 연구를 마쳤습니다.');return;}
  let next=g.turn;do{next=(next+1)%g.players.length;}while(!g.players[next].active||g.players[next].turns>=ROUNDS);
  g.turn=next;g.round=g.players[next].turns+1;produce(g.players[next]);
}
export function moveGame(current,seat,action){
  expect(current.rulesVersion===RULES_VERSION,'이전 규칙의 방입니다. 새 방을 만들어 주세요.');
  expect(current.phase==='action'&&current.turn===seat&&current.players[seat]?.active,'현재 차례에만 행동할 수 있습니다.');
  expect(action&&typeof action==='object');const g=structuredClone(current),p=g.players[seat];
  if(action.type==='collect'){
    const a=action.resources;expect(Array.isArray(a)&&a.length===3&&a.every(n=>Number.isInteger(n)&&n>=0&&n<=2)&&a.reduce((s,n)=>s+n,0)===2,'합계 2개의 자원을 고르세요.');
    supply(p,a);log(g,seat,'자원 수집 · '+a.map((n,i)=>n?COLOR_NAMES[i]+' '+n:'').filter(Boolean).join(' · '));
  }else if(action.type==='install'){
    const index=g.market.indexOf(action.card);expect(index>=0&&action.card,'공개된 설계도를 선택하세요.');const c=equipment.get(action.card),replace=action.slot;
    expect(replace===undefined?p.equipment.length<SLOTS:Number.isInteger(replace)&&replace>=0&&replace<p.equipment.length,'설치 공간은 4칸입니다. 교체할 장비를 고르세요.');
    pay(p,c);if(replace===undefined)p.equipment.push(c.id);else p.equipment[replace]=c.id;
    g.market[index]=g.deck.shift()??null;log(g,seat,c.name+' '+(replace===undefined?'설치':'교체')+' · 다음 차례부터 사용');
  }else if(action.type==='convert'){
    expect(Number.isInteger(action.slot),'변환 장비를 선택하세요.');const c=equipment.get(p.equipment[action.slot]);expect(c?.conversion,'변환 장비를 선택하세요.');pay(p,{cost:c.conversion.from});supply(p,c.conversion.to);log(g,seat,c.name+' 가동');
  }else if(action.type==='research'){
    const index=g.projects.indexOf(action.project);expect(index>=0&&action.project,'공개된 연구 과제를 선택하세요.');const c=projects.get(action.project);pay(p,c);
    const kinds=new Set(p.equipment.map(id=>equipment.get(id).kind)),bonus=c.synergy.every(kind=>kinds.has(kind))?2:0;
    p.points+=c.points+bonus;p.completed.push({id:c.id,points:c.points+bonus});g.projects[index]=g.projectDeck.shift()??null;log(g,seat,c.name+' 완료 · +'+(c.points+bonus)+'점'+(bonus?' (장비 조합 +2)':''));
  }else expect(false,'수집·설치·변환·연구 중 하나를 선택하세요.');
  p.turns++;advance(g);return g;
}
export function resignGame(current,seat,reason='기권'){
  expect(current.rulesVersion===RULES_VERSION&&current.phase!=='ended'&&current.players[seat]?.active);
  const g=structuredClone(current);g.players[seat].active=false;log(g,seat,reason);
  if(g.players.filter(p=>p.active).length===1)finish(g,reason+'으로 마지막 참가자가 승리했습니다.');
  else if(g.turn===seat)advance(g);return g;
}
export function gameView(g){
  if(g.rulesVersion!==RULES_VERSION)return {legacy:true,rulesVersion:1,phase:'ended',turn:null,first:g.first??0,round:g.round??1,winners:g.winners??[],ranks:g.ranks??[],scores:g.players.map(p=>p.points??0),players:g.players.map(p=>({active:p.active})),reason:'이전 규칙의 경기입니다. 전적은 보존되며 새 방에서 별빛 연구소를 시작할 수 있습니다.',log:[]};
  return {rulesVersion:RULES_VERSION,turn:g.turn,first:g.first,round:g.round,phase:g.phase,winners:[...g.winners],ranks:[...g.ranks],scores:g.players.map(score),reason:g.reason,market:g.market.map(id=>equipment.get(id)??null),projects:g.projects.map(id=>projects.get(id)??null),deckCount:g.deck.length,projectCount:g.projectDeck.length,players:g.players.map(p=>({...structuredClone(p),equipment:p.equipment.map(id=>equipment.get(id))})),log:structuredClone(g.log)};
}
