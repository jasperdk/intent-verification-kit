# Intent Verification Kit

A small CLI plus a folder of Markdown and YAML (`ivk/`) that makes intent-driven
development checkable: intent files, gates that block a step until a person approves
it, checks that `verify` runs against a spec, and a ledger. Intent Verification Kit is built with
itself, so the rules below apply to work on this repository too.

## Commands

Requires Node.js 26 or later.

```sh
npm ci                                   # install
npm run build                            # tsc -> dist/
npm test                                 # vitest; builds first (tests run the built binary)
npx vitest run tests/intent/parse.test.ts   # one file
node bin/ivk.js validate          # must exit 0 in this repository
node bin/ivk.js verify            # checks of every canonical spec; must exit 0
node bin/ivk.js verify --results <dir>   # CI: answer test selections from test reports
node bin/ivk.js verify --affected        # locally: only the checks your changes can affect; writes nothing
node bin/ivk.js status <change>        # where a change stands and whose step is next
node bin/ivk.js gate <change> <step>   # is a step open (intent, accept, archive)? exit 0 = open
node bin/ivk.js verify <change>   # run a change's checks; writes fidelity.md
node bin/ivk.js verify <change> --replay   # the present checks on the code at red; CI runs it
node bin/ivk.js loop <change>     # may I stop? exit 0 = stop, exit 1 = keep working
node bin/ivk.js block <change> --reason "<text>"   # hand the change back to the owner
node bin/ivk.js ledger --check    # the ledger's chain and the canonical files agree; CI runs it
npm run eval -- check-tasks              # the adoption evals' tasks are sound; no model is started
```

Before saying a task is done: `npm run build`, `node bin/ivk.js validate`,
`node bin/ivk.js verify --affected` and, on a change being built,
`node bin/ivk.js verify <change>` all exit `0`. Nothing in it is chosen by hand: the
affected run selects by the rules under `verify.affected` in `ivk/config.yaml`
([`--affected`](docs/commands/verify.md#run-only-what-a-change-can-affect---affected)). The
full suite and the full `verify` are CI's, and the pull request lists what its local run left
out (the affected run's `Not run` count, and any check named in the task you did not run).

CI (`.github/workflows/ci.yml`) runs the build, the full suite, `validate` and the full
`verify` on every pull request and on `main`, each test once, plus `node bin/ivk.js ledger --check` after `validate`: with `IVK_TEST_RESULTS` set every vitest run writes a
JSON report, the test step is `npm test -- --exclude 'tests/invariants/**'`, and the
last step, `node bin/ivk.js verify --results "$IVK_TEST_RESULTS"`, runs
the invariant-tests budget check (which runs those tests) and answers every other
canonical check from the reports (see `docs/ci.md`). Every vitest run in CI names its ten test files
that took longest in the step's summary ([What the suite costs](docs/ci.md#what-the-suite-costs)): a test made to take
less keeps its cases and assertions. A pull request that only adds owner records, or only
edits changes whose intent gate is closed, runs just the tests that can read `ivk/`, `validate` and
the ledger check, decided by the base branch's `scripts/ci-scope.mjs`
([The class of a run](docs/ci.md#the-class-of-a-run)); a push to `main` always runs every step. On pull requests its `replay` job
runs `node bin/ivk.js verify --replay --since "origin/$BASE_REF"`: commit the spec
and the tests before a red run, and merge `main` afterwards, never rebase. On pull requests `.github/workflows/ivk-guard.yml` runs the guard from the base branch
(`pull_request_target`): it builds the base branch and runs its
`node bin/ivk.js guard "origin/$BASE_REF" --head "$RUNNER_TEMP/ivk-pr"` on the pull
request's checkout (also a fork's, fetched after the install and moved outside the
judge's folder), which is read and never run, so a pull request cannot change its
own judge. Locally run `node bin/ivk.js guard origin/main` (also
`node scripts/ci-guard.mjs origin/main`). The guard
fails when the pull request closes an open gate, changes `approvals:` or `reviews:` (also
of a change it archives),
adds a verdict line to the ledger, removes or alters an event in a change's
`loop.yaml`, adds, alters or removes a change's `refused.yaml` (the archive job's
refusal record, in any letter case; `ivk archive` moves it unchanged), touches the ledger, a canonical intent or spec,
or the archive other than through `ivk archive`, archives what the owner's approval
or acceptance does not cover or that `ivk archive` would refuse (judged again from the base
branch), writes an archive line whose facts differ from what the archive gives, adds a path that differs from a protected
one only in case or Unicode form, makes the project folder or anything in it a link (also one that
stays inside the project), drops an open change that holds an approval or acceptance
(the label covers that), or removes, changes or turns
off an installed hook (the Claude Code entries or the guard workflow), or changes or removes the
archive job (`.github/workflows/archive.yml`, `scripts/archive-job.mjs`). For a change whose
`queued.yaml` the pull request adds or changes, it archives the change on a copy of the base
branch and fails what the owner's decisions do not cover. Of a change's gates
only `intent` counts; its `specs/`, `design.md` and `tasks.md` may change.
Run it locally before opening a pull request. The label `owner-step` turns only the
findings an owner step causes into notices (an added approval, acceptance or review, a
verdict line, a gate that step closed); every other finding still fails. An override's
pull request may also hold the change's `specs/`, `design.md` and `tasks.md` edits when the
override alone closes the gate: when `ivk override` names criteria its edit leaves
disagreeing with the intent, write the spec edit on a branch of your own and hand it to the
owner, who pushes it to the override's branch; never push there yourself. Only the
repository owner adds it, or the owner step (`approve`, `accept`, `verdict`,
`override`) the owner runs, which opens its own pull request with
that label. Never add it yourself. The guard binds only as a required check on the
hosting service, which is the owner's setting.

## First step on every change

Run `node bin/ivk.js status <change>`, then `node bin/ivk.js gate <change> intent`. The
first says where the change stands and whose step is next; the second whether you may
build (exit `0`). Every open change is intent-driven: its `change.yaml` has `flow: 2`.

## Rules that are never broken

1. **Never record an approval, an acceptance, a review or a verdict.** `ivk approve`,
   `ivk accept` and `ivk verdict` belong
   to the repository owner and need an interactive terminal. Do not run them, script
   them, pipe answers into them, call `recordIntentApproval` or
   `recordDecision` outside `tests/` (the one exception:
   `evals/src/workspace.ts` calls `recordIntentApproval` as `eval:reviewer`, for a
   temporary eval project outside this repository), write `approvals:` or
   `reviews:` entries into a `change.yaml` by hand, or append a verdict line to the
   ledger. When a step needs the owner, stop and say which command they need to run.
2. **Never edit approved files of an open change.** In `ivk/changes/<id>/`
   these are `change.yaml` and everything under `intents/` and `contexts/`. They are approved by hash;
   any edit closes the gate. The change's `specs/`, `design.md` and `tasks.md` are yours
   to write and change. If an approved file looks wrong, stop and say so (in the issue or
   to the user) instead of fixing it. One exception: when a moved item closed its `intent` gate
   (another archive altered an item it names: `canonical changed`), correct the files under
   its `intents/` to fit the new text, in a pull request of its own after that archive is
   merged; `change.yaml` stays protected and the owner approves again. An unrelated archive
   closes no gate and ends no acceptance.
3. **Check the gate before implementing.** `node bin/ivk.js gate <change> intent`
   must exit `0`. If it does not, stop.
4. **Never edit by hand:** `ivk/ledger.jsonl`, `ivk/intents/**` and `ivk/contexts/**` (canonical
   intents, specs and context files are written only by `ivk archive`), `ivk/README.md` (the
   project overview, written only by `ivk init` and `ivk archive`),
   `ivk/changes/archive/**`, `ivk/changes/<id>/loop.yaml` (the record
   of a change's loop, written only by `ivk loop` and `ivk block`) and
   `ivk/changes/<id>/refused.yaml` (the archive job's refusal record, written only by the
   archive job on `main`; a refused change is corrected and queued again).
5. **Where a change has a `design.md` and a task description differs from it, the
   design wins.** Do it the design's way and list the difference in the pull request.

Claude Code enforces rules 1, 2 and 4 locally: `.claude/settings.json` (written by
`ivk hooks install`) runs `ivk hook claude-code pre-tool-use` (the
adapter in `adapters/claude-code/`), through `scripts/claude-hook.mjs`, before every
shell command (`Bash`, `PowerShell`, `Monitor`) and file edit. The hook is an early warning; the
guard in CI is the check that binds. The hook fails closed: input it cannot read, or a
failure while it decides, refuses the call with a message that says the hook failed,
not a rule; say so and stop, do not work around it. The one exception: when the hook
cannot load its own code (a stale `dist/`, as after merging `main` without a rebuild, or
conflict markers in the adapter) or fails while it decides, `scripts/claude-hook.mjs`
lets exactly the recovery commands through and refuses every other call: `git status`,
`git diff`, `git merge --abort`, `git checkout -- <path>` (plain paths outside `ivk/`,
`.claude/`, `.github/`, `.git/` and `hooks/pre-push`), `npm ci`, `npm run build` and
`npm ci && npm run build`. Look, go back, rebuild. Nothing under `src/` may name a harness: harness code goes
in `adapters/`. It refuses
`ivk approve`, `ivk accept`, `ivk verdict`, `ivk override` (and two commands only
[older versions](docs/earlier-workflow.md#commands-that-are-gone) have; the help of one of the four, as the whole call, such as
`ivk override --help`, passes and records nothing: [details](docs/hooks.md#the-owners-commands)), and edits or writes to the ledger, canonical intents,
the archive, a change's `loop.yaml` and `refused.yaml` and the approved files (rule 2) of a change that
has an approval, and any edit that changes the `approvals:` or `reviews:` of a
`change.yaml`, whether or not the change has an approval yet. It also refuses removing, changing or turning off the hooks
themselves (`.claude/settings*.json`, `.github/workflows/ivk-guard.yml`, the
pre-push hook), `git push --no-verify`, setting `core.hooksPath`, a git command that edits the
local view of the default branch, which `gate` reads the risk policy from (`git remote set-head`,
`git update-ref` or `git symbolic-ref` on `refs/remotes/origin/`, a branch or tag named `origin/…`;
`git fetch origin` brings it up to date), and taking a harness out of
`harnesses` in `ivk/config.yaml` (a shell command that writes that file is refused too; edit
it as a file). `ivk loop`,
`ivk block` and `ivk hooks install` are yours to run. A
refusal names the rule: stop and report, do not work around it. When the owner has
decided an approved file must change, write the proposal outside the change and name
`ivk override <change> <file> --from <path>`, which the owner runs. The hook
does not see files written by a program a shell command runs, or other harnesses; CI still runs
the guard (see Commands).

## How work is organised

- A change lives in `ivk/changes/<id>/` on `main`: `intents/` (what must be
  true), `specs/` (the criteria, scenarios and checks you derive from the intent) and,
  once verified, `fidelity.md` and `verify.yaml`. Read the intents, and the design where
  there is one, before writing code.
- A design is optional; `ivk new` does not create
  it (`ivk instructions design` prints the template). What decides it is the
  size of the change and its risk: write `design.md` when the change touches several
  modules, adds an interface, a file format or an exit code, or carries decisions a
  reader would otherwise have to guess, and at `high` risk unless the change is
  trivial. A small change needs none; a change without a design is built from its
  intent and spec.
- A task list is optional. Working on a change alone,
  plan however you like and write none. Write `tasks.md` only to split the change
  across several pull requests, or across workers that run in parallel and must not
  touch the same files; `ivk new` does not create it
  (`ivk instructions tasks` prints the template).
- When a change has a `tasks.md`, each task in it is a GitHub issue, written by `scripts/task-issues.mjs`
  from `tasks.md` and the change's optional `issues.yaml` (see `docs/development.md`). Work on a branch cut from `main` and open
  the pull request against `main`. There is no long-lived `change/<id>` branch: the
  gates, not a branch, keep unapproved work out. A change that is only partly built
  on `main` is normal; `docs/not-built-yet.md` lists what is not built yet.
- An issue lists the files its task owns. Other tasks run in parallel, so keep changes
  outside those files to the minimum the task needs.
- When a task of a task list is done, append `- <n>. <task title>` to
  `ivk/changes/<id>/progress.md` in the same pull request, creating the file
  for the first task. A change without a task list has no `progress.md`. `progress.md` is not
  an approved file. `.gitattributes` merges it by union, so a local merge or rebase
  keeps both sides' lines without a conflict; check that no line is doubled.
- The pull request description lists anything done differently from the task or the
  design. Those lines go into the change's fidelity report.
- In this repository every `CHECK:` of a spec, also in an open change, is a test
  selection (`npx vitest run tests/<file>.test.ts -t "<test title>"`), never a plain
  command such as `node bin/ivk.js validate`: put what it checks in a test.
  `tests/ci.test.ts` fails otherwise, before the owner is asked to accept.
- Issue comments titled "Implementation notes for this task" carry decisions the
  design leaves open. Follow them; lines marked *My call* are the planner's choices
  and count as deviations to list.
- Working on a change in a loop: before you stop, run
  `ivk loop <id>`. Exit `1` means keep working, and the line it prints names the
  next step; exit `0` means you may stop. Do not remove or weaken a check to get a
  pass. When a check and the intent conflict, two parts of the intent cannot both
  hold, or the intent is silent on something too large for an assumption, run
  `ivk block <id> --reason "<text>"` and stop: that is a correct way to end.
  `ivk instructions loop` prints this contract.
- Closing a change: the agent runs `ivk verify <id>` until it
  passes, then `ivk archive <id> --queue`. At `high` risk an acceptance is asked only when
  a row is unchecked (or the last acceptance answered `fix`): the agent queues all the
  same, and `ivk status <id>` names `ivk accept <id>` as the owner's next step; the archive
  job archives the change once the acceptance is on `main`. The owner may later record
  `ivk verdict <id>`; the agent never does.
- The closing pull request of a change (the only one, or for a change with a
  `tasks.md` that of the last task) ends with `ivk archive <change> --queue`: it writes
  only `ivk/changes/<id>/queued.yaml`, no ledger line, canonical file or archive, and after
  the merge the archive job (`.github/workflows/archive.yml`, `docs/ci.md`) archives it on
  `main`, so merging it finishes the change and two closing pull requests do not conflict.
  Merge it with a merge commit: the job takes its tool from the commit before the merge and
  refuses a queuing commit that is no merge commit. Every check of a queued change is a test
  selection (the job answers checks from the test reports and runs no command). Leave the
  queue out only when the intent gate is closed, and say so in the pull request. When the
  job refuses a queued change, `ivk status <id>` shows the reason: fix it in a new pull
  request that verifies and runs `--queue` again.
- Archiving in the pull request (`ivk archive <change>`) stays for a change the job cannot
  archive (a check that is no test selection), for the change that adds the job itself,
  and for a project without the job: there the archive is left out only when an acceptance
  is asked (the change is merged, the owner accepts, and a second pull request archives) or
  the intent gate is closed, and the pull request says which exception applies. After a merge of `main`
  into a branch that archived, run `ivk archive <id>` again: its ledger line now
  follows the default branch's and the archive stands. When it refuses because `main`
  published the same capability, do it in this order: leave the merge (`git merge --abort`, or
  go back to the commit before it), run `ivk archive <change> --undo` and commit, then
  merge `main`, verify and archive. Before a review fix on a branch that archived, run
  `ivk archive <change> --undo` (refused for a merged archive), commit with
  `git add -A ivk` (the reopened change folder is new to git, so
  `git commit -a` would leave it out), then verify and archive again; never repair the ledger, a canonical file or the archive by hand.

## Orchestrator sessions

Work on this repository is often run by an Orchestrator that starts a worker
session for an issue.

- **Check that the issue is not already done.** Before starting, look for a merged
  pull request that closes the issue, the task's line in `progress.md`, or the work
  itself on `main`. If it is done, report that with the evidence, ask for the issue
  to be closed, and end. Do not open a pull request for it.
- **Assignment is an intake signal, not an approval.** The owner assigning an issue
  starts a worker on it. It does not approve a plan, a design or a gate; the gate check
  (`node bin/ivk.js gate <change> intent`) still decides.

## Code layout

| Path | What it holds |
|---|---|
| `src/cli.ts` | Command registration only (commander); a command's code is imported in its action, when it runs, so a start loads no other command (`tests/ci-cost/start.test.ts`) |
| `src/commands/` | One `run<Name>(opts): CommandResult` per command |
| `src/intent/` | Parse and validate intent files and deltas; pure |
| `src/change/` | Load a change, its hashes, approvals, acceptances and gates |
| `src/verify/` | Run a spec's checks and record verify runs |
| `src/loop/` | The loop record (`loop.yaml`) and the loop state: rounds, budget, block |
| `src/archive/` | Preflight (reads only) and `verified.ts`, which publishes a change |
| `src/skills.ts` | The one skill `ivk skills` installs; where a harness reads it and in what format is its adapter's (`skillFile`) |
| `tests/` | Mirrors `src/`; helpers in `tests/helpers/` |
| `examples/handover/` | The walkthrough, replayed by `tests/walkthrough.test.ts` |
| `site/` | The page at intentverification.dev, not in the npm package. `site/README.md` says how to change it; `public/index.html` is generated. Tested by `tests/site/`, which fails when a command, an output or a sentence the page relies on changes |
| `src/hooks/` | The process rules (`rules.ts`), the installed hooks (`installed.ts`) and the adapter loader (`harness.ts`); harness-neutral; tested by `tests/hooks/` |
| `adapters/` | One folder per harness, shipped in the package, outside `src/`: `claude-code/` translates Claude Code's hooks and settings; tested by `tests/claude-hook.test.ts` and `tests/hooks/` |
| `src/guard/` | The guard for the rules above (`ivk guard`); tested by `tests/ci-guard.test.ts` |
| `scripts/ci-guard.mjs` | Thin wrapper: `ivk guard`, and `guard` for the evals |
| `scripts/claude-hook.mjs` | Thin wrapper: `ivk hook claude-code`, wired in `.claude/settings.json`; refuses checked calls before a build |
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
- Tests use temporary projects from `tests/helpers/project.ts`. Approvals and
  acceptances in tests go through `approveIntentAs`, `decideAs` and
  `makeVerified`, as a labelled test reviewer. An open change of the earlier workflow is
  a text fixture (`earlierFiles`). Tests never touch this repository's own `ivk/ledger.jsonl`.
- `dist/` is build output and is not committed.
- People are never named in the ledger or in `performers`: use `human` or
  `agent:<name>`.

## Documentation

Intent Verification Kit must be documented in `README.md` and the pages under `docs/` (outside
`docs/superpowers/`, which is dated history). The README is the user-facing overview:
what the tool is, how to install it, the workflow in brief, a table of every command
and the limits. The pages hold the detail: every command and option
(`docs/commands/<command>.md`), the workflow and the file formats under `ivk/`;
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
  "approved" **at the head commit**. A verdict carries over a clean merge of `main` and
  nothing else (`docs/ci.md#the-review-check`): a merge of the default branch, with no file
  or zone changed on both sides and no change of its own, keeps it counting. Any other push
  after an approval needs a new review: a rebase never carries, and a merge of `main`
  pushed with a fix needs a new verdict. CI, not a reviewer, judged the code with `main`.
  Requested changes need a re-review of the fixes. Do not report
  a pull request as ready, and do not merge it, without that verdict. GitHub may show a
  review as a comment, not an approval: read the verdict and the commit it was given at,
  not GitHub's review state. The
  `review` check (`.github/workflows/review.yml`, `docs/ci.md#the-review-check`) sets a
  status that passes only when the latest verdict, a review or comment whose first line
  is `Verdict: approved` or `Verdict: changes requested`, names the head commit and says
  approved; an owner step's pull request passes without one. A verdict counts from an
  account with write access, or from a named reviewer (the repository variable
  `IVK_REVIEWERS`) that did not open the pull request or write a commit of it, also as a
  comment on a commit of the pull request. It proves a review only as far as the reviewer's
  credential is kept from the workers: never post a review verdict on a pull request you
  worked on, and never set that status yourself; verdicts come from the review. A
  reviewer's verdict decides `review` and nothing else: merging, the `owner-step` label and
  every owner step stay the owner's.
- **Writing a review verdict** (whoever reviews a pull request here, Orchestrator's
  reviewer included). Post it as a review on the pull request at the commit you
  reviewed; where the conversation is locked, a named reviewer posts it as a comment on
  that commit instead and then adds a marker label to the pull request (never
  `owner-step`), since GitHub starts no run for a comment on a commit. Start the first line with the verdict, with nothing before it:
  `**Verdict: approved.**` or `**Verdict: changes requested.**` (case, bold and the
  full stop do not matter). Name the reviewed commit, the one the review is posted at,
  by its full 40-character hash, and no other commit in full: give the base or an
  earlier round by a short hash. The check reads the first full hash in the text.
  For example:

  ```text
  **Verdict: approved.** Reviewed commit 34e2e32dc7f622aca48be340668381e13693c126 against base 88faefb8.
  ```

  The check reads one verdict phrase at the start of the first line or straight after a
  commit reference ("Review of", "Re-review of", "Re-review at" or "Reviewed commit", a
  hash, optionally a remark in parentheses), so a review at the head whose first line is
  `Re-review at 1c67f66f. **Verdict: approved.**` is an approval too. Any other words
  before the phrase, an approval in code (a code span, block or fence), two verdict phrases in
  the first line, or `Verdict: approved` beside "changes requested" or "requesting
  changes" (as in "no changes requested"), are no verdict, and a verdict on a later line
  is none: the `review` check stays red. The two words also count joined by hyphens or
  dashes, mixed with spaces or not: `Verdict: changes-requested` is a request for changes,
  and "changes—requested" in an approval's line makes it no verdict. So an approval's first line never
  mentions a request for changes in any form, not an earlier round's ("the previous round
  was changes requested", "round 1 was changes-requested") and not a negated one ("no
  changes requested"): put that on a later line.
