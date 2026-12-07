# Working on this repo (for any coding agent / LLM)

A one-page home strength program with a tracker that syncs through a branch of
this repo. The words are defined in `README.md`. **The behaviour specs in
`e2e/features/` are the source of truth.** What the app is and why: `README.md`.
This file says *how* to work here.

## The owner decides
- The owner sets the order of work and approves every PR merge.
- **Nothing gets added without asking.** If a feature, setting, dependency or
  behaviour isn't in the spec, propose it and wait.
- **Don't deviate from the spec.** If you learn something that contradicts it,
  stop, raise it, update the spec in a PR, then continue.
- One user, no backward compatibility: a change may rename keys or reset
  progress, if the PR says so.

## How changes land
- **Once per clone:** `git config core.hooksPath tools/hooks`. The pre-commit
  hook (`tools/check-hygiene.sh`) blocks credentials, personal data (home and
  disk paths, email addresses), `.env` files, media and files over 2 MB. Never
  use `--no-verify`. CI runs the same check on every PR (`repo-hygiene`).
- `main` is protected: PRs only, squash merge only, the `e2e` check must be
  green. One concern per PR.
- **CI is the only test runner.** Don't run the Playwright suite locally.
- Merging does not deploy. Only a release published by the owner
  (`tools/release.sh`) deploys `app/` to GitHub Pages. Never create, move or
  delete tags yourself.
- Nothing but the page writes to the `progress` branch. Never push to it, and
  never point CI or deploys at it.

## Safety rules
- **Stage files by explicit path. Never `git add -A` / `git add .`**: the
  owner's `journal/` and `videos/` live in the working tree.
- Never build HTML from data that comes from outside the page (`progress.json`,
  the token, API errors). Insert it as text.

## How features are built
- Behaviour specs live in `e2e/features/<area>/*.spec.js`: one file per
  `Feature:`, one `test('Scenario: …')` per scenario, Given/When/Then as
  `test.step` labels.
- Unbuilt scenarios are `test.fixme`. A new feature starts as a feature file of
  `test.fixme` scenarios, reviewed by the owner; building it means switching
  them to `test` and implementing until CI is green.
- Tests wait on app state (`data-step`, `data-sync`, …), never on time;
  `waitForTimeout` is banned by lint. Timers use `page.clock`. The test ids,
  states and persisted keys the specs use are the app ↔ test contract: change
  the spec before changing them.
- **No test hooks in the app.** GitHub is faked at the network boundary
  (`e2e/support.js`); state is arranged through the persisted keys.
- Projects: Chrome at laptop size; `@iphone` scenarios run in WebKit with an
  iPhone profile.
