#!/usr/bin/env python3
import os
import sys
from pathlib import Path

harness = Path(__file__).resolve()
with (harness.parents[1] / "agent.log").open("a") as log:
    log.write(f"{harness.name}\n")
os.environ["TEST_HARNESS_NAME"] = harness.name
role = sys.argv[-1].splitlines()[0].removeprefix("Role: ")
machine = harness.with_name(f"{role}.py")
os.execv(sys.executable, [sys.executable, str(machine), *sys.argv[1:]])
