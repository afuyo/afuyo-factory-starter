'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { TetrisGame } = require('../game');
const { createTerminalSession, render } = require('../main');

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

test('terminal session handles input and restores the terminal when quitting', () => {
  const stdin = new EventEmitter();
  stdin.isRaw = false;
  stdin.setRawMode = (enabled) => { stdin.isRaw = enabled; };
  stdin.resume = () => {};
  stdin.pause = () => {};
  const writes = [];
  const stdout = { columns: 30, write: (text) => writes.push(text) };
  const game = new TetrisGame({ sequence: ['T', 'O'] });
  const initialX = game.active.x;
  let intervalCallback;
  let clearedTimer;
  let exitCode;

  createTerminalSession({
    stdin,
    stdout,
    game,
    exit: (code) => { exitCode = code; },
    setInterval: (callback) => {
      intervalCallback = callback;
      return 42;
    },
    clearInterval: (timer) => { clearedTimer = timer; },
  });

  assert.equal(stdin.isRaw, true);
  assert.match(writes[0], /^\x1b\[\?1049h\x1b\[\?25l$/);
  assert.match(writes[1], /^\x1b\[2J\x1b\[H/, 'initial frame clears and homes');

  stdin.emit('data', Buffer.from('\x1b[D'));
  assert.equal(game.active.x, initialX - 1);
  assert.match(writes[2], /^\x1b\[2J\x1b\[H/, 'input redraw clears and homes');

  intervalCallback();
  assert.match(writes[3], /^\x1b\[2J\x1b\[H/, 'timer redraw clears and homes');
  stdin.emit('data', Buffer.from('q'));

  assert.equal(exitCode, 0);
  assert.equal(clearedTimer, 42);
  assert.equal(stdin.isRaw, false);
  assert.equal(stdin.listenerCount('data'), 0);
  assert.equal(writes.at(-1), '\x1b[?25h\x1b[?1049l');
});
