# affected-checks

## Intent

A contributor may not say a task is done before the whole test suite and the project-wide `verify` pass locally. On a loaded machine they do not finish. On 21 Dec 2026, four pull requests reported a full local run that stopped at a time limit, while CI's runs took 7 to 12 minutes. Their authors then picked tests by hand, and a hand pick misses tests that read the whole repository: on 21 Dec CI failed one such pull request on a documentation table its pick left out. Success: a local run that runs every check a change can affect, by a rule rather than by hand, and that can never pass for a full run. Whether CI narrows its runs is the change `ci-narrowed-runs`'.

## Domain Context

- **Affected run:** a project-wide `verify` limited to the canonical checks that the changed files can affect. *My call:* `ivk verify --affected [--since <ref>]`.
- **Changed files:** the files that differ between the merge base of `<ref>` and the working tree, uncommitted and untracked files included. *My call:* `<ref>` defaults to the default branch on `origin`.
- **Affected rule:** a project's statement that changes to certain paths can affect only certain checks. *My call:* declared under `verify` in `config.yaml`, not inferred from imports: here 155 of 327 test files run the built CLI, which no import graph links to `src/`.

## Outcomes

### Outcome: Only a rule can leave a check out
A changed file selects the checks of every affected rule that matches it. A changed file that no rule matches selects every check, and so does a change to `config.yaml`, the package manifest or the lockfile. A check that no rule names runs whenever anything changed. A project without rules gets a full run. When nothing changed, nothing runs and the output says so.

### Outcome: Doubt runs more
When the changed files cannot be read (no git, an unknown `<ref>`, no merge base) or a rule cannot be read, the run selects every check and says why. A test-selection check also runs when its own test file changed, whatever the rules say. Every test file under `verify.test_paths` that no canonical check names runs in every affected run, so no test is left to judgment.

### Outcome: A wrong rule is found before CI
In this repository a test fails when a test file a rule names reaches a path outside that rule's paths: by reading, importing or running it (helpers included). Running the built CLI, or a script that loads it, reaches everything the package loads: `src/`, `adapters/`, `bin/` and `package.json`. A test that reaches files any other way, or whose reach cannot be bounded, may not be named by a rule, so it always runs. It extends the mechanism of the rule of `ci-skips-unchanged-code` for the tests that read `ivk/`, and *My call:* this repository's rules reuse that rule. When CI's full run fails a check, its summary also says whether an affected run from the pull request's base would have left that check out.

### Outcome: The output says what did not run
The first line names the run as affected, not full, with the base it compared against. Each check that ran says which changed path selected it. The checks left out are listed by capability and check, with their count. The summary reads `<passed> of <selected> selected checks passed; <n> not run`, never the full run's `<passed> of <checks> checks passed`. `--json` gives `"affected": true`, the base, the changed files, and every check left out.

### Outcome: The local done condition names it
`CLAUDE.md`, `docs/development.md`, the README and `docs/commands/verify.md` say what a contributor runs locally: build, `validate`, the affected run and, on a change being built, `verify <change>`. Nothing in it is chosen by hand. They also say that the full suite and the full `verify` are CI's, and that a pull request lists what its local run left out. *My call:* the done condition changes for this repository's contributors, agents included.

## Constraints

### Constraint: An affected run is never a record
An affected run writes nothing. That covers `verify.yaml`, `fidelity.md`, `loop.yaml`, `change.yaml`, the ledger and any file a later step reads. No `archive` (check reuse included), `loop`, `status`, `gate` or guard decision can see one. `--affected` with a change ID, `--red`, `--replay` or `--list` is exit `2`. With `--results` it answers the selected checks from the test reports, as the full run does, and still writes nothing.

### Constraint: The archive job stays the full run
No step of the archive job runs `--affected`, and its decisions are as before. A workflow of this repository runs `--affected` only as the change `ci-narrowed-runs` says.

### Constraint: A failure is a failure
A selected check that fails exits `1`, as in the full run. The selected checks pass, fail or show `pending <change>` as in the full run.

### Constraint: The saving is measured
The closing pull request states, for at least a documentation-only, a test-only and a `src/` change on this repository, how many checks and test files an affected run selects and leaves out, measured by real selections, beside the wall time of CI's full run, taken from CI's recorded runs. The affected run's local wall time is not measured.

## Out of Scope

- Narrowing `verify <change>`, `--red`, `--replay`, `archive` or the archive job.
- Narrowing CI, which is the change `ci-narrowed-runs`.
- Inferring a test's reach from imports, coverage or earlier runs.
- A new test runner, or selecting tests in a runner's own terms.
- Making the suite faster or raising time limits.

## Ethical Considerations

Owners and reviewers rely on a green local run. The harm to avoid is false confidence: a narrow run read as a full pass, or a rule that silently drops a check. So the run widens on doubt, is never recorded, says what it left out, and its rules are tested. A pull request still has CI as the backstop: a full run, or a narrowed run with a full run after every push to `main` and every day (`ci-narrowed-runs`). A draft that `ci-skips-unchanged-code` skips in CI has no such backstop for the tests it skips; it changes no code.
