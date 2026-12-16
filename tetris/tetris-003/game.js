'use strict';

const TYPES = Object.freeze(['I', 'J', 'L', 'O', 'S', 'T', 'Z']);

const SHAPES = Object.freeze({
  I: [
    [[0, 1], [1, 1], [2, 1], [3, 1]],
    [[2, 0], [2, 1], [2, 2], [2, 3]],
    [[0, 2], [1, 2], [2, 2], [3, 2]],
    [[1, 0], [1, 1], [1, 2], [1, 3]],
  ],
  J: [
    [[0, 0], [0, 1], [1, 1], [2, 1]],
    [[1, 0], [2, 0], [1, 1], [1, 2]],
    [[0, 1], [1, 1], [2, 1], [2, 2]],
    [[1, 0], [1, 1], [0, 2], [1, 2]],
  ],
  L: [
    [[2, 0], [0, 1], [1, 1], [2, 1]],
    [[1, 0], [1, 1], [1, 2], [2, 2]],
    [[0, 1], [1, 1], [2, 1], [0, 2]],
    [[0, 0], [1, 0], [1, 1], [1, 2]],
  ],
  O: [
    [[1, 0], [2, 0], [1, 1], [2, 1]],
    [[1, 0], [2, 0], [1, 1], [2, 1]],
    [[1, 0], [2, 0], [1, 1], [2, 1]],
    [[1, 0], [2, 0], [1, 1], [2, 1]],
  ],
  S: [
    [[1, 0], [2, 0], [0, 1], [1, 1]],
    [[1, 0], [1, 1], [2, 1], [2, 2]],
    [[1, 1], [2, 1], [0, 2], [1, 2]],
    [[0, 0], [0, 1], [1, 1], [1, 2]],
  ],
  T: [
    [[1, 0], [0, 1], [1, 1], [2, 1]],
    [[1, 0], [1, 1], [2, 1], [1, 2]],
    [[0, 1], [1, 1], [2, 1], [1, 2]],
    [[1, 0], [0, 1], [1, 1], [1, 2]],
  ],
  Z: [
    [[0, 0], [1, 0], [1, 1], [2, 1]],
    [[2, 0], [1, 1], [2, 1], [1, 2]],
    [[0, 1], [1, 1], [1, 2], [2, 2]],
    [[1, 0], [0, 1], [1, 1], [0, 2]],
  ],
});

class TetrisGame {
  constructor(options = {}) {
    this.width = options.width || 10;
    this.height = options.height || 20;
    this.random = options.random || Math.random;
    this.sequence = [...(options.sequence || [])];
    this.bag = [];
    this.board = options.board
      ? options.board.map((row) => [...row])
      : Array.from({ length: this.height }, () => Array(this.width).fill(null));
    this.score = 0;
    this.lines = 0;
    this.gameOver = false;
    this.active = null;

    if (this.board.length !== this.height || this.board.some((row) => row.length !== this.width)) {
      throw new Error('Board dimensions do not match the game dimensions');
    }

    if (options.autoSpawn !== false) this.spawn();
  }

  nextType() {
    if (this.sequence.length) return this.sequence.shift();
    if (!this.bag.length) {
      this.bag = [...TYPES];
      for (let i = this.bag.length - 1; i > 0; i -= 1) {
        const j = Math.floor(this.random() * (i + 1));
        [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]];
      }
    }
    return this.bag.pop();
  }

  cells(piece = this.active) {
    if (!piece) return [];
    return SHAPES[piece.type][piece.rotation].map(([x, y]) => [x + piece.x, y + piece.y]);
  }

  canPlace(piece) {
    return this.cells(piece).every(([x, y]) => (
      x >= 0 && x < this.width && y < this.height && (y < 0 || !this.board[y][x])
    ));
  }

  spawn(type = this.nextType()) {
    if (this.gameOver) return false;
    if (!TYPES.includes(type)) throw new Error(`Unknown tetromino: ${type}`);
    const shape = SHAPES[type][0];
    const minX = Math.min(...shape.map(([x]) => x));
    const maxX = Math.max(...shape.map(([x]) => x));
    const piece = {
      type,
      rotation: 0,
      x: Math.floor((this.width - (maxX - minX + 1)) / 2) - minX,
      y: 0,
    };
    if (!this.canPlace(piece)) {
      this.active = null;
      this.gameOver = true;
      return false;
    }
    this.active = piece;
    return true;
  }

  move(dx, dy) {
    if (this.gameOver || !this.active) return false;
    const candidate = { ...this.active, x: this.active.x + dx, y: this.active.y + dy };
    if (!this.canPlace(candidate)) return false;
    this.active = candidate;
    return true;
  }

  rotate(direction = 1) {
    if (this.gameOver || !this.active) return false;
    const rotation = (this.active.rotation + (direction < 0 ? 3 : 1)) % 4;
    for (const kick of [0, -1, 1, -2, 2]) {
      const candidate = { ...this.active, rotation, x: this.active.x + kick };
      if (this.canPlace(candidate)) {
        this.active = candidate;
        return true;
      }
    }
    return false;
  }

  tick() {
    if (this.gameOver || !this.active) return { moved: false, locked: false, cleared: 0 };
    if (this.move(0, 1)) return { moved: true, locked: false, cleared: 0 };
    const cleared = this.lock();
    return { moved: false, locked: true, cleared };
  }

  softDrop() {
    if (this.move(0, 1)) {
      this.score += 1;
      return true;
    }
    this.lock();
    return false;
  }

  hardDrop() {
    if (this.gameOver || !this.active) return 0;
    let distance = 0;
    while (this.move(0, 1)) distance += 1;
    this.score += distance * 2;
    this.lock();
    return distance;
  }

  lock() {
    if (!this.active) return 0;
    const type = this.active.type;
    for (const [x, y] of this.cells()) {
      if (y < 0) {
        this.gameOver = true;
        this.active = null;
        return 0;
      }
      this.board[y][x] = type;
    }
    this.active = null;
    const cleared = this.clearLines();
    this.lines += cleared;
    this.score += [0, 100, 300, 500, 800][cleared];
    this.spawn();
    return cleared;
  }

  clearLines() {
    const remaining = this.board.filter((row) => row.some((cell) => !cell));
    const cleared = this.height - remaining.length;
    while (remaining.length < this.height) remaining.unshift(Array(this.width).fill(null));
    this.board = remaining;
    return cleared;
  }
}

module.exports = { TetrisGame, TYPES, SHAPES };
