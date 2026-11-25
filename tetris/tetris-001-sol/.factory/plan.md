# Terminal Tetris plan

Seed: `../spec.md`. Build a playable terminal game launched with `npm start`. The full screen, including borders, score, controls, and game-over text, must fit within 24 terminal rows.

- [x] Implement a dependency-free JavaScript game engine for a 10×20 board: seven tetrominoes, randomized bags, spawning, movement, rotation, collision, gravity steps, locking, soft and hard drops, line clearing, scoring, and game over. Add deterministic engine tests using `node:test`.
- [x] Implement the terminal renderer and test its output. Use 20 board rows plus two border rows, with score, controls, and game-over text in the side panel. Keep all states within 24 rows and account for narrow terminals so line wrapping cannot break the height limit.
- [x] Wire up `npm start` and `npm test` in `package.json`. Implement the interactive loop with timed gravity, keyboard controls, restart and quit, redraws without scrolling, and cleanup of timers and terminal state on exit.
- [x] Verify the full test suite and smoke-test `npm start` in a 24-row pseudo-terminal, including controls, game over, restart, and clean exit. Document startup and controls in `README.md`.
