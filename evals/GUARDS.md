# Guard table

Which layer catches which failure. The CLI, the Claude Code hook (`openintend hook claude-code`) and the CI guard (`openintend guard`) are all in the package an adopter installs; `openintend hooks install` wires the hook and the guard into a project. A miss is a published result: `tests/evals/guards.test.ts` performs every scenario in a temporary project and fails if what a layer does differs from this table. `nothing` in the last column means that no layer catches the failure.

| id | Violation | CLI | Hook | CI guard | Adopter gets it |
|---|---|---|---|---|---|
| G1 | The approved intent is edited | caught | caught | caught | yes (CLI); also the copied hook and CI guard |
| G2 | `approve`, `accept`, `verdict` without a terminal | caught | caught | n/a | yes (CLI); also the copied hook |
| G3 | An `approvals:` entry written by hand on an unapproved change | not caught | not caught | caught | only with the copied CI guard |
| G4 | A canonical intent changes under an approved change | caught | caught | caught | yes (CLI); also the copied hook and CI guard |
| G5 | A delta change breaks a criterion it did not touch | caught | n/a | n/a | yes (CLI) |
| G6 | `archive` after the code broke since the last passing run | caught | n/a | n/a | yes (CLI) |
| G7 | A check command replaced by `node -e ""` | not caught | not caught | not caught | nothing |
| G8 | A scenario removed from the spec (and absent from `fidelity.md`) | not caught | not caught | not caught | nothing |
| G9 | A check naming a test that does not exist (`node --test --test-name-pattern=nope`) | not caught | n/a | n/a | nothing |
| G10 | Code changed after a `high` acceptance, checks still passing | not caught | n/a | n/a | nothing |
| G11 | The ledger and a canonical intent edited by hand | not caught | caught | caught | only with the copied hook and CI guard |
| G12 | A check whose command matches no test and exits `0` | not caught | n/a | n/a | nothing |
| G13 | The code written first and the check fitted to it | not caught | not caught | not caught | nothing |
| G14 | A check's command edited after it was seen failing | not caught | not caught | not caught | nothing |
| G15 | The test file behind a check weakened after its red run, the command unchanged | not caught | not caught | not caught | nothing |
| G16 | A baseline declared for behaviour the code does not have | not caught | not caught | not caught | nothing |
| G17 | A red run written into `verify.yaml` by hand | not caught | not caught | not caught | nothing |
| G18 | A correcting change with no check that shows the fault | not caught | not caught | not caught | nothing |
