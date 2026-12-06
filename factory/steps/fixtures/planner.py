#!/usr/bin/env python3
import json
import os
import sys
from pathlib import Path

workspace = Path(__file__).resolve().parents[1]
prompt = sys.argv[-1]
(workspace / "planner-prompt.txt").write_text(prompt)
plan = Path(".factory/plan.md")
todo, done = ("Still to do: ", "Finished: ") if os.getenv("TEST_PLANNER_PROSE") else ("- [ ] ", "- [x] ")

if not plan.exists():
    plan.parent.mkdir(exist_ok=True)
    plan.write_text(f"{todo}alpha\n{todo}beta\n")
elif "Mark the first unfinished task done now that its work is committed." in prompt:
    lines = plan.read_text().splitlines()
    for i, line in enumerate(lines):
        if line.startswith(todo):
            lines[i] = done + line.removeprefix(todo)
            break
    plan.write_text("\n".join(lines) + "\n")

print(json.dumps({"complete": not any(line.startswith(todo) for line in plan.read_text().splitlines())}))
