import {randomUUID,randomInt} from 'node:crypto';
import {store} from './store.js';
import {handleSocial} from './social.js';
import {rateKey} from './security.js';
import {profileAvatars} from './economy.js';
import {retireLegacyRoom} from './rules-editions.js';
import {onlineGames,gameOptions,startGame,moveGame,gameView,broadcastView,whoseTurn,pack,unpack} from './online-games.js';
import {initialTraitorRoom,joinedMultiplayerRooms,handleTraitorRoom,traitorRoomView,expireTraitorRoom} from './traitor-rooms.js';
import {initialSplendorRoom,splendorOptions,handleSplendorRoom,splendorRoomView,expireSplendorRoom} from './splendor-rooms.js';
const fail=(status,message)=>{throw Object.assign(new Error(message),{status});};
const TURN_MS=10*60*1000;
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const codeOf=()=>Array.from({length:6},()=>alphabet[randomInt(alphabet.length)]).join('');
const playerSeat=(r,u)=>r.host_id===u.id?0:r.guest_id===u.id?1:-1;
async function participantsApproved(room){for(const id of [room.host_id,room.guest_id].filter(Boolean)){const account=await store.get('users',{id});if(account?.status!=='approved'||account.role==='broadcast')fail(403,'참가자 계정의 승인이 취소되었습니다.');}}
function matchRecord(room,state) {
  const finished=room.status==='finished';
  return {id:room.match_id,game:room.game,mode:'duel',player1:room.host_id,player2:room.guest_id,status:finished?'finished':'playing',outcome:finished?(state.winner===-1?'draw':state.winner===0?'win':'loss'):null,score:finished?state.scores[0]:null,created_at:room.status==='playing'?room.updated_at:unpack(room.state).startedAt,finished_at:finished?room.updated_at:null,settings:JSON.stringify({online:true,room:room.code,options:JSON.parse(room.options),scores:state.scores,...(room.game==='cant-stop'?{rulesVersion:2}:{})})};
}
async function commit(previous,next,state,match=null){
  next.version=previous.version+1;next.updated_at=new Date().toISOString();
  if(state)next.state=pack(state);
  if(match)match=matchRecord(next,state);
  if(!await store.commitRoom(previous,next,match))fail(409,'상대의 수가 먼저 반영되었습니다. 최신 상태를 확인해 주세요.');
  return next;
}
async function projection(room,user){
  const seat=playerSeat(room,user);if(seat<0)fail(403,'이 방의 참가자만 볼 수 있습니다.');
  return {code:room.code,game:room.game,names:JSON.parse(room.names),avatars:JSON.parse(room.avatars),appearances:await profileAvatars([room.host_id,room.guest_id]),options:JSON.parse(room.options),ready:[!!room.host_ready,!!room.guest_ready],status:room.status,version:room.version,seat,hasGuest:!!room.guest_id,deadline:room.deadline_at,expires:room.expires_at,gameState:room.state?gameView(room.game,unpack(room.state),seat,JSON.parse(room.options)):null};
}
async function timeout(room){
  room=await retireLegacyRoom(room);
  if(room.status!=='playing' || Date.parse(room.deadline_at)>Date.now())return room;
  const state=unpack(room.state),g=state.data;let turn=whoseTurn(room.game,state);
  if(room.game==='black-white' && g.phase==='result')turn=g.nextLeader;
  if(room.game==='code-breaker' && g.phase==='round-result')turn=g.first;
  if(room.game==='code-breaker' && g.phase==='secret')turn=g.secrets[0]&&!g.secrets[1]?1:!g.secrets[0]&&g.secrets[1]?0:null;
  if(room.game==='battleship' && g.phase==='place')turn=g.sides[0]&&!g.sides[1]?1:!g.sides[0]&&g.sides[1]?0:null;
  if(room.game==='coord-baseball' && g.phase==='secret')turn=g.secrets[0]&&!g.secrets[1]?1:!g.secrets[0]&&g.secrets[1]?0:null;
  if(room.game==='function-blackbox')turn=g.players[0].done&&!g.players[1].done?1:!g.players[0].done&&g.players[1].done?0:null;
  // When both players are idle in a simultaneous phase, finish as a draw.
  state.winner=turn===null?-1:1-turn;state.reason='시간 초과';
  return commit(room,{...room,status:'finished',deadline_at:null},state,true);
}
export async function handleRooms({path,method,input,url,user,req,session}) {
  if(user.role==='broadcast')fail(403,'중계 전용 계정은 경기에 참가하거나 조작할 수 없습니다. 중계실을 이용해 주세요.');
  if(['/api/rooms/lobby','/api/rooms/invitations','/api/rooms/invitations/respond'].includes(path))return handleSocial({path,method,input,user,req,session});
  if(path==='/api/rooms' && method==='GET') {
    const [hosted,joined,party]=await Promise.all([store.list('rooms',{host_id:user.id}),store.list('rooms',{guest_id:user.id}),joinedMultiplayerRooms(user.id)]);
    const current=await Promise.all([...new Map([...hosted,...joined,...party].map(r=>[r.code,r])).values()].map(retireLegacyRoom));
    return {rooms:current.filter(r=>r.status!=='closed'&&Date.parse(r.expires_at)>Date.now()).sort((a,b)=>b.updated_at.localeCompare(a.updated_at)).slice(0,12).map(r=>({code:r.code,game:r.game,status:r.status,names:JSON.parse(r.names)}))};
  }
  if(path==='/api/rooms' && method==='POST') {
    if(!await store.limit(rateKey(req,'room-create'),20))fail(429,'방 생성이 많습니다. 잠시 후 다시 시도해 주세요.');
    if(!['traitor','splendor'].includes(input.game)&&!onlineGames.has(input.game))fail(400,'이 게임은 온라인 대전 대상이 아닙니다.');
    const current=await Promise.all((await store.list('rooms',{host_id:user.id})).map(retireLegacyRoom));
    if(current.filter(r=>['waiting','playing'].includes(r.status)&&Date.parse(r.expires_at)>Date.now()).length>=5)fail(409,'진행 중인 방으로 돌아가거나 대기 방을 닫아 주세요.');
    const party=['traitor','splendor'].includes(input.game);
    const now=new Date().toISOString();const row={id:randomUUID(),code:codeOf(),game:input.game,host_id:user.id,guest_id:null,names:JSON.stringify(party?[user.nickname]:[user.nickname,null]),options:JSON.stringify(input.game==='splendor'?splendorOptions(input.options):input.game==='traitor'?{}:gameOptions(input.game,input.options)),avatars:'[0,1]',host_ready:0,guest_ready:0,status:'waiting',version:0,state:input.game==='splendor'?initialSplendorRoom(user):input.game==='traitor'?initialTraitorRoom(user):null,match_id:null,created_at:now,updated_at:now,expires_at:new Date(Date.now()+86400000).toISOString(),deadline_at:null};
    for(let tries=0;tries<3;tries++){try{await store.insert('rooms',row);return {room:row.game==='splendor'?await splendorRoomView(row,user):row.game==='traitor'?await traitorRoomView(row,user):await projection(row,user)};}catch(e){if(e.status!==409)throw e;row.code=codeOf();}}
    fail(503,'방 코드를 만들지 못했습니다. 다시 시도해 주세요.');
  }
  const match=path.match(/^\/api\/rooms\/([A-Z2-9]{6})$/);
  if(!match)fail(404,'올바른 6자리 방 코드를 입력하세요.');
  let room=await store.get('rooms',{code:match[1]});
  if(!room)fail(404,'방을 찾을 수 없습니다.');
  if(Date.parse(room.expires_at)<=Date.now())fail(410,'유효 기간이 지난 방입니다. 새 방을 만들어 주세요.');
  if(room.game==='traitor')return handleTraitorRoom(room,{method,input,url,user,req,session});
  if(room.game==='splendor')return handleSplendorRoom(room,{method,input,url,user,req});
  let seat=playerSeat(room,user);
  if(method==='POST' && input.type==='join') {
    if(seat>=0)return {room:await projection(await timeout(room),user)};
    if(!await store.limit(rateKey(req,'room-join'),60))fail(429,'입장 시도가 많습니다. 잠시 후 다시 시도해 주세요.');
    if(room.status!=='waiting'||room.guest_id)fail(409,'이미 두 명이 입장했거나 시작된 방입니다.');
    await participantsApproved(room);
    const names=JSON.parse(room.names);names[1]=user.nickname;
    room=await commit(room,{...room,guest_id:user.id,names:JSON.stringify(names),host_ready:0,guest_ready:0},null);
    return {room:await projection(room,user)};
  }
  if(seat<0)fail(403,'방 목록에서 도전하거나 초대장을 수락해 주세요.');
  room=await retireLegacyRoom(room);
  if(method==='GET') {
    room=await timeout(room);
    // A revision-only response avoids repeatedly transferring the whole game board.
    if(Number(url.searchParams.get('version'))===room.version && url.searchParams.has('version'))return {unchanged:true,version:room.version};
    return {room:await projection(room,user)};
  }
  if(method!=='POST')fail(405,'지원하지 않는 요청입니다.');
  if(!Number.isInteger(input.version)||input.version!==room.version)fail(409,'방 상태가 바뀌었습니다. 최신 상태를 확인해 주세요.');
  await participantsApproved(room);
  if(['closed'].includes(room.status))fail(409,'닫힌 방입니다.');
  const next={...room};let state=room.state?unpack(room.state):null;
  if(input.type==='leave') {
    if(room.status==='playing'){state.winner=1-seat;state.reason='상대 기권';next.status='finished';next.deadline_at=null;room=await commit(room,next,state,true);return {left:true};}
    if(seat===0)next.status='closed';else{next.guest_id=null;next.names=JSON.stringify([JSON.parse(room.names)[0],null]);next.host_ready=0;next.guest_ready=0;if(room.status==='finished'){next.status='waiting';next.state=null;next.match_id=null;state=null;}}
    await commit(room,next,state);return {left:true};
  }
  if(input.type==='rematch') {
    if(room.status!=='finished')fail(409,'경기가 아직 끝나지 않았습니다.');
    next.status='waiting';next.state=null;next.match_id=null;next.host_ready=0;next.guest_ready=0;next.deadline_at=null;room=await commit(room,next,null);return {room:await projection(room,user)};
  }
  if(room.status==='waiting') {
    if(input.type==='settings'){if(seat!==0)fail(403,'방장만 설정을 바꿀 수 있습니다.');next.options=JSON.stringify(gameOptions(room.game,input.options));next.host_ready=0;next.guest_ready=0;}
    else if(input.type==='avatar'){if(!Number.isInteger(input.avatar)||input.avatar<0||input.avatar>3)fail(400,'캐릭터를 확인하세요.');const avatars=JSON.parse(room.avatars);avatars[seat]=input.avatar;next.avatars=JSON.stringify(avatars);next[seat===0?'host_ready':'guest_ready']=0;}
    else if(input.type==='ready'){if(typeof input.ready!=='boolean')fail(400,'준비 상태를 확인하세요.');next[seat===0?'host_ready':'guest_ready']=input.ready?1:0;}
    else fail(400,'준비실에서 사용할 수 없는 동작입니다.');
    if(next.host_ready&&next.guest_ready&&next.guest_id){state=startGame(room.game,JSON.parse(next.options),JSON.parse(next.names));state.startedAt=new Date().toISOString();next.status='playing';next.match_id=`online~${room.code}~${randomUUID()}`;next.deadline_at=new Date(Date.now()+TURN_MS).toISOString();room=await commit(room,next,state,true);}
    else room=await commit(room,next,null);
  } else if(room.status==='playing') {
    if(Date.parse(room.deadline_at)<=Date.now()) {await timeout(room);fail(409,'제한 시간이 지나 경기가 종료되었습니다.');}
    if(input.type!=='move')fail(400,'잘못된 경기 동작입니다.');
    try{state=moveGame(room.game,state,JSON.parse(room.options),seat,input.action);}catch(e){if(!e.status)e.status=400;throw e;}
    next.deadline_at=new Date(Date.now()+TURN_MS).toISOString();
    if(state.winner!==null){next.status='finished';next.deadline_at=null;}
    room=await commit(room,next,state,next.status==='finished');
  } else fail(409,'새 대결을 준비해 주세요.');
  return {room:await projection(room,user)};
}

export async function handleBroadcast({path,method,url,user}) {
  if(!['admin','broadcast'].includes(user.role))fail(403,'중계 권한이 있는 계정으로 로그인해 주세요.');
  if(method!=='GET')fail(405,'중계 화면은 조회만 가능합니다.');
  if(path==='/api/broadcast/rooms') {
    const groups=await Promise.all(['playing','waiting','finished'].map(status=>store.list('rooms',{status})));
    const order={playing:0,waiting:1,finished:2};
    return {rooms:groups.flat().filter(r=>Date.parse(r.expires_at)>Date.now()).sort((a,b)=>order[a.status]-order[b.status]||b.updated_at.localeCompare(a.updated_at)).slice(0,40).map(r=>({code:r.code,game:r.game,status:r.status,names:JSON.parse(r.names),ready:['traitor','splendor'].includes(r.game)?JSON.parse(r.state).players.map(p=>p.ready):[!!r.host_ready,!!r.guest_ready]}))};
  }
  const match=path.match(/^\/api\/broadcast\/rooms\/([A-Z2-9]{6})$/);
  if(!match)fail(404,'올바른 6자리 방 코드를 입력하세요.');
  let room=await store.get('rooms',{code:match[1]});
  if(!room)fail(404,'방을 찾을 수 없습니다.');
  if(Date.parse(room.expires_at)<=Date.now())fail(410,'유효 기간이 지난 방입니다.');
  if(room.game==='splendor') {
    room=await expireSplendorRoom(room);
    if(url.searchParams.has('version')&&Number(url.searchParams.get('version'))===room.version)return {unchanged:true,version:room.version};
    return {room:await splendorRoomView(room)};
  }
  if(room.game==='traitor') {
    room=await expireTraitorRoom(room);
    if(url.searchParams.has('version')&&Number(url.searchParams.get('version'))===room.version)return {unchanged:true,version:room.version};
    return {room:await traitorRoomView(room)};
  }
  room=await timeout(room);
  if(url.searchParams.has('version')&&Number(url.searchParams.get('version'))===room.version)return {unchanged:true,version:room.version};
  return {room:{code:room.code,game:room.game,names:JSON.parse(room.names),avatars:JSON.parse(room.avatars),appearances:await profileAvatars([room.host_id,room.guest_id]),options:JSON.parse(room.options),ready:[!!room.host_ready,!!room.guest_ready],status:room.status,version:room.version,seat:null,spectator:true,deadline:room.deadline_at,gameState:room.state?broadcastView(room.game,unpack(room.state),JSON.parse(room.options)):null}};
}
