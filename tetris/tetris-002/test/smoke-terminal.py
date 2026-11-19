"""Real-PTY smoke checks: run with python3 test/smoke-terminal.py.

Requires POSIX, Python 3, and npm; no third-party packages. Launches the real
npm start entry point in an 80-column, 24-row terminal, not mocked streams.
"""
import errno
import fcntl
import os
from pathlib import Path
import pty
import select
import signal
import struct
import subprocess
import termios
import time
import unittest


class TerminalSmoke(unittest.TestCase):
    def setUp(self):
        self.master, self.slave = pty.openpty()
        fcntl.ioctl(self.slave, termios.TIOCSWINSZ, struct.pack('HHHH', 24, 80, 0, 0))
        self.original = termios.tcgetattr(self.slave)
        self.output = b''
        self.process = subprocess.Popen(
            ['npm', 'start'], cwd=Path(__file__).resolve().parents[1],
            stdin=self.slave, stdout=self.slave, stderr=self.slave,
            start_new_session=True,
        )
        self.addCleanup(self.cleanup)
        self.wait_for(lambda: b'Q/Ctrl+C quit' in self.output)
        self.assertFalse(termios.tcgetattr(self.slave)[3] & termios.ICANON)

    def cleanup(self):
        # Kill the whole npm/node process group if an assertion or timeout fails.
        try:
            os.killpg(self.process.pid, signal.SIGKILL)
        except ProcessLookupError:
            pass
        self.process.wait(timeout=3)
        os.close(self.master)
        os.close(self.slave)

    def collect(self, duration=0.05):
        deadline = time.monotonic() + duration
        while time.monotonic() < deadline:
            ready, _, _ = select.select([self.master], [], [], max(0, deadline - time.monotonic()))
            if ready:
                try:
                    self.output += os.read(self.master, 65536)
                except OSError as error:
                    if error.errno != errno.EIO:
                        raise
                    break

    def wait_for(self, predicate, timeout=5):
        deadline = time.monotonic() + timeout
        while not predicate():
            if time.monotonic() >= deadline:
                self.fail(f'Terminal timeout; output: {self.output[-4000:]!r}')
            self.collect()

    def frame(self):
        text = self.output.decode().split('\x1b[H')[-1]
        rows = text.replace('\x1b[2K', '').replace('\r', '').split('\n')
        self.assertEqual(len(rows), 24)
        self.assertTrue(all(len(row) <= 80 for row in rows))
        self.assertTrue(rows[0].startswith('+--------------------+'))
        self.assertIn('Score:', rows[22])
        self.assertIn('Q/Ctrl+C quit', rows[23])
        return rows

    def cells(self):
        return {(x, y) for y, row in enumerate(self.frame()[1:21])
                for x in range(10) if row[1 + x * 2:3 + x * 2] == '[]'}

    def key(self, data):
        count = self.output.count(b'\x1b[H')
        os.write(self.master, data)
        self.wait_for(lambda: self.output.count(b'\x1b[H') > count)

    def exited_cleanly(self):
        self.wait_for(lambda: self.process.poll() is not None)
        self.assertEqual(self.process.returncode, 0)
        self.assertEqual(termios.tcgetattr(self.slave), self.original)
        self.assertNotIn(b'Error', self.output)
        # An orphan node process would retain the slave and continue drawing.
        size = len(self.output)
        self.collect(0.65)
        self.assertEqual(len(self.output), size)

    def test_controls_gravity_and_q(self):
        before = self.cells()
        self.key(b'\x1b[D')  # Left arrow through readline's real escape decoder.
        moved = self.cells()
        self.assertEqual({x for x, y in moved}, {x - 1 for x, y in before})
        self.key(b'd')
        self.assertEqual({x for x, y in self.cells()}, {x for x, y in before})
        self.key(b's')
        self.assertGreater(min(y for x, y in self.cells()), min(y for x, y in before))
        before = self.cells()
        self.key(b'w')
        self.key(b'z')
        # Ignore gravity's vertical translation when comparing inverse rotations.
        normalize = lambda cells: {(x, y - min(cy for _, cy in cells)) for x, y in cells}
        self.assertEqual(normalize(self.cells()), normalize(before))
        before = self.cells()
        self.collect(0.6)
        self.assertGreater(min(y for x, y in self.cells()), min(y for x, y in before))
        self.key(b' ')
        self.assertTrue(any(y >= 18 for x, y in self.cells()))
        os.write(self.master, b'q')
        self.exited_cleanly()

    def test_ctrl_c(self):
        os.write(self.master, b'\x03')
        self.exited_cleanly()

    def test_game_over(self):
        for _ in range(30):
            if b'GAME OVER' in self.output:
                break
            self.key(b' ')
        self.assertIn(b'GAME OVER', self.output)
        self.frame()
        self.exited_cleanly()


if __name__ == '__main__':
    unittest.main(verbosity=2)
