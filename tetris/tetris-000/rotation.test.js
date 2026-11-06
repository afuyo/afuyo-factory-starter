'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnPiece } = require('./pieces');
const { rotatePiece, canPlace } = require('./movement');
const { WIDTH, HEIGHT, render } = require('./render');

const emptyBoard = () => Array.from({ length: HEIGHT }, () => Array(WIDTH).fill(0));

test('all seven pieces rotate four times back to their original shape', () => {
  for (let i = 0; i < 7; i++) {
    const board = emptyBoard();
    const piece = spawnPiece(WIDTH, () => (i + 0.5) / 7);
    const original = structuredClone(piece);
    for (let turn = 0; turn < 4; turn++) {
      assert.equal(rotatePiece(board, piece), true);
      assert.equal(canPlace(board, piece), true);
      assert.equal(piece.shape.flat().filter(Boolean).length, 4);
      assert.equal(render(board, 0, piece).split('\r\n').length, 24);
    }
    assert.deepEqual(piece, original);
    assert.deepEqual(board, emptyBoard());
  }
});

test('rotation is clockwise', () => {
  const piece = spawnPiece(WIDTH, () => 2.5 / 7); // T
  assert.equal(rotatePiece(emptyBoard(), piece), true);
  assert.deepEqual(piece.shape, [[1, 0], [1, 1], [1, 0]]);
});

test('rotations into a wall, floor, or settled block leave all state unchanged', () => {
  for (const obstacle of ['wall', 'floor', 'block']) {
    const board = emptyBoard();
    const piece = spawnPiece(WIDTH, () => 0); // I
    if (obstacle === 'wall') {
      rotatePiece(board, piece);
      piece.x = WIDTH - 1;
    } else if (obstacle === 'floor') {
      piece.y = HEIGHT - 1;
    } else {
      board[1][piece.x] = 1;
    }
    assert.equal(canPlace(board, piece), true);
    const before = structuredClone({ board, piece });
    assert.equal(rotatePiece(board, piece), false);
    assert.deepEqual({ board, piece }, before);
  }
});

test('empty cells of the rotated shape do not collide', () => {
  const board = emptyBoard();
  const piece = spawnPiece(WIDTH, () => 2.5 / 7); // T
  board[2][piece.x + 1] = 1;
  assert.equal(rotatePiece(board, piece), true);
  assert.equal(canPlace(board, piece), true);
});
