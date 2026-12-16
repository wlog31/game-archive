// 좌표 해전 엔진: 격자(좌표평면의 격자점) 위 함대 배치, 수식 파서, 포격·레이저·부등식 탐지, 컴퓨터 사격.

export const BOARDS = {
  q1: { id: "q1", label: "10×10 · 0~9 (제1사분면)", lo: 0, hi: 9 },
  center: { id: "center", label: "11×11 · −5~5 (원점 중심)", lo: -5, hi: 5 }
};

export const FLEET = [
  { id: "carrier", name: "항공모함", len: 5 },
  { id: "battleship", name: "전함", len: 4 },
  { id: "cruiser", name: "순양함", len: 3 },
  { id: "submarine", name: "잠수함", len: 3 },
  { id: "destroyer", name: "구축함", len: 2 }
];

export const TURN_LIMIT = 10;

// Both players receive the same number of actions, including the final reply.
export function matchWinner(turns, scores) {
  if (turns.some(n => n < TURN_LIMIT)) return null;
  return scores[0] === scores[1] ? -1 : scores[0] > scores[1] ? 0 : 1;
}

export const EPS = 1e-9;
export const key = (x, y) => `${x},${y}`;
export const unkey = (k) => k.split(",").map(Number);

export function latticePoints(board) {
  const pts = [];
  for (let y = board.lo; y <= board.hi; y += 1) for (let x = board.lo; x <= board.hi; x += 1) pts.push([x, y]);
  return pts;
}
export const inBoard = (board, x, y) => x >= board.lo && x <= board.hi && y >= board.lo && y <= board.hi;

// ---------------- 수식 파서 ----------------
// 지원: + − × ÷ ^ ² ³, 괄호, 절댓값 |x|, 암묵적 곱(2x, 3(x−1), 2√2), sqrt/√, abs, pi/π, 변수 x·y
// 결과는 (vars) => number 함수와 사용한 변수 목록.

const SUP = { "²": "^2", "³": "^3" };
const NORMALIZE = [[/[−–]/g, "-"], [/[×·∙]/g, "*"], [/÷/g, "/"], [/≤|=</g, "<="], [/≥|=>/g, ">="], [/[²³]/g, (c) => SUP[c]], [/π/g, "pi"]];
const FUNCS = { sqrt: Math.sqrt, abs: Math.abs };

function tokenize(src) {
  let s = src;
  for (const [re, rep] of NORMALIZE) s = s.replace(re, rep);
  const tokens = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i += 1; continue; }
    if (/[0-9.]/.test(c)) {
      const m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i));
      if (!m) throw new Error(`숫자를 읽을 수 없어요: ${s.slice(i, i + 4)}`);
      tokens.push({ t: "num", v: Number(m[1]) });
      i += m[1].length;
      continue;
    }
    if (/[a-zA-Z]/.test(c)) {
      const m = /^[a-zA-Z]+/.exec(s.slice(i))[0].toLowerCase();
      // xy, 2xy처럼 붙여 쓴 변수 허용: 알려진 이름이 아니면 글자 단위로 쪼갠다
      if (m === "pi" || FUNCS[m]) { tokens.push({ t: "id", v: m }); i += m.length; continue; }
      if (m === "x" || m === "y") { tokens.push({ t: "id", v: m }); i += 1; continue; }
      if (/^[xy]+$/.test(m)) { tokens.push({ t: "id", v: m[0] }); i += 1; continue; }
      throw new Error(`알 수 없는 기호예요: ${m}`);
    }
    if (c === "<" || c === ">") {
      if (s[i + 1] === "=") { tokens.push({ t: "cmp", v: `${c}=` }); i += 2; } else { tokens.push({ t: "cmp", v: c }); i += 1; }
      continue;
    }
    if (c === "=") { tokens.push({ t: "cmp", v: "=" }); i += 1; continue; }
    if ("+-*/^()|√,".includes(c)) { tokens.push({ t: c }); i += 1; continue; }
    throw new Error(`쓸 수 없는 문자예요: ${c}`);
  }
  return tokens;
}

function parseTokens(tokens) {
  let pos = 0;
  let absDepth = 0;
  const vars = new Set();
  const peek = () => tokens[pos];
  const eat = (t) => {
    if (peek()?.t !== t) throw new Error(t === ")" ? "괄호가 닫히지 않았어요." : `‘${t}’가 필요해요.`);
    pos += 1;
  };
  const startsAtom = (tok) => tok && (tok.t === "num" || tok.t === "id" || tok.t === "(" || tok.t === "√" || (tok.t === "|" && absDepth === 0));

  function expr() {
    let node = term();
    while (peek() && (peek().t === "+" || peek().t === "-")) {
      const op = peek().t;
      pos += 1;
      const rhs = term();
      const lhs = node;
      node = op === "+" ? (v) => lhs(v) + rhs(v) : (v) => lhs(v) - rhs(v);
    }
    return node;
  }
  function term() {
    let node = unary();
    for (;;) {
      const tok = peek();
      if (tok && (tok.t === "*" || tok.t === "/")) {
        pos += 1;
        const rhs = unary();
        const lhs = node;
        node = tok.t === "*" ? (v) => lhs(v) * rhs(v) : (v) => lhs(v) / rhs(v);
      } else if (startsAtom(tok)) {
        const rhs = power();
        const lhs = node;
        node = (v) => lhs(v) * rhs(v);
      } else break;
    }
    return node;
  }
  function unary() {
    if (peek()?.t === "-") { pos += 1; const a = unary(); return (v) => -a(v); }
    if (peek()?.t === "+") { pos += 1; return unary(); }
    return power();
  }
  function power() {
    const base = atom();
    if (peek()?.t === "^") {
      pos += 1;
      const exp = unary();
      return (v) => Math.pow(base(v), exp(v));
    }
    return base;
  }
  function atom() {
    const tok = peek();
    if (!tok) throw new Error("식이 덜 끝났어요.");
    if (tok.t === "num") { pos += 1; const n = tok.v; return () => n; }
    if (tok.t === "id") {
      pos += 1;
      if (tok.v === "pi") return () => Math.PI;
      if (tok.v === "x" || tok.v === "y") { vars.add(tok.v); const name = tok.v; return (v) => v[name]; }
      const fn = FUNCS[tok.v];
      eat("(");
      const arg = expr();
      eat(")");
      return (v) => fn(arg(v));
    }
    if (tok.t === "√") { pos += 1; const a = power(); return (v) => Math.sqrt(a(v)); }
    if (tok.t === "(") { pos += 1; const a = expr(); eat(")"); return a; }
    if (tok.t === "|") {
      pos += 1;
      absDepth += 1;
      const a = expr();
      absDepth -= 1;
      eat("|");
      return (v) => Math.abs(a(v));
    }
    throw new Error(`여기에 ‘${tok.v ?? tok.t}’가 올 수 없어요.`);
  }
  return { expr, peek, vars, done: () => pos >= tokens.length, at: () => pos, eatCmp: () => tokens[pos++] };
}

export function parseExpression(src) {
  const tokens = tokenize(src);
  if (!tokens.length) throw new Error("식을 입력하세요.");
  const p = parseTokens(tokens);
  const fn = p.expr();
  if (!p.done()) throw new Error("식을 끝까지 읽지 못했어요. 기호를 확인하세요.");
  return { fn, vars: [...p.vars] };
}

// "y = 2x + 1", "x = 3", "x^2 + y^2 = 25", "y > 2x - 3" 같은 관계식
export function parseRelation(src, allowed = ["=", "<", ">", "<=", ">="]) {
  const tokens = tokenize(src);
  const idx = tokens.findIndex((t) => t.t === "cmp");
  if (idx < 0) throw new Error(allowed.includes("=") && allowed.length === 1 ? "‘=’가 있는 방정식을 입력하세요. 예: y = 2x + 1" : "부등호(<, >, ≤, ≥)가 있는 부등식을 입력하세요. 예: y > x + 2");
  if (tokens.slice(idx + 1).some((t) => t.t === "cmp")) throw new Error("등호·부등호는 하나만 쓰세요.");
  const op = tokens[idx].v;
  if (!allowed.includes(op)) throw new Error(op === "=" ? "여기에는 등식이 아니라 부등식을 쓰세요." : "여기에는 부등식이 아니라 방정식(=)을 쓰세요.");
  const left = tokens.slice(0, idx);
  const right = tokens.slice(idx + 1);
  if (!left.length || !right.length) throw new Error("양쪽 변을 모두 쓰세요.");
  const pl = parseTokens(left);
  const lf = pl.expr();
  if (!pl.done()) throw new Error("왼쪽 식을 확인하세요.");
  const pr = parseTokens(right);
  const rf = pr.expr();
  if (!pr.done()) throw new Error("오른쪽 식을 확인하세요.");
  const vars = [...new Set([...pl.vars, ...pr.vars])];
  if (!vars.length) throw new Error("x나 y가 들어간 식을 쓰세요.");
  const F = (x, y) => lf({ x, y }) - rf({ x, y });
  // y = f(x) 꼴이면 그래프를 직접 그릴 수 있다
  let explicit = null;
  const isBare = (toks, name) => toks.length === 1 && toks[0].t === "id" && toks[0].v === name;
  if (op === "=") {
    if (isBare(left, "y") && !pr.vars.has("y")) explicit = { dep: "y", f: (x) => rf({ x, y: 0 }) };
    else if (isBare(right, "y") && !pl.vars.has("y")) explicit = { dep: "y", f: (x) => lf({ x, y: 0 }) };
    else if (isBare(left, "x") && !pr.vars.has("x")) explicit = { dep: "x", f: (y) => rf({ x: 0, y }) };
    else if (isBare(right, "x") && !pl.vars.has("x")) explicit = { dep: "x", f: (y) => lf({ x: 0, y }) };
  }
  return { op, F, vars, explicit, text: src.trim() };
}

export function holds(rel, x, y) {
  const d = rel.F(x, y);
  if (!Number.isFinite(d)) return false;
  switch (rel.op) {
    case "=": return Math.abs(d) < 1e-7;
    case "<": return d < -EPS;
    case ">": return d > EPS;
    case "<=": return d <= EPS;
    case ">=": return d >= -EPS;
    default: return false;
  }
}

// 레이저: 방정식의 그래프가 지나는 격자점
export function laserPoints(rel, board) {
  return latticePoints(board).filter(([x, y]) => holds(rel, x, y));
}

// 탐지기: 모든 부등식을 만족하는 격자점(연립부등식의 영역)
export function regionPoints(rels, board) {
  return latticePoints(board).filter(([x, y]) => rels.every((r) => holds(r, x, y)));
}

// 극좌표 (r, θ°) → 가장 가까운 격자점(오차 tol 이내일 때)
export function polarToPoint(r, deg, tol = 0.05) {
  const t = (deg * Math.PI) / 180;
  const x = r * Math.cos(t);
  const y = r * Math.sin(t);
  const gx = Math.round(x);
  const gy = Math.round(y);
  const exact = Math.hypot(x - gx, y - gy) <= tol;
  return { x, y, gx: gx === 0 ? 0 : gx, gy: gy === 0 ? 0 : gy, exact };
}

// 곡선 그리기용 선분(보드 좌표). explicit이면 직접, 아니면 마칭 스퀘어.
export function curveSegments(rel, board, pad = 0.6, step = 0.05) {
  const lo = board.lo - pad;
  const hi = board.hi + pad;
  const polylines = [];
  if (rel.explicit) {
    let cur = [];
    const flush = () => { if (cur.length > 1) polylines.push(cur); cur = []; };
    for (let t = lo; t <= hi + 1e-9; t += step / 2) {
      const v = rel.explicit.f(t);
      if (!Number.isFinite(v) || v < lo - 3 || v > hi + 3) { flush(); continue; }
      const pt = rel.explicit.dep === "y" ? [t, v] : [v, t];
      const prev = cur.at(-1);
      if (prev && Math.abs((rel.explicit.dep === "y" ? pt[1] - prev[1] : pt[0] - prev[0])) > 6) flush();
      cur.push(pt);
    }
    flush();
    return polylines;
  }
  // 마칭 스퀘어(격자점과 어긋나게 작은 오프셋)
  const off = 0.0123;
  const n = Math.ceil((hi - lo) / step);
  const val = [];
  for (let j = 0; j <= n; j += 1) {
    const row = [];
    for (let i = 0; i <= n; i += 1) row.push(rel.F(lo + off + i * step, lo + off + j * step));
    val.push(row);
  }
  const lerp = (a, b, va, vb) => a + (b - a) * (va / (va - vb));
  for (let j = 0; j < n; j += 1) {
    for (let i = 0; i < n; i += 1) {
      const x0 = lo + off + i * step;
      const y0 = lo + off + j * step;
      const x1 = x0 + step;
      const y1 = y0 + step;
      const a = val[j][i]; const b = val[j][i + 1]; const c = val[j + 1][i + 1]; const d = val[j + 1][i];
      if (![a, b, c, d].every(Number.isFinite)) continue;
      const pts = [];
      if ((a > 0) !== (b > 0)) pts.push([lerp(x0, x1, a, b), y0]);
      if ((b > 0) !== (c > 0)) pts.push([x1, lerp(y0, y1, b, c)]);
      if ((c > 0) !== (d > 0)) pts.push([lerp(x1, x0, c, d), y1]);
      if ((d > 0) !== (a > 0)) pts.push([x0, lerp(y1, y0, d, a)]);
      // 큰 값에서 부호만 바뀌는 불연속(예: 1/x)은 버린다
      if (Math.max(Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d)) > 50 * step + 50) continue;
      if (pts.length === 2) polylines.push(pts);
      else if (pts.length === 4) { polylines.push([pts[0], pts[1]]); polylines.push([pts[2], pts[3]]); }
    }
  }
  return polylines;
}

// ---------------- 함대 ----------------
export function shipCells(x, y, len, dir) {
  return Array.from({ length: len }, (_, i) => (dir === "h" ? [x + i, y] : [x, y + i]));
}

export function canPlace(board, ships, cells, ignoreId = null) {
  const used = new Set();
  ships.forEach((s) => { if (s.id !== ignoreId) s.cells.forEach(([x, y]) => used.add(key(x, y))); });
  return cells.every(([x, y]) => inBoard(board, x, y) && !used.has(key(x, y)));
}

export function randomFleet(board, rng = Math.random, fleet = FLEET) {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const ships = [];
    let ok = true;
    for (const spec of fleet) {
      let placed = false;
      for (let tries = 0; tries < 300 && !placed; tries += 1) {
        const dir = rng() < 0.5 ? "h" : "v";
        const x = board.lo + Math.floor(rng() * (board.hi - board.lo + 1));
        const y = board.lo + Math.floor(rng() * (board.hi - board.lo + 1));
        const cells = shipCells(x, y, spec.len, dir);
        if (canPlace(board, ships, cells)) {
          ships.push({ ...spec, cells, dir });
          placed = true;
        }
      }
      if (!placed) { ok = false; break; }
    }
    if (ok) return ships;
  }
  throw new Error("함대를 배치하지 못했어요.");
}

// 한 진영(함대 + 그 함대가 받은 포격 기록)
export function createSide(board, ships) {
  return { board, ships: ships.map((s) => ({ ...s, cells: s.cells.map((c) => c.slice()) })), shots: new Map() };
}

export const shipAt = (side, x, y) => side.ships.find((s) => s.cells.some(([a, b]) => a === x && b === y)) || null;
export const isSunk = (side, ship) => ship.cells.every(([x, y]) => side.shots.get(key(x, y)) === "hit");
export const allSunk = (side) => side.ships.every((s) => isSunk(side, s));
export const shipCellTotal = (side) => side.ships.reduce((n, s) => n + s.len, 0);
export const hitCount = (side) => [...side.shots.values()].filter((v) => v === "hit").length;

// 여러 격자점에 한꺼번에 포격. 이미 쏜 점은 건너뛴다.
export function fireAt(side, points) {
  const results = [];
  const sunk = [];
  for (const [x, y] of points) {
    const k = key(x, y);
    if (side.shots.has(k)) { results.push({ x, y, result: "repeat" }); continue; }
    const ship = shipAt(side, x, y);
    side.shots.set(k, ship ? "hit" : "miss");
    results.push({ x, y, result: ship ? "hit" : "miss" });
    if (ship && isSunk(side, ship) && !sunk.includes(ship)) sunk.push(ship);
  }
  return {
    results,
    hits: results.filter((r) => r.result === "hit").length,
    misses: results.filter((r) => r.result === "miss").length,
    fresh: results.filter((r) => r.result !== "repeat").length,
    sunk
  };
}

// 탐지: 영역 안에서 아직 맞히지 않은 배 칸 수
export function sonarCount(side, points) {
  return points.filter(([x, y]) => shipAt(side, x, y) && side.shots.get(key(x, y)) !== "hit").length;
}

// ---------------- 컴퓨터 사격 ----------------
// view: 공격자가 아는 정보(miss/hit/sunk 칸), remaining: 아직 가라앉지 않은 배 길이들
export function attackerView(side) {
  const view = new Map();
  side.shots.forEach((v, k) => view.set(k, v));
  side.ships.forEach((s) => { if (isSunk(side, s)) s.cells.forEach(([x, y]) => view.set(key(x, y), "sunk")); });
  return view;
}
export const remainingLens = (side) => side.ships.filter((s) => !isSunk(side, s)).map((s) => s.len);

export function densityMap(board, view, lens) {
  const dens = new Map();
  const openHits = [...view.entries()].filter(([, v]) => v === "hit").map(([k]) => k);
  const target = openHits.length > 0;
  for (const len of lens) {
    for (const dir of ["h", "v"]) {
      for (let y = board.lo; y <= board.hi; y += 1) {
        for (let x = board.lo; x <= board.hi; x += 1) {
          const cells = shipCells(x, y, len, dir);
          if (!cells.every(([a, b]) => inBoard(board, a, b))) continue;
          let blocked = false;
          let covers = 0;
          for (const [a, b] of cells) {
            const v = view.get(key(a, b));
            if (v === "miss" || v === "sunk") { blocked = true; break; }
            if (v === "hit") covers += 1;
          }
          if (blocked) continue;
          if (target && covers === 0) continue;
          const w = target ? covers * covers * 10 : 1;
          for (const [a, b] of cells) {
            const k = key(a, b);
            if (!view.has(k)) dens.set(k, (dens.get(k) || 0) + w);
          }
        }
      }
    }
  }
  return dens;
}

const pickRandom = (arr, rng) => arr[Math.floor(rng() * arr.length)];

export function aiShot(side, level = "normal", rng = Math.random) {
  const { board } = side;
  const view = attackerView(side);
  const unknown = latticePoints(board).filter(([x, y]) => !view.has(key(x, y)));
  if (!unknown.length) return null;
  const hits = [...view.entries()].filter(([, v]) => v === "hit").map(([k]) => unkey(k));
  if (level === "easy") {
    if (hits.length && rng() < 0.7) {
      const nbrs = [];
      hits.forEach(([x, y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
        const a = x + dx; const b = y + dy;
        if (inBoard(board, a, b) && !view.has(key(a, b))) nbrs.push([a, b]);
      }));
      if (nbrs.length) return pickRandom(nbrs, rng);
    }
    return pickRandom(unknown, rng);
  }
  const lens = remainingLens(side);
  if (level === "normal" && !hits.length) {
    const minLen = Math.min(...lens);
    const parity = unknown.filter(([x, y]) => (((x - board.lo) + (y - board.lo)) % minLen) === 0);
    return pickRandom(parity.length ? parity : unknown, rng);
  }
  const dens = densityMap(board, view, lens);
  let best = -1;
  let picks = [];
  dens.forEach((w, k) => {
    if (w > best) { best = w; picks = [k]; } else if (w === best) picks.push(k);
  });
  if (!picks.length) return pickRandom(unknown, rng);
  return unkey(pickRandom(picks, rng));
}
