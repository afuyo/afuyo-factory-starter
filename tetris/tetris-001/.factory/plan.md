# Terminal Tetris plan

- [x] Implement the Tetris game engine: board, tetromino spawning, movement, rotation, collision, locking, line clearing, scoring, and game over; add automated tests. Implemented in `src/engine.js`; `npm test` passes all 15 tests.
- [x] Add the terminal interface and `npm start`: timed falling, keyboard controls, and a complete display that fits within 24 rows, including score, controls, borders, and game-over messages. Implemented in `src/terminal.js`, with pause/restart, terminal cleanup, and resize handling; rendering tests confirm the 24-row layout. `npm test` passes all 17 tests.
- [ ] Verify automated tests and terminal gameplay, fix any issues, and document startup and controls.
