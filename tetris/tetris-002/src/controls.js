import { emitKeypressEvents } from 'node:readline';

// Returns true for a recognized gameplay key. Quit is handled separately so
// input ownership and process lifetime stay outside the game rules.
export function handleGameKey(game, key = {}) {
  if (game.gameOver) return false;
  switch (key.name) {
    case 'left':
    case 'a':
      game.move(-1);
      break;
    case 'right':
    case 'd':
      game.move(1);
      break;
    case 'down':
    case 's':
      game.tick();
      break;
    case 'up':
    case 'w':
    case 'x':
      game.rotate();
      break;
    case 'z':
      game.rotate(false);
      break;
    case 'space':
      game.hardDrop();
      break;
    default:
      return false;
  }
  return true;
}

export function attachControls(game, {
  input = process.stdin,
  onChange = () => {},
  onQuit = () => {},
} = {}) {
  if (!input.isTTY || typeof input.setRawMode !== 'function') {
    throw new Error('Tetris requires an interactive terminal.');
  }

  const wasRaw = Boolean(input.isRaw);
  const wasPaused = input.isPaused();
  let detached = false;
  function detach() {
    if (detached) return;
    detached = true;
    input.removeListener('keypress', onKeypress);
    try {
      input.setRawMode(wasRaw);
    } finally {
      // A fresh process stdin reports isPaused() === false even before it
      // starts reading. Leaving it resumed keeps the real terminal alive after
      // quit/game over; relinquish it when no keypress consumer remains.
      if (wasPaused || input.listenerCount('keypress') === 0) input.pause();
    }
  }
  function onKeypress(_text, key = {}) {
    if (key.name === 'q' || (key.ctrl && key.name === 'c')) {
      try {
        detach();
      } finally {
        onQuit();
      }
      return;
    }
    // Do not treat terminal shortcuts such as Ctrl+Z as gameplay keys.
    if (key.ctrl || key.meta) return;
    if (handleGameKey(game, key)) onChange(game);
  }

  try {
    emitKeypressEvents(input);
    input.setRawMode(true);
    input.on('keypress', onKeypress);
    input.resume();
  } catch (error) {
    detach();
    throw error;
  }
  return detach;
}
