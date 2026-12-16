import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {randomUUID} from 'node:crypto';
import {resolve} from 'node:path';
process.env.ARCADE_DB=resolve(`test-results/traitor-${randomUUID()}.sqlite`);
const {handler}=await import('../server/handler.js');
const {store}=await import('../server/store.js');
const {hashPassword}=await import('../server/security.js');
if(process.env.ARCADE_FIREBASE_TEST==='1')test.after(async()=>{const {firebaseRequest}=await import('../server/firebase-store.js');await firebaseRequest('',{method:'DELETE'});});

test('six devices complete a private multiplayer game, safely race, rejoin, broadcast and rematch',async t=>{
  const server=createServer(handler);await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>server.close());
  const base=`http://127.0.0.1:${server.address().port}/api/`;
  const call=async(path,data,account)=>{
    const response=await fetch(base+path,{method:data===undefined?'GET':'POST',headers:{...(account?{Cookie:account.cookie}:{}),...(data===undefined?{}:{'Content-Type':'application/json'})},...(data===undefined?{}:{body:JSON.stringify(data)})});
    return {status:response.status,body:await response.json(),cookie:response.headers.get('set-cookie')?.split(';')[0]};
  };
  const accounts=[],password_hash=await hashPassword('traitor-test-123');
  for(let i=0;i<9;i++){
    const nickname=`작전${i}`,id=randomUUID(),role=i===8?'admin':i===7?'broadcast':'player';
    await store.insert('users',{id,nickname,nickname_key:nickname,password_hash,role,status:'approved',created_at:new Date().toISOString()});
    accounts.push({id,cookie:(await call('login',{nickname,password:'traitor-test-123'})).cookie});
  }
  const [host]=accounts,viewer=accounts[7],admin=accounts[8];
  assert.equal((await call('rooms',{game:'traitor'},viewer)).status,403);
  let room=(await call('rooms',{game:'traitor'},host)).body.room;
  assert.equal(room.names.length,1);const path=`rooms/${room.code}`;
  const read=async(a=host)=>{const r=await call(path,undefined,a);assert.equal(r.status,200,JSON.stringify(r.body));return r.body.room;};
  const send=async(a,type,data={})=>{
    for(let i=0;i<8;i++){
      const current=await read(a),r=await call(path,{type,version:current.version,...data},a);
      if(r.status===409)continue;
      assert.equal(r.status,200,JSON.stringify(r.body));return r.body;
    }
    assert.fail('too many conflicts');
  };
  assert.equal((await call(path,undefined,accounts[1])).status,403);
  for(let i=1;i<5;i++)assert.equal((await call(path,{type:'join'},accounts[i])).status,200);
  await send(host,'ready',{ready:true});
  assert.equal((await read()).status,'waiting');
  const raced=await Promise.all([call(path,{type:'join'},accounts[5]),call(path,{type:'join'},accounts[6])]);
  assert.deepEqual(raced.map(r=>r.status).sort(),[200,409]);
  const sixth=raced[0].status===200?accounts[5]:accounts[6],outsider=raced[0].status===200?accounts[6]:accounts[5],players=[...accounts.slice(0,5),sixth];
  room=await read();assert.equal(room.names.length,6);assert.ok(room.ready.every(r=>!r));
  assert.equal((await call(path,{type:'join'},outsider)).status,409);
  assert.equal((await call(path,undefined,outsider)).status,403);
  for(let i=0;i<6;i++){
    const listed=await call('rooms',undefined,players[i]);assert.ok(listed.body.rooms.some(r=>r.code===room.code));
  }
  await Promise.all(players.map(a=>send(a,'ready',{ready:true})));
  room=await read();assert.equal(room.status,'playing');
  assert.equal((await call(`${path}?version=${room.version}`,undefined,host)).body.unchanged,true);
  const raw=await store.get('rooms',{code:room.code}),state=JSON.parse(raw.state);
  assert.equal(state.game.roles.filter(r=>r==='traitor').length,2);
  for(let i=0;i<6;i++){
    const s=(await read(players[i])).gameState;
    assert.equal(s.role,state.game.roles[i]);assert.equal(s.roles,undefined);assert.equal(s.votes,undefined);assert.equal(s.actions,undefined);
    assert.equal(s.allies.length,s.role==='traitor'?2:0);
  }
  const broadcast=async()=>{const r=await call(`broadcast/${path}`,undefined,viewer);assert.equal(r.status,200);return r.body.room;};
  for(const field of ['role','roles','allies','votes','actions','voted','acted'])assert.equal((await broadcast()).gameState[field],undefined);
  assert.equal((await call(path,{type:'move',version:room.version,action:{type:'team',team:[0,1]}},viewer)).status,403);
  const expireDiscussion=async()=>{
    const row=await store.get('rooms',{code:room.code}),state=JSON.parse(row.state);state.game.deadline=Date.now()-1;
    await store.update('rooms',{code:room.code},{state:JSON.stringify(state),deadline_at:new Date(state.game.deadline).toISOString()});
    assert.equal((await read()).gameState.phase,'vote');
  };
  for(let mission=0;mission<3;mission++){
    room=await read();const s=room.gameState,team=Array.from({length:s.sizes[mission]},(_,i)=>i);
    await send(players[s.leader],'move',{action:{type:'team',team}});
    room=await read();assert.equal(room.gameState.phase,'discussion');
    assert.equal((await call(path,{type:'move',version:room.version,action:{type:'vote',approve:true}},players[0])).status,400);
    await expireDiscussion();
    await send(players[0],'move',{action:{type:'vote',approve:false}});
    const partial=await broadcast();assert.equal(partial.gameState.voteCount,1);assert.equal(partial.gameState.history.length,mission);
    const v=(await read(players[0])).version;
    assert.equal((await call(path,{type:'move',version:v,action:{type:'vote',approve:true}},players[0])).status,400);
    await Promise.all(players.slice(1).map(a=>send(a,'move',{action:{type:'vote',approve:true}})));
    room=await read();assert.equal(room.gameState.phase,'mission');assert.deepEqual(room.gameState.history.at(-1).votes,[false,true,true,true,true,true]);
    await Promise.all(team.map(i=>send(players[i],'move',{action:{type:'mission',sabotage:false}})));
    room=await read();assert.equal(room.gameState.successes,mission+1);assert.equal(room.gameState.history.at(-1).sabotages,0);
    if(mission<2)await send(players[room.gameState.leader],'move',{action:{type:'next'}});
  }
  room=await read();assert.equal(room.status,'finished');assert.equal(room.gameState.winner,'agent');assert.equal(room.gameState.roles.length,6);assert.equal((await broadcast()).gameState.roles.length,6);
  assert.equal((await store.list('matches',{game:'traitor'})).length,1);
  for(let i=0;i<6;i++){
    const profile=(await call('avatar',undefined,players[i])).body.profile;
    assert.equal(profile.coins,room.gameState.roles[i]==='agent'?30:0);
    assert.equal((await call('stats',undefined,players[i])).body.me.played,0);
  }
  assert.equal((await call('matches',{game:'traitor',mode:'record'},host)).status,400);
  assert.equal((await call(path,{type:'rematch',version:room.version},players[1])).status,403);
  await send(host,'rematch');room=await read();assert.equal(room.status,'waiting');assert.equal(room.gameState,null);assert.ok(room.ready.every(r=>!r));
  assert.equal((await store.list('matches',{game:'traitor'})).length,1);
  // Sixth seat also counts for account role-change protection and approval checks.
  assert.equal((await call('admin/users',{id:sixth.id,role:'broadcast'},admin)).status,409);
  await store.update('users',{id:sixth.id},{status:'suspended'});
  room=await read();assert.equal((await call(path,{type:'ready',version:room.version,ready:true},host)).status,403);
  await store.update('users',{id:sixth.id},{status:'approved'});
  await send(sixth,'leave');room=await read();assert.equal(room.names.length,5);
  await Promise.all(players.slice(0,5).map(a=>send(a,'ready',{ready:true})));
  assert.equal((await read()).status,'playing');
  await send(players[4],'leave');room=await read();assert.equal(room.status,'finished');assert.equal(room.gameState.winner,null);assert.equal(room.gameState.roles,undefined);
  await send(host,'rematch');await send(host,'leave');assert.equal((await read(players[1])).status,'closed');
});
