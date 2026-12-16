# Design: owner-identities

The guard accepts the label `owner-step` only from a named owner, where a project names
its owners. The approved intent and the spec decide; this file says where the code goes and
settles the details they leave open.

## Approach

A setting, `owners` in `ivk/config.yaml`, and two small pieces in the guard, each in a
module of its own:

1. **Changing the names** is a finding only the owner's label turns into a notice, called
   from one line in `guard()`, like the zones and the coverage rule.
2. **Judging the label** happens in the guard command before `guard()` runs: with the label
   on and owners named on the base branch, the command asks GitHub who opened the pull
   request, who added the label and who pushed after it. Only when all are named owners
   does it pass `allowOwnerStep` on. Otherwise the label waives nothing and one finding says
   why: who GitHub named, or what could not be found out, and where the names are set.

Without `owners` on the base branch nothing changes: no question is asked, and the label
counts as today. `guard()` itself stays pure and never asks GitHub.

Three changes touch the guard in a set order (intent-coverage, this one, configurable-gates),
so the edits in `src/guard/guard.ts` and `src/commands/guard.ts` stay a few lines long.

## Modules

| File | What it does |
|---|---|
| `src/owners.ts` (new) | `ownersOf(config)` and `ownersIn(root)`: `{ set, names, issues }`. `set` is whether `owners` is there and names at least one login; `names` are the valid logins in the order listed; `issues` one message per value that is not a list of GitHub logins. A config that does not read gives `set: null` (not known); a project without `config.yaml` names no one. |
| `src/guard/owners.ts` (new) | `ownerNameFindings(base, head)`: the finding when `owners` differs between base and head (compared as a set of logins, without regard to case, or as text when it does not read). `namesInEffect(base, tip)`: the names the guard accepts. `judgeOwnerStep(names, facts)`: accepted, or the finding that says why not. All pure. |
| `src/guard/github.ts` (new) | `askGitHub(env)`: the facts about the pull request, or the reason they cannot be had. Reads the event of the workflow run (`GITHUB_EVENT_PATH`, `GITHUB_REPOSITORY`) and asks the GitHub API with `gh api` for the issue events of the pull request and the pushes to its branch. Never throws. |
| `src/guard/guard.ts` | One line: each finding of `ownerNameFindings` goes through `byOwner`. |
| `src/commands/guard.ts` | With the label on: `namesInEffect`; when there are names, the facts (`opts.github`, else `askGitHub`) and `judgeOwnerStep`; `allowOwnerStep` only when accepted, and the finding first among the errors when not. |
| `src/hooks/installed.ts` | `workflowText(prefix, { owners })`: with owners named, the workflow also grants `pull-requests: read` and hands the job's token to the guard step. `hooks install` writes that text only when the project names owners; the guard and `hooks status` read either text as current. |
| `src/project.ts`, `src/commands/validate.ts` | `owners` in `CONFIG_KEYS`; `validate` reports a value that is not a list of logins as the error `owners-invalid` on `ivk/config.yaml`. |
| `README.md`, `docs/file-formats.md`, `docs/commands/guard.md`, `docs/commands/validate.md`, `docs/ci.md`, `docs/hooks.md` | The setting, the finding, the code, the workflow's access and how an owner gets back in. |

## The facts and the judgement

- **The pull request:** number, author, head branch, head repository and the judged head
  commit come from the event of the run (`GITHUB_EVENT_PATH`), which GitHub writes; the
  repository from `GITHUB_REPOSITORY`.
- **The label:** the latest `labeled` event for `owner-step` among the issue events of the
  pull request (`repos/<repo>/issues/<n>/events`, every page): its actor and time.
- **The pushes:** the repository's activity for the head branch
  (`repos/<repo>/activity?ref=refs/heads/<branch>`, every page): each entry's actor, time,
  kind and the commit it left.
- **Accepted** when the author, the actor of the latest label and the actor of every push
  to the head branch at or after the label's time are named owners (logins without regard
  to case), and the judged head commit is a commit one of those entries left.
- **Not known**, which fails: no event file or no pull request in it, `gh` missing or
  failing (its first line of error is quoted), no `labeled` event for the label, a pull
  request from another repository (its pushes are not in this repository's activity), or
  no entry that left the judged head commit.

`gh` runs in the judge's folder with the token the workflow hands the step (`GH_TOKEN`),
never in the pull request's folder. Git, which the guard runs in the pull request's folder,
does not get the token, also where it reads the pull request's objects to copy them for judging (`src/guard/move.ts`).

## Decisions

### Decision: The guard asks GitHub with gh
Applies to: project
Chosen: the guard command asks the GitHub API through the `gh` program, synchronously, and only when the label is on and the base branch names owners; `guard()` stays pure.
Reason: commands return a `CommandResult` synchronously, `gh` is on GitHub's runners and already the program owner steps publish with, and no dependency is added.
Rejected: `fetch` in the command, which would make the guard asynchronous for every caller; a facts file named by an environment variable, which an agent could set.
- CHECK: `npx vitest run tests/owner-identities.test.ts -t "owner-identities: through the built binary"`

## Out of scope

Naming owners in this repository, and updating this repository's guard workflow: both are
the owner's settings. A hook rule for `owners` in `config.yaml` (the guard is the check
that binds, as for the zones). Hosts other than GitHub, and the agents' own identity.
