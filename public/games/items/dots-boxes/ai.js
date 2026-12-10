import { geoOf } from "./engine.js";

// 컴퓨터 수준
// - easy: 완성할 수 있는 상자를 가끔 놓치고, 나머지는 무작위
// - normal: 상자를 바로 가져가고, 상대에게 세 번째 변을 내주지 않는 '안전한 선'을 고른다
// - hard: normal + 안전한 선이 적게 남으면 끝까지 읽어 마지막 안전한 선을 차지하고,
//         사슬의 마지막 두 상자를 일부러 넘기는 '더블 딜'로 주도권을 지킨다

const pick = (list) => list[Math.floor(Math.random() * list.length)];

function makeBoard(game) {
  const geo = geoOf(game);
  const drawn = Uint8Array.from(game.lines, (v) => (v ? 1 : 0));
  const sides = (b) => {
    let n = 0;
    for (const e of geo.boxEdges[b]) n += drawn[e];
    return n;
  };
  const undrawnOf = (b) => geo.boxEdges[b].filter((e) => !drawn[e]);
  return { geo, drawn, sides, undrawnOf };
}

// 선을 그어 완성된 상자 수를 돌려준다.
function draw(board, edge) {
  board.drawn[edge] = 1;
  let done = 0;
  for (const b of board.geo.edgeBoxes[edge]) if (board.sides(b) === 4) done += 1;
  return done;
}

function classify(board) {
  const { geo, drawn, sides } = board;
  const capturing = [];
  const safe = [];
  const rest = [];
  for (let e = 0; e < geo.E; e += 1) {
    if (drawn[e]) continue;
    const s = geo.edgeBoxes[e].map(sides);
    if (s.some((n) => n === 3)) capturing.push(e);
    else if (s.some((n) => n === 2)) rest.push(e);
    else safe.push(e);
  }
  return { capturing, safe, rest };
}

// 선을 그은 뒤 상대가 욕심껏 연달아 가져갈 수 있는 상자 수
function greedyGift(board, edge) {
  const { geo, drawn, sides, undrawnOf } = board;
  const saved = drawn.slice();
  drawn[edge] = 1;
  let taken = 0;
  let found = true;
  while (found) {
    found = false;
    for (let b = 0; b < geo.B; b += 1) {
      if (sides(b) === 3) {
        taken += draw(board, undrawnOf(b)[0]);
        found = true;
      }
    }
  }
  drawn.set(saved);
  return taken;
}

function threeSidedAfter(board, edge) {
  board.drawn[edge] = 1;
  const n = board.geo.edgeBoxes[edge].filter((b) => board.sides(b) === 3).length;
  board.drawn[edge] = 0;
  return n;
}

// 가져갈 수 있는 상자 b에서 시작해 이어진 사슬을 따라간다.
function walk(board, b) {
  const { geo, sides, undrawnOf } = board;
  const list = [b];
  let cur = b;
  let edge = undrawnOf(b)[0];
  for (let guard = 0; guard < geo.B + 2; guard += 1) {
    const next = geo.edgeBoxes[edge].find((x) => x !== cur);
    if (next === undefined) return { list, kind: "end", endEdge: edge };
    const s = sides(next);
    if (s === 3) {
      list.push(next);
      return { list, kind: "both" };
    }
    if (s !== 2) return { list, kind: "end", endEdge: edge };
    list.push(next);
    const f = undrawnOf(next).find((e) => e !== edge);
    cur = next;
    edge = f;
  }
  return { list, kind: "end", endEdge: edge };
}

// 두 변이 남은 상자들을 사슬·고리 단위로 묶는다.
function components(board, exclude) {
  const { geo, sides, undrawnOf } = board;
  const seen = new Set(exclude);
  const comps = [];
  for (let b = 0; b < geo.B; b += 1) {
    if (seen.has(b) || sides(b) !== 2) continue;
    const stack = [b];
    seen.add(b);
    const boxes = [];
    let open = false;
    while (stack.length) {
      const cur = stack.pop();
      boxes.push(cur);
      for (const e of undrawnOf(cur)) {
        const next = geo.edgeBoxes[e].find((x) => x !== cur);
        if (next === undefined || sides(next) !== 2) {
          open = true;
          continue;
        }
        if (!seen.has(next)) {
          seen.add(next);
          stack.push(next);
        }
      }
    }
    comps.push({ size: boxes.length, loop: !open });
  }
  return comps;
}

function sharedEdge(geo, a, b) {
  return geo.boxEdges[a].find((e) => geo.boxEdges[b].includes(e));
}

function sacrifice(board, edges, hardHearted) {
  let best = [];
  let bestScore = Infinity;
  for (const e of edges) {
    let score = greedyGift(board, e) * 10;
    // 두 상자짜리 사슬은 가운데 선으로 내주어 상대가 '더블 딜'로 받지 못하게 한다.
    if (hardHearted) score -= threeSidedAfter(board, e);
    if (score < bestScore) {
      bestScore = score;
      best = [e];
    } else if (score === bestScore) best.push(e);
  }
  return best;
}

// 상자를 가져갈 차례에서 어려움 수준의 선택: 그냥 가져갈지, 마지막 두(네) 상자를 넘길지
function hardCapture(board, capturing) {
  const { geo, sides } = board;
  const boxes = [];
  for (const e of capturing) for (const b of geo.edgeBoxes[e]) if (sides(b) === 3 && !boxes.includes(b)) boxes.push(b);
  const walks = boxes.map((b) => walk(board, b));
  const plain = walks.find((w) => !(w.kind === "end" && w.list.length === 2) && !(w.kind === "both" && w.list.length === 4));
  if (plain) return board.undrawnOf(plain.list[0])[0];

  const w = walks[0];
  const comps = components(board, w.list);
  const keepControl = comps.some((c) => c.size >= 3 || c.loop);
  if (keepControl) {
    if (w.kind === "end") return w.endEdge;
    return sharedEdge(geo, w.list[1], w.list[2]);
  }
  return board.undrawnOf(w.list[0])[0];
}

function hardNoSafe(board, cls) {
  if (cls.capturing.length) return hardCapture(board, cls.capturing);
  return sacrifice(board, cls.rest, true)[0];
}

// 남은 판을 양쪽 모두 어려움 수준으로 끝까지 둔다고 가정한 상자 차이(차례인 쪽 기준)
function playout(board, budget) {
  budget.evals += 1;
  if (budget.evals > budget.max) throw budget;
  const saved = board.drawn.slice();
  let diff = 0;
  let sign = 1;
  for (;;) {
    const cls = classify(board);
    if (!cls.capturing.length && !cls.safe.length && !cls.rest.length) break;
    const edge = cls.safe.length && !cls.capturing.length ? cls.safe[0] : hardNoSafe(board, cls);
    const done = draw(board, edge);
    if (done) diff += sign * done;
    else sign = -sign;
  }
  board.drawn.set(saved);
  return diff;
}

// 안전한 선만 오가는 구간을 끝까지 읽는다. 안전한 선은 상자를 완성하지 않으므로 차례가 매번 바뀐다.
function searchSafe(board, budget, memo) {
  const key = board.drawn.join("");
  if (memo.has(key)) return memo.get(key);
  const { safe } = classify(board);
  let best;
  if (!safe.length) best = { value: playout(board, budget), edge: null };
  else {
    best = { value: -Infinity, edge: safe[0] };
    for (const e of safe) {
      board.drawn[e] = 1;
      const value = -searchSafe(board, budget, memo).value;
      board.drawn[e] = 0;
      if (value > best.value) best = { value, edge: e };
    }
  }
  memo.set(key, best);
  return best;
}

export function chooseMove(game, level = "normal", { maxEvals = 400 } = {}) {
  if (game.winner) return null;
  const board = makeBoard(game);
  const cls = classify(board);
  const all = [...cls.capturing, ...cls.safe, ...cls.rest];
  if (!all.length) return null;

  if (level === "easy") {
    if (cls.capturing.length && Math.random() < 0.6) return pick(cls.capturing);
    return pick(all);
  }

  if (level === "normal") {
    if (cls.capturing.length) return pick(cls.capturing);
    if (cls.safe.length) return pick(cls.safe);
    return pick(sacrifice(board, cls.rest, false));
  }

  // hard
  if (cls.capturing.length && cls.safe.length) return pick(cls.capturing);
  if (!cls.safe.length) return hardNoSafe(board, cls);
  if (cls.safe.length <= 14) {
    try {
      return searchSafe(board, { evals: 0, max: maxEvals }, new Map()).edge;
    } catch {
      // 읽을 경우의 수가 너무 많으면 무작위 안전한 선
    }
  }
  return pick(cls.safe);
}
