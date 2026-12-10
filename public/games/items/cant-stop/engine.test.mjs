import test from "node:test";
import assert from "node:assert/strict";
import { HEIGHTS, SUM_CHANCE, bustChance, choose, createGame, optionsFor, pass, roll, stop } from "./engine.js";
import { chooseOption, shouldStop } from "./ai.js";

const sumsOf = (options) => options.map((o) => o.sums.join("+")).sort();

test("heights and sum probabilities", () => {
  assert.deepEqual(HEIGHTS.slice(2), [3, 5, 7, 9, 11, 13, 11, 9, 7, 5, 3]);
  assert.ok(Math.abs(SUM_CHANCE[7] - 0.644) < 0.001);
  assert.ok(Math.abs(SUM_CHANCE[2] - 0.132) < 0.001);
  assert.equal(SUM_CHANCE[3], SUM_CHANCE[11]);
});

test("three pairings give both sums when runners are free", () => {
  const game = createGame();
  // 1,3,4,6 → (4,10) (5,9) (7,7)
  assert.deepEqual(sumsOf(optionsFor(game, [1, 3, 4, 6])), ["4+10", "5+9", "7+7"]);
});

test("with three runners placed only those columns can advance", () => {
  let game = createGame();
  game = choose(roll(game, [1, 3, 4, 6]), 0); // 4, 10
  game = roll(game, [2, 3, 1, 1]); // (5,2) (3,4) (3,4)
  const i = game.options.findIndex((o) => o.sums.length === 1 && o.sums[0] === 5);
  assert.ok(i >= 0, "5 alone is an option when 5 and 2 cannot both be added");
  game = choose(game, i);
  assert.deepEqual(Object.keys(game.runners).map(Number).sort((a, b) => a - b), [4, 5, 10]);
  // 남은 조합 (2,12) (7,7) 등은 쓸 수 없다 → 실패
  const busted = roll(game, [1, 1, 6, 6]);
  assert.equal(busted.phase, "bust");
  const next = pass(busted);
  assert.equal(next.turn, 1);
  assert.deepEqual(next.runners, {});
  assert.equal(next.markers[0][4], 0, "busted progress is lost");
});

test("stopping saves progress and claiming a summit blocks the column", () => {
  let game = createGame();
  for (let k = 0; k < 2; k += 1) { // 1,1,1,1은 2번을 두 칸씩 올린다(정상 3칸)
    game = roll(game, [1, 1, 1, 1]);
    game = choose(game, game.options.findIndex((o) => o.sums.includes(2)));
  }
  assert.equal(game.runners[2], 3);
  game = stop(game);
  assert.equal(game.claimed[2], 0);
  assert.equal(game.turn, 1);
  assert.equal(optionsFor(game, [1, 1, 1, 1]).length, 0, "claimed column cannot be climbed");
});

test("third summit wins immediately", () => {
  let game = createGame();
  game = { ...game, claimed: game.claimed.map((v, c) => (c === 2 || c === 12 ? 0 : v)) };
  game = { ...game, markers: game.markers.map((m, p) => (p === 0 ? m.map((v, c) => (c === 3 ? 4 : v)) : m)) };
  game = roll(game, [1, 2, 1, 2]);
  game = choose(game, game.options.findIndex((o) => o.sums.includes(3)));
  assert.equal(game.winner, 0);
  assert.equal(game.phase, "over");
});

test("bust chance is zero with no runners and positive with three", () => {
  const game = createGame();
  assert.equal(bustChance(game), 0);
  const p = bustChance(game, { 2: 1, 3: 1, 12: 1 });
  assert.ok(p > 0.4 && p < 0.6, `bust chance ${p}`);
  assert.ok(bustChance(game, { 6: 1, 7: 1, 8: 1 }) < 0.1);
});

test("computer players finish a game", () => {
  for (const level of ["easy", "normal", "hard"]) {
    let seed = 7;
    const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    let game = createGame({ players: [{ name: "A", type: level }, { name: "B", type: "normal" }] });
    let steps = 0;
    while (game.winner === null && steps < 20000) {
      const type = game.players[game.turn].type;
      if (game.phase === "bust") game = pass(game);
      else if (game.phase === "choose") game = choose(game, chooseOption(game, type, rng));
      else game = shouldStop(game, type, rng) ? stop(game) : roll(game, Array.from({ length: 4 }, () => 1 + Math.floor(rng() * 6)));
      steps += 1;
    }
    assert.notEqual(game.winner, null, `${level} game finished`);
  }
});
