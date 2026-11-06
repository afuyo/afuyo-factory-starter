'use strict';

const { canPlace } = require('./movement');
const { spawnPiece } = require('./pieces');

// Standard fixed-level scoring for one through four simultaneous clears.
const LINE_SCORES = [0, 100, 300, 500, 800];

function clearRows(board) {
  const remaining = board.filter(row => !row.every(Boolean));
  const cleared = board.length - remaining.length;
  const width = board[0].length;
  board.splice(0, board.length,
    ...Array.from({ length: cleared }, () => Array(width).fill(0)),
    ...remaining);
  return cleared;
}

function tick(board, piece, random = Math.random, stats = null) {
  if (!piece) return null;
  if (canPlace(board, piece, piece.x, piece.y + 1)) {
    piece.y++;
    return piece;
  }

  for (let y = 0; y < piece.shape.length; y++) {
    for (let x = 0; x < piece.shape[y].length; x++) {
      if (piece.shape[y][x]) board[piece.y + y][piece.x + x] = 1;
    }
  }

  const cleared = clearRows(board);
  if (stats) {
    stats.lines += cleared;
    stats.score += LINE_SCORES[cleared];
  }

  const next = spawnPiece(board[0].length, random);
  return canPlace(board, next) ? next : null;
}

function hardDrop(board, piece, random = Math.random, stats = null) {
  if (!piece) return null;
  while (canPlace(board, piece, piece.x, piece.y + 1)) piece.y++;
  return tick(board, piece, random, stats);
}

module.exports = { tick, hardDrop, clearRows };
