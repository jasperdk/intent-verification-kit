# Fidelity: fix-hints

Verified: run 6 at 2026-12-09T14:50:35.047Z, 18 of 18 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| fix-hints | outcome | Every issue code has a fix hint | Each issue is shown with its hint | passed | yes |  |  |
| fix-hints | outcome | Every refusal and usage error says the next step | Each refusal and usage error ends with the next step | passed | yes |  |  |
| fix-hints | outcome | No message tells the implementer to break a rule | No hint breaks a rule | passed | yes |  |  |
| fix-hints | outcome | Tools can read the hint | JSON carries the hint as a field | passed | yes |  |  |
| fix-hints | outcome | Hook and guard findings carry a hint too | Hook refusals and guard findings carry a hint | passed | yes |  |  |
| fix-hints | outcome | A test keeps it complete | A test fails on a missing hint | passed | yes |  |  |
| fix-hints | criterion | Each issue is shown with its hint | A spec with a scenario that has no check, An approved intent with an issue | passed | yes |  |  |
| fix-hints | scenario | A spec with a scenario that has no check | `npx vitest run tests/hints/output.test.ts -t "validate shows the agent's hint under an issue in a spec"` | passed | yes | new | - |
| fix-hints | scenario | An approved intent with an issue | `npx vitest run tests/hints/output.test.ts -t "an issue in an approved intent is the owner's"` | passed | yes | new | - |
| fix-hints | criterion | Each refusal and usage error ends with the next step | A usage error, A closed intent gate, An owner command without a terminal, A refused archive | passed | yes |  |  |
| fix-hints | scenario | A usage error | `npx vitest run tests/hints/output.test.ts -t "a usage error ends with the next step"` | passed | yes | new | - |
| fix-hints | scenario | A closed intent gate | `npx vitest run tests/hints/output.test.ts -t "a closed intent gate names the owner's command"` | passed | yes | new | - |
| fix-hints | scenario | An owner command without a terminal | `npx vitest run tests/hints/output.test.ts -t "an owner command without a terminal gives the step to the owner"` | passed | yes | new | - |
| fix-hints | scenario | A refused archive | `npx vitest run tests/hints/output.test.ts -t "a refused archive ends with the next step"` | passed | yes | new | - |
| fix-hints | criterion | No hint breaks a rule | The agent's hints in the sources, An unreadable change.yaml | passed | yes |  |  |
| fix-hints | scenario | The agent's hints in the sources | `npx vitest run tests/hints/rules.test.ts -t "no agent hint names an owner command or a protected edit"` | passed | yes | new | - |
| fix-hints | scenario | An unreadable change.yaml | `npx vitest run tests/hints/rules.test.ts -t "an unreadable change.yaml is the owner's to repair"` | passed | yes | new | - |
| fix-hints | criterion | JSON carries the hint as a field | validate, gate and archive as JSON, A usage error as JSON | passed | yes |  |  |
| fix-hints | scenario | validate, gate and archive as JSON | `npx vitest run tests/hints/output.test.ts -t "JSON carries the hint"` | passed | yes | new | - |
| fix-hints | scenario | A usage error as JSON | `npx vitest run tests/hints/output.test.ts -t "a usage error with --json prints the error as JSON"` | passed | yes | new | - |
| fix-hints | criterion | Hook refusals and guard findings carry a hint | The hook refuses, The guard finds a broken rule | passed | yes |  |  |
| fix-hints | scenario | The hook refuses | `npx vitest run tests/hints/output.test.ts -t "each hook refusal carries a hint"` | passed | yes | new | - |
| fix-hints | scenario | The guard finds a broken rule | `npx vitest run tests/hints/output.test.ts -t "each guard finding carries a hint"` | passed | yes | new | - |
| fix-hints | criterion | A test fails on a missing hint | The sources and the README | passed | yes |  |  |
| fix-hints | scenario | The sources and the README | `npx vitest run tests/hints/complete.test.ts` | passed | yes | new | - |
| fix-hints | constraint | Exit codes and decisions are unchanged | `npx vitest run tests/invariants/command-exits.test.ts tests/invariants/gate-sequences.test.ts tests/invariants/archive-sequences.test.ts`, `npx vitest run tests/commands/gate.test.ts tests/commands/publish.test.ts tests/commands/validate.test.ts` | passed | yes | new | - |
| fix-hints | constraint | Hints are fixed text | `npx vitest run tests/hints/rules.test.ts -t "the same state gives the same hint"` | passed | yes | new | - |
| fix-hints | constraint | Existing JSON fields stay | `npx vitest run tests/hints/output.test.ts -t "existing JSON fields stay"` | passed | yes | new | - |
| fix-hints | constraint | No new runtime dependency | `npx vitest run tests/hints/rules.test.ts -t "runtime dependencies stay commander and yaml"` | passed | yes | new | - |

## Baselines

None.

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/hints/output.test.ts -t "validate shows the agent's hint under an issue in a spec"` | passed | 0 | 2898 ms | 1 |
| `npx vitest run tests/hints/output.test.ts -t "an issue in an approved intent is the owner's"` | passed | 0 | 2757 ms | 1 |
| `npx vitest run tests/hints/output.test.ts -t "a usage error ends with the next step"` | passed | 0 | 1970 ms | 1 |
| `npx vitest run tests/hints/output.test.ts -t "a closed intent gate names the owner's command"` | passed | 0 | 2274 ms | 1 |
| `npx vitest run tests/hints/output.test.ts -t "an owner command without a terminal gives the step to the owner"` | passed | 0 | 2226 ms | 1 |
| `npx vitest run tests/hints/output.test.ts -t "a refused archive ends with the next step"` | passed | 0 | 2215 ms | 1 |
| `npx vitest run tests/hints/rules.test.ts -t "no agent hint names an owner command or a protected edit"` | passed | 0 | 1812 ms | 1 |
| `npx vitest run tests/hints/rules.test.ts -t "an unreadable change.yaml is the owner's to repair"` | passed | 0 | 2419 ms | 1 |
| `npx vitest run tests/hints/output.test.ts -t "JSON carries the hint"` | passed | 0 | 2270 ms | 1 |
| `npx vitest run tests/hints/output.test.ts -t "a usage error with --json prints the error as JSON"` | passed | 0 | 2603 ms | 1 |
| `npx vitest run tests/hints/output.test.ts -t "each hook refusal carries a hint"` | passed | 0 | 2118 ms | 1 |
| `npx vitest run tests/hints/output.test.ts -t "each guard finding carries a hint"` | passed | 0 | 2608 ms | 1 |
| `npx vitest run tests/hints/complete.test.ts` | passed | 0 | 2432 ms | 5 |
| `npx vitest run tests/invariants/command-exits.test.ts tests/invariants/gate-sequences.test.ts tests/invariants/archive-sequences.test.ts` | passed | 0 | 14413 ms | 3 |
| `npx vitest run tests/commands/gate.test.ts tests/commands/publish.test.ts tests/commands/validate.test.ts` | passed | 0 | 39808 ms | 143 |
| `npx vitest run tests/hints/rules.test.ts -t "the same state gives the same hint"` | passed | 0 | 2678 ms | 1 |
| `npx vitest run tests/hints/output.test.ts -t "existing JSON fields stay"` | passed | 0 | 2175 ms | 1 |
| `npx vitest run tests/hints/rules.test.ts -t "runtime dependencies stay commander and yaml"` | passed | 0 | 2364 ms | 1 |

## Dropped checks

None.

## Failures

None.
