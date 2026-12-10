import test from "node:test";
import assert from "node:assert/strict";
import { FAMILIES, UNITS, createGame, evaluateMove, formatMove, intersections, latticePointsOn, parseRational, playMove, rat, validateMove } from "./engine.js";
import { candidates, chooseMove } from "./ai.js";

function seeded(seed = 7) {
  let s = seed;
  return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
}
const R = rat;
const strip = (html) => html.replace(/<[^>]+>/g, "");
const human = [{ name: "A", type: "human" }, { name: "B", type: "human" }];

test("parse rationals", () => {
  assert.deepEqual(parseRational("3"), R(3));
  assert.deepEqual(parseRational(" -1/2 "), R(-1, 2));
  assert.deepEqual(parseRational("−4/6"), R(-2, 3));
  assert.deepEqual(parseRational("0.25"), R(1, 4));
  assert.deepEqual(parseRational("π/2", { pi: true }), R(1, 2));
  assert.deepEqual(parseRational("-π", { pi: true }), R(-1));
  assert.deepEqual(parseRational("3π/4", { pi: true }), R(3, 4));
  assert.equal(parseRational("1/0"), null);
  assert.equal(parseRational("abc"), null);
  assert.equal(parseRational("π"), null);
});

test("formulas read like the textbook", () => {
  assert.equal(formatMove({ family: "linear", params: { a: R(-1, 2), b: R(3) } }), "y = −(1/2)x + 3");
  assert.equal(formatMove({ family: "linear", params: { a: R(0), b: R(-2) } }), "y = −2");
  assert.equal(formatMove({ family: "quadratic", params: { a: R(2), p: R(-1), q: R(-3) } }), "y = 2(x + 1)² − 3");
  assert.equal(formatMove({ family: "quadratic", params: { a: R(-1), p: R(0), q: R(0) } }), "y = −x²");
  assert.equal(formatMove({ family: "sin", params: { a: R(2), b: R(2), c: R(1, 2), d: R(1) } }), "y = 2 sin 2(x − π/2) + 1");
  assert.equal(formatMove({ family: "cos", params: { a: R(1), b: R(1), c: R(-1), d: R(0) } }), "y = cos(x + π)");
  assert.equal(strip(formatMove({ family: "exp", params: { k: R(1), a: R(1, 2), p: R(1), q: R(-2) } })), "y = (1/2)x − 1 − 2");
  assert.equal(strip(formatMove({ family: "log", params: { k: R(-1), a: R(3), p: R(-2), q: R(0) } })), "y = −log3(x + 2)");
});

test("validation of bases and coefficients", () => {
  assert.match(validateMove({ family: "quadratic", params: { a: R(0), p: R(0), q: R(0) } }), /0이 될 수 없/);
  assert.match(validateMove({ family: "exp", params: { k: R(1), a: R(1), p: R(0), q: R(0) } }), /밑/);
  assert.match(validateMove({ family: "log", params: { k: R(1), a: R(-2), p: R(0), q: R(0) } }), /밑/);
  assert.equal(validateMove({ family: "linear", params: { a: R(1), b: R(25) } }) !== null, true);
  assert.equal(validateMove({ family: "linear", params: { a: R(1), b: R(2) } }), null);
});

test("lattice points of trig curves use π/4 columns", () => {
  const pts = latticePointsOn({ family: "sin", params: { a: R(2), b: R(1), c: R(0), d: R(0) } }, UNITS.trig.board);
  // x = 0, ±π/2(gx ±2), ±π(gx ±4), ±3π/2(gx ±6)
  assert.deepEqual(pts.map((p) => p.gx), [-6, -4, -2, 0, 2, 4, 6]);
  assert.deepEqual(pts.map((p) => p.gy), [2, 0, -2, 0, 2, 0, -2]);
});

test("targets, obstacles and scoring", () => {
  const game = createGame({ players: human, unit: "linear", rng: seeded(3) });
  game.targets = [{ gx: 1, gy: 1, value: 1, owner: null }, { gx: 2, gy: 2, value: 2, owner: null }, { gx: 3, gy: 0, value: 1, owner: null }];
  game.obstacles = [{ gx: -3, gy: 3 }];
  const res = evaluateMove(game, { family: "linear", params: { a: R(1), b: R(0) } });
  assert.deepEqual(res.hits, [0, 1]);
  assert.equal(res.points, 3);
  const next = playMove(game, { family: "linear", params: { a: R(1), b: R(0) } });
  assert.equal(next.players[0].score, 3);
  assert.equal(next.targets[1].owner, 0);
  assert.equal(next.turn, 1);
  // y = −x passes (−3, 3) → blocked, no points even though it passes (3,−3)? (not a target)
  const blocked = evaluateMove(next, { family: "linear", params: { a: R(-1), b: R(0) } });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.points, 0);
  // passing near but not through: y = x + 0.3 misses (1,1)
  assert.deepEqual(evaluateMove(game, { family: "linear", params: { a: R(1), b: R(3, 10) } }).hits, []);
});

test("crossing bonus counts other players' graphs, capped", () => {
  let game = createGame({ players: human, unit: "trig", rng: seeded(5) });
  game.targets = [{ gx: 7, gy: 4, value: 1, owner: null }];
  game.obstacles = [];
  game = playMove(game, { family: "sin", params: { a: R(1), b: R(1), c: R(0), d: R(0) } });
  const res = evaluateMove(game, { family: "cos", params: { a: R(1), b: R(1), c: R(0), d: R(0) } });
  assert.equal(res.crossings.length, 4); // x = −7π/4, −3π/4, π/4, 5π/4
  assert.equal(res.bonus, 3);
  // 자기 그래프와의 교점은 세지 않는다
  game = playMove(game, { family: "cos", params: { a: R(1), b: R(1), c: R(0), d: R(0) } });
  game = playMove(game, { family: "sin", params: { a: R(1), b: R(1), c: R(0), d: R(1, 2) } });
  assert.equal(game.last.crossings.length > 0, true);
});

test("identical curves are not counted as crossings; tangency is", () => {
  const board = UNITS.quadratic.board;
  const f = (x) => x * x;
  assert.deepEqual(intersections(f, (x) => x * x, board), []);
  assert.equal(intersections(f, () => 0, board).length, 1);
  assert.equal(intersections(f, () => 4, board).length, 2);
  // log asymptote is not a crossing
  const log = FAMILIES.log.make({ k: R(1), a: R(2), p: R(0), q: R(0) });
  assert.equal(intersections(log, () => 0, board).length, 1);
});

test("boards place solvable targets for every unit", () => {
  for (const unit of Object.keys(UNITS)) {
    const game = createGame({ players: human, unit, rng: seeded(11) });
    assert.equal(game.targets.length, 14, unit);
    assert.ok(game.obstacles.length >= 6, unit);
    assert.ok(candidates(game).length > 100, unit);
    const move = chooseMove(game, "hard", seeded(1));
    assert.ok(move, unit);
    assert.ok(evaluateMove(game, move).points >= 2, `${unit} hard AI finds at least 2 points`);
  }
});

test("game ends after the set rounds", () => {
  let game = createGame({ players: human, unit: "poly", rounds: 2, rng: seeded(9) });
  for (let i = 0; i < 4; i += 1) {
    assert.equal(game.finished, false);
    game = playMove(game, chooseMove(game, "easy", seeded(i + 2)));
  }
  assert.equal(game.finished, true);
});
