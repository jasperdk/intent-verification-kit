# Tasks: ci-main-full-run

The "after" figures the intent asks for come from real runs of the new rule, and CI takes
the rule from the base branch: the build has to be on `main` before an owner record or a
draft can run it. So the change takes two pull requests.

## 1. A push to main is code, and the narrow run selects the tests that can read ivk/

- `scripts/ci-scope.mjs`: a push is always code; `selectedTests` keeps only the test files
  that can read a file under `ivk/`.
- `tests/ci-scope.test.ts`, `tests/ci.test.ts`: the push, the rule and the page.
- `docs/ci.md`, `CLAUDE.md`, `README.md`: what CI runs.
- `.github/workflows/ci.yml` is not changed: the comment of its class step is handed to the
  owner as text in the pull request.
- Tests: `tests/ci-scope.test.ts` (a push to main is always code; the rule's selections),
  `tests/ci.test.ts` (the documents).

## 2. The figures, and the change queued

- After one owner record and one draft have run on `main` with the rule of task 1.
- `docs/ci.md`: the number of test files and the duration of `verify` for an owner record
  and a draft, before (#742's runs) and after, each with the link of its run.
- `ivk verify ci-main-full-run`, then `ivk archive ci-main-full-run --queue`.
- Tests: `tests/ci.test.ts` (the page states the figures of a narrow run).
