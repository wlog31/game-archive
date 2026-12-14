import test from "node:test";
import assert from "node:assert/strict";
import {
  RECOMMENDED_ROWS, allPoints, bestGuess, fbLabel, filterCandidates, infoLowerBound, isConsistent, meaning, outcomes, partition,
  randomPoint, score, totalPoints
} from "./engine.js";

test("strikes and balls follow number-baseball rules by axis", () => {
  assert.deepEqual(score([3, 7], [3, 7]), { s: 2, b: 0 });
  assert.deepEqual(score([3, 7], [7, 3]), { s: 0, b: 2 });
  assert.deepEqual(score([3, 7], [3, 1]), { s: 1, b: 0 });
  assert.deepEqual(score([3, 7], [7, 1]), { s: 0, b: 1 });
  assert.deepEqual(score([3, 7], [1, 2]), { s: 0, b: 0 });
  assert.deepEqual(score([1, 2, 3], [2, 3, 1]), { s: 0, b: 3 });
  assert.deepEqual(score([1, 2, 3], [1, 3, 2]), { s: 1, b: 2 });
  assert.deepEqual(score([-3, 2, 5], [3, -2, 5]), { s: 1, b: 0 });
});

test("point spaces have nPr points with distinct components", () => {
  assert.equal(allPoints(2, 0, 9).length, 90);
  assert.equal(totalPoints(2, 0, 9), 90);
  assert.equal(allPoints(3, 0, 9).length, 720);
  assert.equal(totalPoints(3, -9, 9), 19 * 18 * 17);
  assert.ok(allPoints(3, 1, 9).every((p) => new Set(p).size === 3));
  for (let i = 0; i < 50; i += 1) {
    const p = randomPoint(3, -5, 5);
    assert.equal(new Set(p).size, 3);
    assert.ok(p.every((v) => v >= -5 && v <= 5));
  }
});

test("outcome lists match every feedback that can actually occur", () => {
  for (const dim of [2, 3]) {
    const all = allPoints(dim, 0, 5);
    const seen = new Set();
    for (const a of all) for (const b of all) { const f = score(a, b); seen.add(`${f.s}${f.b}`); }
    assert.deepEqual([...seen].sort(), outcomes(dim).map((f) => `${f.s}${f.b}`).sort());
  }
  assert.equal(outcomes(2).length, 5);
  assert.equal(outcomes(3).length, 9);
  assert.equal(infoLowerBound(2, 0, 9), 3);
  assert.equal(infoLowerBound(3, 0, 9), 3);
});

test("filtering keeps the secret and consistency agrees", () => {
  const all = allPoints(3, 0, 9);
  const secret = [4, 0, 7];
  let cands = all;
  const history = [];
  for (const guess of [[1, 2, 3], [4, 5, 6], [7, 0, 4]]) {
    const fb = score(secret, guess);
    cands = filterCandidates(cands, guess, fb);
    history.push({ guess, fb });
    assert.ok(cands.some((c) => c.join() === secret.join()));
  }
  assert.ok(cands.every((c) => isConsistent(c, history)));
  assert.equal(partition(cands, cands[0]).reduce((t, p) => t + p.count, 0), cands.length);
});

test("2B in the plane means reflection over y = x", () => {
  const cands = filterCandidates(allPoints(2, 0, 9), [2, 6], { s: 0, b: 2 });
  assert.deepEqual(cands, [[6, 2]]);
  const rot = filterCandidates(allPoints(3, 0, 9), [1, 2, 3], { s: 0, b: 3 });
  assert.deepEqual(rot.map((p) => p.join()).sort(), ["2,3,1", "3,1,2"]);
});

test("minimax solver always finds the point within a few guesses", () => {
  for (const [dim, range, lo, hi] of [[2, "0-9", 0, 9], [3, "0-9", 0, 9], [2, "-5-5", -5, 5]]) {
    const limit = RECOMMENDED_ROWS[dim][range];
    const all = allPoints(dim, lo, hi);
    for (let t = 0; t < 8; t += 1) {
      const secret = randomPoint(dim, lo, hi);
      let cands = all;
      let turns = 0;
      while (true) {
        turns += 1;
        const { guess } = bestGuess(cands, all);
        const fb = score(secret, guess);
        if (fb.s === dim) break;
        cands = filterCandidates(cands, guess, fb);
        assert.ok(turns < limit, `${dim}D ${range} took too long`);
      }
    }
  }
});

test("labels and geometric meanings", () => {
  assert.equal(fbLabel({ s: 0, b: 0 }, 2), "아웃");
  assert.equal(fbLabel({ s: 3, b: 0 }, 3), "홈런");
  assert.equal(fbLabel({ s: 1, b: 2 }, 3), "1S 2B");
  assert.match(meaning({ s: 0, b: 2 }, 2), /y = x/);
  assert.match(meaning({ s: 0, b: 3 }, 3), /120°/);
});
