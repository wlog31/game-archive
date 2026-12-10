const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels={pending:'승인 대기',approved:'승인됨',rejected:'거절됨',suspended:'이용 정지'};
export async function mountAdmin({root,api,user,toast}) {
 if(user?.role!=='admin'){root.innerHTML='<div class="empty-state"><h2>관리자 전용 화면입니다</h2><p>관리자 계정으로 로그인해 주세요.</p></div>';return;}
 root.innerHTML='<section class="page-heading"><p class="eyebrow">PLAYER & BROADCAST MANAGEMENT</p><h1>계정 관리</h1><p class="muted">가입 신청을 승인하고, 경기에 참가하는 플레이어와 화면을 송출하는 중계 전용 계정을 지정하세요.</p></section><div id="admin-users">불러오는 중…</div>';
 async function draw(){
  const target=root.querySelector('#admin-users');if(!target)return;
  try{
   const {users}=await api('admin/users');if(!root.contains(target))return;
   target.innerHTML=`<div class="admin-summary">가입 대기 <b>${users.filter(u=>u.status==='pending').length}</b>명 · 중계 전용 <b>${users.filter(u=>u.role==='broadcast').length}</b>명 · 전체 ${users.length}명</div><div class="table-wrap"><table><thead><tr><th>닉네임</th><th>계정 역할</th><th>상태</th><th>가입일</th><th>관리</th></tr></thead><tbody>${users.sort((a,b)=>(a.status==='pending'?-1:1)-(b.status==='pending'?-1:1)).map(u=>`<tr><td><b>${esc(u.nickname)}</b></td><td>${u.role==='admin'?'관리자':`<label class="sr-only" for="role-${u.id}">${esc(u.nickname)}의 역할</label><select id="role-${u.id}" data-role-user="${u.id}" class="broadcast-role-select"><option value="player" ${u.role==='player'?'selected':''}>플레이어</option><option value="broadcast" ${u.role==='broadcast'?'selected':''}>중계 전용</option></select>`}</td><td><span class="status-label ${u.status}">${labels[u.status]}</span></td><td>${new Date(u.created_at).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul'})}</td><td class="admin-actions">${u.role==='admin'?'—':`${u.status!=='approved'?`<button class="btn compact lime" data-user="${u.id}" data-status="approved">승인</button>`:`<button class="btn compact" data-user="${u.id}" data-status="suspended">이용 정지</button>`}${u.status==='pending'?`<button class="btn compact" data-user="${u.id}" data-status="rejected">거절</button>`:''}`}</td></tr>`).join('')}</tbody></table></div>`;
   target.querySelectorAll('[data-user]').forEach(button=>button.onclick=async()=>{button.disabled=true;try{await api('admin/users',{id:button.dataset.user,status:button.dataset.status});toast('승인 상태를 변경했습니다.');await draw();}catch(e){toast(e.message);button.disabled=false;}});
   target.querySelectorAll('[data-role-user]').forEach(select=>select.onchange=async()=>{select.disabled=true;try{await api('admin/users',{id:select.dataset.roleUser,role:select.value});toast('계정 역할을 변경했습니다.');}catch(e){toast(e.message);}finally{await draw();}});
  }catch(e){if(root.contains(target))target.textContent=e.message;}
 }
 await draw();
}
