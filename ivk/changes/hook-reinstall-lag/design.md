# Design: hook-reinstall-lag

## Shape (My call)

- **The list:** `tests/hooks/pending-reinstall.json`, an array of `{ "tool": "<name>", "until": "YYYY-MM-DD" }`. Empty on `main` except between an adapter change and its reinstall.
- **The rule:** `scripts/pending-reinstall.mjs` exports `checkList(list, { checked, settings, today })` (the soundness rule) and `judgePull({ baseList, headList, changed, today })` (the overdue rule). It imports `hookConfigFiles()` from `dist/hooks/installed.js` for the hook files, so the two never drift.
- **The tests:** `tests/hooks/coverage.test.ts` holds the matcher test, which takes the listed tools out of the settings comparison, and the scenarios. They call the exported functions, and run the script on temporary git repositories for the warning and `--base`.
- **CI:** one step in `.github/workflows/ci.yml` after the build: `node scripts/pending-reinstall.mjs`, with `--base "origin/$BASE_REF"` on pull requests. The warning is a `::warning::` line, so it is an annotation, not a failed check. Changed paths come from `git diff --name-only <base>...HEAD`.
- **What counts as hook work:** a changed path that `hookConfigFiles()` names, `adapters/claude-code/index.mjs` (the whole file, not only the matcher, to keep the rule small), or the list itself.
- **Nothing in `src/`:** the guard and `hooks status` are unchanged, so other projects see no change.

## How the new items are seen red

The spec and tests are committed first with a stub `scripts/pending-reinstall.mjs` whose exports accept everything, print nothing and exit `0`. "A pending entry is sound", "An overdue entry warns" and "An overdue entry stops only hook work" then fail. "A pending reinstall is reported" is a baseline.

## Trade-off

An overdue entry no longer stops work on `main`: it relies on the CI warning and `hooks status` being seen. The step runs the pull request's own copy of the script and `ci.yml`, so a pull request could weaken it; that shows in its diff, and the guard, which runs from the base branch, is unchanged.

## Documentation

`docs/ci.md` gets a short section on the list, the warning and the overdue rule.
