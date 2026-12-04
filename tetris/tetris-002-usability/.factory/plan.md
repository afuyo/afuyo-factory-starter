# Plan: Terminal Tetris

- [ ] Set up a Node.js project in `tetris-002-usability/` with an `npm start` script that launches the game directly in the terminal.
- [ ] Implement the game rules independently of terminal I/O: spawn tetrominoes, apply gravity, move and rotate pieces subject to collisions, lock pieces, clear full rows, update the score, and end the game when the next piece cannot spawn. Add tests for collisions, locking, line clears, scoring, and game over.
- [ ] Add responsive keyboard controls for moving, rotating, dropping, and quitting. Display the key bindings on screen and restore the terminal when the game exits.
- [ ] Render the board, active piece, borders, score, and controls as one frame of at most 24 terminal rows. Reuse an existing row for the game-over message and redraw in place so successive frames do not scroll. Account for line wrapping in a narrow terminal so the row budget is not exceeded.
- [ ] Verify `npm start` in a 24-row terminal: play through movement, rotation, dropping, a line clear, and game over; confirm the entire display stays visible without scrolling and quitting restores the shell. Add a renderer test that checks the row budget for both active play and game over.
