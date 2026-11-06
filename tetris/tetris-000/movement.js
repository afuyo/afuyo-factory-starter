'use strict';

function canPlace(board, piece, x = piece.x, y = piece.y) {
  return piece.shape.every((row, dy) => row.every((cell, dx) => {
    if (!cell) return true;
    const targetY = y + dy;
    const targetX = x + dx;
    return targetY >= 0 && targetY < board.length &&
      targetX >= 0 && targetX < board[targetY].length &&
      !board[targetY][targetX];
  }));
}

function moveHorizontal(board, piece, direction) {
  if (direction !== -1 && direction !== 1) return false;
  const x = piece.x + direction;
  if (!canPlace(board, piece, x)) return false;
  piece.x = x;
  return true;
}

function rotatePiece(board, piece) {
  const shape = piece.shape[0].map((_, x) =>
    piece.shape.map(row => row[x]).reverse());
  if (!canPlace(board, { ...piece, shape })) return false;
  piece.shape = shape;
  return true;
}

module.exports = { canPlace, moveHorizontal, rotatePiece };
