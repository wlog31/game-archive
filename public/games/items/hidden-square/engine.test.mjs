import test from "node:test";
import assert from "node:assert/strict";
import { aliveCount, createGame, geometry, legalMoves, play, sqrtText, squareCount, squareInfo, threats, undo } from "./engine.js";
import { chooseMove } from "./ai.js";
import { explainSquare } from "./index.js";

const at = (n, x, y) => y * n + x;
// 두 사람의 수를 번갈아 놓는다. a, b는 [x, y] 목록.
function playPairs(n, a, b, first = "A") {
  let game = createGame({ n, first });
  const seq = first === "A" ? [a, b] : [b, a];
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    for (const list of seq) if (list[i] && !game.winner) game = play(game, at(n, ...list[i]));
  }
  return game;
}

test("geometry finds every square exactly once", () => {
  for (const n of [2, 3, 4, 5, 6, 7, 8]) {
    const geo = geometry(n);
    assert.equal(geo.squares.length, squareCount(n));
    const keys = new Set(geo.squares.map((s) => [...s.pts].sort((x, y) => x - y).join(",")));
    assert.equal(keys.size, geo.squares.length);
  }
  assert.equal(geometry(6).squares.filter((s) => !s.tilted).length, 55);
});

test("tilted square wins with distance and perpendicular explanation", () => {
  const n = 5;
  // (1,0), (3,1), (2,3), (0,2): 변 벡터 (2,1)과 (−1,2)
  const game = playPairs(n, [[1, 0], [3, 1], [2, 3], [0, 2]], [[4, 4], [4, 3], [4, 0]]);
  assert.equal(game.winner, "A");
  assert.equal(game.winSquares.length, 1);
  const info = squareInfo(game, game.winSquares[0]);
  assert.deepEqual(info.u, [2, 1]);
  assert.equal(info.dot, 0);
  assert.equal(info.side, "√5");
  assert.equal(info.area, 5);
  const text = explainSquare(game, game.winSquares[0]).join("\n");
  assert.match(text, /1\/2 × −2 = −1/);
  assert.equal(play(game, at(n, 2, 2)), game, "no moves after the game ends");
});

test("opponent stone blocks a square and threats are detected", () => {
  const n = 4;
  let game = playPairs(n, [[0, 0], [1, 0], [0, 1]], [[1, 1], [3, 3]]);
  assert.equal(game.turn, "B");
  assert.equal(threats(game, "A").has(at(n, 1, 1)), false, "(1,1) is taken by B");
  assert.equal(play({ ...game, turn: "A" }, at(n, 0, 2)).winner, null, "B stone at (1,1) blocks the unit square");
  game = playPairs(n, [[0, 0], [2, 0], [0, 2]], [[3, 3], [3, 0]]);
  assert.deepEqual([...threats(game, "A").keys()], [at(n, 2, 2)]);
  assert.ok(aliveCount(game, "A") < squareCount(n));
});

test("sqrt text simplifies", () => {
  assert.equal(sqrtText(1), "1");
  assert.equal(sqrtText(4), "2");
  assert.equal(sqrtText(8), "2√2");
  assert.equal(sqrtText(13), "√13");
  assert.equal(sqrtText(18), "3√2");
});

test("undo replays moves", () => {
  const game = playPairs(5, [[0, 0], [1, 1], [2, 2]], [[4, 4], [3, 3], [4, 0]]);
  const back = undo(game, 2);
  assert.equal(back.moves.length, game.moves.length - 2);
  assert.equal(back.turn, game.moves.at(-2).player);
});

test("ai wins, blocks, and makes forks", () => {
  const n = 5;
  // A가 (0,0),(2,0),(0,2)를 두었다. B 차례에 (2,2)를 막아야 한다.
  const block = playPairs(n, [[0, 0], [2, 0], [0, 2]], [[4, 4], [4, 3]]);
  for (const level of ["normal", "hard"]) assert.equal(chooseMove(block, level), at(n, 2, 2));
  // B가 완성할 수 있으면 막기보다 완성을 고른다.
  const win = playPairs(n, [[0, 0], [2, 0], [0, 2]], [[4, 4], [4, 3], [3, 3]], "B");
  assert.equal(win.turn, "B");
  for (const level of ["normal", "hard"]) assert.equal(chooseMove(win, level), at(n, 3, 4));
  // 양수: (1,1),(2,1),(3,1)이 있으면 (2,2)에 두어 (1,2),(3,2),(2,0) 등을 동시에 노릴 수 있다.
  const fork = playPairs(6, [[1, 1], [2, 1], [3, 1]], [[5, 5], [0, 5]]);
  const move = chooseMove({ ...fork, turn: "A" }, "normal");
  const after = play({ ...fork, turn: "A" }, move);
  assert.ok(threats(after, "A").size >= 2, "creates two winning spots");
});

test("games between computers finish", () => {
  for (const n of [5, 6]) {
    for (const [la, lb] of [["easy", "normal"], ["normal", "hard"], ["hard", "hard"]]) {
      let g = createGame({ n });
      for (let i = 0; i < n * n && !g.winner; i += 1) {
        const move = chooseMove(g, g.turn === "A" ? la : lb);
        assert.ok(legalMoves(g).includes(move));
        g = play(g, move);
      }
      assert.ok(g.winner);
    }
  }
});
