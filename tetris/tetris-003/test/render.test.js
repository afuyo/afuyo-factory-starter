'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { TetrisGame } = require('../game');
const { render } = require('../main');

function assertFrameFits(game, columns) {
  const lines = render(game, columns).split('\n');
  assert.ok(lines.length <= 24, `frame used ${lines.length} rows`);
  assert.ok(
    lines.every((line) => line.length <= columns),
    `frame contains a line wider than ${columns} columns`,
  );
  return lines;
}

test('renderer stays within 24 rows during play in a narrow terminal', () => {
  const game = new TetrisGame({ sequence: ['T'] });
  const lines = assertFrameFits(game, 30);

  assert.equal(lines.length, 24);
  assert.match(lines.at(-1), /qQ$/);
});

test('renderer stays within 24 rows at game over in a narrow terminal', () => {
  const game = new TetrisGame({ sequence: ['O'] });
  game.gameOver = true;
  game.active = null;

  const lines = assertFrameFits(game, 30);

  assert.equal(lines.length, 24);
  assert.match(lines[0], /^GAME OVER/);
});

test('top and bottom borders match the rendered board width', () => {
  const game = new TetrisGame({ sequence: ['I'] });
  const lines = render(game, 80).split('\n');

  assert.equal(lines[1].length, lines[2].length);
  assert.equal(lines.at(-2), lines[1]);
});
