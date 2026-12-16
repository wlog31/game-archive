import {scholarPortrait,scholarProduct} from './scholar-art.js';

// Preserve the original account item IDs/prices when changing their artwork and theme.
export const avatarItems=[
  {id:'body-mint',gender:'male',slot:'body',name:'기하학자 레온',english:'LEON / GEOMETRY',price:0,series:'CORE',material:'은빛 수염 · 리넨 로브 · 두루마리',description:'두루마리를 쥐고 은빛 수염을 매만지는 사색가. 고개를 살짝 기울인 채 깊은 눈매로 다음 증명의 실마리를 찾습니다.'},
  {id:'body-peach',gender:'female',slot:'body',name:'해석학자 아다',english:'ADA / ANALYSIS',price:40,series:'CORE',material:'풍성한 곱슬머리 · 와인색 재킷 · 펼친 책',description:'펼친 책을 들고 손바닥을 펴서 설명하는 다정한 해석학자. 따뜻한 미소와 열린 자세로 어려운 증명도 함께 풀어 갑니다.'},
  {id:'body-lilac',gender:'female',slot:'body',name:'천문학자 소연',english:'SOYEON / ASTRONOMY',price:40,series:'CORE',material:'높은 쪽머리 · 긴 땋은 머리 · 남색 학자복',description:'하늘을 올려다보며 검지로 별의 위치를 짚는 천문학자. 호기심 어린 눈빛과 기울인 고개에 관측의 설렘이 담겨 있습니다.'},
  {id:'body-sky',gender:'male',slot:'body',name:'발명가 테오',english:'THEO / INVENTION',price:40,series:'CORE',material:'헝클어진 구릿빛 머리 · 주근깨 · 가죽 앞치마',description:'작은 황동 톱니바퀴를 들어 살펴보는 활기찬 발명가. 한쪽 눈썹을 치켜올리고 장난스러운 미소로 새 발명을 구상합니다.'},
  {id:'body-umber',gender:'male',slot:'body',name:'수론학자 바실',english:'BASIL / NUMBER THEORY',price:70,series:'CORE',material:'둥근 얼굴 · 풍성한 콧수염 · 벨벳 조끼',description:'책을 끼고 한 손을 허리에 편하게 얹은 수론학자. 눈을 접어 환하게 웃는 느긋한 성격으로 연구실 분위기를 풀어 줍니다.'},
  {id:'body-ink',gender:'female',slot:'body',name:'논리학자 이네스',english:'INES / LOGIC',price:0,series:'CORE',material:'비대칭 단발 · 은빛 머리 한 가닥 · 니트 베스트',description:'연구 노트를 안고 팔짱을 낀 자신감 있는 논리학자. 한쪽 눈썹과 입꼬리를 올린 채 곁눈질로 논증의 빈틈을 살핍니다.'},
  {id:'hat-none',slot:'hat',name:'본래의 머리',english:'NATURAL HAIR',price:0,series:'CORE',material:'캐릭터 고유 헤어스타일',description:'가발과 모자를 벗고 캐릭터 본래의 머리 모양을 드러냅니다.'},
  {id:'hat-cap',slot:'hat',name:'고전 학자 가발',english:'SCHOLAR’S PERUKE',price:60,series:'TECH',material:'아이보리 컬 · 리본 · 가르마',description:'양옆으로 층층이 말아 내린 아이보리 컬과 정갈한 가르마. 고전 수학자의 초상화에서 영감을 얻었습니다.'},
  {id:'hat-party',slot:'hat',name:'왕립학회 가발',english:'ROYAL SOCIETY WIG',price:80,series:'TECH',material:'은회색 웨이브 · 긴 컬 · 새틴 리본',description:'어깨까지 내려오는 풍성한 은회색 웨이브. 촘촘한 컬과 짙은 리본으로 학회의 격식을 더합니다.'},
  {id:'hat-crown',slot:'hat',name:'금실 학자 베레',english:'GOLD-THREAD BERET',price:150,series:'SIGNATURE',material:'먹색 벨벳 · 금실 월계 자수',description:'비대칭 벨벳 실루엣에 금실 월계 자수를 놓은 학자 베레. 은은한 황동 장식으로 마무리했습니다.'},
  {id:'hat-graduate',slot:'hat',name:'박사 학위모',english:'DOCTORAL CAP',price:70,series:'TECH',material:'검은 직물 · 사각 크라운 · 금빛 술',description:'반듯한 사각 크라운과 늘어뜨린 금빛 술. 탐구를 이어 가는 학자를 위한 학위모입니다.'},
  {id:'hat-laurel',slot:'hat',name:'기하학자의 월계관',english:'GEOMETER’S LAUREL',price:90,series:'SIGNATURE',material:'황동 잎 · 중앙 기하 문양',description:'얇은 황동 잎을 한 장씩 겹치고 중앙에 마름모 문양을 새긴 월계관입니다.'},
  {id:'face-none',slot:'face',name:'안경 벗기',english:'UNFRAMED',price:0,series:'CORE',material:'캐릭터 고유 눈매',description:'안경을 벗고 캐릭터 본래의 눈매와 표정을 드러냅니다.'},
  {id:'face-glasses',slot:'face',name:'황동 원형 안경',english:'BRASS SPECTACLES',price:50,series:'TECH',material:'가는 황동 프레임 · 투명 렌즈',description:'작은 원형 렌즈와 가느다란 황동 브리지. 얼굴을 가리지 않고 학자의 인상을 더합니다.'},
  {id:'face-star',slot:'face',name:'반달 독서 안경',english:'HALF-MOON READERS',price:90,series:'SIGNATURE',material:'반달 렌즈 · 거북무늬 테 · 금속 힌지',description:'콧등 아래로 살짝 내려 쓰는 반달 독서 안경. 둥근 테 안으로 눈빛이 드러납니다.'},
  {id:'face-monocle',slot:'face',name:'회중 단안경',english:'POCKET MONOCLE',price:65,series:'TECH',material:'황동 링 · 가는 체인',description:'한쪽 눈에 쓰는 황동 단안경과 우아하게 늘어진 체인입니다.'},
  {id:'face-square',slot:'face',name:'각진 뿔테 안경',english:'TORTOISE FRAMES',price:60,series:'TECH',material:'짙은 호박색 뿔테 · 사각 렌즈',description:'명확한 사각 렌즈와 깊은 호박색 테. 현대 수학자의 단정한 인상을 만듭니다.'},
  {id:'tool-none',slot:'tool',name:'수학 도구 내려놓기',english:'NO INSTRUMENT',price:0,series:'CORE',material:'도구 장식 해제',description:'초상화 왼쪽의 수학 도구를 내려놓습니다.'},
  {id:'tool-compass',slot:'tool',name:'황동 제도 컴퍼스',english:'DRAFTING COMPASS',price:60,series:'TECH',material:'황동 다리 · 강철 침 · 조절 나사',description:'두 다리를 잇는 조절 나사와 날카로운 제도 침까지 표현한 고전 컴퍼스입니다.'},
  {id:'tool-ruler',slot:'tool',name:'흑단 삼각자',english:'EBONY SET SQUARE',price:45,series:'TECH',material:'흑단 목재 · 황동 눈금',description:'직각 삼각형의 빈 공간과 촘촘한 황동 눈금이 돋보이는 제도용 삼각자입니다.'},
  {id:'tool-sextant',slot:'tool',name:'천문 육분의',english:'CELESTIAL SEXTANT',price:90,series:'SIGNATURE',material:'황동 호 · 작은 망원경 · 측각 눈금',description:'원호형 측각 눈금과 작은 망원경으로 이루어진 천문 관측 도구입니다.'},
  {id:'tool-abacus',slot:'tool',name:'목제 주판',english:'WOODEN ABACUS',price:65,series:'TECH',material:'월넛 프레임 · 나무 구슬 · 금속 축',description:'서로 다른 위치에 놓인 나무 구슬과 월넛 프레임. 수를 다루는 손길을 담았습니다.'},
  {id:'pen-none',slot:'pen',name:'필기구 내려놓기',english:'NO WRITING TOOL',price:0,series:'CORE',material:'필기구 장식 해제',description:'초상화 오른쪽의 필기구를 내려놓습니다.'},
  {id:'pen-quill',slot:'pen',name:'아이보리 깃펜',english:'IVORY QUILL',price:40,series:'TECH',material:'겹친 깃 · 가는 깃대 · 금속 펜촉',description:'가는 깃결을 따라 빛이 흐르는 아이보리 깃펜. 금속 펜촉을 단 고전 필기구입니다.'},
  {id:'pen-fountain',slot:'pen',name:'황동 만년필',english:'BRASS FOUNTAIN PEN',price:55,series:'TECH',material:'먹색 배럴 · 금빛 클립 · 갈라진 펜촉',description:'짙은 배럴과 금빛 장식 링, 정밀하게 갈라진 펜촉을 갖춘 만년필입니다.'},
  {id:'pen-chalk',slot:'pen',name:'칠판 분필 세트',english:'CHALK & HOLDER',price:25,series:'TECH',material:'백색 분필 · 가죽 홀더 · 분필 가루',description:'수많은 식을 써 내려갈 백색 분필과 손때 묻은 가죽 홀더입니다.'},
  {id:'invention-none',slot:'invention',name:'발명품 정리하기',english:'NO INVENTION',price:0,series:'CORE',material:'발명품 장식 해제',description:'초상화 앞쪽의 발명품을 정리합니다.'},
  {id:'invention-astrolabe',slot:'invention',name:'황동 아스트롤라베',english:'BRASS ASTROLABE',price:120,series:'SIGNATURE',material:'동심원 눈금 · 회전 지시침 · 황동 링',description:'겹겹의 천문 눈금과 회전하는 지시침을 담은 손바닥 크기의 관측 기구입니다.'},
  {id:'invention-orrery',slot:'invention',name:'작은 태양계 모형',english:'MINIATURE ORRERY',price:160,series:'SIGNATURE',material:'행성 구슬 · 황동 궤도 · 목재 받침',description:'크기가 다른 행성과 타원 궤도를 황동 축에 조립한 작은 기계식 태양계입니다.'},
  {id:'invention-calculator',slot:'invention',name:'기계식 계산기',english:'MECHANICAL CALCULATOR',price:140,series:'SIGNATURE',material:'목재 상자 · 숫자 바퀴 · 황동 기어',description:'작은 숫자 창과 톱니바퀴를 가진 손잡이식 계산기. 수학과 발명이 만나는 물건입니다.'},
  {id:'background-night',slot:'background',name:'증명의 칠판',english:'THE PROOF BOARD',price:0,series:'CORE',material:'짙은 녹색 칠판 · 분필 도형',description:'분필로 남긴 도형과 수식이 겹쳐진 연구실 칠판입니다.'},
  {id:'background-sunset',slot:'background',name:'오래된 수학 서재',english:'THE OLD LIBRARY',price:50,series:'TECH',material:'월넛 책장 · 가죽 제본 · 따뜻한 빛',description:'두꺼운 수학 책과 세월이 깃든 목재 선반이 가득한 조용한 서재입니다.'},
  {id:'background-ocean',slot:'background',name:'별의 관측실',english:'THE OBSERVATORY',price:50,series:'TECH',material:'천문 원도 · 별자리 · 청금빛 밤',description:'정교한 천문 원도와 별자리가 펼쳐진 관측실의 밤입니다.'},
  {id:'background-gold',slot:'background',name:'르네상스 연구실',english:'RENAISSANCE STUDY',price:120,series:'SIGNATURE',material:'석조 아치 · 양피지빛 · 기하학 문양',description:'석조 아치와 황금빛 기하학 문양으로 둘러싸인 학자의 연구 공간입니다.'},
];
export const avatarSlots={body:'캐릭터',hat:'가발·모자',face:'안경',tool:'수학 도구',pen:'필기구',invention:'발명품',background:'연구실'};
export const defaultAvatar={body:'body-mint',hat:'hat-none',face:'face-none',tool:'tool-none',pen:'pen-none',invention:'invention-none',background:'background-night'};
export const starterItems=avatarItems.filter(i=>!i.price).map(i=>i.id);
export function normalizeAvatar(equipped={}) {
  return Object.fromEntries(Object.entries(defaultAvatar).map(([slot,id])=>[slot,avatarItems.find(i=>i.id===equipped?.[slot]&&i.slot===slot)?.id||id]));
}
export function avatarMarkup(equipped={},className=''){return scholarPortrait(normalizeAvatar(equipped),className);}
export function avatarItemMarkup(item,equipped={},className='') {
  const valid=avatarItems.find(i=>i.id===item?.id)||avatarItems[0];
  const look={...normalizeAvatar(equipped),[valid.slot]:valid.id};
  // Character cards retain each person's native silhouette even while a wig is being tried on.
  return valid.slot==='body'?scholarPortrait({...defaultAvatar,body:valid.id,background:look.background},`product-art ${className}`):scholarProduct(valid,look,className);
}
