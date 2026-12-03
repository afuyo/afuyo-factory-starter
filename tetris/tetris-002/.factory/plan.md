# Terminal Tetris plan

Seed: `../spec.md`. The game must launch with `npm start` and keep its complete terminal display within 24 rows, including at game over.

- [x] Set up a Node.js project with an `npm start` script that launches the game from this directory. Use built-in terminal APIs unless a package simplifies input or rendering.
  - [x] Validator: Replace the placeholder-only entry point with a startup that uses game rules importable without the terminal UI.
  - [x] Validator: Add unit tests for the game rules and expose them via `npm test`.
- [ ] Implement and unit-test the game rules independently of the terminal: spawn tetrominoes, apply gravity and player movement, rotate and drop pieces with collision checks, lock pieces, clear full rows, update the score, and detect game over when a new piece cannot spawn.
- [ ] Render a 10×20 board within a fixed row budget: 20 playfield rows, two horizontal border rows, one score/status row, and one controls row. Show game over in the existing status row. Keep lines narrow enough to avoid wrapping in an 80-column terminal, and redraw in place without scrolling.
- [ ] Wire keyboard input and the gravity timer to the game and render loop. Display the key bindings, support quitting, and restore terminal input and cursor state on exit.
- [ ] Verify `npm start` in an 80×24 terminal. Exercise movement, rotation, dropping, line clearing and scoring, game over, and quitting. Check that the entire display stays within 24 rows during play and at game over, with no wrapped lines or redraw-induced scrolling.
