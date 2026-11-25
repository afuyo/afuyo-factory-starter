'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Game, WIDTH, HEIGHT } = require('./engine');

const newGame = () => new Game(() => 0);

function withSquare() {
  const game = newGame();
  game.bag = ['O'];
  game.spawn();
  return game;
}

test('starts on an empty 10×20 board and deals each tetromino once per bag', () => {
  const game = newGame();
  assert.equal(game.board.length, 20);
  assert.ok(game.board.every(row => row.length === 10 && row.every(cell => cell === null)));
  for (let bag = 0; bag < 2; bag++) {
    const types = [];
    for (let i = 0; i < 7; i++) {
      types.push(game.active.type);
      assert.equal(game.activeCells().length, 4);
      game.spawn();
    }
    assert.equal(types.sort().join(''), 'IJLOSTZ');
  }
});

test('movement stops at walls and locked cells', () => {
  const game = withSquare();
  game.board[0][3] = 'I';
  assert.equal(game.move(-1), false);
  while (game.move(1)) {}
  assert.equal(game.move(1), false);
  assert.equal(Math.max(...game.activeCells().map(([x]) => x)), WIDTH - 1);
});

test('clockwise rotation changes orientation and four turns restore it', () => {
  const game = newGame();
  game.bag = ['T'];
  game.spawn();
  const before = game.activeCells();
  assert.equal(game.rotate(), true);
  assert.deepEqual(game.active.shape, ['.T.', '.TT', '.T.']);
  for (let i = 0; i < 3; i++) assert.equal(game.rotate(), true);
  assert.deepEqual(game.activeCells(), before);
});

test('gravity moves without scoring, soft drop scores, and a blocked tick locks', () => {
  const game = withSquare();
  game.bag = ['O'];
  game.board[4][4] = 'I';
  assert.equal(game.tick(), true);
  assert.equal(game.active.y, 1);
  assert.equal(game.score, 0);
  assert.equal(game.softDrop(), true);
  assert.equal(game.active.y, 2);
  assert.equal(game.tick(), false);
  assert.equal(game.board[3][4], 'O');
  assert.equal(game.active.y, 0);
  assert.equal(game.score, 1);
});

test('hard drop locks, clears two rows, shifts the stack, and awards points', () => {
  const game = withSquare();
  for (const row of game.board.slice(-2)) {
    row.fill('T');
    row[4] = row[5] = null;
  }
  game.board[HEIGHT - 3][0] = 'J';
  assert.equal(game.hardDrop(), 18);
  assert.equal(game.lines, 2);
  assert.equal(game.score, 336);
  assert.equal(game.board.length, HEIGHT);
  assert.equal(game.board[HEIGHT - 1][0], 'J');
  assert.ok(game.board[0].every(cell => cell === null));
});

test('a blocked spawn ends play and subsequent inputs do not change the board', () => {
  const game = withSquare();
  game.bag = ['O'];
  game.board[2][4] = 'I';
  assert.equal(game.hardDrop(), 0);
  assert.equal(game.gameOver, true);
  assert.deepEqual(game.activeCells(), []);
  const snapshot = JSON.stringify(game.board);
  assert.equal(game.move(1), false);
  assert.equal(game.rotate(), false);
  assert.equal(game.tick(), false);
  assert.equal(game.softDrop(), false);
  assert.equal(game.hardDrop(), 0);
  assert.equal(JSON.stringify(game.board), snapshot);
});
