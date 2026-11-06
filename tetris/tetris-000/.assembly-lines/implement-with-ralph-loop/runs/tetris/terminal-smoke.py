"""Exercise the real npm entry point in an 80x24 pseudo-terminal."""
import fcntl
import os
from pathlib import Path
import pty
import re
import select
import struct
import subprocess
import termios
import time

RUN = Path(__file__).resolve().parent


def smoke(quit_key, label):
    master, slave = pty.openpty()
    fcntl.ioctl(slave, termios.TIOCSWINSZ, struct.pack('HHHH', 24, 80, 0, 0))
    original = termios.tcgetattr(slave)
    process = subprocess.Popen(['npm', 'start'], stdin=slave, stdout=slave, stderr=slave)
    transcript = bytearray()

    def collect(seconds=0.2):
        end = time.monotonic() + seconds
        chunk = bytearray()
        while time.monotonic() < end:
            ready, _, _ = select.select([master], [], [], max(0, end - time.monotonic()))
            if ready:
                chunk.extend(os.read(master, 65536))
        transcript.extend(chunk)
        return bytes(chunk)

    def send(keys, seconds=0.2):
        os.write(master, keys)
        return collect(seconds)

    try:
        initial = collect(1.5)
        assert b'TETRIS | Score: 0 | Lines: 0' in initial
        assert b'\x1b[?1049h\x1b[?25l' in initial
        assert b'TETRIS' in send(b'\x1b[D\x1b[C\x1b[A\x1b[Bx')
        assert b'PAUSED' in send(b'p')
        assert not collect(0.9), 'gravity rendered while paused'
        assert not send(b'\x1b[B '), 'drop accepted while paused'
        assert b'PAUSED' not in send(b'p')
        assert b'TETRIS' in collect(0.9), 'gravity did not resume'
        for _ in range(60):
            if b'GAME OVER' in send(b' ', 0.03):
                break
        else:
            raise AssertionError('hard dropping did not reach game over')
        restarted = send(b'r')
        assert b'TETRIS | Score: 0 | Lines: 0' in restarted
        assert b'GAME OVER' not in restarted
        assert b'PAUSED' in send(b'p')
        send(quit_key)
        assert process.wait(timeout=5) == 0
        assert b'\x1b[?25h\x1b[?1049l' in transcript
        assert termios.tcgetattr(slave) == original, 'terminal modes not restored'
        frames = bytes(transcript).split(b'\x1b[H')[1:]
        for frame in frames:
            frame = frame.split(b'\x1b[?25h')[0]
            text = re.sub(rb'\x1b\[[0-9;?]*[A-Za-z]', b'', frame).decode()
            if not text:  # Initial cursor-home before the first draw.
                continue
            rows = text.split('\r\n')
            assert len(rows) == 24, (len(rows), repr(text))
            assert max(map(len, rows)) <= 80
        print(f'PASS {label}: gameplay, pause/resume, game over, restart, clean exit; {len(frames)} frames fit 80x24')
    finally:
        if process.poll() is None:
            process.terminate()
            process.wait(timeout=5)
        (RUN / f'terminal-smoke-{label}.log').write_bytes(transcript)
        os.close(master)
        os.close(slave)


smoke(b'q', 'quit')
smoke(b'\x03', 'ctrl-c')
