import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,gameView} from '../public/games/items/splendor/engine.js';
import {splendorBoard,remainingTime} from '../public/splendor.js';
import {broadcastBoard} from '../public/broadcast.js';
const names=['연구원 <script>alert(1)</script>','둘째','셋째','넷째'];
const room=(g,seat=0)=>({code:'ABC234',game:'splendor',names:names.slice(0,g?.players.length??4),options:{players:4},ready:[false,false,false,false],seat,spectator:seat===null,status:g?.phase==='ended'?'finished':g?'playing':'waiting',version:1,gameState:g?gameView(g):null});
test('research waiting, player and public screens show new rules and escape names',()=>{
 const wait=splendorBoard(room(null));assert.ok(wait.includes('별빛 연구소 게임 규칙'));assert.ok(wait.includes('id="sp-ready"'));assert.ok(!wait.includes('<script>'));
 const g=createGame(4),own=splendorBoard(room(g,0)),peer=splendorBoard(room(g,1)),watch=broadcastBoard(room(g,null));
 assert.ok(own.includes('id="lab-collect"'));assert.ok(own.includes('공개 설계도'));assert.ok(own.includes('공개 연구 과제'));assert.ok(!peer.includes('id="lab-collect"'));
 assert.ok(!watch.includes('data-lab-action'));assert.ok(!watch.includes('<form'));assert.ok(!watch.includes('<script>'));assert.ok(!broadcastBoard(room(null,null)).includes('id="sp-ready"'));
});
test('equipment replacement, conversion, shared winners and legacy boards render safely',()=>{
 const g=createGame(4);g.players[0].equipment=['converter-0-0','lab-0-0','lab-1-0','lab-2-0'];
 const own=splendorBoard(room(g));assert.ok(own.includes('교체'));assert.ok(own.includes('변환 장비 가동'));
 g.phase='ended';g.winners=[2,3];g.ranks=[3,4,1,1];
 assert.ok(splendorBoard(room(g,3)).includes('셋째 · 넷째 공동 승리'));assert.ok(splendorBoard(room(g,3)).includes('승리 보상 +30코인'));assert.ok(!broadcastBoard(room(g,null)).includes('승리 보상'));
 const r=room(g);r.gameState={legacy:true,reason:'이전 규칙'};
 assert.ok(splendorBoard(r).includes('보존된 전적'));assert.ok(!splendorBoard(r).includes('undefined'));
});

test('live player screens show the turn deadline; finished and broadcast views do not duplicate clocks',()=>{
 const g=createGame(2),r=room(g);r.deadline='2030-01-01T00:10:00.000Z';
 assert.ok(splendorBoard(r).includes('id="turn-deadline"'));assert.ok(splendorBoard(r).includes('남은 차례 시간'));
 assert.ok(!splendorBoard({...r,spectator:true,seat:null}).includes('id="turn-deadline"'));
 g.phase='ended';g.winners=[0];g.ranks=[1,2];assert.ok(!splendorBoard({...room(g),deadline:r.deadline}).includes('id="turn-deadline"'));
 const now=Date.parse('2030-01-01T00:00:00.000Z');
 assert.equal(remainingTime('2030-01-01T00:10:00.000Z',now),'10:00');
 assert.equal(remainingTime('2030-01-01T00:00:01.100Z',now),'0:02');
 assert.equal(remainingTime('2029-12-31T23:59:59.000Z',now),'0:00');assert.equal(remainingTime('invalid',now),'--:--');
});
