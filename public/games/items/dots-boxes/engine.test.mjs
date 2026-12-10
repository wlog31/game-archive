import test from "node:test";
import assert from "node:assert/strict";
import { createGame, edgeLabel, geometry, legalMoves, play, previewEdge, scores, undo } from "./engine.js";
import { chooseMove } from "./ai.js";

const playAll = (edges, game = createGame({ rows: 2 })) => edges.reduce((g, e) => play(g, e), game);

test("geometry counts lines and boxes", () => {
  const geo = geometry(4, 4);
  assert.equal(geo.E, 40);
  assert.equal(geo.B, 16);
  assert.deepEqual(geo.boxEdges[0], [0, 4, 20, 21]);
  assert.deepEqual(geo.edgeBoxes[geo.hEdge(1, 0)], [0, 4]);
  assert.deepEqual(geo.edgeBoxes[geo.vEdge(0, 0)], [0]);
  assert.equal(edgeLabel(createGame(), geo.vEdge(0, 1)), "B1–B2");
});

test("turn passes unless a box is completed, which grants another line", () => {
  const geo = geometry(2, 2);
  let game = playAll([geo.hEdge(0, 0), geo.hEdge(1, 0), geo.vEdge(0, 0)]);
  assert.equal(game.turn, "B");
  assert.deepEqual(previewEdge(game, geo.vEdge(0, 1)).completes, [0]);
  game = play(game, geo.vEdge(0, 1));
  assert.equal(game.boxes[0], "B");
  assert.equal(game.turn, "B", "completing a box keeps the turn");
  assert.equal(play(game, geo.hEdge(0, 0)), game, "drawn line is ignored");
});

test("one line can complete two boxes", () => {
  const geo = geometry(2, 2);
  const game = playAll([geo.hEdge(0, 0), geo.hEdge(0, 1), geo.hEdge(1, 0), geo.hEdge(1, 1), geo.vEdge(0, 0), geo.vEdge(0, 2), geo.vEdge(0, 1)]);
  assert.deepEqual(game.moves.at(-1).boxes, [0, 1]);
  assert.equal(scores(game)[game.moves.at(-1).player], 2);
});

test("game ends when all lines are drawn and undo replays", () => {
  let game = createGame({ rows: 2 });
  while (!game.winner) game = play(game, legalMoves(game)[0]);
  const s = scores(game);
  assert.equal(s.A + s.B, 4);
  assert.equal(game.winner, s.A === s.B ? "draw" : s.A > s.B ? "A" : "B");
  const back = undo(game, 3);
  assert.equal(back.moves.length, game.moves.length - 3);
  assert.equal(back.winner, null);
});

test("ai takes boxes, avoids gifts and finishes games", () => {
  const geo = geometry(2, 2);
  const game = playAll([geo.hEdge(0, 0), geo.hEdge(1, 0), geo.vEdge(0, 0)]);
  for (const level of ["normal", "hard"]) assert.equal(chooseMove(game, level), geo.vEdge(0, 1));

  // 안전한 선이 있으면 세 번째 변을 긋지 않는다.
  const g2 = playAll([geo.hEdge(0, 0), geo.vEdge(0, 0)]);
  for (const level of ["normal", "hard"]) {
    const e = chooseMove(g2, level);
    assert.equal(previewEdge(g2, e).gives.length, 0);
  }

  for (const size of [3, 5]) {
    let g = createGame({ rows: size, ai: "B" });
    for (let i = 0; i < 200 && !g.winner; i += 1) {
      const move = chooseMove(g, ["easy", "normal", "hard"][i % 3]);
      const next = play(g, move);
      assert.notEqual(next, g);
      g = next;
    }
    assert.ok(g.winner);
  }
});

test("hard ai double-deals to keep control of a long chain", () => {
  // 3×3 판의 가로선을 모두 그으면 각 행이 세 칸짜리 사슬이 된다.
  const geo = geometry(3, 3);
  let game = createGame({ rows: 3 });
  for (let r = 0; r <= 3; r += 1) for (let c = 0; c < 3; c += 1) game = play(game, geo.hEdge(r, c));
  // 첫 행 사슬의 왼쪽 끝을 열어 준다.
  game = play(game, geo.vEdge(0, 0));
  const player = game.turn;
  let guard = 0;
  while (game.turn === player && guard++ < 10) game = play(game, chooseMove(game, "hard"));
  assert.equal(scores(game)[player], 1, "takes one box and hands over the last two");
  assert.equal(game.moves.at(-1).edge, geo.vEdge(0, 3), "double-deal line at the far end");
  // 마지막 사슬에서는 더블 딜 없이 모두 가져간다.
  let end = createGame({ rows: 1, cols: 3 });
  for (let c = 0; c < 3; c += 1) end = play(play(end, geometry(1, 3).hEdge(0, c)), geometry(1, 3).hEdge(1, c));
  end = play(end, geometry(1, 3).vEdge(0, 0));
  const taker = end.turn;
  while (!end.winner) end = play(end, chooseMove(end, "hard"));
  assert.equal(scores(end)[taker], 3);
});
