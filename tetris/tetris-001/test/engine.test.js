'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { Game, SHAPES } = require('../src/engine');
const game = () => new Game({ random: () => 0.5 });
const piece = (type, x, y) => ({ type, x, y, matrix: SHAPES[type].map(row => row.slice()) });

test('starts with an empty 10 by 20 board and valid active piece', () => {
  const g = game();
  assert.equal(g.board.length, 20);
  assert.ok(g.board.every(row => row.length === 10 && row.every(cell => cell === null)));
  assert.equal(g.collides(g.active), false);
  assert.equal(g.gameOver, false);
  assert.equal(g.score, 0);
  assert.equal(g.level, 1);
});

test('seven-bag generator yields all seven pieces before repeating', () => {
  const g = game();
  const types = [g.active.type];
  for (let i = 0; i < 6; i++) {
    g.spawn();
    types.push(g.active.type);
  }
  assert.deepEqual(types.sort(), Object.keys(SHAPES).sort());
});

test('movement stops at walls and settled cells', () => {
  const g = game();
  g.active = piece('O', 0, 0);
  assert.equal(g.move(-1), false);
  assert.equal(g.move(1), true);
  g.board[0][3] = 'I';
  assert.equal(g.move(1), false);
  g.active = piece('O', 8, 0);
  assert.equal(g.move(1), false);
});

test('rotation cycles, reverses, and kicks away from a wall', () => {
  const g = game();
  g.active = piece('T', 3, 3);
  const original = structuredClone(g.active);
  g.rotate();
  assert.notDeepEqual(g.active.matrix, original.matrix);
  g.rotate(-1);
  assert.deepEqual(g.active, original);
  for (let i = 0; i < 4; i++) g.rotate();
  assert.deepEqual(g.active, original);
  g.active = piece('I', 0, 0);
  g.rotate();
  while (g.move(-1)) { /* reach left wall */ }
  assert.equal(g.rotate(), true);
  assert.equal(g.collides(g.active), false);
});

test('blocked rotation leaves piece unchanged', () => {
  const g = game();
  g.active = piece('T', 3, 18);
  const before = structuredClone(g.active);
  assert.equal(g.rotate(), false);
  assert.deepEqual(g.active, before);
});

test('gravity and soft drop descend; landing locks and spawns', () => {
  const g = game();
  g.active = piece('O', 4, 17);
  assert.equal(g.step(), true);
  assert.equal(g.score, 0);
  assert.equal(g.step(true), false);
  assert.equal(g.board[19][4], 'O');
  assert.equal(g.board[18][5], 'O');
  assert.equal(g.active.y, 0);
  assert.equal(g.step(true), true);
  assert.equal(g.score, 1);
});

test('hard drop awards two points per row and locks immediately', () => {
  const g = game();
  g.active = piece('O', 4, 0);
  assert.equal(g.hardDrop(), 18);
  assert.equal(g.score, 36);
  assert.equal(g.board[19][4], 'O');
  assert.equal(g.active.y, 0);
});

for (const [count, points] of [[1, 100], [2, 300], [3, 500], [4, 800]]) {
  test(`clears ${count} full rows and awards ${points} points`, () => {
    const g = game();
    for (let y = 20 - count; y < 20; y++) g.board[y].fill('J');
    g.board[19 - count][0] = 'T';
    assert.equal(g.clearLines(), count);
    assert.equal(g.score, points);
    assert.equal(g.lines, count);
    assert.equal(g.board[19][0], 'T');
    assert.ok(g.board.slice(0, count).every(row => row.every(cell => cell === null)));
  });
}

test('locking completes a line, scores it, and preserves the rest of the piece', () => {
  const g = game();
  g.board[19].fill('J');
  g.board[19][4] = g.board[19][5] = null;
  g.active = piece('O', 4, 18);
  g.step();
  assert.equal(g.lines, 1);
  assert.equal(g.score, 100);
  assert.equal(g.board[19][4], 'O');
  assert.equal(g.board[19][0], null);
});

test('level increases every ten lines and accelerates gravity', () => {
  const g = game();
  const interval = g.fallInterval;
  g.lines = 9;
  g.board[19].fill('Z');
  g.clearLines();
  assert.equal(g.level, 2);
  assert.ok(g.fallInterval < interval);
  g.board[19].fill('Z');
  g.clearLines();
  assert.equal(g.score, 300);
});

test('blocked spawn ends the game and all controls become inert', () => {
  const g = game();
  g.board[0].fill('Z');
  g.board[1].fill('Z');
  g.spawn();
  assert.equal(g.gameOver, true);
  const before = JSON.stringify(g);
  assert.equal(g.move(1), false);
  assert.equal(g.rotate(), false);
  assert.equal(g.step(), false);
  assert.equal(g.hardDrop(), 0);
  assert.equal(JSON.stringify(g), before);
  g.reset();
  assert.equal(g.gameOver, false);
  assert.equal(g.score, 0);
  assert.ok(g.board.every(row => row.every(cell => cell === null)));
});

test('display snapshot includes active cells without mutating the board', () => {
  const g = game();
  const display = g.displayBoard();
  assert.equal(display.flat().filter(Boolean).length, 4);
  assert.equal(g.board.flat().filter(Boolean).length, 0);
  display[19][0] = 'Z';
  assert.equal(g.board[19][0], null);
});
