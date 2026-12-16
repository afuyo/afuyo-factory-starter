from pathlib import Path
from shutil import copy2
from tempfile import TemporaryDirectory

import os
import subprocess
import sys

from behave import given, then, when


@given("a copy of the factory")
def copy_factory(context):
    temp = TemporaryDirectory()
    context.add_cleanup(temp.cleanup)
    context.workspace = Path(temp.name)
    source = Path(__file__).resolve().parents[1] / "factory.py"
    context.factory = Path(copy2(source, context.workspace))
    copy2(source.with_name(".gitignore"), context.workspace)
    
@given("a new target")
def new_target(context):
    context.target = context.workspace / "target"
    context.target.mkdir()
    subprocess.run(
        ["git", "init", "--quiet"], cwd=context.workspace, check=True
    )

@given("the target folder does not exist")
def target_folder_is_missing(context):
    context.target.rmdir()


@given("the target is outside any Git repository")
def target_outside_repo(context):
    temp = TemporaryDirectory()
    context.add_cleanup(temp.cleanup)
    context.target = Path(temp.name) / "target"


@then("the target is a Git repository")
def target_is_git_repo(context):
    assert (context.target / ".git").is_dir(), context.result.stderr


@given("the factory has staged and unstaged changes")
def unrelated_changes(context):
    path = context.workspace / "unrelated.txt"
    path.write_text("staged content\n")
    subprocess.run(
        ["git", "add", "--", path.name],
        cwd=context.workspace,
        check=True,
    )
    path.write_text("unstaged content\n")
    context.factory_before = context.factory.read_bytes()


@then("the factory's own files and unrelated uncommitted changes are as they were")
def unrelated_changes_preserved(context):
    assert context.factory.read_bytes() == context.factory_before
    path = context.workspace / "unrelated.txt"
    assert path.read_text() == "unstaged content\n"

    staged = subprocess.check_output(
        ["git", "show", ":unrelated.txt"], cwd=context.workspace, text=True
    )
    assert staged == "staged content\n"


@given("a seed describing a game of Tetris")
def tetris_seed(context):
       source = Path(__file__).resolve().parents[2] / "tetris" / "spec.md"
       context.seed = Path(copy2(source, context.workspace / "seed.md"))

@given("the planner plans the tasks alpha and beta")
def fake_planner(context):
    context.fake_bin = context.workspace / "bin"
    context.fake_bin.mkdir()
    context.agent_log = context.workspace / "agent.log"

    fixtures = Path(__file__).resolve().parent / "fixtures"
    for name in ("pi", "chosen-agent"):
        harness = Path(copy2(fixtures / "harness.py", context.fake_bin / name))
        harness.chmod(0o755)
    copy2(fixtures / "planner.py", context.fake_bin)
    context.harness_args = ["--agent", str(context.fake_bin / "chosen-agent")]
    context.machines = context.factory.parent / "machines"
    for role in ("planner", "doer", "validator"):
        folder = context.machines / role
        folder.mkdir(parents=True)
        (folder / "machine.json").write_text('{"harness": "chosen-agent"}\n')
        (folder / "auth.json").write_text("{}\n")

@given("the doer does the next task in the plan")
def fake_doer(context):
       fixture = Path(__file__).resolve().parent / "fixtures" / "doer.py"
       context.doer = Path(copy2(fixture, context.fake_bin))

@given("the validator is always satisfied")
def fake_validator(context):
       fixture = Path(__file__).resolve().parent / "fixtures" / "validator.py"
       copy2(fixture, context.fake_bin)
       context.validator_mode = "always"

@given("no harness is chosen")
def no_harness(context):
       context.harness_args = []
@given("no harness is chosen for the validator")
def no_validator_harness(context):
       (context.machines / "validator" / "machine.json").write_text("{}\n")

@given('the {role}\'s AGENTS.md says "{instructions}"')
def machine_instructions(context, role, instructions):
       (context.machines / role / "AGENTS.md").write_text(instructions)

@then('the doer was given "{instructions}"')
def doer_received_instructions(context, instructions):
       log = context.workspace / "doer-instructions.txt"
       assert log.is_file(), "The doer received no AGENTS.md"
       assert log.read_text() == instructions


@given("the doer has its own login")
def doer_has_login(context):
    context.doer_login = context.machines / "doer" / "auth.json"
    context.doer_login.write_text("{}\n")


@then("the doer signed in with its own login")
def doer_used_own_login(context):
    log = context.workspace / "doer-login.txt"
    assert log.is_file(), "The fake harness found no login"
    assert log.read_text() == str(context.doer_login)


@then("the doer's login is ignored by Git")
def doer_login_is_ignored(context):
    result = subprocess.run(
        ["git", "check-ignore", str(context.doer_login)],
        cwd=context.workspace,
    )
    assert result.returncode == 0, "Git did not ignore the doer's auth.json"


@given("the doer has no login")
def doer_has_no_login(context):
    (context.machines / "doer" / "auth.json").unlink(missing_ok=True)


@given("there is an API key for the doer's provider")
def doer_has_api_key(context):
    context.anthropic_api_key = "fake-key-for-behave"


@then("the doer signed in with the API key")
def doer_used_api_key(context):
    log = context.workspace / "doer-login.txt"
    assert log.is_file(), "The fake harness found no login or API key"
    assert log.read_text() == "api-key"


@given("there is no API key for the doer's provider")
def doer_has_no_api_key(context):
    context.anthropic_api_key = None


@then("it reports that the doer cannot sign in")
def reports_doer_login_error(context):
    output = context.result.stdout + context.result.stderr
    assert "could not sign in the doer" in output.lower(), output


@given("the agent cannot be run")
def unavailable_agent(context):
       missing = context.fake_bin / "missing-agent"
       context.harness_args = ["--agent", str(missing)]

@given("the doer cannot be run")
def unavailable_doer(context):
       context.doer.unlink()

@given("no plan")
def no_plan(context):
       plan = context.target / ".factory" / "plan.md"
       plan.unlink(missing_ok=True)

@given("no seed is chosen")
def no_seed_chosen(context):
    context.omit_seed = True


@given("no target is chosen")
def no_target_chosen(context):
    context.omit_target = True


@given("the seed has been deleted")
def seed_deleted(context):
    context.seed.unlink()


@given("a plan with three tasks, none of them done")
def three_unfinished_tasks(context):
       plan = context.target / ".factory" / "plan.md"
       plan.parent.mkdir(exist_ok=True)
       plan.write_text("- [ ] alpha\n- [ ] beta\n- [ ] gamma\n")
@given("a plan whose first task is done")
def first_task_already_done(context):
       three_unfinished_tasks(context)
       plan = context.target / ".factory" / "plan.md"
       plan.write_text(plan.read_text().replace("- [ ] alpha", "- [x] alpha", 1))
       (context.target / "alpha.txt").write_text("finished before this run\n")
       subprocess.run(["git", "add", "--", "."], cwd=context.target, check=True)
       subprocess.run(["git", "commit", "-qm", "Set up finished first task", "--", "."],
                      cwd=context.target, check=True)
       
@given("a plan in which every task is done")
def every_task_is_done(context):
       plan = context.target / ".factory" / "plan.md"
       plan.parent.mkdir(exist_ok=True)
       plan.write_text("- [x] alpha\n- [x] beta\n")
       subprocess.run(["git", "add", "--", str(plan)], cwd=context.target, check=True)
       subprocess.run(
           ["git", "commit", "-qm", "Set up completed plan"],
           cwd=context.target,
           check=True,
       )

@given("the doer writes a file called {filename}")
def agent_writes_file(context, filename):
       context.doer_filename = filename


@given("the validator is never satisfied")
def never_satisfied(context):
    context.validator_mode = "never"


@given("the validator is not satisfied the first time")
def reject_first_attempt(context):
    context.validator_mode = "once"


@given("the validator answers in prose, with no result")
def validator_answers_in_prose(context):
    context.validator_mode = "prose"


@given('the validator says "{message}" before its result')
def validator_says_before_result(context, message):
    context.validator_message = message


@given("the factory allows at most three attempts per pass")
def set_attempt_limit(context):
    context.attempts = 3


@given("the planner keeps its plan in prose")
def planner_keeps_prose(context):
    context.planner_prose = True


@given("the doer keeps its plan in prose")
def doer_keeps_prose(context):
    context.doer_prose = True


@given("the validator's lens is {lens}")
def choose_lens(context, lens):
    (context.machines / "validator" / "AGENTS.md").write_text(f"Review for {lens}.\n")

@when("the factory runs one pass")
def run_one_pass(context):
    run_factory(context)


@when("the factory runs to completion")
def run_to_completion(context):
    run_factory(context, "--all")


@when('the factory builds the target "{name}" to completion')
def build_named_target(context, name):
    context.target = context.workspace / name
    run_factory(context, "--all", target_arg=name)
    assert context.result.returncode == 0, context.result.stderr
    if not hasattr(context, "target_snapshots"):
        context.target_snapshots = {}
    if name not in context.target_snapshots:
        context.target_snapshots[name] = target_snapshot(context.target)


def target_snapshot(target):
    return {
        path.relative_to(target): path.read_bytes()
        for path in target.rglob("*")
        if path.is_file()
    }


@when("the factory builds the same target using its absolute path")
def rebuild_using_absolute_path(context):
    run_factory(context, "--all")
    assert context.result.returncode == 0, context.result.stderr


@then('the target "{name}" is unchanged')
def target_is_unchanged(context, name):
    assert target_snapshot(context.workspace / name) == context.target_snapshots[name]


@then('the targets "{first}" and "{second}" each have their own completed plan and committed work')
def targets_completed(context, first, second):
    for name in (first, second):
        target = context.workspace / name
        tasks = (target / ".factory" / "plan.md").read_text().splitlines()
        assert tasks == ["- [x] alpha", "- [x] beta"], (name, tasks)
        files = subprocess.check_output(
            ["git", "ls-tree", "-r", "--name-only", "HEAD", "--", "."],
            cwd=target,
            text=True,
        ).splitlines()
        assert {".factory/plan.md", "alpha.txt", "beta.txt"} <= set(files), (name, files)


def run_factory(context, *extra_args, target_arg=None):
       env = os.environ.copy()
       env.pop("ANTHROPIC_API_KEY", None)
       if getattr(context, "anthropic_api_key", None):
           env["ANTHROPIC_API_KEY"] = context.anthropic_api_key
       for name in ("planner_prose", "doer_prose", "doer_filename", "validator_mode", "validator_message"):
           if hasattr(context, name):
               env[f"TEST_{name.upper()}"] = str(getattr(context, name))
       options = []
       if hasattr(context, "attempts"):
           options += ["--attempts", str(context.attempts)]
       env["PATH"] = os.pathsep.join([str(context.fake_bin), env["PATH"]])
       context.commits_before = subprocess.check_output(
           ["git", "rev-list", "--all"], cwd=context.workspace, text=True
       )
       seed_args = [] if getattr(context, "omit_seed", False) else [
           "--seed", str(context.seed)
       ]
       target_args = [] if getattr(context, "omit_target", False) else [
           "--target", str(context.target if target_arg is None else target_arg)
       ]
       context.result = subprocess.run(
           [
               sys.executable, str(context.factory),
               *seed_args,
               *target_args,
               *context.harness_args,
               *options,
               *extra_args,
           ],
           cwd=context.workspace,
           env=env,
           capture_output=True,
           text=True,
       )


@then("pi has been called")
def pi_was_called(context):
       assert context.agent_log.exists(), (
           f"Expected pi to be called. Factory output: {context.result.stdout.strip()}"
       )
       assert "pi" in context.agent_log.read_text().splitlines()

@then("the chosen agent has been called")
def chosen_agent_was_called(context):
       assert context.result.returncode == 0, context.result.stderr
       assert "chosen-agent" in context.agent_log.read_text().splitlines()

@then("the doer's chosen harness has been called")
def chosen_doer_was_called(context):
       log = context.workspace / "doer.log"
       assert log.is_file(), "The chosen doer was not called"
       assert context.result.returncode == 0, context.result.stderr
       assert Path(context.harness_args[-1]).name in log.read_text().splitlines()

@then("pi has not been called")
def pi_was_not_called(context):
    calls = context.agent_log.read_text().splitlines() if context.agent_log.exists() else []
    assert "pi" not in calls

@then("it reports that it could not run the agent")
def reports_agent_error(context):
       output = context.result.stdout + context.result.stderr
       assert "could not run the agent" in output.lower(), output

@then("it reports that it could not run the doer")
def reports_doer_error(context):
       output = context.result.stdout + context.result.stderr
       assert "could not run the doer" in output.lower(), output

@then("it reports that it could not read the agent's result")
def reports_unreadable_result(context):
    output = context.result.stdout + context.result.stderr
    assert "could not read the agent's result" in output.lower(), output
    assert context.result.returncode != 0, "Expected a nonzero exit status"


@then("it reports that there is no seed")
def reports_no_seed(context):
    output = context.result.stdout + context.result.stderr
    assert "no seed" in output.lower(), output


@then("it reports that a target is required")
def reports_target_required(context):
    output = context.result.stdout + context.result.stderr
    assert "--target" in output and "required" in output.lower(), output


@then("no agent has been called")
def no_agent_called(context):
    assert not context.agent_log.exists(), "Expected no harness calls"


@then("there is no plan")
def plan_is_absent(context):
       assert not (context.target / ".factory" / "plan.md").exists()


@then("there is a plan")
def plan_exists(context):
    plan = context.target / ".factory" / "plan.md"
    assert plan.is_file(), f"Expected a plan at {plan}"


@then("the target uses the containing repository")
def target_uses_containing_repo(context):
    assert context.target.is_dir(), context.result.stderr
    root = subprocess.check_output(
        ["git", "rev-parse", "--show-toplevel"],
        cwd=context.target,
        text=True,
    ).strip()
    assert Path(root).resolve() == context.workspace.resolve(), root


@then("the plan is .factory/plan.md in the target")
def plan_is_in_target(context):
    plan_exists(context)


@then("there is no plan in the factory's folder")
def no_plan_in_factory_folder(context):
    plan = context.factory.parent / ".factory" / "plan.md"
    assert not plan.exists(), f"Unexpected plan at {plan}"


@then("the committed plan matches the plan on disk")
def committed_plan_matches(context):
    plan = context.target / ".factory" / "plan.md"
    committed = subprocess.check_output(
        ["git", "show", "HEAD:./.factory/plan.md"], cwd=context.target
    )
    assert committed == plan.read_bytes(), "The committed plan differs from disk"


@then("the target has no uncommitted changes")
def target_is_clean(context):
    status = subprocess.check_output(
        ["git", "status", "--porcelain", "--untracked-files=all", "--", "."],
        cwd=context.target,
        text=True,
    )
    assert not status, f"Uncommitted changes in target:\n{status}"


@then("there are no new commits")
def no_new_commits(context):
       commits = subprocess.check_output(
           ["git", "rev-list", "--all"], cwd=context.target, text=True
       )
       assert commits == context.commits_before, "The factory changed Git history"
def plan_tasks(context):
    plan = context.target / ".factory" / "plan.md"
    assert plan.is_file(), f"Expected a plan at {plan}"
    return [
        line.strip()[6:].strip()
        for line in plan.read_text().splitlines()
        if line.strip().startswith(("- [ ] ", "- [x] "))
    ]


@then('the plan has the tasks "{first}" and "{second}", and no others')
def plan_has_exactly_two_tasks(context, first, second):
    assert plan_tasks(context) == [first, second]


@then("the plan still has those three tasks")
def plan_still_has_three_tasks(context):
    tasks = plan_tasks(context)
    assert tasks == ["alpha", "beta", "gamma"], f"Found tasks: {tasks}"


def work_commits(context):
    commits = subprocess.check_output(
        ["git", "log", "--all", "--format=%H", "--",
         ".", ":(exclude).factory/plan.md"], cwd=context.target, text=True,
    ).splitlines()
    return [commit for commit in commits if commit not in context.commits_before.splitlines()]


@then("there are no new work commits")
def no_new_work_commits(context):
    commits = work_commits(context)
    assert not commits, f"Unexpected work commits: {commits}"


@then("there is one new work commit")
def one_work_commit(context):
    commits = work_commits(context)
    assert len(commits) == 1, f"Expected one work commit, found {len(commits)}"
    context.work_commit = commits[0]


@then("there are three new work commits")
def three_work_commits(context):
    commits = work_commits(context)
    assert len(commits) == 3, f"Expected three work commits, found {len(commits)}"


@then("the work for alpha and beta has been committed")
def alpha_and_beta_committed(context):
    files = subprocess.check_output(
        ["git", "ls-tree", "-r", "--name-only", "HEAD", "--", "."],
        cwd=context.target,
        text=True,
    ).splitlines()
    assert {"alpha.txt", "beta.txt"} <= set(files), files


@then("its only product file is {filename}")
def only_product_file(context, filename):
       files = subprocess.check_output(
           ["git", "diff-tree", "--root", "--no-commit-id",
            "--name-only", "-r", context.work_commit],
           cwd=context.workspace, text=True,
       ).splitlines()
       product_files = [path for path in files if path != "target/.factory/plan.md"]
       assert product_files == [f"target/{filename}"], product_files

@then("it contains the work for the first task")
def contains_first_task_work(context):
       only_product_file(context, "alpha.txt")


@then("it contains the work for the second task")
def contains_second_task_work(context):
    only_product_file(context, "beta.txt")

@then("the agent was pointed at the plan and at the seed")
def agent_received_paths(context):
       prompt = (context.workspace / "agent-prompt.txt").read_text()
       plan = context.target / ".factory" / "plan.md"
       assert str(plan.resolve()) in prompt, f"Missing plan path: {plan}"
       assert str(context.seed.resolve()) in prompt, f"Missing seed path: {context.seed}"

@then("the doer was pointed at the plan and at the seed")
def doer_received_paths(context):
       prompt = (context.workspace / "doer-prompt-1.txt").read_text()
       plan = context.target / ".factory" / "plan.md"
       assert str(plan.resolve()) in prompt, f"Missing plan path: {plan}"
       assert str(context.seed.resolve()) in prompt, f"Missing seed path: {context.seed}"

@then('the agent was asked for a result with the field "{field}"')
def agent_received_result_request(context, field):
       prompt = (context.workspace / "agent-prompt.txt").read_text()
       assert "json" in prompt.lower() and f'"{field}"' in prompt, prompt

@then("the agent has been called once")
def agent_called_once(context):
       assert context.agent_log.is_file(), context.result.stderr
       calls = context.agent_log.read_text().splitlines()
       assert len(calls) == 1, f"Expected one agent call, got {calls}"


def machine_prompt(context, name):
    path = context.workspace / f"{name}-prompt.txt"
    assert path.is_file(), f"No {name} prompt captured: {context.result.stderr}"
    return path.read_text()


@then('the planner was asked for a result with the field "{field}"')
def planner_result_request(context, field):
    prompt = machine_prompt(context, "planner")
    assert "json" in prompt.lower() and f'"{field}"' in prompt, prompt


@then('the validator was asked for a result with the fields "{first}" and "{second}"')
def validator_result_request(context, first, second):
    prompt = validator_prompt(context)
    assert "json" in prompt.lower() and all(f'"{field}"' in prompt for field in (first, second)), prompt


def validator_prompt(context):
    path = context.workspace / "validator-prompt-1.txt"
    assert path.is_file(), f"No validator prompt captured: {context.result.stderr}"
    return path.read_text()


def validator_inputs(context):
    instructions = context.workspace / "validator-instructions.txt"
    return validator_prompt(context), instructions.read_text() if instructions.is_file() else ""


@then('the validator was given "{text}"')
def validator_received_text(context, text):
    assert any(text in source for source in validator_inputs(context))


@then('it was not given "{text}"')
def validator_did_not_receive_text(context, text):
    assert all(text not in source for source in validator_inputs(context))




@then("the validator was given the work for the second task")
def validator_received_second_task(context):
    assert "beta.txt" in validator_prompt(context)


@then("it was not given the work for the first task")
def validator_did_not_receive_first_task(context):
    assert "alpha.txt" not in validator_prompt(context)


@then("the doer was given the validator's findings")
def doer_received_findings(context):
    path = context.workspace / "doer-prompt-2.txt"
    assert path.is_file(), context.result.stderr
    assert "Add a deterministic test for the new work" in path.read_text()


@then("the doer has been called once")
@then("the doer has been called {count_word} times")
def doer_call_count(context, count_word="once"):
    count = {"once": 1, "twice": 2, "three": 3}[count_word]
    path = context.workspace / "doer.log"
    calls = path.read_text().splitlines() if path.exists() else []
    assert len(calls) == count, (calls, context.result.stderr)


@then("the doer has been called twice")
def doer_called_twice(context):
    doer_call_count(context, "twice")


@then("the doer has not been called")
def doer_not_called(context):
    assert not (context.workspace / "doer.log").exists()


@then("it reports that the pass hit its limit")
def reports_attempt_limit(context):
    assert context.result.returncode != 0
    assert "pass hit its limit" in context.result.stderr.lower(), context.result.stderr


@then("it reports that it could not read the validator's result")
def reports_unreadable_verdict(context):
    assert context.result.returncode != 0
    assert "could not read the validator's result" in context.result.stderr.lower(), context.result.stderr


@then("the factory has stopped")
def factory_stopped(context):
    assert context.result.returncode is not None

@then("the plan shows the first task as done")
def first_task_done(context):
       plan = context.target / ".factory" / "plan.md"
       assert plan.read_text().splitlines()[0] == "- [x] alpha"


@then("the plan shows the first two tasks as done")
def first_two_tasks_done(context):
    plan = context.target / ".factory" / "plan.md"
    tasks = plan.read_text().splitlines()
    assert tasks[:2] == ["- [x] alpha", "- [x] beta"], tasks


@then("the plan shows the other two as not done")
def other_tasks_not_done(context):
       plan = context.target / ".factory" / "plan.md"
       assert plan.read_text().splitlines()[1:] == ["- [ ] beta", "- [ ] gamma"]


@then("the plan shows every task as done")
def all_tasks_done(context):
    plan = context.target / ".factory" / "plan.md"
    tasks = plan.read_text().splitlines()
    assert tasks and all(task.startswith("- [x] ") for task in tasks), tasks


@then("the plan shows every task as not done")
def all_tasks_unfinished(context):
    plan = context.target / ".factory" / "plan.md"
    tasks = plan.read_text().splitlines()
    assert tasks and all(task.startswith("- [ ] ") for task in tasks), tasks