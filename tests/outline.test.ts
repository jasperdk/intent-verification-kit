import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { applyDelta, parseDelta } from '../src/intent/delta.js';
import { parseIntent } from '../src/intent/parse.js';
import { changeOutline, outline } from '../src/outline.js';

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
