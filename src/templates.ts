import type { Risk } from './intent/types.js';

/*
 * The files `openintend new` writes. Guidance sits in HTML comments, which `validate`
 * treats as empty, so an unfilled template fails until someone writes the content.
 * Example headings inside a comment are fenced: the parsers skip fenced lines but not
 * comments, and an unfenced example would count as a real heading.
 */

export function changeYaml(o: { id: string; risk: Risk; implementer: string; created: string }): string {
  return [
    `id: ${o.id}`,
    `risk: ${o.risk}`,
    `implementer: ${o.implementer}`,
    `created: ${o.created}`,
    'approvals: []',
    '',
  ].join('\n');
}

export function intentTemplate(capability: string): string {
  return `# ${capability}

## Intent

<!--
Why this capability exists: the problem it solves, for whom, and what success looks
like. A few sentences; no implementation detail.
-->

## Domain Context

<!--
The terms a reader needs, one per line, for example:
- **Term:** what it means here.
-->

## Success Criteria

<!--
One criterion per observable outcome, each with at least one testable scenario
(GIVEN, WHEN, THEN). A criterion says SHALL or MUST. Shape:

\`\`\`markdown
### Criterion: <name>
The system SHALL ...

#### Scenario: <name>
- GIVEN ...
- WHEN ...
- THEN ...
\`\`\`
-->

## Validation

<!--
How the criteria will be checked: the tests, reviews or measurements, and the edge
cases that matter.
-->

## Constraints

<!--
Limits the solution must respect: dependencies, platforms, data, performance. Shape:

\`\`\`markdown
### Constraint: <name>
<what must hold>
\`\`\`
-->

## Ethical Considerations

<!--
Who could be harmed or misled, and how the capability avoids it. Required at risk
high.
-->
`;
}

export function deltaTemplate(capability: string): string {
  return `# Delta: ${capability}

<!--
A delta names only what changes in the canonical intent of "${capability}". Keep the
operations you need, uncommented, and delete the rest. Each operation heading may
appear once and must not be empty. Names match the canonical items case-insensitively.

\`\`\`markdown
## ADDED Criteria

### Criterion: <a name the capability does not have yet>
The system SHALL ...

#### Scenario: <name>
- GIVEN ...
- WHEN ...
- THEN ...

## MODIFIED Criteria

### Criterion: <an existing name>
<the whole criterion as it should now read, with all its scenarios>

## REMOVED Criteria

### Criterion: <an existing name>
<why it is removed>

## ADDED Constraints

### Constraint: <a new name>
<what must hold>

## MODIFIED Constraints

### Constraint: <an existing name>
<the whole constraint as it should now read>

## REMOVED Constraints

### Constraint: <an existing name>
<why it is removed>

## REPLACED Validation

<the whole element as it should now read; REPLACED also works for Intent,
Domain Context and Ethical Considerations>
\`\`\`
-->
`;
}

export function designTemplate(id: string): string {
  return `# Design: ${id}

<!--
How the change will meet its intents: the approach, the modules and files it
touches, the interfaces between them, and what is out of scope. Approved by hash
together with the intents and tasks, so settle it before asking for approval.
-->
`;
}

export function tasksTemplate(id: string): string {
  return `# Tasks: ${id}

<!--
Numbered tasks, each small enough for one pull request, saying which files it owns
and which tests prove it. Progress goes in progress.md, not here, so that approved
tasks stay approved. Shape:

\`\`\`markdown
## 1. <task title>

- <files>
- Tests: <what is tested>
\`\`\`
-->
`;
}

export function progressTemplate(id: string): string {
  return `# Progress: ${id}\n\nTasks done (see tasks.md):\n\n`;
}
