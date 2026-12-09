import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { applyDelta, parseDelta } from '../src/intent/delta.js';
import { parseIntent } from '../src/intent/parse.js';
import { parseIntentFile } from '../src/intent/intent-file.js';
import { parseSpec } from '../src/intent/spec-file.js';
import { changeOutline, intentChangeOutline, intentOutline, outline } from '../src/outline.js';

const COMPLETE = readFileSync(new URL('./fixtures/complete.md', import.meta.url), 'utf8');
const canonical = parseIntent(COMPLETE);
const merge = (delta: string) => parseIntent(applyDelta(COMPLETE, parseDelta(delta)));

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

describe('changeOutline', () => {
  test('no canonical intent: every item is added', () => {
    const items = changeOutline(null, canonical);
    expect(items.every((i) => i.marker === '+' && i.scenarios.every((s) => s.marker === '+'))).toBe(true);
    expect(items).toHaveLength(4);
  });

  test('an added criterion and a removed constraint are marked; the rest is blank', () => {
    const merged = merge(
      '# Delta: sample\n\n## ADDED Criteria\n\n### Criterion: Third\nThe system SHALL do a third thing.\n\n' +
        '#### Scenario: Asked\n- WHEN asked\n- THEN done\n\n' +
        '## REMOVED Constraints\n\n### Constraint: no NETWORK\nNot needed any more.\n',
    );
    expect(changeOutline(canonical, merged)).toEqual([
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
      { marker: '+', kind: 'criterion', name: 'Third', scenarios: [{ marker: '+', name: 'Asked' }] },
      { marker: '', kind: 'constraint', name: 'Node 20', scenarios: [] },
      { marker: '-', kind: 'constraint', name: 'No network', scenarios: [] },
    ]);
  });

  test('a modified criterion is marked; changed, new and removed scenarios are marked', () => {
    const merged = merge(
      '# Delta: sample\n\n## MODIFIED Criteria\n\n### Criterion: first\nThe system SHALL do the first thing.\n\n' +
        '#### Scenario: Happy path\n- GIVEN a thing\n- WHEN it is used\n- THEN it works well\n\n' +
        '#### Scenario: New one\n- WHEN new\n- THEN new\n\n' +
        '## REMOVED Criteria\n\n### Criterion: Second\nNo longer wanted.\n',
    );
    expect(changeOutline(canonical, merged)).toEqual([
      {
        marker: '~',
        kind: 'criterion',
        name: 'first',
        scenarios: [
          { marker: '~', name: 'Happy path' },
          { marker: '+', name: 'New one' },
          { marker: '-', name: 'Failure' },
        ],
      },
      { marker: '-', kind: 'criterion', name: 'Second', scenarios: [{ marker: '-', name: 'Only one' }] },
      { marker: '', kind: 'constraint', name: 'Node 20', scenarios: [] },
      { marker: '', kind: 'constraint', name: 'No network', scenarios: [] },
    ]);
  });

  test('a criterion whose statement changes is modified even when its scenarios are not', () => {
    const merged = merge(
      '# Delta: sample\n\n## MODIFIED Criteria\n\n### Criterion: Second\nThe system MUST do the second thing twice.\n\n' +
        '#### Scenario: Only one\n- WHEN asked\n- THEN it answers\n',
    );
    const second = changeOutline(canonical, merged).find((i) => i.name === 'Second');
    expect(second).toEqual({
      marker: '~',
      kind: 'criterion',
      name: 'Second',
      scenarios: [{ marker: '', name: 'Only one' }],
    });
  });

  test('a modified constraint is marked', () => {
    const merged = merge(
      '# Delta: sample\n\n## MODIFIED Constraints\n\n### Constraint: Node 20\nRuns on Node 26 or later.\n',
    );
    const node = changeOutline(canonical, merged).find((i) => i.name === 'Node 20');
    expect(node?.marker).toBe('~');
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
