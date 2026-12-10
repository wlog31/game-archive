import test from "node:test";
import assert from "node:assert/strict";
import { createGame, legalMoves, play, undo, sendTarget, boardCounts } from "./engine.js";
import { chooseMove } from "./ai.js";

const playAll = (moves, game = createGame()) => moves.reduce((g, [b, c]) => play(g, b, c), game);

test("first move is free, then the cell position decides the next board", () => {
  let game = createGame();
  assert.equal(legalMoves(game).length, 81);
  game = play(game, 4, 2);
  assert.equal(game.turn, "O");
  assert.equal(game.active, 2);
  assert.ok(legalMoves(game).every(([b]) => b === 2));
  assert.equal(play(game, 5, 0), game, "wrong board is ignored");
  assert.equal(play(game, 2, 2).active, 2);
});

test("occupied cell is ignored", () => {
  const game = playAll([[0, 0], [0, 4]]);
  assert.equal(game.active, 4);
  const again = play(play(game, 4, 0), 0, 0);
  assert.equal(again.cells[0][0], "X");
  assert.equal(again.moves.length, 3);
});


test("winning a small board claims it and sends to free choice when target is decided", () => {
  // X: 판4의 0,1,2 / O는 다른 판에 둔다
  const game = playAll([[4, 0], [0, 4], [4, 1], [1, 4], [4, 2]]);
  assert.equal(game.boards[4], "X");
  assert.equal(game.active, 2);
  // O가 판2의 가운데(4)에 두면 승부가 난 판4로 가야 하므로 X는 자유롭게 둔다.
  const next = play(game, 2, 4);
  assert.equal(next.active, null);
  assert.ok(legalMoves(next).every(([b]) => b !== 4));
  assert.equal(sendTarget(game, 2, 4), null);
  assert.deepEqual(boardCounts(next), { X: 1, O: 0, draw: 0 });
});

test("three claimed boards in a row wins the game", () => {
  const game = createGame();
  game.boards = ["X", "X", null, null, null, null, null, null, null];
  game.cells[2] = ["X", "X", null, null, null, null, null, null, null];
  game.active = 2;
  const won = play(game, 2, 2);
  assert.equal(won.boards[2], "X");
  assert.equal(won.winner, "X");
  assert.deepEqual(legalMoves(won), []);
});

test("undo replays moves", () => {
  const game = playAll([[4, 0], [0, 4], [4, 1]]);
  const back = undo(game, 2);
  assert.equal(back.moves.length, 1);
  assert.equal(back.turn, "O");
  assert.equal(back.active, 0);
});

test("ai returns legal moves and takes an immediate win", () => {
  const game = createGame();
  game.boards = ["O", "O", null, null, null, null, null, null, null];
  game.cells[2] = ["O", "O", null, null, null, null, null, null, null];
  game.active = 2;
  game.turn = "O";
  for (const level of ["easy", "normal", "hard"]) {
    const move = chooseMove(game, level, { timeMs: 50 });
    if (level !== "easy") assert.deepEqual(move, [2, 2]);
  }
  let g = createGame();
  for (let i = 0; i < 200 && !g.winner; i += 1) {
    const move = chooseMove(g, i % 2 ? "normal" : "hard", { timeMs: 20 });
    const next = play(g, move[0], move[1]);
    assert.notEqual(next, g);
    g = next;
  }
  assert.ok(g.winner);
});
