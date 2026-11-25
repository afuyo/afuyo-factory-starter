'use strict';

const readline = require('node:readline');
const { Game, WIDTH, HEIGHT } = require('./engine');

const ESC = '\x1b[';
const { stdin, stdout } = process;
const CONTROLS = 'Arrows move/rotate  Space drop  R reset  Q quit';
const GAME_OVER = 'Game over!  R restart  Q quit';
const BORDER = `+${'-'.repeat(WIDTH * 2)}+`;
const ROWS = HEIGHT + 4;
const COLUMNS = Math.max(BORDER.length, CONTROLS.length, GAME_OVER.length);

function frame(game) {
  return [
    BORDER,
    ...game.grid().map(row => `|${row.map(cell => cell ? cell.repeat(2) : '  ').join('')}|`),
    BORDER,
    `Score: ${game.score}  Lines: ${game.lines}`,
    game.gameOver ? GAME_OVER : CONTROLS,
  ];
}

function main() {
  if (!stdin.isTTY || !stdout.isTTY) {
    console.error('Tetris needs an interactive terminal.');
    process.exitCode = 1;
    return;
  }

  let game = new Game();
  let previousRows = 0;
  let stopped = false;
  const wasRaw = stdin.isRaw;
  const fits = () => stdout.rows >= ROWS && stdout.columns >= COLUMNS;

  function render() {
    const lines = fits()
      ? frame(game)
      : [`Resize to ${COLUMNS}x${ROWS}`.slice(0, stdout.columns)];
    let output = previousRows > lines.length ? `${ESC}2J` : '';
    previousRows = lines.length;
    for (const [index, line] of lines.entries()) {
      // Address each row without printing a newline at the bottom edge.
      output += `${ESC}${index + 1};1H${ESC}2K${line.slice(0, stdout.columns)}`;
    }
    stdout.write(output);
  }

  function stop() {
    if (stopped) return;
    stopped = true;
    clearInterval(gravity);
    stdout.off('resize', render);
    stdin.off('keypress', onKey);
    stdin.setRawMode(wasRaw);
    stdin.pause();
    stdout.write(`${ESC}?1049l${ESC}?25h`);
  }

  function onKey(_text, key) {
    if (key.name === 'q' || (key.ctrl && key.name === 'c')) {
      if (key.ctrl && key.name === 'c') process.exitCode = 130;
      stop();
      return;
    }
    if (!fits()) return;
    switch (key.name) {
      case 'left': game.move(-1); break;
      case 'right': game.move(1); break;
      case 'up': game.rotate(); break;
      case 'down': game.tick(); break;
      case 'space': game.hardDrop(); break;
      case 'r': game = new Game(); break;
      default: return;
    }
    render();
  }

  readline.emitKeypressEvents(stdin);
  stdin.setRawMode(true);
  stdin.on('keypress', onKey);
  stdout.on('resize', render);
  stdin.resume();
  const gravity = setInterval(() => {
    if (!fits() || game.gameOver) return;
    game.tick();
    render();
  }, 500);
  process.once('exit', stop);
  for (const [signal, code] of [['SIGINT', 130], ['SIGTERM', 143]]) {
    process.once(signal, () => {
      process.exitCode = code;
      stop();
    });
  }
  stdout.write(`${ESC}?1049h${ESC}?25l${ESC}2J`);
  render();
}

main();
