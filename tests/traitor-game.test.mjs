import test from 'node:test';
import assert from 'node:assert/strict';
import {createTraitorGame,moveTraitorGame,expireTraitorGame,traitorView,DISCUSSION_MS} from '../server/traitor-game.js';
import {traitorBoard} from '../public/traitor.js';

const propose=(g,team,now=0)=>{moveTraitorGame(g,g.leader,{type:'team',team},now);expireTraitorGame(g,now+DISCUSSION_MS);};
const approve=(g,yes=true)=>{for(let i=0;i<g.count;i++)moveTraitorGame(g,i,{type:'vote',approve:yes},100_000);};
const complete=(g,sabotage=false)=>{for(const seat of [...g.team])moveTraitorGame(g,seat,{type:'mission',sabotage:sabotage&&g.roles[seat]==='traitor'},110_000);};

test('roles, team limits, discussion deadline and pending secrets are server controlled',()=>{
  for(const n of [5,6]){
    const g=createTraitorGame(n,0),agent=g.roles.indexOf('agent'),traitor=g.roles.indexOf('traitor');
    assert.equal(g.roles.filter(r=>r==='traitor').length,2);
    assert.throws(()=>moveTraitorGame(g,(g.leader+1)%n,{type:'team',team:[0,1]},0));
    assert.throws(()=>moveTraitorGame(g,g.leader,{type:'team',team:[0,0]},0));
    assert.throws(()=>moveTraitorGame(g,g.leader,{type:'team',team:[0,99]},0));
    moveTraitorGame(g,g.leader,{type:'team',team:[0,1]},0);
    const deadline=g.deadline;
    moveTraitorGame(g,g.leader,{type:'team',team:[1,2]},10_000);
    assert.equal(g.deadline,deadline);assert.equal(expireTraitorGame(g,89_999),false);
    assert.throws(()=>moveTraitorGame(g,agent,{type:'vote',approve:true},10_000));
    expireTraitorGame(g,90_000);assert.equal(g.phase,'vote');
    moveTraitorGame(g,traitor,{type:'vote',approve:false},91_000);
    for(const seat of [null,agent,traitor]) {
      const v=traitorView(g,seat);
      assert.equal(v.votes,undefined);assert.equal(v.actions,undefined);assert.equal(v.roles,undefined);assert.deepEqual(v.history,[]);assert.equal(v.voteCount,1);
      if(seat===null){assert.equal(v.role,undefined);assert.equal(v.allies,undefined);}
    }
    assert.deepEqual(traitorView(g,agent).allies,[]);assert.equal(traitorView(g,traitor).allies.length,2);
    assert.throws(()=>moveTraitorGame(g,traitor,{type:'vote',approve:true}));
  }
});

test('tie rejects, five consecutive rejections win, approval resets rejection counter',()=>{
  const g=createTraitorGame(6,0);
  propose(g,[0,1]);for(let i=0;i<6;i++)moveTraitorGame(g,i,{type:'vote',approve:i<3});
  assert.equal(g.rejections,1);assert.equal(g.history[0].approved,false);
  propose(g,[0,1]);approve(g);assert.equal(g.rejections,0);
  complete(g);moveTraitorGame(g,g.leader,{type:'next'});
  for(let i=0;i<5;i++){propose(g,[0,1,2]);approve(g,false);}
  assert.equal(g.winner,'traitor');assert.equal(g.phase,'ended');assert.equal(traitorView(g).roles.length,6);
});

test('agent cannot sabotage, nonparticipants cannot act, only aggregate sabotage is retained',()=>{
  const g=createTraitorGame(5,0),agent=g.roles.indexOf('agent'),traitor=g.roles.indexOf('traitor');
  propose(g,[agent,traitor]);approve(g);
  assert.throws(()=>moveTraitorGame(g,agent,{type:'mission',sabotage:true}));
  assert.throws(()=>moveTraitorGame(g,[0,1,2,3,4].find(i=>!g.team.includes(i)),{type:'mission',sabotage:false}));
  moveTraitorGame(g,traitor,{type:'mission',sabotage:true});
  assert.equal(traitorView(g,agent).actionCount,1);assert.equal(traitorView(g,agent).actions,undefined);
  assert.throws(()=>moveTraitorGame(g,traitor,{type:'mission',sabotage:false}));
  moveTraitorGame(g,agent,{type:'mission',sabotage:false});
  assert.equal(g.history.at(-1).sabotages,1);assert.equal(g.failures,1);assert.ok(g.actions.every(a=>a===null));
});

test('three successes or failures end play and cancelled timeouts never assign a winner',()=>{
  for(const sabotage of [false,true]){
    const g=createTraitorGame(6,0),traitors=g.roles.flatMap((r,i)=>r==='traitor'?[i]:[]),agents=g.roles.flatMap((r,i)=>r==='agent'?[i]:[]);
    for(let mission=0;mission<3;mission++){
      const team=(sabotage?[traitors[0],...agents]:agents).slice(0,[2,3,4][mission]);
      propose(g,team);approve(g);complete(g,sabotage);
      if(mission<2){assert.equal(g.phase,'result');moveTraitorGame(g,g.leader,{type:'next'});}
    }
    assert.equal(g.winner,sabotage?'traitor':'agent');assert.equal(g.phase,'ended');assert.equal(g.deadline,null);
    assert.throws(()=>moveTraitorGame(g,0,{type:'next'}));
  }
  const g=createTraitorGame(5,0);expireTraitorGame(g,600_000);assert.equal(g.phase,'ended');assert.equal(g.winner,null);assert.equal(traitorView(g).roles,undefined);
});

test('public screen contains no private role or participant controls and escapes names',()=>{
  const g=createTraitorGame(5,0),room={names:['<script>bad()</script>','민수','지수','서연','하늘'],status:'playing',spectator:true,seat:null};
  g.leader=0;
  const check=()=>{
    const html=traitorBoard({...room,gameState:traitorView(g)});
    assert.doesNotMatch(html,/<script>|data-request|내 역할 확인|당신은|data-traitor-action|id="traitor-team"/);
    assert.match(html,/&lt;script&gt;/);
  };
  check();moveTraitorGame(g,0,{type:'team',team:[0,1]},0);check();
  expireTraitorGame(g,90_000);check();approve(g);check();complete(g);check();
  const privateRoom={...room,seat:0,spectator:false,gameState:traitorView(g,0)};
  assert.doesNotMatch(traitorBoard(privateRoom),/당신은/);
  assert.match(traitorBoard(privateRoom,{traitorRole:true}),/당신은/);
});
