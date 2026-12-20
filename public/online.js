import {lobbyState,refreshLobby} from './social.js';
import {avatarMarkup} from './avatar.js';
import {art} from './art.js';
import {orbitBoard} from './games/items/cant-stop/view.js';
import {traitorBoard,bindTraitor} from './traitor.js';
import {splendorBoard,bindSplendor} from './splendor.js';
import {FAMILIES,UNITS,makeFn,sampleCurve} from './games/items/graph-territory/engine.js';
import {COLORS} from './games/items/code-breaker/engine.js';
import {FLEET} from './games/items/battleship/engine.js';
import {LEVELS,formatPoly} from './games/items/function-blackbox/engine.js';
import {RANGES,RECOMMENDED_ROWS,AXES,fbLabel,formatPoint} from './games/items/coord-baseball/engine.js';
const ids=['splendor','traitor','black-white','ultimate-ttt','dots-boxes','cant-stop','hidden-square','battleship','graph-territory','code-breaker','function-blackbox','coord-baseball'];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rulesCache=new Map();
const disabled=condition=>condition?'disabled':'';
const choice=(key,label,values,value)=>`<label>${label}<select data-option="${key}">${values.map(([v,text])=>`<option value="${v}" ${String(v)===String(value)?'selected':''}>${text}</option>`).join('')}</select></label>`;
function settings(id,o){
 const first=choice('first','선공',[[0,'방장 먼저'],[1,'상대 먼저'],['random','무작위']],o.first);
 if(id==='ultimate-ttt')return '<p class="muted">방장은 X, 입장한 플레이어는 O로 대결합니다. X가 먼저 둡니다.</p>';
 if(id==='dots-boxes'||id==='hidden-square')return first+choice('size','판 크기',(id==='dots-boxes'?[3,4,5,6]:[5,6,7,8]).map(n=>[n,`${n} × ${n}`]),o.size);
 if(id==='graph-territory')return first+choice('unit','함수 단원',Object.entries(UNITS).map(([k,v])=>[k,v.label]),o.unit)+choice('rounds','라운드',[3,5,8].map(n=>[n,`${n}라운드`]),o.rounds)+choice('obstacles','장애물',[4,8,12].map(n=>[n,`${n}개`]),o.obstacles)+choice('bonus','교점 보너스',[[true,'사용'],[false,'사용 안 함']],o.bonus);
 if(id==='battleship')return first+choice('board','바다',[['q1','0~9 · 10 × 10'],['center','−5~5 · 11 × 11']],o.board)+['laser','sonar'].map((key,i)=>choice(key,i?'탐지기':'그래프 레이저',[0,2,3,5].map(n=>[n,`${n}회`]),o[key])).join('')+'<p class="muted">각자 10번의 작전 후 명중한 배 칸 수가 많으면 승리, 같으면 무승부입니다. 레이저와 탐지기도 각각 1번을 사용합니다.</p>';
 if(id==='code-breaker')return first+choice('colors','색 수',[4,5,6,7,8].map(n=>[n,`${n}가지`]),o.colors)+choice('pegs','코드 길이',[3,4,5].map(n=>[n,`${n}칸`]),o.pegs)+choice('rows','추측 기회',[8,10,12].map(n=>[n,`${n}회`]),o.rows)+choice('rounds','라운드 수',[1,2,3].map(n=>[n,`${n}라운드`]),o.rounds)+choice('dup','색 중복',[[true,'허용'],[false,'허용 안 함']],o.dup);
 if(id==='coord-baseball')return first+choice('dim','좌표 공간',[[2,'평면 (x, y)'],[3,'공간 (x, y, z)']],o.dim)+choice('range','성분 범위',Object.entries(RANGES).map(([k,r])=>[k,r.label]),o.range)+choice('rows','최대 추측 횟수',[['auto',`권장 (${RECOMMENDED_ROWS[o.dim]?.[o.range]??8}번)`],...[6,7,8,9,10,11,12,13,15].map(n=>[n,`${n}번`])],o.rows)+'<p class="muted">각자 상대가 맞힐 점을 숨기고 번갈아 부릅니다. 선공이 맞혀도 후공에게 같은 횟수의 기회가 있고, 같은 횟수로 맞히면 무승부입니다.</p>';
 if(id==='function-blackbox')return choice('level','숨은 함수',Object.entries(LEVELS).map(([k,v])=>[k,v.label]),o.level)+choice('range','계수 범위',[[5,'−5~5'],[9,'−9~9']],o.range)+'<p class="muted">서버가 같은 함수를 출제합니다. 각자 풀이를 마친 뒤 비용을 비교합니다.</p>';
 return first;
}

export function mountOnline({root,api,user,catalog,toast,auth,onFinished,gameId,code}) {
 let disposed=false,timer,room=null,busy=false,errorCount=0,lastSync=Date.now(),rendered=-1,terminalError=false,leaving=false;
 let finishedVersion=-1;
 let draft={},pins=[],pinCursor=0,fleetDraft=FLEET.map((s,i)=>({x:0,y:i,dir:'h'}));
 const game=id=>catalog.find(g=>g.id===id);
 function stop(){disposed=true;clearTimeout(timer);clearInterval(tick);}
 function gate(){root.innerHTML='<div class="empty-state"><h2>온라인 대전에 로그인해 주세요</h2><p>각 기기에서 관리자 승인을 받은 자기 계정으로 접속합니다.</p><button class="btn lime" id="online-login">로그인</button></div>';root.querySelector('#online-login').onclick=auth;}
 function showError(error){root.innerHTML=`<div class="empty-state"><h2>온라인 방에 연결할 수 없어요</h2><p>${esc(error.message)}</p><a class="btn lime" href="#online">방 만들기·입장으로</a></div>`;}
 async function enterRoom(target){
  for(let attempt=0;attempt<6;attempt++)try{return await api(`rooms/${target}`,{type:'join'});}catch(e){
   if(e.status!==409||e.message!=='방 상태가 바뀌었습니다. 다시 시도해 주세요.'||attempt===5)throw e;
  }
 }
 async function gateway(){
  root.innerHTML=`<section class="page-heading"><p class="eyebrow">PLAY TOGETHER, ANYWHERE</p><h1>각자의 화면에서,<br>함께하는 한 판.</h1><p class="muted">접속 중인 플레이어를 초대하거나, 게임과 방장을 보고 도전하세요. 별빛 연구소는 2~4명, 배신자의 작전은 5~6명이 초대 링크로 참여합니다.</p></section><div class="online-entry"><section class="online-panel"><span class="online-section-label">CREATE A ROOM</span><h2>친구를 초대해 볼까요?</h2><form id="create-room"><label>플레이할 게임<select name="game">${ids.map(id=>`<option value="${id}" ${id===gameId?'selected':''}>${game(id)?.title}</option>`).join('')}</select></label><div id="entry-art">${art(gameId||ids[0])}</div><button class="btn lime" type="submit">방 만들기</button><p class="form-error" role="alert"></p></form></section><section class="online-panel"><span class="online-section-label">FIND A CHALLENGE</span><h2>도전할 방 찾기</h2><label>게임별 보기<select id="room-filter"><option value="">모든 일대일 게임</option>${ids.filter(id=>!['traitor','splendor'].includes(id)).map(id=>`<option value="${id}" ${id===gameId?'selected':''}>${esc(game(id)?.title)}</option>`).join('')}</select></label><button class="text-button" id="lobby-refresh">목록 새로고침</button><p class="muted small">접속 중인 방장이 상대를 기다리는 방입니다. 목록은 자동으로 갱신됩니다.</p><div id="public-rooms" aria-live="polite">방 목록을 불러오는 중…</div></section></div><section class="record-panel online-recent"><h2>내가 참여한 방</h2><div id="my-rooms" class="muted">방 목록을 불러오는 중…</div></section>`;
  root.querySelector('#create-room select').onchange=e=>root.querySelector('#entry-art').innerHTML=art(e.target.value);
  root.querySelector('#create-room').onsubmit=async e=>{e.preventDefault();const form=e.target,b=form.querySelector('button');b.disabled=true;try{const data=await api('rooms',{game:new FormData(form).get('game')});if(!disposed)location.hash=`room/${data.room.code}`;}catch(err){form.querySelector('.form-error').textContent=err.message;}finally{b.disabled=false;}};
  root.querySelector('#room-filter').onchange=()=>drawLobby(lobbyState());
  root.querySelector('#lobby-refresh').onclick=refreshLobby;
  drawLobby(lobbyState());refreshLobby();
  try{const data=await api('rooms');if(disposed)return;root.querySelector('#my-rooms').innerHTML=data.rooms.length?data.rooms.map(r=>`<a href="#room/${r.code}" class="my-room"><div><b>${esc(game(r.game)?.title)}</b><p>${r.names.filter(Boolean).map(esc).join(' · ')}</p></div><span>${{waiting:'준비실',playing:'대전 중',finished:'종료'}[r.status]}</span></a>`).join(''):'아직 참여한 방이 없습니다. 첫 대결을 만들어 보세요.';}catch(e){if(!disposed)root.querySelector('#my-rooms').textContent=e.message;}
 }
 function drawLobby(data){
  if(disposed||!data)return;
  const list=root.querySelector('#public-rooms'),filter=root.querySelector('#room-filter')?.value;
  if(list){const rooms=data.rooms.filter(r=>!filter||r.game===filter);list.innerHTML=rooms.length?rooms.map(r=>`<article class="challenge-row"><div><b>${esc(game(r.game)?.title)}</b><p>방장 · ${esc(r.host.nickname)}</p></div><button class="btn compact" data-challenge="${r.code}">도전하기</button></article>`).join(''):'<p class="muted">대기 중인 방이 없습니다. 직접 방을 만들고 초대해 보세요.</p>';list.querySelectorAll('[data-challenge]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{const result=await enterRoom(b.dataset.challenge);if(!disposed)location.hash=`room/${result.room.code}`;}catch(e){toast(e.message);refreshLobby();b.disabled=false;}});}
  const players=root.querySelector('#connected-players');
  if(players){players.innerHTML=data.players.length?data.players.map(p=>`<article class="challenge-row"><b>${esc(p.nickname)}</b><button class="btn compact" data-invite="${esc(p.id)}">초대장 보내기</button></article>`).join(''):'<p class="muted">다른 접속 플레이어를 기다리고 있어요.</p>';players.querySelectorAll('[data-invite]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await api('rooms/invitations',{code:room.code,recipientId:b.dataset.invite});b.textContent='초대장 보냄';toast('초대장을 보냈습니다. 수락하면 방에 입장합니다.');}catch(e){toast(e.message);b.disabled=false;}});}
 }
 function onLobby(e){drawLobby(e.detail);}
 function onLobbyError(e){const el=root.querySelector('#public-rooms,#connected-players');if(el)el.textContent=`목록을 불러오지 못했습니다. ${e.detail} 잠시 후 다시 시도합니다.`;}
 document.addEventListener('lobby-update',onLobby);
 document.addEventListener('lobby-error',onLobbyError);
 function capture(){root.querySelectorAll('[data-draft]').forEach(e=>draft[e.dataset.draft]=e.value);}
 function restore(){root.querySelectorAll('[data-draft]').forEach(e=>{if(draft[e.dataset.draft]!==undefined)e.value=draft[e.dataset.draft];});}
 async function read(force=false){const result=await api(`rooms/${code}${!force&&room?`?version=${room.version}`:''}`);if(disposed)return;if(result.room&&(!room||result.room.version>=room.version)){const previous=room;room=result.room;if(room.game==='traitor'&&!room.gameState){draft.traitorRole=false;delete draft.traitorKey;delete draft.traitorTeam;}if(previous?.gameState?.index!==room.gameState?.index){pins=[];pinCursor=0;}draw();}lastSync=Date.now();errorCount=0;updateConnection();}
 function schedule(delay){clearTimeout(timer);if(!disposed&&!terminalError)timer=setTimeout(poll,delay ?? (document.hidden?15000:room?.status==='waiting'?5000:room?.status==='finished'?10000:3000));}
 async function poll(){if(busy){schedule(1000);return;}try{await read();}catch(e){errorCount++;updateConnection(e.message);if([401,403,404,410].includes(e.status)){terminalError=true;showError(e);return;}}schedule(errorCount?Math.min(30000,3000*2**errorCount):undefined);}
 async function send(type,data={},retry=true,attempt=0){
  if(busy||!room||disposed)return;busy=true;capture();root.querySelectorAll('[data-request]').forEach(b=>b.disabled=true);
  const phase=room.gameState?.phase;
  try{const response=await api(`rooms/${code}`,{type,version:room.version,...data});if(disposed)return;if(response.left){location.hash='online';return;}if(response.room.version>=room.version)room=response.room;draw(true);lastSync=Date.now();errorCount=0;}
  catch(e){if(e.status===409){try{await read(true);}catch{}if(['traitor','splendor'].includes(room?.game)&&attempt<5&&(type==='ready'&&room.status==='waiting'||room.game==='traitor'&&type==='move'&&phase===room.gameState?.phase&&['vote','mission'].includes(phase))){busy=false;return await send(type,data,false,attempt+1);}if(retry&&(type==='leave'||type==='ready'&&room?.status==='waiting')){busy=false;return await send(type,data,false);}}if(!disposed)toast(e.message);}
  finally{busy=false;if(!disposed){draw(true);schedule();}}
 }
 const move=action=>send('move',{action});
 function updateConnection(message){const e=root.querySelector('#connection-status');if(e)e.textContent=message?'연결 재시도 중 · '+message:'동기화됨';const t=root.querySelector('#turn-deadline');if(t&&room?.deadline){const left=Math.max(0,Math.ceil((Date.parse(room.deadline)-Date.now())/1000));t.textContent=`${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}`;}}
 const tick=setInterval(()=>{if(Date.now()-lastSync>15000)updateConnection('응답을 기다리고 있습니다.');else updateConnection();},1000);
 function bindShared(){
  root.querySelector('#copy-invite')?.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(`${location.origin}${location.pathname}#room/${room.code}`);toast('초대 링크를 복사했습니다.');}catch{toast(`방 코드: ${room.code}`);}});
  root.querySelector('#room-refresh')?.addEventListener('click',()=>{errorCount=0;read(true).then(()=>schedule()).catch(e=>toast(e.message));});
  root.querySelector('#leave-room')?.addEventListener('click',()=>{leaving=true;const box=root.querySelector('#leave-confirm');if(box)box.hidden=false;});
  root.querySelector('#cancel-leave')?.addEventListener('click',()=>{leaving=false;root.querySelector('#leave-confirm').hidden=true;});
  root.querySelector('#confirm-leave')?.addEventListener('click',()=>send('leave'));
 }
 function header(){return `<div class="room-top"><a href="#online" class="back-link">‹ 온라인 대전</a><span class="room-state">${room.status==='waiting'?'ONLINE READY ROOM':room.status==='playing'?'ONLINE MATCH':'MATCH COMPLETE'}</span></div><div class="online-room-title"><div><p class="eyebrow">${room.status==='waiting'?'INVITE YOUR CHALLENGER':'ONLINE ARENA'}</p><h1>${game(room.game)?.title}</h1></div><div class="invite-box"><span>${['traitor','splendor'].includes(room.game)?'함께하는 게임':'공개 대결방'}</span><strong>${esc(room.names[0])}</strong><button class="text-button" id="copy-invite">초대 링크 복사</button></div></div>`;}
 function sharedFooter(){return `<div class="online-statusbar"><span id="connection-status" role="status">동기화됨</span><button class="text-button" id="room-refresh">다시 동기화</button><button class="text-button" id="leave-room">${room.status==='playing'?'기권하고 나가기':'방 나가기'}</button></div><div id="leave-confirm" class="leave-confirm" ${leaving?'':'hidden'}><p>${room.status==='playing'?'나가면 기권패로 기록됩니다.':'준비실에서 나갑니다. 방장이 나가면 방이 닫힙니다.'}</p><button class="btn" id="cancel-leave">계속 머무르기</button><button class="btn lime" data-request id="confirm-leave">${room.status==='playing'?'기권하기':'나가기'}</button></div>`;}
 async function loadRules(){if(room.status!=='waiting')return;const id=room.game;try{if(!rulesCache.has(id)){const module=await import(`./games/items/${id}/index.js`),doc=new DOMParser().parseFromString(module.render(),'text/html');rulesCache.set(id,[...doc.querySelectorAll('details[class$="rules"]')].map(d=>[...d.children].filter(c=>c.tagName!=='SUMMARY').map(c=>c.outerHTML).join('')).join(''));}if(!disposed&&room.status==='waiting'){const el=root.querySelector('#online-rules');if(el)el.innerHTML=rulesCache.get(id);}}catch{}}
 function draw(force=false){
  if(!room||disposed || (!force&&rendered===room.version))return;capture();rendered=room.version;
  const isWaiting=room.status==='waiting';
  if(room.status==='finished'&&finishedVersion!==room.version){finishedVersion=room.version;onFinished?.();}
  if(room.status==='closed'){root.innerHTML=header()+'<div class="empty-state"><h2>이 방은 종료되었습니다.</h2>'+(room.gameState?.legacy?'<p>새 규칙으로 바뀌어 이전 경기를 승패 없이 종료했습니다. 완료된 전적과 코인은 유지됩니다.</p>':'')+'<a class="btn lime" href="#online">새로운 대전 찾기</a></div>';clearTimeout(timer);terminalError=true;return;}
  if(room.game==='splendor') {
   root.innerHTML=header()+splendorBoard(room,draft)+sharedFooter();
   bindSplendor(root,room,draft,{send,redraw:()=>draw(true)});bindShared();updateConnection();
   root.querySelector('#leave-confirm p').textContent=room.status==='playing'?'기권하면 패배로 기록되고 남은 참가자들은 계속 플레이합니다. 새로고침 후에는 같은 계정으로 돌아올 수 있습니다.':'방장이 나가면 방이 닫힙니다. 참가자가 나가면 준비 상태가 초기화됩니다.';
   if(busy)root.querySelectorAll('[data-request]').forEach(b=>b.disabled=true);
   return;
  }
  if(room.game==='traitor') {
   root.innerHTML=header()+traitorBoard(room,draft)+sharedFooter();
   bindTraitor(root,room,draft,{send,redraw:()=>draw(true)});bindShared();updateConnection();
   root.querySelector('#leave-room').textContent='방 나가기';
   root.querySelector('#leave-confirm p').textContent=room.status==='playing'?'진행 중 나가면 모두의 경기가 취소됩니다. 탭을 닫았다가 돌아오는 것은 괜찮습니다.':'방장이 나가면 방이 닫힙니다. 참가자가 나가면 준비 상태가 초기화됩니다.';
   root.querySelector('#confirm-leave').textContent=room.status==='playing'?'경기 취소하고 나가기':'나가기';
   if(busy)root.querySelectorAll('[data-request]').forEach(b=>b.disabled=true);
   return;
  }
  if(isWaiting){
   root.innerHTML=header()+`<p class="mode-notice">서로 다른 기기에서 자기 계정으로 접속합니다. 두 플레이어가 모두 준비하면 자동으로 시작됩니다. 승리 보상은 30코인이에요.</p><section class="seats online-seats">${[0,1].map((i)=>`${i===1?'<div class="versus">VS</div>':''}<article class="player-seat ${room.ready[i]?'ready':''}"><div class="seat-label">${i===0?'HOST · PLAYER 01':'CHALLENGER · PLAYER 02'}${room.seat===i?' · 나':''}</div><div class="seat-identity">${avatarMarkup(room.appearances?.[i])}<div><h3>${esc(room.names[i]||'상대 입장 대기 중')}</h3><small>${i===0?'방장':room.names[i]?'도전을 수락한 플레이어':'접속 플레이어를 초대하거나 공개 도전을 기다려 주세요'}</small></div></div>${room.seat===i?`<a class="text-button" href="#shop">아바타 꾸미기 ↗</a><button id="online-ready" data-request class="btn ready-button ${room.ready[i]?'is-ready':''}">${room.ready[i]?'✓ 준비 완료 · 취소하기':'준비하기'}</button>`:`<div class="bot-ready">${room.names[i]?(room.ready[i]?'✓ 준비 완료':'설정 확인 중'):'입장을 기다리는 중'}</div>`}</article>`).join('')}</section><div class="setup-heading"><h2>함께 플레이할 설정</h2><span>${room.seat===0?'설정을 바꾸면 두 사람의 준비가 해제됩니다':'방장이 설정을 정합니다'}</span></div><section class="online-panel online-options">${settings(room.game,room.options)}</section><details class="room-rules"><summary>시작 전에 게임 설명 읽기 <span>HOW TO PLAY</span></summary><div id="online-rules"></div></details><div class="online-ready-note">${!room.hasGuest?'상대방이 입장하면 함께 준비할 수 있어요.':room.ready.every(Boolean)?'경기를 시작하고 있습니다.':'각자 준비하기를 눌러 주세요. 상대의 준비 버튼은 누를 수 없습니다.'}</div>`+sharedFooter();
   root.querySelectorAll('[data-option]').forEach(el=>{el.disabled=room.seat!==0;el.onchange=()=>{const o={...room.options};root.querySelectorAll('[data-option]').forEach(e=>{let value=e.value;if(['true','false'].includes(value))value=value==='true';else if(!['unit','board','level','range'].includes(e.dataset.option)&&!['random','auto'].includes(value))value=Number(value);o[e.dataset.option]=value;});send('settings',{options:o});};});
   if(room.seat===0&&!room.hasGuest){root.querySelector('.online-seats').insertAdjacentHTML('afterend','<section class="online-panel invite-players"><h2>접속 중인 플레이어 초대</h2><p class="muted">초대장을 보내면 상대 화면에 게임과 방장 정보가 표시됩니다. 공개 방 목록에서도 도전할 수 있어요.</p><div id="connected-players">접속 목록을 불러오는 중…</div></section>');drawLobby(lobbyState());refreshLobby();}
   root.querySelector('#online-ready').onclick=()=>send('ready',{ready:!room.ready[room.seat]});loadRules();
  }else{
   const s=room.gameState,finished=room.status==='finished',myTurn=s.turn===room.seat;
   root.innerHTML=header()+`<div class="online-score">${room.names.map((name,i)=>`<article class="${s.turn===i?'active':''} p${i}">${avatarMarkup(room.appearances?.[i])}<div><b>${esc(name)}</b><small>${i===room.seat?'나의 화면':'상대 플레이어'}</small></div><strong>${s.scores?.[i]??'?'}</strong></article>`).join('')}</div><div class="online-turnbar"><span>${finished?'경기 종료':s.turn===null?'각자의 화면에서 진행하세요':myTurn?'지금은 내 차례입니다':'상대의 차례를 기다립니다'}</span>${!finished?'<span>제한 시간 <time id="turn-deadline"></time></span>':''}</div><section class="online-board" id="online-board">${board(room,s,draft,pins,pinCursor,fleetDraft)}</section>${finished?`<section id="online-result" class="online-panel online-result"><div><p class="eyebrow">GG, WELL PLAYED</p><h2>${s.winner===-1?'팽팽한 승부, 무승부!':s.winner===room.seat?'멋진 한 판, 승리!':'다음 한 수를 기대할게요.'}</h2><p class="muted">${s.reason?esc(s.reason)+' · ':''}서버에서 전적을 저장했습니다. 상대별 승률과 순위에 반영됩니다.</p>${s.winner===room.seat?'<p class="reward-note">승리 보상 +30 코인! <a href="#shop">상점에서 꾸미기 ↗</a></p>':''}</div><div class="result-actions"><button class="btn lime" data-request id="online-rematch">새 대결 준비</button><a href="#records" class="btn">전적 보기</a></div></section>`:''}`+sharedFooter();
   root.querySelector('#online-rematch')?.addEventListener('click',()=>{draft={};pins=[];send('rematch');});bindBoard();restore();
  }
  bindShared();updateConnection();if(room.status==='finished')root.querySelectorAll('#online-board button,#online-board input,#online-board select').forEach(b=>b.disabled=true);if(busy)root.querySelectorAll('[data-request]').forEach(b=>b.disabled=true);
 }
 function bindBoard(){
  root.querySelectorAll('[data-move]').forEach(el=>el.onclick=()=>{const m=JSON.parse(el.dataset.move);move(m);});
  root.querySelector('#graph-family')?.addEventListener('change',e=>{draft.family=e.target.value;for(const p of FAMILIES[draft.family].params)delete draft['gp-'+p.key];draw(true);});
  for(const id of ['graph-form','query-form','guess-poly','weapon-form','code-form','fleet-form','xb-form'])root.querySelector('#'+id)?.addEventListener('submit',e=>{
   e.preventDefault();capture();const fields=Object.fromEntries(new FormData(e.target));
   if(id==='graph-form'){const family=draft.family||UNITS[room.options.unit].families[0],params=Object.fromEntries(FAMILIES[family].params.map(p=>[p.key,fields[p.key]]));move({type:'draw',family,params});}
   if(id==='query-form')move({type:'query',x:Number(fields.x)});
   if(id==='guess-poly')move({type:'guess',coeffs:fields.coeffs.split(',').map(s=>Number(s.trim()))});
   if(id==='weapon-form'){const type=fields.weapon;move(type==='fire'?{type,x:+fields.x,y:+fields.y}:type==='polar'?{type,r:fields.r,theta:fields.theta}:type==='laser'?{type,equation:fields.equation}:{type,equations:[fields.q1,fields.q2].filter(s=>s.trim())});}
   if(id==='code-form'){const action={type:room.gameState.phase==='secret'?'secret':'guess',code:pins.slice()};send('move',{action}).then(()=>{if(room?.gameState?.phase!=='secret'){pins=[];pinCursor=0;draw(true);}});}
   if(id==='xb-form'){const s=room.gameState,keys=AXES.slice(0,s.dim).map(a=>`xb-${a}`),point=keys.map(k=>Number(fields[k]));send('move',{action:{type:s.phase==='secret'?'secret':'guess',point}}).then(()=>{const now=room?.gameState;const accepted=now&&(s.phase==='secret'?!!now.secret:now.histories[room.seat].length>s.histories[room.seat].length);if(accepted){keys.forEach(k=>{delete draft[k];const el=root.querySelector(`[data-draft="${k}"]`);if(el)el.value='';});draw(true);}});}
   if(id==='fleet-form'){const ships=FLEET.map((s,i)=>({x:+fields['x'+i],y:+fields['y'+i],dir:fields['dir'+i]}));fleetDraft=ships;move({type:'fleet',ships});}
  });
  root.querySelectorAll('[data-pin-slot]').forEach(el=>el.onclick=()=>{pinCursor=+el.dataset.pinSlot;draw(true);});
  root.querySelectorAll('[data-color]').forEach(el=>el.onclick=()=>{pins[pinCursor]=+el.dataset.color;pinCursor=(pinCursor+1)%room.options.pegs;draw(true);});
  root.querySelector('#weapon-select')?.addEventListener('change',e=>{draft.weapon=e.target.value;draw(true);});
 }
 if(!user)gate();else if(!code)gateway();else {
  code=code.toUpperCase();root.innerHTML='<div class="empty-state"><h2>온라인 방에 연결하는 중…</h2></div>';
  (async()=>{try{try{await read(true);}catch(e){if(e.status!==403)throw e;const result=await enterRoom(code);if(disposed)return;room=result.room;draw();}schedule();}catch(e){if(!disposed)showError(e);}})();
 }
 document.addEventListener('visibilitychange',onVisibility);
 window.addEventListener('blur',hideRole);
 function hideRole(){if(room?.game==='traitor'){draft.traitorRole=false;draw(true);}}
 function onVisibility(){if(document.hidden&&room?.game==='traitor'){draft.traitorRole=false;draw(true);}if(!document.hidden&&!disposed&&room&&!busy){clearTimeout(timer);poll();}}
 return {dispose(){stop();document.removeEventListener('lobby-update',onLobby);document.removeEventListener('lobby-error',onLobbyError);document.removeEventListener('visibilitychange',onVisibility);window.removeEventListener('blur',hideRole);},isPlaying:()=>room?.status==='playing'};
}

const actionButton=(label,action,off=false,extra='')=>`<button class="btn ${extra}" data-request data-move='${esc(JSON.stringify(action))}' ${disabled(off)}>${label}</button>`;
const pegs=code=>`<span class="online-pegs">${code.map(c=>`<i style="--peg:${COLORS[c].hex}" aria-label="${COLORS[c].name}"></i>`).join('')}</span>`;
export function board(room,s,draft,pins,cursor,fleetDraft){
 const me=room.seat,over=s.winner!==null,mine=s.turn===me&&!over,mark=me===0?'A':'B';
 if(room.game==='black-white')return `<div class="online-round-label">ROUND ${s.round} / 9</div><div class="online-tile-table"><div><small>${esc(room.names[s.leader])} · 선</small><span class="online-tile ${s.lead?.color==='white'?'white':'black'} back">${s.lead?'◈':'?'}</span></div><strong>VS</strong><div><small>${esc(room.names[1-s.leader])} · 후</small><span class="online-tile back">?</span></div></div><p class="online-board-status">${over?'게임이 끝났습니다.':s.phase==='result'?(s.last.winner===null?'이번 라운드 무승부':`${esc(room.names[s.last.winner])} · 이번 라운드 승리`):s.lead?`상대에게는 타일의 색만 공개됩니다 · ${s.lead.color==='black'?'흑':'백'} 타일 제출`:'이번 라운드에 사용할 타일 한 장을 고르세요.'}</p>${s.phase==='result'?actionButton('다음 라운드',{type:'next'},s.nextLeader!==me||over,'lime'):`<div class="online-hand">${s.hand.map(n=>`<button class="online-tile ${n%2?'white':'black'}" aria-label="${n%2?'백':'흑'} ${n}" data-request data-move='${JSON.stringify({type:'play',tile:n})}' ${disabled(!mine)}>${n}</button>`).join('')}</div>`}`;
 if(room.game==='ultimate-ttt')return `<p class="online-board-status">${s.active===null?'열려 있는 작은 판에 둘 수 있습니다.':`${['왼쪽 위','위','오른쪽 위','왼쪽','가운데','오른쪽','왼쪽 아래','아래','오른쪽 아래'][s.active]} 작은 판에 둘 차례입니다.`}</p><div class="online-ut">${s.cells.map((cells,b)=>`<div class="ut-small-board ${!s.boards[b]&&(s.active===null||s.active===b)?'allowed':''}">${cells.map((v,c)=>`<button class="ut-cell p${v==='X'?0:1}" aria-label="${b+1}번 판 ${c+1}번 칸${v?' '+v:''}" data-request data-move='${JSON.stringify({type:'play',board:b,cell:c})}' ${disabled(!mine||!!s.boards[b]||v!==null||(s.active!==null&&s.active!==b))}>${v||''}</button>`).join('')}${s.boards[b]?`<span class="ut-claimed p${s.boards[b]==='X'?0:1}">${s.boards[b]==='draw'?'–':s.boards[b]}</span>`:''}</div>`).join('')}</div>`;
 if(room.game==='dots-boxes'){
  const {rows,cols}=s,H=(rows+1)*cols,parts=[];
  for(let r=0;r<=rows*2;r++)for(let c=0;c<=cols*2;c++){
   if(r%2===0&&c%2===0)parts.push('<i class="online-dot"></i>');
   else if(r%2&&c%2){const owner=s.boxes[(r-1)/2*cols+(c-1)/2];parts.push(`<span class="online-box ${owner?'p'+(owner==='A'?0:1):''}">${owner||''}</span>`);}
   else{const horizontal=r%2===0,e=horizontal?r/2*cols+(c-1)/2:H+(r-1)/2*(cols+1)+c/2,owner=s.lines[e];parts.push(`<button class="online-edge ${horizontal?'horizontal':'vertical'} ${owner?'p'+(owner==='A'?0:1):''}" aria-label="${horizontal?'가로':'세로'}선 ${e+1}" data-request data-move='${JSON.stringify({type:'play',edge:e})}' ${disabled(!mine||!!owner)}></button>`);}
  }
  return `<div class="online-dots" style="grid-template-columns:${Array.from({length:cols*2+1},(_,i)=>i%2?'1fr':'8px').join(' ')};grid-template-rows:${Array.from({length:rows*2+1},(_,i)=>i%2?'1fr':'8px').join(' ')}">${parts.join('')}</div>`;
 }
 if(room.game==='hidden-square')return `<div class="online-square" style="--n:${s.n}">${Array.from({length:s.n},(_,r)=>{const y=s.n-1-r;return `<span class="square-label">${y}</span>`+Array.from({length:s.n},(_,x)=>{const p=y*s.n+x,v=s.stones[p];return `<button class="square-point ${v?'p'+(v==='A'?0:1):''}" aria-label="좌표 ${x}, ${y}${v?' '+v:''}" data-request data-move='${JSON.stringify({type:'play',point:p})}' ${disabled(!mine||!!v)}>${v?'●':'·'}</button>`;}).join('');}).join('')}<span></span>${Array.from({length:s.n},(_,i)=>`<span class="square-label">${i}</span>`).join('')}</div>`;
 if(room.game==='cant-stop')return orbitBoard(s,{seat:me,names:room.names,spectator:!!room.spectator});
 if(room.game==='graph-territory')return graphBoard(room,s,draft,mine);
 if(room.game==='battleship')return battleshipBoard(room,s,draft,fleetDraft,mine,over);
 if(room.game==='code-breaker'){
  const o=room.options,can= !over && (s.phase==='secret'?!s.placed[me]:s.phase==='guess'?me===s.turn:false);
  return `<div class="online-round-label">${s.index+1} / ${s.total}라운드 · 동시 출제 후 교대 추측</div>${s.phase==='secret'?`<h2>${s.placed[me]?'내 코드 준비 완료 · 상대를 기다립니다':'상대가 맞힐 비밀 코드를 정하세요'}</h2>`:''}${s.secret?`<div class="private-code"><small>내가 숨긴 코드 · 상대에게는 보이지 않습니다</small>${pegs(s.secret)}</div>`:''}<p class="muted">두 코드가 준비되면 번갈아 추측합니다. 선공이 맞혀도 후공에게 같은 횟수의 기회를 줍니다. 라운드 승리 시 1점입니다.</p>${codeHistories(room,s)}${s.phase==='round-result'&&!over?actionButton('다음 라운드',{type:'next'},me!==s.first,'lime'):''}${can?`<form id="code-form"><div class="pin-draft">${Array.from({length:o.pegs},(_,i)=>`<button type="button" data-pin-slot="${i}" class="${i===cursor?'selected':''}" aria-label="${i+1}번째 색 고르기">${pins[i]===undefined?'?':pegs([pins[i]])}</button>`).join('')}</div><div class="color-palette">${COLORS.slice(0,o.colors).map((c,i)=>`<button type="button" data-color="${i}" aria-label="${c.name}" style="--peg:${c.hex}"><i></i><span>${c.name}</span></button>`).join('')}</div><button class="btn lime" type="submit" data-request ${disabled(Array.from({length:o.pegs},(_,i)=>pins[i]).some(v=>v===undefined))}>${s.phase==='secret'?'코드 숨기기':'추측 제출'}</button></form>`:s.phase==='guess'&&!over?'<p class="online-board-status">상대가 추리하고 있어요. 추측과 검정·흰 피드백은 양쪽 화면에 표시됩니다.</p>':''}`;
 }
 if(room.game==='coord-baseball')return coordBoard(room,s,mine,over);
 if(room.game==='function-blackbox')return `<div class="blackbox-machine"><div><small>INPUT</small><strong>x</strong></div><span>ƒ</span><div><small>OUTPUT</small><strong>f(x)</strong></div></div><p class="online-board-status">${s.own.done?(over?'두 플레이어의 풀이가 끝났습니다.':'풀이를 마쳤습니다. 상대가 마치면 결과가 공개됩니다.'):`${LEVELS[s.level].label} · 질문 ${s.own.points.length}번 + 오답 ${s.own.wrong}번 = 비용 ${s.own.cost}`}</p><div class="online-split"><section><h3>상자에 질문하기</h3><form id="query-form" class="inline-form"><label>x 값<input name="x" data-draft="query-x" type="number" min="-10" max="10" step="1" required ${disabled(s.own.done||over)}></label><button class="btn lime" data-request ${disabled(s.own.done||over)}>질문</button></form><table class="observations"><thead><tr><th>x</th><th>f(x)</th></tr></thead><tbody>${s.own.points.map(p=>`<tr><td>${p.x}</td><td>${p.y}</td></tr>`).join('')}</tbody></table></section><section><h3>숨은 식 제출</h3><form id="guess-poly"><label>상수항부터 계수를 쉼표로 구분<input name="coeffs" data-draft="coeffs" placeholder="예: 3, 2, 1 은 x² + 2x + 3" pattern="-?[0-9]+(\s*,\s*-?[0-9]+){0,4}" required ${disabled(s.own.done||over)}></label><button class="btn lime" data-request ${disabled(s.own.done||over)}>이 식이 정답!</button></form>${actionButton('포기하고 풀이 마치기',{type:'giveup'},s.own.done||over)}<p class="muted">${s.done[1-me]?'상대는 풀이를 마쳤습니다.':'상대도 자신의 화면에서 풀고 있습니다.'}</p>${s.answer?`<p class="poly-answer">f(x) = ${formatPoly(s.answer)}</p>`:''}</section></div>`;
 return '';
}
function graphBoard(room,s,draft,mine){
 const W=600,H=500,pad=35,b=s.board,px=x=>pad+(x+b.gxMax)/(2*b.gxMax)*(W-2*pad),py=y=>H-pad-(y+b.gyMax)/(2*b.gyMax)*(H-2*pad);let paths='';
 for(const graph of s.graphs.filter(g=>g.ok)){const points=sampleCurve(makeFn(graph.move),b,240);let d='',last=false;for(const [x,y] of points){const visible=Number.isFinite(y)&&Math.abs(y)<=b.gyMax+1;if(visible){d+=`${last?'L':'M'}${px(x).toFixed(2)},${py(y).toFixed(2)} `;}last=visible;}paths+=`<path d="${d}" class="graph-line p${graph.player}"/>`;}
 const family=UNITS[s.unit].families.includes(draft.family)?draft.family:UNITS[s.unit].families[0],spec=FAMILIES[family];
 return `<div class="online-graph-layout"><svg viewBox="0 0 ${W} ${H}" class="online-graph" role="img" aria-label="목표 점과 장애물, 양측의 그래프가 있는 좌표평면">${Array.from({length:b.gxMax*2+1},(_,i)=>{const x=i-b.gxMax;return `<path d="M${px(x)},${pad}V${H-pad}" class="graph-grid"/><text x="${px(x)}" y="${H-10}">${x===0?'0':b.xUnit===1?x:x+'π/4'}</text>`;}).join('')}${Array.from({length:b.gyMax*2+1},(_,i)=>{const y=i-b.gyMax;return `<path d="M${pad},${py(y)}H${W-pad}" class="graph-grid"/><text x="15" y="${py(y)+4}">${y}</text>`;}).join('')}<path d="M${px(0)},${pad}V${H-pad}M${pad},${py(0)}H${W-pad}" class="graph-axis"/>${paths}${s.obstacles.map(o=>`<circle cx="${px(o.gx)}" cy="${py(o.gy)}" r="10" class="graph-obstacle"/>`).join('')}${s.targets.map(t=>`<circle cx="${px(t.gx)}" cy="${py(t.gy)}" r="${t.value===2?8:6}" class="graph-target ${t.owner===null?'unclaimed':'p'+t.owner}"/><text x="${px(t.gx)}" y="${py(t.gy)-12}">${t.value}</text>`).join('')}</svg><section><p class="eyebrow">ROUND ${Math.min(s.rounds,Math.floor(s.moves/2)+1)} / ${s.rounds}</p><form id="graph-form">${choice('unused','함수 꼴',UNITS[s.unit].families.map(f=>[f,FAMILIES[f].shape]),family).replace('data-option="unused"','id="graph-family" data-draft="family"')}<div class="graph-params">${spec.params.map(p=>`<label>${p.label}<input name="${p.key}" data-draft="gp-${p.key}" value="${p.def}" maxlength="25" required ${disabled(!mine)}></label>`).join('')}</div><button class="btn lime" data-request ${disabled(!mine)}>그래프 그리기</button></form><p class="muted small">황금 점은 2점, 다른 점은 1점입니다. 장애물에 닿으면 그 수는 0점입니다.</p>${s.last?`<p class="online-board-status">${s.last.ok?`직전 그래프 +${s.last.points}점`:'직전 그래프가 장애물에 닿았습니다'}</p>`:''}</section></div>`;
}
export function seaGrid(board,shots,ships,mine,off){
 const map=new Map(shots||[]),occupied=new Set((ships||[]).flatMap(s=>s.cells.map(c=>c.join(',')))),n=board.hi-board.lo+1;let html='<span></span>'+Array.from({length:n},(_,i)=>'<span class="sea-axis">'+(board.lo+i)+'</span>').join('');
 for(let y=board.hi;y>=board.lo;y--){html+='<span class="sea-axis">'+y+'</span>';for(let x=board.lo;x<=board.hi;x++){const k=`${x},${y}`,hit=map.get(k);html+=`<button class="sea-point ${occupied.has(k)?'ship':''} ${hit||''}" aria-label="좌표 ${x}, ${y}${hit?' '+hit:''}" ${mine?'':`data-request data-move='${JSON.stringify({type:'fire',x,y})}'`} ${disabled(mine||off||!!hit)}>${hit==='hit'||hit==='sunk'?'×':hit==='miss'?'·':occupied.has(k)?'▪':''}</button>`;}}
 return `<div class="sea-coordinates"><span>y: ${board.hi} ~ ${board.lo} · x: ${board.lo} ~ ${board.hi}</span><div class="sea-grid" style="--n:${n}">${html}</div></div>`;
}
function battleshipBoard(room,s,draft,fleetDraft,mine,over){
 if(s.phase==='place')return `<p class="online-board-status">자기 함대만 보입니다. 두 사람이 함대를 확정하면 포격이 시작됩니다.</p>${s.own?`<h3>내 함대 배치 완료 · ${s.placed[1-room.seat]?'상대도 배치 완료':'상대의 배치를 기다립니다'}</h3>${seaGrid(s.board,[],s.own.ships,true,true)}`:`<form id="fleet-form"><div class="fleet-fields">${FLEET.map((spec,i)=>`<fieldset><legend>${spec.name} · ${spec.len}칸</legend><label>x<input name="x${i}" data-draft="fleet-x${i}" type="number" min="${s.board.lo}" max="${s.board.hi}" value="${Math.max(s.board.lo,Math.min(s.board.hi-spec.len+1,fleetDraft[i].x))}" required></label><label>y<input name="y${i}" data-draft="fleet-y${i}" type="number" min="${s.board.lo}" max="${s.board.hi}" value="${Math.max(s.board.lo,Math.min(s.board.hi,fleetDraft[i].y))}" required></label><label>방향<select name="dir${i}" data-draft="fleet-dir${i}"><option value="h">가로</option><option value="v">세로</option></select></label></fieldset>`).join('')}</div><button class="btn lime" data-request>내 함대 확정</button></form>${actionButton('무작위 함대로 바로 확정',{type:'random-fleet'})}`}`;
 const weapon=draft.weapon||'fire';return `<p class="online-board-status">작전 ${s.turns[room.seat]} / ${s.turnLimit} · 상대 ${s.turns[1-room.seat]} / ${s.turnLimit} · 명중 수가 많으면 승리</p><div class="online-seas"><section><h3>상대의 바다 <small>남은 배 칸 ${s.enemy.remaining}</small></h3>${seaGrid(s.board,s.enemy.shots,[],false,!mine)}</section><section><h3>나의 바다</h3>${seaGrid(s.board,s.own.shots,s.own.ships,true,true)}</section></div><form id="weapon-form" class="weapon-form"><label>무기<select id="weapon-select" name="weapon" data-draft="weapon"><option value="fire" ${weapon==='fire'?'selected':''}>좌표 포격</option><option value="polar" ${weapon==='polar'?'selected':''}>극좌표 포격</option><option value="laser" ${weapon==='laser'?'selected':''}>함수 레이저 · ${s.charges.laser}회</option><option value="sonar" ${weapon==='sonar'?'selected':''}>부등식 탐지 · ${s.charges.sonar}회</option></select></label>${weapon==='fire'?`<label>x<input name="x" type="number" min="${s.board.lo}" max="${s.board.hi}" data-draft="fire-x" required></label><label>y<input name="y" type="number" min="${s.board.lo}" max="${s.board.hi}" data-draft="fire-y" required></label>`:weapon==='polar'?'<label>r<input name="r" data-draft="polar-r" placeholder="예: sqrt(2)" required></label><label>θ (도)<input name="theta" data-draft="polar-t" placeholder="예: 45" required></label>':weapon==='laser'?'<label>함수식<input name="equation" data-draft="laser" placeholder="예: y = 2x + 1" maxlength="100" required></label>':'<label>부등식 1<input name="q1" data-draft="q1" placeholder="예: y > x" maxlength="100" required></label><label>부등식 2 (선택)<input name="q2" data-draft="q2" placeholder="예: x <= 5" maxlength="100"></label>'}<button class="btn lime" data-request ${disabled(!mine||over)}>작전 실행</button></form>${s.last?`<p class="online-board-status">${s.last.kind==='sonar'?`탐지 결과 · 영역 안 숨은 배 ${s.last.count}칸`:`직전 공격 명중 ${s.last.hits}칸${s.last.sunk.length?' · '+s.last.sunk.join(', ')+' 격침':''}`}</p>`:''}`;
}
const xbKind=(fb,dim)=>fb.s===dim?'hr':fb.s?'strike':fb.b?'ball':'out';
const xbPills=(fb,dim)=>fb.s===dim?'<span class="xb-pill is-hr">홈런</span>':fb.s+fb.b===0?'<span class="xb-pill is-out">아웃</span>':`${fb.s?`<span class="xb-pill is-strike">${fb.s}S</span>`:''}${fb.b?`<span class="xb-pill is-ball">${fb.b}B</span>`:''}`;
export function coordHistory(list,dim,title,empty){return `<section class="xb-online-list"><h3>${title}</h3>${list.length?`<ol>${list.map((h,i)=>`<li class="is-${xbKind(h.fb,dim)}"><span>${i+1}</span><b>${formatPoint(h.point)}</b>${xbPills(h.fb,dim)}</li>`).join('')}</ol>`:`<p class="muted">${empty}</p>`}</section>`;}
function coordBoard(room,s,mine,over){
 const me=room.seat,them=1-me,axes=AXES.slice(0,s.dim),round=Math.min(s.rows,Math.max(s.histories[0].length,s.histories[1].length)+(s.turn===s.first?1:0));
 const inputs=axes.map(a=>`<label>${a}<input name="xb-${a}" data-draft="xb-${a}" type="number" min="${s.lo}" max="${s.hi}" step="1" required ${disabled(over||(s.phase==='guess'&&!mine))}></label>`).join('');
 const range=`성분 ${s.lo} ~ ${s.hi} · 모든 성분이 서로 달라야 합니다`;
 if(s.phase==='secret')return `<p class="online-board-status">상대가 맞힐 ${s.dim===2?'평면':'공간'}의 점을 숨기세요. 숨긴 점은 상대 화면과 중계에 보이지 않습니다.</p>${s.secret?`<div class="private-code"><small>내가 숨긴 점 · 상대에게는 보이지 않습니다</small><strong class="xb-secret-point">${formatPoint(s.secret)}</strong></div><p class="online-board-status">${s.placed[them]?'상대도 숨겼습니다. 곧 시작합니다.':'상대가 점을 숨기기를 기다립니다.'}</p>`:`<form id="xb-form" class="inline-form xb-online-form">${inputs}<button class="btn lime" data-request>이 점을 숨기기</button></form><p class="muted small">${range}</p>${actionButton('무작위 점으로 숨기기',{type:'random-secret'})}`}`;
 const lead=s.solved[s.first]!==null&&s.solved[1-s.first]===null&&!over;
 const status=over?(s.answers?`정답 공개 · ${esc(room.names[0])} ${formatPoint(s.answers[0])} · ${esc(room.names[1])} ${formatPoint(s.answers[1])}`:'경기가 끝났습니다.'):lead?`${esc(room.names[s.first])}님이 ${s.solved[s.first]}번 만에 맞혔습니다. ${esc(room.names[1-s.first])}님의 마지막 기회!`:`${round} / ${s.rows}번째 추측 · ${mine?'상대가 숨긴 점을 부르세요.':'상대가 내 점을 부르고 있습니다.'}`;
 return `<p class="online-board-status">${status}</p>${s.secret&&!over?`<div class="private-code"><small>내가 숨긴 점 · 상대에게는 보이지 않습니다</small><strong class="xb-secret-point">${formatPoint(s.secret)}</strong></div>`:''}${over?'':`<form id="xb-form" class="inline-form xb-online-form">${inputs}<button class="btn lime" data-request ${disabled(!mine)}>추측 확인</button></form><p class="muted small">${range} · 선공 ${esc(room.names[s.first])}</p>`}<div class="xb-online-split">${coordHistory(s.histories[me],s.dim,'내가 상대 점을 추리','아직 부른 점이 없습니다.')}${coordHistory(s.histories[them],s.dim,'상대가 내 점을 추리','상대가 아직 부르지 않았습니다.')}</div>`;
}

export function codeHistories(room,s) {
 return `<div class="online-split">${s.histories.map((history,seat)=>`<section><h3>${esc(room.names[seat])}의 추리</h3><div class="code-history">${history.map((h,i)=>`<div><span>${i+1}</span>${pegs(h.code)}<span class="code-feedback"><b>● ${h.feedback.black}</b><span>○ ${h.feedback.white}</span></span></div>`).join('')||'<p>첫 추측 대기</p>'}</div>${s.last?`<p>${s.last.solved[seat]?`${s.last.turns[seat]}번 만에 해독 성공`:'해독 실패'} · 정답 ${pegs(s.last.secrets[1-seat])}</p>`:''}</section>`).join('')}</div>${s.last?`<p class="online-board-status">${s.last.winner===-1?'라운드 무승부':`${esc(room.names[s.last.winner])} 라운드 승리`}</p>`:''}`;
}
