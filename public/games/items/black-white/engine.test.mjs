import test from "node:test";
import assert from "node:assert/strict";
import { createGame, transition, colorOf, colorCounts, isDecided, activePlayer } from "./engine.js";
import { inferOpponent } from "./inference.js";
import { chooseTile } from "./ai.js";

const play = (game, player, tile) => transition(game, { type: "play", player, tile });

test("even tiles are black, odd tiles are white", () => {
  assert.deepEqual([0, 1, 2, 7, 8].map(colorOf), ["black", "white", "black", "white", "black"]);
});

test("higher tile wins, winner leads next round, draw keeps leader", () => {
  let game = createGame({ firstLeader: 0 });
  game = play(game, 0, 3);
  assert.equal(activePlayer(game), 1);
  game = play(game, 1, 5);
  assert.deepEqual(game.scores, [0, 1]);
  game = transition(game, { type: "next" });
  assert.equal(game.leader, 1);
  game = play(game, 1, 4);
  game = play(game, 0, 4);
  assert.deepEqual(game.scores, [0, 1]);
  game = transition(game, { type: "next" });
  assert.equal(game.leader, 1);
});

test("wrong player, used tile and early next are ignored", () => {
  let game = createGame({ firstLeader: 0 });
  assert.equal(play(game, 1, 3), game);
  game = play(game, 0, 3);
  assert.equal(transition(game, { type: "next" }), game);
  game = play(game, 1, 2);
  game = transition(game, { type: "next" });
  assert.equal(play(game, 0, 3), game);
});

test("color counts are public and include a face-down lead tile", () => {
  let game = createGame({ firstLeader: 0 });
  game = play(game, 0, 8);
  assert.deepEqual(colorCounts(game, 0), { black: 4, white: 4 });
  assert.deepEqual(colorCounts(game, 1), { black: 5, white: 4 });
});

test("game ends when the trailing player can no longer catch up", () => {
  assert.equal(isDecided([5, 0], 4), true);
  assert.equal(isDecided([4, 0], 5), false);
  assert.equal(isDecided([3, 0], 2), true);
  assert.equal(isDecided([3, 3], 0), true);
  let game = createGame({ firstLeader: 0 });
  for (let r = 0; r < 5; r += 1) {
    game = play(game, 0, 4 + r);
    game = play(game, 1, r);
    if (r < 4) {
      assert.equal(game.phase, "result");
      game = transition(game, { type: "next" });
    }
  }
  assert.equal(game.phase, "finished");
  assert.equal(game.winner, 0);
  assert.equal(transition(game, { type: "next" }), game);
});

test("full 9 rounds of draws end in a draw", () => {
  let game = createGame({ firstLeader: 0 });
  for (let t = 0; t <= 8; t += 1) {
    game = play(game, 0, t);
    game = play(game, 1, t);
    if (t < 8) game = transition(game, { type: "next" });
  }
  assert.equal(game.phase, "finished");
  assert.equal(game.winner, "draw");
});

test("inference counts consistent cases from colors and results only", () => {
  let game = createGame({ firstLeader: 0 });
  game = play(game, 0, 4); // 나: 4
  game = play(game, 1, 2); // 상대 흑, 내가 이김 → 상대는 0 또는 2
  let info = inferOpponent(game, 0);
  assert.equal(info.cases, 2);
  assert.deepEqual(info.rounds[0].dist, { 0: 0.5, 2: 0.5 });
  assert.equal(info.remaining[4], 1);
  game = transition(game, { type: "next" }); // 내가 선
  game = play(game, 0, 1);
  game = play(game, 1, 6); // 상대 흑, 상대가 이김 → 상대는 2,4,6,8 중 (첫 라운드와 다른 값)
  game = transition(game, { type: "next" });
  game = play(game, 1, 7); // 상대가 선으로 백 타일
  info = inferOpponent(game, 0);
  // 첫 라운드 {0,2} × 둘째 라운드 {2,4,6,8}에서 겹치는 (2,2) 제외 = 7, 남은 백 4장 → 28가지
  assert.equal(info.cases, 28);
  assert.equal(info.pending.color, "white");
  assert.deepEqual(Object.keys(info.pending.dist).map(Number), [1, 3, 5, 7]);
  const total = Object.values(info.pending.dist).reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(total - 1) < 1e-9);
});

test("AI always returns a tile from its own hand", () => {
  let game = createGame({ firstLeader: 1 });
  let seed = 1;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  while (game.phase !== "finished") {
    if (game.phase === "result") {
      game = transition(game, { type: "next" });
      continue;
    }
    const p = activePlayer(game);
    const tile = chooseTile(game, p, p === 1 ? "normal" : "easy", random);
    assert.ok(game.hands[p].includes(tile));
    game = play(game, p, tile);
  }
  assert.ok([0, 1, "draw"].includes(game.winner));
});
