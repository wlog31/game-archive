import test from "node:test";
import assert from "node:assert/strict";
import {
  LEVELS, constantLevel, degreeOf, differenceTable, evalPoly, formatPoly, formatRatio, interpolate,
  longestConsecutiveRun, parFor, randomPoly, samePoly, toNumbers
} from "./engine.js";

test("evaluates and formats polynomials", () => {
  const f = [5, -1, 0, 2]; // 2x³ − x + 5
  assert.equal(evalPoly(f, 0), 5);
  assert.equal(evalPoly(f, 2), 19);
  assert.equal(evalPoly(f, -1), 4);
  assert.equal(formatPoly(f), "2x³ − x + 5");
  assert.equal(formatPoly([0, 0, -1]), "−x²");
  assert.equal(formatPoly([0]), "0");
  assert.equal(formatRatio(6, 4), "3/2");
  assert.equal(formatRatio(-4, 2), "−2");
});

test("difference table finds the degree and leading coefficient", () => {
  const f = [1, 0, 3]; // 3x² + 1
  const table = differenceTable([0, 1, 2, 3].map((x) => evalPoly(f, x)));
  const c = constantLevel(table);
  assert.equal(c.k, 2);
  assert.equal(c.value, 6); // 3 · 2!
});

test("interpolation recovers the hidden polynomial from d+1 points", () => {
  const f = [-2, 4, 0, -1, 1];
  const pts = [-2, -1, 0, 1, 3].map((x) => ({ x, y: evalPoly(f, x) }));
  assert.ok(samePoly(toNumbers(interpolate(pts)), f));
  const two = interpolate([{ x: 0, y: 1 }, { x: 2, y: 2 }]);
  assert.equal(formatPoly(two), "(1/2)x + 1");
});

test("longest consecutive run picks consecutive integers", () => {
  const run = longestConsecutiveRun([5, -1, 0, 1, 3, 4].map((x) => ({ x, y: 0 })));
  assert.deepEqual(run.map((p) => p.x), [-1, 0, 1]);
});

test("random polynomials respect the level", () => {
  for (const level of Object.keys(LEVELS)) {
    for (let i = 0; i < 200; i += 1) {
      const f = randomPoly(level, 5);
      const d = degreeOf(f);
      if (LEVELS[level].exact) assert.equal(d, LEVELS[level].degree);
      else assert.ok(d >= 0 && d <= 4);
      assert.ok(f.every((c) => Math.abs(c) <= 5));
      assert.ok(parFor(level, f) >= 1 && parFor(level, f) <= 5);
    }
  }
});
