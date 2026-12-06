#!/usr/bin/env python3
import os
import sys
from pathlib import Path

workspace = Path(__file__).resolve().parents[1]
with (workspace / "doer.log").open("a") as log:
    log.write(f"{os.environ['TEST_HARNESS_NAME']}\n")
call_number = len((workspace / "doer.log").read_text().splitlines())
(workspace / f"doer-prompt-{call_number}.txt").write_text(sys.argv[-1])

plan = Path(".factory/plan.md")
todo = "Still to do: " if os.getenv("TEST_DOER_PROSE") else "- [ ] "
for line in plan.read_text().splitlines():
    if line.startswith(todo):
        task = line.removeprefix(todo)
        filename = os.getenv("TEST_DOER_FILENAME", f"{task}.txt")
        Path(filename).write_text("written by the fake doer\n")
        break

print("{}")
