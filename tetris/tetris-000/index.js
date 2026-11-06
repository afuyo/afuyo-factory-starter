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
  let paused = false;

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
    if (!activePiece) {
      if (key && key.name === 'r') restart();
      return;
    }
    if (key && key.name === 'p') {
      paused = !paused;
      if (paused) clearInterval(gravityTimer);
      else startGravity();
      draw();
      return;
    }
    if (paused) return;
    if (key && (key.name === 'down' || key.name === 'space')) {
      activePiece = key.name === 'down'
        ? tick(board, activePiece, Math.random, stats)
        : hardDrop(board, activePiece, Math.random, stats);
      if (!activePiece) clearInterval(gravityTimer);
      draw();
    }
    if (key && (key.name === 'left' || key.name === 'right')) {
      if (moveHorizontal(board, activePiece, key.name === 'left' ? -1 : 1)) {
        draw();
      }
    }
    if (key && (key.name === 'up' || key.name === 'x')) {
      if (rotatePiece(board, activePiece)) {
        draw();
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
  const stats = { score: 0, lines: 0 };
  function draw() {
    const display = render(board, stats.score, activePiece, stats.lines, !activePiece, paused);
    // Clear each line so shorter status text or reset scores leave no remnants.
    output.write('\x1b[H' + display.replaceAll('\r\n', '\x1b[K\r\n') + '\x1b[K');
  }

  function startGravity() {
    clearInterval(gravityTimer);
    gravityTimer = setInterval(() => {
      activePiece = tick(board, activePiece, Math.random, stats);
      if (!activePiece) clearInterval(gravityTimer);
      draw();
    }, 700);
  }

  function restart() {
    for (const row of board) row.fill(0);
    paused = false;
    stats.score = 0;
    stats.lines = 0;
    activePiece = spawnPiece(WIDTH);
    startGravity();
    draw();
  }

  draw();
  startGravity();
}
