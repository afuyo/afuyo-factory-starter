import { WIDTH } from './game.js';

const BORDER = `+${'-'.repeat(WIDTH * 2)}+`;
const CONTROLS = 'Left/Right move | Up turn | Down soft drop | Space hard drop | R reset | Q quit';

// Return a complete frame without terminal escapes or a trailing newline.
export function renderFrame(game) {
  const board = game.board.map(row => [...row]);
  if (game.active) {
    for (const { x, y } of game.cells()) board[y][x] = game.active.kind;
  }
  const rows = board.map(row => `|${row.map(cell => (cell ?? ' ').repeat(2)).join('')}|`);
  const status = `Score: ${game.score}${game.gameOver ? ' | GAME OVER' : ''}`;
  return [BORDER, ...rows, BORDER, status, CONTROLS].join('\n');
}
