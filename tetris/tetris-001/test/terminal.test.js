'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { Game } = require('../src/engine');
const { render } = require('../src/terminal');

test('complete display stays within 24 rows and 63 columns in every state', () => {
  const game = new Game();
  for (const state of ['playing', 'paused', 'game-over']) {
    game.gameOver = state === 'game-over';
    const screen = render(game, state === 'paused');
    const rows = screen.split('\n');
    assert.equal(rows.length, 24);
    assert.ok(rows.every(row => row.length < 64));
    assert.match(screen, /Score: 0/);
    assert.match(screen, /Space drop/);
    assert.equal(rows.filter(row => row.startsWith('|')).length, 20);
    if (state === 'game-over') assert.match(screen, /GAME OVER/);
    if (state === 'paused') assert.match(screen, /PAUSED/);
  }
});

test('render includes the falling piece without changing the board', () => {
  const game = new Game();
  const before = JSON.stringify(game.board);
  assert.match(render(game), /\[\]/);
  assert.equal(JSON.stringify(game.board), before);
});
