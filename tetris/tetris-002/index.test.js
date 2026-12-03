'use strict';

const assert = require('node:assert/strict');
const { once } = require('node:events');
const { PassThrough } = require('node:stream');
const { test } = require('node:test');
const { createGame } = require('./game');
const { play } = require('./index');

function start(t, game, isRaw = false) {
  const input = new PassThrough();
  input.isTTY = true;
  input.isRaw = isRaw;
  input.setRawMode = mode => { input.isRaw = mode; };
  const output = new PassThrough();
  output.isTTY = true;
  const writes = [];
  output.on('data', data => writes.push(data.toString()));
  t.after(play({ input, output, game }));
  return { input, output, writes };
}

test('terminal keys move, rotate and drop; Q restores the terminal', t => {
  const game = createGame(() => 'T');
  const { input, writes } = start(t, game);
  assert.equal(input.isRaw, true);
  assert.equal(writes[0], '\x1b[?1049h\x1b[?25l');
  const { x, shape } = game.active;
  input.write('\x1b[D');
  assert.equal(game.active.x, x - 1);
  input.write('\x1b[C\x1b[A\x1b[B');
  assert.equal(game.active.x, x);
  assert.notDeepEqual(game.active.shape, shape);
  assert.equal(game.active.y, 1);
  input.write(' ');
  assert.equal(game.active.y, 0);
  assert.equal(game.board.flat().filter(cell => cell === 'T').length, 4);
  input.write('Q');
  assert.equal(input.isRaw, false);
  assert.equal(input.isPaused(), true);
  assert.equal(writes.at(-1), '\x1b[?1049l\x1b[?25h');
});

test('gravity advances and redraws an idle game', { timeout: 3000 }, async t => {
  const game = createGame(() => 'O');
  const { output } = start(t, game);
  const [frame] = await once(output, 'data');
  assert.equal(game.active.y, 1);
  assert.match(frame.toString(), /OO/);
});

test('game over still renders, ignores gameplay keys and allows quitting', t => {
  const game = createGame(() => 'O');
  game.board[2][4] = 'J';
  const { input, writes } = start(t, game, true);
  input.write(' ');
  assert.equal(game.gameOver, true);
  assert.match(writes.at(-1), /GAME OVER/);
  const count = writes.length;
  input.write('\x1b[D ');
  assert.equal(writes.length, count);
  input.write('q');
  assert.equal(input.isRaw, true);
  assert.equal(writes.at(-1), '\x1b[?1049l\x1b[?25h');
});

test('noninteractive startup prints one frame without opening a session', () => {
  const writes = [];
  play({ input: {}, output: { write: text => writes.push(text) } });
  assert.equal(writes.length, 1);
  assert.equal(writes[0].trimEnd().split('\n').length, 24);
  assert.doesNotMatch(writes[0], /\x1b/);
});
