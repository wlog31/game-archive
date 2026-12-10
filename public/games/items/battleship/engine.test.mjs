import test from "node:test";
import assert from "node:assert/strict";
import {
  BOARDS, FLEET, aiShot, allSunk, canPlace, createSide, curveSegments, fireAt, key, laserPoints, parseExpression,
  parseRelation, polarToPoint, randomFleet, regionPoints, shipCells, sonarCount
} from "./engine.js";

const q1 = BOARDS.q1;
const center = BOARDS.center;

function seeded(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

test("expression parser handles implicit products, powers, roots and abs", () => {
  const ev = (src, x = 0, y = 0) => parseExpression(src).fn({ x, y });
  assert.equal(ev("2x+1", 3), 7);
  assert.equal(ev("-x^2", 3), -9);
  assert.equal(ev("x²", 4), 16);
  assert.equal(ev("3(x-1)", 2), 3);
  assert.equal(ev("(x-1)(x+1)", 3), 8);
  assert.equal(ev("2^-1"), 0.5);
  assert.equal(ev("|x-2|+|y|", -1, -4), 7);
  assert.equal(ev("2|x|", -3), 6);
  assert.ok(Math.abs(ev("2√2") - 2 * Math.SQRT2) < 1e-12);
  assert.equal(ev("sqrt(16)"), 4);
  assert.equal(ev("1/2x", 4), 2);
  assert.equal(ev("xy", 3, 5), 15);
  assert.throws(() => parseExpression("2x+"), /덜/);
  assert.throws(() => parseExpression("(x+1"), /괄호/);
  assert.throws(() => parseExpression("z+1"), /알 수 없는/);
});

test("laser finds lattice points on lines, parabolas, circles and vertical lines", () => {
  const pts = (src, board = q1) => laserPoints(parseRelation(src, ["="]), board).map(([x, y]) => key(x, y));
  assert.deepEqual(pts("y = x"), ["0,0", "1,1", "2,2", "3,3", "4,4", "5,5", "6,6", "7,7", "8,8", "9,9"]);
  assert.deepEqual(pts("y = 2x + 1"), ["0,1", "1,3", "2,5", "3,7", "4,9"]);
  assert.deepEqual(pts("y = x^2"), ["0,0", "1,1", "2,4", "3,9"]);
  assert.deepEqual(pts("y = 1/3 x + 2"), ["0,2", "3,3", "6,4", "9,5"]);
  assert.equal(pts("x = 4").length, 10);
  assert.deepEqual(pts("x^2 + y^2 = 25", center).sort(), ["-3,-4", "-3,4", "-4,-3", "-4,3", "-5,0", "0,-5", "0,5", "3,-4", "3,4", "4,-3", "4,3", "5,0"].sort());
  assert.deepEqual(pts("y = -(x-2)^2 + 4", center).sort(), ["-1,-5", "5,-5", "0,0", "4,0", "1,3", "3,3", "2,4"].sort());
  assert.throws(() => parseRelation("y > x", ["="]), /방정식/);
});

test("explicit forms are detected for plotting", () => {
  assert.equal(parseRelation("y = 2x+1", ["="]).explicit.dep, "y");
  assert.equal(parseRelation("2x+1 = y", ["="]).explicit.dep, "y");
  assert.equal(parseRelation("x = 3", ["="]).explicit.dep, "x");
  assert.equal(parseRelation("x^2+y^2=9", ["="]).explicit, null);
  assert.ok(curveSegments(parseRelation("x^2+y^2=9", ["="]), center).length > 20);
  assert.ok(curveSegments(parseRelation("y = x^2", ["="]), q1).length >= 1);
});

test("inequality regions combine as a system", () => {
  const rels = ["y > x + 5", "x >= 2"].map((s) => parseRelation(s, ["<", ">", "<=", ">="]));
  const region = regionPoints(rels, q1).map(([x, y]) => key(x, y));
  assert.deepEqual(region.sort(), ["2,8", "2,9", "3,9"].sort());
  const strict = regionPoints([parseRelation("y < 1", ["<"])], q1);
  assert.equal(strict.length, 10);
  const le = regionPoints([parseRelation("y ≤ 1", ["<="])], q1);
  assert.equal(le.length, 20);
});

test("polar coordinates snap to lattice points", () => {
  assert.deepEqual(polarToPoint(5, 0), { x: 5, y: 0, gx: 5, gy: 0, exact: true });
  const p = polarToPoint(2 * Math.SQRT2, 45);
  assert.equal(p.gx, 2);
  assert.equal(p.gy, 2);
  assert.ok(p.exact);
  const q = polarToPoint(5, 53.13);
  assert.equal(q.gx, 3);
  assert.equal(q.gy, 4);
  assert.equal(polarToPoint(3, 30).exact, false);
  assert.equal(polarToPoint(4, 180).gx, -4);
});

test("random fleets are legal", () => {
  const rng = seeded(7);
  for (let i = 0; i < 50; i += 1) {
    for (const board of [q1, center]) {
      const ships = randomFleet(board, rng);
      assert.equal(ships.length, FLEET.length);
      const cells = ships.flatMap((s) => s.cells.map(([x, y]) => key(x, y)));
      assert.equal(new Set(cells).size, 17);
      ships.forEach((s) => assert.ok(canPlace(board, ships, s.cells, s.id)));
    }
  }
  assert.equal(canPlace(q1, [], shipCells(7, 0, 4, "h")), false);
  assert.equal(canPlace(q1, [], shipCells(6, 0, 4, "h")), true);
});

test("firing, sinking and sonar counts", () => {
  const ships = [{ id: "d", name: "구축함", len: 2, cells: [[1, 1], [2, 1]] }, { id: "c", name: "순양함", len: 3, cells: [[5, 5], [5, 6], [5, 7]] }];
  const side = createSide(q1, ships);
  const r1 = fireAt(side, laserPoints(parseRelation("y = 1", ["="]), q1));
  assert.equal(r1.hits, 2);
  assert.equal(r1.fresh, 10);
  assert.equal(r1.sunk.length, 1);
  const r2 = fireAt(side, [[1, 1]]);
  assert.equal(r2.results[0].result, "repeat");
  assert.equal(sonarCount(side, regionPoints([parseRelation("x >= 4", [">="])], q1)), 3);
  fireAt(side, [[5, 5], [5, 6], [5, 7]]);
  assert.ok(allSunk(side));
});

test("computer finishes a game without repeating shots", () => {
  for (const level of ["easy", "normal", "hard"]) {
    const rng = seeded(level.length * 31);
    let total = 0;
    const games = 12;
    for (let g = 0; g < games; g += 1) {
      const side = createSide(q1, randomFleet(q1, rng));
      let shots = 0;
      while (!allSunk(side)) {
        const p = aiShot(side, level, rng);
        assert.ok(p, "AI must return a point");
        assert.ok(!side.shots.has(key(p[0], p[1])), "AI must not repeat");
        fireAt(side, [p]);
        shots += 1;
        assert.ok(shots <= 100);
      }
      total += shots;
    }
    const avg = total / games;
    if (level === "hard") assert.ok(avg < 62, `hard avg ${avg}`);
  }
});
