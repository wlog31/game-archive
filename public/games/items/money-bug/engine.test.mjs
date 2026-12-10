import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, transition, matchesAnswer, isFinished } from './engine.js';
import { START, SLOTS, EXITS, MAX_STEPS, canEscape, moveBug, obstacles, overlaps, exitAt } from './board.js';

test('short answers accept signed numbers but reject empty or executable input', () => {
  for (const value of ['-3', ' −3 ', '－３', '-3.0']) assert.ok(matchesAnswer(value, '-3'));
  for (const value of ['', ' ', '0x0', '1-1', 'Infinity']) assert.equal(matchesAnswer(value, '0'), false);
});

test('bet and installation are charged once, wrong answers cost nothing', () => {
  let game = createGame();
  game = transition(game, { type: 'bet', amount: 2, target: 0 });
  assert.equal(game.coins, 8);
  assert.equal(transition(game, { type: 'bet', amount: 2, target: 0 }), game);
  const key = 'wall-1';
  game = transition(game, { type: 'answer', key, answer: 'wrong' });
  assert.equal(game.coins, 8);
  game = transition(game, { type: 'answer', key, answer: game.round.questions[key].answer });
  assert.equal(game.coins, 7);
  assert.equal(transition(game, { type: 'answer', key, answer: game.round.questions[key].answer }), game);
});

test('installation limit and geometric escape check', () => {
  let game = transition(createGame(), { type: 'bet', amount: 1, target: 0 });
  for (const slot of SLOTS.slice(0, 5)) {
    game = transition(game, { type: 'answer', key: slot.key, answer: game.round.questions[slot.key].answer });
  }
  assert.equal(game.round.walls.length, 4);
  assert.ok(canEscape(game.round.walls));
});

test('hint limit persists into subsequent rounds and repeat hint is free of changes', () => {
  let game = transition(createGame(), { type: 'bet', amount: 1, target: 0 });
  for (const key of ['wall-1', 'wall-2', 'wall-3']) game = transition(game, { type: 'hint', key });
  assert.equal(game.hintsUsed, 3);
  assert.equal(game.coins, 6);
  assert.equal(transition(game, { type: 'hint', key: 'wall-1' }), game);
  assert.equal(transition(game, { type: 'hint', key: 'wall-4' }), game);
  game.round.phase = 'result';
  game = transition(game, { type: 'next' });
  assert.equal(game.hintsUsed, 3);
  assert.equal(game.round.walls.length, 0);
});

test('win, loss, timeout and all-in settle exactly once', () => {
  for (const [target, position, steps, expected] of [[0, { x: 18.2, y: 17 }, 0, 30], [1, { x: 18.2, y: 17 }, 0, 0], [0, START, MAX_STEPS - 1, 10]]) {
    let game = transition(createGame(), { type: 'bet', amount: 10, target });
    game = transition(game, { type: 'start' });
    game.round.position = position; game.round.angle = Math.PI; game.round.steps = steps;
    game = transition(game, { type: 'tick' }, () => 0.5);
    assert.equal(game.coins, expected);
    assert.equal(game.round.phase, 'result');
    assert.equal(game.history.length, 1);
    assert.equal(transition(game, { type: 'tick' }), game);
    if (expected === 0) assert.ok(isFinished(game));
  }
});

test('single mode and fifth round finish and cannot advance', () => {
  for (const mode of ['single', 'multi']) {
    const game = createGame(mode); game.round.phase = 'result';
    if (mode === 'multi') game.number = 5;
    assert.ok(isFinished(game));
    assert.equal(transition(game, { type: 'next' }), game);
  }
});

test('six exits match the visible left and right pockets', () => {
  EXITS.forEach((exit, index) => {
    assert.equal(exitAt(exit.side === 'left' ? 17 : 83, (exit.top + exit.bottom) / 2), index);
  });
  assert.equal(exitAt(17, 33), -1);
  assert.equal(exitAt(50, 50), -1);
});

test('continuous motion does not penetrate fixed or installed obstacles', () => {
  const round = createGame().round;
  round.walls = SLOTS.slice(0, 4).map(slot => slot.key);
  const barriers = obstacles(round.walls);
  let seed = 42;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let index = 0; index < 5000; index++) {
    if (moveBug(round, random) >= 0) round.position = { ...START };
    assert.ok(!barriers.some(wall => overlaps(round.position.x, round.position.y, wall)));
    assert.ok(round.position.y >= 4.4 && round.position.y <= 95.6);
  }
});
