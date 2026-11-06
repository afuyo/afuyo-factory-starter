'use strict';

const { canPlace } = require('./movement');
const { spawnPiece } = require('./pieces');

function tick(board, piece, random = Math.random) {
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

  const next = spawnPiece(board[0].length, random);
  return canPlace(board, next) ? next : null;
}

function hardDrop(board, piece, random = Math.random) {
  if (!piece) return null;
  while (canPlace(board, piece, piece.x, piece.y + 1)) piece.y++;
  return tick(board, piece, random);
}

module.exports = { tick, hardDrop };
