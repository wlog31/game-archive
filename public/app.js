import {avatarMarkup} from './avatar.js';
import {mountShop} from './shop.js';
import {mountOnline} from './online.js';
import {startSocial,refreshLobby} from './social.js';
import {mountBroadcast} from './broadcast.js';
import {mountAdmin} from './admin.js';
import {art,palette} from './art.js';
const app=document.querySelector('#app'),dialog=document.querySelector('#dialog');
let online=null,avatarProfile=null;
let user=null,catalog=[],active=null,search='',category='all',view='lobby',clock;
const labels={practice:'컴퓨터와 연습',ai:'컴퓨터와 대결',duel:'일대일 대결',record:'기록 경기',lab:'자유 실험',party:'한 기기 팀 대전'};
const duelIds=new Set(['black-white','ultimate-ttt','dots-boxes','cant-stop','graph-territory','hidden-square','function-blackbox','code-breaker','battleship','coord-baseball']);
const aiIds=new Set(['black-white','ultimate-ttt','dots-boxes','cant-stop','graph-territory','hidden-square','battleship']);
const esc=s=>String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function api(path,data){const response=await fetch(`/api/${path}`,data===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const result=await response.json();if(!response.ok)throw Object.assign(new Error(result.error || '요청에 실패했습니다.'),{status:response.status});return result;}
function toast(message){const el=document.querySelector('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),4200);}
function setAvatarProfile(profile){
 avatarProfile=profile;
 const chip=document.querySelector('#profile .player-avatar');if(chip)chip.outerHTML=avatarMarkup(profile.equipped);
 const balance=document.querySelector('#coin-balance');if(balance)balance.textContent=`◉ ${profile.coins}`;
 const seat=document.querySelector('#seats .player-avatar');if(seat)seat.outerHTML=avatarMarkup(profile.equipped);
}
async function refreshProfile(){
 if(!user||user.role==='broadcast')return;
 const id=user.id;
 try{const {profile}=await api('avatar');if(user?.id===id)setAvatarProfile(profile);}catch{}
}
function modal(html){dialog.innerHTML=`<button class="modal-close" data-close aria-label="닫기">×</button>${html}`;dialog.showModal();dialog.querySelector('[data-close]').onclick=()=>dialog.close();}
function auth(register=false){
 modal(`<p class="eyebrow">PLAYER ACCESS</p><h2>${register?'새 플레이어 등록':'오락실에 어서 오세요'}</h2><p class="muted">${register?'가입 신청 후 관리자 승인이 필요해요.':'승인된 닉네임으로 이어서 플레이하세요.'}</p><form id="auth-form"><label>닉네임<input name="nickname" minlength="2" maxlength="12" required autocomplete="username" placeholder="한글·영문·숫자 2~12자"></label><label>비밀번호<input name="password" type="password" minlength="8" maxlength="128" required autocomplete="${register?'new-password':'current-password'}" placeholder="8자 이상"></label><p class="form-error" role="alert"></p><button class="btn lime" type="submit">${register?'가입 신청하기':'로그인'}</button></form><button class="text-button" id="auth-switch">${register?'이미 승인된 계정이 있나요? 로그인':'처음 오셨나요? 가입 신청'}</button>`);
 document.querySelector('#auth-switch').onclick=()=>{dialog.close();auth(!register);};
 document.querySelector('#auth-form').onsubmit=async e=>{e.preventDefault();const f=e.target,b=f.querySelector('[type="submit"]');b.disabled=true;try{const data=Object.fromEntries(new FormData(f));const result=await api(register?'register':'login',data);if(register){dialog.innerHTML=`<p class="success-icon">✓</p><h2>가입 신청 완료</h2><p class="muted">관리자가 승인한 뒤 로그인할 수 있어요.<br>신청한 닉네임은 <b>${esc(data.nickname)}</b>입니다.</p><button class="btn lime" data-close>확인</button>`;dialog.querySelector('[data-close]').onclick=()=>dialog.close();}else{user=result.user;avatarProfile=null;await refreshProfile();dialog.close();render();toast(`${user.nickname}님, 반가워요.`);}}catch(err){f.querySelector('.form-error').textContent=err.message;}finally{b.disabled=false;}};
}
function shell(){
 app.innerHTML=`<aside class="sidebar"><a href="#lobby" class="wordmark"><img class="logo" src="/icon.svg" alt="" width="34" height="34"> PLAYROOM<span class="logo-dot">®</span></a><p class="sidebar-caption">조금 더 진지한, 우리들의 오락실</p><nav aria-label="주 메뉴"><a href="#lobby" class="${view==='lobby'?'selected':''}"><span>▦</span>게임 라운지</a><a href="#online" class="${['online','room'].includes(view)?'selected':''}"><span>♟</span>온라인 대전</a><a href="#ranking" class="${view==='ranking'?'selected':''}"><span>♜</span>명예의 전당</a><a href="#records" class="${view==='records'?'selected':''}"><span>◷</span>나의 플레이 기록</a><a href="#shop" title="아바타 상점" class="${view==='shop'?'selected':''}"><span>♧</span>아바타 상점</a>${user?.role==='admin'?`<a href="#admin" class="${view==='admin'?'selected':''}"><span>⚙</span>플레이어 관리</a>`:''}</nav><div class="side-note"><span class="tiny-label">GOOD GAME, WELL PLAYED</span><p>한 판의 몰입.<br>한 수의 차이.</p><div class="mini-controller" aria-hidden="true">✚ <span>● ●</span></div></div><div class="sidebar-bottom"><span class="connection-dot"></span> 나만의 작은 아케이드 <span>v1.0</span></div></aside><div class="main-shell"><header class="topbar"><div class="breadcrumb">GAME ARCHIVE <span>/</span> ${view==='lobby'?'LOUNGE':['game','online','room'].includes(view)?'READY TO PLAY':view==='ranking'?'LEADERBOARD':view==='admin'?'ADMIN':'MY RECORDS'}</div><div class="account-actions">${user?`<a class="coin-chip" id="coin-balance" href="#shop" aria-label="내 코인, 아바타 상점 열기">◉ ${avatarProfile?.coins??0}</a><button class="user-chip" id="profile">${avatarMarkup(avatarProfile?.equipped)}${esc(user.nickname)}<small>${user.role==='admin'?'ADMIN':'PLAYER'}</small></button><button class="text-button" id="logout">로그아웃</button>`:`<button class="text-button" id="signup">가입 신청</button><button class="btn compact" id="login">로그인</button>`}</div></header><main id="content"></main><footer class="footer"><b>PLAYROOM</b><span>생각을 깨우는 게임, 함께 쌓는 기록.</span><span>PRESS PLAY. MAKE YOUR MOVE.</span></footer></div>`;
 document.querySelector('#login')?.addEventListener('click',()=>auth());document.querySelector('#signup')?.addEventListener('click',()=>auth(true));
 if(['admin','broadcast'].includes(user?.role))document.querySelector('.sidebar nav').insertAdjacentHTML('beforeend',`<a href="#broadcast" class="${view==='broadcast'?'selected':''}"><span>◉</span>중계실</a>`);
 if(user?.role==='broadcast'){
  document.querySelectorAll('.sidebar nav a').forEach(a=>{if(a.getAttribute('href')!=='#broadcast')a.remove();});
  document.querySelector('#profile small').textContent='BROADCAST';document.querySelector('#coin-balance')?.remove();
 }
 if(view==='shop')document.querySelector('.breadcrumb').textContent='GAME ARCHIVE / AVATAR STUDIO';
 if(view==='broadcast')document.querySelector('.breadcrumb').textContent='GAME ARCHIVE / BROADCAST';
 document.querySelector('#profile')?.addEventListener('click',()=>{
  modal(`<p class="eyebrow">PLAYER ACCOUNT</p><h2>${esc(user.nickname)}님의 계정</h2>${user.role!=='broadcast'?'<a class="btn compact" href="#shop" id="profile-shop">아바타 꾸미기 · 상점</a>':''}<p class="muted">비밀번호를 바꾸면 모든 기기에서 로그아웃됩니다.</p><form id="password-form"><label>현재 비밀번호<input name="currentPassword" type="password" required maxlength="128" autocomplete="current-password"></label><label>새 비밀번호<input name="newPassword" type="password" required minlength="8" maxlength="128" autocomplete="new-password"></label><label>새 비밀번호 확인<input name="confirmation" type="password" required minlength="8" maxlength="128" autocomplete="new-password"></label><p class="form-error" role="alert"></p><button class="btn lime" type="submit">비밀번호 변경</button></form>`);
  document.querySelector('#profile-shop')?.addEventListener('click',()=>dialog.close());
  document.querySelector('#password-form').onsubmit=async e=>{e.preventDefault();const f=e.target,data=Object.fromEntries(new FormData(f)),b=f.querySelector('button');if(['playing','starting'].includes(active?.phase)||online?.isPlaying()){f.querySelector('.form-error').textContent='경기를 마친 뒤 변경해 주세요.';return;}if(data.newPassword!==data.confirmation){f.querySelector('.form-error').textContent='새 비밀번호가 서로 다릅니다.';return;}b.disabled=true;try{await api('account/password',{currentPassword:data.currentPassword,newPassword:data.newPassword});user=null;avatarProfile=null;dialog.close();location.hash='lobby';render();toast('비밀번호를 변경했습니다. 다시 로그인해 주세요.');}catch(err){f.querySelector('.form-error').textContent=err.message;}finally{b.disabled=false;}};
 });
 document.querySelector('#logout')?.addEventListener('click',async()=>{if(['playing','starting'].includes(active?.phase)||online?.isPlaying()){toast('경기를 마친 뒤 로그아웃해 주세요.');return;}try{await api('logout',{});user=null;avatarProfile=null;location.hash='lobby';render();}catch(e){toast(e.message);}});
}
const categories=[['simulation','시뮬레이션'],['duel','1대1 대결'],['party','다인 대결'],['record','기록 도전']];
const tag=g=>categories.find(([id])=>id===g.category)?.[1] || '';
const time={'splendor':'15–25','traitor':'15–25','codenames':'10–20','black-white':'8–12','ultimate-ttt':'5–15','dots-boxes':'5–10','cant-stop':'10–15','battleship':'10–20'};
function card(g){return `<button class="game-card" data-game="${g.id}" style="--card-accent:${palette(g.id)[0]}"><div class="card-art">${art(g.id)}<span class="card-play">▶</span><span class="card-type">${tag(g)}</span></div><div class="card-copy"><div class="card-title"><h3>${g.title}</h3><span>${g.id==='splendor'?'2–4P':g.id==='traitor'?'5–6P':g.id==='codenames'?'4+P':duelIds.has(g.id)?'1–2P':'1P'}</span></div><p>${esc(g.summary)}</p><div class="card-meta"><span>${g.type==='simulations'?'자유롭게 실험':'◷ '+(time[g.id] || '5–10')+'분'}</span><span>${g.id==='splendor'?'장비 · 연구 전략':g.id==='traitor'?'토론 · 배신자 추리':g.id==='codenames'?'연상 · 팀 대전':duelIds.has(g.id)?'전략 · 대결':g.type==='simulations'?'관찰 · 탐구':'퍼즐 · 도전'}</span></div></div></button>`;}
function bindGames(){document.querySelectorAll('[data-game]').forEach(el=>el.onclick=()=>{if(!user){auth();return;}location.hash=`game/${el.dataset.game}`;});}
function lobby(){
 const c=document.querySelector('#content');c.innerHTML=`<section class="lounge-heading"><div><p class="eyebrow">YOUR NEXT GOOD GAME</p><h1>오늘은 어떤 한 판?</h1><p class="muted">가볍게 시작해서, 제대로 몰입하는 시간.</p></div><span class="library-count"><b>${catalog.length}</b> GAMES & LABS</span></section><section class="featured"><button class="feature feature-main" data-game="black-white"><div class="feature-text"><span class="pill">SPOTLIGHT · 심리 전략</span><h2>숫자는 숨기고.<br>승부는 드러내고.</h2><p>아홉 장의 타일, 단 한 번의 선택.<br>흑과 백 사이에서 상대의 수를 읽으세요.</p><span class="feature-cta">흑과 백 플레이 <span>▶</span></span></div><div class="feature-art">${art('black-white',true)}</div><span class="feature-bottom">BLACK & WHITE <span>01 / 02</span></span></button><button class="feature feature-alt" data-game="ultimate-ttt"><span class="pill">NEXT LEVEL · 보드게임</span><h2>작은 판 너머,<br>더 큰 한 수.</h2><div class="alt-art">${art('ultimate-ttt',true)}</div><span class="feature-cta">얼티밋 틱택토 <span>▶</span></span></button></section><section class="library"><div class="library-header"><h2>게임 라이브러리 <span id="library-result-count" aria-live="polite">${catalog.length}</span></h2><label class="search"><span>⌕</span><input id="search" aria-label="게임 검색" placeholder="어떤 게임을 찾고 있나요?" value="${esc(search)}"></label></div><div class="filters" role="group" aria-label="게임 분류">${[['all','모든 게임'],...categories].map(([id,name])=>`<button data-filter="${id}" class="filter ${category===id?'active':''}" aria-pressed="${category===id}">${name} <span class="filter-count">${id==='all'?catalog.length:catalog.filter(g=>g.category===id).length}</span></button>`).join('')}<span class="filter-note">마음에 드는 게임을 골라 준비하세요</span></div><div id="games" class="game-grid"></div></section><section class="lounge-bottom"><div><span class="line-icon">◈</span><div><b>준비는 함께, 승부는 공정하게.</b><p>게임 설명은 준비실에서. 계산 도우미는 연습할 때만.</p></div></div><a href="#ranking">명예의 전당 둘러보기</a></section>`;
 const draw=()=>{
  const query=search.trim().toLocaleLowerCase('ko-KR');
  const filtered=catalog.filter(g=>(!query || (g.title+' '+g.summary).toLocaleLowerCase('ko-KR').includes(query)) && (category==='all'||g.category===category));
  document.querySelector('#library-result-count').textContent=filtered.length;
  document.querySelector('#games').innerHTML=filtered.map(card).join('')||'<div class="empty-state">이 카테고리에서 찾는 게임이 없어요. 검색어나 카테고리를 바꿔 보세요.</div>';
  bindGames();
 };
 document.querySelector('#search').oninput=e=>{search=e.target.value;draw();};
 document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{
  category=b.dataset.filter;
  document.querySelectorAll('[data-filter]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b));});
  draw();
 });draw();bindGames();
}
function recordTitle(m){
 const previous={'splendor':'스플렌더','codenames':'코드네임','cant-stop':'캔트 스탑'},settings=JSON.parse(m.settings||'{}');
 const version=Array.isArray(settings)?settings.find(s=>s?.key==='rulesVersion')?.value:settings.rulesVersion;
 return previous[m.game]&&version!==2?previous[m.game]+' · 이전 규칙':catalog.find(g=>g.id===m.game)?.title||m.game;
}
function modes(g){if(g.id==='codenames')return ['party'];if(g.type==='simulations')return ['lab'];return ['practice',...(aiIds.has(g.id)?['ai']:[]),...(duelIds.has(g.id)?['duel']:[]),'record'];}
function frame(){return document.querySelector('#stage');}
function post(type,data={}){frame()?.contentWindow?.postMessage({type,...data},location.origin);}
function loadFrame(){active.loaded=false;const f=frame();f.src='/games/frame.html';}
function resetReady(){if(active?.phase!=='ready')return;active.ready=[false,false];updateReady();}
function updateReady(){
 if(!active)return;const duel=active.mode==='duel';
 for(let i=0;i<2;i++){const b=document.querySelector(`[data-ready="${i}"]`);if(b){b.disabled=i===1&&!active.opponent;b.classList.toggle('is-ready',active.ready[i]);b.textContent=active.ready[i]?'✓ 준비 완료':'준비하기';}document.querySelector(`[data-seat="${i}"]`)?.classList.toggle('ready',active.ready[i]);}
 const start=document.querySelector('#launch');if(start){start.disabled=!active.loaded || !active.ready[0] || (duel&&!active.ready[1]);start.textContent=start.disabled?'모두 준비되면 시작할 수 있어요':active.mode==='lab'?'실험 시작':'게임 시작';}
}
function seats(){
 if(active.mode==='party') {
  document.querySelector('#seats').innerHTML=`<article class="player-seat" data-seat="0"><div class="seat-label">SUN TEAM</div><div class="seat-identity"><span class="seat-avatar">●</span><div><h3>해 팀</h3><small>팀장 1명 + 추리하는 팀원</small></div></div><button class="btn ready-button" data-ready="0">두 팀 준비하기</button></article><div class="versus">VS</div><article class="player-seat opponent"><div class="seat-label">MOON TEAM</div><div class="seat-identity"><span class="seat-avatar pink">◆</span><div><h3>달 팀</h3><small>팀장 1명 + 추리하는 팀원</small></div></div><div class="bot-ready">한 기기를 번갈아 사용합니다</div></article>`;
  document.querySelector('[data-ready="0"]').onclick=()=>{active.ready[0]=!active.ready[0];updateReady();};updateReady();return;
 }
 const record=active.mode==='record',lab=active.mode==='lab',solo=!aiIds.has(active.game.id);
 const opponent=lab?'확률 실험실':record?'나의 최고 기록':solo?'퍼즐 챌린지':'ARCADE BOT';
 document.querySelector('#seats').innerHTML=`<article class="player-seat" data-seat="0"><div class="seat-label">PLAYER 01</div><div class="seat-identity">${avatarMarkup(avatarProfile?.equipped)}<div><h3>${esc(user.nickname)}</h3><small>나 · ${user.role==='admin'?'관리자':'플레이어'}</small></div></div><a class="text-button" href="#shop">아바타 꾸미기 ↗</a><button class="btn ready-button" data-ready="0">준비하기</button></article><div class="versus">${record||solo?'★':'VS'}</div><article class="player-seat opponent" data-seat="1"><div class="seat-label">${record||solo?'YOUR CHALLENGE':'COMPUTER'}</div><div class="seat-identity"><span class="seat-avatar pink">${lab?'◈':record||solo?'♜':'▧'}</span><div><h3>${opponent}</h3><small>${lab?'조건을 바꿔 자유롭게 관찰해요':active.mode==='practice'?'도우미와 함께 연습해요':record?'도우미 없이 도전해요':'공정한 조건으로 겨뤄요'}</small></div></div><div class="bot-ready">✓ ${lab?'실험 준비 완료':record||solo?'도전 준비 완료':'언제나 준비 완료'}</div></article>`;
 document.querySelector('[data-ready="0"]').onclick=()=>{active.ready[0]=!active.ready[0];updateReady();};
 updateReady();
}
function readyRoom(g){
 if(['traitor','splendor'].includes(g.id)){location.hash='online/'+g.id;return;}
 if(!user){document.querySelector('#content').innerHTML='<div class="empty-state"><h2>플레이어 로그인이 필요해요</h2><p>관리자가 승인한 계정으로 로그인해 주세요.</p><button class="btn lime" id="gate-login">로그인</button></div>';document.querySelector('#gate-login').onclick=()=>auth();return;}
 active={game:g,mode:modes(g)[0],phase:'ready',ready:[false,false],loaded:false,settings:[],match:null,opponent:null};
 const c=document.querySelector('#content');c.innerHTML=`<div class="room-top"><a href="#lobby" class="back-link">‹ 게임 라운지</a><span class="room-state">READY ROOM</span></div><section class="room-heading"><div><p class="eyebrow">${tag(g)}</p><h1>${g.title}</h1><p class="muted">${esc(g.summary)}</p></div><div class="room-mini-art">${art(g.id)}</div></section><div id="ready-content"><div class="room-tabs" role="group" aria-label="경기 모드">${modes(g).map(m=>`<button data-mode="${m}" class="${m===active.mode?'selected':''}">${labels[m]}</button>`).join('')}</div><div id="mode-notice" class="mode-notice"></div><section id="seats" class="seats"></section><div class="setup-heading"><h2>이번 판의 설정</h2><span>설정을 바꾸면 준비가 해제됩니다</span></div></div><section class="stage-wrap"><div id="play-hud" hidden></div><iframe id="stage" title="${esc(g.title)} 게임 설정과 플레이" scrolling="no" sandbox="allow-scripts allow-same-origin"></iframe></section><div id="pregame-bottom"><details class="room-rules"><summary>시작 전에 게임 설명 읽기 <span>HOW TO PLAY</span></summary><div id="rules"><p>${esc(g.summary)}</p></div></details><div class="launch-row"><p id="ready-help"></p><button id="launch" class="btn lime" disabled>모두 준비되면 시작할 수 있어요</button></div></div><div id="match-result" hidden></div>`;
 function notice(){document.querySelector('#mode-notice').textContent=active.mode==='party'?'팀마다 팀장과 팀원을 정하세요. 팀장만 정답표를 봅니다. 한 기기 팀 대전은 개인 전적과 순위에 반영되지 않습니다.':active.mode==='practice'?'연습에서는 계산 도우미와 보조 기록을 사용할 수 있어요. 승률과 순위에는 반영되지 않습니다.':active.mode==='lab'?'원하는 조건으로 실험하세요. 실험 결과는 승률과 순위에 반영되지 않습니다.':'보조 기록·계산 도우미·무르기 없이 플레이합니다. 완료한 경기만 전적에 저장됩니다.'+(active.mode==='ai'?' 중간(보통) 승리 +20코인 · 어려움 승리 +30코인. 쉬움은 코인이 지급되지 않아요.':'');document.querySelector('#ready-help').textContent=active.mode==='party'?'두 팀이 준비되면 준비하기를 누르세요.':active.mode==='duel'?'두 플레이어가 모두 준비해야 시작합니다.':'캐릭터와 설정을 정하고 준비해 주세요.';}
 document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{if(active.phase!=='ready')return;if(b.dataset.mode==='duel'){location.hash='online/'+g.id;return;}active.mode=b.dataset.mode;active.opponent=null;active.proof=null;active.ready=[false,false];document.querySelectorAll('[data-mode]').forEach(x=>x.classList.toggle('selected',x===b));notice();seats();loadFrame();});
 document.querySelector('#launch').onclick=launch;notice();seats();loadFrame();
}
async function launch(){
 if(!active?.loaded || !active.ready[0] || active.mode==='duel'&&!active.ready[1])return;
 const run=active;run.phase='starting';document.querySelector('#launch').disabled=true;
 try {
  if(!['practice','lab','party'].includes(run.mode))run.match=(await api('matches',{game:run.game.id,mode:run.mode,proof:run.proof,settings:run.settings})).match;
  if(active!==run)return;
  run.phase='playing';run.startedAt=Date.now();
  document.querySelector('#ready-content').hidden=true;document.querySelector('#pregame-bottom').remove();document.querySelector('.room-heading').hidden=true;
  document.querySelector('.room-state').textContent='GAME IN PROGRESS';
  const hud=document.querySelector('#play-hud');hud.hidden=false;hud.innerHTML=`<div><span class="live-badge">${labels[run.mode]}</span><b>${esc(run.game.title)}</b></div><div class="hud-players"><span>${avatarMarkup(avatarProfile?.equipped)} ${run.mode==='party'?'해 팀':esc(user.nickname)}</span><span class="muted">${run.mode==='record'?'CHALLENGE':'VS'}</span><span>${run.mode==='party'?'달 팀':esc(run.opponent?.nickname || 'ARCADE BOT')}</span></div><time id="timer">00:00</time><button class="text-button" id="leave-game">나가기</button>`;
  document.querySelector('#leave-game').onclick=()=>leave();clearInterval(clock);clock=setInterval(()=>{const t=document.querySelector('#timer');if(t){const seconds=Math.floor((Date.now()-run.startedAt)/1000);t.textContent=`${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;}},1000);
  document.querySelector('.stage-wrap').classList.add('playing');post('start');window.scrollTo({top:0,behavior:'smooth'});
 }catch(e){run.phase='ready';updateReady();toast(e.message);}
}
async function finish(data){
 if(!active || active.phase!=='playing')return;const run=active;run.phase='finished';clearInterval(clock);run.result={outcome:data.outcome,score:data.score};
 document.querySelector('.room-state').textContent='GAME COMPLETE';
 const box=document.querySelector('#match-result');box.hidden=false;box.innerHTML=`<div><span class="eyebrow">GG, WELL PLAYED</span><h2>${run.mode==='party'?'팀 대전 완료':data.outcome==='win'?'멋진 한 판, 승리!':data.outcome==='draw'?'팽팽했던 승부, 무승부!':'다음 한 수를 기대할게요.'}</h2><p id="save-status">${run.match?'전적을 저장하고 있어요…':run.mode==='party'?'팀 대전은 개인 전적과 순위에 반영되지 않습니다.':'연습·실험은 전적에 반영되지 않습니다.'}</p></div><div class="result-actions"><button class="btn lime" id="rematch" ${run.match?'disabled':''}>다시 준비하기</button><a class="btn" href="#records">플레이 기록</a></div>`;
 document.querySelector('#rematch').onclick=()=>{dispose();readyRoom(run.game);};
 if(run.match)await saveResult(run);
}
async function saveResult(run){try{const result=await api(`matches/${run.match.id}`,run.result);run.reward=result.reward||0;run.saved=true;void refreshProfile();if(active===run && document.querySelector('#rematch'))document.querySelector('#rematch').disabled=false;const el=active===run?document.querySelector('#save-status'):null;if(el)el.innerHTML='전적 저장 완료 · 내 기록과 순위에 반영되었습니다.'+(run.reward?`<span class="reward-note">승리 보상 +${run.reward} 코인! <a href="#shop">상점에서 꾸미기 ↗</a></span>`:'');}catch(e){const el=document.querySelector('#save-status');if(el){el.innerHTML=`${esc(e.message)} <button class="text-button" id="retry-save">다시 저장</button>`;document.querySelector('#retry-save').onclick=()=>saveResult(run);}}}
function leave(){
 if(active?.phase==='playing' || active?.phase==='starting'){modal('<p class="eyebrow">LEAVE GAME</p><h2>이번 경기를 종료할까요?</h2><p class="muted">진행 중인 경기는 중단 처리됩니다.</p><div class="modal-actions"><button class="btn" id="keep">계속 플레이</button><button class="btn lime" id="quit">나가기</button></div>');document.querySelector('#keep').onclick=()=>dialog.close();document.querySelector('#quit').onclick=async()=>{dialog.close();if(active?.match){try{await api(`matches/${active.match.id}`,{abandon:true});}catch(e){toast(e.message);return;}}dispose();location.hash='lobby';};}
 else {dispose();location.hash='lobby';}
}
function dispose(){clearInterval(clock);post('dispose');active=null;}
window.addEventListener('message',event=>{
 if(event.origin!==location.origin || event.source!==frame()?.contentWindow || !active)return;
 const d=event.data;
 if(d.type==='ready')post('init',{id:active.game.id,mode:active.mode,names:[user.nickname,active.opponent?.nickname || '컴퓨터']});
 if(d.type==='height')frame().style.height=`${Math.max(100,Math.min(5000,d.height))}px`;
 if(d.type==='loaded'){active.loaded=true;active.settings=d.settings;const rules=document.querySelector('#rules');if(rules && d.rules)rules.innerHTML=d.rules.replace(/<summary>[\s\S]*?<\/summary>/g,'');updateReady();}
 if(d.type==='settings'){active.settings=d.settings;resetReady();}
 if(d.type==='finished')finish(d);
 if(d.type==='leave')leave();
});
async function records(ranking=false){
 const c=document.querySelector('#content');if(!user){c.innerHTML='<div class="empty-state"><h2>로그인하면 기록을 볼 수 있어요</h2><button class="btn lime" id="gate-login">로그인</button></div>';document.querySelector('#gate-login').onclick=()=>auth();return;}
 c.innerHTML=`<section class="page-heading"><p class="eyebrow">${ranking?'HALL OF FAME':'YOUR PLAY HISTORY'}</p><h1>${ranking?'명예의 전당':'나의 플레이 기록'}</h1><p class="muted">한 판씩 쌓이는 도전의 흔적. 연습 경기는 포함하지 않아요.</p></section><div class="record-filters"><label>게임<select id="stat-game"><option value="">모든 게임</option>${catalog.filter(g=>g.type!=='simulations').map(g=>`<option value="${g.id}">${g.title}</option>`).join('')}</select></label><label>경기<select id="stat-mode"><option value="">모든 기록 경기</option><option value="duel">온라인 대결</option><option value="ai">컴퓨터 대결</option><option value="record">개인 기록</option></select></label></div><div id="stats-body"><p class="muted">기록을 불러오는 중…</p></div>`;
 async function draw(){try{const data=await api(`stats?game=${document.querySelector('#stat-game').value}&mode=${document.querySelector('#stat-mode').value}`);if(!document.querySelector('#stats-body'))return;const mine=data.me || {played:0,wins:0,rate:0};document.querySelector('#stats-body').innerHTML=ranking?`<div class="ranking-intro"><span>순위는 승리 3점 · 무승부 1점으로 정합니다.</span><span>동점이면 승률 순</span></div>${data.ranking.filter(r=>r.played).length?`<div class="table-wrap"><table class="ranking-table"><thead><tr><th>순위</th><th>플레이어</th><th>승점</th><th>경기</th><th>승 / 무 / 패</th><th>승률</th></tr></thead><tbody>${data.ranking.filter(r=>r.played).map(r=>`<tr class="${r.id===user.id?'mine':''}"><td><span class="rank ${r.rank<=3?'top':''}">${r.rank<=3?'♜ ':''}${r.rank}</span></td><td>${avatarMarkup(r.avatar)}<b>${esc(r.nickname)}</b>${r.id===user.id?' <small>나</small>':''}</td><td>${r.points}</td><td>${r.played}</td><td>${r.wins} / ${r.draws} / ${r.losses}</td><td>${r.rate}%</td></tr>`).join('')}</tbody></table></div>`:empty('첫 번째 주인공을 기다리고 있어요','기록 경기를 마치면 이곳에 순위가 표시됩니다.')}`:`<div class="stat-cards">${[['총 경기',mine.played],['승리',mine.wins],['전체 승률',mine.rate+'%'],['순위',data.ranking.find(r=>r.id===user.id)?.rank?data.ranking.find(r=>r.id===user.id).rank+'위':'—']].map(([l,v])=>`<article><span>${l}</span><strong>${v}</strong></article>`).join('')}</div><section class="record-panel"><h2>상대별 전적</h2>${data.h2h.length?`<div class="h2h-grid">${data.h2h.map(h=>`<article>${avatarMarkup(h.avatar)}<div><b>${esc(h.nickname)}</b><p>${h.wins}승 ${h.draws}무 ${h.losses}패</p></div><strong>${h.rate}%</strong></article>`).join('')}</div>`:empty('아직 만난 상대가 없어요','온라인 대결을 마치면 상대별 승률이 남습니다.')}</section><section class="record-panel"><h2>최근 플레이</h2>${data.recent.length?`<div class="table-wrap"><table><thead><tr><th>게임</th><th>상대 / 모드</th><th>결과</th><th>기록</th><th>날짜</th></tr></thead><tbody>${data.recent.map(m=>`<tr><td>${esc(recordTitle(m))}</td><td>${esc(m.opponent)}<small>${m.game==='splendor'?'2~4인 온라인 대전':labels[m.mode]}</small></td><td><span class="outcome ${m.outcome || ''}">${m.status==='abandoned'?'중단':m.status==='playing'?'진행 중':{win:'승리',loss:'패배',draw:'무승부'}[m.outcome]}</span></td><td>${m.score ?? '—'}${m.rank?'점 · '+m.rank+'위':''}</td><td>${new Date(m.created_at).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})}</td></tr>`).join('')}</tbody></table></div>`:empty('아직 남긴 기록이 없어요','마음에 드는 게임으로 첫 도전을 시작하세요.')}</section>`;}catch(e){const el=document.querySelector('#stats-body');if(el){el.innerHTML='<p class="form-error">'+esc(e.message)+'</p><button class="btn" id="reload-stats">다시 불러오기</button>';document.querySelector('#reload-stats').onclick=draw;}}}
 document.querySelector('#stat-game').onchange=draw;document.querySelector('#stat-mode').onchange=draw;await draw();
}
const empty=(title,description)=>`<div class="empty-state"><span class="empty-symbol">◈</span><h3>${title}</h3><p>${description}</p></div>`;
function render(){
 online?.dispose();online=null;
 const hash=location.hash.slice(1)||'lobby',parts=hash.split('/');view=parts[0];
 if(user?.role==='broadcast'&&view!=='broadcast'){const invited=view==='room'&&/^[A-Za-z2-9]{6}$/.test(parts[1]||'')?parts[1].toUpperCase():null;history.replaceState(null,'','#broadcast'+(invited?'/'+invited:''));view='broadcast';parts.splice(0,parts.length,'broadcast',...(invited?[invited]:[]));lastHash=location.hash;}
 shell();refreshLobby();if(user&&user.role!=='broadcast'&&view!=='shop')void refreshProfile();
 if(view==='online'||view==='room'){online=mountOnline({root:document.querySelector('#content'),api,user,catalog,toast,auth:()=>auth(),onFinished:refreshProfile,gameId:view==='online'?parts[1]:null,code:view==='room'?parts[1]:null});}
 else if(view==='broadcast'){online=mountBroadcast({root:document.querySelector('#content'),api,user,catalog,toast,auth:()=>auth(),code:parts[1]});}
 else if(view==='game'){const g=catalog.find(g=>g.id===parts[1]);if(g)readyRoom(g);else location.hash='lobby';}
 else if(view==='shop')mountShop({root:document.querySelector('#content'),user,api,auth:()=>auth(),toast,onProfile:setAvatarProfile});
 else if(view==='ranking')records(true);else if(view==='records')records();else if(view==='admin')mountAdmin({root:document.querySelector('#content'),api,user,toast});else lobby();
}
let lastHash=location.hash;
window.addEventListener('hashchange',()=>{
 if(active?.phase==='playing' || active?.phase==='starting') {
  const destination=location.hash;history.replaceState(null,'',lastHash || '#lobby');leave();return;
 }
 if(active?.phase==='finished' && active.match && !active.saved){history.replaceState(null,'',lastHash);toast('전적 저장을 마치거나 다시 저장을 눌러 주세요.');return;}
 online?.dispose();online=null;dispose();lastHash=location.hash;render();window.scrollTo(0,0);
});
window.addEventListener('beforeunload',e=>{if(active?.phase==='playing' || active?.phase==='starting' || active?.phase==='finished'&&active.match&&!active.saved){e.preventDefault();e.returnValue='';}});
try{[catalog,{user}]=await Promise.all([fetch('/catalog.json').then(r=>r.json()),api('me')]);}catch(e){toast(e.message);}
const order=['black-white','ultimate-ttt','dots-boxes','cant-stop','codenames','hidden-square','battleship','lights-out','code-breaker','coord-baseball','graph-territory','function-blackbox','money-bug','potion-lab','equation-balance','coin-sim','dice-sim','event-sim'];catalog.sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id));render();

startSocial({api,getUser:()=>user,catalog,toast,canJoin:()=>!['playing','starting'].includes(active?.phase)&&!(active?.phase==='finished'&&active.match&&!active.saved)&&!online?.isPlaying()});
