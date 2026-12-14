# Design: guard-hardening

## Approach

Four small changes where `process-hooks` put the guard and the hook, and nothing new
for the owner to run.

1. **The judge comes from the base branch.** The guard workflow that
   `openintend hooks install` writes runs on `pull_request_target`, so GitHub takes the
   workflow from the base branch. It checks out the base branch as the judge (where
   `npm ci` and, in this repository, `npm run build` run) and the pull request's head
   into `.openintend-pr`, which is read and never run: no install, no build, no
   script. The guard runs from the judge with `--head .openintend-pr`, a new option of
   `openintend guard` that names the project to check (default: the current folder).
   The guard asks every gate in-process, with the judge's code, for both the base and
   the head project, so the gate code, the guard and the CLI build are all the base
   branch's. Both checkouts use `persist-credentials: false` and the job keeps
   `permissions: contents: read`.
2. **`owner-step` waives only owner-step findings.** `guard()` keeps its
   `{ violations, notices }` result and adds `ownerStep`, the findings an owner step
   causes. With the label, only those become notices; every other finding stays a
   violation. `openintend guard` prints each waived finding as a notice and a line
   saying the label covered them; without the label it marks the findings the label
   would cover.
3. **The tool-call hook fails closed.** The Claude Code adapter refuses (exit `2`) when
   its input is not JSON, names no tool, or lacks the command or file path the tool
   needs, and when checking the call throws. `runHook` turns an adapter that cannot be
   loaded, or a handler that throws, into exit `2`. `scripts/claude-hook.mjs` does the
   same for input it cannot read when the CLI is not built, and for any failure of the
   built CLI. Every such message says the hook failed, not that a rule was broken, and
   names the ways through: fix or rebuild the hook, or the owner makes the change in
   their own shell or with `openintend override`.
4. **The two hook gaps.** The adapter lists the shell tools (`Bash`, `PowerShell`) and
   edit tools it checks, and builds its matcher from them; a test fails when the
   matcher and the tools the adapter refuses for disagree, and when this repository's
   `.claude/settings.json` misses one. `checkWrite` refuses an edit or write of an open
   change's `change.yaml` that changes its `approvals:` or `reviews:`, whether or not
   the change has an approval; the adapter works out the text the call leaves for a
   `change.yaml` as it does for hook configuration, and refuses when it cannot.

## Modules

| Path | Change |
|---|---|
| `src/guard/guard.ts` | owner-step findings kept apart (`owner`), returned as `ownerStep`; the label waives only those |
| `src/commands/guard.ts` | `head` option; output names waived findings and which findings the label would cover |
| `src/cli.ts` | `guard --head <dir>` |
| `src/hooks/installed.ts` | `workflowText`: `pull_request_target`, two checkouts, `--head .openintend-pr`; `workflowPrefix` reads the new tail |
| `src/hooks/rules.ts` | `checkWrite` refuses changed `approvals:`/`reviews:` in a `change.yaml`; `needsText(root, file)` |
| `src/commands/hook.ts` | a load failure or a throwing handler is exit `2` |
| `adapters/claude-code/index.mjs` | `SHELL_TOOLS`, `EDIT_TOOLS`, matcher from both; fails closed |
| `scripts/claude-hook.mjs`, `scripts/ci-guard.mjs` | fail closed; pass the guard's arguments through |
| `.github/workflows/openintend-guard.yml`, `.claude/settings.json` | rewritten by `openintend hooks install` |

## Owner-step findings

A finding is an owner-step finding when an owner step causes it by design:

- `approvals` or `reviews` of a `change.yaml` that only grew: the base list is the
  start of the head list (`approve`, `accept`, `fidelity --review` append);
- a file added under a change's `reviews/` (changed or removed files are not);
- a verdict line added to the ledger;
- a gate closed in a change whose every changed file is one an owner step writes:
  - a reopen or other review: `change.yaml` whose `approvals`/`reviews` only grew and
    whose other keys are unchanged, `fidelity.md`, and files added under `reviews/`,
    with at least one review added;
  - *My call:* an override: exactly one changed file in the change, an approved file,
    with `approvals` and `reviews` unchanged. `openintend override` is how the owner
    gets past a hook that refuses, including one that fails closed; it opens an
    `owner-step` pull request that closes the file's gates by design, and the intent's
    constraint that owner-step pull requests pass as before needs it to keep passing.

Every other finding fails with or without the label: a removed or altered approval,
changed review files, an archive or ledger edit by hand, a changed loop record, a
weakened hook, and a gate closed by any other edit.

## Decisions

- *My call:* `--head` rather than running the guard inside the pull request's checkout
  with the judge's binary by path. A `npx` in the pull request's folder would resolve a
  committed `node_modules/.bin/openintend`, and the guard command already knows how to
  read a project folder. The option only says which folder is checked; it waives
  nothing.
- *My call:* this repository's `.claude/settings.json` and guard workflow are updated in
  this pull request by `openintend hooks install`, so the owner approves the edit by
  reviewing the pull request (the intent leaves the settings edit to the owner "to make
  or approve").
- The first pull request that switches to `pull_request_target` is judged by neither
  workflow on GitHub (`pull_request` takes the new file, which no longer listens to it;
  `pull_request_target` takes the base's, which does not listen to it yet), and the
  base's guard, run by hand, reports the updated workflow and the updated
  `PreToolUse` entry (its new matcher) as weakened hooks, because the base's code knows
  only their old text. The owner merges it on the local checks; every later pull
  request is judged by the base.
- `PowerShell` commands are read with the same shell reader as `Bash`. It splits on
  `;`, `|` and `&&` and honours quotes, which is enough to see an `openintend` call or
  the `owner-step` label; PowerShell-only syntax it misreads is a limit, like any
  shell parsing.
- `GUARD_ALLOW_OWNER_STEP` stays the switch the workflow sets from the label. On
  GitHub it is set by the base branch's workflow from a label only the owner adds;
  locally the guard does not bind.

## Risks

- `pull_request_target` runs with the base repository's token. The job never executes
  the pull request's files, keeps `contents: read`, and checks out without persisting
  credentials.
- A hook that fails closed refuses work the rules allow when it is broken. Its message
  says so and names the ways through.
