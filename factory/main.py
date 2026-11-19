#!/usr/bin/env python3
import argparse
import json
from pathlib import Path
import subprocess
import sys


def read_result(output):
    for line in reversed(output.splitlines()):
        try:
            return json.loads(line)
        except json.JSONDecodeError:
            continue
    return None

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
    parser.add_argument("--max-attempts", type=int, default=3)
    parser.add_argument("--lens", default="testability")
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
    paths = (
        f"Seed: {Path(args.seed).resolve()}\n"
        f"Plan: {target / '.factory/plan.md'}\n"
    )
    prompt = (
        f"Machine: planner\n{paths}"
        "If no plan exists, read the seed and write a plan with all tasks unfinished. "
        "Otherwise report whether the plan is complete. "
        "Do not change an existing plan or write product code. "
        'End with a JSON line containing the boolean field "complete".'
    )
    doer_prompt = (
        f"Machine: doer\n{paths}"
        "Read the seed and plan. Implement only the next unfinished task. "
        "Do not mark the task done or make Git commits. "
        "End with a JSON line describing the task you worked on."
    )
    validator_prompt = (
        f"Machine: validator\n{paths}"
        f"Read the seed and plan. Review the current task's work for {args.lens}. "
        "Report findings without changing the work or plan. "
        'End with a JSON line containing a boolean "satisfied" '
        'and a list of "findings".'
    )
    finish_prompt = (
        f"Machine: planner\nAction: finish-task\n{paths}"
        "The current task passed validation and its work has been committed. "
        "Read the plan and mark only that task done. Change only the plan. "
        "Do not make Git commits. "
        'End with a JSON line containing "complete": true when no tasks remain, '
        'false otherwise.'
    )

    while True:
        had_plan = (target / ".factory/plan.md").exists()
        try:
            answer = subprocess.run(
                [args.agent, "--print", "--no-session", prompt],
                cwd=target, capture_output=True, text=True, check=True,
            )
        except (OSError, subprocess.CalledProcessError) as error:
            print(f"Could not run the agent: {error}", file=sys.stderr)
            return 1
        result = read_result(answer.stdout)
        if not isinstance(result, dict) or not isinstance(result.get("complete"), bool):
            print("Could not read the agent's result.", file=sys.stderr)
            return 1
        if had_plan and not result["complete"]:
            attempt_prompt = doer_prompt
            for attempt in range(args.max_attempts):
                try:
                    subprocess.run(
                        [args.agent, "--print", "--no-session", attempt_prompt],
                        cwd=target, capture_output=True, text=True, check=True,
                    )
                except (OSError, subprocess.CalledProcessError) as error:
                    print(f"Could not run the doer: {error}", file=sys.stderr)
                    return 1
                subprocess.run(
                    ["git", "add", "--", str(target)],
                    cwd=target, check=True,
                )
                work = subprocess.run(
                    ["git", "diff", "--cached", "--", str(target)],
                    cwd=target, capture_output=True, text=True, check=True,
                ).stdout
                review_prompt = (
                    validator_prompt
                    + "\nReview only these current task changes:\n"
                    + work
                )

                try:
                    answer = subprocess.run(
                        [args.agent, "--print", "--no-session", review_prompt],
                        cwd=target, capture_output=True, text=True, check=True,
                    )
                except (OSError, subprocess.CalledProcessError) as error:
                    print(f"Could not run the validator: {error}", file=sys.stderr)
                    return 1

                verdict = read_result(answer.stdout)
                if (
                    not isinstance(verdict, dict)
                    or not isinstance(verdict.get("satisfied"), bool)
                    or not isinstance(verdict.get("findings"), list)
                ):
                    print("Could not read the validator's result.", file=sys.stderr)
                    return 1

                if verdict["satisfied"]:
                    break
                attempt_prompt = (
                    doer_prompt
                    + "\nValidator findings:\n"
                    + json.dumps(verdict["findings"])
                    + "\nRecord each finding as a subtask of the current task. "
                    "Fix the findings and mark the resolved subtasks done. "
                    "Keep the current task unfinished; add no new top-level tasks."
                )
            else:
                print("The pass hit its limit.", file=sys.stderr)
                return 1

            commit_target(target)
            try:
                answer = subprocess.run(
                    [args.agent, "--print", "--no-session", finish_prompt],
                    cwd=target, capture_output=True, text=True, check=True,
                )
            except (OSError, subprocess.CalledProcessError) as error:
                print(f"Could not run the planner: {error}", file=sys.stderr)
                return 1

            result = read_result(answer.stdout)
            if not isinstance(result, dict) or not isinstance(result.get("complete"), bool):
                print("Could not read the planner's result.", file=sys.stderr)
                return 1

        commit_target(target)
        print(json.dumps(result), flush=True)
        if result["complete"] or not args.all:
            if result["complete"] and args.all:
                print("factory stopped")
            return 0


if __name__ == "__main__":
    sys.exit(main())
