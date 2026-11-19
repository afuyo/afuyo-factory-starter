import { pathToFileURL } from 'node:url';
import { Game } from './game.js';
import { attachControls } from './controls.js';
import { drawGame } from './render.js';

export function startGame({
  game = new Game(),
  input = process.stdin,
  output = process.stdout,
  lifecycle = process,
  intervalMs = 500,
} = {}) {
  let detach = () => {};
  let timer;
  let stopped = false;
  const signals = {
    SIGINT: () => stop(130),
    SIGTERM: () => stop(143),
    SIGHUP: () => stop(129),
  };

  function stop(exitCode) {
    if (stopped) return;
    stopped = true;
    clearInterval(timer);
    lifecycle.removeListener('exit', stop);
    for (const [signal, handler] of Object.entries(signals)) {
      lifecycle.removeListener(signal, handler);
    }
    if (exitCode !== undefined) lifecycle.exitCode = exitCode;
    detach();
  }

  function update(tick = false) {
    if (stopped) return;
    try {
      if (tick) game.tick();
      drawGame(game, output);
      if (game.gameOver) stop();
    } catch (error) {
      stop(1);
      console.error(error.message);
    }
  }

  try {
    detach = attachControls(game, {
      input,
      onChange: () => update(),
      onQuit: () => stop(),
    });
    lifecycle.on('exit', stop);
    for (const [signal, handler] of Object.entries(signals)) {
      lifecycle.on(signal, handler);
    }
    output.write('\x1b[2J');
    timer = setInterval(() => update(true), intervalMs);
    update();
  } catch (error) {
    stop();
    throw error;
  }
  return stop;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    startGame();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
