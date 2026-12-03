import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { loadChange } from '../../src/change/load.js';
import { type NewOptions, runNew } from '../../src/commands/new.js';
import { runValidate } from '../../src/commands/validate.js';
import { parseIntent } from '../../src/intent/parse.js';
import { ELEMENTS } from '../../src/intent/types.js';
import { cli } from '../helpers/cli.js';
import { changeFiles, project, snapshot } from '../helpers/project.js';

const NOW = new Date('2026-11-21T12:00:00Z');
const COMPLETE = readFileSync(new URL('../fixtures/complete.md', import.meta.url), 'utf8');
const DELTA = readFileSync(new URL('../fixtures/delta-one-criterion.md', import.meta.url), 'utf8');
const CANONICAL = { 'openintend/intents/reports/intent.md': COMPLETE };

const changePath = (root: string, id: string, rel = '') =>
  join(root, 'openintend', 'changes', id, rel);

describe('A change can be started with one command', () => {
  test('a new capability gets an intent template with the six element headings', () => {
    const root = project();
    const r = runNew({ cwd: root, id: 'monthly-report', capabilities: ['reports'], now: NOW });
    expect(r.exitCode).toBe(0);
    const file = changePath(root, 'monthly-report', 'intents/reports/intent.md');
    expect(existsSync(file)).toBe(true);
    const doc = parseIntent(readFileSync(file, 'utf8'));
    expect(Object.keys(doc.elements).sort()).toEqual([...ELEMENTS].sort());
    expect(doc.title).toBe('reports');
    for (const name of ['change.yaml', 'design.md', 'tasks.md', 'progress.md']) {
      expect(existsSync(changePath(root, 'monthly-report', name))).toBe(true);
    }
    expect(loadChange(root, 'monthly-report').approvals).toEqual([]);
  });

  test('an existing capability gets a delta template with every operation commented', () => {
    const root = project(CANONICAL);
    const r = runNew({ cwd: root, id: 'fix-totals', capabilities: ['reports'], now: NOW });
    expect(r.exitCode).toBe(0);
    const file = changePath(root, 'fix-totals', 'intents/reports/delta.md');
    const text = readFileSync(file, 'utf8');
    for (const op of [
      'ADDED Criteria',
      'MODIFIED Criteria',
      'REMOVED Criteria',
      'ADDED Constraints',
      'MODIFIED Constraints',
      'REMOVED Constraints',
      'REPLACED',
    ]) {
      expect(text).toContain(op);
    }
    expect(existsSync(changePath(root, 'fix-totals', 'intents/reports/intent.md'))).toBe(false);
  });

  test('risk and implementer are recorded with an empty approvals list', () => {
    const root = project();
    const r = runNew({ cwd: root, id: 'x', risk: 'high', implementer: 'agent:claude', now: NOW });
    expect(r.exitCode).toBe(0);
    const change = loadChange(root, 'x');
    expect(change.risk).toBe('high');
    expect(change.implementer).toBe('agent:claude');
    expect(change.approvals).toEqual([]);
    const yaml = readFileSync(changePath(root, 'x', 'change.yaml'), 'utf8');
    expect(yaml).toContain('approvals: []');
    expect(yaml).toContain('created: 2026-11-21');
    expect(yaml).not.toContain('performers');
  });

  test('defaults are the project default risk and a human implementer', () => {
    const root = project({}, 'version: 1\ndefault_risk: low\n');
    expect(runNew({ cwd: root, id: 'x', now: NOW }).exitCode).toBe(0);
    const change = loadChange(root, 'x');
    expect(change.risk).toBe('low');
    expect(change.implementer).toBe('human');
  });

  test('stdout lists the created paths, project-relative', () => {
    const root = project();
    const r = runNew({ cwd: root, id: 'x', capabilities: ['reports'], now: NOW });
    expect(r.stdout.split('\n')).toEqual([
      'openintend/changes/x/change.yaml',
      'openintend/changes/x/intents/reports/intent.md',
      'openintend/changes/x/design.md',
      'openintend/changes/x/tasks.md',
      'openintend/changes/x/progress.md',
    ]);
    expect(readFileSync(changePath(root, 'x', 'progress.md'), 'utf8')).toBe(
      '# Progress: x\n\nTasks done (see tasks.md):\n\n',
    );
  });
});

describe('Starting never overwrites', () => {
  const refuses = (files: Record<string, string>, id: string, message: string) => {
    const root = project(files);
    const before = snapshot(root);
    const r = runNew({ cwd: root, id, capabilities: ['reports'], now: NOW });
    expect(r.exitCode).toBe(1);
    expect(r.stderr).toContain(message);
    expect(snapshot(root)).toEqual(before);
  };

  test('an open change ID', () => {
    refuses(changeFiles('monthly-report'), 'monthly-report', '"monthly-report" is already an open change');
  });

  test('an ID in the ledger', () => {
    refuses(
      { 'openintend/ledger.jsonl': '{"v":2,"id":"monthly-report","date":"2026-11-01"}\n' },
      'monthly-report',
      '"monthly-report" was used by an archived change',
    );
  });

  test('an ID with an archive folder but no ledger event', () => {
    refuses(
      { 'openintend/changes/archive/2026-11-01-monthly-report/change.yaml': 'id: monthly-report\n' },
      'monthly-report',
      '"monthly-report" was used by an archived change',
    );
  });

  test('an archive folder of a longer ID does not count', () => {
    const root = project({
      'openintend/changes/archive/2026-11-01-old-monthly-report/change.yaml': 'id: old-monthly-report\n',
    });
    expect(runNew({ cwd: root, id: 'monthly-report', now: NOW }).exitCode).toBe(0);
  });

  const usage: Array<[string, Partial<NewOptions>]> = [
    ['an ID with a space', { id: 'a b' }],
    ['an ID starting with a dot', { id: '.hidden' }],
    ['the ID archive', { id: 'archive' }],
    ['an unknown risk', { risk: 'extreme' }],
    ['a person as implementer', { implementer: 'Jasper' }],
    ['a capability going up', { capabilities: ['../x'] }],
    ['an absolute capability', { capabilities: ['/abs'] }],
    ['a capability with an empty segment', { capabilities: ['a//b'] }],
    ['a capability with a trailing slash', { capabilities: ['a/'] }],
  ];
  test.each(usage)('%s is a usage error and writes nothing', (_label, options) => {
    const root = project();
    const before = snapshot(root);
    const r = runNew({ cwd: root, id: 'x', now: NOW, ...options });
    expect(r.exitCode).toBe(2);
    expect(r.stderr).not.toBe('');
    expect(snapshot(root)).toEqual(before);
  });
});

describe('capabilities', () => {
  test('the same capability twice is created once', () => {
    const root = project();
    const r = runNew({ cwd: root, id: 'x', capabilities: ['a', 'a'], now: NOW });
    expect(r.exitCode).toBe(0);
    expect(r.stdout.split('\n').filter((line) => line.includes('intents/a/'))).toHaveLength(1);
  });

  test('a nested capability creates nested folders', () => {
    const root = project();
    expect(runNew({ cwd: root, id: 'x', capabilities: ['billing/invoices'], now: NOW }).exitCode).toBe(0);
    expect(existsSync(changePath(root, 'x', 'intents/billing/invoices/intent.md'))).toBe(true);
  });
});

describe('A fresh change is not yet valid', () => {
  test('a new capability fails validate with empty required elements', () => {
    const root = project();
    runNew({ cwd: root, id: 'x', capabilities: ['reports'], now: NOW });
    const r = runValidate({ cwd: root });
    expect(r.exitCode).toBe(1);
    expect(r.stdout).toContain('empty-element');
  });

  test('a delta for an existing capability fails validate as delta-empty', () => {
    const root = project(CANONICAL);
    runNew({ cwd: root, id: 'x', capabilities: ['reports'], now: NOW });
    const r = runValidate({ cwd: root });
    expect(r.exitCode).toBe(1);
    expect(r.stdout).toContain('delta-empty');
  });

  test('a high-risk new capability fails validate too', () => {
    const root = project();
    runNew({ cwd: root, id: 'x', risk: 'high', capabilities: ['reports'], now: NOW });
    expect(runValidate({ cwd: root }).exitCode).toBe(1);
  });

  test('filling the templates from fixtures makes validate pass', () => {
    const root = project(CANONICAL);
    runNew({ cwd: root, id: 'x', capabilities: ['reports', 'audit'], now: NOW });
    writeFileSync(changePath(root, 'x', 'intents/reports/delta.md'), DELTA);
    writeFileSync(changePath(root, 'x', 'intents/audit/intent.md'), COMPLETE);
    const r = runValidate({ cwd: root });
    expect(r.stdout).not.toMatch(/ error /);
    expect(r.exitCode).toBe(0);
  });
});

describe('reserved capability names', () => {
  const RESERVED = ['intent.md', 'delta.md', 'spec.md', 'capability.yaml'];

  test.each(RESERVED)('a capability segment named %s is a usage error and writes nothing', (name) => {
    for (const capabilities of [[name], [`zed/${name}`], [`${name}/zed`]]) {
      const root = project();
      const before = snapshot(root);
      const r = runNew({ cwd: root, id: 'x', capabilities, now: NOW });
      expect(r.exitCode).toBe(2);
      expect(r.stderr).toBe(
        `Invalid capability "${capabilities[0]}": "${name}" is a file name OpenIntend uses in a capability folder and cannot be a capability name`,
      );
      expect(snapshot(root)).toEqual(before);
    }
  });

  test('a reserved name in another case is refused, named as written', () => {
    const root = project();
    const before = snapshot(root);
    const r = runNew({ cwd: root, id: 'x', capabilities: ['zed', 'zed/Intent.md'], now: NOW });
    expect(r.exitCode).toBe(2);
    expect(r.stderr).toBe(
      'Invalid capability "zed/Intent.md": "Intent.md" is a file name OpenIntend uses in a capability folder and cannot be a capability name',
    );
    expect(snapshot(root)).toEqual(before);
  });

  test.each([
    [['zed', 'zed/intent.md']],
    [['zed/intent.md', 'zed']],
    [['zed', 'zed/capability.yaml']],
    [['zed', 'zed/Intent.md']],
    [['zed', 'zed/CAPABILITY.yaml']],
  ])('%j exits 2 with one line and creates no change folder', (capabilities) => {
    const root = project();
    const r = cli(root, ['new', 'c3', ...capabilities.flatMap((c) => ['--capability', c])]);
    expect(r.exitCode).toBe(2);
    expect(r.stderr.trim().split('\n')).toHaveLength(1);
    expect(r.stderr).not.toMatch(/\bat \S+:\d+/);
    expect(existsSync(changePath(root, 'c3'))).toBe(false);
  });
});

describe('the built binary', () => {
  test('new creates a change', () => {
    const root = project();
    const r = cli(root, ['new', 'x', '--capability', 'reports', '--capability', 'other']);
    expect(r.exitCode).toBe(0);
    expect(existsSync(changePath(root, 'x', 'intents/reports/intent.md'))).toBe(true);
    expect(existsSync(changePath(root, 'x', 'intents/other/intent.md'))).toBe(true);
  });

  test('outside a project exits 2', () => {
    const dir = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-none-')));
    mkdirSync(join(dir, 'sub'));
    const r = cli(join(dir, 'sub'), ['new', 'x']);
    expect(r.exitCode).toBe(2);
    expect(existsSync(join(dir, 'sub', 'openintend'))).toBe(false);
  });
});
