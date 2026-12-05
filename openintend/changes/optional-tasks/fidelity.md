# Fidelity: optional-tasks

Verified: run 1 at 2026-12-05T13:36:27.780Z, 16 of 17 checks passed

| Capability | Kind | Item | Served by | Status | Changed |
|---|---|---|---|---|---|
| task-planning | outcome | A change needs no task list | Every step works without a task list | passed | yes |
| task-planning | outcome | A new change starts without one | New writes no task list | passed | yes |
| task-planning | outcome | Status reports tasks only where there are tasks | Status counts tasks only when there is a progress file | passed | yes |
| task-planning | outcome | Splitting the work still works | A task list still gives task issues, and its absence is named | failed | yes |
| task-planning | outcome | The documentation presents tasks as a choice | The documentation says a task list is optional | passed | yes |
| task-planning | criterion | Every step works without a task list | From new to archive at standard risk, Reviewed at high risk | passed | yes |
| task-planning | scenario | From new to archive at standard risk | `npx vitest run tests/task-planning.test.ts -t "goes from new to archive with nothing reported as missing"` | passed | yes |
| task-planning | scenario | Reviewed at high risk | `npx vitest run tests/task-planning.test.ts -t "at high risk it is reviewed and archived the same way"` | passed | yes |
| task-planning | criterion | New writes no task list | The files of a new change, The template on request | passed | yes |
| task-planning | scenario | The files of a new change | `npx vitest run tests/commands/new.test.ts -t "six element headings\|stdout lists the created paths"` | passed | yes |
| task-planning | scenario | The template on request | `npx vitest run tests/commands/instructions.test.ts -t "tasks prints its template\|tasks says a task list is optional"` | passed | yes |
| task-planning | criterion | Status counts tasks only when there is a progress file | No progress file, A progress file with two tasks done, A progress file with no task done yet | passed | yes |
| task-planning | scenario | No progress file | `npx vitest run tests/commands/status.test.ts -t "a change without progress.md says nothing about tasks done"` | passed | yes |
| task-planning | scenario | A progress file with two tasks done | `npx vitest run tests/commands/status.test.ts -t "flow 2: human output shows the three gates\|flow 2: --json has change, risk, flow"` | passed | yes |
| task-planning | scenario | A progress file with no task done yet | `npx vitest run tests/commands/status.test.ts -t "a progress.md without a task line shows none done"` | passed | yes |
| task-planning | criterion | A task list still gives task issues, and its absence is named | A change with a task list, A change without a task list, A change with a task list is verified and archived | failed | yes |
| task-planning | scenario | A change with a task list | `npx vitest run tests/task-issues.test.ts` | failed | yes |
| task-planning | scenario | A change without a task list | `npx vitest run tests/task-issues.test.ts -t "refused as having no task list\|an unknown change exits 2"` | passed | yes |
| task-planning | scenario | A change with a task list is verified and archived | `npx vitest run tests/task-planning.test.ts -t "is verified and archived with its task list and progress file moved along"` | passed | yes |
| task-planning | criterion | A governed change reads as before | Status of a governed change without a progress file, Digests and the tasks gate | passed | yes |
| task-planning | scenario | Status of a governed change without a progress file | `npx vitest run tests/commands/status.test.ts -t "without flow 2, a change with no progress.md still shows tasks done"` | passed | yes |
| task-planning | scenario | Digests and the tasks gate | `npx vitest run tests/change/load.test.ts tests/change/approvals.test.ts tests/commands/status.test.ts -t "byte-identical to before\|progress.md does not affect any gate\|human output shows gates, review, scores and tasks done\|--json has gates, review, report, progress and next"` | passed | yes |
| task-planning | criterion | The documentation says a task list is optional | The README and the agent instructions, The tool's own explanation, The walkthrough still replays | passed | yes |
| task-planning | scenario | The README and the agent instructions | `npx vitest run tests/task-planning.test.ts -t "the documentation presents tasks as a choice"` | passed | yes |
| task-planning | scenario | The tool's own explanation | `npx vitest run tests/commands/instructions.test.ts -t "tasks says a task list is optional"` | passed | yes |
| task-planning | scenario | The walkthrough still replays | `npx vitest run tests/walkthrough.test.ts` | passed | yes |
| task-planning | constraint | Governed changes are unaffected | A governed change reads as before | passed | yes |
| task-planning | constraint | Nothing about approval changes | `npx vitest run tests/change/gates.test.ts tests/change/hashes.test.ts tests/change/approvals.test.ts tests/change/load.test.ts` | passed | yes |
| task-planning | constraint | Changes that have a task list keep working | Status counts tasks only when there is a progress file, A task list still gives task issues, and its absence is named | failed | yes |
| task-planning | constraint | No new runtime dependency | `npx vitest run tests/invariants/dependencies.test.ts` | passed | yes |
| task-planning | assumption | The JSON key stays and holds null |  |  | yes |
| task-planning | assumption | An empty progress file still counts |  |  | yes |
| task-planning | assumption | Governed status always shows the count |  |  | yes |
| task-planning | assumption | New has no option for a task list |  |  | yes |
| task-planning | assumption | The progress file has no template |  |  | yes |
| task-planning | assumption | The missing task list is a usage error |  |  | yes |
| task-planning | assumption | Open changes of this repository are left as they are |  |  | yes |

## Failures

### `npx vitest run tests/task-issues.test.ts`: failed (exit 1)

```
⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[15/16]⎯

 FAIL  tests/task-issues.test.ts > issues.yaml is optional
AssertionError: expected 1 to be +0 // Object.is equality

- Expected
+ Received

- 0
+ 1

 ❯ tests/task-issues.test.ts:378:46
    376|   const root = project({ [`${DIR}/tasks.md`]: TASKS });
    377|   const gh = fakeGh();
    378|   expect(run(root, gh.env, 'demo').exitCode).toBe(0);
       |                                              ^
    379|   const issues = gh.state().issues;
    380|   expect(issues).toHaveLength(2);

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[16/16]⎯
```
