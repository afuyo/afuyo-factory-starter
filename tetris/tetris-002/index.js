'use strict';

const { createGame } = require('./game');

// The terminal renderer and input loop will take over from this startup status.
const game = createGame();
process.stdout.write(`Terminal Tetris | Score: ${game.score} | First piece: ${game.active.type}\n`);
