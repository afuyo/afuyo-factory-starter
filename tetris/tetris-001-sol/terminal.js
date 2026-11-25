'use strict';

const { emitKeypressEvents } = require('node:readline');
const { Game } = require('./engine');
const { render } = require('./renderer');

const GRAVITY_MS = 500;
const ENTER_SCREEN = '\x1b[?1049h\x1b[?25l\x1b[2J';
const LEAVE_SCREEN = '\x1b[?1049l\x1b[?25h';

function play(input, output) {
  let game = new Game();
  let timer;
  let stopped = false;
  let screenEntered = false;
  const wasRaw = input.isRaw;
  const signals = {
    SIGINT: () => stop(130),
    SIGTERM: () => stop(143),
    SIGHUP: () => stop(129),
  };

  function draw() {
    const frame = render(game, output.columns, output.rows);
    output.write(`\x1b[H${frame.replaceAll('\n', '\x1b[K\r\n')}\x1b[J`);
  }

  function startGravity() {
    clearInterval(timer);
    timer = setInterval(() => {
      if (game.gameOver) return;
      game.tick();
      draw();
    }, GRAVITY_MS);
  }

  function onKeypress(_, key = {}) {
    if (key.ctrl && key.name === 'c') return stop(130);
    if (key.name === 'q' || key.name === 'escape') return stop();
    if (key.name === 'r') {
      game = new Game();
      startGravity();
    } else {
      if (game.gameOver) return;
      switch (key.name) {
        case 'a': case 'left': game.move(-1); break;
        case 'd': case 'right': game.move(1); break;
        case 'w': case 'up': game.rotate(); break;
        case 's': case 'down': game.softDrop(); break;
        case 'space': game.hardDrop(); break;
        default: return;
      }
    }
    draw();
  }

  function onEnd() {
    stop();
  }

  function stop(code) {
    if (stopped) return;
    stopped = true;
    if (code !== undefined) process.exitCode = code;
    clearInterval(timer);
    input.off('keypress', onKeypress);
    input.off('end', onEnd);
    input.pause();
    output.off('resize', draw);
    for (const [signal, handler] of Object.entries(signals)) process.off(signal, handler);
    try {
      if (input.isRaw !== wasRaw) input.setRawMode(wasRaw);
    } finally {
      if (screenEntered) output.write(LEAVE_SCREEN);
    }
  }

  try {
    for (const [signal, handler] of Object.entries(signals)) process.on(signal, handler);
    emitKeypressEvents(input);
    input.setRawMode(true);
    input.on('keypress', onKeypress);
    input.on('end', onEnd);
    output.on('resize', draw);
    screenEntered = true;
    output.write(ENTER_SCREEN);
    draw();
    startGravity();
    input.resume();
  } catch (error) {
    stop();
    throw error;
  }
}

if (process.stdin.isTTY && process.stdout.isTTY) {
  play(process.stdin, process.stdout);
} else {
  console.error('Tetris needs an interactive terminal.');
  process.exitCode = 1;
}
