'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { tick, hardDrop } = require('./gravity');
const { spawnPiece } = require('./pieces');
const { WIDTH, HEIGHT } = require('./render');

const emptyBoard = () => Array.from({ length: HEIGHT }, () => Array(WIDTH).fill(0));

test('soft drop moves one row and locks when supported', () => {
  const board = emptyBoard();
  const piece = spawnPiece(WIDTH, () => 1 / 7);
  assert.equal(tick(board, piece), piece);
  assert.equal(piece.y, 1);
  piece.y = HEIGHT - 2;
  const next = tick(board, piece, () => 0);
  assert.notEqual(next, piece);
  assert.equal(next.y, 0);
  assert.equal(board.flat().filter(Boolean).length, 4);
});

test('hard drop locks every shape at the floor and spawns exactly one piece', () => {
  for (let i = 0; i < 7; i++) {
    const board = emptyBoard();
    const piece = spawnPiece(WIDTH, () => (i + 0.5) / 7);
    let spawns = 0;
    const next = hardDrop(board, piece, () => { spawns++; return 0; });
    assert.equal(piece.y, HEIGHT - piece.shape.length);
    assert.equal(board.flat().filter(Boolean).length, 4);
    assert.equal(spawns, 1);
    assert.equal(next.type, 'I');
    assert.equal(next.y, 0);
  }
});

test('hard drop stops above settled blocks, including when already supported', () => {
  const board = emptyBoard();
  const piece = spawnPiece(WIDTH, () => 1 / 7);
  board[10][piece.x] = 1;
  hardDrop(board, piece, () => 1 / 7);
  assert.equal(piece.y, 8);
  assert.equal(board[10][piece.x], 1);
  const supported = spawnPiece(WIDTH, () => 1 / 7);
  supported.y = 6;
  hardDrop(board, supported, () => 1 / 7);
  assert.equal(supported.y, 6);
  assert.equal(board.flat().filter(Boolean).length, 9);
});

test('hard drop handles blocked spawning and absent active pieces', () => {
  const board = emptyBoard();
  let piece = spawnPiece(WIDTH, () => 1 / 7);
  while (piece) piece = hardDrop(board, piece, () => 1 / 7);
  const before = JSON.stringify(board);
  assert.equal(hardDrop(board, null), null);
  assert.equal(JSON.stringify(board), before);
});
