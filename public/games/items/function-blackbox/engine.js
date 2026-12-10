// 함수 블랙박스 엔진: 다항식은 계수 배열 coeffs로 저장한다. coeffs[i]는 xⁱ의 계수(정수)이다.

export const X_MIN = -10;
export const X_MAX = 10;
export const SETTER_LIMIT = 20; // 상대가 직접 낼 때 허용하는 계수 크기

export const LEVELS = {
  1: { label: "일차함수", short: "일차", degree: 1, exact: true },
  2: { label: "이차함수", short: "이차", degree: 2, exact: true },
  3: { label: "삼차함수", short: "삼차", degree: 3, exact: true },
  u: { label: "미지의 다항식", short: "차수 비공개", degree: 4, exact: false }
};

export function evalPoly(coeffs, x) {
  let y = 0;
  for (let i = coeffs.length - 1; i >= 0; i -= 1) y = y * x + coeffs[i];
  return y;
}

// 영다항식은 -1을 돌려준다.
export function degreeOf(coeffs) {
  for (let i = coeffs.length - 1; i >= 0; i -= 1) if (coeffs[i] !== 0) return i;
  return -1;
}

export function samePoly(a, b) {
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i += 1) if ((a[i] ?? 0) !== (b[i] ?? 0)) return false;
  return true;
}

const randInt = (lo, hi, rng) => lo + Math.floor(rng() * (hi - lo + 1));

export function randomPoly(level, range = 5, rng = Math.random) {
  const info = LEVELS[level] ?? LEVELS[2];
  const degree = info.exact ? info.degree : [0, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4][randInt(0, 10, rng)];
  const coeffs = Array.from({ length: degree + 1 }, () => randInt(-range, range, rng));
  while (coeffs[degree] === 0) coeffs[degree] = randInt(-range, range, rng);
  // 상수항만 남은 밋밋한 식(예: 3x³)은 피한다.
  if (degree >= 2 && coeffs.slice(0, degree).every((c) => c === 0)) coeffs[0] = randInt(1, range, rng);
  return coeffs;
}

// 기준 질문 수: 차수가 공개되면 d+1개 점으로 결정, 비공개면 계차가 일정해지는 것을 한 번 더 확인(d+2개, 최대 5개).
export function parFor(level, coeffs) {
  const info = LEVELS[level] ?? LEVELS[2];
  if (info.exact) return info.degree + 1;
  return Math.min(Math.max(degreeOf(coeffs), 0) + 2, info.degree + 1);
}

// 계차표: [f값들, 1계차, 2계차, ...] (마지막 줄 길이 1까지)
export function differenceTable(values) {
  const table = [values.slice()];
  while (table.at(-1).length > 1) {
    const row = table.at(-1);
    table.push(row.slice(1).map((v, i) => v - row[i]));
  }
  return table;
}

// 처음으로 "모든 값이 같은" 계차 단계(길이 2 이상일 때만). 없으면 null.
export function constantLevel(table) {
  for (let k = 0; k < table.length; k += 1) {
    const row = table[k];
    if (row.length < 2) return null;
    if (row.every((v) => v === row[0])) return { k, value: row[0], count: row.length };
  }
  return null;
}

// x가 연속한 정수인 가장 긴 구간의 점들(x 오름차순).
export function longestConsecutiveRun(points) {
  const sorted = points.slice().sort((a, b) => a.x - b.x);
  let best = [];
  let run = [];
  for (const p of sorted) {
    if (run.length && p.x === run.at(-1).x + 1) run.push(p);
    else run = [p];
    if (run.length > best.length) best = run.slice();
  }
  return best;
}

export const factorial = (k) => (k <= 1 ? 1 : k * factorial(k - 1));

// ---- 유리수(BigInt) ----
const babs = (a) => (a < 0n ? -a : a);
const bgcd = (a, b) => { a = babs(a); b = babs(b); while (b) [a, b] = [b, a % b]; return a; };
export function frac(n, d = 1n) {
  n = BigInt(n); d = BigInt(d);
  if (d < 0n) { n = -n; d = -d; }
  const g = bgcd(n, d) || 1n;
  return { n: n / g, d: d / g };
}
const fadd = (a, b) => frac(a.n * b.d + b.n * a.d, a.d * b.d);
const fmul = (a, b) => frac(a.n * b.n, a.d * b.d);

// 라그랑주 보간: 점 k개를 지나는 차수 k-1 이하 다항식의 계수(유리수).
export function interpolate(points) {
  const k = points.length;
  let result = Array.from({ length: k }, () => frac(0));
  points.forEach((pi, i) => {
    let basis = [frac(1)]; // ∏ (x - xj) / (xi - xj)
    points.forEach((pj, j) => {
      if (i === j) return;
      const denom = BigInt(pi.x - pj.x);
      const next = Array.from({ length: basis.length + 1 }, () => frac(0));
      basis.forEach((c, t) => {
        next[t + 1] = fadd(next[t + 1], frac(c.n, c.d * denom));
        next[t] = fadd(next[t], frac(-c.n * BigInt(pj.x), c.d * denom));
      });
      basis = next;
    });
    basis.forEach((c, t) => { result[t] = fadd(result[t], fmul(c, frac(pi.y))); });
  });
  return result;
}

export const isIntegerPoly = (rats) => rats.every((r) => r.d === 1n);
export const toNumbers = (rats) => rats.map((r) => Number(r.n));

// ---- 표기 ----
export const minus = (v) => String(v).replace(/^-/, "−");
const SUP = { 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
export const sup = (k) => String(k).split("").map((d) => SUP[d]).join("");

function fracText(n, d) {
  return d === 1n ? `${n}` : `${n}/${d}`;
}

// coeffs: 정수 배열 또는 {n,d} 유리수 배열. "2x³ − x + 5" 같은 문자열을 만든다.
export function formatPoly(coeffs, variable = "x") {
  const terms = [];
  for (let i = coeffs.length - 1; i >= 0; i -= 1) {
    const c = typeof coeffs[i] === "object" ? coeffs[i] : frac(coeffs[i]);
    if (c.n === 0n) continue;
    const neg = c.n < 0n;
    const absN = babs(c.n);
    const unit = absN === 1n && c.d === 1n && i > 0;
    const coef = unit ? "" : fracText(absN, c.d);
    const body = (c.d !== 1n && i > 0 ? `(${coef})` : coef) + (i > 0 ? variable : "") + (i > 1 ? sup(i) : "");
    terms.push({ neg, body });
  }
  if (!terms.length) return "0";
  return terms.map((t, idx) => (idx === 0 ? (t.neg ? "−" : "") + t.body : (t.neg ? " − " : " + ") + t.body)).join("");
}

export function formatRatio(num, den) {
  const r = frac(num, den);
  return minus(fracText(r.n, r.d));
}
