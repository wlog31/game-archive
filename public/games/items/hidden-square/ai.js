import { geoOf, legalMoves, other, play, threats } from "./engine.js";

// 컴퓨터 수준
// - easy: 완성할 수 있으면 대체로 완성하고, 가끔 막으며, 나머지는 가능성이 높은 점 중 무작위
// - normal: 완성 → 막기 → 동시에 두 곳을 노리는 '양수' 만들기 → 점수표
// - hard: 연속으로 위협을 걸어 이기는 수순을 찾고, 그 밖에는 유망한 점만 골라 몇 수 앞까지 읽는다(알파-베타)

const pick = (list) => list[Math.floor(Math.random() * list.length)];

// 이 점에 놓았을 때 생기는 '다음 수로 완성되는 자리'의 개수
function threatSpotsAfter(game, p, player) {
  const g = play({ ...game, turn: player }, p);
  if (g.winner) return { game: g, spots: [] };
  return { game: g, spots: [...threats(g, player).keys()] };
}

function forkMoves(game, player) {
  return legalMoves(game).filter((p) => threatSpotsAfter(game, p, player).spots.length >= 2);
}

// 정사각형마다 내 돌/상대 돌 수를 보고 점의 가치를 매긴다.
function scorePoint(game, p, me) {
  const geo = geoOf(game);
  const foe = other(me);
  let score = 0;
  for (const s of geo.pointSquares[p]) {
    let mine = 0;
    let theirs = 0;
    for (const q of geo.squares[s].pts) {
      if (game.stones[q] === me) mine += 1;
      else if (game.stones[q] === foe) theirs += 1;
    }
    if (theirs === 0) score += [1, 4, 14, 100][mine];
    if (mine === 0) score += [0.6, 3, 11, 90][theirs];
  }
  return score;
}

function bestByScore(game, moves, me, noise = 0.5) {
  let best = [];
  let top = -Infinity;
  for (const p of moves) {
    const s = scorePoint(game, p, me) + Math.random() * noise;
    if (s > top + 1e-9) {
      top = s;
      best = [p];
    } else if (Math.abs(s - top) <= 1e-9) best.push(p);
  }
  return pick(best);
}

// 위협을 연달아 걸어 이기는 수순: 내가 한 자리 위협 → 상대는 그 자리를 막아야 함 → … → 양수
function forcingWin(game, me, depth) {
  if (depth <= 0) return null;
  const foe = other(me);
  for (const p of legalMoves(game)) {
    const { game: g, spots } = threatSpotsAfter(game, p, me);
    if (g.winner === me) return p;
    if (spots.length >= 2) return p;
    if (spots.length !== 1) continue;
    const reply = play({ ...g, turn: foe }, spots[0]);
    if (reply.winner) continue;
    // 상대의 막는 수가 새 위협을 만들면 수순이 끊긴다고 본다.
    if (threats(reply, foe).size) continue;
    if (forcingWin({ ...reply, turn: me }, me, depth - 1) !== null) return p;
  }
  return null;
}

// ── 어려움: 돌 배열을 직접 바꾸며 몇 수 앞까지 읽는 알파-베타 탐색 ──
const WIN = 100000;

function searchCtx(game) {
  const geo = geoOf(game);
  const stones = game.stones.slice();
  // 정사각형마다 [A 돌 수, B 돌 수]
  const cnt = geo.squares.map((sq) => {
    const c = { A: 0, B: 0 };
    for (const q of sq.pts) if (stones[q]) c[stones[q]] += 1;
    return c;
  });
  return { geo, stones, cnt };
}

function put(ctx, p, who) {
  ctx.stones[p] = who;
  for (const s of ctx.geo.pointSquares[p]) ctx.cnt[s][who] += 1;
}
function take(ctx, p, who) {
  ctx.stones[p] = null;
  for (const s of ctx.geo.pointSquares[p]) ctx.cnt[s][who] -= 1;
}

function spots(ctx, who) {
  const foe = other(who);
  const out = new Set();
  ctx.geo.squares.forEach((sq, s) => {
    if (ctx.cnt[s][who] === 3 && ctx.cnt[s][foe] === 0) for (const q of sq.pts) if (!ctx.stones[q]) out.add(q);
  });
  return out;
}

const W = [0, 1, 5, 30];
function evaluate(ctx, who) {
  const foe = other(who);
  let v = 0;
  for (const c of ctx.cnt) {
    if (c[foe] === 0) v += W[c[who]];
    if (c[who] === 0) v -= W[c[foe]] * 1.1;
  }
  return v;
}

function pointValue(ctx, p, who) {
  const foe = other(who);
  let v = 0;
  for (const s of ctx.geo.pointSquares[p]) {
    const c = ctx.cnt[s];
    if (c[foe] === 0) v += [1, 4, 14, 100][c[who]];
    if (c[who] === 0) v += [0.6, 3, 11, 90][c[foe]];
  }
  return v;
}

function negamax(ctx, who, depth, alpha, beta, width) {
  const foe = other(who);
  if (spots(ctx, who).size) return WIN + depth;
  const danger = spots(ctx, foe);
  if (danger.size >= 2) return -(WIN + depth - 1);
  let moves;
  if (danger.size === 1) moves = [...danger];
  else {
    if (depth === 0) return evaluate(ctx, who);
    moves = [];
    for (let p = 0; p < ctx.stones.length; p += 1) if (!ctx.stones[p]) moves.push([p, pointValue(ctx, p, who)]);
    if (!moves.length) return 0;
    moves = moves.sort((x, y) => y[1] - x[1]).slice(0, width).map((m) => m[0]);
  }
  let best = -Infinity;
  for (const p of moves) {
    put(ctx, p, who);
    // 막는 수(강제 수)는 깊이를 줄이지 않아 위협 수순을 끝까지 따라간다.
    const v = -negamax(ctx, foe, danger.size === 1 ? Math.max(depth - 1, 0) : depth - 1, -beta, -alpha, width);
    take(ctx, p, who);
    if (v > best) best = v;
    if (best > alpha) alpha = best;
    if (alpha >= beta) break;
  }
  return best;
}

function searchMove(game, depth = 4, width = 10) {
  const ctx = searchCtx(game);
  const me = game.turn;
  const foe = other(me);
  const moves = [];
  for (let p = 0; p < ctx.stones.length; p += 1) if (!ctx.stones[p]) moves.push([p, pointValue(ctx, p, me)]);
  moves.sort((x, y) => y[1] - x[1]);
  let best = [];
  let top = -Infinity;
  for (const [p] of moves.slice(0, width + 4)) {
    put(ctx, p, me);
    const v = -negamax(ctx, foe, depth - 1, -Infinity, -top + 1e-9, width);
    take(ctx, p, me);
    if (v > top + 1e-9) {
      top = v;
      best = [p];
    } else if (Math.abs(v - top) <= 1e-9) best.push(p);
  }
  return pick(best);
}

export function chooseMove(game, level = "normal") {
  const moves = legalMoves(game);
  if (!moves.length) return null;
  const me = game.turn;
  const foe = other(me);
  const myWins = [...threats(game, me).keys()];
  const foeWins = [...threats(game, foe).keys()];

  if (level === "easy") {
    if (myWins.length && Math.random() < 0.85) return pick(myWins);
    if (foeWins.length && Math.random() < 0.5) return pick(foeWins);
    const ranked = moves.map((p) => [p, scorePoint(game, p, me)]).sort((x, y) => y[1] - x[1]);
    return pick(ranked.slice(0, Math.max(3, Math.ceil(ranked.length / 3)))).at(0);
  }

  if (myWins.length) return pick(myWins);
  if (foeWins.length) {
    // 막아야 할 자리가 여러 곳이면 그중 내게도 좋은 자리
    return bestByScore(game, foeWins, me, 0.01);
  }

  const forks = forkMoves(game, me);
  if (forks.length) return bestByScore(game, forks, me, 0.01);

  if (level === "hard") {
    const vcf = forcingWin(game, me, 3);
    if (vcf !== null) return vcf;
    if (game.moves.length >= 2) return searchMove(game);
    const foeForks = forkMoves(game, foe);
    if (foeForks.length) {
      // 상대의 양수 자리에 먼저 두되, 위협을 걸면서 막을 수 있으면 그 수를 고른다.
      const safe = moves.filter((p) => {
        const g = play({ ...game, turn: me }, p);
        return forkMoves({ ...g, turn: foe }, foe).length === 0 || threats(g, me).size > 0;
      });
      if (safe.length) return bestByScore(game, safe, me, 0.01);
      return bestByScore(game, foeForks, me, 0.01);
    }
  }

  return bestByScore(game, moves, me, level === "hard" ? 0.2 : 1.5);
}
