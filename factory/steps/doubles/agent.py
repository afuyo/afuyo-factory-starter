"""An executable agent double, used only by the acceptance steps."""
import json
import os
from pathlib import Path
import sys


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

if os.environ.get("FACTORY_TEST_PROSE_RESULT"):
    print("The plan is complete. Nothing left to do.")
    sys.exit(0)

if os.environ.get("FACTORY_TEST_PREAMBLE"):
    print(os.environ["FACTORY_TEST_PREAMBLE"])
    print('{"complete": false, "task": "earlier message"}')
    print("The final result follows.")

if not plan.exists():
    plan.parent.mkdir(parents=True, exist_ok=True)
    if os.environ.get("FACTORY_TEST_PROSE_PLAN"):
        plan.write_text("First do alpha. Then do beta. Nothing is finished yet.\n")
    else:
        plan.write_text("- [ ] alpha\n- [ ] beta\n")
    result = {"complete": False}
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
