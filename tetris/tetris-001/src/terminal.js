'use strict';

const readline = require('node:readline');
const { Game } = require('./engine');

const MIN_COLUMNS = 64;
const MIN_ROWS = 24;

function render(game, paused = false) {
  const rows = [
    `TETRIS  Score: ${game.score}  Lines: ${game.lines}  Level: ${game.level}`,
    '+--------------------+',
    ...game.displayBoard().map(row => `|${row.map(cell => cell ? '[]' : '  ').join('')}|`),
    '+--------------------+',
    'Arrows move/rotate; Space drop; P pause; R reset; Q quit',
  ];
  rows[2] += `  Next: ${game.nextType}`;
  rows[4] += game.gameOver ? '  GAME OVER — R to restart' : paused ? '  PAUSED' : '';
  return rows.join('\n');
}

function start({ input = process.stdin, output = process.stdout } = {}) {
  if (!input.isTTY || !output.isTTY) {
    output.write('Tetris requires an interactive terminal. Run npm start in a terminal.\n');
    process.exitCode = 1;
    return;
  }

  const game = new Game();
  let paused = false;
  let stopped = false;
  let timer;
  const previousRaw = Boolean(input.isRaw);
  const fits = () => output.columns >= MIN_COLUMNS && output.rows >= MIN_ROWS;
  const draw = () => {
    const screen = fits() ? render(game, paused) : 'Resize terminal to at least 64 columns × 24 rows. Q quits.';
    output.write(`\x1b[H${screen}\x1b[J`);
  };
  const schedule = () => {
    clearTimeout(timer);
    if (stopped) return;
    timer = setTimeout(() => {
      if (fits() && !paused && !game.gameOver) {
        game.step();
        draw();
      }
      schedule();
    }, game.fallInterval);
  };
  const stop = () => {
    if (stopped) return;
    stopped = true;
    clearTimeout(timer);
    input.removeListener('keypress', onKey);
    output.removeListener('resize', onResize);
    process.removeListener('SIGINT', stop);
    process.removeListener('SIGTERM', stop);
    process.removeListener('exit', stop);
    input.setRawMode(previousRaw);
    input.pause();
    output.write('\x1b[?25h\x1b[?1049l');
  };
  const onKey = (text, key = {}) => {
    const name = key.name || text;
    if (name === 'q' || name === 'escape' || (key.ctrl && name === 'c')) {
      stop();
      return;
    }
    if (!fits()) return;
    if (name === 'r') {
      game.reset();
      paused = false;
    } else if (name === 'p' && !game.gameOver) {
      paused = !paused;
    } else if (!paused && !game.gameOver) {
      switch (name) {
        case 'left': game.move(-1); break;
        case 'right': game.move(1); break;
        case 'up': game.rotate(); break;
        case 'down': game.step(true); break;
        case 'space': game.hardDrop(); break;
        default: return;
      }
    } else {
      return;
    }
    draw();
    // Give a newly dropped piece (or resumed game) a full gravity interval.
    if (['r', 'p', 'space', 'down'].includes(name)) schedule();
  };
  const onResize = () => { draw(); schedule(); };

  readline.emitKeypressEvents(input);
  input.setRawMode(true);
  input.resume();
  input.on('keypress', onKey);
  output.on('resize', onResize);
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
  process.on('exit', stop);
  output.write('\x1b[?1049h\x1b[?25l\x1b[2J');
  draw();
  schedule();
  return { game, stop };
}

if (require.main === module) start();

module.exports = { render, start };
