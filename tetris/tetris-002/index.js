'use strict';

const { emitKeypressEvents } = require('node:readline');
const { createGame, move, rotate, tick, softDrop, hardDrop } = require('./game');
const { render } = require('./terminal');

const GRAVITY_MS = 500;
const ENTER_SCREEN = '\x1b[?1049h\x1b[?25l';
const LEAVE_SCREEN = '\x1b[?1049l\x1b[?25h';

function play({ input = process.stdin, output = process.stdout, game = createGame() } = {}) {
  if (!input.isTTY || !output.isTTY) {
    render(game, output);
    return;
  }

  const wasRaw = input.isRaw;
  const signals = { SIGHUP: 129, SIGINT: 130, SIGTERM: 143 };
  const signalHandlers = Object.entries(signals).map(([signal, code]) => [signal, () => stop(code)]);
  let timer;
  let stopped = false;

  function stop(code) {
    if (stopped) return;
    stopped = true;
    clearInterval(timer);
    input.off('keypress', onKey);
    input.off('end', stop);
    for (const [signal, handler] of signalHandlers) process.off(signal, handler);
    input.setRawMode(wasRaw);
    input.pause();
    output.write(LEAVE_SCREEN);
    if (typeof code === 'number') process.exitCode = code;
  }

  function advance(action) {
    if (game.gameOver) return;
    action(game);
    if (game.gameOver) clearInterval(timer);
    render(game, output);
  }

  function onKey(_, key) {
    if (!key) return;
    if (key.ctrl && key.name === 'c') return stop(130);
    if (key.name === 'q') return stop();
    switch (key.name) {
      case 'left': advance(state => move(state, -1)); break;
      case 'right': advance(state => move(state, 1)); break;
      case 'up': advance(rotate); break;
      case 'down': advance(softDrop); break;
      case 'space': advance(hardDrop); break;
    }
  }

  emitKeypressEvents(input);
  try {
    input.setRawMode(true);
    output.write(ENTER_SCREEN);
    input.on('keypress', onKey);
    input.once('end', stop);
    for (const [signal, handler] of signalHandlers) process.on(signal, handler);
    render(game, output);
    if (!game.gameOver) timer = setInterval(() => advance(tick), GRAVITY_MS);
    input.resume();
  } catch (error) {
    stop();
    throw error;
  }
  return stop;
}

if (require.main === module) play();

module.exports = { play };
