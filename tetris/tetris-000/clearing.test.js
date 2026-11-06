'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { clearRows, tick, hardDrop } = require('./gravity');
const { WIDTH, HEIGHT, render } = require('./render');

const emptyBoard = () => Array.from({ length: HEIGHT }, () => Array(WIDTH).fill(0));

test('clearing separated full rows preserves order and shifts blocks downward', () => {
  const board = emptyBoard();
  board[16][0] = 1;
  board[17].fill(1);
  board[18][1] = 1;
  board[19].fill(1);
  assert.equal(clearRows(board), 2);
  assert.equal(board.length, HEIGHT);
  assert.equal(board[18][0], 1);
  assert.equal(board[19][1], 1);
  assert.equal(board.flat().filter(Boolean).length, 2);
  assert.ok(board.slice(0, 18).every(row => row.every(cell => cell === 0)));
  board[0][0] = 1;
  assert.equal(board[1][0], 0, 'new empty rows are independent');
});

for (const [count, score] of [[1, 100], [2, 300], [3, 500], [4, 800]]) {
  test(`locking clears ${count} rows and awards ${score} points`, () => {
    const board = emptyBoard();
    for (let y = HEIGHT - count; y < HEIGHT; y++) {
      board[y].fill(1);
      board[y][4] = 0;
    }
    const piece = { type: 'I', shape: [[1], [1], [1], [1]], x: 4, y: 0 };
    const stats = { score: 50, lines: 5 };
    const next = hardDrop(board, piece, () => 0, stats);
    assert.ok(next);
    assert.deepEqual(stats, { score: 50 + score, lines: 5 + count });
    assert.equal(board.flat().filter(Boolean).length, 4 - count);
    assert.equal(render(board, stats.score, next, stats.lines).split('\r\n').length, 24);
  });
}

test('falling and locking without clears do not change totals', () => {
  const board = emptyBoard();
  const piece = { shape: [[1, 1], [1, 1]], x: 4, y: 0 };
  const stats = { score: 100, lines: 1 };
  tick(board, piece, () => 0, stats);
  assert.deepEqual(stats, { score: 100, lines: 1 });
  hardDrop(board, piece, () => 0, stats);
  assert.deepEqual(stats, { score: 100, lines: 1 });
});
