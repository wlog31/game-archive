// Persistent item IDs and prices are independent of their evolving artwork.
export const avatarItems = [
  {id:'body-mint',slot:'body',name:'세이지 오퍼레이터',english:'SAGE / 01',price:0,color:'#9aa993',series:'CORE',material:'세라믹 · 테크니컬 트윌',description:'세이지 세라믹 패널과 짙은 직물의 균형. 오퍼레이터의 기본 장비입니다.'},
  {id:'body-peach',slot:'body',name:'코퍼 오퍼레이터',english:'COPPER / 02',price:40,color:'#bc8870',series:'CORE',material:'브러시드 코퍼 · 발리스틱 나일론',description:'구릿빛 장갑과 비대칭 숄더 플레이트. 낮은 조도에서도 선명한 윤곽을 만듭니다.'},
  {id:'body-lilac',slot:'body',name:'베스퍼 오퍼레이터',english:'VESPER / 03',price:40,color:'#9694b5',series:'CORE',material:'아노다이징 합금 · 리브 니트',description:'바이올렛 합금에 수직 패널과 정밀한 절개선을 더한 장비입니다.'},
  {id:'body-sky',slot:'body',name:'글레이셔 오퍼레이터',english:'GLACIER / 04',price:40,color:'#87a9b9',series:'CORE',material:'프로스트 세라믹 · 카본 패브릭',description:'차가운 블루그레이 장갑과 겹쳐진 흉부 패널. 절제된 탐사 장비의 실루엣입니다.'},
  {id:'hat-none',slot:'hat',name:'베이스 셸',english:'BASE SHELL',price:0,series:'CORE',material:'새틴 합금 · 세라믹 인레이',description:'헬멧 본연의 윤곽을 드러내는 기본 구성. 헤드기어를 해제합니다.'},
  {id:'hat-cap',slot:'hat',name:'리콘 캡',english:'RECON CAP',price:60,series:'TECH',material:'그래파이트 립스톱 · 티타늄 버클',description:'낮은 크라운과 입체 브림, 이중 스티치로 완성한 그래파이트 필드 캡입니다.'},
  {id:'hat-party',slot:'hat',name:'오비탈 크레스트',english:'ORBITAL CREST',price:80,series:'TECH',material:'샴페인 티타늄 · 앰버 코어',description:'곡선형 티타늄 프레임 안에 앰버 코어를 넣은 궤도 통신 모듈입니다.'},
  {id:'hat-crown',slot:'hat',name:'빅토리 서클릿',english:'VICTORY CIRCLET',price:150,series:'SIGNATURE',material:'브러시드 골드 · 오닉스',description:'금속 월계수와 오닉스 세팅을 결합한 서클릿. 승리의 상징을 정교한 장식으로 담았습니다.'},
  {id:'face-none',slot:'face',name:'클리어 옵틱스',english:'CLEAR OPTICS',price:0,series:'CORE',material:'스모크 글라스 · 광학 센서',description:'장비의 기본 광학 센서를 드러냅니다. 추가 얼굴 장식을 해제합니다.'},
  {id:'face-glasses',slot:'face',name:'티타늄 옵틱스',english:'TITANIUM OPTICS',price:50,series:'TECH',material:'티타늄 프레임 · 편광 렌즈',description:'슬림한 금속 브리지와 푸른 편광 렌즈. 작은 힌지까지 입체적으로 설계했습니다.'},
  {id:'face-star',slot:'face',name:'프리즘 HUD',english:'PRISM HUD',price:90,series:'SIGNATURE',material:'이리디센트 글라스 · 홀로그램',description:'청록색 간섭광과 미세한 계기 눈금을 담은 일체형 헤드업 디스플레이입니다.'},
  {id:'background-night',slot:'background',name:'미드나이트 스튜디오',english:'MIDNIGHT STUDIO',price:0,color:'#253149',series:'CORE',material:'차콜 · 스튜디오 라이트',description:'짙은 차콜 위로 얇은 궤도와 빛을 겹친 기본 포트레이트 배경입니다.'},
  {id:'background-sunset',slot:'background',name:'코퍼 호라이즌',english:'COPPER HORIZON',price:50,color:'#654253',series:'TECH',material:'번트 코퍼 · 건축적 레이어',description:'비껴 들어오는 구릿빛과 겹쳐진 건축적 면으로 깊이를 만드는 배경입니다.'},
  {id:'background-ocean',slot:'background',name:'어비스 오비트',english:'ABYSS ORBIT',price:50,color:'#21526a',series:'TECH',material:'딥 페트롤 · 궤도 그리드',description:'딥 블루의 등고선과 정밀한 궤도 그리드로 차분한 공간감을 더합니다.'},
  {id:'background-gold',slot:'background',name:'오럼 갤러리',english:'AURUM GALLERY',price:120,color:'#6b5730',series:'SIGNATURE',material:'블랙 브론즈 · 금속 아치',description:'무광 브론즈의 동심 아치와 따뜻한 림 라이트. 수집품을 위한 전시 공간입니다.'},
];
export const avatarSlots={body:'오퍼레이터',hat:'헤드기어',face:'옵틱스',background:'배경'};
export const defaultAvatar={body:'body-mint',hat:'hat-none',face:'face-none',background:'background-night'};
export const starterItems=avatarItems.filter(i=>!i.price).map(i=>i.id);
export function normalizeAvatar(equipped={}) {
  return Object.fromEntries(Object.entries(defaultAvatar).map(([slot,id])=>[slot,avatarItems.find(i=>i.id===equipped?.[slot]&&i.slot===slot)?.id||id]));
}
const palettes={
  'body-mint':{light:'#c6cec0',base:'#7b8b78',shade:'#3d5049',edge:'#deead9',optic:'#c2e7ba',dark:'#242e2d'},
  'body-peach':{light:'#e0b7a0',base:'#a7735d',shade:'#533d36',edge:'#f8d9bb',optic:'#f9c095',dark:'#302b2a'},
  'body-lilac':{light:'#c8c6e0',base:'#7e7c9d',shade:'#444358',edge:'#e5e1ff',optic:'#c8bafa',dark:'#292a35'},
  'body-sky':{light:'#c1d6de',base:'#6f95a5',shade:'#344e60',edge:'#def1f5',optic:'#a9e6ec',dark:'#222e37'},
};
const backgrounds={
  'background-night':{top:'#1e2834',bottom:'#090e17',light:'#8392a0',glow:'#809ca5'},
  'background-sunset':{top:'#46302d',bottom:'#14151e',light:'#c99572',glow:'#c58a64'},
  'background-ocean':{top:'#163e4c',bottom:'#07121e',light:'#7fb9c2',glow:'#5dabbc'},
  'background-gold':{top:'#3b3527',bottom:'#101218',light:'#d2b577',glow:'#c5a469'},
};
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let serial=0;
function definitions(id,p,b) {
  return `<defs>
    <linearGradient id="${id}-bg" x2=".65" y2="1"><stop stop-color="${b.top}"/><stop offset="1" stop-color="${b.bottom}"/></linearGradient>
    <radialGradient id="${id}-halo"><stop stop-color="${b.glow}" stop-opacity=".27"/><stop offset="1" stop-color="${b.glow}" stop-opacity="0"/></radialGradient>
    <linearGradient id="${id}-shell" x1=".1" y1=".1" x2=".85" y2="1"><stop stop-color="${p.light}"/><stop offset=".34" stop-color="${p.base}"/><stop offset=".75" stop-color="${p.shade}"/><stop offset="1" stop-color="${p.dark}"/></linearGradient>
    <linearGradient id="${id}-trim" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#eff4f3"/><stop offset=".24" stop-color="#8d9b9d"/><stop offset=".52" stop-color="#3a484c"/><stop offset=".78" stop-color="#829296"/><stop offset="1" stop-color="#273138"/></linearGradient>
    <linearGradient id="${id}-cloth" x2=".7" y2="1"><stop stop-color="#39434a"/><stop offset=".45" stop-color="#1d252c"/><stop offset="1" stop-color="#10151c"/></linearGradient>
    <linearGradient id="${id}-glass" x1=".1" y1="0" x2=".8" y2="1"><stop stop-color="#526b78"/><stop offset=".24" stop-color="#182b39"/><stop offset=".65" stop-color="#0c1420"/><stop offset="1" stop-color="#344d5d"/></linearGradient>
    <linearGradient id="${id}-hud" x1="0" x2="1" y2=".7"><stop stop-color="#9ee5e6" stop-opacity=".78"/><stop offset=".36" stop-color="#3c8fa6" stop-opacity=".66"/><stop offset=".7" stop-color="#7b84ba" stop-opacity=".5"/><stop offset="1" stop-color="#d4d9f4" stop-opacity=".8"/></linearGradient>
    <linearGradient id="${id}-gold" x1="0" x2=".8" y2="1"><stop stop-color="#eee1b6"/><stop offset=".23" stop-color="#c5a66c"/><stop offset=".5" stop-color="#776044"/><stop offset=".72" stop-color="#d4bd8e"/><stop offset="1" stop-color="#80623a"/></linearGradient>
    <pattern id="${id}-weave" width="5" height="5" patternUnits="userSpaceOnUse"><path d="m0 5 5-5M-1 1l2-2m3 7 2-2" stroke="#cbd5da" stroke-opacity=".09" stroke-width=".7"/></pattern>
    <clipPath id="${id}-clip"><rect width="320" height="320" rx="28"/></clipPath>
  </defs>`;
}
function backdrop(key,id) {
  const b=backgrounds[key];
  let design=`<circle cx="163" cy="139" r="100" fill="none" stroke="${b.light}" stroke-opacity=".15"/><circle cx="163" cy="139" r="113" fill="none" stroke="${b.light}" stroke-opacity=".08" stroke-dasharray="1 7"/><path d="M163 21v15m0 206v15M46 139h15m204 0h15" stroke="${b.light}" stroke-opacity=".25"/>`;
  if(key==='background-sunset')design=`<path d="m0 180 210-180h88L0 258Z" fill="#c8936e" opacity=".09"/><path d="M245 0 0 212m300-212L0 260M320 55 10 320" stroke="#e4b89b" stroke-opacity=".12"/><path d="M255 320V144l65-55v231" fill="#ab6d57" opacity=".1"/><circle cx="183" cy="129" r="92" fill="none" stroke="#dba483" stroke-opacity=".17"/>`;
  if(key==='background-ocean')design=`${[112,135,158,181,204].map(r=>`<ellipse cx="162" cy="125" rx="${r}" ry="${r*.65}" fill="none" stroke="#77bdc5" stroke-opacity=".13" transform="rotate(-36 162 125)"/>`).join('')}<path d="M0 256h320M0 273h320M0 296h320m-240-40L45 320m195-64 35 64m-115-64v64" stroke="#89c8cc" stroke-opacity=".1"/>`;
  if(key==='background-gold')design=`${[90,104,120,138].map((r,i)=>`<path d="M${160-r} 320V135a${r} ${r} 0 0 1 ${r*2} 0v185" fill="none" stroke="#c6a876" stroke-opacity="${.25-i*.04}" stroke-width="${i===0?2:1}"/>`).join('')}<path d="M27 280h266M27 290h266" stroke="#c9b389" stroke-opacity=".13"/><path d="M158 20h4v9h-4z" fill="#ddc895" opacity=".5"/>`;
  return `<rect width="320" height="320" fill="url(#${id}-bg)"/><ellipse cx="160" cy="126" rx="180" ry="190" fill="url(#${id}-halo)"/>${design}<path d="M20 41V20h21m238 0h21v21M20 279v21h21m238 0h21v-21" fill="none" stroke="${b.light}" stroke-opacity=".25" stroke-width=".7"/>`;
}
function headgear(key,id) {
  if(key==='hat-cap')return `<g>
    <path d="M98 99q-3-57 59-61 62-4 69 57l-18 13-97 1Z" fill="url(#${id}-cloth)" stroke="#5d696e" stroke-width="1.3"/>
    <path d="M158 40q-20 18-20 62m22-62q31 16 34 59" fill="none" stroke="#7d898c" stroke-opacity=".38"/>
    <path d="M105 90q58-14 119 2l20 17q-43 13-78 4l-58-9Z" fill="#121c24" stroke="#667276" stroke-width="1.2"/>
    <path d="M112 95q58-10 109 1l15 10q-35 5-62 2" fill="none" stroke="#a5b2ad" stroke-opacity=".35" stroke-width=".8" stroke-dasharray="2 3"/>
    <path d="M145 62h26v19h-26z" fill="#1a242b" stroke="#7c8b87" stroke-width=".7"/><path d="m151 72 6-5 7 5-7 5Z" fill="#a5b69a"/>
    <path d="M102 81h10v12h-10z" fill="url(#${id}-trim)"/><path d="M104 84h6v6h-6z" fill="#172128"/>
  </g>`;
  if(key==='hat-party')return `<g>
    <path d="M113 86q-14-31-2-54 10 21 29 23 34-39 67-27-20 17-20 36l15 29" fill="url(#${id}-gold)" stroke="#e1d2ae"/>
    <path d="M121 72q14-16 35-18 22-26 37-22-16 17-19 34l15 20" fill="#303936" stroke="#858a78"/>
    <path d="m135 69 22-6 11 13-17 12-15-3Z" fill="#171f25" stroke="#d2b78b" stroke-width="1.5"/>
    <path d="m141 72 15-4 6 8-11 7-9-3Z" fill="#e2b678"/><path d="m144 74 11-3m-9 8 11-4" stroke="#ffe4ac" stroke-opacity=".7"/>
    <path d="M112 86q50-16 97 5l2 12q-51-15-105-1Z" fill="url(#${id}-trim)" stroke="#8d9a98" stroke-width=".8"/>
    <path d="M116 94q41-12 84 2" fill="none" stroke="#e6d6ac" stroke-width="1.2"/>
  </g>`;
  if(key==='hat-crown')return `<g>
    <path d="M102 84q19 18 55 14 37 3 62-17l-5 25q-56 20-110-1Z" fill="url(#${id}-gold)" stroke="#e2cda3"/>
    <path d="M107 96q49 19 104-1" fill="none" stroke="#efe0b9" stroke-opacity=".75"/>
    <path d="m144 92 16-29 17 29-17 17Z" fill="url(#${id}-gold)" stroke="#e5d3ad"/>
    <path d="m150 91 10-18 10 18-10 10Z" fill="#1a2730" stroke="#d5bc8a"/><path d="m155 91 5-10 5 10-5 5Z" fill="#9cafaa"/>
    ${[0,1,2,3].map(i=>`<g transform="translate(${114+i*8} ${92-i*4}) rotate(${-42+i*8})"><path d="M0 0q-13-3-12-13Q0-13 0 0m0 0Q2-13 12-12 13-2 0 0" fill="url(#${id}-gold)" stroke="#f1e1b8" stroke-width=".6"/><path d="M-9-10 0 0 9-9" fill="none" stroke="#785f3e" stroke-width=".7"/></g><g transform="translate(${206-i*8} ${92-i*4}) rotate(${42-i*8})"><path d="M0 0q-13-3-12-13Q0-13 0 0m0 0Q2-13 12-12 13-2 0 0" fill="url(#${id}-gold)" stroke="#f1e1b8" stroke-width=".6"/><path d="M-9-10 0 0 9-9" fill="none" stroke="#785f3e" stroke-width=".7"/></g>`).join('')}
  </g>`;
  return '';
}
function optics(key,id) {
  if(key==='face-glasses')return `<g>
    <path d="m110 121 41 1 7 7h8l7-7 40-1-6 34-32 2-9-18h-8l-8 18-33-2Z" fill="url(#${id}-trim)" stroke="#bec9c8" stroke-width=".8"/>
    <path d="m116 127 31 1 4 6-6 16-24-1Zm62 1 30-1-5 22-24 1-6-16Z" fill="url(#${id}-glass)" stroke="#85a4af" stroke-width=".8"/>
    <path d="m120 130 19-1-13 16m58-15 15-1-13 17" fill="#afccd5" opacity=".28"/><path d="M103 126h10m96 0h10" stroke="#cad3d2" stroke-width="3"/><path d="M103 125v7m116-7v7" stroke="#6f8486" stroke-width="2"/>
  </g>`;
  if(key==='face-star')return `<g>
    <path d="m106 119 52 2 55-2 2 25-14 17-40-4-41 4-17-19Z" fill="url(#${id}-hud)" stroke="#afd9e1" stroke-width="1.1"/>
    <path d="m108 120 49 3 53-3m-101 24 14 13 37-3 39 3 13-15" fill="none" stroke="#d2f5ee" stroke-opacity=".65"/>
    <path d="m117 125 32 1-22 27m55-29h15l-24 29" fill="#eef9f8" opacity=".13"/>
    <g fill="none" stroke="#c1f6ed" stroke-width=".65"><path d="M123 134v-4h11m-11 11v5h11m66-12v-4h-10m10 11v5h-10M153 135h16m-8-6v12"/><circle cx="161" cy="135" r="9" opacity=".65"/><path d="M184 150h14m-13-3h7"/></g>
    <path d="M102 123h7v22h-7zm110 0h7v22h-7z" fill="url(#${id}-trim)"/><circle cx="105" cy="128" r="1.3" fill="#d4f7eb"/><circle cx="216" cy="128" r="1.3" fill="#d4f7eb"/>
  </g>`;
  return '';
}
function operator(a,id,p) {
  const chest=a.body==='body-peach'?'<path d="m100 245 54 17-7 58H88Zm69 19 48-17 16 73h-63Z"/>':a.body==='body-lilac'?'<path d="m99 249 34 8 8 63H88Zm48 10h26l6 61h-38Zm39-2 32-8 13 71h-49Z"/>':a.body==='body-sky'?'<path d="m100 247 60 15 58-15 9 22-67 18-69-18Zm-6 30 66 17 63-17 8 25-71 18-73-18Z"/>':'<path d="m99 247 52 16-1 57H88Zm70 16 48-16 15 73h-62Z"/>';
  return `<ellipse cx="164" cy="314" rx="124" ry="18" fill="#03070c" opacity=".7"/>
    <path d="m117 210-58 25-25 85h253l-25-85-55-25Z" fill="url(#${id}-cloth)" stroke="#56616a"/>
    <path d="m117 210-58 25-25 85h253l-25-85-55-25Z" fill="url(#${id}-weave)"/>
    <path d="m60 236 38-13 12 29-28 29-39 1Zm165-13 37 14 18 47-40-3-27-29Z" fill="url(#${id}-shell)" stroke="${p.light}" stroke-opacity=".5"/>
    <path d="m63 242 29-10 7 17-24 24H49m182-41 24 10 15 31h-23l-23-24" fill="none" stroke="${p.edge}" stroke-opacity=".36"/>
    <path d="m113 207-19 24 21 36 42-25 7-35m43 0 19 24-19 36-43-25-1-35" fill="url(#${id}-cloth)" stroke="#6c7a7d" stroke-width="1.4"/>
    <path d="M135 184h51v43l-26 17-25-17Z" fill="#141d24" stroke="#536063"/>
    ${[198,203,208,213,218].map(y=>`<path d="M139 ${y}h43" stroke="#7e8b8d" stroke-opacity=".35"/>`).join('')}
    <g fill="url(#${id}-shell)" stroke="${p.light}" stroke-opacity=".38" stroke-width=".8">${chest}</g>
    <path d="M156 253h8v67h-8z" fill="#10181e"/><path d="M159 260v60" stroke="#a3afab" stroke-opacity=".45" stroke-dasharray="2 3"/>
    <rect x="106" y="278" width="30" height="15" rx="2" fill="#202b30" stroke="#a1aaa0" stroke-opacity=".5"/><path d="M111 283h7v5h-7m11-5h9m-9 4h6" fill="none" stroke="${p.edge}" stroke-opacity=".7" stroke-width=".9"/>
    <path d="m184 280 10-7 10 7-10 10Z" fill="#18252b" stroke="${p.edge}" stroke-opacity=".7"/><path d="m189 280 5-3 5 3-5 4Z" fill="${p.light}"/>
    <path d="m49 288 28 3-5 29H39m204-29 27-3 10 32h-32" fill="#182128" stroke="#5e7075" stroke-opacity=".6"/><path d="m54 298 15 2m-17 5 16 2m181-7 15-2m-14 9 16-2" stroke="#8b9a9d" stroke-opacity=".45"/>
    <path d="M105 109q-1-57 52-60 59-4 66 58l-6 67-23 32-34 13-35-14-23-34Z" fill="#121d25" stroke="#839396" stroke-width="1.2"/>
    <path d="M108 113q-2-55 50-59 48-3 59 52l-28 12-59-1Z" fill="url(#${id}-shell)" stroke="${p.light}" stroke-opacity=".6" stroke-width="1.1"/>
    <path d="m147 55-4 34 17 15 17-17-7-33" fill="${p.dark}" stroke="${p.light}" stroke-opacity=".55"/><path d="m153 60-2 26 9 10 9-10-4-26" fill="${p.light}" opacity=".48"/>
    <path d="m111 101 19-11 12 8m42-1 16-8 12 10" fill="none" stroke="${p.edge}" stroke-opacity=".5" stroke-width="1.2"/>
    <path d="m113 111 23-5 24 7 23-7 28 5 2 35-15 21-37 4-38-5-13-23Z" fill="url(#${id}-glass)" stroke="#91a7ae" stroke-width="1.1"/>
    <path d="m119 115 34 1-24 39m47-39h23l-28 41" fill="#d9eced" opacity=".1"/>
    <path d="m125 132 23 3m28 0 22-3" stroke="#09151e" stroke-width="8" stroke-linecap="round"/><path d="m126 131 21 3m31 0 19-3" stroke="${p.optic}" stroke-width="2.8" stroke-linecap="round"/><path d="m128 131 8 1m48 1 9-1" stroke="#f1fff8"/>
    <path d="m105 145 18 23 25 8-10 28-17-10-18-25Zm111 0-17 23-26 8 11 28 17-10 18-25Z" fill="url(#${id}-shell)" stroke="${p.light}" stroke-opacity=".6"/>
    <path d="m112 164 17 13-4 11m87-24-17 13 4 11" fill="none" stroke="${p.edge}" stroke-opacity=".55"/>
    <path d="m148 161 13-9 13 9 7 29-20 20-21-20Z" fill="url(#${id}-trim)" stroke="#8c9c9e" stroke-width=".7"/>
    <path d="m150 172 11-6 10 6-4 21-6 6-8-7Z" fill="#19272d" stroke="#6a7f82" stroke-width=".8"/><path d="M155 176h12m-13 5h13m-12 5h11" stroke="#899e9c"/>
    <path d="m138 204 23 10 23-10-5 7-18 8-19-7Z" fill="${p.light}" opacity=".45"/>
    <g fill="url(#${id}-trim)" stroke="#929f9f" stroke-width=".8"><path d="M96 113h12v47H96l-6-14v-21Z"/><path d="M216 113h11l6 12v23l-6 12h-11Z"/></g>
    <path d="M97 122h7v26h-7m124-26h6v26h-6" fill="#1b2a31"/><path d="M99 126v14m125-14v14" stroke="${p.optic}" stroke-opacity=".7"/>
    <g fill="#ced9d7" opacity=".75">${[[114,105],[207,105],[112,159],[211,159],[129,194],[193,194],[67,246],[254,246]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.4"/>`).join('')}</g>
    ${optics(a.face,id)}${headgear(a.hat,id)}`;
}
export function avatarMarkup(equipped={},className='') {
  const a=normalizeAvatar(equipped),p=palettes[a.body],id=`av-${++serial}`,b=backgrounds[a.background];
  return `<span class="player-avatar ${escape(className)}" role="img" aria-label="플레이어 아바타"><svg viewBox="0 0 320 320" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${definitions(id,p,b)}<g clip-path="url(#${id}-clip)">${backdrop(a.background,id)}${operator(a,id,p)}<rect x=".75" y=".75" width="318.5" height="318.5" rx="27" fill="none" stroke="${b.light}" stroke-opacity=".2" stroke-width="1.5"/></g></svg></span>`;
}
// Gear cards show the object; the studio previews it on the full operator.
export function avatarItemMarkup(item,equipped={},className='') {
  const valid=avatarItems.find(i=>i.id===item?.id)||avatarItems[0];
  if(valid.slot==='body')return avatarMarkup({...normalizeAvatar(equipped),body:valid.id},`product-art ${className}`);
  const a=normalizeAvatar(equipped),p=palettes[a.body],id=`av-${++serial}`,b=backgrounds[valid.slot==='background'?valid.id:a.background];
  let object;
  if(valid.slot==='background')object=`${backdrop(valid.id,id)}<path d="M42 277h40m156 0h40" stroke="${b.light}" stroke-opacity=".55"/><circle cx="160" cy="139" r="43" fill="none" stroke="${b.light}" stroke-opacity=".23"/><path d="M152 139h16m-8-8v16" stroke="${b.light}" stroke-opacity=".5"/>`;
  else {
    const key=valid.id;
    const shape=key==='hat-none'?`<path d="M108 113q-2-55 50-59 48-3 59 52l-28 12-59-1Z" fill="url(#${id}-shell)" stroke="${p.light}"/><path d="m147 55-4 34 17 15 17-17-7-33" fill="${p.dark}" stroke="${p.light}"/><path d="m153 60-2 26 9 10 9-10-4-26" fill="${p.light}" opacity=".5"/>`:key==='face-none'?`<path d="m113 111 23-5 24 7 23-7 28 5 2 35-15 21-37 4-38-5-13-23Z" fill="url(#${id}-glass)" stroke="#91a7ae" stroke-width="1.1"/><path d="m126 131 21 3m31 0 19-3" stroke="${p.optic}" stroke-width="2.8"/>`:valid.slot==='hat'?headgear(key,id):optics(key,id);
    object=`<rect width="320" height="320" fill="#101720"/><ellipse cx="160" cy="158" rx="140" ry="120" fill="url(#${id}-halo)"/><circle cx="160" cy="150" r="111" fill="none" stroke="#d8e1de" stroke-opacity=".07"/><path d="M30 248h260m-130-18v36" stroke="#c2d2cf" stroke-opacity=".12"/><ellipse cx="160" cy="228" rx="91" ry="8" fill="#000" opacity=".35"/><g transform="${valid.slot==='hat'?'translate(-116 -1) scale(1.73)':'translate(-137 -89) scale(1.86)'}">${shape}</g><path d="M22 47V22h25m226 0h25v25M22 273v25h25m226 0h25v-25" fill="none" stroke="#99aba9" stroke-opacity=".23" stroke-width=".7"/>`;
  }
  return `<span class="product-art ${escape(className)}" role="img" aria-label="${escape(valid.name)} 상품 이미지"><svg viewBox="0 0 320 320" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${definitions(id,p,b)}<g clip-path="url(#${id}-clip)">${object}</g></svg></span>`;
}
