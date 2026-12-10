// 피타고라스 사각형 만들기(Hidden Square) 규칙 엔진. 상태는 불변 객체로 다루고 play()는 새 상태를 돌려준다.
// 점 번호: y * n + x (x: 0..n-1 오른쪽으로, y: 0..n-1 위쪽으로, 원점은 왼쪽 아래).
// 정사각형: 꼭짓점 P에서 변 벡터 (a, b)와 그것을 90° 돌린 (-b, a)로 만든다.
//   P, P+(a,b), P+(a-b, a+b), P+(-b, a)  (a ≥ 1, b ≥ 0 으로 두면 모든 정사각형이 정확히 한 번씩 나온다)

export const PLAYERS = ["A", "B"];
export const other = (player) => (player === "A" ? "B" : "A");

const geoCache = new Map();

export function geometry(n) {
  if (geoCache.has(n)) return geoCache.get(n);
  const inside = (x, y) => x >= 0 && y >= 0 && x < n && y < n;
  const squares = [];
  const pointSquares = Array.from({ length: n * n }, () => []);
  for (let y = 0; y < n; y += 1) {
    for (let x = 0; x < n; x += 1) {
      for (let a = 1; a < n; a += 1) {
        for (let b = 0; b < n; b += 1) {
          const corners = [[x, y], [x + a, y + b], [x + a - b, y + b + a], [x - b, y + a]];
          if (!corners.every(([px, py]) => inside(px, py))) continue;
          const pts = corners.map(([px, py]) => py * n + px);
          const id = squares.length;
          squares.push({ id, pts, a, b, side2: a * a + b * b, tilted: b > 0 });
          for (const p of pts) pointSquares[p].push(id);
        }
      }
    }
  }
  const geo = {
    n,
    P: n * n,
    squares,
    pointSquares,
    xy: (p) => [p % n, Math.floor(p / n)],
    id: (x, y) => y * n + x
  };
  geoCache.set(n, geo);
  return geo;
}

export const geoOf = (game) => geometry(game.n);

// n×n 격자점에 숨은 정사각형의 개수: n²(n²−1)/12
export const squareCount = (n) => (n * n * (n * n - 1)) / 12;

export function createGame({ n = 6, names = { A: "파랑", B: "빨강" }, ai = null, first = "A" } = {}) {
  return {
    n,
    stones: Array(n * n).fill(null),
    first,
    turn: first,
    moves: [],
    names,
    ai,
    winner: null,
    winSquares: []
  };
}

export const isLegal = (game, p) =>
  !game.winner && Number.isInteger(p) && p >= 0 && p < game.stones.length && game.stones[p] === null;

export const legalMoves = (game) => (game.winner ? [] : game.stones.flatMap((v, i) => (v ? [] : [i])));

// p에 돌을 놓으면 player가 완성하는 정사각형 번호들
export function completedBy(game, p, player = game.turn) {
  const geo = geoOf(game);
  return geo.pointSquares[p].filter((s) => geo.squares[s].pts.every((q) => q === p || game.stones[q] === player));
}

export function play(game, p) {
  if (!isLegal(game, p)) return game;
  const won = completedBy(game, p, game.turn);
  const stones = game.stones.slice();
  stones[p] = game.turn;
  const next = {
    ...game,
    stones,
    moves: [...game.moves, { pt: p, player: game.turn }],
    turn: other(game.turn),
    winSquares: won
  };
  if (won.length) {
    next.winner = game.turn;
    next.turn = game.turn;
  } else if (stones.every(Boolean)) {
    next.winner = "draw";
  }
  return next;
}

export function undo(game, count = 1) {
  const keep = game.moves.slice(0, Math.max(0, game.moves.length - count));
  return keep.reduce((g, m) => play(g, m.pt), createGame(game));
}

export const lastMove = (game) => game.moves[game.moves.length - 1] || null;

// player가 한 수만 더 두면 완성되는 자리: 빈 점 → 그 점으로 완성되는 정사각형 번호들
export function threats(game, player) {
  const geo = geoOf(game);
  const map = new Map();
  for (const sq of geo.squares) {
    let mine = 0;
    let empty = -1;
    let blocked = false;
    for (const q of sq.pts) {
      const v = game.stones[q];
      if (v === player) mine += 1;
      else if (v === null) empty = q;
      else { blocked = true; break; }
    }
    if (!blocked && mine === 3) {
      if (!map.has(empty)) map.set(empty, []);
      map.get(empty).push(sq.id);
    }
  }
  return map;
}

// 상대 돌이 하나도 없어 아직 player가 완성할 수 있는 정사각형 수
export function aliveCount(game, player) {
  const geo = geoOf(game);
  const foe = other(player);
  return geo.squares.filter((sq) => sq.pts.every((q) => game.stones[q] !== foe)).length;
}

export const coord = (game, p) => {
  const [x, y] = geoOf(game).xy(p);
  return `(${x}, ${y})`;
};

// √k를 a√b 꼴로 줄인 글자
export function sqrtText(k) {
  let out = 1;
  let rest = k;
  for (let f = 2; f * f <= rest; f += 1) {
    while (rest % (f * f) === 0) {
      out *= f;
      rest /= f * f;
    }
  }
  if (rest === 1) return String(out);
  return `${out === 1 ? "" : out}√${rest}`;
}

// 정사각형을 설명하는 수치: 꼭짓점 좌표(차례대로), 변 벡터, 내적, 넓이
export function squareInfo(game, s) {
  const geo = geoOf(game);
  const sq = geo.squares[s];
  const corners = sq.pts.map((p) => geo.xy(p));
  const u = [sq.a, sq.b];
  const v = [-sq.b, sq.a];
  return {
    ...sq,
    corners,
    u,
    v,
    dot: u[0] * v[0] + u[1] * v[1],
    side: sqrtText(sq.side2),
    area: sq.side2
  };
}
