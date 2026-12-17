import { createHash, sign } from 'node:crypto';
import { basename } from 'node:path';

// Server-only REST transport: no browser Firebase credentials or persistent sockets.
export const firebaseEnabled = () => Boolean(process.env.FIREBASE_DATABASE_URL);
const hash = value => createHash('sha256').update(value).digest('hex');
let tokenCache, tokenRequest;
async function accessToken() {
  if (tokenCache?.expires > Date.now() + 60000) return tokenCache.value;
  if (tokenRequest) return tokenRequest;
  tokenRequest = (async () => {
    const account = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '{}');
    if (!account.client_email || !account.private_key) throw new Error('Firebase 서버 인증 정보가 없습니다.');
    const now = Math.floor(Date.now()/1000);
    const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
    const content = `${encode({alg:'RS256',typ:'JWT'})}.${encode({iss:account.client_email,scope:'https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email',aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3600})}`;
    const assertion = `${content}.${sign('RSA-SHA256',Buffer.from(content),account.private_key).toString('base64url')}`;
    const response = await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion}),signal:AbortSignal.timeout(10000)});
    if (!response.ok) throw new Error('Firebase 서버 인증에 실패했습니다.');
    const value = await response.json();
    tokenCache = {value:value.access_token,expires:Date.now()+value.expires_in*1000};
    return tokenCache.value;
  })();
  try { return await tokenRequest; } finally { tokenRequest = null; }
}
function namespace() {
  const name = process.env.FIREBASE_NAMESPACE || 'arcade';
  if (!/^[a-zA-Z0-9_-]+$/.test(name)) throw new Error('Invalid Firebase namespace');
  // Explicit integration-test switch isolates every existing test file from live data.
  return process.env.ARCADE_FIREBASE_TEST === '1' && process.env.ARCADE_DB ? `test_${hash(basename(process.env.ARCADE_DB)).slice(0,24)}` : name;
}
export async function firebaseRequest(path='', options={}, query={}) {
  const base = new URL(process.env.FIREBASE_DATABASE_URL);
  if (base.protocol !== 'https:' || !/\.(firebaseio\.com|firebasedatabase\.app)$/.test(base.hostname)) throw new Error('Invalid Firebase database URL');
  const url = new URL(`${namespace()}/${path}.json`,base.href.replace(/\/?$/,'/'));
  url.search = new URLSearchParams(query).toString();
  const response = await fetch(url,{...options,headers:{Authorization:`Bearer ${await accessToken()}`,'Content-Type':'application/json',...options.headers},signal:AbortSignal.timeout(10000)});
  if (!response.ok && response.status !== 412) throw new Error(`Firebase 데이터 요청에 실패했습니다. (${response.status})`);
  return {status:response.status,etag:response.headers.get('etag'),value:await response.json()};
}
// Retry only against a new ETag; callbacks must recheck their expected room revision.
async function transaction(path, change) {
  let current = await firebaseRequest(path,{headers:{'X-Firebase-ETag':'true'}});
  for (let attempt=0;attempt<8;attempt++) {
    const next = change(structuredClone(current.value));
    if (next === undefined) return {committed:false,value:current.value};
    const result = await firebaseRequest(path,{method:'PUT',headers:{'if-match':current.etag,'X-Firebase-ETag':'true'},body:JSON.stringify(next)});
    if (result.status !== 412) return {committed:true,value:result.value};
    current = result;
  }
  throw Object.assign(new Error('동시 요청이 많습니다. 다시 시도해 주세요.'),{status:409});
}
const nullable = {sessions:[],users:[],matches:['player2','outcome','score','finished_at','settings'],rooms:['guest_id','state','match_id','deadline_at']};
const required = {
  presence:['id','user_id','expires_at'],
  invitations:['id','room_code','sender_id','recipient_id','status','expires_at'],
  profiles:['id','state'],
  users:['id','nickname','nickname_key','password_hash','role','status','created_at'],
  sessions:['id','user_id','expires_at'],matches:['id','game','mode','player1','status','created_at'],
  rooms:['id','code','game','host_id','names','options','avatars','host_ready','guest_ready','status','version','created_at','updated_at','expires_at'],
  rate_limits:['id','count','expires_at']
};
const normalize = (table,row) => row ? Object.assign(Object.fromEntries((nullable[table]||[]).map(k=>[k,null])),row) : null;
const matches = (row,where) => row && Object.entries(where).every(([k,v])=>(row[k]??null)===v);
function validate(table,row) {
  if (required[table].some(k=>row[k]===undefined || row[k]===null)) throw new Error('Incomplete database record');
}
function key(table,row) {return table==='users'?hash(row.nickname_key):table==='rooms'?row.code:row.id;}
function safe(value) {if (typeof value!=='string'||!value||/[.#$\[\]/\x00-\x1f]/.test(value)) throw new Error('Invalid database key');return value;}
function matchPath(id) {
  const parts = id.split('~');
  return parts.length===3 && parts[0]==='online' ? `rooms/${safe(parts[1])}/matches/${safe(id)}` : `matches/${safe(id)}`;
}
async function entries(table,where={}) {
  if (table==='matches') {
    if (where.id) {const path=matchPath(where.id),row=normalize(table,(await firebaseRequest(path)).value);return matches(row,where)?[{path,row}]:[];}
    const [solo,roomKeys] = await Promise.all([firebaseRequest('matches'),firebaseRequest('rooms',{}, {shallow:'true'})]);
    const result = Object.entries(solo.value||{}).map(([id,row])=>({path:`matches/${id}`,row:normalize(table,row)}));
    const codes=Object.keys(roomKeys.value||{});
    // Bounded concurrency; fetch archived scores only, never all game states for rankings.
    for(let start=0;start<codes.length;start+=8) {
      const records=await Promise.all(codes.slice(start,start+8).map(async code=>({code,rows:(await firebaseRequest(`rooms/${safe(code)}/matches`)).value})));
      for(const {code,rows} of records)for(const [id,row] of Object.entries(rows||{}))result.push({path:`rooms/${code}/matches/${id}`,row:normalize(table,row)});
    }
    return result.filter(({row})=>matches(row,where));
  }
  const direct = table==='users' ? (where.nickname_key!==undefined?hash(where.nickname_key):null) : table==='rooms'?where.code:where.id;
  if (direct) {const path=`${table}/${safe(direct)}`,value=(await firebaseRequest(path)).value,row=normalize(table,table==='rooms'?value?.row:value);return matches(row,where)?[{path,row}]:[];}
  const filter=Object.entries(where)[0];
  const query=filter?{orderBy:JSON.stringify((table==='rooms'?'row/':'')+filter[0]),equalTo:JSON.stringify(filter[1])}:{};
  const value=(await firebaseRequest(table,{},query)).value;
  return Object.entries(value||{}).map(([id,value])=>({path:`${table}/${id}`,row:normalize(table,table==='rooms'?value.row:value)})).filter(({row})=>matches(row,where));
}
export const firebaseStore = {
  async mutateProfile(id,change) {
    const result=await transaction(`profiles/${safe(id)}`,current=>({id,state:JSON.stringify(change(current))}));
    return JSON.parse(result.value.state);
  },
  async list(table,where={}) {return (await entries(table,where)).map(({row})=>row);},
  async insert(table,row) {
    validate(table,row);
    const path=table==='matches'?matchPath(row.id):`${table}/${safe(key(table,row))}`;
    const result=await transaction(path,current=>current===null?(table==='rooms'?{row}:row):undefined);
    if (!result.committed) throw Object.assign(new Error(table==='users'?'이미 사용 중인 닉네임입니다.':'이미 존재하는 기록입니다.'),{status:409});
    return row;
  },
  async update(table,where,patch) {
    const updated=[];
    for(const {path} of await entries(table,where)) {
      const result=await transaction(path,current=>{
        const row=normalize(table,table==='rooms'?current?.row:current);
        if(!matches(row,where))return;
        const next={...row,...patch};validate(table,next);
        if(next.id!==row.id || (table==='users'&&next.nickname_key!==row.nickname_key) || (table==='rooms'&&next.code!==row.code))throw new Error('Cannot change database key');
        return table==='rooms'?{...current,row:next}:next;
      });
      if(result.committed)updated.push(normalize(table,table==='rooms'?result.value.row:result.value));
    }
    return updated;
  },
  async remove(table,where) {
    for(const {path} of await entries(table,where))await transaction(path,current=>matches(normalize(table,table==='rooms'?current?.row:current),where)?null:undefined);
  },
  async commitRoom(previous,next,match=null) {
    validate('rooms',next);if(match)validate('matches',match);
    if(next.id!==previous.id||next.code!==previous.code)throw new Error('Cannot change room identity');
    if(match && !match.id.startsWith(`online~${previous.code}~`))throw new Error('Invalid online match ID');
    return (await transaction(`rooms/${safe(previous.code)}`,current=>{
      if(current?.row?.id!==previous.id || current.row.version!==previous.version)return;
      const result={...current,row:next};
      if(match && (!current.matches?.[match.id] || current.matches[match.id].status==='playing'))result.matches={...current.matches,[safe(match.id)]:match};
      return result;
    })).committed;
  },
  async limit(id,maximum=20) {
    const now=Date.now();
    const result=await transaction(`rate_limits/${safe(id)}`,current=>({id,count:current&&Date.parse(current.expires_at)>now?current.count+1:1,expires_at:current&&Date.parse(current.expires_at)>now?current.expires_at:new Date(now+900000).toISOString()}));
    return result.value.count<=maximum;
  }
};
