const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let latest=null;
export const lobbyState=()=>latest;
export function startSocial({api,getUser,catalog,toast,canJoin}){
 let running=false;
 async function refresh(){
  const user=getUser();
  if(!user||user.role==='broadcast'){latest=null;document.querySelector('#invitation-tray')?.remove();return;}
  if(running)return;running=true;
  try{
   const data=await api('rooms/lobby',{});if(getUser()?.id!==user.id)return;latest=data;
   document.dispatchEvent(new CustomEvent('lobby-update',{detail:data}));
   let tray=document.querySelector('#invitation-tray');
   if(!tray){tray=document.createElement('aside');tray.id='invitation-tray';tray.setAttribute('aria-label','받은 대결 초대장');document.body.append(tray);}
   tray.hidden=!data.invitations.length;
   tray.innerHTML=data.invitations.map(i=>`<article class="invitation-card"><strong>${esc(i.host.nickname)}님의 대결 초대</strong><p>${esc(catalog.find(g=>g.id===i.game)?.title||i.game)}</p><button class="btn lime compact" data-accept="${i.id}">수락하고 입장</button><button class="text-button" data-dismiss="${i.id}">거절</button></article>`).join('');
   tray.querySelectorAll('[data-accept]').forEach(b=>b.onclick=async()=>{
    if(!canJoin()){toast('진행 중인 경기를 마친 뒤 초대를 수락해 주세요.');return;}
    b.disabled=true;
    try{const i=data.invitations.find(i=>i.id===b.dataset.accept);const result=await api(`rooms/${i.code}`,{type:'join'});location.hash=`room/${result.room.code}`;await refresh();}catch(e){toast(e.message);b.disabled=false;}
   });
   tray.querySelectorAll('[data-dismiss]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await api('rooms/invitations/respond',{id:b.dataset.dismiss,type:'dismiss'});await refresh();}catch(e){toast(e.message);b.disabled=false;}});
  }catch(e){document.dispatchEvent(new CustomEvent('lobby-error',{detail:e.message}));}
  finally{running=false;}
 }
 setInterval(()=>{if(!document.hidden)void refresh();},15000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refresh();});
 document.addEventListener('lobby-refresh',()=>void refresh());
 void refresh();
}
export const refreshLobby=()=>document.dispatchEvent(new Event('lobby-refresh'));
