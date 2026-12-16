'use strict';

const { TetrisGame } = require('./game');

function render(game, columns = process.stdout.columns) {
  const availableColumns = Number.isInteger(columns) && columns > 0 ? columns : Infinity;
  const normalBoardWidth = game.width * 2 + 2;
  const cellWidth = availableColumns < normalBoardWidth ? 1 : 2;
  const fit = (line) => line.slice(0, availableColumns);
  const display = game.board.map((row) => [...row]);
  for (const [x, y] of game.cells()) {
    if (y >= 0) display[y][x] = game.active.type;
  }

  const status = game.gameOver ? 'GAME OVER' : 'TETRIS';
  const border = `+${'-'.repeat(game.width * cellWidth)}+`;
  const rows = [fit(`${status}  Score: ${game.score}`), fit(border)];
  const filled = cellWidth === 2 ? '[]' : '#';
  const empty = ' '.repeat(cellWidth);
  for (const row of display) {
    rows.push(fit(`|${row.map((cell) => (cell ? filled : empty)).join('')}|`));
  }
  rows.push(fit(border));
  const controls = availableColumns >= 36
    ? '←→ move ↑ turn ↓ soft sp hard q quit'
    : '←→M↑R↓SspHqQ';
  rows.push(fit(controls));
  return rows.join('\n');
}

function start() {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    process.stderr.write('Tetris requires an interactive terminal.\n');
    process.exitCode = 1;
    return;
  }

  const game = new TetrisGame();
  let timer;
  let closed = false;

  const draw = () => process.stdout.write(`\x1b[2J\x1b[H${render(game, process.stdout.columns)}`);
  const cleanup = () => {
    if (closed) return;
    closed = true;
    clearInterval(timer);
    process.stdin.off('data', onInput);
    if (process.stdin.isRaw) process.stdin.setRawMode(false);
    process.stdin.pause();
    process.stdout.write('\x1b[?25h\x1b[?1049l');
  };
  const quit = () => {
    cleanup();
    process.exit(0);
  };
  const onInput = (buffer) => {
    const key = buffer.toString();
    if (key === 'q' || key === '\u0003') return quit();
    if (!game.gameOver) {
      if (key === '\x1b[D' || key === 'a') game.move(-1, 0);
      else if (key === '\x1b[C' || key === 'd') game.move(1, 0);
      else if (key === '\x1b[A' || key === 'w') game.rotate();
      else if (key === '\x1b[B' || key === 's') game.softDrop();
      else if (key === ' ') game.hardDrop();
    }
    draw();
  };

  process.stdout.write('\x1b[?1049h\x1b[?25l');
  process.stdin.setRawMode(true);
  process.stdin.resume();
  process.stdin.on('data', onInput);
  process.once('exit', cleanup);
  process.once('SIGTERM', quit);
  timer = setInterval(() => {
    if (!game.gameOver) game.tick();
    draw();
  }, 600);
  draw();
}

if (require.main === module) start();

module.exports = { render, start };
