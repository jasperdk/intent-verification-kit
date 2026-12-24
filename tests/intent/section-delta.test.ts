import { describe, expect, test } from 'vitest';
import {
  applySectionDelta,
  checkSectionDelta,
  parseSectionDelta,
  type SectionOperation,
} from '../../src/intent/section-delta.js';
import { INTENT_SCHEMA } from '../../src/intent/intent-file.js';
import { SPEC_SCHEMA } from '../../src/intent/spec-file.js';
import { parseSections, type Schema } from '../../src/intent/sections.js';
import { runValidate } from '../../src/commands/validate.js';
import { deltaTemplate } from '../../src/templates.js';
import { INTENT_OK, project, SPEC_OK } from '../helpers/project.js';

const INTENT = `# Handover

## Intent
Why.

## Domain Context
Where.

## Outcomes

### Outcome: First
One.

### Outcome: Second
Two.

## Constraints

### Constraint: Old rule
Keep it.

## Out of Scope
Not this.

## Ethical Considerations
Be fair.
`;

const SPEC = `# Spec: Handover

## Criteria

### Criterion: First
Serves: First

#### Scenario: One
- GIVEN a WHEN b THEN c
- CHECK: \`npm test\`

### Criterion: Second
Serves: Second

#### Scenario: Two
- GIVEN a WHEN b THEN c
- CHECK: \`npm test\`

## Constraint Checks

### Constraint: Old rule
- CHECK: \`npm run lint\`

## Assumptions

### Assumption: Old guess
It holds.
`;

const codes = (markdown: string, canonical: string | null, schema: Schema) =>
  checkSectionDelta(parseSectionDelta(markdown, schema), canonical, schema).map((i) => i.code);

const issues = (markdown: string, canonical: string | null, schema: Schema) =>
  checkSectionDelta(parseSectionDelta(markdown, schema), canonical, schema);

const apply = (canonical: string, markdown: string, schema: Schema) =>
  applySectionDelta(canonical, parseSectionDelta(markdown, schema), schema);

const items = (op: SectionOperation | undefined) => (op && op.kind === 'items' ? op.items : []);

/** Names of the items of one section of a parsed file, in order. */
const names = (text: string, schema: Schema, name: string) =>
  parseSections(text, schema)
    .sections.find((s) => s.name === name)
    ?.items.map((i) => i.name);

// --- Parsing -----------------------------------------------------------------

describe('parsing', () => {
  test('an intent delta: items of outcomes and constraints, and a replaced prose section', () => {
    const delta = parseSectionDelta(
      `# Delta: Handover

## ADDED Outcomes

### Outcome: Third
Three.

## REMOVED Constraints

### Constraint: Old rule
No longer needed.

## REPLACED Domain Context
Somewhere else.

### A sub-heading
Kept in the body.
`,
      INTENT_SCHEMA,
    );
    expect(delta.title).toBe('Delta: Handover');
    expect(delta.capability).toBe('Handover');
    expect(delta.operations.map((o) => [o.kind, o.action, o.section])).toEqual([
      ['items', 'ADDED', 'Outcomes'],
      ['items', 'REMOVED', 'Constraints'],
      ['replace', 'REPLACED', 'Domain Context'],
    ]);
    expect(items(delta.operations[0])).toEqual([
      { name: 'Third', body: 'Three.', scenarios: [], line: 5, endLine: 6, text: '### Outcome: Third\nThree.' },
    ]);
    expect(items(delta.operations[1])[0]).toMatchObject({ name: 'Old rule', body: 'No longer needed.' });
    const replaced = delta.operations[2];
    expect(replaced.kind === 'replace' && replaced.body).toBe(
      'Somewhere else.\n\n### A sub-heading\nKept in the body.',
    );
    expect(replaced).toMatchObject({ line: 13, endLine: 17 });
    expect(delta.otherHeadings).toEqual([]);
    expect(delta.unplacedText).toEqual([]);
  });

  test('a spec delta: a criterion with its scenarios, a constraint check and an assumption', () => {
    const delta = parseSectionDelta(
      `# Spec delta: Handover

## MODIFIED Criteria

### Criterion: Second
Serves: Second

#### Scenario: Two again
- GIVEN a WHEN b THEN d
- CHECK: \`npm test\`

## ADDED Constraint Checks

### Constraint: New rule
- CHECK: none (reviewed by hand)

## ADDED Assumptions

### Assumption: New guess
It may hold.
`,
      SPEC_SCHEMA,
    );
    expect(delta.title).toBe('Spec delta: Handover');
    expect(delta.capability).toBe('Handover');
    expect(delta.operations.map((o) => [o.action, o.section])).toEqual([
      ['MODIFIED', 'Criteria'],
      ['ADDED', 'Constraint Checks'],
      ['ADDED', 'Assumptions'],
    ]);
    expect(items(delta.operations[0])).toEqual([
      {
        name: 'Second',
        body: 'Serves: Second',
        scenarios: [
          { name: 'Two again', body: '- GIVEN a WHEN b THEN d\n- CHECK: `npm test`', line: 8, endLine: 10 },
        ],
        line: 5,
        endLine: 10,
        text: '### Criterion: Second\nServes: Second\n\n#### Scenario: Two again\n- GIVEN a WHEN b THEN d\n- CHECK: `npm test`',
      },
    ]);
    expect(items(delta.operations[1])[0]).toMatchObject({ name: 'New rule', line: 14, endLine: 15 });
    expect(items(delta.operations[2])[0]).toMatchObject({ name: 'New guess', body: 'It may hold.' });
  });

  test('operation headings are recognised in any case, with extra spaces and CRLF', () => {
    const delta = parseSectionDelta(
      '# delta:  Handover \r\n\r\n##   added   constraint   checks  \r\n\r\n### constraint: X\r\n- CHECK: `a`\r\n',
      SPEC_SCHEMA,
    );
    expect(delta.capability).toBe('Handover');
    expect(delta.operations.map((o) => [o.action, o.section])).toEqual([['ADDED', 'Constraint Checks']]);
    expect(items(delta.operations[0])[0]).toMatchObject({ name: 'X', body: '- CHECK: `a`' });
  });

  test('headings inside a fence are content; a fence closes only on a bare fence line', () => {
    const delta = parseSectionDelta(
      `# Delta: Handover

## ADDED Outcomes

### Outcome: Fenced
Text.

\`\`\`md
## REMOVED Outcomes
\`\`\`not a close
### Outcome: Inside
\`\`\`
`,
      INTENT_SCHEMA,
    );
    expect(delta.operations).toHaveLength(1);
    expect(items(delta.operations[0]).map((i) => i.name)).toEqual(['Fenced']);
    expect(items(delta.operations[0])[0].body).toContain('### Outcome: Inside');
    expect(delta.otherHeadings).toEqual([]);
  });

  test('a prose section cannot take an item operation, and an item section cannot be replaced', () => {
    expect(codes('# Delta: Handover\n\n## ADDED Intent\n\nMore.\n', INTENT, INTENT_SCHEMA)).toEqual([
      'delta-empty',
      'delta-unknown-operation',
    ]);
    expect(codes('# Delta: Handover\n\n## REPLACED Outcomes\n\nAll new.\n', INTENT, INTENT_SCHEMA)).toEqual([
      'delta-replace-not-allowed',
    ]);
    expect(codes('# Spec delta: Handover\n\n## REPLACED Assumptions\n\nNew.\n', SPEC, SPEC_SCHEMA)).toEqual([
      'delta-replace-not-allowed',
    ]);
  });
});

// --- Checking: every issue code of the existing delta checker ------------------

describe('checking', () => {
  test('a delta that fits has no issues, for both schemas', () => {
    expect(
      codes(
        '# Delta: Handover\n\n## MODIFIED Outcomes\n\n### Outcome: first\nOne, better.\n\n## REPLACED Out of Scope\nNothing.\n',
        INTENT,
        INTENT_SCHEMA,
      ),
    ).toEqual([]);
    expect(
      codes(
        '# Spec delta: Handover\n\n## REMOVED Assumptions\n\n### Assumption: Old guess\nIt was checked.\n',
        SPEC,
        SPEC_SCHEMA,
      ),
    ).toEqual([]);
  });

  test('delta-item-exists: adding a name that already exists, in any case', () => {
    const found = issues('# Delta: H\n\n## ADDED Outcomes\n\n### Outcome: FIRST\nAgain.\n', INTENT, INTENT_SCHEMA);
    expect(found).toEqual([
      {
        level: 'error',
        code: 'delta-item-exists',
        message: 'Outcome "FIRST" already exists in "## Outcomes": use MODIFIED to change it.',
        line: 5,
      },
    ]);
    expect(
      codes('# Spec delta: H\n\n## ADDED Constraint Checks\n\n### Constraint: Old rule\n- CHECK: `x`\n', SPEC, SPEC_SCHEMA),
    ).toEqual(['delta-item-exists']);
  });

  test('delta-item-missing: modifying or removing a name that does not exist', () => {
    expect(issues('# Delta: H\n\n## MODIFIED Constraints\n\n### Constraint: Nope\nX.\n', INTENT, INTENT_SCHEMA)).toEqual([
      {
        level: 'error',
        code: 'delta-item-missing',
        message: 'Constraint "Nope" cannot be modified: it is not in "## Constraints" of the canonical intent.',
        line: 5,
      },
    ]);
    expect(issues('# Spec delta: H\n\n## REMOVED Criteria\n\n### Criterion: Nope\nGone.\n', SPEC, SPEC_SCHEMA)).toEqual([
      {
        level: 'error',
        code: 'delta-item-missing',
        message: 'Criterion "Nope" cannot be removed: it is not in "## Criteria" of the canonical spec.',
        line: 5,
      },
    ]);
  });

  test('delta-removal-without-reason: an empty or comment-only removal body', () => {
    expect(
      codes('# Delta: H\n\n## REMOVED Outcomes\n\n### Outcome: First\n<!-- why -->\n', INTENT, INTENT_SCHEMA),
    ).toEqual(['delta-removal-without-reason']);
    expect(codes('# Spec delta: H\n\n## REMOVED Assumptions\n\n### Assumption: Old guess\n', SPEC, SPEC_SCHEMA)).toEqual([
      'delta-removal-without-reason',
    ]);
  });

  test('delta-unknown-operation names the operations the schema allows', () => {
    expect(issues('# Delta: H\n\n## CHANGED Outcomes\n\n### Outcome: X\nY.\n', INTENT, INTENT_SCHEMA)).toEqual([
      {
        level: 'error',
        code: 'delta-empty',
        message: 'The delta has no operations, such as "## ADDED Outcomes".',
      },
      {
        level: 'error',
        code: 'delta-unknown-operation',
        message:
          '"## CHANGED Outcomes" is not an operation: use ADDED, MODIFIED or REMOVED with Outcomes or Constraints, or REPLACED with Intent, Domain Context, What Is Protected, What Is Not Protected, Out of Scope or Ethical Considerations.',
        line: 3,
      },
    ]);
    expect(issues('# Spec delta: H\n\n## REPLACED Notes\n\nY.\n', SPEC, SPEC_SCHEMA).map((i) => i.message)).toEqual([
      'The delta has no operations, such as "## ADDED Criteria".',
      '"## REPLACED Notes" is not an operation: use ADDED, MODIFIED or REMOVED with Criteria, Constraint Checks or Assumptions.',
    ]);
  });

  test('headings under an unknown operation are not reported again', () => {
    expect(
      codes('# Delta: H\n\n## Notes\n\n### Outcome: X\nY.\n\n## ADDED Outcomes\n\n### Outcome: Z\nW.\n', INTENT, INTENT_SCHEMA),
    ).toEqual(['delta-unknown-operation']);
  });

  test('delta-replace-not-allowed names the section', () => {
    expect(issues('# Delta: H\n\n## REPLACED Constraints\nAll.\n', INTENT, INTENT_SCHEMA)).toEqual([
      {
        level: 'error',
        code: 'delta-replace-not-allowed',
        message: '"## REPLACED Constraints" is not allowed: change its items with ADDED, MODIFIED and REMOVED.',
        line: 3,
      },
    ]);
  });

  test('delta-empty: no operations, an item operation without items, an empty replacement', () => {
    expect(codes('# Delta: H\n', INTENT, INTENT_SCHEMA)).toEqual(['delta-empty']);
    expect(issues('# Delta: H\n\n## ADDED Outcomes\n\n## REPLACED Intent\n<!-- -->\n', INTENT, INTENT_SCHEMA)).toEqual([
      { level: 'error', code: 'delta-empty', message: '"## ADDED Outcomes" has no items.', line: 3 },
      { level: 'error', code: 'delta-empty', message: '"## REPLACED Intent" is empty.', line: 5 },
    ]);
  });

  test('delta-duplicate-operation: an operation heading used twice, in any case', () => {
    expect(
      issues(
        '# Spec delta: H\n\n## ADDED Assumptions\n\n### Assumption: A\nX.\n\n## added assumptions\n\n### Assumption: B\nY.\n',
        SPEC,
        SPEC_SCHEMA,
      ),
    ).toEqual([
      {
        level: 'error',
        code: 'delta-duplicate-operation',
        message: '"## ADDED Assumptions" appears more than once.',
        line: 8,
      },
    ]);
  });

  test('delta-for-new-capability: no canonical file to apply to', () => {
    expect(issues('# Delta: Handover\n\n## ADDED Outcomes\n\n### Outcome: A\nX.\n', null, INTENT_SCHEMA)).toEqual([
      {
        level: 'error',
        code: 'delta-for-new-capability',
        message:
          'There is no canonical intent for "Handover" to apply this delta to: a new capability needs a complete intent.md.',
      },
    ]);
    expect(issues('# Spec delta: Handover\n\n## ADDED Assumptions\n\n### Assumption: A\nX.\n', null, SPEC_SCHEMA)[0].message).toBe(
      'There is no canonical spec for "Handover" to apply this delta to: a new capability needs a complete spec.md.',
    );
  });

  test("duplicate-item: one name twice among a section's operations, reported at the second", () => {
    expect(
      issues(
        '# Delta: H\n\n## MODIFIED Outcomes\n\n### Outcome: First\nX.\n\n## REMOVED Outcomes\n\n### Outcome: first\nGone.\n',
        INTENT,
        INTENT_SCHEMA,
      ),
    ).toEqual([
      {
        level: 'error',
        code: 'duplicate-item',
        message: 'Outcome "first" appears more than once among the Outcomes operations: name each outcome once.',
        line: 10,
      },
    ]);
    // The same name in two sections is not a duplicate.
    expect(
      codes(
        '# Spec delta: H\n\n## ADDED Criteria\n\n### Criterion: X\nServes: A\n\n## ADDED Assumptions\n\n### Assumption: X\nY.\n',
        SPEC,
        SPEC_SCHEMA,
      ),
    ).toEqual([]);
  });
});

// --- Headings and text that would be lost (#47, #77) ---------------------------

describe('what would be lost is reported', () => {
  test('an item heading of the wrong kind under an item operation is reported with its own message', () => {
    expect(issues('# Delta: H\n\n## ADDED Outcomes\n\n### Constraint: X\nY.\n', INTENT, INTENT_SCHEMA)).toEqual([
      { level: 'error', code: 'delta-empty', message: '"## ADDED Outcomes" has no items.', line: 3 },
      {
        level: 'error',
        code: 'mislevelled-heading',
        message:
          '"### Constraint: X" is misplaced: use "### Outcome: <name>" under an Outcomes operation and "### Constraint: <name>" under a Constraints operation.',
        line: 5,
      },
      {
        level: 'error',
        code: 'mislevelled-heading',
        message: 'Text under "## ADDED Outcomes" is not part of any item, so it would be lost: put it inside an item, or remove it.',
        line: 6,
      },
    ]);
  });

  test('the spec message names criteria, their scenarios, constraint checks and assumptions', () => {
    const found = issues('# Spec delta: H\n\n## ADDED Assumptions\n\n### Assumption: A\nX.\n\n#### Scenario: S\nY.\n', SPEC, SPEC_SCHEMA);
    expect(found).toEqual([
      {
        level: 'error',
        code: 'mislevelled-heading',
        message:
          '"#### Scenario: S" is misplaced: use "### Criterion: <name>" under a Criteria operation, "#### Scenario: <name>" under a criterion, "### Constraint: <name>" under a Constraint Checks operation and "### Assumption: <name>" under an Assumptions operation.',
        line: 8,
      },
    ]);
  });

  test('an item before the first operation is reported, and so is an extra title', () => {
    expect(
      issues('# Delta: H\n\n### Outcome: Early\nX.\n\n# Another title\n\n## ADDED Outcomes\n\n### Outcome: A\nB.\n', INTENT, INTENT_SCHEMA),
    ).toEqual([
      {
        level: 'error',
        code: 'mislevelled-heading',
        message: '"### Outcome: Early" is misplaced: use "### Outcome: <name>" under an Outcomes operation and "### Constraint: <name>" under a Constraints operation.',
        line: 3,
      },
      {
        level: 'error',
        code: 'mislevelled-heading',
        message:
          '"# Another title" is not part of any operation or item, so its text would be lost: use "### Outcome: <name>" or "### Constraint: <name>" under an operation.',
        line: 6,
      },
    ]);
  });

  test('a plain heading under an item operation before any item is reported', () => {
    expect(codes('# Delta: H\n\n## ADDED Outcomes\n\n### Notes\n\n### Outcome: A\nB.\n', INTENT, INTENT_SCHEMA)).toEqual([
      'mislevelled-heading',
    ]);
  });

  test('a misspelled child under a criterion is kept in the body and reported', () => {
    const delta = parseSectionDelta(
      '# Spec delta: H\n\n## ADDED Criteria\n\n### Criterion: A\nServes: X\n\n#### Criterion: B\nY.\n',
      SPEC_SCHEMA,
    );
    expect(items(delta.operations[0])[0].body).toContain('#### Criterion: B');
    expect(checkSectionDelta(delta, SPEC, SPEC_SCHEMA).map((i) => [i.code, i.line])).toEqual([['mislevelled-heading', 8]]);
  });

  test('text before the first item of each item operation is reported at its line', () => {
    for (const [schema, canonical, op] of [
      [INTENT_SCHEMA, INTENT, 'ADDED Outcomes'],
      [INTENT_SCHEMA, INTENT, 'MODIFIED Constraints'],
      [SPEC_SCHEMA, SPEC, 'REMOVED Criteria'],
      [SPEC_SCHEMA, SPEC, 'ADDED Constraint Checks'],
      [SPEC_SCHEMA, SPEC, 'MODIFIED Assumptions'],
    ] as const) {
      const kind = { Outcomes: 'Outcome', Constraints: 'Constraint', Criteria: 'Criterion', 'Constraint Checks': 'Constraint', Assumptions: 'Assumption' }[
        op.replace(/^\w+ /, '') as 'Outcomes'
      ];
      const found = issues(`# Delta: H\n\n## ${op}\n\nA stray sentence.\n\n### ${kind}: Zed\nBody.\n`, canonical, schema).filter(
        (i) => i.code === 'mislevelled-heading',
      );
      expect(found).toEqual([
        {
          level: 'error',
          code: 'mislevelled-heading',
          message: `Text under "## ${op}" is not part of any item, so it would be lost: put it inside an item, or remove it.`,
          line: 5,
        },
      ]);
    }
  });

  test('a fenced block before the first item is reported at its first line', () => {
    const found = issues('# Delta: H\n\n## ADDED Outcomes\n\n```\n### Outcome: no\n```\n\n### Outcome: A\nB.\n', INTENT, INTENT_SCHEMA);
    expect(found.map((i) => [i.code, i.line])).toEqual([['mislevelled-heading', 5]]);
  });

  test('text after a comment is reported at the text; text after a misplaced heading too', () => {
    expect(
      issues('# Delta: H\n\n## ADDED Outcomes\n<!-- note -->\nStray.\n\n### Outcome: A\nB.\n', INTENT, INTENT_SCHEMA).map((i) => i.line),
    ).toEqual([5]);
    expect(
      issues('# Delta: H\n\n## ADDED Outcomes\n\n### Notes\nStray.\n\n### Outcome: A\nB.\n', INTENT, INTENT_SCHEMA).map((i) => [i.code, i.line]),
    ).toEqual([
      ['mislevelled-heading', 5],
      ['mislevelled-heading', 6],
    ]);
  });

  test('a comment or blank lines before the first item are not reported', () => {
    expect(codes('# Delta: H\n\n## ADDED Outcomes\n\n<!-- a\nb -->\n\n\n### Outcome: A\nB.\n', INTENT, INTENT_SCHEMA)).toEqual([]);
  });

  test('text inside an item, under REPLACED and under an unknown operation is not reported as unplaced', () => {
    const delta = parseSectionDelta(
      '# Delta: H\n\n## ADDED Outcomes\n\n### Outcome: A\nB.\n\n## REPLACED Intent\nNew why.\n\n## Notes\nWhatever.\n',
      INTENT_SCHEMA,
    );
    expect(delta.unplacedText).toEqual([]);
  });

  const TEXT_BEFORE_OPERATIONS =
    'Text between the delta title and the first operation is not part of any operation, so it would be lost: move it into an operation, or turn it into an HTML comment.';

  test('plain prose between the title and the first operation is reported at its first line, for both schemas', () => {
    const intentDelta = parseSectionDelta(
      '# Delta: H\n\n<!-- A note. -->\n\nSome words about the delta.\nMore.\n\n## ADDED Outcomes\n\n### Outcome: A\nB.\n',
      INTENT_SCHEMA,
    );
    expect(intentDelta.textBeforeOperations).toBe(5);
    expect(intentDelta.unplacedText).toEqual([]);
    expect(checkSectionDelta(intentDelta, INTENT, INTENT_SCHEMA).map((i) => [i.level, i.code, i.message, i.line])).toEqual([
      ['error', 'mislevelled-heading', TEXT_BEFORE_OPERATIONS, 5],
    ]);
    expect(
      issues('# Spec delta: H\nWhat this is for.\n\n## REMOVED Assumptions\n\n### Assumption: Old guess\nWrong.\n', SPEC, SPEC_SCHEMA).map(
        (i) => [i.code, i.message, i.line],
      ),
    ).toEqual([['mislevelled-heading', TEXT_BEFORE_OPERATIONS, 2]]);
    expect(codes('# Delta: H\n\nNothing here.\n', INTENT, INTENT_SCHEMA)).toEqual(['delta-empty', 'mislevelled-heading']);
  });

  test("text on a comment's closing line, or before a misplaced heading, counts; a comment alone does not", () => {
    const at = (markdown: string) => parseSectionDelta(markdown, INTENT_SCHEMA).textBeforeOperations;
    expect(at('# Delta: H\n<!-- a\nb --> c\n## ADDED Outcomes\n### Outcome: A\nB.\n')).toBe(3);
    expect(at('# Delta: H\nWords.\n### Stray\n## ADDED Outcomes\n### Outcome: A\nB.\n')).toBe(2);
    expect(at('# Delta: H\n\n<!--\nA note.\n-->\n\n## ADDED Outcomes\n### Outcome: A\nB.\n')).toBeNull();
    expect(at('# Delta: H\n\n## ADDED Outcomes\n### Outcome: A\nB.\n')).toBeNull();
  });

  test('the delta template has no text before its first operation', () => {
    expect(parseSectionDelta(deltaTemplate('cap'), INTENT_SCHEMA).textBeforeOperations).toBeNull();
  });

  test('plain prose between the title and the first operation makes validate exit 1', () => {
    const root = project({
      'ivk/intents/cap/intent.md': INTENT_OK,
      'ivk/intents/cap/spec.md': SPEC_OK,
      'ivk/changes/f/change.yaml': 'id: f\nflow: 2\nrisk: standard\n',
      'ivk/changes/f/intents/cap/delta.md':
        '# Delta: cap\n\nThis delta adds a rule.\n\n## ADDED Constraints\n\n### Constraint: B\ny\n',
    });
    const r = runValidate({ cwd: root });
    expect(r.exitCode).toBe(1);
    expect(r.stdout).toMatch(/^ivk\/changes\/f\/intents\/cap\/delta\.md:3 error mislevelled-heading Text between/m);
  }, 30_000);
});

// --- Applying ------------------------------------------------------------------

describe('applying', () => {
  test('adds, modifies and removes outcomes and constraints; untouched lines are byte-identical', () => {
    const merged = apply(
      INTENT,
      `# Delta: Handover

## ADDED Outcomes

### Outcome: Third
Three.

## MODIFIED Outcomes

### Outcome: First
One, better.

## REMOVED Constraints

### Constraint: Old rule
Gone.

## ADDED Constraints

### Constraint: New rule
Keep this instead.
`,
      INTENT_SCHEMA,
    );
    expect(merged).toBe(`# Handover

## Intent
Why.

## Domain Context
Where.

## Outcomes

### Outcome: First
One, better.

### Outcome: Second
Two.

### Outcome: Third
Three.

## Constraints

### Constraint: New rule
Keep this instead.

## Out of Scope
Not this.

## Ethical Considerations
Be fair.
`);
    expect(names(merged, INTENT_SCHEMA, 'Outcomes')).toEqual(['First', 'Second', 'Third']);
    expect(names(merged, INTENT_SCHEMA, 'Constraints')).toEqual(['New rule']);
  });

  test.each(['Intent', 'Domain Context', 'Out of Scope', 'Ethical Considerations'])(
    'replaces the prose section %s and nothing else',
    (name) => {
      const merged = apply(INTENT, `# Delta: Handover\n\n## REPLACED ${name}\nReplaced text.\n\nSecond paragraph.\n`, INTENT_SCHEMA);
      const before = INTENT.split('\n');
      const after = merged.split('\n');
      const at = before.indexOf(`## ${name}`);
      expect(after.slice(0, at + 1)).toEqual(before.slice(0, at + 1));
      expect(after.slice(at + 1, at + 4)).toEqual(['Replaced text.', '', 'Second paragraph.']);
      expect(after.slice(at + 4)).toEqual(before.slice(at + 2));
    },
  );

  test('adds, modifies and removes a criterion with scenarios, a constraint check and an assumption', () => {
    const merged = apply(
      SPEC,
      `# Spec delta: Handover

## REMOVED Criteria

### Criterion: First
Covered elsewhere.

## MODIFIED Criteria

### Criterion: Second
Serves: Second

#### Scenario: Two
- GIVEN a WHEN b THEN d
- CHECK: \`npm test\`

#### Scenario: Two more
- GIVEN e WHEN f THEN g
- CHECK: \`npm test\`

## ADDED Constraint Checks

### Constraint: New rule
- CHECK: none (reviewed by hand)

## MODIFIED Assumptions

### Assumption: Old guess
It holds, checked.
`,
      SPEC_SCHEMA,
    );
    expect(merged).toBe(`# Spec: Handover

## Criteria

### Criterion: Second
Serves: Second

#### Scenario: Two
- GIVEN a WHEN b THEN d
- CHECK: \`npm test\`

#### Scenario: Two more
- GIVEN e WHEN f THEN g
- CHECK: \`npm test\`

## Constraint Checks

### Constraint: Old rule
- CHECK: \`npm run lint\`

### Constraint: New rule
- CHECK: none (reviewed by hand)

## Assumptions

### Assumption: Old guess
It holds, checked.
`);
    const doc = parseSections(merged, SPEC_SCHEMA);
    expect(doc.sections[0].items[0].children.map((c) => c.name)).toEqual(['Two', 'Two more']);
    expect(names(merged, SPEC_SCHEMA, 'Constraint Checks')).toEqual(['Old rule', 'New rule']);
  });

  test('removing every item of a section keeps the section and its text; adding after that', () => {
    const merged = apply(
      SPEC,
      `# Spec delta: H

## REMOVED Assumptions

### Assumption: Old guess
Wrong.

## ADDED Assumptions

### Assumption: New guess
Right.
`,
      SPEC_SCHEMA,
    );
    expect(merged).toBe(SPEC.replace('### Assumption: Old guess\nIt holds.\n', '### Assumption: New guess\nRight.\n'));
    expect(names(merged, SPEC_SCHEMA, 'Assumptions')).toEqual(['New guess']);
  });

  test('removing every item of the last section and adding one ends in one newline, LF and CRLF', () => {
    const delta = '# Spec delta: H\n\n## REMOVED Assumptions\n\n### Assumption: Old guess\nWrong.\n\n## ADDED Assumptions\n\n### Assumption: New guess\nRight.\n';
    const canonical = '# Spec: H\n\n## Assumptions\n\n### Assumption: Old guess\nIt holds.\n';
    const expected = '# Spec: H\n\n## Assumptions\n\n### Assumption: New guess\nRight.\n';
    const crlf = (t: string) => t.replace(/\n/g, '\r\n');
    expect(apply(canonical, delta, SPEC_SCHEMA)).toBe(expected);
    expect(apply(crlf(canonical), delta, SPEC_SCHEMA)).toBe(crlf(expected));
  });

  test('removing every item of a section and adding one keeps the blank line before the next section', () => {
    const merged = apply(
      SPEC,
      '# Spec delta: H\n\n## REMOVED Constraint Checks\n\n### Constraint: Old rule\nWrong.\n\n## ADDED Constraint Checks\n\n### Constraint: New rule\n- CHECK: `npm run lint`\n',
      SPEC_SCHEMA,
    );
    expect(merged).toBe(SPEC.replace('### Constraint: Old rule\n', '### Constraint: New rule\n'));
  });

  test('an addition to, or replacement of, a section the canonical lacks appends it', () => {
    const canonical = '# Handover\n\n## Intent\nWhy.\n';
    expect(
      apply(canonical, '# Delta: H\n\n## ADDED Outcomes\n\n### Outcome: A\nB.\n\n## REPLACED Out of Scope\nNone.\n', INTENT_SCHEMA),
    ).toBe('# Handover\n\n## Intent\nWhy.\n\n## Outcomes\n\n### Outcome: A\nB.\n\n## Out of Scope\n\nNone.\n');
  });

  test('a canonical without a final newline gains one only when something is appended after it', () => {
    expect(apply('# H\n\n## Outcomes\n\n### Outcome: A\nB.', '# Delta: H\n\n## ADDED Outcomes\n\n### Outcome: C\nD.\n', INTENT_SCHEMA)).toBe(
      '# H\n\n## Outcomes\n\n### Outcome: A\nB.\n\n### Outcome: C\nD.\n',
    );
    expect(apply('# H\n\n## Outcomes\n\n### Outcome: A\nB.', '# Delta: H\n\n## MODIFIED Outcomes\n\n### Outcome: A\nC.\n', INTENT_SCHEMA)).toBe(
      '# H\n\n## Outcomes\n\n### Outcome: A\nC.',
    );
  });

  test('CRLF canonical with an LF delta keeps CRLF throughout', () => {
    const crlf = SPEC.replace(/\n/g, '\r\n');
    const merged = apply(
      crlf,
      '# Spec delta: H\n\n## ADDED Assumptions\n\n### Assumption: New\nYes.\n\n## MODIFIED Criteria\n\n### Criterion: First\nServes: First\n\n#### Scenario: One\n- GIVEN x WHEN y THEN z\n- CHECK: `t`\n',
      SPEC_SCHEMA,
    );
    expect(merged.replace(/\r\n/g, '')).not.toContain('\n');
    expect(merged).toContain('### Assumption: New\r\nYes.\r\n');
    expect(merged).toContain('- GIVEN x WHEN y THEN z\r\n');
  });

  /** Replace exactly one occurrence of `from` in `text`. */
  const once = (text: string, from: string, to: string) => {
    expect(text.split(from)).toHaveLength(2);
    return text.replace(from, to);
  };

  test('removes an outcome', () => {
    const merged = apply(INTENT, '# Delta: Handover\n\n## REMOVED Outcomes\n\n### Outcome: First\nNo longer wanted.\n', INTENT_SCHEMA);
    expect(merged).toBe(once(INTENT, '### Outcome: First\nOne.\n\n', ''));
    const outcomes = parseSections(merged, INTENT_SCHEMA).sections.find((s) => s.name === 'Outcomes')!.items;
    expect(outcomes.map((i) => [i.name, i.body])).toEqual([['Second', 'Two.']]);
  });

  test('modifies an intent constraint', () => {
    const merged = apply(
      INTENT,
      '# Delta: Handover\n\n## MODIFIED Constraints\n\n### Constraint: Old rule\nKeep it, and log it.\n',
      INTENT_SCHEMA,
    );
    expect(merged).toBe(once(INTENT, '### Constraint: Old rule\nKeep it.\n', '### Constraint: Old rule\nKeep it, and log it.\n'));
    const constraints = parseSections(merged, INTENT_SCHEMA).sections.find((s) => s.name === 'Constraints')!.items;
    expect(constraints.map((i) => [i.name, i.body])).toEqual([['Old rule', 'Keep it, and log it.']]);
  });

  test('adds a criterion with its scenarios after the last criterion', () => {
    const added = `### Criterion: Third
Serves: First

#### Scenario: Three
- GIVEN d WHEN e THEN f
- CHECK: \`npm test\`

#### Scenario: Four
- GIVEN g WHEN h THEN i
- CHECK: \`npm run e2e\``;
    const merged = apply(SPEC, `# Spec delta: Handover\n\n## ADDED Criteria\n\n${added}\n`, SPEC_SCHEMA);
    expect(merged).toBe(once(SPEC, '- CHECK: `npm test`\n\n## Constraint Checks', `- CHECK: \`npm test\`\n\n${added}\n\n## Constraint Checks`));
    const criteria = parseSections(merged, SPEC_SCHEMA).sections.find((s) => s.name === 'Criteria')!.items;
    expect(criteria.map((i) => i.name)).toEqual(['First', 'Second', 'Third']);
    expect(criteria[2].body).toBe('Serves: First');
    expect(criteria[2].children.map((c) => [c.name, c.body])).toEqual([
      ['Three', '- GIVEN d WHEN e THEN f\n- CHECK: `npm test`'],
      ['Four', '- GIVEN g WHEN h THEN i\n- CHECK: `npm run e2e`'],
    ]);
  });

  test('modifies a spec constraint check', () => {
    const merged = apply(
      SPEC,
      '# Spec delta: Handover\n\n## MODIFIED Constraint Checks\n\n### Constraint: Old rule\n- CHECK: `npm run lint -- --max-warnings 0`\n',
      SPEC_SCHEMA,
    );
    expect(merged).toBe(once(SPEC, '- CHECK: `npm run lint`\n', '- CHECK: `npm run lint -- --max-warnings 0`\n'));
    const checks = parseSections(merged, SPEC_SCHEMA).sections.find((s) => s.name === 'Constraint Checks')!.items;
    expect(checks.map((i) => [i.name, i.body])).toEqual([['Old rule', '- CHECK: `npm run lint -- --max-warnings 0`']]);
  });

  test('removes a spec constraint check', () => {
    const merged = apply(
      SPEC,
      '# Spec delta: Handover\n\n## REMOVED Constraint Checks\n\n### Constraint: Old rule\nThe constraint is gone.\n',
      SPEC_SCHEMA,
    );
    expect(merged).toBe(once(SPEC, '### Constraint: Old rule\n- CHECK: `npm run lint`\n\n', ''));
    const doc = parseSections(merged, SPEC_SCHEMA);
    expect(doc.sections.find((s) => s.name === 'Constraint Checks')!.items).toEqual([]);
    expect(names(merged, SPEC_SCHEMA, 'Assumptions')).toEqual(['Old guess']);
  });

  test('operations that do not fit are skipped and the rest is applied', () => {
    const merged = apply(INTENT, '# Delta: H\n\n## MODIFIED Outcomes\n\n### Outcome: Nope\nx\n\n### Outcome: First\nOne, better.\n', INTENT_SCHEMA);
    expect(merged).toBe(once(INTENT, '### Outcome: First\nOne.\n', '### Outcome: First\nOne, better.\n'));
  });

  test('removing the last item of the file keeps everything before it, blank lines too', () => {
    for (const eol of ['\n', '\r\n']) {
      const before = `# T${eol}${eol}## Constraints${eol}${eol}### Constraint: A${eol}Keep.${eol}  ${eol}`;
      const merged = apply(`${before}### Constraint: B${eol}Drop.${eol}`, '## REMOVED Constraints\n\n### Constraint: B\nGone.\n', INTENT_SCHEMA);
      expect(merged).toBe(before);
    }
  });

  test('a very large replacement body does not throw', () => {
    const body = Array.from({ length: 200_000 }, (_, i) => `line ${i}`).join('\n');
    const merged = apply(INTENT, `# Delta: H\n\n## REPLACED Intent\n${body}\n`, INTENT_SCHEMA);
    expect(merged).toContain('line 0\n');
    expect(merged).toContain('line 199999\n');
  });

  test('a heading inside a replaced body stays in the body', () => {
    const merged = apply(INTENT, '# Delta: H\n\n## REPLACED Intent\nWhy.\n\n### In short\nBecause.\n', INTENT_SCHEMA);
    expect(merged).toBe(once(INTENT, '## Intent\nWhy.\n', '## Intent\nWhy.\n\n### In short\nBecause.\n'));
  });

  test('a delta that does not fit leaves the canonical text unchanged', () => {
    for (const delta of [
      '# Delta: H\n\n## ADDED Outcomes\n\n### Outcome: First\nAgain.\n',
      '# Delta: H\n\n## MODIFIED Outcomes\n\n### Outcome: Nope\nX.\n',
      '# Delta: H\n\n## REPLACED Outcomes\nAll.\n',
      '# Delta: H\n\n## REPLACED Intent\n<!-- -->\n',
    ]) {
      expect(apply(INTENT, delta, INTENT_SCHEMA)).toBe(INTENT);
    }
  });

  test('an item followed by a fenced block containing headings is replaced whole', () => {
    const canonical = '# H\n\n## Outcomes\n\n### Outcome: A\nB.\n\n```\n## Constraints\n### Outcome: C\n```\n\n### Outcome: D\nE.\n';
    expect(apply(canonical, '# Delta: H\n\n## MODIFIED Outcomes\n\n### Outcome: A\nNew.\n', INTENT_SCHEMA)).toBe(
      '# H\n\n## Outcomes\n\n### Outcome: A\nNew.\n\n### Outcome: D\nE.\n',
    );
  });
});
