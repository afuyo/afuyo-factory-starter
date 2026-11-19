// Twenty board rows, two borders, one status row, and one controls row.
// Game over replaces the status instead of adding another terminal row.
export function renderGame(game) {
  const cells = game.board.map(row => [...row]);
  if (game.active) {
    const { shape, x, y, type } = game.active;
    shape.forEach((row, dy) => row.forEach((occupied, dx) => {
      if (occupied && cells[y + dy] && x + dx >= 0 && x + dx < cells[0].length) {
        cells[y + dy][x + dx] = type;
      }
    }));
  }

  const border = `+${'-'.repeat(cells[0].length * 2)}+`;
  const status = `${game.gameOver ? 'GAME OVER' : 'Tetris'} | Score: ${game.score} | Lines: ${game.lines}`;
  const controls = 'A/D move  S down  W/X/Z turn  Space drop  Q/Ctrl+C quit';
  const rows = [
    border,
    ...cells.map(row => `|${row.map(cell => cell === null ? '  ' : '[]').join('')}|`),
    border,
    status,
    controls,
  ];
  const width = Math.max(...rows.map(row => row.length));
  return rows.map(row => row.padEnd(width)).join('\n');
}

export function drawGame(game, output = process.stdout) {
  // Erase each row to remove remnants of longer status messages. No trailing
  // newline: writing one would scroll when the terminal is exactly 24 rows.
  output.write(`\x1b[H${renderGame(game).split('\n').map(row => `\x1b[2K${row}`).join('\n')}`);
}
