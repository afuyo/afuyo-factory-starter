#!/usr/bin/env python3
import argparse
import subprocess
import json
from pathlib import Path

def main():
    parser = argparse.ArgumentParser(description="Run the software factory.")
    parser.add_argument("--seed")
    parser.add_argument("--target", required=True)
    parser.add_argument("--agent", default="pi")
    parser.add_argument("--model", help="Model to pass to the coding agent")
    parser.add_argument("--all", action="store_true")
    args = parser.parse_args()
    if args.seed is None:
        parser.error("No seed was provided; use --seed <file>")
    print(f"Running factory with seed {args.seed}, target {args.target}, agent {args.agent}")
    seed = Path(args.seed).resolve()
    if not seed.is_file():
        parser.error(f"No seed file found at {seed}")
    target = Path(args.target).resolve()
    target.mkdir(parents=True, exist_ok=True)
    repo = subprocess.run(
        ["git", "rev-parse", "--show-toplevel"],
        cwd=target,
        capture_output=True,
    )
    if repo.returncode != 0:
        subprocess.run(["git", "init", "--quiet"], cwd=target, check=True)
    plan = target / ".factory" / "plan.md"
    prompt = (
           f"Read the seed at {seed}. If {plan} doesn't exist, write a task plan there. "
           "Otherwise, do the first unfinished task and mark it done. "
           'End with a JSON line containing a boolean "complete" field.'
       )
    agent_command = [args.agent, "--no-session"]
    if args.model:
        agent_command.extend(["--model", args.model])
    agent_command.extend(["-p", prompt])

    while True:
        try:
            answer = subprocess.run(
                agent_command,
                cwd=target, check=True, stdout=subprocess.PIPE, text=True,
            ).stdout
        except OSError as exc:
            raise SystemExit(f"Could not run the agent: {exc}") from None

        for line in reversed(answer.splitlines()):
            try:
                result = json.loads(line)
                break
            except json.JSONDecodeError:
                continue
        else:
            raise SystemExit("Could not read the agent's result")

        if not isinstance(result, dict) or type(result.get("complete")) is not bool:
            raise SystemExit("Could not read the agent's result")

        print(json.dumps(result))
        subprocess.run(["git", "add", "--", "."], cwd=target, check=True)
        changes = subprocess.run(
            ["git", "diff", "--cached", "--quiet", "--", "."], cwd=target
        )
        if changes.returncode == 1:
            subprocess.run(
                ["git", "commit", "-m", "Record factory pass", "--", "."],
                cwd=target,
                check=True,
            )
        else:
            changes.check_returncode()

        if not args.all or result["complete"]:
            break


if __name__ == "__main__":
    main()
