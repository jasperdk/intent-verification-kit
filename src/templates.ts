import type { Risk } from './intent/types.js';
import { newReport, renderReport } from './fidelity/report.js';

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

/*
 * What `openintend instructions <artefact>` prints. It sits next to the templates so
 * the guidance and the files `new` writes cannot drift apart.
 */

export const ARTEFACTS = ['intent', 'delta', 'design', 'tasks', 'fidelity'] as const;
export type Artefact = (typeof ARTEFACTS)[number];

export interface Instructions {
  artefact: Artefact;
  purpose: string;
  contains: string[];
  rules: string[];
  template: string;
}

export function isArtefact(value: string): value is Artefact {
  return (ARTEFACTS as readonly string[]).includes(value);
}

const GUIDANCE: Record<Artefact, Omit<Instructions, 'artefact' | 'template'>> = {
  intent: {
    purpose:
      'An intent file says what must be true of a capability, so that a person can approve it ' +
      'and a fidelity report can check the result against it. It lives at ' +
      'openintend/changes/<id>/intents/<capability>/intent.md for a capability that has no ' +
      'canonical intent yet.',
    contains: [
      'Intent: why the capability exists, for whom, and what success looks like.',
      'Domain Context: the terms a reader needs.',
      'Success Criteria: one "### Criterion: <name>" per observable outcome, saying SHALL or MUST, ' +
        'each with at least one "#### Scenario: <name>" (GIVEN, WHEN, THEN).',
      'Validation: how the criteria will be checked.',
      'Constraints: one "### Constraint: <name>" per limit the solution must respect.',
      'Ethical Considerations: who could be harmed or misled, and how that is avoided.',
    ],
    rules: [
      'Required elements depend on the risk class: low needs Intent and Constraints; standard adds ' +
        'Domain Context, Success Criteria and Validation; high adds Ethical Considerations.',
      'An element that holds only an HTML comment counts as empty.',
      'Names of criteria, scenarios and constraints are unique, compared case-insensitively.',
      'A scenario belongs to the criterion it sits under.',
      'Run "openintend validate" until it reports no errors.',
    ],
  },
  delta: {
    purpose:
      'A delta names only what a change alters in a capability that already has a canonical ' +
      'intent. It lives at openintend/changes/<id>/intents/<capability>/delta.md, instead of an ' +
      'intent.md, and is applied to the canonical intent when the change is archived.',
    contains: [
      'A title "# Delta: <capability>".',
      'One section per operation that is needed, holding the items it applies to.',
      'For an added or modified criterion, the whole criterion as it should read, with all its scenarios.',
      'For a removed item, the reason it is removed.',
    ],
    rules: [
      'Operations: ADDED Criteria, MODIFIED Criteria, REMOVED Criteria, ADDED Constraints, ' +
        'MODIFIED Constraints, REMOVED Constraints, and REPLACED <element> for Intent, Domain Context, ' +
        'Validation or Ethical Considerations. Any other operation heading is delta-unknown-operation; ' +
        'REPLACED of another element is delta-replace-not-allowed.',
      'ADDED needs a name the canonical intent does not have (delta-item-exists); MODIFIED and REMOVED ' +
        'need one it has (delta-item-missing). Names match case-insensitively.',
      'A removal must give its reason (delta-removal-without-reason).',
      'Each operation heading appears once (delta-duplicate-operation); an empty operation, or a delta ' +
        'with no operation, is delta-empty.',
      'A capability without a canonical intent takes an intent.md, not a delta ' +
        '(delta-for-new-capability). A capability folder holds intent.md or delta.md, never both ' +
        '(intent-and-delta).',
      'Run "openintend validate": it checks the delta and the merged intent at the higher of the ' +
        "change's risk and the capability's stored risk.",
    ],
  },
  design: {
    purpose:
      'design.md says how the change will meet its intents. It is approved by hash together with ' +
      'the intents and the tasks, and where a task and the design differ, the design wins.',
    contains: [
      'The approach, and what is in and out of scope.',
      'The modules and files it touches, and the interfaces between them.',
      'Decisions a reader would otherwise have to guess, such as error codes, formats and names.',
    ],
    rules: [
      'Settle it before asking for approval: any edit after approval closes the gates.',
      'Keep it to what the change needs; later work goes under "out of scope".',
    ],
  },
  tasks: {
    purpose:
      'tasks.md splits the change into numbered tasks, each small enough for one pull request. ' +
      'It is approved by hash together with the intents and the design.',
    contains: [
      'One "## <n>. <title>" section per task.',
      'The files each task owns.',
      'The tests that prove each task is done.',
    ],
    rules: [
      'Record progress in progress.md ("- <n>. <title>"), never in tasks.md, so approved tasks stay approved.',
      'Tasks that run in parallel should own different files.',
    ],
  },
  fidelity: {
    purpose:
      'fidelity.md reports how far the implementation meets the intents, row by row, for the ' +
      'owner to review. "openintend fidelity <id>" writes it with a row for every changed item.',
    contains: [
      'An "Implementation:" line naming what was reviewed, such as a commit or a pull request.',
      'A row per changed criterion, scenario, constraint and ethical element, with a status and evidence.',
      'Scores for completeness and correctness, computed from the rows.',
    ],
    rules: [
      'Statuses: met, partial, unmet, not addressed.',
      'Evidence names a test, a file or a commit that a reviewer can check.',
      'Removed items have no row.',
      'Address every row first: while any row is "not addressed", neither "accept" nor ' +
        '"accept-deviation" can be recorded.',
      'Once every row is addressed, "accept" needs every row "met"; with rows "partial" or ' +
        '"unmet", the report can be accepted only with "accept-deviation" and a reason.',
      'The owner records the review with "openintend fidelity <id> --review"; an agent never does.',
    ],
  },
};

function templateFor(artefact: Artefact): string {
  switch (artefact) {
    case 'intent':
      return intentTemplate('<capability>');
    case 'delta':
      return deltaTemplate('<capability>');
    case 'design':
      return designTemplate('<id>');
    case 'tasks':
      return tasksTemplate('<id>');
    case 'fidelity':
      return renderReport(newReport('<id>', []));
  }
}

export function instructionsFor(artefact: Artefact): Instructions {
  const { purpose, contains, rules } = GUIDANCE[artefact];
  return { artefact, purpose, contains, rules, template: templateFor(artefact) };
}
