# Plan: Terminal Tetris

Seed: `/mnt/c/github/afuyo-factory-starter/tetris/spec.md`

- [x] Set up a Node.js project in `tetris-003/` with an `npm start` script that launches the game directly in the terminal. Install terminal rendering/input packages only if they help.
- [x] Implement the game rules independently of terminal I/O: spawn the seven tetrominoes, apply gravity, move and rotate pieces subject to walls and collisions, lock pieces, clear full rows, update the score, and end the game when a new piece cannot spawn. Add tests for collisions, rotation, locking, line clears, scoring, and game over.
  - [x] Replace the placeholder entry point with a runtime backed by real Tetris game state.
  - [x] Add independently testable game logic and a non-empty automated test suite.
- [x] Add keyboard controls for moving left/right, rotating, soft and hard dropping, and quitting. Show the key bindings on screen, and restore the terminal (cursor, raw mode, screen) whenever the game exits.
  - [x] Prevent the controls line from wrapping in terminals narrower than 38 columns and exceeding the 24-row display limit.
  - [x] Make the top border match the width of the rendered board.
  - [x] Add renderer coverage for the 24-row budget during play and game over.
- [x] Render the board, active piece, borders, score, controls, and game-over message as a single frame of at most 24 terminal rows, redrawn in place without scrolling. Handle narrow terminals so wrapped lines do not exceed the row budget. Add a renderer test that checks the 24-row budget during play and at game over.
- [x] Verify `npm start` in a 24-row terminal: play through movement, rotation, dropping, a line clear, and game over; confirm the whole display stays visible without scrolling and that quitting restores the shell.
  - [x] Address validator finding: add uncommitted product code and automated coverage that make keyboard handling, in-place redraws, and terminal restoration independently verifiable.
  - [x] Address validator finding: assert that each frame redraw clears the terminal and homes the cursor.
