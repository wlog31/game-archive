// 도트 앤 박스 규칙 엔진. 상태는 불변 객체로 다루고 play()는 새 상태를 돌려준다.
// 선 번호: 가로선 h(r, c) = r * cols + c (r: 0..rows, c: 0..cols-1),
//          세로선 v(r, c) = H + r * (cols + 1) + c (r: 0..rows-1, c: 0..cols).
// 상자 번호: r * cols + c.

export const PLAYERS = ["A", "B"];
export const other = (player) => (player === "A" ? "B" : "A");

const geoCache = new Map();

export function geometry(rows, cols) {
  const key = `${rows}x${cols}`;
  if (geoCache.has(key)) return geoCache.get(key);
  const H = (rows + 1) * cols;
  const E = H + rows * (cols + 1);
  const edgeInfo = [];
  const edgeBoxes = [];
  for (let id = 0; id < E; id += 1) {
    const boxes = [];
    if (id < H) {
      const r = Math.floor(id / cols);
      const c = id % cols;
      edgeInfo.push({ dir: "h", r, c });
      if (r > 0) boxes.push((r - 1) * cols + c);
      if (r < rows) boxes.push(r * cols + c);
    } else {
      const k = id - H;
      const r = Math.floor(k / (cols + 1));
      const c = k % (cols + 1);
      edgeInfo.push({ dir: "v", r, c });
      if (c > 0) boxes.push(r * cols + c - 1);
      if (c < cols) boxes.push(r * cols + c);
    }
    edgeBoxes.push(boxes);
  }
  const boxEdges = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      boxEdges.push([r * cols + c, (r + 1) * cols + c, H + r * (cols + 1) + c, H + r * (cols + 1) + c + 1]);
    }
  }
  const geo = {
    rows, cols, H, E, B: rows * cols, edgeInfo, edgeBoxes, boxEdges,
    hEdge: (r, c) => r * cols + c,
    vEdge: (r, c) => H + r * (cols + 1) + c
  };
  geoCache.set(key, geo);
  return geo;
}

export const geoOf = (game) => geometry(game.rows, game.cols);

export function createGame({ rows = 4, cols = rows, names = { A: "파랑", B: "빨강" }, ai = null, first = "A" } = {}) {
  const geo = geometry(rows, cols);
  return {
    rows,
    cols,
    lines: Array(geo.E).fill(null),
    boxes: Array(geo.B).fill(null),
    first,
    turn: first,
    moves: [],
    names,
    ai,
    winner: null
  };
}

export function scores(game) {
  const result = { A: 0, B: 0, left: 0 };
  for (const owner of game.boxes) {
    if (owner) result[owner] += 1;
    else result.left += 1;
  }
  return result;
}

export const sidesDrawn = (game, box) => geoOf(game).boxEdges[box].filter((e) => game.lines[e]).length;

export const isLegal = (game, edge) =>
  !game.winner && Number.isInteger(edge) && edge >= 0 && edge < game.lines.length && game.lines[edge] === null;

export const legalMoves = (game) => (game.winner ? [] : game.lines.flatMap((v, i) => (v ? [] : [i])));

// 선을 그었을 때의 결과(완성되는 상자, 세 변이 되어 상대에게 내주는 상자)를 미리 계산한다.
export function previewEdge(game, edge) {
  const geo = geoOf(game);
  const completes = [];
  const gives = [];
  for (const b of geo.edgeBoxes[edge]) {
    const after = geo.boxEdges[b].filter((e) => e === edge || game.lines[e]).length;
    if (after === 4) completes.push(b);
    else if (after === 3) gives.push(b);
  }
  return { completes, gives };
}

export function play(game, edge) {
  if (!isLegal(game, edge)) return game;
  const geo = geoOf(game);
  const lines = game.lines.slice();
  lines[edge] = game.turn;
  const boxes = game.boxes.slice();
  const won = [];
  for (const b of geo.edgeBoxes[edge]) {
    if (geo.boxEdges[b].every((e) => lines[e])) {
      boxes[b] = game.turn;
      won.push(b);
    }
  }
  const next = {
    ...game,
    lines,
    boxes,
    moves: [...game.moves, { edge, player: game.turn, boxes: won }],
    turn: won.length ? game.turn : other(game.turn)
  };
  if (lines.every(Boolean)) {
    const s = scores(next);
    next.winner = s.A === s.B ? "draw" : s.A > s.B ? "A" : "B";
  }
  return next;
}

export function undo(game, count = 1) {
  const keep = game.moves.slice(0, Math.max(0, game.moves.length - count));
  return keep.reduce((g, m) => play(g, m.edge), createGame(game));
}

export const lastMove = (game) => game.moves[game.moves.length - 1] || null;

// 점 이름: 열은 A, B, C…, 행은 1, 2, 3… (왼쪽 위가 A1)
export const dotName = (r, c) => `${String.fromCharCode(65 + c)}${r + 1}`;

export function edgeLabel(game, edge) {
  const { dir, r, c } = geoOf(game).edgeInfo[edge];
  return dir === "h" ? `${dotName(r, c)}–${dotName(r, c + 1)}` : `${dotName(r, c)}–${dotName(r + 1, c)}`;
}
