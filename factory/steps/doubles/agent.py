"""An executable agent double, used only by the acceptance steps."""
import json
import os
from pathlib import Path
import sys


def unfinished_tasks(content):
    if os.environ.get("FACTORY_TEST_PROSE_PLAN"):
        return [
            task for task in ("alpha", "beta")
            if f"Finished {task}." not in content
        ]
    return [
        line[6:] for line in content.splitlines()
        if line.startswith("- [ ] ")
    ]

with Path(os.environ["FACTORY_TEST_LOG"]).open("a") as log:
    log.write(json.dumps({
        "agent": Path(sys.argv[0]).name,
        "args": sys.argv[1:],
        "cwd": str(Path.cwd()),
    }) + "\n")

prompt = sys.argv[-1]
paths = dict(line.split(": ", 1) for line in prompt.splitlines() if line.startswith(("Seed: ", "Plan: ")))
seed = Path(paths["Seed"])
plan = Path(paths["Plan"])
assert seed.is_absolute() and seed.is_file()
assert plan.is_absolute() and plan.parent.parent == Path.cwd()

if "Machine: validator\n" in prompt and os.environ.get("FACTORY_TEST_PROSE_RESULT"):
    print("The plan is complete. Nothing left to do.")
    sys.exit(0)

if "Machine: validator\n" in prompt and os.environ.get("FACTORY_TEST_PREAMBLE"):
    print(os.environ["FACTORY_TEST_PREAMBLE"])
    print('{"satisfied": false, "findings": ["Earlier verdict"]}')
    print("The final result follows.")

if "Machine: validator\n" in prompt:
    satisfied = os.environ["FACTORY_TEST_VALIDATOR_SATISFIED"] == "true"
    if os.environ.get("FACTORY_TEST_REJECT_FIRST"):
        history = Path(os.environ["FACTORY_TEST_LOG"]).read_text().splitlines()
        validator_calls = sum(
            "Machine: validator\n" in json.loads(line)["args"][-1]
            for line in history
        )
        if validator_calls == 1:
            satisfied = False
    result = {
        "satisfied": satisfied,
        "findings": [] if satisfied else ["Make the task logic testable in isolation."],
    }
elif "Machine: doer\n" in prompt:
    if os.environ["FACTORY_TEST_DOER"] == "cannot-run":
        sys.exit(127)
    task = unfinished_tasks(plan.read_text())[0]
    product = os.environ.get("FACTORY_TEST_PRODUCT", task + ".txt")
    Path(product).write_text(f"Work for {task}\n")
    result = {"task": task}
elif not plan.exists():
    plan.parent.mkdir(parents=True, exist_ok=True)
    if os.environ.get("FACTORY_TEST_PROSE_PLAN"):
        plan.write_text("First do alpha. Then do beta. Nothing is finished yet.\n")
    else:
        plan.write_text("- [ ] alpha\n- [ ] beta\n")
    result = {"complete": False}
elif "Machine: planner\n" in prompt and "Action: finish-task\n" in prompt:
    content = plan.read_text()
    task = unfinished_tasks(content)[0]
    if os.environ.get("FACTORY_TEST_PROSE_PLAN"):
        content += f"Finished {task}.\n"
    else:
        content = content.replace(f"- [ ] {task}", f"- [x] {task}", 1)
    plan.write_text(content)
    result = {"complete": not unfinished_tasks(content)}
elif os.environ.get("FACTORY_TEST_PLANNER_ONLY"):
    result = {"complete": not unfinished_tasks(plan.read_text())}
else:
    content = plan.read_text()
    if os.environ.get("FACTORY_TEST_PROSE_PLAN"):
        task = next((name for name in ("alpha", "beta") if not Path(name + ".txt").exists()), None)
        if task:
            content = f"I finished {task}. Next, consider what remains.\n"
    else:
        pending = [line for line in content.splitlines() if line.startswith("- [ ] ")]
        task = pending[0][6:] if pending else None
        if task:
            content = content.replace(f"- [ ] {task}", f"- [x] {task}", 1)
    if task:
        product = os.environ.get("FACTORY_TEST_PRODUCT", task + ".txt")
        Path(product).write_text(f"Work for {task}\n")
        if not os.environ.get("FACTORY_TEST_PROSE_PLAN") and "- [ ] " not in content:
            content += "Awaiting final summary.\n"
        plan.write_text(content)
        result = {"complete": False, "task": task}
    else:
        if "Awaiting final summary." in content:
            plan.write_text(content.replace("Awaiting final summary.", "All work finished."))
        result = {"complete": True}
print(json.dumps(result))
