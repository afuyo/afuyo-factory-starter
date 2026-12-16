'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { TetrisGame, TYPES } = require('../game');

function emptyBoard(width, height) {
  return Array.from({ length: height }, () => Array(width).fill(null));
}

test('a seven-piece bag contains every tetromino exactly once', () => {
  const game = new TetrisGame({ autoSpawn: false, random: () => 0 });
  const bag = Array.from({ length: 7 }, () => game.nextType()).sort();
  assert.deepEqual(bag, [...TYPES].sort());
});

test('movement is stopped by walls and occupied cells', () => {
  const game = new TetrisGame({ sequence: ['O'], width: 6, height: 6 });
  while (game.move(-1, 0)) {}
  assert.equal(game.move(-1, 0), false);

  const below = game.cells().find(([, y]) => y === 1);
  game.board[below[1] + 1][below[0]] = 'Z';
  assert.equal(game.move(0, 1), false);
});

test('rotation changes orientation while keeping the piece in bounds', () => {
  const game = new TetrisGame({ sequence: ['I'], width: 6, height: 8 });
  while (game.move(-1, 0)) {}
  assert.equal(game.rotate(), true);
  assert.equal(game.active.rotation, 1);
  assert.ok(game.cells().every(([x, y]) => x >= 0 && x < game.width && y < game.height));
});

test('gravity locks a piece when it reaches the floor and spawns the next one', () => {
  const game = new TetrisGame({ sequence: ['I', 'T'], width: 6, height: 4 });
  game.active = { type: 'I', rotation: 0, x: 1, y: 2 };

  const result = game.tick();

  assert.deepEqual(result, { moved: false, locked: true, cleared: 0 });
  assert.ok(game.board[3].slice(1, 5).every((cell) => cell === 'I'));
  assert.equal(game.active.type, 'T');
});

test('locking clears completed lines and awards line-clear score', () => {
  const board = emptyBoard(4, 4);
  board[3] = ['J', 'J', null, null];
  const game = new TetrisGame({
    sequence: ['I'], width: 4, height: 4, board, autoSpawn: false,
  });
  game.active = { type: 'O', rotation: 0, x: 1, y: 2 };

  const cleared = game.lock();

  assert.equal(cleared, 1);
  assert.equal(game.lines, 1);
  assert.equal(game.score, 100);
  assert.ok(game.board[0].every((cell) => cell === null));
});

test('the game ends when a new piece cannot spawn', () => {
  const board = emptyBoard(10, 20);
  board[0][4] = 'Z';

  const game = new TetrisGame({ sequence: ['O'], board });

  assert.equal(game.gameOver, true);
  assert.equal(game.active, null);
});

test('soft and hard drops award points for dropped rows', () => {
  const game = new TetrisGame({ sequence: ['O', 'I'], width: 6, height: 8 });
  assert.equal(game.softDrop(), true);
  assert.equal(game.score, 1);
  const distance = game.hardDrop();
  assert.ok(distance > 0);
  assert.equal(game.score, 1 + distance * 2);
});
