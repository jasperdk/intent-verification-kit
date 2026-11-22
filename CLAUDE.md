# OpenIntend

A small CLI plus a folder of Markdown and YAML (`openintend/`) that makes intent-driven
development checkable: intent files, risk dials that block a step until a person
approves it, and a fidelity ledger. OpenIntend is built with itself, so the rules below
apply to work on this repository too.

## Commands

Requires Node.js 26 or later.

```sh
npm ci                                   # install
npm run build                            # tsc -> dist/
npm test                                 # vitest; builds first (tests run the built binary)
npx vitest run tests/intent/parse.test.ts   # one file
node bin/openintend.js validate          # must exit 0 in this repository
node bin/openintend.js gate <change> <step>   # is a step approved? exit 0 = open
```

Before saying a task is done: `npm run build`, `npm test` and
`node bin/openintend.js validate` all exit `0`.

CI (`.github/workflows/ci.yml`) runs the same three on every pull request and on
`main`. On pull requests it also runs `node scripts/ci-guard.mjs origin/main`, which
fails when the pull request closes an open gate, changes `approvals:` or `reviews:`,
or touches the ledger, a canonical intent or the archive other than through
`openintend archive`. Run it locally before opening a pull request. The label
`owner-step` turns its findings into notices; only the repository owner adds it.

## Rules that are never broken

1. **Never record an approval or a review.** `openintend approve` and
   `openintend fidelity --review` belong to the repository owner and need an
   interactive terminal. Do not run them, script them, pipe answers into them, call
   `recordApproval` or `recordReview` outside `tests/`, or write `approvals:` or
   `reviews:` entries into a `change.yaml` by hand. When a step needs the owner, stop
   and say which command they need to run.
2. **Never edit approved files of an open change.** In `openintend/changes/<id>/`
   these are `change.yaml`, `design.md`, `tasks.md` and everything under `intents/`.
   They are approved by hash; any edit closes the gates. If one looks wrong, stop and
   say so (in the issue or to the user) instead of fixing it.
3. **Check the gate before implementing.**
   `node bin/openintend.js gate <change> tasks` must exit `0`. If it does not, stop.
4. **Never edit by hand:** `openintend/ledger.jsonl`, `openintend/intents/**` (canonical
   intents are written only by `openintend archive`) and
   `openintend/changes/archive/**`.
5. **Where a task description and the approved `design.md` differ, the design wins.**
   Do it the design's way and list the difference in the pull request.

Claude Code enforces rules 1, 2 and 4 locally: `.claude/settings.json` runs
`scripts/claude-hook.mjs` before every shell command and file edit. It refuses
`openintend approve`, `openintend fidelity --review`, and edits or writes to the
ledger, canonical intents, the archive and the approved files of a change that has an
approval. A refusal names the rule: stop and report, do not work around it. The hook
does not see files written by a shell command or other harnesses; CI still runs
`scripts/ci-guard.mjs` (see Commands).

## How work is organised

- A change lives in `openintend/changes/<id>/` on `main`: `intents/` (what must be
  true), `design.md`, `tasks.md`, `progress.md`, later `fidelity.md`. Read the intents
  and the design before writing code.
- Each task in `tasks.md` is a GitHub issue, written by `scripts/task-issues.mjs`
  from `tasks.md` and the change's optional `issues.yaml` (see `README.md`). Work on a branch cut from `main` and open
  the pull request against `main`. There is no long-lived `change/<id>` branch: the
  gates, not a branch, keep unapproved work out. A change that is only partly built
  on `main` is normal; `README.md` lists what is not built yet.
- An issue lists the files its task owns. Other tasks run in parallel, so keep changes
  outside those files to the minimum the task needs.
- When a task is done, append `- <n>. <task title>` to
  `openintend/changes/<id>/progress.md` in the same pull request. `progress.md` is not
  an approved file. `.gitattributes` merges it by union, so a local merge or rebase
  keeps both sides' lines without a conflict; check that no line is doubled.
- The pull request description lists anything done differently from the task or the
  design. Those lines go into the change's fidelity report.
- Issue comments titled "Implementation notes for this task" carry decisions the
  design leaves open. Follow them; lines marked *My call* are the planner's choices
  and count as deviations to list.
- Closing a change: the agent prepares `fidelity.md` (`openintend fidelity <id>`, fill
  every row with evidence, set the `Implementation:` line), then stops. The owner
  reviews and approves. Only then does the agent run `openintend archive <id>`.

## Orchestrator sessions

Work on this repository is often run by an Orchestrator that starts a worker
session for an issue.

- **Check that the issue is not already done.** Before starting, look for a merged
  pull request that closes the issue, the task's line in `progress.md`, or the work
  itself on `main`. If it is done, report that with the evidence, ask for the issue
  to be closed, and end. Do not open a pull request for it.
- **Assignment is an intake signal, not an approval.** The owner assigning an issue
  starts a worker on it. It does not approve a plan, a design or a gate; the gate check
  (`node bin/openintend.js gate <change> tasks`) still decides.

## Code layout

| Path | What it holds |
|---|---|
| `src/cli.ts` | Command registration only (commander) |
| `src/commands/` | One `run<Name>(opts): CommandResult` per command |
| `src/intent/` | Parse and validate intent files and deltas; pure |
| `src/change/` | Load a change, step digests, approvals and gates |
| `src/fidelity/` | Report rows and scores, review records |
| `src/archive/` | Preflight (reads only) and publish |
| `tests/` | Mirrors `src/`; helpers in `tests/helpers/` |
| `examples/handover/` | The walkthrough, replayed by `tests/walkthrough.test.ts` |
| `scripts/ci-guard.mjs` | The CI guard for the rules below; tested by `tests/ci-guard.test.ts` |
| `scripts/claude-hook.mjs` | Claude Code hook for rules 1, 2 and 4, wired in `.claude/settings.json`; tested by `tests/claude-hook.test.ts` |
| `scripts/task-issues.mjs` | Creates or updates one GitHub issue per task of a change; tested by `tests/task-issues.test.ts` |
| `docs/superpowers/` | Design spec and implementation plans |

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
- Tests use temporary projects from `tests/helpers/project.ts`. Approvals and reviews
  in tests go through `approveAs`, `reviewAs` and `makeReady`, as a labelled test
  reviewer. Tests never touch this repository's own `openintend/ledger.jsonl`.
- `dist/` is build output and is not committed.
- People are never named in the ledger or in `performers`: use `human` or
  `agent:<name>`.

## Documentation

OpenIntend must be documented in `README.md`. The README is the user-facing
description of the tool: what it is, how to install and run it, every command, and
the file formats under `openintend/`. A change that adds, removes or alters a command,
an option, an exit code, a file format or the workflow updates `README.md` in the same
pull request. A pull request that changes behaviour without the matching README change
is not done.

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
