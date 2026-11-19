# Inspection and implementation approach

## Findings

- The seed requires a terminal Tetris game launched by `npm start`, with the complete display (including game over) at most 24 rows tall.
- This iteration directory contains only `.factory/plan.md`; there is no existing application, package configuration, or test suite to preserve here.
- Node.js v24.22.1 and npm 11.19.1 are available. No third-party dependency is needed.
- Other Tetris iterations are separate projects and will not be changed or copied over this iteration.
- Existing unrelated changes in `factory/README.md`, `factory/main.py`, `factory/steps/doubles/agent.py`, `factory/steps/factory_steps.py`, and untracked `slask.md` must remain untouched.

## Proposed implementation

- Use JavaScript ES modules, a small `package.json` with `start` and `test` scripts, and Node's built-in test runner.
- Separate pure gameplay logic, pure text rendering, and terminal input/timer lifecycle so rules and row counts can be tested without a terminal.
- Model a 10-column by 20-row board, seven tetrominoes, rotation and collision checks, timed gravity, locking, line clearing, scoring, and blocked-spawn game over. Allow deterministic piece generation in tests.
- Use Node's built-in readline keypress events and stdin raw mode for arrows, rotation, dropping, and quitting. Own timers and terminal restoration in one idempotent cleanup routine shared by quit, game over, and interruption paths.
- Allocate exactly 24 display rows: top border, 20 board rows, bottom border, score/status row, and controls row. Show game-over text in the status row rather than appending rows. Redraw in place with ANSI cursor control and avoid a trailing newline that could scroll a 24-row terminal.

## Verification approach

- Use `node --test` for movement boundaries, collision, rotation, gravity, locking, line clearing, scoring, and spawn/game-over rules with deterministic fixtures.
- Test pure render output after removing ANSI escape sequences: count at most 24 rows in active and game-over states, and assert that board, borders, score, controls, and game-over status are present. Check consistent visible line widths.
- Test lifecycle behavior using injectable input/output and timers where practical, including idempotent cleanup and restoration of raw mode/cursor visibility.
- Finally run `npm start` in a pseudo-terminal, exercise movement/rotation/drop/quit, and verify interruption, game over, display height, and restoration of terminal settings.

This inspection task adds only this note. Application setup, implementation, and test execution belong to subsequent plan tasks. The plan checkboxes remain unchanged.
