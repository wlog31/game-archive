// 캔트 스탑 컴퓨터 플레이어.
// 쉬움: 무작위 조합, 대충 멈춤
// 보통: '28의 법칙'(가운데 길은 1점, 바깥으로 갈수록 점수가 커짐)으로 이번 턴의 위험을 세어 28점이 넘으면 멈춤
// 어려움: 1296가지 주사위 결과를 모두 따져 실패 확률과 기대 전진량을 비교해 결정

import { HEIGHTS, bustChance, applyOption, claimedCount, posOf, runnerCols, toppedCols, ALL_ROLLS, optionsFor } from "./engine.js";

const colWeight = (col) => Math.abs(7 - col) + 1;

// 이번 턴에 오른 만큼의 가치(정상까지의 비율로 환산, 정상 도달은 보너스)
function turnValue(game, runners = game.runners) {
  let value = 0;
  for (const col of Object.keys(runners).map(Number)) {
    const base = game.markers[game.turn][col];
    const steps = runners[col] - base;
    // 정상에 가까운 칸일수록 한 칸의 가치가 크다.
    for (let s = 1; s <= steps; s += 1) value += (1 + (base + s) / HEIGHTS[col]) / HEIGHTS[col];
    if (runners[col] >= HEIGHTS[col]) value += 0.6;
  }
  return value;
}

function ruleOf28(game) {
  let score = 0;
  const cols = runnerCols(game);
  for (const col of cols) {
    const steps = game.runners[col] - game.markers[game.turn][col];
    score += colWeight(col) * (steps + 1); // 등반자를 처음 놓을 때 한 번 더 센다.
  }
  if (cols.length === 3) {
    if (cols.every((c) => c % 2 === 1)) score += 2;
    if (cols.every((c) => c % 2 === 0)) score -= 2;
    if (cols.every((c) => c >= 7) || cols.every((c) => c <= 7)) score += 4;
  }
  return score;
}

function chooseEasy(game, rng) {
  return Math.floor(rng() * game.options.length);
}

function chooseNormal(game) {
  let best = 0;
  let bestScore = -Infinity;
  game.options.forEach((option, i) => {
    const runners = applyOption(game, option);
    const fresh = Object.keys(runners).length - runnerCols(game).length;
    const score = turnValue(game, runners) - 0.12 * fresh;
    if (score > bestScore) { bestScore = score; best = i; }
  });
  return best;
}

function chooseHard(game) {
  let best = 0;
  let bestScore = -Infinity;
  game.options.forEach((option, i) => {
    const runners = applyOption(game, option);
    const value = turnValue(game, runners);
    const risk = bustChance(game, runners);
    const score = value * (1 - 0.5 * risk) + 0.05 * option.sums.length;
    if (score > bestScore) { bestScore = score; best = i; }
  });
  return best;
}

export function chooseOption(game, level = "normal", rng = Math.random) {
  if (!game.options.length) return null;
  if (level === "easy") return chooseEasy(game, rng);
  if (level === "hard") return chooseHard(game);
  return chooseNormal(game);
}

// 한 번 더 굴렸을 때 평균적으로 얼마나 더 오를 수 있는지(실패하지 않은 경우만)
function expectedGain(game) {
  const now = turnValue(game);
  let total = 0;
  let ok = 0;
  // 1296가지를 모두 보되, 같은 주사위 구성(순서만 다른 것)은 캐시한다.
  const cache = new Map();
  for (const dice of ALL_ROLLS) {
    const key = dice.slice().sort().join("");
    let gain = cache.get(key);
    if (gain === undefined) {
      const options = optionsFor(game, dice);
      gain = options.length ? Math.max(...options.map((o) => turnValue(game, applyOption(game, o)) - now)) : null;
      cache.set(key, gain);
    }
    if (gain !== null) { total += gain; ok += 1; }
  }
  return ok ? total / ok : 0;
}

export function shouldStop(game, level = "normal", rng = Math.random) {
  const cols = runnerCols(game);
  if (!cols.length) return false;
  const tops = toppedCols(game).length;
  if (level === "easy") {
    if (tops && rng() < 0.6) return true;
    return rng() < 0.3;
  }
  if (level === "hard") {
    const p = bustChance(game);
    if (p === 0) return false;
    const atRisk = turnValue(game);
    // 상대가 곧 이길 것 같으면 더 과감하게 굴린다.
    const danger = game.players.some((_, q) => q !== game.turn && claimedCount(game, q) >= 2);
    const boldness = danger ? 1.35 : 1;
    return (1 - p) * expectedGain(game) * boldness < p * atRisk;
  }
  if (tops) return true;
  return ruleOf28(game) >= 28;
}

// 등반로를 고를 때 참고할 수 있는 정보(테스트용)
export const _internal = { turnValue, ruleOf28, expectedGain, posOf };
