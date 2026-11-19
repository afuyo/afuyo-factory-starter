# Terminal Tetris plan

- [x] Inspect the existing project and determine the implementation and test approach without overwriting unrelated work.
- [x] Configure the Node.js project so `npm start` launches the terminal game.
- [x] Implement the board, tetromino generation, movement, rotation, collision detection, gravity, and piece locking.
- [x] Implement completed-line clearing, scoring, and game-over detection.
- [x] Implement interactive terminal controls for moving, rotating, dropping pieces, and quitting.
- [x] Render the board, score, controls, borders, and game-over messages within a total of 24 terminal rows.
- [x] Restore terminal settings and clean up timers on quit, game over, and interruption.
  - [x] Fix raw-mode restoration exceptions preventing `onQuit()`; verify gravity stops and lifecycle listeners are removed even when detaching fails (Q and Ctrl+C regression tests pass via `npm test`).
- [x] Add and run tests for gameplay rules and the 24-row display limit, including game over.
- [ ] Smoke-test `npm start` in an interactive terminal and verify controls, gameplay, display height, and clean exit.
