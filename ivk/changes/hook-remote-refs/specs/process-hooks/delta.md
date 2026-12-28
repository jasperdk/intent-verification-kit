# Spec delta: process-hooks

## ADDED Criteria

### Criterion: An edit of the default branch's local view is refused
Serves: The hook refuses edits of the default branch's local view
The shared shell rule SHALL refuse an agent's git command, with git's global options in any order, that: sets `origin`'s default-branch pointer to a named branch or deletes it (`git remote set-head origin <branch>`, `-d`, `--delete`); writes or deletes a ref under `refs/remotes/origin/` with `git symbolic-ref` or `git update-ref`; runs `git update-ref --stdin`; deletes a remote-tracking `origin/` branch with `git branch -r`; or creates, force-moves, renames or copies to a local branch or tag whose name begins `origin/` or `remotes/origin/` (`git branch`, `git tag`, `git checkout -b`/`-B`/`--orphan`, `git switch -c`/`-C`/`--orphan`, `git worktree add -b`/`-B`), or writes such a ref with `git update-ref` or `git symbolic-ref`. The refusal SHALL say that the command edits the default branch's local view, that `gate` reads the risk policy from it, and that `git fetch origin` brings the view up to date. The Claude Code, Codex, opencode and Pi tool-call hooks SHALL answer as the shared rule does.

#### Scenario: Ref edits in every harness
- GIVEN a committed project with the hooks of all four harnesses installed
- WHEN an agent's shell command runs each of the refused forms above, also with `-C <dir>`, `-c <key>=<value>` or `--git-dir=<dir>` before the subcommand, after `cd x &&`, inside `sh -c`, with a redirection before `git`, between `git` and the subcommand or at the end, and with combined short options such as `-rd`; a quoted word is never read as a redirection
- THEN each harness refuses it, and the refusal names the local view, `gate` and `git fetch origin`
- CHECK: `npx vitest run tests/hook-remote-refs/rules.test.ts -t "an edit of the default branch's local view is refused in every harness"`

### Criterion: Fetching and reading the view pass
Serves: Fetching from origin and reading the view keep passing
The shared shell rule SHALL let through `git fetch` and `git pull` from `origin` (with a branch, `--prune`, `--all` or `--tags`), `git remote set-head origin --auto` and `-a`, `git remote prune origin`, `git remote update`, and commands that only read the view: `git symbolic-ref` with one name (also `-q`, `--short`), `git rev-parse`, `git show-ref`, `git log origin/main`, `git branch -r`, `git branch -a`, `git branch --list 'origin/*'`, `git tag -l`, a branch or tag whose name only contains `origin` (`feature/origin-x`), a branch started from `origin/main` (`git branch x origin/main`, `git checkout -b x origin/main`, `git switch -c x origin/main`), deleting a local branch or tag named `origin/…` (which ends a shadow), and an edit of another remote's refs. The everyday commands SHALL still pass.

#### Scenario: Fetches and reads in every harness
- GIVEN a committed project with the hooks of all four harnesses installed
- WHEN an agent's shell command runs each of the commands above
- THEN each harness lets it through
- CHECK: `npx vitest run tests/hook-remote-refs/rules.test.ts -t "fetching from origin and reading the view pass in every harness"`
- BASELINE: the default branch lets every one of these through; this scenario keeps the refusal from reaching them

### Criterion: The documentation names the refused ref edits
Serves: The documentation says which ref edits are refused
`docs/hooks.md`, `docs/commands/hook.md`, the README and `CLAUDE.md` SHALL name the refused edits of the default branch's local view (`git remote set-head`, `git update-ref`, `git symbolic-ref`, a branch or tag named `origin/…`) and `git fetch origin` as the way to update it. `docs/hooks.md` and the README SHALL name what the hook does not see: a refspec that writes under `refs/remotes/origin/` from another source, a change of the `origin` remote itself, a write of a file under `.git/`, and a program that edits a ref; and SHALL say that the guard in CI, which reads the base branch, is the check that binds.

#### Scenario: The pages say it
- GIVEN the repository's documentation
- WHEN a reader looks for what the hook refuses about the default branch's local view
- THEN `docs/hooks.md`, `docs/commands/hook.md`, the README and `CLAUDE.md` name the refused forms and `git fetch origin`, and `docs/hooks.md` and the README name what is not seen and that the guard binds
- CHECK: `npx vitest run tests/hook-remote-refs/docs.test.ts -t "the documentation names the refused ref edits and what the hook does not see"`
