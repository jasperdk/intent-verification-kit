# Design: guard-gaps

Brought up to date on `main` at ff60f8e4, after `full-rename`: the project folder is `ivk/` and the guard workflow is `.github/workflows/ivk-guard.yml`, with the pull request in `.ivk-pr`. Every path below is written for that state.

## Build this after `untrusted-pull-requests`

**All of `guard-gaps` is built after `untrusted-pull-requests` (#430) is on `main`, and the part that lets the guard judge a fork must not land before it.** Today a fork's pull request fails, which is safe; opened to forks first, the guard would pass things that change still has to close.

That change sets what this one starts from:

- **The workflow text.** It adds `edited` to the trigger's `types`, so a pull request pointed at another branch is judged again. The new text below is that text with the three changes of the table, and it keeps `edited`.
- **The start and the tip.** The guard then knows where the branch started (the start) and the tip of the base branch, and judges zones, hooks and the risk policy against both. Here, "the base" is the start: rules L, M and N ask what the pull request adds, drops or archives compared with where it started, as rules A to K do. The protected places of rule M are the zones as that change computes them, start and tip together.
- **`src/hooks/shell.ts`.** That change makes `commandWords` take off more wrapping programs (`timeout`, `nice` and others) and checks the text of `script`, `env -S` and `eval`. The reading of a runner's command line below is built on its `cliCall` and `commandWords`, and adds beside them, never in their place.

## Two build pull requests

Step 1 is built: `nextWorkflowText` in `src/hooks/installed.ts`, with its test in `tests/guard/judge.test.ts`.

The guard that judges a pull request is the base branch's, and it accepts a changed guard workflow only when the text is exactly one it knows. A test also requires this repository's workflow to be what `hooks install` writes. One pull request cannot pass both, as #401 and #410 showed.

1. **The guard learns the new workflow text.** One function in `src/hooks/installed.ts` that gives the new text, accepted by `weakened` beside the present one (the text `untrusted-pull-requests` leaves), with the same command. Nothing writes it yet. Its own test, no more.
2. **The rest.** First the workflow: the template, `hooks install` in this repository, `ci.yml`; the function of step 1 goes. Then the six gaps, each in commits of its own. Then the archive.

Another project meets the same order: update the tool and merge, then run `ivk hooks install` and merge. The other way round its guard refuses the new workflow. `docs/hooks.md` says so.

Each pull request touches this change's folder, which covers the zones it edits once the intent is approved.

## The workflow

| What | Now | New |
|---|---|---|
| The trigger | `pull_request_target`, `types` with `edited` (from `untrusted-pull-requests`) | unchanged |
| `actions/checkout`, `actions/setup-node` | `v4`, on a Node version GitHub is retiring | `v7` of both. A project with its own runners needs runner 2.327.1 or later; `docs/hooks.md` says so |
| The checkout of the pull request | refused for a fork | `allow-unsafe-pr-checkout: true`, on this step only, with a comment that says why |
| When it happens | before `npm ci` | after `npm ci`, so that no file of a stranger is there while packages are installed |
| Where the guard reads it | `.ivk-pr`, inside the judge's folder | moved to `$RUNNER_TEMP/ivk-pr` before the guard runs, outside the judge's folder, and given to `--head` there. `actions/checkout` writes only under the workspace, so the step after it moves the folder. Belt and braces beside `untrusted-pull-requests`, which already judges a link by its text |

Why a stranger's files are safe to fetch here:

- The guard's program, its packages and its build come from the base branch's checkout.
- `permissions` is `contents: read`, both checkouts have `persist-credentials: false`, and the workflow names no secret.
- The guard starts one program in the fork's folder: `git`, to find the merge base and check it out. A repository brings no hooks and no commands for git to run; those come from git's own settings on the machine, which the pull request does not write.

What stays a risk: hostile files can look for a mistake in the guard's own parsers. They are the parsers it already runs on every other pull request.

## The guard

| Rule | Finding | The label covers it |
|---|---|---|
| D, extended | An event in the base's `loop.yaml` of a change is gone or altered in the archive | No |
| L | An open change that holds an approval or an acceptance on the base is neither open nor archived on the head | **Yes** |
| M | A path added by the pull request is a double of a protected one | No |
| N | A fact in a new archive line differs from the archive | No |

**L** asks whether the base's `change.yaml` holds a recorded approval or acceptance, current or not. The finding names the change and says that the owner drops a change with the label.

**M** compares folded names: Unicode form NFC, then upper and lower case made one. A path the pull request adds is a double when a part of it, a folder or the file, is new as well and

- folds to the same as a different existing path, and either of the two is protected; or
- makes the path, once folded, lie in a protected place where the path as written does not. This finds `src/Guard/a.ts` when the zone is `src/guard/**` and holds no file yet.

New means that no folder or file of exactly that name is on the base. So a project that already has `src/guard/` and `src/Guard/` is not stuck: `src/guard/new.ts` is no double, because the folder is not new and nothing folds to the same as the file. The rule is a function of lists of paths, so its tests run on a disk that cannot hold two such names.

**N** works the line out again where rule K already judges the archive: in the temporary project, before the change is published there. `archive` and the guard use one function for the facts, taken out of `src/archive/verified.ts`. Left alone are:

- `changed_after` and `changed_files`: they compare the accepted files with the working copy on the agent's machine;
- `prev`: `ledger --check` follows the chain;
- a key this guard does not know: a pull request that adds a ledger field is judged by the guard from before it.

A change to how a known fact is counted has to be on `main` before the first archive that uses it. That holds for canonical files today.

## The hook

`cliCall` in `src/hooks/shell.ts` reads a package runner's command line in order: its options, its own word (`exec`, `dlx`, `x`), more options, the program. Options with a separate value are known by name (`-p`, `--package`, `-c`, `--call`, `--filter`, `-C`, `--dir`, `--prefix`, `-w`, `--workspace`).

- **A name** is found as now, with or without a version, also after options this list does not know: a later word that names the CLI, followed by one of its commands, counts.
- **An address** counts only where the runner takes a package: after `npx`, `bunx`, `npm exec`, `npm x`, `pnpm dlx`, `yarn dlx` and `bun x`, and as the value of `--package`. Elsewhere, `pnpm exec` and `yarn exec` included, `yarn`, `pnpm` and `bun` run the project's own scripts and files, so `yarn test:unit review` holds no address. The tool's own name is still found there, as today. It is an address when it holds `:`, when it is `<name>@<address>`, a path, or `<owner>/<repository>` without a leading `@`. Then only the first word after it is read as the command, skipping a program name. So another tool's argument that happens to be called `approve` is not enough.
- **Text** given to `-c` or `--call` before the program is checked like the text of `bash -c`.

Nothing that is refused today passes: the present recognition stays, and these come beside it.

## Files

- `src/hooks/installed.ts`, `.github/workflows/ivk-guard.yml` (by `ivk hooks install`), `.github/workflows/ci.yml`
- `src/hooks/shell.ts`, `src/hooks/rules.ts`
- `src/guard/guard.ts`, `src/guard/approved.ts`, a new `src/guard/doubles.ts`
- `src/archive/verified.ts`: the facts of a line, for both
- `docs/commands/guard.md`, `docs/commands/hook.md`, `docs/hooks.md`, `docs/ci.md`
- Tests: `tests/guard/fork.test.ts`, `dropped-change.test.ts`, `doubles.test.ts`, `archive-line.test.ts`, `archived-loop.test.ts`, and `tests/hooks/runners.test.ts`

## Limits

- No pull request from a fork has been seen. The first real one, once the repository is public, is the proof. The tests show what can be shown before: the text of the workflow, and the guard on a commit that is on no branch of the project.
- What GitHub's machines themselves set up for git, such as support for large files, was not checked. It applies to every checkout of a fork, also in a job without rights.
- Runners other than `npx`, `npm`, `pnpm`, `yarn`, `bun` and `bunx`, such as `deno` or `corepack`, are not read. The commands themselves still refuse to run without a terminal.
- A file added to a double that was there before is not reported, unless it folds to the same as another file.
- A pull request that changes the risk policy and archives in one go can get finding N without being wrong: the guard works out the risk and the acceptance with the base's policy, as rule K does, and `archive` uses the branch's. The way through is two pull requests, the policy first.
- Windows also takes a name with a trailing dot or space for the same file. Rule M does not.

## Alternatives

- **Judge a fork without fetching it**, through GitHub's API. It avoids the warning, but the guard compares whole folders, and it would work on GitHub only.
- **Pin the actions to a commit.** A moving tag caused this fault. But a pinned action gets no security fixes unless somebody updates every project's workflow, and that takes the two steps above each time.
- **Refuse every deletion of an approved change.** The owner could then not drop one without merging past the guard.
- **Report doubles in the whole project.** It would stop pull requests over files the guard has no business with.
