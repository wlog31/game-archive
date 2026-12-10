import test from "node:test";
import assert from "node:assert/strict";
import {
  allCodes, bestGuess, feedbackOutcomes, filterCandidates, infoLowerBound, isConsistent, partition, randomCode, score, totalCodes
} from "./engine.js";

test("scoring counts exact hits and colour-only hits", () => {
  assert.deepEqual(score([0, 1, 2, 3], [0, 1, 2, 3]), { black: 4, white: 0 });
  assert.deepEqual(score([0, 1, 2, 3], [3, 2, 1, 0]), { black: 0, white: 4 });
  assert.deepEqual(score([0, 0, 1, 1], [0, 1, 0, 2]), { black: 1, white: 2 });
  // 중복 색: 비밀 코드에 빨강이 하나뿐이면 흰 핀도 하나뿐
  assert.deepEqual(score([0, 1, 2, 3], [0, 0, 0, 0]), { black: 1, white: 0 });
  assert.deepEqual(score([1, 2, 0, 3], [0, 0, 4, 4]), { black: 0, white: 1 });
});

test("code space sizes", () => {
  assert.equal(allCodes(6, 4, true).length, 1296);
  assert.equal(totalCodes(6, 4, true), 1296);
  assert.equal(allCodes(6, 4, false).length, 360);
  assert.equal(totalCodes(6, 4, false), 360);
  assert.equal(feedbackOutcomes(4), 14);
  assert.equal(infoLowerBound(6, 4, true), 3);
  const code = randomCode(6, 4, false);
  assert.equal(new Set(code).size, 4);
});

test("filtering keeps the secret and consistency agrees", () => {
  const all = allCodes(6, 4, true);
  const secret = [2, 2, 5, 1];
  let cands = all;
  const history = [];
  for (const g of [[0, 0, 1, 1], [2, 3, 4, 5]]) {
    const fb = score(secret, g);
    history.push({ code: g, fb });
    cands = filterCandidates(cands, g, fb);
  }
  assert.ok(cands.some((c) => c.join() === secret.join()));
  assert.ok(cands.every((c) => isConsistent(c, history)));
  assert.equal(partition(all, [0, 0, 1, 1]).reduce((s, p) => s + p.count, 0), 1296);
});

test("minimax opener is the classic 1122 type with worst case 256", () => {
  const all = allCodes(6, 4, true);
  const { code, worst } = bestGuess(all, all);
  assert.equal(worst, 256);
  const counts = Object.values(code.reduce((m, c) => ({ ...m, [c]: (m[c] ?? 0) + 1 }), {})).sort();
  assert.deepEqual(counts, [2, 2]);
});

test("minimax solver always cracks 6-colour 4-peg codes within 5 guesses (Knuth)", () => {
  const all = allCodes(6, 4, true);
  let worstTurns = 0;
  for (let i = 0; i < 25; i += 1) {
    const secret = randomCode(6, 4, true);
    let cands = all;
    let turns = 0;
    for (;;) {
      turns += 1;
      const g = turns === 1 ? [0, 0, 1, 1] : bestGuess(cands, all).code;
      const fb = score(secret, g);
      if (fb.black === 4) break;
      cands = filterCandidates(cands, g, fb);
    }
    worstTurns = Math.max(worstTurns, turns);
  }
  assert.ok(worstTurns <= 5, `took ${worstTurns}`);
});
