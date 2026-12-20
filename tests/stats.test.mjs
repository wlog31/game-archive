import test from 'node:test';
import assert from 'node:assert/strict';
import {statistics} from '../server/stats.js';
test('inactive players do not consume ranks, and opponent outcomes are reversed',()=>{
 const users=[{id:'a',nickname:'가',status:'approved'},{id:'b',nickname:'나',status:'approved'},{id:'c',nickname:'다',status:'approved'}];
 const rows=[{status:'finished',game:'black-white',mode:'duel',player1:'b',player2:'c',outcome:'loss'}];
 const stats=statistics(users,rows);
 assert.equal(stats.find(s=>s.id==='a').rank,null);
 assert.equal(stats.find(s=>s.id==='b').rank,2);
 assert.equal(stats.find(s=>s.id==='c').rank,1);
 assert.equal(stats.find(s=>s.id==='c').wins,1);
 assert.equal(statistics(users,rows,'dots-boxes').every(s=>s.played===0),true);
});

test('a four-player match counts once for all seats and shared winners both receive a win',async()=>{
 const {matchReward}=await import('../server/economy.js');
 const users=['a','b','c','d'].map(id=>({id,nickname:id,status:'approved'}));
 const match={id:'multi',game:'splendor',mode:'duel',player1:'a',player2:null,status:'finished',outcome:'loss',settings:JSON.stringify({online:true,results:users.map((u,i)=>({id:u.id,name:u.nickname,score:i<2?7:15,rank:i<2?3:1,outcome:i<2?'loss':'win'}))})};
 const stats=statistics(users,[match]);
 for(const row of stats){assert.equal(row.played,1);assert.equal(row.wins,['c','d'].includes(row.id)?1:0);assert.equal(row.draws,0);assert.equal(matchReward(match,row.id),row.wins?30:0);}
 assert.equal(matchReward({...match,status:'playing'},'d'),0);assert.equal(matchReward(match,'outsider'),0);
});
