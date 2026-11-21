import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { loadChange, saveChange } from '../../src/change/load.js';
import { UsageError } from '../../src/project.js';
import { changeFiles, project, write } from '../helpers/project.js';

test('loads id, risk, performers and empty lists', () => {
  const root = project(changeFiles('c1', { risk: 'high' }));
  const change = loadChange(root, 'c1');
  expect(change).toMatchObject({ id: 'c1', risk: 'high', implementer: 'agent:test' });
  expect(change.performers.intent).toBe('human');
  expect(change.approvals).toEqual([]);
  expect(change.reviews).toEqual([]);
});

test('unknown change is a usage error', () => {
  expect(() => loadChange(project(), 'nope')).toThrow(UsageError);
  expect(() => loadChange(project(), 'nope')).toThrow(/nope/);
});

test('archived changes are not open changes', () => {
  const root = project({ 'openintend/changes/archive/change.yaml': 'id: archive\n' });
  expect(() => loadChange(root, 'archive')).toThrow(UsageError);
});

test('a change ID cannot be a path', () => {
  expect(() => loadChange(project(changeFiles('c1')), '../changes/c1')).toThrow(UsageError);
});

test('unparseable change.yaml is a usage error', () => {
  const root = project({ 'openintend/changes/c1/change.yaml': 'risk: [oops\n' });
  expect(() => loadChange(root, 'c1')).toThrow(/change\.yaml/);
});

test('id that differs from the folder name is a usage error', () => {
  const root = project({ 'openintend/changes/c1/change.yaml': 'id: other\nrisk: low\n' });
  expect(() => loadChange(root, 'c1')).toThrow(/other/);
});

test('invalid risk is a usage error', () => {
  const root = project({ 'openintend/changes/c1/change.yaml': 'id: c1\nrisk: severe\n' });
  expect(() => loadChange(root, 'c1')).toThrow(/severe/);
});

test('bootstrap approvals without a digest are ignored', () => {
  const root = project(
    changeFiles('c1', { extra: 'approvals:\n- { step: intent, by: "A", at: 2026-11-21, artefact_sha256: abc }\n' }),
  );
  expect(loadChange(root, 'c1').approvals).toEqual([]);
});

test('saving keeps unknown keys and comments', () => {
  const root = project(changeFiles('c1', { extra: '# keep me\ncustom: 42\n' }));
  const change = loadChange(root, 'c1');
  change.approvals.push({ seq: 1, step: 'intent', by: 'A', at: '2026-11-21T10:00:00.000Z', digest: 'd' });
  saveChange(change);
  const text = readFileSync(join(root, 'openintend/changes/c1/change.yaml'), 'utf8');
  expect(text).toContain('# keep me');
  expect(text).toContain('custom: 42');
  expect(loadChange(root, 'c1').approvals).toEqual([
    { seq: 1, step: 'intent', by: 'A', at: '2026-11-21T10:00:00.000Z', digest: 'd' },
  ]);
  write(root, {});
});
