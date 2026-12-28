# Delta: ci

## MODIFIED Outcomes

### Outcome: Doubt runs everything
The class is decided by plain git and code from the base branch, which reads each gate as the guard does, never by code of the pull request. A push to `main` is always code and runs every step, whatever it changes, so every commit on `main` is covered by a full run of its own or of a later push, also when a waiting run is replaced. When the paths or a gate cannot be read, or that code fails, everything runs.

### Outcome: The tests that read ivk/ are chosen by a rule
An owner record or a draft runs only the tests that can read a file under this repository's `ivk/`, not every test that reaches its root. They are chosen by a rule, not a list. A test is left out only when the rule shows that it reads nothing under `ivk/`; a test whose reach the rule cannot bound runs. A test fails when a test file can read `ivk/` and the rule does not select it. The closing pull request states, from real runs, the number of test files and the duration of `verify` for an owner record and for a draft, before and after.

## MODIFIED Constraints

### Constraint: The archive job is unchanged
The archive job (`.github/workflows/archive.yml`, `scripts/archive-job.mjs`) is not changed by this capability; a merge that queues a change is code.

## REPLACED Out of Scope

Making the suite itself faster. Checks of one spec that overlap each other when `ivk verify` runs them locally; they are written in canonical specs and are a choice made there. The run `archive` makes of a change's checks. Pipelines of projects that adopt Intent Verification Kit: this is about this repository's own CI, though a small addition to the CLI that other projects could use the same way is welcome. A narrower test selection for a run of code, and `ivk verify --affected` in CI: the open change `verify-affected` keeps CI the full run. Which pull requests count as an owner record or a draft. The `replay`, `guard` and `review` jobs, the archive job, and path filters or job conditions on any workflow. Re-running a run on `main` that was replaced.
