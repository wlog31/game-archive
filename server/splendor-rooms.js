import {store} from './store.js';
import {randomInt,randomUUID} from 'node:crypto';
import {profileAvatars} from './economy.js';
import {rateKey} from './security.js';
import {retireLegacyRoom} from './rules-editions.js';
import {createGame,moveGame,resignGame,gameView} from '../public/games/items/splendor/engine.js';
const fail=(status,message)=>{throw Object.assign(new Error(message),{status});};
const TURN_MS=10*60*1000;
export function splendorOptions(input={}){if(!input||typeof input!=='object'||Array.isArray(input)||input.players!==undefined&&![2,3,4].includes(input.players))fail(400,'참가 인원은 2~4명으로 선택하세요.');return {players:input.players??2};}
export const initialSplendorRoom=user=>JSON.stringify({players:[{id:user.id,name:user.nickname,ready:false}],game:null});
export async function splendorRoomView(room,user=null){
  const state=JSON.parse(room.state),seat=user?state.players.findIndex(p=>p.id===user.id):null;
  if(user&&seat<0)fail(403,'방 코드로 먼저 입장해 주세요.');
  return {code:room.code,game:'splendor',names:state.players.map(p=>p.name),ready:state.players.map(p=>p.ready),appearances:await profileAvatars(state.players.map(p=>p.id)),options:JSON.parse(room.options),status:room.status,version:room.version,seat,spectator:!user,deadline:room.deadline_at,expires:room.expires_at,gameState:state.game?gameView(state.game,seat):null};
}
async function save(previous,state,patch={}){
  const now=new Date().toISOString(),next={...previous,...patch,state:JSON.stringify(state),names:JSON.stringify(state.players.map(p=>p.name)),guest_id:state.players[1]?.id??null,version:previous.version+1,updated_at:now};
  if(next.status!=='playing')next.deadline_at=null;
  let match=null;
  if(next.status==='finished'&&state.game?.phase==='ended'&&next.match_id){
    const g=state.game,view=gameView(g);
    const results=state.players.map((p,i)=>({id:p.id,name:p.name,score:view.scores[i],rank:g.ranks[i],outcome:g.winners.includes(i)?'win':'loss'}));
    match={id:next.match_id,game:'splendor',mode:'duel',player1:state.players[0].id,player2:null,status:'finished',outcome:results[0].outcome,score:results[0].score,created_at:state.startedAt,finished_at:now,settings:JSON.stringify({online:true,room:next.code,multiplayer:true,rulesVersion:2,results})};
  }
  if(!await store.commitRoom(previous,next,match))fail(409,'방 상태가 바뀌었습니다. 다시 시도해 주세요.');return next;
}
async function approved(players){const users=await Promise.all(players.map(p=>store.get('users',{id:p.id})));if(users.some(u=>u?.status!=='approved'||u.role==='broadcast'))fail(403,'참가자 계정의 승인이 취소되었습니다.');}
export async function expireSplendorRoom(room){
  room=await retireLegacyRoom(room);
  if(room.status!=='playing'||Date.parse(room.deadline_at)>Date.now())return room;
  const state=JSON.parse(room.state);state.game=resignGame(state.game,state.game.turn,'시간 초과 기권');
  return save(room,state,{status:state.game.phase==='ended'?'finished':'playing',deadline_at:new Date(Date.now()+TURN_MS).toISOString()});
}
export async function handleSplendorRoom(room,{method,input,url,user,req}){
  let state=JSON.parse(room.state),seat=state.players.findIndex(p=>p.id===user.id);
  if(method==='POST'&&input.type==='join'){
    if(seat>=0)return {room:await splendorRoomView(await expireSplendorRoom(room),user)};
    if(!await store.limit(rateKey(req,'room-join'),60))fail(429,'입장 시도가 많습니다. 잠시 후 다시 시도해 주세요.');
    if(room.status!=='waiting'||state.players.length>=JSON.parse(room.options).players)fail(409,'설정한 인원이 찼거나 시작된 방입니다.');
    await approved(state.players);state.players.push({id:user.id,name:user.nickname,ready:false});state.players.forEach(p=>p.ready=false);
    return {room:await splendorRoomView(await save(room,state),user)};
  }
  if(seat<0)fail(403,'방 코드로 먼저 입장해 주세요.');
  room=await expireSplendorRoom(room);state=JSON.parse(room.state);
  if(method==='GET'){
    if(url.searchParams.has('version')&&Number(url.searchParams.get('version'))===room.version)return {unchanged:true,version:room.version};
    return {room:await splendorRoomView(room,user)};
  }
  if(method!=='POST')fail(405,'지원하지 않는 요청입니다.');
  if(!Number.isInteger(input.version)||input.version!==room.version)fail(409,'방 상태가 바뀌었습니다. 최신 상태를 확인해 주세요.');
  if(room.status==='closed')fail(409,'닫힌 방입니다.');
  if(input.type==='leave'){
    if(room.status==='playing'){
      if(state.game.players[seat].active){state.game=resignGame(state.game,seat);await save(room,state,{status:state.game.phase==='ended'?'finished':'playing',...(state.game.turn!==JSON.parse(room.state).game.turn?{deadline_at:new Date(Date.now()+TURN_MS).toISOString()}:{})});}
    }else if(seat===0)await save(room,state,{status:'closed'});
    else {state.players.splice(seat,1);state.players.forEach(p=>p.ready=false);state.game=null;await save(room,state,{status:'waiting',match_id:null});}
    return {left:true};
  }
  await approved(state.players.filter((_,i)=>!state.game||state.game.players[i].active));
  if(input.type==='rematch'){
    if(seat!==0)fail(403,'방장이 새 대결을 준비합니다.');if(room.status!=='finished')fail(409,'경기가 아직 끝나지 않았습니다.');
    state.game=null;state.players.forEach(p=>p.ready=false);room=await save(room,state,{status:'waiting',match_id:null});
  }else if(room.status==='waiting'){
    if(input.type==='settings'){
      if(seat!==0)fail(403,'방장만 설정을 바꿀 수 있습니다.');const options=splendorOptions(input.options);
      if(options.players<state.players.length)fail(400,'현재 참가자보다 적은 인원으로 바꿀 수 없습니다.');state.players.forEach(p=>p.ready=false);room=await save(room,state,{options:JSON.stringify(options)});
    }else if(input.type==='ready'){
      if(typeof input.ready!=='boolean')fail(400,'준비 상태를 확인하세요.');state.players[seat].ready=input.ready;
      if(state.players.length===JSON.parse(room.options).players&&state.players.every(p=>p.ready)){
        state.game=createGame(state.players.length,{first:randomInt(state.players.length),rng:()=>randomInt(2**32)/2**32});state.startedAt=new Date().toISOString();
        room=await save(room,state,{status:'playing',match_id:`online~${room.code}~${randomUUID()}`,deadline_at:new Date(Date.now()+TURN_MS).toISOString()});
      }else room=await save(room,state);
    }else fail(400,'준비실에서 사용할 수 없는 동작입니다.');
  }else if(room.status==='playing'&&input.type==='move'){
    state.game=moveGame(state.game,seat,input.action);const nextTurn=state.game.turn!==JSON.parse(room.state).game.turn;
    room=await save(room,state,{status:state.game.phase==='ended'?'finished':'playing',...(nextTurn?{deadline_at:new Date(Date.now()+TURN_MS).toISOString()}:{})});
  }else fail(400,'현재 단계에서 할 수 없는 동작입니다.');
  return {room:await splendorRoomView(room,user)};
}
