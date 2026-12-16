import {avatarItems,avatarSlots,avatarMarkup} from './avatar.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export async function mountShop({root,user,api,auth,toast,onProfile}) {
  if(!user){root.innerHTML='<div class="empty-state"><h2>나만의 아바타를 만나 보세요</h2><p>로그인하면 코인을 모으고 아바타를 꾸밀 수 있어요.</p><button class="btn lime" id="shop-login">로그인</button></div>';root.querySelector('#shop-login').onclick=auth;return;}
  root.innerHTML='<p class="muted" role="status">아바타와 코인을 불러오는 중…</p>';
  let profile,slot='body',ownedOnly=false,preview=null,busy=false;
  function draw(){
    if(!root.isConnected)return;
    const equipped=profile.equipped,look=preview?{...equipped,[preview.slot]:preview.id}:equipped;
    root.innerHTML=`<section class="page-heading shop-heading"><div><p class="eyebrow">AVATAR STUDIO</p><h1>한 판의 승리,<br>나만의 스타일로.</h1><p class="muted">코인을 모아 마음에 드는 아이템을 만나 보세요.</p></div><div class="shop-wallet"><span>내 코인</span><strong>◉ ${profile.coins.toLocaleString('ko-KR')}</strong><small>누적 획득 ${profile.earned.toLocaleString('ko-KR')} 코인</small></div></section><div class="shop-layout"><aside class="avatar-studio"><div class="studio-stage">${avatarMarkup(look,'avatar-large')}<span class="studio-caption">${preview?'미리 보는 스타일':'지금 나의 스타일'}</span></div><h2>${esc(user.nickname)}</h2><p class="muted">${preview?esc(preview.name):'준비실과 대결에서 함께하는 나의 아바타'}</p>${preview?'<button class="text-button" id="reset-preview">현재 모습으로 돌아가기</button>':''}<div class="reward-guide"><p class="eyebrow">WIN & EARN</p><p>다른 플레이어와 대결 승리 <b>+30</b></p><p>컴퓨터 중간(보통) 승리 <b>+20</b></p><p>컴퓨터 어려움 승리 <b>+30</b></p><small>연습·쉬움·개인 기록·무승부·패배에는 코인이 지급되지 않아요. 배신자의 작전은 승리 팀 전원이 받아요.</small></div></aside><section class="shop-collection" aria-label="아바타 아이템"><div class="shop-tabs" role="group" aria-label="아이템 목록"><button data-owned="false" class="${ownedOnly?'':'selected'}" aria-pressed="${!ownedOnly}">아이템 상점</button><button data-owned="true" class="${ownedOnly?'selected':''}" aria-pressed="${ownedOnly}">내 옷장 <small>${profile.owned.length}</small></button></div><div class="shop-categories" role="group" aria-label="아이템 종류">${Object.entries(avatarSlots).map(([key,label])=>`<button data-slot="${key}" class="${slot===key?'selected':''}" aria-pressed="${slot===key}">${label}</button>`).join('')}</div><p class="shop-hint" role="status">${busy?'저장하고 있어요…':'아이템을 눌러 미리 보고, 구매하거나 장착하세요.'}</p><div class="shop-grid">${avatarItems.filter(i=>i.slot===slot&&(!ownedOnly||profile.owned.includes(i.id))).map(item=>{
      const owned=profile.owned.includes(item.id),wearing=equipped[slot]===item.id,afford=profile.coins>=item.price;
      return `<article class="shop-item ${wearing?'equipped':''}"><button class="item-preview" data-preview="${item.id}" aria-label="${item.name} 미리 보기" ${busy?'disabled':''}>${avatarMarkup({...equipped,[slot]:item.id})}<span>${wearing?'✓ 장착 중':owned?'보유 중':`◉ ${item.price}`}</span></button><h3>${item.name}</h3><button class="btn compact ${owned?'':'lime'}" data-item="${item.id}" data-action="${owned?'equip':'buy'}" ${busy||wearing||!owned&&!afford?'disabled':''}>${wearing?'장착 중':owned?'장착하기':afford?`${item.price} 코인으로 구매`:`${item.price-profile.coins} 코인 더 필요`}</button></article>`;
    }).join('')||'<div class="empty-state"><h3>아직 보유한 아이템이 없어요</h3><p>상점에서 첫 아이템을 골라 보세요.</p></div>'}</div></section></div>`;
    root.querySelectorAll('[data-owned]').forEach(b=>b.onclick=()=>{ownedOnly=b.dataset.owned==='true';draw();});
    root.querySelectorAll('[data-slot]').forEach(b=>b.onclick=()=>{slot=b.dataset.slot;draw();});
    root.querySelectorAll('[data-preview]').forEach(b=>b.onclick=()=>{preview=avatarItems.find(i=>i.id===b.dataset.preview);draw();});
    root.querySelector('#reset-preview')?.addEventListener('click',()=>{preview=null;draw();});
    root.querySelectorAll('[data-action]').forEach(b=>b.onclick=async()=>{
      if(busy)return;busy=true;const type=b.dataset.action,itemId=b.dataset.item;draw();
      try{const result=await api('avatar',{type,itemId});profile=result.profile;if(root.isConnected)onProfile(profile);preview=type==='equip'?null:avatarItems.find(i=>i.id===itemId);toast(type==='buy'?'구매 완료! 내 옷장에서 장착할 수 있어요.':'아바타에 장착했어요.');}
      catch(e){toast(e.message);try{profile=(await api('avatar')).profile;if(root.isConnected)onProfile(profile);}catch{}}
      finally{busy=false;draw();}
    });
  }
  try{profile=(await api('avatar')).profile;if(!root.isConnected)return;onProfile(profile);draw();}
  catch(e){if(root.isConnected){root.innerHTML=`<div class="empty-state"><h2>상점을 불러오지 못했어요</h2><p>${esc(e.message)}</p><button class="btn" id="retry-shop">다시 불러오기</button></div>`;root.querySelector('#retry-shop').onclick=()=>mountShop({root,user,api,auth,toast,onProfile});}}
}
