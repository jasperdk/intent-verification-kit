# Delta: process-hooks

## ADDED Outcomes

### Outcome: The hook refuses edits of the default branch's local view
`gate` reads the risk policy from the default branch as the checkout's git names it: `origin/HEAD` and the remote-tracking ref it points to. The shell rule of every harness that shares the rules refuses an agent's git command that edits that view, and the refusal names the rule and says that `git fetch origin` brings the view up to date. Refused, with git's global options in any order: `git remote set-head origin` with a branch name or `-d`/`--delete`; `git symbolic-ref` that writes or deletes a ref under `refs/remotes/origin/`; `git update-ref` that writes or deletes a ref under `refs/remotes/origin/`, and `git update-ref --stdin`; `git branch -d`/`-D` with `-r` on an `origin/` name; and creating, moving or renaming a local branch or tag named `origin/…` or `remotes/origin/…`, which git resolves before the remote-tracking ref of that name. The refusal covers every ref under `refs/remotes/origin/`, not only `origin/HEAD` and the branch it names. *My call:* `update-ref --stdin` is refused whole, because the hook does not read the refs it is given on standard input; and a local branch or tag that shadows an `origin/` name counts as an edit of the view, because `gate` reads the short name.

### Outcome: Fetching from origin and reading the view keep passing
A plain `git fetch` or `git pull` from `origin`, with or without a branch name, and with the options they take today, is not refused. Neither is a command that only reads the view: `git symbolic-ref` that reads a ref, `git rev-parse`, `git branch -r` that lists, `git show-ref`, `git log origin/main`. `git remote set-head origin --auto`, which sets the pointer to what the remote itself reports, is not refused. The everyday commands of "Everyday commands keep passing" still pass. *My call:* `set-head --auto` passes, as it asks the remote like a fetch does.

### Outcome: The documentation says which ref edits are refused
`docs/hooks.md` ("Limits of the hooks"), `docs/commands/hook.md`, the README's Limits and the paragraph of `CLAUDE.md` that lists what the hook refuses say which edits of the default branch's local view the hook refuses, and what it does not see: a fetch or push whose refspec writes under `refs/remotes/origin/` from another source, a change of the `origin` remote itself (its URL, a rename, a removal or a new `origin`), a write of a file under `.git/`, and a program the agent runs that edits a ref. They keep saying that `gate` reads the checkout's view of the default branch and that the guard in CI, which reads the base branch, is the check that binds.

## REPLACED Out of Scope

- Hooks for harnesses other than Claude Code (Codex, Cursor and others). The rule
  logic is ready for them; each is its own later change.
- CI systems other than GitHub Actions for the installed workflow file. The guard
  command itself runs anywhere.
- User-level and managed settings of a harness, outside the project, which can also
  turn hooks off, except for a harness the project takes from the machine, whose
  installed entry there `hooks status` reads and the tool-call hook protects. The
  README names the rest as a limit.
- Writing a machine's settings, and showing the guard which hook a machine ran.
- Making it impossible for an agent with shell access to break a rule. A hook sees an
  agent's tool calls, not every file a program it starts writes; the pre-push hook and
  CI catch those afterwards.
- Branch protection and required checks on the hosting service; the README says to
  require the guard check.
- An `init` command that sets up a whole project.
- Refusing a fetch or push whose refspec writes under `refs/remotes/origin/` from a source other than `origin`.
- Refusing a change of the `origin` remote itself: `git remote set-url`, `rename`, `remove` or `add` for `origin`.
- Refusing a file edit or shell write under `.git/` (`refs/remotes/`, `packed-refs`).
- The refs of remotes other than `origin`, which `gate` does not read.
- Changing how `gate` or the guard finds the default branch.
