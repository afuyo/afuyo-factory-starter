'use strict';

const WIDTH = 10;
const HEIGHT = 20;

function render(board, score = 0) {
  const border = `+${'-'.repeat(WIDTH * 2)}+`;
  const rows = board.map(row => `|${row.map(cell => cell ? '[]' : '  ').join('')}|`);
  return [
    `TETRIS | Score: ${score}`,
    border,
    ...rows,
    border,
    'Q / Esc: quit | Ctrl-C: exit',
  ].join('\r\n');
}

module.exports = { WIDTH, HEIGHT, render };
