// 함수 그래프 땅따먹기 엔진: 유리수 계수, 함수 꼴, 판 생성, 판정(목표 점·장애물·교점), 턴 진행.
// 판의 점은 모두 격자 좌표(gx, gy)로 저장하고, 함수에 넣을 때만 x = gx × xUnit으로 바꾼다.

// ── 유리수 ──────────────────────────────────────────────
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
export function rat(n, d = 1) {
  if (d < 0) { n = -n; d = -d; }
  const g = gcd(n, d);
  return { n: n / g, d: d / g };
}
export const val = (r) => r.n / r.d;
const ratEq = (r, n, d = 1) => r.n * d === n * r.d;

// "3", "-1/2", "0.5", "−2" 같은 입력을 유리수로. pi 칸은 "π/2", "-π", "3π/4"도 받는다.
export function parseRational(text, { pi = false } = {}) {
  let s = String(text ?? "").trim().replace(/−/g, "-").replace(/\s+/g, "");
  if (pi) {
    const m = s.match(/^([+-]?)(\d*)(?:π|pi)(?:\/(\d+))?$/i);
    if (m) s = `${m[1]}${m[2] || "1"}${m[3] ? `/${m[3]}` : ""}`;
  }
  const m = s.match(/^([+-]?)(\d+)(?:\.(\d+))?(?:\/(\d+))?$/);
  if (!m || (m[3] && m[4])) return null;
  const sign = m[1] === "-" ? -1 : 1;
  if (m[3]) {
    const scale = 10 ** m[3].length;
    return rat(sign * (Number(m[2]) * scale + Number(m[3])), scale);
  }
  const d = m[4] ? Number(m[4]) : 1;
  if (d === 0) return null;
  return rat(sign * Number(m[2]), d);
}

// ── 표시용 문자열(HTML) ────────────────────────────────
const MINUS = "−";
const ratText = (r) => `${r.n < 0 ? MINUS : ""}${Math.abs(r.n)}${r.d === 1 ? "" : `/${r.d}`}`;
export const ratInput = (r) => `${r.n}${r.d === 1 ? "" : `/${r.d}`}`;
const absRat = (r) => ({ n: Math.abs(r.n), d: r.d });
// x 앞에 붙는 계수: 1 → "", −1 → "−", 분수 → "(1/2)"
function coefText(r) {
  if (ratEq(r, 1)) return "";
  if (ratEq(r, -1)) return MINUS;
  if (r.d !== 1) return `${r.n < 0 ? MINUS : ""}(${Math.abs(r.n)}/${r.d})`;
  return ratText(r);
}
// "+ 3", "− 1/2", 0이면 ""
const tail = (r) => (r.n === 0 ? "" : ` ${r.n < 0 ? MINUS : "+"} ${ratText(absRat(r))}`);
// x − p 꼴
const shift = (p, v = "x") => (p.n === 0 ? v : `${v} ${p.n > 0 ? MINUS : "+"} ${ratText(absRat(p))}`);
function piText(r) {
  const a = Math.abs(r.n);
  return `${a === 1 ? "" : a}π${r.d === 1 ? "" : `/${r.d}`}`;
}
const shiftPi = (c) => (c.n === 0 ? "x" : `x ${c.n > 0 ? MINUS : "+"} ${piText(c)}`);

// ── 함수 꼴 ─────────────────────────────────────────────
const nonZero = (name) => (r) => (r.n === 0 ? `${name}는 0이 될 수 없습니다.` : null);
const base = (r) => (val(r) <= 0 || ratEq(r, 1) ? "밑은 0보다 크고 1이 아닌 수여야 합니다." : null);

function trigFamily(kind) {
  const label = kind === "sin" ? "사인함수" : "코사인함수";
  return {
    id: kind,
    label,
    shape: `y = a ${kind} b(x − cπ) + d`,
    params: [
      { key: "a", label: "a", def: "1", hint: "진폭 |a| · 음수면 위아래 뒤집힘", check: nonZero("a") },
      { key: "b", label: "b", def: "1", hint: "주기 2π/|b|", check: nonZero("b") },
      { key: "c", label: "c", def: "0", suffix: "π", pi: true, hint: "x축 방향 평행이동 (π 단위)" },
      { key: "d", label: "d", def: "0", hint: "y축 방향 평행이동" }
    ],
    make: ({ a, b, c, d }) => {
      const [A, B, C, D] = [val(a), val(b), val(c) * Math.PI, val(d)];
      return kind === "sin" ? (x) => A * Math.sin(B * (x - C)) + D : (x) => A * Math.cos(B * (x - C)) + D;
    },
    format: ({ a, b, c, d }) => {
      let inner;
      if (c.n === 0) inner = ratEq(b, 1) ? " x" : ratEq(b, -1) ? ` ${MINUS}x` : ` ${coefText(b)}x`;
      else inner = ratEq(b, 1) ? `(${shiftPi(c)})` : ` ${coefText(b)}(${shiftPi(c)})`;
      const front = coefText(a);
      return `y = ${front}${front && front !== MINUS ? " " : ""}${kind}${inner}${tail(d)}`;
    }
  };
}

export const FAMILIES = {
  linear: {
    id: "linear",
    label: "일차함수",
    shape: "y = ax + b",
    params: [
      { key: "a", label: "a", def: "1", hint: "기울기" },
      { key: "b", label: "b", def: "0", hint: "y절편" }
    ],
    make: ({ a, b }) => { const [A, B] = [val(a), val(b)]; return (x) => A * x + B; },
    format: ({ a, b }) => (a.n === 0 ? `y = ${ratText(b)}` : `y = ${coefText(a)}x${tail(b)}`)
  },
  quadratic: {
    id: "quadratic",
    label: "이차함수",
    shape: "y = a(x − p)² + q",
    params: [
      { key: "a", label: "a", def: "1", hint: "폭과 방향 · 음수면 위로 볼록", check: nonZero("a") },
      { key: "p", label: "p", def: "0", hint: "꼭짓점의 x좌표" },
      { key: "q", label: "q", def: "0", hint: "꼭짓점의 y좌표" }
    ],
    make: ({ a, p, q }) => { const [A, P, Q] = [val(a), val(p), val(q)]; return (x) => A * (x - P) ** 2 + Q; },
    format: ({ a, p, q }) => `y = ${coefText(a)}${p.n === 0 ? "x²" : `(${shift(p)})²`}${tail(q)}`
  },
  sin: trigFamily("sin"),
  cos: trigFamily("cos"),
  exp: {
    id: "exp",
    label: "지수함수",
    shape: "y = k · a^(x − p) + q",
    params: [
      { key: "k", label: "k", def: "1", hint: "세로 배율 · 음수면 x축 대칭", check: nonZero("k") },
      { key: "a", label: "a", def: "2", hint: "밑 (a > 0, a ≠ 1) · 1보다 크면 증가", check: base },
      { key: "p", label: "p", def: "0", hint: "x축 방향 평행이동" },
      { key: "q", label: "q", def: "0", hint: "점근선 y = q" }
    ],
    make: ({ k, a, p, q }) => { const [K, A, P, Q] = [val(k), val(a), val(p), val(q)]; return (x) => K * A ** (x - P) + Q; },
    format: ({ k, a, p, q }) => {
      const b = a.d === 1 ? ratText(a) : `(${ratText(a)})`;
      const front = ratEq(k, 1) ? "" : ratEq(k, -1) ? MINUS : `${ratText(k)} · `;
      return `y = ${front}${b}<sup>${shift(p)}</sup>${tail(q)}`;
    }
  },
  log: {
    id: "log",
    label: "로그함수",
    shape: "y = k · logₐ(x − p) + q",
    params: [
      { key: "k", label: "k", def: "1", hint: "세로 배율 · 음수면 x축 대칭", check: nonZero("k") },
      { key: "a", label: "a", def: "2", hint: "밑 (a > 0, a ≠ 1)", check: base },
      { key: "p", label: "p", def: "0", hint: "점근선 x = p" },
      { key: "q", label: "q", def: "0", hint: "y축 방향 평행이동" }
    ],
    make: ({ k, a, p, q }) => {
      const [K, L, P, Q] = [val(k), Math.log(val(a)), val(p), val(q)];
      return (x) => (x > P ? (K * Math.log(x - P)) / L + Q : NaN);
    },
    format: ({ k, a, p, q }) => `y = ${coefText(k)}log<sub>${ratText(a)}</sub>(${shift(p)})${tail(q)}`
  }
};

// ── 단원과 판 ───────────────────────────────────────────
const INT_BOARD = { id: "int", xUnit: 1, gxMax: 8, gyMax: 8 };
const TRIG_BOARD = { id: "trig", xUnit: Math.PI / 4, gxMax: 8, gyMax: 5 };

export const UNITS = {
  linear: { id: "linear", label: "일차함수", families: ["linear"], board: INT_BOARD },
  quadratic: { id: "quadratic", label: "이차함수", families: ["quadratic"], board: INT_BOARD },
  poly: { id: "poly", label: "일차·이차함수", families: ["linear", "quadratic"], board: INT_BOARD },
  explog: { id: "explog", label: "지수·로그함수", families: ["exp", "log"], board: INT_BOARD },
  trig: { id: "trig", label: "삼각함수", families: ["sin", "cos"], board: TRIG_BOARD }
};

export const LIMIT = 20; // 입력한 수의 절댓값과 분모의 상한

export function validateMove(move) {
  const fam = FAMILIES[move.family];
  if (!fam) return "함수 꼴을 고르세요.";
  for (const p of fam.params) {
    const r = move.params[p.key];
    if (!r) return `${p.label}에 수를 넣으세요. (예: 2, −3, 1/2)`;
    if (Math.abs(val(r)) > LIMIT || r.d > LIMIT) return `${p.label}는 절댓값 ${LIMIT} 이하, 분모 ${LIMIT} 이하인 수로 넣으세요.`;
    const msg = p.check?.(r);
    if (msg) return msg;
  }
  return null;
}

export const makeFn = (move) => FAMILIES[move.family].make(move.params);
export const formatMove = (move) => FAMILIES[move.family].format(move.params);

// ── 판정 ────────────────────────────────────────────────
export const TARGET_TOL = 0.12; // 목표 점: 곡선이 이 거리(격자 단위) 안으로 지나야 함
export const OBSTACLE_R = 0.38; // 장애물 반지름(격자 단위)
export const BONUS_CAP = 3;

function segDist(ax, ay, bx, by, px, py) {
  const dx = bx - ax;
  const dy = by - ay;
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len)) : 0;
  return Math.hypot(ax + t * dx - px, ay + t * dy - py);
}

// 격자점 (gx, gy)에서 곡선까지의 거리(격자 단위). 거리 0.5 안쪽만 의미가 있으므로 그 근처만 촘촘히 본다.
export function distanceTo(fn, board, gx, gy, half = 0.5, n = 32) {
  let best = Infinity;
  let prev = null;
  for (let i = 0; i <= n; i += 1) {
    const x = gx - half + (2 * half * i) / n;
    const y = fn(x * board.xUnit);
    if (!Number.isFinite(y)) { prev = null; continue; }
    if (prev) best = Math.min(best, segDist(prev[0], prev[1], x, y, gx, gy));
    else best = Math.min(best, Math.hypot(x - gx, y - gy));
    prev = [x, y];
  }
  return best;
}

export const SAMPLES = 960;
// 그리기·교점용 표본: 판 가로 범위를 고르게 나눈 [gx, y] 목록(정의되지 않으면 y = NaN)
export function sampleCurve(fn, board, n = SAMPLES) {
  const pts = [];
  for (let i = 0; i <= n; i += 1) {
    const gx = -board.gxMax + (2 * board.gxMax * i) / n;
    const y = fn(gx * board.xUnit);
    pts.push([gx, Number.isFinite(y) ? y : NaN]);
  }
  return pts;
}

// 두 곡선의 판 안 교점(격자 단위 좌표). 완전히 겹치는 구간이 길면 교점으로 치지 않는다.
export function intersections(fa, fb, board, n = SAMPLES) {
  const A = sampleCurve(fa, board, n);
  const B = sampleCurve(fb, board, n);
  const h = A.map(([, y], i) => y - B[i][1]);
  const lim = board.gyMax;
  const scale = Math.max(1, ...A.map(([, y]) => (Number.isFinite(y) ? Math.min(Math.abs(y), 1e6) : 0)));
  const eps = 1e-9 * scale;
  let zeroRun = 0;
  for (const v of h) { zeroRun = Math.abs(v) < 1e-7 ? zeroRun + 1 : 0; if (zeroRun > 8) return []; }
  const found = [];
  const push = (gx, y) => {
    if (Math.abs(y) > lim || Math.abs(gx) > board.gxMax) return;
    if (found.some((p) => Math.abs(p[0] - gx) < 0.05)) return;
    found.push([gx, y]);
  };
  for (let i = 0; i <= n; i += 1) {
    const v = h[i];
    if (!Number.isFinite(v)) continue;
    if (Math.abs(v) < eps) { push(A[i][0], A[i][1]); continue; }
    if (i === n) continue;
    const w = h[i + 1];
    if (!Number.isFinite(w) || Math.abs(w) < eps || Math.sign(v) === Math.sign(w)) continue;
    // 연속인 구간에서만(점근선이나 큰 점프 사이는 제외)
    const jump = Math.abs(A[i + 1][1] - A[i][1]) + Math.abs(B[i + 1][1] - B[i][1]);
    if (jump > lim * 2) continue;
    const t = v / (v - w);
    const gx = A[i][0] + t * (A[i + 1][0] - A[i][0]);
    push(gx, A[i][1] + t * (A[i + 1][1] - A[i][1]));
  }
  return found;
}

// 한 수의 결과: 지나간 목표 점, 부딪힌 장애물, 교점 보너스, 점수
export function evaluateMove(game, move, { withCrossings = true } = {}) {
  const fn = makeFn(move);
  const { board } = game;
  const blocked = [];
  game.obstacles.forEach((o, i) => { if (distanceTo(fn, board, o.gx, o.gy) < OBSTACLE_R) blocked.push(i); });
  const hits = [];
  game.targets.forEach((t, i) => { if (t.owner === null && distanceTo(fn, board, t.gx, t.gy) <= TARGET_TOL) hits.push(i); });
  let crossings = [];
  if (withCrossings && game.bonus && !blocked.length) {
    for (const g of game.graphs) {
      if (!g.ok || g.player === game.turn) continue;
      crossings = crossings.concat(intersections(fn, makeFn(g.move), board));
    }
  }
  const targetPoints = hits.reduce((s, i) => s + game.targets[i].value, 0);
  const bonus = Math.min(BONUS_CAP, crossings.length);
  const ok = blocked.length === 0;
  return { ok, blocked, hits, crossings, targetPoints, bonus, points: ok ? targetPoints + bonus : 0 };
}

// ── 판 만들기 ────────────────────────────────────────────
const pick = (arr, rng) => arr[Math.floor(rng() * arr.length)];
function shuffle(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// 판 생성용 '숨은 함수': 실제로 격자점을 여러 개 지나는 식을 골라 목표 점이 항상 풀리도록 한다.
const R = (n, d = 1) => rat(n, d);
const ints = (lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => R(lo + i));
export function hiddenMove(family, rng) {
  switch (family) {
    case "linear":
      return { family, params: { a: pick([R(1), R(-1), R(2), R(-2), R(1, 2), R(-1, 2), R(3), R(-1, 3), R(2, 3), R(-3, 2)], rng), b: pick(ints(-5, 5), rng) } };
    case "quadratic":
      return { family, params: { a: pick([R(1), R(-1), R(1, 2), R(-1, 2), R(2), R(-2), R(1, 4), R(-1, 4)], rng), p: pick(ints(-5, 5), rng), q: pick(ints(-6, 6), rng) } };
    case "sin":
    case "cos":
      return { family, params: { a: pick([R(1), R(-1), R(2), R(-2), R(3), R(-3)], rng), b: pick([R(1), R(2), R(1, 2)], rng), c: pick([R(0), R(1, 4), R(-1, 4), R(1, 2), R(-1, 2), R(1)], rng), d: pick(ints(-2, 2), rng) } };
    case "exp":
      return { family, params: { k: pick([R(1), R(-1), R(2)], rng), a: pick([R(2), R(3), R(1, 2), R(1, 3)], rng), p: pick(ints(-4, 4), rng), q: pick(ints(-5, 5), rng) } };
    case "log":
      return { family, params: { k: pick([R(1), R(-1), R(2)], rng), a: pick([R(2), R(3), R(1, 2), R(1, 3)], rng), p: pick(ints(-7, 0), rng), q: pick(ints(-4, 4), rng) } };
    default:
      throw new Error(`unknown family ${family}`);
  }
}

export function latticePointsOn(move, board) {
  const fn = makeFn(move);
  const out = [];
  for (let gx = -board.gxMax + 1; gx <= board.gxMax - 1; gx += 1) {
    const y = fn(gx * board.xUnit);
    if (!Number.isFinite(y)) continue;
    const gy = Math.round(y) || 0;
    if (Math.abs(y - gy) < 1e-9 && Math.abs(gy) <= board.gyMax - 1) out.push({ gx, gy });
  }
  return out;
}

export const DEFAULTS = { targets: 14, golden: 3, obstacles: 8 };

export function createBoard({ unit, obstacles = DEFAULTS.obstacles, targets = DEFAULTS.targets, golden = DEFAULTS.golden, rng = Math.random }) {
  const u = UNITS[unit];
  const board = u.board;
  const key = (p) => `${p.gx},${p.gy}`;
  const chosen = new Map();
  const add = (p) => { if (!chosen.has(key(p)) && !(p.gx === 0 && p.gy === 0)) chosen.set(key(p), p); };
  // 숨은 함수마다 격자점 2~3개를 목표 점으로
  for (let tries = 0; chosen.size < targets && tries < 200; tries += 1) {
    const pts = latticePointsOn(hiddenMove(pick(u.families, rng), rng), board);
    if (pts.length < 2) continue;
    shuffle(pts, rng).slice(0, 2 + Math.floor(rng() * 2)).forEach((p) => { if (chosen.size < targets) add(p); });
  }
  const inner = board.gxMax - 1;
  const innerY = board.gyMax - 1;
  while (chosen.size < targets) add({ gx: Math.floor(rng() * (2 * inner + 1)) - inner, gy: Math.floor(rng() * (2 * innerY + 1)) - innerY });
  const goldenKeys = new Set(shuffle([...chosen.keys()], rng).slice(0, golden));
  const targetList = [...chosen.values()].map((p) => ({ ...p, value: goldenKeys.has(key(p)) ? 2 : 1, owner: null }));
  // 장애물: 목표 점과 겹치지 않는 칸에
  const obstacleList = [];
  const near = (a, b) => a.gx === b.gx && a.gy === b.gy;
  for (let tries = 0; obstacleList.length < obstacles && tries < 2000; tries += 1) {
    const p = { gx: Math.floor(rng() * (2 * inner + 1)) - inner, gy: Math.floor(rng() * (2 * innerY + 1)) - innerY };
    if (targetList.some((t) => near(t, p)) || obstacleList.some((o) => near(o, p))) continue;
    // 장애물끼리 너무 몰리지 않게
    if (obstacleList.some((o) => Math.abs(o.gx - p.gx) + Math.abs(o.gy - p.gy) < 2)) continue;
    obstacleList.push(p);
  }
  return { board, targets: targetList, obstacles: obstacleList };
}

// ── 게임 진행 ────────────────────────────────────────────
export function createGame({ players, unit = "linear", rounds = 5, obstacles = DEFAULTS.obstacles, bonus = true, first = 0, rng = Math.random }) {
  const { board, targets, obstacles: obs } = createBoard({ unit, obstacles, rng });
  return {
    unit,
    board,
    targets,
    obstacles: obs,
    players: players.map((p) => ({ ...p, score: 0 })),
    bonus: bonus && players.length > 1,
    rounds,
    turn: first,
    first,
    moves: 0,
    graphs: [],
    log: [],
    finished: false
  };
}

export const isComputer = (game) => game.players[game.turn].type !== "human";
export const remainingTargets = (game) => game.targets.filter((t) => t.owner === null).length;
export const currentRound = (game) => Math.floor(game.moves / game.players.length) + 1;

export function playMove(game, move) {
  const err = validateMove(move);
  if (err) throw new Error(err);
  const res = evaluateMove(game, move);
  const p = game.turn;
  const targets = game.targets.map((t, i) => (res.ok && res.hits.includes(i) ? { ...t, owner: p } : t));
  const players = game.players.map((pl, i) => (i === p ? { ...pl, score: pl.score + res.points } : pl));
  const moves = game.moves + 1;
  const graphs = [...game.graphs, { player: p, move, ok: res.ok, round: currentRound(game) }];
  const log = [...game.log, { player: p, move, ...res }];
  const finished = moves >= game.rounds * game.players.length || !targets.some((t) => t.owner === null);
  return { ...game, targets, players, moves, graphs, log, last: { player: p, move, ...res }, turn: (p + 1) % game.players.length, finished };
}

export function winners(game) {
  const best = Math.max(...game.players.map((p) => p.score));
  return game.players.map((p, i) => (p.score === best ? i : -1)).filter((i) => i >= 0);
}
