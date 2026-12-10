// 추론 도우미: 한 플레이어가 볼 수 있는 공개 정보(상대 타일의 색, 라운드 결과)와
// 자기 타일만으로 상대 타일의 가능한 경우를 모두 세어 확률을 계산한다.
// 각 "경우"는 지난 라운드 상대 타일의 배치 + (상대가 선으로 낸 타일이 있으면) 그 타일의 값이며,
// 모든 경우를 같은 비중으로 본다.
import { TILES, colorOf } from "./engine.js";

export function inferOpponent(game, me) {
  const opp = 1 - me;
  const rounds = game.history.map((h) => ({
    round: h.round,
    color: colorOf(h.tiles[opp]),
    mine: h.tiles[me],
    relation: h.winner === null ? "equal" : h.winner === me ? "lower" : "higher"
  }));
  const pendingColor = game.lead && game.lead.player === opp ? colorOf(game.lead.tile) : null;

  const roundCounts = rounds.map(() => new Map());
  const pendingCounts = new Map();
  const remainingCounts = new Map(TILES.map((t) => [t, 0]));
  let cases = 0;
  const assignment = [];
  const used = new Set();

  function fits(info, value) {
    if (colorOf(value) !== info.color) return false;
    if (info.relation === "equal") return value === info.mine;
    if (info.relation === "lower") return value < info.mine;
    return value > info.mine;
  }

  function record() {
    const remaining = TILES.filter((t) => !used.has(t));
    const pendingOptions = pendingColor ? remaining.filter((t) => colorOf(t) === pendingColor) : [null];
    for (const pending of pendingOptions) {
      cases += 1;
      assignment.forEach((value, i) => roundCounts[i].set(value, (roundCounts[i].get(value) || 0) + 1));
      if (pending !== null) pendingCounts.set(pending, (pendingCounts.get(pending) || 0) + 1);
      for (const t of remaining) if (t !== pending) remainingCounts.set(t, remainingCounts.get(t) + 1);
    }
  }

  (function walk(i) {
    if (i === rounds.length) {
      record();
      return;
    }
    for (const value of TILES) {
      if (used.has(value) || !fits(rounds[i], value)) continue;
      used.add(value);
      assignment.push(value);
      walk(i + 1);
      assignment.pop();
      used.delete(value);
    }
  })(0);

  const toDist = (counts) => {
    const dist = {};
    for (const [value, count] of [...counts.entries()].sort((a, b) => a[0] - b[0])) dist[value] = cases ? count / cases : 0;
    return dist;
  };

  return {
    cases,
    rounds: rounds.map((info, i) => ({ ...info, dist: toDist(roundCounts[i]) })),
    pending: pendingColor ? { color: pendingColor, dist: toDist(pendingCounts) } : null,
    remaining: toDist(remainingCounts)
  };
}
