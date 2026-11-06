'use strict';

const WIDTH = 10;
const HEIGHT = 20;

function render(board, score = 0, activePiece = null, lines = 0, gameOver = false) {
  const border = `+${'-'.repeat(WIDTH * 2)}+`;
  const rows = board.map((row, y) => `|${row.map((cell, x) => {
    const active = activePiece &&
      activePiece.shape[y - activePiece.y]?.[x - activePiece.x];
    return cell || active ? '[]' : '  ';
  }).join('')}|`);
  return [
    `TETRIS | Score: ${score} | Lines: ${lines}`,
    border,
    ...rows,
    border,
    gameOver
      ? 'GAME OVER | R: restart | Q/Esc/^C: quit'
      : '←/→: move | ↑/X: rotate | ↓: soft drop | Space: hard drop | Q/Esc/^C: quit',
  ].join('\r\n');
}

module.exports = { WIDTH, HEIGHT, render };
