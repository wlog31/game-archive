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
