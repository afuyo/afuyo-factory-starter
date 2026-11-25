# Terminal Tetris task plan

Seed: `../spec.md`. Work in `tetris/tetris-001-debug/`.

- [ ] Implement the game engine in JavaScript: a 10×20 board, seven tetrominoes, spawning, movement and rotation, collision, drops, locking, line clears, scoring, and game over. Add deterministic tests using Node’s built-in test runner.
- [ ] Add the terminal UI and `package.json` with `npm start` and `npm test`. Wire timed gravity, keyboard controls, restart, and quit. Render the 20 board rows, two border rows, score/status (including game over), and controls in at most 24 rows. Repaint in place without scrolling, avoid wrapping on narrow terminals, and restore terminal settings on exit.
- [ ] Test the frame dimensions during play and at game over. Run `npm test` and smoke-test `npm start` in a 24-row pseudo-terminal, checking controls, redraws, and clean exit. Fix any issues found and document how to run and play in `README.md`.
