export const TEAMS = ['red', 'blue'];
export const LABELS = {red: '레드 팀', blue: '블루 팀', neutral: '시민', assassin: '암살자'};

// Original Korean word pool; no external service or commercial card assets required.
export const WORDS = `사과 바나나 포도 딸기 수박 레몬 복숭아 밤 배 감
나무 숲 꽃 뿌리 잎 씨앗 버섯 대나무 선인장 장미
고양이 강아지 호랑이 사자 코끼리 기린 얼룩말 원숭이 토끼 여우
늑대 곰 고래 돌고래 상어 문어 오징어 조개 게 거북이
나비 벌 개미 잠자리 거미 독수리 비둘기 참새 펭귄 오리
태양 달 별 지구 우주 혜성 은하 로켓 위성 행성
바다 강 호수 폭포 계곡 산 사막 섬 동굴 화산
눈 비 바람 구름 번개 무지개 안개 얼음 파도 모래
학교 도서관 병원 은행 우체국 시장 공항 항구 역 극장
교실 운동장 박물관 미술관 식당 호텔 공원 성 다리 탑
의사 간호사 소방관 경찰 요리사 선생님 화가 가수 배우 탐정
왕 기사 마법사 해적 우주인 농부 목수 과학자 작가 운동선수
책 연필 지우개 공책 종이 가위 풀 자 붓 물감
피아노 기타 바이올린 북 나팔 악보 노래 춤 무대 영화
자동차 버스 기차 비행기 배 자전거 오토바이 잠수함 헬리콥터 썰매
시계 열쇠 문 창문 계단 지붕 벽 거울 의자 침대
컴퓨터 전화 카메라 텔레비전 라디오 전구 배터리 전선 자석 나침반
지도 보물 왕관 검 방패 활 화살 갑옷 깃발 종
빵 밥 국 국수 만두 김치 치즈 우유 달걀 꿀
초콜릿 사탕 아이스크림 케이크 커피 차 물 주스 소금 설탕
모자 신발 양말 장갑 목도리 안경 반지 목걸이 가방 우산
축구 야구 농구 테니스 수영 달리기 스키 양궁 바둑 체스
금 은 철 구리 유리 돌 보석 진주 다이아몬드 석탄
불 빛 그림자 소리 향기 꿈 기억 시간 마음 웃음
봄 여름 가을 겨울 아침 점심 저녁 새벽 생일 축제
손 발 머리 눈썹 코 입 귀 이빨 날개 꼬리`.split(/\s+/);

function shuffle(values, random) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
export function createGame({first = 'random', random = Math.random} = {}) {
  if (!['random', ...TEAMS].includes(first)) throw new Error('선공 팀을 확인해 주세요.');
  const turn = first === 'random' ? TEAMS[Math.floor(random() * 2)] : first;
  const other = TEAMS.find(team => team !== turn);
  const roles = shuffle([...Array(9).fill(turn), ...Array(8).fill(other), ...Array(7).fill('neutral'), 'assassin'], random);
  return {cards: shuffle([...new Set(WORDS)], random).slice(0, 25).map((word, i) => ({word, role: roles[i], revealed: false})),
    first: turn, turn, phase: 'clue', clue: null, guesses: 0, left: 0, round: 1, winner: null, reason: '', history: []};
}
export const remaining = (game, team) => game.cards.filter(card => card.role === team && !card.revealed).length;
const normalize = word => word.normalize('NFKC').toLocaleLowerCase('ko-KR');
export function giveClue(game, word, count) {
  if (game.phase !== 'clue' || game.winner) throw new Error('지금은 힌트를 줄 차례가 아닙니다.');
  if (typeof word !== 'string') throw new Error('힌트는 한 단어로 입력해 주세요.');
  word = word.trim().normalize('NFKC');
  if (!/^[\p{L}\p{M}]+$/u.test(word) || word.length > 20) throw new Error('힌트는 공백·숫자·기호 없이 20자 이내의 한 단어로 입력해 주세요.');
  if (!Number.isInteger(count) || count < 0 || count > 9) throw new Error('힌트 숫자는 0~9로 골라 주세요.');
  const hint = normalize(word);
  if (game.cards.some(card => !card.revealed && (normalize(card.word).includes(hint) || hint.includes(normalize(card.word))))) {
    throw new Error('아직 공개되지 않은 단어나 그 일부는 힌트로 쓸 수 없습니다.');
  }
  return {...game, phase: 'guess', clue: {word, count}, guesses: 0, left: count === 0 ? 25 : count + 1,
    history: [...game.history, {type: 'clue', team: game.turn, word, count}]};
}
function nextTurn(game) {
  return {...game, turn: TEAMS.find(team => team !== game.turn), phase: 'clue', clue: null, left: 0, guesses: 0, round: game.round + 1};
}
export function endTurn(game) {
  if (game.phase !== 'guess' || game.winner || game.guesses === 0) throw new Error('한 장 이상 추측한 뒤 차례를 마칠 수 있습니다.');
  return nextTurn({...game, history: [...game.history, {type: 'pass', team: game.turn}]});
}
export function guess(game, index) {
  if (game.phase !== 'guess' || game.winner) throw new Error('지금은 단어를 추측할 차례가 아닙니다.');
  if (!Number.isInteger(index) || !game.cards[index] || game.cards[index].revealed) throw new Error('아직 공개되지 않은 카드를 골라 주세요.');
  const card = game.cards[index];
  let next = {...game, cards: game.cards.map((c, i) => i === index ? {...c, revealed: true} : c), guesses: game.guesses + 1, left: game.left - 1,
    history: [...game.history, {type: 'guess', team: game.turn, word: card.word, role: card.role}]};
  if (card.role === 'assassin') return {...next, phase: 'over', winner: TEAMS.find(team => team !== game.turn), reason: 'assassin'};
  const winner = TEAMS.find(team => remaining(next, team) === 0);
  if (winner) return {...next, phase: 'over', winner, reason: 'agents'};
  if (card.role !== game.turn || next.left === 0) next = nextTurn(next);
  return next;
}
