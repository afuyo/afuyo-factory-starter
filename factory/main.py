#!/usr/bin/env python3
import argparse
import json
from pathlib import Path
import subprocess
import sys


def commit_target(target):
    subprocess.run(["git", "add", "--", str(target)], cwd=target, check=True)
    changes = subprocess.run(
        ["git", "diff", "--cached", "--quiet", "--", str(target)], cwd=target
    )
    if changes.returncode:
        subprocess.run(
            ["git", "commit", "--only", "-qm", "Record factory pass", "--", str(target)],
            cwd=target, check=True,
        )


def main():
    parser = argparse.ArgumentParser(description="Build software from a seed.")
    parser.add_argument("--seed", help="Seed file (required).")
    parser.add_argument("--target", help="Output folder (required).")
    parser.add_argument("--agent", default="pi")
    parser.add_argument("--all", action="store_true", help="Run until the agent reports completion.")
    args = parser.parse_args()
    if not args.seed or not Path(args.seed).is_file():
        parser.error("There is no seed: choose an existing file with --seed.")
    if not args.target:
        parser.error("A target is required: choose a folder with --target.")
    target = Path(args.target).resolve()
    target.mkdir(parents=True, exist_ok=True)
    repository = subprocess.run(
        ["git", "rev-parse", "--show-toplevel"], cwd=target,
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    if repository.returncode:
        subprocess.run(["git", "init", "-q"], cwd=target, check=True)
    prompt = (
        f"Seed: {Path(args.seed).resolve()}\nPlan: {target / '.factory/plan.md'}\n"
        "Read the seed. If no plan exists, write a short task plan at the plan path, "
        "with every task unfinished, and do no product work this pass. "
        "Otherwise read the plan, implement only the next unfinished task in the "
        "current directory, and mark it done in the plan. Do not redo completed tasks. "
        "Do not make Git commits; the factory commits your work and plan. "
        'End with one line of JSON containing the boolean field "complete": true '
        'when no tasks remain, false otherwise. You may include a "task" description.'
    )
    while True:
        try:
            answer = subprocess.run(
                [args.agent, "--print", "--no-session", prompt],
                cwd=target, capture_output=True, text=True, check=True,
            )
        except (OSError, subprocess.CalledProcessError) as error:
            print(f"Could not run the agent: {error}", file=sys.stderr)
            return 1
        result = None
        for line in reversed(answer.stdout.splitlines()):
            try:
                result = json.loads(line)
                break
            except json.JSONDecodeError:
                continue
        if not isinstance(result, dict) or not isinstance(result.get("complete"), bool):
            print("Could not read the agent's result.", file=sys.stderr)
            return 1
        commit_target(target)
        print(json.dumps(result), flush=True)
        if result["complete"] or not args.all:
            if result["complete"] and args.all:
                print("factory stopped")
            return 0


if __name__ == "__main__":
    sys.exit(main())
