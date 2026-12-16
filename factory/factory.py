#!/usr/bin/env python3
import argparse
import json
import os
import subprocess
from pathlib import Path

def positive_int(value):
    number = int(value)
    if number < 1:
        raise argparse.ArgumentTypeError("must be at least one")
    return number


def main():
    parser = argparse.ArgumentParser(description="Run the software factory.")
    parser.add_argument("--seed")
    parser.add_argument("--target", required=True)
    parser.add_argument("--agent", default="pi")
    parser.add_argument("--model", help="Model to pass to the coding agent")
    parser.add_argument("--all", action="store_true")
    parser.add_argument("--attempts", type=positive_int, default=3)
    args = parser.parse_args()
    if args.seed is None:
        parser.error("No seed was provided; use --seed <file>")
    print(f"Running factory with seed {args.seed}, target {args.target}, agent {args.agent}")
    seed = Path(args.seed).resolve()
    if not seed.is_file():
        parser.error(f"No seed file found at {seed}")
    machines = Path(__file__).resolve().parent / "machines"
    for role in ("planner", "doer", "validator"):
        if not (machines / role / "auth.json").is_file() and not os.getenv("ANTHROPIC_API_KEY"):
            raise SystemExit(f"Could not sign in the {role}: no login or API key")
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

    def run(role, prompt):
        config_path = machines / role / "machine.json"
        config = json.loads(config_path.read_text()) if config_path.is_file() else {}
        command = [config.get("harness", "pi"), "--no-session"]
        if args.model:
            command.extend(["--model", args.model])
        instructions = config_path.with_name("AGENTS.md")
        if instructions.is_file():
            command.extend(["--append-system-prompt", str(instructions)])
        env = os.environ.copy()
        env["PI_CODING_AGENT_DIR"] = str(config_path.parent)
        try:
            return subprocess.run(
                [*command, "-p", f"Role: {role}\n{prompt}"], cwd=target,
                env=env, check=True, stdout=subprocess.PIPE, text=True,
            ).stdout
        except (OSError, subprocess.CalledProcessError) as exc:
            raise SystemExit(f"Could not run the {role}: {exc}") from None

    def planner(instruction):
        answer = run("planner", (
            f"Read the seed at {seed}. The plan path is {plan}.\n"
            f"{instruction}\n"
            'End with a line of JSON containing a boolean "complete" field: '
            "true only if no tasks remain."
        ))
        return read_result(answer, "planner", complete=bool)["complete"]

    plan_pathspec = ".factory/plan.md"
    if not plan.exists():
        complete = planner("Create a plan from the seed. Leave all tasks unfinished.")
        commit_target(target, plan_pathspec)
        if not args.all:
            return
    else:
        complete = planner("Check the existing plan. Do not modify it.")

    while not complete:
        findings = []
        for _ in range(args.attempts):
            run("doer", (
                f"Read the seed at {seed} and the plan at {plan}. "
                "Work on the first unfinished task.\n"
                f"Validator findings: {json.dumps(findings)}\n"
                "End with a line of JSON describing what you did."
            ))
            work = subprocess.check_output(
                ["git", "status", "--porcelain", "--untracked-files=all", "--no-renames",
                 "--", ".", f":(exclude){plan_pathspec}"], cwd=target, text=True,
            )
            verdict = read_result(run("validator", (
                f"Read the seed at {seed} and the plan at {plan} for context. "
                f"Review only the uncommitted product work listed below in {target}; "
                "inspect the listed files and their diffs, not earlier committed work. "
                "Do not edit files or commit. "
                'End with a line of JSON containing boolean "satisfied" and a list of "findings".\n'
                f"Current product work (git status):\n{work}"
            )), "validator", satisfied=bool, findings=list)
            if verdict["satisfied"]:
                break
            findings = verdict["findings"]
        else:
            raise SystemExit(f"The pass hit its limit of {args.attempts} attempts")

        commit_target(target)
        complete = planner("Mark the first unfinished task done now that its work is committed.")
        if not args.all:
            break

    commit_target(target, plan_pathspec)


def read_result(answer, role, **fields):
    for line in reversed(answer.splitlines()):
        try:
            result = json.loads(line)
        except json.JSONDecodeError:
            continue
        if isinstance(result, dict) and all(
            type(result.get(field)) is kind for field, kind in fields.items()
        ):
            return result
        break
    raise SystemExit(f"Could not read the {role}'s result")


def commit_target(target, pathspec="."):
    subprocess.run(["git", "add", "--", pathspec], cwd=target, check=True)
    changes = subprocess.run(
        ["git", "diff", "--cached", "--quiet", "--", pathspec], cwd=target
    )
    if changes.returncode == 1:
        subprocess.run(
            ["git", "commit", "-m", "Record factory pass", "--", pathspec],
            cwd=target,
            check=True,
        )
    else:
        changes.check_returncode()


if __name__ == "__main__":
    main()
