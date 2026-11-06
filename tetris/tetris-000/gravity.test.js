'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { tick } = require('./gravity');
const { spawnPiece } = require('./pieces');
const { WIDTH, HEIGHT, render } = require('./render');

const emptyBoard = () => Array.from({ length: HEIGHT }, () => Array(WIDTH).fill(0));
const blockCount = board => board.flat().filter(Boolean).length;

test('gravity moves each shape one row without changing the board', () => {
  for (let i = 0; i < 7; i++) {
    const board = emptyBoard();
    const piece = spawnPiece(WIDTH, () => (i + 0.5) / 7);
    const x = piece.x;
    assert.equal(tick(board, piece), piece);
    assert.equal(piece.y, 1);
    assert.equal(piece.x, x);
    assert.equal(blockCount(board), 0);
  }
});

test('each shape locks at the floor and spawns a fresh piece', () => {
  for (let i = 0; i < 7; i++) {
    const board = emptyBoard();
    const piece = spawnPiece(WIDTH, () => (i + 0.5) / 7);
    for (let y = 0; y < HEIGHT - piece.shape.length; y++) {
      assert.equal(tick(board, piece), piece);
    }
    const next = tick(board, piece, () => 0);
    assert.notEqual(next, piece);
    assert.equal(next.type, 'I');
    assert.equal(next.y, 0);
    assert.equal(blockCount(board), 4);
    piece.shape.forEach((row, y) => row.forEach((cell, x) => {
      if (cell) assert.equal(board[piece.y + y][piece.x + x], 1);
    }));
    assert.equal(render(board, 0, next).split('\r\n').length, 24);
  }
});

test('successive pieces lock on the stack without overwriting settled cells', () => {
  const board = emptyBoard();
  let piece = spawnPiece(WIDTH, () => 1 / 7); // O
  for (let i = 0; i < 3; i++) {
    const falling = piece;
    while (piece === falling) piece = tick(board, piece, () => 1 / 7);
    assert.equal(falling.y, HEIGHT - (i + 1) * 2);
    assert.equal(blockCount(board), (i + 1) * 4);
  }
});

test('blocked spawning stops gravity without overwriting the board', () => {
  const board = emptyBoard();
  let piece = spawnPiece(WIDTH, () => 1 / 7);
  while (piece) piece = tick(board, piece, () => 1 / 7);
  assert.equal(blockCount(board), HEIGHT * 2);
  const before = JSON.stringify(board);
  assert.equal(tick(board, null), null);
  assert.equal(JSON.stringify(board), before);
});
