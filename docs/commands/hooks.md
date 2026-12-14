# `ivk hooks`

## `ivk hooks install`

`ivk hooks install [--command <prefix>] [--ci-command <prefix>] [--pre-push] [--base <ref>] [--dry-run]`

Writes the hooks into the project, merged into what is there:

- In `.claude/settings.json`, a `PreToolUse` entry for
  `Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit` (every tool the hook has rules
  for) that runs
  `<prefix> hook claude-code pre-tool-use` (timeout 10 seconds), and a `Stop` entry
  that runs `<prefix> hook claude-code stop`. Every other key and entry is kept, in
  order. An Intent Verification Kit entry that is out of date is replaced where it is. A settings
  file that is not a JSON object is named and left unchanged.
- `.github/workflows/ivk-guard.yml`, which runs on `pull_request_target`: it
  checks out the base branch (the judge) and the pull request's head into
  `.ivk-pr`, both without keeping credentials, runs `npm ci` in the base
  checkout only, and then `<ci-command> guard "origin/$BASE_REF" --head .ivk-pr`
  there, with the label `owner-step` passed to the guard. Nothing from the pull request
  is installed or run. A file at that path that is not Intent Verification Kit's is named and left
  unchanged; an older Intent Verification Kit workflow (on `pull_request`, without `--head`) is
  updated. The workflow under its earlier name in [an old project](../old-project.md) is
  replaced: this one is written, and that one removed when it is Intent Verification Kit's.
  While it is there, `status` lists it as a hook of its own, `ci guard workflow under its
  earlier name`, never current.
- With `--pre-push`, the pre-push hook git names for the clone, which runs
  `<prefix> guard <base>` from the clone's top folder. `<base>` is `--base`, or `origin/` and the remote's default
  branch. A pre-push hook that is not Intent Verification Kit's is named and left unchanged.

`<prefix>` is how the hooks run the CLI: `npx --no-install ivk` by default, or
the prefix already installed, with the command's earlier name made `ivk`; `--ci-command`
defaults to it. An entry is recognised by
the last words of its command (`hook claude-code pre-tool-use`, `hook claude-code
stop`, `guard "origin/$BASE_REF" --head .ivk-pr`), so a project may run the
CLI however it likes.
Each file is written only when its text changes, and every line of output names a
file and what was `added`, `updated` or left `unchanged`; run again, it changes
nothing. `--dry-run` prints the same lines (`would add`, `would update`) and writes
nothing. Exit `0`, or `2` when it left a file untouched (the reason is on stderr).

```text
.claude/settings.json: added claude-code pre-tool-use ({"matcher":"Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit",...})
.claude/settings.json: added claude-code stop ({"hooks":[{"type":"command","command":"npx --no-install ivk hook claude-code stop"}]})
.github/workflows/ivk-guard.yml: added ci guard workflow (runs "npx --no-install ivk guard")
```

## `ivk hooks status [--json]`

One line per hook, as `current`, `out of date` (it differs from what `install` writes
for the same prefix), `missing` or `disabled` (`"disableAllHooks": true` in
`.claude/settings.json` or `.claude/settings.local.json` turns both Claude Code hooks
off). A pre-push hook that is not there is `not installed (optional)`. Exit `1` when
one of the first three is not current, or the pre-push hook is there and not current;
otherwise `0`. `--json` prints `{ "hooks": [{ "id", "file", "state" }] }`.

In a project that has installed at least one hook, `ivk validate` reports the
same as warnings on the file the hook lives in (`hook-missing`, `hook-out-of-date`,
`hooks-disabled`), without changing its exit code. A project with no hook installed
gets no such warning.
