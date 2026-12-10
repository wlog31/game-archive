// 함수 그래프 땅따먹기 컴퓨터: 단원에 맞는 '깔끔한' 계수 후보를 모두 시험해 점수를 매긴 뒤 수준별로 고른다.
import { FAMILIES, LIMIT, UNITS, evaluateMove, rat, val } from "./engine.js";

const R = (n, d = 1) => rat(n, d);
const range = (lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
const ok = (r) => r && r.d <= LIMIT && Math.abs(val(r)) <= LIMIT;

function* product(lists) {
  if (!lists.length) { yield []; return; }
  const [head, ...rest] = lists;
  for (const h of head) for (const t of product(rest)) yield [h, ...t];
}

function gridMoves(family, lists) {
  const keys = FAMILIES[family].params.map((p) => p.key);
  const out = [];
  for (const combo of product(keys.map((k) => lists[k]))) out.push({ family, params: Object.fromEntries(keys.map((k, i) => [k, combo[i]])) });
  return out;
}

const free = (game) => game.targets.filter((t) => t.owner === null);

export function candidates(game) {
  const fams = UNITS[game.unit].families;
  const out = [];
  const targets = free(game);
  for (const family of fams) {
    if (family === "linear") {
      // 남은 목표 점 두 개를 지나는 직선
      targets.forEach((s, i) => targets.forEach((t, j) => {
        if (j <= i || s.gx === t.gx) return;
        const a = R(t.gy - s.gy, t.gx - s.gx);
        const b = R(s.gy * a.d - a.n * s.gx, a.d);
        if (ok(a) && ok(b)) out.push({ family, params: { a, b } });
      }));
      out.push(...gridMoves(family, { a: [R(0), R(1), R(-1), R(2), R(-2), R(1, 2), R(-1, 2)], b: range(-7, 7).map((n) => R(n)) }));
    } else if (family === "quadratic") {
      // 꼭짓점을 격자점에 두고 목표 점 하나를 지나게
      for (const p of range(-7, 7)) for (const q of range(-7, 7)) for (const t of targets) {
        if (t.gx === p || t.gy === q) continue;
        const a = R(t.gy - q, (t.gx - p) ** 2);
        if (ok(a) && a.d <= 16 && Math.abs(val(a)) <= 4) out.push({ family, params: { a, p: R(p), q: R(q) } });
      }
    } else if (family === "sin" || family === "cos") {
      out.push(...gridMoves(family, {
        a: [1, -1, 2, -2, 3, -3, 4, -4].map((n) => R(n)),
        b: [R(1), R(2), R(1, 2)],
        c: [R(0), R(1, 4), R(-1, 4), R(1, 2), R(-1, 2), R(3, 4), R(-3, 4), R(1)],
        d: range(-3, 3).map((n) => R(n))
      }));
    } else {
      out.push(...gridMoves(family, {
        k: [R(1), R(-1), R(2), R(-2)],
        a: [R(2), R(3), R(1, 2), R(1, 3)],
        p: range(-7, 7).map((n) => R(n)),
        q: range(-7, 7).map((n) => R(n))
      }));
    }
  }
  // 같은 식 중복 제거
  const seen = new Set();
  return out.filter((m) => {
    const key = `${m.family}:${Object.values(m.params).map((r) => `${r.n}/${r.d}`).join(",")}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// level: easy | normal | hard
export function chooseMove(game, level = "normal", rng = Math.random) {
  const scored = [];
  for (const move of candidates(game)) {
    const res = evaluateMove(game, move, { withCrossings: false });
    if (res.ok) scored.push({ move, score: res.targetPoints });
  }
  if (!scored.length) return null;
  scored.sort((x, y) => y.score - x.score);
  // 교점 보너스는 계산이 무거우므로 목표 점 점수가 높은 후보 몇 개만 다시 센다
  if (game.bonus && level !== "easy") {
    const top = scored.slice(0, 60);
    for (const s of top) s.score = evaluateMove(game, s.move).points;
    top.sort((x, y) => y.score - x.score);
    scored.splice(0, top.length, ...top);
  }
  const best = scored[0].score;
  let pool;
  if (level === "hard") pool = scored.filter((s) => s.score === best);
  else if (level === "normal") {
    const floor = Math.max(1, best - 1);
    pool = scored.filter((s) => s.score >= floor && s.score < best);
    if (!pool.length || rng() < 0.35) pool = scored.filter((s) => s.score === best);
  } else {
    pool = scored.filter((s) => s.score >= 1 && s.score <= Math.max(1, best - 2));
    if (!pool.length) pool = scored.filter((s) => s.score >= 1);
    if (!pool.length) pool = scored;
  }
  return pool[Math.floor(rng() * pool.length)].move;
}
