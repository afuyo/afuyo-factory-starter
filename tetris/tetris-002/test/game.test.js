import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BOARD_HEIGHT, BOARD_WIDTH, TETROMINOES, Game,
  collides, createBoard, createPieceGenerator, rotateMatrix,
} from '../src/game.js';

const gameWith = (type = 'O') => new Game({ nextPiece: () => type });

test('boards have independent empty rows and games spawn centered pieces', () => {
  const game = gameWith();
  assert.equal(game.board.length, BOARD_HEIGHT);
  assert.ok(game.board.every(row => row.length === BOARD_WIDTH && row.every(cell => cell === null)));
  game.board[0][0] = 'J';
  assert.equal(game.board[1][0], null);
  assert.deepEqual(game.active, { type: 'O', shape: [[1, 1], [1, 1]], x: 4, y: 0 });
  assert.equal(game.score, 0);
  assert.equal(game.lines, 0);
  assert.equal(game.gameOver, false);
});

test('each generated bag contains all seven four-cell tetrominoes', () => {
  const next = createPieceGenerator(() => 0.25);
  const expected = Object.keys(TETROMINOES).sort();
  for (let bag = 0; bag < 3; bag++) {
    assert.deepEqual(Array.from({ length: 7 }, next).sort(), expected);
  }
  for (const shape of Object.values(TETROMINOES)) {
    assert.equal(shape.flat().filter(Boolean).length, 4);
  }
});

test('movement respects walls, floor, settled cells, and single-cell translations', () => {
  const game = gameWith();
  for (const args of [[2, 0], [1, 1], [0, -1], [0, 0], [0.5, 0]]) {
    assert.equal(game.move(...args), false);
  }
  while (game.move(-1)) {}
  assert.equal(game.active.x, 0);
  assert.equal(game.move(-1), false);
  while (game.move(1)) {}
  assert.equal(game.active.x, 8);
  assert.equal(game.move(1), false);
  game.board[2][8] = 'T';
  assert.equal(game.move(0, 1), false);
  assert.equal(game.active.y, 0);
  game.board[2][8] = null;
  while (game.move(0, 1)) {}
  assert.equal(game.active.y, 18);
  assert.equal(game.move(0, 1), false);
  assert.equal(game.board.flat().filter(Boolean).length, 0, 'movement alone does not lock');
});

test('collision checks occupied cells only, including all board boundaries', () => {
  const board = createBoard();
  const piece = { shape: [[1]], x: 0, y: 0 };
  assert.equal(collides(board, piece), false);
  for (const [x, y] of [[-1, 0], [10, 0], [0, -1], [0, 20]]) {
    assert.equal(collides(board, { ...piece, x, y }), true);
  }
  board[0][0] = 'J';
  assert.equal(collides(board, piece), true);
  assert.equal(collides(board, { shape: [[0, 1]], x: -1, y: 1 }), false);
});

test('rotation is reversible and does not mutate the original matrix or templates', () => {
  const game = gameWith('T');
  const original = structuredClone(game.active.shape);
  const clockwise = rotateMatrix(original);
  assert.deepEqual(clockwise, [[0, 1, 0], [0, 1, 1], [0, 1, 0]]);
  assert.deepEqual(rotateMatrix(clockwise, false), original);
  assert.equal(game.rotate(), true);
  assert.deepEqual(game.active.shape, clockwise);
  assert.equal(game.rotate(false), true);
  assert.deepEqual(game.active.shape, original);
  assert.deepEqual(TETROMINOES.T, original);
});

test('rotation kicks away from walls and rejects rotations blocked by the floor', () => {
  const game = gameWith('I');
  game.rotate();
  while (game.move(-1)) {}
  assert.equal(game.active.x, -2);
  assert.equal(game.rotate(), true);
  assert.equal(game.active.x, 0);
  assert.equal(collides(game.board, game.active), false);
  while (game.move(0, 1)) {}
  const before = structuredClone(game.active);
  assert.equal(game.rotate(), false);
  assert.deepEqual(game.active, before);
});

test('gravity descends then locks on support and spawns the next piece', () => {
  const game = gameWith();
  assert.equal(game.lock(), false, 'cannot lock in midair');
  assert.equal(game.tick(), true);
  assert.equal(game.active.y, 1);
  while (game.active.y < 18) assert.equal(game.tick(), true);
  assert.equal(game.tick(), false);
  assert.deepEqual(game.board.slice(18).map(row => row.slice(4, 6)), [['O', 'O'], ['O', 'O']]);
  assert.equal(game.board.flat().filter(Boolean).length, 4);
  assert.equal(game.active.y, 0);
  assert.equal(game.gameOver, false);
});

test('hard drop stops above settled blocks, locks, and spawns immediately', () => {
  const game = gameWith();
  game.board[17][4] = 'J';
  assert.equal(game.hardDrop(), 15);
  assert.equal(game.board[17][4], 'J');
  assert.equal(game.board[15][4], 'O');
  assert.equal(game.board[16][5], 'O');
  assert.equal(game.active.y, 0);
});

for (const [count, score] of [[1, 100], [2, 300], [3, 500], [4, 800]]) {
  test(`clearing ${count} lines awards ${score} points and preserves remaining rows`, () => {
    const game = gameWith();
    game.board[19 - count][0] = 'J';
    for (let y = 20 - count; y < 20; y++) game.board[y].fill('T');
    assert.equal(game.clearLines(), count);
    assert.equal(game.lines, count);
    assert.equal(game.score, score);
    assert.equal(game.board.length, 20);
    assert.equal(game.board[19][0], 'J');
    assert.ok(game.board.slice(0, count).every(row => row.every(cell => cell === null)));
    assert.equal(game.clearLines(), 0);
    assert.equal(game.score, score);
    game.board[19].fill('L');
    assert.equal(game.clearLines(), 1);
    assert.equal(game.lines, count + 1);
    assert.equal(game.score, score + 100);
  });
}

test('locking clears completed lines before checking the next spawn', () => {
  const game = gameWith('I');
  game.board[19].fill('J');
  game.board[19].fill(null, 3, 7);
  assert.equal(game.hardDrop(), 18);
  assert.equal(game.lines, 1);
  assert.equal(game.score, 100);
  assert.ok(game.board.every(row => row.every(cell => cell === null)));
  assert.equal(game.active.type, 'I');
  assert.equal(game.gameOver, false);
});

test('blocked spawn ends the game without overwriting blocks; later actions are inert', () => {
  const game = gameWith();
  game.board[0][4] = 'J';
  game.hardDrop();
  assert.equal(game.gameOver, true);
  assert.equal(game.active, null);
  const board = structuredClone(game.board);
  assert.equal(game.board[0][4], 'J');
  assert.equal(game.move(1), false);
  assert.equal(game.rotate(), false);
  assert.equal(game.tick(), false);
  assert.equal(game.hardDrop(), 0);
  assert.equal(game.lock(), false);
  assert.equal(game.spawn(), false);
  assert.deepEqual(game.board, board);
});
