import {avatarMarkup} from './avatar.js';
import {board,seaGrid,coordHistory,codeHistories} from './online.js';
import {traitorBoard} from './traitor.js';
import {splendorBoard} from './splendor.js';
import {orbitBoard} from './games/items/cant-stop/view.js';
import {formatPoint} from './games/items/coord-baseball/engine.js';
import {COLORS} from './games/items/code-breaker/engine.js';
import {formatPoly,LEVELS} from './games/items/function-blackbox/engine.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const statusName={waiting:'시작 대기',playing:'경기 중',finished:'경기 종료',closed:'방 닫힘'};
const pegs=code=>`<span class="online-pegs">${code.map(c=>`<i style="--peg:${COLORS[c].hex}" aria-label="${COLORS[c].name}"></i>`).join('')}</span>`;

export function broadcastBoard(room) {
 const s=room.gameState;
 if(room.status==='closed')return '<div class="broadcast-placeholder"><span>◈</span><h2>방이 닫혔습니다</h2><p>중계실에서 다음 경기를 선택하세요.</p></div>';
 if(room.game==='traitor')return traitorBoard(room);
 if(room.game==='splendor')return splendorBoard(room);
 if(!s)return `<div class="broadcast-ready">${room.names.map((name,i)=>`<article class="${room.ready[i]?'ready':''}">${avatarMarkup(room.appearances?.[i])}<h2>${esc(name||'상대 입장 대기')}</h2><p>${!name?'입장 대기':room.ready[i]?'✓ READY':'준비 중'}</p></article>`).join('<b>VS</b>')}</div><p class="broadcast-caption">두 플레이어가 모두 준비하면 자동으로 경기 화면으로 전환됩니다.</p>`;
 if(room.game==='cant-stop')return orbitBoard(s,{names:room.names,spectator:true});
 if(room.game==='black-white')return `<div class="online-round-label">ROUND ${s.round} / 9</div><div class="broadcast-tiles">${[s.leader,1-s.leader].map((seat,i)=>`<article><p>${esc(room.names[seat])} <small>${i?'후공':'선공'}</small></p><span class="online-tile ${s.phase==='result'?s.last.colors[seat]:!i&&s.lead?s.lead.color:'black'} back">${s.phase==='result'?(s.last.colors[seat]==='black'?'흑':'백'):!i&&s.lead?(s.lead.color==='black'?'흑':'백'):'?'}</span><div class="broadcast-color-count"><span>흑 ${s.counts[seat].black}</span><span>백 ${s.counts[seat].white}</span></div></article>`).join('<b>VS</b>')}</div><p class="broadcast-caption">${s.phase==='result'?(s.last.winner===null?'이번 라운드는 무승부':`${esc(room.names[s.last.winner])} · 라운드 승리`):s.lead?'후공 플레이어가 타일을 선택하고 있습니다.':'선공 플레이어가 타일을 선택하고 있습니다.'}</p>`;
 if(room.game==='battleship')return `<p class="broadcast-caption">${s.phase==='place'?'양측이 각자의 화면에서 함대를 배치하고 있습니다.':`각자 ${s.turnLimit}번 · 작전 ${s.turns.join(' : ')} · × 명중 / · 빗나감`}</p><div class="online-seas broadcast-seas">${s.seas.map((sea,i)=>`<section><h3>${esc(room.names[i])}의 바다 <small>${s.placed[i]?'배치 완료':'배치 중'}</small></h3>${sea?seaGrid(s.board,sea.shots,[],true,true):'<div class="broadcast-placeholder">함대 배치 대기</div>'}</section>`).join('')}</div>`;
 if(room.game==='code-breaker')return `<div class="online-round-label">${s.index+1} / ${s.total}라운드 · 동시 출제 후 교대 추측</div><p class="broadcast-caption">${s.phase==='secret'?room.names.map((n,i)=>`${esc(n)} ${s.placed[i]?'준비 완료':'출제 중'}`).join(' · '):s.phase==='guess'?`${esc(room.names[s.turn])}의 추리`:'라운드 결과'}</p>${codeHistories(room,s)}`;
 if(room.game==='coord-baseball')return `<p class="broadcast-caption">${s.phase==='secret'?`양측이 각자의 화면에서 ${s.dim===2?'평면':'공간'}의 점을 숨기고 있습니다 · ${room.names.map((n,i)=>`${esc(n)} ${s.placed[i]?'완료':'준비 중'}`).join(' · ')}`:s.answers?`정답 공개 · ${room.names.map((n,i)=>`${esc(n)} ${formatPoint(s.answers[i])}`).join(' · ')}`:`최대 ${s.rows}번 · 선공 ${esc(room.names[s.first])} · 숨긴 점은 경기가 끝나면 공개됩니다`}</p>${s.phase==='secret'?'':`<div class="xb-online-split">${[0,1].map(i=>coordHistory(s.histories[i],s.dim,`${esc(room.names[i])}의 추리`,'첫 추측을 기다리는 중')).join('')}</div>`}`;
 if(room.game==='function-blackbox')return `<div class="blackbox-machine"><div><small>INPUT</small><strong>x</strong></div><span>ƒ</span><div><small>OUTPUT</small><strong>f(x)</strong></div></div><p class="broadcast-caption">${esc(LEVELS[s.level].label)} · 같은 문제를 각자의 화면에서 풉니다.</p><div class="broadcast-solvers">${room.names.map((name,i)=>`<article class="${s.done[i]?'done':''}"><h3>${esc(name)}</h3><strong>${s.done[i]?'풀이 완료':'풀이 중'}</strong>${s.results?`<p>${s.results[i].solved?'정답':'미해결'} · 비용 ${s.results[i].cost}</p>`:''}</article>`).join('')}</div>${s.answer?`<p class="poly-answer broadcast-caption">공개된 정답 · f(x) = ${esc(formatPoly(s.answer))}</p>`:'<p class="broadcast-privacy">풀이 내용과 비용은 두 사람이 모두 마친 뒤 공개됩니다.</p>'}`;
 const template=document.createElement('template');
 template.innerHTML=board({...room,seat:-1},s,{},[],0,[]);
 template.content.querySelectorAll('form,.online-controls,.muted.small').forEach(el=>el.remove());
 template.content.querySelectorAll('button').forEach(el=>{el.disabled=true;el.tabIndex=-1;el.removeAttribute('data-move');el.removeAttribute('data-request');});
 return template.innerHTML;
}

export function mountBroadcast({root,api,user,catalog,toast,auth,code}) {
 const allowed=['admin','broadcast'].includes(user?.role);
 let disposed=false,timer,tick,room=null,failures=0,rendered=-1,lastSync=0,terminal=false,listLoading=false;
 const game=id=>catalog.find(g=>g.id===id)?.title||id;
 const endpoint=()=>`broadcast/rooms/${code}`;
 function update(message){const el=root.querySelector('#broadcast-connection');if(el)el.textContent=message||'연결됨';const clock=root.querySelector('#broadcast-clock');if(clock&&room?.deadline){const left=Math.max(0,Math.ceil((Date.parse(room.deadline)-Date.now())/1000));clock.textContent=`${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}`;}}
 function error(e){terminal=[401,403,404,410].includes(e.status);if(terminal){document.body.classList.remove('broadcast-display');root.innerHTML=`<div class="empty-state"><h2>중계에 연결할 수 없어요</h2><p>${esc(e.message)}</p><a href="#broadcast" class="btn lime">중계실로</a></div>`;}else update('연결 재시도 중');}
 function schedule(){clearTimeout(timer);if(!disposed&&!terminal)timer=setTimeout(poll,document.hidden?15000:failures?Math.min(30000,3000*2**failures):room?.status==='finished'?10000:room?.status==='waiting'?5000:3000);}
 async function read(force=false){const data=await api(endpoint()+(!force&&room?`?version=${room.version}`:''));if(disposed)return;if(data.room&&(!room||data.room.version>=room.version)){room=data.room;draw();}lastSync=Date.now();failures=0;update();}
 async function poll(){try{await read();}catch(e){if(!disposed){failures++;error(e);}}schedule();}
 function draw(){
  if(disposed||!room||rendered===room.version)return;rendered=room.version;
  document.body.classList.add('broadcast-display');
  const s=room.gameState,finished=room.status==='finished';
  root.innerHTML=`<section class="broadcast-stage"><header class="broadcast-heading"><a href="#broadcast" class="broadcast-brand">P<span>PLAYROOM</span></a><div><p class="eyebrow">${finished?'FINAL RESULT':'LIVE BROADCAST'}</p><h1>${esc(game(room.game))}</h1></div><span class="broadcast-live ${finished?'ended':''}">${room.status==='playing'?'● LIVE':statusName[room.status]}</span></header><div class="online-score broadcast-score">${room.names.map((name,i)=>`<article class="p${i} ${s?.turn===i?'active':''}">${avatarMarkup(room.appearances?.[i])}<div><small>PLAYER 0${i+1}</small><b>${esc(name||'입장 대기')}</b></div><strong>${s?.scores?.[i]??'—'}</strong></article>`).join('')}</div><div class="broadcast-turn"><span>${room.game==='splendor'?(finished?s.winners.map(i=>esc(room.names[i])).join(' · ')+(s.winners.length>1?' 공동 승리':' 승리'):!s?'2~4인 연구 대전 준비 중':esc(room.names[s.turn])+'의 차례'):room.game==='traitor'?(finished?(s.winner?`${s.winner==='agent'?'요원':'배신자'} 팀 승리`:'경기 취소'):!s?'5~6인 작전 준비 중':`${esc(room.names[s.leader])} 대장 · 함께 진행 중`):finished?(s.winner===-1?'무승부':`${esc(room.names[s.winner])} 승리`):room.status==='closed'?'중계 종료':!s?'경기 준비 중':s.turn===null?'양측 동시 진행':`${esc(room.names[s.turn])}의 차례`}</span>${room.deadline&&room.status==='playing'?'<time id="broadcast-clock"></time>':''}</div><section class="online-board broadcast-board ${room.game}" aria-label="경기 중계 화면">${broadcastBoard(room)}</section>${finished?`<p class="broadcast-final">${s.reason?esc(s.reason)+' · ':''}${room.game==='traitor'?'개인 전적·순위 미반영':'최종 결과 · 전적 저장 완료'}</p>`:''}<footer class="broadcast-tools"><a href="#broadcast" class="btn compact">‹ 경기 선택</a><span>ROOM ${room.code}</span><span id="broadcast-connection" role="status">연결됨</span><button class="btn compact" id="broadcast-refresh">새로 동기화</button><button class="btn compact lime" id="broadcast-fullscreen">전체 화면</button></footer></section>`;
  root.querySelector('#broadcast-refresh').onclick=()=>read(true).then(schedule).catch(e=>{toast(e.message);});
  root.querySelector('#broadcast-fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{toast('브라우저의 F11 키로 전체 화면을 사용할 수 있습니다.');}};
  onFullscreen();if(room.status==='closed')terminal=true;
  update();
 }
 async function loadList(){
  if(listLoading||disposed)return;listLoading=true;
  try{const {rooms}=await api('broadcast/rooms');if(disposed)return;const target=root.querySelector('#broadcast-rooms');if(target)target.innerHTML=rooms.length?rooms.map(r=>`<a href="#broadcast/${r.code}" class="broadcast-room"><div><span class="broadcast-room-status ${r.status}">${statusName[r.status]}</span><h3>${esc(game(r.game))}</h3><p>${r.names.filter(Boolean).map(esc).join(' <span>VS</span> ')}</p></div><div><b>${r.code}</b><span>중계 열기 ↗</span></div></a>`).join(''):'<div class="empty-state"><h3>아직 중계할 경기가 없습니다.</h3><p>플레이어가 온라인 방을 만들면 여기에 표시됩니다.</p></div>';failures=0;}catch(e){if(!disposed){failures++;if([401,403].includes(e.status))error(e);else{const target=root.querySelector('#broadcast-rooms');if(target)target.textContent='방 목록을 불러오지 못했습니다. 잠시 후 다시 시도합니다.';}}}finally{listLoading=false;clearTimeout(timer);if(!disposed&&!terminal)timer=setTimeout(loadList,document.hidden?15000:failures?15000:8000);}
 }
 function gateway(){
  root.innerHTML=`<section class="page-heading"><p class="eyebrow">THE ARENA, ON THE BIG SCREEN</p><h1>우리의 승부를,<br>모두의 화면으로.</h1><p class="muted">중계 화면은 참가자 자리를 차지하지 않습니다. 경기 중에는 공개된 정보만 보여 줍니다.</p></section><section class="online-panel broadcast-code-entry"><div><span class="online-section-label">BROADCAST DESK</span><h2>방 코드로 바로 중계</h2></div><form id="broadcast-code"><label>방 코드<input name="code" class="room-code-input" minlength="6" maxlength="6" pattern="[A-Za-z2-9]{6}" autocomplete="off" placeholder="예: AB3DEF" required></label><button class="btn lime">중계 화면 열기</button><p class="form-error" role="alert"></p></form></section><section class="record-panel"><div class="broadcast-list-heading"><h2>중계 가능한 경기</h2><button class="text-button" id="broadcast-list-refresh">목록 새로고침</button></div><div id="broadcast-rooms" class="broadcast-room-list"><p class="muted">경기를 불러오는 중…</p></div></section>`;
  root.querySelector('#broadcast-code').onsubmit=async e=>{e.preventDefault();const f=e.target,button=f.querySelector('button');button.disabled=true;try{const code=new FormData(f).get('code').toUpperCase();await api(`broadcast/rooms/${code}`);if(!disposed)location.hash=`broadcast/${code}`;}catch(err){f.querySelector('.form-error').textContent=err.message;}finally{button.disabled=false;}};
  root.querySelector('#broadcast-list-refresh').onclick=loadList;loadList();
 }
 function onFullscreen(){const button=root.querySelector('#broadcast-fullscreen');if(button)button.textContent=document.fullscreenElement?'전체 화면 종료':'전체 화면';}
 function onVisibility(){if(allowed&&!document.hidden&&!disposed&&!terminal){clearTimeout(timer);if(code)poll();else loadList();}}
 if(!user){root.innerHTML='<div class="empty-state"><h2>중계 계정으로 로그인해 주세요</h2><p>관리자가 중계 전용 역할을 부여한 계정으로 접속합니다.</p><button class="btn lime" id="broadcast-login">로그인</button></div>';root.querySelector('#broadcast-login').onclick=auth;}
 else if(!['admin','broadcast'].includes(user.role))root.innerHTML='<div class="empty-state"><h2>중계 권한이 필요합니다</h2><p>관리자에게 중계 전용 계정을 요청해 주세요.</p></div>';
 else if(!code)gateway();
 else{code=code.toUpperCase();root.innerHTML='<div class="empty-state"><h2>중계 화면에 연결하는 중…</h2></div>';poll();tick=setInterval(()=>update(Date.now()-lastSync>15000?'연결 확인 중':failures?'연결 재시도 중':undefined),1000);}
 document.addEventListener('visibilitychange',onVisibility);
 document.addEventListener('fullscreenchange',onFullscreen);
 return {dispose(){disposed=true;clearTimeout(timer);clearInterval(tick);document.removeEventListener('visibilitychange',onVisibility);document.removeEventListener('fullscreenchange',onFullscreen);document.body.classList.remove('broadcast-display');},isPlaying:()=>false};
}
