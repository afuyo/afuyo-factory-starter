# Factory development

Set up Python dependencies from this folder:

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements-dev.txt
```

Run the homework suite (real-agent examples are excluded by default):

```sh
.venv/bin/behave
```

Select only real-agent examples explicitly:

```sh
.venv/bin/behave --tags @real-agent
```

Step definitions belong in `steps/`. The homework features in
`spec/features/` stay unchanged. Behave searches parent folders to find
this step directory.

From the repository root, run the CLI stub:

```sh
bin/factory --seed tetris/spec.md --target tetris/tetris-001
```

It currently prints `Factory is not built yet.`
