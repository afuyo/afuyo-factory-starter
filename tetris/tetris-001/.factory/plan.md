# Terminal Tetris task plan

- [x] Create a dependency-free Node.js project with `npm start` and `npm test`. Implement the game engine: a 10×20 board, seven tetrominoes with a shuffled bag, spawning, collision checks, horizontal movement, rotation, soft/hard drop, gravity, locking, line clearing, scoring, and game over when a new piece cannot spawn. Add deterministic unit tests for these rules.
- [x] Implement a pure terminal frame renderer for the board, active piece, score, controls, and game-over status. Budget 22 rows for the bordered board and one each for score/status and controls. Add tests asserting that both normal and game-over frames fit within 24 rows.
- [x] Wire up `npm start` to an interactive terminal loop with keyboard controls, timed gravity, in-place rendering without scrolling, restart after game over, and terminal cleanup on quit or interruption. Handle non-interactive input without hanging.
- [x] Run `npm test` and smoke-test `npm start` in a 24-row pseudo-terminal, checking gameplay input, game-over/restart, and clean exit. Document how to launch the game and its controls in `README.md`.
