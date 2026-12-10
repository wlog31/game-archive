// 얼티밋 틱택토: 규칙 엔진. 화면과 분리된 순수 함수로 상태 전이를 처리한다.
// 큰 판의 작은 판 번호 b(0~8)와 작은 판 안의 칸 번호 c(0~8)는 모두
// 왼쪽 위부터 오른쪽으로, 위에서 아래로 0, 1, 2 / 3, 4, 5 / 6, 7, 8 순서이다.

export const MARKS = ["X", "O"];
export const POSITION_LABEL = ["왼쪽 위", "위", "오른쪽 위", "왼쪽", "가운데", "오른쪽", "왼쪽 아래", "아래", "오른쪽 아래"];
export const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]
];

export const other = (mark) => (mark === "X" ? "O" : "X");

// arr에서 같은 표시(X 또는 O) 세 개가 한 줄로 이어진 줄을 찾는다. 무승부 판("draw")은 줄에 들어가지 않는다.
export function findLine(arr) {
  for (const line of LINES) {
    const [a, b, c] = line;
    const v = arr[a];
    if ((v === "X" || v === "O") && v === arr[b] && v === arr[c]) return line;
  }
  return null;
}

export function createState() {
  return {
    cells: Array.from({ length: 9 }, () => Array(9).fill(null)),
    boards: Array(9).fill(null), // null | "X" | "O" | "draw"
    turn: "X",
    active: null, // 다음에 두어야 하는 작은 판. null이면 아무 판에나 둘 수 있다.
    winner: null // null | "X" | "O" | "draw"
  };
}

export function cloneState(s) {
  return { cells: s.cells.map((row) => row.slice()), boards: s.boards.slice(), turn: s.turn, active: s.active, winner: s.winner };
}

export function isLegal(s, b, c) {
  if (s.winner) return false;
  if (!(b >= 0 && b < 9 && c >= 0 && c < 9)) return false;
  if (s.boards[b] !== null || s.cells[b][c] !== null) return false;
  return s.active === null || s.active === b;
}

export function legalMoves(s) {
  if (s.winner) return [];
  const moves = [];
  for (let b = 0; b < 9; b += 1) {
    if (s.boards[b] !== null || (s.active !== null && s.active !== b)) continue;
    for (let c = 0; c < 9; c += 1) if (s.cells[b][c] === null) moves.push([b, c]);
  }
  return moves;
}

// 상태를 직접 바꾸는 빠른 적용 함수. AI 탐색에서도 쓴다. 합법성은 호출하는 쪽에서 확인한다.
export function applyMove(s, b, c) {
  const mark = s.turn;
  s.cells[b][c] = mark;
  if (findLine(s.cells[b])) s.boards[b] = mark;
  else if (s.cells[b].every((v) => v !== null)) s.boards[b] = "draw";

  if (s.boards[b] === mark && findLine(s.boards)) s.winner = mark;
  else if (s.boards.every((v) => v !== null)) s.winner = "draw";

  s.active = s.boards[c] === null ? c : null;
  s.turn = other(mark);
  return s;
}

// 화면에서 쓰는 게임 객체: 규칙 상태 + 수 기록. 둘 수 없는 수는 원래 객체를 그대로 돌려준다.
export function createGame({ mode = "ai", names = { X: "나", O: "컴퓨터" }, ai = null } = {}) {
  return { ...createState(), mode, names: { ...names }, ai, moves: [] };
}

export function play(game, b, c) {
  if (!isLegal(game, b, c)) return game;
  const next = { ...game, ...applyMove(cloneState(game), b, c), moves: [...game.moves, { mark: game.turn, b, c }] };
  return next;
}

// 처음부터 수 기록을 다시 두어 count수만큼 되돌린다.
export function undo(game, count = 1) {
  const keep = game.moves.slice(0, Math.max(0, game.moves.length - count));
  let next = createGame({ mode: game.mode, names: game.names, ai: game.ai });
  for (const { b, c } of keep) next = play(next, b, c);
  return next;
}

export function lastMove(game) {
  return game.moves[game.moves.length - 1] || null;
}

export function boardCounts(s) {
  return {
    X: s.boards.filter((v) => v === "X").length,
    O: s.boards.filter((v) => v === "O").length,
    draw: s.boards.filter((v) => v === "draw").length
  };
}

// 이 칸에 두면 상대가 가야 할 작은 판. null이면 상대가 자유롭게 고른다.
export function sendTarget(s, b, c) {
  if (c === b) {
    // 자기 판에 두는 경우, 이번 수로 그 판의 승부가 날 수 있다.
    const after = applyMove(cloneState(s), b, c);
    return after.active;
  }
  return s.boards[c] === null ? c : null;
}
