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

function createTerminalSession(options = {}) {
  const stdin = options.stdin || process.stdin;
  const stdout = options.stdout || process.stdout;
  const game = options.game || new TetrisGame();
  const exit = options.exit || ((code) => process.exit(code));
  const setTimer = options.setInterval || setInterval;
  const clearTimer = options.clearInterval || clearInterval;
  let timer;
  let closed = false;

  const draw = () => stdout.write(`\x1b[2J\x1b[H${render(game, stdout.columns)}`);
  const cleanup = () => {
    if (closed) return;
    closed = true;
    clearTimer(timer);
    stdin.off('data', onInput);
    if (stdin.isRaw) stdin.setRawMode(false);
    stdin.pause();
    stdout.write('\x1b[?25h\x1b[?1049l');
  };
  const quit = () => {
    cleanup();
    exit(0);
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

  stdout.write('\x1b[?1049h\x1b[?25l');
  stdin.setRawMode(true);
  stdin.resume();
  stdin.on('data', onInput);
  timer = setTimer(() => {
    if (!game.gameOver) game.tick();
    draw();
  }, 600);
  draw();

  return { cleanup, draw, quit };
}

function start() {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    process.stderr.write('Tetris requires an interactive terminal.\n');
    process.exitCode = 1;
    return;
  }

  const session = createTerminalSession();
  process.once('exit', session.cleanup);
  process.once('SIGTERM', session.quit);
}

if (require.main === module) start();

module.exports = { createTerminalSession, render, start };
