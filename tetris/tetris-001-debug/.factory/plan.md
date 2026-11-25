# Terminal Tetris task plan

- [x] Implement a standalone game engine and automated tests: a 10×20 board, seven tetrominoes, spawning, collision, movement, rotation, gravity, hard drop, locking, line clears, scoring, and game over when a new piece cannot spawn.
- [ ] Connect the engine to a Node.js terminal app launched by `npm start`. Handle movement, rotation, drop, restart, and quit; run gravity on a timer and restore the terminal on exit. Render the 20 board rows, two borders, one score row, and one controls/status row, with game over replacing the status text rather than adding a row. Avoid wrapping or scrolling on a terminal that fits the layout; show a compact resize message if it does not.
- [ ] Run the automated tests and verify launch, input, exit, and the 24-row limit in a terminal or pseudo-terminal, both during play and at game over. Document launch and controls in a short README.
