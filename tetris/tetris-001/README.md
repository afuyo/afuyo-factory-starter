# Terminal Tetris

Requires Node.js 18 or newer and an interactive terminal at least 64 columns
wide and 24 rows tall. No packages need installing.

```sh
npm start
```

The entire game display, including the 10×20 board, score, next piece, controls,
and game-over message, fits in 24 rows. If the terminal is too small, resize it
to continue; gameplay is suspended until it fits again.

## Controls

| Key | Action |
| --- | --- |
| Left / Right | Move piece |
| Up | Rotate clockwise |
| Down | Soft drop |
| Space | Hard drop and lock |
| P | Pause / resume |
| R | Restart, including after game over |
| Q / Escape / Ctrl+C | Quit |

Fill horizontal lines to clear them. Clearing 1–4 lines awards 100, 300, 500,
or 800 points multiplied by the current level. Soft drops earn one point per
row, hard drops two. Every ten cleared lines increases the level and falling
speed. The game ends when a new piece cannot spawn.

Quitting restores the cursor, terminal input mode, and previous screen.

## Tests

```sh
npm test
```

Tests cover the engine, the 24-row layout, keyboard controls, pause/restart,
resize handling, game over, and terminal cleanup.
