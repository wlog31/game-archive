import {avatarItems,avatarSlots,avatarMarkup,avatarItemMarkup} from './avatar.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const seriesLabels={CORE:'에센셜',TECH:'테크니컬',SIGNATURE:'시그니처'};
const categoryIcons={
  body:'M8 9V6l4-3 4 3v3m-9 1-4 3v8h18v-8l-4-3-5 3Z M9 15v6m6-6v6',
  hat:'M4 13V9a8 8 0 0 1 16 0v4M3 13h18l-2 4H5Zm8-11v7',
  face:'M3 9h7l2 3 2-3h7l-2 8h-5l-2-4-2 4H5ZM2 9v5m20-5v5',
  background:'M4 20V9a8 8 0 0 1 16 0v11M8 20V9a4 4 0 0 1 8 0v11M2 21h20',
};
const icon=slot=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round" aria-hidden="true"><path d="${categoryIcons[slot]}"/></svg>`;

export async function mountShop({root,user,api,auth,toast,onProfile}) {
  if(!user){
    root.innerHTML=`<section class="shop-gate"><div>${avatarMarkup({hat:'hat-crown',face:'face-star',background:'background-gold'},'avatar-large')}</div><p class="eyebrow">THE PLAYER ATELIER</p><h1>당신만의 인상을 완성하세요.</h1><p class="muted">승리로 모은 코인으로 장비를 수집하고,<br>나만의 오퍼레이터를 구성하세요.</p><button class="btn lime" id="shop-login">로그인하고 둘러보기</button></section>`;
    root.querySelector('#shop-login').onclick=auth;return;
  }
  root.innerHTML='<p class="muted" role="status">컬렉션을 불러오는 중…</p>';
  let profile,slot='body',ownedOnly=false,selected=null,look,busy=false;

  function actionButton(item,extraClass='') {
    const owned=profile.owned.includes(item.id),wearing=profile.equipped[item.slot]===item.id,afford=profile.coins>=item.price;
    const label=wearing?'장착 중':owned?'장착하기':afford?'구매하기':'코인 부족';
    return `<button class="btn compact item-action ${extraClass} ${!owned&&afford?'lime':''}" data-item="${item.id}" data-action="${owned?'equip':'buy'}" aria-label="${esc(item.name)} ${label}" ${busy||wearing||!owned&&!afford?'disabled':''}>${wearing?'<span aria-hidden="true">✓</span> ':''}${label}</button>`;
  }

  function draw(focus='') {
    if(!root.isConnected)return;
    const items=avatarItems.filter(i=>i.slot===slot&&(!ownedOnly||profile.owned.includes(i.id)));
    const fitting=Object.keys(profile.equipped).some(key=>look[key]!==profile.equipped[key]);
    const detail=selected||avatarItems.find(i=>i.id===look.body);
    const changes=Object.entries(look).filter(([key,id])=>profile.equipped[key]!==id);
    root.innerHTML=`
      <section class="page-heading shop-heading">
        <div><p class="eyebrow">THE PLAYER ATELIER <span>/ COLLECTION 01</span></p><h1>당신의 플레이에, 당신의 인상.</h1><p class="muted">섬세한 장비와 절제된 색. 나만의 오퍼레이터를 구성하세요.</p></div>
        <div class="shop-wallet"><span>보유 코인</span><strong><i aria-hidden="true">◉</i> ${profile.coins.toLocaleString('ko-KR')}</strong><small>누적 획득 ${profile.earned.toLocaleString('ko-KR')} C</small></div>
      </section>
      <div class="shop-layout">
        <aside class="avatar-studio" aria-label="아바타 피팅 스튜디오">
          <div class="studio-topline"><span>OPERATOR / PORTRAIT</span><span class="studio-state ${fitting?'fitting':''}">${fitting?'미리 보기':'현재 장착'}</span></div>
          <div class="studio-stage">${avatarMarkup(look,'avatar-large')}<span class="studio-axis axis-x" aria-hidden="true">X — 01</span><span class="studio-axis axis-y" aria-hidden="true">EQUIPMENT STUDY</span></div>
          <div class="studio-identity"><div><h2>${esc(user.nickname)}</h2><p>${esc(avatarItems.find(i=>i.id===look.body).english)}</p></div><span class="studio-monogram" aria-hidden="true">P<span>R</span></span></div>
          <div class="studio-loadout" aria-label="미리 보는 장비">${Object.entries(look).map(([key,id])=>{const item=avatarItems.find(i=>i.id===id);return `<button data-loadout="${key}" class="${slot===key?'selected':''} ${profile.equipped[key]!==id?'modified':''}" aria-label="${avatarSlots[key]}: ${esc(item.name)} 살펴보기">${icon(key)}<span>${esc(item.name)}</span>${profile.equipped[key]!==id?'<i aria-hidden="true"></i>':''}</button>`;}).join('')}</div>
          <div class="studio-detail"><span class="item-kicker">${detail.english}</span><h3>${detail.name}</h3><p>${detail.description}</p><div class="studio-material"><span>MATERIAL / FINISH</span><b>${detail.material}</b></div></div>
          ${fitting?`<div class="fitting-note"><p>${changes.length}개 아이템 미리 보기 중<span>구매·장착 전에는 계정에 적용되지 않습니다.</span></p><button class="text-button" id="reset-preview">초기화 ↺</button></div>`:''}
        </aside>
        <section class="shop-collection" aria-label="아바타 아이템">
          <div class="shop-tabs" role="group" aria-label="아이템 목록"><button data-owned="false" class="${ownedOnly?'':'selected'}" aria-pressed="${!ownedOnly}">컬렉션 <small>${avatarItems.length}</small></button><button data-owned="true" class="${ownedOnly?'selected':''}" aria-pressed="${ownedOnly}">내 장비 <small>${profile.owned.length}</small></button><span class="collection-index">EST. PLAYROOM</span></div>
          <div class="shop-categories" role="group" aria-label="아이템 종류">${Object.entries(avatarSlots).map(([key,label])=>`<button data-slot="${key}" class="${slot===key?'selected':''}" aria-pressed="${slot===key}">${icon(key)}${label}</button>`).join('')}</div>
          <div class="collection-heading"><div><h2>${avatarSlots[slot]}</h2><span>${String(items.length).padStart(2,'0')} PIECES</span></div><p class="shop-hint" role="status" aria-live="polite">${busy?'저장 중…':'선택해서 조합해 보세요.'}</p></div>
          <div class="shop-grid">${items.map((item,index)=>{
            const owned=profile.owned.includes(item.id),wearing=profile.equipped[slot]===item.id,previewed=look[slot]===item.id;
            return `<article class="shop-item ${previewed?'previewed':''} ${wearing?'equipped':''}">
              <button class="item-preview" data-preview="${item.id}" aria-label="${item.name} 미리 보기" aria-pressed="${previewed}" ${busy?'disabled':''}>
                <span class="item-topline"><span class="item-series ${item.series.toLowerCase()}">${seriesLabels[item.series]}</span><span class="item-number">${String(index+1).padStart(2,'0')}</span></span>
                ${avatarItemMarkup(item,look)}
                <span class="item-preview-caption">${previewed?'ON PORTRAIT':'VIEW ON OPERATOR'} <span aria-hidden="true">↗</span></span>
              </button>
              <div class="item-information"><p class="item-kicker">${item.english}</p><h3>${item.name}</h3><p class="item-material">${item.material}</p><div class="item-purchase"><span class="item-price">${owned?`<span class="owned-label">${wearing?'현재 장착':'보유 아이템'}</span>`:`<i aria-hidden="true">◉</i> ${item.price} <small>C</small>`}</span>${actionButton(item)}</div></div>
            </article>`;
          }).join('')||'<div class="empty-state"><h3>아직 수집한 장비가 없습니다.</h3><p>컬렉션에서 마음에 드는 아이템을 찾아보세요.</p></div>'}</div>
          <details class="reward-guide"><summary><span>코인 획득 안내</span><span aria-hidden="true">＋</span></summary><div><p>온라인 대결 승리 <b>+30 C</b></p><p>컴퓨터 보통 승리 <b>+20 C</b></p><p>컴퓨터 어려움 승리 <b>+30 C</b></p><small>배신자의 작전은 승리 팀 전원이 30코인을 받습니다. 연습·쉬움·개인 기록·무승부·패배·취소는 보상에서 제외됩니다.</small></div></details>
        </section>
      </div>`;

    root.querySelectorAll('[data-owned]').forEach(b=>b.onclick=()=>{ownedOnly=b.dataset.owned==='true';draw(`[data-owned="${ownedOnly}"]`);});
    root.querySelectorAll('[data-slot]').forEach(b=>b.onclick=()=>{slot=b.dataset.slot;draw(`[data-slot="${slot}"]`);});
    root.querySelectorAll('[data-loadout]').forEach(b=>b.onclick=()=>{slot=b.dataset.loadout;selected=avatarItems.find(i=>i.id===look[slot]);draw(`[data-loadout="${slot}"]`);});
    root.querySelectorAll('[data-preview]').forEach(b=>b.onclick=()=>{selected=avatarItems.find(i=>i.id===b.dataset.preview);look={...look,[selected.slot]:selected.id};draw(`[data-preview="${selected.id}"]`);});
    root.querySelector('#reset-preview')?.addEventListener('click',()=>{look={...profile.equipped};selected=null;draw(`[data-slot="${slot}"]`);});
    root.querySelectorAll('[data-action]').forEach(b=>b.onclick=async()=>{
      if(busy)return;
      busy=true;const type=b.dataset.action,itemId=b.dataset.item;draw();
      try {
        const result=await api('avatar',{type,itemId});profile=result.profile;
        if(root.isConnected)onProfile(profile);
        selected=avatarItems.find(i=>i.id===itemId);look={...look,[selected.slot]:itemId};
        toast(type==='buy'?'장비를 구매했습니다. 장착하기를 눌러 적용하세요.':'장비를 장착했습니다.');
      }catch(e){
        toast(e.message);
        try{profile=(await api('avatar')).profile;if(root.isConnected)onProfile(profile);}catch{}
      }finally{busy=false;draw(`[data-preview="${itemId}"]`);}
    });
    if(focus)root.querySelector(focus)?.focus({preventScroll:true});
  }
  try{profile=(await api('avatar')).profile;if(!root.isConnected)return;look={...profile.equipped};onProfile(profile);draw();}
  catch(e){if(root.isConnected){root.innerHTML=`<div class="empty-state"><h2>컬렉션을 불러오지 못했습니다.</h2><p>${esc(e.message)}</p><button class="btn" id="retry-shop">다시 불러오기</button></div>`;root.querySelector('#retry-shop').onclick=()=>mountShop({root,user,api,auth,toast,onProfile});}}
}
