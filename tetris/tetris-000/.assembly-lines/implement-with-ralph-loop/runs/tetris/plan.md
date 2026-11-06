# Terminal Tetris implementation plan

- [x] Set up a Node.js project with `npm start` that shows a terminal game shell and exits cleanly on quit or Ctrl-C, restoring terminal state.
- [x] Render an empty 10-column, 20-row board with borders, score, and controls in a complete display of at most 24 terminal rows.
- [ ] Add the seven tetromino shapes, randomized piece generation, and a visible active piece spawned on the board.
- [ ] Add left and right keyboard movement with collision checks against board edges and settled blocks.
- [ ] Add keyboard rotation with collision checks so pieces cannot rotate through walls or settled blocks.
- [ ] Add timed gravity, piece locking, and automatic spawning of the next piece so blocks accumulate during play.
- [ ] Add soft-drop and hard-drop controls and show their bindings in the compact controls display.
- [ ] Clear completed rows, shift remaining blocks downward, and update the visible score and cleared-line count.
- [ ] Detect blocked spawning as game over, show an in-place game-over message, and support restarting or quitting without exceeding 24 rows.
- [ ] Add pause and resume, suspend falling while paused, and show pause status within the existing display.
- [ ] Add automated tests for movement, rotation, locking, line clearing, scoring, and game over; verify the rendered display stays within 24 rows across playing, paused, and game-over states.
- [ ] Document startup and controls, then smoke-test `npm start` in a terminal through gameplay, restart, and clean exit; fix any remaining terminal-layout or input issues.
