import test from "node:test";
import assert from "node:assert/strict";
import { createGame, legalMoves, play, undo, sendTarget, boardCounts, LINES } from "./engine.js";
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


test("the first small board win ends the game immediately", () => {
  const moves = [[4, 0], [0, 4], [4, 1], [1, 4], [4, 2]];
  const game = playAll(moves);
  assert.equal(game.boards[4], "X");
  assert.equal(game.winner, "X");
  assert.deepEqual(legalMoves(game), []);
  assert.equal(play(game, 2, 4), game);
  assert.deepEqual(boardCounts(game), { X: 1, O: 0, draw: 0 });
  const back = undo(game);
  assert.equal(back.winner, null);
  assert.equal(back.boards[4], null);
  assert.equal(play(back, 4, 2).winner, "X");
});

test("either player wins with any small board row, column, or diagonal", () => {
  for (const mark of ["X", "O"]) {
    for (const line of LINES) {
      const game = createGame();
      game.turn = mark;
      game.active = 4;
      game.cells[4][line[0]] = mark;
      game.cells[4][line[1]] = mark;
      const won = play(game, 4, line[2]);
      assert.equal(won.winner, mark);
      assert.deepEqual(legalMoves(won), []);
    }
  }
});

test("a drawn small board allows free choice and only all drawn boards end in a draw", () => {
  const game = createGame();
  game.cells[4] = ["X", "O", "X", "X", null, "O", "O", "X", "O"];
  assert.equal(sendTarget(game, 4, 4), null);
  const next = play(game, 4, 4);
  assert.equal(next.boards[4], "draw");
  assert.equal(next.winner, null);
  assert.equal(next.active, null);
  assert.ok(legalMoves(next).every(([b]) => b !== 4));
  game.boards = Array(9).fill("draw");
  game.boards[4] = null;
  assert.equal(play(game, 4, 4).winner, "draw");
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

test("normal AI avoids sending the opponent to an immediate small board win", () => {
  const game = createGame();
  game.active = 4;
  game.cells[4] = [null, null, "X", "O", "X", "X", "O", "X", "O"];
  game.cells[0] = ["O", "O", null, null, null, null, null, null, null];
  assert.deepEqual(chooseMove(game, "normal", { random: () => 0 }), [4, 1]);
});
