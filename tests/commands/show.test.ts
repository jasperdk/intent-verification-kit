import { mkdtempSync, readFileSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { runShow } from '../../src/commands/show.js';
import { cli } from '../helpers/cli.js';
import { changeFiles, project, snapshot } from '../helpers/project.js';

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
  });
});
