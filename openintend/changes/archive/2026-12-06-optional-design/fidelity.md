# Fidelity: optional-design

Verified: run 2 at 2026-12-06T16:08:25.349Z, 25 of 25 checks passed

| Capability | Kind | Item | Served by | Status | Changed |
|---|---|---|---|---|---|
| task-planning | outcome | A change needs no task list | Every step works without a task list | passed |  |
| task-planning | outcome | A new change starts without one | New writes no task list | passed |  |
| task-planning | outcome | Status reports tasks only where there are tasks | Status counts tasks only when there is a progress file | passed |  |
| task-planning | outcome | Splitting the work still works | A task list still gives task issues, and its absence is named | passed |  |
| task-planning | outcome | The documentation presents tasks as a choice | The documentation says a task list is optional | passed |  |
| task-planning | outcome | A change needs no design | Every step works without a design | passed | yes |
| task-planning | outcome | A new change starts without a design | New writes no task list, The design template is given on request | passed | yes |
| task-planning | outcome | The guidance says when a design is worth writing | The guidance says when a design is worth writing | passed | yes |
| task-planning | criterion | Every step works without a task list | From new to archive at standard risk, Reviewed at high risk | passed |  |
| task-planning | scenario | From new to archive at standard risk | `npx vitest run tests/task-planning.test.ts -t "goes from new to archive with nothing reported as missing"` | passed |  |
| task-planning | scenario | Reviewed at high risk | `npx vitest run tests/task-planning.test.ts -t "at high risk it is reviewed and archived the same way"` | passed |  |
| task-planning | criterion | New writes no task list | The files of a new change, The template on request | passed | yes |
| task-planning | scenario | The files of a new change | `npx vitest run tests/commands/new.test.ts -t "six element headings\|stdout lists the created paths"` | passed | yes |
| task-planning | scenario | The template on request | `npx vitest run tests/commands/instructions.test.ts -t "tasks prints its template\|tasks says a task list is optional"` | passed |  |
| task-planning | criterion | Status counts tasks only when there is a progress file | No progress file, A progress file with two tasks done, A progress file with no task done yet | passed |  |
| task-planning | scenario | No progress file | `npx vitest run tests/commands/status.test.ts -t "a change without progress.md says nothing about tasks done"` | passed |  |
| task-planning | scenario | A progress file with two tasks done | `npx vitest run tests/commands/status.test.ts -t "flow 2: human output shows the three gates\|flow 2: --json has change, risk, flow"` | passed |  |
| task-planning | scenario | A progress file with no task done yet | `npx vitest run tests/commands/status.test.ts -t "a progress.md without a task line shows none done"` | passed |  |
| task-planning | criterion | A task list still gives task issues, and its absence is named | A change with a task list, A change without a task list, A change with a task list is verified and archived | passed |  |
| task-planning | scenario | A change with a task list | `npx vitest run tests/task-issues.test.ts` | passed |  |
| task-planning | scenario | A change without a task list | `npx vitest run tests/task-issues.test.ts -t "refused as having no task list\|an unknown change exits 2"` | passed |  |
| task-planning | scenario | A change with a task list is verified and archived | `npx vitest run tests/task-planning.test.ts -t "is verified and archived with its task list and progress file moved along"` | passed |  |
| task-planning | criterion | A governed change reads as before | Status of a governed change without a progress file, Digests and the tasks gate, Editing a governed design closes its gate | passed | yes |
| task-planning | scenario | Status of a governed change without a progress file | `npx vitest run tests/commands/status.test.ts -t "without flow 2, a change with no progress.md still shows tasks done"` | passed |  |
| task-planning | scenario | Digests and the tasks gate | `npx vitest run tests/change/load.test.ts tests/change/approvals.test.ts tests/commands/status.test.ts -t "byte-identical to before\|progress.md does not affect any gate\|human output shows gates, review, scores and tasks done\|--json has gates, review, report, progress and next"` | passed |  |
| task-planning | scenario | Editing a governed design closes its gate | `npx vitest run tests/change/approvals.test.ts -t "editing an artefact makes its approval and later ones stale"` | passed | yes |
| task-planning | criterion | The documentation says a task list is optional | The README and the agent instructions, The tool's own explanation, The walkthrough still replays | passed |  |
| task-planning | scenario | The README and the agent instructions | `npx vitest run tests/task-planning.test.ts -t "the documentation presents tasks as a choice"` | passed |  |
| task-planning | scenario | The tool's own explanation | `npx vitest run tests/commands/instructions.test.ts -t "tasks says a task list is optional"` | passed |  |
| task-planning | scenario | The walkthrough still replays | `npx vitest run tests/walkthrough.test.ts` | passed |  |
| task-planning | criterion | Every step works without a design | From new to archive at standard risk, At low and at high risk | passed | yes |
| task-planning | scenario | From new to archive at standard risk | `npx vitest run tests/task-planning.test.ts -t "goes from new to archive with no design and nothing reported as missing"` | passed | yes |
| task-planning | scenario | At low and at high risk | `npx vitest run tests/task-planning.test.ts -t "risk it is approved, verified, reviewed where needed and archived"` | passed | yes |
| task-planning | criterion | The design template is given on request | The template on request | passed | yes |
| task-planning | scenario | The template on request | `npx vitest run tests/commands/instructions.test.ts -t "design prints its template\|design says a design is optional"` | passed | yes |
| task-planning | criterion | The guidance says when a design is worth writing | The tool's own explanation, The README, the agent instructions and the walkthrough, The walkthrough still replays | passed | yes |
| task-planning | scenario | The tool's own explanation | `npx vitest run tests/commands/instructions.test.ts -t "design says a design is optional"` | passed | yes |
| task-planning | scenario | The README, the agent instructions and the walkthrough | `npx vitest run tests/task-planning.test.ts -t "the documentation presents the design as a choice"` | passed | yes |
| task-planning | scenario | The walkthrough still replays | `npx vitest run tests/walkthrough.test.ts` | passed | yes |
| task-planning | criterion | A design, where there is one, keeps working | Edited, verified and archived, The design is not part of the approval | passed | yes |
| task-planning | scenario | Edited, verified and archived | `npx vitest run tests/task-planning.test.ts -t "keeps its gate open when the design is edited"` | passed | yes |
| task-planning | scenario | The design is not part of the approval | `npx vitest run tests/change/hashes.test.ts tests/change/gates.test.ts -t "does not change approval\|stays open after editing a spec, design.md and tasks.md"` | passed | yes |
| task-planning | constraint | Governed changes are unaffected | A governed change reads as before | passed | yes |
| task-planning | constraint | Nothing about approval changes | A design, where there is one, keeps working, `npx vitest run tests/change/gates.test.ts tests/change/hashes.test.ts tests/change/approvals.test.ts tests/change/load.test.ts` | passed | yes |
| task-planning | constraint | Changes that have a task list keep working | Status counts tasks only when there is a progress file, A task list still gives task issues, and its absence is named | passed |  |
| task-planning | constraint | No new runtime dependency | `npx vitest run tests/invariants/dependencies.test.ts` | passed |  |
| task-planning | constraint | Changes that have a design keep working | A design, where there is one, keeps working | passed | yes |
| task-planning | assumption | The JSON key stays and holds null |  |  |  |
| task-planning | assumption | An empty progress file still counts |  |  |  |
| task-planning | assumption | Governed status always shows the count |  |  |  |
| task-planning | assumption | New has no option for a task list |  |  |  |
| task-planning | assumption | The progress file has no template |  |  |  |
| task-planning | assumption | The missing task list is a usage error |  |  |  |
| task-planning | assumption | Open changes of this repository are left as they are |  |  |  |
| task-planning | assumption | The design template stays and says when to write it |  |  | yes |
| task-planning | assumption | Archived and open designs are left alone |  |  | yes |
| task-planning | assumption | Rule 5 of the agent instructions covers flow 2 designs |  |  | yes |

## Failures

None.
