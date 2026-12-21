# Tasks: ci-skips-unchanged-code

## 1. The class of a run, its workflow step and its documentation

- `scripts/ci-scope.mjs`, `.github/workflows/ci.yml` (the `verify` job), `ivk/config.yaml`
  (`force_high`), `src/temp.ts` (its prefix), `README.md`, `docs/ci.md`, `docs/temp-folders.md`,
  `CLAUDE.md`, `design.md`
- Tests: `tests/ci-scope.test.ts`, `tests/ci.test.ts`; the durations on `docs/ci.md` are
  required "before" only, and "after" is stated as pending, until task 2 is listed in
  `progress.md`

## 2. The time saved, measured, and the archive

- `docs/ci.md` (the "after" durations for an owner record and a draft, each with the link of a
  real run of `verify` with the script on `main`), `progress.md`
- Tests: `tests/ci.test.ts` "the page states the time an owner record saves", which requires the
  "after" figures once this task is listed; then `ivk verify ci-skips-unchanged-code` and
  `ivk archive ci-skips-unchanged-code --queue`
