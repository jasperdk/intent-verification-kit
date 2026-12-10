import { expect, test } from 'vitest';
import {
  applyDelta,
  capabilityFileIssues,
  checkDelta,
  parseDelta,
  type ItemOperation,
  type ReplaceOperation,
} from '../../src/intent/delta.js';
import { parseIntent } from '../../src/intent/parse.js';
import { runValidate } from '../../src/commands/validate.js';
import { deltaTemplate } from '../../src/templates.js';
import { project, STANDARD_OK } from '../helpers/project.js';

const CANONICAL = parseIntent(`# Handover

## Intent
Why.

## Success Criteria

### Criterion: First
The system SHALL do one.

#### Scenario: One
- GIVEN a WHEN b THEN c

### Criterion: Second
The system SHALL do two.

#### Scenario: Two
- GIVEN a WHEN b THEN c

## Constraints

### Constraint: Old rule
Keep it.
`);

const codes = (markdown: string, canonical = CANONICAL) =>
  checkDelta(parseDelta(markdown), canonical).map((i) => i.code);

const items = (op: ItemOperation | ReplaceOperation | undefined) =>
  op && op.kind === 'items' ? op.items : [];

// --- Parsing -----------------------------------------------------------------

test('one criterion added and one modified come back under their operations with scenarios', () => {
  const delta = parseDelta(`# Delta: Handover

## ADDED Criteria

### Criterion: Third
The system SHALL do three.

#### Scenario: Three
- GIVEN a WHEN b THEN c

## MODIFIED Criteria

### Criterion: Second
The system SHALL do two, better.

#### Scenario: Two again
- GIVEN a WHEN b THEN d
`);
  expect(delta.title).toBe('Delta: Handover');
  expect(delta.capability).toBe('Handover');
  expect(delta.operations.map((o) => [o.action, o.target])).toEqual([
    ['ADDED', 'Criteria'],
    ['MODIFIED', 'Criteria'],
  ]);
  const [added, modified] = delta.operations;
  expect(items(added)).toEqual([
    {
      name: 'Third',
      body: 'The system SHALL do three.',
      scenarios: [{ name: 'Three', body: '- GIVEN a WHEN b THEN c', line: 8, endLine: 9 }],
      line: 5,
      endLine: 9,
      text: '### Criterion: Third\nThe system SHALL do three.\n\n#### Scenario: Three\n- GIVEN a WHEN b THEN c',
    },
  ]);
  expect(items(modified).map((i) => [i.name, i.body, i.scenarios.map((s) => s.name)])).toEqual([
    ['Second', 'The system SHALL do two, better.', ['Two again']],
  ]);
  expect(checkDelta(delta, CANONICAL)).toEqual([]);
});

test('every operation is parsed with its items', () => {
  const delta = parseDelta(`# Delta: Handover

## ADDED Criteria
### Criterion: A1
The system SHALL a.
#### Scenario: S
- WHEN x THEN y

## MODIFIED Criteria
### Criterion: M1
The system SHALL m.
#### Scenario: S
- WHEN x THEN y

## REMOVED Criteria
### Criterion: R1
No longer wanted.

## ADDED Constraints
### Constraint: CA
Body a.

## MODIFIED Constraints
### Constraint: CM
Body m.

## REMOVED Constraints
### Constraint: CR
Superseded.

## REPLACED Intent
New why.

## REPLACED Domain Context
New context.

## REPLACED Validation
New validation.

## REPLACED Ethical Considerations
New ethics.
`);
  expect(delta.otherHeadings).toEqual([]);
  expect(
    delta.operations.map((o) =>
      o.kind === 'items'
        ? [o.action, o.target, o.items.map((i) => [i.name, i.body])]
        : [o.action, o.target, o.body],
    ),
  ).toEqual([
    ['ADDED', 'Criteria', [['A1', 'The system SHALL a.']]],
    ['MODIFIED', 'Criteria', [['M1', 'The system SHALL m.']]],
    ['REMOVED', 'Criteria', [['R1', 'No longer wanted.']]],
    ['ADDED', 'Constraints', [['CA', 'Body a.']]],
    ['MODIFIED', 'Constraints', [['CM', 'Body m.']]],
    ['REMOVED', 'Constraints', [['CR', 'Superseded.']]],
    ['REPLACED', 'Intent', 'New why.'],
    ['REPLACED', 'Domain Context', 'New context.'],
    ['REPLACED', 'Validation', 'New validation.'],
    ['REPLACED', 'Ethical Considerations', 'New ethics.'],
  ]);
  const replaced = delta.operations[8] as ReplaceOperation;
  expect([replaced.line, replaced.endLine]).toEqual([37, 38]);
});

test('scenarios stay with the criterion they sit under', () => {
  const delta = parseDelta(`# Delta: Handover
## ADDED Criteria
### Criterion: A
The system SHALL a.
#### Scenario: A1
- WHEN x THEN y
#### Scenario: A2
- WHEN x THEN z
### Criterion: B
The system SHALL b.
#### Scenario: B1
- WHEN x THEN y
`);
  expect(items(delta.operations[0]).map((c) => [c.name, c.scenarios.map((s) => s.name)])).toEqual([
    ['A', ['A1', 'A2']],
    ['B', ['B1']],
  ]);
});

test('a removal keeps its name and reason', () => {
  const delta = parseDelta(`# Delta: Handover

## REMOVED Constraints

### Constraint: Old rule
The rule no longer applies
since the queue was retired.
`);
  expect(items(delta.operations[0])).toEqual([
    {
      name: 'Old rule',
      body: 'The rule no longer applies\nsince the queue was retired.',
      scenarios: [],
      line: 5,
      endLine: 7,
      text: '### Constraint: Old rule\nThe rule no longer applies\nsince the queue was retired.',
    },
  ]);
  expect(checkDelta(delta, CANONICAL)).toEqual([]);
});

test('operation headings are recognised in any case, with trailing space and CRLF', () => {
  const delta = parseDelta(
    [
      '# Delta: Handover',
      '## added criteria ',
      '### criterion: Third',
      'The system SHALL do three.',
      '#### SCENARIO: Three',
      '- WHEN a THEN b',
      '## Removed CONSTRAINTS',
      '### Constraint: Old rule',
      'Gone.',
      '## replaced   domain context',
      'New context.',
      '',
    ].join('\r\n'),
  );
  expect(delta.otherHeadings).toEqual([]);
  expect(delta.operations.map((o) => [o.action, o.target, o.line])).toEqual([
    ['ADDED', 'Criteria', 2],
    ['REMOVED', 'Constraints', 7],
    ['REPLACED', 'Domain Context', 10],
  ]);
  expect(items(delta.operations[0])[0].scenarios.map((s) => s.name)).toEqual(['Three']);
  expect((delta.operations[2] as ReplaceOperation).body).toBe('New context.');
  expect(checkDelta(delta, CANONICAL)).toEqual([]);
});

test('headings inside fenced blocks are ignored', () => {
  const delta = parseDelta(`# Delta: Handover

## ADDED Criteria

### Criterion: Third
The system SHALL show an example.

\`\`\`markdown
## REMOVED Criteria
### Criterion: First
\`\`\`

#### Scenario: Three
~~~
## MODIFIED Constraints
~~~
- WHEN a THEN b
`);
  expect(delta.otherHeadings).toEqual([]);
  expect(delta.operations).toHaveLength(1);
  const [third] = items(delta.operations[0]);
  expect(third.name).toBe('Third');
  expect(third.body).toContain('## REMOVED Criteria');
  expect(third.scenarios[0].body).toContain('## MODIFIED Constraints');
  expect(third.endLine).toBe(17);
});

test('a fence line with an info string does not close an open fence', () => {
  const example = [
    'A delta for this capability looks like this:',
    '',
    '```',
    '# Delta: cap',
    '```markdown',
    '## ADDED Constraints',
    '',
    '### Constraint: Example only',
    'An illustration, not a rule.',
    '```',
  ].join('\n');
  const delta = parseDelta(`# Delta: Handover\n\n## REPLACED Validation\n\n${example}\n`);
  expect(delta.otherHeadings).toEqual([]);
  expect(delta.operations).toHaveLength(1);
  expect((delta.operations[0] as ReplaceOperation).body).toBe(example);

  const canonical = '# Handover\n\n## Validation\nOld.\n\n## Constraints\n\n### Constraint: A\nx\n';
  const merged = applyDelta(canonical, delta);
  expect(parseIntent(merged).constraints.map((c) => c.name)).toEqual(['A']);
  expect(merged).toBe(`# Handover\n\n## Validation\n${example}\n\n## Constraints\n\n### Constraint: A\nx\n`);
});

// --- Issue codes ---------------------------------------------------------------

test('delta-item-exists: adding a name that already exists, in any case', () => {
  const issues = checkDelta(
    parseDelta('# Delta: Handover\n## ADDED Constraints\n### Constraint: OLD RULE\nAgain.\n'),
    CANONICAL,
  );
  expect(issues).toEqual([
    {
      level: 'error',
      code: 'delta-item-exists',
      message: expect.stringContaining('Constraint "OLD RULE"'),
      line: 3,
    },
  ]);
});

test('delta-item-missing: modifying or removing a name that does not exist', () => {
  const issues = checkDelta(
    parseDelta(`# Delta: Handover
## MODIFIED Criteria
### Criterion: Ghost
The system SHALL haunt.
#### Scenario: Boo
- WHEN a THEN b
## REMOVED Constraints
### Constraint: Phantom
Never was.
`),
    CANONICAL,
  );
  expect(issues.map((i) => [i.code, i.line])).toEqual([
    ['delta-item-missing', 3],
    ['delta-item-missing', 8],
  ]);
  expect(issues[0].message).toContain('Criterion "Ghost"');
  expect(issues[1].message).toContain('Constraint "Phantom"');
});

test('delta-removal-without-reason: an empty or comment-only removal body', () => {
  expect(
    checkDelta(
      parseDelta(
        '# Delta: Handover\n## REMOVED Criteria\n### Criterion: First\n\n### Criterion: Second\n<!-- why? -->\n',
      ),
      CANONICAL,
    ).map((i) => [i.code, i.line]),
  ).toEqual([
    ['delta-removal-without-reason', 3],
    ['delta-removal-without-reason', 5],
  ]);
});

test('delta-unknown-operation: a level-two heading that is not an operation', () => {
  expect(
    checkDelta(
      parseDelta(
        '# Delta: Handover\n## RENAMED Criteria\n### Criterion: First\nx\n## ADDED Validation\ny\n## Intent\nz\n## REPLACED Nonsense\nw\n',
      ),
      CANONICAL,
    ).map((i) => [i.code, i.line]),
  ).toEqual([
    ['delta-empty', undefined],
    ['delta-unknown-operation', 2],
    ['delta-unknown-operation', 5],
    ['delta-unknown-operation', 7],
    ['delta-unknown-operation', 9],
  ]);
});

test('delta-replace-not-allowed: REPLACED for Success Criteria or Constraints', () => {
  const delta = parseDelta(
    '# Delta: Handover\n## REPLACED Success Criteria\n### Criterion: X\nx\n## replaced constraints\n### Constraint: Y\ny\n',
  );
  expect(checkDelta(delta, CANONICAL).map((i) => [i.code, i.line])).toEqual([
    ['delta-replace-not-allowed', 2],
    ['delta-replace-not-allowed', 5],
  ]);
});

test('delta-empty: no operations, or an operation with nothing in it', () => {
  expect(codes('# Delta: Handover\n\n<!-- Nothing here. -->\n')).toEqual(['delta-empty']);
  expect(
    checkDelta(
      parseDelta(
        '# Delta: Handover\n## ADDED Criteria\n<!-- example -->\n## REPLACED Intent\n\n## REMOVED Constraints\n### Constraint: Old rule\nGone.\n',
      ),
      CANONICAL,
    ).map((i) => [i.code, i.line]),
  ).toEqual([
    ['delta-empty', 2],
    ['delta-empty', 4],
  ]);
});

test('delta-duplicate-operation: an operation heading used twice, in any case', () => {
  expect(
    checkDelta(
      parseDelta(
        '# Delta: Handover\n## ADDED Criteria\n### Criterion: A\nThe system SHALL a.\n## added criteria\n### Criterion: B\nThe system SHALL b.\n',
      ),
      CANONICAL,
    ).map((i) => [i.code, i.line]),
  ).toEqual([['delta-duplicate-operation', 5]]);
});

test('delta-for-new-capability: a delta with no canonical intent to apply to', () => {
  const issues = checkDelta(
    parseDelta('# Delta: Fresh\n## ADDED Criteria\n### Criterion: A\nThe system SHALL a.\n'),
    null,
  );
  expect(issues).toEqual([
    {
      level: 'error',
      code: 'delta-for-new-capability',
      message: expect.stringContaining('complete intent.md'),
    },
  ]);
});

test('intent-and-delta: a capability folder holding both files', () => {
  expect(capabilityFileIssues(['intent.md', 'delta.md'])).toEqual([
    {
      level: 'error',
      code: 'intent-and-delta',
      message: expect.stringContaining('both intent.md and delta.md'),
    },
  ]);
  expect(capabilityFileIssues(['intent.md'])).toEqual([]);
  expect(capabilityFileIssues(['delta.md', 'notes.txt'])).toEqual([]);
});

test('an item heading of the wrong kind is reported, not silently dropped, and so is its text', () => {
  const delta = parseDelta(
    '# Delta: Handover\n## ADDED Constraints\n### Constraint: New\nx\n#### Scenario: Stray\n- WHEN a THEN b\n### Criterion: Wrong place\ny\n',
  );
  expect(items(delta.operations[0]).map((i) => i.name)).toEqual(['New']);
  expect(checkDelta(delta, CANONICAL).map((i) => [i.code, i.line])).toEqual([
    ['mislevelled-heading', 5],
    ['mislevelled-heading', 7],
    ['mislevelled-heading', 8],
  ]);
});

// --- Headings that cannot be placed ------------------------------------------

const placements = (markdown: string) =>
  checkDelta(parseDelta(markdown), CANONICAL).map((i) => [i.code, i.line]);

test('an item before the first operation is reported, with its scenario', () => {
  const markdown =
    '# Delta: Handover\n\n### Criterion: Third\nIt SHALL do three.\n\n#### Scenario: Three\n- WHEN c THEN d\n\n## MODIFIED Criteria\n\n### Criterion: First\nThe system SHALL do one, better.\n\n#### Scenario: One\n- WHEN a THEN b\n';
  const delta = parseDelta(markdown);
  expect(delta.otherHeadings).toEqual([
    { level: 3, text: 'Criterion: Third', line: 3 },
    { level: 4, text: 'Scenario: Three', line: 6 },
  ]);
  expect(placements(markdown)).toEqual([
    ['mislevelled-heading', 3],
    ['mislevelled-heading', 6],
  ]);
});

test('an item before the first operation makes validate exit 1', () => {
  const root = project({
    'openintend/intents/cap/intent.md': STANDARD_OK,
    'openintend/changes/x/change.yaml': 'id: x\nrisk: standard\n',
    'openintend/changes/x/intents/cap/delta.md':
      '# Delta: cap\n\n### Constraint: Early\nx\n\n## ADDED Constraints\n\n### Constraint: B\ny\n',
  });
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toMatch(
    /^openintend\/changes\/x\/intents\/cap\/delta\.md:3 error mislevelled-heading /m,
  );
}, 30_000);

test('a misspelled item prefix under an item operation is reported with a message of its own', () => {
  const markdown =
    '# Delta: Handover\n\n## ADDED Constraints\n\n### Constraint: B\ny\n\n### Constarint: Never store passwords\nPasswords are never written to disk.\n';
  const delta = parseDelta(markdown);
  expect(items(delta.operations[0]).map((i) => i.name)).toEqual(['B']);
  const issues = checkDelta(delta, CANONICAL);
  expect(issues.map((i) => [i.code, i.line])).toEqual([
    ['mislevelled-heading', 8],
    ['mislevelled-heading', 9],
  ]);
  expect(issues[0].message).toContain('"### Constarint: Never store passwords"');
  expect(issues[0].message).toContain('would be lost');
});

test('a criterion heading without its colon is reported at low risk with no scenario', () => {
  expect(
    placements('# Delta: Handover\n\n## ADDED Criteria\n\n### Criterion Foo\nIt SHALL foo.\n'),
  ).toEqual([
    ['delta-empty', 3],
    ['mislevelled-heading', 5],
    ['mislevelled-heading', 6],
  ]);
});

test('a second title is reported, and so is the item under it', () => {
  const markdown =
    '# Delta: Handover\n\n## ADDED Constraints\n\n### Constraint: B\ny\n\n# Second part\n\n### Constraint: C\nz\n';
  const issues = checkDelta(parseDelta(markdown), CANONICAL);
  expect(issues.map((i) => [i.code, i.line])).toEqual([
    ['mislevelled-heading', 8],
    ['mislevelled-heading', 10],
  ]);
  expect(issues[0].message).toContain('"# Second part"');
});

test('a heading inside a REPLACED body is not reported and stays in the body', () => {
  const delta = parseDelta(
    '# Delta: Handover\n\n## REPLACED Validation\n\nRun the suite.\n\n### Heading\nMore.\n',
  );
  expect(delta.otherHeadings).toEqual([]);
  expect((delta.operations[0] as ReplaceOperation).body).toBe('Run the suite.\n\n### Heading\nMore.');
});

test('headings under an unknown operation are not reported again', () => {
  expect(placements('# Delta: Handover\n## RENAMED Criteria\n### Criterion: First\nx\n### Notes\ny\n')).toEqual([
    ['delta-empty', undefined],
    ['delta-unknown-operation', 2],
  ]);
});

// --- Text that no item holds -------------------------------------------------

test('text before the first item of an item operation is reported with its line', () => {
  const markdown =
    '# Delta: Handover\n\n## ADDED Constraints\n\nNever store passwords on disk.\n\n### Constraint: B\ny\n';
  const delta = parseDelta(markdown);
  expect(delta.unplacedText).toEqual([{ line: 5, operation: 'ADDED Constraints' }]);
  const issues = checkDelta(delta, CANONICAL);
  expect(issues.map((i) => [i.code, i.line])).toEqual([['mislevelled-heading', 5]]);
  expect(issues[0].message).toContain('"## ADDED Constraints"');
  expect(issues[0].message).toContain('would be lost');
});

test.each([
  ['ADDED Criteria', '### Criterion: Third\nIt SHALL do three.\n\n#### Scenario: Three\n- WHEN a THEN b\n'],
  ['MODIFIED Criteria', '### Criterion: First\nThe system SHALL do one, better.\n\n#### Scenario: One\n- WHEN a THEN b\n'],
  ['MODIFIED Constraints', '### Constraint: Old rule\nKeep it, better.\n'],
  ['REMOVED Constraints', '### Constraint: Old rule\nNo longer needed.\n'],
])('text before the first item of "## %s" is reported', (operation, item) => {
  expect(
    placements(`# Delta: Handover\n\n## ${operation}\n\nA stray sentence.\n\n${item}`),
  ).toEqual([['mislevelled-heading', 5]]);
});

test('a reason above a REMOVED item is reported, and so is the empty body', () => {
  expect(
    placements('# Delta: Handover\n\n## REMOVED Constraints\n\nNo longer needed.\n\n### Constraint: Old rule\n'),
  ).toEqual([
    ['mislevelled-heading', 5],
    ['delta-removal-without-reason', 7],
  ]);
});

test('a fenced block before the first item is reported at its first line', () => {
  expect(
    placements(
      '# Delta: Handover\n\n## ADDED Constraints\n\n```\n### Constraint: Fenced\nx\n```\n\n### Constraint: B\ny\n',
    ),
  ).toEqual([['mislevelled-heading', 5]]);
});

test('text after a comment is reported at the text, not the comment', () => {
  expect(
    placements('# Delta: Handover\n\n## ADDED Constraints\n<!-- note -->\n\nStray.\n### Constraint: B\ny\n'),
  ).toEqual([['mislevelled-heading', 6]]);
});

test('text after a misplaced heading before the first item is reported, as is the heading', () => {
  const delta = parseDelta(
    '# Delta: Handover\n\n## ADDED Constraints\n\n#### Notes\n\nNever store passwords on disk.\n\n### Constraint: B\ny\n',
  );
  expect(delta.unplacedText).toEqual([{ line: 7, operation: 'ADDED Constraints' }]);
  expect(checkDelta(delta, CANONICAL).map((i) => [i.code, i.line])).toEqual([
    ['mislevelled-heading', 5],
    ['mislevelled-heading', 7],
  ]);
});

const TEXT_BEFORE_OPERATIONS =
  'Text between the delta title and the first operation is not part of any operation, so it would be lost: move it into an operation, or turn it into an HTML comment.';

test('text between the title and the first operation is reported at its first line', () => {
  const delta = parseDelta(
    '# Delta: Handover\n\n<!-- A note. -->\n\nThis delta adds a rule.\nMore.\n\n## ADDED Constraints\n### Constraint: B\ny\n',
  );
  expect(delta.textBeforeOperations).toBe(5);
  expect(delta.unplacedText).toEqual([]);
  expect(checkDelta(delta, CANONICAL).map((i) => [i.level, i.code, i.message, i.line])).toEqual([
    ['error', 'mislevelled-heading', TEXT_BEFORE_OPERATIONS, 5],
  ]);
  expect(codes('# Delta: Handover\n\nNothing here.\n')).toEqual(['delta-empty', 'mislevelled-heading']);
});

test('text on a comment\'s closing line, or before a misplaced heading, counts; a comment alone does not', () => {
  expect(parseDelta('# Delta: Handover\n<!-- a\nb --> c\n## ADDED Constraints\n### Constraint: B\ny\n').textBeforeOperations).toBe(3);
  expect(parseDelta('# Delta: Handover\nWords.\n### Stray\n## ADDED Constraints\n### Constraint: B\ny\n').textBeforeOperations).toBe(2);
  expect(parseDelta('# Delta: Handover\n\n<!--\nA note.\n-->\n\n## ADDED Constraints\n### Constraint: B\ny\n').textBeforeOperations).toBeNull();
  expect(parseDelta('# Delta: Handover\n\n## ADDED Constraints\n### Constraint: B\ny\n').textBeforeOperations).toBeNull();
});

test('the delta template has no text before its first operation', () => {
  expect(parseDelta(deltaTemplate('cap')).textBeforeOperations).toBeNull();
});

test('text between the title and the first operation makes validate exit 1', () => {
  const root = project({
    'openintend/intents/cap/intent.md': STANDARD_OK,
    'openintend/changes/x/change.yaml': 'id: x\nrisk: standard\n',
    'openintend/changes/x/intents/cap/delta.md':
      '# Delta: cap\n\nThis delta adds a rule.\n\n## ADDED Constraints\n\n### Constraint: B\ny\n',
  });
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toMatch(/^openintend\/changes\/x\/intents\/cap\/delta\.md:3 error mislevelled-heading Text between/m);
}, 30_000);

test('a comment or blank lines before the first item are not reported', () => {
  expect(
    placements('# Delta: Handover\n\n## ADDED Constraints\n\n<!--\nA note.\n-->\n\n### Constraint: B\ny\n'),
  ).toEqual([]);
  expect(placements('# Delta: Handover\n\n## ADDED Constraints\n\n\n### Constraint: B\ny\n')).toEqual([]);
});

test('text inside an item, under REPLACED and under an unknown operation is not reported', () => {
  expect(
    placements('# Delta: Handover\n\n## ADDED Constraints\n\n### Constraint: B\ny\n\nMore of B.\n'),
  ).toEqual([]);
  expect(placements('# Delta: Handover\n\n## REPLACED Validation\n\nRun the suite.\n')).toEqual([]);
  expect(
    placements('# Delta: Handover\n## RENAMED Criteria\nStray.\n## ADDED Constraints\n### Constraint: B\ny\n'),
  ).toEqual([['delta-unknown-operation', 2]]);
});

test('text before the first item makes validate exit 1', () => {
  const root = project({
    'openintend/intents/cap/intent.md': STANDARD_OK,
    'openintend/changes/x/change.yaml': 'id: x\nrisk: standard\n',
    'openintend/changes/x/intents/cap/delta.md':
      '# Delta: cap\n\n## ADDED Constraints\n\nNever store passwords on disk.\n\n### Constraint: B\ny\n',
  });
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toMatch(
    /^openintend\/changes\/x\/intents\/cap\/delta\.md:5 error mislevelled-heading /m,
  );
}, 30_000);

test('the delta template is not reported for unplaced text', () => {
  expect(parseDelta(deltaTemplate('cap')).unplacedText).toEqual([]);
});

test('duplicate-item: one name twice among a target\'s operations, reported at the second', () => {
  const issues = checkDelta(
    parseDelta(
      '# Delta: Handover\n\n## MODIFIED Criteria\n\n### Criterion: First\nThe system SHALL do one, better.\n\n## REMOVED Criteria\n\n### Criterion: first\nGone.\n',
    ),
    CANONICAL,
  );
  expect(issues.map((i) => [i.code, i.line])).toEqual([['duplicate-item', 10]]);
  expect(issues[0].message).toContain('"first"');
});
