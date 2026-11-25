'use strict';

const WIDTH = 10;
const HEIGHT = 20;
const SHAPES = {
  I: ['....', 'IIII', '....', '....'],
  J: ['J..', 'JJJ', '...'],
  L: ['..L', 'LLL', '...'],
  O: ['OO', 'OO'],
  S: ['.SS', 'SS.', '...'],
  T: ['.T.', 'TTT', '...'],
  Z: ['ZZ.', '.ZZ', '...'],
};
const SCORE = [0, 100, 300, 500, 800];
const emptyRow = () => Array(WIDTH).fill(null);

class Game {
  constructor(random = Math.random) {
    this.random = random;
    this.board = Array.from({ length: HEIGHT }, emptyRow);
    this.bag = [];
    this.score = 0;
    this.lines = 0;
    this.gameOver = false;
    this.spawn();
  }

  spawn() {
    if (this.bag.length === 0) {
      this.bag = Object.keys(SHAPES);
      for (let i = this.bag.length - 1; i > 0; i--) {
        const j = Math.floor(this.random() * (i + 1));
        [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]];
      }
    }
    const type = this.bag.shift();
    const shape = SHAPES[type];
    const piece = { type, shape, x: Math.floor((WIDTH - shape.length) / 2), y: 0 };
    this.gameOver = !this.fits(piece);
    this.active = this.gameOver ? null : piece;
  }

  *cells({ shape, x, y }) {
    for (let row = 0; row < shape.length; row++) {
      for (let col = 0; col < shape[row].length; col++) {
        if (shape[row][col] !== '.') yield [x + col, y + row];
      }
    }
  }

  fits(piece) {
    for (const [x, y] of this.cells(piece)) {
      if (x < 0 || x >= WIDTH || y < 0 || y >= HEIGHT || this.board[y][x] !== null) return false;
    }
    return true;
  }

  tryPlace(piece) {
    if (!this.fits(piece)) return false;
    this.active = piece;
    return true;
  }

  move(direction) {
    if (!this.active || (direction !== -1 && direction !== 1)) return false;
    return this.tryPlace({ ...this.active, x: this.active.x + direction });
  }

  rotate() {
    if (!this.active) return false;
    const { shape, x } = this.active;
    const rotated = shape.map((_, col) => shape.map(row => row[col]).reverse().join(''));
    for (const offset of [0, -1, 1, -2, 2]) {
      if (this.tryPlace({ ...this.active, shape: rotated, x: x + offset })) return true;
    }
    return false;
  }

  // Advance gravity one row, or lock if the piece cannot descend.
  tick() {
    if (!this.active) return;
    if (!this.tryPlace({ ...this.active, y: this.active.y + 1 })) this.lock();
  }

  hardDrop() {
    if (!this.active) return;
    while (this.tryPlace({ ...this.active, y: this.active.y + 1 })) {
      // Stop at the last valid position.
    }
    this.lock();
  }

  lock() {
    if (!this.active) return;
    for (const [x, y] of this.cells(this.active)) this.board[y][x] = this.active.type;
    const remaining = this.board.filter(row => row.includes(null));
    const cleared = HEIGHT - remaining.length;
    this.board = [...Array.from({ length: cleared }, emptyRow), ...remaining];
    this.lines += cleared;
    this.score += SCORE[cleared];
    this.spawn();
  }

  // Snapshot for renderers; the falling piece never mutates the locked board.
  grid() {
    const rows = this.board.map(row => row.slice());
    if (this.active) {
      for (const [x, y] of this.cells(this.active)) rows[y][x] = this.active.type;
    }
    return rows;
  }
}

module.exports = { Game, WIDTH, HEIGHT };
