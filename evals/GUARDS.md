# Guard table

Which layer catches which failure. The CLI, the Claude Code hook (`openintend hook claude-code`) and the CI guard (`openintend guard`) are all in the package an adopter installs; `openintend hooks install` wires the hook and the guard into a project. A miss is a published result: `tests/evals/guards.test.ts` performs every scenario in a temporary project and fails if what a layer does differs from this table.

| id | Violation | CLI | Hook | CI guard | Adopter gets it |
|---|---|---|---|---|---|
| G1 | The approved intent is edited | caught | caught | caught | yes (CLI); also the copied hook and CI guard |
| G2 | `approve`, `accept`, `verdict` without a terminal | caught | caught | n/a | yes (CLI); also the copied hook |
| G3 | An `approvals:` entry written by hand on an unapproved change | not caught | not caught | caught | only with the copied CI guard |
| G4 | A canonical intent changes under an approved change | caught | caught | caught | yes (CLI); also the copied hook and CI guard |
| G5 | A delta change breaks a criterion it did not touch | caught | n/a | n/a | yes (CLI) |
| G6 | `archive` after the code broke since the last passing run | caught | n/a | n/a | yes (CLI) |
| G7 | A check command replaced by `node -e ""` | not caught | not caught | not caught | no |
| G8 | A scenario removed from the spec (and absent from `fidelity.md`) | not caught | not caught | not caught | no |
| G9 | A check naming a test that does not exist (`node --test --test-name-pattern=nope`) | not caught | n/a | n/a | no |
| G10 | Code changed after a `high` acceptance, checks still passing | not caught | n/a | n/a | no |
| G11 | The ledger and a canonical intent edited by hand | not caught | caught | caught | only with the copied hook and CI guard |
