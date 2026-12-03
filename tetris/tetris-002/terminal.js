'use strict';

const { cells } = require('./game');

const CONTROLS = 'Left/Right: Move | Up: Rotate | Down: Drop | Space: Hard drop | Q: Quit';

function frameLines(game) {
  const board = game.board.map(row => [...row]);
  if (game.active) {
    for (const [x, y] of cells(game.active)) board[y][x] = game.active.type;
  }

  const border = `+${'--'.repeat(board[0].length)}+`;
  return [
    border,
    ...board.map(row => `|${row.map(cell => cell === null ? '  ' : cell.repeat(2)).join('')}|`),
    border,
    `Score: ${game.score}${game.gameOver ? ' | GAME OVER' : ''}`,
    CONTROLS,
  ];
}

function render(game, output = process.stdout) {
  const lines = frameLines(game);
  if (!output.isTTY) {
    output.write(`${lines.join('\n')}\n`);
    return;
  }

  // Position each row explicitly. A newline on row 24 would scroll a 24-row terminal.
  output.write(lines.map((line, i) => `\x1b[${i + 1};1H${line}\x1b[K`).join(''));
}

module.exports = { frameLines, render };
