'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createGame, hardDrop } = require('./game');
const { frameLines, render } = require('./terminal');

function assertFrame(lines) {
  assert.equal(lines.length, 24);
  assert.ok(lines.every(line => /^[ -~]{1,79}$/.test(line)));
  assert.equal(lines[0], '+--------------------+');
  assert.equal(lines[21], lines[0]);
  assert.ok(lines.slice(1, 21).every(line => /^\|.{20}\|$/.test(line)));
  assert.match(lines[23], /Left\/Right: Move.*Up: Rotate.*Down: Drop.*Space: Hard drop.*Q: Quit/);
}

test('frame draws the active piece and locked blocks without changing the board', () => {
  const game = createGame(() => 'T');
  game.board[0][0] = 'L';
  const state = structuredClone({ board: game.board, active: game.active });
  const lines = frameLines(game);
  assertFrame(lines);
  assert.equal(lines[1], '|LL      TT          |');
  assert.equal(lines[2], '|      TTTTTT        |');
  assert.equal(lines[22], 'Score: 0');
  assert.deepEqual({ board: game.board, active: game.active }, state);
});

test('a blocked spawn shows game over beside the score in the same frame', () => {
  const game = createGame(() => 'O');
  game.board[2][4] = 'J';
  hardDrop(game);
  assert.equal(game.gameOver, true);
  game.score = 800;
  const lines = frameLines(game);
  assertFrame(lines);
  assert.equal(lines[22], 'Score: 800 | GAME OVER');
});

test('each TTY redraw addresses the same 24 rows and never emits a newline', () => {
  const game = createGame(() => 'I');
  const writes = [];
  const output = { isTTY: true, write: data => writes.push(data) };
  render(game, output);
  hardDrop(game);
  render(game, output);
  assert.equal(writes.length, 2);
  assert.notEqual(writes[0], writes[1]);
  for (const data of writes) {
    assert.doesNotMatch(data, /[\r\n]/);
    const rows = [...data.matchAll(/\x1b\[(\d+);1H([ -~]+)\x1b\[K/g)];
    assert.equal(rows.map(row => row[0]).join(''), data);
    assert.deepEqual(rows.map(row => Number(row[1])), Array.from({ length: 24 }, (_, i) => i + 1));
    assertFrame(rows.map(row => row[2]));
  }
});

test('redirected output receives plain text', () => {
  const game = createGame(() => 'I');
  let text;
  render(game, { write: data => { text = data; } });
  assert.equal(text, `${frameLines(game).join('\n')}\n`);
});
