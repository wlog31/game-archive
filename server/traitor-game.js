import {randomInt} from 'node:crypto';

export const TEAM_SIZES = {5:[2,3,2,3,3],6:[2,3,4,3,4]};
export const DISCUSSION_MS = 90_000;
export const IDLE_MS = 10 * 60_000;
const fail = message => {throw Object.assign(new Error(message),{status:400});};
export function createTraitorGame(count, now=Date.now()) {
  if(!TEAM_SIZES[count])fail('5~6명이 필요합니다.');
  const seats=Array.from({length:count},(_,i)=>i);
  for(let i=count-1;i>0;i--){const j=randomInt(i+1);[seats[i],seats[j]]=[seats[j],seats[i]];}
  return {count,roles:Array.from({length:count},(_,i)=>seats.slice(0,2).includes(i)?'traitor':'agent'),leader:randomInt(count),mission:0,phase:'proposal',team:[],votes:Array(count).fill(null),actions:Array(count).fill(null),successes:0,failures:0,rejections:0,history:[],winner:null,reason:null,deadline:now+IDLE_MS};
}
function ballot(g,now){g.phase='vote';g.votes=Array(g.count).fill(null);g.deadline=now+IDLE_MS;}
export function expireTraitorGame(g,now=Date.now()) {
  if(g.phase==='ended'||now<g.deadline)return false;
  if(g.phase==='discussion')ballot(g,now);
  else {g.phase='ended';g.reason='응답 제한 시간 초과로 경기가 취소되었습니다.';g.deadline=null;}
  return true;
}
export function moveTraitorGame(g,seat,action,now=Date.now()) {
  if(!Number.isInteger(seat)||seat<0||seat>=g.count||!action||g.phase==='ended')fail('진행할 수 없는 동작입니다.');
  const team=()=>{
    if(!Array.isArray(action.team)||action.team.length!==TEAM_SIZES[g.count][g.mission]||new Set(action.team).size!==action.team.length||action.team.some(s=>!Number.isInteger(s)||s<0||s>=g.count))fail('이번 임무에 필요한 인원으로 팀을 구성하세요.');
    return [...action.team].sort((a,b)=>a-b);
  };
  if(action.type==='team' && ['proposal','discussion'].includes(g.phase)) {
    if(seat!==g.leader)fail('대장만 팀을 제안할 수 있습니다.');
    g.team=team();
    if(g.phase==='proposal'){g.phase='discussion';g.deadline=now+DISCUSSION_MS;}
  } else if(action.type==='vote' && g.phase==='vote') {
    if(typeof action.approve!=='boolean'||g.votes[seat]!==null)fail('찬반은 한 번만 제출할 수 있습니다.');
    g.votes[seat]=action.approve;
    if(g.votes.every(v=>v!==null)) {
      const approved=g.votes.filter(Boolean).length>g.count/2;
      g.history.push({mission:g.mission,leader:g.leader,team:[...g.team],votes:[...g.votes],approved,sabotages:null});
      if(approved){g.rejections=0;g.phase='mission';g.actions=Array(g.count).fill(null);}
      else {g.rejections++;g.leader=(g.leader+1)%g.count;g.team=[];g.phase='proposal';if(g.rejections===5){g.winner='traitor';g.phase='ended';g.reason='한 임무에서 5회 연속 부결';}}
      g.votes=Array(g.count).fill(null);g.deadline=g.phase==='ended'?null:now+IDLE_MS;
    }
  } else if(action.type==='mission' && g.phase==='mission') {
    if(!g.team.includes(seat)||g.actions[seat]!==null||typeof action.sabotage!=='boolean')fail('임무 참가자만 한 번 행동할 수 있습니다.');
    if(action.sabotage && g.roles[seat]!=='traitor')fail('요원은 수행만 선택할 수 있습니다.');
    g.actions[seat]=action.sabotage;
    if(g.team.every(s=>g.actions[s]!==null)) {
      const sabotages=g.team.filter(s=>g.actions[s]).length;
      g.history.at(-1).sabotages=sabotages;
      if(sabotages)g.failures++;else g.successes++;
      g.actions=Array(g.count).fill(null);
      if(g.successes===3||g.failures===3){g.winner=g.successes===3?'agent':'traitor';g.phase='ended';g.reason=g.successes===3?'임무 성공 3회':'임무 실패 3회';g.deadline=null;}
      else {g.phase='result';g.deadline=now+IDLE_MS;}
    }
  } else if(action.type==='next' && g.phase==='result') {
    if(seat!==g.leader)fail('대장이 다음 임무를 시작합니다.');
    g.mission++;g.leader=(g.leader+1)%g.count;g.team=[];g.phase='proposal';g.deadline=now+IDLE_MS;
  } else fail('현재 단계에서 할 수 없는 동작입니다.');
  return g;
}
// Explicit allowlist: neither raw actions nor pending votes ever leave the server.
export function traitorView(g,seat=null) {
  const own=Number.isInteger(seat)&&seat>=0&&seat<g.count;
  return {count:g.count,leader:g.leader,mission:g.mission,phase:g.phase,team:[...g.team],sizes:TEAM_SIZES[g.count],successes:g.successes,failures:g.failures,rejections:g.rejections,history:structuredClone(g.history),winner:g.winner,reason:g.reason,deadline:g.deadline,
    voteCount:g.votes.filter(v=>v!==null).length,actionCount:g.actions.filter(v=>v!==null).length,
    ...(own?{role:g.roles[seat],allies:g.roles[seat]==='traitor'?g.roles.flatMap((r,i)=>r==='traitor'?[i]:[]):[],voted:g.votes[seat]!==null,acted:g.actions[seat]!==null}:{}),
    ...(g.phase==='ended'&&g.winner?{roles:[...g.roles]}:{})};
}
