'use strict';

const SHAPES = {
  I: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
  O: [[1, 1], [1, 1]],
  T: [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
  S: [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
  Z: [[1, 1, 0], [0, 1, 1], [0, 0, 0]],
  J: [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
  L: [[0, 0, 1], [1, 1, 1], [0, 0, 0]],
};

class Game {
  constructor({ random = Math.random } = {}) {
    this.width = 10;
    this.height = 20;
    this.random = random;
    this.reset();
  }

  reset() {
    this.board = Array.from({ length: this.height }, () => Array(this.width).fill(null));
    this.score = 0;
    this.lines = 0;
    this.gameOver = false;
    this.bag = [];
    this.nextType = this.takeType();
    this.spawn();
  }

  get level() {
    return Math.floor(this.lines / 10) + 1;
  }

  get fallInterval() {
    return Math.max(80, 800 - (this.level - 1) * 60);
  }

  takeType() {
    if (!this.bag.length) {
      this.bag = Object.keys(SHAPES);
      for (let i = this.bag.length - 1; i > 0; i--) {
        const j = Math.floor(this.random() * (i + 1));
        [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]];
      }
    }
    return this.bag.pop();
  }

  spawn() {
    const type = this.nextType;
    this.nextType = this.takeType();
    const matrix = SHAPES[type].map(row => row.slice());
    this.active = { type, matrix, x: Math.floor((this.width - matrix.length) / 2), y: 0 };
    if (this.collides(this.active)) this.gameOver = true;
  }

  collides(piece) {
    return piece.matrix.some((row, dy) => row.some((cell, dx) => {
      if (!cell) return false;
      const x = piece.x + dx;
      const y = piece.y + dy;
      return x < 0 || x >= this.width || y >= this.height ||
        (y >= 0 && this.board[y][x] !== null);
    }));
  }

  move(dx) {
    if (this.gameOver) return false;
    const candidate = { ...this.active, x: this.active.x + dx };
    if (this.collides(candidate)) return false;
    this.active = candidate;
    return true;
  }

  rotate(direction = 1) {
    if (this.gameOver) return false;
    const old = this.active.matrix;
    const n = old.length;
    const matrix = Array.from({ length: n }, (_, y) =>
      Array.from({ length: n }, (_, x) => direction > 0 ? old[n - 1 - x][y] : old[x][n - 1 - y]));
    // Small horizontal kicks allow rotation next to a wall or another piece.
    for (const dx of [0, -1, 1, -2, 2]) {
      const candidate = { ...this.active, matrix, x: this.active.x + dx };
      if (!this.collides(candidate)) {
        this.active = candidate;
        return true;
      }
    }
    return false;
  }

  step(softDrop = false) {
    if (this.gameOver) return false;
    const candidate = { ...this.active, y: this.active.y + 1 };
    if (this.collides(candidate)) {
      this.lock();
      return false;
    }
    this.active = candidate;
    if (softDrop) this.score++;
    return true;
  }

  hardDrop() {
    if (this.gameOver) return 0;
    let distance = 0;
    while (!this.collides({ ...this.active, y: this.active.y + 1 })) {
      this.active.y++;
      distance++;
    }
    this.score += distance * 2;
    this.lock();
    return distance;
  }

  lock() {
    if (this.gameOver) return;
    const { matrix, x, y, type } = this.active;
    matrix.forEach((row, dy) => row.forEach((cell, dx) => {
      if (!cell) return;
      if (y + dy < 0) this.gameOver = true;
      else this.board[y + dy][x + dx] = type;
    }));
    if (this.gameOver) return;
    this.clearLines();
    this.spawn();
  }

  clearLines() {
    const remaining = this.board.filter(row => row.some(cell => cell === null));
    const count = this.height - remaining.length;
    const points = [0, 100, 300, 500, 800];
    this.score += points[count] * this.level;
    this.lines += count;
    this.board = [
      ...Array.from({ length: count }, () => Array(this.width).fill(null)),
      ...remaining,
    ];
    return count;
  }

  // Return a renderable snapshot without altering settled cells.
  displayBoard() {
    const board = this.board.map(row => row.slice());
    if (!this.gameOver) {
      const { matrix, x, y, type } = this.active;
      matrix.forEach((row, dy) => row.forEach((cell, dx) => {
        if (cell && y + dy >= 0 && y + dy < this.height && x + dx >= 0 && x + dx < this.width) {
          board[y + dy][x + dx] = type;
        }
      }));
    }
    return board;
  }
}

module.exports = { Game, SHAPES };
