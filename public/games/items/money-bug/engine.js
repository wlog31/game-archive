import { START, SLOTS, MAX_STEPS, moveBug, canEscape } from './board.js';

export const CATALOG = [{ grade: '중학교 1학년', subject: '수학', unit: '일차방정식', create(random) {
  const answer = Math.floor(random() * 19) - 9;
  const a = 2 + Math.floor(random() * 8);
  const b = 1 + Math.floor(random() * 15);
  return { prompt: `${a}x + ${b} = ${a * answer + b}일 때, x의 값은?`, answer: String(answer), hint: `양변에서 ${b}을 뺀 다음, 양변을 ${a}으로 나누어 보세요.` };
} }];

export function createRound(filters = {}, random = Math.random) {
  const pool = CATALOG.filter(item => ['grade', 'subject', 'unit'].every(key => !filters[key] || item[key] === filters[key]));
  if (!pool.length) throw new Error('선택한 범위에 문제가 없습니다.');
  const questions = Object.fromEntries(SLOTS.map(edge => {
    const source = pool[Math.floor(random() * pool.length)];
    return [edge.key, { ...source.create(random), grade: source.grade, subject: source.subject, unit: source.unit }];
  }));
  return { phase: 'bet', questions, walls: [], hints: [], attempts: 0, position: { ...START }, angle: random() * Math.PI * 2, path: [{ ...START }], steps: 0, target: 0, bet: 1, result: null };
}

export function createGame(mode = 'multi', filters = {}, random = Math.random) {
  return { mode, filters, coins: 10, hintsUsed: 0, number: 1, history: [], round: createRound(filters, random) };
}

export function matchesAnswer(input, answer) {
  const normalized = input.normalize('NFKC').trim().replaceAll('−', '-');
  return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized) && Number(normalized) === Number(answer);
}

// All balance changes pass through this transition, including repeated UI events.
export function transition(game, action, random = Math.random) {
  const next = structuredClone(game), r = next.round;
  switch (action.type) {
    case 'bet':
      if (r.phase !== 'bet' || !Number.isInteger(action.amount) || action.amount < 1 || action.amount > next.coins || !Number.isInteger(action.target) || action.target < 0 || action.target > 5) return game;
      r.target = action.target; r.bet = action.amount; next.coins -= r.bet; r.phase = 'build'; break;
    case 'answer': {
      if (r.phase !== 'build' || !r.questions[action.key] || r.walls.includes(action.key) || r.walls.length >= 4 || next.coins < 1 || !canEscape([...r.walls, action.key])) return game;
      r.attempts++;
      if (matchesAnswer(action.answer, r.questions[action.key].answer)) { r.walls.push(action.key); next.coins--; }
      break;
    }
    case 'hint':
      if (r.phase !== 'build' || !r.questions[action.key] || r.hints.includes(action.key) || r.walls.includes(action.key) || next.hintsUsed >= 3 || next.coins < 1) return game;
      r.hints.push(action.key); next.hintsUsed++; next.coins--; break;
    case 'start':
      if (r.phase !== 'build') return game;
      r.phase = 'running'; break;
    case 'tick': {
      if (r.phase !== 'running') return game;
      const exit = moveBug(r, random);
      if (exit >= 0 || r.steps >= MAX_STEPS) {
        const payout = exit < 0 ? r.bet : exit === r.target ? r.bet * 3 : 0;
        next.coins += payout; r.phase = 'result';
        r.result = { number: next.number, exit, target: r.target, bet: r.bet, payout, coins: next.coins, walls: r.walls.length, attempts: r.attempts, correct: r.walls.length };
        next.history.push(r.result);
      }
      break;
    }
    case 'next':
      if (r.phase !== 'result' || isFinished(next)) return game;
      next.number++; next.round = createRound(next.filters, random); break;
    default: return game;
  }
  return next;
}
export function isFinished(game) { return game.round.phase === 'result' && (game.mode === 'single' || game.number >= 5 || game.coins === 0); }
