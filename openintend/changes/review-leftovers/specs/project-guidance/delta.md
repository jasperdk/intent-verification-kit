# Spec delta: project-guidance

## MODIFIED Criteria

### Criterion: new writes a project template
Serves: A project can replace a template
When `openintend/templates/intent.md` or `openintend/templates/delta.md` exists,
`ivk new` SHALL write it in place of the built-in template for a capability
that gets that file, with every `<capability>` replaced by the capability's name and
nothing else changed, with `--no-guide` and at a terminal.

#### Scenario: An intent template with --no-guide
- GIVEN a project with `openintend/templates/intent.md` that holds `<capability>` twice and a `## Rollout` note inside a comment
- WHEN `ivk new x --capability reports --no-guide` runs
- THEN `intents/reports/intent.md` is that file with both `<capability>` replaced by `reports`
- CHECK: `npx vitest run tests/project-guidance.test.ts -t "new writes the project intent template"`
- BASELINE: templates have worked this way since `project-guidance`; only the words change

#### Scenario: A delta template for a capability with a canonical intent
- GIVEN a project with a canonical intent for `reports` and `openintend/templates/delta.md`
- WHEN `ivk new x --capability reports` runs
- THEN `intents/reports/delta.md` is the project's delta template with the name filled in
- CHECK: `npx vitest run tests/project-guidance.test.ts -t "new writes the project delta template"`
- BASELINE: templates have worked this way since `project-guidance`; only the words change

#### Scenario: The guided dialogue fills the project template
- GIVEN a project intent template with only `## Intent`, `## Domain Context` and `## Outcomes` headings and text of its own between them
- WHEN `new` runs at a terminal and the person answers each question
- THEN only those three elements are asked, numbered `1/3` to `3/3`, and the file is the project template with the answers in place of those sections' bodies, its headings as written and its text before the first section kept
- CHECK: `npx vitest run tests/project-guidance.test.ts -t "the guided dialogue asks only the template's elements"`

#### Scenario: instructions shows the project template
- GIVEN a project with `openintend/templates/spec.md`
- WHEN `ivk instructions spec` runs
- THEN the project file's text is shown under the template heading in place of the built-in template
- CHECK: `npx vitest run tests/project-guidance.test.ts -t "instructions shows the project template"`
- BASELINE: templates have worked this way since `project-guidance`; only the words change

#### Scenario: fidelity has no project template
- GIVEN a project with `openintend/templates/fidelity.md`
- WHEN `ivk instructions fidelity` runs
- THEN the built-in report is shown under `Template:`
- CHECK: `npx vitest run tests/project-guidance.test.ts -t "fidelity cannot be replaced"`
- BASELINE: templates have worked this way since `project-guidance`; only the words change
