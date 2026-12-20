import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {randomUUID} from 'node:crypto';
import {resolve} from 'node:path';
process.env.ARCADE_DB=resolve(`test-results/splendor-${randomUUID()}.sqlite`);
const {handler}=await import('../server/handler.js');
const {store}=await import('../server/store.js');
const {hashPassword}=await import('../server/security.js');
if(process.env.ARCADE_FIREBASE_TEST==='1')test.after(async()=>{const {firebaseRequest}=await import('../server/firebase-store.js');await firebaseRequest('',{method:'DELETE'});});

test('2–4 authenticated players ready, resume, race safely, project public research boards, finish and receive one result each',async t=>{
  const server=createServer(handler);await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>server.close());
  const base=`http://127.0.0.1:${server.address().port}/api/`;
  const call=async(path,data,account)=>{const response=await fetch(base+path,{method:data===undefined?'GET':'POST',headers:{...(account?{Cookie:account.cookie}:{}),...(data===undefined?{}:{'Content-Type':'application/json'})},...(data===undefined?{}:{body:JSON.stringify(data)})});return {status:response.status,body:await response.json(),cookie:response.headers.get('set-cookie')?.split(';')[0]};};
  const accounts=[],password_hash=await hashPassword('splendor-test-123');
  for(let i=0;i<7;i++){const nickname=`보석${i}`,id=randomUUID(),role=i===6?'admin':i===5?'broadcast':'player';await store.insert('users',{id,nickname,nickname_key:nickname,password_hash,role,status:'approved',created_at:new Date().toISOString()});accounts.push({id,cookie:(await call('login',{nickname,password:'splendor-test-123'})).cookie});}
  const host=accounts[0],outsider=accounts[4],viewer=accounts[5],admin=accounts[6];
  assert.equal((await call('rooms',{game:'splendor'},viewer)).status,403);
  assert.equal((await call('rooms',{game:'splendor',options:{players:5}},host)).status,400);
  assert.equal((await call('matches',{game:'splendor',mode:'record'},host)).status,400);
  for(const count of [2,3,4]){
    let room=(await call('rooms',{game:'splendor',options:{players:count}},host)).body.room;const path=`rooms/${room.code}`;
    const read=async(account=host)=>{const r=await call(path,undefined,account);assert.equal(r.status,200,JSON.stringify(r.body));return r.body.room;};
    const send=async(account,type,data={})=>{for(let tries=0;tries<8;tries++){const current=await read(account),r=await call(path,{type,version:current.version,...data},account);if(r.status===409)continue;assert.equal(r.status,200,JSON.stringify(r.body));return r.body;}assert.fail('too many conflicts');};
    assert.equal((await call(path,undefined,outsider)).status,403);
    await send(host,'ready',{ready:true});
    for(let i=1;i<count;i++)assert.equal((await call(path,{type:'join'},accounts[i])).status,200);
    room=await read();assert.ok(room.ready.every(r=>!r));
    assert.equal((await call(path,{type:'join'},outsider)).status,409);
    assert.equal((await call(path,{type:'settings',version:room.version,options:{players:count}},accounts[1])).status,403);
    if(count>2)assert.equal((await call(path,{type:'settings',version:room.version,options:{players:2}},host)).status,400);
    for(let i=0;i<count;i++)assert.ok((await call('rooms',undefined,accounts[i])).body.rooms.some(r=>r.code===room.code));
    await Promise.all(accounts.slice(0,count).map(a=>send(a,'ready',{ready:true})));
    room=await read();assert.equal(room.status,'playing');assert.equal(room.gameState.players.length,count);assert.equal((await call(`${path}?version=${room.version}`,undefined,host)).body.unchanged,true);
    assert.equal((await call('admin/users',{id:accounts[count-1].id,role:'broadcast'},admin)).status,409);
    assert.equal((await call(path,{type:'join'},outsider)).status,409);
    let turn=room.gameState.turn;
    assert.equal((await call(path,{type:'move',version:room.version,action:{type:'collect',resources:[1,1,0]}},accounts[(turn+1)%count])).status,400);
    const raced=await Promise.all([call(path,{type:'move',version:room.version,action:{type:'collect',resources:[0,1,1]}},accounts[turn]),call(path,{type:'move',version:room.version,action:{type:'collect',resources:[1,0,1]}},accounts[turn])]);
    assert.deepEqual(raced.map(r=>r.status).sort(),[200,409]);
    const own=await read(accounts[turn]),peer=await read(accounts[(turn+1)%count]);
    assert.deepEqual(own.gameState.players[turn].resources,peer.gameState.players[turn].resources);assert.equal(peer.gameState.deck,undefined);
    const broadcast=await call(`broadcast/${path}`,undefined,viewer);assert.equal(broadcast.status,200);assert.equal(broadcast.body.room.gameState.deck,undefined);assert.equal(broadcast.body.room.gameState.projectDeck,undefined);
    assert.equal((await call(path,{type:'move',version:peer.version,action:{type:'collect',resources:[1,1,0]}},viewer)).status,403);
    assert.equal((await call('stats?game=splendor',undefined,accounts[count-1])).body.me.played,0);
    // Set a near-finish public position, then complete the last round through real API moves.
    const raw=await store.get('rooms',{code:room.code}),state=JSON.parse(raw.state),winner=count-1;
    state.game.turn=winner;state.game.first=winner;state.game.phase='action';state.game.players.forEach(p=>p.turns=7);state.game.players[winner].points=20;
    await store.update('rooms',{code:room.code},{state:JSON.stringify(state)});
    await send(accounts[winner],'move',{action:{type:'collect',resources:[1,1,0]}});
    for(let i=1;i<count;i++){room=await read();assert.equal(room.status,'playing');await send(accounts[room.gameState.turn],'move',{action:{type:'collect',resources:[1,1,0]}});}
    room=await read();assert.equal(room.status,'finished');assert.deepEqual(room.gameState.winners,[winner]);assert.equal(room.gameState.ranks[winner],1);
    assert.equal((await store.list('matches',{game:'splendor'})).length,count-1);
    const record=await store.get('matches',{id:raw.match_id});assert.equal(JSON.parse(record.settings).results.length,count);
    assert.equal((await call(`matches/${raw.match_id}`,{outcome:'win',score:999},host)).status,403);
    for(let i=0;i<count;i++){
      const stats=(await call('stats?game=splendor&mode=duel',undefined,accounts[i])).body;
      assert.equal(stats.me.played,count===2?1:count===3?(i<2?2:1):i<2?3:i===2?2:1);
      assert.equal(stats.recent[0].rank,room.gameState.ranks[i]);assert.equal(stats.recent[0].outcome,i===winner?'win':'loss');assert.equal(stats.h2h.length,Math.max(count-1,count===2?1:count===3?2:3));
      const coins=(await call('avatar',undefined,accounts[i])).body.profile.coins;
      assert.equal(coins,i>0&&i<=winner?30:0);
    }
    await read();await read();assert.equal((await store.list('matches',{id:raw.match_id})).length,1);
    assert.equal((await call(path,{type:'rematch',version:room.version},accounts[1])).status,403);
    await send(host,'rematch');room=await read();assert.equal(room.status,'waiting');assert.equal(room.gameState,null);assert.ok(room.ready.every(r=>!r));
    await send(host,'leave');assert.equal((await read(accounts[1])).status,'closed');
  }
});

test('non-turn forfeits keep deadline, turn timeouts advance fairly, and final survivor gets a single reward',async t=>{
  // Direct room handler/store calls exercise deadline transitions without sharing login rate limits.
  const {handleRooms,handleBroadcast}=await import('../server/rooms.js');
  const players=await Promise.all([0,1,2,3].map(async i=>{const id=randomUUID(),user={id,nickname:`시간${i}`,nickname_key:`시간${id}`,password_hash:'unused',role:'player',status:'approved',created_at:new Date().toISOString()};await store.insert('users',user);return user;}));
  const req={headers:{},socket:{remoteAddress:'timeout-fixture'}};
  const request=(path,user,input,method='POST')=>handleRooms({path,user,input,method,req,url:new URL(`http://localhost${path}`)});
  let room=(await request('/api/rooms',players[0],{game:'splendor',options:{players:4}})).room;const path=`/api/rooms/${room.code}`;
  for(const p of players.slice(1))room=(await request(path,p,{type:'join'})).room;
  for(const p of players)room=(await request(path,p,{type:'ready',ready:true,version:room.version})).room;
  const turn=room.gameState.turn,other=(turn+1)%4;
  await store.update('users',{id:players[other].id},{status:'suspended'});
  await assert.rejects(()=>request(path,players[turn],{type:'move',version:room.version,action:{type:'collect',resources:[1,1,0]}}),e=>e.status===403);
  await store.update('users',{id:players[other].id},{status:'approved'});
  const deadline=room.deadline;
  await request(path,players[other],{type:'leave',version:room.version});
  room=(await request(path,players[0],{},'GET')).room;assert.equal(room.deadline,deadline);assert.equal(room.gameState.turn,turn);assert.equal(room.gameState.players[other].active,false);
  await assert.rejects(()=>request(path,players[other],{type:'move',version:room.version,action:{type:'collect',resources:[1,1,0]}}),e=>e.status===400);
  await store.update('rooms',{code:room.code},{deadline_at:new Date(Date.now()-1).toISOString()});
  room=(await request(path,players[0],{},'GET')).room;assert.equal(room.gameState.players[turn].active,false);assert.equal(room.status,'playing');assert.notEqual(room.gameState.turn,other);
  const active=room.gameState.players.map((p,i)=>p.active?i:-1).filter(i=>i>=0),loser=active[0],winner=active[1];
  await request(path,players[loser],{type:'leave',version:room.version});room=(await request(path,players[winner],{},'GET')).room;
  assert.equal(room.status,'finished');assert.deepEqual(room.gameState.winners,[winner]);
  const matches=await store.list('matches',{game:'splendor'}),match=matches.find(m=>JSON.parse(m.settings).room===room.code);assert.ok(match);
  const {matchReward}=await import('../server/economy.js');assert.equal(matchReward(match,players[winner].id),30);assert.equal(matchReward(match,players[loser].id),0);
  const watch=await handleBroadcast({path:`/api/broadcast/rooms/${room.code}`,method:'GET',url:new URL('http://localhost'),user:{role:'broadcast'}});assert.equal(watch.room.gameState.deck,undefined);
  await assert.rejects(()=>request(path,players[winner],{type:'move',version:room.version,action:{type:'collect',resources:[1,1,0]}}),e=>e.status===400);
});
