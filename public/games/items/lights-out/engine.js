// 라이츠 아웃 엔진: 판은 행마다 정수 하나(비트 = 전구)로 저장하고, 누르기는 XOR로 처리한다.
// 열 c(0부터, 왼쪽)는 비트 (n-1-c)에 대응해 이진수로 쓰면 화면의 왼쪽→오른쪽과 같은 순서가 된다.

export const MIN_SIZE = 3;
export const MAX_SIZE = 7;

const fullMask = (n) => (1 << n) - 1;
export const bitOf = (n, c) => 1 << (n - 1 - c);
export const popcount = (x) => { let k = 0; for (; x; x &= x - 1) k += 1; return k; };

// 한 행 r에 누르기 패턴 p(그 행에서 누를 칸들의 비트)를 적용한다. 바뀐 새 배열을 돌려준다.
export function pressRow(rows, r, p) {
  const n = rows.length;
  const next = rows.slice();
  next[r] ^= (p ^ (p << 1) ^ (p >> 1)) & fullMask(n); // 자신과 좌우
  if (r > 0) next[r - 1] ^= p;                          // 위
  if (r < n - 1) next[r + 1] ^= p;                      // 아래
  return next;
}

export const pressCell = (rows, r, c) => pressRow(rows, r, bitOf(rows.length, c));
export const toggleCell = (rows, r, c) => rows.map((row, i) => (i === r ? row ^ bitOf(rows.length, c) : row));
export const isLit = (rows, r, c) => (rows[r] & bitOf(rows.length, c)) !== 0;
export const litCount = (rows) => rows.reduce((sum, row) => sum + popcount(row), 0);
export const isSolved = (rows) => rows.every((row) => row === 0);
export const emptyBoard = (n) => Array(n).fill(0);

// 누를 칸 패턴(presses, 행별 비트)을 판 전체에 적용한다.
export const applyPresses = (rows, presses) => presses.reduce((acc, p, r) => (p ? pressRow(acc, r, p) : acc), rows);

// 불 쫓기(light chasing): 첫 행의 누르기를 정하면 나머지 행은 "위 행에 켜진 칸 바로 아래를 누른다"로 결정된다.
// 첫 행의 2^n가지를 모두 시험해 마지막 행까지 꺼지는 경우만 해답으로 모은다.
export function allSolutions(rows) {
  const n = rows.length;
  const solutions = [];
  for (let first = 0; first <= fullMask(n); first += 1) {
    let board = pressRow(rows, 0, first);
    const presses = [first];
    for (let r = 1; r < n; r += 1) {
      const p = board[r - 1];
      presses.push(p);
      board = pressRow(board, r, p);
    }
    if (board[n - 1] === 0) solutions.push(presses);
  }
  return solutions;
}

const pressCount = (presses) => presses.reduce((sum, p) => sum + popcount(p), 0);

// 가장 적게 누르는 해답(행별 비트). 풀 수 없으면 null.
export function solve(rows) {
  const solutions = allSolutions(rows);
  if (!solutions.length) return null;
  return solutions.reduce((best, s) => (pressCount(s) < pressCount(best) ? s : best));
}

export const minPresses = (rows) => {
  const s = solve(rows);
  return s ? pressCount(s) : null;
};

export function pressList(presses) {
  const n = presses.length;
  const cells = [];
  presses.forEach((p, r) => { for (let c = 0; c < n; c += 1) if (p & bitOf(n, c)) cells.push([r, c]); });
  return cells;
}

// 모든 칸이 꺼진 판에서 서로 다른 칸 k개를 눌러 퍼즐을 만들므로 항상 풀 수 있다.
export function createPuzzle(n, difficulty = "normal", rng = Math.random) {
  const cells = n * n;
  const target = {
    easy: Math.max(2, Math.round(cells * 0.14)),
    normal: Math.round(cells * 0.3),
    hard: Math.round(cells * 0.5)
  }[difficulty] ?? Math.round(cells * 0.3);
  for (let tries = 0; tries < 50; tries += 1) {
    const order = Array.from({ length: cells }, (_, i) => i);
    for (let i = cells - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    let rows = emptyBoard(n);
    for (const i of order.slice(0, target)) rows = pressCell(rows, Math.floor(i / n), i % n);
    const best = minPresses(rows);
    // 너무 쉬워진 판(해답이 짧아짐)은 다시 만든다. 쉬움은 그대로 둔다.
    if (!isSolved(rows) && (difficulty === "easy" || best >= Math.max(2, target - 2) || tries > 40)) return rows;
  }
  return pressCell(emptyBoard(n), Math.floor(n / 2), Math.floor(n / 2));
}

export const cellLabel = (r, c) => `${String.fromCharCode(65 + c)}${r + 1}`;
export const toBinary = (n, row) => row.toString(2).padStart(n, "0");
