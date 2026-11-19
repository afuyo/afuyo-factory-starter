# Factory development

## Validator lens

Testability: check whether the changed code can be tested in isolation,
with controllable inputs and observable results.

Set up Python dependencies from this folder:

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements-dev.txt
```

Run the homework suite (real-agent examples are excluded by default):

```sh
.venv/bin/behave
```

Step definitions belong in `steps/`. The homework features in
`spec/features/` stay unchanged. Behave searches parent folders to find
this step directory. Each regular example copies the CLI into a temporary
repository and uses executable agent doubles from `steps/doubles/`.
The doubles and their logs stay outside the factory implementation.

From the repository root, ask `pi` to write a plan, or do one task if the
target already has a plan:

```sh
bin/factory --seed tetris/spec.md --target tetris/tetris-001
```

Run all remaining tasks, then play the generated game:

```sh
bin/factory --seed tetris/spec.md --target tetris/tetris-001 --all
npm --prefix tetris/tetris-001 start
```

The agent keeps the target's `.factory/plan.md`. The factory reads the last
JSON line from each answer, commits only the selected target, and stops
when `complete` is true. It does not validate the generated game yet.

Use `--agent /path/to/another-agent` to choose a different executable. It
receives `--print --no-session` followed by the prompt, runs in the target,
and must end its answer with a JSON result containing a boolean `complete`.
An adapter script can translate that interface for another harness.

The three `@real-agent` examples describe optional checks to try with `pi`:
build playable Tetris, check that its plan follows the seed, and build an
8-column variant from a changed seed with `npm run play` as its launcher.
Those checks are not part of the regular automated suite.
