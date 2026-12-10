// 컴퓨터 상대. "쉬움"은 무작위, "보통"은 추론 도우미와 같은 확률 계산으로 타일을 고른다.
import { inferOpponent } from "./inference.js";

const WIN_THRESHOLD = 0.85;

function pick(list, random) {
  return list[Math.floor(random() * list.length)];
}

// 상대가 낸 타일의 분포에서 타일 t로 이길 확률
export function winProbability(dist, t) {
  return Object.entries(dist).reduce((sum, [value, p]) => sum + (Number(value) < t ? p : 0), 0);
}

export function chooseTile(game, me, level = "normal", random = Math.random) {
  const hand = game.hands[me];
  if (!hand.length) return null;
  if (level === "easy") return pick(hand, random);

  const opp = 1 - me;
  const following = game.lead && game.lead.player === opp;

  if (!following) {
    // 선일 때: 대체로 작은 쪽 절반에서 내되, 가끔은 아무 타일이나 내서 읽히지 않게 한다.
    if (random() < 0.2) return pick(hand, random);
    const sorted = [...hand].sort((a, b) => a - b);
    return pick(sorted.slice(0, Math.ceil(sorted.length / 2)), random);
  }

  // 후일 때: 충분히 높은 확률로 이기는 타일 중 가장 작은 것을 내고,
  // 그런 타일이 없으면 가장 작은 타일을 버린다.
  const { dist } = inferOpponent(game, me).pending;
  const winners = hand.filter((t) => winProbability(dist, t) >= WIN_THRESHOLD);
  return winners.length ? Math.min(...winners) : Math.min(...hand);
}
