export const BOARD_WIDTH = 10;
export const BOARD_HEIGHT = 20;

// Square matrices keep the rotation pivot stable between orientations.
export const TETROMINOES = Object.freeze({
  I: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
  O: [[1, 1], [1, 1]],
  T: [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
  S: [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
  Z: [[1, 1, 0], [0, 1, 1], [0, 0, 0]],
  J: [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
  L: [[0, 0, 1], [1, 1, 1], [0, 0, 0]],
});
for (const shape of Object.values(TETROMINOES)) {
  shape.forEach(Object.freeze);
  Object.freeze(shape);
}

export function createBoard(width = BOARD_WIDTH, height = BOARD_HEIGHT) {
  return Array.from({ length: height }, () => Array(width).fill(null));
}

// Each shuffled bag contains all seven pieces. Inject random for repeatability.
export function createPieceGenerator(random = Math.random) {
  let bag = [];
  return () => {
    if (bag.length === 0) {
      bag = Object.keys(TETROMINOES);
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
    }
    return bag.pop();
  };
}

export function rotateMatrix(matrix, clockwise = true) {
  const size = matrix.length;
  return Array.from({ length: size }, (_, y) =>
    Array.from({ length: size }, (_, x) => clockwise
      ? matrix[size - 1 - x][y]
      : matrix[x][size - 1 - y]));
}

export function collides(board, piece) {
  return piece.shape.some((row, y) => row.some((occupied, x) => {
    if (!occupied) return false;
    const boardX = piece.x + x;
    const boardY = piece.y + y;
    return boardY < 0 || boardY >= board.length ||
      boardX < 0 || boardX >= board[0].length ||
      board[boardY][boardX] !== null;
  }));
}

export class Game {
  constructor({ nextPiece = createPieceGenerator() } = {}) {
    this.board = createBoard();
    this.nextPiece = nextPiece;
    this.active = null;
    this.score = 0;
    this.lines = 0;
    this.gameOver = false;
    this.spawn();
  }

  // A blocked spawn ends the game without overwriting settled blocks.
  spawn(type) {
    if (this.gameOver || this.active) return false;
    type ??= this.nextPiece();
    if (!Object.hasOwn(TETROMINOES, type)) {
      throw new Error(`Unknown tetromino: ${type}`);
    }
    const shape = TETROMINOES[type].map(row => [...row]);
    const piece = {
      type,
      shape,
      x: Math.floor((this.board[0].length - shape.length) / 2),
      y: 0,
    };
    if (collides(this.board, piece)) {
      this.gameOver = true;
      return false;
    }
    this.active = piece;
    return true;
  }

  // Only single-cell translations are accepted, so moves cannot tunnel
  // through settled blocks. Downward movement alone does not lock a piece.
  move(dx, dy = 0) {
    if (!this.active || !Number.isInteger(dx) || !Number.isInteger(dy) ||
        Math.abs(dx) + Math.abs(dy) !== 1 || dy < 0) return false;
    const candidate = { ...this.active, x: this.active.x + dx, y: this.active.y + dy };
    if (collides(this.board, candidate)) return false;
    this.active = candidate;
    return true;
  }

  rotate(clockwise = true) {
    if (!this.active) return false;
    const shape = rotateMatrix(this.active.shape, clockwise);
    // Small horizontal wall kicks keep rotation useful beside board edges.
    for (const dx of [0, -1, 1, -2, 2]) {
      const candidate = { ...this.active, shape, x: this.active.x + dx };
      if (!collides(this.board, candidate)) {
        this.active = candidate;
        return true;
      }
    }
    return false;
  }

  // One gravity interval: descend, or settle and generate the next piece.
  tick() {
    if (!this.active) return false;
    if (this.move(0, 1)) return true;
    this.lock();
    return false;
  }

  hardDrop() {
    if (!this.active) return 0;
    let distance = 0;
    while (this.move(0, 1)) distance++;
    this.lock();
    return distance;
  }

  lock() {
    if (!this.active || !collides(this.board, {
      ...this.active, y: this.active.y + 1,
    })) return false;
    const piece = this.active;
    if (collides(this.board, piece)) return false;
    piece.shape.forEach((row, y) => row.forEach((occupied, x) => {
      if (occupied) this.board[piece.y + y][piece.x + x] = piece.type;
    }));
    this.active = null;
    this.clearLines();
    this.spawn();
    return true;
  }

  clearLines() {
    const remaining = this.board.filter(row => row.some(cell => cell === null));
    const cleared = this.board.length - remaining.length;
    if (cleared === 0) return 0;
    this.board = [
      ...createBoard(this.board[0].length, cleared),
      ...remaining,
    ];
    this.lines += cleared;
    // Fixed-level scoring: single, double, triple, and Tetris.
    this.score += [0, 100, 300, 500, 800][cleared] ?? cleared * 200;
    return cleared;
  }
}
