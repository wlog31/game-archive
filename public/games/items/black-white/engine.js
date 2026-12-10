// 흑과 백: 규칙 엔진. 화면과 분리된 순수 함수로 상태 전이를 처리한다.
// 0~8의 타일 9개. 짝수(0,2,4,6,8)는 흑, 홀수(1,3,5,7)는 백.

export const TILES = [0, 1, 2, 3, 4, 5, 6, 7, 8];
export const ROUNDS = 9;
export const COLOR_LABEL = { black: "흑", white: "백" };

export const colorOf = (tile) => (tile % 2 === 0 ? "black" : "white");

export function createGame({ mode = "ai", names = ["나", "컴퓨터"], firstLeader = null } = {}, random = Math.random) {
  const leader = firstLeader === 0 || firstLeader === 1 ? firstLeader : random() < 0.5 ? 0 : 1;
  return {
    mode,
    names: [...names],
    hands: [TILES.slice(), TILES.slice()],
    scores: [0, 0],
    round: 1,
    leader,
    phase: "lead", // lead → follow → result → (next) lead … → finished
    lead: null,
    history: [],
    nextLeader: leader,
    winner: null // 게임 종료 시 0, 1, 또는 "draw"
  };
}

export function activePlayer(game) {
  if (game.phase === "lead") return game.leader;
  if (game.phase === "follow") return 1 - game.leader;
  return null;
}

export function remainingRounds(game) {
  return ROUNDS - game.history.length;
}

// 남은 라운드를 모두 이겨도 따라잡을 수 없으면 승부가 결정된다.
// (5점을 먼저 얻으면 항상 이 조건이 성립한다.)
export function isDecided(scores, remaining) {
  return remaining === 0 || Math.abs(scores[0] - scores[1]) > remaining;
}

export function colorCounts(game, player) {
  const used = game.history.map((h) => h.tiles[player]);
  if (game.lead && game.lead.player === player) used.push(game.lead.tile);
  const usedBlack = used.filter((t) => colorOf(t) === "black").length;
  const usedWhite = used.length - usedBlack;
  return { black: 5 - usedBlack, white: 4 - usedWhite };
}

export function transition(game, action) {
  const next = structuredClone(game);
  switch (action.type) {
    case "play": {
      const player = activePlayer(game);
      if (player === null || action.player !== player) return game;
      const hand = next.hands[player];
      const index = hand.indexOf(action.tile);
      if (index < 0) return game;
      hand.splice(index, 1);
      if (game.phase === "lead") {
        next.lead = { player, tile: action.tile };
        next.phase = "follow";
        return next;
      }
      const tiles = [];
      tiles[next.lead.player] = next.lead.tile;
      tiles[player] = action.tile;
      const winner = tiles[0] === tiles[1] ? null : tiles[0] > tiles[1] ? 0 : 1;
      if (winner !== null) next.scores[winner] += 1;
      next.history.push({ round: next.round, leader: next.leader, tiles, winner });
      next.lead = null;
      next.nextLeader = winner === null ? next.leader : winner;
      if (isDecided(next.scores, remainingRounds(next))) {
        next.phase = "finished";
        next.winner = next.scores[0] === next.scores[1] ? "draw" : next.scores[0] > next.scores[1] ? 0 : 1;
      } else {
        next.phase = "result";
      }
      return next;
    }
    case "next":
      if (game.phase !== "result") return game;
      next.round += 1;
      next.leader = next.nextLeader;
      next.phase = "lead";
      return next;
    default:
      return game;
  }
}
