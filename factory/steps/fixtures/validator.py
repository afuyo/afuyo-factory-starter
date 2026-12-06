#!/usr/bin/env python3
import json
import os
import sys
from pathlib import Path

workspace = Path(__file__).resolve().parents[1]
prompts = list(workspace.glob("validator-prompt-*.txt"))
(workspace / f"validator-prompt-{len(prompts) + 1}.txt").write_text(sys.argv[-1])
mode = os.getenv("TEST_VALIDATOR_MODE")
if mode == "prose":
    print("The work looks good to me.")
else:
    message = os.getenv("TEST_VALIDATOR_MESSAGE")
    if message:
        print(message)
    rejected = mode == "never" or (mode == "once" and not prompts)
    print(json.dumps({
        "satisfied": not rejected,
        "findings": ["Add a deterministic test for the new work"] if rejected else [],
    }))
