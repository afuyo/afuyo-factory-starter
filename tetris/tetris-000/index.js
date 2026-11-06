'use strict';

const readline = require('node:readline');
const { WIDTH, HEIGHT, render } = require('./render');
const { spawnPiece } = require('./pieces');
const { moveHorizontal, rotatePiece } = require('./movement');
const { tick, hardDrop } = require('./gravity');

const input = process.stdin;
const output = process.stdout;

if (!input.isTTY || !output.isTTY) {
  console.error('Tetris needs an interactive terminal. Run npm start in a terminal.');
  process.exitCode = 1;
} else {
  const wasRaw = Boolean(input.isRaw);
  let restored = false;
  let gravityTimer;

  function restoreTerminal() {
    if (restored) return;
    restored = true;
    clearInterval(gravityTimer);
    input.removeListener('keypress', onKeypress);
    input.setRawMode(wasRaw);
    input.pause();
    output.write('\x1b[?25h\x1b[?1049l');
  }

  function quit() {
    restoreTerminal();
    process.exit(0);
  }

  function onKeypress(text, key) {
    if (key && (key.name === 'q' || key.name === 'escape' ||
      (key.ctrl && key.name === 'c'))) {
      quit();
      return;
    }
    if (!activePiece) return;
    if (key && (key.name === 'down' || key.name === 'space')) {
      activePiece = key.name === 'down'
        ? tick(board, activePiece)
        : hardDrop(board, activePiece);
      if (!activePiece) clearInterval(gravityTimer);
      output.write('\x1b[H' + render(board, 0, activePiece));
    }
    if (key && (key.name === 'left' || key.name === 'right')) {
      if (moveHorizontal(board, activePiece, key.name === 'left' ? -1 : 1)) {
        output.write('\x1b[H' + render(board, 0, activePiece));
      }
    }
    if (key && (key.name === 'up' || key.name === 'x')) {
      if (rotatePiece(board, activePiece)) {
        output.write('\x1b[H' + render(board, 0, activePiece));
      }
    }
  }

  process.once('exit', restoreTerminal);
  process.once('SIGINT', quit);
  process.once('SIGTERM', quit);
  process.once('SIGHUP', quit);

  readline.emitKeypressEvents(input);
  input.on('keypress', onKeypress);
  input.setRawMode(true);
  input.resume();

  // The alternate screen preserves the user's terminal contents on exit.
  output.write('\x1b[?1049h\x1b[?25l\x1b[2J\x1b[H');
  const board = Array.from({ length: HEIGHT }, () => Array(WIDTH).fill(0));
  let activePiece = spawnPiece(WIDTH);
  output.write(render(board, 0, activePiece));
  gravityTimer = setInterval(() => {
    activePiece = tick(board, activePiece);
    if (!activePiece) clearInterval(gravityTimer);
    output.write('\x1b[H' + render(board, 0, activePiece));
  }, 700);
}
