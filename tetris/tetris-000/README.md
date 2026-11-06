# Terminal Tetris

Requires Node.js 18 or newer and an interactive terminal at least 80 columns wide and 24 rows tall. No dependencies need installing.

```sh
npm start
```

The 10×20 board, score, cleared-line count, and controls fit in 24 terminal rows. Pieces fall automatically every 700 ms; completed rows disappear and blocks above them shift down. Clearing 1, 2, 3, or 4 rows at once earns 100, 300, 500, or 800 points respectively.

## Controls

| Key | Action |
| --- | --- |
| Left / Right arrow | Move |
| Up arrow / X | Rotate clockwise |
| Down arrow | Soft drop one row |
| Space | Hard drop and lock |
| P | Pause / resume |
| R | Restart after game over |
| Q / Escape / Ctrl-C | Quit |

When a new piece cannot spawn, the game-over message replaces the controls. Press R to reset the board and score, or quit. Quitting restores the cursor, normal keyboard input, and the previous terminal screen.

## Tests

```sh
npm test
```
