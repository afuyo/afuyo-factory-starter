'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnPiece } = require('./pieces');
const { moveHorizontal, canPlace } = require('./movement');
const { WIDTH, HEIGHT, render } = require('./render');

const emptyBoard = () => Array.from({ length: HEIGHT }, () => Array(WIDTH).fill(0));

test('all seven pieces move both ways and stop at board edges', () => {
  for (let i = 0; i < 7; i++) {
    const board = emptyBoard();
    const piece = spawnPiece(WIDTH, () => (i + 0.5) / 7);
    const initialX = piece.x;
    const shape = JSON.stringify(piece.shape);
    assert.equal(moveHorizontal(board, piece, -1), true);
    assert.equal(piece.x, initialX - 1);
    assert.equal(moveHorizontal(board, piece, 1), true);
    assert.equal(piece.x, initialX);
    while (piece.x > 0) assert.equal(moveHorizontal(board, piece, -1), true);
    assert.equal(moveHorizontal(board, piece, -1), false);
    assert.equal(piece.x, 0);
    const rightEdge = WIDTH - piece.shape[0].length;
    while (piece.x < rightEdge) assert.equal(moveHorizontal(board, piece, 1), true);
    assert.equal(moveHorizontal(board, piece, 1), false);
    assert.equal(piece.x, rightEdge);
    assert.equal(piece.y, 0);
    assert.equal(JSON.stringify(piece.shape), shape);
    assert.deepEqual(board, emptyBoard());
    assert.equal(render(board, 0, piece).split('\r\n').length, 24);
  }
});

test('settled blocks stop movement in either direction without changing state', () => {
  for (const direction of [-1, 1]) {
    const board = emptyBoard();
    const piece = spawnPiece(WIDTH, () => 1 / 7); // O
    piece.y = 5;
    board[6][direction === -1 ? piece.x - 1 : piece.x + 2] = 1;
    const before = JSON.stringify({ board, piece });
    assert.equal(moveHorizontal(board, piece, direction), false);
    assert.equal(JSON.stringify({ board, piece }), before);
  }
});

test('empty shape cells do not collide with settled blocks', () => {
  const board = emptyBoard();
  const piece = spawnPiece(WIDTH, () => 2.5 / 7); // T
  board[0][piece.x - 1] = 1;
  assert.equal(moveHorizontal(board, piece, -1), true);
  assert.equal(canPlace(board, piece), true);
  assert.equal(canPlace(board, piece, piece.x, HEIGHT), false);
});
