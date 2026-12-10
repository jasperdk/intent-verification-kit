import { describe, expect, test } from 'vitest';
import { parseIntentFile } from '../../src/intent/intent-file.js';
import { splitServes } from '../../src/intent/serves.js';
import { commands, parseSpec, SPEC_SCHEMA, validateSpec } from '../../src/intent/spec-file.js';
import type { Issue, Risk } from '../../src/intent/types.js';

/** The example intent in the design of the change `intent-first`. */
const INTENT = parseIntentFile(`# Shift handover

## Intent
Why this exists.

## Domain Context
Terms.

## Outcomes

### Outcome: The next shift knows what is left
Someone coming on shift can see what still has to be done without asking anyone.

## Constraints

### Constraint: Read only
The handover never changes the task list.
`);

/** The example spec in the design of the change `intent-first`. */
const EXAMPLE = `# Spec: shift-handover

## Criteria

### Criterion: The note lists outstanding tasks
Serves: The next shift knows what is left
The handover SHALL list the title of every task that is not done.

#### Scenario: One task done, one open
- GIVEN two tasks, one of them done
- WHEN the handover is printed
- THEN only the open task's title appears
- CHECK: \`npx vitest run tests/handover.test.ts -t "one done, one open"\`

## Constraint Checks

### Constraint: Read only
- CHECK: \`npx vitest run tests/handover.test.ts -t "does not write"\`

## Assumptions

### Assumption: Cancelled tasks count as done
The intent does not mention cancelled tasks. They are left off the note because
nobody has to act on them.
`;

const validate = (markdown: string, risk: Risk = 'standard') =>
  validateSpec(parseSpec(markdown), INTENT, risk);

const only = (issues: Issue[], code: string) => issues.filter((i) => i.code === code);

/** A valid spec with one criterion whose scenario is `scenario`. */
const withScenario = (scenario: string) => `# Spec: x

## Criteria

### Criterion: Lists
Serves: The next shift knows what is left, Read only
It SHALL list.

#### Scenario: One
${scenario}
`;

describe('parseSpec', () => {
  test('the schema', () => {
    expect(SPEC_SCHEMA.titlePrefix).toBe('Spec:');
    expect(SPEC_SCHEMA.sections.map((s) => s.name)).toEqual([
      'Criteria',
      'Constraint Checks',
      'Assumptions',
    ]);
  });

  test("the design's example", () => {
    const spec = parseSpec(EXAMPLE);
    expect(spec.criteria).toHaveLength(1);
    const [criterion] = spec.criteria;
    expect(criterion.name).toBe('The note lists outstanding tasks');
    expect(splitServes(criterion.servesText)).toEqual(['The next shift knows what is left']);
    expect(criterion.servesLine).toBe(6);
    expect(criterion.line).toBe(5);
    expect(criterion.endLine).toBe(13);
    expect(criterion.body).toContain('SHALL');
    expect(criterion.scenarios).toHaveLength(1);
    const [scenario] = criterion.scenarios;
    expect(scenario.name).toBe('One task done, one open');
    expect(scenario.line).toBe(9);
    expect(scenario.endLine).toBe(13);
    expect(scenario.checks).toEqual([
      { line: 13, command: 'npx vitest run tests/handover.test.ts -t "one done, one open"' },
    ]);
    expect(spec.constraintChecks).toHaveLength(1);
    expect(spec.constraintChecks[0].name).toBe('Read only');
    expect(spec.constraintChecks[0].checks).toEqual([
      { line: 18, command: 'npx vitest run tests/handover.test.ts -t "does not write"' },
    ]);
    expect(spec.assumptions.map((a) => a.name)).toEqual(['Cancelled tasks count as done']);
  });

  test("the design's example is valid", () => {
    expect(validate(EXAMPLE)).toEqual([]);
  });

  test('Serves: a name in double quotes keeps its commas', () => {
    const spec = parseSpec(
      `# Spec: x\n\n## Criteria\n\n### Criterion: A\nServes: "A reason is picked, not composed", b , "c, d",e\n`,
    );
    expect(splitServes(spec.criteria[0].servesText)).toEqual(['A reason is picked, not composed', 'b', 'c, d', 'e']);
    // A quote that is never closed, or inside a name, is part of the name as before.
    const odd = parseSpec(`# Spec: x\n\n## Criteria\n\n### Criterion: A\nServes: say "hi", "open, b\n`);
    expect(splitServes(odd.criteria[0].servesText)).toEqual(['say "hi"', '"open', 'b']);
  });

  test('Serves: names are split on commas and trimmed', () => {
    const spec = parseSpec(`# Spec: x\n\n## Criteria\n\n### Criterion: A\nserves: a, B ,c\n`);
    expect(splitServes(spec.criteria[0].servesText)).toEqual(['a', 'B', 'c']);
    expect(spec.criteria[0].servesLine).toBe(6);
  });

  test('a criterion without Serves: has no names and no line', () => {
    const spec = parseSpec(`# Spec: x\n\n## Criteria\n\n### Criterion: A\nIt SHALL.\n`);
    expect(splitServes(spec.criteria[0].servesText)).toEqual([]);
    expect(spec.criteria[0].servesLine).toBeNull();
  });

  test('the three shapes of a CHECK line, in any case', () => {
    const spec = parseSpec(
      withScenario(
        [
          '- WHEN x',
          '- THEN y',
          '- CHECK: `npm test`',
          '* check: none (needs a person)',
          '- Check: npm test',
          '- CHECK: `a` `b`',
          '- CHECK: none',
        ].join('\n'),
      ),
    );
    expect(spec.criteria[0].scenarios[0].checks).toEqual([
      { line: 12, command: 'npm test' },
      { line: 13, none: 'needs a person' },
      { line: 14, malformed: 'npm test' },
      { line: 15, malformed: '`a` `b`' },
      { line: 16, malformed: 'none' },
    ]);
  });

  test('a CHECK line inside a fence is ignored', () => {
    const spec = parseSpec(
      withScenario(
        ['- WHEN x', '- THEN y', '```', '- CHECK: `rm -rf /`', '```', '- CHECK: `ok`'].join('\n'),
      ),
    );
    expect(spec.criteria[0].scenarios[0].checks).toEqual([{ line: 15, command: 'ok' }]);
  });

  test('CRLF input gives the same checks', () => {
    const spec = parseSpec(EXAMPLE.replace(/\n/g, '\r\n'));
    expect(spec.criteria[0].scenarios[0].checks[0].line).toBe(13);
    expect(spec.criteria[0].servesLine).toBe(6);
  });
});

describe('validateSpec', () => {
  test('missing-title: no title', () => {
    const issues = validate(EXAMPLE.replace('# Spec: shift-handover\n', '\n'));
    expect(only(issues, 'missing-title')).toEqual([
      expect.objectContaining({ level: 'error', code: 'missing-title' }),
    ]);
    expect(only(issues, 'missing-title')[0].line).toBeUndefined();
  });

  test('missing-title: a title without Spec:', () => {
    const issues = validate(EXAMPLE.replace('# Spec: shift-handover', '# Shift handover'));
    expect(only(issues, 'missing-title')).toEqual([
      expect.objectContaining({ level: 'error', line: 1 }),
    ]);
  });

  test('a title starting with spec: in lower case is accepted', () => {
    expect(only(validate(EXAMPLE.replace('# Spec:', '# spec:')), 'missing-title')).toEqual([]);
  });

  test('criterion-without-serves: no Serves line', () => {
    const issues = validate(EXAMPLE.replace('Serves: The next shift knows what is left\n', ''));
    expect(only(issues, 'criterion-without-serves')).toEqual([
      expect.objectContaining({ level: 'error', line: 5 }),
    ]);
  });

  test('criterion-without-serves: a Serves line that names nothing', () => {
    const issues = validate(
      EXAMPLE.replace('Serves: The next shift knows what is left', 'Serves: , '),
    );
    expect(only(issues, 'criterion-without-serves')).toEqual([
      expect.objectContaining({ level: 'error', line: 6 }),
    ]);
  });

  test('unknown-serves', () => {
    const issues = validate(
      EXAMPLE.replace(
        'Serves: The next shift knows what is left',
        'Serves: The next shift knows what is left, Fast',
      ),
    );
    expect(only(issues, 'unknown-serves')).toEqual([
      expect.objectContaining({
        level: 'error',
        line: 6,
        message: expect.stringContaining('"Fast"'),
      }),
    ]);
  });

  test('served names match outcomes and constraints without regard to case', () => {
    const issues = validate(
      EXAMPLE.replace(
        'Serves: The next shift knows what is left',
        'Serves: THE NEXT SHIFT knows what is left, read ONLY',
      ),
    );
    expect(issues).toEqual([]);
  });

  test('outcome-not-served at standard and high, at line 1 with its name', () => {
    const markdown = EXAMPLE.replace(
      'Serves: The next shift knows what is left',
      'Serves: Read only',
    );
    for (const risk of ['standard', 'high'] as const) {
      expect(only(validate(markdown, risk), 'outcome-not-served')).toEqual([
        expect.objectContaining({
          level: 'error',
          line: 1,
          message: expect.stringContaining('"The next shift knows what is left"'),
        }),
      ]);
    }
  });

  test('at low an unserved outcome is not an error', () => {
    const markdown = EXAMPLE.replace(
      'Serves: The next shift knows what is left',
      'Serves: Read only',
    );
    expect(validate(markdown, 'low')).toEqual([]);
  });

  test('criterion-without-scenario', () => {
    const markdown = `# Spec: x

## Criteria

### Criterion: Lists
Serves: The next shift knows what is left
It SHALL list.

## Constraint Checks

### Constraint: Read only
- CHECK: none (cannot be run)
`;
    expect(only(validate(markdown), 'criterion-without-scenario')).toEqual([
      expect.objectContaining({ level: 'error', line: 5 }),
    ]);
  });

  test('scenario-not-testable', () => {
    const issues = validate(withScenario('- GIVEN x\n- THEN y\n- CHECK: `npm test`'));
    expect(only(issues, 'scenario-not-testable')).toEqual([
      expect.objectContaining({ level: 'error', line: 9 }),
    ]);
    expect(
      validate(withScenario('- GIVEN x\n- WHEN z\n- CHECK: `npm test`')).map((i) => i.code),
    ).toEqual(['scenario-not-testable']);
  });

  test('scenario-without-check', () => {
    const issues = validate(withScenario('- WHEN x\n- THEN y'));
    expect(issues).toEqual([
      expect.objectContaining({ level: 'error', code: 'scenario-without-check', line: 9 }),
    ]);
  });

  test('scenario-check-none, at the check line', () => {
    const issues = validate(withScenario('- WHEN x\n- THEN y\n- CHECK: none (by eye)'));
    expect(issues).toEqual([
      expect.objectContaining({ level: 'error', code: 'scenario-check-none', line: 12 }),
    ]);
  });

  test('check-malformed, in a scenario and under Constraint Checks', () => {
    const issues = validate(
      EXAMPLE.replace(
        '- CHECK: `npx vitest run tests/handover.test.ts -t "one done, one open"`',
        '- CHECK: npm test',
      ).replace(
        '- CHECK: `npx vitest run tests/handover.test.ts -t "does not write"`',
        '- CHECK: none',
      ),
    );
    expect(only(issues, 'check-malformed')).toEqual([
      expect.objectContaining({ level: 'error', line: 13 }),
      expect.objectContaining({ level: 'error', line: 18 }),
    ]);
  });

  test('a malformed check is not also reported as a scenario without a check', () => {
    const issues = validate(withScenario('- WHEN x\n- THEN y\n- CHECK: npm test'));
    expect(issues.map((i) => i.code)).toEqual(['check-malformed']);
  });

  test('constraint-not-covered, at line 1 with its name', () => {
    const markdown = EXAMPLE.slice(0, EXAMPLE.indexOf('## Constraint Checks'));
    expect(validate(markdown)).toEqual([
      expect.objectContaining({
        level: 'error',
        code: 'constraint-not-covered',
        line: 1,
        message: expect.stringContaining('"Read only"'),
      }),
    ]);
  });

  test('a constraint served by a criterion needs no constraint check', () => {
    expect(validate(withScenario('- WHEN x\n- THEN y\n- CHECK: `npm test`'))).toEqual([]);
  });

  test('a constraint check matches the intent without regard to case', () => {
    expect(
      validate(EXAMPLE.replace('### Constraint: Read only', '### Constraint: READ ONLY')),
    ).toEqual([]);
  });

  test('unknown-constraint', () => {
    const issues = validate(
      `${EXAMPLE}\n## Constraint Checks\n\n### Constraint: Fast\n- CHECK: \`npm test\`\n`,
    );
    expect(only(issues, 'unknown-constraint')).toEqual([
      expect.objectContaining({
        level: 'error',
        line: 28,
        message: expect.stringContaining('"Fast"'),
      }),
    ]);
  });

  test('constraint-without-check', () => {
    const issues = validate(
      EXAMPLE.replace(
        '- CHECK: `npx vitest run tests/handover.test.ts -t "does not write"`',
        'Nothing here.',
      ),
    );
    expect(issues).toEqual([
      expect.objectContaining({ level: 'error', code: 'constraint-without-check', line: 17 }),
    ]);
  });

  test('a constraint check of none with an empty reason is check-malformed', () => {
    const markdown = EXAMPLE.replace(
      '- CHECK: `npx vitest run tests/handover.test.ts -t "does not write"`',
      '- CHECK: none (   )',
    );
    expect(parseSpec(markdown).constraintChecks[0].checks).toEqual([
      { line: 18, malformed: 'none (   )' },
    ]);
    expect(validate(markdown)).toEqual([
      expect.objectContaining({ level: 'error', code: 'check-malformed', line: 18 }),
    ]);
  });

  test('a constraint check of none (reason) is accepted', () => {
    const issues = validate(
      EXAMPLE.replace(
        '- CHECK: `npx vitest run tests/handover.test.ts -t "does not write"`',
        '- CHECK: none (read by a person)',
      ),
    );
    expect(issues).toEqual([]);
  });

  test('duplicate-item: two criteria, without regard to case', () => {
    const issues = validate(
      `${EXAMPLE}\n## Criteria\n\n### Criterion: THE NOTE lists outstanding tasks\nServes: Read only\nIt SHALL.\n\n#### Scenario: S\n- WHEN a\n- THEN b\n- CHECK: \`x\`\n`,
    );
    expect(only(issues, 'duplicate-item')).toEqual([
      expect.objectContaining({ level: 'error', line: 28 }),
    ]);
  });

  test('duplicate-item: two scenarios of one criterion', () => {
    const issues = validate(
      withScenario(
        '- WHEN x\n- THEN y\n- CHECK: `a`\n\n#### Scenario: ONE\n- WHEN x\n- THEN y\n- CHECK: `b`',
      ),
    );
    expect(issues).toEqual([
      expect.objectContaining({ level: 'error', code: 'duplicate-item', line: 14 }),
    ]);
  });

  test('scenarios of different criteria may share a name', () => {
    const markdown = `${withScenario('- WHEN x\n- THEN y\n- CHECK: `a`')}
### Criterion: Other
Serves: Read only
It MUST.

#### Scenario: One
- WHEN x
- THEN y
- CHECK: \`b\`
`;
    expect(validate(markdown)).toEqual([]);
  });

  test('duplicate-item: two constraint checks', () => {
    const issues = validate(
      `${EXAMPLE}\n## Constraint Checks\n\n### Constraint: read only\n- CHECK: \`x\`\n`,
    );
    expect(only(issues, 'duplicate-item')).toEqual([
      expect.objectContaining({ level: 'error', line: 28 }),
    ]);
  });

  test('duplicate-item: two assumptions', () => {
    const issues = validate(`${EXAMPLE}\n### Assumption: Cancelled TASKS count as done\nAgain.\n`);
    expect(only(issues, 'duplicate-item')).toEqual([
      expect.objectContaining({ level: 'error', line: 26 }),
    ]);
  });

  test('criterion-not-normative is a warning', () => {
    const issues = validate(EXAMPLE.replace('The handover SHALL list', 'The handover lists'));
    expect(issues).toEqual([
      expect.objectContaining({ level: 'warning', code: 'criterion-not-normative', line: 5 }),
    ]);
  });

  test('issues are sorted by line, then code', () => {
    const issues = validate(`# Other

## Criteria

### Criterion: A
It does.

### Criterion: B
Serves: Nothing
It SHALL.
`);
    expect(issues.map((i) => [i.line, i.code])).toEqual([
      [1, 'constraint-not-covered'],
      [1, 'missing-title'],
      [1, 'outcome-not-served'],
      [5, 'criterion-not-normative'],
      [5, 'criterion-without-scenario'],
      [5, 'criterion-without-serves'],
      [8, 'criterion-without-scenario'],
      [9, 'unknown-serves'],
    ]);
  });
});

describe('commands', () => {
  test('each command once, in first-seen order, scenarios and constraint checks alike', () => {
    const markdown = `${withScenario('- WHEN x\n- THEN y\n- CHECK: `b`\n- CHECK: `a`\n- CHECK: none (x)\n- CHECK: oops')}
#### Scenario: Two
- WHEN x
- THEN y
- CHECK: \`a\`
- CHECK: \`c\`

## Constraint Checks

### Constraint: Read only
- CHECK: \`b\`
- CHECK: \`d\`
`;
    expect(commands(parseSpec(markdown))).toEqual(['b', 'a', 'c', 'd']);
  });

  test('in source order when Constraint Checks comes before Criteria', () => {
    const markdown = `# Spec: x

## Constraint Checks

### Constraint: Read only
- CHECK: \`a\`

## Criteria

### Criterion: Lists
Serves: The next shift knows what is left
It SHALL list.

#### Scenario: One
- WHEN x
- THEN y
- CHECK: \`b\`
- CHECK: \`a\`
`;
    expect(commands(parseSpec(markdown))).toEqual(['a', 'b']);
  });

  test("the design's example", () => {
    expect(commands(parseSpec(EXAMPLE))).toEqual([
      'npx vitest run tests/handover.test.ts -t "one done, one open"',
      'npx vitest run tests/handover.test.ts -t "does not write"',
    ]);
  });
});

describe('comma names on a Serves line', () => {
  const LOOP = 'A loop ends in one of four ways, and each is recorded';
  const intentWith = (outcome: string, constraint: string) =>
    parseIntentFile(
      `# T\n## Intent\nwhy\n## Domain Context\nd\n## Outcomes\n### Outcome: ${outcome}\nTrue.\n` +
        `## Constraints\n### Constraint: ${constraint}\nx\n`,
    );
  const specServing = (serves: string) =>
    parseSpec(
      `# Spec: x\n## Criteria\n### Criterion: Probe\nServes: ${serves}\nIt SHALL work.\n` +
        '#### Scenario: S\n- WHEN a\n- THEN b\n- CHECK: `c`\n',
    );

  test('the parser keeps the text of the Serves line', () => {
    expect(specServing(`${LOOP}, Other`).criteria[0].servesText).toBe(`${LOOP}, Other`);
  });

  test('serves a comma name', () => {
    const intent = intentWith(LOOP, 'Plain');
    for (const risk of ['standard', 'high'] as const) {
      expect(validateSpec(specServing(`${LOOP}, Plain`), intent, risk).filter((i) => i.level === 'error')).toEqual([]);
    }
    expect(validateSpec(specServing(LOOP), intent, 'standard').filter((i) => i.level === 'error').map((i) => i.code)).toEqual([
      'constraint-not-covered',
    ]);
  });

  test('serves a comma constraint', () => {
    const intent = intentWith('O', 'Gates, verify and archive are unchanged');
    const codes = validateSpec(specServing('O, gates, verify and archive are unchanged'), intent, 'standard').map((i) => i.code);
    expect(codes).not.toContain('unknown-serves');
    expect(codes).not.toContain('constraint-not-covered');
    expect(codes).toEqual([]);
  });

  test('misspelt comma name', () => {
    const intent = intentWith('A reason is picked, not composed', 'Plain');
    const issues = validateSpec(specServing('A reason is picked, not chosen, Plain'), intent, 'standard');
    expect(only(issues, 'unknown-serves').map((i) => i.message)).toEqual([
      expect.stringContaining('"A reason is picked"'),
      expect.stringContaining('"not chosen"'),
    ]);
    expect(only(issues, 'outcome-not-served')).toEqual([
      expect.objectContaining({ message: expect.stringContaining('"A reason is picked, not composed"') }),
    ]);
  });
});

describe('then-names-code', () => {
  const thenLine = (then: string, given = 'two tasks') =>
    withScenario(`- GIVEN ${given}\n- WHEN the handover is printed\n- THEN ${then}\n- CHECK: \`npx vitest run\``);
  const codeWarnings = (markdown: string) => only(validate(markdown), 'then-names-code');

  test('then-names-code: a source file', () => {
    const issues = codeWarnings(thenLine('`src/billing/invoice.ts` holds the total'));
    expect(issues).toEqual([
      expect.objectContaining({ level: 'warning', line: 12, message: expect.stringContaining('src/billing/invoice.ts') }),
    ]);
    for (const file of ['util.c', 'src/rota.h', 'Reminder.m']) {
      expect(codeWarnings(thenLine(`${file} holds the rota`)), file).toEqual([
        expect.objectContaining({ level: 'warning', message: expect.stringContaining(file) }),
      ]);
    }
  });

  test('then-names-code: a function', () => {
    for (const call of ['saveInvoice()', 'store.save(order)', 'send_reminder(user)']) {
      const issues = codeWarnings(thenLine(`${call} has been called once`));
      expect(issues, call).toEqual([
        expect.objectContaining({ level: 'warning', line: 12, message: expect.stringContaining(call) }),
      ]);
    }
  });

  test('then-names-code: not code', () => {
    for (const then of [
      '`change.yaml` holds the approval and `fidelity.md` lists it',
      'it prints 1 row(s) not shown',
      'the note says when (and only when) a task is late',
      'the reminder (sent at 09:00) reaches the user',
      'it exits `2` and prints `gh pr create … --label owner-step`',
      'the reminder is sent at 9 a.m. local time',
      'the shop closes at 5 p.m. and opens at 8 a.m.',
      'the rota starts at 6 A.M.',
    ]) {
      expect(codeWarnings(thenLine(then)), then).toEqual([]);
    }
    expect(codeWarnings(thenLine('the user sees the reminder', '`src/reminders.ts` with saveReminder() stubbed'))).toEqual([]);
    expect(codeWarnings(withScenario('- GIVEN two tasks\n- WHEN `src/handover.ts` runs saveNote()\n- THEN the note lists one task\n- CHECK: `npx vitest run`'))).toEqual([]);
  });

  test('then-names-code never adds an error', () => {
    const broken = `# Spec: x

## Criteria

### Criterion: Lists
Serves: The next shift knows what is left, Nothing
It SHALL list.

#### Scenario: One
- GIVEN two tasks
- WHEN the handover is printed
- THEN only the open task appears
- CHECK: not a command

#### Scenario: Two
- GIVEN two tasks
- WHEN the handover is printed
- THEN both appear
`;
    const coded = broken
      .replace('only the open task appears', 'renderNote() in `src/handover.py` returns the open task')
      .replace('both appear', 'store.list(tasks) returns both');
    const plain = validate(broken);
    const withCode = validate(coded);
    const errors = (issues: Issue[]) => issues.filter((i) => i.level === 'error');
    expect(errors(withCode)).toEqual(errors(plain));
    const added = withCode.filter((i) => !plain.some((p) => p.code === i.code && p.line === i.line));
    expect(added.length).toBe(2);
    for (const issue of added) expect(issue).toMatchObject({ level: 'warning', code: 'then-names-code' });
  });
});
