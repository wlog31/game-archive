import {store} from './store.js';
import {rateKey} from './security.js';
import {onlineGames} from './online-games.js';
const fail=(status,message)=>{throw Object.assign(new Error(message),{status});};
const live=row=>Date.parse(row.expires_at)>Date.now();
export async function connectedPlayers(){
  const [presence,sessions,users]=await Promise.all([store.list('presence'),store.list('sessions'),store.list('users',{status:'approved'})]);
  const active=new Set(sessions.filter(s=>s.purpose==='login'&&live(s)).map(s=>s.id));
  const ids=new Set(presence.filter(p=>live(p)&&active.has(p.id)).map(p=>p.user_id));
  return users.filter(u=>u.role!=='broadcast'&&ids.has(u.id)).map(u=>({id:u.id,nickname:u.nickname}));
}
export async function openRooms(players){
  const hosts=new Map(players.map(p=>[p.id,p]));
  return (await store.list('rooms',{status:'waiting'})).filter(r=>live(r)&&!r.guest_id&&onlineGames.has(r.game)&&hosts.has(r.host_id));
}
export async function handleSocial({path,method,input,user,req,session}){
  if(path==='/api/rooms/lobby'&&method==='POST'){
    const row={id:session.id,user_id:user.id,expires_at:new Date(Date.now()+60000).toISOString()};
    try{await store.insert('presence',row);}catch(e){if(e.status!==409)throw e;await store.update('presence',{id:session.id},row);}
    const players=await connectedPlayers(),rooms=await openRooms(players);
    const available=new Map(rooms.map(r=>[r.code,r]));
    const invitations=(await store.list('invitations',{recipient_id:user.id})).filter(i=>i.status==='pending'&&live(i)&&available.has(i.room_code)).map(i=>{const r=available.get(i.room_code);return {id:i.id,code:r.code,game:r.game,host:players.find(p=>p.id===r.host_id),expires:i.expires_at};});
    return {players:players.filter(p=>p.id!==user.id),rooms:rooms.filter(r=>r.host_id!==user.id).sort((a,b)=>b.updated_at.localeCompare(a.updated_at)).map(r=>({code:r.code,game:r.game,host:players.find(p=>p.id===r.host_id)})),invitations};
  }
  if(path==='/api/rooms/invitations'&&method==='POST'){
    if(typeof input.code!=='string'||typeof input.recipientId!=='string')fail(400,'초대할 방과 플레이어를 선택해 주세요.');
    const room=await store.get('rooms',{code:input.code});
    if(!room||room.host_id!==user.id)fail(403,'방장만 초대장을 보낼 수 있습니다.');
    if(!live(room)||room.status!=='waiting'||room.guest_id||!onlineGames.has(room.game))fail(409,'상대를 기다리는 일대일 대결 방에서 초대해 주세요.');
    if(input.recipientId===user.id)fail(400,'다른 플레이어를 선택해 주세요.');
    if(!(await connectedPlayers()).some(p=>p.id===input.recipientId))fail(409,'현재 접속 중인 플레이어가 아닙니다.');
    const pending=await store.list('invitations',{recipient_id:input.recipientId});
    if(pending.some(i=>i.room_code===room.code&&i.status==='pending'&&live(i)))return {ok:true};
    if(!await store.limit(rateKey(req,'room-invite'),60))fail(429,'초대가 많습니다. 잠시 후 다시 시도해 주세요.');
    const row={id:`${room.code}~${input.recipientId}`,room_code:room.code,sender_id:user.id,recipient_id:input.recipientId,status:'pending',expires_at:new Date(Date.now()+300000).toISOString()};
    try{await store.insert('invitations',row);}catch(e){if(e.status!==409)throw e;await store.update('invitations',{id:row.id},row);}
    return {ok:true};
  }
  if(path==='/api/rooms/invitations/respond'&&method==='POST'){
    if(typeof input.id!=='string')fail(400,'초대장을 선택해 주세요.');
    const invitation=await store.get('invitations',{id:input.id});
    if(!invitation||invitation.recipient_id!==user.id)fail(404,'초대장을 찾을 수 없습니다.');
    if(input.type!=='dismiss')fail(400,'잘못된 초대 응답입니다.');
    await store.update('invitations',{id:invitation.id},{status:'dismissed'});return {ok:true};
  }
  fail(405,'지원하지 않는 요청입니다.');
}
