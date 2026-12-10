// 캔트 스탑 규칙 엔진. 상태는 불변 객체로 다루고 각 동작은 새 상태를 돌려준다.
// 등반로는 2~12번(배열 인덱스 = 합), 칸 번호는 1(맨 아래)부터 정상(높이)까지, 0은 아직 오르지 않음.
// 단계(phase): "roll" 굴리거나 멈추기 · "choose" 조합 고르기 · "bust" 실패(턴 넘기기) · "over" 게임 끝

export const COLUMNS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
export const HEIGHTS = [0, 0, 3, 5, 7, 9, 11, 13, 11, 9, 7, 5, 3];
export const MAX_HEIGHT = 13;
export const RUNNERS = 3;
export const GOAL = 3;

// 주사위 4개를 두 쌍으로 나누는 세 가지 방법
export const PAIRINGS = [
  [[0, 1], [2, 3]],
  [[0, 2], [1, 3]],
  [[0, 3], [1, 2]]
];

const emptyCols = () => Array(13).fill(0);

export function createGame({ players = [{ name: "나", type: "human" }, { name: "컴퓨터", type: "normal" }], first = 0 } = {}) {
  return {
    players: players.map((p) => ({ name: p.name, type: p.type || "human" })),
    markers: players.map(() => emptyCols()),
    claimed: Array(13).fill(null),
    turn: first,
    runners: {},
    phase: "roll",
    dice: null,
    options: [],
    rolls: 0,
    winner: null,
    turnNo: 1,
    log: []
  };
}

export const isComputer = (game, p = game.turn) => game.players[p].type !== "human";
export const claimedCount = (game, p) => game.claimed.filter((v) => v === p).length;
export const runnerCols = (game) => Object.keys(game.runners).map(Number);

// 현재 차례 플레이어가 그 등반로에서 서 있는 높이(등반자 말이 있으면 그 위치)
export const posOf = (game, col, runners = game.runners) => (col in runners ? runners[col] : game.markers[game.turn][col]);

function canAdvance(game, runners, col) {
  if (game.claimed[col] !== null) return false;
  if (posOf(game, col, runners) >= HEIGHTS[col]) return false;
  return col in runners || Object.keys(runners).length < RUNNERS;
}

function advance(game, runners, col) {
  return { ...runners, [col]: posOf(game, col, runners) + 1 };
}

// 주사위 네 개로 고를 수 있는 전진 조합들. 각 조합은 { sums: [합...], groups: [[i,j],...] }
export function optionsFor(game, dice, runners = game.runners) {
  const seen = new Set();
  const options = [];
  const add = (sums, groups) => {
    const key = sums.slice().sort((x, y) => x - y).join(",");
    if (seen.has(key)) return;
    seen.add(key);
    options.push({ sums, groups });
  };
  for (const pairing of PAIRINGS) {
    const [a, b] = pairing.map(([i, j]) => dice[i] + dice[j]);
    const okA = canAdvance(game, runners, a);
    const okBoth = okA && canAdvance(game, advance(game, runners, a), b);
    if (okBoth) {
      add([a, b], pairing);
    } else {
      if (okA) add([a], [pairing[0]]);
      if (canAdvance(game, runners, b)) add([b], [pairing[1]]);
    }
  }
  return options;
}

export function applyOption(game, option, runners = game.runners) {
  return option.sums.reduce((r, col) => advance(game, r, col), runners);
}

export const rollDice = (rng = Math.random) => Array.from({ length: 4 }, () => 1 + Math.floor(rng() * 6));

// 모든 주사위 결과(6^4 = 1296가지)를 나열해 확률을 계산한다.
export const ALL_ROLLS = (() => {
  const list = [];
  for (let a = 1; a <= 6; a += 1) for (let b = 1; b <= 6; b += 1) for (let c = 1; c <= 6; c += 1) for (let d = 1; d <= 6; d += 1) list.push([a, b, c, d]);
  return list;
})();

// 지금 굴렸을 때 쓸 수 있는 조합이 하나도 없을 확률
export function bustChance(game, runners = game.runners) {
  let busts = 0;
  for (const dice of ALL_ROLLS) if (!optionsFor(game, dice, runners).length) busts += 1;
  return busts / ALL_ROLLS.length;
}

// 주사위 4개를 굴려 두 개의 합으로 그 숫자를 만들 수 있을 확률(등반로별)
export const SUM_CHANCE = (() => {
  const chance = Array(13).fill(0);
  for (const col of COLUMNS) {
    let hits = 0;
    for (const d of ALL_ROLLS) if (PAIRINGS.some((p) => p.some(([i, j]) => d[i] + d[j] === col))) hits += 1;
    chance[col] = hits / ALL_ROLLS.length;
  }
  return chance;
})();

const pushLog = (game, entry) => [...game.log, { player: game.turn, turnNo: game.turnNo, ...entry }];

export function roll(game, dice = rollDice()) {
  if (game.phase !== "roll" || game.winner !== null) return game;
  const options = optionsFor(game, dice);
  if (!options.length) {
    return {
      ...game,
      dice,
      options: [],
      rolls: game.rolls + 1,
      phase: "bust",
      log: pushLog(game, { kind: "bust", dice, lost: runnerCols(game) })
    };
  }
  return { ...game, dice, options, rolls: game.rolls + 1, phase: "choose" };
}

// 이번 턴에 정상에 오른 등반로(멈추면 차지하게 됨)
export const toppedCols = (game, runners = game.runners) =>
  Object.keys(runners).map(Number).filter((c) => runners[c] >= HEIGHTS[c]);

export function choose(game, index) {
  const option = game.options[index];
  if (game.phase !== "choose" || !option) return game;
  const next = { ...game, runners: applyOption(game, option), phase: "roll", options: [], lastChoice: option };
  // 멈추기만 하면 세 번째 정상을 차지하는 경우에는 자동으로 멈춘다.
  if (claimedCount(next, next.turn) + toppedCols(next).length >= GOAL) return stop(next);
  return next;
}

function nextTurn(game) {
  return {
    ...game,
    turn: (game.turn + 1) % game.players.length,
    runners: {},
    phase: "roll",
    dice: null,
    options: [],
    rolls: 0,
    lastChoice: null,
    turnNo: game.turnNo + 1
  };
}

export function stop(game) {
  if (game.phase !== "roll" || !runnerCols(game).length) return game;
  const p = game.turn;
  const markers = game.markers.map((m) => m.slice());
  const claimed = game.claimed.slice();
  const cols = runnerCols(game).sort((a, b) => a - b);
  const tops = [];
  for (const col of cols) {
    markers[p][col] = game.runners[col];
    if (game.runners[col] >= HEIGHTS[col]) {
      claimed[col] = p;
      tops.push(col);
      // 정상을 차지한 등반로에서는 다른 사람의 베이스캠프 말을 치운다.
      markers.forEach((m, q) => { if (q !== p) m[col] = 0; });
    }
  }
  const after = { ...game, markers, claimed, log: pushLog(game, { kind: "stop", cols, tops, rolls: game.rolls }) };
  if (claimed.filter((v) => v === p).length >= GOAL) {
    return { ...after, runners: {}, phase: "over", winner: p, options: [] };
  }
  return nextTurn(after);
}

// 실패한 뒤 다음 사람에게 차례를 넘긴다.
export function pass(game) {
  if (game.phase !== "bust") return game;
  return nextTurn(game);
}

// 정상까지 남은 거리로 본 진행률(0~1)
export const progressOf = (game, p, col) => game.markers[p][col] / HEIGHTS[col];
