import { Game } from './game.js';
import { attachControls } from './controls.js';
import { drawGame } from './render.js';

const game = new Game();

try {
  attachControls(game, {
    onChange: () => drawGame(game),
  });
  process.stdout.write('\x1b[2J');
  drawGame(game);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
