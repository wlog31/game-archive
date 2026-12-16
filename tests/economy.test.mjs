import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {randomUUID} from 'node:crypto';
import {resolve} from 'node:path';
process.env.ARCADE_DB=resolve(`test-results/economy-${randomUUID()}.sqlite`);
const {handler}=await import('../server/handler.js');
const {store}=await import('../server/store.js');
const {hashPassword}=await import('../server/security.js');
const {matchReward,economy}=await import('../server/economy.js');
const {starterItems}=await import('../public/avatar.js');
if(process.env.ARCADE_FIREBASE_TEST==='1')test.after(async()=>{const {firebaseRequest}=await import('../server/firebase-store.js');await firebaseRequest('',{method:'DELETE'});});

test('rewards require a completed eligible win and the correct player and difficulty',()=>{
  const match={status:'finished',game:'black-white',mode:'ai',player1:'a',player2:null,outcome:'win',settings:JSON.stringify([{key:'level',value:'normal'}])};
  assert.equal(matchReward(match,'a'),20);
  assert.equal(matchReward(match,'b'),0);
  for(const outcome of ['loss','draw'])assert.equal(matchReward({...match,outcome},'a'),0);
  for(const status of ['playing','abandoned'])assert.equal(matchReward({...match,status},'a'),0);
  for(const mode of ['practice','record','lab'])assert.equal(matchReward({...match,mode},'a'),0);
  for(const level of ['easy','unknown',null])assert.equal(matchReward({...match,settings:JSON.stringify([{key:'level',value:level}])},'a'),0);
  assert.equal(matchReward({...match,settings:'{}'},'a'),0);
  for(const settings of ['null','invalid','[null]'])assert.equal(matchReward({...match,settings},'a'),0);
  assert.equal(matchReward({...match,settings:JSON.stringify([{key:'level',value:'hard'}])},'a'),30);
  for(const game of ['cant-stop','graph-territory'])assert.equal(matchReward({...match,game,settings:JSON.stringify([{key:'type1',value:'normal'}])},'a'),20);
  const duel={...match,mode:'duel',player2:'b',settings:JSON.stringify({online:true})};
  assert.equal(matchReward(duel,'a'),30);assert.equal(matchReward(duel,'b'),0);
  assert.equal(matchReward({...duel,outcome:'loss'},'b'),30);
  assert.equal(matchReward({...duel,outcome:'draw'},'b'),0);
  assert.equal(matchReward({...duel,settings:'{}'},'a'),0);
  assert.equal(matchReward({...duel,player2:'a'},'a'),0);
});

test('account coins, retry-safe rewards and purchases, concurrent spending, equipment and room appearances',async t=>{
  const server=createServer(handler);await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>server.close());
  const base=`http://127.0.0.1:${server.address().port}/api/`;
  const call=async(path,data,cookie)=>{
    const response=await fetch(base+path,{method:data===undefined?'GET':'POST',headers:{...(cookie?{Cookie:cookie}:{}),...(data===undefined?{}:{'Content-Type':'application/json'})},...(data===undefined?{}:{body:JSON.stringify(data)})});
    return {status:response.status,body:await response.json(),cookie:response.headers.get('set-cookie')?.split(';')[0]};
  };
  const players=[];
  for(const [nickname,role] of [['꾸미기','player'],['다른사람','player'],['중계테스트','broadcast']]){
    const id=randomUUID();await store.insert('users',{id,nickname,nickname_key:nickname,password_hash:await hashPassword('avatar-test-123'),role,status:'approved',created_at:new Date().toISOString()});
    players.push({id,cookie:(await call('login',{nickname,password:'avatar-test-123'})).cookie});
  }
  const [a,b,viewer]=players,profile=async(p=a)=>(await call('avatar',undefined,p.cookie)).body.profile;
  assert.equal((await call('avatar')).status,401);
  assert.equal((await profile()).coins,0);
  assert.equal((await profile()).owned.length,starterItems.length);
  assert.equal((await call('avatar',{type:'buy',itemId:'hat-cap',price:0,coins:99999},a.cookie)).status,409);
  assert.equal((await call('avatar',{type:'equip',itemId:'hat-cap'},a.cookie)).status,400);
  assert.equal((await call('avatar',{type:'buy',itemId:'invalid'},a.cookie)).status,400);
  assert.equal((await call('avatar',{type:'buy',itemId:'body-peach'},viewer.cookie)).status,403);
  const win=async(level,outcome='win',mode='ai')=>{
    const start=await call('matches',{game:'black-white',mode,settings:[{key:'level',value:level}]},a.cookie);
    const id=start.body.match.id;await store.update('matches',{id},{created_at:new Date(Date.now()-2000).toISOString()});
    const result=await call(`matches/${id}`,{outcome,score:6},a.cookie);assert.equal(result.status,200);return {id,result};
  };
  const normal=await win('normal');assert.equal(normal.result.body.reward,20);
  assert.equal((await call(`matches/${normal.id}`,{outcome:'win',score:6,settings:[{key:'level',value:'hard'}]},a.cookie)).body.reward,20);
  assert.equal((await profile()).coins,20);
  assert.equal((await win('hard')).result.body.reward,30);
  assert.equal((await win('easy')).result.body.reward,0);
  assert.equal((await win('normal','loss')).result.body.reward,0);
  assert.equal((await win('normal','draw')).result.body.reward,0);
  assert.equal((await win('hard','win','record')).result.body.reward,0);
  assert.equal((await profile()).coins,50);
  const race=await Promise.all(['body-peach','background-ocean'].map(itemId=>call('avatar',{type:'buy',itemId},a.cookie)));
  assert.deepEqual(race.map(r=>r.status).sort(),[200,409]);
  const bought=race[0].status===200?'body-peach':'background-ocean',slot=bought==='body-peach'?'body':'background';
  const before=await profile();assert.ok(before.coins>=0);assert.equal(before.owned.length,starterItems.length+1);
  const retries=await Promise.all(Array.from({length:3},()=>call('avatar',{type:'buy',itemId:bought},a.cookie)));
  assert.ok(retries.every(r=>r.status===200));assert.equal((await profile()).spent,before.spent);
  assert.equal((await call('avatar',{type:'equip',itemId:bought,userId:b.id},a.cookie)).status,200);
  assert.equal((await profile()).equipped[slot],bought);
  assert.equal((await profile(b)).coins,0);assert.equal((await profile(b)).owned.length,starterItems.length);
  let room=(await call('rooms',{game:'black-white'},a.cookie)).body.room;
  assert.equal(room.appearances[0][slot],bought);
  const path=`rooms/${room.code}`;
  room=(await call(path,{type:'join'},b.cookie)).body.room;
  room=(await call(path,{type:'ready',version:room.version,ready:true},a.cookie)).body.room;
  room=(await call(path,{type:'ready',version:room.version,ready:true},b.cookie)).body.room;
  assert.equal((await call(path,{type:'leave',version:room.version},a.cookie)).status,200);
  assert.equal((await profile(b)).coins,30);assert.equal((await profile()).coins,before.coins);
  for(let i=0;i<2;i++)await call(path,undefined,b.cookie);
  assert.equal((await profile(b)).coins,30);
  const stats=await call('stats',undefined,b.cookie);
  assert.equal(stats.body.ranking.find(r=>r.id===a.id).avatar[slot],bought);
  assert.equal(stats.body.h2h.find(r=>r.opponentId===a.id).avatar[slot],bought);
  await store.update('users',{id:a.id},{status:'suspended'});
  assert.equal((await call('avatar',undefined,a.cookie)).status,401);
});

test('legacy inventories gain free accessory slots while paid ownership, equipment and spending remain intact',async()=>{
  const user={id:randomUUID(),role:'player'},now=new Date().toISOString();
  for(let i=0;i<5;i++)await store.insert('matches',{id:randomUUID(),game:'black-white',mode:'ai',player1:user.id,player2:null,status:'finished',outcome:'win',score:6,created_at:now,finished_at:now,settings:JSON.stringify([{key:'level',value:'normal'}])});
  await store.insert('profiles',{id:user.id,state:JSON.stringify({owned:['body-mint','hat-none','face-none','background-night','hat-cap'],spent:60,equipped:{body:'body-mint',hat:'hat-cap',face:'face-none',background:'background-night'}})});
  const before=await economy(user);
  assert.equal(before.coins,40);assert.equal(before.spent,60);assert.ok(before.owned.includes('hat-cap'));
  for(const id of ['tool-none','pen-none','invention-none'])assert.ok(before.owned.includes(id));
  assert.equal(before.equipped.hat,'hat-cap');assert.equal(before.equipped.tool,'tool-none');
  const bought=await economy(user,{type:'buy',itemId:'pen-quill'});
  assert.equal(bought.coins,0);assert.equal(bought.spent,100);
  await economy(user,{type:'equip',itemId:'pen-quill'});
  const after=await economy(user);
  assert.equal(after.equipped.pen,'pen-quill');assert.equal(after.equipped.hat,'hat-cap');
  assert.equal(after.equipped.tool,'tool-none');assert.equal(after.equipped.invention,'invention-none');
  assert.equal(after.owned.length,starterItems.length+2);assert.equal(after.spent,100);
});
