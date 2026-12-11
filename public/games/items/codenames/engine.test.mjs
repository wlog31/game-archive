import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame, giveClue, guess, endTurn, remaining, WORDS} from './engine.js';

const start = () => createGame({first: 'red'});
const clue = game => giveClue(game, '연상힌트', 2);
const pick = (game, role) => game.cards.findIndex(card => !card.revealed && card.role === role);

test('25 unique Korean words with 9/8 agents, 7 civilians and one assassin', () => {
  for (const first of ['red', 'blue', 'random']) {
    const game = createGame({first});
    assert.equal(game.cards.length, 25);
    assert.equal(new Set(game.cards.map(card => card.word)).size, 25);
    assert.equal(remaining(game, game.first), 9);
    assert.equal(remaining(game, game.first === 'red' ? 'blue' : 'red'), 8);
    assert.equal(game.cards.filter(card => card.role === 'neutral').length, 7);
    assert.equal(game.cards.filter(card => card.role === 'assassin').length, 1);
    assert.ok(game.cards.every(card => WORDS.includes(card.word) && !card.revealed));
  }
});
test('clues validate phase, count, word form, case and unrevealed substrings', () => {
  const game = start();
  for (const word of ['', '두 단어', '힌트1', '<script>', '가'.repeat(21), null, game.cards[0].word, game.cards[0].word + '들']) {
    assert.throws(() => giveClue(game, word, 1));
  }
  for (const n of [-1, 10, NaN, 1.5, '2']) assert.throws(() => giveClue(game, '연상힌트', n));
  assert.throws(() => guess(game, 0));
  assert.throws(() => giveClue(clue(game), '새힌트', 1));
  const custom = {...game, cards: [{word: 'Apple', role: 'red', revealed: false}]};
  assert.throws(() => giveClue(custom, 'ＡＰＰＬＥ', 1));
  assert.equal(giveClue(game, '  연상힌트  ', 1).clue.word, '연상힌트');
});
test('one mandatory guess, own agents continue, optional pass changes team', () => {
  const initial = clue(start());
  assert.throws(() => endTurn(initial));
  const next = guess(initial, pick(initial, 'red'));
  assert.equal(next.turn, 'red'); assert.equal(next.left, 2); assert.equal(next.guesses, 1);
  assert.equal(initial.cards.filter(card => card.revealed).length, 0);
  assert.throws(() => guess(next, pick(initial, 'red')));
  const passed = endTurn(next);
  assert.equal(passed.phase, 'clue'); assert.equal(passed.turn, 'blue');
  assert.equal(passed.round, 2); assert.equal(passed.clue, null);
});
test('number plus one guesses are allowed and then the turn ends', () => {
  let game = giveClue(start(), '연상힌트', 1);
  game = guess(game, pick(game, 'red'));
  assert.equal(game.left, 1); assert.equal(game.turn, 'red');
  game = guess(game, pick(game, 'red'));
  assert.equal(game.phase, 'clue'); assert.equal(game.turn, 'blue');
});
test('civilian and opponent guesses end the turn; assassin immediately loses', () => {
  for (const role of ['neutral', 'blue', 'assassin']) {
    const game = clue(start()); const next = guess(game, pick(game, role));
    assert.equal(next.phase, role === 'assassin' ? 'over' : 'clue');
    assert.equal(next.winner, role === 'assassin' ? 'blue' : null);
    assert.equal(next.history.at(-1).role, role);
    if (role !== 'assassin') assert.equal(next.turn, 'blue');
  }
});
test('finding the final agent wins even on the opponent turn and forbids later moves', () => {
  for (const role of ['red', 'blue']) {
    let game = start(); const final = pick(game, role);
    game = {...game, cards: game.cards.map((card, i) => ({...card, revealed: card.role === role && i !== final}))};
    game = guess(clue(game), final);
    assert.equal(game.winner, role); assert.equal(game.reason, 'agents');
    assert.equal(remaining(game, role), 0);
    assert.throws(() => guess(game, pick(game, 'neutral')));
    assert.throws(() => endTurn(game));
    assert.throws(() => giveClue(game, '새힌트', 1));
  }
});
test('zero clue permits more than one extra guess; invalid indices do not alter state', () => {
  let game = giveClue(start(), '연상힌트', 0);
  for (let i = 0; i < 4; i++) game = guess(game, pick(game, 'red'));
  assert.equal(game.phase, 'guess'); assert.equal(game.turn, 'red'); assert.equal(game.guesses, 4);
  for (const i of [-1, 25, 0.5, '0', NaN]) assert.throws(() => guess(game, i));
  assert.equal(remaining(game, 'red'), 5);
});
