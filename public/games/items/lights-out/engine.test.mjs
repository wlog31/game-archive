import test from "node:test";
import assert from "node:assert/strict";
import {
  allSolutions, applyPresses, createPuzzle, emptyBoard, isSolved, litCount, minPresses, pressCell, pressList, solve, toBinary, toggleCell
} from "./engine.js";

test("pressing toggles the cell and its orthogonal neighbours", () => {
  const center = pressCell(emptyBoard(5), 2, 2);
  assert.deepEqual(center.map((r) => toBinary(5, r)), ["00000", "00100", "01110", "00100", "00000"]);
  const corner = pressCell(emptyBoard(5), 0, 0);
  assert.deepEqual(corner.map((r) => toBinary(5, r)), ["11000", "10000", "00000", "00000", "00000"]);
  assert.equal(litCount(pressCell(emptyBoard(5), 4, 2)), 4);
});

test("pressing twice cancels and order does not matter", () => {
  const a = pressCell(pressCell(emptyBoard(5), 1, 1), 2, 3);
  const b = pressCell(pressCell(emptyBoard(5), 2, 3), 1, 1);
  assert.deepEqual(a, b);
  assert.ok(isSolved(pressCell(pressCell(a, 1, 1), 2, 3)));
});

test("solver finds a shortest solution that clears the board", () => {
  let board = emptyBoard(5);
  for (const [r, c] of [[0, 0], [1, 3], [4, 4]]) board = pressCell(board, r, c);
  const s = solve(board);
  assert.ok(isSolved(applyPresses(board, s)));
  assert.equal(minPresses(board), 3);
  assert.equal(pressList(s).length, 3);
});

test("solvable counts match the kernel dimension of each size", () => {
  // n: 해답이 있는 판에서의 해답 개수 = 2^(퇴화 차수)
  const nullity = { 3: 0, 4: 4, 5: 2, 6: 0, 7: 0 };
  for (const [n, k] of Object.entries(nullity)) {
    assert.equal(allSolutions(emptyBoard(Number(n))).length, 2 ** k, `size ${n}`);
  }
  // 5×5에서 한 칸만 켜진 판은 풀 수 없다.
  assert.equal(solve(toggleCell(emptyBoard(5), 0, 0)), null);
  assert.ok(solve(toggleCell(emptyBoard(3), 0, 0)));
});

test("random puzzles are never empty and always solvable", () => {
  for (const n of [3, 4, 5, 6, 7]) {
    for (const d of ["easy", "normal", "hard"]) {
      const board = createPuzzle(n, d);
      assert.equal(board.length, n);
      assert.ok(!isSolved(board));
      assert.ok(minPresses(board) > 0);
    }
  }
});
