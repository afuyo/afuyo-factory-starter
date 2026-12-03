'use strict';

const WIDTH = 10;
const HEIGHT = 20;
const SHAPES = {
  I: [[1, 1, 1, 1]],
  J: [[1, 0, 0], [1, 1, 1]],
  L: [[0, 0, 1], [1, 1, 1]],
  O: [[1, 1], [1, 1]],
  S: [[0, 1, 1], [1, 1, 0]],
  T: [[0, 1, 0], [1, 1, 1]],
  Z: [[1, 1, 0], [0, 1, 1]],
};
const TYPES = Object.keys(SHAPES);
const LINE_POINTS = [0, 100, 300, 500, 800];
const emptyRow = () => Array(WIDTH).fill(null);
const randomPiece = () => TYPES[Math.floor(Math.random() * TYPES.length)];

function createGame(nextPiece = randomPiece) {
  const game = {
    board: Array.from({ length: HEIGHT }, emptyRow),
    active: null,
    score: 0,
    gameOver: false,
    nextPiece,
  };
  spawn(game);
  return game;
}

function cells({ shape, x, y }) {
  return shape.flatMap((row, dy) => row.flatMap((filled, dx) =>
    filled ? [[x + dx, y + dy]] : []));
}

function fits(board, piece) {
  return cells(piece).every(([x, y]) =>
    x >= 0 && x < WIDTH && y >= 0 && y < HEIGHT && board[y][x] === null);
}

function spawn(game) {
  const type = game.nextPiece();
  if (!Object.hasOwn(SHAPES, type)) throw new RangeError(`Unknown tetromino: ${type}`);
  const shape = SHAPES[type].map(row => [...row]);
  const piece = { type, shape, x: Math.floor((WIDTH - shape[0].length) / 2), y: 0 };
  game.active = fits(game.board, piece) ? piece : null;
  game.gameOver = game.active === null;
}

function tryPiece(game, changes) {
  const candidate = { ...game.active, ...changes };
  if (!fits(game.board, candidate)) return false;
  game.active = candidate;
  return true;
}

function move(game, direction) {
  if (!game.active || (direction !== -1 && direction !== 1)) return false;
  return tryPiece(game, { x: game.active.x + direction });
}

// Rotate clockwise at the current origin; blocked rotations leave the piece unchanged.
function rotate(game) {
  if (!game.active) return false;
  const { shape } = game.active;
  return tryPiece(game, { shape: shape[0].map((_, x) => shape.map(row => row[x]).reverse()) });
}

function lock(game) {
  for (const [x, y] of cells(game.active)) game.board[y][x] = game.active.type;
  const remaining = game.board.filter(row => row.includes(null));
  const cleared = HEIGHT - remaining.length;
  game.board = [...Array.from({ length: cleared }, emptyRow), ...remaining];
  game.score += LINE_POINTS[cleared];
  spawn(game);
}

// A gravity tick and a player soft drop both attempt one downward step.
function tick(game) {
  if (!game.active) return;
  if (!tryPiece(game, { y: game.active.y + 1 })) lock(game);
}

function hardDrop(game) {
  if (!game.active) return;
  while (tryPiece(game, { y: game.active.y + 1 })) {
    // Move until the next step would collide, then lock at the last valid position.
  }
  lock(game);
}

module.exports = { createGame, cells, move, rotate, tick, softDrop: tick, hardDrop };
