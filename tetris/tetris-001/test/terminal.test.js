'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { Game } = require('../src/engine');
const { render, start } = require('../src/terminal');
const { PassThrough } = require('node:stream');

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

test('terminal controls, resize handling, and cleanup', t => {
  const input = new PassThrough();
  const output = new PassThrough();
  input.isTTY = output.isTTY = true;
  input.isRaw = false;
  input.setRawMode = value => { input.isRaw = value; };
  output.columns = 64;
  output.rows = 24;
  let screen = '';
  output.on('data', chunk => { screen += chunk; });
  const signals = ['SIGINT', 'SIGTERM', 'exit'];
  const listenersBefore = signals.map(signal => process.listenerCount(signal));
  const session = start({ input, output });
  t.after(() => session.stop());
  const press = name => input.emit('keypress', '', { name });
  assert.equal(input.isRaw, true);
  assert.match(screen, /TETRIS/);
  const x = session.game.active.x;
  press('left');
  assert.equal(session.game.active.x, x - 1);
  press('right');
  assert.equal(session.game.active.x, x);
  press('down');
  assert.equal(session.game.score, 1);
  press('p');
  assert.match(screen, /PAUSED/);
  const paused = JSON.stringify(session.game);
  press('space');
  assert.equal(JSON.stringify(session.game), paused);
  press('p');
  press('space');
  assert.ok(session.game.board.flat().some(Boolean));
  press('r');
  assert.equal(session.game.score, 0);
  assert.ok(session.game.board.flat().every(cell => cell === null));
  output.rows = 23;
  output.emit('resize');
  assert.match(screen, /Resize terminal/);
  const before = JSON.stringify(session.game);
  press('space');
  assert.equal(JSON.stringify(session.game), before);
  output.rows = 24;
  output.emit('resize');
  for (let i = 0; i < 30 && !session.game.gameOver; i++) press('space');
  assert.equal(session.game.gameOver, true);
  assert.match(screen, /GAME OVER/);
  press('r');
  assert.equal(session.game.gameOver, false);
  press('q');
  assert.equal(input.isRaw, false);
  assert.equal(input.listenerCount('keypress'), 0);
  assert.equal(output.listenerCount('resize'), 0);
  assert.deepEqual(signals.map(signal => process.listenerCount(signal)), listenersBefore);
  assert.ok(screen.endsWith('\x1b[?25h\x1b[?1049l'));
});

test('render includes the falling piece without changing the board', () => {
  const game = new Game();
  const before = JSON.stringify(game.board);
  assert.match(render(game), /\[\]/);
  assert.equal(JSON.stringify(game.board), before);
});
