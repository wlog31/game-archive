import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {resolve} from 'node:path';
process.env.ARCADE_DB=resolve('test-results/rules-'+randomUUID()+'.sqlite');
const {store}=await import('../server/store.js');
const {retireLegacyRoom}=await import('../server/rules-editions.js');
const {handleRooms}=await import('../server/rooms.js');
const {statistics}=await import('../server/stats.js');
const {matchReward}=await import('../server/economy.js');
const now=new Date().toISOString();
test('retiring incompatible live rooms preserves completed records, accounts, sessions, profiles and earned rewards',async()=>{
 const id=randomUUID(),user={id,nickname:'보존확인',nickname_key:id,password_hash:'unchanged-hash',role:'player',status:'approved',created_at:now};
 await store.insert('users',user);
 await store.insert('profiles',{id,state:JSON.stringify({owned:['glasses-round'],spent:7,equipped:{body:'scholar-leon'}})});
 const session={id:randomUUID(),user_id:id,expires_at:new Date(Date.now()+86400000).toISOString()};await store.insert('sessions',session);
 const finished={id:randomUUID(),game:'cant-stop',mode:'ai',player1:id,player2:null,status:'finished',outcome:'win',score:3,created_at:now,finished_at:now,settings:JSON.stringify([{key:'type1',value:'hard'}])};
 await store.insert('matches',finished);
 const before=await Promise.all(['users','sessions','profiles','matches'].map(t=>store.list(t)));
 for(const [index,game] of ['cant-stop','splendor'].entries()){
  const match={...finished,id:randomUUID(),game,status:'playing',outcome:null,score:null,finished_at:null,settings:'{}'};await store.insert('matches',match);
  const room={id:randomUUID(),code:['ABCD23','ABCD24'][index],game,host_id:id,guest_id:null,names:'["보존확인"]',options:'{}',avatars:'[0,1]',host_ready:1,guest_ready:1,status:'playing',version:3,state:JSON.stringify(game==='cant-stop'?{data:{phase:'roll'},winner:null}:{players:[{id,name:user.nickname}],game:{phase:'action'}}),match_id:match.id,created_at:now,updated_at:now,expires_at:new Date(Date.now()+86400000).toISOString(),deadline_at:now};
  await store.insert('rooms',room);
  // Room listing retires old games, so they do not occupy new-room quota.
  const result=await handleRooms({path:'/api/rooms',method:'GET',input:{},url:new URL('http://localhost/api/rooms'),user,req:{headers:{}}});
  assert.ok(!result.rooms.some(r=>r.code===room.code));
  const closed=await store.get('rooms',{code:room.code});assert.equal(closed.status,'closed');assert.equal(closed.version,4);assert.equal(closed.state,room.state);
  assert.deepEqual(await retireLegacyRoom(closed),closed);
  const abandoned=await store.get('matches',{id:match.id});assert.equal(abandoned.status,'abandoned');assert.equal(abandoned.outcome,null);assert.equal(matchReward(abandoned,id),0);
 }
 const after=await Promise.all(['users','sessions','profiles'].map(t=>store.list(t)));
 assert.deepEqual(after,before.slice(0,3));assert.deepEqual(await store.get('matches',{id:finished.id}),before[3][0]);
 assert.equal(statistics([user],[finished])[0].wins,1);assert.equal(matchReward(finished,id),30);
});
test('new live rooms and any completed legacy room are left untouched',async()=>{
 for(const game of ['splendor','cant-stop']){
  const modern={game,status:'playing',state:JSON.stringify(game==='splendor'?{game:{rulesVersion:2}}:{data:{rulesVersion:2}})};
  assert.equal(await retireLegacyRoom(modern),modern);
  const completed={game,status:'finished',state:'{}'};assert.equal(await retireLegacyRoom(completed),completed);
 }
});
