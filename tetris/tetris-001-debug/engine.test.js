'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { Game, WIDTH, HEIGHT } = require('./engine');

const newGame = () => new Game(() => 0.999); // Preserve the bag's initial order.
const occupied = grid => grid.flat().filter(Boolean);

test('the board is 10 by 20 and each bag contains all seven pieces', () => {
  const game = newGame();
  assert.equal(HEIGHT, 20);
  assert.equal(WIDTH, 10);
  assert.equal(game.board.length, HEIGHT);
  assert.ok(game.board.every(row => row.length === WIDTH));
  for (let bag = 0; bag < 2; bag++) {
    const seen = [];
    for (let i = 0; i < 7; i++) {
      seen.push(game.active.type);
      assert.equal(occupied(game.grid()).length, 4);
      assert.equal(occupied(game.board).length, 0);
      game.spawn();
    }
    assert.equal(seen.sort().join(''), 'IJLOSTZ');
  }
});

test('movement stops at walls and settled blocks', () => {
  const game = newGame();
  while (game.move(-1)) {}
  assert.equal(game.active.x, 0);
  game.board[1][4] = 'T';
  assert.equal(game.move(1), false);
  game.board[1][4] = null;
  while (game.move(1)) {}
  assert.equal(game.active.x, WIDTH - 4);
});

test('rotation changes orientation and rejects blocked placements', () => {
  const game = newGame();
  assert.equal(game.rotate(), true);
  assert.deepEqual([...game.cells(game.active)], [[5, 0], [5, 1], [5, 2], [5, 3]]);
  assert.equal(game.rotate(), true);
  game.board[0].fill('T');
  const before = game.active;
  assert.equal(game.rotate(), false);
  assert.equal(game.active, before);
});

test('gravity advances one row at a time, then locks and spawns', () => {
  const game = newGame();
  game.tick();
  assert.equal(game.active.y, 1);
  for (let i = 1; i < HEIGHT - 2; i++) game.tick();
  assert.equal(game.active.y, HEIGHT - 2);
  assert.equal(occupied(game.board).length, 0);
  game.tick();
  assert.deepEqual(game.board[HEIGHT - 1].slice(3, 7), ['I', 'I', 'I', 'I']);
  assert.equal(game.active.type, 'J');
});

test('hard drop stops above a settled block', () => {
  const game = newGame();
  game.board[HEIGHT - 1][4] = 'T';
  game.hardDrop();
  assert.deepEqual(game.board[HEIGHT - 2].slice(3, 7), ['I', 'I', 'I', 'I']);
  assert.equal(game.board[HEIGHT - 1][4], 'T');
});

test('clearing four lines shifts the remaining rows and updates the score', () => {
  const game = newGame();
  game.rotate();
  for (let y = HEIGHT - 4; y < HEIGHT; y++) {
    game.board[y].fill('J');
    game.board[y][5] = null;
  }
  game.board[HEIGHT - 5][0] = 'Z';
  game.hardDrop();
  assert.equal(game.lines, 4);
  assert.equal(game.score, 800);
  assert.equal(game.board[HEIGHT - 1][0], 'Z');
  assert.deepEqual(occupied(game.board), ['Z']);
  assert.equal(game.active.type, 'J');
});

test('a blocked spawn ends the game and further inputs do nothing', () => {
  const game = newGame();
  game.board[0][3] = 'T'; // Blocks J, but not the initial horizontal I.
  game.hardDrop();
  assert.equal(game.gameOver, true);
  assert.equal(game.active, null);
  const before = game.grid();
  assert.equal(game.move(1), false);
  assert.equal(game.rotate(), false);
  game.tick();
  game.hardDrop();
  assert.deepEqual(game.grid(), before);
});
