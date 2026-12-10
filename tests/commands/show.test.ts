import { mkdtempSync, readFileSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { runShow } from '../../src/commands/show.js';
import { cli } from '../helpers/cli.js';
import { changeFiles, flow2Files, INTENT_OK, project, snapshot, SPEC_OK } from '../helpers/project.js';

const COMPLETE = readFileSync(new URL('../fixtures/complete.md', import.meta.url), 'utf8');
const CANONICAL = { 'openintend/intents/reports/intent.md': COMPLETE };

const CHANGE_YAML = (id: string) => `id: ${id}\nrisk: standard\nimplementer: agent:test\napprovals: []\n`;

function deltaChange(id: string, delta: string): Record<string, string> {
  const dir = `openintend/changes/${id}`;
  return {
    [`${dir}/change.yaml`]: CHANGE_YAML(id),
    [`${dir}/intents/reports/delta.md`]: delta,
    [`${dir}/design.md`]: '# Design\nd\n',
    [`${dir}/tasks.md`]: '# Tasks\n1. do it\n',
  };
}

const ADD_AND_REMOVE =
  '# Delta: reports\n\n## ADDED Criteria\n\n### Criterion: Third\nThe system SHALL do a third thing.\n\n' +
  '#### Scenario: Asked\n- WHEN asked\n- THEN done\n\n' +
  '## REMOVED Constraints\n\n### Constraint: No network\nNot needed any more.\n';

const lines = (text: string) => text.split('\n');

describe('show prints the outline of a capability or a change', () => {
  test('a capability: its name, then an unmarked outline', () => {
    const r = runShow({ cwd: project(CANONICAL), name: 'reports' });
    expect(r.exitCode).toBe(0);
    expect(lines(r.stdout)).toEqual([
      'reports',
      '  Criterion: First',
      '    Scenario: Happy path',
      '    Scenario: Failure',
      '  Criterion: Second',
      '    Scenario: Only one',
      '  Constraint: Node 20',
      '  Constraint: No network',
    ]);
  });

  test('a change with a complete file: every item added', () => {
    const r = runShow({ cwd: project(changeFiles('x', { capability: 'billing', intent: COMPLETE })), name: 'x' });
    expect(r.exitCode).toBe(0);
    const out = lines(r.stdout);
    expect(out[0]).toBe('billing');
    expect(out.slice(1).every((l) => l.startsWith('+ '))).toBe(true);
    expect(out).toContain('+   Scenario: Failure');
  });

  test('a change with a delta: markers for added, removed and unchanged items', () => {
    const r = runShow({ cwd: project({ ...CANONICAL, ...deltaChange('x', ADD_AND_REMOVE) }), name: 'x' });
    expect(r.exitCode).toBe(0);
    expect(lines(r.stdout)).toEqual([
      'reports',
      '  Criterion: First',
      '    Scenario: Happy path',
      '    Scenario: Failure',
      '  Criterion: Second',
      '    Scenario: Only one',
      '+ Criterion: Third',
      '+   Scenario: Asked',
      '  Constraint: Node 20',
      '- Constraint: No network',
    ]);
  });

  test('a modified criterion is marked with ~', () => {
    const delta =
      '# Delta: reports\n\n## MODIFIED Criteria\n\n### Criterion: Second\nThe system MUST do it twice.\n\n' +
      '#### Scenario: Only one\n- WHEN asked\n- THEN it answers\n';
    const r = runShow({ cwd: project({ ...CANONICAL, ...deltaChange('x', delta) }), name: 'x' });
    expect(lines(r.stdout)).toContain('~ Criterion: Second');
    expect(lines(r.stdout)).toContain('    Scenario: Only one');
  });

  test('a misplaced scenario is shown under the criterion it sits in', () => {
    const intent =
      '# T\n## Success Criteria\n### Criterion: A\nIt SHALL a.\n### Criterion: B\nIt SHALL b.\n' +
      '#### Scenario: Meant for A\nWHEN a THEN b\n';
    const r = runShow({ cwd: project({ 'openintend/intents/t/intent.md': intent }), name: 't' });
    expect(lines(r.stdout)).toEqual(['t', '  Criterion: A', '  Criterion: B', '    Scenario: Meant for A']);
  });

  test('a name that is both a change and a capability shows the change and says so', () => {
    const root = project({ ...CANONICAL, ...deltaChange('reports', ADD_AND_REMOVE) });
    const r = runShow({ cwd: root, name: 'reports' });
    expect(r.exitCode).toBe(0);
    const out = lines(r.stdout);
    expect(out[0]).toBe('"reports" is both a change and a capability; showing the change.');
    expect(out).toContain('+ Criterion: Third');
  });

  test('a delta that does not fit: exit 0, its issues named, the canonical outline unmarked', () => {
    const delta = '# Delta: reports\n\n## REMOVED Criteria\n\n### Criterion: Missing\nGone.\n';
    const r = runShow({ cwd: project({ ...CANONICAL, ...deltaChange('x', delta) }), name: 'x' });
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toContain('delta-item-missing');
    const out = lines(r.stdout);
    expect(out).toContain('  Criterion: First');
    expect(out.filter((l) => /^[+~-] /.test(l))).toEqual([]);
  });

  test('an unknown name is a usage error', () => {
    const r = runShow({ cwd: project(CANONICAL), name: 'nope' });
    expect(r.exitCode).toBe(2);
    expect(r.stderr).toContain('nope');
  });

  test('outside a project is a usage error', () => {
    const dir = realpathSync(mkdtempSync(join(tmpdir(), 'not-a-project-')));
    expect(runShow({ cwd: dir, name: 'reports' }).exitCode).toBe(2);
  });

  test('--json for a capability', () => {
    const r = runShow({ cwd: project(CANONICAL), name: 'reports', json: true });
    expect(r.exitCode).toBe(0);
    const value = JSON.parse(r.stdout);
    expect(Object.keys(value)).toEqual(['kind', 'name', 'capabilities']);
    expect(value.kind).toBe('capability');
    expect(value.name).toBe('reports');
    expect(value.capabilities).toHaveLength(1);
    expect(Object.keys(value.capabilities[0])).toEqual(['capability', 'items']);
    expect(value.capabilities[0].items[0]).toEqual({
      marker: '',
      kind: 'criterion',
      name: 'First',
      scenarios: [
        { marker: '', name: 'Happy path' },
        { marker: '', name: 'Failure' },
      ],
    });
  });

  test('--json for a change', () => {
    const r = runShow({ cwd: project({ ...CANONICAL, ...deltaChange('x', ADD_AND_REMOVE) }), name: 'x', json: true });
    expect(r.exitCode).toBe(0);
    const value = JSON.parse(r.stdout);
    expect(value.kind).toBe('change');
    expect(value.name).toBe('x');
    const [cap] = value.capabilities;
    expect(Object.keys(cap)).toEqual(['capability', 'source', 'issues', 'items']);
    expect(cap.capability).toBe('reports');
    expect(cap.source).toBe('delta');
    expect(cap.issues).toEqual([]);
    expect(cap.items.find((i: { name: string }) => i.name === 'No network').marker).toBe('-');
  });

  test('writes nothing', () => {
    const root = project({ ...CANONICAL, ...deltaChange('x', ADD_AND_REMOVE) });
    const before = snapshot(root);
    runShow({ cwd: root, name: 'x' });
    runShow({ cwd: root, name: 'reports', json: true });
    expect(snapshot(root)).toEqual(before);
  });

  test('the built binary shows a change', () => {
    const r = cli(project({ ...CANONICAL, ...deltaChange('x', ADD_AND_REMOVE) }), ['show', 'x']);
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toContain('+ Criterion: Third');
  }, 30_000);
});

describe('show for the intent-driven format', () => {
  const NEW_CANONICAL = {
    'openintend/intents/cap/intent.md': INTENT_OK,
    'openintend/intents/cap/spec.md': SPEC_OK,
  };
  const flow2Delta = (id: string, intentDelta: string, specDelta?: string) => {
    const dir = `openintend/changes/${id}`;
    return {
      [`${dir}/change.yaml`]: `id: ${id}\nflow: 2\nrisk: standard\nimplementer: agent:test\n`,
      [`${dir}/intents/cap/delta.md`]: intentDelta,
      ...(specDelta === undefined ? {} : { [`${dir}/specs/cap/delta.md`]: specDelta }),
    };
  };
  const ADD_OUTCOME = '# Delta: cap\n\n## ADDED Outcomes\n\n### Outcome: Q\nSomething new is true.\n';
  const ADD_CRITERION =
    '# Spec delta: cap\n\n## ADDED Criteria\n\n### Criterion: E\nServes: Q\nIt SHALL be new.\n\n' +
    '#### Scenario: V\n- WHEN v\n- THEN v\n- CHECK: `check-v`\n';

  test('a new-format capability: outcomes, constraints, then criteria with what they serve', () => {
    const r = runShow({ cwd: project(NEW_CANONICAL), name: 'cap' });
    expect(r.exitCode).toBe(0);
    expect(lines(r.stdout)).toEqual([
      'cap',
      '  Outcome: O',
      '  Constraint: A',
      '  Criterion: C → O',
      '    Scenario: S',
    ]);
  });

  test('a new-format capability as JSON', () => {
    const r = runShow({ cwd: project(NEW_CANONICAL), name: 'cap', json: true });
    const value = JSON.parse(r.stdout);
    expect(value.kind).toBe('capability');
    expect(value.capabilities[0].items).toContainEqual({
      marker: '',
      kind: 'criterion',
      name: 'C',
      serves: ['O'],
      scenarios: [{ marker: '', name: 'S' }],
    });
  });

  test('a flow 2 change for a new capability: every item added', () => {
    const r = runShow({ cwd: project(flow2Files('x', { capability: 'billing' })), name: 'x' });
    expect(r.exitCode).toBe(0);
    expect(lines(r.stdout)).toEqual([
      'billing',
      '+ Outcome: O',
      '+ Constraint: A  [new]',
      '+ Criterion: C → O',
      '+   Scenario: S  [new]',
    ]);
  });

  test('a flow 2 change without a spec yet shows the intent only', () => {
    const r = runShow({ cwd: project(flow2Files('x', { capability: 'billing', spec: null })), name: 'x' });
    expect(lines(r.stdout)).toEqual(['billing', '+ Outcome: O', '+ Constraint: A']);
  });

  test('a flow 2 change with deltas marks what it adds against the canonical files', () => {
    const r = runShow({ cwd: project({ ...NEW_CANONICAL, ...flow2Delta('x', ADD_OUTCOME, ADD_CRITERION) }), name: 'x' });
    expect(r.exitCode).toBe(0);
    expect(lines(r.stdout)).toEqual([
      'cap',
      '  Outcome: O',
      '+ Outcome: Q',
      '  Constraint: A  [regression]',
      '  Criterion: C → O',
      '    Scenario: S  [regression]',
      '+ Criterion: E → Q',
      '+   Scenario: V  [new]',
    ]);
  });

  test('a flow 2 change removing a constraint marks it removed', () => {
    const remove = '# Delta: cap\n\n## REMOVED Constraints\n\n### Constraint: A\nNo longer needed.\n';
    const r = runShow({ cwd: project({ ...NEW_CANONICAL, ...flow2Delta('x', remove) }), name: 'x' });
    expect(lines(r.stdout)).toContain('- Constraint: A');
  });

  test('a flow 2 delta that does not fit: its issues named, the canonical outline unmarked', () => {
    const bad = '# Delta: cap\n\n## REMOVED Outcomes\n\n### Outcome: Missing\nGone.\n';
    const r = runShow({ cwd: project({ ...NEW_CANONICAL, ...flow2Delta('x', bad) }), name: 'x' });
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toContain('openintend/changes/x/intents/cap/delta.md');
    expect(r.stdout).toContain('delta-item-missing');
    const out = lines(r.stdout);
    expect(out).toContain('  Outcome: O');
    expect(out).toContain('  Criterion: C → O');
    expect(out.filter((l) => /^[+~-] /.test(l))).toEqual([]);
  });

  test('a flow 2 change for an old-format capability: the complete files are all added', () => {
    const files = { ...CANONICAL, ...flow2Files('x', { capability: 'reports' }) };
    const r = runShow({ cwd: project(files), name: 'x' });
    expect(lines(r.stdout)).toEqual([
      'reports',
      '+ Outcome: O',
      '+ Constraint: A  [new]',
      '+ Criterion: C → O',
      '+   Scenario: S  [new]',
    ]);
  });

  test('a flow 2 change for an old-format capability without a spec yet: the intent added, the spec error named', () => {
    const files = { ...CANONICAL, ...flow2Files('x', { capability: 'reports', spec: null }) };
    const r = runShow({ cwd: project(files), name: 'x' });
    expect(r.exitCode).toBe(0);
    const out = lines(r.stdout);
    expect(out[0]).toBe('reports');
    expect(r.stdout).toContain('old-format-needs-complete-files');
    expect(out.slice(-2)).toEqual(['+ Outcome: O', '+ Constraint: A']);
  });

  test('a flow 2 spec delta that does not fit: the intent still marked, no criteria', () => {
    const badSpec = '# Spec delta: cap\n\n## REMOVED Criteria\n\n### Criterion: Missing\nGone.\n';
    const r = runShow({ cwd: project({ ...NEW_CANONICAL, ...flow2Delta('x', ADD_OUTCOME, badSpec) }), name: 'x' });
    expect(r.stdout).toContain('delta-item-missing');
    const out = lines(r.stdout);
    expect(out).toContain('+ Outcome: Q');
    expect(out.some((l) => /^[ +~-] Criterion: /.test(l))).toBe(false);
  });

  test('a flow 2 change as JSON names both files', () => {
    const r = runShow({ cwd: project(flow2Files('x')), name: 'x', json: true });
    const value = JSON.parse(r.stdout);
    expect(value.kind).toBe('change');
    expect(value.capabilities[0]).toMatchObject({
      capability: 'cap',
      intent: { source: 'file', file: 'openintend/changes/x/intents/cap/intent.md', issues: [] },
      spec: { source: 'file', file: 'openintend/changes/x/specs/cap/spec.md', issues: [] },
    });
    expect(value.capabilities[0].items[0]).toEqual({ marker: '+', kind: 'outcome', name: 'O', serves: [], scenarios: [] });
  });

  test('writes nothing', () => {
    const root = project({ ...NEW_CANONICAL, ...flow2Delta('x', ADD_OUTCOME, ADD_CRITERION) });
    const before = snapshot(root);
    runShow({ cwd: root, name: 'x' });
    runShow({ cwd: root, name: 'cap' });
    expect(snapshot(root)).toEqual(before);
  });
});

test('show marks the class of each scenario and constraint of a flow 2 change', () => {
  const spec = SPEC_OK.replace('- CHECK: `check-a`\n', '- CHECK: `check-a`\n- BASELINE: held before\n');
  const root = project(flow2Files('x', { spec }));
  const r = runShow({ cwd: root, name: 'x' });
  expect(r.exitCode).toBe(0);
  expect(r.stdout.split('\n')).toEqual([
    'cap',
    '+ Outcome: O',
    '+ Constraint: A  [baseline: held before]',
    '+ Criterion: C → O',
    '+   Scenario: S  [new]',
  ]);
  const json = JSON.parse(runShow({ cwd: root, name: 'x', json: true }).stdout);
  const items = json.capabilities[0].items;
  expect(items.find((i: { name: string }) => i.name === 'A')).toMatchObject({ class: 'baseline', reason: 'held before' });
  expect(items.find((i: { name: string }) => i.name === 'C').scenarios).toEqual([{ marker: '+', name: 'S', class: 'new' }]);
});
