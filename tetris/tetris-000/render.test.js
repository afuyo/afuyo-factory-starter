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
  assert.equal(lines[23], '←/→: move | ↑/X: rotate | ↓: soft drop | Space: hard drop | Q/Esc/^C: quit');
  assert.ok(lines[23].length <= 80, 'controls fit on a standard terminal row');
  assert.ok(!render(board).endsWith('\n'), 'no trailing newline that scrolls the display');
  assert.equal(render(board, 120, null, 3).split('\r\n')[0], 'TETRIS | Score: 120 | Lines: 3');
});
