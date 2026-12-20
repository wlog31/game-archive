import {store} from './store.js';
import {randomUUID} from 'node:crypto';
import {profileAvatars} from './economy.js';
import {rateKey} from './security.js';
import {createTraitorGame,moveTraitorGame,expireTraitorGame,traitorView} from './traitor-game.js';

const fail=(status,message)=>{throw Object.assign(new Error(message),{status});};
export const traitorRoster=room=>JSON.parse(room.state||'{}').players||[];
export const initialTraitorRoom=user=>JSON.stringify({players:[{id:user.id,name:user.nickname,ready:false}],game:null});
export async function joinedMultiplayerRooms(id) {
  // Reuse deployed status indexes so a Git deployment needs no database rule rollout.
  const groups=await Promise.all(['waiting','playing','finished'].map(status=>store.list('rooms',{status})));
  return groups.flat().filter(r=>['traitor','splendor'].includes(r.game)&&Date.parse(r.expires_at)>Date.now()&&traitorRoster(r).some(p=>p.id===id));
}
export async function traitorRoomView(room,user=null) {
  const state=JSON.parse(room.state),seat=user?state.players.findIndex(p=>p.id===user.id):null;
  if(user&&seat<0)fail(403,'이 방의 참가자만 볼 수 있습니다.');
  return {code:room.code,game:room.game,names:state.players.map(p=>p.name),ready:state.players.map(p=>p.ready),avatars:state.players.map((_,i)=>i%4),appearances:await profileAvatars(state.players.map(p=>p.id)),options:{},status:room.status,version:room.version,seat,spectator:!user,deadline:room.deadline_at,expires:room.expires_at,gameState:state.game?traitorView(state.game,seat):null};
}
async function save(previous,state,patch={}) {
  const next={...previous,...patch,state:JSON.stringify(state),names:JSON.stringify(state.players.map(p=>p.name)),guest_id:state.players[1]?.id??null,version:previous.version+1,updated_at:new Date().toISOString(),deadline_at:state.game?.deadline?new Date(state.game.deadline).toISOString():null};
  let match=null;
  if(next.status==='finished'&&state.game?.winner&&previous.match_id) {
    match={id:previous.match_id,game:'traitor',mode:'duel',player1:previous.host_id,player2:null,status:'finished',outcome:'draw',score:0,created_at:state.startedAt||previous.created_at,finished_at:next.updated_at,settings:JSON.stringify({online:true,rewardWinners:state.players.filter((p,i)=>state.game.roles[i]===state.game.winner).map(p=>p.id)})};
  }
  if(!await store.commitRoom(previous,next,match))fail(409,'방 상태가 바뀌었습니다. 다시 시도해 주세요.');
  return next;
}
export async function expireTraitorRoom(room) {
  if(room.status!=='playing')return room;
  const state=JSON.parse(room.state);
  if(!expireTraitorGame(state.game))return room;
  return save(room,state,{status:state.game.phase==='ended'?'finished':'playing'});
}
async function approved(players) {
  const accounts=await Promise.all(players.map(p=>store.get('users',{id:p.id})));
  if(accounts.some(u=>u?.status!=='approved'||u.role==='broadcast'))fail(403,'참가자 계정의 승인이 취소되었습니다.');
}
export async function handleTraitorRoom(room,{method,input,url,user,req}) {
  let state=JSON.parse(room.state),seat=state.players.findIndex(p=>p.id===user.id);
  if(method==='POST'&&input.type==='join') {
    if(seat>=0)return {room:await traitorRoomView(await expireTraitorRoom(room),user)};
    if(!await store.limit(rateKey(req,'room-join'),60))fail(429,'입장 시도가 많습니다. 잠시 후 다시 시도해 주세요.');
    if(room.status!=='waiting'||state.players.length>=6)fail(409,'대기 중인 6명 미만의 방에 입장할 수 있습니다.');
    await approved(state.players);
    state.players.push({id:user.id,name:user.nickname,ready:false});state.players.forEach(p=>p.ready=false);
    return {room:await traitorRoomView(await save(room,state),user)};
  }
  if(seat<0)fail(403,'방 코드로 먼저 입장해 주세요.');
  room=await expireTraitorRoom(room);state=JSON.parse(room.state);
  if(method==='GET') {
    if(url.searchParams.has('version')&&Number(url.searchParams.get('version'))===room.version)return {unchanged:true,version:room.version};
    return {room:await traitorRoomView(room,user)};
  }
  if(method!=='POST')fail(405,'지원하지 않는 요청입니다.');
  if(!Number.isInteger(input.version)||input.version!==room.version)fail(409,'방 상태가 바뀌었습니다. 최신 상태를 확인해 주세요.');
  if(room.status==='closed')fail(409,'닫힌 방입니다.');
  // Leaving must remain possible even when another participant was suspended.
  if(input.type==='leave') {
    if(room.status==='playing') {
      state.game.phase='ended';state.game.winner=null;state.game.reason=`${state.players[seat].name}님의 퇴장으로 경기가 취소되었습니다.`;state.game.deadline=null;
      await save(room,state,{status:'finished'});
    } else if(seat===0)await save(room,state,{status:'closed'});
    else {state.players.splice(seat,1);state.players.forEach(p=>p.ready=false);state.game=null;await save(room,state,{status:'waiting'});}
    return {left:true};
  }
  await approved(state.players);
  if(input.type==='rematch') {
    if(seat!==0)fail(403,'방장이 새 대결을 준비합니다.');
    if(room.status!=='finished')fail(409,'경기가 아직 끝나지 않았습니다.');
    state.game=null;state.players.forEach(p=>p.ready=false);
    room=await save(room,state,{status:'waiting',match_id:null});
  } else if(room.status==='waiting'&&input.type==='ready') {
    if(typeof input.ready!=='boolean')fail(400,'준비 상태를 확인하세요.');
    state.players[seat].ready=input.ready;
    if(state.players.length>=5&&state.players.every(p=>p.ready)) {
      state.game=createTraitorGame(state.players.length);
      state.startedAt=new Date().toISOString();
      room=await save(room,state,{status:'playing',match_id:`online~${room.code}~${randomUUID()}`});
    } else room=await save(room,state);
  } else if(room.status==='playing'&&input.type==='move') {
    moveTraitorGame(state.game,seat,input.action);
    room=await save(room,state,{status:state.game.phase==='ended'?'finished':'playing'});
  } else fail(400,'현재 단계에서 할 수 없는 동작입니다.');
  return {room:await traitorRoomView(room,user)};
}
