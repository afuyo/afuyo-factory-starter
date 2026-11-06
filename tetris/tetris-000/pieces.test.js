'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnPiece } = require('./pieces');
const { WIDTH, HEIGHT, render } = require('./render');

test('random selection can spawn all seven distinct tetrominoes centered at the top', () => {
  const types = [];
  const shapes = new Set();
  for (let i = 0; i < 7; i++) {
    const piece = spawnPiece(WIDTH, () => (i + 0.5) / 7);
    types.push(piece.type);
    shapes.add(JSON.stringify(piece.shape));
    assert.equal(piece.shape.flat().filter(Boolean).length, 4);
    assert.equal(piece.y, 0);
    assert.equal(piece.x, Math.floor((WIDTH - piece.shape[0].length) / 2));
    assert.ok(piece.x >= 0 && piece.x + piece.shape[0].length <= WIDTH);

    const board = Array.from({ length: HEIGHT }, () => Array(WIDTH).fill(0));
    const before = JSON.stringify(board);
    const display = render(board, 0, piece);
    assert.equal(display.split('\r\n').length, 24);
    assert.equal((display.match(/\[\]/g) || []).length, 4);
    assert.equal(JSON.stringify(board), before, 'rendering must not settle the piece');
    const firstRow = display.split('\r\n')[2];
    assert.equal(firstRow.slice(1 + piece.x * 2, 1 + (piece.x + piece.shape[0].length) * 2),
      piece.shape[0].map(cell => cell ? '[]' : '  ').join(''));
  }
  assert.deepEqual(types.sort(), ['I', 'J', 'L', 'O', 'S', 'T', 'Z']);
  assert.equal(shapes.size, 7);
});

test('spawns have independent shape data', () => {
  const first = spawnPiece(WIDTH, () => 0);
  first.shape[0][0] = 0;
  assert.equal(spawnPiece(WIDTH, () => 0).shape[0][0], 1);
});
