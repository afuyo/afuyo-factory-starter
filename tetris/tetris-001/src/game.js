export const WIDTH = 10;
export const HEIGHT = 20;

const SHAPES = {
  I: ['....', 'IIII', '....', '....'],
  J: ['J..', 'JJJ', '...'],
  L: ['..L', 'LLL', '...'],
  O: ['OO', 'OO'],
  S: ['.SS', 'SS.', '...'],
  T: ['.T.', 'TTT', '...'],
  Z: ['ZZ.', '.ZZ', '...'],
};
const KINDS = Object.keys(SHAPES);
const emptyRow = () => Array(WIDTH).fill(null);
const LINE_POINTS = [0, 100, 300, 500, 800];

function shapeCells(shape) {
  return shape.flatMap((row, y) => [...row].flatMap((cell, x) => cell === '.' ? [] : [{ x, y }]));
}

const ROTATIONS = Object.fromEntries(KINDS.map(kind => {
  const shape = SHAPES[kind];
  const rotations = [shapeCells(shape)];
  for (let i = 1; i < 4; i++) {
    rotations.push(rotations[i - 1].map(({ x, y }) => ({ x: shape.length - 1 - y, y: x })));
  }
  return [kind, rotations];
}));

export function* sevenBag(random = Math.random) {
  while (true) {
    const bag = [...KINDS];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    yield* bag;
  }
}

export class Game {
  #pieces;

  constructor({ random = Math.random } = {}) {
    this.board = Array.from({ length: HEIGHT }, emptyRow);
    this.score = 0;
    this.lines = 0;
    this.gameOver = false;
    this.#pieces = sevenBag(random);
    this.#spawn();
  }

  // Absolute coordinates for the renderer (empty after game over).
  cells(piece = this.active) {
    if (!piece) return [];
    return ROTATIONS[piece.kind][piece.rotation].map(({ x, y }) => ({ x: x + piece.x, y: y + piece.y }));
  }

  #fits(piece) {
    return this.cells(piece).every(({ x, y }) => (
      x >= 0 && x < WIDTH && y >= 0 && y < HEIGHT && this.board[y][x] === null
    ));
  }

  #spawn() {
    const kind = this.#pieces.next().value;
    const piece = { kind, x: Math.floor((WIDTH - SHAPES[kind].length) / 2), y: 0, rotation: 0 };
    this.gameOver = !this.#fits(piece);
    this.active = this.gameOver ? null : piece;
  }

  #try(piece) {
    if (!this.#fits(piece)) return false;
    this.active = piece;
    return true;
  }

  move(direction) {
    return Boolean(this.active && (direction === -1 || direction === 1) &&
      this.#try({ ...this.active, x: this.active.x + direction }));
  }

  rotate() {
    if (!this.active) return false;
    if (this.active.kind === 'O') return true;
    const rotation = (this.active.rotation + 1) % 4;
    // Small horizontal kicks allow turns beside a wall or stack.
    for (const offset of [0, -1, 1, -2, 2]) {
      if (this.#try({ ...this.active, rotation, x: this.active.x + offset })) return true;
    }
    return false;
  }

  #descend(points) {
    if (!this.active || !this.#try({ ...this.active, y: this.active.y + 1 })) return false;
    this.score += points;
    return true;
  }

  tick() {
    if (this.active && !this.#descend(0)) this.#lock();
  }

  softDrop() {
    if (this.active && !this.#descend(1)) this.#lock();
  }

  hardDrop() {
    if (!this.active) return;
    while (this.#descend(2)) { /* land as far down as collision allows */ }
    this.#lock();
  }

  #lock() {
    for (const { x, y } of this.cells()) this.board[y][x] = this.active.kind;
    const remaining = this.board.filter(row => row.includes(null));
    const cleared = HEIGHT - remaining.length;
    this.board = [...Array.from({ length: cleared }, emptyRow), ...remaining];
    this.lines += cleared;
    this.score += LINE_POINTS[cleared];
    this.#spawn();
  }
}
