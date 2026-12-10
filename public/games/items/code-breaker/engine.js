// 코드 브레이커 엔진: 코드는 색 번호(0부터)의 배열이다.
// 피드백은 { black: 색과 위치가 모두 맞은 수, white: 색만 맞고 위치가 다른 수 }.

export const COLORS = [
  { name: "빨강", hex: "#e0453a" },
  { name: "노랑", hex: "#f4c430" },
  { name: "초록", hex: "#2e9e5b" },
  { name: "파랑", hex: "#2f6fd6" },
  { name: "흰색", hex: "#f7f5ef" },
  { name: "검정", hex: "#2a2d33" },
  { name: "주황", hex: "#f07f22" },
  { name: "보라", hex: "#8a4fc7" }
];

export const MIN_COLORS = 4;
export const MAX_COLORS = COLORS.length;
export const MIN_PEGS = 3;
export const MAX_PEGS = 5;

const countS = new Int32Array(MAX_COLORS);
const countG = new Int32Array(MAX_COLORS);

export function score(secret, guess) {
  countS.fill(0);
  countG.fill(0);
  let black = 0;
  for (let i = 0; i < secret.length; i += 1) {
    if (secret[i] === guess[i]) black += 1;
    else {
      countS[secret[i]] += 1;
      countG[guess[i]] += 1;
    }
  }
  let white = 0;
  for (let c = 0; c < MAX_COLORS; c += 1) white += Math.min(countS[c], countG[c]);
  return { black, white };
}

// 피드백을 작은 정수 하나로: black*8 + white (말 수 ≤ 5이므로 64 미만)
const fbIndex = (secret, guess) => {
  const { black, white } = score(secret, guess);
  return black * 8 + white;
};

export const sameFeedback = (a, b) => a.black === b.black && a.white === b.white;
export const codeKey = (code) => code.join("");
export const isWin = (fb, pegs) => fb.black === pegs;

export function totalCodes(colors, pegs, dup) {
  if (dup) return colors ** pegs;
  let n = 1;
  for (let i = 0; i < pegs; i += 1) n *= colors - i;
  return n;
}

export function allCodes(colors, pegs, dup) {
  const out = [];
  const total = colors ** pegs;
  for (let n = 0; n < total; n += 1) {
    const code = [];
    let x = n;
    for (let i = 0; i < pegs; i += 1) {
      code.unshift(x % colors);
      x = Math.floor(x / colors);
    }
    if (dup || new Set(code).size === pegs) out.push(code);
  }
  return out;
}

export function randomCode(colors, pegs, dup, rng = Math.random) {
  if (dup) return Array.from({ length: pegs }, () => Math.floor(rng() * colors));
  const pool = Array.from({ length: colors }, (_, i) => i);
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, pegs);
}

// 지금까지의 모든 (추측, 피드백)과 들어맞는 코드인가?
export const isConsistent = (code, history) => history.every(({ code: g, fb }) => sameFeedback(score(code, g), fb));
export const filterCandidates = (candidates, guess, fb) => candidates.filter((c) => sameFeedback(score(c, guess), fb));

// 피드백 가짓수: b + w ≤ p 인 (b, w) 중 (p−1, 1)은 불가능
export const feedbackOutcomes = (pegs) => ((pegs + 1) * (pegs + 2)) / 2 - 1;

// 정보 이론 하한: 한 번의 피드백은 최대 feedbackOutcomes 가지로만 갈라 놓으므로,
// 마지막 정답 추측까지 포함해 최소 ⌈log_k N⌉ 번은 필요하다(최악의 경우 기준의 대략적 하한).
export const infoLowerBound = (colors, pegs, dup) =>
  Math.max(1, Math.ceil(Math.log(totalCodes(colors, pegs, dup)) / Math.log(feedbackOutcomes(pegs))));

// 추측 g가 후보들을 피드백별로 나눈 무리의 크기
export function partition(candidates, guess) {
  const counts = new Map();
  for (const c of candidates) {
    const k = fbIndex(c, guess);
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  return [...counts.entries()].map(([k, n]) => ({ black: Math.floor(k / 8), white: k % 8, count: n })).sort((a, b) => b.count - a.count);
}

const buckets = new Int32Array(64);

function worstCase(candidates, guess) {
  buckets.fill(0);
  let worst = 0;
  for (const c of candidates) {
    const k = fbIndex(c, guess);
    buckets[k] += 1;
    if (buckets[k] > worst) worst = buckets[k];
  }
  return worst;
}

// 미니맥스(커누스 방식) 추측: 어떤 피드백이 나와도 남는 후보 수의 최댓값이 가장 작은 추측.
// 동점이면 후보 중에 있는 코드를 고른다(맞힐 가능성이 생기므로). 계산량이 limit을 넘으면 추측 범위를 줄인다.
export function bestGuess(candidates, pool, { limit = 2_500_000, rng = Math.random } = {}) {
  if (!candidates.length) return null;
  if (candidates.length <= 2) return { code: candidates[0], worst: 1 };
  let guesses = pool;
  if (candidates.length * pool.length > limit) {
    if (candidates.length * candidates.length <= limit) guesses = candidates;
    else {
      const k = Math.max(8, Math.floor(limit / candidates.length));
      guesses = Array.from({ length: k }, () => candidates[Math.floor(rng() * candidates.length)]);
    }
  }
  const candKeys = new Set(candidates.map(codeKey));
  let best = null;
  let bestWorst = Infinity;
  let bestIsCand = false;
  for (const g of guesses) {
    const worst = worstCase(candidates, g);
    const isCand = candKeys.has(codeKey(g));
    if (worst < bestWorst || (worst === bestWorst && isCand && !bestIsCand)) {
      best = g;
      bestWorst = worst;
      bestIsCand = isCand;
    }
  }
  return { code: best, worst: bestWorst, isCandidate: bestIsCand };
}
