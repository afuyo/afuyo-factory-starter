import { Game } from './game.js';
import { attachControls } from './controls.js';

const game = new Game();

try {
  attachControls(game, {
    onQuit: () => console.log('Goodbye!'),
  });
  // Board rendering is added in the next task.
  console.log('Tetris controls: ←/A →/D move, ↓/S soft drop, ↑/W/X rotate, Z reverse, Space drop, Q/Ctrl+C quit.');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
