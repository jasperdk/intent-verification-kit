import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import {
  INTENT_SCHEMA,
  type IntentFile,
  isOldFormat,
  parseIntentFile,
  validateIntentFile,
} from '../../src/intent/intent-file.js';
import type { Issue, Risk } from '../../src/intent/types.js';

const read = (name: string) =>
  readFileSync(new URL(`../fixtures/${name}`, import.meta.url), 'utf8');

/** The example intent in the design of the change `intent-first`. */
const EXAMPLE = `# Shift handover

## Intent
Why this exists, the problem, and what success looks like for the people it serves.

## Domain Context
Terms and entities, in the project's own language.

## Outcomes

### Outcome: The next shift knows what is left
Someone coming on shift can see what still has to be done without asking anyone.

## Constraints

### Constraint: Read only
The handover never changes the task list.

## Out of Scope
What this deliberately does not do.

## Ethical Considerations
Who is affected, what harm could arise, whether this should exist.
`;

const validate = (markdown: string, risk: Risk) =>
  validateIntentFile(parseIntentFile(markdown), risk);
const pairs = (issues: Issue[]) => issues.map((i) => [i.code, i.line]);
const only = (markdown: string, risk: Risk, code: string) =>
  validate(markdown, risk).filter((i) => i.code === code);

const LOW_OK = '# T\n## Intent\nwhy\n## Constraints\n### Constraint: A\nx\n';
const STANDARD_OK = '# T\n## Intent\nwhy\n## Domain Context\nterms\n## Outcomes\n### Outcome: A\nx\n';

test('schema lists the six sections with outcome and constraint items', () => {
  expect(INTENT_SCHEMA.sections.map((s) => s.name)).toEqual([
    'Intent',
    'Domain Context',
    'Outcomes',
    'Constraints',
    // The two optional lists of a security promise (security-promise-lists).
    'What Is Protected',
    'What Is Not Protected',
    'Out of Scope',
    'Ethical Considerations',
  ]);
  expect(INTENT_SCHEMA.sections.filter((s) => s.item === undefined && /Protected$/.test(s.name))).toHaveLength(2);
  expect(INTENT_SCHEMA.sections.find((s) => s.name === 'Outcomes')?.item?.kind).toBe('Outcome');
  expect(INTENT_SCHEMA.sections.find((s) => s.name === 'Constraints')?.item?.kind).toBe(
    'Constraint',
  );
});

describe('the design example', () => {
  const file = parseIntentFile(EXAMPLE);

  test('parses to one outcome and one constraint', () => {
    expect(file.doc.title).toBe('Shift handover');
    expect(file.outcomes.map((o) => [o.name, o.line, o.endLine])).toEqual([
      ['The next shift knows what is left', 11, 12],
    ]);
    expect(file.outcomes[0].body).toBe(
      'Someone coming on shift can see what still has to be done without asking anyone.',
    );
    expect(file.constraints.map((c) => [c.name, c.body, c.line])).toEqual([
      ['Read only', 'The handover never changes the task list.', 16],
    ]);
  });

  test('is clean at every risk', () => {
    for (const risk of ['low', 'standard', 'high'] as const) {
      expect(validateIntentFile(file, risk)).toEqual([]);
    }
  });

  test('is not old format', () => {
    expect(isOldFormat(EXAMPLE)).toBe(false);
  });

  test('a hand-built file with only doc, outcomes and constraints validates', () => {
    const { doc, outcomes, constraints } = parseIntentFile(EXAMPLE);
    const built: IntentFile = { doc, outcomes, constraints };
    expect(validateIntentFile(built, 'high')).toEqual([]);
  });
});

describe('one test per issue code', () => {
  test('missing-title', () => {
    expect(pairs(validate('## Intent\nwhy\n## Constraints\n### Constraint: A\nx\n', 'low'))).toEqual(
      [['missing-title', undefined]],
    );
  });

  test('missing-element', () => {
    expect(pairs(validate('# T\n## Constraints\n### Constraint: A\nx\n', 'low'))).toEqual([
      ['missing-element', undefined],
    ]);
  });

  test('empty-element', () => {
    expect(
      pairs(validate('# T\n## Intent\n<!-- why -->\n## Constraints\n### Constraint: A\nx\n', 'low')),
    ).toEqual([['empty-element', 2]]);
  });

  test('duplicate-element', () => {
    expect(pairs(validate(`${LOW_OK}## Intent\nagain\n`, 'low'))).toEqual([
      ['duplicate-element', 2],
    ]);
  });

  test('duplicate-item for outcomes and for constraints', () => {
    const markdown = `${STANDARD_OK}### Outcome: a\ny\n## Constraints\n### Constraint: C\nx\n### Constraint: c\ny\n`;
    expect(pairs(validate(markdown, 'standard'))).toEqual([
      ['duplicate-item', 9],
      ['duplicate-item', 14],
    ]);
  });

  test('an outcome and a constraint may share a name', () => {
    const markdown = `${STANDARD_OK}## Constraints\n### Constraint: A\nx\n`;
    expect(validate(markdown, 'standard')).toEqual([]);
  });

  test('no-outcome at standard and high', () => {
    const markdown = '# T\n## Intent\nwhy\n## Domain Context\nterms\n## Outcomes\nprose only\n';
    expect(pairs(validate(markdown, 'standard'))).toEqual([['no-outcome', 6]]);
    expect(only(markdown, 'high', 'no-outcome').map((i) => i.line)).toEqual([6]);
    const noSection = '# T\n## Intent\nwhy\n## Domain Context\nterms\n';
    expect(pairs(validate(noSection, 'standard'))).toEqual([['no-outcome', undefined]]);
  });

  test('no-outcome-or-constraint at low', () => {
    expect(pairs(validate('# T\n## Intent\nwhy\n', 'low'))).toEqual([
      ['no-outcome-or-constraint', undefined],
    ]);
    expect(validate('# T\n## Intent\nwhy\n## Outcomes\n### Outcome: A\nx\n', 'low')).toEqual([]);
  });

  test('scenario-in-intent for a #### Scenario: heading', () => {
    const markdown = `${STANDARD_OK}#### Scenario: B\nsteps\n`;
    const issues = validate(markdown, 'standard');
    expect(pairs(issues)).toEqual([['scenario-in-intent', 9]]);
    expect(issues[0].level).toBe('error');
    expect(issues[0].message.endsWith('Scenarios belong in the spec.')).toBe(true);
  });

  test('a ## Scenario: heading is an unknown-heading warning, not scenario-in-intent', () => {
    const issues = validate(`${STANDARD_OK}## Scenario: Background\nprose\n`, 'standard');
    expect(pairs(issues)).toEqual([['unknown-heading', 9]]);
    expect(issues[0].level).toBe('warning');
  });

  test('scenario-in-intent for GIVEN, WHEN and THEN list lines', () => {
    const markdown = `${STANDARD_OK}- GIVEN a thing\n* WHEN it is used\n1. THEN it works\n`;
    const issues = validate(markdown, 'standard');
    expect(pairs(issues)).toEqual([
      ['scenario-in-intent', 9],
      ['scenario-in-intent', 10],
      ['scenario-in-intent', 11],
    ]);
    expect(issues.every((i) => i.message.endsWith('Scenarios belong in the spec.'))).toBe(true);
  });

  test('lower-case given/when/then and prose are not scenarios', () => {
    const markdown = `${STANDARD_OK}- when it rains the note still shows\nWHEN in prose is fine\n`;
    expect(validate(markdown, 'standard')).toEqual([]);
  });

  test('a WHEN line inside a fence is not scenario-in-intent', () => {
    const markdown = `${STANDARD_OK}\`\`\`\n- WHEN x\n#### Scenario: fenced\n\`\`\`\n~~~\n- THEN y\n~~~\n`;
    expect(validate(markdown, 'standard')).toEqual([]);
  });

  test('mislevelled-heading', () => {
    const markdown = `${STANDARD_OK}## Constraints\n#### Constraint: Deep\nx\n## Intent\n`;
    const issues = validate(
      '# T\n## Intent\nwhy\n## Domain Context\nterms\n## Outcomes\n### Outcome: A\nx\n#### Outcome: B\n## Constraints\n### Outcome: C\n### Constraint:\n',
      'standard',
    );
    expect(pairs(issues)).toEqual([
      ['mislevelled-heading', 9],
      ['mislevelled-heading', 11],
      ['mislevelled-heading', 12],
    ]);
    expect(only(markdown, 'standard', 'mislevelled-heading').map((i) => i.line)).toEqual([10]);
  });

  test('unknown-heading is a warning', () => {
    const issues = validate(`${LOW_OK}## Success Criteria\nold\n`, 'low');
    expect(pairs(issues)).toEqual([['unknown-heading', 7]]);
    expect(issues[0].level).toBe('warning');
  });

  test('issues are sorted by line, then code', () => {
    const issues = validate('## Intent\n\n## Outcomes\n- WHEN x\n## Extra\n', 'standard');
    expect(pairs(issues)).toEqual([
      ['missing-element', undefined],
      ['missing-title', undefined],
      ['empty-element', 1],
      ['no-outcome', 3],
      ['scenario-in-intent', 4],
      ['unknown-heading', 5],
    ]);
  });
});

describe('required elements per risk', () => {
  test('low with only ## Intent and one constraint has no errors', () => {
    expect(validate(LOW_OK, 'low')).toEqual([]);
  });

  test('low does not require Domain Context or Outcomes', () => {
    expect(only(LOW_OK, 'low', 'missing-element')).toEqual([]);
  });

  test('standard without Domain Context is missing-element', () => {
    const markdown = '# T\n## Intent\nwhy\n## Outcomes\n### Outcome: A\nx\n';
    const issues = validate(markdown, 'standard');
    expect(pairs(issues)).toEqual([['missing-element', undefined]]);
    expect(issues[0].message).toContain('Domain Context');
  });

  test('standard does not require Constraints, Out of Scope or Ethical Considerations', () => {
    expect(validate(STANDARD_OK, 'standard')).toEqual([]);
  });

  test('high with an empty Out of Scope is empty-element', () => {
    const markdown = EXAMPLE.replace('What this deliberately does not do.', '<!-- later -->');
    expect(pairs(validate(markdown, 'high'))).toEqual([['empty-element', 19]]);
  });

  test('an element that is not required may be empty', () => {
    expect(validate(`${LOW_OK}## Domain Context\n<!-- later -->\n`, 'low')).toEqual([]);
  });

  test('an ordinary sub-heading is not reported', () => {
    expect(validate(LOW_OK.replace('why\n', 'why\n### In short\nbecause\n#### Detail\nmore\n'), 'low')).toEqual([]);
  });

  test('high requires all six', () => {
    const issues = validate(STANDARD_OK, 'high');
    expect(issues.map((i) => i.code)).toEqual(['missing-element', 'missing-element', 'missing-element']);
    expect(issues.map((i) => i.message).join(' ')).toMatch(
      /Constraints.*Out of Scope.*Ethical Considerations/,
    );
  });
});

describe('isOldFormat', () => {
  test('true for the old-format fixture', () => {
    expect(isOldFormat(read('complete.md'))).toBe(true);
  });

  test('true for ## Validation alone, in any case', () => {
    expect(isOldFormat('# T\n## validation\nx\n')).toBe(true);
  });

  test('false when the old heading is only inside a fence or at another level', () => {
    expect(isOldFormat('# T\n```\n## Success Criteria\n```\n### Validation\n')).toBe(false);
  });

  test('CRLF', () => {
    expect(isOldFormat('# T\r\n## Success Criteria\r\n')).toBe(true);
  });
});

describe('names with commas', () => {
  test('a comma in a name adds no issue at any risk', () => {
    const intent = (o: string, c: string) =>
      EXAMPLE.replace('The next shift knows what is left', o).replace('Read only', c);
    for (const risk of ['low', 'standard', 'high'] as const) {
      const plain = validate(intent('A reason is picked not composed', 'Gates verify and archive are unchanged'), risk);
      const commas = validate(intent('A reason is picked, not composed', 'Gates, verify and archive are unchanged'), risk);
      expect(commas).toEqual(plain);
    }
  });
});
