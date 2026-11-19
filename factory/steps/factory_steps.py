import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

from behave import given, when, then


def git(context, *args, cwd=None):
    return subprocess.check_output(
        ["git", *args], cwd=cwd or context.repo, env=context.env, text=True
    ).strip()


@given("a copy of the factory")
def copy_factory(context):
    temporary = tempfile.TemporaryDirectory(prefix="factory-example-")
    context.add_cleanup(temporary.cleanup)
    context.sandbox = Path(temporary.name)
    context.repo = context.sandbox / "repo"
    context.repo.mkdir()
    context.env = os.environ.copy()
    context.env.update(
        GIT_AUTHOR_NAME="Factory tests", GIT_AUTHOR_EMAIL="factory@example.test",
        GIT_COMMITTER_NAME="Factory tests", GIT_COMMITTER_EMAIL="factory@example.test",
    )
    source = Path(__file__).resolve().parents[1]
    (context.repo / "factory").mkdir()
    shutil.copy2(source / "main.py", context.repo / "factory/main.py")
    (context.repo / "bin").mkdir()
    (context.repo / "bin/factory").symlink_to("../factory/main.py")
    git(context, "init", "-q")
    git(context, "add", ".")
    git(context, "commit", "-qm", "Factory fixture")
    context.agent = "chosen-agent"
    context.agent_log = context.sandbox / "calls.jsonl"
    context.target_snapshots = {}


@given("a new target")
def new_target(context):
    context.target = context.repo / "output"
    context.target.mkdir()


@given("a seed describing a game of Tetris")
def seed(context):
    context.seed = context.repo / "seed.md"
    context.seed.write_text("Build Tetris in the terminal, started with npm start.\n")
    git(context, "add", "seed.md")
    git(context, "commit", "-qm", "Seed fixture")


@given("the agent plans the tasks alpha and beta, and does one task a pass")
def agent_double(context):
    agents = context.sandbox / "agents"
    agents.mkdir()
    source = Path(__file__).parent / "doubles/agent.py"
    for name in ("pi", "chosen-agent"):
        executable = agents / name
        executable.write_text(f"#!{sys.executable}\n" + source.read_text())
        executable.chmod(0o755)
    context.env["PATH"] = str(agents) + os.pathsep + context.env["PATH"]
    context.env["FACTORY_TEST_LOG"] = str(context.agent_log)

@given("the planner plans the tasks alpha and beta")
def planner_double(context):
    agent_double(context)
    context.env["FACTORY_TEST_PLANNER_ONLY"] = "1"

@given("the doer does the next task in the plan")
def doer_double(context):
    context.env["FACTORY_TEST_DOER"] = "next-task"
    
@given("the validator is always satisfied")
def validator_double(context):
    context.env["FACTORY_TEST_VALIDATOR_SATISFIED"] = "true"
@given("the validator is not satisfied the first time")
def reject_first_attempt(context):
    context.env["FACTORY_TEST_REJECT_FIRST"] = "1"
@given("the factory allows at most three attempts per pass")
def three_attempts(context):
    context.max_attempts = 3


@given("the validator is never satisfied")
def rejecting_validator(context):
    context.env["FACTORY_TEST_VALIDATOR_SATISFIED"] = "false"


@then("the doer has been called {count}")
def doer_call_count(context, count):
    expected = {"once": 1, "twice": 2, "three times": 3}[count]
    doer_calls = [
        call for call in calls(context)
        if "Machine: doer\n" in call["args"][-1]
    ]
    assert len(doer_calls) == expected, calls(context)

@then("the doer has not been called")
def no_doer_calls(context):
    assert not any(
        "Machine: doer\n" in call["args"][-1]
        for call in calls(context)
    ), calls(context)

@given("no harness is chosen")
def default_agent(context):
    context.agent = None


def run_factory(context, all_tasks=False, absolute=False):
    command = [str(context.repo / "bin/factory")]
    if context.seed is not None:
        command += ["--seed", os.path.relpath(context.seed, context.repo)]
    if context.target is not None:
        command += ["--target", str(context.target) if absolute else os.path.relpath(context.target, context.repo)]
    if context.agent is not None:
        command += ["--agent", context.agent]
    if all_tasks:
        command += ["--all"]
    if getattr(context, "max_attempts", None) is not None:
        command += ["--max-attempts", str(context.max_attempts)]
    if getattr(context, "lens", None) is not None:
        command += ["--lens", context.lens]
    context.before = git(context, "rev-parse", "HEAD")
    context.result = subprocess.run(
        command, cwd=context.repo, env=context.env,
        capture_output=True, text=True, timeout=10,
    )


@when("the factory runs one pass")
def one_pass(context):
    run_factory(context)


def calls(context):
    if not context.agent_log.exists():
        return []
    return [json.loads(line) for line in context.agent_log.read_text().splitlines()]


@then("pi has been called")
def pi_called(context):
    assert any(call["agent"] == "pi" for call in calls(context)), context.result


@then("the chosen agent has been called")
def chosen_called(context):
    assert any(call["agent"] == "chosen-agent" for call in calls(context)), context.result

@then("the doer's chosen harness has been called")
def doer_harness_called(context):
    assert any(
        call["agent"] == "chosen-agent"
        and "Machine: doer\n" in call["args"][-1]
        for call in calls(context)
    ), calls(context)

@then("pi has not been called")
def pi_not_called(context):
    assert not any(call["agent"] == "pi" for call in calls(context))


@given("the agent cannot be run")
def missing_agent(context):
    context.agent = str(context.sandbox / "missing-agent")

@given("the doer cannot be run")
def unavailable_doer(context):
    context.env["FACTORY_TEST_DOER"] = "cannot-run"


@then("it reports that it could not run the doer")
def doer_error(context):
    assert context.result.returncode != 0
    assert "could not run the doer" in context.result.stderr.lower(), context.result


def plan_path(context):
    return context.target / ".factory/plan.md"


@given("no plan")
def no_plan(context):
    plan_path(context).unlink(missing_ok=True)


@then("it reports that it could not run the agent")
def agent_error(context):
    assert context.result.returncode != 0
    assert "could not run the agent" in context.result.stderr.lower(), context.result


@then("there is no plan")
def no_plan_written(context):
    assert not plan_path(context).exists()


def new_commits(context):
    return git(context, "rev-list", "--reverse", f"{context.before}..HEAD",
               cwd=context.target).splitlines()


@then("there are no new commits")
def no_commits(context):
    assert not new_commits(context)


@then('the plan has the tasks "alpha" and "beta", and no others')
def planned_tasks(context):
    assert plan_path(context).read_text().splitlines() == ["- [ ] alpha", "- [ ] beta"]


def write_plan(context, done=0):
    plan_path(context).parent.mkdir(parents=True, exist_ok=True)
    plan_path(context).write_text("".join(
        f"- [{'x' if index < done else ' '}] {task}\n"
        for index, task in enumerate(("alpha", "beta", "gamma"))
    ))
    git(context, "add", str(context.target))
    git(context, "commit", "-qm", "Plan fixture")


@given("a plan with three tasks, none of them done")
def three_tasks(context):
    write_plan(context)


@given("the doer writes a file called SENTINEL")
def sentinel_agent(context):
    context.env["FACTORY_TEST_PRODUCT"] = "SENTINEL"


def commit_files(context, commit):
    return git(context, "diff-tree", "--no-commit-id", "--name-only", "-r", commit,
               cwd=context.target).splitlines()


def work_commits(context):
    return [commit for commit in new_commits(context)
            if any(not path.endswith("/.factory/plan.md") and path != ".factory/plan.md"
                   for path in commit_files(context, commit))]


@then("there is one new work commit")
def one_work_commit(context):
    assert context.result.returncode == 0, context.result
    assert len(work_commits(context)) == 1, new_commits(context)


@then("its only product file is SENTINEL")
def sentinel_only(context):
    products = [Path(path).name for path in commit_files(context, work_commits(context)[0])
                if not path.endswith("/.factory/plan.md")]
    assert products == ["SENTINEL"], products


@then("the doer was pointed at the plan and at the seed")
def prompt_paths(context):
    invocation = next(
        call for call in calls(context)
        if "Machine: doer\n" in call["args"][-1]
    )
    assert str(plan_path(context)) in invocation["args"][-1]
    assert str(context.seed) in invocation["args"][-1]
    assert invocation["cwd"] == str(context.target)


@then('the planner was asked for a result with the field "complete"')
def result_requested(context):
    prompt = next(
        call["args"][-1] for call in calls(context)
        if "Machine: planner\n" in call["args"][-1]
    )
    assert "JSON" in prompt and '"complete"' in prompt, prompt

@then('the validator was asked for a result with the fields "satisfied" and "findings"')
def validator_result_requested(context):
    prompt = next(
        call["args"][-1] for call in calls(context)
        if "Machine: validator\n" in call["args"][-1]
    )
    assert "JSON" in prompt, prompt
    assert '"satisfied"' in prompt and '"findings"' in prompt, prompt
def validator_prompt(context):
    return next(
        call["args"][-1] for call in calls(context)
        if "Machine: validator\n" in call["args"][-1]
    )


@given("the validator's lens is {lens}")
def choose_validator_lens(context, lens):
    context.lens = lens


@then('the validator was given "{lens}"')
def validator_received_lens(context, lens):
    assert context.result.returncode == 0, context.result.stderr
    prompt = validator_prompt(context)
    assert lens in prompt, prompt
    
@then("the doer was given the validator's findings")
def doer_received_findings(context):
    prompts = [
        call["args"][-1] for call in calls(context)
        if "Machine: doer\n" in call["args"][-1]
    ]
    assert len(prompts) == 2, prompts
    assert (
        "Make the task logic testable in isolation."
        in prompts[1]
    ), prompts[1]

@then("the validator was given the work for the second task")
def validator_second_task(context):
    prompt = validator_prompt(context)
    assert "beta.txt" in prompt and "Work for beta" in prompt, prompt


@then("it was not given the work for the first task")
def validator_not_first_task(context):
    prompt = validator_prompt(context)
    assert "alpha.txt" not in prompt and "Work for alpha" not in prompt, prompt
    
@given("a plan in which every task is done")
def completed_plan(context):
    write_plan(context, done=3)


@given('the validator says "looks good to me" before its result')
def preamble(context):
    context.env["FACTORY_TEST_PREAMBLE"] = "looks good to me"


@when("the factory runs to completion")
def to_completion(context):
    run_factory(context, all_tasks=True)


@then("the agent has been called once")
def one_agent_call(context):
    assert len(calls(context)) == 1

@then("it reports that the pass hit its limit")
def pass_limit_reached(context):
    context.expected_returncode = 1
    assert context.result.returncode == 1, context.result
    assert "pass hit its limit" in context.result.stderr.lower(), context.result

@then("the factory has stopped")
def stopped(context):
    assert context.result.returncode == getattr(context, "expected_returncode", 0), context.result


@then("the plan shows the first task as done")
def first_done(context):
    assert "- [x] alpha" in plan_path(context).read_text()


@then("the plan shows the other two as not done")
def rest_pending(context):
    plan = plan_path(context).read_text()
    assert "- [ ] beta" in plan and "- [ ] gamma" in plan


@then("it contains the work for the first task")
def first_work(context):
    assert (context.target / "alpha.txt").read_text() == "Work for alpha\n"
    assert any(path.endswith("/alpha.txt") for path in commit_files(context, work_commits(context)[0]))


@given("a plan whose first task is done")
def first_task_done(context):
    write_plan(context, done=1)


@then("it contains the work for the second task")
def second_work(context):
    assert (context.target / "beta.txt").read_text() == "Work for beta\n"
    assert any(path.endswith("/beta.txt") for path in commit_files(context, work_commits(context)[0]))
    assert not (context.target / "alpha.txt").exists()


@then("the plan shows every task as done")
def all_done(context):
    plan = plan_path(context).read_text()
    assert "- [ ]" not in plan
    assert all(f"- [x] {task}" in plan for task in ("alpha", "beta", "gamma"))


@then("there are three new work commits")
def three_work_commits(context):
    assert len(work_commits(context)) == 3, new_commits(context)


@given("the validator answers in prose, with no result")
def prose_result(context):
    context.env["FACTORY_TEST_PROSE_RESULT"] = "1"


@then("it reports that it could not read the validator's result")
def unreadable_result(context):
    context.expected_returncode = 1
    assert context.result.returncode != 0
    assert "could not read the validator's result" in context.result.stderr.lower(), context.result


@given("no seed is chosen")
def no_seed(context):
    context.seed = None


@given("the seed has been deleted")
def deleted_seed(context):
    context.seed.unlink()


@then("it reports that there is no seed")
def seed_error(context):
    assert context.result.returncode != 0
    assert "no seed" in context.result.stderr.lower(), context.result


@then("no agent has been called")
def no_agent_calls(context):
    assert not calls(context)


@then("there is a plan")
def plan_exists(context):
    assert plan_path(context).is_file(), context.result


@then("the plan shows every task as not done")
def all_pending(context):
    plan = plan_path(context).read_text()
    assert "- [x]" not in plan
    assert "- [ ] alpha" in plan and "- [ ] beta" in plan


@then("there are no new work commits")
def no_work(context):
    assert not work_commits(context)


@then("the committed plan matches the plan on disk")
def recorded_plan(context):
    root = Path(git(context, "rev-parse", "--show-toplevel", cwd=context.target))
    relative = plan_path(context).relative_to(root).as_posix()
    committed = subprocess.check_output(
        ["git", "show", f"HEAD:{relative}"], cwd=root, env=context.env, text=True
    )
    assert committed == plan_path(context).read_text()


@then("the target has no uncommitted changes")
def target_clean(context):
    assert not git(context, "status", "--porcelain", "--", str(context.target), cwd=context.target)


@then("the plan still has those three tasks")
def same_tasks(context):
    lines = [line[6:] for line in plan_path(context).read_text().splitlines() if line.startswith("- [")]
    assert lines == ["alpha", "beta", "gamma"]


@then("the plan is .factory/plan.md in the target")
def target_plan(context):
    assert plan_path(context).is_file(), context.result
    assert all(str(plan_path(context)) in call["args"][-1] for call in calls(context)
               if call["cwd"] == str(context.target))


@then("there is no plan in the factory's folder")
def no_factory_plan(context):
    assert not (context.repo / "factory/.factory/plan.md").exists()
    assert not (context.repo / "factory/plan.md").exists()


@then("the plan shows the first two tasks as done")
def two_done(context):
    plan = plan_path(context).read_text()
    assert "- [x] alpha" in plan and "- [x] beta" in plan
    assert "- [ ] gamma" in plan


@given("the planner keeps its plan in prose")
@given("the doer keeps its plan in prose")
def prose_plan(context):
    context.env["FACTORY_TEST_PROSE_PLAN"] = "1"


@then("the work for alpha and beta has been committed")
def prose_work(context):
    assert context.result.returncode == 0, context.result
    root = Path(git(context, "rev-parse", "--show-toplevel", cwd=context.target))
    for task in ("alpha", "beta"):
        path = (context.target / (task + ".txt")).relative_to(root)
        assert git(context, "show", f"HEAD:{path.as_posix()}", cwd=context.target) == f"Work for {task}"


def protected_state(context):
    paths = ["factory", "bin", "seed.md", "staged.txt", "unstaged.txt", "mixed.txt", "untracked.txt"]
    return (
        {str(path.relative_to(context.repo)): path.read_bytes()
         for path in context.repo.rglob("*")
         if path.is_file() and path.relative_to(context.repo).parts[0] in paths},
        git(context, "diff", "--cached", "--binary", "--", *paths),
        git(context, "diff", "--binary", "--", *paths),
        git(context, "status", "--porcelain", "--", *paths),
    )


@given("the factory has staged and unstaged changes")
def unrelated_changes(context):
    for name in ("staged.txt", "unstaged.txt", "mixed.txt"):
        (context.repo / name).write_text("Original\n")
    git(context, "add", "staged.txt", "unstaged.txt", "mixed.txt")
    git(context, "commit", "-qm", "Unrelated fixture")
    for name in ("staged.txt", "mixed.txt", "factory/main.py"):
        with (context.repo / name).open("a") as stream:
            stream.write("\n# Staged student change\n")
    git(context, "add", "staged.txt", "mixed.txt", "factory/main.py")
    for name in ("unstaged.txt", "mixed.txt", "factory/main.py"):
        with (context.repo / name).open("a") as stream:
            stream.write("\n# Unstaged student change\n")
    (context.repo / "untracked.txt").write_text("Untracked student notes\n")
    context.protected = protected_state(context)


@given("no target is chosen")
def no_target(context):
    context.target = None


@then("it reports that a target is required")
def target_error(context):
    assert context.result.returncode != 0
    assert "target is required" in context.result.stderr.lower(), context.result


@then("the factory's own files and unrelated uncommitted changes are as they were")
def unrelated_unchanged(context):
    assert protected_state(context) == context.protected


@given("the target folder does not exist")
def missing_target(context):
    context.target.rmdir()


@then("the target uses the containing repository")
def containing_repo(context):
    assert context.result.returncode == 0, context.result
    assert not (context.target / ".git").exists()
    assert Path(git(context, "rev-parse", "--show-toplevel", cwd=context.target)) == context.repo


@given("the target is outside any Git repository")
def standalone_target(context):
    context.target = context.sandbox / "standalone"
    assert not (context.sandbox / ".git").exists()


@then("the target is a Git repository")
def target_repository(context):
    assert context.result.returncode == 0, context.result
    assert (context.target / ".git").is_dir()
    assert Path(git(context, "rev-parse", "--show-toplevel", cwd=context.target)) == context.target


def snapshot_target(context, target):
    return (
        {str(path.relative_to(target)): path.read_bytes()
         for path in target.rglob("*") if path.is_file()},
        git(context, "log", "--format=%H", "--", str(target)),
        git(context, "status", "--porcelain", "--", str(target)),
    )


@when('the factory builds the target "{name}" to completion')
def build_target(context, name):
    context.target = context.repo / name
    run_factory(context, all_tasks=True)
    assert context.result.returncode == 0, context.result
    if name not in context.target_snapshots:
        context.target_snapshots[name] = snapshot_target(context, context.target)


@when("the factory builds the same target using its absolute path")
def absolute_target(context):
    run_factory(context, all_tasks=True, absolute=True)
    assert context.result.returncode == 0, context.result


@then('the target "{name}" is unchanged')
def unchanged_target(context, name):
    assert snapshot_target(context, context.repo / name) == context.target_snapshots[name]


@then('the targets "{first}" and "{second}" each have their own completed plan and committed work')
def separate_targets(context, first, second):
    for name in (first, second):
        target = context.repo / name
        assert "- [ ]" not in (target / ".factory/plan.md").read_text()
        for task in ("alpha", "beta"):
            product = target / (task + ".txt")
            assert product.read_text() == f"Work for {task}\n"
            assert git(context, "show", f"HEAD:{product.relative_to(context.repo).as_posix()}") == f"Work for {task}"
        assert not git(context, "status", "--porcelain", "--", str(target))
        for invocation in calls(context):
            if invocation["cwd"] == str(target):
                assert str(target / ".factory/plan.md") in invocation["args"][-1]
