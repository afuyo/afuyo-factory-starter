'use strict';

const { WIDTH, HEIGHT } = require('./engine');

const BORDER = `+${'-'.repeat(WIDTH)}+`;
const COMPACT_PANEL_WIDTH = 10;
const WIDE_PANEL_WIDTH = 23;
const GAP = '  ';
const FRAME_HEIGHT = HEIGHT + 2;

// Returns plain text; the caller is responsible for positioning the cursor.
function render(game, columns = 80, rows = 24) {
  // Leave the final column blank so terminals never enter automatic wrap.
  const width = Math.max(0, columns - 1);
  const panelSpace = width - BORDER.length - GAP.length;
  if (rows < 1 || width === 0) return '';
  if (rows < FRAME_HEIGHT || panelSpace < COMPACT_PANEL_WIDTH) {
    return 'Resize terminal to at least 25x22'.slice(0, width);
  }

  const cells = game.board.map(row => row.map(cell => cell ?? '.'));
  for (const [x, y] of game.activeCells()) cells[y][x] = game.active.type;
  const board = [BORDER, ...cells.map(row => `|${row.join('')}|`), BORDER];
  const wide = panelSpace >= WIDE_PANEL_WIDTH;
  const panel = wide
    ? ['TETRIS', '', `Score: ${game.score}`, `Lines: ${game.lines}`, '',
        'A / D   Move', 'W       Rotate', 'S       Soft drop', 'Space   Hard drop',
        'R       Restart', 'Q       Quit']
    : ['TETRIS', '', 'Score:', ...numberRows(game.score), 'Lines:', ...numberRows(game.lines), '',
        'A/D Move', 'W Rotate', 'S Soft', 'Space Hard', 'R Restart', 'Q Quit'];
  if (game.gameOver) panel.push('', 'GAME OVER', 'R: Restart');

  return board.map((line, index) => {
    const label = panel[index];
    return label ? line + GAP + label.slice(0, panelSpace) : line;
  }).join('\n');
}

function numberRows(value) {
  return String(value).match(/.{1,10}/g);
}

module.exports = { render };
