'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Game, WIDTH, HEIGHT } = require('./engine');
const { render } = require('./renderer');

const newGame = () => new Game(() => 0);

function endGame(game) {
  game.bag = ['O'];
  game.board[0][4] = 'I';
  game.spawn();
}

test('draws borders, empty, active, and locked cells without changing the board', () => {
  const game = newGame();
  game.board[HEIGHT - 1][0] = 'J';
  const before = JSON.stringify(game.board);
  const frame = render(game).split('\n');
  assert.equal(frame.length, HEIGHT + 2);
  assert.ok(frame[0].startsWith('+----------+'));
  assert.equal(frame.at(-1), '+----------+');
  assert.equal(frame.at(-2), '|J.........|');
  for (const [x, y] of game.activeCells()) {
    assert.equal(frame[y + 1][x + 1], game.active.type);
  }
  assert.equal(JSON.stringify(game.board), before);
});

test('keeps score, controls, and game-over text visible at normal and compact widths', () => {
  const game = newGame();
  game.score = 12345;
  game.lines = 7;
  for (const columns of [25, 37, 38, 80]) {
    const frame = render(game, columns, 24);
    for (const label of ['Score:', '12345', 'Lines:', '7', 'Move', 'Rotate', 'Soft', 'Hard', 'Restart', 'Quit']) {
      assert.ok(frame.includes(label), `missing ${label} at ${columns} columns`);
    }
    assert.ok(!frame.includes('GAME OVER'));
  }
  endGame(game);
  for (const columns of [25, 37, 38, 80]) {
    const frame = render(game, columns, 24);
    assert.match(frame, /GAME OVER/);
    assert.match(frame, /R: Restart/);
  }
});

test('never fills the final column or exceeds available rows, even on tiny terminals', () => {
  const game = newGame();
  endGame(game);
  game.score = Number.MAX_SAFE_INTEGER;
  for (const rows of [1, 21, 22, 24, 40]) {
    for (const columns of [1, 10, 24, 25, 26, 37, 38, 80]) {
      const frame = render(game, columns, rows);
      if (columns === 1) assert.equal(frame, '');
      else if (columns < 25 || rows < 22) assert.ok(frame.startsWith('Resize'));
      else assert.ok(frame.startsWith(`+${'-'.repeat(WIDTH)}+`));
      const lines = frame.split('\n');
      assert.ok(lines.length <= Math.min(rows, 24));
      assert.ok(lines.every(line => line.length < columns));
    }
  }
});
