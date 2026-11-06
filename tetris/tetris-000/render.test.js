'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { WIDTH, HEIGHT, render } = require('./render');
const { tick } = require('./gravity');
const { spawnPiece } = require('./pieces');

test('blocked spawn shows game over and restart controls within 24 rows', () => {
  const board = Array.from({ length: HEIGHT }, () => Array(WIDTH).fill(0));
  const stats = { score: 300, lines: 2 };
  let piece = spawnPiece(WIDTH, () => 1 / 7);
  while (piece) piece = tick(board, piece, () => 1 / 7, stats);
  const before = JSON.stringify(board);
  const lines = render(board, stats.score, piece, stats.lines, !piece).split('\r\n');
  assert.equal(lines.length, 24);
  assert.equal(lines[0], 'TETRIS | Score: 300 | Lines: 2');
  assert.equal(lines[23], 'GAME OVER | R: restart | Q/Esc/^C: quit');
  assert.equal(JSON.stringify(board), before);
  assert.ok(!render(board, 0, spawnPiece(WIDTH)).includes('GAME OVER'));
});

test('pause status keeps the board and scores visible within 24 rows', () => {
  const board = Array.from({ length: HEIGHT }, () => Array(WIDTH).fill(0));
  const piece = spawnPiece(WIDTH);
  const playing = render(board, 120, piece, 3).split('\r\n');
  const paused = render(board, 120, piece, 3, false, true).split('\r\n');
  assert.equal(paused.length, 24);
  assert.deepEqual(paused.slice(0, 23), playing.slice(0, 23));
  assert.equal(paused[23], 'PAUSED | P: resume | Q/Esc/^C: quit');
  assert.ok(paused[23].length <= 80);
  assert.ok(render(board, 0, null, 0, true, true).includes('GAME OVER'));
});

for (const state of ['playing', 'paused', 'game-over']) {
  test(`${state} display fits 80 columns by 24 rows with every piece and large totals`, () => {
    const board = Array.from({ length: HEIGHT }, (_, y) =>
      Array.from({ length: WIDTH }, (_, x) => y > 10 && x % 2 === 0 ? 1 : 0));
    for (let i = 0; i < 7; i++) {
      const piece = state === 'game-over' ? null : spawnPiece(WIDTH, () => (i + 0.5) / 7);
      const before = structuredClone({ board, piece });
      const display = render(board, 123456789, piece, 123456,
        state === 'game-over', state === 'paused');
      const rows = display.split('\r\n');
      assert.equal(rows.length, 24);
      assert.ok(rows.every(row => Array.from(row).length <= 80), 'no wrapped rows');
      assert.ok(rows.slice(2, 22).every(row => row.length === 22));
      assert.ok(!display.endsWith('\n'), 'no extra scrolling row');
      assert.deepEqual({ board, piece }, before, 'rendering must not change game state');
    }
  });
}

test('empty board, score, borders and controls fit exactly 24 rows', () => {
  const board = Array.from({ length: HEIGHT }, () => Array(WIDTH).fill(0));
  const lines = render(board).split('\r\n');

  assert.equal(WIDTH, 10);
  assert.equal(HEIGHT, 20);
  assert.equal(lines.length, 24);
  assert.equal(lines[0], 'TETRIS | Score: 0 | Lines: 0');
  assert.equal(lines[1], '+--------------------+');
  assert.deepEqual(lines.slice(2, 22), Array(20).fill('|                    |'));
  assert.equal(lines[22], lines[1]);
  assert.equal(lines[23], '←/→: move | ↑/X: rotate | ↓: drop | Space: hard drop | P: pause | Q/Esc/^C: quit');
  assert.ok(lines[23].length <= 80, 'controls fit on a standard terminal row');
  assert.ok(!render(board).endsWith('\n'), 'no trailing newline that scrolls the display');
  assert.equal(render(board, 120, null, 3).split('\r\n')[0], 'TETRIS | Score: 120 | Lines: 3');
});
