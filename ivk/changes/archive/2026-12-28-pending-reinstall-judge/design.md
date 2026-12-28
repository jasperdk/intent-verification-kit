# Design: pending-reinstall-judge

Follow-up to pending-reinstall-renewal (issue #760): the pending-reinstall rules are
judged by the base branch's code, re-listing is closed, and an `until` that is not a
date counts as later in the spec and the docs.

## Approach

- **The judge.** The class step of `ci.yml` already extracts the base branch into
  `$RUNNER_TEMP/ivk-judge` and builds it there. The pending-reinstall step runs
  `node "$JUDGE/scripts/pending-reinstall.mjs" --base "origin/$BASE_REF"` with the pull
  request's checkout as its working folder. The script already reads the list, the
  settings and `git diff` from its working folder, and imports `../dist/` next to
  itself, so the base's copy runs on the pull request's files without a new option.
  When the judge has no script (the class step could not build it), the step fails with
  an error annotation: it never falls back to the pull request's own copy. On a push
  there is no base, the step only warns, and it runs the checkout's copy as before.
- **The `ci.yml` edit is the owner's** (intent, *My call*). This pull request does not
  change `.github/workflows/ci.yml`: the patch and the commands to apply it go to the
  owner on the issue and in the pull request. The test of the step reads `ci.yml`, so its
  check stays red until the owner's commit is on the branch.
- **Re-listing closed.** `judgePull` gets the tools the pull request's settings name
  (`settings`, read from the tool-call hook entry of `.claude/settings.json`:
  every `PreToolUse` entry whose command ends in ` hook claude-code pre-tool-use`). A
  tool the base's list names that the pull request's list drops while those settings do
  not name it is refused. A tool cannot be dropped from the adapter's checks while it is
  pending: dropping its entry is refused here, keeping it fails the list test.
- **A new entry's 14 days.** A pull-request entry for a tool the base's list gives no
  date is refused when its `until` is not a date or is more than 14 days after the day of
  the run. Before, only the pull request's own test checked that.
- Unreadable or missing settings name no tool (the strict side).

## Files

- `scripts/pending-reinstall.mjs`: `listedRule`, `newRule`, `settingsTools`; `judgePull`
  and `main` call them.
- `tests/hooks/coverage.test.ts`: the new scenarios; the "reinstall" fixtures of the
  overdue and renewal tests now name the tool in the settings, and the renewal test's new
  tool is due within 14 days of the run, as the stricter rules need.
- `docs/ci.md`: the section "A pending hook reinstall".

## Out of scope

- Moving the rules into `ivk guard` (the owner chose the CI-class-step way).
- A pull request that edits the CI step itself can still weaken it; `docs/ci.md` says so.
