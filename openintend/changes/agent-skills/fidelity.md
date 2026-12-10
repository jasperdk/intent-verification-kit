# Fidelity: agent-skills

Verified: run 2 at 2026-12-10T07:50:56.686Z, 34 of 34 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| agent-skills | outcome | One command installs the skill | One command writes the skill file | passed | yes |  |  |
| agent-skills | outcome | The skill leads to the tool's own instructions | The skill sends the agent to the tool's own instructions | passed | yes |  |  |
| agent-skills | outcome | The state of the skill is shown | The state of each skill file is listed | passed | yes |  |  |
| agent-skills | outcome | The evals can show whether the skill helps | The evals run the arm with the skill, Whether the skill was taken up is recorded and counted, What counts as the skill helping is written first | passed | yes |  |  |
| agent-skills | outcome | The documentation says what the skill is | The documentation describes the skill and its limits | passed | yes |  |  |
| agent-skills | criterion | One command writes the skill file | A project without the skill, Installed again, A file from another version, Line endings rewritten by a checkout, A dry run, Several harnesses, No harness has a place for skills, Outside a project, init and hooks install leave the skill alone | passed | yes |  |  |
| agent-skills | scenario | A project without the skill | `npx vitest run tests/skills.test.ts -t "install adds the skill file at the project root"` | passed | yes | new | run 1 |
| agent-skills | scenario | Installed again | `npx vitest run tests/skills.test.ts -t "install run again writes nothing"` | passed | yes | new | run 1 |
| agent-skills | scenario | A file from another version | `npx vitest run tests/skills.test.ts -t "install updates a file with the marker"` | passed | yes | new | run 1 |
| agent-skills | scenario | Line endings rewritten by a checkout | `npx vitest run tests/skills.test.ts -t "Windows line endings read as current"` | passed | yes | new | run 1 |
| agent-skills | scenario | A dry run | `npx vitest run tests/skills.test.ts -t "a dry run says what would be written and writes nothing"` | passed | yes | new | run 1 |
| agent-skills | scenario | Several harnesses | `npx vitest run tests/skills.test.ts -t "every harness with a place for skills gets its file"` | passed | yes | new | run 1 |
| agent-skills | scenario | No harness has a place for skills | `npx vitest run tests/skills.test.ts -t "no harness with a place for skills"` | passed | yes | new | run 1 |
| agent-skills | scenario | Outside a project | `npx vitest run tests/skills.test.ts -t "outside a project both commands are wrong usage"` | passed | yes | new | run 1 |
| agent-skills | scenario | init and hooks install leave the skill alone | `npx vitest run tests/skills.test.ts -t "init and hooks install neither write nor mention the skill"` | passed | yes | baseline | baseline |
| agent-skills | criterion | Only OpenIntend's own file is written | Nothing else changes, A file someone else wrote, Something that cannot be read | passed | yes |  |  |
| agent-skills | scenario | Nothing else changes | `npx vitest run tests/skills.test.ts -t "install changes no other file"` | passed | yes | new | run 1 |
| agent-skills | scenario | A file someone else wrote | `npx vitest run tests/skills.test.ts -t "a file without the marker is named and left alone"` | passed | yes | new | run 1 |
| agent-skills | scenario | Something that cannot be read | `npx vitest run tests/skills.test.ts -t "a place that is not a readable file"` | passed | yes | new | run 1 |
| agent-skills | criterion | The skill sends the agent to the tool's own instructions | A harness can offer the skill, The instructions come from the project's tool, No owner's command, One skill | passed | yes |  |  |
| agent-skills | scenario | A harness can offer the skill | `npx vitest run tests/skills.test.ts -t "the skill file is one Claude Code can offer"` | passed | yes | new | run 1 |
| agent-skills | scenario | The instructions come from the project's tool | `npx vitest run tests/skills.test.ts -t "the skill points to the instructions and copies none of them"` | passed | yes | new | run 1 |
| agent-skills | scenario | No owner's command | `npx vitest run tests/skills.test.ts -t "the skill names no command of the owner"` | passed | yes | new | run 1 |
| agent-skills | scenario | One skill | `npx vitest run tests/skills.test.ts -t "the package holds one skill"` | passed | yes | new | run 1 |
| agent-skills | criterion | The state of each skill file is listed | The four states, One harness of two is not current, validate says nothing | passed | yes |  |  |
| agent-skills | scenario | The four states | `npx vitest run tests/skills.test.ts -t "status shows each state and exits 1 unless current"` | passed | yes | new | run 1 |
| agent-skills | scenario | One harness of two is not current | `npx vitest run tests/skills.test.ts -t "status exits 1 when one harness of two is not current"` | passed | yes | new | run 1 |
| agent-skills | scenario | validate says nothing | `npx vitest run tests/skills.test.ts -t "validate says nothing about skills"` | passed | yes | baseline | baseline |
| agent-skills | criterion | The evals run the arm with the skill | The prepared workspace, The skill did not arrive, The harness offers the skill, The setting runs from the command line, The adapter's code is part of what ran | passed | yes |  |  |
| agent-skills | scenario | The prepared workspace | `npx vitest run tests/evals/workspace.test.ts -t "spec-skill setting: the workspace"` | passed | yes | new | run 1 |
| agent-skills | scenario | The skill did not arrive | `npx vitest run tests/evals/workspace.test.ts -t "spec-skill setting: no run without the skill file"` | passed | yes | new | run 1 |
| agent-skills | scenario | The harness offers the skill | `npx vitest run tests/evals/claude-code.test.ts -t "spec-skill setting: the harness offers the skill"` | passed | yes | new | run 1 |
| agent-skills | scenario | The setting runs from the command line | `npx vitest run tests/evals/run.test.ts -t "spec-skill setting: a run is kept under its setting"` | passed | yes | new | run 1 |
| agent-skills | scenario | The adapter's code is part of what ran | `npx vitest run tests/evals/run.test.ts -t "spec-skill setting: the package's adapters are pinned"` | passed | yes | new | run 1 |
| agent-skills | criterion | Whether the skill was taken up is recorded and counted | Uses in a transcript, The run's record, The comparison | passed | yes |  |  |
| agent-skills | scenario | Uses in a transcript | `npx vitest run tests/evals/claude-code.test.ts -t "spec-skill setting: the uses of the skill are counted"` | passed | yes | new | run 1 |
| agent-skills | scenario | The run's record | `npx vitest run tests/evals/run.test.ts -t "spec-skill setting: the record says whether the skill was taken up"` | passed | yes | new | run 1 |
| agent-skills | scenario | The comparison | `npx vitest run tests/evals/report.test.ts -t "spec-skill setting"` | passed | yes | new | run 1 |
| agent-skills | criterion | What counts as the skill helping is written first | Helping, not helping and costing more, Written down | passed | yes |  |  |
| agent-skills | scenario | Helping, not helping and costing more | `npx vitest run tests/evals/stats.test.ts -t "spec-skill setting"` | passed | yes | new | run 1 |
| agent-skills | scenario | Written down | `npx vitest run tests/evals/docs.test.ts -t "spec-skill setting"` | passed | yes | new | run 1 |
| agent-skills | criterion | The documentation describes the skill and its limits | The page and the list | passed | yes |  |  |
| agent-skills | scenario | The page and the list | `npx vitest run tests/skills.test.ts -t "the documentation says what the skill is and what it is not"` | passed | yes | new | run 1 |
| agent-skills | constraint | One skill until it is measured | The skill sends the agent to the tool's own instructions | passed | yes |  |  |
| agent-skills | constraint | Never an owner's command | The skill sends the agent to the tool's own instructions | passed | yes |  |  |
| agent-skills | constraint | Only its own file | Only OpenIntend's own file is written | passed | yes |  |  |
| agent-skills | constraint | A project without the skill loses nothing | `npx vitest run tests/skills.test.ts -t "no other command reads a skill file"` | passed | yes | baseline | baseline |
| agent-skills | constraint | Harness parts stay in the adapter | `npx vitest run tests/loop/no-harness.test.ts -t "names a harness"` | passed | yes | baseline | baseline |
| agent-skills | constraint | The arm without the skill is unchanged | `npx vitest run tests/evals/workspace.test.ts tests/evals/claude-code.test.ts -t "the arm without the skill is unchanged"` | passed | yes | baseline | baseline |
| agent-skills | constraint | No new runtime dependency | `npx vitest run tests/skills.test.ts -t "the runtime dependencies are commander and yaml"` | passed | yes | baseline | baseline |
| agent-skills | assumption | A dry run says "would add" |  |  | yes |  |  |
| agent-skills | assumption | Nothing to install is not a failure |  |  | yes |  |  |
| agent-skills | assumption | A file without the marker also fails the status |  |  | yes |  |  |
| agent-skills | assumption | The marker decides whose file it is |  |  | yes |  |  |
| agent-skills | assumption | The skill's use is the main agent's |  |  | yes |  |  |
| agent-skills | assumption | Costing more than it gives is 1.2 times the tokens |  |  | yes |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing.

## Baselines

- agent-skills / scenario / init and hooks install leave the skill alone: neither command knows of skills before this change; the check keeps it so
- agent-skills / scenario / validate says nothing: validate knows nothing of skills before this change; the check keeps it so
- agent-skills / constraint / A project without the skill loses nothing: no command reads a skill file and the instructions block does not mention one before this change; the check keeps it so
- agent-skills / constraint / Harness parts stay in the adapter: no file under `src/` names a harness before this change, and this test already holds it to that; an adapter without a place for skills is covered by the scenario "No harness has a place for skills"
- agent-skills / constraint / The arm without the skill is unchanged: the arm's files, prompt, harness options and environment are written out as they were before this change, and must stay so
- agent-skills / constraint / No new runtime dependency: the runtime dependencies are `commander` and `yaml` before this change

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/skills.test.ts -t "install adds the skill file at the project root"` | passed | 0 | 930 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "install run again writes nothing"` | passed | 0 | 1093 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "install updates a file with the marker"` | passed | 0 | 1167 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "Windows line endings read as current"` | passed | 0 | 1232 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "a dry run says what would be written and writes nothing"` | passed | 0 | 1393 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "every harness with a place for skills gets its file"` | passed | 0 | 1215 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "no harness with a place for skills"` | passed | 0 | 1113 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "outside a project both commands are wrong usage"` | passed | 0 | 1199 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "init and hooks install neither write nor mention the skill"` | passed | 0 | 1070 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "install changes no other file"` | passed | 0 | 978 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "a file without the marker is named and left alone"` | passed | 0 | 1095 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "a place that is not a readable file"` | passed | 0 | 1652 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "the skill file is one Claude Code can offer"` | passed | 0 | 937 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "the skill points to the instructions and copies none of them"` | passed | 0 | 1070 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "the skill names no command of the owner"` | passed | 0 | 957 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "the package holds one skill"` | passed | 0 | 954 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "status shows each state and exits 1 unless current"` | passed | 0 | 1636 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "status exits 1 when one harness of two is not current"` | passed | 0 | 1311 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "validate says nothing about skills"` | passed | 0 | 1341 ms | 1 |
| `npx vitest run tests/evals/workspace.test.ts -t "spec-skill setting: the workspace"` | passed | 0 | 2524 ms | 1 |
| `npx vitest run tests/evals/workspace.test.ts -t "spec-skill setting: no run without the skill file"` | passed | 0 | 1826 ms | 1 |
| `npx vitest run tests/evals/claude-code.test.ts -t "spec-skill setting: the harness offers the skill"` | passed | 0 | 1237 ms | 1 |
| `npx vitest run tests/evals/run.test.ts -t "spec-skill setting: a run is kept under its setting"` | passed | 0 | 3341 ms | 1 |
| `npx vitest run tests/evals/run.test.ts -t "spec-skill setting: the package's adapters are pinned"` | passed | 0 | 1683 ms | 1 |
| `npx vitest run tests/evals/claude-code.test.ts -t "spec-skill setting: the uses of the skill are counted"` | passed | 0 | 2498 ms | 1 |
| `npx vitest run tests/evals/run.test.ts -t "spec-skill setting: the record says whether the skill was taken up"` | passed | 0 | 5529 ms | 1 |
| `npx vitest run tests/evals/report.test.ts -t "spec-skill setting"` | passed | 0 | 1487 ms | 1 |
| `npx vitest run tests/evals/stats.test.ts -t "spec-skill setting"` | passed | 0 | 1307 ms | 1 |
| `npx vitest run tests/evals/docs.test.ts -t "spec-skill setting"` | passed | 0 | 4646 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "the documentation says what the skill is and what it is not"` | passed | 0 | 2008 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "no other command reads a skill file"` | passed | 0 | 14551 ms | 1 |
| `npx vitest run tests/loop/no-harness.test.ts -t "names a harness"` | passed | 0 | 1307 ms | 1 |
| `npx vitest run tests/evals/workspace.test.ts tests/evals/claude-code.test.ts -t "the arm without the skill is unchanged"` | passed | 0 | 2670 ms | 2 |
| `npx vitest run tests/skills.test.ts -t "the runtime dependencies are commander and yaml"` | passed | 0 | 972 ms | 1 |

## Dropped checks

None.

## Failures

None.
