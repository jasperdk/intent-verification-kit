# Decision: Coverage candidates are the paths git tracks

Change: intent-coverage
Date: 2026-12-16
Applies to: project

## Chosen
when the guard command passes git's tracked paths, the coverage rule judges only those; a direct call walks the folders.

## Reason
a local run has untracked build output (`dist/`, caches) that is no part of the pull request; reporting it would make the rule unusable outside CI.

## Rejected
walking the working tree always, which reports `dist/` on every local run; reading `.gitignore`, which needs a matcher of its own.

## Checks
- CHECK: `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"`
