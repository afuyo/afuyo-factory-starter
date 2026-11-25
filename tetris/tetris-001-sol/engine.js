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
const LINE_POINTS = [0, 100, 300, 500, 800];
const emptyRow = () => Array(WIDTH).fill(null);

function* occupied({ shape, x, y }) {
  for (let row = 0; row < shape.length; row++) {
    for (let col = 0; col < shape[row].length; col++) {
      if (shape[row][col] !== '.') yield [x + col, y + row];
    }
  }
}

class Game {
  constructor(random = Math.random) {
    this.random = random;
    this.board = Array.from({ length: HEIGHT }, emptyRow);
    this.score = 0;
    this.lines = 0;
    this.gameOver = false;
    this.bag = [];
    this.spawn();
  }

  spawn() {
    if (!this.bag.length) {
      this.bag = Object.keys(SHAPES);
      for (let i = this.bag.length - 1; i > 0; i--) {
        const j = Math.floor(this.random() * (i + 1));
        [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]];
      }
    }
    const type = this.bag.pop();
    const shape = SHAPES[type];
    const piece = { type, shape, x: Math.floor((WIDTH - shape.length) / 2), y: 0 };
    this.gameOver = this.collides(piece);
    this.active = this.gameOver ? null : piece;
  }

  collides(piece) {
    for (const [x, y] of occupied(piece)) {
      if (x < 0 || x >= WIDTH || y < 0 || y >= HEIGHT || this.board[y][x]) return true;
    }
    return false;
  }

  activeCells() {
    return this.active ? [...occupied(this.active)] : [];
  }

  move(dx) {
    return this.shift(dx, 0);
  }

  shift(dx, dy) {
    if (this.gameOver) return false;
    const piece = { ...this.active, x: this.active.x + dx, y: this.active.y + dy };
    if (this.collides(piece)) return false;
    this.active = piece;
    return true;
  }

  rotate() {
    if (this.gameOver) return false;
    const { shape, x, y } = this.active;
    const rotated = shape.map((_, row) => shape.map(line => line[row]).reverse().join(''));
    // Try the original position first, then small wall and floor kicks.
    for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [-2, 0], [2, 0], [0, -1], [0, -2]]) {
      const piece = { ...this.active, shape: rotated, x: x + dx, y: y + dy };
      if (!this.collides(piece)) {
        this.active = piece;
        return true;
      }
    }
    return false;
  }

  tick() {
    return this.fall(0);
  }

  softDrop() {
    return this.fall(1);
  }

  fall(points) {
    if (this.gameOver) return false;
    if (this.shift(0, 1)) {
      this.score += points;
      return true;
    }
    this.lock();
    return false;
  }

  hardDrop() {
    if (this.gameOver) return 0;
    let distance = 0;
    while (this.shift(0, 1)) distance++;
    this.score += 2 * distance;
    this.lock();
    return distance;
  }

  lock() {
    for (const [x, y] of occupied(this.active)) this.board[y][x] = this.active.type;
    const remaining = this.board.filter(row => row.includes(null));
    const cleared = HEIGHT - remaining.length;
    this.board = [...Array.from({ length: cleared }, emptyRow), ...remaining];
    this.lines += cleared;
    this.score += LINE_POINTS[cleared];
    this.spawn();
  }
}

module.exports = { Game, WIDTH, HEIGHT };
