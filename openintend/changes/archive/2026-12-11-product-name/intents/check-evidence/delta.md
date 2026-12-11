# Delta: check-evidence

## REPLACED Domain Context

- **Check:** a command a spec lists on a `CHECK:` line, run by `verify` and `archive`; it passes when it exits `0`.
- **Run:** one recorded execution of a change's checks, an entry under `runs:` in the change's `verify.yaml`.
- **Check result:** what one check did in one run: its command, its status, its exit code, how long it took and, where known, how many tests it ran.
- **Test selection:** a check that Intent Verification Kit can read as a selection of tests from a test runner, the way `verify --results` already reads `npx vitest run …` commands.
- **Item:** a criterion, a scenario, or the checks listed for one constraint, in the merged spec of a capability a change touches.
- **Canonical spec:** the `spec.md` of a capability under `openintend/intents/`, written by an earlier archive.
- **Removed item:** an item the canonical spec holds and the change's merged spec does not.
- **Dropped check:** a command that an earlier run of the same change ran and the latest run did not.

## MODIFIED Constraints

### Constraint: A check that is not a test selection behaves as before
A command Intent Verification Kit cannot read as a test selection is run and judged by its exit code alone, as today. It is never failed for having run no test.

## REPLACED Out of Scope

Requiring that a new check was seen failing before it passes; the changes `scenario-classes` and `atdd-evals` prepare and measure that. Judging whether a removal or a replacement was justified, or whether a check is strong enough: this change shows what happened and leaves the judgment to the reader. Mutation testing or any other measure of how much a test can detect. Refusing a change, or asking for an acceptance, because it removed something. Stopping a loop that makes no progress; a later change can build that on the check results recorded here. A stricter reader for `verify.yaml`, atomic writes, and having the CI guard watch `verify.yaml`. Counting tests for test runners Intent Verification Kit does not already read.
