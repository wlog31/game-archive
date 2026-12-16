import {avatarMarkup} from './avatar.js';
import {render as rules} from './games/items/traitor/index.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const roleName=r=>r==='traitor'?'배신자':'요원';
const phases={proposal:'팀 제안',discussion:'90초 토론',vote:'팀 승인 투표',mission:'비밀 임무',result:'임무 결과',ended:'경기 종료'};
const button=(label,action)=>`<button class="btn lime" data-request data-traitor-action='${esc(JSON.stringify(action))}'>${label}</button>`;

export function traitorBoard(room,draft={}) {
  const s=room.gameState,me=room.seat,watch=room.spectator,over=room.status==='finished';
  const names=seats=>seats.map(i=>esc(room.names[i])).join(' · ');
  if(!s)return `<div class="mode-notice">5~6명이 각자 기기에서 입장하고 모두 준비하면 시작합니다. 같은 장소에서 말로 토론하거나, 외부 음성 통화에 먼저 접속해 주세요.</div><div class="traitor-players">${room.names.map((n,i)=>`<article class="online-panel ${room.ready[i]?'is-ready':''}"><small>${i===0?'방장':`플레이어 ${i+1}`}${i===me?' · 나':''}</small>${avatarMarkup(room.appearances?.[i])}<h3>${esc(n)}</h3><p>${room.ready[i]?'✓ 준비 완료':'준비 중'}</p>${!watch&&i===me?`<button id="traitor-ready" data-request class="btn ${room.ready[i]?'':'lime'}">${room.ready[i]?'준비 취소':'준비하기'}</button>`:''}</article>`).join('')}</div><p class="online-ready-note">현재 ${room.names.length} / 6명 · ${room.names.length<5?`${5-room.names.length}명 이상 더 필요합니다.`:'모두 준비하면 자동으로 시작합니다.'}</p>${rules()}`;
  let controls='';
  if(['proposal','discussion'].includes(s.phase)&&s.leader===me&&!watch) {
    const key=`${s.mission}/${s.leader}/${s.history.length}`;
    if(draft.traitorKey!==key){draft.traitorKey=key;draft.traitorTeam=[...s.team];}
    controls=`<form id="traitor-team"><fieldset><legend>임무 참가자 ${s.sizes[s.mission]}명 선택 · 나도 선택 가능</legend><div class="traitor-team-options">${room.names.map((n,i)=>`<label><input type="checkbox" name="team" value="${i}" ${draft.traitorTeam.includes(i)?'checked':''}>${esc(n)}${i===me?' (나)':''}</label>`).join('')}</div></fieldset><button class="btn lime" data-request type="submit" ${draft.traitorTeam.length!==s.sizes[s.mission]?'disabled':''}>${s.phase==='proposal'?'팀 제안하고 토론 시작':'수정한 팀 제출'}</button><p class="muted">${s.phase==='discussion'?'선택 변경 후 제출을 눌러야 반영됩니다. 토론 시간은 늘어나지 않습니다.':'팀을 제출하면 90초 토론이 시작됩니다.'}</p></form>`;
  }
  if(s.phase==='vote')controls=`<p>${s.voteCount} / ${s.count}명 투표 완료 · 전원 제출 후 개인별 찬반 공개</p>${watch?'':s.voted?'<p class="traitor-notice">투표를 제출했습니다. 나머지 참가자를 기다립니다.</p>':`<div class="traitor-actions">${button('이 팀에 찬성',{type:'vote',approve:true})}${button('이 팀에 반대',{type:'vote',approve:false})}</div><p class="muted">한 번 제출하면 바꿀 수 없습니다. 동률은 부결입니다.</p>`}`;
  if(s.phase==='mission')controls=`<p>${s.actionCount} / ${s.team.length}명 행동 제출 · 전원 제출 후 방해 개수만 공개</p>${watch?'':!s.team.includes(me)?'<p class="traitor-notice">임무 참가자가 행동을 고르고 있습니다.</p>':s.acted?'<p class="traitor-notice">행동을 제출했습니다. 결과를 기다립니다.</p>':`<div class="traitor-actions">${button('수행',{type:'mission',sabotage:false})}${s.role==='traitor'?button('방해',{type:'mission',sabotage:true}):''}</div><p class="muted">제출한 행동은 바꿀 수 없습니다.</p>`}`;
  if(s.phase==='result')controls=`<p class="traitor-notice">이번 임무 ${s.history.at(-1).sabotages?'실패':'성공'} · 방해 ${s.history.at(-1).sabotages}개</p>${!watch&&me===s.leader?button('다음 임무 시작',{type:'next'}):'<p>대장이 다음 임무를 시작하면 대장도 다음 사람으로 바뀝니다.</p>'}`;
  if(over)controls=`<h2>${s.winner?`${roleName(s.winner)} 팀 승리!`:'경기 취소'}</h2><p>${esc(s.reason)}</p>${s.roles?`<ul class="traitor-role-list">${room.names.map((n,i)=>`<li><b>${esc(n)}</b> · ${roleName(s.roles[i])}</li>`).join('')}</ul>`:''}<p class="muted">개인 전적과 순위에는 반영하지 않습니다.</p>${!watch&&s.winner&&s.roles?.[me]===s.winner?'<p class="reward-note">승리 보상 +30 코인! <a href="#shop">아바타 상점 ↗</a></p>':''}${!watch&&me===0?'<button id="traitor-rematch" data-request class="btn lime">새 대결 준비</button>':''}`;
  return `<div class="traitor-score"><article><small>요원 · 성공</small><strong>${s.successes} / 3</strong></article><article><small>배신자 · 실패</small><strong>${s.failures} / 3</strong></article></div>
  <div class="traitor-avatar-roster">${room.names.map((n,i)=>`<span class="player-look">${avatarMarkup(room.appearances?.[i])}<span>${esc(n)}</span></span>`).join('')}</div>
  ${!watch&&!over?`<section class="traitor-private"><button class="btn" id="traitor-role">${draft.traitorRole?'역할 가리기':'내 역할 확인'}</button>${draft.traitorRole?`<div><strong>당신은 ${roleName(s.role)}입니다.</strong><p>${s.role==='traitor'?`배신자: ${names(s.allies)} · 수행하거나 방해해 신뢰를 흔드세요.`:'임무를 성공시키고, 기록에서 배신자를 추리하세요.'}</p></div>`:'<p>자기 화면에서만 확인하세요. 다른 창으로 이동하면 역할을 가립니다.</p>'}</section>`:''}
  <section class="online-panel traitor-phase"><div class="traitor-phase-heading"><div><p class="eyebrow">MISSION ${s.mission+1} / 5 · ${s.sizes[s.mission]}명</p><h2>${phases[s.phase]}</h2></div>${!over&&!watch?'<time id="turn-deadline" aria-label="단계 남은 시간"></time>':''}</div>
  ${!over?`<p>대장 <b>${esc(room.names[s.leader])}</b> · 연속 부결 ${s.rejections} / 5</p><p class="traitor-current-team">${s.team.length?`제안된 팀: <b>${names(s.team)}</b>`:'대장이 팀을 제안하고 있습니다.'}</p>`:''}
  ${s.phase==='discussion'?'<div class="traitor-notice"><b>지금은 말로 토론할 시간입니다.</b><p>대면 또는 외부 음성 통화로 이야기하세요. 타이머가 끝나면 마지막으로 제출한 팀으로 자동 투표합니다.</p><p>“왜 이 팀을 골랐어?” “지난 실패 팀에서 누구를 바꾸면 좋을까?”</p></div>':''}${controls}</section>
  <section class="online-panel traitor-history"><h2>공개 작전 기록</h2>${s.history.length?`<div class="traitor-table-scroll"><table><thead><tr><th>임무</th><th>대장 · 팀</th>${room.names.map(n=>`<th>${esc(n)}</th>`).join('')}<th>결과</th></tr></thead><tbody>${s.history.map(h=>`<tr><th>${h.mission+1}</th><td><b>${esc(room.names[h.leader])}</b><br>${names(h.team)}</td>${h.votes.map(v=>`<td class="${v?'traitor-yes':'traitor-no'}">${v?'찬성':'반대'}</td>`).join('')}<td>${!h.approved?'부결':h.sabotages===null?'임무 중':h.sabotages?`실패 · 방해 ${h.sabotages}`:'성공 · 방해 0'}</td></tr>`).join('')}</tbody></table></div>`:'<p class="muted">투표가 완료되면 팀 구성과 각자의 찬반이 여기에 남습니다.</p>'}</section>`;
}
export function bindTraitor(root,room,draft,{send,redraw}) {
  root.querySelector('#traitor-ready')?.addEventListener('click',()=>send('ready',{ready:!room.ready[room.seat]}));
  root.querySelector('#traitor-rematch')?.addEventListener('click',()=>{draft.traitorRole=false;send('rematch');});
  root.querySelector('#traitor-role')?.addEventListener('click',()=>{draft.traitorRole=!draft.traitorRole;redraw();});
  root.querySelector('#traitor-team')?.addEventListener('change',e=>{const form=e.currentTarget;draft.traitorTeam=[...new FormData(form).getAll('team')].map(Number);form.querySelector('button').disabled=draft.traitorTeam.length!==room.gameState.sizes[room.gameState.mission];});
  root.querySelector('#traitor-team')?.addEventListener('submit',e=>{e.preventDefault();send('move',{action:{type:'team',team:[...draft.traitorTeam]}});});
  root.querySelectorAll('[data-traitor-action]').forEach(el=>el.onclick=()=>send('move',{action:JSON.parse(el.dataset.traitorAction)}));
}
