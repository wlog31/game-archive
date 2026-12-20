import { randomUUID } from 'node:crypto';
import { store } from './store.js';
import { digest, token, hashPassword, verifyPassword, validateCredentials, publicUser, rateKey } from './security.js';
import { statistics,matchParticipants,playerResult,multiplayerResults } from './stats.js';
import { handleRooms, handleBroadcast } from './rooms.js';
import {joinedMultiplayerRooms} from './traitor-rooms.js';
import {economy,matchReward,profileAvatars} from './economy.js';
const games = new Set(['black-white','ultimate-ttt','dots-boxes','cant-stop','graph-territory','hidden-square','lights-out','function-blackbox','code-breaker','coord-baseball','battleship','money-bug','potion-lab','equation-balance']);
const aiGames = new Set(['black-white','ultimate-ttt','dots-boxes','cant-stop','graph-territory','hidden-square','battleship']);
const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
async function body(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  let data = '';
  for await (const part of req) { data += part; if (data.length > 16384) fail(413,'요청이 너무 큽니다.'); }
  try { return JSON.parse(data || '{}'); } catch { fail(400,'잘못된 요청입니다.'); }
}
export async function handler(req, res) {
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  const send = (data, status=200) => { res.statusCode=status; res.setHeader('Content-Type','application/json; charset=utf-8'); res.end(JSON.stringify(data)); };
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    let path=url.pathname.replace(/\/$/,'');
    if(process.env.VERCEL && path==='/api/index')path='/api/'+String(url.searchParams.get('__arcade_path') || req.query?.__arcade_path || '').replace(/^\/+|\/+$/g,'');
    if (req.method !== 'GET') {
      const origin = req.headers.origin;
      if (origin && new URL(origin).host !== req.headers.host) fail(403,'다른 사이트에서 보낸 요청입니다.');
      if (!String(req.headers['content-type']).startsWith('application/json')) fail(415,'JSON 요청만 지원합니다.');
    }
    const cookie = req.headers.cookie?.split(';').map(s=>s.trim()).find(s=>s.startsWith('arcade_session='))?.slice(15);
    const session = cookie ? await store.get('sessions',{ id:digest(cookie) }) : null;
    const user = session?.purpose === 'login' && Date.parse(session.expires_at) > Date.now() ? await store.get('users',{id:session.user_id}) : null;
    const requireUser = () => { if (!user || user.status !== 'approved') fail(401,'승인된 계정으로 로그인해 주세요.'); return user; };
    const input = req.method === 'GET' ? {} : await body(req);
    if (path === '/api/me' && req.method === 'GET') return send({ user: user?.status === 'approved' ? publicUser(user) : null });
    if (path === '/api/register' && req.method === 'POST') {
      if (!await store.limit(rateKey(req,'register'),10)) fail(429,'가입 요청이 많습니다. 잠시 후 다시 시도해 주세요.');
      const {nickname,password} = input; validateCredentials(nickname,password);
      await store.insert('users',{id:randomUUID(),nickname,nickname_key:nickname.toLocaleLowerCase('en'),password_hash:await hashPassword(password),role:'player',status:'pending',created_at:new Date().toISOString()});
      return send({ message:'가입 신청이 완료되었습니다. 관리자가 승인한 뒤 로그인할 수 있습니다.' },201);
    }
    if (path === '/api/login' && req.method === 'POST') {
      if (!await store.limit(rateKey(req,'login'))) fail(429,'로그인 시도가 많습니다. 15분 후 다시 시도해 주세요.');
      const {nickname,password}=input; validateCredentials(nickname,password);
      const account=await store.get('users',{nickname_key:nickname.toLocaleLowerCase('en')});
      if (!account || !await verifyPassword(password,account.password_hash)) fail(401,'닉네임 또는 비밀번호를 확인해 주세요.');
      if (account.status !== 'approved') fail(403,account.status === 'pending' ? '관리자 승인을 기다리고 있습니다.' : '이 계정은 로그인이 제한되었습니다.');
      const value=token(); await store.insert('sessions',{id:digest(value),user_id:account.id,expires_at:new Date(Date.now()+7*86400000).toISOString(),purpose:'login'});
      res.setHeader('Set-Cookie',`arcade_session=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=604800${process.env.VERCEL ? '; Secure' : ''}`);
      return send({user:publicUser(account)});
    }
    if (path === '/api/logout' && req.method === 'POST') {
      if (session) {await store.remove('sessions',{id:session.id});await store.remove('presence',{id:session.id});}
      res.setHeader('Set-Cookie','arcade_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'); return send({ok:true});
    }
    requireUser();
    if(path==='/api/avatar' && ['GET','POST'].includes(req.method))return send({profile:await economy(user,req.method==='POST'?input:null)});
    if(path==='/api/account/password' && req.method==='POST') {
      if(!await store.limit(rateKey(req,'password'),10))fail(429,'비밀번호 변경 요청이 많습니다. 잠시 후 다시 시도해 주세요.');
      validateCredentials(user.nickname,input.newPassword);
      if(typeof input.currentPassword!=='string'||input.currentPassword.length>128||!await verifyPassword(input.currentPassword,user.password_hash))fail(403,'현재 비밀번호를 확인해 주세요.');
      const updated=await store.update('users',{id:user.id,password_hash:user.password_hash},{password_hash:await hashPassword(input.newPassword)});
      if(!updated.length)fail(409,'계정 정보가 변경되었습니다. 다시 로그인해 주세요.');
      await store.remove('sessions',{user_id:user.id});
      res.setHeader('Set-Cookie','arcade_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');
      return send({ok:true});
    }
    if(path==='/api/broadcast/rooms'||path.startsWith('/api/broadcast/rooms/'))return send(await handleBroadcast({path,method:req.method,url,user}));
    if(user.role==='broadcast' && path.startsWith('/api/matches'))fail(403,'중계 전용 계정은 경기를 기록할 수 없습니다.');
    if(path==='/api/rooms' || path.startsWith('/api/rooms/'))return send(await handleRooms({path,method:req.method,input,url,user,req,session}));
    if (path === '/api/matches' && req.method === 'POST') {
      if (!await store.limit(rateKey(req,'match'),120)) fail(429,'경기 요청이 많습니다. 잠시 후 다시 시도해 주세요.');
      if (!games.has(input.game) || !['ai','duel','record'].includes(input.mode)) fail(400,'지원하지 않는 경기입니다.');
      if(input.mode==='duel')fail(400,'온라인 방에서 두 사람이 준비한 뒤 시작해 주세요.');
      if (input.mode==='ai' && !aiGames.has(input.game)) fail(400,'이 게임에서 지원하지 않는 경기 모드입니다.');
      let player2=null;
      const row={id:randomUUID(),game:input.game,mode:input.mode,player1:user.id,player2,status:'playing',outcome:null,score:null,created_at:new Date().toISOString(),finished_at:null,settings:JSON.stringify(input.game==='cant-stop'?[...(Array.isArray(input.settings)?input.settings:[]).filter(s=>s?.key!=='rulesVersion'),{key:'rulesVersion',value:2}]:input.settings || {})};
      await store.insert('matches',row); return send({match:row},201);
    }
    if (path.startsWith('/api/matches/') && req.method==='POST') {
      const id=path.slice('/api/matches/'.length), match=await store.get('matches',{id});
      if (!match || match.player1!==user.id) fail(404,'경기를 찾을 수 없습니다.');
      if(JSON.parse(match.settings || '{}').online)fail(403,'온라인 경기 결과는 서버에서만 기록합니다. 방에서 기권하거나 경기를 마쳐 주세요.');
      if (match.status==='finished' && input.outcome===match.outcome && input.score===match.score) return send({ok:true,reward:matchReward(match,user.id)});
      if (match.status!=='playing') fail(409,'이미 종료된 경기입니다.');
      if (input.abandon) {
        await store.update('matches',{id,status:'playing'},{status:'abandoned',finished_at:new Date().toISOString()}); return send({ok:true});
      }
      if (!['win','loss','draw'].includes(input.outcome) || !Number.isFinite(input.score) || input.score<0 || input.score>1000000) fail(400,'잘못된 경기 결과입니다.');
      if (Date.now()-Date.parse(match.created_at)<1000) fail(400,'경기가 아직 진행 중입니다.');
      if (match.player2 && (await store.get('users',{id:match.player2}))?.status!=='approved') fail(403,'상대 계정의 승인이 취소되었습니다.');
      const updated=await store.update('matches',{id,status:'playing'},{status:'finished',outcome:input.outcome,score:input.score,finished_at:new Date().toISOString()});
      if (!updated.length) fail(409,'이미 종료된 경기입니다.');
      return send({ok:true,reward:matchReward(updated[0],user.id)});
    }
    if (path==='/api/stats' && req.method==='GET') {
      const [users,matches,profiles]=await Promise.all([store.list('users'),store.list('matches'),store.list('profiles')]);
      const game=url.searchParams.get('game') || '', mode=url.searchParams.get('mode') || '';
      const filtered=matches.filter(m=>m.game!=='traitor' && (!game || m.game===game) && (!mode || m.mode===mode));
      const appearances=await profileAvatars(users.map(u=>u.id),profiles);users.forEach((u,i)=>u.avatar=appearances[i]);
      const mine=filtered.filter(m=>matchParticipants(m).includes(user.id));
      const h2h=users.filter(u=>u.id!==user.id && mine.some(m=>m.status==='finished' && matchParticipants(m).includes(u.id))).map(u=>({...statistics([user],mine.filter(m=>matchParticipants(m).includes(u.id)))[0],opponentId:u.id,nickname:u.nickname,avatar:u.avatar}));
      return send({ranking:statistics(users,filtered),me:statistics([user],filtered)[0],h2h,recent:mine.sort((a,b)=>b.created_at.localeCompare(a.created_at)).slice(0,30).map(m=>{
        const result=multiplayerResults(m).find(r=>r.id===user.id);
        return {...m,rank:result?.rank,score:result?.score??JSON.parse(m.settings||'{}')?.scores?.[m.player2===user.id?1:0]??m.score,opponent:m.game==='splendor'?multiplayerResults(m).filter(r=>r.id!==user.id).map(r=>r.name).join(' · '):m.player2?users.find(u=>u.id===(m.player1===user.id?m.player2:m.player1))?.nickname:m.mode==='ai'?'컴퓨터':'개인 기록',outcome:playerResult(m,user.id)};
      })});
    }
    if (path==='/api/admin/users' && req.method==='GET') {
      if (user.role!=='admin') fail(403,'관리자만 접근할 수 있습니다.');
      return send({users:(await store.list('users')).map(publicUser)});
    }
    if (path==='/api/admin/users' && req.method==='POST') {
      if (user.role!=='admin') fail(403,'관리자만 접근할 수 있습니다.');
      if(input.status===undefined && input.role===undefined)fail(400,'변경할 승인 상태 또는 역할을 선택해 주세요.');
      if(input.status!==undefined && !['approved','rejected','suspended'].includes(input.status)) fail(400,'잘못된 승인 상태입니다.');
      if(input.role!==undefined && !['player','broadcast'].includes(input.role))fail(400,'플레이어 또는 중계 전용 역할을 선택해 주세요.');
      const target=await store.get('users',{id:input.id});
      if (!target || target.role==='admin') fail(400,'관리자 계정은 변경할 수 없습니다.');
      if(input.role && input.role!==target.role){const groups=await Promise.all([store.list('rooms',{host_id:target.id}),store.list('rooms',{guest_id:target.id}),joinedMultiplayerRooms(target.id)]);if(groups.flat().some(r=>['waiting','playing'].includes(r.status)&&Date.parse(r.expires_at)>Date.now()))fail(409,'참여 중인 방에서 나간 뒤 역할을 변경해 주세요.');}
      await store.update('users',{id:target.id},{...(input.status!==undefined?{status:input.status}:{}),...(input.role!==undefined?{role:input.role}:{})});
      return send({ok:true});
    }
    fail(404,'요청을 찾을 수 없습니다.');
  } catch (e) {
    if (!e.status) console.error('API error:', e.message);
    send({error:e.status ? e.message : '서버 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.'},e.status || 500);
  }
}
