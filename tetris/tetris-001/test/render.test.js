import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../src/game.js';
import { renderFrame } from '../src/render.js';

const newGame = () => new Game({ random: () => 0.999 });

function frameRows(game) {
  const rows = renderFrame(game).split('\n');
  assert.equal(rows.length, 24);
  assert.ok(rows.every(row => row.length < 80), 'no wrapping in an 80-column terminal');
  assert.equal(rows[0], '+--------------------+');
  assert.equal(rows[21], rows[0]);
  assert.match(rows[23], /Left\/Right.*Up.*Down.*Space.*R reset.*Q quit/);
  return rows;
}

test('normal frame includes the active piece, locked cells, and score without mutating the board', () => {
  const game = newGame();
  game.board[19][9] = 'Z';
  game.softDrop();
  const before = game.board.map(row => [...row]);
  const rows = frameRows(game);
  assert.equal(rows[3], '|      IIIIIIII      |');
  assert.equal(rows[20], '|                  ZZ|');
  assert.equal(rows[22], 'Score: 1');
  assert.deepEqual(game.board, before);
});

test('game over shares the score row and preserves the final board', () => {
  const game = newGame();
  game.board[0][3] = 'S';
  game.hardDrop();
  const rows = frameRows(game);
  assert.equal(rows[1], '|      SS            |');
  assert.equal(rows[20], '|      IIIIIIII      |');
  assert.equal(rows[22], 'Score: 36 | GAME OVER');
});
