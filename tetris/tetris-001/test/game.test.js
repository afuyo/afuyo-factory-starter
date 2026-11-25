import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game, HEIGHT, WIDTH, sevenBag } from '../src/game.js';

const newGame = () => new Game({ random: () => 0.999 });

test('each shuffled bag contains all seven kinds exactly once', () => {
  const pieces = sevenBag(() => 0);
  const take = () => Array.from({ length: 7 }, () => pieces.next().value).join('');
  assert.equal(take(), 'JLOSTZI');
  assert.equal(take(), 'JLOSTZI');
});

test('spawns a centered piece above an empty 10×20 board', () => {
  const game = newGame();
  assert.equal(game.board.length, 20);
  assert.ok(game.board.every(row => row.length === 10 && row.every(cell => cell === null)));
  assert.deepEqual(game.cells(), [3, 4, 5, 6].map(x => ({ x, y: 1 })));
});

test('horizontal moves stop at the walls and at locked cells', () => {
  const game = newGame();
  game.board[1][2] = 'J';
  assert.equal(game.move(-1), false);
  game.board[1][2] = null;
  while (game.move(-1)) { /* reach the left wall */ }
  assert.equal(Math.min(...game.cells().map(({ x }) => x)), 0);
  while (game.move(1)) { /* reach the right wall */ }
  assert.equal(Math.max(...game.cells().map(({ x }) => x)), WIDTH - 1);
});

test('rotates clockwise and kicks back inside a wall', () => {
  const game = newGame();
  assert.equal(game.rotate(), true);
  assert.deepEqual(game.cells(), [0, 1, 2, 3].map(y => ({ x: 5, y })));
  while (game.move(-1)) { /* place the vertical piece against the wall */ }
  assert.equal(game.rotate(), true);
  assert.deepEqual(game.cells().map(({ x }) => x).sort(), [0, 1, 2, 3]);
});

test('a blocked rotation leaves the piece unchanged', () => {
  const game = newGame();
  game.board[0].fill('Z');
  const before = game.cells();
  assert.equal(game.rotate(), false);
  assert.deepEqual(game.cells(), before);
});

test('gravity moves without scoring and locks against a stack', () => {
  const game = newGame();
  game.board[3][4] = 'T';
  game.tick();
  assert.equal(game.active.y, 1);
  game.tick();
  assert.deepEqual(game.board[2].slice(3, 7), ['I', 'I', 'I', 'I']);
  assert.equal(game.active.kind, 'J');
  assert.equal(game.score, 0);
});

test('soft drop scores one point per row and locks when blocked', () => {
  const game = newGame();
  for (let step = 0; step < HEIGHT - 2; step++) game.softDrop();
  assert.equal(game.score, HEIGHT - 2);
  assert.equal(game.active.kind, 'I');
  game.softDrop();
  assert.equal(game.score, HEIGHT - 2);
  assert.equal(game.board[HEIGHT - 1][3], 'I');
  assert.equal(game.active.kind, 'J');
});

test('hard drop locks immediately, clears four lines, and scores both actions', () => {
  const game = newGame();
  game.rotate();
  for (let y = HEIGHT - 4; y < HEIGHT; y++) {
    game.board[y].fill('L');
    game.board[y][5] = null;
  }
  game.board[HEIGHT - 5][0] = 'T';
  game.hardDrop();
  assert.equal(game.lines, 4);
  assert.equal(game.score, 800 + 2 * (HEIGHT - 4));
  assert.equal(game.active.kind, 'J');
  assert.equal(game.board.length, HEIGHT);
  assert.equal(game.board[HEIGHT - 1][0], 'T');
  assert.equal(game.board.flat().filter(Boolean).length, 1);
});

test('a blocked spawn ends the game and further inputs have no effect', () => {
  const game = newGame();
  game.board[0][3] = 'S';
  game.hardDrop();
  assert.equal(game.gameOver, true);
  assert.equal(game.active, null);
  assert.deepEqual(game.cells(), []);
  const board = game.board.map(row => [...row]);
  const score = game.score;
  assert.equal(game.move(1), false);
  assert.equal(game.rotate(), false);
  game.tick();
  game.softDrop();
  game.hardDrop();
  assert.deepEqual(game.board, board);
  assert.equal(game.score, score);
});
