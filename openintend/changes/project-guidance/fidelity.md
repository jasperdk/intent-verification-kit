# Fidelity: project-guidance

Verified: run 4 at 2026-12-09T15:14:27.490Z, 20 of 20 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| project-guidance | outcome | A project can replace a template | new writes a project template | passed | yes |  |  |
| project-guidance | outcome | A project can add to the instructions | instructions adds the project instructions after the built-in rules | passed | yes |  |  |
| project-guidance | outcome | The source of every part is shown | instructions names the source of each part | passed | yes |  |  |
| project-guidance | outcome | validate checks the project's files | validate checks the two folders | passed | yes |  |  |
| project-guidance | outcome | The documentation describes the two folders | The documentation describes the two folders | passed | yes |  |  |
| project-guidance | criterion | new writes a project template | An intent template with --no-guide, A delta template for a capability with a canonical intent, The guided dialogue fills the project template, instructions shows the project template, fidelity has no project template | passed | yes |  |  |
| project-guidance | scenario | An intent template with --no-guide | `npx vitest run tests/project-guidance.test.ts -t "new writes the project intent template"` | passed | yes | new | - |
| project-guidance | scenario | A delta template for a capability with a canonical intent | `npx vitest run tests/project-guidance.test.ts -t "new writes the project delta template"` | passed | yes | new | - |
| project-guidance | scenario | The guided dialogue fills the project template | `npx vitest run tests/project-guidance.test.ts -t "the guided dialogue asks only the template's elements"` | passed | yes | new | - |
| project-guidance | scenario | instructions shows the project template | `npx vitest run tests/project-guidance.test.ts -t "instructions shows the project template"` | passed | yes | new | - |
| project-guidance | scenario | fidelity has no project template | `npx vitest run tests/project-guidance.test.ts -t "fidelity cannot be replaced"` | passed | yes | new | - |
| project-guidance | criterion | instructions adds the project instructions after the built-in rules | Project instructions for spec, Project instructions for an artefact without a template | passed | yes |  |  |
| project-guidance | scenario | Project instructions for spec | `npx vitest run tests/project-guidance.test.ts -t "project instructions follow the built-in rules"` | passed | yes | new | - |
| project-guidance | scenario | Project instructions for an artefact without a template | `npx vitest run tests/project-guidance.test.ts -t "project instructions for loop"` | passed | yes | new | - |
| project-guidance | criterion | instructions names the source of each part | JSON without project files, JSON with project files, The template heading names the project file | passed | yes |  |  |
| project-guidance | scenario | JSON without project files | `npx vitest run tests/project-guidance.test.ts -t "json without project files"` | passed | yes | new | - |
| project-guidance | scenario | JSON with project files | `npx vitest run tests/project-guidance.test.ts -t "json with project files"` | passed | yes | new | - |
| project-guidance | scenario | The template heading names the project file | `npx vitest run tests/project-guidance.test.ts -t "instructions shows the project template"` | passed | yes | new | - |
| project-guidance | criterion | validate checks the two folders | The built-in templates are readable, Unknown files, Unreadable templates, validate of a path is unchanged | passed | yes |  |  |
| project-guidance | scenario | The built-in templates are readable | `npx vitest run tests/project-guidance.test.ts -t "the built-in templates as project templates are valid"` | passed | yes | new | - |
| project-guidance | scenario | Unknown files | `npx vitest run tests/project-guidance.test.ts -t "unknown files in the folders are errors"` | passed | yes | new | - |
| project-guidance | scenario | Unreadable templates | `npx vitest run tests/project-guidance.test.ts -t "unreadable templates are errors"` | passed | yes | new | - |
| project-guidance | scenario | validate of a path is unchanged | `npx vitest run tests/project-guidance.test.ts -t "validate of a path does not check the folders"` | passed | yes | new | - |
| project-guidance | criterion | The documentation describes the two folders | The pages name the folders and codes | passed | yes |  |  |
| project-guidance | scenario | The pages name the folders and codes | `npx vitest run tests/project-guidance.test.ts -t "the documentation describes the two folders"` | passed | yes | new | - |
| project-guidance | constraint | Without the folders nothing changes | `npx vitest run tests/project-guidance.test.ts -t "without the folders"`, `npx vitest run tests/commands/instructions.test.ts tests/commands/new.test.ts tests/guide.test.ts` | passed | yes | new | - |
| project-guidance | constraint | The built-in guidance stays in the tool | `npx vitest run tests/project-guidance.test.ts -t "new and init write nothing into the folders"` | passed | yes | new | - |
| project-guidance | constraint | validate still decides | `npx vitest run tests/project-guidance.test.ts -t "a change from a template without a required section is refused"` | passed | yes | new | - |
| project-guidance | constraint | instructions only reads | `npx vitest run tests/project-guidance.test.ts -t "instructions writes nothing"` | passed | yes | new | - |
| project-guidance | constraint | No new runtime dependency | `npx vitest run tests/project-guidance.test.ts -t "no new runtime dependency"` | passed | yes | new | - |
| project-guidance | assumption | Project instructions are printed without trailing blank lines |  |  | yes |  |  |
| project-guidance | assumption | Structural issues of the parsers |  |  | yes |  |  |
| project-guidance | assumption | Anything that is not a regular Markdown file is unknown |  |  | yes |  |  |
| project-guidance | assumption | The guided dialogue matches headings case-insensitively |  |  | yes |  |  |

## Baselines

None.

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/project-guidance.test.ts -t "new writes the project intent template"` | passed | 0 | 7818 ms | 2 |
| `npx vitest run tests/project-guidance.test.ts -t "new writes the project delta template"` | passed | 0 | 5118 ms | 1 |
| `npx vitest run tests/project-guidance.test.ts -t "the guided dialogue asks only the template's elements"` | passed | 0 | 5626 ms | 1 |
| `npx vitest run tests/project-guidance.test.ts -t "instructions shows the project template"` | passed | 0 | 5425 ms | 1 |
| `npx vitest run tests/project-guidance.test.ts -t "fidelity cannot be replaced"` | passed | 0 | 6467 ms | 1 |
| `npx vitest run tests/project-guidance.test.ts -t "project instructions follow the built-in rules"` | passed | 0 | 5790 ms | 1 |
| `npx vitest run tests/project-guidance.test.ts -t "project instructions for loop"` | passed | 0 | 5251 ms | 1 |
| `npx vitest run tests/project-guidance.test.ts -t "json without project files"` | passed | 0 | 5166 ms | 1 |
| `npx vitest run tests/project-guidance.test.ts -t "json with project files"` | passed | 0 | 6436 ms | 1 |
| `npx vitest run tests/project-guidance.test.ts -t "the built-in templates as project templates are valid"` | passed | 0 | 5741 ms | 1 |
| `npx vitest run tests/project-guidance.test.ts -t "unknown files in the folders are errors"` | passed | 0 | 4989 ms | 1 |
| `npx vitest run tests/project-guidance.test.ts -t "unreadable templates are errors"` | passed | 0 | 5095 ms | 1 |
| `npx vitest run tests/project-guidance.test.ts -t "validate of a path does not check the folders"` | passed | 0 | 4517 ms | 1 |
| `npx vitest run tests/project-guidance.test.ts -t "the documentation describes the two folders"` | passed | 0 | 4713 ms | 1 |
| `npx vitest run tests/project-guidance.test.ts -t "without the folders"` | passed | 0 | 5108 ms | 1 |
| `npx vitest run tests/commands/instructions.test.ts tests/commands/new.test.ts tests/guide.test.ts` | passed | 0 | 15793 ms | 108 |
| `npx vitest run tests/project-guidance.test.ts -t "new and init write nothing into the folders"` | passed | 0 | 4486 ms | 1 |
| `npx vitest run tests/project-guidance.test.ts -t "a change from a template without a required section is refused"` | passed | 0 | 5355 ms | 1 |
| `npx vitest run tests/project-guidance.test.ts -t "instructions writes nothing"` | passed | 0 | 5084 ms | 1 |
| `npx vitest run tests/project-guidance.test.ts -t "no new runtime dependency"` | passed | 0 | 5042 ms | 1 |

## Dropped checks

None.

## Failures

None.
