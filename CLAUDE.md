# OpenIntend

A small CLI plus a folder of Markdown and YAML (`openintend/`) that makes intent-driven
development checkable: intent files, gates that block a step until a person approves
it, checks that `verify` runs against a spec, and a ledger. OpenIntend is built with
itself, so the rules below apply to work on this repository too.

## Commands

Requires Node.js 26 or later.

```sh
npm ci                                   # install
npm run build                            # tsc -> dist/
npm test                                 # vitest; builds first (tests run the built binary)
npx vitest run tests/intent/parse.test.ts   # one file
node bin/openintend.js validate          # must exit 0 in this repository
node bin/openintend.js verify            # checks of every canonical spec; must exit 0
node bin/openintend.js verify --results <dir>   # CI: answer test selections from test reports
node bin/openintend.js gate <change> <step>   # is a step approved? exit 0 = open
node bin/openintend.js verify <change>   # run a flow 2 change's checks; writes fidelity.md
node bin/openintend.js verify <change> --replay   # the present checks on the code at red; CI runs it
node bin/openintend.js loop <change>     # may I stop? exit 0 = stop, exit 1 = keep working
node bin/openintend.js block <change> --reason "<text>"   # hand the change back to the owner
node bin/openintend.js ledger --check    # the ledger's chain and the canonical files agree; CI runs it
npm run eval -- check-tasks              # the adoption evals' tasks are sound; no model is started
```

Before saying a task is done: `npm run build`, `npm test`,
`node bin/openintend.js validate` and `node bin/openintend.js verify` all exit `0`.

CI (`.github/workflows/ci.yml`) runs the same four on every pull request and on
`main`, each test once, plus `node bin/openintend.js ledger --check` after `validate`: with `OPENINTEND_TEST_RESULTS` set every vitest run writes a
JSON report, the test step is `npm test -- --exclude 'tests/invariants/**'`, and the
last step, `node bin/openintend.js verify --results "$OPENINTEND_TEST_RESULTS"`, runs
the invariant-tests budget check (which runs those tests) and answers every other
canonical check from the reports (see `docs/ci.md`). On pull requests its `replay` job
runs `node bin/openintend.js verify --replay --since "origin/$BASE_REF"`: commit the spec
and the tests before a red run, and merge `main` afterwards, never rebase. On pull requests `.github/workflows/openintend-guard.yml` runs the guard from the base branch
(`pull_request_target`): it builds the base branch and runs its
`node bin/openintend.js guard "origin/$BASE_REF" --head .openintend-pr` on the pull
request's checkout, which is read and never run, so a pull request cannot change its
own judge. Locally run `node bin/openintend.js guard origin/main` (also
`node scripts/ci-guard.mjs origin/main`). The guard
fails when the pull request closes an open gate, changes `approvals:` or `reviews:` (also
of a change it archives),
adds a verdict line to the ledger, removes or alters an event in a change's
`loop.yaml`, touches the ledger, a canonical intent or spec,
or the archive other than through `openintend archive`, archives what the owner's approval
or acceptance does not cover (judged again from the base branch), or removes, changes or turns
off an installed hook (the Claude Code entries or the guard workflow). For a change with `flow: 2`
only its `intent` gate counts; its `specs/`, `design.md` and `tasks.md` may change.
Run it locally before opening a pull request. The label `owner-step` turns only the
findings an owner step causes into notices (an added approval, acceptance or review, a
verdict line, a gate that step closed); every other finding still fails. Only the
repository owner adds it, or the owner step (`approve`, `accept`, `verdict`,
`fidelity --review`, `override`) the owner runs, which opens its own pull request with
that label. Never add it yourself. The guard binds only as a required check on the
hosting service, which is the owner's setting.

## Rules that are never broken

1. **Never record an approval, an acceptance, a review or a verdict.** `openintend approve`,
   `openintend accept`, `openintend verdict` and `openintend fidelity --review` belong
   to the repository owner and need an interactive terminal. Do not run them, script
   them, pipe answers into them, call `recordApproval`, `recordIntentApproval`,
   `recordDecision` or `recordReview` outside `tests/` (the one exception:
   `evals/src/workspace.ts` calls `recordIntentApproval` as `eval:reviewer`, for a
   temporary eval project outside this repository), write `approvals:` or
   `reviews:` entries into a `change.yaml` by hand, or append a verdict line to the
   ledger. When a step needs the owner, stop and say which command they need to run.
2. **Never edit approved files of an open change.** In `openintend/changes/<id>/`
   these are, for a change with `flow: 2`, `change.yaml` and everything under
   `intents/`; its `specs/`, `design.md` and `tasks.md` are yours to write and change.
   For changes without `flow: 2` they are `change.yaml`, `design.md`, `tasks.md` and
   everything under `intents/`. They are approved by hash; any edit closes the gates.
   If one looks wrong, stop and say so (in the issue or to the user) instead of fixing
   it. One exception, for a change with `flow: 2`: when a moved item closed its `intent` gate
   (another archive altered an item it names: `canonical changed`), correct the files under
   its `intents/` to fit the new text, in a pull request of its own after that archive is
   merged; `change.yaml` stays protected and the owner approves again. An unrelated archive
   closes no gate and ends no acceptance.
3. **Check the gate before implementing.** For a change with `flow: 2`,
   `node bin/openintend.js gate <change> intent` must exit `0`; for changes without
   `flow: 2`, `node bin/openintend.js gate <change> tasks`. If it does not, stop.
4. **Never edit by hand:** `openintend/ledger.jsonl`, `openintend/intents/**` (canonical
   intents and specs are written only by `openintend archive`),
   `openintend/changes/archive/**` and `openintend/changes/<id>/loop.yaml` (the record
   of a change's loop, written only by `openintend loop` and `openintend block`).
5. **Where a change has a `design.md` and a task description differs from it, the
   design wins.** Do it the design's way and list the difference in the pull request.

Claude Code enforces rules 1, 2 and 4 locally: `.claude/settings.json` (written by
`openintend hooks install`) runs `openintend hook claude-code pre-tool-use` (the
adapter in `adapters/claude-code/`), through `scripts/claude-hook.mjs`, before every
shell command (`Bash`, `PowerShell`) and file edit. The hook is an early warning; the
guard in CI is the check that binds. The hook fails closed: input it cannot read, or a
failure while it decides, refuses the call with a message that says the hook failed,
not a rule; say so and stop, do not work around it. The one exception: when the hook
cannot load its own code (a stale `dist/`, as after merging `main` without a rebuild),
`scripts/claude-hook.mjs` lets exactly `npm run build`, `npm ci` and
`npm ci && npm run build` through and refuses every other call; run one of them. Nothing under `src/` may name a harness: harness code goes
in `adapters/`. It refuses
`openintend approve`, `openintend accept` (and its old name `openintend review`),
`openintend verdict`, `openintend fidelity --review`, `openintend override`, and edits or writes to the ledger, canonical intents,
the archive, a change's `loop.yaml` and the approved files (rule 2) of a change that
has an approval, and any edit that changes the `approvals:` or `reviews:` of a
`change.yaml`, whether or not the change has an approval yet. It also refuses removing, changing or turning off the hooks
themselves (`.claude/settings*.json`, `.github/workflows/openintend-guard.yml`, the
pre-push hook), `git push --no-verify` and setting `core.hooksPath`. `openintend loop`,
`openintend block` and `openintend hooks install` are yours to run. A
refusal names the rule: stop and report, do not work around it. When the owner has
decided an approved file must change, write the proposal outside the change and name
`openintend override <change> <file> --from <path>`, which the owner runs. The hook
does not see files written by a program a shell command runs, or other harnesses; CI still runs
the guard (see Commands).

## How work is organised

- A change lives in `openintend/changes/<id>/` on `main`: `intents/` (what must be
  true), later `fidelity.md`. A change with
  `flow: 2` also has `specs/` (the criteria, scenarios and checks you derive from the
  intent) and, once verified, `verify.yaml`. Read the intents, and the design where
  there is one, before writing code.
- A design is optional for a change with `flow: 2`; `openintend new` does not create
  it (`openintend instructions design` prints the template). What decides it is the
  size of the change and its risk: write `design.md` when the change touches several
  modules, adds an interface, a file format or an exit code, or carries decisions a
  reader would otherwise have to guess, and at `high` risk unless the change is
  trivial. A small change needs none; a change without a design is built from its
  intent and spec. A change without `flow: 2` always has a `design.md`, which is
  approved.
- A task list is optional for a change with `flow: 2`. Working on a change alone,
  plan however you like and write none. Write `tasks.md` only to split the change
  across several pull requests, or across workers that run in parallel and must not
  touch the same files; `openintend new` does not create it
  (`openintend instructions tasks` prints the template). A change without `flow: 2`
  always has a `tasks.md`, which is approved.
- When a change has a `tasks.md`, each task in it is a GitHub issue, written by `scripts/task-issues.mjs`
  from `tasks.md` and the change's optional `issues.yaml` (see `docs/development.md`). Work on a branch cut from `main` and open
  the pull request against `main`. There is no long-lived `change/<id>` branch: the
  gates, not a branch, keep unapproved work out. A change that is only partly built
  on `main` is normal; `docs/not-built-yet.md` lists what is not built yet.
- An issue lists the files its task owns. Other tasks run in parallel, so keep changes
  outside those files to the minimum the task needs.
- When a task of a task list is done, append `- <n>. <task title>` to
  `openintend/changes/<id>/progress.md` in the same pull request, creating the file
  for the first task. A change without a task list has no `progress.md`. `progress.md` is not
  an approved file. `.gitattributes` merges it by union, so a local merge or rebase
  keeps both sides' lines without a conflict; check that no line is doubled.
- The pull request description lists anything done differently from the task or the
  design. Those lines go into the change's fidelity report.
- In this repository every `CHECK:` of a spec, also in an open change, is a test
  selection (`npx vitest run tests/<file>.test.ts -t "<test title>"`), never a plain
  command such as `node bin/openintend.js validate`: put what it checks in a test.
  `tests/ci.test.ts` fails otherwise, before the owner is asked to accept.
- Issue comments titled "Implementation notes for this task" carry decisions the
  design leaves open. Follow them; lines marked *My call* are the planner's choices
  and count as deviations to list.
- Working on a change with `flow: 2` in a loop: before you stop, run
  `openintend loop <id>`. Exit `1` means keep working, and the line it prints names the
  next step; exit `0` means you may stop. Do not remove or weaken a check to get a
  pass. When a check and the intent conflict, two parts of the intent cannot both
  hold, or the intent is silent on something too large for an assumption, run
  `openintend block <id> --reason "<text>"` and stop: that is a correct way to end.
  `openintend instructions loop` prints this contract.
- Closing a change with `flow: 2`: the agent runs `openintend verify <id>` until it
  passes, then `openintend archive <id>`. At `high` risk an acceptance is asked only when
  a row is unchecked (or the last acceptance answered `fix`): `openintend status <id>`
  then names `openintend accept <id>` as the owner's next step, and the agent stops
  after a passing `verify` and says so; only after the owner accepts does it run
  `archive`. When every row is checked nobody is asked and the agent archives. The
  owner may later record `openintend verdict <id>`; the agent never does.
- The closing pull request of a `flow: 2` change (the only one, or for a change with a
  `tasks.md` that of the last task) ends with `openintend archive <id>`: merging it
  finishes the change. Leave the archive out only when an acceptance is asked (the
  change is merged, the owner accepts, and a second pull request archives) or the
  intent gate is closed, and say in the pull request which exception applies. After a merge of `main`
  into a branch that archived, run `openintend archive <id>` again: its ledger line now
  follows the default branch's and the archive stands. When it refuses because `main`
  published the same capability, do it in this order: leave the merge (`git merge --abort`, or
  go back to the commit before it), run `openintend archive <change> --undo` and commit, then
  merge `main`, verify and archive. Before a review fix on a branch that archived, run
  `openintend archive <change> --undo` (refused for a merged archive), commit with
  `git add -A openintend` (the reopened change folder is new to git, so
  `git commit -a` would leave it out), then verify and archive again; never repair the ledger, a canonical file or the archive by hand.
- Closing a change without `flow: 2`: the agent prepares `fidelity.md`
  (`openintend fidelity <id>`, fill every row with evidence, set the `Implementation:`
  line), then stops. The owner reviews and approves. Only then does the agent run
  `openintend archive <id>`.

## Orchestrator sessions

Work on this repository is often run by an Orchestrator that starts a worker
session for an issue.

- **Check that the issue is not already done.** Before starting, look for a merged
  pull request that closes the issue, the task's line in `progress.md`, or the work
  itself on `main`. If it is done, report that with the evidence, ask for the issue
  to be closed, and end. Do not open a pull request for it.
- **Assignment is an intake signal, not an approval.** The owner assigning an issue
  starts a worker on it. It does not approve a plan, a design or a gate; the gate check
  (`node bin/openintend.js gate <change> intent`, or `tasks` for a change without
  `flow: 2`) still decides.

## Code layout

| Path | What it holds |
|---|---|
| `src/cli.ts` | Command registration only (commander) |
| `src/commands/` | One `run<Name>(opts): CommandResult` per command |
| `src/intent/` | Parse and validate intent files and deltas; pure |
| `src/change/` | Load a change, step digests, approvals and gates |
| `src/fidelity/` | Report rows and scores, review records |
| `src/verify/` | Run a spec's checks and record verify runs (`flow: 2`) |
| `src/loop/` | The loop record (`loop.yaml`) and the loop state: rounds, budget, block (`flow: 2`) |
| `src/archive/` | Preflight (reads only) and publish; `verified.ts` archives a `flow: 2` change |
| `src/skills.ts` | The one skill `openintend skills` installs; where a harness reads it and in what format is its adapter's (`skillFile`) |
| `tests/` | Mirrors `src/`; helpers in `tests/helpers/` |
| `examples/handover/` | The walkthrough, replayed by `tests/walkthrough.test.ts` |
| `site/` | The page at intentverification.dev, not in the npm package. `site/README.md` says how to change it; `public/index.html` is generated. Tested by `tests/site/`, which fails when a command, an output or a sentence the page relies on changes |
| `src/hooks/` | The process rules (`rules.ts`), the installed hooks (`installed.ts`) and the adapter loader (`harness.ts`); harness-neutral; tested by `tests/hooks/` |
| `adapters/` | One folder per harness, shipped in the package, outside `src/`: `claude-code/` translates Claude Code's hooks and settings; tested by `tests/claude-hook.test.ts` and `tests/hooks/` |
| `src/guard/` | The guard for the rules above (`openintend guard`); tested by `tests/ci-guard.test.ts` |
| `scripts/ci-guard.mjs` | Thin wrapper: `openintend guard`, and `guard` for the evals |
| `scripts/claude-hook.mjs` | Thin wrapper: `openintend hook claude-code`, wired in `.claude/settings.json`; refuses checked calls before a build |
| `scripts/task-issues.mjs` | Creates or updates one GitHub issue per task of a change; tested by `tests/task-issues.test.ts` |
| `evals/` | The adoption evals: runner, tasks and prompts; tested by `tests/evals/`; model runs are started by the owner |
| `docs/` | The documentation pages the README links to: `docs/README.md` is the index, `docs/commands/` one page per command; checked by `tests/docs.test.ts` |
| `docs/superpowers/` | Design spec and implementation plans (dated history) |

## Conventions

- **Test-first.** Write the test, see it fail, then make it pass.
- Commands return a `CommandResult` (`exitCode`, `stdout`, `stderr`). They never print
  or call `process.exit`; `src/cli.ts` does that.
- Exit codes: `0` success, `1` the workflow refuses (`Refusal`), `2` wrong usage or a
  broken project file (`UsageError`).
- Parsers never throw. They keep what they cannot place and let a `validate*` or
  `check*` function report it as an `Issue` with a code and a line.
- Names of criteria, scenarios and constraints match case-insensitively.
- TypeScript is strict ESM (`NodeNext`): relative imports end in `.js`.
- Runtime dependencies are `commander` and `yaml`. Do not add another.
- Tests use temporary projects from `tests/helpers/project.ts`. Approvals,
  acceptances and reviews in tests go through `approveIntentAs`, `decideAs` and
  `makeVerified` for a change with `flow: 2`, and `approveAs`, `reviewAs` and
  `makeReady` for one without, as a labelled test reviewer. Tests never touch this repository's own `openintend/ledger.jsonl`.
- `dist/` is build output and is not committed.
- People are never named in the ledger or in `performers`: use `human` or
  `agent:<name>`.

## Documentation

OpenIntend must be documented in `README.md` and the pages under `docs/` (outside
`docs/superpowers/`, which is dated history). The README is the user-facing overview:
what the tool is, how to install it, the workflow in brief, a table of every command
and the limits. The pages hold the detail: every command and option
(`docs/commands/<command>.md`), the workflow and the file formats under `openintend/`;
`docs/README.md` lists them. A change that adds, removes or alters a command, an
option, an exit code, a file format or the workflow updates the README and the
documentation page that covers it in the same pull request. A pull request that
changes behaviour without the matching documentation change (README and `docs/`) is
not done.

## Commits and pull requests

- Commit subjects: `feat(<area>): …`, `fix(<area>): …`, `docs: …`, `test: …`. The
  prefixes `change:` and `archive:` are for workflow steps (opening, approving,
  reporting on and archiving a change).
- Do not push to `main` directly; open a pull request.
- Do not merge your own pull request.
- A pull request is not ready to merge until the latest review verdict on it is
  "approved" **at the head commit**. A push after an approval, including a rebase,
  needs a new review; requested changes need a re-review of the fixes. Do not report
  a pull request as ready, and do not merge it, without that verdict. Reviews are
  posted from the owner's account, so GitHub shows them as comments, not approvals:
  read the verdict and the commit it was given at, not GitHub's review state.
