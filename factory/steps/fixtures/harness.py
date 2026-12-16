#!/usr/bin/env python3
import os
import sys
from pathlib import Path

harness = Path(__file__).resolve()
with (harness.parents[1] / "agent.log").open("a") as log:
    log.write(f"{harness.name}\n")
os.environ["TEST_HARNESS_NAME"] = harness.name
role = sys.argv[-1].splitlines()[0].removeprefix("Role: ")
config_dir = os.getenv("PI_CODING_AGENT_DIR")
login = Path(config_dir) / "auth.json" if config_dir else None
login_log = harness.parents[1] / f"{role}-login.txt"
if login is not None and login.is_file():
    login_log.write_text(str(login))
elif os.getenv("ANTHROPIC_API_KEY"):
    login_log.write_text("api-key")
if "--append-system-prompt" in sys.argv:
    index = sys.argv.index("--append-system-prompt")
    instructions = Path(sys.argv[index + 1]).read_text()
    (harness.parents[1] / f"{role}-instructions.txt").write_text(instructions)
machine = harness.with_name(f"{role}.py")
os.execv(sys.executable, [sys.executable, str(machine), *sys.argv[1:]])
