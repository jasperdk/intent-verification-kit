import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { parseIntent } from '../src/intent/parse.js';
import { parseIntentFile } from '../src/intent/intent-file.js';
import { parseSpec } from '../src/intent/spec-file.js';
import { intentChangeOutline, intentOutline, outline } from '../src/outline.js';

const COMPLETE = readFileSync(new URL('./fixtures/complete.md', import.meta.url), 'utf8');
const canonical = parseIntent(COMPLETE);

describe('outline', () => {
  test('lists criteria with their scenarios, then constraints, in file order, unmarked', () => {
    expect(outline(canonical)).toEqual([
      {
        marker: '',
        kind: 'criterion',
        name: 'First',
        scenarios: [
          { marker: '', name: 'Happy path' },
          { marker: '', name: 'Failure' },
        ],
      },
      { marker: '', kind: 'criterion', name: 'Second', scenarios: [{ marker: '', name: 'Only one' }] },
      { marker: '', kind: 'constraint', name: 'Node 20', scenarios: [] },
      { marker: '', kind: 'constraint', name: 'No network', scenarios: [] },
    ]);
  });

  test('a misplaced scenario is listed under the criterion it sits in', () => {
    const doc = parseIntent(
      '# T\n## Success Criteria\n### Criterion: A\nIt SHALL a.\n### Criterion: B\nIt SHALL b.\n' +
        '#### Scenario: Meant for A\nWHEN a THEN b\n## Constraints\n#### Scenario: Stray\nx\n',
    );
    const items = outline(doc);
    expect(items.map((i) => [i.name, i.scenarios.map((s) => s.name)])).toEqual([
      ['A', []],
      ['B', ['Meant for A']],
    ]);
  });
});

describe('intent-driven outline', () => {
  const INTENT =
    '# T\n## Intent\nwhy\n## Outcomes\n### Outcome: O\nTrue.\n### Outcome: P\nAlso true.\n' +
    '## Constraints\n### Constraint: A\nx\n';
  const SPEC =
    '# Spec: t\n## Criteria\n### Criterion: C\nServes: O, A\nIt SHALL work.\n' +
    '#### Scenario: S\n- WHEN b\n- THEN c\n- CHECK: `s`\n' +
    '### Criterion: D\nServes: P\nIt SHALL also work.\n#### Scenario: T\n- WHEN b\n- THEN c\n- CHECK: `t`\n';

  test('outcomes, constraints, then criteria with what they serve and their scenarios, unmarked', () => {
    expect(intentOutline(parseIntentFile(INTENT), parseSpec(SPEC))).toEqual([
      { marker: '', kind: 'outcome', name: 'O', serves: [], scenarios: [] },
      { marker: '', kind: 'outcome', name: 'P', serves: [], scenarios: [] },
      { marker: '', kind: 'constraint', name: 'A', serves: [], scenarios: [] },
      { marker: '', kind: 'criterion', name: 'C', serves: ['O', 'A'], scenarios: [{ marker: '', name: 'S' }] },
      { marker: '', kind: 'criterion', name: 'D', serves: ['P'], scenarios: [{ marker: '', name: 'T' }] },
    ]);
  });

  test('a comma name is shown once, as the intent writes it', () => {
    const intent = parseIntentFile(INTENT.replace('### Outcome: P', '### Outcome: A loop ends, and is recorded'));
    const spec = parseSpec(SPEC.replace('Serves: P', 'Serves: a loop ends ,and is recorded, A'));
    expect(intentOutline(intent, spec).find((i) => i.name === 'D')?.serves).toEqual(['A loop ends, and is recorded', 'A']);
    const changed = intentChangeOutline({ intent: null, spec: null }, { intent, spec });
    expect(changed.find((i) => i.name === 'D')?.serves).toEqual(['A loop ends, and is recorded', 'A']);
  });

  test('without a spec there are no criteria', () => {
    expect(intentOutline(parseIntentFile(INTENT), null).map((i) => i.kind)).toEqual(['outcome', 'outcome', 'constraint']);
  });

  test('nothing before: every item is added', () => {
    const items = intentChangeOutline({ intent: null, spec: null }, { intent: parseIntentFile(INTENT), spec: parseSpec(SPEC) });
    expect(items.every((i) => i.marker === '+' && i.scenarios.every((s) => s.marker === '+'))).toBe(true);
  });

  test('added, modified and removed outcomes, constraints, criteria and scenarios are marked', () => {
    const after = parseIntentFile(
      '# T\n## Intent\nwhy\n## Outcomes\n### Outcome: o\nTrue now.\n### Outcome: Q\nNew.\n' +
        '## Constraints\n### Constraint: A\nx\n',
    );
    const afterSpec = parseSpec(
      '# Spec: t\n## Criteria\n### Criterion: C\nServes: O, A\nIt SHALL work.\n' +
        '#### Scenario: S\n- WHEN b\n- THEN c\n- CHECK: `s`\n#### Scenario: U\n- WHEN u\n- THEN u\n- CHECK: `u`\n' +
        '### Criterion: E\nServes: Q\nIt SHALL be new.\n#### Scenario: V\n- WHEN v\n- THEN v\n- CHECK: `v`\n',
    );
    const items = intentChangeOutline(
      { intent: parseIntentFile(INTENT), spec: parseSpec(SPEC) },
      { intent: after, spec: afterSpec },
    );
    expect(items.map((i) => [i.marker, i.kind, i.name, i.scenarios.map((s) => `${s.marker}${s.name}`)])).toEqual([
      ['~', 'outcome', 'o', []],
      ['+', 'outcome', 'Q', []],
      ['-', 'outcome', 'P', []],
      ['', 'constraint', 'A', []],
      ['~', 'criterion', 'C', ['S', '+U']],
      ['+', 'criterion', 'E', ['+V']],
      ['-', 'criterion', 'D', ['-T']],
    ]);
  });

  test('a criterion that serves something else is modified', () => {
    const afterSpec = parseSpec(SPEC.replace('Serves: P', 'Serves: O'));
    const items = intentChangeOutline(
      { intent: parseIntentFile(INTENT), spec: parseSpec(SPEC) },
      { intent: parseIntentFile(INTENT), spec: afterSpec },
    );
    expect(items.find((i) => i.name === 'D')).toMatchObject({ marker: '~', serves: ['O'] });
    expect(items.filter((i) => i.marker !== '').map((i) => i.name)).toEqual(['D']);
  });
});
