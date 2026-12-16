# Decision: The Codex entry finds the project itself and fails closed

Change: codex-adapter-hardening
Date: 2026-12-16
Applies to: project

## Chosen
each Codex entry walks up from the folder Codex runs it in to the nearest folder that
holds `ivk/` and `.codex/hooks.json`, hands it to the hook in `IVK_PROJECT_DIR`, and runs the
launcher (or the `--command` prefix) there; any failure to find or start it, or any exit code
other than `0` or `2`, exits `2` (the stop entry `0`). The hook refuses without the variable or
when the folder is not the project. Install replaces entries of an earlier form, keeping a
`--command` prefix, and Codex asks for trust again once.

## Reason
Codex lets a call run when a hook exits with any code other than `2`, so the entry is the
one place that can make "launcher not found" a refusal. The walk-up does not ask git, so a
repository nested at the session's folder does not move it, and the folder it stops at must hold
a `.codex/hooks.json`, which below the root the hooks of every chosen harness and the guard
refuse to add. It works unchanged in every clone and for a project below the top of its
repository.

## Rejected
an absolute launcher path written at install time (`.codex/hooks.json` is committed, so
every other clone, a moved checkout and CI would run a path that does not exist there; with the
fail-closed exit that refuses every call in each of them until `hooks install`, which then
changes a committed file per machine); `git rev-parse --show-toplevel` (a repository nested at
the session's folder moves it); the nearest folder that holds `ivk/` alone (a subfolder `ivk/`
moves it, which the hooks do not refuse); recording what Codex sends as `cwd` (it would hold for
one Codex version only).

## Checks
- CHECK: `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"`
- CHECK: `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"`
- CHECK: `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"`
