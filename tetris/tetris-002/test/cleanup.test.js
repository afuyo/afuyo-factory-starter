import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import test from 'node:test';
import { Game } from '../src/game.js';
import { startGame } from '../src/main.js';

for (const key of [{ name: 'q' }, { name: 'c', ctrl: true }]) {
  test(`quit with ${key.ctrl ? 'Ctrl+C' : 'Q'} cleans up when raw-mode restoration throws`, (t) => {
    t.mock.timers.enable({ apis: ['setInterval'] });
    const input = new PassThrough();
    input.isTTY = true;
    input.isRaw = false;
    input.pause();
    const restoreError = new Error('Cannot restore raw mode');
    input.setRawMode = (raw) => {
      if (!raw) throw restoreError;
      input.isRaw = raw;
    };
    t.after(() => input.destroy());

    const lifecycle = new EventEmitter();
    const events = ['exit', 'SIGINT', 'SIGTERM', 'SIGHUP'];
    // Existing listeners must survive cleanup.
    const existingListener = () => {};
    for (const event of events) lifecycle.on(event, existingListener);
    const game = new Game();
    let ticks = 0;
    const tick = game.tick.bind(game);
    game.tick = () => { ticks += 1; tick(); };
    let draws = 0;
    const stop = startGame({
      game, input, lifecycle,
      output: { write() { draws += 1; } },
      intervalMs: 100,
    });
    t.after(stop);

    t.mock.timers.tick(100);
    assert.equal(ticks, 1, 'gravity runs before quitting');
    for (const event of events) assert.equal(lifecycle.listenerCount(event), 2);

    assert.throws(() => input.emit('keypress', '', key), (error) => error === restoreError);
    assert.equal(input.listenerCount('keypress'), 0);
    assert.equal(input.isPaused(), true);
    for (const event of events) {
      assert.deepEqual(lifecycle.listeners(event), [existingListener]);
    }

    const drawsAtQuit = draws;
    t.mock.timers.tick(1000);
    assert.equal(ticks, 1, 'gravity stops despite the detach exception');
    assert.equal(draws, drawsAtQuit, 'no rendering occurs after quitting');
    assert.doesNotThrow(stop, 'cleanup is idempotent');
  });
}
