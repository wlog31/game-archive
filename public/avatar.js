export const avatarItems = [
  {id:'body-mint',slot:'body',name:'민트 친구',price:0,color:'#a9e4cd'},
  {id:'body-peach',slot:'body',name:'복숭아 친구',price:40,color:'#ffb8a3'},
  {id:'body-lilac',slot:'body',name:'라일락 친구',price:40,color:'#c7b1ff'},
  {id:'body-sky',slot:'body',name:'하늘 친구',price:40,color:'#95d7ff'},
  {id:'hat-none',slot:'hat',name:'모자 벗기',price:0},
  {id:'hat-cap',slot:'hat',name:'플레이어 캡',price:60},
  {id:'hat-party',slot:'hat',name:'파티 고깔',price:80},
  {id:'hat-crown',slot:'hat',name:'챔피언 왕관',price:150},
  {id:'face-none',slot:'face',name:'반짝이는 눈',price:0},
  {id:'face-glasses',slot:'face',name:'동그란 안경',price:50},
  {id:'face-star',slot:'face',name:'스타 선글라스',price:90},
  {id:'background-night',slot:'background',name:'밤의 오락실',price:0,color:'#253149'},
  {id:'background-sunset',slot:'background',name:'노을빛 무대',price:50,color:'#654253'},
  {id:'background-ocean',slot:'background',name:'푸른 바다',price:50,color:'#21526a'},
  {id:'background-gold',slot:'background',name:'골든 스테이지',price:120,color:'#6b5730'},
];
export const avatarSlots={body:'캐릭터',hat:'모자',face:'얼굴 장식',background:'배경'};
export const defaultAvatar={body:'body-mint',hat:'hat-none',face:'face-none',background:'background-night'};
export const starterItems=avatarItems.filter(i=>!i.price).map(i=>i.id);
export function normalizeAvatar(equipped={}) {
  return Object.fromEntries(Object.entries(defaultAvatar).map(([slot,id])=>[slot,avatarItems.find(i=>i.id===equipped?.[slot]&&i.slot===slot)?.id||id]));
}
export function avatarMarkup(equipped={},className='') {
  const a=normalizeAvatar(equipped),body=avatarItems.find(i=>i.id===a.body).color,bg=avatarItems.find(i=>i.id===a.background).color;
  const hat=a.hat==='hat-crown'?'<path d="M29 36 25 18 40 27 50 12 60 27 75 18 71 36Z" fill="#ffda72" stroke="#8c6225" stroke-width="2"/>':a.hat==='hat-cap'?'<path d="M27 39Q27 18 50 18T73 39Z" fill="#858aff"/><path d="M24 39H80" stroke="#bfc3ff" stroke-width="7" stroke-linecap="round"/>':a.hat==='hat-party'?'<path d="m31 36 19-28 19 28Z" fill="#f8a6d3"/><path d="m40 22 17 7M36 29l28 5" stroke="#fff0a3" stroke-width="4"/><circle cx="50" cy="9" r="4" fill="#fff0a3"/>':'';
  const face=a.face==='face-glasses'?'<g fill="none" stroke="#293349" stroke-width="3"><circle cx="38" cy="50" r="9"/><circle cx="62" cy="50" r="9"/><path d="M47 50h6M25 48h4m42 0h4"/></g>':a.face==='face-star'?'<path d="m38 39 4 7 8 1-6 6 1 8-7-4-7 4 1-8-6-6 8-1m28-7 4 7 8 1-6 6 1 8-7-4-7 4 1-8-6-6 8-1" fill="#4d4179"/>':'';
  return `<span class="player-avatar ${className}" role="img" aria-label="플레이어 아바타"><svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect width="100" height="100" rx="26" fill="${bg}"/><circle cx="15" cy="21" r="2" fill="#ffffff55"/><path d="m82 66 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#ffffff66"/><path d="M21 100V89q0-20 29-20t29 20v11" fill="${body}"/><rect x="24" y="28" width="52" height="47" rx="22" fill="${body}"/><ellipse cx="33" cy="60" rx="6" ry="3" fill="#eb8f9b88"/><ellipse cx="67" cy="60" rx="6" ry="3" fill="#eb8f9b88"/><g fill="#253149"><ellipse cx="39" cy="50" rx="3" ry="4"/><ellipse cx="61" cy="50" rx="3" ry="4"/></g><path d="M44 62q6 6 12 0" fill="none" stroke="#253149" stroke-width="2.5" stroke-linecap="round"/>${face}${hat}<path d="m44 85 6 6 6-6" stroke="#25314955" stroke-width="3" fill="none"/></svg></span>`;
}
