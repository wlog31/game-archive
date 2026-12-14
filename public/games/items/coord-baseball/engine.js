// 좌표 야구 엔진: 숨긴 점(평면 (x, y) 또는 공간 (x, y, z))의 성분을 숫자 야구의 자리처럼 판정한다.
// 점은 정수 배열이고, 숫자 야구처럼 한 점 안의 성분은 모두 서로 다르다.
// 판정 { s: 같은 축에서 값이 일치한 성분 수, b: 값은 있지만 다른 축에 있는 성분 수 }. s = b = 0 이면 아웃.

export const RANGES = {
  "0-9": { lo: 0, hi: 9, label: "0 ~ 9" },
  "1-9": { lo: 1, hi: 9, label: "1 ~ 9" },
  "-5-5": { lo: -5, hi: 5, label: "−5 ~ 5" },
  "-9-9": { lo: -9, hi: 9, label: "−9 ~ 9" }
};

export const AXES = ["x", "y", "z"];

// 미니맥스 풀이가 모든 점(공간 −9~9는 표본)에서 필요로 한 최대 추측 수 + 2. 판정이 고르게 나뉘지 않아(대부분 아웃)
// 정보 이론의 하한보다 꽤 많이 필요하다. 평면 0~9: 평균 5.0·최대 6, 공간 0~9: 평균 5.2·최대 7.
export const RECOMMENDED_ROWS = {
  2: { "0-9": 8, "1-9": 8, "-5-5": 9, "-9-9": 13 },
  3: { "0-9": 9, "1-9": 8, "-5-5": 9, "-9-9": 12 }
};

export function score(secret, guess) {
  let s = 0;
  let b = 0;
  for (let i = 0; i < guess.length; i += 1) {
    if (secret[i] === guess[i]) s += 1;
    else if (secret.includes(guess[i])) b += 1;
  }
  return { s, b };
}

export const isWin = (fb, dim) => fb.s === dim;
export const fbKey = (fb) => fb.s * 4 + fb.b;
export const pointKey = (p) => p.join(",");
export const distinct = (p) => new Set(p).size === p.length;
export const inRange = (p, lo, hi) => p.every((v) => Number.isInteger(v) && v >= lo && v <= hi);

// 성분이 모두 다른 점 전체
export function allPoints(dim, lo, hi) {
  const out = [];
  const cur = [];
  const walk = () => {
    if (cur.length === dim) {
      out.push(cur.slice());
      return;
    }
    for (let v = lo; v <= hi; v += 1) {
      if (cur.includes(v)) continue;
      cur.push(v);
      walk();
      cur.pop();
    }
  };
  walk();
  return out;
}

// n P dim
export function totalPoints(dim, lo, hi) {
  const n = hi - lo + 1;
  let t = 1;
  for (let i = 0; i < dim; i += 1) t *= n - i;
  return t;
}

// 실제로 나올 수 있는 판정 목록(정답 포함). 평면: 5가지, 공간: 9가지.
export function outcomes(dim) {
  const list = [];
  for (let s = 0; s <= dim; s += 1) {
    for (let b = 0; s + b <= dim; b += 1) {
      if (s === dim - 1 && b === 1) continue; // 한 성분만 틀렸는데 그 값이 다른 축에 있을 수는 없다
      list.push({ s, b });
    }
  }
  return list;
}

export const infoLowerBound = (dim, lo, hi) =>
  Math.ceil(Math.log(totalPoints(dim, lo, hi)) / Math.log(outcomes(dim).length));

export function randomPoint(dim, lo, hi, rand = Math.random) {
  const pool = [];
  for (let v = lo; v <= hi; v += 1) pool.push(v);
  const p = [];
  for (let i = 0; i < dim; i += 1) p.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
  return p;
}

export function filterCandidates(cands, guess, fb) {
  return cands.filter((c) => {
    const r = score(c, guess);
    return r.s === fb.s && r.b === fb.b;
  });
}

export const isConsistent = (guess, history) => history.every((h) => {
  const r = score(guess, h.guess);
  return r.s === h.fb.s && r.b === h.fb.b;
});

// 추측 하나가 후보를 판정별로 나눈 크기(큰 것부터)
export function partition(cands, guess) {
  const counts = new Map();
  for (const c of cands) {
    const k = fbKey(score(c, guess));
    counts.set(k, (counts.get(k) || 0) + 1);
  }
  return [...counts.entries()].map(([k, count]) => ({ s: Math.floor(k / 4), b: k % 4, count })).sort((a, b) => b.count - a.count);
}

// 미니맥스: 어떤 판정이 나와도 남는 후보 수의 최댓값이 가장 작은 추측. 계산량이 크면 추측 풀을 표본으로 줄인다.
export function bestGuess(cands, pool = cands, { budget = 400000, rand = Math.random } = {}) {
  if (!cands.length) return null;
  if (cands.length === 1) return { guess: cands[0], worst: 1, isCandidate: true };
  let options = pool;
  const maxPool = Math.max(30, Math.floor(budget / cands.length));
  if (options.length > maxPool) {
    const copy = options.slice();
    for (let i = 0; i < maxPool; i += 1) {
      const j = i + Math.floor(rand() * (copy.length - i));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    options = copy.slice(0, maxPool);
  }
  const candSet = new Set(cands.map(pointKey));
  let best = null;
  for (const g of options) {
    const worst = partition(cands, g)[0].count;
    const isCandidate = candSet.has(pointKey(g));
    if (!best || worst < best.worst || (worst === best.worst && isCandidate && !best.isCandidate)) {
      best = { guess: g, worst, isCandidate };
    }
  }
  return best;
}

// 판정의 기하적 의미. 성분을 바꾸는 것은 좌표축을 맞바꾸는 대칭이동·회전과 같다.
export function meaning(fb, dim) {
  const { s, b } = fb;
  if (s === dim) return "홈런! 숨긴 점과 일치합니다.";
  if (dim === 2) {
    if (b === 2) return "두 성분이 맞바뀌었습니다. 정답은 이 점을 직선 y = x에 대해 대칭이동한 점입니다.";
    if (s === 1) return "한 성분은 제자리에서 일치합니다. 정답은 이 점을 지나는 가로줄 또는 세로줄 위에 있습니다.";
    if (b === 1) return "한 값은 정답에 있지만 다른 축에 있습니다. 이 점을 y = x에 대칭이동한 점과 가로줄이나 세로줄을 공유합니다.";
    return "아웃: 두 값 모두 정답의 성분이 아닙니다.";
  }
  if (b === 3) return "세 성분이 순환했습니다. 정답은 이 점을 직선 x = y = z를 축으로 120° 또는 240° 회전한 점입니다.";
  if (s === 1 && b === 2) return "두 성분이 맞바뀌었습니다. 정답은 이 점을 평면 x = y, y = z, z = x 중 하나에 대해 대칭이동한 점입니다.";
  if (s === 2) return "두 성분이 제자리에서 일치합니다. 정답은 이 점을 지나고 한 좌표축에 평행한 직선 위에 있습니다.";
  if (s === 1) return "한 성분이 제자리에서 일치합니다. 정답은 이 점을 지나고 한 좌표평면에 평행한 평면 위에 있습니다.";
  if (s + b === 0) return "아웃: 세 값 모두 정답의 성분이 아닙니다.";
  return `값 ${s + b}개가 정답에 있지만 모두 다른 축에 있습니다.`;
}

export const fbLabel = (fb, dim) => (fb.s === dim ? "홈런" : fb.s + fb.b === 0 ? "아웃" : `${fb.s}S ${fb.b}B`);
export const formatPoint = (p) => `(${p.map((v) => (v < 0 ? `−${-v}` : v)).join(", ")})`;
