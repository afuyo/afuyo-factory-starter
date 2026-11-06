'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { WIDTH, HEIGHT } = require('./render');
const { spawnPiece } = require('./pieces');
const { moveHorizontal, rotatePiece, canPlace } = require('./movement');
const { tick, hardDrop } = require('./gravity');

const emptyBoard = () => Array.from({ length: HEIGHT }, () => Array(WIDTH).fill(0));

test('moving and rotating a falling piece then locking clears rows and accumulates score', () => {
  const board = emptyBoard();
  for (const row of board.slice(-4)) {
    row.fill(1);
    row[0] = 0;
  }
  const stats = { score: 100, lines: 1 };
  const piece = spawnPiece(WIDTH, () => 0); // I
  assert.equal(rotatePiece(board, piece), true);
  while (piece.x > 0) assert.equal(moveHorizontal(board, piece, -1), true);
  assert.equal(moveHorizontal(board, piece, -1), false);
  assert.equal(tick(board, piece, () => 0, stats), piece);
  assert.equal(piece.y, 1);
  assert.deepEqual(stats, { score: 100, lines: 1 });

  const next = hardDrop(board, piece, () => 1 / 7, stats);
  assert.equal(piece.y, HEIGHT - 4);
  assert.equal(next.type, 'O');
  assert.equal(next.y, 0);
  assert.equal(canPlace(board, next), true);
  assert.deepEqual(board, emptyBoard());
  assert.deepEqual(stats, { score: 900, lines: 5 });
});

test('one occupied spawn cell ends play without placing the rejected next piece', () => {
  const board = emptyBoard();
  board[0][3] = 1; // Leftmost cell of the next horizontal I.
  const piece = spawnPiece(WIDTH, () => 1 / 7); // O still has room to fall.
  const stats = { score: 300, lines: 2 };
  assert.equal(canPlace(board, piece), true);
  assert.equal(hardDrop(board, piece, () => 0, stats), null);
  assert.equal(board.flat().filter(Boolean).length, 5);
  assert.equal(board[0][3], 1);
  assert.deepEqual(stats, { score: 300, lines: 2 });
  const snapshot = structuredClone(board);
  let spawns = 0;
  const random = () => { spawns++; return 0; };
  assert.equal(tick(board, null, random, stats), null);
  assert.equal(hardDrop(board, null, random, stats), null);
  assert.equal(spawns, 0);
  assert.deepEqual(board, snapshot);
});

test('line clearing happens before checking whether the next spawn is blocked', () => {
  const board = emptyBoard();
  board[0].fill(1);
  board[0][4] = 0;
  board[1][4] = 1; // Supports the final cell of the top row.
  const piece = { shape: [[1]], x: 4, y: 0 };
  const stats = { score: 0, lines: 0 };
  const next = tick(board, piece, () => 0, stats);
  assert.ok(next, 'cleared spawn row must not cause game over');
  assert.equal(canPlace(board, next), true);
  assert.deepEqual(stats, { score: 100, lines: 1 });
  assert.equal(board.flat().filter(Boolean).length, 1);
});
