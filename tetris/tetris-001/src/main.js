import { emitKeypressEvents } from 'node:readline';
import { Game, WIDTH } from './game.js';
import { renderFrame } from './render.js';

const ENTER_SCREEN = '\x1b[?1049h\x1b[?25l';
const LEAVE_SCREEN = '\x1b[?25h\x1b[?1049l';
const GRAVITY_MS = 500;
const { stdin, stdout } = process;

if (stdin.isTTY && stdout.isTTY) {
  play();
} else {
  console.error('Tetris needs an interactive terminal. Run npm start in a terminal to play.');
}

function play() {
  let game = new Game();
  const wasRaw = stdin.isRaw;
  let timer;

  function draw() {
    const { columns = 80, rows = 24 } = stdout;
    const frame = renderFrame(game).split('\n');
    if (rows < frame.length || columns < WIDTH * 2 + 2) {
      stdout.write(`\x1b[H\x1b[J${'Resize the terminal'.slice(0, columns)}`);
      return;
    }
    if (frame.at(-1).length > columns) frame[frame.length - 1] = '←→ ↑ ↓ Space R Q';
    // Don't write a newline after row 24: it would scroll a 24-row terminal.
    stdout.write(`\x1b[H${frame.map(row => `${row.slice(0, columns)}\x1b[K`).join('\r\n')}`);
  }

  function resetGravity() {
    clearInterval(timer);
    timer = setInterval(() => {
      if (game.gameOver) return;
      game.tick();
      draw();
    }, GRAVITY_MS);
  }

  function onKey(_text, key) {
    if (!key) return;
    if (key.ctrl && key.name === 'c') return interrupt();
    if (key.name === 'q' || key.name === 'escape') return stop();
    if (key.name === 'r') {
      game = new Game();
      resetGravity();
    } else if (game.gameOver) {
      return;
    } else {
      switch (key.name) {
        case 'left': game.move(-1); break;
        case 'right': game.move(1); break;
        case 'up': game.rotate(); break;
        case 'down': game.softDrop(); break;
        case 'space': game.hardDrop(); break;
        default: return;
      }
    }
    draw();
  }

  function stop() {
    clearInterval(timer);
    stdin.off('keypress', onKey);
    stdin.off('end', stop);
    stdout.off('resize', draw);
    process.off('SIGINT', interrupt);
    process.off('SIGTERM', terminate);
    stdin.setRawMode(wasRaw);
    stdin.pause();
    stdout.write(LEAVE_SCREEN);
  }

  function interrupt() {
    process.exitCode = 130;
    stop();
  }

  function terminate() {
    process.exitCode = 143;
    stop();
  }

  emitKeypressEvents(stdin);
  stdin.setRawMode(true);
  stdin.on('keypress', onKey);
  stdin.once('end', stop);
  stdout.on('resize', draw);
  process.once('SIGINT', interrupt);
  process.once('SIGTERM', terminate);
  stdout.write(ENTER_SCREEN);
  draw();
  resetGravity();
  stdin.resume();
}
