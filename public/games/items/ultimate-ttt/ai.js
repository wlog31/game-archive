// 컴퓨터 상대.
// 쉬움: 무작위 · 보통: 한 수 앞을 보는 점수 계산 · 어려움: 몬테카를로 트리 탐색(MCTS)
import { LINES, applyMove, cloneState, findLine, legalMoves, other } from "./engine.js";

const pick = (list, random) => list[Math.floor(random() * list.length)];

// arr에서 mark가 두 개, 나머지 한 칸이 비어 있는 줄의 수(한 수만 더 두면 이기는 줄)
function threats(arr, mark) {
  let count = 0;
  for (const line of LINES) {
    let mine = 0;
    let empty = 0;
    for (const i of line) {
      if (arr[i] === mark) mine += 1;
      else if (arr[i] === null) empty += 1;
    }
    if (mine === 2 && empty === 1) count += 1;
  }
  return count;
}

// 작은 판 b에서 mark가 바로 이길 수 있는 칸이 있는가
function canWinBoard(s, b, mark) {
  if (s.boards[b] !== null) return false;
  return threats(s.cells[b], mark) > 0;
}

const POSITION_WEIGHT = [3, 2, 3, 2, 4, 2, 3, 2, 3];

function heuristicScore(s, b, c, random) {
  const me = s.turn;
  const opp = other(me);
  const after = applyMove(cloneState(s), b, c);
  if (after.winner === me) return 100000;

  let score = random() * 2;
  if (after.boards[b] === me) {
    score += 60 + POSITION_WEIGHT[b] * 4;
    score += threats(after.boards, me) * 40; // 큰 판에서 이기기 직전 상태를 만든다
  }
  // 상대가 이 칸으로 작은 판을 이기려던 것을 막는다
  const blocked = cloneState(s);
  blocked.turn = opp;
  applyMove(blocked, b, c);
  if (blocked.boards[b] === opp) score += 35 + (findLine(blocked.boards) ? 500 : 0);

  if (after.boards[b] === null) score += threats(after.cells[b], me) * 6;
  score += POSITION_WEIGHT[c];

  // 상대를 어디로 보내는가
  if (after.active === null) {
    score -= 30; // 상대에게 자유 선택권을 주는 것은 손해
  } else {
    const target = after.active;
    if (canWinBoard(after, target, opp)) {
      score -= 45;
      const test = cloneState(after);
      test.boards[target] = opp;
      if (findLine(test.boards)) score -= 2000; // 상대가 그 판을 이기면 게임이 끝난다
    }
    if (threats(after.cells[target], me) > 0) score -= 8; // 내 기회를 상대가 막게 된다
  }
  return score;
}

function chooseHeuristic(s, moves, random) {
  let best = [];
  let bestScore = -Infinity;
  for (const [b, c] of moves) {
    const sc = heuristicScore(s, b, c, random);
    if (sc > bestScore) {
      bestScore = sc;
      best = [[b, c]];
    } else if (sc === bestScore) {
      best.push([b, c]);
    }
  }
  return pick(best, random);
}

// 무작위로 끝까지 두되, 작은 판을 바로 이기는 수가 있으면 우선 둔다.
function rollout(s, random) {
  while (!s.winner) {
    const moves = legalMoves(s);
    let move = null;
    if (random() < 0.5) {
      for (const [b, c] of moves) {
        s.cells[b][c] = s.turn;
        const wins = findLine(s.cells[b]);
        s.cells[b][c] = null;
        if (wins) { move = [b, c]; break; }
      }
    }
    if (!move) move = pick(moves, random);
    applyMove(s, move[0], move[1]);
  }
  return s.winner;
}

function mcts(state, timeMs, random) {
  const root = { parent: null, move: null, mover: null, children: [], untried: legalMoves(state), wins: 0, visits: 0 };
  const deadline = Date.now() + timeMs;
  let iterations = 0;
  while (iterations % 32 !== 0 || Date.now() < deadline) {
    iterations += 1;
    let node = root;
    const s = cloneState(state);

    // 1. 선택: UCT 값이 가장 큰 자식으로 내려간다
    while (node.untried.length === 0 && node.children.length > 0) {
      const logN = Math.log(node.visits);
      let best = null;
      let bestValue = -Infinity;
      for (const child of node.children) {
        const value = child.wins / child.visits + 1.2 * Math.sqrt(logN / child.visits);
        if (value > bestValue) { bestValue = value; best = child; }
      }
      node = best;
      applyMove(s, node.move[0], node.move[1]);
    }

    // 2. 확장
    if (node.untried.length > 0 && !s.winner) {
      const index = Math.floor(random() * node.untried.length);
      const move = node.untried.splice(index, 1)[0];
      const mover = s.turn;
      applyMove(s, move[0], move[1]);
      const child = { parent: node, move, mover, children: [], untried: legalMoves(s), wins: 0, visits: 0 };
      node.children.push(child);
      node = child;
    }

    // 3. 시뮬레이션
    const result = s.winner || rollout(s, random);

    // 4. 역전파
    while (node) {
      node.visits += 1;
      if (result === "draw") node.wins += 0.5;
      else if (result === node.mover) node.wins += 1;
      node = node.parent;
    }
  }
  let best = root.children[0];
  for (const child of root.children) if (child.visits > best.visits) best = child;
  return { move: best.move, iterations };
}

export function chooseMove(state, level = "normal", { random = Math.random, timeMs = 900 } = {}) {
  const moves = legalMoves(state);
  if (!moves.length) return null;
  if (moves.length === 1) return moves[0];
  if (level === "easy") return pick(moves, random);

  // 바로 이기는 수는 어느 수준에서든 놓치지 않는다.
  for (const [b, c] of moves) {
    if (applyMove(cloneState(state), b, c).winner === state.turn) return [b, c];
  }
  if (level === "hard") return mcts(state, timeMs, random).move;
  return chooseHeuristic(state, moves, random);
}
