import {WORDS} from './words.js';
export {WORDS};
export const RULES_VERSION=2,TEAMS=['red','blue'],LABELS={red:'해 팀',blue:'달 팀'},ROUNDS=5;
const shuffle=(values,random)=>{const a=[...values];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const expect=(ok,text)=>{if(!ok)throw new Error(text);};
function deal(random){return {cards:shuffle([...new Set(WORDS)],random).slice(0,12),targets:TEAMS.map(()=>shuffle(Array.from({length:12},(_,i)=>i),random).slice(0,3)),clues:[null,null],guesses:[null,null],phase:'clue',turn:'red'};}
export function createGame({random=Math.random}={}){return {rulesVersion:RULES_VERSION,round:1,scores:[0,0],history:[],winner:null,...deal(random)};}
export function giveClue(g,phrase){
  expect(g.phase==='clue','지금은 설명자의 차례가 아닙니다.');expect(typeof phrase==='string','힌트를 입력하세요.');
  const text=phrase.normalize('NFKC').trim().replace(/\s+/g,' ');
  expect(text.length>0&&text.length<=40&&text.split(' ').length<=4&&/^[\p{L}\p{M} ]+$/u.test(text),'숫자·기호 없이 최대 4어절, 40자로 표현하세요.');
  expect(!g.cards.some(word=>text.toLocaleLowerCase('ko-KR').includes(word.toLocaleLowerCase('ko-KR'))),'단어판의 단어를 힌트에 직접 쓸 수 없습니다.');
  const next=structuredClone(g),seat=TEAMS.indexOf(g.turn);next.clues[seat]=text;
  if(seat===0)next.turn='blue';else{next.phase='guess';next.turn='red';}return next;
}
export function submitGuess(g,indices){
  expect(g.phase==='guess','지금은 추리할 차례가 아닙니다.');
  expect(Array.isArray(indices)&&indices.length===3&&new Set(indices).size===3&&indices.every(i=>Number.isInteger(i)&&i>=0&&i<12),'서로 다른 단어 3개를 선택하세요.');
  const next=structuredClone(g),seat=TEAMS.indexOf(g.turn);next.guesses[seat]=[...indices];
  if(seat===0){next.turn='blue';return next;}
  const hits=next.guesses.map((a,i)=>a.filter(n=>next.targets[i].includes(n)).length),points=hits.map(n=>n+(n===3?2:0));
  next.scores=next.scores.map((n,i)=>n+points[i]);next.history.push({round:g.round,cards:[...g.cards],targets:structuredClone(g.targets),guesses:structuredClone(next.guesses),clues:[...g.clues],hits,points});
  next.turn=null;next.phase=g.round===ROUNDS?'over':'result';
  if(next.phase==='over')next.winner=next.scores[0]===next.scores[1]?'draw':next.scores[0]>next.scores[1]?'red':'blue';return next;
}
export function nextRound(g,{random=Math.random}={}){expect(g.phase==='result','양 팀의 결과를 먼저 확인하세요.');return {...structuredClone(g),round:g.round+1,...deal(random)};}
