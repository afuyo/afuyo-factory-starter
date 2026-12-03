'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createGame, move, rotate, tick, softDrop, hardDrop } = require('./game');

const sequence = (...pieces) => () => pieces.shift();

test('all seven tetrominoes spawn centered at the top of an empty 10×20 board', () => {
  for (const [type, width] of Object.entries({ I: 4, J: 3, L: 3, O: 2, S: 3, T: 3, Z: 3 })) {
    const game = createGame(sequence(type));
    assert.equal(game.board.length, 20);
    assert.ok(game.board.every(row => row.length === 10 && row.every(cell => cell === null)));
    assert.equal(game.active.type, type);
    assert.equal(game.active.shape[0].length, width);
    assert.equal(game.active.shape.flat().filter(Boolean).length, 4);
    assert.equal(game.active.x, Math.floor((10 - width) / 2));
    assert.equal(game.active.y, 0);
    assert.equal(game.score, 0);
    assert.equal(game.gameOver, false);
  }
});

test('horizontal movement stops at both walls and at locked blocks', () => {
  const game = createGame(sequence('O'));
  for (let i = 0; i < 4; i++) assert.equal(move(game, -1), true);
  assert.equal(move(game, -1), false);
  assert.equal(game.active.x, 0);
  game.board[1][2] = 'T';
  assert.equal(move(game, 1), false);
  assert.equal(game.active.x, 0);
  game.board[1][2] = null;
  for (let i = 0; i < 8; i++) assert.equal(move(game, 1), true);
  assert.equal(move(game, 1), false);
  assert.equal(game.active.x, 8);
});

test('gravity and soft drop move one row; a blocked tick locks and spawns', () => {
  const game = createGame(sequence('O', 'T'));
  game.board[4][4] = 'J';
  tick(game);
  assert.equal(game.active.y, 1);
  softDrop(game);
  assert.equal(game.active.y, 2);
  assert.equal(game.board[2][4], null);
  tick(game);
  assert.deepEqual(game.board[2].slice(4, 6), ['O', 'O']);
  assert.deepEqual(game.board[3].slice(4, 6), ['O', 'O']);
  assert.equal(game.board[4][4], 'J');
  assert.equal(game.active.type, 'T');
  assert.equal(game.active.y, 0);
});

test('rotation is clockwise and rejects stack, wall, and floor collisions', () => {
  const game = createGame(sequence('T'));
  const initial = game.active.shape;
  game.board[2][3] = 'O';
  assert.equal(rotate(game), false);
  assert.deepEqual(game.active.shape, initial);
  game.board[2][3] = null;
  assert.equal(rotate(game), true);
  assert.deepEqual(game.active.shape, [[1, 0], [1, 1], [1, 0]]);
  for (let i = 0; i < 5; i++) assert.equal(move(game, 1), true);
  assert.equal(rotate(game), false);
  assert.deepEqual(game.active.shape, [[1, 0], [1, 1], [1, 0]]);
  assert.equal(move(game, -1), true);
  for (let i = 0; i < 3; i++) assert.equal(rotate(game), true);
  assert.deepEqual(game.active.shape, initial);
  for (let i = 0; i < 18; i++) tick(game);
  assert.equal(rotate(game), false);
  assert.deepEqual(game.active.shape, initial);
});

test('hard drop locks immediately on the stack or floor', () => {
  const game = createGame(sequence('O', 'I', 'J'));
  game.board[15][4] = 'T';
  hardDrop(game);
  assert.deepEqual(game.board[13].slice(4, 6), ['O', 'O']);
  assert.deepEqual(game.board[14].slice(4, 6), ['O', 'O']);
  assert.equal(game.board[15][4], 'T');
  assert.equal(game.active.type, 'I');
  for (let i = 0; i < 3; i++) move(game, 1);
  hardDrop(game);
  assert.deepEqual(game.board[19].slice(6), ['I', 'I', 'I', 'I']);
  assert.equal(game.active.type, 'J');
  assert.equal(game.score, 0);
});

test('clears rows together, shifts surviving blocks down, and accumulates score', () => {
  const game = createGame(sequence('I', 'I', 'O'));
  const fillExceptColumn3 = row => row.fill('J').fill(null, 3, 4);
  fillExceptColumn3(game.board[19]);
  rotate(game);
  hardDrop(game);
  assert.equal(game.score, 100);
  assert.equal(game.board[19][3], 'I');
  assert.equal(game.board[19].filter(Boolean).length, 1);

  // Clear the board, then set up a four-line clear with a surviving block above it.
  for (const row of game.board) row.fill(null);
  game.board[15][0] = 'T';
  for (let y = 16; y < 20; y++) fillExceptColumn3(game.board[y]);
  rotate(game);
  hardDrop(game);
  assert.equal(game.score, 900);
  assert.equal(game.board.length, 20);
  assert.ok(game.board.slice(0, 19).every(row => row.every(cell => cell === null)));
  assert.deepEqual(game.board[19], ['T', ...Array(9).fill(null)]);
});

test('two- and three-line clears award 300 and 500 points respectively', () => {
  for (const [lineCount, points] of [[2, 300], [3, 500]]) {
    const game = createGame(sequence('I', 'O'));
    for (const row of game.board.slice(-lineCount)) row.fill('J').fill(null, 3, 4);
    assert.equal(rotate(game), true);
    hardDrop(game);
    assert.equal(game.score, points);
    assert.equal(game.board.length, 20);
    assert.equal(game.board.flat().filter(cell => cell === 'I').length, 4 - lineCount);
    assert.ok(game.board.every(row => row.every(cell => cell === null || cell === 'I')));
  }
});

test('a completed top row clears before the next spawn checks for game over', () => {
  const game = createGame(sequence('I', 'O'));
  game.board[0].fill('J').fill(null, 3, 7);
  game.board[1][3] = 'J'; // Stops the I at the top without blocking the O.
  hardDrop(game);
  assert.ok(game.board[0].every(cell => cell === null));
  assert.equal(game.board[1][3], 'J');
  assert.equal(game.score, 100);
  assert.equal(game.gameOver, false);
  assert.equal(game.active.type, 'O');
  assert.equal(game.active.y, 0);
});

test('a blocked spawn ends the game and subsequent actions do nothing', () => {
  const game = createGame(sequence('I', 'O'));
  game.board[1][4] = 'J';
  hardDrop(game);
  assert.equal(game.gameOver, true);
  assert.equal(game.active, null);
  assert.equal(game.board[0][4], 'I');
  const board = game.board.map(row => [...row]);
  assert.equal(move(game, -1), false);
  assert.equal(rotate(game), false);
  tick(game);
  softDrop(game);
  hardDrop(game);
  assert.deepEqual(game.board, board);
  assert.equal(game.score, 0);
});
