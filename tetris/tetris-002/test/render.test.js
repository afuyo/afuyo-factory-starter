import assert from 'node:assert/strict';
import { stripVTControlCharacters } from 'node:util';
import test from 'node:test';
import { Game } from '../src/game.js';
import { drawGame, renderGame } from '../src/render.js';

function assertDisplay(text, game) {
  const rows = stripVTControlCharacters(text).split('\n');
  assert.equal(rows.length, 24, 'complete display occupies exactly 24 terminal rows');
  assert.equal(text.endsWith('\n'), false, 'no trailing newline that would scroll the terminal');
  assert.equal(new Set(rows.map(row => row.length)).size, 1, 'consistent visible widths');
  assert.equal(rows[0].trimEnd(), '+--------------------+');
  assert.equal(rows[21].trimEnd(), '+--------------------+');
  for (const row of rows.slice(1, 21)) assert.match(row.trimEnd(), /^\|(?:  |\[\]){10}\|$/);
  assert.ok(rows[22].includes(`Score: ${game.score}`));
  assert.ok(rows[22].includes(`Lines: ${game.lines}`));
  assert.match(rows[23], /A\/D move.*S down.*W\/X\/Z turn.*Space drop.*Q\/Ctrl\+C quit/);
  assert.equal(rows[22].includes('GAME OVER'), game.gameOver);
  return rows;
}

for (const ended of [false, true]) {
  test(`${ended ? 'game-over' : 'active'} display includes all UI within 24 rows`, () => {
    const game = new Game({ nextPiece: () => 'O' });
    if (ended) {
      game.board[0][4] = 'J';
      game.hardDrop();
      assert.equal(game.gameOver, true);
    }
    game.score = 123456789;
    game.lines = 12345;
    assertDisplay(renderGame(game), game);
    const writes = [];
    drawGame(game, { write: text => writes.push(text) });
    assert.equal(writes.length, 1);
    assert.ok(writes[0].startsWith('\x1b[H'));
    assert.equal(writes[0].split('\x1b[2K').length - 1, 24, 'erase every row before redrawing');
    assertDisplay(writes[0], game);
  });
}

test('render overlays active and settled pieces without changing game state', () => {
  const game = new Game({ nextPiece: () => 'O' });
  game.board[19][0] = 'J';
  const before = structuredClone({ board: game.board, active: game.active });
  const rows = assertDisplay(renderGame(game), game);
  assert.equal(rows[1].slice(1, 21), '        [][]        ');
  assert.equal(rows[2].slice(1, 21), '        [][]        ');
  assert.equal(rows[20].slice(1, 21), '[]                  ');
  assert.deepEqual({ board: game.board, active: game.active }, before);
});

test('display stays within 24 rows throughout drops, line clearing, and game over', () => {
  const game = new Game({ nextPiece: () => 'O' });
  // Five squares fill two rows and exercise line clearing in rendered gameplay.
  for (const targetX of [0, 2, 4, 6, 8]) {
    while (game.active.x !== targetX) {
      assert.equal(game.move(Math.sign(targetX - game.active.x)), true);
      assertDisplay(renderGame(game), game);
    }
    game.hardDrop();
    assertDisplay(renderGame(game), game);
  }
  assert.equal(game.lines, 2);
  assert.equal(game.score, 300);
  let drops = 0;
  while (!game.gameOver && drops < 20) {
    game.hardDrop();
    assertDisplay(renderGame(game), game);
    drops++;
  }
  assert.equal(game.gameOver, true);
});
