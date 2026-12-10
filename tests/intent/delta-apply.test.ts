import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { applyDelta, parseDelta } from '../../src/intent/delta.js';
import { parseIntent } from '../../src/intent/parse.js';
import { validateIntent } from '../../src/intent/validate.js';

const CANONICAL = `# Handover

## Intent

Why it exists.

## Domain Context

Who uses it.

## Success Criteria

### Criterion: First
The system SHALL do one.

#### Scenario: One
- GIVEN a WHEN b THEN c

### Criterion: Second
The system SHALL do two.

#### Scenario: Two
- GIVEN a WHEN b THEN c

### Criterion: Third
The system SHALL do three.

#### Scenario: Three
- GIVEN a WHEN b THEN c

## Validation

Run the tests.

## Constraints

### Constraint: Node
Runs on Node 26 or later.

### Constraint: Offline
Needs no network.

## Ethical Considerations

None beyond the usual.
`;

const apply = (canonical: string, delta: string) => applyDelta(canonical, parseDelta(delta));
const lines = (text: string) => text.split(/(?<=\n)/);

/**
 * Every canonical line outside the given 1-based inclusive ranges appears in
 * `after`, in order and byte-identical (line endings included).
 */
function untouched(before: string, after: string, ranges: Array<[number, number]> = []) {
  const kept = lines(before).filter(
    (_, i) => !ranges.some(([from, to]) => i + 1 >= from && i + 1 <= to),
  );
  const result = lines(after);
  let at = 0;
  for (const line of kept) {
    while (at < result.length && result[at] !== line) at++;
    expect(at, `line ${JSON.stringify(line)} is missing or out of order`).toBeLessThan(
      result.length,
    );
    at++;
  }
}

const criteria = (text: string) => parseIntent(text).criteria.map((c) => c.name);
const constraints = (text: string) => parseIntent(text).constraints.map((c) => c.name);
const rangeOf = (name: string, text = CANONICAL): [number, number] => {
  const doc = parseIntent(text);
  const item = [...doc.criteria, ...doc.constraints].find((i) => i.name === name)!;
  return [item.line, item.endLine];
};

test('adds a criterion after the last one', () => {
  const result = apply(
    CANONICAL,
    `# Delta: handover

## ADDED Criteria

### Criterion: New
The system SHALL do something new.

#### Scenario: Fresh
- GIVEN x WHEN y THEN z
`,
  );
  expect(criteria(result)).toEqual(['First', 'Second', 'Third', 'New']);
  expect(parseIntent(result).criteria[3].scenarios.map((s) => s.name)).toEqual(['Fresh']);
  untouched(CANONICAL, result);
  expect(result).not.toMatch(/\n\n\n/);
});

test('modifies the second criterion and leaves the others byte-identical', () => {
  const result = apply(
    CANONICAL,
    `# Delta: handover

## MODIFIED Criteria

### Criterion: Second
The system SHALL do two, better.

#### Scenario: Two again
- GIVEN d WHEN e THEN f
`,
  );
  const doc = parseIntent(result);
  expect(criteria(result)).toEqual(['First', 'Second', 'Third']);
  expect(doc.criteria[1].body).toBe('The system SHALL do two, better.');
  expect(doc.criteria[1].scenarios.map((s) => s.name)).toEqual(['Two again']);
  untouched(CANONICAL, result, [rangeOf('Second')]);
});

test('removes a criterion without leaving a double blank line', () => {
  const result = apply(
    CANONICAL,
    `# Delta: handover

## REMOVED Criteria

### Criterion: Second
No longer needed.
`,
  );
  expect(criteria(result)).toEqual(['First', 'Third']);
  expect(CANONICAL).not.toMatch(/\n\n\n/);
  expect(result).not.toMatch(/\n\n\n/);
  untouched(CANONICAL, result, [[rangeOf('Second')[0], rangeOf('Second')[1] + 1]]);
});

test('removes the last criterion of an element and the last item of the file', () => {
  const last = apply(
    CANONICAL,
    `# Delta: handover

## REMOVED Criteria

### Criterion: Third
Gone.
`,
  );
  expect(criteria(last)).toEqual(['First', 'Second']);
  expect(last).not.toMatch(/\n\n\n/);
  expect(last).toContain('- GIVEN a WHEN b THEN c\n\n## Validation');

  // The separator before the final item is whitespace-only: it survives byte for byte.
  for (const eol of ['\n', '\r\n']) {
    const prefix = `# T${eol}${eol}## Constraints${eol}${eol}### Constraint: A${eol}Keep.${eol}  ${eol}`;
    const atEnd = `${prefix}### Constraint: B${eol}Drop.${eol}`;
    const result = apply(atEnd, `## REMOVED Constraints\n\n### Constraint: B\nGone.\n`);
    expect(result).toBe(prefix);
  }
});

test('adds, modifies and removes a constraint', () => {
  const added = apply(
    CANONICAL,
    `## ADDED Constraints\n\n### Constraint: Small\nStays small.\n`,
  );
  expect(constraints(added)).toEqual(['Node', 'Offline', 'Small']);
  untouched(CANONICAL, added);

  const modified = apply(
    CANONICAL,
    `## MODIFIED Constraints\n\n### Constraint: Node\nRuns on Node 28 or later.\n`,
  );
  expect(constraints(modified)).toEqual(['Node', 'Offline']);
  expect(parseIntent(modified).constraints[0].body).toBe('Runs on Node 28 or later.');
  untouched(CANONICAL, modified, [rangeOf('Node')]);

  const removed = apply(
    CANONICAL,
    `## REMOVED Constraints\n\n### Constraint: Node\nNot a concern any more.\n`,
  );
  expect(constraints(removed)).toEqual(['Offline']);
  expect(removed).not.toMatch(/\n\n\n/);
  untouched(CANONICAL, removed, [[rangeOf('Node')[0], rangeOf('Node')[1] + 1]]);
});

test.each(['Intent', 'Domain Context', 'Validation', 'Ethical Considerations'] as const)(
  'replaces %s and keeps its heading',
  (element) => {
    const result = apply(
      CANONICAL,
      `# Delta: handover\n\n## REPLACED ${element}\n\nThe new text\nover two lines.\n`,
    );
    const before = parseIntent(CANONICAL).elements[element]!;
    const after = parseIntent(result).elements[element]!;
    expect(after.body).toBe('The new text\nover two lines.');
    expect(lines(result)[after.line - 1]).toBe(`## ${element}\n`);
    untouched(CANONICAL, result, [[before.line + 1, before.endLine]]);
    expect(result).not.toMatch(/\n\n\n/);
  },
);

test('several operations in one delta', () => {
  const canonical = `# Handover

## Intent

Why.

## Success Criteria

### Criterion: Kept
The system SHALL keep.

#### Scenario: K
- GIVEN a WHEN b THEN c

### Criterion: Old
The system SHALL be old.

#### Scenario: O
- GIVEN a WHEN b THEN c

## Validation

old validation

## Constraints

### Constraint: Old rule
Was a rule.

### Constraint: Stays
Still a rule.
`;
  const result = apply(
    canonical,
    `# Delta: handover

## ADDED Criteria

### Criterion: New
The system SHALL be new.

#### Scenario: N
- GIVEN a WHEN b THEN c

## MODIFIED Criteria

### Criterion: old
The system SHALL be renewed.

#### Scenario: O
- GIVEN a WHEN b THEN d

## REMOVED Constraints

### Constraint: Old rule
Superseded.

## REPLACED Validation

new validation
`,
  );
  const doc = parseIntent(result);
  expect(doc.criteria.map((c) => c.name)).toEqual(['Kept', 'old', 'New']);
  expect(doc.constraints.map((c) => c.name)).toEqual(['Stays']);
  expect(doc.elements.Validation?.body).toBe('new validation');
  expect(result).not.toMatch(/\n\n\n/);
});

test('an addition to an element the canonical lacks appends the element', () => {
  const canonical = CANONICAL.slice(0, CANONICAL.indexOf('## Constraints')).replace(
    /\n+$/,
    '\n',
  );
  const result = apply(canonical, `## ADDED Constraints\n\n### Constraint: Small\nStays small.\n`);
  expect(result.endsWith('## Constraints\n\n### Constraint: Small\nStays small.\n')).toBe(true);
  expect(constraints(result)).toEqual(['Small']);
  untouched(canonical, result);
  expect(result).not.toMatch(/\n\n\n/);
});

test('a replaced element the canonical lacks is appended', () => {
  const canonical = `# T\n\n## Intent\n\nWhy.\n`;
  const result = apply(canonical, `## REPLACED Validation\n\nCheck it.\n`);
  expect(result).toBe(`# T\n\n## Intent\n\nWhy.\n\n## Validation\n\nCheck it.\n`);
});

test('a canonical without a trailing newline gets one when an item is appended at its end', () => {
  const canonical = `# T\n\n## Success Criteria\n\n### Criterion: A\nThe system SHALL a.`;
  const result = apply(
    canonical,
    `## ADDED Criteria\n\n### Criterion: B\nThe system SHALL b.\n`,
  );
  expect(result.endsWith('\n')).toBe(true);
  expect(criteria(result)).toEqual(['A', 'B']);
  expect(result).toBe(
    `# T\n\n## Success Criteria\n\n### Criterion: A\nThe system SHALL a.\n\n### Criterion: B\nThe system SHALL b.\n`,
  );
});

test('CRLF canonical with an LF delta keeps CRLF throughout', () => {
  const crlf = CANONICAL.replace(/\n/g, '\r\n');
  const result = apply(
    crlf,
    `## MODIFIED Criteria\n\n### Criterion: Second\nThe system SHALL do two, better.\n\n#### Scenario: Two\n- GIVEN a WHEN b THEN c\n`,
  );
  expect(result.includes('\n') && !/[^\r]\n/.test(result)).toBe(true);
  expect(parseIntent(result).criteria[1].body).toBe('The system SHALL do two, better.');
  untouched(crlf, result, [rangeOf('Second', crlf)]);
});

test("the repository's governed-workflow intent with a one-criterion delta validates", () => {
  // As archived: the canonical text is no longer in the old format.
  const canonical = readFileSync(
    new URL('../../openintend/changes/archive/2026-12-07-deltas-and-authoring/intents/governed-workflow/intent.md', import.meta.url),
    'utf8',
  );
  const result = apply(
    canonical,
    `# Delta: governed-workflow

## ADDED Criteria

### Criterion: Deltas are applied in place
Applying a delta SHALL change only the lines of the items it names.

#### Scenario: One criterion added
- GIVEN a canonical intent
- WHEN a delta adds one criterion
- THEN every other line is unchanged
`,
  );
  const errors = validateIntent(parseIntent(result), 'high').filter((i) => i.level === 'error');
  expect(errors).toEqual([]);
  expect(criteria(result).at(-1)).toBe('Deltas are applied in place');
  expect(criteria(result).length).toBe(criteria(canonical).length + 1);
  untouched(canonical, result);
});

test('a delta that does not fit leaves the canonical text unchanged', () => {
  const result = apply(
    CANONICAL,
    `## MODIFIED Criteria\n\n### Criterion: Nope\nThe system SHALL nothing.\n`,
  );
  expect(result).toBe(CANONICAL);
});

test('operations that do not fit are skipped, the rest applied', () => {
  const result = apply(
    CANONICAL,
    `## ADDED Criteria

### Criterion: first
Already there.

### Criterion: Fourth
The system SHALL do four.

## REPLACED Constraints

Not allowed.

## MODIFIED Criteria

### Criterion: Second
Twice, first wins.

## REMOVED Criteria

### Criterion: Second
Twice, skipped.
`,
  );
  expect(criteria(result)).toEqual(['First', 'Second', 'Third', 'Fourth']);
  expect(parseIntent(result).criteria[1].body).toBe('Twice, first wins.');
  expect(constraints(result)).toEqual(['Node', 'Offline']);
});

test('an item followed by a fenced block containing headings is replaced whole', () => {
  const canonical = `# T

## Success Criteria

### Criterion: A
The system SHALL a.

\`\`\`markdown
## Not a heading
### Criterion: Not an item
\`\`\`

### Criterion: B
The system SHALL b.
`;
  const result = apply(canonical, `## MODIFIED Criteria\n\n### Criterion: A\nThe system SHALL a, now.\n`);
  expect(result).toBe(`# T

## Success Criteria

### Criterion: A
The system SHALL a, now.

### Criterion: B
The system SHALL b.
`);
});

test('removing the last two items of the file keeps everything before them', () => {
  const prefix = `# T\n\n## Constraints\n\n### Constraint: A\nKeep.\n\n`;
  const canonical = `${prefix}### Constraint: B\nDrop.\n\n### Constraint: C\nDrop.\n`;
  const result = apply(
    canonical,
    `## REMOVED Constraints\n\n### Constraint: B\nGone.\n\n### Constraint: C\nGone.\n`,
  );
  expect(result).toBe(prefix);
});

describe('removing every item of an element and adding one', () => {
  const delta = `# Delta: H

## REMOVED Constraints

### Constraint: Old
Wrong.

## ADDED Constraints

### Constraint: New
Right.
`;

  test('the element last in the file ends in one newline (LF)', () => {
    expect(apply('# H\n\n## Intent\nWhy.\n\n## Constraints\n\n### Constraint: Old\nX.\n', delta)).toBe(
      '# H\n\n## Intent\nWhy.\n\n## Constraints\n\n### Constraint: New\nRight.\n',
    );
  });

  test('the element last in the file ends in one newline (CRLF)', () => {
    const crlf = (t: string) => t.replace(/\n/g, '\r\n');
    expect(apply(crlf('# H\n\n## Intent\nWhy.\n\n## Constraints\n\n### Constraint: Old\nX.\n'), delta)).toBe(
      crlf('# H\n\n## Intent\nWhy.\n\n## Constraints\n\n### Constraint: New\nRight.\n'),
    );
  });

  test('with several items and trailing blank lines at the end of the file', () => {
    expect(
      apply(
        '# H\n\n## Constraints\n\nText.\n\n### Constraint: Old\nX.\n\n### Constraint: Other\nY.\n\n\n',
        delta.replace('## ADDED', '### Constraint: Other\nGone.\n\n## ADDED'),
      ),
    ).toBe('# H\n\n## Constraints\n\nText.\n\n### Constraint: New\nRight.\n');
  });

  test('an element after it keeps its blank line before it', () => {
    expect(
      apply('# H\n\n## Constraints\n\n### Constraint: Old\nX.\n\n## Ethical Considerations\n\nNone.\n', delta),
    ).toBe('# H\n\n## Constraints\n\n### Constraint: New\nRight.\n\n## Ethical Considerations\n\nNone.\n');
  });
});

test('replacing the last line of a file without a final newline adds none', () => {
  expect(apply(`# T\n\n## Validation\nold`, `## REPLACED Validation\n\nnew\n`)).toBe(
    `# T\n\n## Validation\nnew`,
  );
  expect(
    apply(
      `# T\r\n\r\n## Constraints\r\n\r\n### Constraint: A\r\nOld.`,
      `## MODIFIED Constraints\n\n### Constraint: A\nNew.\n`,
    ),
  ).toBe(`# T\r\n\r\n## Constraints\r\n\r\n### Constraint: A\r\nNew.`);
});

test('a very large replacement body does not throw', () => {
  const body = Array.from({ length: 300_000 }, (_, i) => `line ${i}`).join('\n');
  const existing = apply(CANONICAL, `## REPLACED Validation\n\n${body}\n`);
  expect(parseIntent(existing).elements.Validation?.body).toBe(body);
  const added = apply(`# T\n\n## Intent\n\nWhy.\n`, `## REPLACED Validation\n\n${body}\n`);
  expect(added).toBe(`# T\n\n## Intent\n\nWhy.\n\n## Validation\n\n${body}\n`);
});
